class NotificationController {
  private isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  async requestPermission(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      const res = await Notification.requestPermission();
      return res === 'granted';
    } catch {
      return false;
    }
  }

  isPermissionGranted(): boolean {
    if (!this.isSupported()) return false;
    return Notification.permission === 'granted';
  }

  show(title: string, options?: NotificationOptions): void {
    if (!this.isSupported() || !this.isPermissionGranted()) return;

    const mergedOptions: NotificationOptions = {
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'pace-amigo-interval',
      ...options,
    };

    // Prefer Service Worker notifications (required in Android Chrome standalone PWAs)
    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      navigator.serviceWorker?.controller
    ) {
      navigator.serviceWorker.ready
        .then((registration) => {
          if (typeof registration.showNotification === 'function') {
            return registration.showNotification(title, mergedOptions);
          }
          this.showWindowNotification(title, mergedOptions);
        })
        .catch(() => {
          this.showWindowNotification(title, mergedOptions);
        });
      return;
    }

    this.showWindowNotification(title, mergedOptions);
  }

  private showWindowNotification(title: string, options: NotificationOptions): void {
    try {
      const n = new Notification(title, options);
      // Automatically close notification after 6 seconds
      setTimeout(() => n.close(), 6000);
    } catch (e) {
      console.warn('Notification error:', e);
    }
  }
}

export const notificationController = new NotificationController();
