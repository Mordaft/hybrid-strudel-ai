import { appStore, type AiProviderMode } from '../state/appStore.ts';
import {
  clearSessionApiKey,
  getMaskedKeyPreview,
  hasSessionApiKey,
  setSessionApiKey,
  subscribeSessionKeyStatus,
} from '../ai/sessionCredentials.ts';
import { diagnoseConnectionError, listOpenAiModels } from '../ai/openaiClient.ts';
import {
  isWebGpuSupported,
  WEBLLM_RECOMMENDED_MODELS,
  webllmClient,
} from '../ai/webllmClient.ts';
import { getStorageStats, requestPersistentStorage } from '../storage/db.ts';

const PRESETS: Array<{
  label: string;
  baseUrl: string;
  model: string;
  mode: AiProviderMode;
}> = [
  { label: 'LM Studio (Gemma 4)', baseUrl: 'http://localhost:1234/v1', model: 'gemma4-26b-e4b-it-qat@q4_k_xl', mode: 'openai-compat' },
  { label: 'Ollama (Local)', baseUrl: 'http://localhost:11434/v1', model: 'qwen2.5-coder:3b', mode: 'openai-compat' },
  { label: 'llama.cpp (Local)', baseUrl: 'http://localhost:8080/v1', model: 'qwen2.5-coder', mode: 'openai-compat' },
  { label: 'OpenAI (BYOK)', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', mode: 'openai-compat' },
  { label: 'OpenRouter (BYOK)', baseUrl: 'https://openrouter.ai/api/v1', model: 'qwen/qwen-2.5-coder-32b-instruct', mode: 'openai-compat' },
  { label: 'WebLLM (WebGPU)', baseUrl: '', model: WEBLLM_RECOMMENDED_MODELS[0].id, mode: 'webllm' },
  { label: 'Solo Algorítmico (0 MB)', baseUrl: '', model: 'algo-local', mode: 'algo-only' },
];

/**
 * Native <dialog closedby="any"> Settings, Ephemeral AI Key, Optional WebLLM (WebGPU),
 * CORS Assistant, Dexie Storage & AGPL-3.0 Credits modal.
 */
export function mountSettingsDialog(parent: HTMLElement): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.id = 'settings-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'settings-dialog-title');

  dialog.innerHTML = `
    <div class="hw-panel rounded-xl overflow-clip text-slate-100 w-[min(46rem,94dvw)] flex flex-col max-h-[88dvh]">
      <header class="flex items-center justify-between px-4 py-3 border-b border-chassis-700 bg-chassis-900/90">
        <div>
          <h1 id="settings-dialog-title" class="text-sm font-bold tracking-wider uppercase text-cyan-300">
            Ajustes del Sistema // IA, WebGPU, Dexie &amp; Créditos
          </h1>
          <p class="text-[11px] text-slate-400">API OpenAI-compatible con clave efímera exclusivamente en RAM + WebLLM opcional</p>
        </div>
        <form method="dialog">
          <button type="submit" value="close" class="hw-btn px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white">
            ESC / CERRAR
          </button>
        </form>
      </header>

      <div class="p-4 space-y-4 overflow-y-auto hw-scroll text-xs">
        <section class="space-y-2.5">
          <h2 class="font-mono text-[11px] uppercase tracking-widest text-amber-400">1. Proveedor IA (OpenAI-Compatible / WebGPU / 0 MB)</h2>
          <div class="flex flex-wrap gap-1.5" data-presets></div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label for="ai-base-url" class="flex flex-col gap-1">
              <span class="text-slate-400 font-mono text-[11px]">Base URL (/v1)</span>
              <input id="ai-base-url" name="ai-base-url" data-base-url type="url" class="hw-bezel rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400" placeholder="http://localhost:1234/v1" />
            </label>
            <label for="ai-model-name" class="flex flex-col gap-1">
              <span class="text-slate-400 font-mono text-[11px]">Modelo</span>
              <input id="ai-model-name" name="ai-model-name" data-model type="text" list="ai-detected-models" class="hw-bezel rounded px-2.5 py-1.5 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-400" placeholder="gemma4-26b-e4b-it-qat@q4_k_xl" />
              <datalist id="ai-detected-models"></datalist>
            </label>
          </div>

          <label for="ai-temperature" class="flex items-center justify-between gap-3 font-mono text-[11px] text-slate-300">
            <span class="shrink-0">Creatividad (Temperatura): <strong data-temp-val class="text-cyan-300">0.25</strong></span>
            <input id="ai-temperature" name="ai-temperature" data-temp-slider type="range" min="0" max="1" step="0.05" value="0.25" class="hw-slider max-w-[14rem]" />
          </label>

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
              Nunca se guarda en localStorage, sessionStorage ni IndexedDB. Se purga automáticamente al recargar/cerrar y se redacta de todos los logs.
            </p>
          </form>

          <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-test-conn class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-cyan-300">
              PROBAR CONEXIÓN &amp; DETECTAR MODELOS
            </button>
            <button type="button" data-save-config class="hw-btn px-3 py-1.5 rounded font-mono text-[11px] text-amber-300">
              GUARDAR ENDPOINT
            </button>
          </div>
          <pre data-conn-output class="hidden hw-bezel rounded p-2 font-mono text-[11px] whitespace-pre-wrap text-slate-300"></pre>

          <!-- Optional On-Device WebLLM (WebGPU) Panel -->
          <details data-webllm-details class="rounded-lg bg-chassis-950/70 border border-chassis-700 p-2.5 space-y-2">
            <summary class="cursor-pointer font-mono text-[11px] text-cyan-300 select-none">
              Motor Opcional WebLLM 100% en Navegador (WebGPU: ${isWebGpuSupported() ? 'DISPONIBLE' : 'NO DETECTADO'})
            </summary>
            <div class="pt-2 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <select id="webllm-model-select" name="webllm-model" data-webllm-select aria-label="Modelo WebLLM WebGPU" class="hw-bezel flex-1 rounded px-2 py-1 font-mono text-[11px] text-cyan-200">
                  ${WEBLLM_RECOMMENDED_MODELS.map((m) => `<option value="${m.id}">${m.label}</option>`).join('')}
                </select>
                <button type="button" data-webllm-load class="hw-btn px-2.5 py-1 rounded font-mono text-[10px] text-emerald-300">
                  CARGAR EN GPU
                </button>
                <button type="button" data-webllm-unload class="hw-btn px-2 py-1 rounded font-mono text-[10px] text-rose-300">
                  LIBERAR VRAM
                </button>
              </div>
              <progress data-webllm-progress class="hidden hw-progress" max="100" aria-label="Descarga e inicialización de modelo WebGPU"></progress>
              <div data-webllm-status role="status" aria-live="polite" class="font-mono text-[10px] text-slate-400"></div>
            </div>
          </details>

          <!-- Local CORS Assistant -->
          <details class="rounded-lg bg-chassis-950/60 border border-chassis-700/80 p-2.5">
            <summary class="cursor-pointer font-mono text-[11px] text-slate-300 select-none">
              Asistente rápido de CORS para servidores locales (Ollama / LM Studio / llama.cpp)
            </summary>
            <div class="pt-2 space-y-1.5 font-mono text-[10px] text-slate-300">
              <div><strong class="text-amber-300">LM Studio:</strong> Local Server → Settings → activa <code>Enable CORS</code> en <code>http://localhost:1234/v1</code>.</div>
              <div><strong class="text-cyan-300">Ollama (Windows PowerShell):</strong> <code>$env:OLLAMA_ORIGINS="*"; ollama serve</code></div>
              <div><strong class="text-cyan-300">Ollama (macOS / Linux):</strong> <code>OLLAMA_ORIGINS="*" ollama serve</code></div>
              <div><strong class="text-emerald-300">llama.cpp server:</strong> <code>llama-server -m modelo.gguf --port 8080 --cors-allow-origin "*"</code></div>
            </div>
          </details>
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
            <li><strong>CodeMirror 6</strong> (Marijn Haverbeke), <strong>Dexie.js</strong>, <strong>fflate</strong> y <strong>Tailwind CSS</strong>.</li>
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
  const tempSlider = dialog.querySelector<HTMLInputElement>('[data-temp-slider]')!;
  const tempValEl = dialog.querySelector<HTMLElement>('[data-temp-val]')!;
  const datalist = dialog.querySelector<HTMLDataListElement>('#ai-detected-models')!;
  const keyInput = dialog.querySelector<HTMLInputElement>('[data-api-key]')!;
  const keyStatus = dialog.querySelector<HTMLElement>('[data-key-status]')!;
  const connOutput = dialog.querySelector<HTMLElement>('[data-conn-output]')!;
  const webllmDetails = dialog.querySelector<HTMLDetailsElement>('[data-webllm-details]')!;
  const webllmSelect = dialog.querySelector<HTMLSelectElement>('[data-webllm-select]')!;
  const webllmLoadBtn = dialog.querySelector<HTMLButtonElement>('[data-webllm-load]')!;
  const webllmUnloadBtn = dialog.querySelector<HTMLButtonElement>('[data-webllm-unload]')!;
  const webllmProgress = dialog.querySelector<HTMLProgressElement>('[data-webllm-progress]')!;
  const webllmStatus = dialog.querySelector<HTMLElement>('[data-webllm-status]')!;
  const dexieStatsEl = dialog.querySelector<HTMLElement>('[data-dexie-stats]')!;

  let selectedMode: AiProviderMode = appStore.aiConfig.value.mode;

  const syncInputs = () => {
    const cfg = appStore.aiConfig.value;
    selectedMode = cfg.mode;
    baseUrlInput.value = cfg.baseUrl;
    modelInput.value = cfg.model;
    tempSlider.value = String(cfg.temperature);
    tempSlider.style.setProperty('--control-value', String(cfg.temperature));
    tempValEl.textContent = cfg.temperature.toFixed(2);
  };

  tempSlider.addEventListener('input', () => {
    const v = Number(tempSlider.value);
    tempSlider.style.setProperty('--control-value', String(v));
    tempValEl.textContent = v.toFixed(2);
    appStore.aiConfig.update((prev) => ({ ...prev, temperature: v }));
  });

  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hw-btn px-2.5 py-1 rounded font-mono text-[11px] text-slate-200 hover:text-cyan-300';
    btn.textContent = preset.label;
    btn.addEventListener('click', () => {
      selectedMode = preset.mode;
      baseUrlInput.value = preset.baseUrl;
      modelInput.value = preset.model;
      if (preset.mode === 'webllm') {
        webllmDetails.open = true;
      }
      appStore.aiConfig.update((prev) => ({
        ...prev,
        mode: preset.mode,
        baseUrl: preset.baseUrl,
        model: preset.model,
        status: 'ready',
        statusMessage:
          preset.mode === 'algo-only'
            ? 'ALGO LOCAL (0 MB)'
            : preset.mode === 'webllm'
              ? 'WEBGPU // CARGA PENDIENTE'
              : `${preset.label.toUpperCase()} (${preset.model})`,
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
    const mode: AiProviderMode =
      selectedMode === 'webllm' ? 'webllm' : baseUrl ? 'openai-compat' : 'algo-only';
    appStore.aiConfig.update((prev) => ({
      ...prev,
      mode,
      baseUrl,
      model,
      status: 'ready',
      statusMessage:
        mode === 'algo-only'
          ? 'ALGO LOCAL (0 MB)'
          : mode === 'webllm'
            ? webllmClient.isReady()
              ? `WEBGPU READY // ${model}`
              : 'WEBGPU // CARGA PENDIENTE'
            : `API READY // ${model.toUpperCase()}`,
    }));
    connOutput.classList.remove('hidden');
    connOutput.textContent = `Configuración aplicada (${mode}${hasSessionApiKey() ? ', clave en RAM activa' : ''}).`;
  });

  dialog.querySelector('[data-test-conn]')!.addEventListener('click', async () => {
    const baseUrl = baseUrlInput.value.trim();
    connOutput.classList.remove('hidden');
    if (selectedMode === 'webllm') {
      connOutput.textContent = webllmClient.state.value.message;
      return;
    }
    if (!baseUrl) {
      connOutput.textContent = 'Modo algorítmico local activo (0 MB, no requiere servidor).';
      return;
    }
    connOutput.textContent = `Consultando ${baseUrl}/models ...`;
    try {
      const models = await listOpenAiModels(baseUrl);
      datalist.replaceChildren();
      for (const m of models) {
        const opt = document.createElement('option');
        opt.value = m;
        datalist.appendChild(opt);
      }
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

  // WebLLM UI wiring
  webllmClient.state.subscribe((st) => {
    webllmStatus.textContent = st.message;
    webllmProgress.classList.toggle('hidden', st.status !== 'loading');
    if (st.status === 'loading') {
      if (st.progress > 0) {
        webllmProgress.value = Math.round(st.progress * 100);
      } else {
        webllmProgress.removeAttribute('value');
      }
    }
    webllmLoadBtn.disabled = st.status === 'loading' || !st.webGpuAvailable;
  }, true);

  webllmLoadBtn.addEventListener('click', () => {
    const modelId = webllmSelect.value;
    void webllmClient
      .loadModel(modelId)
      .then(() => {
        selectedMode = 'webllm';
        modelInput.value = modelId;
        appStore.aiConfig.update((prev) => ({
          ...prev,
          mode: 'webllm',
          model: modelId,
          status: 'ready',
          statusMessage: `WEBGPU READY // ${modelId.split('-')[0].toUpperCase()}`,
        }));
      })
      .catch(() => {
        // Error surfaced in webllmStatus
      });
  });

  webllmUnloadBtn.addEventListener('click', () => {
    void webllmClient.unload();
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
