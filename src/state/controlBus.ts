/**
 * ControlBus — Zero-allocation high-frequency parameter store bridging UI/MIDI -> Strudel ref().
 *
 * Layer 1 (ControlBus + Strudel ref()): macro knobs k1..k8 and contextual per-stem params
 *   read live at event query time without ever re-transpiling or re-evaluating user code.
 * Layer 2 (OrbitMixer AudioParams): 0ms continuous gain, mute/solo, and per-stem VU metering.
 */

export interface KnobDescriptor {
  id: `k${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;
  index: number;
  label: string;
  min: number;
  max: number;
  defaultValue: number;
  curve: 'linear' | 'log';
  unit: string;
  accent: 'cyan' | 'amber';
}

export const DEFAULT_KNOBS: readonly KnobDescriptor[] = [
  { id: 'k1', index: 0, label: 'MORPH', min: 0, max: 1, defaultValue: 0.45, curve: 'linear', unit: '', accent: 'cyan' },
  { id: 'k2', index: 1, label: 'TIMBRE', min: 0.5, max: 8, defaultValue: 2, curve: 'linear', unit: 'x', accent: 'cyan' },
  { id: 'k3', index: 2, label: 'FM DEPTH', min: 0, max: 12, defaultValue: 2.5, curve: 'linear', unit: '', accent: 'cyan' },
  { id: 'k4', index: 3, label: 'DECAY', min: 0.02, max: 1.5, defaultValue: 0.28, curve: 'log', unit: 's', accent: 'amber' },
  { id: 'k5', index: 4, label: 'CUTOFF', min: 120, max: 9000, defaultValue: 1400, curve: 'log', unit: 'Hz', accent: 'amber' },
  { id: 'k6', index: 5, label: 'RESO', min: 0.5, max: 20, defaultValue: 6, curve: 'linear', unit: 'Q', accent: 'cyan' },
  { id: 'k7', index: 6, label: 'REVERB', min: 0, max: 0.95, defaultValue: 0.25, curve: 'linear', unit: '', accent: 'cyan' },
  { id: 'k8', index: 7, label: 'DELAY', min: 0, max: 0.85, defaultValue: 0.35, curve: 'linear', unit: '', accent: 'cyan' },
] as const;

export type KnobId = KnobDescriptor['id'];
export type ControlBusListener = (key: string, value: number, normalized: number) => void;

export function normalizedToScaled(norm: number, min: number, max: number, curve: 'linear' | 'log'): number {
  const clamped = Math.min(1, Math.max(0, norm));
  if (curve === 'log' && min > 0 && max > min) {
    const ratio = max / min;
    return min * Math.pow(ratio, clamped);
  }
  return min + (max - min) * clamped;
}

export function scaledToNormalized(val: number, min: number, max: number, curve: 'linear' | 'log'): number {
  const clamped = Math.min(max, Math.max(min, val));
  if (curve === 'log' && min > 0 && max > min) {
    return Math.log(clamped / min) / Math.log(max / min);
  }
  return max === min ? 0 : (clamped - min) / (max - min);
}

export class ControlBus {
  /** Normalized 0..1 values for k1..k8 (direct typed array for VisualFrameState / zero GC) */
  readonly normalized = new Float32Array(8);
  /** Scaled musical values for k1..k8 */
  readonly scaled = new Float32Array(8);
  /** Arbitrary named parameters (e.g. "bass.lpf", "acid303.accent") */
  private readonly named = new Map<string, number>();
  private readonly descriptors = new Map<string, KnobDescriptor>();
  private readonly listeners = new Set<ControlBusListener>();

  constructor(knobs: readonly KnobDescriptor[] = DEFAULT_KNOBS) {
    for (const k of knobs) {
      this.descriptors.set(k.id, k);
      const norm = scaledToNormalized(k.defaultValue, k.min, k.max, k.curve);
      this.normalized[k.index] = norm;
      this.scaled[k.index] = k.defaultValue;
      this.named.set(k.id, k.defaultValue);
    }
  }

  getDescriptors(): KnobDescriptor[] {
    return Array.from(this.descriptors.values()).sort((a, b) => a.index - b.index);
  }

  getDescriptor(id: KnobId): KnobDescriptor {
    const desc = this.descriptors.get(id);
    if (!desc) throw new Error(`Unknown knob descriptor: ${id}`);
    return desc;
  }

  getScaled(key: string, fallback = 0): number {
    const desc = this.descriptors.get(key);
    if (desc) return this.scaled[desc.index];
    return this.named.get(key) ?? fallback;
  }

  hasKey(key: string): boolean {
    return this.descriptors.has(key) || this.named.has(key);
  }

  entries(): IterableIterator<[string, number]> {
    return this.named.entries();
  }

  getNormalized(id: KnobId): number {
    const desc = this.descriptors.get(id);
    return desc ? this.normalized[desc.index] : 0;
  }

  setNormalized(id: KnobId, norm: number): number {
    const desc = this.getDescriptor(id);
    const clamped = Math.min(1, Math.max(0, norm));
    const val = normalizedToScaled(clamped, desc.min, desc.max, desc.curve);
    this.normalized[desc.index] = clamped;
    this.scaled[desc.index] = val;
    this.named.set(id, val);
    this.emit(id, val, clamped);
    return val;
  }

  setScaled(key: string, value: number): void {
    const desc = this.descriptors.get(key);
    if (desc) {
      const clamped = Math.min(desc.max, Math.max(desc.min, value));
      const norm = scaledToNormalized(clamped, desc.min, desc.max, desc.curve);
      this.normalized[desc.index] = norm;
      this.scaled[desc.index] = clamped;
      this.named.set(key, clamped);
      this.emit(key, clamped, norm);
      return;
    }
    this.named.set(key, value);
    this.emit(key, value, value);
  }

  resetKnob(id: KnobId): number {
    const desc = this.getDescriptor(id);
    this.setScaled(id, desc.defaultValue);
    return desc.defaultValue;
  }

  subscribe(listener: ControlBusListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(key: string, value: number, normalized: number): void {
    for (const listener of this.listeners) {
      listener(key, value, normalized);
    }
  }
}

export const controlBus = new ControlBus();
