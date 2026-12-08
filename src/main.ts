import './styles/app.css';
import './styles/layout.css';

import { appStore } from './state/appStore.ts';
import { controlBus, DEFAULT_KNOBS, type KnobId } from './state/controlBus.ts';
import { strudelEngine } from './audio/strudelEngine.ts';
import { orbitMixer } from './audio/orbitMixer.ts';
import { parseStems } from './editor/stemParser.ts';
import { applyBlockToCode } from './editor/blockPatcher.ts';
import { ensureCoreOfflineSamplePack } from './storage/audioBufferCache.ts';
import { generateAlgorithmicBlock } from './ai/algoMutator.ts';
import { diagnoseConnectionError, generateValidatedBlock } from './ai/openaiClient.ts';
import type { AiAction, AiGenerationContext } from './ai/types.ts';
import { mountSettingsDialog } from './ui/settingsDialog.ts';

function syncRangeCss(input: HTMLInputElement): void {
  input.style.setProperty('--attr-min', input.min || '0');
  input.style.setProperty('--attr-max', input.max || '100');
  input.style.setProperty('--control-value', input.value);
}

function formatKnobValue(val: number, unit: string): string {
  if (val >= 1000) return `${(val / 1000).toFixed(2)}k${unit === 'Hz' ? 'Hz' : unit}`;
  if (val >= 100) return `${Math.round(val)}${unit}`;
  return `${val.toFixed(2)}${unit}`;
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  // Seed Core Offline Sample Pack asynchronously in Dexie right on startup
  void ensureCoreOfflineSamplePack();

  // Initial stem parse so Rack & Mixer immediately reflect the starter session
  appStore.stems.set(parseStems(appStore.code.value));

  root.innerHTML = `
    <!-- ZONE 1: TRANSPORT & TELEMETRY -->
    <header class="zone-transport hw-panel rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-3 min-w-0">
        <div class="flex items-center gap-2 shrink-0">
          <img src="/icons/icon.svg" alt="Strudel AI" class="w-8 h-8 rounded" />
          <div class="leading-tight">
            <div class="font-mono font-bold text-sm tracking-wider text-cyan-300">STRUDEL</div>
            <div class="font-mono text-[10px] tracking-widest text-slate-400">AI // HYBRID GROOVEBOX</div>
          </div>
        </div>

        <div class="flex items-center gap-1.5">
          <button type="button" data-play class="hw-btn w-9 h-8 rounded flex items-center justify-center text-emerald-400 border-emerald-500/50" title="Play / Evaluar (Ctrl+Enter)">▶</button>
          <button type="button" data-stop class="hw-btn w-8 h-8 rounded flex items-center justify-center text-slate-300" title="Stop">■</button>
          <button type="button" data-pause class="hw-btn w-8 h-8 rounded flex items-center justify-center text-slate-300" title="Pause">⏸</button>
        </div>

        <div class="hw-bezel rounded px-2.5 py-1 flex items-center gap-2 font-mono text-xs">
          <label for="transport-bpm" class="flex items-center gap-1">
            <input id="transport-bpm" name="bpm" data-bpm type="number" min="40" max="240" step="1" value="128" class="w-14 bg-transparent text-right text-cyan-200 font-bold tabular-nums focus:outline-none" aria-label="BPM" />
            <span class="text-[10px] text-slate-400">BPM</span>
          </label>
          <button type="button" data-tap class="hw-btn px-1.5 py-0.5 rounded text-[10px] text-amber-300">TAP</button>
          <span class="text-slate-600">|</span>
          <span class="text-slate-300">CYCLE: <strong data-cycle class="text-cyan-300">00.0</strong></span>
          <span class="text-slate-600 hidden sm:inline">|</span>
          <span class="text-slate-300 hidden sm:inline">KEY: <strong data-key class="text-amber-300">F:minor</strong></span>
        </div>
      </div>

      <div class="flex items-center gap-2 font-mono text-[11px]">
        <span data-dexie-badge class="px-2 py-1 rounded bg-chassis-950 border border-chassis-700 text-cyan-300">DEXIE: core909</span>
        <span data-ai-pill class="px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 truncate max-w-[16rem]">OPENAI-COMPAT READY</span>
        <div class="hw-bezel rounded px-2 py-1 flex items-center gap-1.5" title="Nivel Master">
          <span class="text-[10px] text-slate-400">OUT</span>
          <div class="w-16 h-2 rounded-full bg-chassis-800 overflow-clip">
            <div data-master-meter class="h-full w-0 bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-[width] duration-75"></div>
          </div>
        </div>
        <button type="button" data-fullscreen class="hw-btn w-8 h-8 rounded flex items-center justify-center text-slate-300" title="Pantalla completa">⛶</button>
        <button type="button" data-settings class="hw-btn w-8 h-8 rounded flex items-center justify-center text-slate-200" title="Ajustes IA, Dexie y Créditos">⚙</button>
      </div>
    </header>

    <!-- ZONE 2: VIRTUAL TFT DISPLAY (Phase 0 Scope + FFT + 16-Step Sync) -->
    <section class="zone-tft hw-panel rounded-lg p-2.5 flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-slate-400 min-w-0">
        <span class="truncate min-w-0">TFT // <strong class="text-cyan-300">builtin:tft-groovebox</strong></span>
        <span data-active-stem-badge class="text-amber-300 shrink-0">FOCUS: $BASS</span>
      </div>
      <div class="hw-bezel rounded-md p-2 flex-1 min-h-0 flex flex-col gap-2">
        <canvas data-tft-canvas class="w-full flex-1 min-h-[7rem] rounded"></canvas>
        <div data-step-strip class="grid grid-cols-16 gap-1"></div>
      </div>
    </section>

    <!-- ZONE 3: TACTILE CONTROL RACK (8 Live ref() Controls + 4 Orbit Strips w/ Live VU) -->
    <section class="zone-rack hw-panel rounded-lg p-2.5 grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-3 min-h-0">
      <div class="flex flex-col gap-2 min-h-0">
        <div class="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-400">
          <span>MACROS EN VIVO (STRUDEL ref() — CERO RE-EVAL)</span>
          <span class="text-cyan-300">k1..k8</span>
        </div>
        <div data-knob-grid class="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1 content-start"></div>
      </div>

      <div class="flex flex-col gap-2 min-h-0 border-t lg:border-t-0 lg:border-l border-chassis-700 pt-2 lg:pt-0 lg:pl-3">
        <div class="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-400">
          <span>ORBIT MIXER (0ms AUDIO + VU REAL)</span>
          <span class="text-amber-300">PER-STEM</span>
        </div>
        <div data-orbit-strips class="grid grid-cols-4 gap-2 flex-1 min-h-0"></div>
      </div>
    </section>

    <!-- ZONE 4: CODE CONSOLE + AI PROMPT BAR -->
    <section class="zone-console hw-panel rounded-lg p-2.5 flex flex-col gap-2 min-h-0">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-slate-400">
          <span>CONSOLA STRUDEL (FASE 0 SPIKE BENCH)</span>
          <span class="text-emerald-400">ORBITS AUTO-INYECTADOS</span>
        </div>
        <div class="flex items-center gap-1.5 font-mono text-[11px]">
          <button type="button" data-run-code class="hw-btn px-2.5 py-1 rounded text-emerald-300 border-emerald-500/40">▶ RUN</button>
          <button type="button" data-stop-code class="hw-btn px-2.5 py-1 rounded text-slate-300">■ STOP</button>
          <button type="button" data-mute-all class="hw-btn px-2.5 py-1 rounded text-amber-300">MUTE ALL</button>
        </div>
      </div>

      <div data-error-banner class="hidden rounded px-2.5 py-1.5 bg-rose-950/70 border border-rose-500/50 font-mono text-[11px] text-rose-200 whitespace-pre-wrap"></div>

      <div class="flex-1 min-h-0 flex gap-2">
        <div data-stem-gutter class="w-24 shrink-0 hw-bezel rounded p-1.5 flex flex-col gap-1.5 overflow-y-auto hw-scroll"></div>
        <textarea
          id="strudel-code-editor"
          name="strudel-code"
          data-code-editor
          spellcheck="false"
          aria-label="Editor de código Strudel"
          class="hw-bezel hw-scroll flex-1 min-w-0 rounded p-2.5 font-mono text-xs leading-relaxed text-cyan-100 resize-none focus:outline-none focus:border-cyan-400/70"
        ></textarea>
      </div>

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
        Tip: Pulsa ▶ para iniciar audio offline (core909 + acid303). Mueve k1–k8 sin cortes y prueba MUTATE (funciona incluso sin servidor IA).
      </div>
    </section>

    <!-- VERTICAL-ONLY QUICK NAV BAR (matches vertical mockup) -->
    <nav class="zone-vnav hw-panel border-t border-chassis-700 grid-cols-5 text-center font-mono text-[11px]">
      <button type="button" data-jump=".zone-tft" class="py-2.5 text-cyan-300 border-r border-chassis-700">SYNTH</button>
      <button type="button" data-jump=".zone-console" class="py-2.5 text-slate-300 border-r border-chassis-700">CODE</button>
      <button type="button" data-jump="[data-ai-prompt]" class="py-2.5 text-slate-300 border-r border-chassis-700">AI</button>
      <button type="button" data-jump=".zone-rack" class="py-2.5 text-slate-300 border-r border-chassis-700">MIXER</button>
      <button type="button" data-open-settings class="py-2.5 text-amber-300">MIDI / AI</button>
    </nav>
  `;

  const settingsDialog = mountSettingsDialog(document.body);

  // --- Wire Transport & Header ---
  const bpmInput = root.querySelector<HTMLInputElement>('[data-bpm]')!;
  const cycleEl = root.querySelector<HTMLElement>('[data-cycle]')!;
  const keyEl = root.querySelector<HTMLElement>('[data-key]')!;
  const aiPill = root.querySelector<HTMLElement>('[data-ai-pill]')!;
  const masterMeterEl = root.querySelector<HTMLElement>('[data-master-meter]')!;
  const errorBanner = root.querySelector<HTMLElement>('[data-error-banner]')!;
  const activeStemBadge = root.querySelector<HTMLElement>('[data-active-stem-badge]')!;
  const codeEditor = root.querySelector<HTMLTextAreaElement>('[data-code-editor]')!;
  const aiPromptInput = root.querySelector<HTMLInputElement>('[data-ai-prompt]')!;
  const aiNoteEl = root.querySelector<HTMLElement>('[data-ai-note]')!;

  codeEditor.value = appStore.code.value;

  const evaluateCurrentCode = async () => {
    const ok = await strudelEngine.evaluate(codeEditor.value, true);
    if (ok) {
      aiNoteEl.textContent = `Evaluado sin errores (${appStore.stems.value.length} stems aislados en orbits independientes).`;
    }
  };

  root.querySelector('[data-play]')!.addEventListener('click', () => void evaluateCurrentCode());
  root.querySelector('[data-run-code]')!.addEventListener('click', () => void evaluateCurrentCode());
  root.querySelector('[data-stop]')!.addEventListener('click', () => strudelEngine.stop());
  root.querySelector('[data-stop-code]')!.addEventListener('click', () => strudelEngine.stop());
  root.querySelector('[data-pause]')!.addEventListener('click', () => strudelEngine.pause());

  let allMuted = false;
  root.querySelector('[data-mute-all]')!.addEventListener('click', (e) => {
    allMuted = !allMuted;
    orbitMixer.muteAll(allMuted);
    appStore.stems.update((stems) => stems.map((s) => ({ ...s, muted: allMuted })));
    (e.currentTarget as HTMLElement).classList.toggle('border-rose-500', allMuted);
  });

  bpmInput.addEventListener('change', () => {
    const val = Number(bpmInput.value);
    if (Number.isFinite(val)) strudelEngine.setBpm(val);
  });

  // Tap Tempo (moving average of last 4 taps)
  const tapTimes: number[] = [];
  root.querySelector('[data-tap]')!.addEventListener('click', () => {
    const now = performance.now();
    if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2000) {
      tapTimes.length = 0;
    }
    tapTimes.push(now);
    if (tapTimes.length > 4) tapTimes.shift();
    if (tapTimes.length >= 2) {
      const avgMs = (tapTimes[tapTimes.length - 1] - tapTimes[0]) / (tapTimes.length - 1);
      const bpm = Math.round(60000 / avgMs);
      bpmInput.value = String(bpm);
      strudelEngine.setBpm(bpm);
    }
  });

  root.querySelector('[data-fullscreen]')!.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  });

  root.querySelector('[data-settings]')!.addEventListener('click', () => settingsDialog.showModal());
  root.querySelector('[data-open-settings]')?.addEventListener('click', () => settingsDialog.showModal());

  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-jump]')) {
    btn.addEventListener('click', () => {
      const target = document.querySelector(btn.dataset.jump!);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  codeEditor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void evaluateCurrentCode();
    }
  });

  appStore.evalError.subscribe((err) => {
    if (err) {
      errorBanner.textContent = err;
      errorBanner.classList.remove('hidden');
    } else {
      errorBanner.classList.add('hidden');
    }
  });

  appStore.key.subscribe((k) => {
    keyEl.textContent = k;
  }, true);

  appStore.activeStemId.subscribe((id) => {
    activeStemBadge.textContent = `FOCUS: ${(id ?? 'NONE').toUpperCase()}`;
  }, true);

  appStore.aiConfig.subscribe((cfg) => {
    aiPill.textContent = cfg.statusMessage;
    const isFallback = cfg.statusMessage.includes('FALLBACK');
    const isError = cfg.status === 'error';
    aiPill.className = isError
      ? 'px-2 py-1 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 truncate max-w-[16rem]'
      : isFallback
        ? 'px-2 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 truncate max-w-[16rem]'
        : 'px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 truncate max-w-[16rem]';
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

  // --- Build 8 Live ref() Macro Controls (k1..k8) ---
  const knobGrid = root.querySelector<HTMLElement>('[data-knob-grid]')!;
  for (const desc of DEFAULT_KNOBS) {
    const card = document.createElement('div');
    card.className = 'hw-bezel rounded p-2 flex flex-col justify-between gap-1';

    const top = document.createElement('div');
    top.className = 'flex items-center justify-between gap-1.5 font-mono text-[10px] min-w-0';
    const nameSpan = document.createElement('span');
    nameSpan.className = desc.accent === 'amber' ? 'text-amber-300 font-semibold truncate' : 'text-cyan-300 font-semibold truncate';
    nameSpan.textContent = `${desc.id.toUpperCase()}·${desc.label}`;
    const valSpan = document.createElement('span');
    valSpan.className = 'text-slate-300 shrink-0 tabular-nums';
    valSpan.textContent = formatKnobValue(controlBus.getScaled(desc.id), desc.unit);
    top.append(nameSpan, valSpan);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.id = `macro-${desc.id}`;
    slider.name = `macro-${desc.id}`;
    slider.className = 'hw-slider';
    slider.min = '0';
    slider.max = '1000';
    slider.step = '1';
    slider.value = String(Math.round(controlBus.getNormalized(desc.id) * 1000));
    slider.setAttribute('aria-label', `${desc.label} (${desc.id})`);
    if (desc.accent === 'amber') {
      slider.style.setProperty('--slider-fill-color', 'var(--color-led-amber)');
    }
    syncRangeCss(slider);

    slider.addEventListener('input', () => {
      syncRangeCss(slider);
      const norm = Number(slider.value) / 1000;
      const scaled = controlBus.setNormalized(desc.id as KnobId, norm);
      valSpan.textContent = formatKnobValue(scaled, desc.unit);
      slider.setAttribute('aria-valuetext', valSpan.textContent);
    });

    slider.addEventListener('dblclick', () => {
      const scaled = controlBus.resetKnob(desc.id as KnobId);
      slider.value = String(Math.round(controlBus.getNormalized(desc.id) * 1000));
      syncRangeCss(slider);
      valSpan.textContent = formatKnobValue(scaled, desc.unit);
    });

    card.append(top, slider);
    knobGrid.appendChild(card);
  }

  // --- Build Dynamic Orbit Strips + Gutter ---
  const orbitStripsEl = root.querySelector<HTMLElement>('[data-orbit-strips]')!;
  const stemGutterEl = root.querySelector<HTMLElement>('[data-stem-gutter]')!;
  const vuBarsByOrbit = new Map<number, HTMLElement[]>();

  const renderStemsUi = () => {
    const stems = appStore.stems.value;
    orbitStripsEl.innerHTML = '';
    stemGutterEl.innerHTML = '';
    vuBarsByOrbit.clear();

    for (const stem of stems.slice(0, 4)) {
      const strip = document.createElement('div');
      strip.className = 'hw-bezel rounded p-1.5 flex flex-col items-center justify-between gap-1.5 min-h-0';

      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'w-full font-mono text-[10px] font-bold tracking-wider truncate rounded py-0.5 hover:bg-chassis-800';
      header.style.color = stem.color;
      header.textContent = stem.label;
      header.addEventListener('click', () => appStore.activeStemId.set(stem.id));

      // Vertical VU bar
      const vuWrap = document.createElement('div');
      vuWrap.className = 'w-2.5 flex-1 min-h-[2.75rem] bg-chassis-950 rounded-full overflow-clip flex items-end p-0.5 border border-chassis-700';
      const vuFill = document.createElement('div');
      vuFill.className = 'w-full rounded-full transition-[height] duration-75';
      vuFill.style.height = '0%';
      vuFill.style.background = `linear-gradient(to top, #10b981, ${stem.color})`;
      vuWrap.appendChild(vuFill);

      // Gain fader (0ms direct GainNode)
      const fader = document.createElement('input');
      fader.type = 'range';
      fader.id = `orbit-gain-${stem.orbit}`;
      fader.name = `orbit-gain-${stem.orbit}`;
      fader.className = 'hw-slider';
      fader.min = '0';
      fader.max = '120';
      fader.value = String(Math.round(stem.gain * 100));
      fader.setAttribute('aria-label', `Volumen ${stem.label}`);
      fader.style.setProperty('--slider-fill-color', stem.color);
      syncRangeCss(fader);

      fader.addEventListener('input', () => {
        syncRangeCss(fader);
        const g = Number(fader.value) / 100;
        orbitMixer.setGain(stem.orbit, g);
        stem.gain = g;
      });

      const msRow = document.createElement('div');
      msRow.className = 'grid grid-cols-2 gap-1 w-full font-mono text-[10px]';

      const muteBtn = document.createElement('button');
      muteBtn.type = 'button';
      muteBtn.textContent = 'M';
      muteBtn.className = `hw-btn rounded py-0.5 ${stem.muted ? 'border-rose-500 text-rose-400' : 'text-slate-400'}`;
      muteBtn.addEventListener('click', () => {
        stem.muted = !stem.muted;
        orbitMixer.setMuted(stem.orbit, stem.muted);
        appStore.stems.set([...appStore.stems.value]);
      });

      const soloBtn = document.createElement('button');
      soloBtn.type = 'button';
      soloBtn.textContent = 'S';
      soloBtn.className = `hw-btn rounded py-0.5 ${stem.solo ? 'border-amber-400 text-amber-300' : 'text-slate-400'}`;
      soloBtn.addEventListener('click', () => {
        stem.solo = !stem.solo;
        orbitMixer.setSolo(stem.orbit, stem.solo);
        appStore.stems.set([...appStore.stems.value]);
      });

      msRow.append(muteBtn, soloBtn);
      strip.append(header, vuWrap, fader, msRow);
      orbitStripsEl.appendChild(strip);

      // Gutter mirror item
      const gutterItem = document.createElement('button');
      gutterItem.type = 'button';
      gutterItem.className =
        'w-full rounded px-1.5 py-1 bg-chassis-900 border border-chassis-700 hover:border-cyan-500/60 flex items-center gap-1.5 text-left';
      gutterItem.style.borderLeftWidth = '3px';
      gutterItem.style.borderLeftColor = stem.color;
      gutterItem.addEventListener('click', () => appStore.activeStemId.set(stem.id));

      const gVuWrap = document.createElement('div');
      gVuWrap.className = 'w-1.5 h-6 bg-chassis-950 rounded-full overflow-clip flex items-end shrink-0';
      const gVuFill = document.createElement('div');
      gVuFill.className = 'w-full rounded-full bg-emerald-400';
      gVuFill.style.height = '0%';
      gVuWrap.appendChild(gVuFill);

      const gText = document.createElement('div');
      gText.className = 'min-w-0 flex-1 font-mono text-[10px] leading-tight';
      gText.innerHTML = `<div class="truncate font-bold" style="color:${stem.color}">${stem.id}</div><div class="text-[9px] text-slate-400">O${stem.orbit} ${stem.muted ? 'MUTE' : stem.solo ? 'SOLO' : 'ON'}</div>`;

      gutterItem.append(gVuWrap, gText);
      stemGutterEl.appendChild(gutterItem);

      vuBarsByOrbit.set(stem.orbit, [vuFill, gVuFill]);
    }
  };

  appStore.stems.subscribe(renderStemsUi, true);

  // --- Wire AI Prompt Bar (OpenAI-Compat + 0 MB Algo Fallback) ---
  const runAiAction = async (action: AiAction) => {
    const prompt = aiPromptInput.value.trim() || (action === 'mutate' ? 'Evoluciona el patrón actual con más groove' : 'Crea un patrón electrónico energético');
    const cfg = appStore.aiConfig.value;

    const ctx: AiGenerationContext = {
      action,
      prompt,
      bpm: appStore.bpm.value,
      key: appStore.key.value,
      swing: appStore.swing.value,
      existingCode: codeEditor.value,
      activeStemId: appStore.activeStemId.value,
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
          // Graceful fallback to deterministic local mutator while surfacing actionable CORS/API note
          const diag = diagnoseConnectionError(cfg.baseUrl, err);
          result = generateAlgorithmicBlock(ctx);
          usedFallback = true;
          aiNoteEl.textContent = `Fallback local usado (${result.explanation}) — Endpoint: ${diag.split('\n')[0]}`;
        }
      }

      const nextCode = applyBlockToCode(codeEditor.value, result.code, result.label, result.action);
      codeEditor.value = nextCode;
      appStore.activeStemId.set(result.label);

      // Hot-swap into audio engine if playing (or keep updated cleanly)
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

    // 1. Cycle & 16-step LED playhead
    const cycle = strudelEngine.getCycle();
    cycleEl.textContent = cycle.toFixed(1).padStart(4, '0');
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

    // 2. Per-Orbit RMS VU Meters
    for (const [orbit, bars] of vuBarsByOrbit.entries()) {
      const pct = `${Math.round(orbitMixer.readOrbitRms(orbit) * 100)}%`;
      for (const bar of bars) {
        bar.style.height = pct;
      }
    }

    // 3. Master Oscilloscope + FFT Spectrum
    const { timeDomain, frequency, peak } = orbitMixer.readMasterAnalysis();
    masterMeterEl.style.width = `${Math.round(peak * 100)}%`;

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

    // Subtle grid
    ctx2d.strokeStyle = 'rgba(56, 67, 87, 0.35)';
    ctx2d.lineWidth = dpr;
    ctx2d.beginPath();
    ctx2d.moveTo(midX, 0);
    ctx2d.lineTo(midX, h);
    ctx2d.moveTo(0, h * 0.5);
    ctx2d.lineTo(midX - 6 * dpr, h * 0.5);
    ctx2d.stroke();

    // Left half: Zero-crossing stabilized oscilloscope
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

    // Right half: Segmented LED FFT spectrum
    const bars = 24;
    const specX = midX + 8 * dpr;
    const specW = w - specX - 6 * dpr;
    const barGap = 2 * dpr;
    const barW = Math.max(2 * dpr, (specW - barGap * (bars - 1)) / bars);

    for (let b = 0; b < bars; b++) {
      // Logarithmic bin mapping so bass & mids read clearly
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
