import { strToU8, zipSync } from 'fflate';
import { appStore } from '../state/appStore.ts';
import { createSignal } from '../state/signal.ts';
import { db } from '../storage/db.ts';
import {
  guessAudioMime,
  inferSoundNameFromPath,
  isAudioFilename,
  sampleBankManager,
  sanitizeBankId,
} from '../storage/sampleBankManager.ts';
import { pluginRegistry } from '../plugins/pluginRegistry.ts';
import { EXAMPLE_PLUGIN_TEMPLATES } from '../plugins/examplePlugins.ts';
import { midiProfileStore } from '../midi/profileStore.ts';

export interface WorkspacePresetEntry {
  name: string;
  filename: string;
  code: string;
  bpm?: number;
  key?: string;
  swing?: number;
}

export interface WorkspaceFileLike {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
}

export interface WorkspaceDirectoryLike {
  kind: 'directory';
  name: string;
  entries(): AsyncIterableIterator<[string, WorkspaceDirectoryLike | WorkspaceFileLike]>;
  getDirectoryHandle?(name: string, options?: { create?: boolean }): Promise<WorkspaceDirectoryLike>;
  getFileHandle?(
    name: string,
    options?: { create?: boolean },
  ): Promise<
    WorkspaceFileLike & {
      createWritable?(): Promise<{ write(data: string | Blob | BufferSource): Promise<void>; close(): Promise<void> }>;
    }
  >;
  queryPermission?(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
  requestPermission?(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
}

export interface WorkspaceState {
  mode: 'disconnected' | 'needs-permission' | 'scanning' | 'connected' | 'fallback';
  folderName: string | null;
  supportsFileSystemAccess: boolean;
  observerActive: boolean;
  banksLoaded: string[];
  pluginsLoaded: string[];
  presets: WorkspacePresetEntry[];
  lastScanAt: number | null;
  message: string;
}

const PRIMARY_HANDLE_ID = 'primary';

export function parsePresetMetadataHeader(rawText: string): {
  code: string;
  bpm?: number;
  key?: string;
  swing?: number;
} {
  const bpmMatch = /@bpm\s+(\d{2,3})/i.exec(rawText);
  const keyMatch = /@key\s+([A-Ga-g][#b]?:[a-zA-Z]+)/.exec(rawText);
  const swingMatch = /@swing\s+(\d{1,2})/i.exec(rawText);

  return {
    code: rawText.trim(),
    bpm: bpmMatch ? Number(bpmMatch[1]) : undefined,
    key: keyMatch ? keyMatch[1] : undefined,
    swing: swingMatch ? Number(swingMatch[1]) : undefined,
  };
}

export function formatPresetWithMetadata(params: {
  name: string;
  code: string;
  bpm: number;
  key: string;
  swing: number;
}): string {
  const cleanCode = params.code
    .replace(/^\/\/\s*STRUDEL AI SESSION[^\n]*\n?/i, '')
    .trim();
  return `// STRUDEL AI SESSION: ${params.name} | @bpm ${params.bpm} @key ${params.key} @swing ${params.swing}\n${cleanCode}\n`;
}

async function collectFilesRecursive(
  dir: WorkspaceDirectoryLike,
  prefix = '',
): Promise<Array<{ relativePath: string; fileHandle: WorkspaceFileLike }>> {
  const out: Array<{ relativePath: string; fileHandle: WorkspaceFileLike }> = [];
  for await (const [entryName, handle] of dir.entries()) {
    if (entryName.startsWith('.')) continue;
    const rel = prefix ? `${prefix}/${entryName}` : entryName;
    if (handle.kind === 'file') {
      out.push({ relativePath: rel, fileHandle: handle });
    } else if (handle.kind === 'directory') {
      const nested = await collectFilesRecursive(handle, rel);
      out.push(...nested);
    }
  }
  return out;
}

export class WorkspaceManager {
  readonly state = createSignal<WorkspaceState>({
    mode: 'disconnected',
    folderName: null,
    supportsFileSystemAccess:
      typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function',
    observerActive: false,
    banksLoaded: [],
    pluginsLoaded: [],
    presets: [],
    lastScanAt: null,
    message: 'Ninguna carpeta local vinculada.',
  });

  private activeHandle: WorkspaceDirectoryLike | null = null;
  private observer: FileSystemObserverInstance | null = null;
  private observerTimer: number | undefined;

  /**
   * Checks IndexedDB on startup for a previously linked local workspace folder.
   * If permission is `'prompt'`, surfaces a 1-click reconnect state in Zone 1.
   */
  async checkSavedHandleOnBoot(): Promise<void> {
    try {
      const saved = await db.workspaceHandles.get(PRIMARY_HANDLE_ID);
      if (!saved || !saved.handle) return;

      const handle = saved.handle as unknown as WorkspaceDirectoryLike;
      this.activeHandle = handle;

      const perm = (await handle.queryPermission?.({ mode: 'readwrite' })) ?? 'prompt';
      if (perm === 'granted') {
        await this.scanDirectoryHandle(handle);
        this.startObserverIfSupported(saved.handle);
      } else {
        appStore.workspaceName.set(`${saved.name} (RECONECTAR)`);
        this.state.update((prev) => ({
          ...prev,
          mode: 'needs-permission',
          folderName: saved.name,
          message: `Carpeta guardada "${saved.name}" lista para reconectar en 1 clic.`,
        }));
      }
    } catch {
      // Ignore if browser does not support serializing FileSystemDirectoryHandle in IndexedDB
    }
  }

  async openFolderPicker(): Promise<boolean> {
    if (typeof window === 'undefined' || typeof window.showDirectoryPicker !== 'function') {
      throw new Error(
        'Este navegador no soporta File System Access API directa. Usa el botón de carpeta Fallback (webkitdirectory).',
      );
    }

    const dirHandle = await window.showDirectoryPicker({
      id: 'strudel-ai-workspace',
      mode: 'readwrite',
    });

    await db.workspaceHandles.put({
      id: PRIMARY_HANDLE_ID,
      name: dirHandle.name,
      handle: dirHandle,
      lastOpenedAt: Date.now(),
    });

    this.activeHandle = dirHandle as unknown as WorkspaceDirectoryLike;
    await this.scanDirectoryHandle(this.activeHandle);
    this.startObserverIfSupported(dirHandle);
    return true;
  }

  async reconnectSavedFolder(): Promise<boolean> {
    if (!this.activeHandle) {
      const saved = await db.workspaceHandles.get(PRIMARY_HANDLE_ID);
      if (!saved?.handle) return false;
      this.activeHandle = saved.handle as unknown as WorkspaceDirectoryLike;
    }

    const perm = (await this.activeHandle.requestPermission?.({ mode: 'readwrite' })) ?? 'granted';
    if (perm !== 'granted') {
      this.state.update((prev) => ({
        ...prev,
        message: 'Permiso denegado por el usuario para acceder al workspace.',
      }));
      return false;
    }

    await this.scanDirectoryHandle(this.activeHandle);
    this.startObserverIfSupported(this.activeHandle as unknown as FileSystemDirectoryHandle);
    return true;
  }

  async rescan(): Promise<WorkspaceState> {
    if (!this.activeHandle) {
      throw new Error('No hay ninguna carpeta workspace activa para re-escanear.');
    }
    return this.scanDirectoryHandle(this.activeHandle);
  }

  /**
   * Scans any `WorkspaceDirectoryLike` (real `FileSystemDirectoryHandle` or in-memory test mock),
   * indexing `samples/`, `plugins/dsp/`, `plugins/visuals/`, and `presets/`.
   */
  async scanDirectoryHandle(rootDir: WorkspaceDirectoryLike): Promise<WorkspaceState> {
    this.activeHandle = rootDir;
    this.state.update((prev) => ({
      ...prev,
      mode: 'scanning',
      folderName: rootDir.name,
      message: `Escaneando workspace "${rootDir.name}"...`,
    }));

    const topEntries = new Map<string, WorkspaceDirectoryLike | WorkspaceFileLike>();
    for await (const [name, handle] of rootDir.entries()) {
      topEntries.set(name.toLowerCase(), handle);
    }

    const banksLoaded: string[] = [];
    const pluginsLoaded: string[] = [];
    const presets: WorkspacePresetEntry[] = [];

    // 1. Scan `samples/<bankFolder>/...`
    const samplesDir = topEntries.get('samples');
    if (samplesDir && samplesDir.kind === 'directory') {
      for await (const [bankFolderName, subHandle] of samplesDir.entries()) {
        if (bankFolderName.startsWith('.') || subHandle.kind !== 'directory') continue;
        const files = await collectFilesRecursive(subHandle);
        const audioItems: Array<{ soundName: string; blob: Blob; mimeType: string }> = [];

        for (const f of files) {
          if (!isAudioFilename(f.relativePath)) continue;
          const file = await f.fileHandle.getFile();
          audioItems.push({
            soundName: inferSoundNameFromPath(f.relativePath),
            blob: file,
            mimeType: file.type || guessAudioMime(file.name),
          });
        }

        if (audioItems.length > 0) {
          const saved = await sampleBankManager.saveAndMountBank({
            bankId: sanitizeBankId(bankFolderName),
            name: `${bankFolderName} (Workspace)`,
            source: 'workspace',
            items: audioItems,
          });
          banksLoaded.push(saved.id);
        }
      }
    }

    // 2. Scan `plugins/dsp/` and `plugins/visuals/`
    const pluginsDir = topEntries.get('plugins');
    if (pluginsDir && pluginsDir.kind === 'directory') {
      for await (const [categoryName, catHandle] of pluginsDir.entries()) {
        const cat = categoryName.toLowerCase();
        if ((cat !== 'dsp' && cat !== 'visuals') || catHandle.kind !== 'directory') continue;

        for await (const [itemName, itemHandle] of catHandle.entries()) {
          if (itemName.startsWith('.')) continue;

          if (itemHandle.kind === 'file' && /\.(m?js)$/i.test(itemName) && !/\.worklet\.m?js$/i.test(itemName)) {
            const file = await itemHandle.getFile();
            const entryCode = await file.text();
            const loaded = await pluginRegistry.installOrUpdateFromSource({
              entryCode,
              source: 'workspace',
              enabled: true,
            });
            pluginsLoaded.push(loaded.id);
          } else if (itemHandle.kind === 'directory') {
            const subFiles = await collectFilesRecursive(itemHandle);
            const entryItem =
              subFiles.find((f) => /^index\.m?js$/i.test(f.relativePath)) ??
              subFiles.find((f) => /\.(m?js)$/i.test(f.relativePath) && !/\.worklet\.m?js$/i.test(f.relativePath));
            if (!entryItem) continue;

            const entryCode = await (await entryItem.fileHandle.getFile()).text();
            const workletItem = subFiles.find((f) => /\.worklet\.m?js$/i.test(f.relativePath));
            const wasmItem = subFiles.find((f) => /\.wasm$/i.test(f.relativePath));

            const workletCode = workletItem
              ? await (await workletItem.fileHandle.getFile()).text()
              : undefined;
            const wasmBinary = wasmItem
              ? await (await wasmItem.fileHandle.getFile()).arrayBuffer()
              : undefined;

            const loaded = await pluginRegistry.installOrUpdateFromSource({
              entryCode,
              workletCode,
              wasmBinary,
              source: 'workspace',
              enabled: true,
            });
            pluginsLoaded.push(loaded.id);
          }
        }
      }
    }

    // 3. Scan `presets/`
    const presetsDir = topEntries.get('presets');
    if (presetsDir && presetsDir.kind === 'directory') {
      for await (const [fileName, fileHandle] of presetsDir.entries()) {
        if (fileName.startsWith('.') || fileHandle.kind !== 'file') continue;
        if (!/\.(strudel\.js|strudel|js|txt)$/i.test(fileName)) continue;
        const text = await (await fileHandle.getFile()).text();
        const parsed = parsePresetMetadataHeader(text);
        presets.push({
          name: fileName.replace(/\.(strudel\.js|strudel|js|txt)$/i, ''),
          filename: fileName,
          ...parsed,
        });
      }
    }

    // 4. Scan `midi-profiles/` (*.midi-profile.json or *.json)
    const midiDir = topEntries.get('midi-profiles');
    if (midiDir && midiDir.kind === 'directory') {
      for await (const [fileName, fileHandle] of midiDir.entries()) {
        if (fileName.startsWith('.') || fileHandle.kind !== 'file') continue;
        if (!/\.json$/i.test(fileName)) continue;
        try {
          const text = await (await fileHandle.getFile()).text();
          await midiProfileStore.importProfileJson(text, 'workspace');
        } catch {
          // Ignore invalid JSON files in midi-profiles folder
        }
      }
    }

    appStore.workspaceName.set(rootDir.name);

    const nextState: WorkspaceState = {
      mode: 'connected',
      folderName: rootDir.name,
      supportsFileSystemAccess: this.state.value.supportsFileSystemAccess,
      observerActive: this.observer !== null,
      banksLoaded,
      pluginsLoaded,
      presets,
      lastScanAt: Date.now(),
      message: `Workspace "${rootDir.name}" sincronizado (${banksLoaded.length} bancos, ${pluginsLoaded.length} plugins, ${presets.length} presets).`,
    };
    this.state.set(nextState);
    return nextState;
  }

  /**
   * Scaffolds the standard `samples/`, `presets/`, `midi-profiles/`, `plugins/dsp/`, `plugins/visuals/`
   * directory layout inside the active workspace and writes the 3 zero-build example plugins + demo preset.
   */
  async scaffoldWorkspaceWithExamples(currentSession: {
    code: string;
    bpm: number;
    key: string;
    swing: number;
  }): Promise<WorkspaceState> {
    if (!this.activeHandle?.getDirectoryHandle) {
      throw new Error('Conecta primero una carpeta local con permisos de escritura.');
    }

    const root = this.activeHandle;
    await root.getDirectoryHandle!('samples', { create: true });
    await root.getDirectoryHandle!('midi-profiles', { create: true });
    const presetsDir = await root.getDirectoryHandle!('presets', { create: true });
    const pluginsDir = await root.getDirectoryHandle!('plugins', { create: true });
    const dspDir = await pluginsDir.getDirectoryHandle!('dsp', { create: true });
    const visualsDir = await pluginsDir.getDirectoryHandle!('visuals', { create: true });

    for (const tpl of EXAMPLE_PLUGIN_TEMPLATES) {
      const targetDir = tpl.subfolder === 'dsp' ? dspDir : visualsDir;
      const fh = await targetDir.getFileHandle!(tpl.filename, { create: true });
      const writable = await fh.createWritable!();
      await writable.write(tpl.sourceCode);
      await writable.close();
    }

    const presetFh = await presetsDir.getFileHandle!('groovebox-starter.strudel.js', {
      create: true,
    });
    const presetWritable = await presetFh.createWritable!();
    await presetWritable.write(
      formatPresetWithMetadata({
        name: 'groovebox-starter',
        ...currentSession,
      }),
    );
    await presetWritable.close();

    return this.scanDirectoryHandle(root);
  }

  /**
   * Saves a `.strudel.js` preset directly into `workspace/presets/` (or downloads it if disconnected).
   */
  async savePreset(params: {
    name: string;
    code: string;
    bpm: number;
    key: string;
    swing: number;
  }): Promise<string> {
    const safeBase = params.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '') || 'session';
    const filename = `${safeBase}.strudel.js`;
    const content = formatPresetWithMetadata({ ...params, name: safeBase });

    if (this.activeHandle?.getDirectoryHandle) {
      const presetsDir = await this.activeHandle.getDirectoryHandle('presets', { create: true });
      const fh = await presetsDir.getFileHandle!(filename, { create: true });
      const writable = await fh.createWritable!();
      await writable.write(content);
      await writable.close();
      await this.scanDirectoryHandle(this.activeHandle);
      return `Guardado en workspace/presets/${filename}`;
    }

    // Browser download fallback when no local folder is linked
    const blob = new Blob([content], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return `Descargado como ${filename}`;
  }

  /**
   * Universal fallback for Firefox/Safari: imports a workspace folder chosen via `<input webkitdirectory>`.
   */
  async importFallbackDirectoryFiles(fileList: Iterable<File>): Promise<WorkspaceState> {
    const files = Array.from(fileList);
    if (!files.length) {
      throw new Error('No se seleccionaron archivos de la carpeta.');
    }

    const firstRel = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
    const rootName = firstRel.split('/')[0] || 'local-folder';

    const sampleGroups = new Map<string, Array<{ soundName: string; blob: Blob; mimeType: string }>>();
    const pluginFiles: File[] = [];
    const presets: WorkspacePresetEntry[] = [];

    for (const file of files) {
      const rel = ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name)
        .replace(/\\/g, '/');
      const parts = rel.split('/').filter(Boolean);
      const subParts = parts[0] === rootName ? parts.slice(1) : parts;
      if (!subParts.length) continue;

      const top = subParts[0].toLowerCase();
      if (top === 'samples' && subParts.length >= 3 && isAudioFilename(file.name)) {
        const bankFolder = subParts[1];
        const innerRel = subParts.slice(2).join('/');
        const list = sampleGroups.get(bankFolder) ?? [];
        list.push({
          soundName: inferSoundNameFromPath(innerRel),
          blob: file,
          mimeType: file.type || guessAudioMime(file.name),
        });
        sampleGroups.set(bankFolder, list);
      } else if (
        top === 'plugins' &&
        subParts.length >= 3 &&
        /\.(m?js)$/i.test(file.name) &&
        !/\.worklet\.m?js$/i.test(file.name)
      ) {
        pluginFiles.push(file);
      } else if (top === 'presets' && /\.(strudel\.js|strudel|js|txt)$/i.test(file.name)) {
        const text = await file.text();
        presets.push({
          name: file.name.replace(/\.(strudel\.js|strudel|js|txt)$/i, ''),
          filename: file.name,
          ...parsePresetMetadataHeader(text),
        });
      } else if (top === 'midi-profiles' && /\.json$/i.test(file.name)) {
        try {
          const text = await file.text();
          await midiProfileStore.importProfileJson(text, 'workspace');
        } catch {
          // Ignore malformed midi profile
        }
      }
    }

    const banksLoaded: string[] = [];
    for (const [bankFolder, items] of sampleGroups.entries()) {
      const saved = await sampleBankManager.saveAndMountBank({
        bankId: sanitizeBankId(bankFolder),
        name: `${bankFolder} (Folder Import)`,
        source: 'workspace',
        items,
      });
      banksLoaded.push(saved.id);
    }

    const pluginsLoaded: string[] = [];
    for (const pf of pluginFiles) {
      const code = await pf.text();
      const loaded = await pluginRegistry.installOrUpdateFromSource({
        entryCode: code,
        source: 'workspace',
        enabled: true,
      });
      pluginsLoaded.push(loaded.id);
    }

    appStore.workspaceName.set(rootName);
    const next: WorkspaceState = {
      mode: 'fallback',
      folderName: rootName,
      supportsFileSystemAccess: this.state.value.supportsFileSystemAccess,
      observerActive: false,
      banksLoaded,
      pluginsLoaded,
      presets,
      lastScanAt: Date.now(),
      message: `Carpeta "${rootName}" importada en Dexie (${banksLoaded.length} bancos, ${pluginsLoaded.length} plugins, ${presets.length} presets).`,
    };
    this.state.set(next);
    return next;
  }

  /**
   * Exports active workspace plugins & presets as a portable `.zip` archive using `fflate`.
   */
  async buildWorkspaceZipBytes(currentSession: {
    code: string;
    bpm: number;
    key: string;
    swing: number;
  }): Promise<Uint8Array> {
    const entries: Record<string, Uint8Array> = {};

    entries['presets/current-session.strudel.js'] = strToU8(
      formatPresetWithMetadata({
        name: 'current-session',
        ...currentSession,
      }),
    );

    for (const preset of this.state.value.presets) {
      entries[`presets/${preset.filename}`] = strToU8(preset.code);
    }

    const storedPlugins = await db.plugins.toArray();
    for (const plug of storedPlugins) {
      const folder = plug.type === 'dsp-synth' ? 'plugins/dsp' : 'plugins/visuals';
      const safeName = plug.id.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
      entries[`${folder}/${safeName}.js`] = strToU8(plug.entryCode);
    }

    // Always include the 3 reference zero-build templates if no custom plugins exist yet
    if (storedPlugins.length === 0) {
      for (const tpl of EXAMPLE_PLUGIN_TEMPLATES) {
        entries[`plugins/${tpl.subfolder}/${tpl.filename}`] = strToU8(tpl.sourceCode);
      }
    }

    return zipSync(entries, { level: 6 });
  }

  disconnect(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.activeHandle = null;
    appStore.workspaceName.set(null);
    this.state.update((prev) => ({
      ...prev,
      mode: 'disconnected',
      folderName: null,
      observerActive: false,
      message: 'Workspace desconectado (los bancos y plugins ya importados permanecen en Dexie).',
    }));
  }

  private startObserverIfSupported(handle: FileSystemDirectoryHandle): void {
    this.observer?.disconnect();
    this.observer = null;

    if (typeof window === 'undefined' || typeof window.FileSystemObserver !== 'function') {
      return;
    }

    try {
      const obs = new window.FileSystemObserver(() => {
        window.clearTimeout(this.observerTimer);
        this.observerTimer = window.setTimeout(() => {
          if (this.activeHandle) {
            void this.scanDirectoryHandle(this.activeHandle);
          }
        }, 350);
      });
      void obs
        .observe(handle, { recursive: true })
        .then(() => {
          this.observer = obs;
          this.state.update((prev) => ({ ...prev, observerActive: true }));
        })
        .catch(() => {
          // Recursive FileSystemObserver not supported on this OS/filesystem
        });
    } catch {
      // Progressive enhancement only
    }
  }
}

export const workspaceManager = new WorkspaceManager();
