import { describe, expect, it } from 'vitest';
import { evalScope, ref } from '@strudel/core';
import {
  applyBlockToCode,
  formatStrudelBlock,
  mask16ToStructPattern,
  upsertStemStruct16,
} from '../editor/codePatcher.ts';
import { parseStems } from '../editor/stemParser.ts';
import {
  applyFmAlgorithmPreset,
  createFmMatrixControlScope,
  extractStemFmSnapshot,
  FM_ALGORITHM_ORDER,
} from '../tft/fmState.ts';
import { evaluatePatternStepMask16 } from '../tft/stepSequencer.ts';
import { evaluateFaultGuard } from '../tft/tftHost.ts';
import { validateStrudelCode } from '../ai/strudelValidator.ts';
import { INITIAL_CODE } from '../state/appStore.ts';

let scopeReady = false;
const ensurePhase3TestScope = async () => {
  if (scopeReady) return;
  await evalScope(
    import('@strudel/core'),
    import('@strudel/mini'),
    import('@strudel/tonal'),
    {
      knob: (_name: string, fallback = 0.5) => ref(() => fallback),
      k1: ref(() => 0.88),
      k2: ref(() => 2),
      k3: ref(() => 2.5),
      k4: ref(() => 0.25),
      k5: ref(() => 1400),
      k6: ref(() => 6),
      k7: ref(() => 0.25),
      k8: ref(() => 0.35),
      ...createFmMatrixControlScope(),
    },
  );
  scopeReady = true;
};

describe('Phase 3 — Multi-Line AI Strudel Block Formatter', () => {
  it('breaks outer chained .method(...) calls onto 2-space indented lines without corrupting decimals or inner callbacks', () => {
    const singleLine =
      '$jungle: s("bd ~ [~ bd] sd").bank("core909").every(4, x => x.fast(2).rev()).lpf(1800).room(0.3).gain(0.85)';

    const formatted = formatStrudelBlock(singleLine);
    expect(formatted).toBe(
      [
        '$jungle: s("bd ~ [~ bd] sd")',
        '  .bank("core909")',
        '  .every(4, x => x.fast(2).rev())',
        '  .lpf(1800)',
        '  .room(0.3)',
        '  .gain(0.85)',
      ].join('\n'),
    );

    const appended = applyBlockToCode(INITIAL_CODE, singleLine, '$jungle', 'append');
    expect(appended).toContain('$jungle: s("bd ~ [~ bd] sd")\n  .bank("core909")\n  .every(4, x => x.fast(2).rev())');
  });
});

describe('Phase 3 — Interactive 16-Step Sequencer & .struct() Round-Trip', () => {
  it('computes 16-step onset mask from $kick and round-trips a toggled step via upsertStemStruct16', async () => {
    await ensurePhase3TestScope();

    const stemsBefore = parseStems(INITIAL_CODE);
    const kickBefore = stemsBefore.find((s) => s.id === '$kick')!;
    const maskBefore = await evaluatePatternStepMask16(
      INITIAL_CODE.slice(kickBefore.stmtStart, kickBefore.stmtEnd),
    );

    const activeIndicesBefore = Array.from(maskBefore)
      .map((v, idx) => (v === 1 ? idx : -1))
      .filter((idx) => idx >= 0);
    expect(activeIndicesBefore).toEqual([0, 4, 8, 12]);

    // Toggle step index 2 (3rd LED pad) ON
    const nextMask = new Uint8Array(maskBefore);
    nextMask[2] = 1;
    expect(mask16ToStructPattern(nextMask)).toBe('x ~ x ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~');

    const patchedCode = upsertStemStruct16(INITIAL_CODE, '$kick', nextMask);
    expect(patchedCode).toContain('.struct("x ~ x ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~")');

    const valid = await validateStrudelCode(patchedCode, ensurePhase3TestScope);
    expect(valid.valid).toBe(true);

    const kickAfter = parseStems(patchedCode).find((s) => s.id === '$kick')!;
    const maskAfter = await evaluatePatternStepMask16(
      patchedCode.slice(kickAfter.stmtStart, kickAfter.stmtEnd),
    );
    const activeIndicesAfter = Array.from(maskAfter)
      .map((v, idx) => (v === 1 ? idx : -1))
      .filter((idx) => idx >= 0);
    expect(activeIndicesAfter).toEqual([0, 2, 4, 8, 12]);
  });
});

describe('Phase 3 — 4-Operator Superdough FM Matrix & Presets', () => {
  it('applies all 4 FM algorithms (cascade, dual-stack, branch, parallel), validates queryArc(0, 1), and extracts matching graph snapshots', async () => {
    await ensurePhase3TestScope();

    let code = INITIAL_CODE;
    for (const algoId of FM_ALGORITHM_ORDER) {
      code = applyFmAlgorithmPreset(code, '$arp', algoId);

      const validation = await validateStrudelCode(code, ensurePhase3TestScope);
      expect(validation.errors).toEqual([]);
      expect(validation.valid).toBe(true);

      const snapshot = extractStemFmSnapshot(code, '$arp');
      expect(snapshot.algorithmId).toBe(algoId);
      expect(snapshot.operators).toHaveLength(4);
      expect(snapshot.edges).toHaveLength(4);
      expect(snapshot.operators.every((op) => op.active && op.index > 0)).toBe(true);
    }
  });
});

describe('Phase 3 — Visual Cartridge Fault Guard Circuit Breaker', () => {
  it('trips immediately on render exception and after 12 consecutive >32ms slow frames, resetting on fast frames', () => {
    const crashed = evaluateFaultGuard(0, 4, true, 'WebGL context lost');
    expect(crashed.tripped).toBe(true);
    expect(crashed.reason).toContain('WebGL context lost');

    let slowCount = 0;
    for (let i = 1; i <= 11; i++) {
      const res = evaluateFaultGuard(slowCount, 40, false);
      expect(res.tripped).toBe(false);
      expect(res.nextSlowFrames).toBe(i);
      slowCount = res.nextSlowFrames;
    }

    // One fast frame resets consecutive slow frame counter
    const recovered = evaluateFaultGuard(slowCount, 10, false);
    expect(recovered.tripped).toBe(false);
    expect(recovered.nextSlowFrames).toBe(0);

    // 12th consecutive slow frame trips watchdog
    slowCount = 11;
    const watchdogTripped = evaluateFaultGuard(slowCount, 45, false);
    expect(watchdogTripped.tripped).toBe(true);
    expect(watchdogTripped.nextSlowFrames).toBe(0);
    expect(watchdogTripped.reason).toContain('Watchdog');
  });
});
