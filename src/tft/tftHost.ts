import { appStore } from '../state/appStore.ts';
import { controlBus } from '../state/controlBus.ts';
import type {
  FmAlgorithmId,
  FmOperatorSnapshot,
  FmRoutingEdge,
  StemFrameSnapshot,
  VisualCartridgePlugin,
  VisualFrameState,
  VisualHostContext,
  VisualPointerEvent,
} from '../plugins/pluginTypes.ts';
import {
  BUILTIN_GROOVEBOX_CARTRIDGE_ID,
  createTftGrooveboxCartridge,
} from '../plugins/builtins/tftGrooveboxCartridge.ts';
import { createSpectrumMatrixCartridge } from '../plugins/builtins/spectrumMatrixCartridge.ts';

export interface FaultGuardEvaluation {
  tripped: boolean;
  nextSlowFrames: number;
  reason?: string;
}

/**
 * Pure circuit-breaker evaluator for visual cartridges:
 * Trips immediately on uncaught errors, or after `maxSlowFrames` consecutive frames exceeding `thresholdMs`.
 */
export function evaluateFaultGuard(
  consecutiveSlowFrames: number,
  frameDurationMs: number,
  threwError: boolean,
  errorMessage?: string,
  thresholdMs = 32,
  maxSlowFrames = 12,
): FaultGuardEvaluation {
  if (threwError) {
    return {
      tripped: true,
      nextSlowFrames: 0,
      reason: `Excepción en cartucho visual: ${errorMessage ?? 'Error desconocido'}`,
    };
  }

  if (frameDurationMs > thresholdMs) {
    const next = consecutiveSlowFrames + 1;
    if (next >= maxSlowFrames) {
      return {
        tripped: true,
        nextSlowFrames: 0,
        reason: `Watchdog activado: cartucho superó ${thresholdMs}ms durante ${next} frames seguidos.`,
      };
    }
    return { tripped: false, nextSlowFrames: next };
  }

  return { tripped: false, nextSlowFrames: 0 };
}

export interface TftHostCallbacks {
  onToggleStep: (stepIndex: number) => void;
  onCycleFmAlgorithm: () => void;
  onAdjustFmOperator: (
    opId: 1 | 2 | 3 | 4,
    param: 'ratio' | 'index',
    value: number,
    phase: 'start' | 'change' | 'end',
  ) => void;
}

export interface TftFrameInputs {
  time: number;
  dt: number;
  cycle: number;
  masterTimeDomain: Float32Array;
  masterFrequency: Uint8Array;
  masterPeak: number;
  stemTimeDomain: Float32Array;
  stemFrequency: Uint8Array;
  stemRmsByOrbit: (orbit: number) => number;
  stepMask16: Uint8Array;
  fmAlgorithmId: FmAlgorithmId;
  fmAlgorithmLabel: string;
  fmOperators: FmOperatorSnapshot[];
  fmEdges: FmRoutingEdge[];
}

export interface TftHostHandle {
  readonly scopeSource: 'master' | 'stem';
  renderFrame(inputs: TftFrameInputs): void;
  registerCartridge(plugin: VisualCartridgePlugin): void;
  unregisterCartridge(id: string): void;
  selectCartridge(id: string): void;
  getActiveCartridgeId(): string;
  destroy(): void;
}

export function mountTftHost(
  container: HTMLElement,
  callbacks: TftHostCallbacks,
): TftHostHandle {
  container.className = 'zone-tft hw-panel hw-screws rounded-lg p-2.5 flex flex-col gap-1.5 min-h-0 min-w-0';

  container.innerHTML = `
    <div class="flex items-center justify-between gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400 px-2.5 min-w-0">
      <div class="flex items-center gap-1.5 min-w-0">
        <label for="tft-cartridge-select" class="text-slate-500 hidden sm:inline shrink-0">TFT:</label>
        <select
          id="tft-cartridge-select"
          name="tft-cartridge"
          data-tft-select
          aria-label="Selector de cartucho visual TFT"
          class="bg-chassis-900 border border-chassis-700 rounded px-1.5 py-0.5 text-[10px] font-bold text-cyan-300 focus:outline-none focus:border-cyan-400 cursor-pointer truncate max-w-[12.5rem]"
        ></select>
        <button
          type="button"
          data-tft-source
          class="hw-btn px-1.5 py-0.5 rounded text-[9px] text-cyan-200 shrink-0"
          title="Alternar fuente de osciloscopio/FFT entre Master y Stem enfocado"
        >SRC: MASTER</button>
        <button
          type="button"
          data-tft-alg
          class="hw-btn px-1.5 py-0.5 rounded text-[9px] text-amber-300 shrink-0"
          title="Cambiar algoritmo FM de 4 operadores en la pista enfocada"
        >FM ALG</button>
      </div>
      <span data-active-stem-badge class="text-amber-300 font-bold shrink-0">FOCUS: $BASS</span>
    </div>

    <div data-tft-screen class="hw-bezel rounded-md flex-1 min-h-0 min-w-0 relative overflow-clip">
      <div
        data-fault-banner
        class="hidden absolute inset-x-2 top-2 z-20 rounded bg-amber-950/90 border border-amber-400/60 px-2.5 py-1 font-mono text-[10px] text-amber-200 flex items-center justify-between gap-2"
      >
        <span data-fault-text class="truncate"></span>
        <button type="button" data-fault-dismiss class="hw-btn px-1.5 py-0.5 rounded text-[9px] text-amber-100 shrink-0">OK</button>
      </div>
    </div>
  `;

  const selectEl = container.querySelector<HTMLSelectElement>('[data-tft-select]')!;
  const sourceBtn = container.querySelector<HTMLButtonElement>('[data-tft-source]')!;
  const algBtn = container.querySelector<HTMLButtonElement>('[data-tft-alg]')!;
  const focusBadgeEl = container.querySelector<HTMLElement>('[data-active-stem-badge]')!;
  const screenEl = container.querySelector<HTMLElement>('[data-tft-screen]')!;
  const faultBannerEl = container.querySelector<HTMLElement>('[data-fault-banner]')!;
  const faultTextEl = container.querySelector<HTMLElement>('[data-fault-text]')!;

  const registry = new Map<string, VisualCartridgePlugin>();
  const defaultCartridge = createTftGrooveboxCartridge();
  const spectrumCartridge = createSpectrumMatrixCartridge();
  registry.set(defaultCartridge.id, defaultCartridge);
  registry.set(spectrumCartridge.id, spectrumCartridge);

  let activeCartridge: VisualCartridgePlugin = defaultCartridge;
  let canvasEl: HTMLCanvasElement | null = null;
  let currentRendererType: 'canvas2d' | 'webgl2' | null = null;
  let scopeSource: 'master' | 'stem' = 'master';
  let slowFrameCount = 0;

  // Pre-allocated frame state & stem snapshot pool (zero per-frame object churn)
  const stemSnapshots: StemFrameSnapshot[] = [];
  const frameState: VisualFrameState = {
    time: 0,
    dt: 0.016,
    bpm: 128,
    cycle: 0,
    step16: -1,
    isPlaying: false,
    scopeSource: 'master',
    timeDomain: new Float32Array(512),
    frequency: new Uint8Array(256),
    masterPeak: 0,
    activeStem: null,
    stems: stemSnapshots,
    stepMask16: new Uint8Array(16),
    fmAlgorithmId: 'cascade',
    fmAlgorithmLabel: 'ALG 1 · CASCADE (4→3→2→1)',
    fmOperators: [],
    fmEdges: [],
    knobsNormalized: controlBus.normalized,
  };

  const hostContext: VisualHostContext = {
    setCursor(cursor: string) {
      if (canvasEl) canvasEl.style.cursor = cursor;
    },
    onToggleScopeSource() {
      scopeSource = scopeSource === 'master' ? 'stem' : 'master';
      sourceBtn.textContent = scopeSource === 'master' ? 'SRC: MASTER' : 'SRC: STEM';
      container.dataset.scopeSource = scopeSource;
    },
    onToggleStep(stepIndex: number) {
      callbacks.onToggleStep(stepIndex);
    },
    onCycleFmAlgorithm() {
      callbacks.onCycleFmAlgorithm();
    },
    onAdjustFmOperator(opId, param, value, phase) {
      callbacks.onAdjustFmOperator(opId, param, value, phase);
    },
  };

  const showFaultBanner = (msg: string) => {
    faultTextEl.textContent = msg;
    faultBannerEl.classList.remove('hidden');
  };

  container.querySelector('[data-fault-dismiss]')!.addEventListener('click', () => {
    faultBannerEl.classList.add('hidden');
  });

  const refreshSelectOptions = () => {
    selectEl.innerHTML = '';
    for (const plugin of registry.values()) {
      const opt = document.createElement('option');
      opt.value = plugin.id;
      opt.textContent = plugin.name;
      selectEl.appendChild(opt);
    }
    selectEl.value = activeCartridge.id;
  };

  const syncCanvasDimensions = () => {
    if (!canvasEl) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = Math.max(1, screenEl.clientWidth);
    const cssH = Math.max(1, screenEl.clientHeight);
    const targetW = Math.floor(cssW * dpr);
    const targetH = Math.floor(cssH * dpr);

    if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
      canvasEl.width = targetW;
      canvasEl.height = targetH;
      try {
        activeCartridge.resize?.(targetW, targetH, dpr);
      } catch (err) {
        tripFaultGuard(err instanceof Error ? err.message : String(err));
      }
    }
  };

  const bindCanvasPointerEvents = (el: HTMLCanvasElement) => {
    const dispatchPointer = (type: VisualPointerEvent['type'], e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      try {
        activeCartridge.onPointer?.({
          type,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          width: rect.width,
          height: rect.height,
          shiftKey: e.shiftKey,
          button: e.button,
        });
      } catch (err) {
        tripFaultGuard(err instanceof Error ? err.message : String(err));
      }
    };

    el.addEventListener('pointerdown', (e) => {
      if (e.button === 0) {
        el.setPointerCapture?.(e.pointerId);
      }
      dispatchPointer('down', e);
    });
    el.addEventListener('pointermove', (e) => dispatchPointer('move', e));
    el.addEventListener('pointerup', (e) => {
      el.releasePointerCapture?.(e.pointerId);
      dispatchPointer('up', e);
    });
    el.addEventListener('pointercancel', (e) => {
      el.releasePointerCapture?.(e.pointerId);
      dispatchPointer('cancel', e);
    });
  };

  const mountCartridgeInstance = (plugin: VisualCartridgePlugin) => {
    try {
      activeCartridge.unmount();
    } catch {
      // ignore unmount error from previous cartridge
    }

    // HTML5 <canvas> permanently locks its context type ('2d' vs 'webgl2'),
    // so recreate the element cleanly whenever renderer type changes or none exists yet.
    if (!canvasEl || currentRendererType !== plugin.renderer) {
      canvasEl?.remove();
      canvasEl = document.createElement('canvas');
      canvasEl.dataset.tftCanvas = 'true';
      canvasEl.className = 'w-full h-full max-w-full block touch-none select-none';

      // Accessible HTML5 Canvas Fallback DOM subtree for keyboard & assistive-tech 16-step control
      const fallbackGroup = document.createElement('div');
      fallbackGroup.setAttribute('role', 'group');
      fallbackGroup.setAttribute('aria-label', 'Secuenciador TFT de 16 pasos');
      for (let i = 0; i < 16; i++) {
        const stepBtn = document.createElement('button');
        stepBtn.type = 'button';
        stepBtn.dataset.tftStep = String(i);
        stepBtn.setAttribute('aria-label', `Alternar paso ${i + 1} del secuenciador`);
        stepBtn.addEventListener('click', () => callbacks.onToggleStep(i));
        fallbackGroup.appendChild(stepBtn);
      }
      canvasEl.appendChild(fallbackGroup);

      bindCanvasPointerEvents(canvasEl);
      screenEl.appendChild(canvasEl);
      currentRendererType = plugin.renderer;
    }

    activeCartridge = plugin;
    slowFrameCount = 0;
    container.dataset.activeCartridge = plugin.id;
    selectEl.value = plugin.id;

    syncCanvasDimensions();
    try {
      void activeCartridge.mount(canvasEl, hostContext);
      activeCartridge.resize?.(canvasEl.width, canvasEl.height, window.devicePixelRatio || 1);
    } catch (err) {
      if (plugin.id !== BUILTIN_GROOVEBOX_CARTRIDGE_ID) {
        tripFaultGuard(err instanceof Error ? err.message : String(err));
      }
    }
  };

  const tripFaultGuard = (reason: string) => {
    showFaultBanner(`${reason} — Restaurado GROOVEBOX TFT.`);
    if (activeCartridge.id !== BUILTIN_GROOVEBOX_CARTRIDGE_ID) {
      mountCartridgeInstance(defaultCartridge);
    }
  };

  const resizeObserver = new ResizeObserver(() => {
    syncCanvasDimensions();
  });
  resizeObserver.observe(screenEl);

  selectEl.addEventListener('change', () => {
    const next = registry.get(selectEl.value);
    if (next) mountCartridgeInstance(next);
  });

  sourceBtn.addEventListener('click', () => {
    hostContext.onToggleScopeSource();
  });

  algBtn.addEventListener('click', () => {
    callbacks.onCycleFmAlgorithm();
  });

  const unsubActive = appStore.activeStemId.subscribe((id) => {
    focusBadgeEl.textContent = `FOCUS: ${(id ?? 'NONE').toUpperCase()}`;
  }, true);

  refreshSelectOptions();
  container.dataset.scopeSource = scopeSource;
  mountCartridgeInstance(defaultCartridge);

  return {
    get scopeSource() {
      return scopeSource;
    },
    renderFrame(inputs: TftFrameInputs): void {
      syncCanvasDimensions();

      const stems = appStore.stems.value;
      stemSnapshots.length = stems.length;
      let activeSnap: StemFrameSnapshot | null = null;
      const activeId = appStore.activeStemId.value;

      for (let i = 0; i < stems.length; i++) {
        const s = stems[i];
        const snap = stemSnapshots[i] ?? {
          id: s.id,
          label: s.label,
          orbit: s.orbit,
          color: s.color,
          rms: 0,
          muted: s.muted,
          solo: s.solo,
        };
        snap.id = s.id;
        snap.label = s.label;
        snap.orbit = s.orbit;
        snap.color = s.color;
        snap.rms = inputs.stemRmsByOrbit(s.orbit);
        snap.muted = s.muted;
        snap.solo = s.solo;
        stemSnapshots[i] = snap;
        if (s.id === activeId) activeSnap = snap;
      }
      if (!activeSnap && stemSnapshots.length > 0) {
        activeSnap = stemSnapshots[0];
      }

      const isPlaying = appStore.transport.value === 'playing';
      frameState.time = inputs.time;
      frameState.dt = inputs.dt;
      frameState.bpm = appStore.bpm.value;
      frameState.cycle = inputs.cycle;
      frameState.isPlaying = isPlaying;
      frameState.step16 = isPlaying ? Math.floor(((inputs.cycle % 1) + 1) % 1 * 16) : -1;
      frameState.scopeSource = scopeSource;
      frameState.timeDomain =
        scopeSource === 'stem' ? inputs.stemTimeDomain : inputs.masterTimeDomain;
      frameState.frequency =
        scopeSource === 'stem' ? inputs.stemFrequency : inputs.masterFrequency;
      frameState.masterPeak = inputs.masterPeak;
      frameState.activeStem = activeSnap;
      frameState.stepMask16 = inputs.stepMask16;
      frameState.fmAlgorithmId = inputs.fmAlgorithmId;
      frameState.fmAlgorithmLabel = inputs.fmAlgorithmLabel;
      frameState.fmOperators = inputs.fmOperators;
      frameState.fmEdges = inputs.fmEdges;

      const t0 = performance.now();
      let threw = false;
      let errMsg: string | undefined;
      try {
        activeCartridge.render(frameState);
      } catch (err) {
        threw = true;
        errMsg = err instanceof Error ? err.message : String(err);
      }
      const elapsed = performance.now() - t0;

      // Apply circuit breaker to non-default cartridges (or thrown exceptions)
      if (threw || activeCartridge.id !== BUILTIN_GROOVEBOX_CARTRIDGE_ID) {
        const verdict = evaluateFaultGuard(slowFrameCount, elapsed, threw, errMsg);
        slowFrameCount = verdict.nextSlowFrames;
        if (verdict.tripped && verdict.reason) {
          tripFaultGuard(verdict.reason);
        }
      }
    },
    registerCartridge(plugin: VisualCartridgePlugin): void {
      registry.set(plugin.id, plugin);
      refreshSelectOptions();
    },
    unregisterCartridge(id: string): void {
      if (id === BUILTIN_GROOVEBOX_CARTRIDGE_ID) return;
      if (activeCartridge.id === id) {
        mountCartridgeInstance(defaultCartridge);
      }
      registry.delete(id);
      refreshSelectOptions();
    },
    selectCartridge(id: string): void {
      const target = registry.get(id);
      if (target) mountCartridgeInstance(target);
    },
    getActiveCartridgeId(): string {
      return activeCartridge.id;
    },
    destroy(): void {
      resizeObserver.disconnect();
      unsubActive();
      try {
        activeCartridge.unmount();
      } catch {
        // ignore
      }
    },
  };
}
