import { describe, expect, it } from 'vitest';
import { evalScope, ref } from '@strudel/core';
import { parseStems, injectOrbitsIntoCode } from '../editor/stemParser.ts';
import { applyBlockToCode } from '../editor/blockPatcher.ts';
import { ControlBus } from '../state/controlBus.ts';
import {
  clearSessionApiKey,
  getAuthorizationHeader,
  getMaskedKeyPreview,
  hasSessionApiKey,
  setSessionApiKey,
} from '../ai/sessionCredentials.ts';
import { validateStrudelCode } from '../ai/strudelValidator.ts';
import { generateAlgorithmicBlock } from '../ai/algoMutator.ts';
import { INITIAL_CODE } from '../state/appStore.ts';

const ensureTestScope = async () => {
  await evalScope(
    import('@strudel/core'),
    import('@strudel/mini'),
    import('@strudel/tonal'),
    {
      k1: ref(() => 0.5),
      k2: ref(() => 2),
      k3: ref(() => 2.5),
      k4: ref(() => 0.25),
      k5: ref(() => 1200),
      k6: ref(() => 6),
      k7: ref(() => 0.25),
      k8: ref(() => 0.35),
    },
  );
};

describe('Phase 0 — AST Stem Parser & Orbit Injector', () => {
  it('parses labeled tracks and assigns sequential orbits', () => {
    const stems = parseStems(INITIAL_CODE);
    expect(stems.map((s) => s.id)).toEqual(['$kick', '$bass', '$arp', '$perc']);
    expect(stems.map((s) => s.orbit)).toEqual([1, 2, 3, 4]);
    expect(stems[1].detectedMethods).toContain('lpf');
    expect(stems[1].detectedMethods).toContain('s');
  });

  it('injects .orbit(n) transparently while preserving explicit orbits', () => {
    const code = `$kick: s("bd*4")\n$bass: note("f2").s("sawtooth").orbit(9)`;
    const stems = parseStems(code);
    const instrumented = injectOrbitsIntoCode(code, stems);
    expect(instrumented).toContain('s("bd*4").orbit(1)');
    expect(instrumented).toContain('.orbit(9)');
    expect(instrumented).not.toContain('.orbit(9).orbit(2)');
  });

  it('replaces an existing labeled block cleanly with applyBlockToCode', () => {
    const updated = applyBlockToCode(
      INITIAL_CODE,
      '$bass: n("0 7 3 5").scale("F:minor").s("acid303")',
      '$bass',
      'mutate',
    );
    expect(updated).toContain('$kick: s("bd*4")');
    expect(updated).toContain('$bass: n("0 7 3 5")\n  .scale("F:minor")\n  .s("acid303")');
    expect(updated).toContain('$perc: s("~ hh [~ hh] oh")');
  });
});

describe('Phase 0 — ControlBus Scaling & Signal Integrity', () => {
  it('maps logarithmic cutoff knob cleanly and supports reset', () => {
    const bus = new ControlBus();
    const minVal = bus.setNormalized('k5', 0);
    const midVal = bus.setNormalized('k5', 0.5);
    const maxVal = bus.setNormalized('k5', 1);

    expect(minVal).toBeCloseTo(120, 1);
    expect(midVal).toBeGreaterThan(900);
    expect(midVal).toBeLessThan(1200);
    expect(maxVal).toBeCloseTo(9000, 1);

    const resetVal = bus.resetKnob('k5');
    expect(resetVal).toBe(1400);
  });
});

describe('Phase 0 — Ephemeral RAM-only Session Credentials', () => {
  it('stores API keys only in RAM and wipes cleanly', () => {
    clearSessionApiKey();
    expect(hasSessionApiKey()).toBe(false);
    expect(getAuthorizationHeader()).toEqual({});

    setSessionApiKey('sk-test-1234567890abcd');
    expect(hasSessionApiKey()).toBe(true);
    expect(getMaskedKeyPreview()).toBe('sk-t••••abcd');
    expect(getAuthorizationHeader()).toEqual({ Authorization: 'Bearer sk-test-1234567890abcd' });

    clearSessionApiKey();
    expect(hasSessionApiKey()).toBe(false);
    expect(getAuthorizationHeader()).toEqual({});
  });
});

describe('Phase 0 — Strudel AST + Dry-Run Validator & Algo Fallback', () => {
  it('rejects hallucinated mockup & TidalCycles syntax', async () => {
    const badAssignment = await validateStrudelCode('$kick = s("bd*4")', ensureTestScope);
    expect(badAssignment.valid).toBe(false);

    const badTidal = await validateStrudelCode('d1 $ s "bd*4"', ensureTestScope);
    expect(badTidal.valid).toBe(false);

    const badFeedback = await validateStrudelCode('$arp: note("f3").delay(0.25).feedback(0.5)', ensureTestScope);
    expect(badFeedback.valid).toBe(false);

    const badSecurity = await validateStrudelCode('$x: window.alert(1)', ensureTestScope);
    expect(badSecurity.valid).toBe(false);
  });

  it('validates real Strudel patterns including dry-run queryArc(0, 1)', async () => {
    const ok = await validateStrudelCode(
      '$bass: n("0 3 5 [7 10]").scale("F:minor").s("acid303").lpf(k5).resonance(k6)',
      ensureTestScope,
    );
    expect(ok.valid).toBe(true);
    expect(ok.errors).toEqual([]);
  });

  it('algorithmic fallback generates valid Strudel blocks', async () => {
    const block = generateAlgorithmicBlock({
      action: 'mutate',
      prompt: 'más groove',
      bpm: 128,
      key: 'F:minor',
      swing: 12,
      existingCode: INITIAL_CODE,
      activeStemId: '$bass',
      availableBanks: ['core909'],
      customSynths: [{ soundName: 'acid303', params: ['lpf', 'resonance'] }],
    });
    const check = await validateStrudelCode(block.code, ensureTestScope);
    expect(check.valid).toBe(true);
  });
});
