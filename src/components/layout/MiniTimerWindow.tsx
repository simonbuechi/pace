import React, { useEffect, useState } from 'react';
import { Play, Pause, SkipForward, Maximize2, X } from 'lucide-react';
import {
  emitMiniTimerAction,
  listenMiniTimerState,
  showMainFromMini,
  toggleMiniTimerWindow,
  type MiniTimerSyncPayload,
} from '../../core/desktop';

const INITIAL_STATE: MiniTimerSyncPayload = {
  formattedTime: '25:00',
  phaseName: 'Focus',
  presetName: 'Pace Amigo',
  isRunning: false,
  isPaused: false,
  isCompleted: false,
  progress: 0,
  color: '#9123A6',
};

/**
 * Compact borderless always-on-top Mini Timer window (Tauri desktop only).
 * Drag anywhere on the pill background to reposition on screen.
 */
export const MiniTimerWindow: React.FC = () => {
  const [data, setData] = useState<MiniTimerSyncPayload>(INITIAL_STATE);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void listenMiniTimerState((payload) => {
      setData(payload);
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      unlisten?.();
    };
  }, []);

  const progressPct = Math.max(0, Math.min(100, Math.round(data.progress * 100)));

  return (
    <div
      data-tauri-drag-region
      className="relative w-screen h-screen overflow-hidden select-none flex items-center justify-between px-3.5 text-white cursor-grab active:cursor-grabbing"
      style={{
        background: `linear-gradient(135deg, ${data.color} 0%, #16141B 135%)`,
      }}
    >
      {/* Left: Phase & Countdown */}
      <div data-tauri-drag-region className="flex flex-col min-w-0 pointer-events-none">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/75 truncate leading-none">
          {data.isCompleted ? 'Done' : data.isPaused ? `${data.phaseName} • Paused` : data.phaseName}
        </span>
        <span className="font-mono-numbers text-3xl font-bold tracking-tight leading-none mt-1">
          {data.formattedTime}
        </span>
      </div>

      {/* Right: Playback & Window Controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => void emitMiniTimerAction('toggle')}
          className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 active:scale-95 flex items-center justify-center transition-all"
          title={data.isRunning ? 'Pause' : 'Resume / Start'}
          aria-label={data.isRunning ? 'Pause' : 'Resume / Start'}
        >
          {data.isRunning ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" className="ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => void emitMiniTimerAction('skip')}
          className="w-7 h-7 rounded-lg hover:bg-white/20 active:scale-95 flex items-center justify-center text-white/85 transition-all"
          title="Skip Phase"
          aria-label="Skip Phase"
        >
          <SkipForward size={14} />
        </button>

        <button
          type="button"
          onClick={() => void showMainFromMini()}
          className="w-7 h-7 rounded-lg hover:bg-white/20 active:scale-95 flex items-center justify-center text-white/85 transition-all"
          title="Open Main Window"
          aria-label="Open Main Window"
        >
          <Maximize2 size={13} />
        </button>

        <button
          type="button"
          onClick={() => void toggleMiniTimerWindow()}
          className="w-7 h-7 rounded-lg hover:bg-white/20 active:scale-95 flex items-center justify-center text-white/75 transition-all"
          title="Hide Mini Timer"
          aria-label="Hide Mini Timer"
        >
          <X size={13} />
        </button>
      </div>

      {/* Subtle Bottom Progress Strip */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/25 pointer-events-none">
        <div
          className="h-full bg-white/85 transition-all duration-300 ease-linear"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
