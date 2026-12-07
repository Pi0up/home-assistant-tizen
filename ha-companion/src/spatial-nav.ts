export type Direction = 'up' | 'down' | 'left' | 'right';

const INTERACTIVE_SELECTORS = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="tab"]',
  '[role="switch"]',
  '[role="slider"]',
  '[role="menuitem"]',
  '[tabindex]:not([tabindex="-1"])',
  'ha-icon-button',
  'ha-button',
  'ha-switch',
  'ha-checkbox',
  'ha-entity-toggle',
  'mwc-button',
  'mwc-icon-button',
  'mwc-checkbox',
  'paper-tab',
  'sl-tab',
  'hui-button-card',
  'ha-tile-card',
  'mushroom-entity-card',
  'mushroom-light-card',
  'ha-card[role="button"]',
].join(',');

/**
 * Resolves the deepest focused element across nested Shadow DOM roots.
 */
export function getDeepActiveElement(root: Document | ShadowRoot = document): HTMLElement | null {
  let active = root.activeElement as HTMLElement | null;
  while (active && active.shadowRoot && active.shadowRoot.activeElement) {
    active = active.shadowRoot.activeElement as HTMLElement;
  }
  return active;
}

const MODAL_TAGS = new Set([
  'HA-MORE-INFO-DIALOG',
  'HA-DIALOG',
  'HA-WA-DIALOG',
  'MWC-DIALOG',
  'DIALOG',
]);

function isElementVisible(el: HTMLElement): boolean {
  if (el.getAttribute('aria-hidden') === 'true') {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width >= 6 && rect.height >= 6;
}

/**
 * Finds the top-most open Home Assistant modal/dialog (if any) by traversing Shadow DOM.
 */
export function findActiveDialog(root: Document | ShadowRoot | Element = document): HTMLElement | null {
  let found: HTMLElement | null = null;

  const walk = (node: Document | ShadowRoot | Element) => {
    const children = node instanceof Document ? [node.documentElement] : Array.from(node.children);
    for (const child of children) {
      if (!(child instanceof HTMLElement)) continue;
      if (MODAL_TAGS.has(child.tagName)) {
        const isOpen =
          child.hasAttribute('open') ||
          (child as HTMLElement & { open?: boolean }).open === true ||
          isElementVisible(child);
        if (isOpen && isElementVisible(child)) {
          found = child;
        }
      }
      if (child.shadowRoot) {
        walk(child.shadowRoot);
      }
      walk(child);
    }
  };

  walk(root);
  return found;
}

/**
 * Recursively collects visible interactive elements across nested Shadow DOM roots.
 */
export function collectInteractiveElements(root: Document | ShadowRoot | Element = document): HTMLElement[] {
  const results: HTMLElement[] = [];
  const seen = new Set<HTMLElement>();

  const walk = (node: Document | ShadowRoot | Element) => {
    const scope = node instanceof Document ? node.body : node;
    if (!scope) return;

    const elements = scope.querySelectorAll<HTMLElement>('*');
    for (const el of elements) {
      if (el.id?.startsWith('ha-tizen-')) {
        continue;
      }
      if (!seen.has(el) && el.matches(INTERACTIVE_SELECTORS) && isElementVisible(el)) {
        seen.add(el);
        results.push(el);
      }
      if (el.shadowRoot) {
        walk(el.shadowRoot);
      }
    }
  };

  if (root instanceof HTMLElement && root.shadowRoot) {
    walk(root.shadowRoot);
  }
  walk(root);
  return results;
}

/**
 * Computes the best next interactive candidate in a given direction.
 */
export function pickDirectionalCandidate(
  current: HTMLElement,
  candidates: HTMLElement[],
  direction: Direction,
): HTMLElement | null {
  const currentRect = current.getBoundingClientRect();
  const cx = currentRect.left + currentRect.width / 2;
  const cy = currentRect.top + currentRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    if (candidate === current) continue;
    // Skip nested descendants/ancestors with nearly identical bounds
    if (current.contains(candidate) || candidate.contains(current)) continue;

    const rect = candidate.getBoundingClientRect();
    const tx = rect.left + rect.width / 2;
    const ty = rect.top + rect.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let secondary = 0;

    if (direction === 'right') {
      if (dx <= 6) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -6) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === 'down') {
      if (dy <= 6) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else {
      if (dy >= -6) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    const score = primary + secondary * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}

export class SpatialNavigator {
  private enabled = true;
  private activeElement: HTMLElement | null = null;
  private ringEl: HTMLDivElement;
  private rafId: number | null = null;

  constructor() {
    this.ringEl = document.createElement('div');
    this.ringEl.id = 'ha-tizen-focus-ring';
    Object.assign(this.ringEl.style, {
      position: 'fixed',
      zIndex: '2147483645',
      pointerEvents: 'none',
      border: '4px solid #38bdf8',
      borderRadius: '14px',
      boxShadow: '0 0 0 3px rgba(6, 33, 52, 0.75), 0 0 24px rgba(56, 189, 248, 0.7)',
      transition: 'top 90ms ease, left 90ms ease, width 90ms ease, height 90ms ease, opacity 120ms ease',
      opacity: '0',
      boxSizing: 'border-box',
    });
    document.documentElement.appendChild(this.ringEl);
    window.addEventListener('scroll', this.scheduleRingUpdate, true);
    window.addEventListener('resize', this.scheduleRingUpdate);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.ringEl.style.opacity = '0';
    } else if (this.activeElement && this.activeElement.isConnected) {
      this.updateRing();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public move(direction: Direction): boolean {
    if (!this.enabled) return false;

    const deepActive = getDeepActiveElement();
    if (deepActive && (deepActive.tagName === 'INPUT' || deepActive.tagName === 'TEXTAREA')) {
      // Allow horizontal caret movement inside text inputs, but let Up/Down jump between fields
      if (direction === 'left' || direction === 'right') {
        return false;
      }
      this.activeElement = deepActive;
      deepActive.blur();
    }

    const modal = findActiveDialog(document);
    const scope: Document | HTMLElement = modal ?? document;
    const candidates = collectInteractiveElements(scope);
    if (candidates.length === 0) {
      this.ringEl.style.opacity = '0';
      return false;
    }

    if (!this.activeElement || !this.activeElement.isConnected || !candidates.includes(this.activeElement)) {
      this.focusElement(candidates[0]);
      return true;
    }

    const next = pickDirectionalCandidate(this.activeElement, candidates, direction);
    if (next) {
      this.focusElement(next);
      return true;
    }

    // Fallback scroll when reaching the vertical edge of the viewport
    if (direction === 'down') {
      window.scrollBy({ top: 240, behavior: 'smooth' });
      this.scheduleRingUpdate();
      return true;
    }
    if (direction === 'up') {
      window.scrollBy({ top: -240, behavior: 'smooth' });
      this.scheduleRingUpdate();
      return true;
    }

    return false;
  }

  public activate(): boolean {
    if (!this.enabled) {
      return false;
    }

    const deepActive = getDeepActiveElement();
    if (!this.activeElement && deepActive) {
      this.activeElement = deepActive;
    }
    if (!this.activeElement || !this.activeElement.isConnected) {
      return false;
    }

    const el = this.activeElement;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      el.focus();
      el.click();
      return true;
    }

    el.click();
    this.scheduleRingUpdate();
    return true;
  }

  public back(): boolean {
    const deepActive = getDeepActiveElement();
    if (deepActive && (deepActive.tagName === 'INPUT' || deepActive.tagName === 'TEXTAREA')) {
      deepActive.blur();
      return true;
    }

    const modal = findActiveDialog(document);
    if (modal) {
      const closeBtn =
        modal.shadowRoot?.querySelector<HTMLElement>('[dialogAction="close"], ha-icon-button[label*="Close" i], .close') ??
        modal.querySelector<HTMLElement>('[dialogAction="close"]');
      if (closeBtn) {
        closeBtn.click();
      } else {
        modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true, composed: true }));
      }
      this.activeElement = null;
      this.ringEl.style.opacity = '0';
      return true;
    }
    if (window.history.length > 1) {
      window.history.back();
      return true;
    }
    return false;
  }

  public destroy(): void {
    window.removeEventListener('scroll', this.scheduleRingUpdate, true);
    window.removeEventListener('resize', this.scheduleRingUpdate);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.ringEl.remove();
  }

  private focusElement(el: HTMLElement): void {
    this.activeElement = el;
    try {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    } catch {
      el.scrollIntoView(false);
    }
    try {
      el.focus({ preventScroll: true });
    } catch {
      // Some custom cards are not natively focusable
    }
    this.updateRing();
  }

  private scheduleRingUpdate = (): void => {
    if (!this.enabled || !this.activeElement) return;
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.updateRing();
    });
  };

  private updateRing(): void {
    if (!this.enabled || !this.activeElement || !this.activeElement.isConnected) {
      this.ringEl.style.opacity = '0';
      return;
    }
    const rect = this.activeElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      this.ringEl.style.opacity = '0';
      return;
    }
    const pad = 4;
    this.ringEl.style.top = `${Math.max(0, rect.top - pad)}px`;
    this.ringEl.style.left = `${Math.max(0, rect.left - pad)}px`;
    this.ringEl.style.width = `${rect.width + pad * 2}px`;
    this.ringEl.style.height = `${rect.height + pad * 2}px`;
    this.ringEl.style.opacity = '1';
  }
}
