export interface DesktopUpdateInfo {
  version: string;
  body?: string;
  install: () => Promise<void>;
}

/**
 * Returns true when running inside the Tauri desktop shell (Windows app),
 * false in regular browsers and installed PWAs.
 */
export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

let lastProgressKey: string | null = null;
let lastTrayKey: string | null = null;

/**
 * Updates the native Windows taskbar progress bar via Tauri's window API.
 * - Running: Normal (green fill)
 * - Paused: Paused (yellow fill)
 * - Idle / Completed: None (cleared)
 */
export async function updateTaskbarProgress(options: {
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  progress: number;
}): Promise<void> {
  if (!isTauri()) return;

  const { isRunning, isPaused, isCompleted, progress } = options;
  const clampedPct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  const mode = isCompleted || (!isRunning && !isPaused) ? 'none' : isRunning ? 'normal' : 'paused';
  const key = `${mode}_${mode === 'none' ? 0 : clampedPct}`;

  if (lastProgressKey === key) return;
  lastProgressKey = key;

  try {
    const { getCurrentWindow, ProgressBarStatus } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();

    if (mode === 'none') {
      await win.setProgressBar({ status: ProgressBarStatus.None });
    } else if (mode === 'normal') {
      await win.setProgressBar({
        status: ProgressBarStatus.Normal,
        progress: clampedPct,
      });
    } else {
      await win.setProgressBar({
        status: ProgressBarStatus.Paused,
        progress: clampedPct,
      });
    }
  } catch {
    // Ignore outside desktop context or if API is unavailable
  }
}

/**
 * Updates the system tray tooltip and Pause/Resume menu label.
 */
export async function updateTrayState(options: {
  isRunning: boolean;
  isPaused: boolean;
  tooltip: string;
}): Promise<void> {
  if (!isTauri()) return;

  const key = `${options.isRunning}_${options.isPaused}_${options.tooltip}`;
  if (lastTrayKey === key) return;
  lastTrayKey = key;

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('set_tray_timer_state', {
      isRunning: options.isRunning,
      isPaused: options.isPaused,
      tooltip: options.tooltip,
    });
  } catch {
    // Ignore errors if tray command is unavailable
  }
}

/**
 * Subscribes to the system tray "Pause / Resume / Start Timer" menu item.
 * Returns an unsubscribe callback.
 */
export async function listenTrayToggleTimer(onToggle: () => void): Promise<() => void> {
  if (!isTauri()) return () => {};

  try {
    const { listen } = await import('@tauri-apps/api/event');
    return await listen('tray-toggle-timer', () => {
      onToggle();
    });
  } catch {
    return () => {};
  }
}

/**
 * Toggles whether the native desktop window stays always on top.
 */
export async function setWindowAlwaysOnTop(enabled: boolean): Promise<void> {
  if (!isTauri()) return;

  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().setAlwaysOnTop(enabled);
  } catch {
    // Ignore errors
  }
}

/**
 * Checks GitHub Releases (latest.json) for a newer signed Tauri desktop version.
 * Returns null if up to date, offline, or not running in Tauri.
 */
export async function checkForDesktopUpdate(): Promise<DesktopUpdateInfo | null> {
  if (!isTauri()) return null;

  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check();
    if (!update) return null;

    return {
      version: update.version,
      body: update.body,
      install: async () => {
        await update.downloadAndInstall();
        const { relaunch } = await import('@tauri-apps/plugin-process');
        await relaunch();
      },
    };
  } catch {
    return null;
  }
}
