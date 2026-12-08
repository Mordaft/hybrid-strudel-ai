export const BEAT_REPEAT_PROCESSOR_NAME = 'strudel-ai-beat-repeat';

/**
 * Self-contained AudioWorkletProcessor implementing click-free BPM-synced ROLL & STUTTER.
 * Uses pre-allocated circular stereo buffers (zero heap allocations inside process()).
 */
export const BEAT_REPEAT_WORKLET_CODE = `
class StrudelBeatRepeatProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    const maxLen = Math.max(4096, Math.ceil(sampleRate * 2.5));
    this._maxLen = maxLen;
    this._bufL = new Float32Array(maxLen);
    this._bufR = new Float32Array(maxLen);
    this._writeIdx = 0;
    this._captureStart = 0;
    this._readOffset = 0;
    this._loopSamples = 1024;
    this._stutterGate = 1.0;
    this._active = false;
    this._wetMix = 0.0;

    this.port.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'engage') {
        const clamped = Math.max(128, Math.min(this._maxLen - 128, Math.round(msg.loopSamples || 1024)));
        this._loopSamples = clamped;
        this._stutterGate = typeof msg.stutterGate === 'number' ? Math.max(0.15, Math.min(1, msg.stutterGate)) : 1.0;
        this._captureStart = (this._writeIdx - clamped + this._maxLen) % this._maxLen;
        this._readOffset = 0;
        this._active = true;
      } else if (msg.type === 'updateLoop') {
        const clamped = Math.max(128, Math.min(this._maxLen - 128, Math.round(msg.loopSamples || 1024)));
        this._loopSamples = clamped;
        if (typeof msg.stutterGate === 'number') {
          this._stutterGate = Math.max(0.15, Math.min(1, msg.stutterGate));
        }
        if (this._readOffset >= clamped) {
          this._readOffset = this._readOffset % clamped;
        }
      } else if (msg.type === 'release') {
        this._active = false;
      }
    };
  }

  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (!output || output.length === 0) return true;

    const outL = output[0];
    const outR = output[1] || outL;
    const inL = input && input[0] ? input[0] : null;
    const inR = input && input[1] ? input[1] : inL;
    const blockSize = outL.length;
    const maxLen = this._maxLen;
    const fadeStep = 1 / 32;

    for (let i = 0; i < blockSize; i++) {
      const sL = inL ? inL[i] : 0;
      const sR = inR ? inR[i] : 0;

      // Always record live input so engaging a pad repeats the most recent audio slice
      this._bufL[this._writeIdx] = sL;
      this._bufR[this._writeIdx] = sR;
      this._writeIdx = (this._writeIdx + 1) % maxLen;

      if (this._active && this._wetMix < 1) {
        this._wetMix = Math.min(1, this._wetMix + fadeStep);
      } else if (!this._active && this._wetMix > 0) {
        this._wetMix = Math.max(0, this._wetMix - fadeStep);
      }

      if (this._wetMix <= 0 && !this._active) {
        outL[i] = sL;
        if (outR !== outL) outR[i] = sR;
        continue;
      }

      const readIdx = (this._captureStart + this._readOffset) % maxLen;
      let wetEnv = 1.0;
      const activeEnd = Math.max(48, Math.floor(this._loopSamples * this._stutterGate));
      if (this._readOffset >= activeEnd) {
        wetEnv = 0.0;
      } else if (this._readOffset < 24) {
        wetEnv = this._readOffset / 24;
      } else if (this._readOffset > activeEnd - 24) {
        wetEnv = (activeEnd - this._readOffset) / 24;
      }

      const dryMix = 1 - this._wetMix;
      const wetGain = wetEnv * this._wetMix;
      outL[i] = sL * dryMix + this._bufL[readIdx] * wetGain;
      if (outR !== outL) {
        outR[i] = sR * dryMix + this._bufR[readIdx] * wetGain;
      }

      this._readOffset++;
      if (this._readOffset >= this._loopSamples) {
        this._readOffset = 0;
      }
    }

    return true;
  }
}

registerProcessor('${BEAT_REPEAT_PROCESSOR_NAME}', StrudelBeatRepeatProcessor);
`;
