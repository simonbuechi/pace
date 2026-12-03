import React, { useState } from 'react';
import {
  Play,
  Plus,
  Clock,
  Repeat2,
  Layers,
  MoreVertical,
  Edit2,
  Copy,
  Trash2,
  Search,
  History,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Library,
} from 'lucide-react';
import { usePresets } from '../../context/PresetsContext';
import { useTimer } from '../../context/TimerContext';
import { useSettings } from '../../context/SettingsContext';
import type { RoutinePreset } from '../../types';
import { NeuCard } from '../common/NeuCard';
import { NeuButton } from '../common/NeuButton';
import { PresetEditor } from './PresetEditor';
import { RoutineLogsModal } from './RoutineLogsModal';

const isLibraryRoutine = (preset: RoutinePreset): boolean =>
  Boolean(preset.isLibrary) || preset.id.startsWith('default_');

const formatTotalTime = (totalSeconds: number): string => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes > 0 ? `${minutes}m` : ''}`.trim();
  }
  if (minutes > 0) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes} min`;
  }
  return `${seconds}s`;
};

export const PresetList: React.FC = () => {
  const { presets, deletePreset, duplicatePreset, getLogsForPreset } = usePresets();
  const { loadPreset } = useTimer();
  const { activeFocusColor, activeBreakColor } = useSettings();

  const [editingPreset, setEditingPreset] = useState<RoutinePreset | null | undefined>(undefined);
  const [viewingLogsPreset, setViewingLogsPreset] = useState<RoutinePreset | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [myRoutinesOpen, setMyRoutinesOpen] = useState(true);
  const [libraryOpen, setLibraryOpen] = useState(true);

  if (editingPreset !== undefined) {
    return (
      <PresetEditor
        initialPreset={editingPreset}
        onClose={() => setEditingPreset(undefined)}
      />
    );
  }

  const handleStart = (preset: RoutinePreset) => {
    loadPreset(preset, true);
  };

  const filteredPresets = presets.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
  });

  const myRoutines = filteredPresets.filter((p) => !isLibraryRoutine(p));
  const libraryRoutines = filteredPresets.filter((p) => isLibraryRoutine(p));

  const renderPresetCard = (preset: RoutinePreset) => {
    const iterationDurationSec = preset.phases.reduce((acc, p) => acc + p.durationInSeconds, 0);
    const totalDurationSec = iterationDurationSec * preset.iterations;
    const timeLabel = formatTotalTime(totalDurationSec);

    const isMenuOpen = activeMenuId === preset.id;
    const presetLogs = getLogsForPreset(preset.id);
    const logsCount = presetLogs.length;

    return (
      <NeuCard
        key={preset.id}
        className="relative p-6 flex flex-col justify-between transition-all hover:translate-y-[-2px] group"
      >
        <div>
          {/* Header row */}
          <div className="flex items-start justify-between gap-3 mb-2.5">
            <div className="flex-1 cursor-pointer" onClick={() => handleStart(preset)}>
              <h3 className="font-semibold text-base group-hover:text-[var(--color-text-main)] transition-colors leading-snug">
                {preset.name}
              </h3>
            </div>

            {/* Actions Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setConfirmDeleteId(null);
                  setActiveMenuId(isMenuOpen ? null : preset.id);
                }}
                className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-[var(--color-text-muted)] transition-all"
                title="More Options"
              >
                <MoreVertical size={18} />
              </button>

              {isMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => {
                      setActiveMenuId(null);
                      setConfirmDeleteId(null);
                    }}
                  />
                  <div className="absolute right-0 top-9 w-48 z-40 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 py-2 text-xs font-medium shadow-lg shadow-black/10">
                    <button
                      onClick={() => {
                        setActiveMenuId(null);
                        setViewingLogsPreset(preset);
                      }}
                      className="w-full px-4 py-2.5 text-left flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/5 text-emerald-600 dark:text-emerald-400"
                    >
                      <History size={14} />
                      <span>Show Logs {logsCount > 0 ? `(${logsCount})` : ''}</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveMenuId(null);
                        setEditingPreset(preset);
                      }}
                      className="w-full px-4 py-2.5 text-left flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Edit2 size={14} />
                      <span>Edit Routine</span>
                    </button>
                    <button
                      onClick={() => {
                        setActiveMenuId(null);
                        duplicatePreset(preset);
                      }}
                      className="w-full px-4 py-2.5 text-left flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Copy size={14} />
                      <span>{isLibraryRoutine(preset) ? 'Copy to My Routines' : 'Duplicate'}</span>
                    </button>
                    <button
                      onClick={() => {
                        if (confirmDeleteId === preset.id) {
                          setActiveMenuId(null);
                          setConfirmDeleteId(null);
                          deletePreset(preset.id);
                        } else {
                          setConfirmDeleteId(preset.id);
                        }
                      }}
                      className={`w-full px-4 py-2.5 text-left flex items-center gap-2.5 transition-colors ${
                        confirmDeleteId === preset.id
                          ? 'bg-rose-500 text-white font-semibold'
                          : 'text-rose-500 hover:bg-rose-500/10'
                      }`}
                    >
                      <Trash2 size={14} />
                      <span>{confirmDeleteId === preset.id ? 'Click again to delete' : 'Delete'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Description */}
          {preset.description && (
            <p className="text-xs text-[var(--color-text-muted)] line-clamp-2 mb-4 leading-relaxed">
              {preset.description}
            </p>
          )}

          {/* Visual Phase Ratio Timeline Bar */}
          <div className="mb-4 space-y-1">
            <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
              {preset.phases.map((p, idx) => {
                const ratio =
                  iterationDurationSec > 0 ? (p.durationInSeconds / iterationDurationSec) * 100 : 50;
                const color =
                  p.color ||
                  (p.type === 'focus'
                    ? preset.focusColor || activeFocusColor
                    : preset.breakColor || activeBreakColor);
                return (
                  <div
                    key={idx}
                    style={{ width: `${ratio}%`, backgroundColor: color }}
                    className="h-full first:rounded-l-full last:rounded-r-full opacity-75"
                    title={`${p.name}: ${formatTotalTime(p.durationInSeconds)}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Badges Matrix */}
          <div className="flex flex-wrap items-center gap-1.5 mb-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-[var(--color-text-main)]">
              <Clock size={12} className="text-[var(--color-text-muted)]" />
              <span>{timeLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium bg-slate-100/80 dark:bg-slate-800/70 text-[var(--color-text-muted)]">
              <Repeat2 size={12} />
              <span>{preset.iterations}x</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium bg-slate-100/80 dark:bg-slate-800/70 text-[var(--color-text-muted)]">
              <Layers size={12} />
              <span>{preset.phases.length} steps</span>
            </span>
          </div>
        </div>

        {/* Card Footer: Step list, Logs Button & Launch Button */}
        <div className="pt-3.5 border-t border-[var(--color-border-subtle)] flex items-center justify-between gap-2.5 mt-auto">
          <div className="text-[11px] text-[var(--color-text-muted)] truncate flex-1">
            {preset.phases.map((p) => p.name).join(' → ')}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setViewingLogsPreset(preset)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors active:scale-95"
              title="Show Routine Logs"
            >
              <History size={13} className={logsCount > 0 ? 'text-emerald-600 dark:text-emerald-400' : ''} />
              <span>Logs</span>
              {logsCount > 0 && (
                <span className="px-1.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-[var(--color-text-main)] text-[10px] font-semibold">
                  {logsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleStart(preset)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 active:scale-95 text-xs font-medium transition-all"
            >
              <Play size={12} fill="currentColor" />
              <span>Start</span>
            </button>
          </div>
        </div>
      </NeuCard>
    );
  };

  return (
    <div className="space-y-8 pb-24">
      {/* Header & Action Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 border-b border-[var(--color-border-subtle)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Routines</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Manage your personal workflows or launch templates from the library.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search Bar */}
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search routines..."
              className="pl-10 pr-4 py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-[var(--color-text-main)] focus:outline-none focus:ring-2 focus:ring-slate-400/40 w-48 sm:w-64 transition-all"
            />
          </div>

          <NeuButton
            variant="primary"
            size="md"
            onClick={() => setEditingPreset(null)}
            className="rounded-2xl shrink-0"
          >
            <Plus size={15} />
            <span>New Routine</span>
          </NeuButton>
        </div>
      </div>

      {/* Section 1: My Routines */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)] flex items-center justify-center">
              <Bookmark size={15} />
            </div>
            <h2 className="text-base font-semibold tracking-tight">My Routines</h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]">
              {myRoutines.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMyRoutinesOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors"
            aria-expanded={myRoutinesOpen}
          >
            <span>{myRoutinesOpen ? 'Collapse' : 'Expand'}</span>
            {myRoutinesOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {myRoutinesOpen && (
          myRoutines.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myRoutines.map(renderPresetCard)}
            </div>
          ) : !searchQuery ? (
            <div className="p-6 rounded-3xl bg-[var(--color-surface-card)]/70 border border-dashed border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left">
                <p className="text-sm font-bold text-[var(--color-text-main)]">
                  No custom routines yet
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  Create your own multi-step routine or copy any template from the Routine Library below.
                </p>
              </div>
              <NeuButton
                variant="secondary"
                size="sm"
                onClick={() => setEditingPreset(null)}
                className="rounded-xl shrink-0"
              >
                <Plus size={14} />
                <span>Create Routine</span>
              </NeuButton>
            </div>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)] py-2">
              No personal routines match &ldquo;{searchQuery}&rdquo;.
            </p>
          )
        )}
      </section>

      {/* Section 2: Routine Library */}
      <section className="space-y-4 pt-2 border-t border-[var(--color-border-subtle)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)] flex items-center justify-center">
              <Library size={15} />
            </div>
            <h2 className="text-base font-semibold tracking-tight">Routine Library</h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-[var(--color-text-muted)]">
              {libraryRoutines.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setLibraryOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors"
            aria-expanded={libraryOpen}
          >
            <span>{libraryOpen ? 'Collapse' : 'Expand'}</span>
            {libraryOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {libraryOpen && (
          libraryRoutines.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {libraryRoutines.map(renderPresetCard)}
            </div>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)] py-2">
              No library routines match &ldquo;{searchQuery}&rdquo;.
            </p>
          )
        )}
      </section>

      {filteredPresets.length === 0 && searchQuery && (
        <div className="text-center py-12 rounded-3xl bg-slate-50 dark:bg-slate-900/40 border border-dashed border-slate-200 dark:border-slate-800">
          <p className="text-sm font-bold text-[var(--color-text-muted)]">
            No routines found matching &ldquo;{searchQuery}&rdquo;
          </p>
        </div>
      )}

      {/* Routine Completion Logs Modal */}
      {viewingLogsPreset && (
        <RoutineLogsModal
          preset={viewingLogsPreset}
          onClose={() => setViewingLogsPreset(null)}
        />
      )}
    </div>
  );
};
