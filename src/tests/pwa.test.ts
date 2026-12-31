import { describe, it, expect, vi, afterEach } from 'vitest';
import { wakeLockController } from '../core/wakeLock';
import { notificationController } from '../core/notifications';
import { appBadgeController } from '../core/appBadge';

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

  it('sets taskbar app badge with remaining minutes/seconds and clears when paused', () => {
    const setAppBadge = vi.fn(async () => undefined);
    const clearAppBadge = vi.fn(async () => undefined);

    Object.defineProperty(navigator, 'setAppBadge', {
      configurable: true,
      value: setAppBadge,
    });
    Object.defineProperty(navigator, 'clearAppBadge', {
      configurable: true,
      value: clearAppBadge,
    });

    // 25:00 -> badge 25
    appBadgeController.update({
      isRunning: true,
      remainingSeconds: 25 * 60,
      progress: 0,
      color: '#9123A6',
    });
    expect(setAppBadge).toHaveBeenCalledWith(25);

    // 24:30 -> still 25 (deduplicated, no redundant OS call)
    appBadgeController.update({
      isRunning: true,
      remainingSeconds: 24 * 60 + 30,
      progress: 0.02,
      color: '#9123A6',
    });
    expect(setAppBadge).toHaveBeenCalledTimes(1);

    // 00:45 -> switches to remaining seconds (45)
    appBadgeController.update({
      isRunning: true,
      remainingSeconds: 45,
      progress: 0.97,
      color: '#9123A6',
    });
    expect(setAppBadge).toHaveBeenCalledWith(45);

    // Paused -> clears badge
    appBadgeController.update({
      isRunning: false,
      remainingSeconds: 45,
      progress: 0.97,
      color: '#9123A6',
    });
    expect(clearAppBadge).toHaveBeenCalledTimes(1);
  });
});
