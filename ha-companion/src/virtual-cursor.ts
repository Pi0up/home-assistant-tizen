import type { Direction } from './spatial-nav';

export function clampCoordinate(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeCursorStep(repeatCount: number, baseStep = 18, maxStep = 64): number {
  const factor = 1 + Math.min(repeatCount, 12) * 0.25;
  return Math.min(maxStep, Math.round(baseStep * factor));
}

/**
 * Resolves the deepest element at viewport coordinates (x, y) across nested Shadow Roots.
 */
export function deepElementFromPoint(x: number, y: number, root: Document | ShadowRoot = document): Element | null {
  let el: Element | null = root.elementFromPoint(x, y);
  while (el && el.shadowRoot) {
    const inner = el.shadowRoot.elementFromPoint(x, y);
    if (!inner || inner === el) {
      break;
    }
    el = inner;
  }
  return el;
}

export class VirtualCursor {
  private enabled = false;
  private x: number;
  private y: number;
  private lastDirection: Direction | null = null;
  private repeatCount = 0;
  private lastMoveAt = 0;
  private cursorEl: HTMLDivElement;

  constructor() {
    this.x = Math.round((window.innerWidth || 1920) / 2);
    this.y = Math.round((window.innerHeight || 1080) / 2);

    this.cursorEl = document.createElement('div');
    this.cursorEl.id = 'ha-tizen-virtual-cursor';
    Object.assign(this.cursorEl.style, {
      position: 'fixed',
      zIndex: '2147483647',
      width: '28px',
      height: '28px',
      borderRadius: '50%',
      background: 'rgba(24, 188, 242, 0.92)',
      border: '3px solid #ffffff',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.55)',
      pointerEvents: 'none',
      transform: 'translate(-50%, -50%)',
      transition: 'left 45ms linear, top 45ms linear, opacity 120ms ease',
      opacity: '0',
    });
    document.documentElement.appendChild(this.cursorEl);
    this.render();
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.cursorEl.style.opacity = enabled ? '1' : '0';
    if (enabled) {
      this.x = clampCoordinate(this.x, 8, Math.max(8, window.innerWidth - 8));
      this.y = clampCoordinate(this.y, 8, Math.max(8, window.innerHeight - 8));
      this.render();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  public move(direction: Direction): void {
    if (!this.enabled) return;

    const now = Date.now();
    if (this.lastDirection === direction && now - this.lastMoveAt < 220) {
      this.repeatCount += 1;
    } else {
      this.repeatCount = 0;
      this.lastDirection = direction;
    }
    this.lastMoveAt = now;

    const step = computeCursorStep(this.repeatCount);
    const maxX = Math.max(8, (window.innerWidth || 1920) - 8);
    const maxY = Math.max(8, (window.innerHeight || 1080) - 8);

    if (direction === 'left') this.x = clampCoordinate(this.x - step, 8, maxX);
    if (direction === 'right') this.x = clampCoordinate(this.x + step, 8, maxX);
    if (direction === 'up') this.y = clampCoordinate(this.y - step, 8, maxY);
    if (direction === 'down') this.y = clampCoordinate(this.y + step, 8, maxY);

    // Auto-scroll near top/bottom edges
    const edgeMargin = 80;
    if (this.y >= maxY - edgeMargin && direction === 'down') {
      window.scrollBy({ top: 180, behavior: 'smooth' });
    } else if (this.y <= edgeMargin && direction === 'up') {
      window.scrollBy({ top: -180, behavior: 'smooth' });
    }

    this.render();
  }

  public click(): boolean {
    if (!this.enabled) return false;

    const target = deepElementFromPoint(this.x, this.y) as HTMLElement | null;
    if (!target) return false;

    // Brief visual pulse on click
    this.cursorEl.style.transform = 'translate(-50%, -50%) scale(0.75)';
    setTimeout(() => {
      this.cursorEl.style.transform = 'translate(-50%, -50%) scale(1)';
    }, 110);

    const commonInit: MouseEventInit = {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX: this.x,
      clientY: this.y,
      view: window,
    };

    target.dispatchEvent(new MouseEvent('mousedown', commonInit));
    target.dispatchEvent(new MouseEvent('mouseup', commonInit));
    if (typeof target.click === 'function') {
      target.click();
    } else {
      target.dispatchEvent(new MouseEvent('click', commonInit));
    }
    return true;
  }

  public destroy(): void {
    this.cursorEl.remove();
  }

  private render(): void {
    this.cursorEl.style.left = `${this.x}px`;
    this.cursorEl.style.top = `${this.y}px`;
  }
}
