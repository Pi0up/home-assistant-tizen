export const TIZEN_REMOTE_KEYS = [
  'ColorF0Red',
  'ColorF1Green',
  'ColorF2Yellow',
  'ColorF3Blue',
  'ChannelUp',
  'ChannelDown',
] as const;

export const KEY_CODES = {
  ENTER: 13,
  ESCAPE: 27,
  LEFT: 37,
  UP: 38,
  RIGHT: 39,
  DOWN: 40,
  COLOR_RED: 403,
  COLOR_GREEN: 404,
  COLOR_YELLOW: 405,
  COLOR_BLUE: 406,
  CHANNEL_UP: 427,
  CHANNEL_DOWN: 428,
  RETURN: 10009,
} as const;

export function registerTizenRemoteKeys(): void {
  const inputDevice = window.tizen?.tvinputdevice;
  if (!inputDevice) {
    return;
  }
  for (const keyName of TIZEN_REMOTE_KEYS) {
    try {
      inputDevice.registerKey(keyName);
    } catch {
      // Ignore keys unsupported by a specific TV model
    }
  }
}

export function exitTizenApp(): void {
  try {
    window.tizen?.application?.getCurrentApplication().exit();
  } catch {
    // No-op outside Tizen runtime
  }
}

function isVisibleFocusable(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function getVisibleFocusables(container: ParentNode): HTMLElement[] {
  const nodes = Array.from(container.querySelectorAll<HTMLElement>('.focusable'));
  return nodes.filter(isVisibleFocusable);
}

type Direction = 'up' | 'down' | 'left' | 'right';

export function findNextFocusable(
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
    const rect = candidate.getBoundingClientRect();
    const tx = rect.left + rect.width / 2;
    const ty = rect.top + rect.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let secondary = 0;

    if (direction === 'right') {
      if (dx <= 4) continue;
      // Keep horizontal navigation on the same visual row
      if (Math.abs(dy) > Math.max(currentRect.height, rect.height) * 0.9) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -4) continue;
      if (Math.abs(dy) > Math.max(currentRect.height, rect.height) * 0.9) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === 'down') {
      if (rect.top < currentRect.bottom - 4) continue;
      primary = rect.top - currentRect.bottom;
      // From a wide element (e.g. full-width input/toggle), prefer the left-aligned primary control
      secondary =
        currentRect.width > rect.width * 1.5
          ? Math.abs(rect.left - currentRect.left) * 0.35
          : Math.abs(dx);
    } else {
      if (rect.bottom > currentRect.top + 4) continue;
      primary = currentRect.top - rect.bottom;
      secondary =
        currentRect.width > rect.width * 1.5
          ? Math.abs(rect.left - currentRect.left) * 0.35
          : Math.abs(dx);
    }

    const score = primary * 2 + secondary;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}

export function attachSetupDpad(
  container: HTMLElement,
  onBack: () => void,
): () => void {
  const handleKeyDown = (event: KeyboardEvent) => {
    const code = event.keyCode;
    const active = document.activeElement as HTMLElement | null;

    if (code === KEY_CODES.RETURN || code === KEY_CODES.ESCAPE) {
      event.preventDefault();
      if (active && active.tagName === 'INPUT') {
        active.blur();
      } else {
        onBack();
      }
      return;
    }

    let direction: Direction | null = null;
    if (code === KEY_CODES.UP || event.key === 'ArrowUp') direction = 'up';
    else if (code === KEY_CODES.DOWN || event.key === 'ArrowDown') direction = 'down';
    else if (code === KEY_CODES.LEFT || event.key === 'ArrowLeft') direction = 'left';
    else if (code === KEY_CODES.RIGHT || event.key === 'ArrowRight') direction = 'right';

    if (!direction) {
      return;
    }

    // Allow horizontal caret movement inside text inputs when text is present
    if (active && active.tagName === 'INPUT' && (direction === 'left' || direction === 'right')) {
      return;
    }

    const focusables = getVisibleFocusables(container);
    if (focusables.length === 0) {
      return;
    }

    event.preventDefault();

    if (!active || !focusables.includes(active)) {
      focusables[0].focus();
      return;
    }

    const next = findNextFocusable(active, focusables, direction);
    if (next) {
      next.focus();
      next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}
