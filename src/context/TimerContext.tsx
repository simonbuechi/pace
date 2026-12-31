import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import type { IntervalPhase, RoutinePreset, TimerState, RoutineLog } from '../types';
import { DEFAULT_PRESETS } from '../core/storage';
import { useSettings } from './SettingsContext';
import { usePresets } from './PresetsContext';
import { audioController } from '../core/audio';
import { notificationController } from '../core/notifications';
import { wakeLockController } from '../core/wakeLock';
import { appBadgeController } from '../core/appBadge';
import {
  emitMiniTimerState,
  listenMiniTimerAction,
  listenTrayLaunchPreset,
  listenTrayToggleMute,
  listenTrayToggleTimer,
  showMainFromMini,
  updateTaskbarProgress,
  updateTrayPresets,
  updateTrayState,
} from '../core/desktop';

interface TimerContextType {
  state: TimerState;
  currentPhase: IntervalPhase;
  progress: number; // 0.0 (start) to 1.0 (completed)
  formattedTime: string;
  isVisualizerOpen: boolean;
  openVisualizer: () => void;
  closeVisualizer: () => void;
  loadPreset: (preset: RoutinePreset, autoStart?: boolean) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  skipNext: () => void;
  skipPrevious: () => void;
  toggleFullscreen: () => void;
}

const TimerContext = createContext<TimerContextType | null>(null);

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, activeFocusColor, activeBreakColor, toggleSound } = useSettings();
  const { presets, addRoutineLog } = usePresets();

  const [state, setState] = useState<TimerState>(() => {
    const initialPreset = DEFAULT_PRESETS[0];
    const initialPhase = initialPreset.phases[0];
    return {
      preset: initialPreset,
      stage: 'main',
      currentIteration: 1,
      currentPhaseIndex: 0,
      remainingSeconds: initialPhase.durationInSeconds,
      totalPhaseSeconds: initialPhase.durationInSeconds,
      isRunning: false,
      isPaused: false,
      isCompleted: false,
    };
  });

  const [isVisualizerOpen, setIsVisualizerOpen] = useState(false);

  // Drift compensation target & stable phase-advance ref
  const targetEndRef = useRef<number | null>(null);
  const lastCountdownBeepKeyRef = useRef<string | null>(null);
  const advancePhaseRef = useRef<() => void>(() => {});
  const trayToggleRef = useRef<() => void>(() => {});
  const trayLaunchRef = useRef<(presetId: string) => void>(() => {});
  const trayMuteRef = useRef<() => void>(() => {});
  const miniActionRef = useRef<(action: 'toggle' | 'skip' | 'expand') => void>(() => {});
  const remainingSecondsRef = useRef<number>(state.remainingSeconds);

  useEffect(() => {
    remainingSecondsRef.current = state.remainingSeconds;
  }, [state.remainingSeconds]);

  const effectiveWarmupEnabled =
    state.preset.warmupEnabled !== undefined
      ? state.preset.warmupEnabled
      : settings.warmupEnabled;
  const effectiveWarmupSec =
    state.preset.warmupDurationSeconds !== undefined
      ? state.preset.warmupDurationSeconds
      : settings.warmupDurationSeconds || 60;
  const effectiveCooldownEnabled =
    state.preset.cooldownEnabled !== undefined
      ? state.preset.cooldownEnabled
      : settings.cooldownEnabled;
  const effectiveCooldownSec =
    state.preset.cooldownDurationSeconds !== undefined
      ? state.preset.cooldownDurationSeconds
      : settings.cooldownDurationSeconds || 60;

  const warmupPhase: IntervalPhase = {
    id: 'global_warmup',
    type: 'custom',
    name: 'Warm-up',
    durationInSeconds: effectiveWarmupSec,
    color: '#D97706',
  };

  const cooldownPhase: IntervalPhase = {
    id: 'global_cooldown',
    type: 'shortBreak',
    name: 'Cool-down',
    durationInSeconds: effectiveCooldownSec,
    color: '#475569',
  };

  const currentPhase: IntervalPhase =
    state.stage === 'warmup'
      ? warmupPhase
      : state.stage === 'cooldown'
      ? cooldownPhase
      : state.preset.phases[state.currentPhaseIndex] || state.preset.phases[0];

  const progress =
    state.totalPhaseSeconds > 0
      ? Math.min(1, Math.max(0, (state.totalPhaseSeconds - state.remainingSeconds) / state.totalPhaseSeconds))
      : 0;

  const minutes = Math.floor(state.remainingSeconds / 60);
  const seconds = state.remainingSeconds % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  // Update browser document title with ticking time
  useEffect(() => {
    if (state.isRunning) {
      document.title = `${formattedTime} • ${currentPhase.name} | Pace Amigo`;
    } else {
      document.title = 'Pace Amigo';
    }
  }, [state.isRunning, formattedTime, currentPhase.name]);

  // Update Windows/OS PWA taskbar badge & live browser tab favicon
  useEffect(() => {
    const phaseColor =
      currentPhase.color ||
      (currentPhase.type === 'focus'
        ? state.preset.focusColor || activeFocusColor
        : state.preset.breakColor || activeBreakColor);

    appBadgeController.update({
      isRunning: state.isRunning && !state.isCompleted,
      remainingSeconds: state.remainingSeconds,
      progress,
      color: phaseColor,
    });
  }, [
    state.isRunning,
    state.isCompleted,
    state.remainingSeconds,
    state.preset.focusColor,
    state.preset.breakColor,
    progress,
    currentPhase.color,
    currentPhase.type,
    activeFocusColor,
    activeBreakColor,
  ]);

  useEffect(() => {
    return () => {
      appBadgeController.clear();
    };
  }, []);

  // Sync native Windows taskbar progress bar, dynamic tray icon, and floating Mini Timer
  useEffect(() => {
    const phaseColor =
      currentPhase.color ||
      (currentPhase.type === 'focus'
        ? state.preset.focusColor || activeFocusColor
        : state.preset.breakColor || activeBreakColor);

    const trayColor = state.isCompleted
      ? '#475569'
      : state.isPaused
      ? '#F59E0B'
      : state.isRunning
      ? phaseColor
      : '#9123A6';

    void updateTaskbarProgress({
      isRunning: state.isRunning,
      isPaused: state.isPaused,
      isCompleted: state.isCompleted,
      progress,
    });

    const tooltip = state.isCompleted
      ? `Pace Amigo • Completed ${state.preset.name}`
      : state.isRunning
      ? `Pace Amigo • ${formattedTime} ${currentPhase.name}`
      : state.isPaused
      ? `Pace Amigo • Paused (${formattedTime})`
      : 'Pace Amigo';

    void updateTrayState({
      isRunning: state.isRunning && !state.isCompleted,
      isPaused: state.isPaused && !state.isCompleted,
      isMuted: !settings.soundEnabled,
      tooltip,
      colorHex: trayColor,
      progress,
    });

    void emitMiniTimerState({
      formattedTime,
      phaseName: currentPhase.name,
      presetName: state.preset.name,
      isRunning: state.isRunning,
      isPaused: state.isPaused,
      isCompleted: state.isCompleted,
      progress,
      color: phaseColor,
    });
  }, [
    state.isRunning,
    state.isPaused,
    state.isCompleted,
    state.preset.name,
    state.preset.focusColor,
    state.preset.breakColor,
    progress,
    formattedTime,
    currentPhase.name,
    currentPhase.color,
    currentPhase.type,
    activeFocusColor,
    activeBreakColor,
    settings.soundEnabled,
  ]);

  // Keep the system tray "Quick Launch" submenu synced with available routines
  useEffect(() => {
    void updateTrayPresets(presets.map((p) => ({ id: p.id, name: p.name })));
  }, [presets]);

  // Listen for system tray & floating Mini Timer events
  useEffect(() => {
    let unlistenToggle: (() => void) | undefined;
    let unlistenLaunch: (() => void) | undefined;
    let unlistenMute: (() => void) | undefined;
    let unlistenMini: (() => void) | undefined;

    void listenTrayToggleTimer(() => trayToggleRef.current()).then((fn) => {
      unlistenToggle = fn;
    });
    void listenTrayLaunchPreset((id) => trayLaunchRef.current(id)).then((fn) => {
      unlistenLaunch = fn;
    });
    void listenTrayToggleMute(() => trayMuteRef.current()).then((fn) => {
      unlistenMute = fn;
    });
    void listenMiniTimerAction((action) => miniActionRef.current(action)).then((fn) => {
      unlistenMini = fn;
    });

    return () => {
      unlistenToggle?.();
      unlistenLaunch?.();
      unlistenMute?.();
      unlistenMini?.();
    };
  }, []);

  // Keep screen awake while timer is actively running (Screen Wake Lock API)
  useEffect(() => {
    if (!state.isRunning || state.isCompleted) {
      void wakeLockController.release();
      return;
    }

    void wakeLockController.acquire();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void wakeLockController.acquire();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void wakeLockController.release();
    };
  }, [state.isRunning, state.isCompleted]);

  // Main high-precision tick loop with wall-clock drift compensation
  useEffect(() => {
    if (!state.isRunning) {
      targetEndRef.current = null;
      return;
    }

    if (!targetEndRef.current) {
      targetEndRef.current = Date.now() + remainingSecondsRef.current * 1000;
    }

    const interval = setInterval(() => {
      if (!targetEndRef.current) return;

      const now = Date.now();
      const remainingMs = targetEndRef.current - now;
      const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));

      if (remainingSec <= 0) {
        advancePhaseRef.current();
      } else {
        setState((prev) => {
          if (prev.remainingSeconds === remainingSec) return prev;
          return { ...prev, remainingSeconds: remainingSec };
        });
      }
    }, 200);

    // Sync immediately when tab becomes visible again
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && targetEndRef.current) {
        const remainingSec = Math.max(0, Math.ceil((targetEndRef.current - Date.now()) / 1000));
        if (remainingSec <= 0) {
          advancePhaseRef.current();
        } else {
          setState((prev) => ({ ...prev, remainingSeconds: remainingSec }));
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [state.isRunning]);

  // Short countdown beep during the last N seconds of Focus or Break
  useEffect(() => {
    if (!state.isRunning || state.isCompleted || !settings.soundEnabled) {
      lastCountdownBeepKeyRef.current = null;
      return;
    }

    const isFocus = currentPhase.type === 'focus';
    const focusCdEnabled =
      state.preset.focusCountdownEnabled !== undefined
        ? state.preset.focusCountdownEnabled
        : settings.focusCountdownEnabled;
    const focusCdSecs =
      state.preset.focusCountdownSeconds !== undefined
        ? state.preset.focusCountdownSeconds
        : settings.focusCountdownSeconds;
    const breakCdEnabled =
      state.preset.breakCountdownEnabled !== undefined
        ? state.preset.breakCountdownEnabled
        : settings.breakCountdownEnabled;
    const breakCdSecs =
      state.preset.breakCountdownSeconds !== undefined
        ? state.preset.breakCountdownSeconds
        : settings.breakCountdownSeconds;

    const enabled = isFocus ? focusCdEnabled : breakCdEnabled;
    const countdownSeconds = isFocus ? focusCdSecs : breakCdSecs;

    if (!enabled) return;

    const rem = state.remainingSeconds;
    if (rem >= 1 && rem <= countdownSeconds && rem < state.totalPhaseSeconds) {
      const beepKey = `${state.stage}_${state.currentIteration}_${state.currentPhaseIndex}_${rem}`;
      if (lastCountdownBeepKeyRef.current !== beepKey) {
        lastCountdownBeepKeyRef.current = beepKey;
        audioController.playCountdownBeep(settings.soundVolume);
      }
    }
  }, [
    state.isRunning,
    state.isCompleted,
    state.stage,
    state.remainingSeconds,
    state.totalPhaseSeconds,
    state.currentIteration,
    state.currentPhaseIndex,
    currentPhase.type,
    settings.soundEnabled,
    settings.soundVolume,
    settings.focusCountdownEnabled,
    settings.focusCountdownSeconds,
    settings.breakCountdownEnabled,
    settings.breakCountdownSeconds,
  ]);

  const playPhaseSound = (phase: IntervalPhase, presetOverride?: RoutinePreset) => {
    if (!settings.soundEnabled) return;
    const activePreset = presetOverride || state.preset;
    const isFocus = phase.type === 'focus';
    const soundId = isFocus
      ? activePreset.focusSoundId ?? settings.focusSoundId
      : activePreset.breakSoundId ?? settings.breakSoundId;
    const repeat = isFocus
      ? activePreset.focusSoundRepeat ?? settings.focusSoundRepeat
      : activePreset.breakSoundRepeat ?? settings.breakSoundRepeat;
    audioController.playSound(soundId, settings.soundVolume, repeat);
  };

  const sendPhaseNotification = (phase: IntervalPhase) => {
    if (!settings.notificationsEnabled) return;
    const isFocus = phase.type === 'focus';
    notificationController.show(isFocus ? 'Focus Time 🎯' : 'Break Time ☕', {
      body: `${phase.name}: ${isFocus ? 'Time to focus and lock in!' : 'Take a breath and recharge.'}`,
    });
  };

  const completeSession = () => {
    targetEndRef.current = null;
    setState((prev) => ({
      ...prev,
      remainingSeconds: 0,
      isRunning: false,
      isPaused: false,
      isCompleted: true,
    }));

    // Log successful completion
    try {
      const cycleSecs = state.preset.phases.reduce((acc, p) => acc + p.durationInSeconds, 0);
      const warmupSecs = effectiveWarmupEnabled ? effectiveWarmupSec : 0;
      const cooldownSecs = effectiveCooldownEnabled ? effectiveCooldownSec : 0;
      const totalDuration = cycleSecs * state.preset.iterations + warmupSecs + cooldownSecs;
      const focusSecs =
        state.preset.phases
          .filter((p) => p.type === 'focus')
          .reduce((acc, p) => acc + p.durationInSeconds, 0) * state.preset.iterations;
      const breakSecs = totalDuration - focusSecs;

      const log: RoutineLog = {
        id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        presetId: state.preset.id,
        presetName: state.preset.name,
        completedAt: new Date().toISOString(),
        totalDurationInSeconds: totalDuration,
        cyclesCompleted: state.preset.iterations,
        focusDurationInSeconds: focusSecs,
        breakDurationInSeconds: breakSecs,
      };
      addRoutineLog(log);
    } catch (e) {
      console.warn('Failed to save routine completion log:', e);
    }

    // Celebratory confetti and alert
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {}

    if (settings.soundEnabled) {
      audioController.playCompletionSound(settings.soundVolume);
    }
    if (settings.notificationsEnabled) {
      notificationController.show('Routine Completed! 🎉', {
        body: `Congratulations! Completed all ${state.preset.iterations} cycles of ${state.preset.name}.`,
      });
    }
  };

  const advancePhase = () => {
    // Transition from Warm-up -> Cycle 1, Phase 0
    if (state.stage === 'warmup') {
      const firstPhase = state.preset.phases[0];
      targetEndRef.current = Date.now() + firstPhase.durationInSeconds * 1000;
      setState((prev) => ({
        ...prev,
        stage: 'main',
        currentIteration: 1,
        currentPhaseIndex: 0,
        remainingSeconds: firstPhase.durationInSeconds,
        totalPhaseSeconds: firstPhase.durationInSeconds,
      }));
      playPhaseSound(firstPhase);
      sendPhaseNotification(firstPhase);
      return;
    }

    // Transition from Cool-down -> Complete
    if (state.stage === 'cooldown') {
      completeSession();
      return;
    }

    const hasNextPhase = state.currentPhaseIndex + 1 < state.preset.phases.length;

    if (hasNextPhase) {
      const nextIndex = state.currentPhaseIndex + 1;
      const nextPhase = state.preset.phases[nextIndex];

      targetEndRef.current = Date.now() + nextPhase.durationInSeconds * 1000;
      setState((prev) => ({
        ...prev,
        currentPhaseIndex: nextIndex,
        remainingSeconds: nextPhase.durationInSeconds,
        totalPhaseSeconds: nextPhase.durationInSeconds,
      }));

      playPhaseSound(nextPhase);
      sendPhaseNotification(nextPhase);
    } else {
      // Current iteration complete
      const hasNextIteration = state.currentIteration < state.preset.iterations;

      if (hasNextIteration) {
        const nextIteration = state.currentIteration + 1;
        const firstPhase = state.preset.phases[0];

        targetEndRef.current = Date.now() + firstPhase.durationInSeconds * 1000;
        setState((prev) => ({
          ...prev,
          currentIteration: nextIteration,
          currentPhaseIndex: 0,
          remainingSeconds: firstPhase.durationInSeconds,
          totalPhaseSeconds: firstPhase.durationInSeconds,
        }));

        playPhaseSound(firstPhase);
        sendPhaseNotification(firstPhase);
      } else if (effectiveCooldownEnabled && effectiveCooldownSec > 0) {
        // Transition into Cool-down stage after final cycle
        targetEndRef.current = Date.now() + cooldownPhase.durationInSeconds * 1000;
        setState((prev) => ({
          ...prev,
          stage: 'cooldown',
          remainingSeconds: cooldownPhase.durationInSeconds,
          totalPhaseSeconds: cooldownPhase.durationInSeconds,
        }));

        playPhaseSound(cooldownPhase);
        sendPhaseNotification(cooldownPhase);
      } else {
        completeSession();
      }
    }
  };

  useEffect(() => {
    advancePhaseRef.current = advancePhase;
  });

  const loadPreset = (preset: RoutinePreset, autoStart = false) => {
    targetEndRef.current = null;
    lastCountdownBeepKeyRef.current = null;
    const presetWarmupEnabled =
      preset.warmupEnabled !== undefined ? preset.warmupEnabled : settings.warmupEnabled;
    const presetWarmupSec =
      preset.warmupDurationSeconds !== undefined
        ? preset.warmupDurationSeconds
        : settings.warmupDurationSeconds || 60;
    const useWarmup = presetWarmupEnabled && presetWarmupSec > 0;
    const initialWarmupPhase: IntervalPhase = {
      id: 'global_warmup',
      type: 'custom',
      name: 'Warm-up',
      durationInSeconds: presetWarmupSec,
      color: '#D97706',
    };
    const firstPhase = useWarmup
      ? initialWarmupPhase
      : preset.phases[0] || {
          id: 'default',
          type: 'focus',
          name: 'Focus Block',
          durationInSeconds: 25 * 60,
        };

    setState({
      preset,
      stage: useWarmup ? 'warmup' : 'main',
      currentIteration: 1,
      currentPhaseIndex: 0,
      remainingSeconds: firstPhase.durationInSeconds,
      totalPhaseSeconds: firstPhase.durationInSeconds,
      isRunning: autoStart,
      isPaused: false,
      isCompleted: false,
    });

    if (autoStart) {
      targetEndRef.current = Date.now() + firstPhase.durationInSeconds * 1000;
      playPhaseSound(firstPhase, preset);
    }

    setIsVisualizerOpen(true);
  };

  const start = () => {
    if (state.isCompleted) {
      reset();
    }
    targetEndRef.current = Date.now() + state.remainingSeconds * 1000;
    setState((prev) => ({ ...prev, isRunning: true, isPaused: false }));
    playPhaseSound(currentPhase);
  };

  const pause = () => {
    targetEndRef.current = null;
    setState((prev) => ({ ...prev, isRunning: false, isPaused: true }));
  };

  const resume = () => {
    start();
  };

  useEffect(() => {
    trayToggleRef.current = () => {
      if (state.isRunning) pause();
      else start();
    };
    trayLaunchRef.current = (presetId: string) => {
      const target = presets.find((p) => p.id === presetId);
      if (target) {
        loadPreset(target, true);
        void showMainFromMini();
      }
    };
    trayMuteRef.current = () => {
      toggleSound(!settings.soundEnabled);
    };
    miniActionRef.current = (action) => {
      if (action === 'toggle') {
        if (state.isRunning) pause();
        else start();
      } else if (action === 'skip') {
        skipNext();
      } else if (action === 'expand') {
        void showMainFromMini();
      }
    };
  });

  const reset = () => {
    targetEndRef.current = null;
    lastCountdownBeepKeyRef.current = null;
    const useWarmup = effectiveWarmupEnabled && effectiveWarmupSec > 0;
    const firstPhase = useWarmup ? warmupPhase : state.preset.phases[0];
    setState((prev) => ({
      ...prev,
      stage: useWarmup ? 'warmup' : 'main',
      currentIteration: 1,
      currentPhaseIndex: 0,
      remainingSeconds: firstPhase.durationInSeconds,
      totalPhaseSeconds: firstPhase.durationInSeconds,
      isRunning: false,
      isPaused: false,
      isCompleted: false,
    }));
  };

  const skipNext = () => {
    advancePhase();
  };

  const skipPrevious = () => {
    targetEndRef.current = null;
    if (state.remainingSeconds < state.totalPhaseSeconds - 3) {
      // Restart current phase if more than 3s elapsed
      setState((prev) => ({
        ...prev,
        remainingSeconds: prev.totalPhaseSeconds,
        isRunning: false,
        isPaused: true,
      }));
      return;
    }

    if (state.stage === 'cooldown') {
      const lastIndex = state.preset.phases.length - 1;
      const lastPhase = state.preset.phases[lastIndex];
      setState((prev) => ({
        ...prev,
        stage: 'main',
        currentIteration: prev.preset.iterations,
        currentPhaseIndex: lastIndex,
        remainingSeconds: lastPhase.durationInSeconds,
        totalPhaseSeconds: lastPhase.durationInSeconds,
        isRunning: false,
        isPaused: true,
      }));
      return;
    }

    if (state.stage === 'warmup') return;

    if (state.currentPhaseIndex > 0) {
      const prevIndex = state.currentPhaseIndex - 1;
      const prevPhase = state.preset.phases[prevIndex];
      setState((prev) => ({
        ...prev,
        currentPhaseIndex: prevIndex,
        remainingSeconds: prevPhase.durationInSeconds,
        totalPhaseSeconds: prevPhase.durationInSeconds,
        isRunning: false,
        isPaused: true,
      }));
    } else if (state.currentIteration > 1) {
      const prevIteration = state.currentIteration - 1;
      const lastIndex = state.preset.phases.length - 1;
      const lastPhase = state.preset.phases[lastIndex];
      setState((prev) => ({
        ...prev,
        currentIteration: prevIteration,
        currentPhaseIndex: lastIndex,
        remainingSeconds: lastPhase.durationInSeconds,
        totalPhaseSeconds: lastPhase.durationInSeconds,
        isRunning: false,
        isPaused: true,
      }));
    } else if (effectiveWarmupEnabled && effectiveWarmupSec > 0) {
      setState((prev) => ({
        ...prev,
        stage: 'warmup',
        remainingSeconds: warmupPhase.durationInSeconds,
        totalPhaseSeconds: warmupPhase.durationInSeconds,
        isRunning: false,
        isPaused: true,
      }));
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const openVisualizer = () => setIsVisualizerOpen(true);
  const closeVisualizer = () => setIsVisualizerOpen(false);

  return (
    <TimerContext.Provider
      value={{
        state,
        currentPhase,
        progress,
        formattedTime,
        isVisualizerOpen,
        openVisualizer,
        closeVisualizer,
        loadPreset,
        start,
        pause,
        resume,
        reset,
        skipNext,
        skipPrevious,
        toggleFullscreen,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
};

export const useTimer = (): TimerContextType => {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used within TimerProvider');
  return ctx;
};
