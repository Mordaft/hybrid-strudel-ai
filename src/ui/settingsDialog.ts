import { appStore } from '../state/appStore.ts';
import {
  clearSessionApiKey,
  getMaskedKeyPreview,
  hasSessionApiKey,
  setSessionApiKey,
  subscribeSessionKeyStatus,
} from '../ai/sessionCredentials.ts';
import { diagnoseConnectionError, listOpenAiModels } from '../ai/openaiClient.ts';
import { getStorageStats, requestPersistentStorage } from '../storage/db.ts';

const PRESETS = [
  { label: 'LM Studio (Gemma 4)', baseUrl: 'http://localhost:1234/v1', model: 'gemma4-26b-e4b-it-qat@q4_k_xl', mode: 'openai-compat' as const },
  { label: 'Ollama (Local)', baseUrl: 'http://localhost:11434/v1', model: 'qwen2.5-coder:3b', mode: 'openai-compat' as const },
  { label: 'llama.cpp (Local)', baseUrl: 'http://localhost:8080/v1', model: 'qwen2.5-coder', mode: 'openai-compat' as const },
  { label: 'OpenAI (BYOK)', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', mode: 'openai-compat' as const },
  { label: 'Solo Algorítmico (0 MB)', baseUrl: '', model: 'algo-local', mode: 'algo-only' as const },
];

/**
 * Native <dialog closedby="any"> Settings, Ephemeral AI Key, Dexie Storage & AGPL Credits modal.
 * Includes progressive light-dismiss fallback for browsers without native closedby support.
 */
export function mountSettingsDialog(parent: HTMLElement): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.id = 'settings-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'settings-dialog-title');

  dialog.innerHTML = `
    <div class="hw-panel rounded-xl overflow-clip text-slate-100 w-[min(44rem,94dvw)] flex flex-col max-h-[86dvh]">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90">
        <div>
          <h1 id="settings-dialog-title" class="text-sm font-bold tracking-wider uppercase text-cyan-300">
            Ajustes del Sistema // IA, Dexie &amp; Créditos
          </h1>
          <p class="text-[11px] text-slate-400">API OpenAI-compatible con clave efímera exclusivamente en RAM</p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="p-4 space-y-4 overflow-y-auto hw-scroll text-xs">
        <section class="space-y-2.5">
          <h2 class="font-mono text-[11px] uppercase tracking-widest text-amber-400">1. Proveedor IA (OpenAI-Compatible)</h2>
          <div class="flex flex-wrap gap-1.5" data-presets></div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label for="ai-base-url" class="flex flex-col gap-1">
              <span class="text-slate-400 font-mono text-[11px]">Base URL (/v1)</span>
              <input id="ai-base-url" name="ai-base-url" data-base-url type="url" class="hw-bezel rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400" placeholder="http://localhost:11434/v1" />
            </label>
            <label for="ai-model-name" class="flex flex-col gap-1">
              <span class="text-slate-400 font-mono text-[11px]">Modelo</span>
              <input id="ai-model-name" name="ai-model-name" data-model type="text" list="ai-detected-models" class="hw-bezel rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400" placeholder="qwen2.5-coder:3b" />
              <datalist id="ai-detected-models"></datalist>
            </label>
          </div>

          <form data-key-form autocomplete="off" class="p-2.5 rounded-lg bg-chassis-950/80 border border-chassis-700 space-y-2">
            <input type="text" name="username" autocomplete="username" aria-hidden="true" tabindex="-1" class="hidden" value="strudel-session" readOnly />
            <div class="flex items-center justify-between gap-2">
              <label for="ai-session-key" class="font-mono text-[11px] text-emerald-400">API Key BYOK (Solo RAM de sesión — 0 persistencia)</label>
              <span data-key-status class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-chassis-800 text-slate-300">SIN CLAVE</span>
            </div>
            <div class="flex gap-2">
              <input id="ai-session-key" name="ai-session-key" data-api-key type="password" autocomplete="new-password" spellcheck="false" class="hw-bezel flex-1 rounded px-2.5 py-1.5 font-mono text-xs text-amber-200 focus:outline-none focus:border-amber-400" placeholder="Opcional para local; pega aquí tu clave temporal de sesión..." />
              <button type="submit" data-save-key class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-emerald-300">APLICAR</button>
              <button type="button" data-clear-key class="hw-btn px-2.5 py-1.5 rounded font-mono text-[11px] text-rose-300">BORRAR</button>
            </div>
            <p class="text-[11px] text-slate-400">
              Nunca se guarda en localStorage, sessionStorage ni IndexedDB. Al cerrar o recargar la pestaña desaparece por completo.
            </p>
          </form>

          <div class="flex items-center gap-2">
            <button type="button" data-test-conn class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-cyan-300">
              PROBAR CONEXIÓN &amp; DETECTAR MODELOS
            </button>
            <button type="button" data-save-config class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-amber-300">
              GUARDAR ENDPOINT
            </button>
          </div>
          <pre data-conn-output class="hidden hw-bezel rounded p-2 font-mono text-[11px] whitespace-pre-wrap text-slate-300"></pre>
        </section>

        <section class="space-y-2 pt-2 border-t border-chassis-700">
          <div class="flex items-center justify-between">
            <h2 class="font-mono text-[11px] uppercase tracking-widest text-amber-400">2. Almacenamiento IndexedDB (Dexie.js)</h2>
            <button type="button" data-persist-btn class="hw-btn px-2.5 py-1 rounded font-mono text-[10px] text-cyan-300">
              SOLICITAR PERSISTENCIA
            </button>
          </div>
          <div data-dexie-stats class="hw-bezel rounded p-2.5 font-mono text-[11px] text-slate-300">
            Consultando Dexie...
          </div>
        </section>

        <section class="space-y-1.5 pt-2 border-t border-chassis-700">
          <h2 class="font-mono text-[11px] uppercase tracking-widest text-amber-400">3. Licencia AGPL-3.0 y Créditos</h2>
          <p class="text-slate-300 leading-relaxed">
            <strong>STRUDEL AI // Hybrid Groovebox</strong> es software libre bajo licencia
            <span class="font-mono text-cyan-300">GNU AGPL-3.0-or-later</span>. Construido sobre los proyectos abiertos:
          </p>
          <ul class="list-disc pl-5 space-y-0.5 text-slate-300">
            <li><strong>Strudel</strong> (<code>@strudel/*</code>) y <strong>Superdough</strong> — Felix Roos y contribuidores de Strudel (AGPL-3.0-or-later).</li>
            <li><strong>TidalCycles</strong> — Alex McLean y la comunidad TidalCycles.</li>
            <li><strong>Dexie.js</strong> (IndexedDB) y <strong>Tailwind CSS</strong>.</li>
          </ul>
        </section>
      </div>
    </div>
  `;

  // Progressive fallback for browsers without native <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    });
  }

  const presetsEl = dialog.querySelector<HTMLElement>('[data-presets]')!;
  const baseUrlInput = dialog.querySelector<HTMLInputElement>('[data-base-url]')!;
  const modelInput = dialog.querySelector<HTMLInputElement>('[data-model]')!;
  const datalist = dialog.querySelector<HTMLDataListElement>('#ai-detected-models')!;
  const keyInput = dialog.querySelector<HTMLInputElement>('[data-api-key]')!;
  const keyStatus = dialog.querySelector<HTMLElement>('[data-key-status]')!;
  const connOutput = dialog.querySelector<HTMLElement>('[data-conn-output]')!;
  const dexieStatsEl = dialog.querySelector<HTMLElement>('[data-dexie-stats]')!;

  let selectedMode = appStore.aiConfig.value.mode;

  const syncInputs = () => {
    const cfg = appStore.aiConfig.value;
    selectedMode = cfg.mode;
    baseUrlInput.value = cfg.baseUrl;
    modelInput.value = cfg.model;
  };

  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hw-btn px-2.5 py-1 rounded font-mono text-[11px] text-slate-200 hover:text-cyan-300';
    btn.textContent = preset.label;
    btn.addEventListener('click', () => {
      selectedMode = preset.mode;
      baseUrlInput.value = preset.baseUrl;
      modelInput.value = preset.model;
      appStore.aiConfig.update((prev) => ({
        ...prev,
        mode: preset.mode,
        baseUrl: preset.baseUrl,
        model: preset.model,
        status: 'ready',
        statusMessage: preset.mode === 'algo-only' ? 'ALGO LOCAL (0 MB)' : `${preset.label.toUpperCase()} (${preset.model})`,
      }));
    });
    presetsEl.appendChild(btn);
  }

  subscribeSessionKeyStatus((hasKey) => {
    keyStatus.textContent = hasKey ? `EN RAM (${getMaskedKeyPreview()})` : 'SIN CLAVE';
    keyStatus.className = hasKey
      ? 'font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
      : 'font-mono text-[10px] px-1.5 py-0.5 rounded bg-chassis-800 text-slate-300';
  });

  dialog.querySelector<HTMLFormElement>('[data-key-form]')!.addEventListener('submit', (e) => {
    e.preventDefault();
    setSessionApiKey(keyInput.value);
    keyInput.value = '';
  });

  dialog.querySelector('[data-clear-key]')!.addEventListener('click', () => {
    clearSessionApiKey();
    keyInput.value = '';
  });

  dialog.querySelector('[data-save-config]')!.addEventListener('click', () => {
    const baseUrl = baseUrlInput.value.trim();
    const model = modelInput.value.trim() || 'qwen2.5-coder:3b';
    const mode = baseUrl ? selectedMode : 'algo-only';
    appStore.aiConfig.update((prev) => ({
      ...prev,
      mode,
      baseUrl,
      model,
      status: 'ready',
      statusMessage: mode === 'algo-only' ? 'ALGO LOCAL (0 MB)' : `API READY // ${model.toUpperCase()}`,
    }));
    connOutput.classList.remove('hidden');
    connOutput.textContent = `Configuración aplicada (${mode}${hasSessionApiKey() ? ', clave en RAM activa' : ''}).`;
  });

  dialog.querySelector('[data-test-conn]')!.addEventListener('click', async () => {
    const baseUrl = baseUrlInput.value.trim();
    connOutput.classList.remove('hidden');
    if (!baseUrl) {
      connOutput.textContent = 'Modo algorítmico local activo (0 MB, no requiere servidor).';
      return;
    }
    connOutput.textContent = `Consultando ${baseUrl}/models ...`;
    try {
      const models = await listOpenAiModels(baseUrl);
      datalist.innerHTML = models.map((m) => `<option value="${m}"></option>`).join('');
      if (models.length && !modelInput.value.trim()) {
        modelInput.value = models[0];
      }
      connOutput.textContent = models.length
        ? `Conexión OK. Modelos detectados (${models.length}):\n${models.slice(0, 12).join(', ')}`
        : 'Conexión OK (el endpoint no devolvió listado de modelos; escribe el nombre del modelo manualmente).';
    } catch (err) {
      connOutput.textContent = diagnoseConnectionError(baseUrl, err);
    }
  });

  const refreshStats = async () => {
    const stats = await getStorageStats();
    const usedKb = (stats.usageBytes / 1024).toFixed(1);
    const quotaMb = (stats.quotaBytes / (1024 * 1024)).toFixed(0);
    dexieStatsEl.textContent =
      `Bancos en Dexie: ${stats.bankCount} | Blobs de audio: ${stats.blobCount} | ` +
      `Uso navegador: ${usedKb} KB / ${quotaMb} MB | Persistente: ${stats.persisted ? 'SÍ' : 'NO'}`;
  };

  dialog.querySelector('[data-persist-btn]')!.addEventListener('click', async () => {
    await requestPersistentStorage();
    await refreshStats();
  });

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  const originalShowModal = dialog.showModal.bind(dialog);
  dialog.showModal = () => {
    syncInputs();
    void refreshStats();
    originalShowModal();
  };

  parent.appendChild(dialog);
  return dialog;
}
