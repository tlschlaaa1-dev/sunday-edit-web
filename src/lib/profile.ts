import type { AgeGroupId, BodyId, ColorToneId, Profile, StylePrefId } from './types';

export interface Option<T extends string> {
  id: T;
  label: string;
  desc?: string;
}

// ─────────────────────────────────────────────────────────────
// 키 · 몸무게 · 신발 사이즈 범위
// ─────────────────────────────────────────────────────────────

export const HEIGHT_MIN = 150;
export const HEIGHT_MAX = 178;
export const WEIGHT_MIN = 40;
export const WEIGHT_MAX = 95;
export const SHOE_SIZE_STEP = 5;
/** 220 ~ 265mm (5mm 단위) */
export const SHOE_SIZE_OPTIONS: number[] = Array.from(
  { length: 10 },
  (_, i) => 220 + i * SHOE_SIZE_STEP
);
export const DEFAULT_HEIGHT = 163;
export const DEFAULT_WEIGHT_KG = 55;
export const DEFAULT_SHOE_SIZE = 240;

// ─────────────────────────────────────────────────────────────
// 체형 6종 (친절하고 직관적인 한국어 표현)
// ─────────────────────────────────────────────────────────────

export const BODY_OPTIONS: Option<BodyId>[] = [
  { id: 'slim', label: '마른 · 슬림한 편', desc: '볼륨·비율 강조' },
  { id: 'balanced', label: '보통 · 균형 잡힌 편', desc: '어떤 핏이든 무난' },
  { id: 'upper_curvy', label: '상체가 통통한 편', desc: '브이넥·상체 슬림 정리' },
  { id: 'lower_curvy', label: '하체가 통통한 편', desc: '상체 포인트·와이드 팬츠' },
  { id: 'curvy', label: '전체적으로 통통한 편', desc: '66~77 · 세로선·여유 핏' },
  { id: 'plus', label: '플러스 사이즈', desc: '88 이상 · 체형 커버·롱 실루엣' },
];

// ─────────────────────────────────────────────────────────────
// 평소 스타일 8종 (여러 개 중복 선택)
// ─────────────────────────────────────────────────────────────

export const STYLE_OPTIONS: Option<StylePrefId>[] = [
  { id: 'luxury', label: '럭셔리 · 페미닌', desc: '고급스러운 소재와 여성스러운 라인' },
  { id: 'classic', label: '클래식 · 미니멀', desc: '단정하고 오래 가는 무드' },
  { id: 'chic', label: '시크 · 모던', desc: '도시적인 실루엣·대비' },
  { id: 'easy', label: '이지 · 캐주얼', desc: '편안하면서 센스 있는 핏' },
  { id: 'romantic', label: '로맨틱 · 러블리', desc: '플라워·레이스·부드러운 실루엣' },
  { id: 'boyish', label: '매니시 · 보이시', desc: '테일러드·오버사이즈·중성적 핏' },
  { id: 'sporty', label: '스포티 · 애슬레저', desc: '활동적인 실루엣·편안한 신발' },
  { id: 'resort', label: '리조트 · 보헤미안', desc: '린넨·프린지·여유로운 실루엣' },
];

// ─────────────────────────────────────────────────────────────
// 선호 색상 (채도·톤별 5종, 여러 개 중복 선택)
// ─────────────────────────────────────────────────────────────

export const COLOR_OPTIONS: (Option<ColorToneId> & { hex: string; swatches: string[] })[] = [
  {
    id: 'achromatic',
    label: '무채색',
    desc: '블랙·화이트·그레이',
    hex: '#3A3A3A',
    swatches: ['#191918', '#F5F2EB', '#8B8A86'],
  },
  {
    id: 'neutral',
    label: '뉴트럴 · 어스톤',
    desc: '아이보리·베이지·카멜·브라운',
    hex: '#B98B5E',
    swatches: ['#F2ECE1', '#D9C3A5', '#B98B5E', '#6F5643'],
  },
  {
    id: 'pastel',
    label: '파스텔 계열',
    desc: '베이비핑크·라벤더·스카이블루·버터옐로',
    hex: '#F4C7CE',
    swatches: ['#F6C9D2', '#CDB8E8', '#B7D6EF', '#F3E3A0'],
  },
  {
    id: 'vivid',
    label: '고채도 · 비비드',
    desc: '레드·코발트블루·에메랄드·오렌지',
    hex: '#D7263D',
    swatches: ['#D7263D', '#204A87', '#1F8A5B', '#E8731A'],
  },
  {
    id: 'deep_mute',
    label: '딥 · 뮤트 톤',
    desc: '버건디·네이비·카키·딥그린',
    hex: '#7A1E2B',
    swatches: ['#7A1E2B', '#1F2A44', '#6B6448', '#1F4D3A'],
  },
];

// ─────────────────────────────────────────────────────────────
// 예전 프로필(localStorage) 호환 매핑
//   옛 체형 4종 아담·슬림 / 모래시계 / 하체 볼륨 / 직선·스트레이트
//   옛 포인트 컬러 4종 버건디 / 코발트 블루 / 딥 에메랄드 / 모노톤·실버
// ─────────────────────────────────────────────────────────────

export const LEGACY_BODY_MAP: Record<string, BodyId> = {
  petite: 'slim',
  hourglass: 'balanced',
  pear: 'lower_curvy',
  straight: 'balanced',
};

export const LEGACY_ACCENT_MAP: Record<string, ColorToneId> = {
  burgundy: 'deep_mute',
  cobalt: 'vivid',
  emerald: 'deep_mute',
  mono: 'achromatic',
};

export const DEFAULT_PROFILE: Profile = {
  height: DEFAULT_HEIGHT,
  weightKg: DEFAULT_WEIGHT_KG,
  shoeSize: DEFAULT_SHOE_SIZE,
  body: 'balanced',
  colors: ['neutral'],
  styles: ['luxury'],
  ageGroup: '40s',
};

// 가입 시 무료 체험 크레딧은 src/lib/appConfig.ts 의 FREE_CREDITS (7회) 를 씁니다.
export { FREE_CREDITS } from './appConfig';

// ─────────────────────────────────────────────────────────────
// 정규화 · 마이그레이션 (옛 단일 필드도 안전하게 변환)
// ─────────────────────────────────────────────────────────────

function toNumber(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const n = Number(raw.replace(/[^0-9.+-]/g, ''));
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = toNumber(raw);
  if (n === null) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** 어떤 값이 문자열이든 배열이든 문자열 목록으로 펼친다 ("a,b" · ["a","b"] 모두 허용) */
function toList(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.flatMap((v) => toList(v));
  if (typeof raw === 'string') {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeKey(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]/g, '_');
}

export function normalizeHeight(raw: unknown): number {
  return clampInt(raw, HEIGHT_MIN, HEIGHT_MAX, DEFAULT_HEIGHT);
}

export function normalizeWeightKg(raw: unknown): number {
  return clampInt(raw, WEIGHT_MIN, WEIGHT_MAX, DEFAULT_WEIGHT_KG);
}

export function normalizeShoeSize(raw: unknown): number {
  const n = toNumber(raw);
  if (n === null) return DEFAULT_SHOE_SIZE;
  const snapped = Math.round(n / SHOE_SIZE_STEP) * SHOE_SIZE_STEP;
  return Math.min(
    SHOE_SIZE_OPTIONS[SHOE_SIZE_OPTIONS.length - 1],
    Math.max(SHOE_SIZE_OPTIONS[0], snapped)
  );
}

export function normalizeBodyId(raw: unknown): BodyId {
  const value = normalizeKey(raw);
  if (BODY_OPTIONS.some((o) => o.id === value)) return value as BodyId;
  if (value in LEGACY_BODY_MAP) return LEGACY_BODY_MAP[value];
  return DEFAULT_PROFILE.body;
}

/** 선호 색상 톤 목록 정규화 — 옛 단일 `accent` 값도 톤으로 매핑 */
export function normalizeColorTones(raw: unknown, legacySingle?: unknown): ColorToneId[] {
  const picked: ColorToneId[] = [];
  const push = (item: unknown) => {
    const value = normalizeKey(item);
    if (COLOR_OPTIONS.some((o) => o.id === value)) {
      if (!picked.includes(value as ColorToneId)) picked.push(value as ColorToneId);
      return;
    }
    const mapped = LEGACY_ACCENT_MAP[value];
    if (mapped && !picked.includes(mapped)) picked.push(mapped);
  };

  toList(raw).forEach(push);
  if (picked.length === 0 && legacySingle !== undefined) {
    toList(legacySingle).forEach(push);
  }
  return picked.length > 0 ? picked : [...DEFAULT_PROFILE.colors];
}

/** 평소 스타일 목록 정규화 — 옛 단일 `style` 값도 배열로 매핑 */
export function normalizeStylePrefs(raw: unknown, legacySingle?: unknown): StylePrefId[] {
  const picked: StylePrefId[] = [];
  const push = (item: unknown) => {
    const value = normalizeKey(item);
    if (STYLE_OPTIONS.some((o) => o.id === value) && !picked.includes(value as StylePrefId)) {
      picked.push(value as StylePrefId);
    }
  };

  toList(raw).forEach(push);
  if (picked.length === 0 && legacySingle !== undefined) {
    toList(legacySingle).forEach(push);
  }
  return picked.length > 0 ? picked : [...DEFAULT_PROFILE.styles];
}

export function normalizeAgeGroupId(raw: unknown): AgeGroupId {
  const value = normalizeKey(raw).replace(/_/g, '');
  if (value === '20' || value === '20s' || value === '20대') return '20s';
  if (value === '30' || value === '30s' || value === '30대') return '30s';
  if (value === '40' || value === '40s' || value === '40대') return '40s';
  if (value === '50' || value === '50+' || value === '50s' || value === '50s+' || value === '50대' || value === '50대+') {
    return '50s+';
  }
  return DEFAULT_PROFILE.ageGroup;
}

/**
 * localStorage 에서 읽은 프로필(옛 형식 포함)을 항상 새 Profile 형태로 안전하게 변환.
 *   옛 예: { height, body: 'hourglass', style: 'luxury', accent: 'burgundy', ageGroup }
 *   새 예: { height, weightKg, shoeSize, body, colors[], styles[], ageGroup }
 */
export function normalizeProfile(raw: unknown): Profile {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    height: normalizeHeight(src.height),
    weightKg: normalizeWeightKg(src.weightKg),
    shoeSize: normalizeShoeSize(src.shoeSize),
    body: normalizeBodyId(src.body),
    colors: normalizeColorTones(src.colors, src.accent),
    styles: normalizeStylePrefs(src.styles, src.style),
    ageGroup: normalizeAgeGroupId(src.ageGroup),
  };
}

// ─────────────────────────────────────────────────────────────
// 라벨 · 색상 HEX
// ─────────────────────────────────────────────────────────────

export function bodyOption(id: unknown): Option<BodyId> {
  const normalized = normalizeBodyId(id);
  return BODY_OPTIONS.find((o) => o.id === normalized) ?? BODY_OPTIONS[1];
}

export function bodyLabel(id: unknown): string {
  return bodyOption(id).label;
}

export function styleLabel(id: unknown): string {
  const value = normalizeKey(id);
  return STYLE_OPTIONS.find((o) => o.id === value)?.label ?? String(id ?? '');
}

export function styleListLabel(ids: unknown): string {
  const labels = toList(ids)
    .map((item) => STYLE_OPTIONS.find((o) => o.id === normalizeKey(item))?.label)
    .filter((v): v is string => Boolean(v));
  return labels.length > 0 ? labels.join(' · ') : styleLabel(DEFAULT_PROFILE.styles[0]);
}

export function colorLabel(id: unknown): string {
  const value = normalizeKey(id);
  const mapped = COLOR_OPTIONS.some((o) => o.id === value)
    ? (value as ColorToneId)
    : LEGACY_ACCENT_MAP[value];
  return COLOR_OPTIONS.find((o) => o.id === mapped)?.label ?? String(id ?? '');
}

export function colorHex(id: unknown): string {
  const value = normalizeKey(id);
  return COLOR_OPTIONS.find((o) => o.id === value)?.hex ?? COLOR_OPTIONS[1].hex;
}

export function colorListLabel(ids: unknown): string {
  const labels = toList(ids)
    .map((item) => COLOR_OPTIONS.find((o) => o.id === normalizeKey(item))?.label)
    .filter((v): v is string => Boolean(v));
  return labels.length > 0 ? labels.join(' · ') : colorLabel(DEFAULT_PROFILE.colors[0]);
}

// ─────────────────────────────────────────────────────────────
// AI 프롬프트에 넣을 영어 설명
// ─────────────────────────────────────────────────────────────

export const STYLE_PROMPT_HINT: Record<StylePrefId, string> = {
  luxury:
    'quiet-luxury feminine editorial, refined textures (cashmere, tweed, silk), elegant and polished',
  classic: 'classic minimal wardrobe, clean lines, timeless tailored pieces, understated',
  chic: 'modern urban chic, sharp silhouettes, confident contrast, high-fashion editorial',
  easy: 'effortless casual elegance, relaxed but considered fit, soft knits and denim',
  romantic: 'romantic feminine mood — florals, lace, ribbons, soft flowing lines, delicate details',
  boyish:
    'menswear-inspired boyish tailoring — oversized blazers, crisp shirts, tailored trousers, loafers',
  sporty:
    'sporty athleisure — clean track jackets, joggers or leggings, sneakers, sporty-luxury street feel',
  resort:
    'resort bohemian mood — linen, crochet, fringe, flowing relaxed silhouettes, vacation ease',
};

export const BODY_PROMPT_HINT: Record<BodyId, string> = {
  slim: 'slim frame — emphasize volume and proportion with layered textures, structured shoulders and a high-waist proportion',
  balanced: 'balanced medium frame — any silhouette works; keep clean, well-balanced proportions',
  upper_curvy:
    'fuller upper body — V-necklines, clean uncluttered shoulders, darker slim tops, A-line or straight bottoms',
  lower_curvy:
    'fuller lower body — detail and lighter colors on top, structured shoulders, wide-leg trousers or A-line skirts',
  curvy:
    'soft curvy full frame (size 66–77) — vertical lines, relaxed drape, longer cardigans and coats, avoid clingy fabrics',
  plus: 'plus-size frame (size 88+) — body-flattering coverage, long column silhouettes, dark matte fabrics, structured shoulders, comfortable fit',
};

export const COLOR_TONE_PROMPT_HINT: Record<ColorToneId, string> = {
  achromatic: 'black, white and grey monochrome palette',
  neutral: 'ivory, beige, camel and brown earth-tone neutrals',
  pastel: 'soft pastel palette — baby pink, lavender, sky blue, butter yellow',
  vivid: 'high-saturation vivid tones — red, cobalt blue, emerald, orange',
  deep_mute: 'deep muted tones — burgundy, navy, khaki, deep green',
};
