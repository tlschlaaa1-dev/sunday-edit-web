// ═════════════════════════════════════════════════════════════
// SUNDAY EDIT — 앱 전체 설정의 단일 기준 (Single Source of Truth)
//
// ★ 앱 이름을 바꾸고 싶을 때: 아래 APP_NAME 한 줄만 고치면
//   화면 상단 마스트헤드 · 브라우저 탭 제목(메타데이터) ·
//   PWA 매니페스트(홈 화면 앱 이름) · 저장·공유 이미지의 출처 워터마크 ·
//   README 안내 문구(동적)까지 한 번에 바뀝니다.
//   (public/manifest.json 은 npm run dev / build 시 scripts/sync-manifest.mjs 가 자동으로 다시 씁니다)
// ═════════════════════════════════════════════════════════════

export const APP_NAME = 'SUNDAY EDIT';
export const APP_SHORT_NAME = 'SUNDAY EDIT';
export const APP_TAGLINE = '매일 아침, 오늘 뭐 입지?';
export const APP_DESCRIPTION = '매일 아침, 오늘 뭐 입지? 일요일마다 내 날씨·일정·체형·옷장으로 완성하는 고스트 마네킹 풀코디 보드';
export const APP_ISSUE = 'Vol. 02 · Beta Weekly Styling Issue';
export const APP_VERSION = '0.2.0-beta.1';
export const APP_LOCALE = 'ko';

/** PWA 테마·배경 색 — 따뜻한 아트지(#F7F4EE) */
export const APP_THEME_COLOR = '#F7F4EE';
export const APP_BG_COLOR = '#F7F4EE';

/**
 * 가입 시 무료 AI 마네킹 보드 변환 크레딧.
 * "일주일 7벌 체험" 컨셉 → 무료 7회 (사용자 결정).
 */
export const FREE_CREDITS = 7;

/** 앱 아이콘·마스터 이미지의 alt 등에 쓰는 이름 */
export const APP_ICON_ALT = `${APP_NAME} 고스트 마네킹 아이콘`;

// ── 청담제시 바로구매 링크 슬롯 ─────────────────────────────────
export const SHOP_NAME = '청담제시';
export const SHOP_BASE_URL = (process.env.NEXT_PUBLIC_SMARTSTORE_URL || '').trim();

/**
 * 주간 에딧의 "청담제시 바로구매" 슬롯 링크를 만든다.
 * 링크가 아직 없으면 null — UI 에서는 "링크 준비 중" 자리 표시를 보여 준다.
 */
export function buildShopUrl(dayId: string, keyword?: string): string | null {
  if (!SHOP_BASE_URL) return null;
  try {
    const url = new URL(SHOP_BASE_URL);
    url.searchParams.set('utm_source', 'sunday_edit');
    url.searchParams.set('utm_medium', 'app');
    url.searchParams.set('utm_campaign', 'weekly_edit');
    url.searchParams.set('utm_content', dayId);
    if (keyword) url.searchParams.set('q', keyword);
    return url.toString();
  } catch {
    return SHOP_BASE_URL;
  }
}

// ── 날씨 기본 위치 (부산) ───────────────────────────────────────
export const DEFAULT_LOCATION = {
  name: '부산',
  lat: 35.1796,
  lon: 129.0756,
} as const;

// ── AI 키가 없을 때 보여 주는 예시 보드 ─────────────────────────
export const EXAMPLE_BOARD = '/images/mon.jpg';
export const EXAMPLE_BOARDS: { src: string; title: string; caption: string }[] = [
  { src: '/images/mon.jpg', title: 'MONDAY TAILORING', caption: '카멜 롱코트 × 터틀넥 — 출근·미팅' },
  { src: '/images/fri.jpg', title: 'FRIDAY GLOW', caption: '크림 트위드 × 데님 — 데이트·외출' },
  { src: '/images/olive_bomber_board.jpg', title: 'KHAKI WEAVING BOMBER', caption: '내 옷 사진 → 보드 변환 예시' },
];
