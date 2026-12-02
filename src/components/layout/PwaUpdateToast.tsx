import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import { usePwa } from '../../context/PwaContext';

export const PwaUpdateToast: React.FC = () => {
  const { updateAvailable, applyUpdate, dismissUpdate } = usePwa();

  if (!updateAvailable) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] rounded-2xl bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] neu-raised p-4 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9123A6] to-[#D7195F] text-white flex items-center justify-center shrink-0">
          <RefreshCw size={16} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-[var(--color-text-main)]">
            Update available
          </p>
          <p className="text-[11px] text-[var(--color-text-muted)] truncate">
            Refresh when ready to load the latest version.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={applyUpdate}
          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#9123A6] to-[#D7195F] text-white text-xs font-bold hover:brightness-110 active:scale-95 transition-all"
        >
          Refresh
        </button>
        <button
          type="button"
          onClick={dismissUpdate}
          className="p-1.5 rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Dismiss"
          aria-label="Dismiss update notification"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
};
