import { getAudioContext, getSound, initAudio, onceEnded, registerSound, soundMap } from 'superdough';
import { db } from '../storage/db.ts';
import { audioBufferCache, CORE_OFFLINE_BANK_ID } from '../storage/audioBufferCache.ts';

/**
 * Mounts a sample bank persisted in Dexie (IndexedDB) directly into Superdough's soundMap.
 * Uses synchronous fast-path lookup on already-decoded LRU buffers and lazy async decode on first hit.
 */
export async function mountDexieBankToSuperdough(bankId: string): Promise<string[]> {
  const bank = await db.sampleBanks.get(bankId);
  if (!bank) return [];

  const blobs = await db.sampleBlobs.where('bankId').equals(bankId).toArray();
  const grouped = new Map<string, string[]>();

  for (const record of blobs) {
    const list = grouped.get(record.soundName) ?? [];
    list[record.index] = record.key;
    grouped.set(record.soundName, list);
  }

  const registeredNames: string[] = [];

  for (const [soundName, keys] of grouped.entries()) {
    const compactKeys = keys.filter(Boolean);
    if (!compactKeys.length) continue;

    const playResolvedBuffer = (
      ac: AudioContext,
      buffer: AudioBuffer,
      time: number,
      value: Record<string, unknown>,
      onended: () => void,
    ) => {
      if (ac.currentTime > time + 0.08) {
        onended();
        return undefined;
      }

      const source = ac.createBufferSource();
      source.buffer = buffer;

      const speed = typeof value.speed === 'number' && value.speed !== 0 ? Math.abs(value.speed) : 1;
      source.playbackRate.setValueAtTime(speed, time);

      const env = ac.createGain();
      const duration = Math.min(
        typeof value.duration === 'number' && value.clip ? value.duration : buffer.duration / speed,
        buffer.duration / speed,
      );
      env.gain.setValueAtTime(1, time);
      env.gain.setValueAtTime(1, Math.max(time, time + duration - 0.008));
      env.gain.linearRampToValueAtTime(0.0001, time + duration + 0.01);

      source.connect(env);
      onceEnded(source, () => {
        source.disconnect();
        env.disconnect();
        onended();
      });

      source.start(time);
      source.stop(time + duration + 0.02);

      return {
        node: env,
        stop: (stopTime: number) => {
          try {
            source.stop(stopTime);
          } catch {
            // already stopped
          }
        },
      };
    };

    const triggerDexieSample = (
      time: number,
      value: Record<string, unknown>,
      onended: () => void,
    ) => {
      const ac = getAudioContext();
      const rawN = typeof value.n === 'number' ? value.n : 0;
      const idx = ((Math.floor(rawN) % compactKeys.length) + compactKeys.length) % compactKeys.length;
      const key = compactKeys[idx];

      // Fast synchronous path when AudioBuffer is warm in LRU cache
      const syncBuffer = audioBufferCache.getSync(key);
      if (syncBuffer) {
        return playResolvedBuffer(ac, syncBuffer, time, value, onended);
      }

      return audioBufferCache.getDecoded(key, ac).then((buffer) => {
        if (!buffer) {
          onended();
          return undefined;
        }
        return playResolvedBuffer(ac, buffer, time, value, onended);
      });
    };

    const bankedKey = `${bankId}_${soundName}`;
    registerSound(bankedKey, triggerDexieSample, { type: 'dexie-sample', bankId, soundName });
    registeredNames.push(bankedKey);

    // Expose bare sound name for core909 or any novel sound category not yet registered
    if (bankId === CORE_OFFLINE_BANK_ID || !getSound(soundName)) {
      registerSound(soundName, triggerDexieSample, {
        type: 'dexie-sample',
        bankId,
        soundName,
        bareAlias: true,
      });
    }
  }

  return registeredNames;
}

/**
 * Unmounts all sounds belonging to a specific Dexie bank from Superdough's soundMap.
 */
export function unmountBankFromSuperdough(bankId: string): void {
  const current = { ...soundMap.get() } as Record<
    string,
    { data?: { bankId?: string } } | undefined
  >;
  let changed = false;
  for (const [key, entry] of Object.entries(current)) {
    if (entry?.data?.bankId === bankId) {
      delete current[key];
      changed = true;
    }
  }
  if (changed) {
    soundMap.set(current);
  }
}

/**
 * Mounts every sample bank currently persisted in Dexie into Superdough.
 */
export async function mountAllDexieBanks(): Promise<string[]> {
  const banks = await db.sampleBanks.toArray();
  const mountedIds: string[] = [];
  for (const bank of banks) {
    await mountDexieBankToSuperdough(bank.id);
    mountedIds.push(bank.id);
  }
  return mountedIds;
}

/**
 * One-click audition preview for any sound inside an installed Dexie sample bank.
 */
export async function previewDexieSound(bankId: string, soundName: string): Promise<boolean> {
  const record = await db.sampleBlobs
    .where('[bankId+soundName]')
    .equals([bankId, soundName])
    .first();
  if (!record) return false;

  await initAudio();
  const ac = getAudioContext();
  if (ac.state === 'suspended') {
    await ac.resume();
  }

  const buffer = await audioBufferCache.getDecoded(record.key, ac);
  if (!buffer) return false;

  const src = ac.createBufferSource();
  src.buffer = buffer;
  const gain = ac.createGain();
  gain.gain.value = 0.75;
  src.connect(gain);
  gain.connect(ac.destination);
  onceEnded(src, () => {
    src.disconnect();
    gain.disconnect();
  });
  src.start();
  return true;
}
