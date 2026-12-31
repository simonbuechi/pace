import { describe, expect, it } from 'vitest';
import {
  checkForDesktopUpdate,
  isTauri,
  listenTrayToggleTimer,
  setWindowAlwaysOnTop,
  updateTaskbarProgress,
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
        tooltip: 'Pace Amigo • 12:34 Focus',
      })
    ).resolves.toBeUndefined();

    await expect(setWindowAlwaysOnTop(true)).resolves.toBeUndefined();
    await expect(checkForDesktopUpdate()).resolves.toBeNull();

    const unlisten = await listenTrayToggleTimer(() => {});
    expect(typeof unlisten).toBe('function');
    expect(() => unlisten()).not.toThrow();
  });
});
