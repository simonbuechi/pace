import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  BackgroundAnimationId,
  LanguagePreference,
  PaletteOption,
  SoundId,
  ThemeMode,
  UserSettings,
} from '../types';
import { CURATED_PALETTES, DEFAULT_PALETTE } from '../core/palettes';
import { StorageService } from '../core/storage';
import { audioController } from '../core/audio';
import { notificationController } from '../core/notifications';

interface SettingsContextType {
  settings: UserSettings;
  currentPalette: PaletteOption;
  activeFocusColor: string;
  activeBreakColor: string;
  updateThemeMode: (mode: ThemeMode) => void;
  updatePalette: (paletteId: string) => void;
  updateCustomColors: (focusColor?: string, breakColor?: string) => void;
  resetCustomColors: () => void;
  updateFocusSound: (soundId: SoundId) => void;
  updateBreakSound: (soundId: SoundId) => void;
  updateFocusSoundRepeat: (repeat: number) => void;
  updateBreakSoundRepeat: (repeat: number) => void;
  updateFocusCountdown: (enabled: boolean, seconds?: number) => void;
  updateBreakCountdown: (enabled: boolean, seconds?: number) => void;
  updateWarmup: (enabled: boolean, durationSeconds?: number) => void;
  updateCooldown: (enabled: boolean, durationSeconds?: number) => void;
  toggleSound: (enabled: boolean) => void;
  updateVolume: (volume: number) => void;
  toggleNotifications: (enabled: boolean) => Promise<boolean>;
  updateBackgroundAnimation: (animation: BackgroundAnimationId) => void;
  updateLanguage: (language: LanguagePreference) => void;
  previewSound: (soundId: SoundId, repeat?: number) => void;
  previewCountdownBeep: () => void;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<UserSettings>(() => StorageService.getSettings());

  const currentPalette =
    CURATED_PALETTES.find((p) => p.id === settings.selectedPaletteId) || DEFAULT_PALETTE;

  const activeFocusColor = settings.customFocusColor || currentPalette.focusColor;
  const activeBreakColor = settings.customBreakColor || currentPalette.breakColor;

  // Sync theme mode with DOM
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      settings.themeMode === 'dark' ||
      (settings.themeMode === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Set CSS color variables for dynamic theme adaptation
    root.style.setProperty('--color-focus', activeFocusColor);
    root.style.setProperty('--color-break', activeBreakColor);
    root.style.setProperty('--color-accent', currentPalette.accentColor);
    root.style.setProperty('--color-glow', `${activeFocusColor}55`);
  }, [settings.themeMode, activeFocusColor, activeBreakColor, currentPalette.accentColor]);

  // Persist settings whenever changed
  const save = (newSettings: UserSettings) => {
    setSettings(newSettings);
    StorageService.saveSettings(newSettings);
  };

  const updateThemeMode = (mode: ThemeMode) => {
    save({ ...settings, themeMode: mode });
  };

  const updatePalette = (paletteId: string) => {
    save({
      ...settings,
      selectedPaletteId: paletteId,
      customFocusColor: undefined,
      customBreakColor: undefined,
    });
  };

  const updateCustomColors = (focusColor?: string, breakColor?: string) => {
    save({
      ...settings,
      customFocusColor: focusColor ?? settings.customFocusColor,
      customBreakColor: breakColor ?? settings.customBreakColor,
    });
  };

  const resetCustomColors = () => {
    save({
      ...settings,
      selectedPaletteId: DEFAULT_PALETTE.id,
      customFocusColor: undefined,
      customBreakColor: undefined,
    });
  };

  const updateFocusSound = (soundId: SoundId) => {
    save({ ...settings, focusSoundId: soundId });
  };

  const updateBreakSound = (soundId: SoundId) => {
    save({ ...settings, breakSoundId: soundId });
  };

  const updateFocusSoundRepeat = (repeat: number) => {
    const clamped = Math.max(1, Math.min(5, Math.round(repeat)));
    save({ ...settings, focusSoundRepeat: clamped });
  };

  const updateBreakSoundRepeat = (repeat: number) => {
    const clamped = Math.max(1, Math.min(5, Math.round(repeat)));
    save({ ...settings, breakSoundRepeat: clamped });
  };

  const updateFocusCountdown = (enabled: boolean, seconds?: number) => {
    const nextSeconds =
      seconds !== undefined
        ? Math.max(1, Math.min(60, Math.round(seconds)))
        : settings.focusCountdownSeconds;
    save({
      ...settings,
      focusCountdownEnabled: enabled,
      focusCountdownSeconds: nextSeconds,
    });
  };

  const updateBreakCountdown = (enabled: boolean, seconds?: number) => {
    const nextSeconds =
      seconds !== undefined
        ? Math.max(1, Math.min(60, Math.round(seconds)))
        : settings.breakCountdownSeconds;
    save({
      ...settings,
      breakCountdownEnabled: enabled,
      breakCountdownSeconds: nextSeconds,
    });
  };

  const updateWarmup = (enabled: boolean, durationSeconds?: number) => {
    const nextDuration =
      durationSeconds !== undefined
        ? Math.max(5, Math.min(3600, Math.round(durationSeconds)))
        : settings.warmupDurationSeconds;
    save({
      ...settings,
      warmupEnabled: enabled,
      warmupDurationSeconds: nextDuration,
    });
  };

  const updateCooldown = (enabled: boolean, durationSeconds?: number) => {
    const nextDuration =
      durationSeconds !== undefined
        ? Math.max(5, Math.min(3600, Math.round(durationSeconds)))
        : settings.cooldownDurationSeconds;
    save({
      ...settings,
      cooldownEnabled: enabled,
      cooldownDurationSeconds: nextDuration,
    });
  };

  const toggleSound = (enabled: boolean) => {
    save({ ...settings, soundEnabled: enabled });
  };

  const updateVolume = (volume: number) => {
    save({ ...settings, soundVolume: volume });
  };

  const toggleNotifications = async (enabled: boolean): Promise<boolean> => {
    if (enabled) {
      const granted = await notificationController.requestPermission();
      if (!granted) {
        save({ ...settings, notificationsEnabled: false });
        return false;
      }
    }
    save({ ...settings, notificationsEnabled: enabled });
    return true;
  };

  const updateBackgroundAnimation = (animation: BackgroundAnimationId) => {
    save({ ...settings, backgroundAnimation: animation });
  };

  const updateLanguage = (language: LanguagePreference) => {
    save({ ...settings, language });
  };

  const previewSound = (soundId: SoundId, repeat = 1) => {
    audioController.playSound(soundId, settings.soundVolume, repeat);
  };

  const previewCountdownBeep = () => {
    audioController.playCountdownBeep(settings.soundVolume);
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        currentPalette,
        activeFocusColor,
        activeBreakColor,
        updateThemeMode,
        updatePalette,
        updateCustomColors,
        resetCustomColors,
        updateFocusSound,
        updateBreakSound,
        updateFocusSoundRepeat,
        updateBreakSoundRepeat,
        updateFocusCountdown,
        updateBreakCountdown,
        updateWarmup,
        updateCooldown,
        toggleSound,
        updateVolume,
        toggleNotifications,
        updateBackgroundAnimation,
        updateLanguage,
        previewSound,
        previewCountdownBeep,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = (): SettingsContextType => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
};
