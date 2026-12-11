import { getFontBufferSource, registerSoundfonts } from '@strudel/soundfonts';
import { getAudioContext, initAudio, onceEnded, soundMap } from 'superdough';
import { createSignal } from '../state/signal.ts';

export type SoundfontFamily =
  | 'keys'
  | 'bass'
  | 'guitar'
  | 'strings'
  | 'brass-wind'
  | 'synth-lead'
  | 'synth-pad'
  | 'perc-fx';

export interface SoundfontEntry {
  name: string;
  label: string;
  family: SoundfontFamily;
  variations: number;
  defaultFont: string;
}

export const SOUNDFONT_FAMILY_LABELS: Record<SoundfontFamily, string> = {
  keys: 'PIANO / KEYS / ORGAN',
  bass: 'BASS',
  guitar: 'GUITAR / ETHNIC',
  strings: 'STRINGS / CHOIR',
  'brass-wind': 'BRASS / WIND',
  'synth-lead': 'SYNTH LEAD',
  'synth-pad': 'SYNTH PAD',
  'perc-fx': 'PERC / FX',
};

export function classifySoundfontFamily(name: string): SoundfontFamily {
  const n = name.toLowerCase();
  if (n.startsWith('gm_lead_')) return 'synth-lead';
  if (n.startsWith('gm_pad_')) return 'synth-pad';
  if (n.startsWith('gm_fx_')) return 'perc-fx';
  if (n.includes('bass') && !n.includes('bassoon') && !n.includes('contrabass')) return 'bass';
  if (
    n.includes('piano') ||
    n.includes('harpsichord') ||
    n.includes('clavinet') ||
    n.includes('celesta') ||
    n.includes('organ') ||
    n.includes('accordion') ||
    n.includes('harmonica') ||
    n.includes('bandoneon')
  ) {
    return 'keys';
  }
  if (
    n.includes('guitar') && !n.includes('fret_noise') ||
    n.includes('sitar') ||
    n.includes('banjo') ||
    n.includes('shamisen') ||
    n.includes('koto') ||
    n.includes('dulcimer')
  ) {
    return 'guitar';
  }
  if (
    n.includes('violin') ||
    n.includes('viola') ||
    n.includes('cello') ||
    n.includes('contrabass') ||
    n.includes('string') ||
    n.includes('harp') ||
    n.includes('choir') ||
    n.includes('voice_oohs') ||
    n.includes('orchestra_hit') ||
    n.includes('fiddle')
  ) {
    return 'strings';
  }
  if (
    n.includes('trumpet') ||
    n.includes('trombone') ||
    n.includes('tuba') ||
    n.includes('horn') ||
    n.includes('brass') ||
    n.includes('sax') ||
    n.includes('oboe') ||
    n.includes('bassoon') ||
    n.includes('clarinet') ||
    n.includes('piccolo') ||
    n.includes('flute') ||
    n.includes('recorder') ||
    n.includes('bottle') ||
    n.includes('shakuhachi') ||
    n.includes('whistle') ||
    n.includes('ocarina') ||
    n.includes('bagpipe') ||
    n.includes('shanai')
  ) {
    return 'brass-wind';
  }
  return 'perc-fx';
}

export function formatSoundfontLabel(name: string): string {
  return name
    .replace(/^gm_/, '')
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

export const registeredSoundfonts = createSignal<SoundfontEntry[]>([]);
let soundfontsRegistered = false;

/**
 * Registers all General MIDI soundfont instruments from `@strudel/soundfonts`
 * into Superdough's `soundMap` once and populates the reactive catalog signal.
 */
export function ensureSoundfontsRegistered(): SoundfontEntry[] {
  if (!soundfontsRegistered) {
    registerSoundfonts();
    soundfontsRegistered = true;
  }

  const map = soundMap.get() as Record<
    string,
    { data?: { type?: string; fonts?: string[] } } | undefined
  >;

  const entries: SoundfontEntry[] = [];
  for (const [name, entry] of Object.entries(map)) {
    if (entry?.data?.type !== 'soundfont') continue;
    const fonts = Array.isArray(entry.data.fonts) ? entry.data.fonts : [];
    entries.push({
      name,
      label: formatSoundfontLabel(name),
      family: classifySoundfontFamily(name),
      variations: fonts.length,
      defaultFont: fonts[0] ?? '',
    });
  }

  registeredSoundfonts.set(entries);
  return entries;
}

/**
 * Auditions any registered GM soundfont instrument (also warming the PWA Workbox CacheFirst cache).
 */
export async function previewSoundfont(soundName: string, note = 'c4'): Promise<boolean> {
  const catalog = registeredSoundfonts.value.length
    ? registeredSoundfonts.value
    : ensureSoundfontsRegistered();
  const entry = catalog.find((e) => e.name === soundName);
  if (!entry || !entry.defaultFont) return false;

  await initAudio();
  const ac = getAudioContext();
  if (ac.state === 'suspended') {
    await ac.resume();
  }

  const src = await getFontBufferSource(entry.defaultFont, { note }, ac);
  const env = ac.createGain();
  const now = ac.currentTime;
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.45, now + 0.015);
  env.gain.setValueAtTime(0.42, now + 0.45);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

  src.connect(env);
  env.connect(ac.destination);
  onceEnded(src, () => {
    src.disconnect();
    env.disconnect();
  });

  src.start(now);
  src.stop(now + 0.75);
  return true;
}
