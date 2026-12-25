'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from './AppProvider';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SparkleIcon } from './icons';
import { CUSTOM_MOODS, SCHEDULE_OPTIONS } from '@/lib/looks';
import { longDateLabel, monthMatrix, parseDateKey, toDateKey } from '@/lib/date';
import { CLOSET_UPDATED_EVENT, ownedClosetItems, readClosetState } from '@/lib/closet';
import {
  DEFAULT_OUTFIT_MODE,
  OUTFIT_MODES,
  normalizeOutfitMode,
  outfitModeMeta,
  suggestOutfits,
  type OutfitSuggestion,
} from '@/lib/outfitSuggest';
import type { ClosetItem, MoodId, OutfitMode } from '@/lib/types';

// ─────────────────────────────────────────────────────────────
// 탭 2 · 코디 캘린더
// 월 이동 · 날짜별 일정 제목/분위기(5종 + 직접 추가) · 코디 다이어리 메모 ·
// 코디 제안 바로 받기(내 옷장으로만 / 내 옷장 + 믹스매치 / 앱 코디 제안) →
// 추천 코디 3안을 눌러 그날의 코디(모드·구성 아이템·이유 포함)로 저장 — localStorage 기반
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
    inspirationImages,
    showToast,
    hydrated,
    setActiveTab,
  } = useApp();

  const [view, setView] = useState<CalendarView | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [memoDraft, setMemoDraft] = useState('');
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMood, setCustomMood] = useState<MoodId>('formal');
  /** 코디 제안 모드: 내 옷장만 / 내 옷장+믹스매치 / 앱 코디 제안 */
  const [mode, setMode] = useState<OutfitMode>(DEFAULT_OUTFIT_MODE);
  /** 내 옷장(기본 + 내가 올린 옷) — 옷장 탭에서 저장하면 바로 다시 읽는다 */
  const [closetItems, setClosetItems] = useState<ClosetItem[]>([]);

  // 오늘 날짜로 시작 (SSR 과 날짜가 달라 하이드레이션 경고가 나지 않게 마운트 후에 계산)
  useEffect(() => {
    const now = new Date();
    setView({ year: now.getFullYear(), month: now.getMonth(), selected: toDateKey(now) });
  }, []);

  const selected = view?.selected ?? '';
  const plan = selected ? plans[selected] ?? {} : {};
  const planTitle = plan.title ?? '';
  const planMemo = plan.memo ?? '';
  const planPickedMode = plan.pickedMode;

  const schedId = plan.schedId || 'daily';
  const schedObj = allSchedules.find((s) => s.id === schedId) || SCHEDULE_OPTIONS[0];
  const customObj = schedObj.custom ? schedObj : null;

  // 날짜를 옮기면 입력창도 그 날짜의 저장 내용으로 바꾼다
  useEffect(() => {
    setTitleDraft(planTitle);
    setMemoDraft(planMemo);
  }, [selected, planTitle, planMemo]);

  // 저장된 코디가 있는 날짜로 오면 그 코디의 모드를 다시 보여 준다
  useEffect(() => {
    if (planPickedMode) setMode(normalizeOutfitMode(planPickedMode));
  }, [selected, planPickedMode]);

  const refreshCloset = useCallback(() => {
    setClosetItems(readClosetState());
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    refreshCloset();
    const onChange = () => refreshCloset();
    window.addEventListener(CLOSET_UPDATED_EVENT, onChange);
    window.addEventListener('focus', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(CLOSET_UPDATED_EVENT, onChange);
      window.removeEventListener('focus', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, [hydrated, refreshCloset]);

  const cells = useMemo(
    () => (view ? monthMatrix(view.year, view.month) : []),
    [view]
  );

  const closetPool = useMemo(() => ownedClosetItems(closetItems), [closetItems]);

  const inspirationCount = inspirationImages.length;

  const suggestionCtx = useMemo(
    () => ({
      dateKey: selected,
      title: titleDraft,
      memo: memoDraft,
      schedId,
      customObj,
      /** 내 취향 스크랩 장수 — 향후 코디 제안·AI 프롬프트에서 취향 참고로 읽는다 */
      inspirationCount,
    }),
    [selected, titleDraft, memoDraft, schedId, customObj, inspirationCount]
  );

  /** 세 가지 구분(내 옷장으로만 / 믹스매치 / 앱 제안) 중 고른 모드의 코디 3안 */
  const suggestions = useMemo<OutfitSuggestion[]>(() => {
    if (!view) return [];
    return suggestOutfits(mode, closetPool, suggestionCtx, 3);
  }, [view, mode, closetPool, suggestionCtx]);

  if (!view) {
    return (
      <div className="px-5 py-12 text-center text-[13px] text-[var(--ink-muted)]">
        캘린더를 펼치는 중…
      </div>
    );
  }

  const hasContent = Boolean(plan.title || plan.memo || plan.pickedImg || plan.schedId);
  const modeMeta = outfitModeMeta(mode);
  const savedMode = plan.pickedMode ? normalizeOutfitMode(plan.pickedMode) : null;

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

  const handlePickSuggestion = (s: OutfitSuggestion) => {
    updatePlan(selected, {
      ...patchDrafts(),
      pickedImg: s.imgKey,
      pickedTitle: s.title,
      pickedMode: s.mode,
      pickedItems: s.items.map((it) => `${it.role}: ${it.name}`),
      pickedReason: s.reason,
    });
    showToast(`${longDateLabel(selected)} · '${s.title}' 저장했어요`);
  };

  const handleSelectMode = (next: OutfitMode) => {
    refreshCloset();
    setMode(next);
    showToast(`${outfitModeMeta(next).label} 코디 제안을 준비했어요`);
  };

  const isPickedSuggestion = (s: OutfitSuggestion) =>
    plan.pickedImg === s.imgKey && normalizeOutfitMode(plan.pickedMode) === s.mode;

  const badgeClass = (m: OutfitMode) => {
    if (m === 'closet_only') return 'bg-[var(--ink)] text-[var(--bg)]';
    if (m === 'mix') return 'bg-[var(--accent)] text-[var(--accent-ink)]';
    return 'border border-[var(--rule-strong)] text-[var(--ink-soft)]';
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

        {plan.pickedImg && plan.pickedTitle && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 text-[12px]">
            <span
              className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold ${badgeClass(
                savedMode ?? DEFAULT_OUTFIT_MODE
              )}`}
            >
              {outfitModeMeta(savedMode ?? DEFAULT_OUTFIT_MODE).badge}
            </span>
            <span className="font-semibold">저장된 코디 · {plan.pickedTitle}</span>
            {plan.pickedReason && (
              <span className="text-[var(--ink-muted)]">{plan.pickedReason}</span>
            )}
          </div>
        )}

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

        {/* 코디 제안 바로 받기 — 3가지 구분(내 옷장만 / 내 옷장+믹스매치 / 앱 제안) */}
        <div className="border-t border-[var(--rule)] pt-3">
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[13px] font-bold">
              <SparkleIcon className="h-[15px] w-[15px] text-[var(--accent)]" />
              코디 제안 바로 받기
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">
              {suggestions.length > 0 ? `${suggestions.length}안 · 하나를 눌러 저장` : modeMeta.label}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="코디 제안 모드 선택">
            {OUTFIT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMode(m.id)}
                aria-pressed={mode === m.id}
                title={m.note}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-sm border px-1 py-1.5 text-center leading-tight ${
                  mode === m.id
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-soft)]'
                }`}
              >
                <span className="text-[12px] font-semibold">{m.label}</span>
                <span
                  className={`mt-0.5 text-[10px] ${
                    mode === m.id ? 'opacity-85' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {m.hint}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11.5px] leading-snug text-[var(--ink-soft)]">
            {modeMeta.note}
            {mode === 'closet_only' || mode === 'mix'
              ? ` · 내 옷장 ${closetPool.length}벌`
              : ''}
            {inspirationCount > 0 ? ` · 취향 스크랩 ${inspirationCount}장` : ''}
          </p>

          {suggestions.length === 0 ? (
            <div className="mt-2.5 rounded-sm border-[1.5px] border-dashed border-[var(--rule-strong)] px-3 py-4 text-center">
              <p className="text-[12.5px] leading-snug text-[var(--ink-soft)]">
                내 옷장에 옷이 없어요. 아우터·상의·하의·슈즈·가방·주얼리·소품을 먼저 올려 주세요.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('closet')}
                className="btn-outline mt-2.5 min-h-[38px] px-3 text-[12px]"
              >
                내 옷장에 옷 올리기
              </button>
            </div>
          ) : (
            <div className="mt-2.5 grid gap-2.5">
              {suggestions.map((s) => {
                const picked = isPickedSuggestion(s);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handlePickSuggestion(s)}
                    aria-pressed={picked}
                    className={`flex w-full items-stretch gap-2.5 overflow-hidden rounded-sm border-[1.5px] bg-[var(--surface)] p-2 text-left ${
                      picked
                        ? 'border-[var(--accent)] shadow-[0_0_0_1px_var(--accent)]'
                        : 'border-[var(--rule)]'
                    }`}
                  >
                    <div className="ghost-canvas w-[78px] shrink-0 self-start overflow-hidden rounded-sm border border-[var(--rule)]">
                      {s.coverKind === 'lookbook' && s.cover ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={s.cover}
                          alt={s.title}
                          className="block aspect-[4/5] w-full object-contain"
                        />
                      ) : (
                        <div className="grid aspect-[4/5] w-full grid-cols-2 content-center gap-[2px] p-[2px]">
                          {s.items.slice(0, 4).map((it, i) =>
                            it.image ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                key={`${it.name}-${i}`}
                                src={it.image}
                                alt={it.name}
                                className="aspect-square w-full object-cover"
                              />
                            ) : (
                              <span
                                key={`${it.name}-${i}`}
                                className="flex aspect-square items-center justify-center bg-[var(--surface-alt)] px-0.5 text-center text-[8px] leading-tight text-[var(--ink-muted)]"
                              >
                                {it.role}
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 py-0.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-bold ${badgeClass(
                            s.mode
                          )}`}
                        >
                          {s.badge}
                        </span>
                        <span className="truncate text-[13px] font-semibold">{s.title}</span>
                        {picked && (
                          <span className="ml-auto shrink-0 text-[11px] font-bold text-[var(--accent)]">
                            ✓ 저장됨
                          </span>
                        )}
                      </div>
                      <ul className="mt-1 space-y-0.5">
                        {s.items.map((it, i) => (
                          <li
                            key={`${it.role}-${it.name}-${i}`}
                            className="flex gap-1 text-[11.5px] leading-snug text-[var(--ink-soft)]"
                          >
                            <span className="shrink-0 font-semibold text-[var(--ink-muted)]">
                              {it.role}
                            </span>
                            <span className="min-w-0 truncate">{it.name}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-1 text-[11px] font-semibold leading-snug text-[var(--accent)]">
                        {s.reason}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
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
