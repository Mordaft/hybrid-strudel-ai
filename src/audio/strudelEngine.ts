import * as strudelCore from '@strudel/core';
import * as strudelMini from '@strudel/mini';
import * as strudelTonal from '@strudel/tonal';
import * as strudelWebaudio from '@strudel/webaudio';
import { loadSoundfont, setSoundfontUrl } from '@strudel/soundfonts';
import {
  evalScope,
  ref,
  repl,
  type StrudelRepl,
} from '@strudel/core';
import { transpiler } from '@strudel/transpiler';
import { webaudioOutput } from '@strudel/webaudio';
import { getAudioContext, getSuperdoughAudioController, initAudio, registerSynthSounds } from 'superdough';
import { appStore } from '../state/appStore.ts';
import { controlBus, DEFAULT_KNOBS } from '../state/controlBus.ts';
import { injectOrbitsIntoCode, parseStems, type ParsedStem } from '../editor/stemParser.ts';
import { orbitMixer } from './orbitMixer.ts';
import { dspTelemetry } from './dspTelemetry.ts';
import { punchInFx } from './punchInFx.ts';
import { ensureCoreOfflineSamplePack } from '../storage/audioBufferCache.ts';
import { sampleBankManager } from '../storage/sampleBankManager.ts';
import { mountAllDexieBanks } from './sampleBridge.ts';
import { registerBuiltinDspSynths } from './builtinSynths.ts';
import { ensureSoundfontsRegistered } from './soundfontsBridge.ts';
import { pluginRegistry } from '../plugins/pluginRegistry.ts';
import { createFmMatrixControlScope } from '../tft/fmState.ts';
import { evaluatePatternStepMask16 } from '../tft/stepSequencer.ts';

export class StrudelAudioEngine {
  private replInstance: StrudelRepl | null = null;
  private initialized = false;
  private scopeReady = false;
  private parsedStems: ParsedStem[] = [];

  async ensureScopeReady(): Promise<void> {
    if (this.scopeReady) return;

    await evalScope(
      strudelCore,
      strudelMini,
      strudelTonal,
      strudelWebaudio,
      { loadSoundfont, setSoundfontUrl },
      this.createControlBridgeScope(),
    );
    this.scopeReady = true;
  }

  /**
   * Exposes live zero-re-eval `ref()` signals (`k1`..`k8` and `knob(name, fallback)`)
   * plus all 4-operator FM matrix routing controls (`fmi20`/`fm20`, `fmi30`/`fm30`,
   * `fmi40`/`fm40`, `fmi42`/`fm42`, etc.) supported by Superdough's `applyFM`.
   */
  private createControlBridgeScope(): Record<string, unknown> {
    const bridge: Record<string, unknown> = {
      knob: (name: string, fallback = 0.5) => ref(() => controlBus.getScaled(name, fallback)),
    };
    for (const desc of DEFAULT_KNOBS) {
      bridge[desc.id] = ref(() => controlBus.getScaled(desc.id, desc.defaultValue));
    }
    Object.assign(bridge, createFmMatrixControlScope());
    return bridge;
  }

  async init(): Promise<void> {
    if (this.initialized) {
      const ac = getAudioContext();
      if (ac.state === 'suspended') {
        await ac.resume();
      }
      return;
    }

    await this.ensureScopeReady();
    await initAudio();
    const ac = getAudioContext();
    if (ac.state === 'suspended') {
      await ac.resume();
    }

    registerSynthSounds();
    registerBuiltinDspSynths();
    ensureSoundfontsRegistered();

    await ensureCoreOfflineSamplePack();
    await sampleBankManager.refresh();
    await mountAllDexieBanks();
    await pluginRegistry.restoreFromDexie();

    orbitMixer.ensureMasterTap();
    await punchInFx.attach(ac, getSuperdoughAudioController());
    await dspTelemetry.attach(ac, getSuperdoughAudioController().output.destinationGain);

    // Use `repl()` directly instead of `webaudioRepl()` to avoid an upstream bug in
    // `@strudel/webaudio@1.4.0` + `superdough@1.4.0` where `setAudioContext(getAudioContext())`
    // closes its own active AudioContext without checking identity.
    this.replInstance = repl({
      getTime: () => getAudioContext().currentTime,
      onSchedule: webaudioOutput,
      transpiler,
      onEvalError: (err: Error) => {
        appStore.evalError.set(err?.message ?? String(err));
      },
      onToggle: (started: boolean) => {
        if (started) {
          appStore.transport.set('playing');
        } else if (appStore.transport.value === 'playing') {
          appStore.transport.set('stopped');
        }
      },
    });

    this.setBpm(appStore.bpm.value);
    this.initialized = true;
  }

  async evaluate(code: string, autostart = true): Promise<boolean> {
    await this.init();
    if (!this.replInstance) return false;

    const stems = parseStems(code, appStore.stems.value);
    this.parsedStems = stems;
    appStore.code.set(code);
    appStore.stems.set(stems);

    if (stems.length && !stems.some((s) => s.id === appStore.activeStemId.value)) {
      appStore.activeStemId.set(stems[0].id);
    }

    for (const stem of stems) {
      orbitMixer.ensureOrbitStrip(stem.orbit, stem.gain);
      orbitMixer.setMuted(stem.orbit, stem.muted);
      orbitMixer.setSolo(stem.orbit, stem.solo);
    }

    const instrumented = injectOrbitsIntoCode(code, stems);
    appStore.evalError.set(null);

    try {
      await this.replInstance.evaluate(instrumented, autostart);
      this.setBpm(appStore.bpm.value);
      if (autostart) {
        appStore.transport.set('playing');
      }
      return !this.replInstance.state.evalError;
    } catch (err) {
      appStore.evalError.set(err instanceof Error ? err.message : String(err));
      return false;
    }
  }

  async play(): Promise<void> {
    await this.evaluate(appStore.code.value, true);
  }

  stop(): void {
    this.replInstance?.stop();
    appStore.transport.set('stopped');
  }

  pause(): void {
    this.replInstance?.pause();
    appStore.transport.set('paused');
  }

  setBpm(bpm: number): void {
    const clamped = Math.max(40, Math.min(240, bpm));
    appStore.bpm.set(clamped);
    punchInFx.updateBpm(clamped);
    if (this.replInstance) {
      // Standard 4/4: 1 cycle = 4 beats -> cps = bpm / 60 / 4
      this.replInstance.setCps(clamped / 240);
    }
  }

  getCycle(): number {
    if (!this.replInstance || appStore.transport.value !== 'playing') return 0;
    try {
      return this.replInstance.scheduler.now();
    } catch {
      return 0;
    }
  }

  getParsedStems(): ParsedStem[] {
    return this.parsedStems;
  }

  getRegisteredBankNames(): string[] {
    return sampleBankManager.getBankIds();
  }

  getRegisteredBankDetails(): Array<{ id: string; sounds: string[]; source: string }> {
    const banks = sampleBankManager.banks.value;
    if (!banks.length) {
      return [{ id: 'core909', sounds: ['bd', 'sd', 'hh', 'oh', 'cp'], source: 'core' }];
    }
    return banks.map((b) => ({
      id: b.id,
      sounds: [...b.sounds],
      source: b.source,
    }));
  }

  getRegisteredCustomSynths(): Array<{ soundName: string; name?: string; params: string[] }> {
    return pluginRegistry.getActiveDspSynthSummaries().map((s) => ({
      soundName: s.soundName,
      name: s.name,
      params: s.params.map((p) => p.id),
    }));
  }

  /**
   * Evaluates a single stem block in dry-run (without touching live audio scheduler)
   * and maps its first-cycle event onsets onto a 16-step LED trigger mask.
   */
  async computeStemStepMask16(stemBlockCode: string): Promise<Uint8Array> {
    if (!stemBlockCode.trim()) return new Uint8Array(16);
    await this.ensureScopeReady();
    return evaluatePatternStepMask16(stemBlockCode);
  }
}

export const strudelEngine = new StrudelAudioEngine();
