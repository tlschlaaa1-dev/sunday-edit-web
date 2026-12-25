'use client';

import { useApp } from './AppProvider';
import { BagIcon, CalendarIcon, SunIcon, UserIcon } from './icons';
import type { TabId } from '@/lib/types';

const TABS: { id: TabId; label: string; Icon: typeof SunIcon }[] = [
  { id: 'weekly', label: '주간 에딧', Icon: SunIcon },
  { id: 'calendar', label: '캘린더', Icon: CalendarIcon },
  { id: 'closet', label: '내 옷장', Icon: BagIcon },
  { id: 'profile', label: '내 프로필', Icon: UserIcon },
];

export default function BottomNav() {
  const { activeTab, setActiveTab } = useApp();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t-[1.5px] border-[var(--rule-strong)] bg-[var(--bg)] pb-[var(--safe-bottom)]"
      aria-label="하단 메뉴"
    >
      <div className="mx-auto grid max-w-shell grid-cols-4">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[12px] transition-colors ${
                active ? 'font-bold text-[var(--ink)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {active && (
                <span className="absolute -top-[1.5px] left-[24%] right-[24%] h-[3px] bg-[var(--accent)]" />
              )}
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
