import { getAudioContext, onceEnded, registerSound } from 'superdough';
import type { PluginParamSpec } from '../plugins/pluginTypes.ts';
import { registerCustomSynthControls } from '../plugins/dspPluginHost.ts';

export const BUILTIN_ACID303_PARAMS: readonly PluginParamSpec[] = [
  { id: 'lpf', label: '303 CUTOFF', min: 80, max: 9000, defaultValue: 900, curve: 'log', unit: 'Hz' },
  { id: 'resonance', label: '303 RESO', min: 0.7, max: 20, defaultValue: 8, curve: 'linear', unit: 'Q' },
  { id: 'decay', label: 'ENV DECAY', min: 0.04, max: 1.4, defaultValue: 0.22, curve: 'log', unit: 's' },
  { id: 'accent', label: '303 ACCENT', min: 0, max: 1, defaultValue: 0.5, curve: 'linear', unit: '' },
];

function makeAcidSaturationCurve(drive = 3.2, samples = 256): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * drive);
  }
  return curve;
}

const ACID_CURVE = makeAcidSaturationCurve(2.8);

function noteToFrequency(value: Record<string, unknown>): number {
  if (typeof value.freq === 'number' && Number.isFinite(value.freq)) {
    return value.freq;
  }
  if (typeof value.note === 'number' && Number.isFinite(value.note)) {
    return 440 * Math.pow(2, (value.note - 69) / 12);
  }
  if (typeof value.note === 'string') {
    const match = /^([a-gA-G])([#b]?)(-?\d)$/.exec(value.note.trim());
    if (match) {
      const semitones: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
      const base = semitones[match[1].toLowerCase()] ?? 0;
      const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
      const octave = Number(match[3]);
      const midi = (octave + 1) * 12 + base + accidental;
      return 440 * Math.pow(2, (midi - 69) / 12);
    }
  }
  return 110;
}

/**
 * Built-in proof-of-concept custom DSP Synth registered via Superdough's `registerSound`.
 * Validates the exact host contract that Phase 4 zero-build dynamic DSP plugins will use:
 * - Invocable natively in Strudel via `.s("acid303")`
 * - Automatically routed through Strudel FX and our isolated per-stem Orbit!
 */
export function registerBuiltinDspSynths(): void {
  registerCustomSynthControls(BUILTIN_ACID303_PARAMS);
  registerSound(
    'acid303',
    (time, value, onended) => {
      const ac = getAudioContext();
      const freq = noteToFrequency(value);
      const duration = typeof value.duration === 'number' ? Math.max(0.05, value.duration) : 0.25;
      const cutoff = typeof value.lpf === 'number'
        ? value.lpf
        : typeof value.cutoff === 'number'
          ? value.cutoff
          : 900;
      const reso = typeof value.resonance === 'number'
        ? value.resonance
        : typeof value.lpq === 'number'
          ? value.lpq
          : 8;
      const decay = typeof value.decay === 'number' ? Math.max(0.03, value.decay) : 0.22;
      const accent = typeof value.accent === 'number' ? Math.min(1, Math.max(0, value.accent)) : 0.5;

      const osc = ac.createOscillator();
      osc.type = accent > 0.72 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      // Dual cascaded lowpass filters for squelchy 24dB/oct 303 character
      const filter1 = ac.createBiquadFilter();
      const filter2 = ac.createBiquadFilter();
      filter1.type = 'lowpass';
      filter2.type = 'lowpass';

      const baseCutoff = Math.max(80, Math.min(14000, cutoff));
      const peakCutoff = Math.min(16000, baseCutoff * (2.2 + accent * 2.8));
      const q = Math.max(0.7, Math.min(22, reso * 0.75));

      filter1.Q.setValueAtTime(q, time);
      filter2.Q.setValueAtTime(q * 0.6, time);
      filter1.frequency.setValueAtTime(peakCutoff, time);
      filter1.frequency.exponentialRampToValueAtTime(baseCutoff, time + decay);
      filter2.frequency.setValueAtTime(peakCutoff, time);
      filter2.frequency.exponentialRampToValueAtTime(baseCutoff, time + decay);

      const shaper = ac.createWaveShaper();
      shaper.curve = ACID_CURVE;
      shaper.oversample = '2x';

      const env = ac.createGain();
      const release = 0.04;
      const end = time + duration + release;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.42 + accent * 0.18, time + 0.006);
      env.gain.exponentialRampToValueAtTime(0.14, time + Math.min(duration, decay));
      env.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(filter1);
      filter1.connect(filter2);
      filter2.connect(shaper);
      shaper.connect(env);

      onceEnded(osc, () => {
        osc.disconnect();
        filter1.disconnect();
        filter2.disconnect();
        shaper.disconnect();
        env.disconnect();
        onended();
      });

      osc.start(time);
      osc.stop(end + 0.015);

      return {
        node: env,
        stop: (stopTime: number) => {
          try {
            osc.stop(stopTime);
          } catch {
            // already stopped
          }
        },
      };
    },
    { type: 'dsp-synth', pluginId: 'builtin:acid303' },
  );
}
