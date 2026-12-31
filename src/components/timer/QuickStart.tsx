import React, { useEffect, useState } from 'react';
import {
  Play,
  Flame,
  Coffee,
  Repeat2,
  Plus,
  Minus,
  BookmarkPlus,
  Check,
} from 'lucide-react';
import { useTimer } from '../../context/TimerContext';
import { useSettings } from '../../context/SettingsContext';
import { usePresets } from '../../context/PresetsContext';
import { useI18n } from '../../i18n/I18nContext';
import { StorageService } from '../../core/storage';
import { NeuCard } from '../common/NeuCard';
import { NeuButton } from '../common/NeuButton';
import type { RoutinePreset } from '../../types';

export const QuickStart: React.FC = () => {
  const { loadPreset } = useTimer();
  const { activeFocusColor, activeBreakColor, settings } = useSettings();
  const { savePreset } = usePresets();
  const { t } = useI18n();

  const initialDraft = StorageService.getQuickStart();
  const [focusMinutes, setFocusMinutes] = useState(initialDraft.focusMinutes);
  const [focusSeconds, setFocusSeconds] = useState(initialDraft.focusSeconds);
  const [breakMinutes, setBreakMinutes] = useState(initialDraft.breakMinutes);
  const [breakSeconds, setBreakSeconds] = useState(initialDraft.breakSeconds);
  const [iterations, setIterations] = useState(initialDraft.iterations);

  const [showSaveForm, setShowSaveForm] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  // Persist last-used Quick Start settings automatically
  useEffect(() => {
    StorageService.saveQuickStart({
      focusMinutes,
      focusSeconds,
      breakMinutes,
      breakSeconds,
      iterations,
    });
  }, [focusMinutes, focusSeconds, breakMinutes, breakSeconds, iterations]);

  const focusTotalSec = Math.max(5, focusMinutes * 60 + focusSeconds);
  const breakTotalSec = Math.max(5, breakMinutes * 60 + breakSeconds);
  const cycleTotalSec = focusTotalSec + breakTotalSec;
  const warmupSec = settings.warmupEnabled ? settings.warmupDurationSeconds : 0;
  const cooldownSec = settings.cooldownEnabled ? settings.cooldownDurationSeconds : 0;
  const totalSeconds = cycleTotalSec * iterations + warmupSec + cooldownSec;

  const formatDuration = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${s > 0 ? `${s}s` : ''}`.trim();
    return `${s}s`;
  };

  const focusRatio = cycleTotalSec > 0 ? (focusTotalSec / cycleTotalSec) * 100 : 80;
  const breakRatio = 100 - focusRatio;

  const finishTime = new Date(Date.now() + totalSeconds * 1000);
  const formattedFinishTime = finishTime.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleAdjustFocus = (deltaMins: number, deltaSecs = 0) => {
    const nextTotal = Math.max(5, Math.min(720 * 60, focusTotalSec + deltaMins * 60 + deltaSecs));
    setFocusMinutes(Math.floor(nextTotal / 60));
    setFocusSeconds(nextTotal % 60);
  };

  const handleAdjustBreak = (deltaMins: number, deltaSecs = 0) => {
    const nextTotal = Math.max(5, Math.min(180 * 60, breakTotalSec + deltaMins * 60 + deltaSecs));
    setBreakMinutes(Math.floor(nextTotal / 60));
    setBreakSeconds(nextTotal % 60);
  };

  const handleStart = () => {
    const quickPreset: RoutinePreset = {
      id: `quick_${Date.now()}`,
      name: 'Quick Start',
      description: `${formatDuration(focusTotalSec)} focus • ${formatDuration(breakTotalSec)} break • ${iterations} rounds`,
      iterations,
      createdAt: new Date().toISOString(),
      phases: [
        {
          id: 'quick_p_focus',
          type: 'focus',
          name: 'Focus',
          durationInSeconds: focusTotalSec,
        },
        {
          id: 'quick_p_break',
          type: 'shortBreak',
          name: 'Break',
          durationInSeconds: breakTotalSec,
        },
      ],
    };

    loadPreset(quickPreset, true);
  };

  const handleSaveAsRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = routineName.trim();
    if (!trimmed) return;

    const newPreset: RoutinePreset = {
      id: `custom_${Date.now()}`,
      name: trimmed,
      description: `${formatDuration(focusTotalSec)} ${t('focus').toLowerCase()} • ${formatDuration(breakTotalSec)} ${t('break').toLowerCase()} • ${iterations} ${t('rounds').toLowerCase()}`,
      iterations,
      isLibrary: false,
      createdAt: new Date().toISOString(),
      phases: [
        {
          id: `custom_focus_${Date.now()}`,
          type: 'focus',
          name: t('focus'),
          durationInSeconds: focusTotalSec,
        },
        {
          id: `custom_break_${Date.now()}`,
          type: 'shortBreak',
          name: t('break'),
          durationInSeconds: breakTotalSec,
        },
      ],
    };

    savePreset(newPreset);
    setRoutineName('');
    setShowSaveForm(false);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2600);
  };

  const numberInputClass =
    'w-14 sm:w-16 py-1.5 text-center text-xl font-semibold font-mono-numbers rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-slate-400/40 dark:focus:ring-slate-500/40 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

  const stepBtnClass =
    'w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 active:scale-95 flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors';

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-6">
      {/* Compact Header */}
      <div className="pb-2 border-b border-[var(--color-border-subtle)]">
        <h1 className="text-2xl font-semibold tracking-tight">{t('quickStartTitle')}</h1>
      </div>

      {/* Single-Column Unified Card */}
      <NeuCard className="p-0 divide-y divide-[var(--color-border-subtle)]">
        {/* Focus Row */}
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)] shrink-0">
              <Flame size={17} />
            </div>
            <h2 className="font-medium text-sm text-[var(--color-text-main)]">{t('focus')}</h2>
          </div>

          <div className="flex items-center justify-center gap-2">
            {/* Minutes */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAdjustFocus(-1, 0)}
                className={stepBtnClass}
                aria-label="Decrease focus minutes"
              >
                <Minus size={14} />
              </button>
              <div className="flex flex-col items-center">
                <input
                  type="number"
                  min={0}
                  max={720}
                  value={focusMinutes}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setFocusMinutes(isNaN(val) ? 0 : Math.max(0, Math.min(720, val)));
                  }}
                  aria-label="Focus minutes"
                  className={numberInputClass}
                />
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mt-0.5">
                  min
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleAdjustFocus(1, 0)}
                className={stepBtnClass}
                aria-label="Increase focus minutes"
              >
                <Plus size={14} />
              </button>
            </div>

            <span className="text-lg font-black text-[var(--color-text-muted)] opacity-40 pb-4">:</span>

            {/* Seconds */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAdjustFocus(0, -15)}
                className={stepBtnClass}
                title="-15s"
                aria-label="Decrease focus seconds"
              >
                <Minus size={14} />
              </button>
              <div className="flex flex-col items-center">
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={focusSeconds}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setFocusSeconds(isNaN(val) ? 0 : Math.max(0, Math.min(59, val)));
                  }}
                  aria-label="Focus seconds"
                  className={numberInputClass}
                />
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mt-0.5">
                  sec
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleAdjustFocus(0, 15)}
                className={stepBtnClass}
                title="+15s"
                aria-label="Increase focus seconds"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Break Row */}
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)] shrink-0">
              <Coffee size={17} />
            </div>
            <h2 className="font-medium text-sm text-[var(--color-text-main)]">{t('break')}</h2>
          </div>

          <div className="flex items-center justify-center gap-2">
            {/* Minutes */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAdjustBreak(-1, 0)}
                className={stepBtnClass}
                aria-label="Decrease break minutes"
              >
                <Minus size={14} />
              </button>
              <div className="flex flex-col items-center">
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={breakMinutes}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setBreakMinutes(isNaN(val) ? 0 : Math.max(0, Math.min(180, val)));
                  }}
                  aria-label="Break minutes"
                  className={numberInputClass}
                />
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mt-0.5">
                  min
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleAdjustBreak(1, 0)}
                className={stepBtnClass}
                aria-label="Increase break minutes"
              >
                <Plus size={14} />
              </button>
            </div>

            <span className="text-lg font-black text-[var(--color-text-muted)] opacity-40 pb-4">:</span>

            {/* Seconds */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAdjustBreak(0, -15)}
                className={stepBtnClass}
                title="-15s"
                aria-label="Decrease break seconds"
              >
                <Minus size={14} />
              </button>
              <div className="flex flex-col items-center">
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={breakSeconds}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setBreakSeconds(isNaN(val) ? 0 : Math.max(0, Math.min(59, val)));
                  }}
                  aria-label="Break seconds"
                  className={numberInputClass}
                />
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mt-0.5">
                  sec
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleAdjustBreak(0, 15)}
                className={stepBtnClass}
                title="+15s"
                aria-label="Increase break seconds"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Rounds Row */}
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)] shrink-0">
              <Repeat2 size={17} />
            </div>
            <h2 className="font-medium text-sm text-[var(--color-text-main)]">{t('rounds')}</h2>
          </div>

          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => setIterations(Math.max(1, iterations - 1))}
              className={stepBtnClass}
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
              aria-label="Rounds"
              className={numberInputClass}
            />
            <button
              type="button"
              onClick={() => setIterations(Math.min(99, iterations + 1))}
              className={stepBtnClass}
              aria-label="Increase rounds"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        {/* Summary & Start Section */}
        <div className="p-5 space-y-4 bg-slate-50/50 dark:bg-slate-900/25 rounded-b-3xl">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-medium text-[var(--color-text-muted)]">
                  {t('total')}
                </span>
                <span className="text-xl font-semibold font-mono-numbers tracking-tight text-[var(--color-text-main)]">
                  {formatDuration(totalSeconds)}
                </span>
              </div>
              <span className="text-xs text-[var(--color-text-muted)]">
                {t('finishesAt')} <span className="font-medium text-[var(--color-text-main)]">{formattedFinishTime}</span>
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-slate-200/80 dark:bg-slate-800">
              <div
                className="h-full transition-all duration-300 opacity-80"
                style={{ width: `${focusRatio}%`, backgroundColor: activeFocusColor }}
              />
              <div
                className="h-full transition-all duration-300 opacity-80"
                style={{ width: `${breakRatio}%`, backgroundColor: activeBreakColor }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <NeuButton
              variant="primary"
              size="lg"
              onClick={handleStart}
              className="flex-1 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 rounded-2xl group"
            >
              <Play size={16} fill="currentColor" className="group-hover:scale-105 transition-transform" />
              <span>{t('startSession')}</span>
            </NeuButton>

            <button
              type="button"
              onClick={() => {
                setShowSaveForm((prev) => !prev);
                setJustSaved(false);
              }}
              className="sm:w-auto px-4 py-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium text-[var(--color-text-main)] flex items-center justify-center gap-2 transition-colors active:scale-95 shrink-0"
              title={t('saveAsRoutine')}
            >
              {justSaved ? <Check size={16} className="text-emerald-500" /> : <BookmarkPlus size={16} />}
              <span className="sm:hidden lg:inline">
                {justSaved ? t('savedToRoutines') : t('saveAsRoutine')}
              </span>
            </button>
          </div>

          {showSaveForm && (
            <form
              onSubmit={handleSaveAsRoutine}
              className="flex items-center gap-2 pt-1 animate-in fade-in duration-150"
            >
              <input
                type="text"
                autoFocus
                value={routineName}
                onChange={(e) => setRoutineName(e.target.value)}
                placeholder={t('routineNamePlaceholder')}
                className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-slate-400/40"
              />
              <button
                type="submit"
                disabled={!routineName.trim()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#9123A6] to-[#D7195F] text-white text-xs font-semibold hover:brightness-110 transition-all disabled:opacity-50"
              >
                {t('save')}
              </button>
              <button
                type="button"
                onClick={() => setShowSaveForm(false)}
                className="px-3 py-2 rounded-xl text-xs font-medium text-[var(--color-text-muted)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {t('cancel')}
              </button>
            </form>
          )}
        </div>
      </NeuCard>
    </div>
  );
};
