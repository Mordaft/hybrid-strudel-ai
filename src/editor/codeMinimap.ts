import type { EditorView } from '@codemirror/view';
import type { StemMeta } from '../state/appStore.ts';
import { computeMinimapLines } from './codePatcher.ts';

/**
 * Lightweight High-DPI Canvas minimap synchronized with CodeMirror 6 scroll and stem colors.
 * Redraws strictly on document, stem, scroll, or resize changes (zero idle CPU).
 */
export class CodeMinimap {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly resizeObserver: ResizeObserver;
  private view: EditorView | null = null;
  private stems: StemMeta[] = [];
  private isDragging = false;

  constructor(container: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'w-full h-full cursor-pointer';
    this.canvas.setAttribute('aria-label', 'Minimapa de código');
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.resizeObserver = new ResizeObserver(() => this.draw());
    this.resizeObserver.observe(container);

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.canvas.setPointerCapture(e.pointerId);
      this.scrollToPointer(e.clientY);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.isDragging) {
        this.scrollToPointer(e.clientY);
      }
    });
    const endDrag = (e: PointerEvent) => {
      if (this.isDragging) {
        this.isDragging = false;
        this.canvas.releasePointerCapture?.(e.pointerId);
      }
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  attachView(view: EditorView): void {
    this.view = view;
    this.draw();
  }

  update(stems: StemMeta[]): void {
    this.stems = stems;
    this.draw();
  }

  draw(): void {
    if (!this.ctx || !this.view) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = this.canvas.clientWidth;
    const cssH = this.canvas.clientHeight;
    if (cssW <= 0 || cssH <= 0) return;

    const w = Math.floor(cssW * dpr);
    const h = Math.floor(cssH * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    const ctx = this.ctx;
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, w, h);

    const docText = this.view.state.doc.toString();
    const specs = computeMinimapLines(docText, this.stems);
    const lineStep = Math.max(2 * dpr, Math.min(4 * dpr, (h - 8 * dpr) / Math.max(1, specs.length)));
    const barH = Math.max(1.5 * dpr, lineStep * 0.6);
    const padX = 4 * dpr;
    const drawW = Math.max(4 * dpr, w - padX * 2);

    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i];
      if (spec.lengthRatio <= 0) continue;
      const y = 4 * dpr + i * lineStep;
      if (y > h) break;
      const x = padX + spec.indentRatio * drawW;
      const len = Math.max(2 * dpr, spec.lengthRatio * (drawW - spec.indentRatio * drawW));
      ctx.fillStyle = spec.color;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(x, y, len, barH);
    }
    ctx.globalAlpha = 1;

    // Viewport lens
    const scroller = this.view.scrollDOM;
    const scrollHeight = Math.max(1, scroller.scrollHeight);
    const totalContentH = Math.min(h, Math.max(h * 0.2, specs.length * lineStep));
    const lensTop = (scroller.scrollTop / scrollHeight) * totalContentH;
    const lensH = Math.max(12 * dpr, (scroller.clientHeight / scrollHeight) * totalContentH);

    ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
    ctx.fillRect(0, lensTop, w, lensH);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = dpr;
    ctx.strokeRect(0.5 * dpr, lensTop + 0.5 * dpr, w - dpr, Math.max(4 * dpr, lensH - dpr));
  }

  destroy(): void {
    this.resizeObserver.disconnect();
  }

  private scrollToPointer(clientY: number): void {
    if (!this.view) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const scroller = this.view.scrollDOM;
    scroller.scrollTop = ratio * Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    this.draw();
  }
}
