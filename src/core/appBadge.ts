const DEFAULT_FAVICON_HREF = '/icons/icon-192.png';

class AppBadgeController {
  private lastBadgeValue: number | null = null;
  private lastFaviconKey: string | null = null;
  private canvas: HTMLCanvasElement | null = null;

  /**
   * Computes the integer to display on the taskbar badge:
   * - >= 60s: remaining minutes (rounded up, capped at 99 for Windows taskbar)
   * - 1..59s: remaining seconds
   */
  computeBadgeValue(remainingSeconds: number): number | null {
    if (remainingSeconds <= 0) return null;
    if (remainingSeconds >= 60) {
      return Math.min(99, Math.ceil(remainingSeconds / 60));
    }
    return Math.ceil(remainingSeconds);
  }

  /**
   * Updates both the OS PWA taskbar badge (Web Badging API) and the browser tab favicon.
   */
  update(options: {
    isRunning: boolean;
    remainingSeconds: number;
    progress: number;
    color: string;
  }): void {
    const { isRunning, remainingSeconds, progress, color } = options;

    if (!isRunning || remainingSeconds <= 0) {
      this.clear();
      return;
    }

    const badgeValue = this.computeBadgeValue(remainingSeconds);
    if (badgeValue === null) {
      this.clear();
      return;
    }

    this.setOsBadge(badgeValue);
    this.updateFavicon(badgeValue, progress, color, remainingSeconds < 60);
  }

  /**
   * Clears the OS taskbar badge and restores the default app favicon.
   */
  clear(): void {
    this.clearOsBadge();
    this.restoreFavicon();
  }

  private setOsBadge(value: number): void {
    if (typeof navigator === 'undefined') return;
    if (this.lastBadgeValue === value) return;

    if (typeof navigator.setAppBadge === 'function') {
      this.lastBadgeValue = value;
      navigator.setAppBadge(value).catch(() => {
        // Ignore if disallowed or unsupported in current context
      });
    }
  }

  private clearOsBadge(): void {
    if (typeof navigator === 'undefined') return;
    if (this.lastBadgeValue === null) return;

    this.lastBadgeValue = null;
    if (typeof navigator.clearAppBadge === 'function') {
      navigator.clearAppBadge().catch(() => {
        // Ignore errors
      });
    }
  }

  private getFaviconLink(): HTMLLinkElement | null {
    if (typeof document === 'undefined') return null;
    return document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  }

  private updateFavicon(
    value: number,
    progress: number,
    color: string,
    isSeconds: boolean
  ): void {
    if (typeof document === 'undefined') return;

    // Quantize progress to 20 steps (5%) to avoid excessive canvas redraws
    const progressBucket = Math.round(Math.min(1, Math.max(0, progress)) * 20);
    const key = `${value}_${progressBucket}_${color}_${isSeconds ? 's' : 'm'}`;
    if (this.lastFaviconKey === key) return;

    const link = this.getFaviconLink();
    if (!link) return;

    try {
      if (!this.canvas) {
        this.canvas = document.createElement('canvas');
        this.canvas.width = 64;
        this.canvas.height = 64;
      }
      const ctx = this.canvas.getContext('2d');
      if (!ctx) return;

      this.lastFaviconKey = key;
      const size = 64;
      const center = size / 2;

      ctx.clearRect(0, 0, size, size);

      // Rounded-square background in active interval color
      const r = 14;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(size - r, 0);
      ctx.quadraticCurveTo(size, 0, size, r);
      ctx.lineTo(size, size - r);
      ctx.quadraticCurveTo(size, size, size - r, size);
      ctx.lineTo(r, size);
      ctx.quadraticCurveTo(0, size, 0, size - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Subtle progress track ring
      const ringRadius = 25;
      ctx.beginPath();
      ctx.arc(center, center, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Active progress arc
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + Math.PI * 2 * Math.min(1, Math.max(0, progress));
      ctx.beginPath();
      ctx.arc(center, center, ringRadius, startAngle, endAngle);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Crisp centered countdown number
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${value >= 10 ? 22 : 26}px "Plus Jakarta Sans", -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(value), center, center + 1);

      link.type = 'image/png';
      link.href = this.canvas.toDataURL('image/png');
    } catch {
      // Canvas unavailable (e.g. non-browser test environment)
    }
  }

  private restoreFavicon(): void {
    if (this.lastFaviconKey === null) return;
    this.lastFaviconKey = null;

    const link = this.getFaviconLink();
    if (link) {
      link.type = 'image/png';
      link.href = DEFAULT_FAVICON_HREF;
    }
  }
}

export const appBadgeController = new AppBadgeController();
