import { t } from './i18n';

export class HelpOverlay {
  private toastEl: HTMLDivElement;
  private legendEl: HTMLDivElement;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private legendVisible = false;

  constructor() {
    this.toastEl = document.createElement('div');
    this.toastEl.id = 'ha-tizen-toast';
    Object.assign(this.toastEl.style, {
      position: 'fixed',
      top: '28px',
      right: '36px',
      zIndex: '2147483646',
      padding: '14px 24px',
      borderRadius: '999px',
      background: 'rgba(15, 23, 42, 0.92)',
      color: '#f8fafc',
      border: '2px solid rgba(56, 189, 248, 0.7)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      fontSize: '20px',
      fontWeight: '600',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45)',
      pointerEvents: 'none',
      opacity: '0',
      transition: 'opacity 180ms ease',
    });

    this.legendEl = document.createElement('div');
    this.legendEl.id = 'ha-tizen-help-legend';
    Object.assign(this.legendEl.style, {
      position: 'fixed',
      bottom: '28px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: '2147483646',
      padding: '18px 28px',
      borderRadius: '18px',
      background: 'rgba(15, 23, 42, 0.94)',
      color: '#f8fafc',
      border: '1px solid rgba(148, 163, 184, 0.35)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      fontSize: '18px',
      boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
      pointerEvents: 'none',
      display: 'none',
      maxWidth: '92vw',
    });

    this.renderLegendContent();

    document.documentElement.appendChild(this.toastEl);
    document.documentElement.appendChild(this.legendEl);
  }

  public showToast(message: string, durationMs = 2600): void {
    this.toastEl.textContent = message;
    this.toastEl.style.opacity = '1';
    if (this.toastTimer !== null) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toastEl.style.opacity = '0';
      this.toastTimer = null;
    }, durationMs);
  }

  public toggleLegend(): boolean {
    this.legendVisible = !this.legendVisible;
    this.legendEl.style.display = this.legendVisible ? 'block' : 'none';
    return this.legendVisible;
  }

  public destroy(): void {
    if (this.toastTimer !== null) {
      clearTimeout(this.toastTimer);
    }
    this.toastEl.remove();
    this.legendEl.remove();
  }

  private renderLegendContent(): void {
    const items: Array<{ badge: string; color: string; desc: string }> = [
      { badge: t('keyCh'), color: '#94a3b8', desc: t('descCh') },
      { badge: t('keyRed'), color: '#ef4444', desc: t('descRed') },
      { badge: t('keyGreen'), color: '#22c55e', desc: t('descGreen') },
      { badge: t('keyYellow'), color: '#eab308', desc: t('descYellow') },
      { badge: t('keyBlue'), color: '#3b82f6', desc: t('descBlue') },
      { badge: t('keyBack'), color: '#64748b', desc: t('descBack') },
    ];

    const title = document.createElement('div');
    title.textContent = t('helpTitle');
    Object.assign(title.style, {
      fontWeight: '700',
      marginBottom: '12px',
      color: '#38bdf8',
      textAlign: 'center',
    });

    const row = document.createElement('div');
    Object.assign(row.style, {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '14px 24px',
      justifyContent: 'center',
    });

    for (const item of items) {
      const chip = document.createElement('span');
      Object.assign(chip.style, {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
      });

      const dot = document.createElement('span');
      Object.assign(dot.style, {
        width: '12px',
        height: '12px',
        borderRadius: '50%',
        background: item.color,
        display: 'inline-block',
      });

      const label = document.createElement('strong');
      label.textContent = `${item.badge}:`;

      const desc = document.createElement('span');
      desc.textContent = item.desc;
      desc.style.color = '#cbd5e1';

      chip.append(dot, label, desc);
      row.appendChild(chip);
    }

    this.legendEl.replaceChildren(title, row);
  }
}
