import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  checkForDesktopUpdate,
  isTauri,
  type DesktopUpdateInfo,
} from '../../core/desktop';

export const DesktopUpdateToast: React.FC = () => {
  const [update, setUpdate] = useState<DesktopUpdateInfo | null>(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!isTauri()) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkForDesktopUpdate().then((found) => {
        if (!cancelled && found) {
          setUpdate(found);
        }
      });
    }, 4000);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  if (!update) return null;

  const handleInstall = async () => {
    setInstalling(true);
    try {
      await update.install();
    } catch {
      setInstalling(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] rounded-2xl bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] neu-raised p-4 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9123A6] to-[#D7195F] text-white flex items-center justify-center shrink-0">
          <RefreshCw size={16} className={installing ? 'animate-spin' : ''} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--color-text-main)]">
            Update v{update.version} available
          </p>
          <p className="text-[11px] text-[var(--color-text-muted)] truncate">
            {installing ? 'Downloading and restarting...' : 'Ready to install when you are.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={installing}
          onClick={() => void handleInstall()}
          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#9123A6] to-[#D7195F] text-white text-xs font-medium hover:brightness-110 active:scale-95 transition-all disabled:opacity-60"
        >
          {installing ? 'Updating' : 'Update'}
        </button>
        <button
          type="button"
          disabled={installing}
          onClick={() => setUpdate(null)}
          className="p-1.5 rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
          title="Dismiss"
          aria-label="Dismiss update notification"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
};
