'use client';

import { useEffect, useMemo, useState } from 'react';
import { useApp } from './AppProvider';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from './icons';
import { CUSTOM_MOODS, SCHEDULE_OPTIONS, getCalendarCandidates } from '@/lib/looks';
import { longDateLabel, monthMatrix, parseDateKey, toDateKey } from '@/lib/date';
import type { MoodId } from '@/lib/types';

// ─────────────────────────────────────────────────────────────
// 탭 2 · 코디 캘린더
// 월 이동 · 날짜별 일정 제목/분위기(5종 + 직접 추가) · 코디 다이어리 메모 ·
// 분위기에 맞는 추천 코디 3안 저장 — 모두 localStorage 기반
// ─────────────────────────────────────────────────────────────

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

interface CalendarView {
  year: number;
  month: number; // 0-11
  selected: string; // YYYY-MM-DD
}

export default function CalendarTab() {
  const {
    plans,
    updatePlan,
    clearPlan,
    allSchedules,
    addCustomSchedule,
    showToast,
    hydrated,
  } = useApp();

  const [view, setView] = useState<CalendarView | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [memoDraft, setMemoDraft] = useState('');
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMood, setCustomMood] = useState<MoodId>('formal');

  // 오늘 날짜로 시작 (SSR 과 날짜가 달라 하이드레이션 경고가 나지 않게 마운트 후에 계산)
  useEffect(() => {
    const now = new Date();
    setView({ year: now.getFullYear(), month: now.getMonth(), selected: toDateKey(now) });
  }, []);

  const selected = view?.selected ?? '';
  const plan = selected ? plans[selected] ?? {} : {};
  const planTitle = plan.title ?? '';
  const planMemo = plan.memo ?? '';

  // 날짜를 옮기면 입력창도 그 날짜의 저장 내용으로 바꾼다
  useEffect(() => {
    setTitleDraft(planTitle);
    setMemoDraft(planMemo);
  }, [selected, planTitle, planMemo]);

  const cells = useMemo(
    () => (view ? monthMatrix(view.year, view.month) : []),
    [view]
  );

  if (!view) {
    return (
      <div className="px-5 py-12 text-center text-[13px] text-[var(--ink-muted)]">
        캘린더를 펼치는 중…
      </div>
    );
  }

  const schedId = plan.schedId || 'daily';
  const schedObj = allSchedules.find((s) => s.id === schedId) || SCHEDULE_OPTIONS[0];
  const customObj = schedObj.custom ? schedObj : null;
  const candidates = getCalendarCandidates(schedId, customObj);
  const hasContent = Boolean(plan.title || plan.memo || plan.pickedImg || plan.schedId);

  // ── 핸들러 ──────────────────────────────────────────────────
  const moveMonth = (delta: number) => {
    setView((v) => {
      if (!v) return v;
      const d = new Date(v.year, v.month + delta, 1);
      return { ...v, year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const patchDrafts = () => ({ title: titleDraft.trim(), memo: memoDraft.trim() });

  const handleSave = () => {
    updatePlan(selected, patchDrafts());
    showToast(`${longDateLabel(selected)} 일정·메모를 저장했어요`);
  };

  const handleSelectMood = (id: string) => {
    updatePlan(selected, { ...patchDrafts(), schedId: id });
  };

  const handleAddCustom = () => {
    const opt = addCustomSchedule(customName, customMood);
    if (!opt) {
      showToast('분위기 이름을 먼저 입력해 주세요');
      return;
    }
    updatePlan(selected, { ...patchDrafts(), schedId: opt.id });
    setCustomName('');
    setCustomOpen(false);
    showToast(`'${opt.label}' 분위기를 추가하고 이날에 적용했어요`);
  };

  const handlePick = (imgId: string, title: string) => {
    updatePlan(selected, { ...patchDrafts(), pickedImg: imgId, pickedTitle: title });
    showToast(`${longDateLabel(selected)} · '${title}' 저장했어요`);
  };

  const handleClear = () => {
    clearPlan(selected);
    setTitleDraft('');
    setMemoDraft('');
    showToast('이날 일정·메모를 비웠어요');
  };

  return (
    <div>
      <div className="section-head">
        <div>
          <h2 className="section-title">코디 캘린더</h2>
          <p className="section-sub">
            한 달 일정부터 몇 달 뒤 여행 코디까지 날짜별로 골라 저장해요
          </p>
        </div>
      </div>

      {/* 월 이동 툴바 */}
      <div className="flex items-center justify-between border-b border-[var(--rule)] px-5 pb-3 pt-4">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          aria-label="이전 달"
          className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--surface)]"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <div className="font-serif text-[22px] font-bold tracking-[-0.01em]">
          {view.year}. {String(view.month + 1).padStart(2, '0')}
        </div>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          aria-label="다음 달"
          className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--surface)]"
        >
          <ChevronRightIcon className="h-5 w-5" />
        </button>
      </div>

      {/* 요일 헤더 */}
      <div className="grid grid-cols-7 border-b border-[var(--rule)] bg-[var(--surface-alt)]">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="px-0.5 py-2 text-center font-cond text-[12px] tracking-[0.08em] text-[var(--ink-muted)]"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* 날짜 그리드 */}
      <div className="grid grid-cols-7 border-b-[1.5px] border-[var(--rule-strong)]">
        {cells.map((key, idx) => {
          if (!key) {
            return (
              <div
                key={`empty-${idx}`}
                className="min-h-[58px] border-b border-r border-[var(--rule)] bg-[var(--surface-alt)] opacity-45 last:border-r-0"
              />
            );
          }
          const d = parseDateKey(key);
          const saved = plans[key] ?? {};
          const savedSched = saved.schedId
            ? allSchedules.find((s) => s.id === saved.schedId)
            : null;
          const tag =
            (saved.title || '').trim().slice(0, 3) || (savedSched && savedSched.short) || '';
          const marked = Boolean(saved.title || saved.memo || saved.pickedImg || saved.schedId);
          const isSelected = key === view.selected;
          const isToday = key === toDateKey(new Date());

          return (
            <button
              key={key}
              type="button"
              onClick={() => setView((v) => (v ? { ...v, selected: key } : v))}
              aria-pressed={isSelected}
              aria-label={`${longDateLabel(key)}${tag ? ` · ${tag}` : ''}`}
              className={`relative flex min-h-[58px] flex-col items-center justify-start gap-[3px] border-b border-r border-[var(--rule)] px-0.5 py-1.5 last:border-r-0 ${
                isSelected ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-[var(--bg)]'
              }`}
            >
              <span
                className={`font-serif text-[15px] font-semibold leading-tight ${
                  isToday && !isSelected ? 'text-[var(--accent)]' : ''
                }`}
              >
                {d.getDate()}
              </span>
              {marked && (
                <span
                  className={`h-[5px] w-[5px] rounded-full ${
                    isSelected ? 'bg-[#F4A3AE]' : 'bg-[var(--accent)]'
                  }`}
                />
              )}
              {tag && (
                <span
                  className={`max-w-full truncate px-0.5 text-[10px] font-semibold ${
                    isSelected ? 'text-[#F4A3AE]' : 'text-[var(--accent)]'
                  }`}
                >
                  {tag}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 날짜 상세 */}
      <div className="grid gap-3.5 px-5 pb-6 pt-[18px]">
        <div className="flex items-baseline justify-between border-b border-[var(--rule)] pb-2">
          <div className="font-display text-[19px] font-bold">{longDateLabel(selected)}</div>
          <div className="text-[12px] font-semibold text-[var(--accent)]">
            {plan.pickedImg
              ? '코디 저장됨'
              : plan.title || plan.memo
                ? '메모 저장됨'
                : plan.schedId && plan.schedId !== 'daily'
                  ? `${schedObj.label} 분위기`
                  : '날짜 기록하기'}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[var(--ink-muted)]" htmlFor="cal-title">
            일정 제목
          </label>
          <input
            id="cal-title"
            className="field"
            type="text"
            maxLength={30}
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            placeholder="예: 후쿠오카 여행, 결혼식, 중요한 회의"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-semibold text-[var(--ink-muted)]" htmlFor="cal-memo">
            이날의 메모 (코디 다이어리)
          </label>
          <textarea
            id="cal-memo"
            className="field min-h-[84px] resize-y"
            maxLength={300}
            value={memoDraft}
            onChange={(e) => setMemoDraft(e.target.value)}
            placeholder="예: 오후 2시 미팅 후 저녁 식사. 실내가 더우니 안에 얇은 실크 블라우스 입기"
          />
        </div>

        <button type="button" onClick={handleSave} className="btn-primary w-full">
          일정·메모 저장하기
        </button>

        {/* 원하는 분위기 — 일정 유형 5종 + 직접 추가 */}
        <div>
          <div className="mb-1.5 mt-1 text-[12px] font-semibold text-[var(--ink-muted)]">
            원하는 분위기
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allSchedules.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectMood(s.id)}
                aria-pressed={schedId === s.id}
                className={`chip ${schedId === s.id ? 'chip-active' : ''}`}
              >
                {s.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCustomOpen((v) => !v)}
              className="chip chip-dashed"
            >
              {customOpen ? '닫기' : (
                <>
                  <PlusIcon className="mr-1 h-3.5 w-3.5" />
                  직접 추가
                </>
              )}
            </button>
          </div>

          {customOpen && (
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                className="field min-w-0 flex-1 basis-[140px]"
                type="text"
                maxLength={16}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="예: 전시회, 소개팅, 골프"
                aria-label="직접 추가할 분위기 이름"
              />
              <select
                className="field w-auto shrink-0"
                value={customMood}
                onChange={(e) => setCustomMood(e.target.value as MoodId)}
                aria-label="분위기 종류"
              >
                {CUSTOM_MOODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button type="button" className="btn-accent" onClick={handleAddCustom}>
                추가
              </button>
            </div>
          )}
        </div>

        <div className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
          추천 코디 3안 · {candidates.label} — 하나를 눌러 이날에 저장하세요
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {candidates.ids.map((imgId, idx) => {
            const title = candidates.titles[idx] || '추천 코디';
            const picked = plan.pickedImg === imgId;
            return (
              <button
                key={`${imgId}-${idx}`}
                type="button"
                onClick={() => handlePick(imgId, title)}
                aria-pressed={picked}
                className={`flex flex-col overflow-hidden rounded-sm border-[1.5px] bg-[var(--surface)] text-left ${
                  picked
                    ? 'border-[var(--accent)] shadow-[0_0_0_1px_var(--accent)]'
                    : 'border-[var(--rule)]'
                }`}
              >
                <div className="ghost-canvas flex aspect-[4/5] w-full items-center justify-center overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/images/${imgId}.jpg`}
                    alt={title}
                    className="block h-full w-full object-contain"
                  />
                </div>
                <div
                  className={`border-t border-[var(--rule)] px-1.5 py-[7px] text-center text-[11px] font-semibold leading-tight ${
                    picked
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'text-[var(--ink)]'
                  }`}
                >
                  {picked ? '✓ ' : ''}
                  {title}
                </div>
              </button>
            );
          })}
        </div>

        {hasContent && (
          <button type="button" onClick={handleClear} className="btn-outline min-h-[44px] w-full text-[13px]">
            이날 일정·메모 지우기
          </button>
        )}

        {!hydrated && (
          <p className="text-center text-[11.5px] text-[var(--ink-muted)]">
            이 기기에 저장된 기록을 불러오는 중…
          </p>
        )}
      </div>
    </div>
  );
}
