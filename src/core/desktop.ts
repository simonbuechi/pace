export interface DesktopUpdateInfo {
  version: string;
  body?: string;
  install: () => Promise<void>;
}

export interface TrayPresetSummary {
  id: string;
  name: string;
}

export interface MiniTimerSyncPayload {
  formattedTime: string;
  phaseName: string;
  presetName: string;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  progress: number;
  color: string;
}

export type MiniTimerAction = 'toggle' | 'skip' | 'expand';

/**
 * Returns true when running inside the Tauri desktop shell (Windows app),
 * false in regular browsers and installed PWAs.
 */
export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

let lastProgressKey: string | null = null;
let lastTrayKey: string | null = null;
let lastPresetsKey: string | null = null;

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
 * Updates the system tray tooltip, menu labels, and dynamic colored status icon.
 */
export async function updateTrayState(options: {
  isRunning: boolean;
  isPaused: boolean;
  isMuted?: boolean;
  tooltip: string;
  colorHex?: string;
  progress?: number;
}): Promise<void> {
  if (!isTauri()) return;

  const isMuted = Boolean(options.isMuted);
  const colorHex = options.colorHex || '#9123A6';
  const progress = Math.max(0, Math.min(1, options.progress ?? 0));
  const pctBucket = Math.round(progress * 20);
  const key = `${options.isRunning}_${options.isPaused}_${isMuted}_${options.tooltip}_${colorHex}_${pctBucket}`;
  if (lastTrayKey === key) return;
  lastTrayKey = key;

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('set_tray_timer_state', {
      isRunning: options.isRunning,
      isPaused: options.isPaused,
      isMuted,
      tooltip: options.tooltip,
      colorHex,
      progress,
    });
  } catch {
    // Ignore errors if tray command is unavailable
  }
}

/**
 * Pushes the routine list to the system tray "Quick Launch" submenu.
 */
export async function updateTrayPresets(presets: TrayPresetSummary[]): Promise<void> {
  if (!isTauri()) return;

  const key = presets.map((p) => `${p.id}:${p.name}`).join('|');
  if (lastPresetsKey === key) return;
  lastPresetsKey = key;

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('set_tray_presets', { presets });
  } catch {
    // Ignore errors
  }
}

/**
 * Shows or hides the floating always-on-top Mini Timer window.
 */
export async function toggleMiniTimerWindow(): Promise<void> {
  if (!isTauri()) return;

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('toggle_mini_timer');
  } catch {
    // Ignore errors
  }
}

/**
 * Hides the Mini Timer and brings the main Pace Amigo window to the front.
 */
export async function showMainFromMini(): Promise<void> {
  if (!isTauri()) return;

  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('show_main_from_mini');
  } catch {
    // Ignore errors
  }
}

/**
 * Broadcasts live timer state from the main window to the floating Mini Timer window.
 */
export async function emitMiniTimerState(payload: MiniTimerSyncPayload): Promise<void> {
  if (!isTauri()) return;

  try {
    const { emit } = await import('@tauri-apps/api/event');
    await emit('timer-state-sync', payload);
  } catch {
    // Ignore errors
  }
}

/**
 * Subscribes the Mini Timer window to live timer state updates from the main window.
 */
export async function listenMiniTimerState(
  onUpdate: (payload: MiniTimerSyncPayload) => void
): Promise<() => void> {
  if (!isTauri()) return () => {};

  try {
    const { listen } = await import('@tauri-apps/api/event');
    return await listen<MiniTimerSyncPayload>('timer-state-sync', (event) => {
      onUpdate(event.payload);
    });
  } catch {
    return () => {};
  }
}

/**
 * Sends a playback/window action from the Mini Timer back to the main window.
 */
export async function emitMiniTimerAction(action: MiniTimerAction): Promise<void> {
  if (!isTauri()) return;

  try {
    const { emit } = await import('@tauri-apps/api/event');
    await emit('mini-timer-action', action);
  } catch {
    // Ignore errors
  }
}

/**
 * Subscribes the main window to actions triggered from the Mini Timer window.
 */
export async function listenMiniTimerAction(
  onAction: (action: MiniTimerAction) => void
): Promise<() => void> {
  if (!isTauri()) return () => {};

  try {
    const { listen } = await import('@tauri-apps/api/event');
    return await listen<MiniTimerAction>('mini-timer-action', (event) => {
      onAction(event.payload);
    });
  } catch {
    return () => {};
  }
}

/**
 * Subscribes to the system tray "Pause / Resume / Start Timer" menu item.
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
 * Subscribes to the system tray "Quick Launch" submenu item clicks.
 */
export async function listenTrayLaunchPreset(
  onLaunch: (presetId: string) => void
): Promise<() => void> {
  if (!isTauri()) return () => {};

  try {
    const { listen } = await import('@tauri-apps/api/event');
    return await listen<string>('tray-launch-preset', (event) => {
      onLaunch(event.payload);
    });
  } catch {
    return () => {};
  }
}

/**
 * Subscribes to the system tray "Mute / Unmute Sound" menu item.
 */
export async function listenTrayToggleMute(onToggleMute: () => void): Promise<() => void> {
  if (!isTauri()) return () => {};

  try {
    const { listen } = await import('@tauri-apps/api/event');
    return await listen('tray-toggle-mute', () => {
      onToggleMute();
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
