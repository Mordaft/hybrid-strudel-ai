import { parseStems } from '../editor/stemParser.ts';
import type { AiBlockResult, AiGenerationContext } from './types.ts';

const MUTATION_TRANSFORMS = [
  { suffix: '.every(4, x => x.rev())', desc: 'Añade inversión rítmica cada 4 ciclos.' },
  { suffix: '.jux(x => x.fast(2))', desc: 'Desdobla el estéreo a doble velocidad en un canal.' },
  { suffix: '.every(3, x => x.degradeBy(0.25))', desc: 'Introduce micro-variaciones probabilísticas cada 3 ciclos.' },
  { suffix: '.sometimesBy(0.2, x => x.fast(2))', desc: 'Dispara redobles ocasionales sincronizados al ciclo.' },
  { suffix: '.off(0.125, x => x.gain(0.45))', desc: 'Crea eco rítmico desplazado a semicorchea.' },
];

let mutationCursor = 0;

/**
 * Zero-dependency, 0 MB deterministic musical mutator & layer generator.
 * Guarantees instant offline functionality even when no LLM endpoint is configured.
 */
export function generateAlgorithmicBlock(ctx: AiGenerationContext): AiBlockResult {
  const stems = parseStems(ctx.existingCode);
  const target =
    stems.find((s) => s.id === ctx.activeStemId) ??
    stems[0];

  if (ctx.action === 'mutate' && target) {
    const lines = ctx.existingCode.split('\n');
    const blockText = lines.slice(target.lineStart - 1, target.lineEnd).join('\n').trim();
    const pick = MUTATION_TRANSFORMS[mutationCursor % MUTATION_TRANSFORMS.length];
    mutationCursor++;

    const mutated = blockText.includes(pick.suffix)
      ? blockText.replace(pick.suffix, '.every(2, x => x.gain(0.85))')
      : `${blockText}\n  ${pick.suffix}`;

    return {
      action: 'mutate',
      label: target.id,
      code: mutated,
      explanation: `Mutación algorítmica local (0 MB): ${pick.desc}`,
      provider: 'algo-fallback',
    };
  }

  const existingIds = new Set(stems.map((s) => s.id));
  const promptLower = ctx.prompt.toLowerCase();

  if (promptLower.includes('acid') || promptLower.includes('bajo') || promptLower.includes('bass')) {
    const label = ctx.action === 'append' && existingIds.has('$bass') ? '$acid' : '$bass';
    return {
      action: ctx.action,
      label,
      code: `${label}: n("0 0 [3 5] ~ 7 [10 7] 5 3")\n  .scale("${ctx.key}")\n  .s("acid303")\n  .lpf(k5)\n  .resonance(k6)\n  .decay(k4)\n  .delay(k8)\n  .delayfeedback(0.4)\n  .gain(0.76)`,
      explanation: `Generador local: línea ácida en ${ctx.key} con motor acid303 vinculada a k4/k5/k6/k8.`,
      provider: 'algo-fallback',
    };
  }

  if (promptLower.includes('break') || promptLower.includes('drum') || promptLower.includes('ritmo')) {
    const label = ctx.action === 'append' && existingIds.has('$drums') ? '$break' : '$drums';
    return {
      action: ctx.action,
      label,
      code: `${label}: s("bd ~ [~ bd] ~, ~ sd ~ [~ sd], hh*8")\n  .bank("core909")\n  .room(k7)\n  .gain(0.86)`,
      explanation: 'Generador local: patrón breakbeat sincopado sobre el banco offline core909.',
      provider: 'algo-fallback',
    };
  }

  const label = !existingIds.has('$lead') ? '$lead' : !existingIds.has('$pad') ? '$pad' : `$layer${stems.length + 1}`;
  return {
    action: ctx.action,
    label,
    code: `${label}: n("0 4 7 [11 9] 7 4")\n  .scale("${ctx.key}")\n  .s("sine")\n  .fm(k3)\n  .fmh(k2)\n  .delay(k8)\n  .delayfeedback(0.48)\n  .room(k7)\n  .gain(0.46)`,
    explanation: `Generador local: capa melódica FM en ${ctx.key} vinculada a k2/k3/k7/k8.`,
    provider: 'algo-fallback',
  };
}
