import { evalScope, isControlName, registerControl, silence } from '@strudel/core';
import { getAudioContext, registerSound, soundMap } from 'superdough';
import type { DspSynthPlugin, PluginParamSpec } from './pluginTypes.ts';
import { compileOptionalWasm, loadWorkletFromSource } from './pluginLoader.ts';

export interface ActiveDspRegistration {
  plugin: DspSynthPlugin;
  workletCode?: string;
  wasmBinary?: ArrayBuffer;
  faultReason?: string;
}

/**
 * Registers any novel parameter names (`detune`, `spread`, `subosc`, `accent`, `fold`, etc.)
 * as first-class Strudel pattern methods & global scope functions without colliding with
 * built-in controls or Pattern.prototype combinators (`sub`, `add`, `fast`, `slow`, etc.).
 */
export function registerCustomSynthControls(
  params: readonly Pick<PluginParamSpec, 'id'>[],
): Record<string, unknown> {
  const newControlsBag: Record<string, unknown> = {};
  const patternProto = Object.getPrototypeOf(silence) as Record<string, unknown>;

  for (const param of params) {
    const name = param.id.trim();
    if (!name || !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name)) continue;
    if (isControlName(name) || name in patternProto) continue;
    try {
      Object.assign(newControlsBag, registerControl(name));
    } catch {
      // Ignore read-only prototype properties on Pattern
    }
  }
  if (Object.keys(newControlsBag).length > 0) {
    void evalScope(newControlsBag);
  }
  return newControlsBag;
}

export class DspPluginHost {
  private readonly active = new Map<string, ActiveDspRegistration>();
  private onFaultCallback?: (pluginId: string, errorMessage: string) => void;

  setFaultHandler(cb: (pluginId: string, errorMessage: string) => void): void {
    this.onFaultCallback = cb;
  }

  getActivePlugins(): DspSynthPlugin[] {
    return Array.from(this.active.values())
      .filter((entry) => !entry.faultReason)
      .map((entry) => entry.plugin);
  }

  getBySoundName(soundName: string): DspSynthPlugin | undefined {
    const target = soundName.trim().toLowerCase();
    for (const entry of this.active.values()) {
      if (!entry.faultReason && entry.plugin.soundName.toLowerCase() === target) {
        return entry.plugin;
      }
    }
    return undefined;
  }

  async registerDspPlugin(
    plugin: DspSynthPlugin,
    options?: {
      workletCode?: string;
      wasmBinary?: ArrayBuffer;
    },
  ): Promise<void> {
    // Clean up any prior registration under the same plugin ID
    if (this.active.has(plugin.id)) {
      this.unregisterDspPlugin(plugin.id);
    }

    registerCustomSynthControls(plugin.params);

    const wasmBinary = options?.wasmBinary;
    const workletCode = options?.workletCode;
    const wasmModule = await compileOptionalWasm(wasmBinary);

    const initializedContexts = new WeakSet<AudioContext>();
    let initPromise: Promise<void> | null = null;

    const ensureContextInitialized = async (ac: AudioContext) => {
      if (initializedContexts.has(ac)) return;
      if (!initPromise) {
        initPromise = (async () => {
          if (workletCode) {
            await loadWorkletFromSource(ac, plugin.id, workletCode);
          }
          await plugin.init?.({ audioContext: ac, wasmBinary, wasmModule });
          initializedContexts.add(ac);
        })().finally(() => {
          initPromise = null;
        });
      }
      await initPromise;
    };

    const entry: ActiveDspRegistration = {
      plugin,
      workletCode,
      wasmBinary,
    };
    this.active.set(plugin.id, entry);

    const handleFault = (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      entry.faultReason = msg;
      this.unregisterDspPlugin(plugin.id);
      this.onFaultCallback?.(plugin.id, msg);
    };

    registerSound(
      plugin.soundName,
      (time, value, onended) => {
        if (entry.faultReason) {
          onended();
          return undefined;
        }

        const ac = getAudioContext();

        const invokeTrigger = () => {
          try {
            return plugin.trigger(time, value, onended, {
              audioContext: ac,
              wasmBinary,
              wasmModule,
            });
          } catch (err) {
            onended();
            handleFault(err);
            return undefined;
          }
        };

        if (initializedContexts.has(ac) || (!workletCode && !plugin.init)) {
          initializedContexts.add(ac);
          return invokeTrigger();
        }

        return ensureContextInitialized(ac)
          .then(() => invokeTrigger())
          .catch((err) => {
            onended();
            handleFault(err);
            return undefined;
          });
      },
      {
        type: 'dsp-synth',
        pluginId: plugin.id,
        soundName: plugin.soundName,
      },
    );
  }

  unregisterDspPlugin(pluginId: string): void {
    const existing = this.active.get(pluginId);
    if (!existing) return;

    try {
      existing.plugin.dispose?.();
    } catch {
      // Ignore dispose errors on unload
    }

    const currentMap = { ...soundMap.get() } as Record<
      string,
      { data?: { pluginId?: string } } | undefined
    >;
    const soundKey = existing.plugin.soundName.toLowerCase();
    if (currentMap[soundKey]?.data?.pluginId === pluginId) {
      delete currentMap[soundKey];
      soundMap.set(currentMap);
    }

    this.active.delete(pluginId);
  }
}

export const dspPluginHost = new DspPluginHost();
