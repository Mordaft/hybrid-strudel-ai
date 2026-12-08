export interface PerfPadConfig {
  id: string;
  label: string;
  sublabel?: string;
  mode: 'toggle' | 'momentary';
  accentColor: string;
  onPress?: () => void;
  onRelease?: () => void;
  onToggle?: () => void;
}

/**
 * Hardware tactile performance pad supporting latch toggle (MUTE / SOLO)
 * and stick-proof momentary hold (ROLL / STUTTER) across pointer, touch, and keyboard.
 */
export class PerfPad {
  readonly element: HTMLButtonElement;
  private active = false;
  private heldPointerId: number | null = null;
  private heldByKey = false;

  constructor(private readonly config: PerfPadConfig) {
    this.element = document.createElement('button');
    this.element.type = 'button';
    this.element.dataset.perfPad = config.id;
    this.element.className =
      'hw-btn rounded-md px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 font-mono select-none touch-none transition-all duration-75 min-w-0';

    const mainLabel = document.createElement('span');
    mainLabel.className = 'text-[9px] font-bold tracking-wider leading-none truncate max-w-full';
    mainLabel.textContent = config.label;
    this.element.appendChild(mainLabel);

    if (config.sublabel) {
      const sub = document.createElement('span');
      sub.className = 'text-[8px] text-slate-400 leading-none';
      sub.textContent = config.sublabel;
      this.element.appendChild(sub);
    }

    this.bindEvents();
    this.renderState();
  }

  setActive(next: boolean): void {
    if (this.active === next) return;
    this.active = next;
    this.renderState();
  }

  private renderState(): void {
    const color = this.config.accentColor;
    if (this.active) {
      this.element.style.borderColor = color;
      this.element.style.color = color;
      this.element.style.background = `linear-gradient(180deg, ${color}2e 0%, ${color}14 100%)`;
      this.element.style.boxShadow = `inset 0 1px 0 rgba(255,255,255,0.14), 0 0 12px ${color}55`;
      this.element.setAttribute('aria-pressed', 'true');
    } else {
      this.element.style.borderColor = '';
      this.element.style.color = '#cbd5e1';
      this.element.style.background = '';
      this.element.style.boxShadow = '';
      this.element.setAttribute('aria-pressed', 'false');
    }
  }

  private engageMomentary(): void {
    if (this.active) return;
    this.active = true;
    this.renderState();
    this.config.onPress?.();
  }

  private releaseMomentary(): void {
    if (!this.active && this.heldPointerId === null && !this.heldByKey) return;
    this.heldPointerId = null;
    this.heldByKey = false;
    if (this.active) {
      this.active = false;
      this.renderState();
      this.config.onRelease?.();
    }
  }

  private bindEvents(): void {
    if (this.config.mode === 'toggle') {
      this.element.addEventListener('click', () => {
        this.config.onToggle?.();
      });
      return;
    }

    this.element.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      this.heldPointerId = e.pointerId;
      this.element.setPointerCapture?.(e.pointerId);
      this.engageMomentary();
    });

    const endPointer = (e: PointerEvent) => {
      if (this.heldPointerId === e.pointerId) {
        this.element.releasePointerCapture?.(e.pointerId);
        this.releaseMomentary();
      }
    };

    this.element.addEventListener('pointerup', endPointer);
    this.element.addEventListener('pointercancel', endPointer);
    this.element.addEventListener('lostpointercapture', () => this.releaseMomentary());
    this.element.addEventListener('blur', () => this.releaseMomentary());

    this.element.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this.heldByKey = true;
        this.engageMomentary();
      }
    });

    this.element.addEventListener('keyup', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this.releaseMomentary();
      }
    });
  }
}
