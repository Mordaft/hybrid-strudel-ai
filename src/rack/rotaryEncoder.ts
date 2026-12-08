import { normalizedToScaled, scaledToNormalized } from '../state/controlBus.ts';

export interface RotaryEncoderSpec {
  id: string;
  label: string;
  min: number;
  max: number;
  defaultValue: number;
  curve: 'linear' | 'log';
  unit: string;
  accentColor: string;
  badgeText?: string;
}

export interface RotaryEncoderCallbacks {
  onTurnStart?: () => void;
  onChange: (norm: number, scaled: number) => void;
  onTurnEnd?: (norm: number, scaled: number) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  if (endDeg - startDeg <= 0.5) return '';
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? 0 : 1;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function formatEncoderValue(val: number, unit: string): string {
  const abs = Math.abs(val);
  if (abs >= 1000) return `${(val / 1000).toFixed(2)}k${unit === 'Hz' ? '' : unit}`;
  if (abs >= 100) return `${Math.round(val)}${unit}`;
  if (abs >= 10) return `${val.toFixed(1)}${unit}`;
  return `${val.toFixed(2)}${unit}`;
}

/**
 * Pure SVG + Pointer Events infinite-feel hardware rotary encoder (-135° to +135° LED ring).
 * Supports vertical drag, Shift 5x fine mode, double-click reset, mouse wheel, and arrow keys.
 */
export class RotaryEncoder {
  readonly element: HTMLElement;
  private spec: RotaryEncoderSpec;
  private norm = 0.5;
  private scaled = 0.5;
  private bound = false;

  private readonly dialEl: HTMLElement;
  private readonly valueArcEl: SVGPathElement;
  private readonly pointerLineEl: SVGLineElement;
  private readonly ledDotEl: HTMLElement;
  private readonly badgeEl: HTMLElement;
  private readonly valueEl: HTMLElement;
  private readonly labelEl: HTMLElement;

  private activePointerId: number | null = null;
  private dragStartY = 0;
  private dragStartNorm = 0;
  private wheelTimer: number | undefined;

  constructor(
    spec: RotaryEncoderSpec,
    private readonly callbacks: RotaryEncoderCallbacks,
  ) {
    this.spec = { ...spec };
    this.element = document.createElement('div');
    this.element.className =
      'hw-bezel rounded-md px-1.5 py-1 flex flex-col items-center justify-between gap-0.5 select-none min-w-0';

    const topRow = document.createElement('div');
    topRow.className = 'w-full flex items-center justify-between gap-1 px-0.5';

    this.badgeEl = document.createElement('span');
    this.badgeEl.className = 'font-mono text-[8px] px-1 rounded bg-chassis-850 text-slate-400 leading-tight truncate max-w-[3rem]';

    this.ledDotEl = document.createElement('span');
    this.ledDotEl.className = 'w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-150';

    topRow.append(this.badgeEl, this.ledDotEl);

    this.dialEl = document.createElement('div');
    this.dialEl.className =
      'relative w-11 h-11 sm:w-12 sm:h-12 cursor-ns-resize touch-none focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-full';
    this.dialEl.setAttribute('role', 'slider');
    this.dialEl.setAttribute('tabindex', '0');

    const bgArc = describeArc(32, 32, 24, -135, 135);
    this.dialEl.innerHTML = `
      <svg viewBox="0 0 64 64" class="w-full h-full overflow-visible">
        <path d="${bgArc}" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round" />
        <path data-value-arc d="" fill="none" stroke="#22d3ee" stroke-width="4.5" stroke-linecap="round" />
        <circle cx="32" cy="32" r="17.5" fill="#121822" stroke="#334155" stroke-width="1.5" />
        <circle cx="32" cy="32" r="14" fill="#0d121a" />
        <line data-pointer x1="32" y1="32" x2="32" y2="19" stroke="#f8fafc" stroke-width="2.4" stroke-linecap="round" />
      </svg>
    `;

    this.valueArcEl = this.dialEl.querySelector<SVGPathElement>('[data-value-arc]')!;
    this.pointerLineEl = this.dialEl.querySelector<SVGLineElement>('[data-pointer]')!;

    this.valueEl = document.createElement('div');
    this.valueEl.className = 'font-mono text-[9px] text-slate-200 tabular-nums leading-none';

    this.labelEl = document.createElement('div');
    this.labelEl.className = 'font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400 truncate max-w-full leading-tight';

    this.element.append(topRow, this.dialEl, this.valueEl, this.labelEl);

    this.bindEvents();
    this.configure(spec);
  }

  configure(spec: RotaryEncoderSpec): void {
    this.spec = { ...spec };
    this.labelEl.textContent = spec.label;
    this.dialEl.setAttribute('aria-label', spec.label);
    this.dialEl.setAttribute('aria-valuemin', String(spec.min));
    this.dialEl.setAttribute('aria-valuemax', String(spec.max));
    this.valueArcEl.setAttribute('stroke', spec.accentColor);
    this.valueArcEl.style.filter = `drop-shadow(0 0 4px ${spec.accentColor}66)`;
    this.setValueFromScaled(spec.defaultValue, false, spec.badgeText);
  }

  setValueFromScaled(scaled: number, bound: boolean, badgeText?: string): void {
    this.bound = bound;
    const clamped = Math.min(this.spec.max, Math.max(this.spec.min, scaled));
    this.scaled = clamped;
    this.norm = scaledToNormalized(clamped, this.spec.min, this.spec.max, this.spec.curve);
    this.renderVisuals(badgeText);
  }

  private applyNorm(nextNorm: number): void {
    this.norm = Math.min(1, Math.max(0, nextNorm));
    this.scaled = normalizedToScaled(this.norm, this.spec.min, this.spec.max, this.spec.curve);
    this.bound = true;
    this.renderVisuals();
    this.callbacks.onChange(this.norm, this.scaled);
  }

  private renderVisuals(badgeOverride?: string): void {
    const endDeg = -135 + this.norm * 270;
    this.valueArcEl.setAttribute('d', describeArc(32, 32, 24, -135, endDeg));

    const pInner = polarToCartesian(32, 32, 6, endDeg);
    const pOuter = polarToCartesian(32, 32, 15, endDeg);
    this.pointerLineEl.setAttribute('x1', pInner.x.toFixed(2));
    this.pointerLineEl.setAttribute('y1', pInner.y.toFixed(2));
    this.pointerLineEl.setAttribute('x2', pOuter.x.toFixed(2));
    this.pointerLineEl.setAttribute('y2', pOuter.y.toFixed(2));

    const formatted = formatEncoderValue(this.scaled, this.spec.unit);
    this.valueEl.textContent = formatted;
    this.dialEl.setAttribute('aria-valuenow', String(Number(this.scaled.toFixed(3))));
    this.dialEl.setAttribute('aria-valuetext', formatted);

    const badge = badgeOverride ?? this.spec.badgeText ?? '';
    this.badgeEl.textContent = badge;
    this.badgeEl.classList.toggle('invisible', !badge);

    if (this.bound) {
      this.ledDotEl.style.backgroundColor = this.spec.accentColor;
      this.ledDotEl.style.boxShadow = `0 0 6px ${this.spec.accentColor}`;
    } else {
      this.ledDotEl.style.backgroundColor = '#334155';
      this.ledDotEl.style.boxShadow = 'none';
    }
  }

  private bindEvents(): void {
    this.dialEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      this.activePointerId = e.pointerId;
      this.dragStartY = e.clientY;
      this.dragStartNorm = this.norm;
      this.dialEl.setPointerCapture(e.pointerId);
      this.dialEl.focus();
      this.callbacks.onTurnStart?.();
    });

    this.dialEl.addEventListener('pointermove', (e) => {
      if (this.activePointerId !== e.pointerId) return;
      const sensitivity = e.shiftKey ? 650 : 130;
      const delta = (this.dragStartY - e.clientY) / sensitivity;
      this.applyNorm(this.dragStartNorm + delta);
    });

    const finishDrag = (e: PointerEvent) => {
      if (this.activePointerId !== e.pointerId) return;
      this.activePointerId = null;
      this.dialEl.releasePointerCapture?.(e.pointerId);
      this.callbacks.onTurnEnd?.(this.norm, this.scaled);
    };

    this.dialEl.addEventListener('pointerup', finishDrag);
    this.dialEl.addEventListener('pointercancel', finishDrag);

    this.dialEl.addEventListener('dblclick', () => {
      this.callbacks.onTurnStart?.();
      const defaultNorm = scaledToNormalized(
        this.spec.defaultValue,
        this.spec.min,
        this.spec.max,
        this.spec.curve,
      );
      this.applyNorm(defaultNorm);
      this.callbacks.onTurnEnd?.(this.norm, this.scaled);
    });

    this.dialEl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const step = e.shiftKey ? 0.004 : 0.02;
        const dir = e.deltaY < 0 ? 1 : -1;
        this.callbacks.onTurnStart?.();
        this.applyNorm(this.norm + dir * step);
        window.clearTimeout(this.wheelTimer);
        this.wheelTimer = window.setTimeout(() => {
          this.callbacks.onTurnEnd?.(this.norm, this.scaled);
        }, 180);
      },
      { passive: false },
    );

    this.dialEl.addEventListener('keydown', (e) => {
      let delta = 0;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') delta = e.shiftKey ? 0.005 : 0.025;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') delta = -(e.shiftKey ? 0.005 : 0.025);
      else if (e.key === 'Home') delta = -1;
      else if (e.key === 'End') delta = 1;
      if (delta === 0) return;

      e.preventDefault();
      this.callbacks.onTurnStart?.();
      this.applyNorm(this.norm + delta);
      this.callbacks.onTurnEnd?.(this.norm, this.scaled);
    });
  }
}
