import React, { useState } from 'react';
import {
  Plus,
  Minus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Save,
  Check,
  Flame,
  Coffee,
  Wind,
  Timer,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import type {
  BackgroundAnimationId,
  IntervalPhase,
  IntervalPhaseType,
  RoutinePreset,
  SoundId,
} from '../../types';
import { NeuCard } from '../common/NeuCard';
import { NeuButton } from '../common/NeuButton';
import { ToggleSwitch } from '../common/ToggleSwitch';
import { usePresets } from '../../context/PresetsContext';
import { useSettings } from '../../context/SettingsContext';
import { APP_SOUNDS } from '../../core/audio';
import { BACKGROUND_OPTIONS } from '../../core/backgrounds';

interface PresetEditorProps {
  initialPreset?: RoutinePreset | null;
  onClose: () => void;
}

const FOCUS_COLOR_SUGGESTIONS = [
  { hex: '#9123A6', label: 'Violet' },
  { hex: '#D7195F', label: 'Rose' },
  { hex: '#DE5D35', label: 'Terracotta' },
  { hex: '#345E41', label: 'Forest' },
  { hex: '#2E798A', label: 'Teal' },
  { hex: '#2563EB', label: 'Cobalt' },
  { hex: '#334155', label: 'Slate' },
];

const BREAK_COLOR_SUGGESTIONS = [
  { hex: '#64748B', label: 'Grey' },
  { hex: '#475569', label: 'Slate' },
  { hex: '#78716C', label: 'Stone' },
  { hex: '#5B7A67', label: 'Sage' },
  { hex: '#2E798A', label: 'Ocean' },
  { hex: '#3F6E5D', label: 'Moss' },
  { hex: '#1E293B', label: 'Midnight' },
];

const WIZARD_STEPS = [
  { id: 0, label: 'Basics' },
  { id: 1, label: 'Intervals' },
  { id: 2, label: 'Look & Phases' },
  { id: 3, label: 'Alerts & Review' },
] as const;

export const PresetEditor: React.FC<PresetEditorProps> = ({ initialPreset, onClose }) => {
  const { savePreset } = usePresets();
  const { settings, activeFocusColor, activeBreakColor, previewSound, previewCountdownBeep } =
    useSettings();

  const [step, setStep] = useState(0);

  // Step 1: Basics
  const [name, setName] = useState(initialPreset?.name || '');
  const [description, setDescription] = useState(initialPreset?.description || '');
  const [iterations, setIterations] = useState(initialPreset?.iterations || 4);

  // Step 2: Intervals
  const [phases, setPhases] = useState<IntervalPhase[]>(() => {
    if (initialPreset?.phases?.length) {
      return [...initialPreset.phases];
    }
    return [
      {
        id: 'phase_1',
        type: 'focus',
        name: 'Focus',
        durationInSeconds: 25 * 60,
      },
      {
        id: 'phase_2',
        type: 'shortBreak',
        name: 'Break',
        durationInSeconds: 5 * 60,
      },
    ];
  });

  // Step 3: Colors, Background & Warm-up / Cool-down
  const [focusColor, setFocusColor] = useState<string | undefined>(initialPreset?.focusColor);
  const [breakColor, setBreakColor] = useState<string | undefined>(initialPreset?.breakColor);
  const [backgroundAnimation, setBackgroundAnimation] = useState<BackgroundAnimationId>(
    initialPreset?.backgroundAnimation ?? settings.backgroundAnimation ?? 'aurora'
  );
  const [warmupEnabled, setWarmupEnabled] = useState<boolean>(
    initialPreset?.warmupEnabled ?? settings.warmupEnabled
  );
  const [warmupDurationSeconds, setWarmupDurationSeconds] = useState<number>(
    initialPreset?.warmupDurationSeconds ?? settings.warmupDurationSeconds
  );
  const [cooldownEnabled, setCooldownEnabled] = useState<boolean>(
    initialPreset?.cooldownEnabled ?? settings.cooldownEnabled
  );
  const [cooldownDurationSeconds, setCooldownDurationSeconds] = useState<number>(
    initialPreset?.cooldownDurationSeconds ?? settings.cooldownDurationSeconds
  );

  // Step 4: Alert Sounds, Repetitions & Countdown Ticker
  const [focusSoundId, setFocusSoundId] = useState<SoundId>(
    initialPreset?.focusSoundId ?? settings.focusSoundId
  );
  const [breakSoundId, setBreakSoundId] = useState<SoundId>(
    initialPreset?.breakSoundId ?? settings.breakSoundId
  );
  const [focusSoundRepeat, setFocusSoundRepeat] = useState<number>(
    initialPreset?.focusSoundRepeat ?? settings.focusSoundRepeat ?? 1
  );
  const [breakSoundRepeat, setBreakSoundRepeat] = useState<number>(
    initialPreset?.breakSoundRepeat ?? settings.breakSoundRepeat ?? 1
  );
  const [focusCountdownEnabled, setFocusCountdownEnabled] = useState<boolean>(
    initialPreset?.focusCountdownEnabled ?? settings.focusCountdownEnabled
  );
  const [focusCountdownSeconds, setFocusCountdownSeconds] = useState<number>(
    initialPreset?.focusCountdownSeconds ?? settings.focusCountdownSeconds
  );
  const [breakCountdownEnabled, setBreakCountdownEnabled] = useState<boolean>(
    initialPreset?.breakCountdownEnabled ?? settings.breakCountdownEnabled
  );
  const [breakCountdownSeconds, setBreakCountdownSeconds] = useState<number>(
    initialPreset?.breakCountdownSeconds ?? settings.breakCountdownSeconds
  );

  const resolvedFocusColor = focusColor || activeFocusColor;
  const resolvedBreakColor = breakColor || activeBreakColor;

  const cycleSeconds = phases.reduce((acc, p) => acc + p.durationInSeconds, 0);
  const totalSeconds =
    cycleSeconds * iterations +
    (warmupEnabled ? warmupDurationSeconds : 0) +
    (cooldownEnabled ? cooldownDurationSeconds : 0);

  const formatDuration = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${s > 0 ? `${s}s` : ''}`.trim();
    return `${s}s`;
  };

  const handleAddPhase = (type: IntervalPhaseType = 'focus', durationMins = 15, nameText?: string) => {
    const defaultName =
      nameText ||
      (type === 'focus'
        ? `Focus ${phases.filter((p) => p.type === 'focus').length + 1}`
        : type === 'shortBreak'
        ? 'Break'
        : 'Custom');

    const newPhase: IntervalPhase = {
      id: `p_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type,
      name: defaultName,
      durationInSeconds: durationMins * 60,
    };
    setPhases([...phases, newPhase]);
  };

  const handleUpdatePhase = (index: number, updates: Partial<IntervalPhase>) => {
    setPhases((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], ...updates };
      return updated;
    });
  };

  const handleAdjustPhaseDuration = (index: number, deltaMinutes: number) => {
    setPhases((prev) => {
      const updated = [...prev];
      const cur = updated[index].durationInSeconds;
      const next = Math.max(5, Math.min(180 * 60, cur + deltaMinutes * 60));
      updated[index] = { ...updated[index], durationInSeconds: next };
      return updated;
    });
  };

  const handleRemovePhase = (index: number) => {
    if (phases.length <= 1) return;
    setPhases(phases.filter((_, i) => i !== index));
  };

  const handleMovePhase = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= phases.length) return;

    setPhases((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
  };

  const handleSave = () => {
    if (!name.trim()) return;

    const preset: RoutinePreset = {
      id: initialPreset?.id || `preset_${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      iterations,
      phases,
      focusColor,
      breakColor,
      backgroundAnimation,
      focusSoundId,
      breakSoundId,
      focusSoundRepeat,
      breakSoundRepeat,
      warmupEnabled,
      warmupDurationSeconds,
      cooldownEnabled,
      cooldownDurationSeconds,
      focusCountdownEnabled,
      focusCountdownSeconds,
      breakCountdownEnabled,
      breakCountdownSeconds,
      isCustomSequence: true,
      isLibrary: initialPreset?.isLibrary ?? false,
      createdAt: initialPreset?.createdAt || new Date().toISOString(),
    };

    savePreset(preset);
    onClose();
  };

  const canAdvance = step === 0 ? name.trim().length > 0 : true;

  const numInputCls =
    'w-12 py-1 text-center text-xs font-semibold font-mono-numbers rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-slate-400/40 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

  const smallStepBtnCls =
    'w-7 h-7 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors';

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--color-border-subtle)]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors"
            title="Back to Routines"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
              {initialPreset ? `Edit "${initialPreset.name}"` : 'New Routine'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--color-text-muted)] font-mono-numbers hidden sm:inline">
            Total: {formatDuration(totalSeconds)}
          </span>
          {initialPreset && (
            <NeuButton
              variant="secondary"
              size="sm"
              onClick={handleSave}
              disabled={!name.trim()}
            >
              <Save size={14} />
              <span>Save</span>
            </NeuButton>
          )}
        </div>
      </div>

      {/* Wizard Step Indicator */}
      <nav aria-label="Routine creation steps" className="grid grid-cols-4 gap-2">
        {WIZARD_STEPS.map((s) => {
          const isCurrent = step === s.id;
          const isCompleted = step > s.id;
          const isDisabled = s.id > 0 && !name.trim();

          return (
            <button
              key={s.id}
              type="button"
              disabled={isDisabled}
              onClick={() => setStep(s.id)}
              className={`px-3 py-2.5 rounded-2xl border text-left transition-all flex items-center gap-2.5 disabled:opacity-45 disabled:cursor-not-allowed ${
                isCurrent
                  ? 'bg-white dark:bg-slate-800 border-slate-900/25 dark:border-white/25 ring-1 ring-slate-900/10 dark:ring-white/15 shadow-sm'
                  : 'bg-slate-50/70 dark:bg-slate-800/35 border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                  isCurrent || isCompleted
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-200/80 dark:bg-slate-700 text-[var(--color-text-muted)]'
                }`}
              >
                {isCompleted ? <Check size={12} strokeWidth={3} /> : s.id + 1}
              </div>
              <span
                className={`text-xs truncate ${
                  isCurrent
                    ? 'font-semibold text-[var(--color-text-main)]'
                    : 'font-medium text-[var(--color-text-muted)]'
                }`}
              >
                {s.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Step Content Card */}
      <NeuCard className="p-6 space-y-6">
        {/* ==================== STEP 1: BASICS ==================== */}
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold">Routine Details</h2>
              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                Give your routine a name and choose how many rounds it should repeat.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1.5">
                  Routine Title *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Deep Work, BJJ Sparring, Morning HIIT"
                  autoFocus
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 text-[var(--color-text-main)] font-medium text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1.5">
                  Description (optional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short note about this routine..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 text-[var(--color-text-main)] text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40 resize-none"
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[var(--color-text-main)]">
                    Repeat Rounds
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)]">
                    Number of times to repeat the interval sequence
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIterations(Math.max(1, iterations - 1))}
                    className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                    aria-label="Decrease rounds"
                  >
                    <Minus size={14} />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={iterations}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setIterations(isNaN(val) ? 1 : Math.max(1, Math.min(99, val)));
                    }}
                    aria-label="Repeat rounds"
                    className="w-14 py-1.5 text-center text-base font-semibold font-mono-numbers rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-slate-400/40 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={() => setIterations(Math.min(99, iterations + 1))}
                    className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                    aria-label="Increase rounds"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== STEP 2: INTERVALS ==================== */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Interval Sequence</h2>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  Configure the steps executed during each round ({phases.length}{' '}
                  {phases.length === 1 ? 'step' : 'steps'}).
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddPhase('focus', 25, 'Focus')}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 text-xs font-medium flex items-center gap-1.5 text-[var(--color-text-main)] transition-colors"
                >
                  <Flame size={13} className="text-[var(--color-text-muted)]" />
                  <span>+ Focus</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPhase('shortBreak', 5, 'Break')}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 text-xs font-medium flex items-center gap-1.5 text-[var(--color-text-main)] transition-colors"
                >
                  <Coffee size={13} className="text-[var(--color-text-muted)]" />
                  <span>+ Break</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {phases.map((phase, idx) => {
                const minutes = Math.floor(phase.durationInSeconds / 60);
                const seconds = phase.durationInSeconds % 60;
                const isFocus = phase.type === 'focus';
                const isBreak = phase.type === 'shortBreak' || phase.type === 'longBreak';
                const dotColor = isFocus
                  ? resolvedFocusColor
                  : isBreak
                  ? resolvedBreakColor
                  : '#D97706';

                return (
                  <div
                    key={phase.id}
                    className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <span
                          className="w-6 h-6 rounded-lg text-white text-[11px] font-semibold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: dotColor }}
                        >
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={phase.name}
                          onChange={(e) => handleUpdatePhase(idx, { name: e.target.value })}
                          className="font-medium text-sm bg-transparent border border-transparent focus:border-slate-200 dark:focus:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:outline-none flex-1 min-w-0 text-[var(--color-text-main)] px-2 py-1 rounded-lg transition-all"
                          placeholder="Phase name..."
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMovePhase(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 disabled:opacity-30 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                          title="Move Up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMovePhase(idx, 'down')}
                          disabled={idx === phases.length - 1}
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 disabled:opacity-30 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                          title="Move Down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePhase(idx)}
                          disabled={phases.length <= 1}
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 text-rose-500 disabled:opacity-30"
                          title="Remove Phase"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--color-border-subtle)]">
                      {/* Phase Type Selector */}
                      <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-slate-200/60 dark:bg-slate-800">
                        {(['focus', 'shortBreak', 'custom'] as IntervalPhaseType[]).map((type) => {
                          const active = phase.type === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => handleUpdatePhase(idx, { type })}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                                active
                                  ? 'bg-white dark:bg-slate-700 text-[var(--color-text-main)] shadow-sm'
                                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
                              }`}
                            >
                              {type === 'focus' ? 'Focus' : type === 'shortBreak' ? 'Break' : 'Custom'}
                            </button>
                          );
                        })}
                      </div>

                      {/* Duration Inputs */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAdjustPhaseDuration(idx, -1)}
                          className={smallStepBtnCls}
                          title="-1 min"
                        >
                          <Minus size={12} />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={360}
                          value={minutes}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            const m = isNaN(val) ? 0 : Math.max(0, Math.min(360, val));
                            handleUpdatePhase(idx, { durationInSeconds: Math.max(5, m * 60 + seconds) });
                          }}
                          aria-label="Phase minutes"
                          className={numInputCls}
                        />
                        <span className="text-[11px] font-medium text-[var(--color-text-muted)]">m</span>
                        <input
                          type="number"
                          min={0}
                          max={59}
                          value={seconds}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            const s = isNaN(val) ? 0 : Math.max(0, Math.min(59, val));
                            handleUpdatePhase(idx, { durationInSeconds: Math.max(5, minutes * 60 + s) });
                          }}
                          aria-label="Phase seconds"
                          className={numInputCls}
                        />
                        <span className="text-[11px] font-medium text-[var(--color-text-muted)]">s</span>
                        <button
                          type="button"
                          onClick={() => handleAdjustPhaseDuration(idx, 1)}
                          className={smallStepBtnCls}
                          title="+1 min"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== STEP 3: COLORS & PHASES ==================== */}
        {step === 2 && (
          <div className="space-y-6">
            {/* Colors Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold">Interval Colors</h2>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                    Pick a suggested swatch or choose any custom color for this routine.
                  </p>
                </div>
                {(focusColor || breakColor) && (
                  <button
                    type="button"
                    onClick={() => {
                      setFocusColor(undefined);
                      setBreakColor(undefined);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:underline"
                  >
                    <RotateCcw size={12} />
                    <span>Use Defaults</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Focus Color Picker */}
                <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--color-text-main)]">
                      Focus Color
                    </span>
                    <span className="text-[11px] font-mono-numbers text-[var(--color-text-muted)] uppercase">
                      {resolvedFocusColor}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {FOCUS_COLOR_SUGGESTIONS.map((c) => {
                      const active = resolvedFocusColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setFocusColor(c.hex)}
                          title={c.label}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                            active ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : ''
                          }`}
                          style={{ backgroundColor: c.hex }}
                        >
                          {active && <Check size={12} className="text-white" strokeWidth={3} />}
                        </button>
                      );
                    })}

                    {/* Free Color Picker */}
                    <label
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] cursor-pointer"
                      title="Pick any custom color"
                    >
                      <input
                        type="color"
                        value={resolvedFocusColor}
                        onChange={(e) => setFocusColor(e.target.value)}
                        className="w-4 h-4 rounded cursor-pointer border-none bg-transparent"
                      />
                      <span>Custom</span>
                    </label>
                  </div>
                </div>

                {/* Break Color Picker */}
                <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--color-text-main)]">
                      Break Color
                    </span>
                    <span className="text-[11px] font-mono-numbers text-[var(--color-text-muted)] uppercase">
                      {resolvedBreakColor}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {BREAK_COLOR_SUGGESTIONS.map((c) => {
                      const active = resolvedBreakColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setBreakColor(c.hex)}
                          title={c.label}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                            active ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : ''
                          }`}
                          style={{ backgroundColor: c.hex }}
                        >
                          {active && <Check size={12} className="text-white" strokeWidth={3} />}
                        </button>
                      );
                    })}

                    {/* Free Color Picker */}
                    <label
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] cursor-pointer"
                      title="Pick any custom color"
                    >
                      <input
                        type="color"
                        value={resolvedBreakColor}
                        onChange={(e) => setBreakColor(e.target.value)}
                        className="w-4 h-4 rounded cursor-pointer border-none bg-transparent"
                      />
                      <span>Custom</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Background & Animation Selector */}
            <div className="pt-4 border-t border-[var(--color-border-subtle)] space-y-3">
              <div>
                <h2 className="text-base font-semibold">Visualizer Background</h2>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  Choose a static or animated WebGL background while this routine runs.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {BACKGROUND_OPTIONS.map(({ id, label, desc, icon: Icon }) => {
                  const isSelected = backgroundAnimation === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setBackgroundAnimation(id as BackgroundAnimationId)}
                      className={`p-3 rounded-2xl flex items-center gap-2.5 text-left transition-all border ${
                        isSelected
                          ? 'bg-white dark:bg-slate-800 border-slate-900/25 dark:border-white/25 ring-1 ring-slate-900/10 dark:ring-white/15 shadow-sm'
                          : 'bg-slate-50/60 dark:bg-slate-800/35 border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]'
                        }`}
                      >
                        <Icon size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-xs text-[var(--color-text-main)] truncate">
                          {label}
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)] truncate">
                          {desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Warm-up & Cool-down Section */}
            <div className="pt-4 border-t border-[var(--color-border-subtle)] space-y-3">
              <div>
                <h2 className="text-base font-semibold">Warm-up &amp; Cool-down</h2>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  Optional phases that run before round 1 and after the final round.
                </p>
              </div>

              {/* Warm-up */}
              {(() => {
                const wMin = Math.floor(warmupDurationSeconds / 60);
                const wSec = warmupDurationSeconds % 60;
                return (
                  <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <ToggleSwitch
                        checked={warmupEnabled}
                        onChange={setWarmupEnabled}
                        ariaLabel="Toggle routine warm-up"
                      />
                      <div>
                        <div className="text-xs font-medium text-[var(--color-text-main)] flex items-center gap-1.5">
                          <Flame size={13} className="text-[var(--color-text-muted)]" />
                          <span>Warm-up</span>
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)]">Runs first</div>
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 transition-opacity ${
                        warmupEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setWarmupDurationSeconds(Math.max(5, warmupDurationSeconds - 15))}
                        className={smallStepBtnCls}
                        aria-label="Decrease warm-up"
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
                          setWarmupDurationSeconds(Math.max(5, m * 60 + wSec));
                        }}
                        aria-label="Warm-up minutes"
                        className={numInputCls}
                      />
                      <span className="text-[10px] font-medium text-[var(--color-text-muted)]">m</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={wSec}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const s = isNaN(val) ? 0 : Math.max(0, Math.min(59, val));
                          setWarmupDurationSeconds(Math.max(5, wMin * 60 + s));
                        }}
                        aria-label="Warm-up seconds"
                        className={numInputCls}
                      />
                      <span className="text-[10px] font-medium text-[var(--color-text-muted)]">s</span>
                      <button
                        type="button"
                        onClick={() => setWarmupDurationSeconds(Math.min(3600, warmupDurationSeconds + 15))}
                        className={smallStepBtnCls}
                        aria-label="Increase warm-up"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Cool-down */}
              {(() => {
                const cMin = Math.floor(cooldownDurationSeconds / 60);
                const cSec = cooldownDurationSeconds % 60;
                return (
                  <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <ToggleSwitch
                        checked={cooldownEnabled}
                        onChange={setCooldownEnabled}
                        ariaLabel="Toggle routine cool-down"
                      />
                      <div>
                        <div className="text-xs font-medium text-[var(--color-text-main)] flex items-center gap-1.5">
                          <Wind size={13} className="text-[var(--color-text-muted)]" />
                          <span>Cool-down</span>
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)]">Runs last</div>
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 transition-opacity ${
                        cooldownEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setCooldownDurationSeconds(Math.max(5, cooldownDurationSeconds - 15))}
                        className={smallStepBtnCls}
                        aria-label="Decrease cool-down"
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
                          setCooldownDurationSeconds(Math.max(5, m * 60 + cSec));
                        }}
                        aria-label="Cool-down minutes"
                        className={numInputCls}
                      />
                      <span className="text-[10px] font-medium text-[var(--color-text-muted)]">m</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={cSec}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const s = isNaN(val) ? 0 : Math.max(0, Math.min(59, val));
                          setCooldownDurationSeconds(Math.max(5, cMin * 60 + s));
                        }}
                        aria-label="Cool-down seconds"
                        className={numInputCls}
                      />
                      <span className="text-[10px] font-medium text-[var(--color-text-muted)]">s</span>
                      <button
                        type="button"
                        onClick={() => setCooldownDurationSeconds(Math.min(3600, cooldownDurationSeconds + 15))}
                        className={smallStepBtnCls}
                        aria-label="Increase cool-down"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ==================== STEP 4: ALERTS & REVIEW ==================== */}
        {step === 3 && (
          <div className="space-y-6">
            {/* Focus & Break Alert Sounds + Repetitions */}
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Volume2 size={16} className="text-[var(--color-text-muted)]" />
                  <span>Interval Alert Sounds</span>
                </h2>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  Choose the alert sound and how many times it repeats (1–5×) when Focus or Break starts.
                </p>
              </div>

              {/* Focus Alert Sound */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--color-text-main)]">
                    Focus Alert
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[var(--color-text-muted)]">Repeat:</span>
                    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60">
                      {[1, 2, 3, 4, 5].map((count) => {
                        const active = focusSoundRepeat === count;
                        return (
                          <button
                            key={`wiz_focus_rep_${count}`}
                            type="button"
                            onClick={() => setFocusSoundRepeat(count)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-white dark:bg-slate-700 text-[var(--color-text-main)] shadow-sm'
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {APP_SOUNDS.map((s) => {
                    const isSelected = focusSoundId === s.id;
                    return (
                      <div
                        key={`wiz_focus_${s.id}`}
                        onClick={() => setFocusSoundId(s.id as SoundId)}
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
                            previewSound(s.id as SoundId, focusSoundRepeat);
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

              {/* Break Alert Sound */}
              <div className="space-y-2 pt-2 border-t border-[var(--color-border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--color-text-main)]">
                    Break Alert
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[var(--color-text-muted)]">Repeat:</span>
                    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60">
                      {[1, 2, 3, 4, 5].map((count) => {
                        const active = breakSoundRepeat === count;
                        return (
                          <button
                            key={`wiz_break_rep_${count}`}
                            type="button"
                            onClick={() => setBreakSoundRepeat(count)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-white dark:bg-slate-700 text-[var(--color-text-main)] shadow-sm'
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {APP_SOUNDS.map((s) => {
                    const isSelected = breakSoundId === s.id;
                    return (
                      <div
                        key={`wiz_break_${s.id}`}
                        onClick={() => setBreakSoundId(s.id as SoundId)}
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
                            previewSound(s.id as SoundId, breakSoundRepeat);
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
            </div>

            {/* Countdown Ticker Section */}
            <div className="space-y-3 pt-4 border-t border-[var(--color-border-subtle)]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <Timer size={16} className="text-[var(--color-text-muted)]" />
                    <span>Countdown Ticker</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                    Short beep each second during the final 1–60 seconds of an interval.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={previewCountdownBeep}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-main)] transition-colors"
                >
                  <Play size={11} fill="currentColor" />
                  <span>Test Beep</span>
                </button>
              </div>

              {/* Focus Countdown */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ToggleSwitch
                    checked={focusCountdownEnabled}
                    onChange={setFocusCountdownEnabled}
                    ariaLabel="Toggle focus countdown ticker"
                  />
                  <span className="text-xs font-medium text-[var(--color-text-main)]">
                    Focus Countdown
                  </span>
                </div>

                <div
                  className={`flex items-center gap-1.5 transition-opacity ${
                    focusCountdownEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
                  }`}
                >
                  <span className="text-[11px] text-[var(--color-text-muted)]">Last</span>
                  <button
                    type="button"
                    onClick={() => setFocusCountdownSeconds(Math.max(1, focusCountdownSeconds - 1))}
                    className={smallStepBtnCls}
                  >
                    <Minus size={12} />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={focusCountdownSeconds}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!isNaN(val)) setFocusCountdownSeconds(Math.max(1, Math.min(60, val)));
                    }}
                    className={numInputCls}
                  />
                  <button
                    type="button"
                    onClick={() => setFocusCountdownSeconds(Math.min(60, focusCountdownSeconds + 1))}
                    className={smallStepBtnCls}
                  >
                    <Plus size={12} />
                  </button>
                  <span className="text-[11px] text-[var(--color-text-muted)]">sec</span>
                </div>
              </div>

              {/* Break Countdown */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ToggleSwitch
                    checked={breakCountdownEnabled}
                    onChange={setBreakCountdownEnabled}
                    ariaLabel="Toggle break countdown ticker"
                  />
                  <span className="text-xs font-medium text-[var(--color-text-main)]">
                    Break Countdown
                  </span>
                </div>

                <div
                  className={`flex items-center gap-1.5 transition-opacity ${
                    breakCountdownEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
                  }`}
                >
                  <span className="text-[11px] text-[var(--color-text-muted)]">Last</span>
                  <button
                    type="button"
                    onClick={() => setBreakCountdownSeconds(Math.max(1, breakCountdownSeconds - 1))}
                    className={smallStepBtnCls}
                  >
                    <Minus size={12} />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={breakCountdownSeconds}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!isNaN(val)) setBreakCountdownSeconds(Math.max(1, Math.min(60, val)));
                    }}
                    className={numInputCls}
                  />
                  <button
                    type="button"
                    onClick={() => setBreakCountdownSeconds(Math.min(60, breakCountdownSeconds + 1))}
                    className={smallStepBtnCls}
                  >
                    <Plus size={12} />
                  </button>
                  <span className="text-[11px] text-[var(--color-text-muted)]">sec</span>
                </div>
              </div>
            </div>

            {/* Summary Review Box */}
            <div className="pt-4 border-t border-[var(--color-border-subtle)] space-y-3">
              <h3 className="text-sm font-semibold text-[var(--color-text-main)]">Summary</h3>
              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[var(--color-text-muted)] block">Routine</span>
                  <span className="font-semibold text-[var(--color-text-main)] truncate block mt-0.5">
                    {name || 'Untitled'}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--color-text-muted)] block">Total Time</span>
                  <span className="font-semibold font-mono-numbers text-[var(--color-text-main)] block mt-0.5">
                    {formatDuration(totalSeconds)}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--color-text-muted)] block">Rounds &amp; Steps</span>
                  <span className="font-semibold text-[var(--color-text-main)] block mt-0.5">
                    {iterations}× • {phases.length} steps
                  </span>
                </div>
                <div>
                  <span className="text-[var(--color-text-muted)] block">Colors</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className="w-4 h-4 rounded-full border border-black/10 dark:border-white/10"
                      style={{ backgroundColor: resolvedFocusColor }}
                      title="Focus color"
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/10 dark:border-white/10"
                      style={{ backgroundColor: resolvedBreakColor }}
                      title="Break color"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Footer Navigation */}
        <div className="pt-4 border-t border-[var(--color-border-subtle)] flex items-center justify-between gap-3">
          {step === 0 ? (
            <NeuButton size="sm" variant="subtle" onClick={onClose}>
              Cancel
            </NeuButton>
          ) : (
            <NeuButton size="sm" variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))}>
              <ArrowLeft size={14} />
              <span>Back</span>
            </NeuButton>
          )}

          {step < WIZARD_STEPS.length - 1 ? (
            <NeuButton
              size="md"
              variant="secondary"
              disabled={!canAdvance}
              onClick={() => setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))}
              className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 border-transparent"
            >
              <span>Next</span>
              <ArrowRight size={15} />
            </NeuButton>
          ) : (
            <NeuButton
              size="md"
              variant="primary"
              disabled={!name.trim()}
              onClick={handleSave}
              className="px-6"
            >
              <Save size={15} />
              <span>Save Routine</span>
            </NeuButton>
          )}
        </div>
      </NeuCard>
    </div>
  );
};
