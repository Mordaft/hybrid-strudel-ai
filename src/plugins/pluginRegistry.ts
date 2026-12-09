import { createSignal } from '../state/signal.ts';
import { db, type PluginRecord, type PluginType } from '../storage/db.ts';
import type {
  DspSynthPlugin,
  PluginParamSpec,
  VisualCartridgePlugin,
} from './pluginTypes.ts';
import { loadPluginFromSource, type AnyDynamicPlugin } from './pluginLoader.ts';
import { dspPluginHost } from './dspPluginHost.ts';
import { BUILTIN_ACID303_PARAMS } from '../audio/builtinSynths.ts';
import type { TftHostHandle } from '../tft/tftHost.ts';

export interface ManagedPluginSummary {
  id: string;
  type: PluginType;
  name: string;
  version: string;
  author?: string;
  soundName?: string;
  renderer?: 'canvas2d' | 'webgl2';
  params: readonly PluginParamSpec[];
  source: 'builtin' | 'workspace' | 'imported';
  enabled: boolean;
  error?: string;
  updatedAt: number;
}

export class PluginRegistry {
  readonly plugins = createSignal<ManagedPluginSummary[]>([]);
  private readonly loadedInstances = new Map<string, AnyDynamicPlugin>();
  private readonly errors = new Map<string, string>();
  private tftHost: TftHostHandle | null = null;
  private onFaultNotice?: (msg: string) => void;

  constructor() {
    dspPluginHost.setFaultHandler((pluginId, errMsg) => {
      this.errors.set(pluginId, errMsg);
      void db.plugins.update(pluginId, { enabled: false }).then(() => this.emitSnapshot());
      this.onFaultNotice?.(`Fault Guard DSP: plugin "${pluginId}" desactivado tras excepción (${errMsg}).`);
    });
  }

  attachTftHost(host: TftHostHandle): void {
    this.tftHost = host;
    // Register any already-loaded enabled visual cartridges into the newly mounted TFT host
    for (const instance of this.loadedInstances.values()) {
      if (instance.type === 'visual-cartridge') {
        this.tftHost.registerCartridge(instance);
      }
    }
  }

  setFaultNoticeHandler(cb: (msg: string) => void): void {
    this.onFaultNotice = cb;
  }

  /**
   * Restores all dynamic plugins persisted in Dexie on application startup.
   */
  async restoreFromDexie(): Promise<void> {
    const records = await db.plugins.toArray();
    for (const rec of records) {
      if (!rec.enabled) continue;
      try {
        await this.activateRecord(rec, false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.errors.set(rec.id, msg);
      }
    }
    await this.emitSnapshot();
  }

  /**
   * Loads, validates, persists, and hot-mounts a zero-build dynamic plugin (DSP synth or TFT cartridge).
   */
  async installOrUpdateFromSource(params: {
    entryCode: string;
    workletCode?: string;
    wasmBinary?: ArrayBuffer;
    source: 'workspace' | 'imported';
    enabled?: boolean;
    autoSelectVisual?: boolean;
  }): Promise<AnyDynamicPlugin> {
    const plugin = await loadPluginFromSource(params.entryCode);
    const enabled = params.enabled ?? true;
    const now = Date.now();

    const record: PluginRecord = {
      id: plugin.id,
      type: plugin.type,
      name: plugin.name,
      version: plugin.version,
      source: params.source,
      enabled,
      entryCode: params.entryCode,
      workletCode: params.workletCode,
      wasmBinary: params.wasmBinary,
      updatedAt: now,
    };

    await db.plugins.put(record);
    this.errors.delete(plugin.id);

    if (enabled) {
      await this.mountPluginInstance(plugin, record, params.autoSelectVisual ?? false);
    } else {
      this.unmountPluginInstance(plugin.id, plugin.type);
    }

    await this.emitSnapshot();
    return plugin;
  }

  async setPluginEnabled(pluginId: string, enabled: boolean): Promise<void> {
    const rec = await db.plugins.get(pluginId);
    if (!rec) return;

    rec.enabled = enabled;
    rec.updatedAt = Date.now();
    await db.plugins.put(rec);

    if (enabled) {
      this.errors.delete(pluginId);
      await this.activateRecord(rec, rec.type === 'visual-cartridge');
    } else {
      this.unmountPluginInstance(rec.id, rec.type);
    }

    await this.emitSnapshot();
  }

  async removePlugin(pluginId: string): Promise<void> {
    const rec = await db.plugins.get(pluginId);
    if (rec) {
      this.unmountPluginInstance(rec.id, rec.type);
      await db.plugins.delete(pluginId);
    }
    this.errors.delete(pluginId);
    await this.emitSnapshot();
  }

  /**
   * Returns all active custom DSP synths (built-in `acid303` + dynamic user plugins)
   * for AI prompt generation and CodeMirror / Rack awareness.
   */
  getActiveDspSynthSummaries(): Array<{
    id: string;
    name: string;
    soundName: string;
    params: readonly PluginParamSpec[];
  }> {
    const list: Array<{
      id: string;
      name: string;
      soundName: string;
      params: readonly PluginParamSpec[];
    }> = [
      {
        id: 'builtin:acid303',
        name: 'Acid 303 Bassline (Built-in)',
        soundName: 'acid303',
        params: BUILTIN_ACID303_PARAMS,
      },
    ];

    for (const dyn of dspPluginHost.getActivePlugins()) {
      list.push({
        id: dyn.id,
        name: dyn.name,
        soundName: dyn.soundName,
        params: dyn.params,
      });
    }
    return list;
  }

  getDspSynthBySoundName(soundName: string): {
    id: string;
    name: string;
    soundName: string;
    params: readonly PluginParamSpec[];
  } | null {
    const clean = soundName.trim().toLowerCase();
    if (clean === 'acid303') {
      return {
        id: 'builtin:acid303',
        name: 'Acid 303',
        soundName: 'acid303',
        params: BUILTIN_ACID303_PARAMS,
      };
    }
    const found = dspPluginHost.getBySoundName(clean);
    if (!found) return null;
    return {
      id: found.id,
      name: found.name,
      soundName: found.soundName,
      params: found.params,
    };
  }

  private async activateRecord(rec: PluginRecord, autoSelectVisual: boolean): Promise<void> {
    const plugin = await loadPluginFromSource(rec.entryCode);
    await this.mountPluginInstance(plugin, rec, autoSelectVisual);
  }

  private async mountPluginInstance(
    plugin: AnyDynamicPlugin,
    rec: PluginRecord,
    autoSelectVisual: boolean,
  ): Promise<void> {
    this.loadedInstances.set(plugin.id, plugin);

    if (plugin.type === 'dsp-synth') {
      await dspPluginHost.registerDspPlugin(plugin as DspSynthPlugin, {
        workletCode: rec.workletCode,
        wasmBinary: rec.wasmBinary,
      });
    } else if (plugin.type === 'visual-cartridge') {
      const cartridge = plugin as VisualCartridgePlugin;
      this.tftHost?.registerCartridge(cartridge);
      if (autoSelectVisual) {
        this.tftHost?.selectCartridge(cartridge.id);
      }
    }
  }

  private unmountPluginInstance(pluginId: string, type: PluginType): void {
    if (type === 'dsp-synth') {
      dspPluginHost.unregisterDspPlugin(pluginId);
    } else if (type === 'visual-cartridge') {
      this.tftHost?.unregisterCartridge(pluginId);
    }
    this.loadedInstances.delete(pluginId);
  }

  async emitSnapshot(): Promise<ManagedPluginSummary[]> {
    const builtins: ManagedPluginSummary[] = [
      {
        id: 'builtin:acid303',
        type: 'dsp-synth',
        name: 'Acid 303 Bassline',
        version: '1.0.0',
        author: 'Strudel AI',
        soundName: 'acid303',
        params: BUILTIN_ACID303_PARAMS,
        source: 'builtin',
        enabled: true,
        updatedAt: 0,
      },
      {
        id: 'builtin:tft-groovebox',
        type: 'visual-cartridge',
        name: 'GROOVEBOX TFT (4-VIEW)',
        version: '1.0.0',
        author: 'Strudel AI',
        renderer: 'canvas2d',
        params: [],
        source: 'builtin',
        enabled: true,
        updatedAt: 0,
      },
      {
        id: 'builtin:spectrum-matrix',
        type: 'visual-cartridge',
        name: 'SPECTRUM + STEM MATRIX',
        version: '1.0.0',
        author: 'Strudel AI',
        renderer: 'canvas2d',
        params: [],
        source: 'builtin',
        enabled: true,
        updatedAt: 0,
      },
    ];

    const records = await db.plugins.toArray();
    records.sort((a, b) => b.updatedAt - a.updatedAt);

    const dynamicSummaries: ManagedPluginSummary[] = records.map((rec) => {
      const loaded = this.loadedInstances.get(rec.id);
      return {
        id: rec.id,
        type: rec.type,
        name: loaded?.name ?? rec.name,
        version: loaded?.version ?? rec.version,
        author: loaded?.author,
        soundName: loaded?.type === 'dsp-synth' ? loaded.soundName : undefined,
        renderer: loaded?.type === 'visual-cartridge' ? loaded.renderer : undefined,
        params: loaded?.params ?? [],
        source: rec.source,
        enabled: rec.enabled,
        error: this.errors.get(rec.id),
        updatedAt: rec.updatedAt,
      };
    });

    const combined = [...builtins, ...dynamicSummaries];
    this.plugins.set(combined);
    return combined;
  }
}

export const pluginRegistry = new PluginRegistry();
