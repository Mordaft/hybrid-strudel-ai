import Dexie, { type EntityTable } from 'dexie';

export type SampleBankSource = 'core' | 'remote' | 'local-import' | 'workspace';
export type PluginType = 'dsp-synth' | 'visual-cartridge';

export interface SampleBankRecord {
  id: string;
  name: string;
  source: SampleBankSource;
  manifestUrl?: string;
  sampleCount: number;
  totalBytes: number;
  sounds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface SampleBlobRecord {
  /** Composite key: `${bankId}/${soundName}/${index}` */
  key: string;
  bankId: string;
  soundName: string;
  index: number;
  mimeType: string;
  bytes: number;
  blob: Blob;
}

export interface ProjectRecord {
  id: string;
  name: string;
  code: string;
  bpm: number;
  swing: number;
  key: string;
  knobs: Record<string, number>;
  updatedAt: number;
}

export interface MidiProfileRecord {
  id: string;
  deviceName: string;
  manufacturer?: string;
  source: 'community' | 'user-override' | 'workspace';
  schemaVersion: number;
  profileJson: string;
  updatedAt: number;
}

export interface PluginRecord {
  id: string;
  type: PluginType;
  name: string;
  version: string;
  source: 'workspace' | 'imported';
  enabled: boolean;
  entryCode: string;
  workletCode?: string;
  wasmBinary?: ArrayBuffer;
  updatedAt: number;
}

export interface WorkspaceHandleRecord {
  id: string;
  name: string;
  handle: FileSystemDirectoryHandle;
  lastOpenedAt: number;
}

export class StrudelAiDatabase extends Dexie {
  sampleBanks!: EntityTable<SampleBankRecord, 'id'>;
  sampleBlobs!: EntityTable<SampleBlobRecord, 'key'>;
  projects!: EntityTable<ProjectRecord, 'id'>;
  midiProfiles!: EntityTable<MidiProfileRecord, 'id'>;
  plugins!: EntityTable<PluginRecord, 'id'>;
  workspaceHandles!: EntityTable<WorkspaceHandleRecord, 'id'>;

  constructor(name = 'strudel-ai-db') {
    super(name);
    this.version(1).stores({
      sampleBanks: 'id, name, source, updatedAt',
      sampleBlobs: 'key, bankId, soundName, [bankId+soundName]',
      projects: 'id, name, updatedAt',
      midiProfiles: 'id, deviceName, source, updatedAt',
      plugins: 'id, type, name, enabled, source',
      workspaceHandles: 'id, name, lastOpenedAt',
    });
  }
}

export const db = new StrudelAiDatabase();

export async function getStorageStats(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  bankCount: number;
  blobCount: number;
  persisted: boolean;
}> {
  const [estimate, persisted, bankCount, blobCount] = await Promise.all([
    navigator.storage?.estimate?.() ?? Promise.resolve({ usage: 0, quota: 0 }),
    navigator.storage?.persisted?.() ?? Promise.resolve(false),
    db.sampleBanks.count(),
    db.sampleBlobs.count(),
  ]);
  return {
    usageBytes: estimate.usage ?? 0,
    quotaBytes: estimate.quota ?? 0,
    bankCount,
    blobCount,
    persisted,
  };
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
