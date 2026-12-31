import { describe, expect, it } from 'vitest';
import {
  checkForDesktopUpdate,
  emitMiniTimerAction,
  emitMiniTimerState,
  isTauri,
  listenMiniTimerAction,
  listenMiniTimerState,
  listenTrayLaunchPreset,
  listenTrayToggleMute,
  listenTrayToggleTimer,
  setWindowAlwaysOnTop,
  showMainFromMini,
  toggleMiniTimerWindow,
  updateTaskbarProgress,
  updateTrayPresets,
  updateTrayState,
} from '../core/desktop';

describe('Tauri desktop bridge (web fallback)', () => {
  it('detects non-Tauri browser environment safely', () => {
    expect(isTauri()).toBe(false);
  });

  it('no-ops gracefully for all native commands when not in Tauri', async () => {
    await expect(
      updateTaskbarProgress({
        isRunning: true,
        isPaused: false,
        isCompleted: false,
        progress: 0.42,
      })
    ).resolves.toBeUndefined();

    await expect(
      updateTrayState({
        isRunning: true,
        isPaused: false,
        isMuted: false,
        tooltip: 'Pace Amigo • 12:34 Focus',
        colorHex: '#9123A6',
        progress: 0.42,
      })
    ).resolves.toBeUndefined();

    await expect(updateTrayPresets([{ id: 'p1', name: 'Pomodoro' }])).resolves.toBeUndefined();
    await expect(toggleMiniTimerWindow()).resolves.toBeUndefined();
    await expect(showMainFromMini()).resolves.toBeUndefined();
    await expect(
      emitMiniTimerState({
        formattedTime: '12:34',
        phaseName: 'Focus',
        presetName: 'Pomodoro',
        isRunning: true,
        isPaused: false,
        isCompleted: false,
        progress: 0.42,
        color: '#9123A6',
      })
    ).resolves.toBeUndefined();
    await expect(emitMiniTimerAction('toggle')).resolves.toBeUndefined();
    await expect(setWindowAlwaysOnTop(true)).resolves.toBeUndefined();
    await expect(checkForDesktopUpdate()).resolves.toBeNull();

    const unlistenFns = await Promise.all([
      listenTrayToggleTimer(() => {}),
      listenTrayLaunchPreset(() => {}),
      listenTrayToggleMute(() => {}),
      listenMiniTimerState(() => {}),
      listenMiniTimerAction(() => {}),
    ]);

    unlistenFns.forEach((fn) => {
      expect(typeof fn).toBe('function');
      expect(() => fn()).not.toThrow();
    });
  });
});
