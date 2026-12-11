import './styles/app.css';
import './styles/layout.css';

import { appStore } from './state/appStore.ts';
import { controlBus, type KnobId } from './state/controlBus.ts';
import { strudelEngine } from './audio/strudelEngine.ts';
import { ensureSoundfontsRegistered } from './audio/soundfontsBridge.ts';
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
import { projectManager } from './storage/projectManager.ts';
import { pluginRegistry } from './plugins/pluginRegistry.ts';
import { workspaceManager } from './workspace/workspaceManager.ts';
import { masterRecorder } from './audio/masterRecorder.ts';
import { midiEngine } from './midi/midiEngine.ts';
import { midiTargetRegistry } from './midi/targetRegistry.ts';
import { generateAlgorithmicBlock } from './ai/algoMutator.ts';
import { diagnoseConnectionError, generateValidatedBlock } from './ai/openaiClient.ts';
import { webllmClient } from './ai/webllmClient.ts';
import type { AiAction, AiGenerationContext } from './ai/types.ts';
import { mountTransportBar } from './ui/transportBar.ts';
import { mountSettingsDialog } from './ui/settingsDialog.ts';
import { mountStudioLibraryDialog } from './ui/studioLibraryDialog.ts';
import { mountAiPromptBar } from './ui/aiPromptBar.ts';
import { mountMidiDialog } from './ui/midiDialog.ts';
import { mountProjectRecorderDialog } from './ui/projectRecorderDialog.ts';

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  ensureSoundfontsRegistered();
  void ensureCoreOfflineSamplePack().then(() => sampleBankManager.refresh());
  void pluginRegistry.restoreFromDexie();
  void workspaceManager.checkSavedHandleOnBoot();
  void midiEngine.initCatalog();
  void projectManager.refresh();
  appStore.stems.set(parseStems(appStore.code.value));

  root.innerHTML = `
    <!-- ZONE 1: TRANSPORT & TELEMETRY -->
    <header data-transport-host></header>

    <!-- ZONE 2: VIRTUAL TFT CARTRIDGE HOST (Oscilloscope, FFT Peak, Clickable 16-Step, 4-Op FM) -->
    <section data-tft-host></section>

    <!-- ZONE 3: TACTILE CONTROL RACK (8 SVG Encoders + Contextual Tabs + 4 Faders + Performance Pads) -->
    <section data-rack-host></section>

    <!-- ZONE 4: CODEMIRROR 6 STEM-AWARE CONSOLE + AI PROMPT BAR & A/B COMPARATOR -->
    <section class="zone-console hw-panel rounded-lg p-2.5 flex flex-col gap-2 min-h-0">
      <div data-console-host class="flex-1 min-h-0 flex flex-col gap-2"></div>
      <div data-prompt-host></div>
    </section>

    <!-- VERTICAL-ONLY QUICK NAV BAR -->
    <nav class="zone-vnav hw-panel border-t border-chassis-700 grid-cols-5 text-center font-mono text-[11px]">
      <button type="button" data-jump=".zone-tft" class="py-2.5 text-cyan-300 border-r border-chassis-700">SYNTH</button>
      <button type="button" data-jump=".zone-console" class="py-2.5 text-slate-300 border-r border-chassis-700">CODE</button>
      <button type="button" data-jump="[data-ai-prompt]" class="py-2.5 text-slate-300 border-r border-chassis-700">AI</button>
      <button type="button" data-jump=".zone-rack" class="py-2.5 text-slate-300 border-r border-chassis-700">MIXER</button>
      <button type="button" data-open-midi-nav class="py-2.5 text-amber-300">MIDI</button>
    </nav>

    <!-- FLOATING MIDI MAP LEARN OVERLAY BANNER -->
    <div
      data-midi-map-overlay
      class="hidden fixed inset-x-4 top-3 z-50 hw-panel border-amber-400/80 rounded-lg px-4 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs shadow-2xl"
    >
      <div class="flex items-center gap-2 min-w-0">
        <span class="px-2 py-0.5 rounded bg-amber-500/25 border border-amber-400 text-amber-200 font-bold">MIDI MAP</span>
        <span data-midi-overlay-msg class="text-slate-200 truncate">
          Selecciona un control rápido para asignar por MIDI Learn y mueve tu controlador...
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
        <button type="button" data-quick-learn="knob.k1" class="hw-btn px-2 py-1 rounded text-cyan-200">K1</button>
        <button type="button" data-quick-learn="knob.k5" class="hw-btn px-2 py-1 rounded text-amber-200">K5 CUTOFF</button>
        <button type="button" data-quick-learn="stem.1.gain" class="hw-btn px-2 py-1 rounded text-cyan-200">FADER 1</button>
        <button type="button" data-quick-learn="fx.roll-16" class="hw-btn px-2 py-1 rounded text-indigo-200">ROLL 1/16</button>
        <button type="button" data-quick-learn="ai.mutate" class="hw-btn px-2 py-1 rounded text-emerald-200">AI MUTATE</button>
        <button type="button" data-close-midi-overlay class="hw-btn px-2.5 py-1 rounded text-rose-300 font-bold">SALIR</button>
      </div>
    </div>
  `;

  const settingsDialog = mountSettingsDialog(document.body);
  const transportHost = root.querySelector<HTMLElement>('[data-transport-host]')!;
  const tftHostEl = root.querySelector<HTMLElement>('[data-tft-host]')!;
  const rackHost = root.querySelector<HTMLElement>('[data-rack-host]')!;
  const consoleHost = root.querySelector<HTMLElement>('[data-console-host]')!;
  const promptHost = root.querySelector<HTMLElement>('[data-prompt-host]')!;

  const getActiveStem = () => {
    const stems = appStore.stems.value;
    return stems.find((s) => s.id === appStore.activeStemId.value) ?? stems[0] ?? null;
  };

  let codeConsole: ReturnType<typeof mountCodeConsole>;
  let tftHost: ReturnType<typeof mountTftHost>;
  let activeAiAbort: AbortController | null = null;

  const promptBar = mountAiPromptBar(promptHost, {
    onAction: (action) => void runAiAction(action),
    onCancel: () => {
      activeAiAbort?.abort();
      activeAiAbort = null;
      appStore.aiConfig.update((prev) => ({
        ...prev,
        status: 'ready',
        statusMessage: prev.mode === 'algo-only' ? 'ALGO LOCAL (0 MB)' : `API READY // ${prev.model.toUpperCase()}`,
      }));
      promptBar.setNote('Generación IA cancelada por el usuario.');
    },
    onApplyComparisonCode: (code, focusLabel) => {
      codeConsole.setCode(code, focusLabel);
      if (focusLabel) appStore.activeStemId.set(focusLabel);
      if (appStore.transport.value === 'playing') {
        void strudelEngine.evaluate(code, true);
      }
    },
  });

  const evaluateCode = async (code: string): Promise<boolean> => {
    const ok = await strudelEngine.evaluate(code, true);
    if (ok) {
      promptBar.setNote(`Evaluado sin errores (${appStore.stems.value.length} stems aislados en orbits independientes).`);
    }
    return ok;
  };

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
      promptBar.setNote(`Preset "${preset.name}" cargado desde workspace.`);
      if (appStore.transport.value === 'playing') {
        void strudelEngine.evaluate(preset.code, true);
      }
    },
    onSelectVisualCartridge: (cartridgeId) => {
      tftHost.selectCartridge(cartridgeId);
      promptBar.setNote(`Cartucho visual "${cartridgeId}" activado en pantalla TFT.`);
    },
    onStatusNotice: (message) => {
      promptBar.setNote(message);
    },
  });

  const midiOverlayEl = root.querySelector<HTMLElement>('[data-midi-map-overlay]')!;
  const midiOverlayMsgEl = root.querySelector<HTMLElement>('[data-midi-overlay-msg]')!;

  const toggleMidiOverlay = (enabled: boolean) => {
    midiOverlayEl.classList.toggle('hidden', !enabled);
    if (!enabled) {
      midiEngine.cancelLearn();
    }
  };

  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-quick-learn]')) {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.quickLearn!;
      midiEngine.startLearn(targetId);
      midiOverlayMsgEl.textContent = `Esperando entrada MIDI para asignar → ${targetId}...`;
    });
  }
  root.querySelector('[data-close-midi-overlay]')?.addEventListener('click', () => {
    toggleMidiOverlay(false);
  });

  midiEngine.state.subscribe((st) => {
    if (!midiOverlayEl.classList.contains('hidden')) {
      midiOverlayMsgEl.textContent = st.statusMessage;
    }
  });

  const midiDialog = mountMidiDialog(document.body, {
    onToggleMapOverlay: (enabled) => toggleMidiOverlay(enabled),
    onStatusNotice: (message) => promptBar.setNote(message),
  });

  const projectRecorderDialog = mountProjectRecorderDialog(document.body, {
    getCode: () => codeConsole.getCode(),
    onLoadProject: (proj) => {
      strudelEngine.setBpm(proj.bpm);
      appStore.key.set(proj.key);
      appStore.swing.set(proj.swing);
      projectManager.applyProjectKnobs(proj);
      codeConsole.setCode(proj.code);
      promptBar.setNote(`Proyecto "${proj.name}" restaurado desde Dexie.`);
      if (appStore.transport.value === 'playing') {
        void strudelEngine.evaluate(proj.code, true);
      }
    },
    onStatusNotice: (message) => promptBar.setNote(message),
  });

  const transportBar = mountTransportBar(transportHost, {
    onPlay: () => void evaluateCode(codeConsole.getCode()),
    onStop: () => strudelEngine.stop(),
    onPause: () => strudelEngine.pause(),
    onOpenLibrary: (tab) => studioLibrary.open(tab),
    onOpenMidi: () => midiDialog.open(),
    onOpenProjectsRec: () => projectRecorderDialog.open(),
    onToggleRec: () => {
      if (masterRecorder.state.value.recording) {
        void masterRecorder.stop().then((rec) => {
          if (rec) {
            promptBar.setNote(`Grabación Master lista: ${rec.filename}.`);
            projectRecorderDialog.open();
          }
        });
      } else {
        void masterRecorder.start().then(() => {
          promptBar.setNote('Grabando salida Master en .WAV (16-bit PCM)...');
        });
      }
    },
    onWorkspaceBadgeClick: () => {
      if (workspaceManager.state.value.mode === 'needs-permission') {
        void workspaceManager.reconnectSavedFolder().then((ok) => {
          if (ok) {
            promptBar.setNote(workspaceManager.state.value.message);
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
      promptBar.getPrompt() ||
      (action === 'mutate'
        ? `Evoluciona ${targetStemId ?? 'la pista activa'} con más groove`
        : 'Crea un patrón electrónico energético');
    const cfg = appStore.aiConfig.value;
    const beforeCode = codeConsole.getCode();

    const ctx: AiGenerationContext = {
      action,
      prompt,
      bpm: appStore.bpm.value,
      key: appStore.key.value,
      swing: appStore.swing.value,
      existingCode: beforeCode,
      activeStemId: targetStemId,
      availableBanks: strudelEngine.getRegisteredBankNames(),
      bankDetails: strudelEngine.getRegisteredBankDetails(),
      customSynths: strudelEngine.getRegisteredCustomSynths(),
    };

    activeAiAbort?.abort();
    const controller = new AbortController();
    activeAiAbort = controller;

    appStore.aiConfig.update((prev) => ({
      ...prev,
      status: 'generating',
      statusMessage: `GENERATING (${action.toUpperCase()})...`,
    }));

    try {
      let result;
      let usedFallback = false;
      if (cfg.mode === 'algo-only') {
        result = generateAlgorithmicBlock(ctx);
      } else if (cfg.mode === 'webllm') {
        try {
          result = await webllmClient.generateValidatedBlock(
            ctx,
            () => strudelEngine.ensureScopeReady(),
            cfg.temperature,
          );
        } catch (err) {
          result = generateAlgorithmicBlock(ctx);
          usedFallback = true;
          promptBar.setNote(
            `Fallback local usado (${result.explanation}) — WebLLM: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      } else if (!cfg.baseUrl.trim()) {
        result = generateAlgorithmicBlock(ctx);
      } else {
        try {
          result = await generateValidatedBlock(
            ctx,
            {
              baseUrl: cfg.baseUrl,
              model: cfg.model,
              temperature: cfg.temperature,
              signal: controller.signal,
            },
            () => strudelEngine.ensureScopeReady(),
          );
        } catch (err) {
          if (controller.signal.aborted) return;
          const diag = diagnoseConnectionError(cfg.baseUrl, err);
          result = generateAlgorithmicBlock(ctx);
          usedFallback = true;
          promptBar.setNote(`Fallback local usado (${result.explanation}) — Endpoint: ${diag.split('\n')[0]}`);
        }
      }

      if (controller.signal.aborted) return;

      const nextCode = applyBlockToCode(beforeCode, result.code, result.label, result.action);
      codeConsole.setCode(nextCode, result.label);
      appStore.activeStemId.set(result.label);

      promptBar.presentComparison({
        label: result.label,
        codeA: beforeCode,
        codeB: nextCode,
        provider: result.provider,
        repaired: result.repaired,
      });

      await strudelEngine.evaluate(nextCode, appStore.transport.value === 'playing');

      if (result.provider === 'openai-compat' || result.provider === 'webllm') {
        promptBar.setNote(`${result.explanation}${result.repaired ? ' (auto-reparado AST)' : ''}`);
      } else if (!usedFallback) {
        promptBar.setNote(result.explanation);
      }

      appStore.aiConfig.update((prev) => ({
        ...prev,
        status: 'ready',
        statusMessage: usedFallback
          ? 'FALLBACK // ALGO LOCAL'
          : prev.mode === 'algo-only'
            ? 'ALGO LOCAL (0 MB)'
            : prev.mode === 'webllm'
              ? `WEBGPU READY // ${prev.model.split('-')[0].toUpperCase()}`
              : `API READY // ${prev.model.toUpperCase()}`,
      }));
    } catch (err) {
      if (controller.signal.aborted) return;
      appStore.evalError.set(err instanceof Error ? err.message : String(err));
      appStore.aiConfig.update((prev) => ({
        ...prev,
        status: 'error',
        statusMessage: 'AI ERROR',
      }));
    } finally {
      if (activeAiAbort === controller) {
        activeAiAbort = null;
      }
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
      promptBar.setNote(`Paso ${stepIndex + 1}/16 ${nextMask[stepIndex] ? 'activado' : 'silenciado'} en ${stem.id}.`);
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
      promptBar.setNote(`Algoritmo FM aplicado a ${stem.id}: ${cachedFmSnapshot.algorithmLabel}`);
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
    promptBar.setNote(msg);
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

  // Bind Web MIDI Target Registry host actions (Transport, BPM Tap, AI triggers)
  const midiTapTimes: number[] = [];
  midiTargetRegistry.bindHostActions({
    onPlay: () => void evaluateCode(codeConsole.getCode()),
    onStop: () => strudelEngine.stop(),
    onPause: () => strudelEngine.pause(),
    onTapTempo: () => {
      const now = performance.now();
      if (midiTapTimes.length && now - midiTapTimes[midiTapTimes.length - 1] > 2000) {
        midiTapTimes.length = 0;
      }
      midiTapTimes.push(now);
      if (midiTapTimes.length > 4) midiTapTimes.shift();
      if (midiTapTimes.length >= 2) {
        const avg = (midiTapTimes[midiTapTimes.length - 1] - midiTapTimes[0]) / (midiTapTimes.length - 1);
        strudelEngine.setBpm(Math.round(60000 / avg));
      }
    },
    onSetBpm: (bpm) => strudelEngine.setBpm(bpm),
    onAiMutate: () => void runAiAction('mutate'),
    onAiGenerate: () => void runAiAction('generate'),
  });

  // Periodic debounced autosave draft into Dexie
  let autosaveTimer: number | undefined;
  appStore.code.subscribe((code) => {
    window.clearTimeout(autosaveTimer);
    autosaveTimer = window.setTimeout(() => {
      void projectManager.saveAutosave(code);
    }, 1500);
  });

  root.querySelector('[data-open-midi-nav]')?.addEventListener('click', () => midiDialog.open());
  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-jump]')) {
    btn.addEventListener('click', () => {
      const target = document.querySelector(btn.dataset.jump!);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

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
