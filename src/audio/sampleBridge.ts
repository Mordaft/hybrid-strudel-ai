import { getAudioContext, onceEnded, registerSound } from 'superdough';
import { db } from '../storage/db.ts';
import { audioBufferCache, CORE_OFFLINE_BANK_ID } from '../storage/audioBufferCache.ts';

/**
 * Mounts a sample bank persisted in Dexie (IndexedDB) directly into Superdough's soundMap.
 * Triggers decode asynchronously through AudioBufferCache (LRU) with zero network traffic.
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

    const triggerDexieSample = async (
      time: number,
      value: Record<string, unknown>,
      onended: () => void,
    ) => {
      const ac = getAudioContext();
      const rawN = typeof value.n === 'number' ? value.n : 0;
      const idx = ((Math.floor(rawN) % compactKeys.length) + compactKeys.length) % compactKeys.length;
      const key = compactKeys[idx];

      const buffer = await audioBufferCache.getDecoded(key, ac);
      if (!buffer || ac.currentTime > time + 0.05) {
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

    const bankedKey = `${bankId}_${soundName}`;
    registerSound(bankedKey, triggerDexieSample, { type: 'dexie-sample', bankId, soundName });
    registeredNames.push(bankedKey);

    // Expose bare names for the Core Offline Pack so `s("bd sd hh")` works out of the box offline
    if (bankId === CORE_OFFLINE_BANK_ID) {
      registerSound(soundName, triggerDexieSample, { type: 'dexie-sample', bankId, soundName });
    }
  }

  return registeredNames;
}
