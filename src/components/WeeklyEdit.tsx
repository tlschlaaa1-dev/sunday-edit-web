'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from './AppProvider';
import { ChevronRightIcon, HeartIcon, ShareIcon, WeatherGlyphIcon } from './icons';
import {
  CUSTOM_MOODS,
  LOOK_MAP,
  SCHEDULE_OPTIONS,
  getOccasionLook,
  personalTip,
} from '@/lib/looks';
import { APP_NAME, SHOP_NAME, buildShopUrl } from '@/lib/appConfig';
import {
  DAY_IDS,
  DAY_LABELS,
  getUpcomingWeekMonday,
  getWeekDates,
  shortDateLabel,
  toDateKey,
} from '@/lib/date';
import { fetchWeather, weatherByDate } from '@/lib/api';
import {
  createBrandedBoardDataUrl,
  safeFilename,
  shareBoardDataUrl,
} from '@/lib/brand';
import type { DayId, Look, MoodId, WeatherDay } from '@/lib/types';

// ─────────────────────────────────────────────────────────────
// 탭 1 · 주간 에딧
// 다음 주 월~일 7일 코디 카드 — 예보(Open-Meteo) · 일정 태그 ·
// 고스트 마네킹 이미지 · 컬러 스와치 · 아이템 리스트 · 찜하기 ·
// 청담제시 바로구매 링크 슬롯
// ─────────────────────────────────────────────────────────────

export default function WeeklyEdit() {
  const {
    plans,
    updatePlan,
    likes,
    toggleLike,
    profile,
    allSchedules,
    addCustomSchedule,
    showToast,
    openLightbox,
  } = useApp();

  const [weekDates, setWeekDates] = useState<Date[] | null>(null);
  const [selectedKey, setSelectedKey] = useState('');
  const [weatherDays, setWeatherDays] = useState<WeatherDay[] | null>(null);
  const [weatherStatus, setWeatherStatus] = useState<'loading' | 'ok' | 'fallback'>('loading');
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMood, setCustomMood] = useState<MoodId>('point');
  const [noteDraft, setNoteDraft] = useState('');
  const [sharing, setSharing] = useState(false);

  // ① 다음 주 월요일~일요일 + 10일 예보 불러오기 (10일이면 다음 주 일요일까지 덮는다)
  useEffect(() => {
    const dates = getWeekDates(getUpcomingWeekMonday(new Date()));
    setWeekDates(dates);
    setSelectedKey(toDateKey(dates[0]));

    let cancelled = false;
    fetchWeather(10).then((res) => {
      if (cancelled) return;
      if (res && res.days.length > 0) {
        setWeatherDays(res.days);
        setWeatherStatus('ok');
      } else {
        setWeatherStatus('fallback');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const weatherMap = useMemo(() => weatherByDate(weatherDays), [weatherDays]);

  /** 기본 룩에 예보(기온·날씨)를 덮어쓴 룩 */
  const mergedLook = useCallback(
    (dayId: DayId, dateKey: string): Look => {
      const base = LOOK_MAP[dayId];
      const w = weatherMap[dateKey];
      if (!w) return base;
      const condition =
        w.glyph === 'droplet' && w.precipitationProbability !== null && w.precipitationProbability >= 30
          ? `${w.condition} ${w.precipitationProbability}%`
          : w.condition;
      return { ...base, high: w.high, low: w.low, condition, glyph: w.glyph };
    },
    [weatherMap]
  );

  const plan = selectedKey ? plans[selectedKey] ?? {} : {};
  const planNote = plan.note ?? '';

  // 다른 날짜로 옮기면 메모 입력창도 그 날짜의 메모로 바꾼다
  useEffect(() => {
    setNoteDraft(planNote);
  }, [selectedKey, planNote]);

  const selectedIndex = weekDates
    ? weekDates.findIndex((d) => toDateKey(d) === selectedKey)
    : -1;
  const selectedDate = weekDates && selectedIndex >= 0 ? weekDates[selectedIndex] : null;

  if (!weekDates || !selectedDate || selectedIndex < 0) {
    return (
      <div className="px-5 py-12 text-center text-[13px] text-[var(--ink-muted)]">
        이번 주 에디션을 준비하는 중…
      </div>
    );
  }

  const selectedDayId: DayId = DAY_IDS[selectedIndex];
  const schedId = plan.schedId || 'daily';
  const schedObj =
    allSchedules.find((s) => s.id === schedId) || SCHEDULE_OPTIONS[0];
  const customObj = schedObj.custom ? schedObj : null;

  const baseMerged = mergedLook(selectedDayId, selectedKey);
  const look = getOccasionLook(baseMerged, schedId, customObj);
  const imgSrc = `/images/${selectedDayId}.jpg`;
  const liked = Boolean(likes[selectedKey]);
  const tip = personalTip(look, profile);
  const shopUrl = buildShopUrl(selectedDayId, look.pieces[1]?.name);

  // ── 핸들러 ──────────────────────────────────────────────────
  const handleSelectSched = (nextId: string) => {
    updatePlan(selectedKey, { schedId: nextId });
    const picked = allSchedules.find((s) => s.id === nextId);
    showToast(`${DAY_LABELS[selectedDayId]} · ${picked ? picked.label : ''} 코디로 바꿨어요`);
  };

  const handleAddCustom = () => {
    const opt = addCustomSchedule(customName, customMood);
    if (!opt) {
      showToast('일정 이름을 먼저 입력해 주세요');
      return;
    }
    updatePlan(selectedKey, { schedId: opt.id });
    setCustomName('');
    setCustomOpen(false);
    showToast(`'${opt.label}' 일정을 추가하고 적용했어요`);
  };

  const handleSaveNote = () => {
    const value = noteDraft.trim();
    if (value === (plan.note ?? '')) return;
    updatePlan(selectedKey, { note: value });
    if (value) showToast('일정 메모를 저장했어요');
  };

  const handleShareLook = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const label = `${shortDateLabel(selectedDate)} · ${look.title}`;
      const dataUrl = await createBrandedBoardDataUrl(imgSrc, label);
      const filename = safeFilename(`${APP_NAME}-${selectedDayId}`);
      const result = await shareBoardDataUrl(dataUrl, label, filename);
      if (result === 'downloaded') showToast('출처 워터마크가 박힌 이미지로 저장했어요');
    } finally {
      setSharing(false);
    }
  };

  const goNextDay = () => {
    const next = weekDates[(selectedIndex + 1) % weekDates.length];
    setSelectedKey(toDateKey(next));
  };

  return (
    <div>
      {/* ── 월~일 요일 스트립 ───────────────────────────────── */}
      <nav
        className="grid grid-cols-7 border-b border-[var(--rule)] bg-[var(--bg)]"
        aria-label="요일 선택"
      >
        {weekDates.map((date, i) => {
          const key = toDateKey(date);
          const dayId = DAY_IDS[i];
          const merged = mergedLook(dayId, key);
          const dPlan = plans[key] ?? {};
          const dSchedId = dPlan.schedId || 'daily';
          const dSched = allSchedules.find((s) => s.id === dSchedId);
          const dLiked = Boolean(likes[key]);
          const active = key === selectedKey;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedKey(key)}
              aria-pressed={active}
              aria-label={`${shortDateLabel(date)} 코디 보기`}
              className={`relative flex min-h-[68px] flex-col items-center justify-center gap-0.5 border-r border-[var(--rule)] px-0.5 py-3 last:border-r-0 transition-colors ${
                active ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-transparent text-[var(--ink)]'
              }`}
            >
              {dLiked && (
                <span
                  className={`absolute right-[5px] top-[5px] h-1.5 w-1.5 rounded-full ${
                    active ? 'bg-[#F4A3AE]' : 'bg-[var(--accent)]'
                  }`}
                />
              )}
              <span
                className={`font-cond text-[12px] tracking-[0.08em] ${
                  active ? 'text-[var(--bg)] opacity-80' : 'text-[var(--ink-muted)]'
                }`}
              >
                {DAY_LABELS[dayId]}
              </span>
              <span className="font-serif text-[20px] font-semibold leading-[1.1]">
                {date.getDate()}
              </span>
              <span
                className={`text-[11px] ${active ? 'text-[var(--bg)] opacity-80' : 'text-[var(--ink-soft)]'}`}
              >
                {merged.high}°/{merged.low}°
              </span>
              <span
                className={`min-h-[11px] text-[10px] font-semibold leading-none ${
                  active ? 'text-[#F4A3AE]' : 'text-[var(--accent)]'
                }`}
              >
                {dSched?.short || ''}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ── 에디토리얼 스프레드 ─────────────────────────────── */}
      <article className="grid gap-[22px] px-5 pb-2.5 pt-[22px] md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:items-start md:gap-8 md:px-6 md:pb-4 md:pt-7">
        {/* 왼쪽: 고스트 마네킹 보드 */}
        <div className="flex flex-col gap-2.5 border border-[var(--rule)] bg-[var(--surface)] px-2.5 pb-3 pt-3">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5">
            <span className="font-cond text-[14px] tracking-[0.1em] text-[var(--ink-soft)]">
              {shortDateLabel(selectedDate)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium">
              <WeatherGlyphIcon glyph={look.glyph} className="h-4 w-4 text-[var(--accent)]" />
              {look.condition} · {look.high}° / {look.low}°
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              openLightbox(imgSrc, `${shortDateLabel(selectedDate)} · ${look.title}`)
            }
            aria-label="코디 사진 확대해서 보기"
            className="ghost-canvas relative flex w-full cursor-zoom-in flex-col items-center overflow-hidden"
          >
            <span className="absolute left-3 top-3 z-[2] rounded-sm bg-[rgba(20,19,17,0.56)] px-2 py-0.5 font-serif text-[13px] italic tracking-[0.04em] text-[#FFFDF9]">
              No. 0{selectedIndex + 1}
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc} alt={look.title} className="block h-auto w-full" />
            <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-[2] rounded-sm bg-[rgba(20,19,17,0.56)] px-2 py-1 text-[11px] text-[#FFFDF9]">
              눌러서 확대
            </span>
            <span className="absolute bottom-2.5 right-3 z-[2] font-serif text-[26px] font-semibold leading-none text-[#FFFDF9] [text-shadow:0_2px_10px_rgba(0,0,0,0.45)]">
              {look.high}°
            </span>
          </button>

          <div className="grid grid-cols-3 gap-2.5 border-t border-[var(--rule)] pt-3">
            {look.colors.map((c) => (
              <div key={c.name} className="flex min-w-0 items-center gap-2">
                <span
                  className="h-[22px] w-[22px] shrink-0 rounded-full border border-[var(--rule)]"
                  style={{ background: c.hex }}
                />
                <span className="truncate text-[12px] text-[var(--ink-soft)]">{c.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 오른쪽: 카피 */}
        <div className="flex min-w-0 flex-col gap-[18px]">
          {/* 이날의 특별 일정 */}
          <div className="border-b border-[var(--rule)] pb-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold tracking-[0.04em] text-[var(--ink-muted)]">
                이날의 특별 일정
              </span>
              <span className="truncate text-right text-[12px] font-semibold text-[var(--accent)]">
                {noteDraft.trim() ? noteDraft.trim() : schedObj.label}
              </span>
            </div>

            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {allSchedules.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSched(s.id)}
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
                {customOpen ? '닫기' : '+ 직접 추가'}
              </button>
            </div>

            {customOpen && (
              <div className="mb-2 flex flex-wrap gap-2">
                <input
                  className="field min-w-0 flex-1 basis-[140px]"
                  type="text"
                  maxLength={16}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="예: 전시회, 소개팅, 골프"
                  aria-label="직접 추가할 일정 이름"
                />
                <select
                  className="field w-auto shrink-0"
                  value={customMood}
                  onChange={(e) => setCustomMood(e.target.value as MoodId)}
                  aria-label="일정 분위기"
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

            <input
              className="field"
              type="text"
              maxLength={40}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={handleSaveNote}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
              placeholder="세부 메모 (예: 저녁 7시 해운대 레스토랑)"
              aria-label="이날의 세부 일정 메모"
            />
          </div>

          {/* 헤드라인 */}
          <div className="border-b border-[var(--rule-strong)] pb-3.5">
            <div className="mb-1.5 font-cond text-[13px] tracking-[0.1em] text-[var(--accent)]">
              {look.theme}
            </div>
            <h2 className="mb-2 font-display text-[clamp(23px,5.5vw,30px)] font-bold leading-[1.25] tracking-[-0.02em]">
              {look.title}
            </h2>
            <p className="text-[15px] leading-relaxed text-[var(--ink-soft)]">{look.summary}</p>
          </div>

          {/* 아이템 리스트 */}
          <div className="border-b border-[var(--rule)]">
            {look.pieces.map((p) => (
              <div
                key={`${p.role}-${p.name}`}
                className="grid grid-cols-[74px_minmax(0,1fr)] items-baseline gap-3 border-t border-[var(--rule)] py-[11px] first:border-t-0"
              >
                <span className="text-[12px] font-semibold tracking-[0.04em] text-[var(--ink-muted)]">
                  {p.role}
                </span>
                <span className="flex items-baseline justify-between gap-2 text-[15px] font-medium">
                  <span>{p.name}</span>
                  {p.shopUrl && (
                    <a
                      href={p.shopUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-[12px] font-semibold text-[var(--accent)] underline"
                    >
                      구매 →
                    </a>
                  )}
                </span>
              </div>
            ))}
          </div>

          {/* 청담제시 바로구매 링크 슬롯 */}
          <div className="flex items-center justify-between gap-3 rounded-sm border border-dashed border-[var(--rule-strong)] bg-[var(--surface)] px-4 py-3">
            <div className="min-w-0">
              <div className="font-cond text-[11px] tracking-editorial text-[var(--accent)]">
                SHOP THE EDIT · {SHOP_NAME}
              </div>
              <p className="text-[12.5px] leading-snug text-[var(--ink-soft)]">
                이 코디의 아이템을 {SHOP_NAME} 스마트스토어에서 만나보세요.
              </p>
            </div>
            {shopUrl ? (
              <a
                href={shopUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-accent shrink-0"
              >
                바로 구매
              </a>
            ) : (
              <span className="shrink-0 rounded-sm border border-[var(--rule)] px-3 py-2 text-[12px] text-[var(--ink-muted)]">
                링크 준비 중
              </span>
            )}
          </div>

          {/* 멋쟁이 한 끗 */}
          <div className="border border-[var(--rule)] bg-[var(--surface)] px-4 py-3.5">
            <div className="mb-1 font-display text-[14px] font-bold text-[var(--accent)]">
              멋쟁이 한 끗 · 맞춤 팁
            </div>
            <p className="text-[14px] leading-relaxed text-[var(--ink-soft)]">{tip}</p>
          </div>

          {/* 액션 */}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => toggleLike(selectedKey)}
              aria-pressed={liked}
              className={`btn-primary flex-1 whitespace-nowrap ${liked ? 'is-liked' : ''}`}
            >
              <HeartIcon className="h-[18px] w-[18px]" />
              <span>{liked ? '저장됨' : '찜하기'}</span>
            </button>
            <button
              type="button"
              onClick={handleShareLook}
              disabled={sharing}
              className="btn-outline shrink-0 whitespace-nowrap px-3.5"
            >
              <ShareIcon className="h-[18px] w-[18px]" />
              <span>저장·공유</span>
            </button>
            <button
              type="button"
              onClick={goNextDay}
              className="btn-outline shrink-0 px-3"
              aria-label="다음 요일"
            >
              <ChevronRightIcon className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </article>

      {weatherStatus === 'fallback' && (
        <p className="px-5 pb-1 text-[11.5px] text-[var(--ink-muted)]">
          실시간 예보를 불러오지 못해 에디토리얼 기본 기온으로 표시하고 있어요.
        </p>
      )}

      <footer className="px-5 pb-2 pt-4 text-center text-[12px] text-[var(--ink-muted)]">
        날씨 데이터:{' '}
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Open-Meteo
        </a>{' '}
        · {APP_NAME} 베타 · 일요일마다 새 에디션 발행
      </footer>
    </div>
  );
}
