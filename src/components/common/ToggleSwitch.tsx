import React from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
  size = 'sm',
}) => {
  const trackSize = size === 'md' ? 'w-12 h-7' : 'w-11 h-6';
  const thumbSize = size === 'md' ? 'w-6 h-6' : 'w-5 h-5';
  const translate = checked ? 'translate-x-5' : 'translate-x-0';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`${trackSize} rounded-full transition-all p-0.5 flex items-center shrink-0 ${
        checked ? 'bg-slate-800 dark:bg-slate-200' : 'bg-slate-200 dark:bg-slate-700'
      }`}
    >
      <div
        className={`${thumbSize} rounded-full bg-white dark:bg-slate-900 shadow-sm transform transition-transform ${translate}`}
      />
    </button>
  );
};
