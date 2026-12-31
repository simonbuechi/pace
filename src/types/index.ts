export type IntervalPhaseType = 'focus' | 'shortBreak' | 'longBreak' | 'custom';

export interface IntervalPhase {
  id: string;
  type: IntervalPhaseType;
  name: string;
  durationInSeconds: number;
  color?: string;
  soundId?: string;
}

export interface RoutinePreset {
  id: string;
  name: string;
  description: string;
  iterations: number;
  phases: IntervalPhase[];
  focusColor?: string;
  breakColor?: string;
  backgroundAnimation?: BackgroundAnimationId;
  focusSoundId?: SoundId;
  breakSoundId?: SoundId;
  focusSoundRepeat?: number;
  breakSoundRepeat?: number;
  warmupEnabled?: boolean;
  warmupDurationSeconds?: number;
  cooldownEnabled?: boolean;
  cooldownDurationSeconds?: number;
  focusCountdownEnabled?: boolean;
  focusCountdownSeconds?: number;
  breakCountdownEnabled?: boolean;
  breakCountdownSeconds?: number;
  isCustomSequence?: boolean;
  isLibrary?: boolean;
  createdAt: string;
}

export interface RoutineLog {
  id: string;
  presetId: string;
  presetName: string;
  completedAt: string; // ISO string
  totalDurationInSeconds: number;
  cyclesCompleted: number;
  focusDurationInSeconds: number;
  breakDurationInSeconds: number;
}

export type TimerStage = 'warmup' | 'main' | 'cooldown';

export interface TimerState {
  preset: RoutinePreset;
  stage: TimerStage;
  currentIteration: number; // 1-indexed
  currentPhaseIndex: number; // 0-indexed
  remainingSeconds: number;
  totalPhaseSeconds: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
}

export interface PaletteOption {
  id: string;
  name: string;
  focusColor: string;
  breakColor: string;
  accentColor: string;
  description: string;
}

export type SoundId =
  | 'raindrop'
  | 'marimba_pop'
  | 'soft_harp'
  | 'gentle_chime'
  | 'singing_bowl'
  | 'zen_gong'
  | 'temple_bell'
  | 'digital_pulse'
  | 'beep'
  | 'classic_alarm'
  | 'twin_bell'
  | 'high_chirp'
  | 'gym_whistle'
  | 'buzzer_horn'
  | 'none';

export interface SoundOption {
  id: SoundId;
  name: string;
  description: string;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export type LanguagePreference = 'system' | 'en' | 'de';

export type BackgroundAnimationId =
  | 'none'
  | 'static_blur'
  | 'aurora'
  | 'breathing'
  | 'orbs'
  | 'liquid'
  | 'stars'
  | 'horizon_fill'
  | 'metallic_sheen'
  | 'tunnel'
  | 'trippy';

export interface BackgroundAnimationOption {
  id: BackgroundAnimationId;
  name: string;
  description: string;
}

export interface UserSettings {
  themeMode: ThemeMode;
  selectedPaletteId: string;
  customFocusColor?: string;
  customBreakColor?: string;
  focusSoundId: SoundId;
  breakSoundId: SoundId;
  focusSoundRepeat: number; // 1 to 5
  breakSoundRepeat: number; // 1 to 5
  focusCountdownEnabled: boolean;
  focusCountdownSeconds: number; // 1 to 60
  breakCountdownEnabled: boolean;
  breakCountdownSeconds: number; // 1 to 60
  warmupEnabled: boolean;
  warmupDurationSeconds: number; // 5 to 3600
  cooldownEnabled: boolean;
  cooldownDurationSeconds: number; // 5 to 3600
  soundEnabled: boolean;
  soundVolume: number; // 0.0 to 1.0
  notificationsEnabled: boolean;
  backgroundAnimation: BackgroundAnimationId;
  language?: LanguagePreference;
}
