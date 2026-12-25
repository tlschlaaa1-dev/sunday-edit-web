import type { DayId } from './types';

export const DAY_IDS: DayId[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const DAY_LABELS: Record<DayId, string> = {
  mon: 'MON',
  tue: 'TUE',
  wed: 'WED',
  thu: 'THU',
  fri: 'FRI',
  sat: 'SAT',
  sun: 'SUN',
};

export const DAY_KO: Record<DayId, string> = {
  mon: '월',
  tue: '화',
  wed: '수',
  thu: '목',
  fri: '금',
  sat: '토',
  sun: '일',
};

/** Date의 '요일'을 DayId로 (JS getDay: 0=일 … 6=토) */
export function dayIdOf(date: Date): DayId {
  const map: DayId[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[date.getDay()];
}

/** 로컬 시간대 기준 YYYY-MM-DD */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** YYYY-MM-DD → 로컬 Date (UTC 파싱으로 하루 밀리지 않게 직접 자릿수로 만든다) */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * 다가오는 주간 에딧의 시작(다음 주 월요일).
 * - 일요일이면 내일(월요일)이 새 에디션의 시작
 * - 월~토요일이면 다음 주 월요일이 새 에디션의 시작
 * (오늘 요일이 어떤 날이든 항상 '오늘보다 뒤의 월요일'을 돌려준다)
 */
export function getUpcomingWeekMonday(from: Date = new Date()): Date {
  const dow = from.getDay(); // 0(일) ~ 6(토)
  const diff = (8 - dow) % 7 || 7;
  return addDays(from, diff);
}

/** 월요일 시작 7일 [월,화,수,목,금,토,일] */
export function getWeekDates(monday: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** "12.28 — 01.03" */
export function weekRangeLabel(dates: Date[]): string {
  if (dates.length === 0) return '';
  const first = dates[0];
  const last = dates[dates.length - 1];
  const mm = (d: Date) => String(d.getMonth() + 1).padStart(2, '0');
  const dd = (d: Date) => String(d.getDate()).padStart(2, '0');
  return `${mm(first)}.${dd(first)} — ${mm(last)}.${dd(last)}`;
}

/** "12.28 MON" */
export function shortDateLabel(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${mm}.${dd} ${DAY_LABELS[dayIdOf(date)]}`;
}

/** "2026. 12. 25 (금)" */
export function longDateLabel(key: string): string {
  const d = parseDateKey(key);
  return `${d.getFullYear()}. ${String(d.getMonth() + 1).padStart(2, '0')}. ${String(d.getDate()).padStart(2, '0')} (${DAY_KO[dayIdOf(d)]})`;
}

/** 달력 셀용: 그 달 1일의 요일(일요일 시작=0)과 일수 */
export function monthMatrix(year: number, month: number): (string | null)[] {
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
