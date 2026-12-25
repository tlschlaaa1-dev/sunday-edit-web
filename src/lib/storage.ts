// ─────────────────────────────────────────────────────────────
// localStorage 안전 래퍼 (베타 기간에는 서버 DB 없이 이 기기에 저장)
// ─────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  profile: 'sunday-edit:profile',
  plans: 'sunday-edit:plans',
  likes: 'sunday-edit:likes',
  credits: 'sunday-edit:credits',
  boards: 'sunday-edit:boards',
  customSchedules: 'sunday-edit:custom-schedules',
  closetCustom: 'sunday-edit:closet-custom',
  closetDeleted: 'sunday-edit:closet-deleted',
  /** 내 취향 스크랩(스타일 프로필 > 좋아하는 코디 사진) — 프로필 키와 분리해 기존 저장값을 건드리지 않는다 */
  inspiration: 'sunday-edit:inspiration',
  activeTab: 'sunday-edit:active-tab',
} as const;

export function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function readJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** 성공하면 true, 저장 공간이 가득 찼으면 false */
export function writeJSON(key: string, value: unknown): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeItem(key: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}
