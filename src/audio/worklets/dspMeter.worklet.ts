export const DSP_METER_PROCESSOR_NAME = 'strudel-ai-dsp-meter';

/**
 * Self-contained AudioWorkletProcessor script loaded dynamically via Blob URL.
 * Measures render-quantum timing jitter against the 128-sample real-time budget
 * combined with audio activity RMS, posting telemetry every ~75 quanta (~200ms).
 */
export const DSP_METER_WORKLET_CODE = `
class StrudelDspMeterProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._quanta = 0;
    this._lastTimestamp = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._accumJitter = 0;
    this._accumPeakSq = 0;
    this._smoothedLoad = 0;
  }

  process(inputs) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = now - this._lastTimestamp;
    this._lastTimestamp = now;

    const idealMs = (128 / sampleRate) * 1000;
    const jitterRatio = Math.max(0, (dt - idealMs) / Math.max(0.5, idealMs));
    this._accumJitter += Math.min(1, jitterRatio);

    let sumSq = 0;
    let count = 0;
    const input = inputs[0];
    if (input && input.length > 0) {
      for (let ch = 0; ch < input.length; ch++) {
        const channel = input[ch];
        for (let i = 0; i < channel.length; i++) {
          const s = channel[i];
          sumSq += s * s;
          count++;
        }
      }
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    this._accumPeakSq += Math.min(1, rms * 1.4);
    this._quanta++;

    if (this._quanta >= 75) {
      const avgJitter = this._accumJitter / this._quanta;
      const avgActivity = this._accumPeakSq / this._quanta;
      const rawLoad = Math.min(99, Math.max(2, avgJitter * 48 + avgActivity * 26 + 3));
      this._smoothedLoad = this._smoothedLoad * 0.45 + rawLoad * 0.55;

      this.port.postMessage({
        dspLoadPercent: Math.round(this._smoothedLoad),
        rms: avgActivity,
      });

      this._quanta = 0;
      this._accumJitter = 0;
      this._accumPeakSq = 0;
    }

    return true;
  }
}

registerProcessor('${DSP_METER_PROCESSOR_NAME}', StrudelDspMeterProcessor);
`;
