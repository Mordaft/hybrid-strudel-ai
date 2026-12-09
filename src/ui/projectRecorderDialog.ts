import { masterRecorder, type RecordingFormat } from '../audio/masterRecorder.ts';
import { projectManager } from '../storage/projectManager.ts';
import type { ProjectRecord } from '../storage/db.ts';

export interface ProjectRecorderCallbacks {
  getCode: () => string;
  onLoadProject: (record: ProjectRecord) => void;
  onStatusNotice: (message: string) => void;
}

export interface ProjectRecorderHandle {
  open(): void;
  close(): void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function mountProjectRecorderDialog(
  parent: HTMLElement,
  callbacks: ProjectRecorderCallbacks,
): ProjectRecorderHandle {
  const dialog = document.createElement('dialog');
  dialog.id = 'project-recorder-dialog';
  dialog.className = 'w-full !max-w-[min(48rem,95dvw)]';
  dialog.setAttribute('aria-labelledby', 'project-recorder-title');

  dialog.innerHTML = `
    <div class="hw-panel rounded-xl text-slate-100 flex flex-col max-h-[88dvh] overflow-hidden">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90 gap-3">
        <div>
          <h1 id="project-recorder-title" class="font-mono text-sm font-bold tracking-wider text-cyan-300 uppercase">
            Proyectos Locales &amp; Grabación Master (.WAV / .WEBM)
          </h1>
          <p class="text-[11px] text-slate-400">
            Persistencia offline en IndexedDB (Dexie), presets en Workspace y captura directa del bus Master
          </p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="p-4 overflow-y-auto hw-scroll text-xs space-y-4">
        <!-- 1. Master Recorder -->
        <section class="p-3 rounded-lg bg-chassis-950/80 border border-chassis-700 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-mono text-[11px] uppercase tracking-wider text-rose-300">1. Grabador Master Audio</h2>
            <span data-rec-timer class="font-mono text-xs text-slate-300 tabular-nums">00:00</span>
          </div>

          <div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <select data-rec-format aria-label="Formato de grabación Master" class="hw-bezel rounded px-2.5 py-1 text-cyan-200">
              <option value="wav">WAV (Estéreo 16-bit PCM sin pérdida)</option>
              <option value="webm">WEBM (Opus comprimido)</option>
            </select>
            <button type="button" data-rec-action class="hw-btn px-3 py-1 rounded text-rose-300 border-rose-500/40 font-bold">
              ● GRABAR MASTER
            </button>
            <button type="button" data-rec-download class="hidden hw-btn px-3 py-1 rounded text-emerald-300 border-emerald-500/40 font-bold">
              DESCARGAR TOMA
            </button>
          </div>

          <div data-rec-status role="status" aria-live="polite" class="font-mono text-[10px] text-slate-400"></div>
          <audio data-rec-preview controls class="hidden w-full h-8"></audio>
        </section>

        <!-- 2. Dexie Projects + Workspace Presets -->
        <section class="space-y-2.5">
          <h2 class="font-mono text-[11px] uppercase tracking-wider text-amber-300">2. Guardar y Gestionar Sesiones (Dexie + Workspace)</h2>
          <form data-proj-save-form class="flex flex-wrap gap-2">
            <input
              id="project-name-input"
              name="project-name"
              data-proj-name
              type="text"
              aria-label="Nombre del proyecto"
              class="hw-bezel flex-1 min-w-[12rem] rounded px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
              placeholder="Nombre de la sesión (ej. acid-live-128)..."
            />
            <button type="submit" class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-emerald-300 font-bold">
              GUARDAR EN DEXIE
            </button>
            <button type="button" data-proj-save-ws class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-cyan-300">
              EXPORTAR .STRUDEL.JS
            </button>
          </form>
          <div data-proj-feedback role="status" aria-live="polite" class="hidden hw-bezel rounded px-2.5 py-1 font-mono text-[10px] text-emerald-300"></div>
          <div data-proj-list class="space-y-1.5"></div>
        </section>
      </div>
    </div>
  `;

  parent.appendChild(dialog);

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  const recFormatSel = dialog.querySelector<HTMLSelectElement>('[data-rec-format]')!;
  const recActionBtn = dialog.querySelector<HTMLButtonElement>('[data-rec-action]')!;
  const recDownloadBtn = dialog.querySelector<HTMLButtonElement>('[data-rec-download]')!;
  const recTimerEl = dialog.querySelector<HTMLElement>('[data-rec-timer]')!;
  const recStatusEl = dialog.querySelector<HTMLElement>('[data-rec-status]')!;
  const recPreviewEl = dialog.querySelector<HTMLAudioElement>('[data-rec-preview]')!;

  const projForm = dialog.querySelector<HTMLFormElement>('[data-proj-save-form]')!;
  const projNameInput = dialog.querySelector<HTMLInputElement>('[data-proj-name]')!;
  const projFeedbackEl = dialog.querySelector<HTMLElement>('[data-proj-feedback]')!;
  const projListEl = dialog.querySelector<HTMLElement>('[data-proj-list]')!;

  const renderRecorder = () => {
    const st = masterRecorder.state.value;
    recFormatSel.value = st.format;
    recFormatSel.disabled = st.recording;
    recTimerEl.textContent = formatTimer(st.elapsedSec);
    recTimerEl.className = st.recording
      ? 'font-mono text-xs text-rose-400 font-bold tabular-nums animate-pulse'
      : 'font-mono text-xs text-slate-300 tabular-nums';

    recActionBtn.textContent = st.recording ? '■ DETENER GRABACIÓN' : '● GRABAR MASTER';
    recActionBtn.className = st.recording
      ? 'hw-btn px-3 py-1 rounded bg-rose-500/25 border-rose-400 text-rose-200 font-bold animate-pulse'
      : 'hw-btn px-3 py-1 rounded text-rose-300 border-rose-500/40 font-bold';

    recStatusEl.textContent = st.message;

    if (st.lastRecording && !st.recording) {
      recDownloadBtn.classList.remove('hidden');
      recDownloadBtn.textContent = `DESCARGAR .${st.lastRecording.format.toUpperCase()}`;
      recPreviewEl.classList.remove('hidden');
      if (recPreviewEl.src !== st.lastRecording.url) {
        recPreviewEl.src = st.lastRecording.url;
      }
    } else {
      recDownloadBtn.classList.add('hidden');
      recPreviewEl.classList.add('hidden');
    }
  };

  const renderProjects = () => {
    const list = projectManager.projects.value;
    projListEl.replaceChildren();
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'font-mono text-[10px] text-slate-500';
      empty.textContent = 'No hay proyectos guardados en Dexie todavía.';
      projListEl.appendChild(empty);
      return;
    }

    for (const proj of list) {
      const row = document.createElement('div');
      row.className =
        'p-2 rounded-lg bg-chassis-950/80 border border-chassis-700 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]';

      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.className = 'text-cyan-200';
      title.textContent = proj.name;

      const meta = document.createElement('span');
      meta.className = 'ml-2 text-slate-400';
      meta.textContent = `${proj.bpm} BPM · ${proj.key} · Swing ${proj.swing}% · ${new Date(proj.updatedAt).toLocaleString()}`;
      info.append(title, meta);

      const acts = document.createElement('div');
      acts.className = 'flex items-center gap-1.5 shrink-0';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'hw-btn px-2 py-0.5 rounded text-emerald-300';
      loadBtn.textContent = 'CARGAR';
      loadBtn.addEventListener('click', () => {
        callbacks.onLoadProject(proj);
        dialog.close();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'hw-btn px-2 py-0.5 rounded text-rose-300';
      delBtn.textContent = 'BORRAR';
      delBtn.addEventListener('click', () => {
        void projectManager.deleteProject(proj.id);
      });

      acts.append(loadBtn, delBtn);
      row.append(info, acts);
      projListEl.appendChild(row);
    }
  };

  recFormatSel.addEventListener('change', () => {
    masterRecorder.setFormat(recFormatSel.value as RecordingFormat);
  });

  recActionBtn.addEventListener('click', () => {
    if (masterRecorder.state.value.recording) {
      void masterRecorder.stop();
    } else {
      void masterRecorder.start(recFormatSel.value as RecordingFormat).catch((err) => {
        recStatusEl.textContent = err instanceof Error ? err.message : String(err);
      });
    }
  });

  recDownloadBtn.addEventListener('click', () => {
    masterRecorder.downloadLast();
  });

  projForm.addEventListener('submit', (e) => {
    e.preventDefault();
    void projectManager.saveProject(projNameInput.value, callbacks.getCode()).then((saved) => {
      projNameInput.value = '';
      projFeedbackEl.classList.remove('hidden');
      projFeedbackEl.textContent = `Proyecto "${saved.name}" guardado en Dexie (código, tempo, escala y knobs).`;
      callbacks.onStatusNotice(`Proyecto "${saved.name}" guardado en Dexie.`);
    });
  });

  dialog.querySelector('[data-proj-save-ws]')!.addEventListener('click', () => {
    void projectManager
      .saveToWorkspacePreset(projNameInput.value || 'groovebox-session', callbacks.getCode())
      .then((msg) => {
        projFeedbackEl.classList.remove('hidden');
        projFeedbackEl.textContent = msg;
        callbacks.onStatusNotice(msg);
      });
  });

  masterRecorder.state.subscribe(renderRecorder, true);
  projectManager.projects.subscribe(renderProjects, true);

  return {
    open() {
      void projectManager.refresh();
      renderRecorder();
      if (!dialog.open) dialog.showModal();
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}
