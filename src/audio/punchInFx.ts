import type { SuperdoughController } from 'superdough';
import { createSignal } from '../state/signal.ts';
import { BEAT_REPEAT_PROCESSOR_NAME, BEAT_REPEAT_WORKLET_CODE } from './worklets/beatRepeat.worklet.ts';

export type PunchInMode = 'roll-16' | 'stutter-32' | 'roll-8' | 'stutter-24';

const SUBDIVISIONS: Record<PunchInMode, { beats: number; gate: number }> = {
  'roll-8': { beats: 0.5, gate: 1.0 },
  'roll-16': { beats: 0.25, gate: 1.0 },
  'stutter-24': { beats: 1 / 6, gate: 0.82 },
  'stutter-32': { beats: 0.125, gate: 0.72 },
};

/**
 * Inserts a zero-latency BPM-synced Beat-Repeat / Stutter AudioWorklet across the
 * Superdough master merge bus for momentary performance pad effects.
 */
export class PunchInFxEngine {
  readonly activeMode = createSignal<PunchInMode | null>(null);
  private readonly loadedContexts = new WeakSet<AudioContext>();
  private workletNode: AudioWorkletNode | null = null;
  private currentContext: AudioContext | null = null;

  async attach(ac: AudioContext, controller: SuperdoughController): Promise<void> {
    if (!ac.audioWorklet || typeof AudioWorkletNode === 'undefined') {
      return;
    }

    try {
      if (!this.loadedContexts.has(ac)) {
        const blob = new Blob([BEAT_REPEAT_WORKLET_CODE], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        try {
          await ac.audioWorklet.addModule(url);
          this.loadedContexts.add(ac);
        } finally {
          URL.revokeObjectURL(url);
        }
      }

      if (this.workletNode && this.currentContext === ac) {
        return;
      }

      this.workletNode?.disconnect();
      const node = new AudioWorkletNode(ac, BEAT_REPEAT_PROCESSOR_NAME, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      });

      // Splice cleanly between Superdough's channelMerger and destinationGain
      controller.output.channelMerger.disconnect();
      controller.output.channelMerger.connect(node);
      node.connect(controller.output.destinationGain);

      this.workletNode = node;
      this.currentContext = ac;
    } catch (err) {
      console.warn('[punchInFx] Beat-Repeat AudioWorklet unavailable, keeping dry bus:', err);
      try {
        controller.output.channelMerger.connect(controller.output.destinationGain);
      } catch {
        // already connected
      }
    }
  }

  engage(mode: PunchInMode, bpm: number): void {
    const spec = SUBDIVISIONS[mode];
    const sampleRate = this.currentContext?.sampleRate ?? 48000;
    const loopSamples = Math.round((60 / Math.max(40, bpm)) * spec.beats * sampleRate);

    this.activeMode.set(mode);
    this.workletNode?.port.postMessage({
      type: 'engage',
      loopSamples,
      stutterGate: spec.gate,
    });
  }

  updateBpm(bpm: number): void {
    const mode = this.activeMode.value;
    if (!mode) return;
    const spec = SUBDIVISIONS[mode];
    const sampleRate = this.currentContext?.sampleRate ?? 48000;
    const loopSamples = Math.round((60 / Math.max(40, bpm)) * spec.beats * sampleRate);

    this.workletNode?.port.postMessage({
      type: 'updateLoop',
      loopSamples,
      stutterGate: spec.gate,
    });
  }

  release(mode?: PunchInMode): void {
    if (mode && this.activeMode.value !== mode) return;
    if (this.activeMode.value === null) return;
    this.activeMode.set(null);
    this.workletNode?.port.postMessage({ type: 'release' });
  }
}

export const punchInFx = new PunchInFxEngine();
