'use client';

import { useApp } from './AppProvider';

export default function Toast() {
  const { toast } = useApp();
  const visible = Boolean(toast);

  return (
    <div
      aria-live="polite"
      role="status"
      className={`pointer-events-none fixed bottom-[calc(76px+var(--safe-bottom))] left-1/2 z-50 max-w-[86vw] -translate-x-1/2 rounded-sm bg-[var(--ink)] px-4 py-2.5 text-center text-[13px] text-[var(--bg)] shadow-lg transition-all duration-200 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
      }`}
    >
      {toast ? toast.message : '\u00A0'}
    </div>
  );
}
