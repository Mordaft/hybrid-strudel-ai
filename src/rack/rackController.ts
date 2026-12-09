import { appStore, type StemMeta } from '../state/appStore.ts';
import { controlBus, DEFAULT_KNOBS, type KnobId } from '../state/controlBus.ts';
import { orbitMixer } from '../audio/orbitMixer.ts';
import { punchInFx } from '../audio/punchInFx.ts';
import { extractStemSoundName, inspectStemBindings, parseStems } from '../editor/stemParser.ts';
import { upsertStemKnobBinding } from '../editor/codePatcher.ts';
import { pluginRegistry } from '../plugins/pluginRegistry.ts';
import { RotaryEncoder } from './rotaryEncoder.ts';
import { ChannelFader } from './channelFader.ts';
import { PerfPad } from './perfPad.ts';

export type RackTabId = 'macro' | 'fx' | 'fm' | 'matrix';

interface ContextualParamSpec {
  method: string;
  label: string;
  min: number;
  max: number;
  defaultValue: number;
  curve: 'linear' | 'log';
  unit: string;
  accent: 'cyan' | 'amber';
}

const CONTEXTUAL_BANKS: Record<Exclude<RackTabId, 'macro'>, readonly ContextualParamSpec[]> = {
  fx: [
    { method: 'lpf', label: 'LPF CUT', min: 80, max: 12000, defaultValue: 2200, curve: 'log', unit: 'Hz', accent: 'amber' },
    { method: 'hpf', label: 'HPF CUT', min: 20, max: 4000, defaultValue: 40, curve: 'log', unit: 'Hz', accent: 'cyan' },
    { method: 'resonance', label: 'RESO Q', min: 0.5, max: 20, defaultValue: 4, curve: 'linear', unit: 'Q', accent: 'amber' },
    { method: 'distort', label: 'DRIVE', min: 0, max: 4, defaultValue: 0, curve: 'linear', unit: '', accent: 'cyan' },
    { method: 'delay', label: 'DELAY', min: 0, max: 0.9, defaultValue: 0.25, curve: 'linear', unit: '', accent: 'cyan' },
    { method: 'delayfeedback', label: 'DELAY FB', min: 0, max: 0.92, defaultValue: 0.45, curve: 'linear', unit: '', accent: 'cyan' },
    { method: 'room', label: 'REVERB', min: 0, max: 0.95, defaultValue: 0.25, curve: 'linear', unit: '', accent: 'cyan' },
    { method: 'pan', label: 'PAN', min: 0, max: 1, defaultValue: 0.5, curve: 'linear', unit: '', accent: 'cyan' },
  ],
  fm: [
    { method: 'fm', label: 'FM DEPTH', min: 0, max: 16, defaultValue: 2.5, curve: 'linear', unit: '', accent: 'cyan' },
    { method: 'fmh', label: 'FM RATIO', min: 0.25, max: 8, defaultValue: 2, curve: 'linear', unit: 'x', accent: 'cyan' },
    { method: 'fmdecay', label: 'FM DECAY', min: 0.01, max: 1.5, defaultValue: 0.2, curve: 'log', unit: 's', accent: 'amber' },
    { method: 'fmattack', label: 'FM ATK', min: 0.001, max: 0.5, defaultValue: 0.01, curve: 'log', unit: 's', accent: 'cyan' },
    { method: 'attack', label: 'AMP ATK', min: 0.001, max: 0.8, defaultValue: 0.005, curve: 'log', unit: 's', accent: 'cyan' },
    { method: 'decay', label: 'AMP DEC', min: 0.02, max: 2.0, defaultValue: 0.25, curve: 'log', unit: 's', accent: 'amber' },
    { method: 'sustain', label: 'AMP SUS', min: 0, max: 1, defaultValue: 0.4, curve: 'linear', unit: '', accent: 'cyan' },
    { method: 'release', label: 'AMP REL', min: 0.01, max: 2.0, defaultValue: 0.12, curve: 'log', unit: 's', accent: 'cyan' },
  ],
  matrix: [
    { method: 'gain', label: 'GAIN', min: 0, max: 1.4, defaultValue: 0.8, curve: 'linear', unit: '', accent: 'amber' },
    { method: 'speed', label: 'SPEED', min: 0.25, max: 2, defaultValue: 1, curve: 'linear', unit: 'x', accent: 'cyan' },
    { method: 'crush', label: 'CRUSH', min: 2, max: 16, defaultValue: 16, curve: 'linear', unit: 'b', accent: 'cyan' },
    { method: 'coarse', label: 'COARSE', min: 1, max: 24, defaultValue: 1, curve: 'linear', unit: '', accent: 'cyan' },
    { method: 'phaser', label: 'PHASER', min: 0, max: 8, defaultValue: 0, curve: 'linear', unit: 'Hz', accent: 'cyan' },
    { method: 'vibrato', label: 'VIBRATO', min: 0, max: 12, defaultValue: 0, curve: 'linear', unit: 'Hz', accent: 'cyan' },
    { method: 'shape', label: 'SHAPE', min: 0, max: 0.95, defaultValue: 0, curve: 'linear', unit: '', accent: 'amber' },
    { method: 'djf', label: 'DJ FILT', min: 0, max: 1, defaultValue: 0.5, curve: 'linear', unit: '', accent: 'amber' },
  ],
};

interface EncoderSlotTarget {
  targetKind: 'macro' | 'knob';
  targetKey: string;
  method: string;
  isKnobBound: boolean;
  gestureInjected: boolean;
}

export interface RackControllerCallbacks {
  getCode: () => string;
  setCode: (nextCode: string, focusStemId?: string, preserveCursor?: boolean) => void;
  onHotSwap: (code: string) => Promise<boolean>;
  onFocusStem: (stem: StemMeta) => void;
}

export interface RackControllerHandle {
  updateVuMeters(): void;
  setTab(tab: RackTabId): void;
  destroy(): void;
}

const TABS: Array<{ id: RackTabId; label: string }> = [
  { id: 'macro', label: 'MACRO' },
  { id: 'fx', label: 'FX' },
  { id: 'fm', label: 'FM SYNTH' },
  { id: 'matrix', label: 'MATRIX' },
];

export function mountRackController(
  container: HTMLElement,
  callbacks: RackControllerCallbacks,
): RackControllerHandle {
  container.className =
    'zone-rack hw-panel hw-screws rounded-lg p-2.5 grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-3 min-h-0 min-w-0';

  container.innerHTML = `
    <!-- LEFT: 8 SVG Rotary Encoders + Contextual Bank Tabs -->
    <div class="flex flex-col justify-between gap-2 min-h-0 min-w-0">
      <div class="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-400 pl-3">
        <span>ENCODERS // <strong data-rack-context class="text-cyan-300">MACRO (k1..k8)</strong></span>
        <span data-rack-stem-tag class="text-amber-300">$BASS</span>
      </div>

      <div data-encoder-grid class="grid grid-cols-4 gap-1.5 flex-1 content-center min-w-0"></div>

      <div data-rack-tabs class="grid grid-cols-4 gap-1.5 font-mono text-[10px]" role="tablist" aria-label="Bancos de controles del rack"></div>
    </div>

    <!-- RIGHT: 4 Vertical Faders + 2x4 / 1x4 Performance Pads -->
    <div class="flex flex-col justify-between gap-1.5 min-h-0 min-w-0 border-t lg:border-t-0 lg:border-l border-chassis-700 pt-2 lg:pt-0 lg:pl-3 pr-2">
      <div class="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-400">
        <span>MIXER // ORBITS</span>
        <div class="flex items-center gap-1.5">
          <button type="button" data-bank-toggle class="hidden hw-btn px-1.5 py-0.5 rounded text-[9px] text-cyan-300">1-4</button>
          <span class="text-amber-300">0ms GAIN</span>
        </div>
      </div>

      <div data-fader-grid class="grid grid-cols-4 gap-1.5 flex-1 min-h-0"></div>

      <div class="flex flex-col gap-1 shrink-0">
        <div data-pad-row-1 class="grid grid-cols-4 gap-1.5"></div>
        <div data-pad-row-2 class="hidden lg:grid grid-cols-4 gap-1.5"></div>
        <div class="grid grid-cols-4 gap-1.5 text-center font-mono text-[8px] tracking-widest text-slate-500 uppercase">
          <span>MUTE</span>
          <span>SOLO</span>
          <span>ROLL</span>
          <span>STUTTER</span>
        </div>
      </div>
    </div>
  `;

  const contextLabelEl = container.querySelector<HTMLElement>('[data-rack-context]')!;
  const stemTagEl = container.querySelector<HTMLElement>('[data-rack-stem-tag]')!;
  const encoderGridEl = container.querySelector<HTMLElement>('[data-encoder-grid]')!;
  const tabsHostEl = container.querySelector<HTMLElement>('[data-rack-tabs]')!;
  const faderGridEl = container.querySelector<HTMLElement>('[data-fader-grid]')!;
  const bankToggleBtn = container.querySelector<HTMLButtonElement>('[data-bank-toggle]')!;
  const padRow1El = container.querySelector<HTMLElement>('[data-pad-row-1]')!;
  const padRow2El = container.querySelector<HTMLElement>('[data-pad-row-2]')!;

  let activeTab: RackTabId = 'macro';
  let faderPage = 0;
  let isDraggingEncoder = false;
  let allMuted = false;
  let lastBankSignature = '';

  const slotStates: EncoderSlotTarget[] = Array.from({ length: 8 }, (_, i) => ({
    targetKind: 'macro',
    targetKey: `k${i + 1}`,
    method: '',
    isKnobBound: false,
    gestureInjected: false,
  }));

  const getActiveStem = (): StemMeta | undefined => {
    const stems = appStore.stems.value;
    return stems.find((s) => s.id === appStore.activeStemId.value) ?? stems[0];
  };

  // --- Create 8 reusable SVG RotaryEncoder instances ---
  const encoders: RotaryEncoder[] = [];
  for (let i = 0; i < 8; i++) {
    const desc = DEFAULT_KNOBS[i];
    const encoder = new RotaryEncoder(
      {
        id: desc.id,
        label: desc.label,
        min: desc.min,
        max: desc.max,
        defaultValue: desc.defaultValue,
        curve: desc.curve,
        unit: desc.unit,
        accentColor: desc.accent === 'amber' ? '#f59e0b' : '#22d3ee',
        badgeText: desc.id.toUpperCase(),
      },
      {
        onTurnStart: () => {
          isDraggingEncoder = true;
          slotStates[i].gestureInjected = false;
        },
        onChange: (_norm, scaled) => {
          const slot = slotStates[i];
          if (activeTab === 'macro' || slot.targetKind === 'macro') {
            controlBus.setScaled(slot.targetKey, scaled);
            return;
          }

          const stem = getActiveStem();
          if (!stem) return;

          controlBus.setScaled(slot.targetKey, scaled);

          if (!slot.gestureInjected && !slot.isKnobBound) {
            slot.gestureInjected = true;
            const currentCode = callbacks.getCode();
            const patched = upsertStemKnobBinding(currentCode, stem.id, slot.method, slot.targetKey, scaled);
            if (patched.injectedNewBinding) {
              slot.isKnobBound = true;
              callbacks.setCode(patched.code, undefined, true);
              if (appStore.transport.value === 'playing') {
                void callbacks.onHotSwap(patched.code);
              }
            }
          }
        },
        onTurnEnd: (_norm, scaled) => {
          isDraggingEncoder = false;
          const slot = slotStates[i];
          if (activeTab === 'macro' || slot.targetKind === 'macro' || !slot.isKnobBound) {
            return;
          }
          const stem = getActiveStem();
          if (!stem) return;
          const currentCode = callbacks.getCode();
          const patched = upsertStemKnobBinding(currentCode, stem.id, slot.method, slot.targetKey, scaled);
          if (patched.code !== currentCode) {
            callbacks.setCode(patched.code, undefined, true);
          }
        },
      },
    );

    encoders.push(encoder);
    encoderGridEl.appendChild(encoder.element);
  }

  // --- Tabs UI ---
  const tabButtons = new Map<RackTabId, HTMLButtonElement>();
  const renderTabStyles = () => {
    for (const [id, btn] of tabButtons.entries()) {
      const active = id === activeTab;
      btn.setAttribute('aria-selected', String(active));
      btn.className = active
        ? 'hw-btn rounded py-1 border-cyan-400 bg-cyan-500/20 text-cyan-200 font-bold shadow-[0_0_8px_rgba(34,211,238,0.28)]'
        : 'hw-btn rounded py-1 text-slate-400 hover:text-slate-200';
    }
  };

  for (const tab of TABS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'tab';
    btn.dataset.rackTab = tab.id;
    btn.textContent = tab.label;
    btn.addEventListener('click', () => {
      activeTab = tab.id;
      renderTabStyles();
      refreshEncoders(true);
    });
    tabButtons.set(tab.id, btn);
    tabsHostEl.appendChild(btn);
  }
  renderTabStyles();

  // --- Refresh Encoders for Active Tab + Focused Stem ---
  const refreshEncoders = (reconfigureSpecs: boolean) => {
    if (isDraggingEncoder) return;
    const stem = getActiveStem();
    const stemLabel = stem ? stem.id.toUpperCase() : 'NO STEM';
    const stemClean = stem ? stem.id.replace(/^\$/, '') : 'global';
    stemTagEl.textContent = stemLabel;
    stemTagEl.style.color = stem?.color ?? '#f59e0b';

    const code = callbacks.getCode();
    const parsed = parseStems(code, appStore.stems.value);
    const parsedActive = stem ? parsed.find((s) => s.id === stem.id) : undefined;

    if (activeTab === 'macro') {
      contextLabelEl.textContent = 'MACRO (k1..k8)';
      const usedSet = new Set<KnobId>(parsedActive?.usedMacros ?? []);

      for (let i = 0; i < 8; i++) {
        const desc = DEFAULT_KNOBS[i];
        slotStates[i] = {
          targetKind: 'macro',
          targetKey: desc.id,
          method: desc.id,
          isKnobBound: usedSet.has(desc.id),
          gestureInjected: false,
        };
        if (reconfigureSpecs) {
          encoders[i].configure({
            id: desc.id,
            label: desc.label,
            min: desc.min,
            max: desc.max,
            defaultValue: desc.defaultValue,
            curve: desc.curve,
            unit: desc.unit,
            accentColor: desc.accent === 'amber' ? '#f59e0b' : '#22d3ee',
            badgeText: desc.id.toUpperCase(),
          });
        }
        encoders[i].setValueFromScaled(
          controlBus.getScaled(desc.id, desc.defaultValue),
          usedSet.has(desc.id),
          desc.id.toUpperCase(),
        );
      }
      return;
    }

    const tabTitle = TABS.find((t) => t.id === activeTab)?.label ?? activeTab.toUpperCase();
    let bankParams: ContextualParamSpec[] = [...CONTEXTUAL_BANKS[activeTab]];
    let bankSignature = `${activeTab}:default`;

    if (activeTab === 'fm' && stem) {
      const soundName = extractStemSoundName(code, stem.id);
      const customSynth = soundName ? pluginRegistry.getDspSynthBySoundName(soundName) : null;
      if (customSynth && customSynth.params.length > 0) {
        const pluginSpecs: ContextualParamSpec[] = customSynth.params.slice(0, 8).map((p, idx) => ({
          method: p.id,
          label: p.label,
          min: p.min,
          max: p.max,
          defaultValue: p.defaultValue,
          curve: p.curve,
          unit: p.unit ?? '',
          accent: idx % 2 === 0 ? 'amber' : 'cyan',
        }));
        const usedMethods = new Set(pluginSpecs.map((p) => p.method));
        for (const fallbackSpec of CONTEXTUAL_BANKS.fm) {
          if (pluginSpecs.length >= 8) break;
          if (!usedMethods.has(fallbackSpec.method)) {
            pluginSpecs.push(fallbackSpec);
            usedMethods.add(fallbackSpec.method);
          }
        }
        bankParams = pluginSpecs;
        bankSignature = `fm:dsp:${customSynth.id}`;
        contextLabelEl.textContent = `DSP: ${customSynth.soundName.toUpperCase()} // ${stemLabel}`;
      } else {
        contextLabelEl.textContent = `${tabTitle} // ${stemLabel}`;
      }
    } else {
      contextLabelEl.textContent = `${tabTitle} // ${stemLabel}`;
    }

    const mustReconfigure = reconfigureSpecs || bankSignature !== lastBankSignature;
    lastBankSignature = bankSignature;

    const bindings = stem ? inspectStemBindings(code, stem.id) : new Map();

    for (let i = 0; i < 8; i++) {
      const param = bankParams[i];
      const binding = bindings.get(param.method);
      const knobKey = `${stemClean}.${param.method}`;
      const accentColor = stem?.color ?? (param.accent === 'amber' ? '#f59e0b' : '#22d3ee');

      let targetKind: 'macro' | 'knob' = 'knob';
      let targetKey = knobKey;
      let isKnobBound = false;
      let isBound = false;
      let displayVal = param.defaultValue;
      let badge = stem ? stem.label : '';

      if (binding?.kind === 'macro') {
        targetKind = 'macro';
        targetKey = binding.macroId;
        displayVal = controlBus.getScaled(binding.macroId, param.defaultValue);
        isBound = true;
        badge = binding.macroId.toUpperCase();
      } else if (binding?.kind === 'knob') {
        targetKey = binding.knobKey;
        if (!controlBus.hasKey(binding.knobKey)) {
          controlBus.setScaled(binding.knobKey, binding.fallbackValue);
        }
        displayVal = controlBus.getScaled(binding.knobKey, binding.fallbackValue);
        isKnobBound = true;
        isBound = true;
        badge = 'LIVE';
      } else if (binding?.kind === 'literal') {
        displayVal = controlBus.hasKey(knobKey) ? controlBus.getScaled(knobKey) : binding.literalValue;
        isBound = true;
        badge = 'LIT';
      } else if (binding?.kind === 'expression') {
        displayVal = controlBus.hasKey(knobKey) ? controlBus.getScaled(knobKey) : param.defaultValue;
        isBound = true;
        badge = 'EXP';
      } else {
        displayVal = controlBus.getScaled(knobKey, param.defaultValue);
        isBound = false;
        badge = stem ? stem.label : '';
      }

      slotStates[i] = {
        targetKind,
        targetKey,
        method: param.method,
        isKnobBound,
        gestureInjected: false,
      };

      if (mustReconfigure) {
        encoders[i].configure({
          id: param.method,
          label: param.label,
          min: param.min,
          max: param.max,
          defaultValue: param.defaultValue,
          curve: param.curve,
          unit: param.unit,
          accentColor,
          badgeText: badge,
        });
      }
      encoders[i].setValueFromScaled(displayVal, isBound, badge);
    }
  };

  // --- 4 Vertical Channel Faders ---
  let faders: ChannelFader[] = [];
  const renderFaders = () => {
    const stems = appStore.stems.value;
    const totalPages = Math.max(1, Math.ceil(stems.length / 4));
    if (faderPage >= totalPages) faderPage = 0;

    bankToggleBtn.classList.toggle('hidden', stems.length <= 4);
    bankToggleBtn.textContent = faderPage === 0 ? '1-4' : '5-8';

    const slice = stems.slice(faderPage * 4, faderPage * 4 + 4);
    faderGridEl.innerHTML = '';
    faders = [];

    for (const stem of slice) {
      const isFocused = stem.id === appStore.activeStemId.value;
      const fader = new ChannelFader(stem, isFocused, {
        onFocusStem: (s) => callbacks.onFocusStem(s),
        onGainChange: (s, gain) => {
          orbitMixer.setGain(s.orbit, gain);
        },
        onToggleMute: (s) => {
          const next = !s.muted;
          orbitMixer.setMuted(s.orbit, next);
          appStore.stems.update((list) =>
            list.map((item) => (item.id === s.id ? { ...item, muted: next } : item)),
          );
        },
        onToggleSolo: (s) => {
          const next = !s.solo;
          orbitMixer.setSolo(s.orbit, next);
          appStore.stems.update((list) =>
            list.map((item) => (item.id === s.id ? { ...item, solo: next } : item)),
          );
        },
      });
      faders.push(fader);
      faderGridEl.appendChild(fader.element);
    }
  };

  bankToggleBtn.addEventListener('click', () => {
    faderPage = faderPage === 0 ? 1 : 0;
    renderFaders();
  });

  // --- 2x4 / 1x4 Tactile Performance Pads ---
  const mutePad = new PerfPad({
    id: 'mute',
    label: 'MUTE',
    mode: 'toggle',
    accentColor: '#f43f5e',
    onToggle: () => {
      const stem = getActiveStem();
      if (!stem) return;
      const next = !stem.muted;
      orbitMixer.setMuted(stem.orbit, next);
      appStore.stems.update((list) =>
        list.map((item) => (item.id === stem.id ? { ...item, muted: next } : item)),
      );
    },
  });

  const soloPad = new PerfPad({
    id: 'solo',
    label: 'SOLO',
    mode: 'toggle',
    accentColor: '#f59e0b',
    onToggle: () => {
      const stem = getActiveStem();
      if (!stem) return;
      const next = !stem.solo;
      orbitMixer.setSolo(stem.orbit, next);
      appStore.stems.update((list) =>
        list.map((item) => (item.id === stem.id ? { ...item, solo: next } : item)),
      );
    },
  });

  const roll16Pad = new PerfPad({
    id: 'roll-16',
    label: 'ROLL',
    sublabel: '1/16',
    mode: 'momentary',
    accentColor: '#22d3ee',
    onPress: () => punchInFx.engage('roll-16', appStore.bpm.value),
    onRelease: () => punchInFx.release('roll-16'),
  });

  const stutter32Pad = new PerfPad({
    id: 'stutter-32',
    label: 'STUT',
    sublabel: '1/32',
    mode: 'momentary',
    accentColor: '#a78bfa',
    onPress: () => punchInFx.engage('stutter-32', appStore.bpm.value),
    onRelease: () => punchInFx.release('stutter-32'),
  });

  const muteAllPad = new PerfPad({
    id: 'mute-all',
    label: 'MUTE ALL',
    mode: 'toggle',
    accentColor: '#f43f5e',
    onToggle: () => {
      allMuted = !allMuted;
      orbitMixer.muteAll(allMuted);
      appStore.stems.update((list) => list.map((item) => ({ ...item, muted: allMuted })));
    },
  });

  const clrSoloPad = new PerfPad({
    id: 'clr-solo',
    label: 'CLR SOLO',
    mode: 'toggle',
    accentColor: '#f59e0b',
    onToggle: () => {
      for (const s of appStore.stems.value) {
        orbitMixer.setSolo(s.orbit, false);
      }
      appStore.stems.update((list) => list.map((item) => ({ ...item, solo: false })));
    },
  });

  const roll8Pad = new PerfPad({
    id: 'roll-8',
    label: 'ROLL',
    sublabel: '1/8',
    mode: 'momentary',
    accentColor: '#22d3ee',
    onPress: () => punchInFx.engage('roll-8', appStore.bpm.value),
    onRelease: () => punchInFx.release('roll-8'),
  });

  const stutter24Pad = new PerfPad({
    id: 'stutter-24',
    label: 'TRIP',
    sublabel: '1/24',
    mode: 'momentary',
    accentColor: '#a78bfa',
    onPress: () => punchInFx.engage('stutter-24', appStore.bpm.value),
    onRelease: () => punchInFx.release('stutter-24'),
  });

  padRow1El.append(mutePad.element, soloPad.element, roll16Pad.element, stutter32Pad.element);
  padRow2El.append(muteAllPad.element, clrSoloPad.element, roll8Pad.element, stutter24Pad.element);

  const syncPadStates = () => {
    const stem = getActiveStem();
    const stems = appStore.stems.value;
    mutePad.setActive(Boolean(stem?.muted));
    soloPad.setActive(Boolean(stem?.solo));
    allMuted = stems.length > 0 && stems.every((s) => s.muted);
    muteAllPad.setActive(allMuted);
    clrSoloPad.setActive(stems.some((s) => s.solo));
  };

  const unsubActive = appStore.activeStemId.subscribe(() => {
    renderFaders();
    refreshEncoders(true);
    syncPadStates();
  });

  const unsubStems = appStore.stems.subscribe(() => {
    renderFaders();
    refreshEncoders(true);
    syncPadStates();
  }, true);

  const unsubPlugins = pluginRegistry.plugins.subscribe(() => {
    refreshEncoders(true);
  });

  const unsubControl = controlBus.subscribe((key, value) => {
    if (isDraggingEncoder) return;
    for (let i = 0; i < 8; i++) {
      if (slotStates[i].targetKey === key) {
        encoders[i].setValueFromScaled(value, slotStates[i].isKnobBound || slotStates[i].targetKind === 'macro');
      }
    }
  });

  return {
    updateVuMeters(): void {
      for (const fader of faders) {
        fader.updateVu(orbitMixer.readOrbitRms(fader.orbit));
      }
    },
    setTab(tab: RackTabId): void {
      activeTab = tab;
      renderTabStyles();
      refreshEncoders(true);
    },
    destroy(): void {
      unsubActive();
      unsubStems();
      unsubPlugins();
      unsubControl();
    },
  };
}
