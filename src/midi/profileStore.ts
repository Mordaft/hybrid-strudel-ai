import { createSignal } from '../state/signal.ts';
import { db, type MidiProfileRecord } from '../storage/db.ts';
import {
  matchDeviceToProfile,
  validateMidiProfile,
  type MidiProfile,
} from './profileSchema.ts';

export interface ResolvedMidiProfile {
  profile: MidiProfile;
  source: 'workspace' | 'user-override' | 'community';
  hasCommunityBase: boolean;
}

export interface CatalogEntry {
  profile: MidiProfile;
  source: 'workspace' | 'user-override' | 'community';
  hasCommunityBase: boolean;
}

const COMMUNITY_INDEX_URL = '/midi-profiles/index.json';

export class MidiProfileStore {
  readonly entries = createSignal<CatalogEntry[]>([]);
  private readonly communityBase = new Map<string, MidiProfile>();
  private readonly userOverrides = new Map<string, MidiProfile>();
  private readonly workspaceProfiles = new Map<string, MidiProfile>();
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    await Promise.all([this.loadCommunityCatalog(), this.loadFromDexie()]);
    this.emitCatalog();
  }

  async loadCommunityCatalog(): Promise<void> {
    if (typeof fetch !== 'function') return;
    try {
      const idxRes = await fetch(COMMUNITY_INDEX_URL);
      if (!idxRes.ok) return;
      const idxJson = (await idxRes.json()) as { profiles?: string[] };
      const filenames = Array.isArray(idxJson.profiles) ? idxJson.profiles : [];

      await Promise.all(
        filenames.map(async (file) => {
          try {
            const res = await fetch(`/midi-profiles/${file}`);
            if (!res.ok) return;
            const raw = await res.json();
            const checked = validateMidiProfile(raw);
            if (checked.valid && checked.profile) {
              this.communityBase.set(checked.profile.id, checked.profile);
            }
          } catch {
            // Skip malformed profile gracefully
          }
        }),
      );
    } catch {
      // Offline without service worker or Node test env
    }
  }

  async loadFromDexie(): Promise<void> {
    try {
      const records = await db.midiProfiles.toArray();
      this.userOverrides.clear();
      this.workspaceProfiles.clear();
      for (const rec of records) {
        try {
          const parsed = JSON.parse(rec.profileJson);
          const checked = validateMidiProfile(parsed);
          if (!checked.valid || !checked.profile) continue;
          if (rec.source === 'workspace') {
            this.workspaceProfiles.set(checked.profile.id, checked.profile);
          } else if (rec.source === 'user-override') {
            this.userOverrides.set(checked.profile.id, checked.profile);
          } else {
            this.communityBase.set(checked.profile.id, checked.profile);
          }
        } catch {
          // Ignore corrupt record
        }
      }
    } catch {
      // Ignore in headless environments without IndexedDB
    }
  }

  /**
   * 3-level profile resolution for a connected MIDI controller:
   * 1. User override / workspace profile (`workspace` > `user-override`)
   * 2. Built-in Community Catalog (`public/midi-profiles/`)
   * 3. Universal Generic Template fallback (`generic-8knob-4fader`)
   */
  resolveForDevice(deviceName: string, manufacturer?: string): ResolvedMidiProfile | null {
    const allResolved = this.getEffectiveProfiles();
    const matched = matchDeviceToProfile(
      deviceName,
      manufacturer,
      allResolved.map((e) => e.profile),
    );
    if (!matched) return null;
    const entry = allResolved.find((e) => e.profile.id === matched.id);
    return entry ?? { profile: matched, source: 'community', hasCommunityBase: this.communityBase.has(matched.id) };
  }

  getEffectiveById(profileId: string): ResolvedMidiProfile | null {
    const ws = this.workspaceProfiles.get(profileId);
    if (ws) {
      return { profile: ws, source: 'workspace', hasCommunityBase: this.communityBase.has(profileId) };
    }
    const ov = this.userOverrides.get(profileId);
    if (ov) {
      return { profile: ov, source: 'user-override', hasCommunityBase: this.communityBase.has(profileId) };
    }
    const base = this.communityBase.get(profileId);
    if (base) {
      return { profile: base, source: 'community', hasCommunityBase: true };
    }
    return null;
  }

  getEffectiveProfiles(): CatalogEntry[] {
    const ids = new Set<string>([
      ...this.workspaceProfiles.keys(),
      ...this.userOverrides.keys(),
      ...this.communityBase.keys(),
    ]);

    const list: CatalogEntry[] = [];
    for (const id of ids) {
      const resolved = this.getEffectiveById(id);
      if (resolved) list.push(resolved);
    }

    // Keep generic fallback at the end of the UI dropdown
    list.sort((a, b) => {
      if (a.profile.id === 'generic-8knob-4fader') return 1;
      if (b.profile.id === 'generic-8knob-4fader') return -1;
      return `${a.profile.manufacturer} ${a.profile.model}`.localeCompare(
        `${b.profile.manufacturer} ${b.profile.model}`,
      );
    });
    return list;
  }

  async saveUserOverride(profile: MidiProfile): Promise<MidiProfile> {
    const checked = validateMidiProfile(profile);
    if (!checked.valid || !checked.profile) {
      throw new Error(`Perfil MIDI inválido:\n${checked.errors.join('\n')}`);
    }

    const record: MidiProfileRecord = {
      id: checked.profile.id,
      deviceName: checked.profile.model,
      manufacturer: checked.profile.manufacturer,
      source: 'user-override',
      schemaVersion: checked.profile.schemaVersion,
      profileJson: JSON.stringify(checked.profile, null, 2),
      updatedAt: Date.now(),
    };

    await db.midiProfiles.put(record);
    this.userOverrides.set(checked.profile.id, checked.profile);
    this.emitCatalog();
    return checked.profile;
  }

  async importProfileJson(
    rawJson: string,
    source: 'user-override' | 'workspace' = 'user-override',
  ): Promise<MidiProfile> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('El archivo no contiene JSON válido.');
    }

    const checked = validateMidiProfile(parsed);
    if (!checked.valid || !checked.profile) {
      throw new Error(`Errores de esquema en .midi-profile.json:\n${checked.errors.join('\n')}`);
    }

    const record: MidiProfileRecord = {
      id: checked.profile.id,
      deviceName: checked.profile.model,
      manufacturer: checked.profile.manufacturer,
      source,
      schemaVersion: checked.profile.schemaVersion,
      profileJson: JSON.stringify(checked.profile, null, 2),
      updatedAt: Date.now(),
    };

    await db.midiProfiles.put(record);
    if (source === 'workspace') {
      this.workspaceProfiles.set(checked.profile.id, checked.profile);
    } else {
      this.userOverrides.set(checked.profile.id, checked.profile);
    }
    this.emitCatalog();
    return checked.profile;
  }

  async restoreCommunityBase(profileId: string): Promise<MidiProfile | null> {
    const base = this.communityBase.get(profileId);
    if (!base) return null;
    await db.midiProfiles.delete(profileId);
    this.userOverrides.delete(profileId);
    this.workspaceProfiles.delete(profileId);
    this.emitCatalog();
    return structuredClone(base);
  }

  /**
   * Validates and serializes a profile into a PR-ready `.midi-profile.json` string.
   */
  exportValidatedCommunityJson(profile: MidiProfile): string {
    const checked = validateMidiProfile(profile);
    if (!checked.valid || !checked.profile) {
      throw new Error(`No se puede exportar: el perfil tiene errores de esquema:\n${checked.errors.join('\n')}`);
    }
    return `${JSON.stringify(checked.profile, null, 2)}\n`;
  }

  private emitCatalog(): void {
    this.entries.set(this.getEffectiveProfiles());
  }
}

export const midiProfileStore = new MidiProfileStore();
