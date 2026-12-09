/**
 * Zero-Build Dynamic DSP Synth Plugin Example — JP-8000 SuperSaw Unison
 * Drop into `workspace/plugins/dsp/supersaw-unison.js` or import directly in STRUDEL AI.
 * Usage in Strudel live code:
 *   $lead: note("f3 ab3 c4 eb4").s("supersaw").detune(0.45).spread(0.8).subosc(0.35).lpf(3800)
 */

function parseNoteFreq(value) {
  if (typeof value.freq === 'number' && Number.isFinite(value.freq)) return value.freq;
  if (typeof value.note === 'number' && Number.isFinite(value.note)) {
    return 440 * Math.pow(2, (value.note - 69) / 12);
  }
  if (typeof value.note === 'string') {
    const m = /^([a-gA-G])([#b]?)(-?\d)$/.exec(value.note.trim());
    if (m) {
      const map = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
      const semi = map[m[1].toLowerCase()] ?? 0;
      const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
      const midi = (Number(m[3]) + 1) * 12 + semi + acc;
      return 440 * Math.pow(2, (midi - 69) / 12);
    }
  }
  return 220;
}

export default {
  id: 'example:supersaw',
  type: 'dsp-synth',
  soundName: 'supersaw',
  name: 'JP-8000 SuperSaw Unison',
  version: '1.0.0',
  author: 'Strudel AI Community',
  params: [
    { id: 'detune', label: 'DETUNE', min: 0.02, max: 1.0, defaultValue: 0.38, curve: 'linear', unit: '' },
    { id: 'spread', label: 'SPREAD', min: 0.0, max: 1.0, defaultValue: 0.78, curve: 'linear', unit: '' },
    { id: 'subosc', label: 'SUB OSC', min: 0.0, max: 1.0, defaultValue: 0.32, curve: 'linear', unit: '' },
    { id: 'lpf', label: 'LPF CUT', min: 140, max: 14000, defaultValue: 4200, curve: 'log', unit: 'Hz' },
    { id: 'resonance', label: 'RESO Q', min: 0.5, max: 18, defaultValue: 3.2, curve: 'linear', unit: 'Q' },
    { id: 'decay', label: 'ENV DEC', min: 0.05, max: 2.0, defaultValue: 0.42, curve: 'log', unit: 's' },
  ],

  trigger(time, value, onended, { audioContext: ac }) {
    const freq = parseNoteFreq(value);
    const dur = typeof value.duration === 'number' ? Math.max(0.05, value.duration) : 0.3;
    const detuneAmt = typeof value.detune === 'number' ? Math.max(0, Math.min(1.5, value.detune)) : 0.38;
    const spreadAmt = typeof value.spread === 'number' ? Math.max(0, Math.min(1, value.spread)) : 0.78;
    const subAmt = typeof value.subosc === 'number' ? Math.max(0, Math.min(1, value.subosc)) : 0.32;
    const cutoff = typeof value.lpf === 'number' ? Math.max(80, Math.min(16000, value.lpf)) : 4200;
    const reso = typeof value.resonance === 'number' ? Math.max(0.5, Math.min(20, value.resonance)) : 3.2;
    const decay = typeof value.decay === 'number' ? Math.max(0.04, value.decay) : 0.42;

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(reso * 0.65, time);
    filter.frequency.setValueAtTime(Math.min(17000, cutoff * 2.3), time);
    filter.frequency.exponentialRampToValueAtTime(cutoff, time + decay);

    const amp = ac.createGain();
    const release = 0.08;
    const stopAt = time + dur + release;
    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.linearRampToValueAtTime(0.28, time + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.16, time + Math.min(dur, decay));
    amp.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    filter.connect(amp);

    const offsetsCents = [-31, -13, 0, 14, 32];
    const pans = [-0.85, -0.4, 0, 0.4, 0.85];
    const oscs = [];
    const panners = [];

    for (let i = 0; i < offsetsCents.length; i++) {
      const osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(offsetsCents[i] * detuneAmt * 1.8, time);

      const panner = ac.createStereoPanner();
      panner.pan.setValueAtTime(pans[i] * spreadAmt, time);

      osc.connect(panner);
      panner.connect(filter);
      osc.start(time);
      osc.stop(stopAt + 0.02);

      oscs.push(osc);
      panners.push(panner);
    }

    let subOsc = null;
    let subGain = null;
    if (subAmt > 0.01) {
      subOsc = ac.createOscillator();
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(freq * 0.5, time);
      subGain = ac.createGain();
      subGain.gain.setValueAtTime(subAmt * 0.45, time);
      subOsc.connect(subGain);
      subGain.connect(filter);
      subOsc.start(time);
      subOsc.stop(stopAt + 0.02);
      oscs.push(subOsc);
    }

    let cleaned = false;
    oscs[0].addEventListener('ended', () => {
      if (cleaned) return;
      cleaned = true;
      for (const o of oscs) o.disconnect();
      for (const p of panners) p.disconnect();
      if (subGain) subGain.disconnect();
      filter.disconnect();
      amp.disconnect();
      onended();
    });

    return {
      node: amp,
      stop(t) {
        for (const o of oscs) {
          try {
            o.stop(t);
          } catch {
            // already stopped
          }
        }
      },
    };
  },
};
