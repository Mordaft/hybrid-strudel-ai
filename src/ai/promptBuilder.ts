import { parseStems } from '../editor/stemParser.ts';
import type { AiGenerationContext } from './types.ts';

export const AI_BLOCK_JSON_SCHEMA = {
  name: 'strudel_block_response',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      label: {
        type: 'string',
        description: 'Labeled stem name starting with $, e.g. $bass, $drums, $arp, $lead, $perc',
      },
      code: {
        type: 'string',
        description: 'Valid Strudel JavaScript labeled track starting with "$name: ..." with NO markdown fences.',
      },
      explanation: {
        type: 'string',
        description: 'Brief 1-sentence musical explanation in Spanish.',
      },
    },
    required: ['label', 'code', 'explanation'],
    additionalProperties: false,
  },
} as const;

export function buildSystemPrompt(ctx: AiGenerationContext): string {
  const bankLines = ctx.bankDetails?.length
    ? ctx.bankDetails
        .map((b) => `- "${b.id}" [${b.source}] -> sonidos: ${b.sounds.slice(0, 16).join(', ') || 'bd, sd, hh'}`)
        .join('\n')
    : (ctx.availableBanks.length ? ctx.availableBanks : ['core909'])
        .map((id) =>
          id === 'core909'
            ? '- "core909" [core] -> sonidos: bd, sd, hh, oh, cp'
            : `- "${id}" -> usa .bank("${id}")`,
        )
        .join('\n');

  const customSynthLines = ctx.customSynths.length
    ? ctx.customSynths
        .map(
          (s) =>
            `- "${s.soundName}"${s.name ? ` (${s.name})` : ''} -> invoca con .s("${s.soundName}") | parámetros: ${s.params.join(', ')}`,
        )
        .join('\n')
    : '- "acid303" -> invoca con .s("acid303") | parámetros: lpf, resonance, decay, accent';

  const customSynthExample = ctx.customSynths.find((s) => s.soundName !== 'acid303');
  const dynamicPluginExample = customSynthExample
    ? `\nEjemplo 4 (Plugin DSP dinámico activo "${customSynthExample.soundName}"):\n{"label":"$${customSynthExample.soundName}","code":"$${customSynthExample.soundName}: n(\\"0 3 7 10\\")\\n  .scale(\\"${ctx.key}\\")\\n  .s(\\"${customSynthExample.soundName}\\")${customSynthExample.params
        .slice(0, 2)
        .map((p) => `\\n  .${p}(0.5)`)
        .join('')}\\n  .gain(0.65)","explanation":"Capa melódica usando el motor DSP dinámico ${customSynthExample.soundName}."}`
    : '';

  return `Eres un experto live-coder de Strudel (JavaScript). Generas EXCLUSIVAMENTE bloques de código Strudel válidos y musicales en formato JSON.

REGLAS ESTRICTAS DE SINTAXIS STRUDEL (OBLIGATORIAS):
1. SIEMPRE usa sintaxis de pista etiquetada con DOS PUNTOS: \`$nombre: ...\` (NUNCA \`$nombre = ...\`, NUNCA sintaxis Haskell/Tidal \`d1 $\`), y formatea cada método encadenado en una nueva línea con 2 espacios e inicio en punto (\`\\n  .metodo(...)\`).
2. Silencios en mini-notación: usa \`~\` (NUNCA \`.\` como silencio).
3. Funciones válidas: \`s()\`, \`note()\`, \`n()\`, \`.scale()\`, \`.bank()\`, \`.lpf()\`, \`.hpf()\`, \`.resonance()\`, \`.decay()\`, \`.gain()\`, \`.pan()\`, \`.room()\`, \`.delay()\`, \`.delayfeedback()\`, \`.fm()\`, \`.fm2()\`, \`.fm3()\`, \`.fm4()\`, \`.fmh()\`, \`.fmh2()\`, \`.fmh3()\`, \`.fmh4()\`, \`.fmdecay()\`, \`.jux(rev)\`, \`.every()\`, \`.fast()\`, \`.slow()\`, \`.euclid()\`, \`.struct()\`, \`.degradeBy()\`.
4. NUNCA uses \`.feedback()\` (usa \`.delayfeedback()\`), NUNCA uses \`.s("fm:synth")\` (usa \`.s("sine").fm(3).fmh(2)\`), NUNCA uses \`hc\`/\`ho\` (usa \`hh\`/\`oh\`).
5. Controles táctiles en vivo disponibles como variables globales: \`k1\` (MORPH), \`k2\` (TIMBRE/FMH), \`k3\` (FM DEPTH), \`k4\` (DECAY), \`k5\` (CUTOFF), \`k6\` (RESO), \`k7\` (REVERB), \`k8\` (DELAY).
6. Bancos de samples locales/Dexie instalados ahora (úsalos con \`.bank("<id>")\`):
${bankLines}
7. Sintetizadores integrados: sawtooth, square, triangle, sine.
8. Catálogo completo General MIDI (@strudel/soundfonts, 125 instrumentos con prefijo \`gm_\`, variaciones con \`.n(0..N)\`):
   - Teclados/Órganos: gm_piano, gm_epiano1, gm_epiano2, gm_clavinet, gm_harpsichord, gm_drawbar_organ, gm_rock_organ, gm_vibraphone, gm_marimba, gm_celesta
   - Bajos: gm_acoustic_bass, gm_electric_bass_finger, gm_electric_bass_pick, gm_fretless_bass, gm_slap_bass_1, gm_synth_bass_1, gm_synth_bass_2
   - Cuerdas/Coros: gm_violin, gm_cello, gm_pizzicato_strings, gm_string_ensemble_1, gm_synth_strings_1, gm_choir_aahs, gm_orchestral_harp
   - Guitarras/Vientos/Metales: gm_acoustic_guitar_nylon, gm_electric_guitar_jazz, gm_electric_guitar_clean, gm_overdriven_guitar, gm_trumpet, gm_brass_section, gm_alto_sax, gm_tenor_sax, gm_flute, gm_sitar, gm_kalimba
   - Leads/Pads/FX: gm_lead_1_square, gm_lead_2_sawtooth, gm_lead_8_bass_lead, gm_pad_warm, gm_pad_poly, gm_pad_choir, gm_pad_sweep, gm_fx_crystal, gm_fx_atmosphere, gm_steel_drums, gm_taiko_drum
9. Motores DSP personalizados activos ahora:
${customSynthLines}

EJEMPLOS FEW-SHOT VÁLIDOS:
Ejemplo 1 (Bajo ácido):
{"label":"$bass","code":"$bass: n(\\"0 0 3 [5 7] 0 10 7 3\\")\\n  .scale(\\"${ctx.key}\\")\\n  .s(\\"acid303\\")\\n  .lpf(k5)\\n  .resonance(k6)\\n  .decay(k4)\\n  .gain(0.75)","explanation":"Bajo ácido sincopado en ${ctx.key} usando el motor acid303."}

Ejemplo 2 (Percusión breakbeat):
{"label":"$drums","code":"$drums: s(\\"bd ~ [~ bd] ~, ~ sd ~ [sd ~], hh*8\\")\\n  .bank(\\"core909\\")\\n  .gain(0.85)","explanation":"Ritmo breakbeat sincopado con el kit core909."}

Ejemplo 3 (Arpegio FM):
{"label":"$arp","code":"$arp: n(\\"0 2 4 7 9 7 4 2\\")\\n  .scale(\\"${ctx.key}\\")\\n  .s(\\"sine\\")\\n  .fm(k3)\\n  .fmh(k2)\\n  .delay(k8)\\n  .delayfeedback(0.45)\\n  .room(k7)\\n  .gain(0.45)","explanation":"Arpegio cristalino FM mapeado a los encoders de timbre y espacio."}${dynamicPluginExample}

Devuelve SOLO un objeto JSON válido con las claves exactas: "label", "code", "explanation".`;
}

export function buildUserPrompt(ctx: AiGenerationContext): string {
  const stems = parseStems(ctx.existingCode);
  const stemSummary = stems.length
    ? stems.map((s) => `${s.id} (orbit ${s.orbit})`).join(', ')
    : 'ninguna todavía';

  const actionInstructions: Record<AiGenerationContext['action'], string> = {
    generate: 'Genera o reemplaza un bloque etiquetado que cumpla exactamente la petición del usuario.',
    mutate: `Muta y evoluciona SOLO la pista enfocada (${ctx.activeStemId ?? '$bass'}) manteniendo la escala ${ctx.key}, su rol musical y el tempo global.`,
    append: `Crea una NUEVA capa complementaria con un nombre de pista que NO exista todavía en [${stems.map((s) => s.id).join(', ')}].`,
  };

  return `CONTEXTO MUSICAL GLOBAL:
- Tempo: ${ctx.bpm} BPM | Swing: ${ctx.swing}% | Tonalidad/Escala: ${ctx.key}
- Pistas existentes: ${stemSummary}
- Acción solicitada: ${ctx.action.toUpperCase()} — ${actionInstructions[ctx.action]}
- Pista enfocada actualmente: ${ctx.activeStemId ?? 'ninguna'}

CÓDIGO ACTUAL DE LA SESIÓN:
${ctx.existingCode}

PETICIÓN DEL USUARIO:
${ctx.prompt}`;
}
