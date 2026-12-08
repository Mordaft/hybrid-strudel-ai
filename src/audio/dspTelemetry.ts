import { appStore } from '../state/appStore.ts';
import { audioBufferCache } from '../storage/audioBufferCache.ts';
import { DSP_METER_PROCESSOR_NAME, DSP_METER_WORKLET_CODE } from './worklets/dspMeter.worklet.ts';

interface PerformanceMemory {
  usedJSHeapSize?: number;
}

/**
 * Attaches an AudioWorkletNode probe onto the master destination gain node to
 * measure real-time audio render load and JS/audio memory telemetry.
 */
export class DspTelemetryMonitor {
  private readonly loadedContexts = new WeakSet<AudioContext>();
  private workletNode: AudioWorkletNode | null = null;
  private silentSink: GainNode | null = null;

  async attach(ac: AudioContext, sourceNode: AudioNode): Promise<void> {
    if (!ac.audioWorklet || typeof AudioWorkletNode === 'undefined') {
      return;
    }

    try {
      if (!this.loadedContexts.has(ac)) {
        const blob = new Blob([DSP_METER_WORKLET_CODE], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        try {
          await ac.audioWorklet.addModule(url);
          this.loadedContexts.add(ac);
        } finally {
          URL.revokeObjectURL(url);
        }
      }

      this.workletNode?.disconnect();
      this.silentSink?.disconnect();

      const node = new AudioWorkletNode(ac, DSP_METER_PROCESSOR_NAME, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      });

      // Connect through a zero-gain sink to ac.destination so Chromium keeps invoking process()
      const sink = ac.createGain();
      sink.gain.value = 0;

      sourceNode.connect(node);
      node.connect(sink);
      sink.connect(ac.destination);

      node.port.onmessage = (ev: MessageEvent<{ dspLoadPercent?: number }>) => {
        const load = typeof ev.data?.dspLoadPercent === 'number' ? ev.data.dspLoadPercent : 0;
        const mem = (performance as unknown as { memory?: PerformanceMemory }).memory;
        const heapMb =
          typeof mem?.usedJSHeapSize === 'number'
            ? Math.round(mem.usedJSHeapSize / (1024 * 1024))
            : Math.round(audioBufferCache.sizeBytes / (1024 * 1024)) || null;

        appStore.telemetry.update((prev) => ({
          ...prev,
          dspLoadPercent: load,
          heapMb,
        }));
      };

      this.workletNode = node;
      this.silentSink = sink;
    } catch (err) {
      console.warn('[dspTelemetry] AudioWorklet unavailable, telemetry degraded gracefully:', err);
    }
  }
}

export const dspTelemetry = new DspTelemetryMonitor();
