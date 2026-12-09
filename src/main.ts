import './styles/app.css';
import './styles/layout.css';

import { appStore } from './state/appStore.ts';
import { controlBus, type KnobId } from './state/controlBus.ts';
import { strudelEngine } from './audio/strudelEngine.ts';
import { orbitMixer } from './audio/orbitMixer.ts';
import { inspectStemBindings, parseStems } from './editor/stemParser.ts';
import {
  applyBlockToCode,
  upsertStemKnobBinding,
  upsertStemStruct16,
} from './editor/codePatcher.ts';
import { mountCodeConsole } from './editor/codeConsole.ts';
import { mountRackController } from './rack/rackController.ts';
import { mountTftHost } from './tft/tftHost.ts';
import {
  applyFmAlgorithmPreset,
  extractStemFmSnapshot,
  FM_ALGORITHM_ORDER,
  getFmOperatorMethodName,
} from './tft/fmState.ts';
import { ensureCoreOfflineSamplePack } from './storage/audioBufferCache.ts';
import { sampleBankManager } from './storage/sampleBankManager.ts';
import { pluginRegistry } from './plugins/pluginRegistry.ts';
import { workspaceManager } from './workspace/workspaceManager.ts';
import { generateAlgorithmicBlock } from './ai/algoMutator.ts';
import { diagnoseConnectionError, generateValidatedBlock } from './ai/openaiClient.ts';
import type { AiAction, AiGenerationContext } from './ai/types.ts';
import { mountTransportBar } from './ui/transportBar.ts';
import { mountSettingsDialog } from './ui/settingsDialog.ts';
import { mountStudioLibraryDialog } from './ui/studioLibraryDialog.ts';

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  void ensureCoreOfflineSamplePack().then(() => sampleBankManager.refresh());
  void pluginRegistry.restoreFromDexie();
  void workspaceManager.checkSavedHandleOnBoot();
  appStore.stems.set(parseStems(appStore.code.value));

  root.innerHTML = `
    <!-- ZONE 1: TRANSPORT & TELEMETRY -->
    <header data-transport-host></header>

    <!-- ZONE 2: VIRTUAL TFT CARTRIDGE HOST (Oscilloscope, FFT Peak, Clickable 16-Step, 4-Op FM) -->
    <section data-tft-host></section>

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
        Tip: Haz clic en los 16 pasos LED o arrastra los mini-dials OP1–OP4 en la pantalla TFT para editar el ritmo y FM en vivo.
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
  const tftHostEl = root.querySelector<HTMLElement>('[data-tft-host]')!;
  const rackHost = root.querySelector<HTMLElement>('[data-rack-host]')!;
  const consoleHost = root.querySelector<HTMLElement>('[data-console-host]')!;
  const aiPromptInput = root.querySelector<HTMLInputElement>('[data-ai-prompt]')!;
  const aiNoteEl = root.querySelector<HTMLElement>('[data-ai-note]')!;

  const getActiveStem = () => {
    const stems = appStore.stems.value;
    return stems.find((s) => s.id === appStore.activeStemId.value) ?? stems[0] ?? null;
  };

  const evaluateCode = async (code: string): Promise<boolean> => {
    const ok = await strudelEngine.evaluate(code, true);
    if (ok) {
      aiNoteEl.textContent = `Evaluado sin errores (${appStore.stems.value.length} stems aislados en orbits independientes).`;
    }
    return ok;
  };

  let codeConsole: ReturnType<typeof mountCodeConsole>;
  let tftHost: ReturnType<typeof mountTftHost>;

  const studioLibrary = mountStudioLibraryDialog(document.body, {
    getCode: () => codeConsole.getCode(),
    onInsertSnippet: (snippetCode, label) => {
      const nextCode = applyBlockToCode(codeConsole.getCode(), snippetCode, label, 'append');
      codeConsole.setCode(nextCode, label);
      appStore.activeStemId.set(label);
      if (appStore.transport.value === 'playing') {
        void strudelEngine.evaluate(nextCode, true);
      }
    },
    onLoadPreset: (preset) => {
      if (preset.bpm) strudelEngine.setBpm(preset.bpm);
      if (preset.key) appStore.key.set(preset.key);
      if (typeof preset.swing === 'number') appStore.swing.set(preset.swing);
      codeConsole.setCode(preset.code);
      aiNoteEl.textContent = `Preset "${preset.name}" cargado desde workspace.`;
      if (appStore.transport.value === 'playing') {
        void strudelEngine.evaluate(preset.code, true);
      }
    },
    onSelectVisualCartridge: (cartridgeId) => {
      tftHost.selectCartridge(cartridgeId);
      aiNoteEl.textContent = `Cartucho visual "${cartridgeId}" activado en pantalla TFT.`;
    },
    onStatusNotice: (message) => {
      aiNoteEl.textContent = message;
    },
  });

  const transportBar = mountTransportBar(transportHost, {
    onPlay: () => void evaluateCode(codeConsole.getCode()),
    onStop: () => strudelEngine.stop(),
    onPause: () => strudelEngine.pause(),
    onOpenLibrary: (tab) => studioLibrary.open(tab),
    onWorkspaceBadgeClick: () => {
      if (workspaceManager.state.value.mode === 'needs-permission') {
        void workspaceManager.reconnectSavedFolder().then((ok) => {
          if (ok) {
            aiNoteEl.textContent = workspaceManager.state.value.message;
          } else {
            studioLibrary.open('workspace');
          }
        });
      } else {
        studioLibrary.open('workspace');
      }
    },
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

  // --- Cached Reactive TFT Step Mask & FM Snapshot (Zero AST allocations in 60fps loop!) ---
  let activeStepMask16: Uint8Array = new Uint8Array(16);
  let stepMaskReqId = 0;
  let stepMaskTimer: number | undefined;

  let cachedFmSnapshot = extractStemFmSnapshot(appStore.code.value, appStore.activeStemId.value);

  const refreshCachedFmSnapshot = () => {
    const stem = getActiveStem();
    cachedFmSnapshot = extractStemFmSnapshot(codeConsole.getCode(), stem?.id ?? null);
  };

  const scheduleStepMaskRefresh = () => {
    window.clearTimeout(stepMaskTimer);
    stepMaskTimer = window.setTimeout(async () => {
      const stem = getActiveStem();
      const code = codeConsole.getCode();
      const parsed = stem ? parseStems(code).find((s) => s.id === stem.id) : undefined;
      if (!parsed) {
        activeStepMask16 = new Uint8Array(16);
        return;
      }
      const reqId = ++stepMaskReqId;
      const blockText = code.slice(parsed.stmtStart, parsed.stmtEnd);
      const mask = await strudelEngine.computeStemStepMask16(blockText);
      if (reqId === stepMaskReqId) {
        activeStepMask16 = mask;
      }
    }, 65);
  };

  // --- Track FM mini-dial drag state on TFT ---
  let fmDialGesture: {
    method: string;
    knobKey: string;
    macroId?: KnobId;
    isBoundToKnob: boolean;
    injected: boolean;
  } | null = null;

  // --- Mount TFT Visual Cartridge Host (Zone 2) ---
  tftHost = mountTftHost(tftHostEl, {
    onToggleStep: (stepIndex) => {
      const stem = getActiveStem();
      if (!stem || stepIndex < 0 || stepIndex >= 16) return;

      const nextMask = new Uint8Array(activeStepMask16);
      nextMask[stepIndex] = nextMask[stepIndex] ? 0 : 1;
      activeStepMask16 = nextMask;

      const nextCode = upsertStemStruct16(codeConsole.getCode(), stem.id, nextMask);
      codeConsole.setCode(nextCode, undefined, true);
      if (appStore.transport.value === 'playing') {
        void strudelEngine.evaluate(nextCode, true);
      }
      aiNoteEl.textContent = `Paso ${stepIndex + 1}/16 ${nextMask[stepIndex] ? 'activado' : 'silenciado'} en ${stem.id}.`;
    },

    onCycleFmAlgorithm: () => {
      const stem = getActiveStem();
      if (!stem) return;
      const idx = FM_ALGORITHM_ORDER.indexOf(cachedFmSnapshot.algorithmId);
      const nextAlgo = FM_ALGORITHM_ORDER[(idx + 1) % FM_ALGORITHM_ORDER.length];
      const nextCode = applyFmAlgorithmPreset(codeConsole.getCode(), stem.id, nextAlgo);
      codeConsole.setCode(nextCode, undefined, true);
      refreshCachedFmSnapshot();
      if (appStore.transport.value === 'playing') {
        void strudelEngine.evaluate(nextCode, true);
      }
      aiNoteEl.textContent = `Algoritmo FM aplicado a ${stem.id}: ${cachedFmSnapshot.algorithmLabel}`;
    },

    onAdjustFmOperator: (opId, param, value, phase) => {
      const stem = getActiveStem();
      if (!stem) return;

      if (phase === 'start') {
        const method = getFmOperatorMethodName(cachedFmSnapshot.algorithmId, opId, param);
        const knobKey = `${stem.id.replace(/^\$/, '')}.${method}`;
        const binding = inspectStemBindings(codeConsole.getCode(), stem.id).get(method);
        fmDialGesture = {
          method,
          knobKey,
          macroId: binding?.kind === 'macro' ? binding.macroId : undefined,
          isBoundToKnob: binding?.kind === 'knob',
          injected: false,
        };
        return;
      }

      if (!fmDialGesture) return;

      if (phase === 'change') {
        if (fmDialGesture.macroId) {
          controlBus.setScaled(fmDialGesture.macroId, value);
          return;
        }
        controlBus.setScaled(fmDialGesture.knobKey, value);
        if (!fmDialGesture.isBoundToKnob && !fmDialGesture.injected) {
          fmDialGesture.injected = true;
          const res = upsertStemKnobBinding(
            codeConsole.getCode(),
            stem.id,
            fmDialGesture.method,
            fmDialGesture.knobKey,
            value,
          );
          if (res.injectedNewBinding) {
            fmDialGesture.isBoundToKnob = true;
            codeConsole.setCode(res.code, undefined, true);
            if (appStore.transport.value === 'playing') {
              void strudelEngine.evaluate(res.code, true);
            }
          }
        }
        refreshCachedFmSnapshot();
        return;
      }

      if (phase === 'end') {
        if (!fmDialGesture.macroId && fmDialGesture.isBoundToKnob) {
          const current = codeConsole.getCode();
          const res = upsertStemKnobBinding(
            current,
            stem.id,
            fmDialGesture.method,
            fmDialGesture.knobKey,
            value,
          );
          if (res.code !== current) {
            codeConsole.setCode(res.code, undefined, true);
          }
        }
        fmDialGesture = null;
        refreshCachedFmSnapshot();
      }
    },
  });

  pluginRegistry.attachTftHost(tftHost);
  pluginRegistry.setFaultNoticeHandler((msg) => {
    aiNoteEl.textContent = msg;
  });

  // --- Mount Bidirectional Tactile Control Rack (Zone 3) ---
  const rack = mountRackController(rackHost, {
    getCode: () => codeConsole.getCode(),
    setCode: (nextCode, focusStemId, preserveCursor) =>
      codeConsole.setCode(nextCode, focusStemId, preserveCursor),
    onHotSwap: (code) => strudelEngine.evaluate(code, true),
    onFocusStem: (stem) => appStore.activeStemId.set(stem.id),
  });

  // Keep TFT step mask & FM snapshot synced whenever code, focused stem, or ControlBus changes
  appStore.code.subscribe(() => {
    refreshCachedFmSnapshot();
    scheduleStepMaskRefresh();
  }, true);

  appStore.activeStemId.subscribe(() => {
    refreshCachedFmSnapshot();
    scheduleStepMaskRefresh();
  });

  controlBus.subscribe(() => {
    refreshCachedFmSnapshot();
  });

  root.querySelector('[data-open-settings]')?.addEventListener('click', () => settingsDialog.showModal());
  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-jump]')) {
    btn.addEventListener('click', () => {
      const target = document.querySelector(btn.dataset.jump!);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-ai-action]')) {
    btn.addEventListener('click', () => void runAiAction(btn.dataset.aiAction as AiAction));
  }

  aiPromptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void runAiAction('generate');
    }
  });

  // --- Shared 60 FPS Hardware Loop (Zero AST or heap allocations per frame) ---
  let prevFrameTime = performance.now();

  const drawFrame = (now: number) => {
    requestAnimationFrame(drawFrame);

    const dt = Math.min(0.1, Math.max(0.001, (now - prevFrameTime) / 1000));
    prevFrameTime = now;

    const cycle = strudelEngine.getCycle();
    const master = orbitMixer.readMasterAnalysis();
    transportBar.updateFrame(cycle, master.peak);

    const activeStem = getActiveStem();
    const stemAnalysis =
      tftHost.scopeSource === 'stem' && activeStem
        ? orbitMixer.readOrbitAnalysis(activeStem.orbit)
        : null;

    tftHost.renderFrame({
      time: now / 1000,
      dt,
      cycle,
      masterTimeDomain: master.timeDomain,
      masterFrequency: master.frequency,
      masterPeak: master.peak,
      stemTimeDomain: stemAnalysis ? stemAnalysis.timeDomain : master.timeDomain,
      stemFrequency: stemAnalysis ? stemAnalysis.frequency : master.frequency,
      stemRmsByOrbit: (orbit) => orbitMixer.readOrbitRms(orbit),
      stepMask16: activeStepMask16,
      fmAlgorithmId: cachedFmSnapshot.algorithmId,
      fmAlgorithmLabel: cachedFmSnapshot.algorithmLabel,
      fmOperators: cachedFmSnapshot.operators,
      fmEdges: cachedFmSnapshot.edges,
    });

    rack.updateVuMeters();
    codeConsole.updateVuMeters();
  };

  requestAnimationFrame(drawFrame);
}

bootstrap();
