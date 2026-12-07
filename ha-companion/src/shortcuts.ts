import type { Direction, SpatialNavigator } from './spatial-nav';
import type { VirtualCursor } from './virtual-cursor';
import type { SidebarController } from './sidebar';
import type { HelpOverlay } from './help-overlay';
import { t } from './i18n';

export const REMOTE_KEY_CODES = {
  ENTER: 13,
  ESCAPE: 27,
  PAGE_UP: 33,
  PAGE_DOWN: 34,
  LEFT: 37,
  UP: 38,
  RIGHT: 39,
  DOWN: 40,
  F1: 112,
  F2: 113,
  F3: 114,
  F4: 115,
  COLOR_RED: 403,
  COLOR_GREEN: 404,
  COLOR_YELLOW: 405,
  COLOR_BLUE: 406,
  CHANNEL_UP: 427,
  CHANNEL_DOWN: 428,
  RETURN: 10009,
  IME_DONE: 65376,
  IME_CANCEL: 65385,
} as const;

/**
 * Finds Lovelace view tabs inside Home Assistant's Shadow DOM and clicks the next/previous tab.
 */
export function switchLovelaceView(delta: 1 | -1): boolean {
  const findTabs = (root: Document | ShadowRoot | Element): HTMLElement[] => {
    const tabs: HTMLElement[] = [];
    const walk = (node: Document | ShadowRoot | Element) => {
      const scope = node instanceof Document ? node.body : node;
      if (!scope) return;
      const all = scope.querySelectorAll<HTMLElement>('*');
      for (const el of all) {
        if (
          el.matches('paper-tab, sl-tab, ha-tab, [role="tab"]') &&
          el.getBoundingClientRect().width > 0
        ) {
          tabs.push(el);
        }
        if (el.shadowRoot) {
          walk(el.shadowRoot);
        }
      }
    };
    walk(root);
    return tabs;
  };

  const tabs = findTabs(document);
  if (tabs.length < 2) {
    return false;
  }

  let currentIdx = tabs.findIndex(
    (tab) =>
      tab.getAttribute('aria-selected') === 'true' ||
      tab.hasAttribute('active') ||
      tab.classList.contains('iron-selected'),
  );
  if (currentIdx === -1) {
    currentIdx = 0;
  }

  const nextIdx = (currentIdx + delta + tabs.length) % tabs.length;
  tabs[nextIdx].click();
  return true;
}

export interface ShortcutDeps {
  spatial: SpatialNavigator;
  cursor: VirtualCursor;
  sidebar: SidebarController;
  overlay: HelpOverlay;
}

export function attachRemoteShortcuts(deps: ShortcutDeps): () => void {
  const { spatial, cursor, sidebar, overlay } = deps;

  const onKeyDown = (event: KeyboardEvent) => {
    const code = event.keyCode;
    const key = event.key;

    // Color Red / F1 -> Reload dashboard
    if (code === REMOTE_KEY_CODES.COLOR_RED || code === REMOTE_KEY_CODES.F1) {
      event.preventDefault();
      overlay.showToast(t('reloading'), 1500);
      setTimeout(() => window.location.reload(), 200);
      return;
    }

    // Color Green / F2 -> Toggle Sidebar
    if (code === REMOTE_KEY_CODES.COLOR_GREEN || code === REMOTE_KEY_CODES.F2) {
      event.preventDefault();
      const hidden = sidebar.toggle();
      overlay.showToast(hidden ? t('sidebarHidden') : t('sidebarShown'));
      return;
    }

    // Color Yellow / F3 -> Toggle Help Legend
    if (code === REMOTE_KEY_CODES.COLOR_YELLOW || code === REMOTE_KEY_CODES.F3) {
      event.preventDefault();
      overlay.toggleLegend();
      return;
    }

    // Color Blue / F4 -> Toggle Spatial D-pad <-> Virtual Cursor
    if (code === REMOTE_KEY_CODES.COLOR_BLUE || code === REMOTE_KEY_CODES.F4) {
      event.preventDefault();
      const enableCursor = !cursor.isEnabled();
      cursor.setEnabled(enableCursor);
      spatial.setEnabled(!enableCursor);
      overlay.showToast(enableCursor ? t('modeCursor') : t('modeDpad'));
      return;
    }

    // Channel Up / PageUp -> Next Lovelace view
    if (code === REMOTE_KEY_CODES.CHANNEL_UP || code === REMOTE_KEY_CODES.PAGE_UP) {
      if (switchLovelaceView(1)) {
        event.preventDefault();
      }
      return;
    }

    // Channel Down / PageDown -> Previous Lovelace view
    if (code === REMOTE_KEY_CODES.CHANNEL_DOWN || code === REMOTE_KEY_CODES.PAGE_DOWN) {
      if (switchLovelaceView(-1)) {
        event.preventDefault();
      }
      return;
    }

    // Samsung TV virtual keyboard Done (65376) -> move smoothly to next input/button (e.g. Login -> Password)
    if (code === REMOTE_KEY_CODES.IME_DONE) {
      event.preventDefault();
      spatial.move('down');
      return;
    }

    // Back / Return / Escape / IME Cancel
    if (
      code === REMOTE_KEY_CODES.RETURN ||
      code === REMOTE_KEY_CODES.ESCAPE ||
      code === REMOTE_KEY_CODES.IME_CANCEL ||
      key === 'Escape'
    ) {
      if (spatial.back()) {
        event.preventDefault();
      }
      return;
    }

    // Directional arrows
    let direction: Direction | null = null;
    if (code === REMOTE_KEY_CODES.UP || key === 'ArrowUp') direction = 'up';
    else if (code === REMOTE_KEY_CODES.DOWN || key === 'ArrowDown') direction = 'down';
    else if (code === REMOTE_KEY_CODES.LEFT || key === 'ArrowLeft') direction = 'left';
    else if (code === REMOTE_KEY_CODES.RIGHT || key === 'ArrowRight') direction = 'right';

    if (direction) {
      if (cursor.isEnabled()) {
        event.preventDefault();
        cursor.move(direction);
      } else if (spatial.move(direction)) {
        event.preventDefault();
      }
      return;
    }

    // Enter / OK
    if (code === REMOTE_KEY_CODES.ENTER || key === 'Enter') {
      if (cursor.isEnabled()) {
        event.preventDefault();
        cursor.click();
      } else if (spatial.activate()) {
        event.preventDefault();
      }
    }
  };

  window.addEventListener('keydown', onKeyDown, true);
  return () => window.removeEventListener('keydown', onKeyDown, true);
}
