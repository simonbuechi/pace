import React, { useEffect, useState } from 'react';
import { SettingsProvider } from './context/SettingsContext';
import { PresetsProvider } from './context/PresetsContext';
import { TimerProvider, useTimer } from './context/TimerContext';
import { PwaProvider } from './context/PwaContext';
import { I18nProvider } from './i18n/I18nContext';
import { Navbar, type NavTab } from './components/layout/Navbar';
import { MiniPlayer } from './components/layout/MiniPlayer';
import { PwaUpdateToast } from './components/layout/PwaUpdateToast';
import { DesktopUpdateToast } from './components/layout/DesktopUpdateToast';
import { QuickStart } from './components/timer/QuickStart';
import { PresetList } from './components/presets/PresetList';
import { Settings } from './components/settings/Settings';
import { TimerVisualizer } from './components/timer/TimerVisualizer';

const MainShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('quick');
  const { isVisualizerOpen } = useTimer();

  // Keyboard shortcut listener for tab switching (1, 2, 3)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if (isVisualizerOpen) return;

      if (e.key === '1') setActiveTab('quick');
      else if (e.key === '2') setActiveTab('routines');
      else if (e.key === '3') setActiveTab('settings');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisualizerOpen]);

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--color-surface-base)] text-[var(--color-text-main)] transition-colors duration-300 overflow-x-clip">
      {/* Gentle Blurry Ambient Background for Main UI */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden z-0"
        aria-hidden="true"
      >
        <div
          className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full blur-[130px] opacity-[0.07] dark:opacity-[0.1]"
          style={{
            background: 'radial-gradient(circle, var(--color-focus) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute top-1/3 -right-32 w-[560px] h-[560px] rounded-full blur-[140px] opacity-[0.06] dark:opacity-[0.08]"
          style={{
            background: 'radial-gradient(circle, #D7195F 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-36 left-1/3 w-[500px] h-[500px] rounded-full blur-[140px] opacity-[0.08] dark:opacity-[0.1]"
          style={{
            background: 'radial-gradient(circle, var(--color-break) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Top Navbar */}
      <div className="relative z-40">
        <Navbar activeTab={activeTab} onTabChange={setActiveTab} />
      </div>

      {/* Main Studio Viewport */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeTab === 'quick' && <QuickStart />}
        {activeTab === 'routines' && <PresetList />}
        {activeTab === 'settings' && <Settings />}
      </main>

      {/* Floating Active Mini-Player */}
      <MiniPlayer />

      {/* Non-intrusive PWA Update Toast */}
      <PwaUpdateToast />

      {/* Native Tauri Desktop Update Toast */}
      <DesktopUpdateToast />

      {/* Immersive Fullscreen Visualizer Modal */}
      {isVisualizerOpen && <TimerVisualizer />}
    </div>
  );
};

export function App() {
  return (
    <PwaProvider>
      <SettingsProvider>
        <I18nProvider>
          <PresetsProvider>
            <TimerProvider>
              <MainShell />
            </TimerProvider>
          </PresetsProvider>
        </I18nProvider>
      </SettingsProvider>
    </PwaProvider>
  );
}

export default App;
