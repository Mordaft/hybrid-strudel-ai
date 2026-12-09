import { getAudioContext } from 'superdough';
import { appStore } from '../state/appStore.ts';
import { controlBus, DEFAULT_KNOBS, type KnobId } from '../state/controlBus.ts';
import { orbitMixer } from '../audio/orbitMixer.ts';
import { punchInFx, type PunchInMode } from '../audio/punchInFx.ts';
import { pluginRegistry } from '../plugins/pluginRegistry.ts';

export type MidiTargetCategory = 'macro' | 'mixer' | 'transport' | 'fx' | 'ai' | 'dsp';
export type MidiTargetKind = 'continuous' | 'trigger' | 'momentary';

export interface MidiTargetSpec {
  id: string;
  category: MidiTargetCategory;
  label: string;
  kind: MidiTargetKind;
  getNormalized?: () => number;
  apply: (normalized: number, pressed?: boolean) => void;
}

export interface MidiTargetHostActions {
  onPlay: () => void;
  onStop: () => void;
  onPause: () => void;
  onTapTempo: () => void;
  onSetBpm: (bpm: number) => void;
  onAiMutate: () => void;
  onAiGenerate: () => void;
}

const SCALE_INTERVALS: Record<string, readonly number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9],
};

const ROOT_OFFSETS: Record<string, number> = {
  c: 0, 'c#': 1, db: 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5,
  'f#': 6, gb: 6, g: 7, 'g#': 8, ab: 8, a: 9, 'a#': 10, bb: 10, b: 11,
};

/**
 * Quantizes any raw MIDI note (0..127) to the nearest scale degree of the global `KEY` (e.g. `F:minor`).
 */
export function quantizeMidiNoteToScale(midiNote: number, keySpec: string): number {
  const [rawRoot = 'f', rawMode = 'minor'] = keySpec.toLowerCase().split(':');
  const rootSemi = ROOT_OFFSETS[rawRoot.trim()] ?? 5;
  const intervals = SCALE_INTERVALS[rawMode.trim()] ?? SCALE_INTERVALS.minor;

  const pitchClass = (((midiNote - rootSemi) % 12) + 12) % 12;
  let bestDiff = 12;
  for (const deg of intervals) {
    const d1 = deg - pitchClass;
    const d2 = d1 > 6 ? d1 - 12 : d1 < -6 ? d1 + 12 : d1;
    if (Math.abs(d2) < Math.abs(bestDiff)) {
      bestDiff = d2;
    }
  }
  return Math.max(0, Math.min(127, midiNote + bestDiff));
}

/**
 * Plays a low-latency audition voice when live MIDI keyboard notes arrive.
 */
export function triggerLiveMidiNoteAudition(
  midiNote: number,
  velocityNorm: number,
  quantizeToKey = true,
): number {
  const finalNote = quantizeToKey
    ? quantizeMidiNoteToScale(midiNote, appStore.key.value)
    : midiNote;

  try {
    const ac = getAudioContext();
    if (ac.state === 'suspended') {
      void ac.resume();
    }
    const now = ac.currentTime;
    const freq = 440 * Math.pow(2, (finalNote - 69) / 12);

    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      Math.max(250, Math.min(9000, controlBus.getScaled('k5', 1800) * (0.6 + velocityNorm))),
      now,
    );
    filter.Q.setValueAtTime(Math.min(14, controlBus.getScaled('k6', 4)), now);

    const gain = ac.createGain();
    const peak = Math.max(0.05, Math.min(0.32, velocityNorm * 0.28));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);

    osc.start(now);
    osc.stop(now + 0.36);
    osc.addEventListener('ended', () => {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    });
  } catch {
    // Headless / AudioContext not unlocked yet
  }
  return finalNote;
}

export class MidiTargetRegistry {
  private readonly targets = new Map<string, MidiTargetSpec>();
  private hostActions: MidiTargetHostActions = {
    onPlay: () => {},
    onStop: () => {},
    onPause: () => {},
    onTapTempo: () => {},
    onSetBpm: (bpm) => appStore.bpm.set(bpm),
    onAiMutate: () => {},
    onAiGenerate: () => {},
  };

  constructor() {
    this.registerCoreTargets();
    pluginRegistry.plugins.subscribe(() => {
      this.syncDynamicDspTargets();
    }, true);
  }

  bindHostActions(actions: MidiTargetHostActions): void {
    this.hostActions = actions;
  }

  get(targetId: string): MidiTargetSpec | undefined {
    return this.targets.get(targetId);
  }

  listAll(): MidiTargetSpec[] {
    return Array.from(this.targets.values());
  }

  private registerCoreTargets(): void {
    // 1. Macro Encoders K1..K8
    for (const desc of DEFAULT_KNOBS) {
      const id = `knob.${desc.id}`;
      this.targets.set(id, {
        id,
        category: 'macro',
        label: `${desc.id.toUpperCase()} · ${desc.label}`,
        kind: 'continuous',
        getNormalized: () => controlBus.getNormalized(desc.id as KnobId),
        apply: (norm) => {
          controlBus.setNormalized(desc.id as KnobId, norm);
        },
      });
    }

    // 2. Orbit Mixer Stems 1..8 (Gain, Mute, Solo)
    for (let orbit = 1; orbit <= 8; orbit++) {
      this.targets.set(`stem.${orbit}.gain`, {
        id: `stem.${orbit}.gain`,
        category: 'mixer',
        label: `Orbit ${orbit} · Fader Gain`,
        kind: 'continuous',
        getNormalized: () => {
          const stem = appStore.stems.value.find((s) => s.orbit === orbit);
          return stem ? Math.min(1, Math.max(0, stem.gain / 1.25)) : 0.8;
        },
        apply: (norm) => {
          const gain = Math.max(0, Math.min(1.25, norm * 1.25));
          orbitMixer.setGain(orbit, gain);
          appStore.stems.update((list) =>
            list.map((s) => (s.orbit === orbit ? { ...s, gain } : s)),
          );
        },
      });

      this.targets.set(`stem.${orbit}.mute`, {
        id: `stem.${orbit}.mute`,
        category: 'mixer',
        label: `Orbit ${orbit} · Mute Toggle`,
        kind: 'trigger',
        apply: (_norm, pressed) => {
          if (pressed === false) return;
          const stem = appStore.stems.value.find((s) => s.orbit === orbit);
          const next = stem ? !stem.muted : true;
          orbitMixer.setMuted(orbit, next);
          appStore.stems.update((list) =>
            list.map((s) => (s.orbit === orbit ? { ...s, muted: next } : s)),
          );
        },
      });

      this.targets.set(`stem.${orbit}.solo`, {
        id: `stem.${orbit}.solo`,
        category: 'mixer',
        label: `Orbit ${orbit} · Solo Toggle`,
        kind: 'trigger',
        apply: (_norm, pressed) => {
          if (pressed === false) return;
          const stem = appStore.stems.value.find((s) => s.orbit === orbit);
          const next = stem ? !stem.solo : true;
          orbitMixer.setSolo(orbit, next);
          appStore.stems.update((list) =>
            list.map((s) => (s.orbit === orbit ? { ...s, solo: next } : s)),
          );
        },
      });
    }

    // 3. Transport Controls
    this.targets.set('transport.play', {
      id: 'transport.play',
      category: 'transport',
      label: 'Transport · Play / Eval',
      kind: 'trigger',
      apply: (_n, pressed) => {
        if (pressed !== false) this.hostActions.onPlay();
      },
    });
    this.targets.set('transport.stop', {
      id: 'transport.stop',
      category: 'transport',
      label: 'Transport · Stop',
      kind: 'trigger',
      apply: (_n, pressed) => {
        if (pressed !== false) this.hostActions.onStop();
      },
    });
    this.targets.set('transport.pause', {
      id: 'transport.pause',
      category: 'transport',
      label: 'Transport · Pause',
      kind: 'trigger',
      apply: (_n, pressed) => {
        if (pressed !== false) this.hostActions.onPause();
      },
    });
    this.targets.set('transport.tap', {
      id: 'transport.tap',
      category: 'transport',
      label: 'Transport · Tap Tempo',
      kind: 'trigger',
      apply: (_n, pressed) => {
        if (pressed !== false) this.hostActions.onTapTempo();
      },
    });
    this.targets.set('transport.bpm', {
      id: 'transport.bpm',
      category: 'transport',
      label: 'Transport · BPM (40..240)',
      kind: 'continuous',
      getNormalized: () => (appStore.bpm.value - 40) / 200,
      apply: (norm) => {
        this.hostActions.onSetBpm(Math.round(40 + norm * 200));
      },
    });

    // 4. Punch-In Performance FX Pads
    const fxPads: Array<{ id: string; fx: PunchInMode; label: string }> = [
      { id: 'fx.roll-16', fx: 'roll-16', label: 'FX Pad · ROLL 1/16' },
      { id: 'fx.roll-8', fx: 'roll-8', label: 'FX Pad · ROLL 1/8' },
      { id: 'fx.stutter-32', fx: 'stutter-32', label: 'FX Pad · STUTTER 1/32' },
      { id: 'fx.stutter-24', fx: 'stutter-24', label: 'FX Pad · TRIP 1/24' },
    ];
    for (const pad of fxPads) {
      this.targets.set(pad.id, {
        id: pad.id,
        category: 'fx',
        label: pad.label,
        kind: 'momentary',
        apply: (_norm, pressed) => {
          if (pressed) {
            punchInFx.engage(pad.fx, appStore.bpm.value);
          } else {
            punchInFx.release(pad.fx);
          }
        },
      });
    }

    // 5. AI Live Performance Triggers
    this.targets.set('ai.mutate', {
      id: 'ai.mutate',
      category: 'ai',
      label: 'AI · Mutate Active Stem',
      kind: 'trigger',
      apply: (_n, pressed) => {
        if (pressed !== false) this.hostActions.onAiMutate();
      },
    });
    this.targets.set('ai.generate', {
      id: 'ai.generate',
      category: 'ai',
      label: 'AI · Generate Block',
      kind: 'trigger',
      apply: (_n, pressed) => {
        if (pressed !== false) this.hostActions.onAiGenerate();
      },
    });
  }

  /**
   * Automatically registers controllable MIDI targets for every active DSP Synth plugin's parameters.
   */
  syncDynamicDspTargets(): void {
    for (const key of Array.from(this.targets.keys())) {
      if (key.startsWith('dsp.')) {
        this.targets.delete(key);
      }
    }

    const synths = pluginRegistry.getActiveDspSynthSummaries();
    for (const synth of synths) {
      for (const param of synth.params) {
        const targetId = `dsp.${synth.soundName}.${param.id}`;
        this.targets.set(targetId, {
          id: targetId,
          category: 'dsp',
          label: `DSP ${synth.soundName.toUpperCase()} · ${param.label}`,
          kind: 'continuous',
          getNormalized: () => {
            const activeClean = (appStore.activeStemId.value ?? synth.soundName).replace(/^\$/, '');
            const key = `${activeClean}.${param.id}`;
            const cur = controlBus.getScaled(key, param.defaultValue);
            if (param.curve === 'log' && param.min > 0) {
              return Math.log(Math.max(param.min, cur) / param.min) / Math.log(param.max / param.min);
            }
            return (cur - param.min) / (param.max - param.min);
          },
          apply: (norm) => {
            const clamped = Math.max(0, Math.min(1, norm));
            const scaled =
              param.curve === 'log' && param.min > 0
                ? param.min * Math.pow(param.max / param.min, clamped)
                : param.min + clamped * (param.max - param.min);
            const activeClean = (appStore.activeStemId.value ?? synth.soundName).replace(/^\$/, '');
            controlBus.setScaled(`${activeClean}.${param.id}`, scaled);
            controlBus.setScaled(`${synth.soundName}.${param.id}`, scaled);
          },
        });
      }
    }
  }
}

export const midiTargetRegistry = new MidiTargetRegistry();
