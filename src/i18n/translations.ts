export type Locale = 'en' | 'de';

const EN = {
  // Navigation
  navQuickStart: 'Quick Start',
  navRoutines: 'Routines',
  navSettings: 'Settings',
  offline: 'Offline',
  install: 'Install',
  keyboardShortcuts: 'Keyboard Shortcuts',
  close: 'Close',
  pause: 'Pause',
  resume: 'Resume',
  alwaysOnTopOn: 'Disable Always on Top',
  alwaysOnTopOff: 'Keep Window Always on Top',

  // Quick Start
  quickStartTitle: 'Quick Start',
  focus: 'Focus',
  break: 'Break',
  rounds: 'Rounds',
  min: 'min',
  sec: 'sec',
  total: 'Total',
  finishesAt: 'Finishes at',
  startSession: 'Start Session',
  saveAsRoutine: 'Save as Routine',
  routineNamePlaceholder: 'Routine name...',
  save: 'Save',
  cancel: 'Cancel',
  savedToRoutines: 'Saved to My Routines',

  // Routines
  routinesTitle: 'Routines',
  newRoutine: 'New Routine',
  myRoutines: 'My Routines',
  routineLibrary: 'Routine Library',

  // Settings
  settingsTitle: 'Settings',
  language: 'Language',
  languageDesc: 'Choose app language (System follows browser/OS)',
  languageSystem: 'System',
  languageEn: 'English',
  languageDe: 'Deutsch',
  appearance: 'Appearance',
  soundAlerts: 'Sound & Alerts',
  focusSound: 'Focus Sound',
  breakSound: 'Break Sound',
  soundRepeat: 'Repeat Sound',
  countdownSignal: 'Countdown Signal',
  backgroundAnimation: 'Background Animation',

  // Timer Visualizer
  exitVisualizer: 'Exit Visualizer',
  activeFlow: 'Active Flow',
  paused: 'Paused',
  ready: 'Ready',
  routineComplete: 'Routine Complete!',
  restartRoutine: 'Restart Routine',
  returnToHome: 'Return to Home',
  animationStyle: 'Animation Style',
} as const;

export type TranslationKey = keyof typeof EN;

const DE: Record<TranslationKey, string> = {
  // Navigation
  navQuickStart: 'Schnellstart',
  navRoutines: 'Routinen',
  navSettings: 'Einstellungen',
  offline: 'Offline',
  install: 'Installieren',
  keyboardShortcuts: 'Tastenkürzel',
  close: 'Schließen',
  pause: 'Pause',
  resume: 'Fortsetzen',
  alwaysOnTopOn: 'Immer im Vordergrund deaktivieren',
  alwaysOnTopOff: 'Fenster immer im Vordergrund',

  // Quick Start
  quickStartTitle: 'Schnellstart',
  focus: 'Fokus',
  break: 'Pause',
  rounds: 'Runden',
  min: 'Min',
  sec: 'Sek',
  total: 'Gesamt',
  finishesAt: 'Fertig um',
  startSession: 'Session starten',
  saveAsRoutine: 'Als Routine speichern',
  routineNamePlaceholder: 'Routinenname...',
  save: 'Speichern',
  cancel: 'Abbrechen',
  savedToRoutines: 'In „Meine Routinen“ gespeichert',

  // Routines
  routinesTitle: 'Routinen',
  newRoutine: 'Neue Routine',
  myRoutines: 'Meine Routinen',
  routineLibrary: 'Routinen-Bibliothek',

  // Settings
  settingsTitle: 'Einstellungen',
  language: 'Sprache',
  languageDesc: 'App-Sprache wählen (System folgt Browser/OS)',
  languageSystem: 'System',
  languageEn: 'English',
  languageDe: 'Deutsch',
  appearance: 'Erscheinungsbild',
  soundAlerts: 'Töne & Hinweise',
  focusSound: 'Fokus-Ton',
  breakSound: 'Pausen-Ton',
  soundRepeat: 'Ton wiederholen',
  countdownSignal: 'Countdown-Signal',
  backgroundAnimation: 'Hintergrundanimation',

  // Timer Visualizer
  exitVisualizer: 'Visualizer schließen',
  activeFlow: 'Läuft',
  paused: 'Pausiert',
  ready: 'Bereit',
  routineComplete: 'Routine abgeschlossen!',
  restartRoutine: 'Neu starten',
  returnToHome: 'Zur Startseite',
  animationStyle: 'Animationsstil',
};

export const TRANSLATIONS: Record<Locale, Record<TranslationKey, string>> = {
  en: EN,
  de: DE,
};
