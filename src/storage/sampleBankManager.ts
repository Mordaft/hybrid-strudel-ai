import { unzipSync } from 'fflate';
import { createSignal } from '../state/signal.ts';
import {
  db,
  type SampleBankRecord,
  type SampleBankSource,
  type SampleBlobRecord,
} from './db.ts';
import {
  audioBufferCache,
  CORE_OFFLINE_BANK_ID,
  encodeMonoWav,
} from './audioBufferCache.ts';
import {
  mountDexieBankToSuperdough,
  unmountBankFromSuperdough,
} from '../audio/sampleBridge.ts';

export interface SampleImportProgress {
  phase: 'manifest' | 'download' | 'extract' | 'persist' | 'done';
  current: number;
  total: number;
  bytes: number;
  label: string;
}

export interface ManifestSampleEntry {
  soundName: string;
  index: number;
  url: string;
}

const AUDIO_EXT_RE = /\.(wav|mp3|ogg|flac|webm|m4a|aac)$/i;

const MIME_BY_EXT: Record<string, string> = {
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  webm: 'audio/webm',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
};

/**
 * Superdough resolves `.bank("<bankId>")` by splitting `${bank}_${sound}` on `_`,
 * so bank IDs must use lowercase `[a-z0-9-]` (never underscores!).
 */
export function sanitizeBankId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[_\s/\\]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'custom-bank';
}

export function sanitizeSoundName(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
  return cleaned || 'sample';
}

export function guessAudioMime(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? 'wav';
  return MIME_BY_EXT[ext] ?? 'audio/wav';
}

export function isAudioFilename(filename: string): boolean {
  return AUDIO_EXT_RE.test(filename.trim());
}

/**
 * Infers a Strudel sound category name (`bd`, `sd`, `hh`, `vox`, etc.) from a relative file path.
 * - If inside a subfolder (`bd/kick01.wav` or `kit/bd/01.wav`), uses the immediate parent folder (`bd`).
 * - Otherwise strips trailing digits/separators from filename (`kick_01.wav` -> `kick`).
 */
export function inferSoundNameFromPath(relativePath: string, rootFolderToIgnore?: string): string {
  const parts = relativePath
    .replace(/\\/g, '/')
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const parent = parts[parts.length - 2];
    if (!rootFolderToIgnore || parent.toLowerCase() !== rootFolderToIgnore.toLowerCase()) {
      return sanitizeSoundName(parent);
    }
  }

  const filename = parts[parts.length - 1] ?? 'sample.wav';
  const stem = filename.replace(AUDIO_EXT_RE, '');
  const stripped = stem.replace(/[-_.\s]*\d+$/, '') || stem;
  return sanitizeSoundName(stripped);
}

/**
 * Resolves `github:owner/repo[/branch]` shorthands or base URLs to a concrete `strudel.json` URL.
 */
export function resolveManifestUrl(input: string): {
  manifestUrl: string;
  suggestedBankId: string;
} {
  const trimmed = input.trim();
  if (trimmed.startsWith('github:')) {
    const rest = trimmed.slice('github:'.length).replace(/^\/+|\/+$/g, '');
    const segs = rest.split('/').filter(Boolean);
    if (segs.length < 2) {
      throw new Error('Formato GitHub inválido. Usa github:usuario/repositorio o github:usuario/repo/rama');
    }
    const [owner, repo, branch = 'main', ...subpath] = segs;
    const prefix = subpath.length ? `${subpath.join('/')}/` : '';
    const filePart = prefix.endsWith('.json') ? prefix.slice(0, -1) : `${prefix}strudel.json`;
    return {
      manifestUrl: `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePart}`,
      suggestedBankId: sanitizeBankId(repo),
    };
  }

  const url = new URL(trimmed);
  const pathClean = url.pathname.replace(/\/+$/, '');
  const lastSeg = pathClean.split('/').filter(Boolean).pop() ?? 'remote-bank';

  if (pathClean.endsWith('.json')) {
    const parentSeg = pathClean.split('/').filter(Boolean).slice(-2, -1)[0] ?? 'remote-bank';
    return {
      manifestUrl: url.toString(),
      suggestedBankId: sanitizeBankId(lastSeg === 'strudel.json' ? parentSeg : lastSeg.replace(/\.json$/i, '')),
    };
  }

  url.pathname = `${pathClean}/strudel.json`;
  return {
    manifestUrl: url.toString(),
    suggestedBankId: sanitizeBankId(lastSeg),
  };
}

/**
 * Parses a standard Strudel `strudel.json` manifest (`_base` + string | string[] | Record<string, string>)
 * into normalized `{ soundName, index, url }` download tasks.
 */
export function parseStrudelManifest(
  manifest: Record<string, unknown>,
  manifestUrl: string,
  maxVariationsPerSound = 16,
): ManifestSampleEntry[] {
  const rawBase = typeof manifest._base === 'string' ? manifest._base.trim() : '';
  const baseHref = rawBase
    ? new URL(rawBase.endsWith('/') ? rawBase : `${rawBase}/`, manifestUrl).toString()
    : new URL('./', manifestUrl).toString();

  const entries: ManifestSampleEntry[] = [];

  for (const [key, val] of Object.entries(manifest)) {
    if (key.startsWith('_')) continue;
    const soundName = sanitizeSoundName(key);
    if (!soundName) continue;

    let urls: string[] = [];
    if (typeof val === 'string') {
      urls = [val];
    } else if (Array.isArray(val)) {
      urls = val.filter((item): item is string => typeof item === 'string');
    } else if (val && typeof val === 'object') {
      urls = Object.values(val).filter((item): item is string => typeof item === 'string');
    }

    const capped = urls.slice(0, Math.max(1, maxVariationsPerSound));
    capped.forEach((rel, idx) => {
      const resolved = new URL(rel, baseHref).toString();
      entries.push({ soundName, index: idx, url: resolved });
    });
  }

  return entries;
}

// --- Procedural Offline Core-808 Analog Pack (100% offline zero-network bank) ---

export const OFFLINE_808_BANK_ID = 'core808';

function synth808Kick(sr = 44100): Float32Array {
  const len = Math.floor(sr * 0.68);
  const out = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const freq = 48 + 95 * Math.exp(-t * 28);
    phase += (2 * Math.PI * freq) / sr;
    const amp = Math.exp(-t * 4.2);
    const click = t < 0.004 ? (1 - t / 0.004) * 0.25 : 0;
    out[i] = Math.tanh((Math.sin(phase) * amp + click) * 1.3);
  }
  return out;
}

function synth808Snare(sr = 44100): Float32Array {
  const len = Math.floor(sr * 0.24);
  const out = new Float32Array(len);
  let seed = 0x51f2a3b4;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const tone = (Math.sin(2 * Math.PI * 180 * t) + 0.6 * Math.sin(2 * Math.PI * 332 * t)) * Math.exp(-t * 22);
    const snap = rand() * Math.exp(-t * 17) * 0.65;
    out[i] = Math.tanh((tone * 0.65 + snap) * 1.25);
  }
  return out;
}

function synth808Cowbell(sr = 44100): Float32Array {
  const len = Math.floor(sr * 0.28);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const sq1 = Math.sign(Math.sin(2 * Math.PI * 540 * t));
    const sq2 = Math.sign(Math.sin(2 * Math.PI * 800 * t));
    const env = Math.exp(-t * 14) * 0.7 + Math.exp(-t * 5.5) * 0.25;
    out[i] = Math.tanh((sq1 + sq2) * 0.35 * env);
  }
  return out;
}

function synth808Tom(freqBase: number, sr = 44100): Float32Array {
  const len = Math.floor(sr * 0.34);
  const out = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const freq = freqBase * (1 + 0.55 * Math.exp(-t * 22));
    phase += (2 * Math.PI * freq) / sr;
    out[i] = Math.tanh(Math.sin(phase) * Math.exp(-t * 8.5) * 1.15);
  }
  return out;
}

function synth808Hat(dur: number, decay: number, sr = 44100): Float32Array {
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);
  const freqs = [243, 367, 451, 612, 735, 918];
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let sum = 0;
    for (const f of freqs) sum += Math.sign(Math.sin(2 * Math.PI * f * t));
    sum /= freqs.length;
    const hp = sum - prev * 0.88;
    prev = sum;
    out[i] = Math.tanh(hp * Math.exp(-t * decay) * 0.9);
  }
  return out;
}

export class SampleBankManager {
  readonly banks = createSignal<SampleBankRecord[]>([]);

  async refresh(): Promise<SampleBankRecord[]> {
    const all = await db.sampleBanks.orderBy('id').toArray();
    this.banks.set(all);
    return all;
  }

  getBankIds(): string[] {
    const list = this.banks.value.map((b) => b.id);
    return list.length ? list : [CORE_OFFLINE_BANK_ID];
  }

  /**
   * Persists a collection of audio blobs under `bankId` in Dexie and immediately mounts into Superdough.
   */
  async saveAndMountBank(params: {
    bankId: string;
    name: string;
    source: SampleBankSource;
    manifestUrl?: string;
    items: Array<{ soundName: string; blob: Blob; mimeType?: string }>;
    onProgress?: (p: SampleImportProgress) => void;
  }): Promise<SampleBankRecord> {
    const bankId = sanitizeBankId(params.bankId);
    if (!params.items.length) {
      throw new Error('No se encontraron archivos de audio válidos para el banco.');
    }

    const counters = new Map<string, number>();
    const blobRecords: SampleBlobRecord[] = [];
    let totalBytes = 0;

    for (const item of params.items) {
      const soundName = sanitizeSoundName(item.soundName);
      const index = counters.get(soundName) ?? 0;
      counters.set(soundName, index + 1);

      const bytes = item.blob.size;
      totalBytes += bytes;

      blobRecords.push({
        key: `${bankId}/${soundName}/${index}`,
        bankId,
        soundName,
        index,
        mimeType: item.mimeType || item.blob.type || 'audio/wav',
        bytes,
        blob: item.blob,
      });
    }

    params.onProgress?.({
      phase: 'persist',
      current: blobRecords.length,
      total: blobRecords.length,
      bytes: totalBytes,
      label: `Guardando ${blobRecords.length} samples en IndexedDB (Dexie)...`,
    });

    const now = Date.now();
    const existing = await db.sampleBanks.get(bankId);
    const bankRecord: SampleBankRecord = {
      id: bankId,
      name: params.name.trim() || bankId,
      source: params.source,
      manifestUrl: params.manifestUrl,
      sampleCount: blobRecords.length,
      totalBytes,
      sounds: Array.from(counters.keys()).sort(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    audioBufferCache.evictPrefix(`${bankId}/`);
    unmountBankFromSuperdough(bankId);

    await db.transaction('rw', db.sampleBanks, db.sampleBlobs, async () => {
      await db.sampleBlobs.where('bankId').equals(bankId).delete();
      await db.sampleBlobs.bulkPut(blobRecords);
      await db.sampleBanks.put(bankRecord);
    });

    await mountDexieBankToSuperdough(bankId);
    await this.refresh();

    params.onProgress?.({
      phase: 'done',
      current: blobRecords.length,
      total: blobRecords.length,
      bytes: totalBytes,
      label: `Banco "${bankId}" listo (${blobRecords.length} samples, ${bankRecord.sounds.join(', ')}).`,
    });

    return bankRecord;
  }

  /**
   * Installs the zero-network procedural Analog TR-808 bank (`core808`) into Dexie & Superdough.
   */
  async installOffline808Bank(
    onProgress?: (p: SampleImportProgress) => void,
  ): Promise<SampleBankRecord> {
    const sr = 44100;
    const specs: Array<{ soundName: string; pcm: Float32Array }> = [
      { soundName: 'bd', pcm: synth808Kick(sr) },
      { soundName: 'sd', pcm: synth808Snare(sr) },
      { soundName: 'hh', pcm: synth808Hat(0.065, 48, sr) },
      { soundName: 'oh', pcm: synth808Hat(0.34, 8.5, sr) },
      { soundName: 'cb', pcm: synth808Cowbell(sr) },
      { soundName: 'lt', pcm: synth808Tom(98, sr) },
      { soundName: 'ht', pcm: synth808Tom(165, sr) },
    ];

    const items = specs.map((s) => ({
      soundName: s.soundName,
      blob: encodeMonoWav(s.pcm, sr),
      mimeType: 'audio/wav',
    }));

    return this.saveAndMountBank({
      bankId: OFFLINE_808_BANK_ID,
      name: 'Core 808 Analog Pack',
      source: 'core',
      items,
      onProgress,
    });
  }

  /**
   * Downloads a remote `strudel.json` sample bank (or `.zip` URL / `github:owner/repo`) into Dexie.
   */
  async importFromUrl(
    rawUrlOrShorthand: string,
    options?: {
      bankId?: string;
      maxVariationsPerSound?: number;
      onProgress?: (p: SampleImportProgress) => void;
    },
  ): Promise<SampleBankRecord> {
    const trimmed = rawUrlOrShorthand.trim();
    if (!trimmed) {
      throw new Error('Introduce una URL strudel.json, un archivo .zip o github:usuario/repo.');
    }

    // Direct remote .zip archive support
    if (/\.zip(\?.*)?$/i.test(trimmed) && !trimmed.startsWith('github:')) {
      options?.onProgress?.({
        phase: 'download',
        current: 0,
        total: 1,
        bytes: 0,
        label: 'Descargando paquete .zip remoto...',
      });
      const res = await fetch(trimmed);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} al descargar ${trimmed}`);
      }
      const buf = await res.arrayBuffer();
      const urlFilename = new URL(trimmed).pathname.split('/').pop()?.replace(/\.zip$/i, '') || 'zip-bank';
      return this.importFromZip(buf, options?.bankId || urlFilename, 'remote', options?.onProgress);
    }

    const { manifestUrl, suggestedBankId } = resolveManifestUrl(trimmed);
    const targetBankId = sanitizeBankId(options?.bankId?.trim() || suggestedBankId);

    options?.onProgress?.({
      phase: 'manifest',
      current: 0,
      total: 1,
      bytes: 0,
      label: `Leyendo manifiesto ${manifestUrl}...`,
    });

    const manifestRes = await fetch(manifestUrl);
    if (!manifestRes.ok) {
      throw new Error(`No se pudo descargar strudel.json (HTTP ${manifestRes.status}). Verifica la URL y CORS.`);
    }

    const json = (await manifestRes.json()) as Record<string, unknown>;
    const tasks = parseStrudelManifest(json, manifestUrl, options?.maxVariationsPerSound ?? 8);
    if (!tasks.length) {
      throw new Error('El manifiesto strudel.json no contiene entradas de audio válidas.');
    }

    const downloaded: Array<{ soundName: string; index: number; blob: Blob; mimeType: string }> = [];
    let completed = 0;
    let totalBytes = 0;
    let cursor = 0;
    const concurrency = Math.min(6, tasks.length);

    const worker = async () => {
      while (cursor < tasks.length) {
        const idx = cursor++;
        const task = tasks[idx];
        const resp = await fetch(task.url);
        if (resp.ok) {
          const blob = await resp.blob();
          const mimeType = blob.type || guessAudioMime(task.url);
          totalBytes += blob.size;
          downloaded.push({
            soundName: task.soundName,
            index: task.index,
            blob: new Blob([blob], { type: mimeType }),
            mimeType,
          });
        }
        completed++;
        options?.onProgress?.({
          phase: 'download',
          current: completed,
          total: tasks.length,
          bytes: totalBytes,
          label: `Descargando ${task.soundName} (${completed}/${tasks.length})...`,
        });
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    if (!downloaded.length) {
      throw new Error('Ningún sample pudo descargarse desde el manifiesto remoto.');
    }

    downloaded.sort((a, b) => a.soundName.localeCompare(b.soundName) || a.index - b.index);

    return this.saveAndMountBank({
      bankId: targetBankId,
      name: options?.bankId?.trim() || suggestedBankId,
      source: 'remote',
      manifestUrl,
      items: downloaded.map((d) => ({
        soundName: d.soundName,
        blob: d.blob,
        mimeType: d.mimeType,
      })),
      onProgress: options?.onProgress,
    });
  }

  /**
   * Extracts a `.zip` archive (via `fflate`) into a Dexie sample bank and mounts it in Superdough.
   */
  async importFromZip(
    zipSource: ArrayBuffer | Uint8Array | Blob,
    bankName: string,
    source: SampleBankSource = 'local-import',
    onProgress?: (p: SampleImportProgress) => void,
  ): Promise<SampleBankRecord> {
    const rawBytes =
      zipSource instanceof Uint8Array
        ? zipSource
        : zipSource instanceof Blob
          ? new Uint8Array(await zipSource.arrayBuffer())
          : new Uint8Array(zipSource);

    onProgress?.({
      phase: 'extract',
      current: 0,
      total: 1,
      bytes: rawBytes.byteLength,
      label: 'Descomprimiendo archivo .zip en memoria...',
    });

    const files = unzipSync(rawBytes);
    const paths = Object.keys(files).filter(
      (p) => !p.endsWith('/') && !p.includes('__MACOSX') && !p.split('/').pop()?.startsWith('.'),
    );

    // Detect optional single top-level wrapper folder inside the zip
    const topFolders = new Set(
      paths.map((p) => p.split('/')[0]).filter((_, idx) => paths[idx].includes('/')),
    );
    const commonRoot = topFolders.size === 1 ? Array.from(topFolders)[0] : undefined;

    const items: Array<{ soundName: string; blob: Blob; mimeType: string }> = [];

    for (const path of paths) {
      if (!isAudioFilename(path)) continue;
      const data = files[path];
      if (!data || data.byteLength === 0) continue;
      const mimeType = guessAudioMime(path);
      const soundName = inferSoundNameFromPath(path, commonRoot);
      const copy = new Uint8Array(data.byteLength);
      copy.set(data);
      items.push({
        soundName,
        blob: new Blob([copy.buffer], { type: mimeType }),
        mimeType,
      });
    }

    return this.saveAndMountBank({
      bankId: sanitizeBankId(bankName || commonRoot || 'zip-kit'),
      name: bankName || commonRoot || 'ZIP Sample Kit',
      source,
      items,
      onProgress,
    });
  }

  /**
   * Imports dragged/selected local audio files (or a `.zip` file) into Dexie & Superdough.
   */
  async importFromFiles(
    fileList: Iterable<File>,
    bankName: string,
    source: SampleBankSource = 'local-import',
    onProgress?: (p: SampleImportProgress) => void,
  ): Promise<SampleBankRecord> {
    const files = Array.from(fileList);
    if (!files.length) {
      throw new Error('Selecciona o arrastra al menos un archivo de audio o .zip.');
    }

    if (files.length === 1 && /\.zip$/i.test(files[0].name)) {
      const derivedName = bankName.trim() || files[0].name.replace(/\.zip$/i, '');
      return this.importFromZip(files[0], derivedName, source, onProgress);
    }

    const firstRel = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
    const rootFolder = firstRel.includes('/') ? firstRel.split('/')[0] : undefined;
    const effectiveName = bankName.trim() || rootFolder || 'local-kit';

    const items: Array<{ soundName: string; blob: Blob; mimeType: string }> = [];
    for (const file of files) {
      if (!isAudioFilename(file.name)) continue;
      const relPath =
        (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      const soundName = inferSoundNameFromPath(relPath, rootFolder);
      const mimeType = file.type || guessAudioMime(file.name);
      items.push({
        soundName,
        blob: file,
        mimeType,
      });
    }

    return this.saveAndMountBank({
      bankId: sanitizeBankId(effectiveName),
      name: effectiveName,
      source,
      items,
      onProgress,
    });
  }

  async deleteBank(bankId: string): Promise<void> {
    if (bankId === CORE_OFFLINE_BANK_ID) {
      throw new Error('El banco base core909 forma parte del motor offline y no se puede eliminar.');
    }
    audioBufferCache.evictPrefix(`${bankId}/`);
    unmountBankFromSuperdough(bankId);

    await db.transaction('rw', db.sampleBanks, db.sampleBlobs, async () => {
      await db.sampleBlobs.where('bankId').equals(bankId).delete();
      await db.sampleBanks.delete(bankId);
    });

    await this.refresh();
  }
}

export const sampleBankManager = new SampleBankManager();
