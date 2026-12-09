import { createSignal } from '../state/signal.ts';
import { appStore } from '../state/appStore.ts';
import { controlBus } from '../state/controlBus.ts';
import { db, type ProjectRecord } from './db.ts';
import { workspaceManager } from '../workspace/workspaceManager.ts';

const AUTOSAVE_ID = '__autosave__';

export class ProjectManager {
  readonly projects = createSignal<ProjectRecord[]>([]);

  async refresh(): Promise<ProjectRecord[]> {
    const all = await db.projects.orderBy('updatedAt').reverse().toArray();
    const visible = all.filter((p) => p.id !== AUTOSAVE_ID);
    this.projects.set(visible);
    return visible;
  }

  captureKnobsSnapshot(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [key, val] of controlBus.entries()) {
      out[key] = val;
    }
    return out;
  }

  async saveProject(name: string, code: string, existingId?: string): Promise<ProjectRecord> {
    const cleanName = name.trim() || `Sesión ${new Date().toLocaleTimeString()}`;
    const id =
      existingId ||
      `proj-${cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'session'}-${Date.now().toString(36).slice(-4)}`;

    const record: ProjectRecord = {
      id,
      name: cleanName,
      code,
      bpm: appStore.bpm.value,
      swing: appStore.swing.value,
      key: appStore.key.value,
      knobs: this.captureKnobsSnapshot(),
      updatedAt: Date.now(),
    };

    await db.projects.put(record);
    await this.refresh();
    return record;
  }

  async saveToWorkspacePreset(name: string, code: string): Promise<string> {
    return workspaceManager.savePreset({
      name,
      code,
      bpm: appStore.bpm.value,
      key: appStore.key.value,
      swing: appStore.swing.value,
    });
  }

  async deleteProject(id: string): Promise<void> {
    await db.projects.delete(id);
    await this.refresh();
  }

  applyProjectKnobs(record: ProjectRecord): void {
    for (const [key, val] of Object.entries(record.knobs ?? {})) {
      if (typeof val === 'number' && Number.isFinite(val)) {
        controlBus.setScaled(key, val);
      }
    }
  }

  async saveAutosave(code: string): Promise<void> {
    try {
      await db.projects.put({
        id: AUTOSAVE_ID,
        name: 'Borrador automático',
        code,
        bpm: appStore.bpm.value,
        swing: appStore.swing.value,
        key: appStore.key.value,
        knobs: this.captureKnobsSnapshot(),
        updatedAt: Date.now(),
      });
    } catch {
      // Ignore transient quota errors
    }
  }

  async getAutosave(): Promise<ProjectRecord | undefined> {
    return db.projects.get(AUTOSAVE_ID);
  }
}

export const projectManager = new ProjectManager();
