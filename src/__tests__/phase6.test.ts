import { describe, expect, it } from 'vitest';
import {
  matchDeviceToProfile,
  validateMidiProfile,
  type MidiProfile,
} from '../midi/profileSchema.ts';
import {
  applyMidiTransform,
  decodeRelativeDelta,
  parseMidiPacket,
} from '../midi/midiEngine.ts';
import { quantizeMidiNoteToScale } from '../midi/targetRegistry.ts';
import {
  encodeStereoWav,
  MASTER_RECORDER_PROCESSOR_NAME,
  MASTER_RECORDER_WORKLET_CODE,
} from '../audio/masterRecorder.ts';
import profileIndex from '../../public/midi-profiles/index.json';
import smk25Profile from '../../public/midi-profiles/m-vave-smk-25.midi-profile.json';
import smcMixerProfile from '../../public/midi-profiles/m-vave-smc-mixer-fm1.midi-profile.json';
import akaiMpkProfile from '../../public/midi-profiles/akai-mpk-mini-mk3.midi-profile.json';
import arturiaMinilabProfile from '../../public/midi-profiles/arturia-minilab-3.midi-profile.json';
import launchControlProfile from '../../public/midi-profiles/novation-launchcontrol-xl.midi-profile.json';
import genericProfile from '../../public/midi-profiles/generic-8knob-4fader.midi-profile.json';

const BUNDLED_COMMUNITY_RAW: Array<{ filename: string; raw: unknown }> = [
  { filename: 'm-vave-smk-25.midi-profile.json', raw: smk25Profile },
  { filename: 'm-vave-smc-mixer-fm1.midi-profile.json', raw: smcMixerProfile },
  { filename: 'akai-mpk-mini-mk3.midi-profile.json', raw: akaiMpkProfile },
  { filename: 'arturia-minilab-3.midi-profile.json', raw: arturiaMinilabProfile },
  { filename: 'novation-launchcontrol-xl.midi-profile.json', raw: launchControlProfile },
  { filename: 'generic-8knob-4fader.midi-profile.json', raw: genericProfile },
];

function loadAllCommunityProfilesFromDisk(): MidiProfile[] {
  expect(profileIndex.profiles).toHaveLength(BUNDLED_COMMUNITY_RAW.length);
  return BUNDLED_COMMUNITY_RAW.map(({ filename, raw }) => {
    const checked = validateMidiProfile(raw);
    expect(checked.errors, `Validation errors in ${filename}`).toEqual([]);
    expect(checked.valid).toBe(true);
    return checked.profile!;
  });
}

describe('Phase 6 — Community Web MIDI Profile Schema & Plug & Play Auto-Detection', () => {
  it('validates all 6 bundled community .midi-profile.json files against schema v1', () => {
    const profiles = loadAllCommunityProfilesFromDisk();
    expect(profiles.length).toBeGreaterThanOrEqual(6);
    expect(profiles.map((p) => p.id)).toEqual(
      expect.arrayContaining([
        'm-vave-smk-25',
        'm-vave-smc-mixer-fm1',
        'akai-mpk-mini-mk3',
        'arturia-minilab-3',
        'novation-launchcontrol-xl',
        'generic-8knob-4fader',
      ]),
    );
  });

  it('auto-detects cataloged hardware devices Plug & Play and falls back to generic template', () => {
    const profiles = loadAllCommunityProfilesFromDisk();

    expect(matchDeviceToProfile('M-VAVE SMK-25 II Bluetooth', 'SINCO', profiles)?.id).toBe(
      'm-vave-smk-25',
    );
    expect(matchDeviceToProfile('SMC-Mixer MIDI 1', 'M-VAVE', profiles)?.id).toBe(
      'm-vave-smc-mixer-fm1',
    );
    expect(matchDeviceToProfile('MPK mini 3', 'AKAI', profiles)?.id).toBe('akai-mpk-mini-mk3');
    expect(matchDeviceToProfile('Arturia Minilab3 MIDI', 'Arturia', profiles)?.id).toBe(
      'arturia-minilab-3',
    );
    expect(matchDeviceToProfile('Launch Control XL', 'Novation', profiles)?.id).toBe(
      'novation-launchcontrol-xl',
    );
    expect(matchDeviceToProfile('Custom DIY Teensy MIDI', 'DIY', profiles)?.id).toBe(
      'generic-8knob-4fader',
    );
  });

  it('rejects malformed MIDI profiles with clear schema errors', () => {
    const bad = validateMidiProfile({
      schemaVersion: 2,
      id: 'INVALID ID!',
      manufacturer: '',
      model: 'X',
      version: 'bad',
      matchers: { deviceNamePatterns: [] },
      mappings: [{ id: '', label: '', targetId: '', input: { type: 'bad', channel: 99 } }],
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(5);
  });
});

describe('Phase 6 — Universal MIDI Packet Parser, Relative Encoders, Curves & Scale Quantizer', () => {
  it('parses Note On/Off, CC, and 14-bit PitchBend messages accurately', () => {
    expect(parseMidiPacket([0x90, 60, 100])).toEqual({
      type: 'noteon',
      channel: 1,
      number: 60,
      value: 100,
    });
    expect(parseMidiPacket([0x90, 60, 0])).toEqual({
      type: 'noteoff',
      channel: 1,
      number: 60,
      value: 0,
    });
    expect(parseMidiPacket([0xb9, 74, 127])).toEqual({
      type: 'cc',
      channel: 10,
      number: 74,
      value: 127,
    });
    expect(parseMidiPacket([0xe0, 0x00, 0x40])).toEqual({
      type: 'pitchbend',
      channel: 1,
      number: 0,
      value: 8192,
    });
  });

  it('decodes all 3 relative encoder protocols and applies curves, range, and inversion', () => {
    expect(decodeRelativeDelta(1, 'rel-twos-comp')).toBe(1);
    expect(decodeRelativeDelta(127, 'rel-twos-comp')).toBe(-1);
    expect(decodeRelativeDelta(66, 'rel-binary-offset')).toBe(2);
    expect(decodeRelativeDelta(62, 'rel-binary-offset')).toBe(-2);
    expect(decodeRelativeDelta(3, 'rel-sign-bit')).toBe(3);
    expect(decodeRelativeDelta(67, 'rel-sign-bit')).toBe(-3);

    expect(applyMidiTransform(0.25, { curve: 'log', min: 0, max: 1 })).toBeCloseTo(0.5, 4);
    expect(applyMidiTransform(0.5, { curve: 'exp', min: 0, max: 1 })).toBeCloseTo(0.25, 4);
    expect(applyMidiTransform(0.2, { invert: true, min: 0, max: 1 })).toBeCloseTo(0.8, 4);
    expect(applyMidiTransform(1, { min: 0.2, max: 0.7 })).toBeCloseTo(0.7, 4);
  });

  it('quantizes incoming MIDI notes to the active global scale (F:minor / C:major)', () => {
    // F3 = 53 is root of F:minor -> stays 53; F#3 = 54 snaps to F3 (53) or G3 (55)
    expect(quantizeMidiNoteToScale(53, 'F:minor')).toBe(53);
    expect([53, 55]).toContain(quantizeMidiNoteToScale(54, 'F:minor'));
    // E4 = 64 is in C:major -> stays 64
    expect(quantizeMidiNoteToScale(64, 'C:major')).toBe(64);
  });
});

describe('Phase 6 — Master Stereo 16-bit PCM WAV Encoder & Recorder AudioWorklet', () => {
  it('encodes valid RIFF/WAVE stereo 16-bit PCM header and sample payload', async () => {
    const left = [new Float32Array([0, 0.5, -0.5, 1.0])];
    const right = [new Float32Array([0, -0.25, 0.25, -1.0])];
    const blob = encodeStereoWav(left, right, 48000);

    expect(blob.type).toBe('audio/wav');
    // 44-byte header + 4 frames * 2 channels * 2 bytes = 60 bytes
    expect(blob.size).toBe(60);

    const view = new DataView(await blob.arrayBuffer());
    expect(String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3))).toBe('RIFF');
    expect(String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11))).toBe('WAVE');
    expect(view.getUint16(22, true)).toBe(2); // Stereo
    expect(view.getUint32(24, true)).toBe(48000); // Sample rate
    expect(view.getUint16(34, true)).toBe(16); // 16-bit PCM
  });

  it('compiles and captures stereo buffers inside MASTER_RECORDER_WORKLET_CODE', () => {
    const registered: Record<string, new () => {
      port: {
        onmessage?: (ev: { data: unknown }) => void;
        messages: unknown[];
        postMessage: (msg: unknown) => void;
      };
      process: (inputs: Float32Array[][]) => boolean;
    }> = {};

    class MockWorklet {
      port = {
        onmessage: undefined as ((ev: { data: unknown }) => void) | undefined,
        messages: [] as unknown[],
        postMessage(msg: unknown) {
          this.messages.push(msg);
        },
      };
    }

    const fn = new Function('AudioWorkletProcessor', 'registerProcessor', MASTER_RECORDER_WORKLET_CODE);
    fn(MockWorklet, (name: string, ctor: typeof MockWorklet) => {
      registered[name] = ctor as unknown as (typeof registered)[string];
    });

    const Ctor = registered[MASTER_RECORDER_PROCESSOR_NAME];
    expect(Ctor).toBeDefined();

    const proc = new Ctor();
    const block = new Float32Array(128).fill(0.4);
    // Inactive -> no posted chunks
    proc.process([[block, block]]);
    expect(proc.port.messages).toHaveLength(0);

    // Active -> posts stereo chunk
    proc.port.onmessage?.({ data: { active: true } });
    proc.process([[block, block]]);
    expect(proc.port.messages).toHaveLength(1);
  });
});
