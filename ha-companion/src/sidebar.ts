const STYLE_ID = 'ha-tizen-sidebar-style';

export class SidebarController {
  private hidden = false;
  private observer: MutationObserver | null = null;

  constructor(initialHidden: boolean) {
    this.hidden = initialHidden;
  }

  public isHidden(): boolean {
    return this.hidden;
  }

  public setHidden(hide: boolean): void {
    this.hidden = hide;
    this.apply();
  }

  public toggle(): boolean {
    this.hidden = !this.hidden;
    this.apply();
    return this.hidden;
  }

  public start(): void {
    this.apply();
    // Re-apply when Home Assistant mounts or updates <home-assistant-main>
    this.observer = new MutationObserver(() => {
      if (this.hidden) {
        this.apply();
      }
    });
    if (document.body) {
      this.observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  public destroy(): void {
    this.observer?.disconnect();
    this.observer = null;
  }

  private apply(): void {
    const ha = document.querySelector('home-assistant');
    const haMain = ha?.shadowRoot?.querySelector('home-assistant-main');
    const mainRoot = haMain?.shadowRoot;
    if (!mainRoot) {
      return;
    }

    let styleEl = mainRoot.getElementById(STYLE_ID) as HTMLStyleElement | null;
    if (this.hidden) {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = STYLE_ID;
        styleEl.textContent = `
          ha-drawer {
            --mdc-drawer-width: 0px !important;
          }
          ha-sidebar,
          aside.mdc-drawer {
            display: none !important;
          }
          .mdc-drawer-app-content {
            margin-left: 0 !important;
            padding-left: 0 !important;
          }
        `;
        mainRoot.appendChild(styleEl);
      }
    } else if (styleEl) {
      styleEl.remove();
    }
  }
}
