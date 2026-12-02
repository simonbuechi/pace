import { describe, it, expect, vi, afterEach } from 'vitest';
import { wakeLockController } from '../core/wakeLock';
import { notificationController } from '../core/notifications';

describe('PWA Core Controllers', () => {
  afterEach(async () => {
    await wakeLockController.release();
    vi.restoreAllMocks();
  });

  it('acquires and releases Screen Wake Lock when supported', async () => {
    let releaseListener: (() => void) | undefined;
    const mockSentinel = {
      released: false,
      release: vi.fn(async () => {
        mockSentinel.released = true;
        releaseListener?.();
      }),
      addEventListener: vi.fn((_type: 'release', cb: () => void) => {
        releaseListener = cb;
      }),
    };

    const requestMock = vi.fn(async () => mockSentinel);
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: { request: requestMock },
    });

    expect(wakeLockController.isSupported()).toBe(true);
    const acquired = await wakeLockController.acquire();
    expect(acquired).toBe(true);
    expect(wakeLockController.isActive()).toBe(true);
    expect(requestMock).toHaveBeenCalledWith('screen');

    await wakeLockController.release();
    expect(mockSentinel.release).toHaveBeenCalledTimes(1);
    expect(wakeLockController.isActive()).toBe(false);
  });

  it('uses ServiceWorkerRegistration.showNotification with PNG icon when SW controller is active', async () => {
    const showNotification = vi.fn(async () => undefined);
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: { permission: 'granted', requestPermission: vi.fn(async () => 'granted') },
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {},
        ready: Promise.resolve({ showNotification }),
      },
    });

    notificationController.show('Focus Complete', { body: 'Time for a break' });
    await Promise.resolve();
    await Promise.resolve();

    expect(showNotification).toHaveBeenCalledWith(
      'Focus Complete',
      expect.objectContaining({
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        body: 'Time for a break',
      })
    );
  });
});
