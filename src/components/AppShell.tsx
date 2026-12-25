'use client';

import { useEffect } from 'react';
import { useApp } from './AppProvider';
import Masthead from './Masthead';
import BottomNav from './BottomNav';
import Toast from './Toast';
import Lightbox from './Lightbox';
import WeeklyEdit from './WeeklyEdit';
import CalendarTab from './CalendarTab';
import ClosetTab from './ClosetTab';
import ProfileTab from './ProfileTab';

export default function AppShell() {
  const { activeTab, hydrated } = useApp();

  // PWA 바로가기로 들어온 ?tab= 파라미터는 적용 후 주소에서 정리 (뒤로가기를 깔끔하게)
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.has('tab')) {
      url.searchParams.delete('tab');
      window.history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
    }
  }, [hydrated]);

  return (
    <div className="min-h-screen pb-[calc(88px+var(--safe-bottom))] pt-[var(--safe-top)]">
      <div className="mx-auto w-full max-w-shell">
        <Masthead />

        <main>
          {/* 네 탭은 모두 마운트해 두고 숨김 처리 — 탭을 오가도 스크롤·입력 상태가 유지된다 */}
          <section
            className={activeTab === 'weekly' ? 'block animate-fade-slide' : 'hidden'}
            aria-hidden={activeTab !== 'weekly'}
          >
            <WeeklyEdit />
          </section>

          <section
            className={activeTab === 'calendar' ? 'block animate-fade-slide' : 'hidden'}
            aria-hidden={activeTab !== 'calendar'}
          >
            <CalendarTab />
          </section>

          <section
            className={activeTab === 'closet' ? 'block animate-fade-slide' : 'hidden'}
            aria-hidden={activeTab !== 'closet'}
          >
            <ClosetTab />
          </section>

          <section
            className={activeTab === 'profile' ? 'block animate-fade-slide' : 'hidden'}
            aria-hidden={activeTab !== 'profile'}
          >
            <ProfileTab />
          </section>
        </main>
      </div>

      <BottomNav />
      <Toast />
      <Lightbox />
    </div>
  );
}
