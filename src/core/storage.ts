import type { RoutinePreset, UserSettings, RoutineLog } from '../types';

const STORAGE_KEYS = {
  PRESETS: 'pace_presets_v2',
  SETTINGS: 'pace_settings_v2',
  LOGS: 'pace_routine_logs_v2',
};

export const DEFAULT_PRESETS: RoutinePreset[] = [
  {
    id: 'default_pomodoro',
    name: 'Classic Pomodoro',
    description: '25 min focus followed by 5 min restful recovery.',
    iterations: 4,
    isLibrary: true,
    createdAt: new Date().toISOString(),
    phases: [
      {
        id: 'pomo_focus',
        type: 'focus',
        name: 'Focus Block',
        durationInSeconds: 25 * 60,
      },
      {
        id: 'pomo_break',
        type: 'shortBreak',
        name: 'Short Break',
        durationInSeconds: 5 * 60,
      },
    ],
  },
  {
    id: 'default_bjj',
    name: 'BJJ Rolling',
    description: '10 rounds of 5 min sparring with 1 min recovery breaks.',
    iterations: 10,
    isLibrary: true,
    createdAt: new Date(Date.now() - 240000).toISOString(),
    phases: [
      {
        id: 'bjj_roll',
        type: 'focus',
        name: 'Sparring Round',
        durationInSeconds: 5 * 60,
      },
      {
        id: 'bjj_rest',
        type: 'shortBreak',
        name: 'Rest & Switch',
        durationInSeconds: 1 * 60,
      },
    ],
  },
  {
    id: 'default_workout',
    name: 'Workout',
    description: '3 rounds of 1 min intense work with 30 sec rest intervals.',
    iterations: 3,
    isLibrary: true,
    createdAt: new Date(Date.now() - 300000).toISOString(),
    phases: [
      {
        id: 'workout_focus',
        type: 'focus',
        name: 'Work Set',
        durationInSeconds: 60,
      },
      {
        id: 'workout_break',
        type: 'shortBreak',
        name: 'Rest',
        durationInSeconds: 30,
      },
    ],
  },
  {
    id: 'default_quick_test',
    name: 'Quick test',
    description: '2 rounds of 20 sec focus with 10 sec break for testing sounds.',
    iterations: 2,
    isLibrary: true,
    createdAt: new Date(Date.now() - 360000).toISOString(),
    phases: [
      {
        id: 'quick_test_focus',
        type: 'focus',
        name: 'Focus',
        durationInSeconds: 20,
      },
      {
        id: 'quick_test_break',
        type: 'shortBreak',
        name: 'Break',
        durationInSeconds: 10,
      },
    ],
  },
];

export interface QuickStartDraft {
  focusMinutes: number;
  focusSeconds: number;
  breakMinutes: number;
  breakSeconds: number;
  iterations: number;
}

const QUICK_START_KEY = 'pace_quick_start_v1';

export const DEFAULT_QUICK_START: QuickStartDraft = {
  focusMinutes: 25,
  focusSeconds: 0,
  breakMinutes: 5,
  breakSeconds: 0,
  iterations: 4,
};

export const DEFAULT_SETTINGS: UserSettings = {
  themeMode: 'system',
  selectedPaletteId: 'pace_pulse',
  focusSoundId: 'beep',
  breakSoundId: 'temple_bell',
  focusSoundRepeat: 1,
  breakSoundRepeat: 1,
  focusCountdownEnabled: false,
  focusCountdownSeconds: 3,
  breakCountdownEnabled: false,
  breakCountdownSeconds: 3,
  warmupEnabled: false,
  warmupDurationSeconds: 60,
  cooldownEnabled: false,
  cooldownDurationSeconds: 60,
  soundEnabled: true,
  soundVolume: 0.85,
  notificationsEnabled: true,
  backgroundAnimation: 'breathing',
};

const MAX_ROUTINE_LOGS = 500;

const isValidPreset = (item: unknown): item is RoutinePreset => {
  if (!item || typeof item !== 'object') return false;
  const p = item as Partial<RoutinePreset>;
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.iterations === 'number' &&
    p.iterations >= 1 &&
    Array.isArray(p.phases) &&
    p.phases.length > 0 &&
    p.phases.every(
      (ph) =>
        ph &&
        typeof ph === 'object' &&
        typeof ph.id === 'string' &&
        typeof ph.durationInSeconds === 'number' &&
        ph.durationInSeconds > 0
    )
  );
};

const isValidLog = (item: unknown): item is RoutineLog => {
  if (!item || typeof item !== 'object') return false;
  const l = item as Partial<RoutineLog>;
  return (
    typeof l.id === 'string' &&
    typeof l.presetId === 'string' &&
    typeof l.completedAt === 'string' &&
    typeof l.totalDurationInSeconds === 'number'
  );
};

export class StorageService {
  static getPresets(): RoutinePreset[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRESETS);
      if (!data) {
        this.savePresets(DEFAULT_PRESETS);
        return DEFAULT_PRESETS;
      }
      const parsed: unknown = JSON.parse(data);
      if (!Array.isArray(parsed)) {
        return DEFAULT_PRESETS;
      }
      const valid = parsed.filter(isValidPreset);
      return valid.length > 0 || parsed.length === 0 ? valid : DEFAULT_PRESETS;
    } catch {
      return DEFAULT_PRESETS;
    }
  }

  static savePresets(presets: RoutinePreset[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(presets));
    } catch (e) {
      console.warn('Storage savePresets error:', e);
    }
  }

  static getSettings(): UserSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!data) {
        this.saveSettings(DEFAULT_SETTINGS);
        return DEFAULT_SETTINGS;
      }
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  static saveSettings(settings: UserSettings): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.warn('Storage saveSettings error:', e);
    }
  }

  static getRoutineLogs(): RoutineLog[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.LOGS);
      if (!data) return [];
      const parsed: unknown = JSON.parse(data);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidLog);
    } catch {
      return [];
    }
  }

  static saveRoutineLog(log: RoutineLog): void {
    try {
      const logs = this.getRoutineLogs();
      logs.unshift(log);
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs.slice(0, MAX_ROUTINE_LOGS)));
    } catch (e) {
      console.warn('Storage saveRoutineLog error:', e);
    }
  }

  static deleteRoutineLog(id: string): void {
    try {
      const logs = this.getRoutineLogs().filter((l) => l.id !== id);
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    } catch (e) {
      console.warn('Storage deleteRoutineLog error:', e);
    }
  }

  static clearLogsForPreset(presetId: string): void {
    try {
      const logs = this.getRoutineLogs().filter((l) => l.presetId !== presetId);
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    } catch (e) {
      console.warn('Storage clearLogsForPreset error:', e);
    }
  }

  static clearAllLogs(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.LOGS);
    } catch (e) {
      console.warn('Storage clearAllLogs error:', e);
    }
  }

  static getQuickStart(): QuickStartDraft {
    try {
      const data = localStorage.getItem(QUICK_START_KEY);
      if (!data) return DEFAULT_QUICK_START;
      const parsed = JSON.parse(data) as Partial<QuickStartDraft>;
      return {
        focusMinutes:
          typeof parsed.focusMinutes === 'number'
            ? Math.max(0, Math.min(720, parsed.focusMinutes))
            : DEFAULT_QUICK_START.focusMinutes,
        focusSeconds:
          typeof parsed.focusSeconds === 'number'
            ? Math.max(0, Math.min(59, parsed.focusSeconds))
            : DEFAULT_QUICK_START.focusSeconds,
        breakMinutes:
          typeof parsed.breakMinutes === 'number'
            ? Math.max(0, Math.min(180, parsed.breakMinutes))
            : DEFAULT_QUICK_START.breakMinutes,
        breakSeconds:
          typeof parsed.breakSeconds === 'number'
            ? Math.max(0, Math.min(59, parsed.breakSeconds))
            : DEFAULT_QUICK_START.breakSeconds,
        iterations:
          typeof parsed.iterations === 'number'
            ? Math.max(1, Math.min(99, parsed.iterations))
            : DEFAULT_QUICK_START.iterations,
      };
    } catch {
      return DEFAULT_QUICK_START;
    }
  }

  static saveQuickStart(draft: QuickStartDraft): void {
    try {
      localStorage.setItem(QUICK_START_KEY, JSON.stringify(draft));
    } catch (e) {
      console.warn('Storage saveQuickStart error:', e);
    }
  }
}
