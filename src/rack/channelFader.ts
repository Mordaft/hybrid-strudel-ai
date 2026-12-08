import type { StemMeta } from '../state/appStore.ts';

export interface ChannelFaderCallbacks {
  onFocusStem: (stem: StemMeta) => void;
  onGainChange: (stem: StemMeta, gain: number) => void;
  onToggleMute: (stem: StemMeta) => void;
  onToggleSolo: (stem: StemMeta) => void;
}

const MAX_GAIN = 1.2;

/**
 * Hardware vertical channel fader strip with integrated stereo-feel VU meter,
 * anodized fader cap, focus badge, and Mute/Solo buttons.
 */
export class ChannelFader {
  readonly element: HTMLElement;
  private stem: StemMeta;
  private activePointerId: number | null = null;

  private readonly headerBtn: HTMLButtonElement;
  private readonly trackEl: HTMLElement;
  private readonly fillEl: HTMLElement;
  private readonly capEl: HTMLElement;
  private readonly vuFillEl: HTMLElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly soloBtn: HTMLButtonElement;

  constructor(
    initialStem: StemMeta,
    isFocused: boolean,
    private readonly callbacks: ChannelFaderCallbacks,
  ) {
    this.stem = initialStem;
    this.element = document.createElement('div');
    this.element.className =
      'hw-bezel rounded p-1.5 flex flex-col items-center justify-between gap-1 min-h-0 min-w-0 select-none';

    this.headerBtn = document.createElement('button');
    this.headerBtn.type = 'button';
    this.headerBtn.className =
      'w-full font-mono text-[9px] font-bold tracking-wider truncate rounded py-0.5 border transition-colors';
    this.headerBtn.addEventListener('click', () => this.callbacks.onFocusStem(this.stem));

    const bodyRow = document.createElement('div');
    bodyRow.className = 'w-full flex-1 min-h-[4.5rem] flex items-stretch justify-center gap-1.5 px-0.5';

    // Fader slot
    this.trackEl = document.createElement('div');
    this.trackEl.className =
      'relative w-5 flex-1 bg-chassis-950 rounded border border-chassis-700 cursor-ns-resize touch-none flex items-end justify-center focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400';
    this.trackEl.setAttribute('role', 'slider');
    this.trackEl.setAttribute('tabindex', '0');
    this.trackEl.setAttribute('aria-orientation', 'vertical');
    this.trackEl.setAttribute('aria-valuemin', '0');
    this.trackEl.setAttribute('aria-valuemax', '120');

    // Center rail slot line
    const rail = document.createElement('div');
    rail.className = 'absolute inset-y-1.5 w-[2px] bg-slate-800 rounded-full pointer-events-none';

    this.fillEl = document.createElement('div');
    this.fillEl.className = 'absolute bottom-1 w-1.5 rounded-full pointer-events-none opacity-85';

    this.capEl = document.createElement('div');
    this.capEl.className =
      'absolute inset-x-0.5 h-3 -translate-y-1/2 rounded-sm bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 border border-slate-950 shadow pointer-events-none flex items-center justify-center';
    const capLine = document.createElement('span');
    capLine.className = 'w-3 h-[1.5px] bg-slate-950';
    this.capEl.appendChild(capLine);

    this.trackEl.append(rail, this.fillEl, this.capEl);

    // Adjacent vertical VU meter
    const vuTrack = document.createElement('div');
    vuTrack.className =
      'w-2 bg-chassis-950 rounded-full border border-chassis-700 overflow-clip flex items-end p-[1px]';
    this.vuFillEl = document.createElement('div');
    this.vuFillEl.className = 'w-full rounded-full transition-[height] duration-75';
    this.vuFillEl.style.height = '0%';
    vuTrack.appendChild(this.vuFillEl);

    bodyRow.append(this.trackEl, vuTrack);

    // Bottom M/S micro row
    const msRow = document.createElement('div');
    msRow.className = 'grid grid-cols-2 gap-1 w-full font-mono text-[9px]';

    this.muteBtn = document.createElement('button');
    this.muteBtn.type = 'button';
    this.muteBtn.textContent = 'M';
    this.muteBtn.addEventListener('click', () => this.callbacks.onToggleMute(this.stem));

    this.soloBtn = document.createElement('button');
    this.soloBtn.type = 'button';
    this.soloBtn.textContent = 'S';
    this.soloBtn.addEventListener('click', () => this.callbacks.onToggleSolo(this.stem));

    msRow.append(this.muteBtn, this.soloBtn);
    this.element.append(this.headerBtn, bodyRow, msRow);

    this.bindEvents();
    this.updateStem(initialStem, isFocused);
  }

  get orbit(): number {
    return this.stem.orbit;
  }

  updateStem(stem: StemMeta, isFocused: boolean): void {
    this.stem = stem;
    this.headerBtn.textContent = stem.label;
    this.headerBtn.style.color = stem.color;
    this.headerBtn.className =
      'w-full font-mono text-[9px] font-bold tracking-wider truncate rounded py-0.5 border transition-colors ' +
      (isFocused ? 'bg-chassis-800 border-cyan-400/60' : 'border-transparent hover:bg-chassis-850');

    this.trackEl.setAttribute('aria-label', `Fader ${stem.label}`);
    this.trackEl.dataset.channelFader = stem.id;
    this.muteBtn.dataset.orbitMute = stem.id;
    this.soloBtn.dataset.orbitSolo = stem.id;

    this.muteBtn.className = `hw-btn rounded py-0.5 ${
      stem.muted ? 'border-rose-500 bg-rose-500/20 text-rose-300 font-bold' : 'text-slate-400'
    }`;
    this.soloBtn.className = `hw-btn rounded py-0.5 ${
      stem.solo ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-bold' : 'text-slate-400'
    }`;

    this.fillEl.style.backgroundColor = stem.color;
    this.fillEl.style.boxShadow = `0 0 8px ${stem.color}66`;
    this.vuFillEl.style.background = `linear-gradient(to top, #10b981, ${stem.color})`;
    this.renderGainPosition(stem.gain);
  }

  updateVu(rms: number): void {
    this.vuFillEl.style.height = `${Math.round(Math.min(1, Math.max(0, rms)) * 100)}%`;
  }

  private renderGainPosition(gain: number): void {
    const norm = Math.min(1, Math.max(0, gain / MAX_GAIN));
    const topPct = 10 + (1 - norm) * 80;
    const fillPct = norm * 88;
    this.capEl.style.top = `${topPct.toFixed(1)}%`;
    this.fillEl.style.height = `${fillPct.toFixed(1)}%`;
    this.trackEl.setAttribute('aria-valuenow', String(Math.round(gain * 100)));
  }

  private setFromClientY(clientY: number): void {
    const rect = this.trackEl.getBoundingClientRect();
    if (rect.height <= 0) return;
    const pad = rect.height * 0.08;
    const usable = Math.max(1, rect.height - pad * 2);
    const norm = Math.min(1, Math.max(0, 1 - (clientY - rect.top - pad) / usable));
    const gain = Number((norm * MAX_GAIN).toFixed(3));
    this.stem.gain = gain;
    this.renderGainPosition(gain);
    this.callbacks.onGainChange(this.stem, gain);
  }

  private bindEvents(): void {
    this.trackEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      this.activePointerId = e.pointerId;
      this.trackEl.setPointerCapture(e.pointerId);
      this.trackEl.focus();
      this.setFromClientY(e.clientY);
    });

    this.trackEl.addEventListener('pointermove', (e) => {
      if (this.activePointerId !== e.pointerId) return;
      this.setFromClientY(e.clientY);
    });

    const stopDrag = (e: PointerEvent) => {
      if (this.activePointerId !== e.pointerId) return;
      this.activePointerId = null;
      this.trackEl.releasePointerCapture?.(e.pointerId);
    };

    this.trackEl.addEventListener('pointerup', stopDrag);
    this.trackEl.addEventListener('pointercancel', stopDrag);

    this.trackEl.addEventListener('dblclick', () => {
      this.stem.gain = 0.85;
      this.renderGainPosition(0.85);
      this.callbacks.onGainChange(this.stem, 0.85);
    });

    this.trackEl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = (e.deltaY < 0 ? 1 : -1) * (e.shiftKey ? 0.01 : 0.04);
        const next = Math.min(MAX_GAIN, Math.max(0, this.stem.gain + delta));
        this.stem.gain = next;
        this.renderGainPosition(next);
        this.callbacks.onGainChange(this.stem, next);
      },
      { passive: false },
    );

    this.trackEl.addEventListener('keydown', (e) => {
      let delta = 0;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') delta = 0.05;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') delta = -0.05;
      if (delta === 0) return;
      e.preventDefault();
      const next = Math.min(MAX_GAIN, Math.max(0, this.stem.gain + delta));
      this.stem.gain = next;
      this.renderGainPosition(next);
      this.callbacks.onGainChange(this.stem, next);
    });
  }
}
