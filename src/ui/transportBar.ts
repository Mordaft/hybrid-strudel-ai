import { appStore } from '../state/appStore.ts';
import { strudelEngine } from '../audio/strudelEngine.ts';
import { audioBufferCache } from '../storage/audioBufferCache.ts';
import { sampleBankManager } from '../storage/sampleBankManager.ts';
import { pluginRegistry } from '../plugins/pluginRegistry.ts';
import { midiEngine } from '../midi/midiEngine.ts';
import { masterRecorder } from '../audio/masterRecorder.ts';

export interface TransportBarCallbacks {
  onPlay: () => void;
  onStop: () => void;
  onPause: () => void;
  onOpenLibrary: (tab?: 'samples' | 'soundfonts' | 'workspace' | 'plugins') => void;
  onOpenMidi: () => void;
  onOpenProjectsRec: () => void;
  onToggleRec: () => void;
  onWorkspaceBadgeClick: () => void;
  onOpenSettings: () => void;
}

export interface TransportBarHandle {
  updateFrame(cycle: number, masterPeak: number): void;
}

const KEY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'F:minor', label: 'F min' },
  { value: 'C:minor', label: 'C min' },
  { value: 'G:minor', label: 'G min' },
  { value: 'D:minor', label: 'D min' },
  { value: 'A:minor', label: 'A min' },
  { value: 'E:minor', label: 'E min' },
  { value: 'C:major', label: 'C maj' },
  { value: 'F:major', label: 'F maj' },
  { value: 'G:major', label: 'G maj' },
  { value: 'D:dorian', label: 'D dor' },
  { value: 'E:phrygian', label: 'E phr' },
];

export function mountTransportBar(
  container: HTMLElement,
  callbacks: TransportBarCallbacks,
): TransportBarHandle {
  container.className =
    'zone-transport hw-panel rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5 min-w-0';

  container.innerHTML = `
    <!-- Order 1: Brand + Transport -->
    <div class="order-1 flex items-center gap-1.5 sm:gap-2 shrink-0">
      <div class="flex items-center gap-1.5 shrink-0">
        <img src="/icons/icon.svg" alt="Strudel AI" class="w-6 h-6 sm:w-7 sm:h-7 rounded border border-chassis-700" />
        <div class="leading-none">
          <div class="font-mono font-bold text-[11px] sm:text-xs tracking-wider text-cyan-300">STRUDEL</div>
          <div class="font-mono text-[9px] tracking-widest text-slate-400 hidden sm:block">AI // HYBRID GROOVEBOX</div>
        </div>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <button type="button" data-play class="hw-btn w-7 h-7 sm:w-8 rounded flex items-center justify-center text-xs text-emerald-400 border-emerald-500/40" title="Play / Evaluar (Ctrl+Enter)" aria-label="Reproducir">▶</button>
        <button type="button" data-stop class="hw-btn w-6 h-7 sm:w-7 rounded flex items-center justify-center text-xs text-slate-300" title="Stop (Ctrl+.)" aria-label="Detener">■</button>
        <button type="button" data-pause class="hw-btn w-6 h-7 sm:w-7 rounded flex items-center justify-center text-xs text-slate-300" title="Pause" aria-label="Pausar">⏸</button>
      </div>
    </div>

    <!-- Order 2: Core Clock & Key (stays on Row 1 at 500px) -->
    <div class="order-2 hw-bezel rounded px-1.5 sm:px-2 py-1 flex items-center gap-x-1.5 font-mono text-[10px] sm:text-[11px] min-w-0">
      <label for="transport-bpm" class="flex items-center gap-0.5 shrink-0">
        <input id="transport-bpm" name="bpm" data-bpm type="number" min="40" max="240" step="1" value="${appStore.bpm.value}" class="hw-num-input w-7 sm:w-9 bg-transparent text-right text-cyan-200 font-bold tabular-nums focus:outline-none" aria-label="BPM" />
        <span class="text-[8px] sm:text-[9px] text-slate-400">BPM</span>
      </label>

      <span class="text-slate-700">|</span>
      <span class="text-slate-400 text-[9px] sm:text-[10px] shrink-0"><span class="hidden sm:inline">CYCLE: </span><strong data-cycle class="text-cyan-300 tabular-nums">00.0 / 16</strong></span>

      <span class="text-slate-700">|</span>
      <label for="transport-key" class="flex items-center gap-1 text-[9px] sm:text-[10px] text-slate-400 shrink-0">
        <span class="hidden sm:inline">KEY:</span>
        <select id="transport-key" name="key" data-key aria-label="Tonalidad global" class="bg-chassis-900 border border-chassis-700 rounded px-1 py-0.5 text-[9px] sm:text-[10px] font-bold text-amber-300 focus:outline-none focus:border-amber-400 cursor-pointer">
          ${KEY_OPTIONS.map((k) => `<option value="${k.value}">${k.label}</option>`).join('')}
        </select>
      </label>
    </div>

    <!-- Order 4 on <lg (Row 2), Order 3 on lg+ (Row 1) -->
    <div class="order-4 lg:order-3 hw-bezel rounded px-1.5 py-1 flex items-center gap-1.5 font-mono text-[9px] sm:text-[10px] shrink-0">
      <button type="button" data-tap class="hw-btn px-1.5 py-0.5 rounded text-[9px] text-amber-300 shrink-0" title="Tap Tempo">TAP</button>
      <span class="text-slate-700">|</span>
      <label for="transport-swing" class="flex items-center gap-0.5 text-slate-400 shrink-0">
        <span class="hidden sm:inline">SWING:</span>
        <span class="sm:hidden">SW:</span>
        <input id="transport-swing" name="swing" data-swing type="number" min="0" max="75" step="1" value="${appStore.swing.value}" class="hw-num-input w-5 sm:w-6 bg-transparent text-right text-slate-100 font-semibold tabular-nums focus:outline-none" aria-label="Swing porcentaje" />
        <span>%</span>
      </label>
    </div>

    <!-- Order 5 on <lg (Row 2), Order 4 on lg+ (Row 1, pushed right with ml-auto) -->
    <div class="order-5 lg:order-4 lg:ml-auto flex items-center gap-1.5 font-mono text-[10px] min-w-0">
      <div class="hw-bezel rounded px-1.5 sm:px-2 py-1 flex items-center gap-1.5 min-w-0">
        <div class="flex items-center gap-1" title="Carga de audio AudioWorklet DSP">
          <span class="text-slate-400">CPU:</span>
          <strong data-cpu-text class="text-emerald-300 tabular-nums w-6 text-right">0%</strong>
          <div class="w-8 sm:w-10 h-1.5 rounded-sm bg-chassis-850 overflow-clip border border-chassis-700/60 hidden sm:block">
            <div data-cpu-bar class="h-full w-0 bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-[width] duration-150"></div>
          </div>
        </div>

        <span class="text-slate-700">|</span>

        <div class="flex items-center gap-1" title="Memoria JS / Cache Audio">
          <span class="text-slate-400">RAM:</span>
          <strong data-ram-text class="text-cyan-200 tabular-nums">--</strong>
          <div class="w-8 h-1.5 rounded-sm bg-chassis-850 overflow-clip border border-chassis-700/60 hidden xl:block">
            <div data-ram-bar class="h-full w-1/5 bg-cyan-400/80 transition-[width] duration-300"></div>
          </div>
        </div>

        <span class="text-slate-700 hidden sm:inline">|</span>

        <div class="hidden sm:flex items-center gap-1" title="Nivel Master estéreo">
          <span class="text-slate-400">OUT</span>
          <div class="w-12 h-2 rounded-sm bg-chassis-850 overflow-clip border border-chassis-700/60">
            <div data-master-meter class="h-full w-0 bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-[width] duration-75"></div>
          </div>
        </div>
      </div>

      <button
        type="button"
        data-open-library
        class="hw-btn px-1.5 sm:px-2 py-0.5 rounded text-cyan-300 border-cyan-500/35 shrink-0"
        title="Abrir Librería Dexie, Workspace Local y Plugins Dinámicos"
      >
        <span class="sm:hidden">LIB</span>
        <span class="hidden sm:inline" data-lib-count>LIB: 1B · 3P</span>
      </button>
      <button
        type="button"
        data-open-midi
        class="hw-btn px-1.5 sm:px-2 py-0.5 rounded text-amber-300 border-amber-500/35 shrink-0"
        title="Web MIDI Universal, Perfiles Comunitarios y MIDI Learn"
      >MIDI</button>
      <button
        type="button"
        data-rec-btn
        class="hidden md:inline-flex items-center gap-1 hw-btn px-2 py-0.5 rounded text-rose-300 border-rose-500/35 shrink-0"
        title="Grabar salida Master (.WAV / .WEBM)"
      >● REC</button>
      <button
        type="button"
        data-open-projects
        class="hidden xl:inline-flex hw-btn px-2 py-0.5 rounded text-slate-200 shrink-0"
        title="Proyectos locales (Dexie) y Exportación Audio"
      >PROJ</button>
      <button
        type="button"
        data-ws-badge
        class="hidden hw-btn px-1.5 py-0.5 rounded bg-indigo-500/15 border-indigo-400/40 text-indigo-200 truncate max-w-[9rem]"
        title="Gestionar o reconectar Workspace local"
      >WS: LOCAL</button>
      <span data-ai-pill class="px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 truncate max-w-[6.5rem] sm:max-w-[13rem]">OPENAI-COMPAT READY</span>
    </div>

    <!-- Order 3 on <lg (Row 1 right), Order 5 on lg+ (Row 1 far right) -->
    <div class="order-3 lg:order-5 flex items-center gap-1 shrink-0">
      <button type="button" data-fullscreen class="hw-btn w-6 h-7 sm:w-7 rounded flex items-center justify-center text-slate-300" title="Pantalla completa" aria-label="Pantalla completa">⛶</button>
      <button type="button" data-settings class="hw-btn w-6 h-7 sm:w-7 rounded flex items-center justify-center text-slate-200" title="Ajustes IA, Dexie y Créditos" aria-label="Ajustes">⚙</button>
    </div>
  `;

  const playBtn = container.querySelector<HTMLButtonElement>('[data-play]')!;
  const stopBtn = container.querySelector<HTMLButtonElement>('[data-stop]')!;
  const pauseBtn = container.querySelector<HTMLButtonElement>('[data-pause]')!;
  const bpmInput = container.querySelector<HTMLInputElement>('[data-bpm]')!;
  const swingInput = container.querySelector<HTMLInputElement>('[data-swing]')!;
  const keySelect = container.querySelector<HTMLSelectElement>('[data-key]')!;
  const cycleEl = container.querySelector<HTMLElement>('[data-cycle]')!;
  const cpuTextEl = container.querySelector<HTMLElement>('[data-cpu-text]')!;
  const cpuBarEl = container.querySelector<HTMLElement>('[data-cpu-bar]')!;
  const ramTextEl = container.querySelector<HTMLElement>('[data-ram-text]')!;
  const ramBarEl = container.querySelector<HTMLElement>('[data-ram-bar]')!;
  const masterMeterEl = container.querySelector<HTMLElement>('[data-master-meter]')!;
  const openLibBtn = container.querySelector<HTMLButtonElement>('[data-open-library]')!;
  const openMidiBtn = container.querySelector<HTMLButtonElement>('[data-open-midi]')!;
  const recBtn = container.querySelector<HTMLButtonElement>('[data-rec-btn]')!;
  const openProjBtn = container.querySelector<HTMLButtonElement>('[data-open-projects]')!;
  const libCountEl = container.querySelector<HTMLElement>('[data-lib-count]')!;
  const wsBadgeEl = container.querySelector<HTMLButtonElement>('[data-ws-badge]')!;
  const aiPill = container.querySelector<HTMLElement>('[data-ai-pill]')!;

  playBtn.addEventListener('click', callbacks.onPlay);
  stopBtn.addEventListener('click', callbacks.onStop);
  pauseBtn.addEventListener('click', callbacks.onPause);
  openLibBtn.addEventListener('click', () => callbacks.onOpenLibrary('samples'));
  openMidiBtn.addEventListener('click', callbacks.onOpenMidi);
  recBtn.addEventListener('click', callbacks.onToggleRec);
  openProjBtn.addEventListener('click', callbacks.onOpenProjectsRec);
  wsBadgeEl.addEventListener('click', callbacks.onWorkspaceBadgeClick);

  midiEngine.state.subscribe((st) => {
    if (st.learnTargetId) {
      openMidiBtn.textContent = 'LEARN...';
      openMidiBtn.className = 'hw-btn px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/25 border-amber-400 text-amber-200 font-bold animate-pulse shrink-0';
    } else if (st.inputs.length > 0) {
      openMidiBtn.textContent = `MIDI (${st.inputs.length})`;
      openMidiBtn.className = 'hw-btn px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/20 border-emerald-400/60 text-emerald-300 shrink-0';
    } else {
      openMidiBtn.textContent = 'MIDI';
      openMidiBtn.className = 'hw-btn px-1.5 sm:px-2 py-0.5 rounded text-amber-300 border-amber-500/35 shrink-0';
    }
  }, true);

  masterRecorder.state.subscribe((st) => {
    if (st.recording) {
      recBtn.textContent = `■ ${String(Math.floor(st.elapsedSec / 60)).padStart(2, '0')}:${String(st.elapsedSec % 60).padStart(2, '0')}`;
      recBtn.className = 'hidden md:inline-flex items-center gap-1 hw-btn px-2 py-0.5 rounded bg-rose-500/25 border-rose-400 text-rose-200 font-bold animate-pulse shrink-0';
    } else {
      recBtn.textContent = '● REC';
      recBtn.className = 'hidden md:inline-flex items-center gap-1 hw-btn px-2 py-0.5 rounded text-rose-300 border-rose-500/35 shrink-0';
    }
  }, true);

  const updateLibBadge = () => {
    const bankCount = Math.max(1, sampleBankManager.banks.value.length);
    const activePluginCount = pluginRegistry.plugins.value.filter((p) => p.enabled).length || 3;
    libCountEl.textContent = `LIB: ${bankCount}B · ${activePluginCount}P`;
  };
  sampleBankManager.banks.subscribe(updateLibBadge, true);
  pluginRegistry.plugins.subscribe(updateLibBadge, true);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  container.querySelector('[data-fullscreen]')!.addEventListener('click', toggleFullscreen);
  container.querySelector('[data-settings]')!.addEventListener('click', callbacks.onOpenSettings);

  // BPM input + scroll wheel
  bpmInput.addEventListener('change', () => {
    const val = Number(bpmInput.value);
    if (Number.isFinite(val)) strudelEngine.setBpm(val);
  });
  bpmInput.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1 : -1;
      strudelEngine.setBpm(appStore.bpm.value + delta);
    },
    { passive: false },
  );

  // Tap Tempo (4-tap moving average)
  const tapTimes: number[] = [];
  container.querySelector('[data-tap]')!.addEventListener('click', () => {
    const now = performance.now();
    if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2000) {
      tapTimes.length = 0;
    }
    tapTimes.push(now);
    if (tapTimes.length > 4) tapTimes.shift();
    if (tapTimes.length >= 2) {
      const avgMs = (tapTimes[tapTimes.length - 1] - tapTimes[0]) / (tapTimes.length - 1);
      strudelEngine.setBpm(Math.round(60000 / avgMs));
    }
  });

  // Swing & Key bidirectional sync
  swingInput.addEventListener('change', () => {
    const val = Math.max(0, Math.min(75, Math.round(Number(swingInput.value) || 0)));
    swingInput.value = String(val);
    appStore.swing.set(val);
  });

  keySelect.addEventListener('change', () => {
    appStore.key.set(keySelect.value);
  });

  appStore.bpm.subscribe((bpm) => {
    bpmInput.value = String(bpm);
  }, true);

  appStore.swing.subscribe((swing) => {
    swingInput.value = String(swing);
  }, true);

  appStore.key.subscribe((key) => {
    if (!KEY_OPTIONS.some((k) => k.value === key)) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = key.replace(':', ' ');
      keySelect.appendChild(opt);
    }
    keySelect.value = key;
  }, true);

  appStore.transport.subscribe((state) => {
    playBtn.className =
      state === 'playing'
        ? 'hw-btn w-8 h-7 rounded flex items-center justify-center text-xs bg-emerald-500/25 text-emerald-300 border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
        : 'hw-btn w-8 h-7 rounded flex items-center justify-center text-xs text-emerald-400 border-emerald-500/40';
    pauseBtn.className =
      state === 'paused'
        ? 'hw-btn w-7 h-7 rounded flex items-center justify-center text-xs bg-amber-500/20 text-amber-300 border-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.4)]'
        : 'hw-btn w-7 h-7 rounded flex items-center justify-center text-xs text-slate-300';
  }, true);

  appStore.workspaceName.subscribe((ws) => {
    if (ws) {
      wsBadgeEl.textContent = `WS: ${ws.toUpperCase()}`;
      wsBadgeEl.classList.remove('hidden');
    } else {
      wsBadgeEl.classList.add('hidden');
    }
  }, true);

  appStore.aiConfig.subscribe((cfg) => {
    aiPill.textContent = cfg.statusMessage;
    const isFallback = cfg.statusMessage.includes('FALLBACK');
    const isError = cfg.status === 'error';
    const isGen = cfg.status === 'generating';
    aiPill.className = isError
      ? 'px-1.5 sm:px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 truncate max-w-[6.5rem] sm:max-w-[13rem]'
      : isGen
        ? 'px-1.5 sm:px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 truncate max-w-[6.5rem] sm:max-w-[13rem] animate-pulse'
        : isFallback
          ? 'px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 truncate max-w-[6.5rem] sm:max-w-[13rem]'
          : 'px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 truncate max-w-[6.5rem] sm:max-w-[13rem]';
  }, true);

  appStore.telemetry.subscribe((t) => {
    const load = Math.max(0, Math.min(100, t.dspLoadPercent));
    cpuTextEl.textContent = `${load}%`;
    cpuBarEl.style.width = `${load}%`;
    cpuTextEl.className =
      load > 75
        ? 'text-rose-400 tabular-nums w-7 text-right'
        : load > 45
          ? 'text-amber-300 tabular-nums w-7 text-right'
          : 'text-emerald-300 tabular-nums w-7 text-right';

    if (t.heapMb !== null) {
      ramTextEl.textContent = `${t.heapMb}MB`;
      ramBarEl.style.width = `${Math.min(100, Math.round((t.heapMb / 512) * 100))}%`;
    } else {
      const cacheKb = Math.round(audioBufferCache.sizeBytes / 1024);
      ramTextEl.textContent = cacheKb > 0 ? `${cacheKb}KB` : '--';
      ramBarEl.style.width = cacheKb > 0 ? `${Math.min(100, Math.max(8, Math.round(cacheKb / 2048)))}%` : '10%';
    }
  }, true);

  return {
    updateFrame(cycle: number, masterPeak: number): void {
      const mod16 = ((cycle % 16) + 16) % 16;
      cycleEl.textContent = `${mod16.toFixed(1).padStart(4, '0')} / 16`;
      masterMeterEl.style.width = `${Math.round(masterPeak * 100)}%`;
    },
  };
}
