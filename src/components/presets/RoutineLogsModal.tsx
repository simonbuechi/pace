import React, { useEffect, useState } from 'react';
import {
  X,
  History,
  Calendar,
  Clock,
  Repeat2,
  Trash2,
  CheckCircle2,
  Flame,
  Coffee,
} from 'lucide-react';
import type { RoutinePreset } from '../../types';
import { usePresets } from '../../context/PresetsContext';
import { useSettings } from '../../context/SettingsContext';
import { NeuButton } from '../common/NeuButton';

interface RoutineLogsModalProps {
  preset: RoutinePreset;
  onClose: () => void;
}

export const RoutineLogsModal: React.FC<RoutineLogsModalProps> = ({ preset, onClose }) => {
  const { getLogsForPreset, deleteRoutineLog, clearLogsForPreset } = usePresets();
  const { activeFocusColor, activeBreakColor } = useSettings();
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const presetLogs = getLogsForPreset(preset.id);

  const formatDuration = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${s > 0 ? `${s}s` : ''}`.trim();
    return `${s}s`;
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();

    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `Today at ${timeStr}`;

    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} at ${timeStr}`;
  };

  const totalTimeSeconds = presetLogs.reduce((acc, l) => acc + l.totalDurationInSeconds, 0);
  const totalFocusSeconds = presetLogs.reduce((acc, l) => acc + l.focusDurationInSeconds, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${preset.name} completion logs`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn"
    >
      {/* Modal Dialog Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl neu-raised bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] overflow-hidden shadow-xl shadow-black/15 flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="p-6 pb-4 border-b border-[var(--color-border-subtle)] flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[var(--color-text-main)]">
              {preset.name}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
              History of all sessions that completed successfully without cancellation.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors shrink-0"
            title="Close"
            aria-label="Close logs modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Aggregate Telemetry Strip */}
        {presetLogs.length > 0 && (
          <div className="px-6 py-4 bg-black/5 dark:bg-white/5 border-b border-[var(--color-border-subtle)] grid grid-cols-3 gap-3">
            <div className="text-center">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--color-text-muted)] block">
                Total Runs
              </span>
              <span className="text-base font-semibold font-mono-numbers text-[var(--color-text-main)]">
                {presetLogs.length} {presetLogs.length === 1 ? 'session' : 'sessions'}
              </span>
            </div>

            <div className="text-center border-x border-[var(--color-border-subtle)]">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--color-text-muted)] block">
                Total Completed
              </span>
              <span className="text-base font-semibold font-mono-numbers text-[var(--color-text-main)]">
                {formatDuration(totalTimeSeconds)}
              </span>
            </div>

            <div className="text-center">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--color-text-muted)] block">
                Focus Time
              </span>
              <span className="text-base font-semibold font-mono-numbers text-emerald-600 dark:text-emerald-400">
                {formatDuration(totalFocusSeconds)}
              </span>
            </div>
          </div>
        )}

        {/* Logs List Area */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {presetLogs.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-center text-[var(--color-text-muted)]">
                <History size={26} />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[var(--color-text-main)]">
                  No Completion Logs Yet
                </h3>
                <p className="text-xs text-[var(--color-text-muted)] max-w-sm mx-auto mt-1 leading-relaxed">
                  When you run "{preset.name}" and finish all cycles without cancelling, its full session duration and timestamp will be logged here.
                </p>
              </div>
            </div>
          ) : (
            presetLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 size={18} />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[var(--color-text-main)] flex items-center gap-1.5">
                        <Calendar size={13} className="text-[var(--color-text-muted)]" />
                        {formatDate(log.completedAt)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        COMPLETED
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)] flex-wrap">
                      <span className="flex items-center gap-1 font-semibold text-[var(--color-text-main)]">
                        <Clock size={12} />
                        {formatDuration(log.totalDurationInSeconds)}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Repeat2 size={12} />
                        {log.cyclesCompleted} {log.cyclesCompleted === 1 ? 'cycle' : 'cycles'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1" style={{ color: activeFocusColor }}>
                        <Flame size={12} />
                        {formatDuration(log.focusDurationInSeconds)} focus
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1" style={{ color: activeBreakColor }}>
                        <Coffee size={12} />
                        {formatDuration(log.breakDurationInSeconds)} break
                      </span>
                    </div>
                  </div>
                </div>

                <div className="self-end sm:self-center">
                  <button
                    onClick={() => deleteRoutineLog(log.id)}
                    className="p-2 rounded-xl text-rose-500/70 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                    title="Delete this log entry"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 px-6 border-t border-[var(--color-border-subtle)] flex items-center justify-between gap-3">
          {presetLogs.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearLogsForPreset(preset.id);
                    setConfirmClear(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-medium hover:bg-rose-600 transition-colors"
                >
                  Confirm Clear ({presetLogs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs font-medium text-rose-500 hover:underline flex items-center gap-1.5"
              >
                <Trash2 size={13} />
                <span>Clear Routine History</span>
              </button>
            )
          ) : (
            <div />
          )}

          <NeuButton size="sm" variant="subtle" onClick={onClose} className="px-5">
            Close
          </NeuButton>
        </div>
      </div>
    </div>
  );
};
