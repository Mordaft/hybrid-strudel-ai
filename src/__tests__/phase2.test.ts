import { describe, expect, it } from 'vitest';
import { evalScope, ref } from '@strudel/core';
import { inspectStemBindings, parseStems } from '../editor/stemParser.ts';
import { upsertStemKnobBinding } from '../editor/codePatcher.ts';
import { validateStrudelCode } from '../ai/strudelValidator.ts';
import { extractPayload } from '../ai/openaiClient.ts';
import { BEAT_REPEAT_PROCESSOR_NAME, BEAT_REPEAT_WORKLET_CODE } from '../audio/worklets/beatRepeat.worklet.ts';
import { INITIAL_CODE } from '../state/appStore.ts';

const ensureTestScope = async () => {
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
      k5: ref(() => 1200),
      k6: ref(() => 6),
      k7: ref(() => 0.25),
      k8: ref(() => 0.35),
    },
  );
};

describe('Phase 2 — AST Parameter Inspector & Macro Detection', () => {
  it('detects usedMacros and classifies macro, literal, and expression bindings', () => {
    const stems = parseStems(INITIAL_CODE);
    const bass = stems.find((s) => s.id === '$bass');
    expect(bass?.usedMacros).toEqual(expect.arrayContaining(['k4', 'k5', 'k6']));

    const bassBindings = inspectStemBindings(INITIAL_CODE, '$bass');
    expect(bassBindings.get('lpf')).toMatchObject({ kind: 'macro', macroId: 'k5' });
    expect(bassBindings.get('gain')).toMatchObject({ kind: 'literal', literalValue: 0.75 });

    const arpBindings = inspectStemBindings(INITIAL_CODE, '$arp');
    expect(arpBindings.get('delayfeedback')).toMatchObject({ kind: 'literal', literalValue: 0.45 });

    const percBindings = inspectStemBindings(INITIAL_CODE, '$perc');
    expect(percBindings.get('pan')).toMatchObject({ kind: 'expression', rawText: 'sine.slow(4)' });
  });
});

describe('Phase 2 — Surgical Live-Knob AST Patcher', () => {
  it('preserves k1..k8 macro bindings without rewriting code', () => {
    const res = upsertStemKnobBinding(INITIAL_CODE, '$bass', 'lpf', 'bass.lpf', 1800);
    expect(res.injectedNewBinding).toBe(false);
    expect(res.boundMacroId).toBe('k5');
    expect(res.code).toBe(INITIAL_CODE);
  });

  it('upgrades literal parameters to live knob() calls', () => {
    const res = upsertStemKnobBinding(INITIAL_CODE, '$arp', 'delayfeedback', 'arp.delayfeedback', 0.62);
    expect(res.injectedNewBinding).toBe(true);
    expect(res.code).toContain('.delayfeedback(knob("arp.delayfeedback", 0.62))');
    expect(res.code).not.toContain('.delayfeedback(0.45)');
  });

  it('injects missing parameter onto stem and updates fallback cleanly on pointerup', async () => {
    const injected = upsertStemKnobBinding(INITIAL_CODE, '$bass', 'room', 'bass.room', 0.3);
    expect(injected.injectedNewBinding).toBe(true);
    expect(injected.code).toContain('.room(knob("bass.room", 0.3))');

    const valid = await validateStrudelCode(injected.code, ensureTestScope);
    expect(valid.valid).toBe(true);

    const updated = upsertStemKnobBinding(injected.code, '$bass', 'room', 'bass.room', 0.75);
    expect(updated.injectedNewBinding).toBe(false);
    expect(updated.code).toContain('.room(knob("bass.room", 0.75))');
    expect(updated.code).not.toContain('0.3)');
  });
});

describe('Phase 2 — Beat-Repeat / Stutter AudioWorklet Execution', () => {
  it('passes through dry audio, repeats captured buffer on engage, and restores dry on release', () => {
    interface MockBeatRepeat {
      port: { onmessage?: (ev: { data: unknown }) => void };
      process: (inputs: Float32Array[][], outputs: Float32Array[][]) => boolean;
    }

    const registered: Record<string, new () => MockBeatRepeat> = {};
    class MockAudioWorkletProcessor {
      port = { onmessage: undefined as ((ev: { data: unknown }) => void) | undefined };
    }

    const factory = new Function(
      'AudioWorkletProcessor',
      'registerProcessor',
      'sampleRate',
      BEAT_REPEAT_WORKLET_CODE,
    );
    factory(
      MockAudioWorkletProcessor,
      (name: string, ctor: new () => MockBeatRepeat) => {
        registered[name] = ctor;
      },
      48000,
    );

    const Processor = registered[BEAT_REPEAT_PROCESSOR_NAME];
    expect(Processor).toBeDefined();

    const proc = new Processor();
    const outL = new Float32Array(128);
    const outR = new Float32Array(128);

    // 1. Dry passthrough with ramp input
    const rampIn = new Float32Array(128);
    for (let i = 0; i < 128; i++) rampIn[i] = (i + 1) / 128;
    expect(proc.process([[rampIn, rampIn]], [[outL, outR]])).toBe(true);
    expect(outL[64]).toBeCloseTo(rampIn[64], 5);

    // Feed 256 samples of distinct non-zero signal
    const markerIn = new Float32Array(128).fill(0.5);
    proc.process([[markerIn, markerIn]], [[outL, outR]]);
    proc.process([[markerIn, markerIn]], [[outL, outR]]);

    // 2. Engage loop over silent live input -> output should repeat captured non-zero buffer
    proc.port.onmessage?.({ data: { type: 'engage', loopSamples: 256, stutterGate: 1.0 } });
    const silentIn = new Float32Array(128);
    proc.process([[silentIn, silentIn]], [[outL, outR]]);
    const energy = outL.reduce((sum, v) => sum + Math.abs(v), 0);
    expect(energy).toBeGreaterThan(1);

    // 3. Release -> wetMix fades smoothly back to 0 and dry passthrough resumes
    proc.port.onmessage?.({ data: { type: 'release' } });
    for (let i = 0; i < 4; i++) {
      proc.process([[silentIn, silentIn]], [[outL, outR]]);
    }
    expect(outL[127]).toBe(0);
  });
});

describe('Phase 2 — Gemma 4 / Reasoning Tag Extraction', () => {
  it('strips <thought> and <think> tags containing braces before extracting JSON payload', () => {
    const raw = `<thought>Let me draft { "bad": true } first...</thought>
\`\`\`json
{"label":"$lead","code":"$lead: note(\\"c4 eb4 g4\\").s(\\"sine\\")","explanation":"ok"}
\`\`\``;

    const payload = extractPayload(raw, '$ai');
    expect(payload.label).toBe('$lead');
    expect(payload.code).toBe('$lead: note("c4 eb4 g4").s("sine")');
    expect(payload.explanation).toBe('ok');
  });
});
