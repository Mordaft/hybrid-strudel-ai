import { db, type SampleBankRecord, type SampleBlobRecord } from './db.ts';

interface CachedAudioEntry {
  buffer: AudioBuffer;
  approxBytes: number;
  lastUsed: number;
}

/**
 * Lazy asynchronous Blob -> AudioBuffer cache backed by Dexie (IndexedDB)
 * with byte-budget LRU eviction so large sample banks stay lightweight in RAM.
 */
export class AudioBufferCache {
  private readonly cache = new Map<string, CachedAudioEntry>();
  private readonly inflight = new Map<string, Promise<AudioBuffer | null>>();
  private totalBytes = 0;
  private readonly maxBytes: number;

  constructor(maxMegabytes = 128) {
    this.maxBytes = maxMegabytes * 1024 * 1024;
  }

  get sizeBytes(): number {
    return this.totalBytes;
  }

  get entryCount(): number {
    return this.cache.size;
  }

  getSync(key: string): AudioBuffer | null {
    const existing = this.cache.get(key);
    if (!existing) return null;
    existing.lastUsed = performance.now();
    return existing.buffer;
  }

  evictPrefix(prefix: string): void {
    for (const [key, entry] of this.cache.entries()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
        this.totalBytes = Math.max(0, this.totalBytes - entry.approxBytes);
      }
    }
  }

  async getDecoded(key: string, ctx: BaseAudioContext): Promise<AudioBuffer | null> {
    const existing = this.cache.get(key);
    if (existing) {
      existing.lastUsed = performance.now();
      return existing.buffer;
    }

    const pending = this.inflight.get(key);
    if (pending) return pending;

    const promise = (async () => {
      try {
        const record = await db.sampleBlobs.get(key);
        if (!record) return null;
        const arrayBuffer = await record.blob.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
        const approxBytes = decoded.length * decoded.numberOfChannels * 4;
        this.insert(key, decoded, approxBytes);
        return decoded;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    return promise;
  }

  clear(): void {
    this.cache.clear();
    this.totalBytes = 0;
  }

  private insert(key: string, buffer: AudioBuffer, approxBytes: number): void {
    this.cache.set(key, { buffer, approxBytes, lastUsed: performance.now() });
    this.totalBytes += approxBytes;
    this.evictIfNeeded();
  }

  private evictIfNeeded(): void {
    if (this.totalBytes <= this.maxBytes) return;
    const ordered = Array.from(this.cache.entries()).sort((a, b) => a[1].lastUsed - b[1].lastUsed);
    for (const [key, entry] of ordered) {
      if (this.totalBytes <= this.maxBytes) break;
      this.cache.delete(key);
      this.totalBytes -= entry.approxBytes;
    }
  }
}

export const audioBufferCache = new AudioBufferCache(128);

/**
 * Encodes mono Float32 PCM samples into a compact 16-bit PCM WAV Blob.
 * Used to seed the zero-network Core Offline Pack (core909) into Dexie on first launch.
 */
export function encodeMonoWav(samples: Float32Array, sampleRate: number): Blob {
  const byteRate = sampleRate * 2;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function synthKick909(sr = 44100): Float32Array {
  const len = Math.floor(sr * 0.42);
  const out = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const freq = 46 + 150 * Math.exp(-t * 34) + 320 * Math.exp(-t * 180);
    phase += (2 * Math.PI * freq) / sr;
    const amp = Math.exp(-t * 7.8);
    const click = t < 0.006 ? (1 - t / 0.006) * 0.45 : 0;
    out[i] = Math.tanh((Math.sin(phase) * amp + click) * 1.45);
  }
  return out;
}

function synthSnare909(sr = 44100): Float32Array {
  const len = Math.floor(sr * 0.28);
  const out = new Float32Array(len);
  let seed = 0x9e3779b9;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const body = (Math.sin(2 * Math.PI * (185 + 60 * Math.exp(-t * 45)) * t) + 0.5 * Math.sin(2 * Math.PI * 330 * t)) * Math.exp(-t * 18);
    const rawNoise = rand();
    lp += 0.35 * (rawNoise - lp);
    const hpNoise = rawNoise - lp;
    const snare = hpNoise * Math.exp(-t * 13.5) * 0.72;
    out[i] = Math.tanh((body * 0.75 + snare) * 1.2);
  }
  return out;
}

function synthHat(durationSec: number, decayRate: number, sr = 44100): Float32Array {
  const len = Math.floor(sr * durationSec);
  const out = new Float32Array(len);
  const ratios = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let metal = 0;
    for (const f of ratios) {
      metal += Math.sign(Math.sin(2 * Math.PI * f * t));
    }
    metal /= ratios.length;
    const hp = metal - prev * 0.85;
    prev = metal;
    out[i] = Math.tanh(hp * Math.exp(-t * decayRate) * 0.85);
  }
  return out;
}

function synthClap(sr = 44100): Float32Array {
  const len = Math.floor(sr * 0.32);
  const out = new Float32Array(len);
  let seed = 0x12345678;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const burst =
      (t < 0.011 ? 1 : 0) +
      (t >= 0.012 && t < 0.023 ? 0.9 : 0) +
      (t >= 0.024 && t < 0.036 ? 0.85 : 0);
    const tail = t >= 0.032 ? Math.exp(-(t - 0.032) * 14) * 0.75 : 0;
    const n = rand();
    const bp = (n - prev) * 0.7;
    prev = n;
    out[i] = Math.tanh(bp * Math.max(burst, tail) * 1.4);
  }
  return out;
}

export const CORE_OFFLINE_BANK_ID = 'core909';

/**
 * Ensures the Core Offline Sample Pack exists in Dexie (100% offline, zero external fetches).
 */
export async function ensureCoreOfflineSamplePack(): Promise<SampleBankRecord> {
  const existing = await db.sampleBanks.get(CORE_OFFLINE_BANK_ID);
  if (existing) return existing;

  const sr = 44100;
  const generated: Array<{ sound: string; pcm: Float32Array }> = [
    { sound: 'bd', pcm: synthKick909(sr) },
    { sound: 'sd', pcm: synthSnare909(sr) },
    { sound: 'hh', pcm: synthHat(0.08, 42, sr) },
    { sound: 'oh', pcm: synthHat(0.36, 7.5, sr) },
    { sound: 'cp', pcm: synthClap(sr) },
  ];

  const blobs: SampleBlobRecord[] = generated.map(({ sound, pcm }) => {
    const blob = encodeMonoWav(pcm, sr);
    return {
      key: `${CORE_OFFLINE_BANK_ID}/${sound}/0`,
      bankId: CORE_OFFLINE_BANK_ID,
      soundName: sound,
      index: 0,
      mimeType: 'audio/wav',
      bytes: blob.size,
      blob,
    };
  });

  const now = Date.now();
  const bank: SampleBankRecord = {
    id: CORE_OFFLINE_BANK_ID,
    name: 'Core 909 Offline Pack',
    source: 'core',
    sampleCount: blobs.length,
    totalBytes: blobs.reduce((acc, b) => acc + b.bytes, 0),
    sounds: generated.map((g) => g.sound),
    createdAt: now,
    updatedAt: now,
  };

  await db.transaction('rw', db.sampleBanks, db.sampleBlobs, async () => {
    await db.sampleBlobs.bulkPut(blobs);
    await db.sampleBanks.put(bank);
  });

  return bank;
}
