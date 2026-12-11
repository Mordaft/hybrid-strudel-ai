import { appStore } from '../state/appStore.ts';
import { getStorageStats, requestPersistentStorage } from '../storage/db.ts';
import { CORE_OFFLINE_BANK_ID } from '../storage/audioBufferCache.ts';
import { sampleBankManager, type SampleImportProgress } from '../storage/sampleBankManager.ts';
import { previewDexieSound } from '../audio/sampleBridge.ts';
import {
  ensureSoundfontsRegistered,
  previewSoundfont,
  registeredSoundfonts,
  SOUNDFONT_FAMILY_LABELS,
  type SoundfontFamily,
} from '../audio/soundfontsBridge.ts';
import { pluginRegistry } from '../plugins/pluginRegistry.ts';
import { EXAMPLE_PLUGIN_TEMPLATES } from '../plugins/examplePlugins.ts';
import { workspaceManager } from '../workspace/workspaceManager.ts';

export type StudioLibraryTab = 'samples' | 'soundfonts' | 'workspace' | 'plugins';

export interface StudioLibraryCallbacks {
  getCode: () => string;
  onInsertSnippet: (snippetCode: string, label: string) => void;
  onLoadPreset: (preset: { code: string; bpm?: number; key?: string; swing?: number; name: string }) => void;
  onSelectVisualCartridge: (cartridgeId: string) => void;
  onStatusNotice: (message: string) => void;
}

export interface StudioLibraryHandle {
  open(tab?: StudioLibraryTab): void;
  close(): void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function mountStudioLibraryDialog(
  parent: HTMLElement,
  callbacks: StudioLibraryCallbacks,
): StudioLibraryHandle {
  const dialog = document.createElement('dialog');
  dialog.id = 'studio-library-dialog';
  dialog.className = 'w-full !max-w-[min(56rem,95dvw)]';
  dialog.setAttribute('aria-labelledby', 'studio-library-title');

  dialog.innerHTML = `
    <div class="hw-panel rounded-xl text-slate-100 flex flex-col max-h-[88dvh] overflow-hidden">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90 gap-3">
        <div class="min-w-0">
          <h1 id="studio-library-title" class="font-mono text-sm font-bold tracking-wider text-cyan-300 uppercase truncate">
            Librería, Workspace Local &amp; Plugins Dinámicos (Zero-Build)
          </h1>
          <p class="text-[11px] text-slate-400">
            IndexedDB (Dexie.js) · File System Access API · Motores DSP y Cartuchos Visuales sin compilación
          </p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white shrink-0">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="flex flex-wrap items-center gap-1.5 px-4 py-2 border-b border-chassis-700 bg-chassis-950/70 font-mono text-[11px]" role="tablist" aria-label="Secciones de la librería">
        <button type="button" role="tab" data-lib-tab="samples" class="hw-btn px-3 py-1 rounded">SAMPLES (DEXIE)</button>
        <button type="button" role="tab" data-lib-tab="soundfonts" class="hw-btn px-3 py-1 rounded">SOUNDFONTS (GM · 125)</button>
        <button type="button" role="tab" data-lib-tab="workspace" class="hw-btn px-3 py-1 rounded">WORKSPACE LOCAL</button>
        <button type="button" role="tab" data-lib-tab="plugins" class="hw-btn px-3 py-1 rounded">PLUGINS (ZERO-BUILD)</button>
      </div>

      <div class="p-4 overflow-y-auto hw-scroll text-xs space-y-4">
        <!-- TAB 1: SAMPLES (DEXIE) -->
        <section data-lib-panel="samples" class="space-y-4">
          <div class="hw-bezel rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
            <div data-storage-summary class="text-slate-300">Cargando estadísticas de IndexedDB...</div>
            <div class="flex items-center gap-2">
              <button type="button" data-install-808 class="hw-btn px-2.5 py-1 rounded text-[10px] text-amber-300">
                + INSTALAR CORE-808 OFFLINE
              </button>
              <button type="button" data-persist-storage class="hw-btn px-2.5 py-1 rounded text-[10px] text-cyan-300">
                SOLICITAR PERSISTENCIA
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <!-- Remote URL / strudel.json / GitHub / .zip -->
            <form data-remote-bank-form class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300">Descargar desde Internet (strudel.json / GitHub / .zip)</h2>
              <label for="remote-bank-url" class="block space-y-1">
                <span class="text-[10px] font-mono text-slate-400">URL o atajo github:usuario/repo</span>
                <input id="remote-bank-url" name="remote-url" data-remote-url type="text" class="hw-bezel w-full rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400" placeholder="github:tidalcycles/Dirt-Samples o https://.../strudel.json" />
              </label>
              <div class="flex gap-2">
                <input id="remote-bank-id" name="remote-bank-id" data-remote-bank-id type="text" aria-label="ID opcional del banco" class="hw-bezel flex-1 rounded px-2.5 py-1 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-400" placeholder="Nombre del banco (opcional, ej. dirt)" />
                <button type="submit" data-remote-submit class="hw-btn px-3 py-1 rounded font-mono text-[11px] text-emerald-300">
                  DESCARGAR
                </button>
              </div>
              <p class="text-[10px] text-slate-400">
                Almacena los blobs comprimidos en Dexie para uso 100% offline. Requiere CORS habilitado en el servidor origen.
              </p>
            </form>

            <!-- Local Drag & Drop / Files / .zip -->
            <div data-dropzone class="p-3 rounded-lg bg-chassis-950/70 border border-dashed border-chassis-700 hover:border-cyan-400/60 transition-colors space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">Importación Local (Drag &amp; Drop, WAV/MP3/OGG o .ZIP)</h2>
              <div class="flex gap-2">
                <input id="local-bank-name" name="local-bank-name" data-local-bank-name type="text" aria-label="Nombre del banco local" class="hw-bezel flex-1 rounded px-2.5 py-1 font-mono text-xs text-slate-200 focus:outline-none focus:border-amber-400" placeholder="Nombre del banco (ej. mi-kit)" />
                <label class="hw-btn px-3 py-1 rounded font-mono text-[11px] text-amber-200 cursor-pointer shrink-0">
                  ELEGIR ARCHIVOS
                  <input type="file" data-local-files-input multiple accept="audio/*,.wav,.mp3,.ogg,.flac,.webm,.zip" class="sr-only" />
                </label>
              </div>
              <p class="text-[10px] text-slate-400">
                Arrastra aquí uno o varios archivos de audio o un paquete <code>.zip</code> estructurado en carpetas (<code>bd/</code>, <code>sd/</code>, <code>hh/</code>).
              </p>
            </div>
          </div>

          <div data-sample-progress-wrap class="hidden hw-bezel rounded-lg p-2.5 space-y-1.5">
            <div class="flex items-center justify-between font-mono text-[10px]">
              <span data-sample-progress-label role="status" aria-live="polite" class="text-cyan-200"></span>
              <span data-sample-progress-pct class="text-emerald-300 tabular-nums"></span>
            </div>
            <progress data-sample-progress class="hw-progress" max="100" aria-label="Progreso de importación de banco de samples"></progress>
          </div>

          <div class="space-y-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-slate-300">Bancos Instalados en Dexie</h2>
            <div data-banks-list class="space-y-2"></div>
          </div>
        </section>

        <!-- TAB 1B: SOUNDFONTS (GENERAL MIDI — @strudel/soundfonts) -->
        <section data-lib-panel="soundfonts" class="hidden space-y-3">
          <div class="hw-bezel rounded-lg p-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300 font-bold">
                  Catálogo General MIDI (@strudel/soundfonts)
                </h2>
                <p class="text-[10px] text-slate-400">
                  Los 125 instrumentos <code>gm_*</code> se cargan bajo demanda y se cachean automáticamente en la PWA (CacheFirst) para uso offline tras su primera reproducción.
                </p>
              </div>
              <span data-sf-count class="font-mono text-[10px] px-2 py-0.5 rounded bg-chassis-900 border border-chassis-700 text-emerald-300 shrink-0">
                125 INSTRUMENTOS
              </span>
            </div>

            <div class="flex flex-col sm:flex-row gap-2">
              <input
                id="soundfont-search"
                name="soundfont-search"
                data-sf-search
                type="search"
                aria-label="Buscar instrumento SoundFont GM"
                class="hw-bezel flex-1 rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                placeholder="Buscar instrumento (ej. piano, epiano, bass, strings, sax, pad, lead, sitar)..."
              />
            </div>

            <div data-sf-families class="flex flex-wrap gap-1 font-mono text-[10px]"></div>
            <div data-sf-status role="status" aria-live="polite" class="hidden font-mono text-[10px] text-cyan-200"></div>
          </div>

          <div data-sf-grid class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2"></div>
        </section>

        <!-- TAB 2: WORKSPACE LOCAL -->
        <section data-lib-panel="workspace" class="hidden space-y-4">
          <div class="hw-bezel rounded-lg p-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="font-mono text-[11px] text-cyan-300 font-bold" data-ws-title>WORKSPACE DESCONECTADO</div>
                <div class="font-mono text-[10px] text-slate-400" data-ws-msg role="status" aria-live="polite">
                  Conecta una carpeta local para auto-indexar samples/, presets/, midi-profiles/ y plugins/.
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                <button type="button" data-ws-open class="hw-btn px-2.5 py-1 rounded text-cyan-300 font-bold">ABRIR CARPETA</button>
                <button type="button" data-ws-reconnect class="hidden hw-btn px-2.5 py-1 rounded text-emerald-300 font-bold">RECONECTAR (1 CLIC)</button>
                <button type="button" data-ws-rescan class="hidden hw-btn px-2.5 py-1 rounded text-amber-300">↻ HOT-RELOAD / RESCAN</button>
                <button type="button" data-ws-scaffold class="hidden hw-btn px-2.5 py-1 rounded text-indigo-300">INICIALIZAR + EJEMPLOS</button>
                <button type="button" data-ws-disconnect class="hidden hw-btn px-2 py-1 rounded text-rose-300">DESCONECTAR</button>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-chassis-700/70 font-mono text-[10px]">
              <label class="hw-btn px-2.5 py-1 rounded text-slate-200 cursor-pointer">
                IMPORTAR CARPETA (FALLBACK WEBKITDIRECTORY)
                <input type="file" data-ws-fallback-input webkitdirectory multiple class="sr-only" />
              </label>
              <button type="button" data-ws-export-zip class="hw-btn px-2.5 py-1 rounded text-cyan-200">
                EXPORTAR WORKSPACE (.ZIP)
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">Estructura Estándar de Carpeta</h2>
              <pre class="font-mono text-[10px] text-slate-300 leading-relaxed whitespace-pre">mi-workspace/
├── samples/
│   └── analog-kit/ (bd/, sd/, hh/)
├── presets/
│   └── groovebox-starter.strudel.js
├── midi-profiles/
└── plugins/
    ├── dsp/     (.js o carpeta/index.js + .worklet.js + .wasm)
    └── visuals/ (.js Canvas2D / WebGL2)</pre>
            </div>

            <div class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300">Guardar Sesión Actual en Presets</h2>
              <form data-ws-save-preset-form class="flex gap-2">
                <input id="ws-preset-name" name="preset-name" data-ws-preset-name type="text" aria-label="Nombre del preset" class="hw-bezel flex-1 rounded px-2.5 py-1 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400" placeholder="ej. acid-jam-128" />
                <button type="submit" class="hw-btn px-3 py-1 rounded font-mono text-[11px] text-emerald-300">GUARDAR .STRUDEL.JS</button>
              </form>
              <div class="space-y-1.5 pt-1">
                <div class="font-mono text-[10px] text-slate-400 uppercase">Presets detectados en Workspace</div>
                <div data-ws-presets-list class="space-y-1"></div>
              </div>
            </div>
          </div>
        </section>

        <!-- TAB 3: PLUGINS (ZERO-BUILD) -->
        <section data-lib-panel="plugins" class="hidden space-y-4">
          <div class="space-y-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-cyan-300">Plugins de Ejemplo Listos para Probar (Zero-Build ESM)</h2>
            <div data-plugin-examples class="grid grid-cols-1 md:grid-cols-3 gap-2.5"></div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <!-- Upload .js + optional .worklet.js + optional .wasm -->
            <form data-plugin-upload-form class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">Cargar Plugin Local (.js + opcional .worklet.js / .wasm)</h2>
              <label class="block text-[10px] font-mono text-slate-400">
                Archivo principal ES Module (.js / .mjs)
                <input type="file" data-plugin-entry-file accept=".js,.mjs,text/javascript" class="mt-1 block w-full text-[10px] text-slate-300 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-chassis-800 file:text-cyan-300" />
              </label>
              <div class="grid grid-cols-2 gap-2">
                <label class="block text-[10px] font-mono text-slate-400">
                  Worklet opcional
                  <input type="file" data-plugin-worklet-file accept=".js,.mjs" class="mt-1 block w-full text-[10px] text-slate-300" />
                </label>
                <label class="block text-[10px] font-mono text-slate-400">
                  Binario .wasm opcional
                  <input type="file" data-plugin-wasm-file accept=".wasm" class="mt-1 block w-full text-[10px] text-slate-300" />
                </label>
              </div>
              <button type="submit" class="hw-btn px-3 py-1 rounded font-mono text-[11px] text-emerald-300">INYECTAR PLUGIN</button>
            </form>

            <!-- Live Zero-Build Sandbox -->
            <div class="p-3 rounded-lg bg-chassis-950/70 border border-chassis-700 space-y-2">
              <div class="flex items-center justify-between">
                <h2 class="font-mono text-[11px] uppercase tracking-wider text-emerald-300">Inyección Rápida en Vivo (Sandbox ESM)</h2>
                <button type="button" data-plugin-sandbox-run class="hw-btn px-2.5 py-1 rounded font-mono text-[10px] text-emerald-300">
                  CARGAR CÓDIGO
                </button>
              </div>
              <textarea
                id="plugin-sandbox-code"
                name="plugin-sandbox"
                data-plugin-sandbox
                rows="6"
                spellcheck="false"
                aria-label="Código fuente ES Module del plugin"
                class="hw-bezel w-full rounded p-2 font-mono text-[10px] text-cyan-200 focus:outline-none focus:border-emerald-400"
              ></textarea>
            </div>
          </div>

          <div data-plugin-feedback role="status" aria-live="polite" class="hidden hw-bezel rounded px-3 py-2 font-mono text-[11px] text-cyan-200"></div>

          <div class="space-y-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-slate-300">Plugins Registrados (Integrados + Dinámicos)</h2>
            <div data-plugins-list class="space-y-1.5"></div>
          </div>
        </section>
      </div>
    </div>
  `;

  parent.appendChild(dialog);

  // Light-dismiss when clicking backdrop outside modal box
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  // --- Tabs logic ---
  const tabBtns = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-lib-tab]'));
  const panels = Array.from(dialog.querySelectorAll<HTMLElement>('[data-lib-panel]'));
  let currentTab: StudioLibraryTab = 'samples';

  const setActiveTab = (tab: StudioLibraryTab) => {
    currentTab = tab;
    for (const btn of tabBtns) {
      const active = btn.dataset.libTab === tab;
      btn.setAttribute('aria-selected', String(active));
      btn.className = active
        ? 'hw-btn px-3 py-1 rounded border-cyan-400 bg-cyan-500/20 text-cyan-200 font-bold'
        : 'hw-btn px-3 py-1 rounded text-slate-400 hover:text-slate-200';
    }
    for (const panel of panels) {
      panel.classList.toggle('hidden', panel.dataset.libPanel !== tab);
    }
  };

  for (const btn of tabBtns) {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.libTab as StudioLibraryTab));
  }
  setActiveTab('samples');

  // --- TAB 1: SAMPLES DOM REFS ---
  const storageSummaryEl = dialog.querySelector<HTMLElement>('[data-storage-summary]')!;
  const banksListEl = dialog.querySelector<HTMLElement>('[data-banks-list]')!;
  const progressWrapEl = dialog.querySelector<HTMLElement>('[data-sample-progress-wrap]')!;
  const progressLabelEl = dialog.querySelector<HTMLElement>('[data-sample-progress-label]')!;
  const progressPctEl = dialog.querySelector<HTMLElement>('[data-sample-progress-pct]')!;
  const progressBarEl = dialog.querySelector<HTMLProgressElement>('[data-sample-progress]')!;
  const remoteForm = dialog.querySelector<HTMLFormElement>('[data-remote-bank-form]')!;
  const remoteUrlInput = dialog.querySelector<HTMLInputElement>('[data-remote-url]')!;
  const remoteBankIdInput = dialog.querySelector<HTMLInputElement>('[data-remote-bank-id]')!;
  const localBankNameInput = dialog.querySelector<HTMLInputElement>('[data-local-bank-name]')!;
  const localFilesInput = dialog.querySelector<HTMLInputElement>('[data-local-files-input]')!;
  const dropzoneEl = dialog.querySelector<HTMLElement>('[data-dropzone]')!;

  const updateProgressUi = (p: SampleImportProgress | null, errorMsg?: string) => {
    if (!p && !errorMsg) {
      progressWrapEl.classList.add('hidden');
      return;
    }
    progressWrapEl.classList.remove('hidden');
    if (errorMsg) {
      progressLabelEl.textContent = errorMsg;
      progressLabelEl.className = 'text-rose-300';
      progressPctEl.textContent = 'ERROR';
      progressBarEl.value = 0;
      return;
    }
    if (!p) return;
    progressLabelEl.textContent = p.label;
    progressLabelEl.className = p.phase === 'done' ? 'text-emerald-300' : 'text-cyan-200';
    if (p.total <= 1 && p.phase !== 'done') {
      progressBarEl.removeAttribute('value');
      progressPctEl.textContent = p.bytes > 0 ? formatBytes(p.bytes) : '...';
    } else {
      const pct = Math.min(100, Math.round((p.current / Math.max(1, p.total)) * 100));
      progressBarEl.value = pct;
      progressPctEl.textContent = `${pct}% (${formatBytes(p.bytes)})`;
    }
  };

  const refreshStorageStats = async () => {
    const stats = await getStorageStats();
    storageSummaryEl.textContent = `Dexie: ${stats.bankCount} bancos · ${stats.blobCount} samples · Uso ${formatBytes(stats.usageBytes)} / ${formatBytes(stats.quotaBytes)} · Persistente: ${stats.persisted ? 'SÍ' : 'NO'}`;
  };

  const renderBanksList = () => {
    const banks = sampleBankManager.banks.value;
    banksListEl.replaceChildren();

    if (!banks.length) {
      const empty = document.createElement('div');
      empty.className = 'text-slate-400 font-mono text-[11px]';
      empty.textContent = 'Aún no hay bancos cargados en Dexie.';
      banksListEl.appendChild(empty);
      return;
    }

    for (const bank of banks) {
      const card = document.createElement('div');
      card.className = 'p-2.5 rounded-lg bg-chassis-950/80 border border-chassis-700 space-y-2';

      const topRow = document.createElement('div');
      topRow.className = 'flex flex-wrap items-center justify-between gap-2';

      const info = document.createElement('div');
      const title = document.createElement('span');
      title.className = 'font-mono text-xs font-bold text-cyan-300';
      title.textContent = bank.id;

      const meta = document.createElement('span');
      meta.className = 'ml-2 font-mono text-[10px] text-slate-400';
      meta.textContent = `${bank.name} · ${bank.sampleCount} samples · ${formatBytes(bank.totalBytes)} · [${bank.source}]`;

      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'flex items-center gap-1.5 font-mono text-[10px]';

      const useBtn = document.createElement('button');
      useBtn.type = 'button';
      useBtn.className = 'hw-btn px-2 py-0.5 rounded text-emerald-300';
      useBtn.textContent = `USAR .bank("${bank.id}")`;
      useBtn.addEventListener('click', () => {
        const previewSounds = bank.sounds.slice(0, 4).join(' ') || 'bd sd hh';
        const snippet = `$kit_${bank.id.replace(/[^a-z0-9]/g, '')}: s("${previewSounds}")\n  .bank("${bank.id}")\n  .gain(0.85)`;
        callbacks.onInsertSnippet(snippet, `$kit_${bank.id.replace(/[^a-z0-9]/g, '')}`);
        callbacks.onStatusNotice(`Pista creada con banco Dexie "${bank.id}".`);
        dialog.close();
      });
      actions.appendChild(useBtn);

      if (bank.id !== CORE_OFFLINE_BANK_ID) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'hw-btn px-2 py-0.5 rounded text-rose-300';
        delBtn.textContent = 'BORRAR';
        delBtn.addEventListener('click', () => {
          void sampleBankManager.deleteBank(bank.id).then(() => refreshStorageStats());
        });
        actions.appendChild(delBtn);
      }

      topRow.append(info, actions);

      const chips = document.createElement('div');
      chips.className = 'flex flex-wrap gap-1';
      for (const sound of bank.sounds.slice(0, 18)) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className =
          'px-1.5 py-0.5 rounded bg-chassis-850 border border-chassis-700 hover:border-cyan-400 font-mono text-[10px] text-slate-200';
        chip.textContent = `▶ ${sound}`;
        chip.title = `Preescuchar ${bank.id}/${sound}`;
        chip.addEventListener('click', () => {
          void previewDexieSound(bank.id, sound);
        });
        chips.appendChild(chip);
      }
      if (bank.sounds.length > 18) {
        const more = document.createElement('span');
        more.className = 'font-mono text-[10px] text-slate-500 px-1 py-0.5';
        more.textContent = `+${bank.sounds.length - 18} más`;
        chips.appendChild(more);
      }

      card.append(topRow, chips);
      banksListEl.appendChild(card);
    }
  };

  dialog.querySelector('[data-install-808]')!.addEventListener('click', () => {
    void sampleBankManager
      .installOffline808Bank((p) => updateProgressUi(p))
      .then(() => {
        void refreshStorageStats();
        callbacks.onStatusNotice('Banco analógico offline "core808" instalado en Dexie y montado en Superdough.');
      })
      .catch((err) => updateProgressUi(null, err instanceof Error ? err.message : String(err)));
  });

  dialog.querySelector('[data-persist-storage]')!.addEventListener('click', () => {
    void requestPersistentStorage().then((ok) => {
      void refreshStorageStats();
      updateProgressUi({
        phase: 'done',
        current: 1,
        total: 1,
        bytes: 0,
        label: ok
          ? 'Persistencia concedida por el navegador (IndexedDB protegido contra purga).'
          : 'El navegador no concedió persistencia automática todavía.',
      });
    });
  });

  remoteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = remoteUrlInput.value.trim();
    const bankId = remoteBankIdInput.value.trim() || undefined;
    void sampleBankManager
      .importFromUrl(url, {
        bankId,
        onProgress: (p) => updateProgressUi(p),
      })
      .then((bank) => {
        remoteUrlInput.value = '';
        remoteBankIdInput.value = '';
        void refreshStorageStats();
        callbacks.onStatusNotice(`Banco remoto "${bank.id}" descargado en Dexie (${bank.sampleCount} samples).`);
      })
      .catch((err) => updateProgressUi(null, err instanceof Error ? err.message : String(err)));
  });

  const handleLocalFiles = (files: FileList | File[]) => {
    void sampleBankManager
      .importFromFiles(files, localBankNameInput.value, 'local-import', (p) => updateProgressUi(p))
      .then((bank) => {
        localBankNameInput.value = '';
        void refreshStorageStats();
        callbacks.onStatusNotice(`Banco local "${bank.id}" importado en Dexie (${bank.sampleCount} samples).`);
      })
      .catch((err) => updateProgressUi(null, err instanceof Error ? err.message : String(err)));
  };

  localFilesInput.addEventListener('change', () => {
    if (localFilesInput.files?.length) {
      handleLocalFiles(localFilesInput.files);
      localFilesInput.value = '';
    }
  });

  dropzoneEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzoneEl.classList.add('border-cyan-400', 'bg-cyan-500/10');
  });
  dropzoneEl.addEventListener('dragleave', () => {
    dropzoneEl.classList.remove('border-cyan-400', 'bg-cyan-500/10');
  });
  dropzoneEl.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzoneEl.classList.remove('border-cyan-400', 'bg-cyan-500/10');
    if (e.dataTransfer?.files?.length) {
      handleLocalFiles(e.dataTransfer.files);
    }
  });

  // --- TAB 1B: SOUNDFONTS (GM) ---
  const sfSearchInput = dialog.querySelector<HTMLInputElement>('[data-sf-search]')!;
  const sfFamiliesEl = dialog.querySelector<HTMLElement>('[data-sf-families]')!;
  const sfGridEl = dialog.querySelector<HTMLElement>('[data-sf-grid]')!;
  const sfCountEl = dialog.querySelector<HTMLElement>('[data-sf-count]')!;
  const sfStatusEl = dialog.querySelector<HTMLElement>('[data-sf-status]')!;
  let selectedSfFamily: 'all' | SoundfontFamily = 'all';

  const sfFamilyButtons: Array<{ id: 'all' | SoundfontFamily; btn: HTMLButtonElement }> = [];
  const familyOptions: Array<{ id: 'all' | SoundfontFamily; label: string }> = [
    { id: 'all', label: 'TODOS' },
    ...(Object.entries(SOUNDFONT_FAMILY_LABELS) as Array<[SoundfontFamily, string]>).map(
      ([id, label]) => ({ id, label }),
    ),
  ];

  const renderSoundfontFamilyButtons = () => {
    for (const item of sfFamilyButtons) {
      const active = item.id === selectedSfFamily;
      item.btn.className = active
        ? 'hw-btn px-2 py-0.5 rounded border-cyan-400 bg-cyan-500/20 text-cyan-200 font-bold'
        : 'hw-btn px-2 py-0.5 rounded text-slate-400 hover:text-slate-200';
    }
  };

  for (const fam of familyOptions) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = fam.label;
    btn.addEventListener('click', () => {
      selectedSfFamily = fam.id;
      renderSoundfontFamilyButtons();
      renderSoundfontsGrid();
    });
    sfFamilyButtons.push({ id: fam.id, btn });
    sfFamiliesEl.appendChild(btn);
  }
  renderSoundfontFamilyButtons();

  const renderSoundfontsGrid = () => {
    const all = registeredSoundfonts.value.length
      ? registeredSoundfonts.value
      : ensureSoundfontsRegistered();
    const query = sfSearchInput.value.trim().toLowerCase();

    const filtered = all.filter((entry) => {
      if (selectedSfFamily !== 'all' && entry.family !== selectedSfFamily) return false;
      if (query && !entry.name.includes(query) && !entry.label.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });

    sfCountEl.textContent = `${filtered.length} / ${all.length} INSTRUMENTOS`;
    sfGridEl.replaceChildren();

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'col-span-full font-mono text-[11px] text-slate-500 py-4 text-center';
      empty.textContent = 'Ningún instrumento SoundFont coincide con el filtro.';
      sfGridEl.appendChild(empty);
      return;
    }

    for (const sf of filtered) {
      const card = document.createElement('div');
      card.className =
        'p-2 rounded-lg bg-chassis-950/80 border border-chassis-700 flex items-center justify-between gap-2 font-mono text-[10px]';

      const info = document.createElement('div');
      info.className = 'min-w-0';

      const nameEl = document.createElement('div');
      nameEl.className = 'text-cyan-200 font-bold truncate';
      nameEl.textContent = sf.name;

      const subEl = document.createElement('div');
      subEl.className = 'text-[9px] text-slate-400 truncate';
      subEl.textContent = `${sf.label} · ${sf.variations} var (.n)`;
      info.append(nameEl, subEl);

      const acts = document.createElement('div');
      acts.className = 'flex items-center gap-1 shrink-0';

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'hw-btn px-1.5 py-0.5 rounded text-amber-300';
      playBtn.textContent = '▶';
      playBtn.title = `Preescuchar y cachear offline ${sf.name}`;
      playBtn.addEventListener('click', () => {
        sfStatusEl.classList.remove('hidden');
        sfStatusEl.textContent = `Cargando y preescuchando ${sf.name}...`;
        const previewNote = sf.family === 'bass' ? 'f2' : 'f3';
        void previewSoundfont(sf.name, previewNote)
          .then(() => {
            sfStatusEl.textContent = `Preescucha OK: ${sf.name} (cacheado en PWA para uso offline).`;
          })
          .catch((err) => {
            sfStatusEl.textContent = `No se pudo descargar ${sf.name} (verifica conexión para la primera descarga): ${err instanceof Error ? err.message : String(err)}`;
          });
      });

      const useBtn = document.createElement('button');
      useBtn.type = 'button';
      useBtn.className = 'hw-btn px-1.5 py-0.5 rounded text-emerald-300';
      useBtn.textContent = 'USAR';
      useBtn.addEventListener('click', () => {
        const stemLabel = `$${sf.name.replace(/^gm_/, '').split('_')[0] || 'gm'}`;
        const pattern =
          sf.family === 'bass'
            ? `note("f2 ~ ab2 [c3 eb3]")`
            : `n("0 2 4 7").scale("${appStore.key.value}")`;
        const snippet = `${stemLabel}: ${pattern}\n  .s("${sf.name}")\n  .room(k7)\n  .gain(0.65)`;
        callbacks.onInsertSnippet(snippet, stemLabel);
        callbacks.onStatusNotice(`Pista creada con SoundFont GM "${sf.name}".`);
        dialog.close();
      });

      acts.append(playBtn, useBtn);
      card.append(info, acts);
      sfGridEl.appendChild(card);
    }
  };

  sfSearchInput.addEventListener('input', () => renderSoundfontsGrid());

  // --- TAB 2: WORKSPACE LOCAL ---
  const wsTitleEl = dialog.querySelector<HTMLElement>('[data-ws-title]')!;
  const wsMsgEl = dialog.querySelector<HTMLElement>('[data-ws-msg]')!;
  const wsOpenBtn = dialog.querySelector<HTMLButtonElement>('[data-ws-open]')!;
  const wsReconnectBtn = dialog.querySelector<HTMLButtonElement>('[data-ws-reconnect]')!;
  const wsRescanBtn = dialog.querySelector<HTMLButtonElement>('[data-ws-rescan]')!;
  const wsScaffoldBtn = dialog.querySelector<HTMLButtonElement>('[data-ws-scaffold]')!;
  const wsDisconnectBtn = dialog.querySelector<HTMLButtonElement>('[data-ws-disconnect]')!;
  const wsFallbackInput = dialog.querySelector<HTMLInputElement>('[data-ws-fallback-input]')!;
  const wsExportZipBtn = dialog.querySelector<HTMLButtonElement>('[data-ws-export-zip]')!;
  const wsSavePresetForm = dialog.querySelector<HTMLFormElement>('[data-ws-save-preset-form]')!;
  const wsPresetNameInput = dialog.querySelector<HTMLInputElement>('[data-ws-preset-name]')!;
  const wsPresetsListEl = dialog.querySelector<HTMLElement>('[data-ws-presets-list]')!;

  const renderWorkspaceUi = () => {
    const ws = workspaceManager.state.value;
    wsTitleEl.textContent = ws.folderName
      ? `WORKSPACE: ${ws.folderName.toUpperCase()} (${ws.mode.toUpperCase()}${ws.observerActive ? ' · AUTO-WATCH' : ''})`
      : 'WORKSPACE DESCONECTADO';
    wsMsgEl.textContent = ws.message;

    wsReconnectBtn.classList.toggle('hidden', ws.mode !== 'needs-permission');
    wsRescanBtn.classList.toggle('hidden', ws.mode !== 'connected');
    wsScaffoldBtn.classList.toggle('hidden', ws.mode !== 'connected');
    wsDisconnectBtn.classList.toggle('hidden', ws.mode === 'disconnected');

    wsPresetsListEl.replaceChildren();
    if (!ws.presets.length) {
      const empty = document.createElement('div');
      empty.className = 'font-mono text-[10px] text-slate-500';
      empty.textContent = 'Sin presets .strudel.js en workspace/presets/.';
      wsPresetsListEl.appendChild(empty);
    } else {
      for (const preset of ws.presets) {
        const row = document.createElement('div');
        row.className =
          'flex items-center justify-between gap-2 px-2 py-1 rounded bg-chassis-900 border border-chassis-700 font-mono text-[10px]';

        const nameEl = document.createElement('span');
        nameEl.className = 'text-slate-200 truncate';
        nameEl.textContent = `${preset.name}${preset.bpm ? ` (${preset.bpm} BPM)` : ''}`;

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'hw-btn px-2 py-0.5 rounded text-cyan-300 shrink-0';
        loadBtn.textContent = 'CARGAR';
        loadBtn.addEventListener('click', () => {
          callbacks.onLoadPreset(preset);
          dialog.close();
        });

        row.append(nameEl, loadBtn);
        wsPresetsListEl.appendChild(row);
      }
    }
  };

  wsOpenBtn.addEventListener('click', () => {
    void workspaceManager
      .openFolderPicker()
      .then(() => void refreshStorageStats())
      .catch((err) => {
        if ((err as Error)?.name === 'AbortError') return;
        wsMsgEl.textContent = err instanceof Error ? err.message : String(err);
      });
  });

  wsReconnectBtn.addEventListener('click', () => {
    void workspaceManager.reconnectSavedFolder().then(() => void refreshStorageStats());
  });

  wsRescanBtn.addEventListener('click', () => {
    void workspaceManager
      .rescan()
      .then(() => {
        void refreshStorageStats();
        callbacks.onStatusNotice('Workspace re-escaneado y plugins recargados en caliente.');
      })
      .catch((err) => {
        wsMsgEl.textContent = err instanceof Error ? err.message : String(err);
      });
  });

  wsScaffoldBtn.addEventListener('click', () => {
    void workspaceManager
      .scaffoldWorkspaceWithExamples({
        code: callbacks.getCode(),
        bpm: appStore.bpm.value,
        key: appStore.key.value,
        swing: appStore.swing.value,
      })
      .then(() => {
        void refreshStorageStats();
        callbacks.onStatusNotice('Carpetas workspace/ y 3 plugins de ejemplo creados en disco.');
      })
      .catch((err) => {
        wsMsgEl.textContent = err instanceof Error ? err.message : String(err);
      });
  });

  wsDisconnectBtn.addEventListener('click', () => {
    workspaceManager.disconnect();
  });

  wsFallbackInput.addEventListener('change', () => {
    if (wsFallbackInput.files?.length) {
      void workspaceManager
        .importFallbackDirectoryFiles(wsFallbackInput.files)
        .then(() => void refreshStorageStats())
        .catch((err) => {
          wsMsgEl.textContent = err instanceof Error ? err.message : String(err);
        });
      wsFallbackInput.value = '';
    }
  });

  wsExportZipBtn.addEventListener('click', () => {
    void workspaceManager
      .buildWorkspaceZipBytes({
        code: callbacks.getCode(),
        bpm: appStore.bpm.value,
        key: appStore.key.value,
        swing: appStore.swing.value,
      })
      .then((zipBytes) => {
        const copy = new Uint8Array(zipBytes.byteLength);
        copy.set(zipBytes);
        const blob = new Blob([copy.buffer], { type: 'application/zip' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'strudel-ai-workspace.zip';
        a.click();
        URL.revokeObjectURL(url);
        wsMsgEl.textContent = `Workspace exportado en strudel-ai-workspace.zip (${formatBytes(zipBytes.byteLength)}).`;
      });
  });

  wsSavePresetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    void workspaceManager
      .savePreset({
        name: wsPresetNameInput.value || 'groovebox-session',
        code: callbacks.getCode(),
        bpm: appStore.bpm.value,
        key: appStore.key.value,
        swing: appStore.swing.value,
      })
      .then((msg) => {
        wsPresetNameInput.value = '';
        wsMsgEl.textContent = msg;
      });
  });

  // --- TAB 3: PLUGINS (ZERO-BUILD) ---
  const pluginExamplesEl = dialog.querySelector<HTMLElement>('[data-plugin-examples]')!;
  const pluginsListEl = dialog.querySelector<HTMLElement>('[data-plugins-list]')!;
  const pluginFeedbackEl = dialog.querySelector<HTMLElement>('[data-plugin-feedback]')!;
  const pluginUploadForm = dialog.querySelector<HTMLFormElement>('[data-plugin-upload-form]')!;
  const pluginEntryFile = dialog.querySelector<HTMLInputElement>('[data-plugin-entry-file]')!;
  const pluginWorkletFile = dialog.querySelector<HTMLInputElement>('[data-plugin-worklet-file]')!;
  const pluginWasmFile = dialog.querySelector<HTMLInputElement>('[data-plugin-wasm-file]')!;
  const pluginSandboxEl = dialog.querySelector<HTMLTextAreaElement>('[data-plugin-sandbox]')!;
  const pluginSandboxRunBtn = dialog.querySelector<HTMLButtonElement>('[data-plugin-sandbox-run]')!;

  // Preload sandbox with a compact editable DSP template
  pluginSandboxEl.value = EXAMPLE_PLUGIN_TEMPLATES[0].sourceCode;

  const setPluginFeedback = (msg: string, isError = false) => {
    pluginFeedbackEl.classList.remove('hidden');
    pluginFeedbackEl.textContent = msg;
    pluginFeedbackEl.className = isError
      ? 'hw-bezel rounded px-3 py-2 font-mono text-[11px] text-rose-300 border-rose-500/40'
      : 'hw-bezel rounded px-3 py-2 font-mono text-[11px] text-emerald-300 border-emerald-500/40';
  };

  // Render 3 one-click zero-build example plugin cards
  for (const tpl of EXAMPLE_PLUGIN_TEMPLATES) {
    const card = document.createElement('div');
    card.className = 'p-2.5 rounded-lg bg-chassis-950/80 border border-chassis-700 flex flex-col justify-between gap-2';

    const header = document.createElement('div');
    header.className = 'space-y-1';

    const title = document.createElement('div');
    title.className = 'font-mono text-[11px] font-bold text-cyan-200';
    title.textContent = tpl.title;

    const desc = document.createElement('p');
    desc.className = 'text-[10px] text-slate-400 leading-snug';
    desc.textContent = tpl.description;

    header.append(title, desc);

    const btnRow = document.createElement('div');
    btnRow.className = 'flex items-center gap-1.5 font-mono text-[10px]';

    const installBtn = document.createElement('button');
    installBtn.type = 'button';
    installBtn.dataset.installExample = tpl.id;
    installBtn.className = 'hw-btn px-2 py-1 rounded text-emerald-300 font-bold flex-1';
    installBtn.textContent = 'INSTALAR Y ACTIVAR';
    installBtn.addEventListener('click', () => {
      void pluginRegistry
        .installOrUpdateFromSource({
          entryCode: tpl.sourceCode,
          source: 'imported',
          enabled: true,
          autoSelectVisual: tpl.subfolder === 'visuals',
        })
        .then((loaded) => {
          setPluginFeedback(
            loaded.type === 'dsp-synth'
              ? `Plugin DSP "${loaded.name}" cargado sin compilación. Disponible como .s("${loaded.soundName}") y en el Rack Zona 3.`
              : `Cartucho visual "${loaded.name}" (${loaded.renderer}) activado en caliente en la pantalla TFT.`,
          );
          callbacks.onStatusNotice(`Plugin "${loaded.name}" activado.`);
        })
        .catch((err) => setPluginFeedback(err instanceof Error ? err.message : String(err), true));
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'hw-btn px-2 py-1 rounded text-slate-300';
    editBtn.textContent = 'VER JS';
    editBtn.addEventListener('click', () => {
      pluginSandboxEl.value = tpl.sourceCode;
      pluginSandboxEl.focus();
    });

    btnRow.append(installBtn, editBtn);
    card.append(header, btnRow);
    pluginExamplesEl.appendChild(card);
  }

  pluginUploadForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entry = pluginEntryFile.files?.[0];
    if (!entry) {
      setPluginFeedback('Selecciona un archivo .js/.mjs principal para el plugin.', true);
      return;
    }

    void (async () => {
      const entryCode = await entry.text();
      const workletCode = pluginWorkletFile.files?.[0]
        ? await pluginWorkletFile.files[0].text()
        : undefined;
      const wasmBinary = pluginWasmFile.files?.[0]
        ? await pluginWasmFile.files[0].arrayBuffer()
        : undefined;

      const loaded = await pluginRegistry.installOrUpdateFromSource({
        entryCode,
        workletCode,
        wasmBinary,
        source: 'imported',
        enabled: true,
        autoSelectVisual: true,
      });

      pluginEntryFile.value = '';
      pluginWorkletFile.value = '';
      pluginWasmFile.value = '';
      setPluginFeedback(`Plugin "${loaded.name}" (${loaded.type}) inyectado dinámicamente.`);
    })().catch((err) => setPluginFeedback(err instanceof Error ? err.message : String(err), true));
  });

  pluginSandboxRunBtn.addEventListener('click', () => {
    void pluginRegistry
      .installOrUpdateFromSource({
        entryCode: pluginSandboxEl.value,
        source: 'imported',
        enabled: true,
        autoSelectVisual: true,
      })
      .then((loaded) => {
        setPluginFeedback(`Sandbox ESM cargado: "${loaded.name}" (${loaded.id}).`);
      })
      .catch((err) => setPluginFeedback(err instanceof Error ? err.message : String(err), true));
  });

  const renderPluginsList = () => {
    const list = pluginRegistry.plugins.value;
    pluginsListEl.replaceChildren();

    for (const plug of list) {
      const row = document.createElement('div');
      row.className =
        'p-2 rounded-lg bg-chassis-950/80 border border-chassis-700 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]';

      const left = document.createElement('div');
      left.className = 'min-w-0';

      const badge = document.createElement('span');
      badge.className =
        plug.type === 'dsp-synth'
          ? 'px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 mr-1.5'
          : 'px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 mr-1.5';
      badge.textContent = plug.type === 'dsp-synth' ? 'DSP SYNTH' : `TFT ${(plug.renderer ?? 'canvas2d').toUpperCase()}`;

      const nameEl = document.createElement('strong');
      nameEl.className = 'text-slate-100';
      nameEl.textContent = `${plug.name} v${plug.version}`;

      const meta = document.createElement('span');
      meta.className = 'ml-2 text-slate-400';
      meta.textContent =
        plug.type === 'dsp-synth' && plug.soundName
          ? `.s("${plug.soundName}") · [${plug.source}]`
          : `id: ${plug.id} · [${plug.source}]`;

      left.append(badge, nameEl, meta);

      if (plug.error) {
        const errSpan = document.createElement('div');
        errSpan.className = 'text-rose-300 mt-1';
        errSpan.textContent = `Fault Guard: ${plug.error}`;
        left.appendChild(errSpan);
      }

      const right = document.createElement('div');
      right.className = 'flex items-center gap-1.5 shrink-0';

      if (plug.type === 'dsp-synth' && plug.soundName && plug.enabled) {
        const soundName = plug.soundName;
        const tryBtn = document.createElement('button');
        tryBtn.type = 'button';
        tryBtn.className = 'hw-btn px-2 py-0.5 rounded text-amber-300';
        tryBtn.textContent = `PROBAR .s("${soundName}")`;
        tryBtn.addEventListener('click', () => {
          const extraParams = plug.params
            .slice(0, 3)
            .map((p) => `  .${p.id}(${p.defaultValue})`)
            .join('\n');
          const label = `$${soundName.replace(/[^a-z0-9]/g, '')}`;
          const snippet = `${label}: note("f3 ab3 c4 eb4")\n  .s("${soundName}")${extraParams ? `\n${extraParams}` : ''}\n  .gain(0.65)`;
          callbacks.onInsertSnippet(snippet, label);
          dialog.close();
        });
        right.appendChild(tryBtn);
      } else if (plug.type === 'visual-cartridge' && plug.enabled) {
        const useTftBtn = document.createElement('button');
        useTftBtn.type = 'button';
        useTftBtn.className = 'hw-btn px-2 py-0.5 rounded text-cyan-300';
        useTftBtn.textContent = 'ACTIVAR EN TFT';
        useTftBtn.addEventListener('click', () => {
          callbacks.onSelectVisualCartridge(plug.id);
          dialog.close();
        });
        right.appendChild(useTftBtn);
      }

      if (plug.source !== 'builtin') {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = plug.enabled
          ? 'hw-btn px-2 py-0.5 rounded text-emerald-300'
          : 'hw-btn px-2 py-0.5 rounded text-slate-400';
        toggleBtn.textContent = plug.enabled ? 'ACTIVO' : 'INACTIVO';
        toggleBtn.addEventListener('click', () => {
          void pluginRegistry.setPluginEnabled(plug.id, !plug.enabled);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'hw-btn px-2 py-0.5 rounded text-rose-300';
        delBtn.textContent = 'ELIMINAR';
        delBtn.addEventListener('click', () => {
          void pluginRegistry.removePlugin(plug.id);
        });

        right.append(toggleBtn, delBtn);
      }

      row.append(left, right);
      pluginsListEl.appendChild(row);
    }
  };

  sampleBankManager.banks.subscribe(() => renderBanksList(), true);
  registeredSoundfonts.subscribe(() => renderSoundfontsGrid(), true);
  workspaceManager.state.subscribe(() => renderWorkspaceUi(), true);
  pluginRegistry.plugins.subscribe(() => renderPluginsList(), true);

  return {
    open(tab?: StudioLibraryTab) {
      if (tab) setActiveTab(tab);
      ensureSoundfontsRegistered();
      void refreshStorageStats();
      void sampleBankManager.refresh();
      void pluginRegistry.emitSnapshot();
      renderSoundfontsGrid();
      renderWorkspaceUi();
      if (!dialog.open) {
        dialog.showModal();
      }
      // Keep active tab styling fresh
      setActiveTab(currentTab);
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}
