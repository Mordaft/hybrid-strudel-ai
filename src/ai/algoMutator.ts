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

function pickUniqueLabel(base: string, existingIds: Set<string>, allowOverwrite: boolean): string {
  const normalized = base.startsWith('$') ? base : `$${base}`;
  if (allowOverwrite || !existingIds.has(normalized)) return normalized;
  for (let i = 2; i <= 9; i++) {
    const candidate = `${normalized}${i}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `${normalized}_${Date.now() % 100}`;
}

/**
 * Zero-dependency, 0 MB deterministic musical mutator & layer generator.
 * Aware of installed Dexie/Workspace sample banks and active dynamic DSP synths.
 */
export function generateAlgorithmicBlock(ctx: AiGenerationContext): AiBlockResult {
  const stems = parseStems(ctx.existingCode);
  const target = stems.find((s) => s.id === ctx.activeStemId) ?? stems[0];
  const promptLower = ctx.prompt.toLowerCase();

  if (ctx.action === 'mutate' && target) {
    const lines = ctx.existingCode.split('\n');
    const blockText = lines.slice(target.lineStart - 1, target.lineEnd).join('\n').trim();

    let pick = MUTATION_TRANSFORMS[mutationCursor % MUTATION_TRANSFORMS.length];
    if (/doble|fast|r[áa]pid/i.test(promptLower)) {
      pick = { suffix: '.every(2, x => x.fast(2))', desc: 'Acelera al doble de velocidad cada 2 ciclos.' };
    } else if (/eco|delay|espacio|reverb/i.test(promptLower)) {
      pick = { suffix: '.delay(k8)\n  .delayfeedback(0.55)\n  .room(k7)', desc: 'Añade profundidad espacial con delay y reverb.' };
    } else if (/rev|invert|al rev/i.test(promptLower)) {
      pick = MUTATION_TRANSFORMS[0];
    } else {
      mutationCursor++;
    }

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
  const allowOverwrite = ctx.action !== 'append';

  // 1. Check if prompt explicitly references any active dynamic DSP synth (e.g. "supersaw")
  const matchedSynth = ctx.customSynths.find(
    (s) => s.soundName !== 'acid303' && promptLower.includes(s.soundName.toLowerCase()),
  );
  if (matchedSynth) {
    const label = pickUniqueLabel(`$${matchedSynth.soundName.replace(/[^a-z0-9]/gi, '')}`, existingIds, allowOverwrite);
    const paramLines = matchedSynth.params
      .slice(0, 3)
      .map((p) => (p === 'lpf' ? '  .lpf(k5)' : p === 'resonance' ? '  .resonance(k6)' : p === 'decay' ? '  .decay(k4)' : `  .${p}(0.55)`))
      .join('\n');
    return {
      action: ctx.action,
      label,
      code: `${label}: n("0 3 7 [10 7] 5 3")\n  .scale("${ctx.key}")\n  .s("${matchedSynth.soundName}")${paramLines ? `\n${paramLines}` : ''}\n  .room(k7)\n  .gain(0.62)`,
      explanation: `Generador local: melodía en ${ctx.key} usando el plugin DSP dinámico "${matchedSynth.soundName}".`,
      provider: 'algo-fallback',
    };
  }

  // 2. Check if prompt references any installed Dexie/Workspace bank (e.g. "core808", "808", "analog-kit")
  const bankDetails = ctx.bankDetails ?? [];
  const matchedBank =
    bankDetails.find((b) => promptLower.includes(b.id.toLowerCase())) ??
    (promptLower.includes('808') ? bankDetails.find((b) => b.id.includes('808')) : undefined);
  if (matchedBank) {
    const label = pickUniqueLabel(`$${matchedBank.id.replace(/[^a-z0-9]/gi, '')}`, existingIds, allowOverwrite);
    const s = new Set(matchedBank.sounds);
    const hasCb = s.has('cb');
    const patternStr =
      s.has('bd') && s.has('sd')
        ? hasCb
          ? 'bd ~ [~ bd] ~, ~ sd ~ sd, ~ cb ~ [cb ~], hh*8'
          : 'bd ~ [~ bd] ~, ~ sd ~ [~ sd], hh*8'
        : matchedBank.sounds.slice(0, 4).join(' ');
    return {
      action: ctx.action,
      label,
      code: `${label}: s("${patternStr}")\n  .bank("${matchedBank.id}")\n  .room(k7)\n  .gain(0.84)`,
      explanation: `Generador local: ritmo sobre el banco Dexie "${matchedBank.id}" (${matchedBank.sounds.slice(0, 6).join(', ')}).`,
      provider: 'algo-fallback',
    };
  }

  if (promptLower.includes('acid') || promptLower.includes('bajo') || promptLower.includes('bass')) {
    const label = pickUniqueLabel('$bass', existingIds, allowOverwrite);
    return {
      action: ctx.action,
      label,
      code: `${label}: n("0 0 [3 5] ~ 7 [10 7] 5 3")\n  .scale("${ctx.key}")\n  .s("acid303")\n  .lpf(k5)\n  .resonance(k6)\n  .decay(k4)\n  .delay(k8)\n  .delayfeedback(0.4)\n  .gain(0.76)`,
      explanation: `Generador local: línea ácida en ${ctx.key} con motor acid303 vinculada a k4/k5/k6/k8.`,
      provider: 'algo-fallback',
    };
  }

  if (promptLower.includes('break') || promptLower.includes('drum') || promptLower.includes('ritmo') || promptLower.includes('jungle')) {
    const preferredBank = bankDetails.find((b) => b.id === 'core909')?.id ?? ctx.availableBanks[0] ?? 'core909';
    const label = pickUniqueLabel('$break', existingIds, allowOverwrite);
    return {
      action: ctx.action,
      label,
      code: `${label}: s("bd ~ [~ bd] ~, ~ sd ~ [~ sd], hh*8")\n  .bank("${preferredBank}")\n  .every(4, x => x.fast(2))\n  .room(k7)\n  .gain(0.86)`,
      explanation: `Generador local: patrón breakbeat sincopado sobre el banco "${preferredBank}".`,
      provider: 'algo-fallback',
    };
  }

  const label = pickUniqueLabel(!existingIds.has('$lead') ? '$lead' : '$pad', existingIds, allowOverwrite);
  const customLead = ctx.customSynths.find((s) => s.soundName !== 'acid303');
  if (customLead) {
    return {
      action: ctx.action,
      label,
      code: `${label}: n("0 4 7 [11 9] 7 4")\n  .scale("${ctx.key}")\n  .s("${customLead.soundName}")\n  .lpf(k5)\n  .delay(k8)\n  .delayfeedback(0.45)\n  .room(k7)\n  .gain(0.55)`,
      explanation: `Generador local: capa melódica en ${ctx.key} usando tu plugin DSP "${customLead.soundName}".`,
      provider: 'algo-fallback',
    };
  }

  return {
    action: ctx.action,
    label,
    code: `${label}: n("0 4 7 [11 9] 7 4")\n  .scale("${ctx.key}")\n  .s("sine")\n  .fm(k3)\n  .fmh(k2)\n  .delay(k8)\n  .delayfeedback(0.48)\n  .room(k7)\n  .gain(0.46)`,
    explanation: `Generador local: capa melódica FM en ${ctx.key} vinculada a k2/k3/k7/k8.`,
    provider: 'algo-fallback',
  };
}
