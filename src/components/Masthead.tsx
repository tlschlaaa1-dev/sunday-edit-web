'use client';

import { useEffect, useState } from 'react';
import { APP_ISSUE, APP_NAME, FREE_CREDITS } from '@/lib/appConfig';
import { getUpcomingWeekMonday, getWeekDates, weekRangeLabel } from '@/lib/date';
import { useApp } from './AppProvider';

export default function Masthead() {
  const { credits, hydrated } = useApp();
  const [range, setRange] = useState('');

  useEffect(() => {
    setRange(weekRangeLabel(getWeekDates(getUpcomingWeekMonday(new Date()))));
  }, []);

  return (
    <header className="flex items-end justify-between gap-3 border-b-[1.5px] border-[var(--rule-strong)] px-5 pb-3.5 pt-5">
      <div className="min-w-0">
        <div className="font-cond text-[12px] uppercase tracking-editorial text-[var(--ink-muted)]">
          {APP_ISSUE}
        </div>
        <h1 className="font-serif text-[clamp(28px,7vw,42px)] font-bold leading-[0.96] tracking-[-0.02em]">
          {APP_NAME}
        </h1>
      </div>

      <div className="shrink-0 text-right text-[12px] leading-snug text-[var(--ink-soft)]">
        <strong className="block font-serif text-[15px] font-semibold text-[var(--accent)]">
          {range || '\u00A0'}
        </strong>
        <span>부산 · 개인 맞춤 7벌</span>
        <span className="mt-0.5 block text-[11px] text-[var(--ink-muted)]">
          AI 변환 크레딧 {hydrated ? credits : FREE_CREDITS} / {FREE_CREDITS}회
        </span>
      </div>
    </header>
  );
}
