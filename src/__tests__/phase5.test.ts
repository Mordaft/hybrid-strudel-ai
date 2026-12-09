import { afterEach, describe, expect, it, vi } from 'vitest';
import { evalScope, ref } from '@strudel/core';
import {
  clearSessionApiKey,
  redactSecrets,
  setSessionApiKey,
} from '../ai/sessionCredentials.ts';
import { buildSystemPrompt, buildUserPrompt } from '../ai/promptBuilder.ts';
import { diagnoseConnectionError, generateValidatedBlock } from '../ai/openaiClient.ts';
import { validateStrudelCode } from '../ai/strudelValidator.ts';
import { generateAlgorithmicBlock } from '../ai/algoMutator.ts';
import { registerCustomSynthControls } from '../plugins/dspPluginHost.ts';
import { INITIAL_CODE } from '../state/appStore.ts';
import type { AiGenerationContext } from '../ai/types.ts';

let phase5ScopeReady = false;
const ensurePhase5Scope = async () => {
  if (phase5ScopeReady) return;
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
  registerCustomSynthControls([
    { id: 'detune' },
    { id: 'spread' },
    { id: 'subosc' },
  ]);
  phase5ScopeReady = true;
};

afterEach(() => {
  clearSessionApiKey();
  vi.restoreAllMocks();
});

describe('Phase 5 — RAM Session Secret Redaction & Auth Safety', () => {
  it('redacts active RAM keys and Bearer/sk- tokens from diagnostics and error messages', () => {
    setSessionApiKey('sk-supersecret-ram-key-987654321');

    const leaked =
      'Error from upstream: invalid key sk-supersecret-ram-key-987654321 and header Bearer eyJhbGciOiJIUzI1NiJ9';
    const clean = redactSecrets(leaked);
    expect(clean).not.toContain('sk-supersecret-ram-key-987654321');
    expect(clean).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(clean).toContain('[REDACTED_KEY]');
    expect(clean).toContain('Bearer [REDACTED]');

    const diag = diagnoseConnectionError(
      'https://api.openai.com/v1',
      new Error('Rejected key sk-supersecret-ram-key-987654321'),
    );
    expect(diag).not.toContain('sk-supersecret-ram-key-987654321');
  });
});

describe('Phase 5 — Dynamic Prompt Context Injection (Dexie Banks + DSP Plugins)', () => {
  it('injects installed Dexie/Workspace banks, sounds, and custom DSP synth params into system & user prompts', () => {
    const ctx: AiGenerationContext = {
      action: 'append',
      prompt: 'Crea un lead supersaw y percusión con core808',
      bpm: 132,
      key: 'C:minor',
      swing: 15,
      existingCode: INITIAL_CODE,
      activeStemId: '$bass',
      availableBanks: ['core909', 'core808', 'analog-kit'],
      bankDetails: [
        { id: 'core909', sounds: ['bd', 'sd', 'hh', 'oh', 'cp'], source: 'core' },
        { id: 'core808', sounds: ['bd', 'cb', 'hh', 'sd'], source: 'core' },
        { id: 'analog-kit', sounds: ['kick', 'vox', 'rim'], source: 'workspace' },
      ],
      customSynths: [
        { soundName: 'acid303', name: 'Acid 303', params: ['lpf', 'resonance', 'decay', 'accent'] },
        { soundName: 'supersaw', name: 'JP-8000 SuperSaw', params: ['detune', 'spread', 'subosc'] },
      ],
    };

    const sys = buildSystemPrompt(ctx);
    expect(sys).toContain('"core808" [core] -> sonidos: bd, cb, hh, sd');
    expect(sys).toContain('"analog-kit" [workspace] -> sonidos: kick, vox, rim');
    expect(sys).toContain('"supersaw" (JP-8000 SuperSaw)');
    expect(sys).toContain('detune, spread, subosc');

    const user = buildUserPrompt(ctx);
    expect(user).toContain('132 BPM');
    expect(user).toContain('C:minor');
    expect(user).toContain('$kick (orbit 1)');
    expect(user).toContain('$bass (orbit 2)');
  });
});

describe('Phase 5 — Silent Auto-Repair Pipeline & Validation Guardrails', () => {
  it('rejects hc/ho drum aliases and auto-repairs a broken LLM draft on the second pass', async () => {
    const badHat = await validateStrudelCode('$hh: s("hc*8 ho")', ensurePhase5Scope);
    expect(badHat.valid).toBe(false);
    expect(badHat.errors[0]).toMatch(/hh/i);

    let callCount = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        callCount++;
        const payload =
          callCount === 1
            ? {
                choices: [
                  {
                    message: {
                      // Invalid Strudel (.feedback does not exist!)
                      content: JSON.stringify({
                        label: '$lead',
                        code: '$lead: note("c4 eb4 g4").s("supersaw").feedback(0.5)',
                        explanation: 'Primer borrador con error.',
                      }),
                    },
                  },
                ],
              }
            : {
                choices: [
                  {
                    message: {
                      // Repaired valid Strudel (single-line input -> must be auto-formatted multi-line!)
                      content: JSON.stringify({
                        label: '$lead',
                        code: '$lead: note("c4 eb4 g4").s("supersaw").detune(0.4).delay(k8).delayfeedback(0.45)',
                        explanation: 'Lead supersaw reparado.',
                      }),
                    },
                  },
                ],
              };

        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    const ctx: AiGenerationContext = {
      action: 'append',
      prompt: 'lead supersaw con delay',
      bpm: 128,
      key: 'C:minor',
      swing: 12,
      existingCode: INITIAL_CODE,
      activeStemId: '$bass',
      availableBanks: ['core909'],
      customSynths: [{ soundName: 'supersaw', params: ['detune', 'spread', 'subosc'] }],
    };

    const result = await generateValidatedBlock(
      ctx,
      { baseUrl: 'http://localhost:1234/v1', model: 'mock-model' },
      ensurePhase5Scope,
    );

    expect(callCount).toBe(2);
    expect(result.repaired).toBe(true);
    expect(result.label).toBe('$lead');
    expect(result.code).toContain('\n  .s("supersaw")\n  .detune(0.4)');
  });

  it('bank-aware and DSP-aware algorithmic fallback generates valid Strudel for core808 and supersaw', async () => {
    const baseCtx: AiGenerationContext = {
      action: 'append',
      prompt: 'ritmo con core808 y cencerro',
      bpm: 128,
      key: 'F:minor',
      swing: 12,
      existingCode: INITIAL_CODE,
      activeStemId: '$bass',
      availableBanks: ['core909', 'core808'],
      bankDetails: [
        { id: 'core909', sounds: ['bd', 'sd', 'hh', 'oh', 'cp'], source: 'core' },
        { id: 'core808', sounds: ['bd', 'cb', 'hh', 'sd'], source: 'core' },
      ],
      customSynths: [
        { soundName: 'acid303', params: ['lpf', 'resonance', 'decay', 'accent'] },
        { soundName: 'supersaw', params: ['detune', 'spread', 'subosc'] },
      ],
    };

    const kit808 = generateAlgorithmicBlock(baseCtx);
    expect(kit808.code).toContain('.bank("core808")');
    expect(kit808.code).toContain('cb');
    const check808 = await validateStrudelCode(kit808.code, ensurePhase5Scope);
    expect(check808.valid).toBe(true);

    const sawBlock = generateAlgorithmicBlock({
      ...baseCtx,
      prompt: 'crea una melodía con supersaw',
    });
    expect(sawBlock.code).toContain('.s("supersaw")');
    expect(sawBlock.code).toContain('.detune(0.55)');
    const checkSaw = await validateStrudelCode(sawBlock.code, ensurePhase5Scope);
    expect(checkSaw.valid).toBe(true);
  });
});
