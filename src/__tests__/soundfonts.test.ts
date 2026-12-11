import { describe, expect, it } from 'vitest';
import { evalScope, ref } from '@strudel/core';
import { getSound } from 'superdough';
import {
  classifySoundfontFamily,
  ensureSoundfontsRegistered,
  formatSoundfontLabel,
} from '../audio/soundfontsBridge.ts';
import { buildSystemPrompt } from '../ai/promptBuilder.ts';
import { validateStrudelCode } from '../ai/strudelValidator.ts';
import { INITIAL_CODE } from '../state/appStore.ts';

let sfScopeReady = false;
const ensureSfScope = async () => {
  if (sfScopeReady) return;
  await evalScope(
    import('@strudel/core'),
    import('@strudel/mini'),
    import('@strudel/tonal'),
    {
      knob: (_name: string, fallback = 0.5) => ref(() => fallback),
      k1: ref(() => 0.5),
      k2: ref(() => 2),
      k3: ref(() => 2.5),
      k4: ref(() => 0.25),
      k5: ref(() => 1400),
      k6: ref(() => 6),
      k7: ref(() => 0.25),
      k8: ref(() => 0.35),
    },
  );
  sfScopeReady = true;
};

describe('@strudel/soundfonts — Full General MIDI Catalog Integration', () => {
  it('registers all 125 GM soundfont instruments into Superdough soundMap with valid variations and families', () => {
    const entries = ensureSoundfontsRegistered();
    expect(entries.length).toBeGreaterThanOrEqual(125);

    const names = new Set(entries.map((e) => e.name));
    for (const expected of [
      'gm_piano',
      'gm_epiano1',
      'gm_acoustic_bass',
      'gm_slap_bass_1',
      'gm_string_ensemble_1',
      'gm_brass_section',
      'gm_lead_2_sawtooth',
      'gm_pad_warm',
      'gm_sitar',
      'gm_taiko_drum',
    ]) {
      expect(names.has(expected), `Expected ${expected} to be registered`).toBe(true);
      expect(getSound(expected)).toBeTruthy();
    }

    for (const entry of entries) {
      expect(entry.variations).toBeGreaterThanOrEqual(1);
      expect(entry.defaultFont.length).toBeGreaterThan(0);
    }

    expect(classifySoundfontFamily('gm_epiano1')).toBe('keys');
    expect(classifySoundfontFamily('gm_slap_bass_1')).toBe('bass');
    expect(classifySoundfontFamily('gm_lead_2_sawtooth')).toBe('synth-lead');
    expect(classifySoundfontFamily('gm_pad_warm')).toBe('synth-pad');
    expect(classifySoundfontFamily('gm_string_ensemble_1')).toBe('strings');
    expect(formatSoundfontLabel('gm_string_ensemble_1')).toBe('String Ensemble 1');
  });

  it('exposes GM soundfont families in AI system prompt and validates gm_* patterns in dry-run', async () => {
    const sysPrompt = buildSystemPrompt({
      action: 'append',
      prompt: 'añade un piano eléctrico gm_epiano1',
      bpm: 128,
      key: 'F:minor',
      swing: 12,
      existingCode: INITIAL_CODE,
      activeStemId: '$bass',
      availableBanks: ['core909'],
      customSynths: [{ soundName: 'acid303', params: ['lpf', 'resonance', 'decay', 'accent'] }],
    });

    expect(sysPrompt).toContain('@strudel/soundfonts');
    expect(sysPrompt).toContain('gm_epiano1');
    expect(sysPrompt).toContain('gm_pad_warm');

    const check = await validateStrudelCode(
      '$keys: note("f3 ab3 c4 eb4")\n  .s("gm_epiano1")\n  .n(1)\n  .room(k7)\n  .gain(0.65)',
      ensureSfScope,
    );
    expect(check.errors).toEqual([]);
    expect(check.valid).toBe(true);
  });
});
