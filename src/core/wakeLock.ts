class WakeLockController {
  private sentinel: WakeLockSentinel | null = null;

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'wakeLock' in navigator && Boolean(navigator.wakeLock);
  }

  isActive(): boolean {
    return Boolean(this.sentinel && !this.sentinel.released);
  }

  async acquire(): Promise<boolean> {
    if (!this.isSupported()) return false;
    if (this.isActive()) return true;

    try {
      const lock = await navigator.wakeLock.request('screen');
      this.sentinel = lock;
      lock.addEventListener('release', () => {
        if (this.sentinel === lock) {
          this.sentinel = null;
        }
      });
      return true;
    } catch {
      // Wake lock can fail if page is hidden, low battery, or disallowed by policy
      this.sentinel = null;
      return false;
    }
  }

  async release(): Promise<void> {
    if (!this.sentinel) return;
    const lock = this.sentinel;
    this.sentinel = null;
    try {
      if (!lock.released) {
        await lock.release();
      }
    } catch {
      // Ignore release errors
    }
  }
}

export const wakeLockController = new WakeLockController();
