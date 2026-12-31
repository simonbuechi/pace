import React from 'react';
import {
  Volume2,
  Bell,
  Sun,
  Moon,
  Monitor,
  Play,
  Check,
  RotateCcw,
  Sliders,
  CheckCircle2,
  HardDrive,
  Keyboard,
  Wand2,
  Smartphone,
  Download,
  Share,
  WifiOff,
  RefreshCw,
  Timer,
  Minus,
  Plus,
  Flame,
  Wind,
  Globe,
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useI18n } from '../../i18n/I18nContext';
import { usePwa } from '../../context/PwaContext';
import { APP_SOUNDS } from '../../core/audio';
import { BACKGROUND_OPTIONS, getBackgroundLabel } from '../../core/backgrounds';
import { usePresets } from '../../context/PresetsContext';
import { NeuCard } from '../common/NeuCard';
import { NeuButton } from '../common/NeuButton';
import { NeuSlider } from '../common/NeuSlider';
import { ToggleSwitch } from '../common/ToggleSwitch';
import type { BackgroundAnimationId, LanguagePreference, SoundId, ThemeMode } from '../../types';

export const Settings: React.FC = () => {
  const {
    settings,
    activeFocusColor,
    activeBreakColor,
    updateThemeMode,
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
  } = useSettings();
  const { t } = useI18n();

  const { presets } = usePresets();
  const {
    canInstall,
    isInstalled,
    isIOS,
    isOnline,
    offlineReady,
    updateAvailable,
    promptInstall,
    applyUpdate,
    checkForUpdates,
  } = usePwa();

  const hasCustomColors = Boolean(settings.customFocusColor || settings.customBreakColor);

  return (
    <div className="space-y-8 pb-24">
      {/* Header & Quick Status Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[var(--color-border-subtle)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('settingsTitle')}</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Personalize appearance, audio alerts, warm-up phases, and offline app settings.
          </p>
        </div>

        {/* Quick status summary chips */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)]">
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeFocusColor }}
            />
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: activeBreakColor }}
            />
            <span>{hasCustomColors ? 'Custom Colors' : 'Default Colors'}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)]">
            <Volume2 size={13} className="text-[var(--color-text-muted)]" />
            <span>{settings.soundEnabled ? `${Math.round(settings.soundVolume * 100)}% Vol` : 'Muted'}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)]">
            <HardDrive size={13} className="text-[var(--color-text-muted)]" />
            <span>{presets.length} Routines Stored Locally</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Desktop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Aesthetics & Palettes (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          {/* Appearance Mode */}
          <NeuCard className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-2">
                <Sun size={17} className="text-[var(--color-text-muted)]" />
                <h2 className="font-semibold text-base">{t('appearance')}</h2>
              </div>
              <span className="text-xs font-medium text-[var(--color-text-muted)] capitalize">
                {settings.themeMode}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { mode: 'light', label: 'Light', desc: 'Crisp & Soft', icon: Sun },
                  { mode: 'dark', label: 'Dark', desc: 'Midnight Glow', icon: Moon },
                  { mode: 'system', label: 'System', desc: 'OS Adaptive', icon: Monitor },
                ] as const
              ).map(({ mode, label, desc, icon: Icon }) => {
                const isSelected = settings.themeMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateThemeMode(mode as ThemeMode)}
                    className={`p-3.5 rounded-2xl flex flex-col items-center gap-2 text-center transition-all border ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800 text-[var(--color-text-main)] border-slate-900/25 dark:border-white/25 ring-1 ring-slate-900/10 dark:ring-white/15 shadow-sm'
                        : 'bg-slate-50/70 dark:bg-slate-800/35 border-slate-200/60 dark:border-slate-800 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <Icon size={19} className={isSelected ? 'text-[var(--color-text-main)]' : ''} />
                    <div>
                      <div className="font-medium text-xs">{label}</div>
                      <div className="text-[10px] text-[var(--color-text-muted)]">{desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </NeuCard>

          {/* Language Selector */}
          <NeuCard className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-2">
                <Globe size={17} className="text-[var(--color-text-muted)]" />
                <h2 className="font-semibold text-base">{t('language')}</h2>
              </div>
              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                {settings.language === 'de'
                  ? 'Deutsch'
                  : settings.language === 'en'
                  ? 'English'
                  : t('languageSystem')}
              </span>
            </div>

            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              {t('languageDesc')}
            </p>

            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: 'system', label: t('languageSystem') },
                  { id: 'en', label: t('languageEn') },
                  { id: 'de', label: t('languageDe') },
                ] as { id: LanguagePreference; label: string }[]
              ).map(({ id, label }) => {
                const isSelected = (settings.language || 'system') === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateLanguage(id)}
                    className={`py-2.5 px-3 rounded-2xl text-xs font-medium transition-all border ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800 text-[var(--color-text-main)] border-slate-900/25 dark:border-white/25 ring-1 ring-slate-900/10 dark:ring-white/15 shadow-sm'
                        : 'bg-slate-50/70 dark:bg-slate-800/35 border-slate-200/60 dark:border-slate-800 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </NeuCard>

          {/* Interval Colors */}
          <NeuCard className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-2">
                <Sliders size={17} className="text-[var(--color-text-muted)]" />
                <h2 className="font-semibold text-base">Interval Colors</h2>
              </div>
              {hasCustomColors && (
                <button
                  type="button"
                  onClick={resetCustomColors}
                  className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:underline"
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--color-text-muted)] block">
                  Focus Interval
                </label>
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                  <input
                    type="color"
                    value={activeFocusColor}
                    onChange={(e) => updateCustomColors(e.target.value, undefined)}
                    className="w-7 h-7 rounded-xl cursor-pointer border-none bg-transparent"
                  />
                  <span className="text-xs font-mono-numbers font-medium uppercase text-[var(--color-text-main)]">
                    {activeFocusColor}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--color-text-muted)] block">
                  Break Interval
                </label>
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                  <input
                    type="color"
                    value={activeBreakColor}
                    onChange={(e) => updateCustomColors(undefined, e.target.value)}
                    className="w-7 h-7 rounded-xl cursor-pointer border-none bg-transparent"
                  />
                  <span className="text-xs font-mono-numbers font-medium uppercase text-[var(--color-text-main)]">
                    {activeBreakColor}
                  </span>
                </div>
              </div>
            </div>
          </NeuCard>

          {/* Warm-up & Cool-down Card */}
          <NeuCard className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-2">
                <Flame size={17} className="text-[var(--color-text-muted)]" />
                <h2 className="font-semibold text-base">Warm-up &amp; Cool-down</h2>
              </div>
              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                Optional phases
              </span>
            </div>

            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Automatically run a warm-up before your first cycle and/or a cool-down after your final cycle.
            </p>

            <div className="space-y-3">
              {/* Warm-up Row */}
              {(() => {
                const warmupSec = settings.warmupDurationSeconds || 60;
                const wMin = Math.floor(warmupSec / 60);
                const wSec = warmupSec % 60;
                return (
                  <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateWarmup(!settings.warmupEnabled)}
                        className={`w-11 h-6 rounded-full transition-all p-0.5 flex items-center ${
                          settings.warmupEnabled
                            ? 'bg-slate-800 dark:bg-slate-200'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                        aria-label="Toggle warm-up phase"
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white dark:bg-slate-900 shadow-sm transform transition-transform ${
                            settings.warmupEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                      <div>
                        <div className="text-xs font-bold text-[var(--color-text-main)] flex items-center gap-1.5">
                          <Flame size={13} className="text-amber-500" />
                          <span>Warm-up</span>
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)]">Runs first</div>
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 transition-opacity ${
                        settings.warmupEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => updateWarmup(settings.warmupEnabled, Math.max(5, warmupSec - 15))}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        aria-label="Decrease warm-up duration"
                      >
                        <Minus size={12} />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={wMin}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const m = isNaN(val) ? 0 : Math.max(0, Math.min(60, val));
                          updateWarmup(settings.warmupEnabled, Math.max(5, m * 60 + wSec));
                        }}
                        aria-label="Warm-up minutes"
                        className="w-11 py-1 text-center text-xs font-semibold font-mono-numbers rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--color-focus)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="text-[10px] font-bold text-[var(--color-text-muted)]">m</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={wSec}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const s = isNaN(val) ? 0 : Math.max(0, Math.min(59, val));
                          updateWarmup(settings.warmupEnabled, Math.max(5, wMin * 60 + s));
                        }}
                        aria-label="Warm-up seconds"
                        className="w-11 py-1 text-center text-xs font-semibold font-mono-numbers rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--color-focus)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="text-[10px] font-bold text-[var(--color-text-muted)]">s</span>
                      <button
                        type="button"
                        onClick={() => updateWarmup(settings.warmupEnabled, Math.min(3600, warmupSec + 15))}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        aria-label="Increase warm-up duration"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Cool-down Row */}
              {(() => {
                const cooldownSec = settings.cooldownDurationSeconds || 60;
                const cMin = Math.floor(cooldownSec / 60);
                const cSec = cooldownSec % 60;
                return (
                  <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateCooldown(!settings.cooldownEnabled)}
                        className={`w-11 h-6 rounded-full transition-all p-0.5 flex items-center ${
                          settings.cooldownEnabled
                            ? 'bg-slate-800 dark:bg-slate-200'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                        aria-label="Toggle cool-down phase"
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white dark:bg-slate-900 shadow-sm transform transition-transform ${
                            settings.cooldownEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                      <div>
                        <div className="text-xs font-bold text-[var(--color-text-main)] flex items-center gap-1.5">
                          <Wind size={13} className="text-slate-500" />
                          <span>Cool-down</span>
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)]">Runs last</div>
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 transition-opacity ${
                        settings.cooldownEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => updateCooldown(settings.cooldownEnabled, Math.max(5, cooldownSec - 15))}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        aria-label="Decrease cool-down duration"
                      >
                        <Minus size={12} />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={cMin}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const m = isNaN(val) ? 0 : Math.max(0, Math.min(60, val));
                          updateCooldown(settings.cooldownEnabled, Math.max(5, m * 60 + cSec));
                        }}
                        aria-label="Cool-down minutes"
                        className="w-11 py-1 text-center text-xs font-semibold font-mono-numbers rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--color-focus)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="text-[10px] font-bold text-[var(--color-text-muted)]">m</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={cSec}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const s = isNaN(val) ? 0 : Math.max(0, Math.min(59, val));
                          updateCooldown(settings.cooldownEnabled, Math.max(5, cMin * 60 + s));
                        }}
                        aria-label="Cool-down seconds"
                        className="w-11 py-1 text-center text-xs font-semibold font-mono-numbers rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--color-focus)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="text-[10px] font-bold text-[var(--color-text-muted)]">s</span>
                      <button
                        type="button"
                        onClick={() => updateCooldown(settings.cooldownEnabled, Math.min(3600, cooldownSec + 15))}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        aria-label="Increase cool-down duration"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </NeuCard>

          {/* Background Animation Selector Card */}
          <NeuCard className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-2">
                <Wand2 size={17} className="text-[var(--color-text-muted)]" />
                <h2 className="font-semibold text-base">Visualizer Background</h2>
              </div>
              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                {getBackgroundLabel(settings.backgroundAnimation)}
              </span>
            </div>

            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Smooth WebGL ambient atmospheres displayed while your timer runs. Gracefully slows to a stillness when paused.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BACKGROUND_OPTIONS.map(({ id, label, desc, icon: Icon }) => {
                const isSelected = (settings.backgroundAnimation || 'aurora') === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateBackgroundAnimation(id as BackgroundAnimationId)}
                    className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-all border ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800 text-[var(--color-text-main)] border-slate-900/25 dark:border-white/25 ring-1 ring-slate-900/10 dark:ring-white/15 shadow-sm'
                        : 'bg-slate-50/60 dark:bg-slate-800/35 border-slate-200/60 dark:border-slate-800 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]'
                        }`}
                      >
                        <Icon size={17} />
                      </div>
                      <div>
                        <div className="font-medium text-xs text-[var(--color-text-main)]">
                          {label}
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                          {desc}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center text-xs shrink-0">
                        <Check size={11} strokeWidth={3} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </NeuCard>
        </div>

        {/* Right Column: Audio & Notifications Soundboard (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          {/* Audio Master Card */}
          <NeuCard className="p-6 space-y-6">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)] flex items-center justify-center">
                  <Volume2 size={19} />
                </div>
                <div>
                  <h2 className="font-semibold text-base">{t('soundAlerts')}</h2>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    14 bundled studio-quality audio cues + Mute (offline ready)
                  </p>
                </div>
              </div>

              {/* Master Audio Toggle */}
              <ToggleSwitch
                checked={settings.soundEnabled}
                onChange={toggleSound}
                ariaLabel="Toggle Master Audio"
                size="md"
              />
            </div>

            {/* Volume Control */}
            {settings.soundEnabled && (
              <div className="space-y-2 p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                <div className="flex justify-between items-center text-xs font-medium">
                  <span className="text-[var(--color-text-muted)]">Master Alert Volume</span>
                  <span className="font-mono-numbers font-semibold text-sm text-[var(--color-text-main)]">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
                <NeuSlider
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(v) => updateVolume(v)}
                  accentColor="var(--color-text-main)"
                />
              </div>
            )}

            {/* Soundboard Grids */}
            <div className="space-y-5">
              {/* Focus Interval Sound Selection */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Focus Interval Alert
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                      Repeat:
                    </span>
                    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60">
                      {[1, 2, 3, 4, 5].map((count) => {
                        const active = (settings.focusSoundRepeat || 1) === count;
                        return (
                          <button
                            key={`focus_rep_${count}`}
                            type="button"
                            onClick={() => updateFocusSoundRepeat(count)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors ${
                              active
                                ? 'bg-white dark:bg-slate-700 text-[var(--color-focus)] shadow-sm'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
                            }`}
                          >
                            {count}×
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                  {APP_SOUNDS.map((s) => {
                    const isSelected = settings.focusSoundId === s.id;
                    return (
                      <div
                        key={`focus_${s.id}`}
                        onClick={() => updateFocusSound(s.id as SoundId)}
                        className={`p-3 rounded-2xl cursor-pointer transition-all flex flex-col justify-between border ${
                          isSelected
                            ? 'bg-white dark:bg-slate-800 border-slate-900/25 dark:border-white/25 ring-1 ring-slate-900/10 dark:ring-white/15 shadow-sm'
                            : 'bg-slate-50/60 dark:bg-slate-800/35 border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="mb-2">
                          <div className="font-medium text-xs text-[var(--color-text-main)] flex items-center justify-between">
                            <span>{s.name}</span>
                            {isSelected && <Check size={12} className="text-[var(--color-text-main)]" />}
                          </div>
                          <div className="text-[10px] text-[var(--color-text-muted)] line-clamp-1 mt-0.5">
                            {s.description}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            previewSound(s.id as SoundId, settings.focusSoundRepeat || 1);
                          }}
                          className="w-full py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[var(--color-text-main)] active:scale-95 transition-all"
                        >
                          <Play size={11} fill="currentColor" />
                          <span>Test</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Break Interval Sound Selection */}
              <div className="space-y-2.5 pt-2 border-t border-[var(--color-border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Break Interval Alert
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                      Repeat:
                    </span>
                    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60">
                      {[1, 2, 3, 4, 5].map((count) => {
                        const active = (settings.breakSoundRepeat || 1) === count;
                        return (
                          <button
                            key={`break_rep_${count}`}
                            type="button"
                            onClick={() => updateBreakSoundRepeat(count)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors ${
                              active
                                ? 'bg-white dark:bg-slate-700 text-[var(--color-break)] shadow-sm'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
                            }`}
                          >
                            {count}×
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                  {APP_SOUNDS.map((s) => {
                    const isSelected = settings.breakSoundId === s.id;
                    return (
                      <div
                        key={`break_${s.id}`}
                        onClick={() => updateBreakSound(s.id as SoundId)}
                        className={`p-3 rounded-2xl cursor-pointer transition-all flex flex-col justify-between border ${
                          isSelected
                            ? 'bg-white dark:bg-slate-800 border-slate-900/25 dark:border-white/25 ring-1 ring-slate-900/10 dark:ring-white/15 shadow-sm'
                            : 'bg-slate-50/60 dark:bg-slate-800/35 border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="mb-2">
                          <div className="font-medium text-xs text-[var(--color-text-main)] flex items-center justify-between">
                            <span>{s.name}</span>
                            {isSelected && <Check size={12} className="text-[var(--color-text-main)]" />}
                          </div>
                          <div className="text-[10px] text-[var(--color-text-muted)] line-clamp-1 mt-0.5">
                            {s.description}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            previewSound(s.id as SoundId, settings.breakSoundRepeat || 1);
                          }}
                          className="w-full py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[var(--color-text-main)] active:scale-95 transition-all"
                        >
                          <Play size={11} fill="currentColor" />
                          <span>Test</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Countdown Beep Before Time Is Up */}
              <div className="space-y-3 pt-3 border-t border-[var(--color-border-subtle)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Timer size={15} className="text-[var(--color-focus)]" />
                    <label className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                      Countdown Beep
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={previewCountdownBeep}
                    className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-main)] transition-colors active:scale-95"
                  >
                    <Play size={11} fill="currentColor" />
                    <span>Test Beep</span>
                  </button>
                </div>

                <p className="text-[11px] text-[var(--color-text-muted)]">
                  Plays a short beep each second during the final 1–60 seconds before an interval ends.
                </p>

                <div className="space-y-2.5">
                  {/* Focus Countdown Row */}
                  <div className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateFocusCountdown(!settings.focusCountdownEnabled)}
                        className={`w-11 h-6 rounded-full transition-all p-0.5 flex items-center ${
                          settings.focusCountdownEnabled
                            ? 'bg-slate-800 dark:bg-slate-200'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                        aria-label="Toggle focus countdown beep"
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white dark:bg-slate-900 shadow-sm transform transition-transform ${
                            settings.focusCountdownEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                      <span className="text-xs font-bold text-[var(--color-text-main)]">
                        Focus Countdown
                      </span>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 transition-opacity ${
                        settings.focusCountdownEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
                      }`}
                    >
                      <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                        Last
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateFocusCountdown(
                            settings.focusCountdownEnabled,
                            Math.max(1, (settings.focusCountdownSeconds || 3) - 1)
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        aria-label="Decrease focus countdown seconds"
                      >
                        <Minus size={12} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={settings.focusCountdownSeconds || 3}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) {
                            updateFocusCountdown(settings.focusCountdownEnabled, val);
                          }
                        }}
                        aria-label="Focus countdown seconds"
                        className="w-12 py-1 text-center text-xs font-semibold font-mono-numbers rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--color-focus)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateFocusCountdown(
                            settings.focusCountdownEnabled,
                            Math.min(60, (settings.focusCountdownSeconds || 3) + 1)
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        aria-label="Increase focus countdown seconds"
                      >
                        <Plus size={12} />
                      </button>
                      <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                        sec
                      </span>
                    </div>
                  </div>

                  {/* Break Countdown Row */}
                  <div className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateBreakCountdown(!settings.breakCountdownEnabled)}
                        className={`w-11 h-6 rounded-full transition-all p-0.5 flex items-center ${
                          settings.breakCountdownEnabled
                            ? 'bg-slate-800 dark:bg-slate-200'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                        aria-label="Toggle break countdown beep"
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white dark:bg-slate-900 shadow-sm transform transition-transform ${
                            settings.breakCountdownEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                      <span className="text-xs font-bold text-[var(--color-text-main)]">
                        Break Countdown
                      </span>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 transition-opacity ${
                        settings.breakCountdownEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
                      }`}
                    >
                      <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                        Last
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateBreakCountdown(
                            settings.breakCountdownEnabled,
                            Math.max(1, (settings.breakCountdownSeconds || 3) - 1)
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        aria-label="Decrease break countdown seconds"
                      >
                        <Minus size={12} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={settings.breakCountdownSeconds || 3}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) {
                            updateBreakCountdown(settings.breakCountdownEnabled, val);
                          }
                        }}
                        aria-label="Break countdown seconds"
                        className="w-12 py-1 text-center text-xs font-semibold font-mono-numbers rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--color-break)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateBreakCountdown(
                            settings.breakCountdownEnabled,
                            Math.min(60, (settings.breakCountdownSeconds || 3) + 1)
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                        aria-label="Increase break countdown seconds"
                      >
                        <Plus size={12} />
                      </button>
                      <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                        sec
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </NeuCard>

          {/* Desktop Notifications & Integration Card */}
          <NeuCard className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)] flex items-center justify-center">
                  <Bell size={19} />
                </div>
                <div>
                  <h3 className="font-semibold text-base">Desktop Notifications</h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Receive interval alerts when Pace is running in background browser tabs
                  </p>
                </div>
              </div>

              <ToggleSwitch
                checked={settings.notificationsEnabled}
                onChange={(next) => void toggleNotifications(next)}
                ariaLabel="Toggle Desktop Notifications"
                size="md"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] pt-1">
              <span className="flex items-center gap-1.5">
                <Keyboard size={14} />
                <span>Web App Shortcuts: <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold">1</code> Quick, <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold">2</code> Routines, <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold">3</code> Settings</span>
              </span>
            </div>
          </NeuCard>

          {/* Progressive Web App & Offline Card */}
          <NeuCard className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--color-border-subtle)] gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)] flex items-center justify-center shrink-0">
                  <Smartphone size={19} />
                </div>
                <div>
                  <h3 className="font-semibold text-base">Install &amp; Offline App</h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Install Pace Amigo for standalone fullscreen mode and full offline use
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                  !isOnline
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : isInstalled
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : offlineReady
                    ? 'bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]'
                    : 'bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]'
                }`}
              >
                {!isOnline
                  ? 'OFFLINE MODE'
                  : isInstalled
                  ? 'INSTALLED'
                  : offlineReady
                  ? 'OFFLINE READY'
                  : 'WEB APP'}
              </span>
            </div>

            {!isOnline && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2.5 text-xs text-amber-700 dark:text-amber-300 font-medium">
                <WifiOff size={15} className="shrink-0" />
                <span>You are currently offline. Timers, audio alerts, and saved routines continue to work locally.</span>
              </div>
            )}

            {isInstalled ? (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 size={16} />
                  <span>Pace Amigo is installed and running as an app.</span>
                </div>
              </div>
            ) : canInstall ? (
              <NeuButton
                variant="primary"
                size="md"
                onClick={() => void promptInstall()}
                className="w-full py-3 rounded-2xl flex items-center justify-center gap-2 font-bold"
              >
                <Download size={17} />
                <span>Install Pace Amigo</span>
              </NeuButton>
            ) : isIOS ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 space-y-2 text-xs text-[var(--color-text-muted)]">
                <div className="font-bold text-[var(--color-text-main)] flex items-center gap-1.5">
                  <Share size={14} className="text-[#D7195F]" />
                  <span>Install on iPhone or iPad (Safari)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                  <li>Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                </ol>
              </div>
            ) : (
              <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                Install Pace Amigo anytime from your browser&apos;s address bar or app menu for a native window and offline access.
              </p>
            )}

            <div className="flex items-center justify-between pt-1 text-xs text-[var(--color-text-muted)]">
              <span>Screen stays awake automatically while a timer runs.</span>
              {updateAvailable ? (
                <button
                  type="button"
                  onClick={applyUpdate}
                  className="inline-flex items-center gap-1.5 font-bold text-[#D7195F] hover:underline shrink-0"
                >
                  <RefreshCw size={13} />
                  <span>Apply Update</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void checkForUpdates()}
                  className="inline-flex items-center gap-1.5 font-semibold hover:text-[var(--color-text-main)] transition-colors shrink-0"
                >
                  <RefreshCw size={13} />
                  <span>Check Updates</span>
                </button>
              )}
            </div>
          </NeuCard>
        </div>
      </div>
    </div>
  );
};

