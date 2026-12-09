import type {
  DspSynthPlugin,
  PluginParamSpec,
  VisualCartridgePlugin,
} from './pluginTypes.ts';

export type AnyDynamicPlugin = DspSynthPlugin | VisualCartridgePlugin;

function isValidParamSpec(p: unknown): p is PluginParamSpec {
  if (!p || typeof p !== 'object') return false;
  const rec = p as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(rec.id) &&
    typeof rec.label === 'string' &&
    typeof rec.min === 'number' &&
    typeof rec.max === 'number' &&
    rec.max > rec.min &&
    typeof rec.defaultValue === 'number' &&
    (rec.curve === 'linear' || rec.curve === 'log')
  );
}

/**
 * Validates that an untrusted ES module export adheres strictly to either
 * `DspSynthPlugin` or `VisualCartridgePlugin`.
 */
export function validateDynamicPlugin(candidate: unknown): AnyDynamicPlugin {
  if (!candidate || typeof candidate !== 'object') {
    throw new Error('El módulo del plugin debe exportar un objeto o factoría por defecto.');
  }

  const obj = candidate as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) {
    throw new Error('El plugin debe definir un "id" string no vacío.');
  }
  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    throw new Error('El plugin debe definir un "name" string no vacío.');
  }
  const version = typeof obj.version === 'string' && obj.version.trim() ? obj.version.trim() : '1.0.0';
  obj.version = version;

  if (obj.type === 'dsp-synth') {
    if (typeof obj.soundName !== 'string' || !/^[a-z0-9-]+$/i.test(obj.soundName.trim())) {
      throw new Error('Un plugin dsp-synth debe definir un "soundName" alfanumérico válido (ej. "supersaw").');
    }
    obj.soundName = obj.soundName.trim().toLowerCase();
    if (!Array.isArray(obj.params) || !obj.params.every(isValidParamSpec)) {
      throw new Error('Un plugin dsp-synth debe definir un array "params" con especificaciones válidas.');
    }
    if (typeof obj.trigger !== 'function') {
      throw new Error('Un plugin dsp-synth debe implementar el método trigger(time, value, onended, ctx).');
    }
    return obj as unknown as DspSynthPlugin;
  }

  if (obj.type === 'visual-cartridge') {
    if (obj.renderer !== 'canvas2d' && obj.renderer !== 'webgl2') {
      throw new Error('Un plugin visual-cartridge debe especificar renderer: "canvas2d" | "webgl2".');
    }
    if (
      typeof obj.mount !== 'function' ||
      typeof obj.render !== 'function' ||
      typeof obj.unmount !== 'function'
    ) {
      throw new Error('Un plugin visual-cartridge debe implementar mount(), render() y unmount().');
    }
    if (obj.params !== undefined && (!Array.isArray(obj.params) || !obj.params.every(isValidParamSpec))) {
      throw new Error('La propiedad opcional "params" del cartucho visual contiene entradas inválidas.');
    }
    return obj as unknown as VisualCartridgePlugin;
  }

  throw new Error('Tipo de plugin desconocido. Usa type: "dsp-synth" o "visual-cartridge".');
}

/**
 * Dynamically imports a zero-build JavaScript ES Module string via an isolated Blob URL
 * (with automatic data-URI fallback for headless Node.js test environments).
 */
export async function loadPluginFromSource(entryCode: string): Promise<AnyDynamicPlugin> {
  const trimmed = entryCode.trim();
  if (!trimmed) {
    throw new Error('El código fuente del plugin está vacío.');
  }

  // Stamp a cache-busting comment so hot-reloading edited workspace code always re-evaluates fresh
  const stampedSource = `${trimmed}\n//# sourceURL=strudel-dynamic-plugin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mjs`;

  let mod: Record<string, unknown> | null = null;

  if (typeof window !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const blob = new Blob([stampedSource], { type: 'text/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    try {
      mod = (await import(/* @vite-ignore */ blobUrl)) as Record<string, unknown>;
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  } else {
    const dataUrl = `data:text/javascript;charset=utf-8,${encodeURIComponent(stampedSource)}`;
    mod = (await import(/* @vite-ignore */ dataUrl)) as Record<string, unknown>;
  }

  const exported = mod?.default ?? mod?.plugin ?? mod?.createPlugin;
  const resolved = typeof exported === 'function' ? await (exported as () => unknown)() : exported;
  return validateDynamicPlugin(resolved);
}

const loadedWorklets = new WeakMap<AudioContext, Set<string>>();

function hashString(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

/**
 * Loads an optional sibling AudioWorklet processor script via Blob URL once per AudioContext.
 */
export async function loadWorkletFromSource(
  ac: AudioContext,
  pluginId: string,
  workletCode: string,
): Promise<void> {
  if (!workletCode.trim() || !ac.audioWorklet) return;

  let set = loadedWorklets.get(ac);
  if (!set) {
    set = new Set<string>();
    loadedWorklets.set(ac, set);
  }

  const key = `${pluginId}:${hashString(workletCode)}`;
  if (set.has(key)) return;

  const blob = new Blob([workletCode], { type: 'application/javascript' });
  const url = URL.createObjectURL(blob);
  try {
    await ac.audioWorklet.addModule(url);
    set.add(key);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Compiles an optional WebAssembly binary module for high-performance DSP plugins.
 */
export async function compileOptionalWasm(
  wasmBinary?: ArrayBuffer,
): Promise<WebAssembly.Module | undefined> {
  if (!wasmBinary || wasmBinary.byteLength === 0) return undefined;
  return WebAssembly.compile(wasmBinary);
}
