import type { EditorView } from '@codemirror/view';
import { foldedRanges, foldEffect, unfoldEffect } from '@codemirror/language';
import { appStore, type StemMeta } from '../state/appStore.ts';

export interface StemGutterCallbacks {
  onFocusStem(stem: StemMeta): void;
  onToggleMute(stem: StemMeta): void;
  onToggleSolo(stem: StemMeta): void;
  onMutateStem(stem: StemMeta): void;
}

interface StripRefs {
  orbit: number;
  el: HTMLElement;
  vuLeft: HTMLElement;
  vuRight: HTMLElement;
  foldBtn: HTMLButtonElement;
  stem: StemMeta;
  foldFrom: number;
  foldTo: number;
}

/**
 * Hardware stem rail synchronized pixel-for-pixel to CodeMirror 6 `lineBlockAt()` geometry.
 * Renders stereo VU bars, M/S toggles, quick AI mutate (✦), fold/unfold, and active color accent.
 */
export class StemGutterOverlay {
  private readonly rail: HTMLElement;
  private strips: StripRefs[] = [];
  private view: EditorView | null = null;
  private stems: StemMeta[] = [];

  constructor(
    container: HTMLElement,
    private readonly callbacks: StemGutterCallbacks,
  ) {
    this.rail = container;
    this.rail.className =
      'relative min-w-[88px] w-[5.5rem] shrink-0 bg-chassis-950/95 border-r border-chassis-700 overflow-clip select-none';
  }

  attachView(view: EditorView): void {
    this.view = view;
    this.rebuild(this.stems);
  }

  rebuild(stems: StemMeta[]): void {
    this.stems = stems;
    this.rail.innerHTML = '';
    this.strips = [];

    if (!this.view) return;
    const activeId = appStore.activeStemId.value;
    const doc = this.view.state.doc;

    for (const stem of stems) {
      const safeStart = Math.max(0, Math.min(doc.length, stem.stmtStart));
      const safeEnd = Math.max(safeStart, Math.min(doc.length, stem.stmtEnd));
      const firstLine = doc.lineAt(safeStart);
      const canFold = safeEnd > firstLine.to + 1;
      const isFolded = canFold && this.isRangeFolded(firstLine.to, safeEnd);

      const card = document.createElement('div');
      const isActive = stem.id === activeId;
      card.dataset.stemCard = stem.id;
      card.className =
        `absolute inset-x-0.5 rounded bg-chassis-900/90 border transition-colors duration-100 flex items-stretch overflow-clip cursor-pointer ` +
        (isActive ? 'border-cyan-400/70 bg-chassis-850' : 'border-chassis-700/80 hover:border-slate-500');
      card.style.borderRightWidth = '3px';
      card.style.borderRightColor = stem.color;
      if (isActive) {
        card.style.boxShadow = `inset -2px 0 10px ${stem.color}33`;
      }

      // Dual stereo VU column
      const vuCol = document.createElement('div');
      vuCol.className = 'flex gap-[2px] px-1 py-1 bg-chassis-950/80 shrink-0 items-end';

      const makeVuBar = () => {
        const track = document.createElement('div');
        track.className = 'w-[3px] h-full min-h-[12px] bg-chassis-800 rounded-full overflow-clip flex items-end';
        const fill = document.createElement('div');
        fill.className = 'w-full rounded-full transition-[height] duration-75';
        fill.style.height = '0%';
        fill.style.background = `linear-gradient(to top, #10b981, ${stem.color})`;
        track.appendChild(fill);
        return { track, fill };
      };

      const leftVu = makeVuBar();
      const rightVu = makeVuBar();
      vuCol.append(leftVu.track, rightVu.track);

      // Controls column
      const ctrlCol = document.createElement('div');
      ctrlCol.className = 'flex-1 min-w-0 px-1 py-0.5 flex flex-col justify-between';

      const topRow = document.createElement('div');
      topRow.className = 'flex items-center justify-between gap-0.5 font-mono text-[9px] leading-none';

      const title = document.createElement('span');
      title.className = 'truncate font-bold';
      title.style.color = stem.color;
      title.textContent = stem.id;

      const foldBtn = document.createElement('button');
      foldBtn.type = 'button';
      foldBtn.dataset.stemFold = stem.id;
      foldBtn.className = canFold
        ? 'text-[10px] leading-none text-slate-400 hover:text-cyan-300 px-0.5'
        : 'hidden';
      foldBtn.textContent = isFolded ? '▸' : '▾';
      foldBtn.title = isFolded ? 'Desplegar bloque' : 'Colapsar bloque';
      foldBtn.setAttribute('aria-label', `${isFolded ? 'Desplegar' : 'Colapsar'} ${stem.id}`);
      foldBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleFold(firstLine.to, safeEnd);
      });

      topRow.append(title, foldBtn);

      const btnRow = document.createElement('div');
      btnRow.className = 'flex items-center gap-0.5 font-mono text-[9px]';

      const muteBtn = document.createElement('button');
      muteBtn.type = 'button';
      muteBtn.dataset.stemMute = stem.id;
      muteBtn.textContent = 'M';
      muteBtn.title = `Mute ${stem.id}`;
      muteBtn.className =
        'flex-1 rounded py-[1px] border text-center leading-tight ' +
        (stem.muted
          ? 'bg-rose-500/25 border-rose-500 text-rose-300 font-bold'
          : 'bg-chassis-850 border-chassis-700 text-slate-400 hover:text-white');
      muteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onToggleMute(stem);
      });

      const soloBtn = document.createElement('button');
      soloBtn.type = 'button';
      soloBtn.dataset.stemSolo = stem.id;
      soloBtn.textContent = 'S';
      soloBtn.title = `Solo ${stem.id}`;
      soloBtn.className =
        'flex-1 rounded py-[1px] border text-center leading-tight ' +
        (stem.solo
          ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
          : 'bg-chassis-850 border-chassis-700 text-slate-400 hover:text-white');
      soloBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onToggleSolo(stem);
      });

      const mutateBtn = document.createElement('button');
      mutateBtn.type = 'button';
      mutateBtn.dataset.stemMutate = stem.id;
      mutateBtn.textContent = '✦';
      mutateBtn.title = `Mutar ${stem.id} con IA`;
      mutateBtn.className =
        'px-1 rounded py-[1px] border bg-chassis-850 border-chassis-700 text-cyan-300 hover:border-cyan-400 leading-tight';
      mutateBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onMutateStem(stem);
      });

      btnRow.append(muteBtn, soloBtn, mutateBtn);
      ctrlCol.append(topRow, btnRow);

      card.append(vuCol, ctrlCol);
      card.addEventListener('click', () => {
        this.callbacks.onFocusStem(stem);
      });

      this.rail.appendChild(card);
      this.strips.push({
        orbit: stem.orbit,
        el: card,
        vuLeft: leftVu.fill,
        vuRight: rightVu.fill,
        foldBtn,
        stem,
        foldFrom: firstLine.to,
        foldTo: safeEnd,
      });
    }

    this.syncPositions();
  }

  syncPositions(): void {
    if (!this.view) return;
    const docLen = this.view.state.doc.length;
    const scrollTop = this.view.scrollDOM.scrollTop;

    for (const strip of this.strips) {
      const startPos = Math.max(0, Math.min(docLen, strip.stem.stmtStart));
      const endPos = Math.max(startPos, Math.min(docLen, strip.stem.stmtEnd - 1));
      try {
        const startBlock = this.view.lineBlockAt(startPos);
        const endBlock = this.view.lineBlockAt(endPos);
        const top = Math.round(startBlock.top - scrollTop);
        const rawHeight = Math.round(endBlock.bottom - startBlock.top);
        const height = Math.max(24, rawHeight);

        strip.el.style.top = `${top}px`;
        strip.el.style.height = `${height}px`;
        const isFolded = this.isRangeFolded(strip.foldFrom, strip.foldTo);
        strip.foldBtn.textContent = isFolded ? '▸' : '▾';
        strip.foldBtn.title = isFolded ? 'Desplegar bloque' : 'Colapsar bloque';
        strip.foldBtn.setAttribute('aria-label', `${isFolded ? 'Desplegar' : 'Colapsar'} ${strip.stem.id}`);
      } catch {
        // Ignore transient geometry mismatches during doc replacement
      }
    }
  }

  updateVuLevels(readRms: (orbit: number) => number): void {
    for (const strip of this.strips) {
      const rms = readRms(strip.orbit);
      const pctL = Math.round(rms * 100);
      const pctR = Math.round(Math.min(1, rms * 0.94) * 100);
      strip.vuLeft.style.height = `${pctL}%`;
      strip.vuRight.style.height = `${pctR}%`;
    }
  }

  private isRangeFolded(from: number, to: number): boolean {
    if (!this.view || to <= from) return false;
    let found = false;
    foldedRanges(this.view.state).between(from, to, () => {
      found = true;
    });
    return found;
  }

  private toggleFold(from: number, to: number): void {
    if (!this.view || to <= from) return;
    const folded = this.isRangeFolded(from, to);
    this.view.dispatch({
      effects: folded ? unfoldEffect.of({ from, to }) : foldEffect.of({ from, to }),
    });
    requestAnimationFrame(() => this.syncPositions());
  }
}
