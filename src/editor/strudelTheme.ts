import { EditorView } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { autocompletion, type Completion, type CompletionContext } from '@codemirror/autocomplete';
import { tags } from '@lezer/highlight';
import { registeredSoundfonts } from '../audio/soundfontsBridge.ts';
import { sampleBankManager } from '../storage/sampleBankManager.ts';
import { pluginRegistry } from '../plugins/pluginRegistry.ts';

export const strudelThemeExtension = EditorView.theme(
  {
    '&': {
      height: '100%',
      maxHeight: '100%',
      fontSize: '0.78rem',
      backgroundColor: '#070a10',
      color: '#e2e8f0',
    },
    '&.cm-focused': {
      outline: 'none',
    },
    '.cm-scroller': {
      overflow: 'auto',
      fontFamily: 'var(--font-mono)',
      lineHeight: '1.55',
      scrollbarGutter: 'stable',
    },
    '.cm-content': {
      caretColor: '#22d3ee',
      padding: '6px 0',
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeftColor: '#22d3ee',
      borderLeftWidth: '2px',
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(34, 211, 238, 0.18)',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(34, 211, 238, 0.055)',
    },
    '.cm-gutters': {
      backgroundColor: '#090d15',
      borderRight: '1px solid #1d2432',
      color: '#475569',
      fontFamily: 'var(--font-mono)',
      fontSize: '0.68rem',
      userSelect: 'none',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#111827',
      color: '#22d3ee',
    },
    '.cm-foldPlaceholder': {
      backgroundColor: '#161c27',
      border: '1px solid #2a3345',
      color: '#f59e0b',
      borderRadius: '3px',
      padding: '0 4px',
      fontSize: '0.68rem',
    },
    '.cm-tooltip.cm-tooltip-autocomplete': {
      backgroundColor: '#11161f',
      border: '1px solid #2a3345',
      borderRadius: '6px',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.65)',
      fontFamily: 'var(--font-mono)',
      fontSize: '0.72rem',
    },
    '.cm-tooltip-autocomplete ul li[aria-selected]': {
      backgroundColor: 'rgba(34, 211, 238, 0.18)',
      color: '#cffafe',
    },
  },
  { dark: true },
);

const strudelHighlightStyle = HighlightStyle.define([
  { tag: [tags.string, tags.special(tags.string)], color: '#f59e0b' },
  { tag: tags.number, color: '#34d399' },
  { tag: [tags.keyword, tags.operator, tags.definitionKeyword], color: '#22d3ee' },
  { tag: [tags.propertyName, tags.function(tags.propertyName)], color: '#a78bfa' },
  { tag: [tags.function(tags.variableName), tags.variableName], color: '#e2e8f0' },
  { tag: tags.labelName, color: '#22d3ee', fontWeight: '700' },
  { tag: tags.comment, color: '#64748b', fontStyle: 'italic' },
  { tag: [tags.bool, tags.null], color: '#fb7185' },
]);

export const strudelSyntaxExtension = [
  strudelThemeExtension,
  syntaxHighlighting(strudelHighlightStyle),
];

const STRUDEL_COMPLETIONS: Completion[] = [
  // Core pattern sources
  { label: 's', type: 'function', info: 'Pattern de samples o sintes: s("bd sd")' },
  { label: 'sound', type: 'function', info: 'Alias de s()' },
  { label: 'note', type: 'function', info: 'Notas musicales: note("c3 e3 g3")' },
  { label: 'n', type: 'function', info: 'Grados de escala o índices: n("0 2 4 7")' },
  { label: 'scale', type: 'method', info: '.scale("F:minor")' },
  { label: 'bank', type: 'method', info: '.bank("core909")' },
  { label: 'struct', type: 'method', info: '.struct("x ~ x x ~ x ~ x")' },
  { label: 'euclid', type: 'method', info: '.euclid(3, 8)' },
  // Filter & Envelope
  { label: 'lpf', type: 'method', info: 'Filtro paso bajo (Hz)' },
  { label: 'hpf', type: 'method', info: 'Filtro paso alto (Hz)' },
  { label: 'resonance', type: 'method', info: 'Resonancia Q del filtro' },
  { label: 'decay', type: 'method', info: 'Decay en segundos' },
  { label: 'gain', type: 'method', info: 'Ganancia por evento' },
  { label: 'pan', type: 'method', info: 'Panorama estéreo (0..1)' },
  // Space & Time
  { label: 'room', type: 'method', info: 'Envío a reverb (0..1)' },
  { label: 'delay', type: 'method', info: 'Envío a delay (0..1)' },
  { label: 'delayfeedback', type: 'method', info: 'Feedback de delay (0..0.95)' },
  { label: 'fm', type: 'method', info: 'Índice de modulación FM' },
  { label: 'fmh', type: 'method', info: 'Ratio armónico FM' },
  { label: 'fmdecay', type: 'method', info: 'Decay de envolvente FM' },
  { label: 'jux', type: 'method', info: '.jux(rev)' },
  { label: 'every', type: 'method', info: '.every(4, x => x.rev())' },
  { label: 'fast', type: 'method', info: '.fast(2)' },
  { label: 'slow', type: 'method', info: '.slow(2)' },
  { label: 'degradeBy', type: 'method', info: '.degradeBy(0.25)' },
  { label: 'sometimesBy', type: 'method', info: '.sometimesBy(0.25, x => x.fast(2))' },
  { label: 'off', type: 'method', info: '.off(0.125, x => x.gain(0.5))' },
  { label: 'loadSoundfont', type: 'function', info: 'Carga un archivo SoundFont2 (.sf2) externo' },
  { label: 'soundfont', type: 'method', info: '.soundfont(sf, presetIndex)' },
  // Registered Synths & Banks
  { label: 'acid303', type: 'constant', info: 'Motor DSP 303 integrado' },
  { label: 'core909', type: 'constant', info: 'Banco offline 909 en Dexie' },
  { label: 'sawtooth', type: 'constant', info: 'Oscilador diente de sierra' },
  { label: 'sine', type: 'constant', info: 'Oscilador senoidal' },
  { label: 'square', type: 'constant', info: 'Oscilador cuadrado' },
  { label: 'triangle', type: 'constant', info: 'Oscilador triangular' },
  // Live ref() macros
  { label: 'k1', type: 'variable', info: 'Macro vivo k1 (MORPH)' },
  { label: 'k2', type: 'variable', info: 'Macro vivo k2 (TIMBRE)' },
  { label: 'k3', type: 'variable', info: 'Macro vivo k3 (FM DEPTH)' },
  { label: 'k4', type: 'variable', info: 'Macro vivo k4 (DECAY)' },
  { label: 'k5', type: 'variable', info: 'Macro vivo k5 (CUTOFF)' },
  { label: 'k6', type: 'variable', info: 'Macro vivo k6 (RESO)' },
  { label: 'k7', type: 'variable', info: 'Macro vivo k7 (REVERB)' },
  { label: 'k8', type: 'variable', info: 'Macro vivo k8 (DELAY)' },
];

function strudelCompletionSource(context: CompletionContext) {
  const word = context.matchBefore(/[\w$]+/);
  if (!word || (word.from === word.to && !context.explicit)) return null;

  const dynamicOptions: Completion[] = [...STRUDEL_COMPLETIONS];
  const seen = new Set(dynamicOptions.map((c) => c.label));

  for (const sf of registeredSoundfonts.value) {
    if (seen.has(sf.name)) continue;
    seen.add(sf.name);
    dynamicOptions.push({
      label: sf.name,
      type: 'constant',
      info: `SoundFont GM: ${sf.label} (${sf.variations} variaciones via .n())`,
    });
  }

  for (const bank of sampleBankManager.banks.value) {
    if (seen.has(bank.id)) continue;
    seen.add(bank.id);
    dynamicOptions.push({
      label: bank.id,
      type: 'constant',
      info: `Banco Dexie (${bank.sounds.slice(0, 6).join(', ')})`,
    });
  }

  for (const synth of pluginRegistry.getActiveDspSynthSummaries()) {
    if (!seen.has(synth.soundName)) {
      seen.add(synth.soundName);
      dynamicOptions.push({
        label: synth.soundName,
        type: 'constant',
        info: `Plugin DSP activo: ${synth.name}`,
      });
    }
    for (const p of synth.params) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        dynamicOptions.push({
          label: p.id,
          type: 'method',
          info: `Parámetro DSP (${synth.soundName}): ${p.label}`,
        });
      }
    }
  }

  return {
    from: word.from,
    options: dynamicOptions,
    validFor: /^[\w$]*$/,
  };
}

export const strudelAutocompleteExtension = autocompletion({
  override: [strudelCompletionSource],
});
