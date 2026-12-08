import './styles/app.css';
import './styles/layout.css';

import { appStore } from './state/appStore.ts';
import { strudelEngine } from './audio/strudelEngine.ts';
import { orbitMixer } from './audio/orbitMixer.ts';
import { parseStems } from './editor/stemParser.ts';
import { applyBlockToCode } from './editor/codePatcher.ts';
import { mountCodeConsole } from './editor/codeConsole.ts';
import { mountRackController } from './rack/rackController.ts';
import { ensureCoreOfflineSamplePack } from './storage/audioBufferCache.ts';
import { generateAlgorithmicBlock } from './ai/algoMutator.ts';
import { diagnoseConnectionError, generateValidatedBlock } from './ai/openaiClient.ts';
import type { AiAction, AiGenerationContext } from './ai/types.ts';
import { mountTransportBar } from './ui/transportBar.ts';
import { mountSettingsDialog } from './ui/settingsDialog.ts';

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  void ensureCoreOfflineSamplePack();
  appStore.stems.set(parseStems(appStore.code.value));

  root.innerHTML = `
    <!-- ZONE 1: TRANSPORT & TELEMETRY -->
    <header data-transport-host></header>

    <!-- ZONE 2: VIRTUAL TFT DISPLAY -->
    <section class="zone-tft hw-panel hw-screws rounded-lg p-2.5 flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-slate-400 px-3 min-w-0">
        <span class="truncate min-w-0">TFT // <strong class="text-cyan-300">builtin:tft-groovebox</strong></span>
        <span data-active-stem-badge class="text-amber-300 shrink-0">FOCUS: $BASS</span>
      </div>
      <div class="hw-bezel rounded-md p-2 flex-1 min-h-0 min-w-0 flex flex-col gap-2">
        <canvas data-tft-canvas class="w-full max-w-full flex-1 min-h-[7rem] rounded"></canvas>
        <div data-step-strip class="grid grid-cols-16 gap-1"></div>
      </div>
    </section>

    <!-- ZONE 3: TACTILE CONTROL RACK (8 SVG Encoders + Contextual Tabs + 4 Faders + Performance Pads) -->
    <section data-rack-host></section>

    <!-- ZONE 4: CODEMIRROR 6 STEM-AWARE CONSOLE + AI PROMPT BAR -->
    <section class="zone-console hw-panel rounded-lg p-2.5 flex flex-col gap-2 min-h-0">
      <div data-console-host class="flex-1 min-h-0 flex flex-col gap-2"></div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div class="hw-bezel flex-1 rounded flex items-center gap-2 px-2.5 py-1.5 border-cyan-500/30">
          <span class="font-mono text-cyan-400 text-xs select-none">&gt;&gt;&gt;</span>
          <input
            id="ai-prompt-input"
            name="ai-prompt"
            data-ai-prompt
            type="text"
            class="bg-transparent flex-1 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
            placeholder="Prompt: Añade un bajo ácido en F:minor con acid303 y delay rítmico..."
          />
        </div>
        <div class="flex items-center gap-1.5 font-mono text-[11px]">
          <button type="button" data-ai-action="generate" class="hw-btn px-3 py-1.5 rounded bg-cyan-500/20 border-cyan-400/60 text-cyan-200 font-bold">
            GENERATE BLOCK
          </button>
          <button type="button" data-ai-action="mutate" class="hw-btn px-3 py-1.5 rounded text-amber-300">MUTATE</button>
          <button type="button" data-ai-action="append" class="hw-btn px-3 py-1.5 rounded text-slate-200">APPEND</button>
        </div>
      </div>
      <div data-ai-note class="font-mono text-[11px] text-slate-400 truncate">
        Tip: Pulsa ▶ o Ctrl+Enter para iniciar audio offline (core909 + acid303). Haz clic en M/S/✦/▾ en el gutter o mueve k1–k8 en vivo.
      </div>
    </section>

    <!-- VERTICAL-ONLY QUICK NAV BAR -->
    <nav class="zone-vnav hw-panel border-t border-chassis-700 grid-cols-5 text-center font-mono text-[11px]">
      <button type="button" data-jump=".zone-tft" class="py-2.5 text-cyan-300 border-r border-chassis-700">SYNTH</button>
      <button type="button" data-jump=".zone-console" class="py-2.5 text-slate-300 border-r border-chassis-700">CODE</button>
      <button type="button" data-jump="[data-ai-prompt]" class="py-2.5 text-slate-300 border-r border-chassis-700">AI</button>
      <button type="button" data-jump=".zone-rack" class="py-2.5 text-slate-300 border-r border-chassis-700">MIXER</button>
      <button type="button" data-open-settings class="py-2.5 text-amber-300">MIDI / AI</button>
    </nav>
  `;

  const settingsDialog = mountSettingsDialog(document.body);
  const transportHost = root.querySelector<HTMLElement>('[data-transport-host]')!;
  const rackHost = root.querySelector<HTMLElement>('[data-rack-host]')!;
  const consoleHost = root.querySelector<HTMLElement>('[data-console-host]')!;
  const activeStemBadge = root.querySelector<HTMLElement>('[data-active-stem-badge]')!;
  const aiPromptInput = root.querySelector<HTMLInputElement>('[data-ai-prompt]')!;
  const aiNoteEl = root.querySelector<HTMLElement>('[data-ai-note]')!;

  const evaluateCode = async (code: string): Promise<boolean> => {
    const ok = await strudelEngine.evaluate(code, true);
    if (ok) {
      aiNoteEl.textContent = `Evaluado sin errores (${appStore.stems.value.length} stems aislados en orbits independientes).`;
    }
    return ok;
  };

  let codeConsole: ReturnType<typeof mountCodeConsole>;

  const transportBar = mountTransportBar(transportHost, {
    onPlay: () => void evaluateCode(codeConsole.getCode()),
    onStop: () => strudelEngine.stop(),
    onPause: () => strudelEngine.pause(),
    onOpenSettings: () => settingsDialog.showModal(),
  });

  const runAiAction = async (action: AiAction, targetStemOverride?: string) => {
    const targetStemId = targetStemOverride ?? appStore.activeStemId.value;
    const prompt =
      aiPromptInput.value.trim() ||
      (action === 'mutate'
        ? `Evoluciona ${targetStemId ?? 'la pista activa'} con más groove`
        : 'Crea un patrón electrónico energético');
    const cfg = appStore.aiConfig.value;

    const ctx: AiGenerationContext = {
      action,
      prompt,
      bpm: appStore.bpm.value,
      key: appStore.key.value,
      swing: appStore.swing.value,
      existingCode: codeConsole.getCode(),
      activeStemId: targetStemId,
      availableBanks: strudelEngine.getRegisteredBankNames(),
      customSynths: strudelEngine.getRegisteredCustomSynths(),
    };

    appStore.aiConfig.update((prev) => ({
      ...prev,
      status: 'generating',
      statusMessage: `GENERATING (${action.toUpperCase()})...`,
    }));

    try {
      let result;
      let usedFallback = false;
      if (cfg.mode === 'algo-only' || !cfg.baseUrl.trim()) {
        result = generateAlgorithmicBlock(ctx);
      } else {
        try {
          result = await generateValidatedBlock(
            ctx,
            { baseUrl: cfg.baseUrl, model: cfg.model, temperature: cfg.temperature },
            () => strudelEngine.ensureScopeReady(),
          );
        } catch (err) {
          const diag = diagnoseConnectionError(cfg.baseUrl, err);
          result = generateAlgorithmicBlock(ctx);
          usedFallback = true;
          aiNoteEl.textContent = `Fallback local usado (${result.explanation}) — Endpoint: ${diag.split('\n')[0]}`;
        }
      }

      const nextCode = applyBlockToCode(codeConsole.getCode(), result.code, result.label, result.action);
      codeConsole.setCode(nextCode, result.label);
      appStore.activeStemId.set(result.label);

      await strudelEngine.evaluate(nextCode, appStore.transport.value === 'playing');

      if (result.provider === 'openai-compat') {
        aiNoteEl.textContent = `${result.explanation}${result.repaired ? ' (auto-reparado AST)' : ''}`;
      } else if (!usedFallback) {
        aiNoteEl.textContent = result.explanation;
      }

      appStore.aiConfig.update((prev) => ({
        ...prev,
        status: 'ready',
        statusMessage: usedFallback
          ? 'FALLBACK // ALGO LOCAL'
          : prev.mode === 'algo-only'
            ? 'ALGO LOCAL (0 MB)'
            : `API READY // ${prev.model.toUpperCase()}`,
      }));
    } catch (err) {
      appStore.evalError.set(err instanceof Error ? err.message : String(err));
      appStore.aiConfig.update((prev) => ({
        ...prev,
        status: 'error',
        statusMessage: 'AI ERROR',
      }));
    }
  };

  codeConsole = mountCodeConsole(consoleHost, {
    onEvaluate: evaluateCode,
    onStop: () => strudelEngine.stop(),
    onMutateStem: (stemId) => void runAiAction('mutate', stemId),
    onMuteAllToggle: (muted) => {
      orbitMixer.muteAll(muted);
      appStore.stems.update((stems) => stems.map((s) => ({ ...s, muted })));
    },
  });

  root.querySelector('[data-open-settings]')?.addEventListener('click', () => settingsDialog.showModal());
  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-jump]')) {
    btn.addEventListener('click', () => {
      const target = document.querySelector(btn.dataset.jump!);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  appStore.activeStemId.subscribe((id) => {
    activeStemBadge.textContent = `FOCUS: ${(id ?? 'NONE').toUpperCase()}`;
  }, true);

  // --- Build 16-Step LED Strip ---
  const stepStrip = root.querySelector<HTMLElement>('[data-step-strip]')!;
  const stepCells: HTMLElement[] = [];
  for (let i = 0; i < 16; i++) {
    const cell = document.createElement('div');
    cell.className =
      'h-5 rounded-sm bg-chassis-850 border border-chassis-700 font-mono text-[9px] text-slate-500 flex items-center justify-center transition-colors duration-75';
    cell.textContent = String(i + 1);
    stepStrip.appendChild(cell);
    stepCells.push(cell);
  }

  // --- Mount Bidirectional Tactile Control Rack (Zone 3) ---
  const rack = mountRackController(rackHost, {
    getCode: () => codeConsole.getCode(),
    setCode: (nextCode, focusStemId, preserveCursor) =>
      codeConsole.setCode(nextCode, focusStemId, preserveCursor),
    onHotSwap: (code) => strudelEngine.evaluate(code, true),
    onFocusStem: (stem) => appStore.activeStemId.set(stem.id),
  });

  // --- Wire AI Prompt Bar ---
  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-ai-action]')) {
    btn.addEventListener('click', () => void runAiAction(btn.dataset.aiAction as AiAction));
  }

  aiPromptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void runAiAction('generate');
    }
  });

  // --- Shared 60 FPS Canvas & VU Render Loop (Zero allocations per frame) ---
  const canvas = root.querySelector<HTMLCanvasElement>('[data-tft-canvas]')!;
  const ctx2d = canvas.getContext('2d');

  let lastStep = -1;
  const drawFrame = () => {
    requestAnimationFrame(drawFrame);

    const cycle = strudelEngine.getCycle();
    const { timeDomain, frequency, peak } = orbitMixer.readMasterAnalysis();
    transportBar.updateFrame(cycle, peak);

    const step = appStore.transport.value === 'playing' ? Math.floor((cycle % 1) * 16) : -1;
    if (step !== lastStep) {
      if (lastStep >= 0 && stepCells[lastStep]) {
        stepCells[lastStep].className =
          'h-5 rounded-sm bg-chassis-850 border border-chassis-700 font-mono text-[9px] text-slate-500 flex items-center justify-center transition-colors duration-75';
      }
      if (step >= 0 && stepCells[step]) {
        stepCells[step].className =
          'h-5 rounded-sm bg-cyan-400 border border-cyan-200 font-mono text-[9px] font-bold text-slate-950 shadow-[0_0_10px_#22d3ee] flex items-center justify-center transition-colors duration-75';
      }
      lastStep = step;
    }

    rack.updateVuMeters();
    codeConsole.updateVuMeters();

    if (!ctx2d) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx2d.fillStyle = '#06090f';
    ctx2d.fillRect(0, 0, w, h);

    const midX = Math.floor(w * 0.5);

    ctx2d.strokeStyle = 'rgba(56, 67, 87, 0.35)';
    ctx2d.lineWidth = dpr;
    ctx2d.beginPath();
    ctx2d.moveTo(midX, 0);
    ctx2d.lineTo(midX, h);
    ctx2d.moveTo(0, h * 0.5);
    ctx2d.lineTo(midX - 6 * dpr, h * 0.5);
    ctx2d.stroke();

    let trigger = 0;
    for (let i = 1; i < timeDomain.length * 0.5; i++) {
      if (timeDomain[i - 1] <= 0 && timeDomain[i] > 0) {
        trigger = i;
        break;
      }
    }

    ctx2d.strokeStyle = '#22d3ee';
    ctx2d.lineWidth = 1.75 * dpr;
    ctx2d.beginPath();
    const scopeSamples = Math.min(256, timeDomain.length - trigger);
    const scopeW = midX - 8 * dpr;
    for (let i = 0; i < scopeSamples; i++) {
      const x = 4 * dpr + (i / (scopeSamples - 1)) * scopeW;
      const y = h * 0.5 - timeDomain[trigger + i] * (h * 0.42);
      if (i === 0) ctx2d.moveTo(x, y);
      else ctx2d.lineTo(x, y);
    }
    ctx2d.stroke();

    const bars = 24;
    const specX = midX + 8 * dpr;
    const specW = w - specX - 6 * dpr;
    const barGap = 2 * dpr;
    const barW = Math.max(2 * dpr, (specW - barGap * (bars - 1)) / bars);

    for (let b = 0; b < bars; b++) {
      const binIndex = Math.min(
        frequency.length - 1,
        Math.floor(Math.pow(b / bars, 1.8) * (frequency.length * 0.65)),
      );
      const val = frequency[binIndex] / 255;
      const barH = Math.max(2 * dpr, val * (h - 10 * dpr));
      const x = specX + b * (barW + barGap);
      const y = h - 4 * dpr - barH;
      ctx2d.fillStyle = b < 8 ? '#22d3ee' : b < 16 ? '#10b981' : '#f59e0b';
      ctx2d.fillRect(x, y, barW, barH);
    }
  };

  requestAnimationFrame(drawFrame);
}

bootstrap();
