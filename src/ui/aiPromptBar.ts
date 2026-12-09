import { appStore } from '../state/appStore.ts';
import { sampleBankManager } from '../storage/sampleBankManager.ts';
import { pluginRegistry } from '../plugins/pluginRegistry.ts';
import type { AiAction } from '../ai/types.ts';

export interface AbComparisonState {
  label: string;
  codeA: string;
  codeB: string;
  active: 'a' | 'b';
  providerLabel: string;
  repaired: boolean;
}

export interface AiPromptBarCallbacks {
  onAction: (action: AiAction) => void;
  onCancel: () => void;
  onApplyComparisonCode: (code: string, focusLabel?: string) => void;
}

export interface AiPromptBarHandle {
  getPrompt(): string;
  setNote(message: string): void;
  presentComparison(spec: {
    label: string;
    codeA: string;
    codeB: string;
    provider: 'openai-compat' | 'webllm' | 'algo-fallback';
    repaired?: boolean;
  }): void;
  clearComparison(): void;
  getComparisonState(): AbComparisonState | null;
}

export function mountAiPromptBar(
  container: HTMLElement,
  callbacks: AiPromptBarCallbacks,
): AiPromptBarHandle {
  container.className = 'flex flex-col gap-1.5 min-w-0';

  container.innerHTML = `
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
      <div class="hw-bezel flex-1 rounded flex items-center gap-2 px-2.5 py-1.5 border-cyan-500/30 min-w-0">
        <span class="font-mono text-cyan-400 text-xs select-none shrink-0">&gt;&gt;&gt;</span>
        <input
          id="ai-prompt-input"
          name="ai-prompt"
          data-ai-prompt
          type="text"
          class="bg-transparent flex-1 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none min-w-0"
          placeholder="Prompt: Añade un bajo ácido en F:minor con acid303 o un lead supersaw..."
        />
      </div>
      <div class="flex items-center gap-1.5 font-mono text-[11px] shrink-0">
        <button type="button" data-ai-action="generate" class="hw-btn px-3 py-1.5 rounded bg-cyan-500/20 border-cyan-400/60 text-cyan-200 font-bold">
          GENERATE BLOCK
        </button>
        <button type="button" data-ai-action="mutate" class="hw-btn px-3 py-1.5 rounded text-amber-300">MUTATE</button>
        <button type="button" data-ai-action="append" class="hw-btn px-3 py-1.5 rounded text-slate-200">APPEND</button>
        <button type="button" data-ai-cancel class="hidden hw-btn px-2.5 py-1.5 rounded bg-rose-500/20 border-rose-400/60 text-rose-200 font-bold">
          CANCELAR
        </button>
      </div>
    </div>

    <!-- Live Non-Destructive A/B Audition Bar -->
    <div
      data-ab-bar
      class="hidden hw-bezel rounded px-2.5 py-1 border-amber-400/40 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]"
    >
      <div class="flex items-center gap-2 min-w-0">
        <span class="text-amber-300 font-bold shrink-0">A/B AUDITION</span>
        <span data-ab-meta class="text-slate-300 truncate"></span>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button type="button" data-ab-select="a" class="hw-btn px-2 py-0.5 rounded text-[10px]">A: ORIGINAL</button>
        <button type="button" data-ab-select="b" class="hw-btn px-2 py-0.5 rounded text-[10px]">B: IA</button>
        <span class="text-slate-700 px-0.5">|</span>
        <button type="button" data-ab-accept class="hw-btn px-2 py-0.5 rounded text-[10px] text-emerald-300 border-emerald-500/40">ACEPTAR B</button>
        <button type="button" data-ab-discard class="hw-btn px-2 py-0.5 rounded text-[10px] text-rose-300 border-rose-500/40">DESCARTAR (A)</button>
      </div>
    </div>

    <div class="flex items-center justify-between gap-2 font-mono text-[11px] min-w-0">
      <div data-ai-note role="status" aria-live="polite" class="text-slate-400 truncate min-w-0">
        Tip: Usa los 16 pasos LED en la TFT, el botón ✦ del margen o pide patrones con tus bancos Dexie y sintes DSP activos.
      </div>
      <span
        data-ai-ctx-pill
        class="hidden md:inline-block px-1.5 py-0.5 rounded bg-chassis-950 border border-chassis-700 text-[10px] text-cyan-300/90 shrink-0"
        title="Contexto inyectado automáticamente al prompt de la IA"
      >CTX: 1B · 1 DSP</span>
    </div>
  `;

  const promptInput = container.querySelector<HTMLInputElement>('[data-ai-prompt]')!;
  const cancelBtn = container.querySelector<HTMLButtonElement>('[data-ai-cancel]')!;
  const actionBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-ai-action]'));
  const abBarEl = container.querySelector<HTMLElement>('[data-ab-bar]')!;
  const abMetaEl = container.querySelector<HTMLElement>('[data-ab-meta]')!;
  const abSelectA = container.querySelector<HTMLButtonElement>('[data-ab-select="a"]')!;
  const abSelectB = container.querySelector<HTMLButtonElement>('[data-ab-select="b"]')!;
  const abAcceptBtn = container.querySelector<HTMLButtonElement>('[data-ab-accept]')!;
  const abDiscardBtn = container.querySelector<HTMLButtonElement>('[data-ab-discard]')!;
  const noteEl = container.querySelector<HTMLElement>('[data-ai-note]')!;
  const ctxPillEl = container.querySelector<HTMLElement>('[data-ai-ctx-pill]')!;

  const history: string[] = [];
  let historyIdx = -1;
  let comparison: AbComparisonState | null = null;

  const pushHistory = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (history[history.length - 1] !== clean) {
      history.push(clean);
      if (history.length > 25) history.shift();
    }
    historyIdx = history.length;
  };

  const renderAbUi = () => {
    if (!comparison) {
      abBarEl.classList.add('hidden');
      return;
    }
    abBarEl.classList.remove('hidden');
    abMetaEl.textContent = `${comparison.label} · ${comparison.providerLabel}${comparison.repaired ? ' · AUTO-REPARADO' : ''}`;

    const isA = comparison.active === 'a';
    abSelectA.setAttribute('aria-pressed', String(isA));
    abSelectB.setAttribute('aria-pressed', String(!isA));

    abSelectA.className = isA
      ? 'hw-btn px-2 py-0.5 rounded text-[10px] bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
      : 'hw-btn px-2 py-0.5 rounded text-[10px] text-slate-400';

    abSelectB.className = !isA
      ? 'hw-btn px-2 py-0.5 rounded text-[10px] bg-cyan-500/25 border-cyan-400 text-cyan-200 font-bold'
      : 'hw-btn px-2 py-0.5 rounded text-[10px] text-slate-400';
  };

  for (const btn of actionBtns) {
    btn.addEventListener('click', () => {
      pushHistory(promptInput.value);
      callbacks.onAction(btn.dataset.aiAction as AiAction);
    });
  }

  cancelBtn.addEventListener('click', () => {
    callbacks.onCancel();
  });

  promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      pushHistory(promptInput.value);
      callbacks.onAction('generate');
    } else if (e.key === 'ArrowUp' && history.length > 0) {
      e.preventDefault();
      historyIdx = Math.max(0, historyIdx - 1);
      promptInput.value = history[historyIdx] ?? '';
    } else if (e.key === 'ArrowDown' && history.length > 0) {
      e.preventDefault();
      historyIdx = Math.min(history.length, historyIdx + 1);
      promptInput.value = historyIdx < history.length ? history[historyIdx] : '';
    }
  });

  abSelectA.addEventListener('click', () => {
    if (!comparison || comparison.active === 'a') return;
    comparison.active = 'a';
    renderAbUi();
    callbacks.onApplyComparisonCode(comparison.codeA);
    noteEl.textContent = `Audición A/B: escuchando versión A (Original) antes de ${comparison.label}.`;
  });

  abSelectB.addEventListener('click', () => {
    if (!comparison || comparison.active === 'b') return;
    comparison.active = 'b';
    renderAbUi();
    callbacks.onApplyComparisonCode(comparison.codeB, comparison.label);
    noteEl.textContent = `Audición A/B: escuchando versión B (IA) con ${comparison.label}.`;
  });

  abAcceptBtn.addEventListener('click', () => {
    if (!comparison) return;
    const accepted = comparison;
    comparison = null;
    renderAbUi();
    if (accepted.active !== 'b') {
      callbacks.onApplyComparisonCode(accepted.codeB, accepted.label);
    }
    noteEl.textContent = `Versión B (${accepted.label}) aceptada en la sesión.`;
  });

  abDiscardBtn.addEventListener('click', () => {
    if (!comparison) return;
    const discarded = comparison;
    comparison = null;
    renderAbUi();
    callbacks.onApplyComparisonCode(discarded.codeA);
    noteEl.textContent = `Cambios de IA descartados: restaurada versión A (Original).`;
  });

  // Toggle generating / cancel button state
  appStore.aiConfig.subscribe((cfg) => {
    const busy = cfg.status === 'generating';
    cancelBtn.classList.toggle('hidden', !busy);
    for (const btn of actionBtns) {
      btn.disabled = busy;
      btn.classList.toggle('opacity-50', busy);
    }
  }, true);

  // Live Context Pill reflecting banks + DSP synths + key
  const updateCtxPill = () => {
    const bankCount = Math.max(1, sampleBankManager.banks.value.length);
    const dspCount = pluginRegistry.getActiveDspSynthSummaries().length;
    ctxPillEl.textContent = `CTX: ${bankCount}B · ${dspCount} DSP · ${appStore.key.value}`;
  };
  sampleBankManager.banks.subscribe(updateCtxPill, true);
  pluginRegistry.plugins.subscribe(updateCtxPill, true);
  appStore.key.subscribe(updateCtxPill, true);

  return {
    getPrompt(): string {
      return promptInput.value.trim();
    },
    setNote(message: string): void {
      noteEl.textContent = message;
    },
    presentComparison(spec): void {
      const providerLabel =
        spec.provider === 'openai-compat'
          ? 'OPENAI-COMPAT'
          : spec.provider === 'webllm'
            ? 'WEBGPU'
            : 'ALGO 0MB';
      comparison = {
        label: spec.label,
        codeA: spec.codeA,
        codeB: spec.codeB,
        active: 'b',
        providerLabel,
        repaired: Boolean(spec.repaired),
      };
      renderAbUi();
    },
    clearComparison(): void {
      comparison = null;
      renderAbUi();
    },
    getComparisonState(): AbComparisonState | null {
      return comparison ? { ...comparison } : null;
    },
  };
}
