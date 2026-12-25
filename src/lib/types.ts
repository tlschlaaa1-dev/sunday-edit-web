// ─────────────────────────────────────────────────────────────
// SUNDAY EDIT — 공용 타입
// ─────────────────────────────────────────────────────────────

export type DayId = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type WeatherGlyph = 'sun' | 'cloud' | 'droplet' | 'snow';
export type Silhouette = 'coat' | 'jacket' | 'puffer';
/** 옷장 분류 7종 — 아우터·상의·하의·슈즈·가방·주얼리·소품(모자·목도리·벨트·선글라스·스카프·양말 등) */
export type Category = 'outer' | 'top' | 'bottom' | 'shoes' | 'bag' | 'jewelry' | 'props';
/** 예전 버전 localStorage 호환용 분류 키 — '슈즈·소품' 합쳐진 분류 (이름 키워드로 새 분류에 매핑) */
export type LegacyCategory = 'acc';
export type TabId = 'weekly' | 'calendar' | 'closet' | 'profile';

export type MoodId = 'formal' | 'point' | 'evening' | 'casual';
/** 체형 6종 — 친절하고 직관적인 한국어 라벨 */
export type BodyId = 'slim' | 'balanced' | 'upper_curvy' | 'lower_curvy' | 'curvy' | 'plus';
/** 평소 스타일 8종 — 여러 개 중복 선택 */
export type StylePrefId =
  | 'luxury'
  | 'classic'
  | 'chic'
  | 'easy'
  | 'romantic'
  | 'boyish'
  | 'sporty'
  | 'resort';
/** 선호 색상 톤 5종 — 여러 개 중복 선택 */
export type ColorToneId = 'achromatic' | 'neutral' | 'pastel' | 'vivid' | 'deep_mute';
/** 예전 버전 localStorage 프로필 호환용 ID (마이그레이션에서 새 ID로 매핑) */
export type LegacyBodyId = 'petite' | 'hourglass' | 'pear' | 'straight';
export type LegacyStyleId = 'luxury' | 'classic' | 'chic' | 'easy';
export type LegacyAccentId = 'burgundy' | 'cobalt' | 'emerald' | 'mono';
/** AI 보드 변환 시 고를 수 있는 3무드: 포멀 · 세미 캐주얼 · 캐주얼 */
export type StyleMoodId = 'formal' | 'semi_casual' | 'casual';
/** 코디 캘린더 코디 제안 모드: 내 옷장만 / 내 옷장+믹스매치 / 앱 코디 제안 */
export type OutfitMode = 'closet_only' | 'mix' | 'app_only';
/** 연령대별 코디 가이드: 20대 · 30대 · 40대 · 50대+ */
export type AgeGroupId = '20s' | '30s' | '40s' | '50s+';

export interface Piece {
  role: string;
  name: string;
  /** 청담제시 스마트스토어 상품 링크가 생기면 여기에 넣으면 이름 옆에 바로가기가 생깁니다. */
  shopUrl?: string;
}

export interface Swatch {
  name: string;
  hex: string;
}

export interface Look {
  id: DayId;
  index: number;
  week: string; // MON, TUE …
  high: number;
  low: number;
  condition: string;
  glyph: WeatherGlyph;
  theme: string;
  title: string;
  summary: string;
  pieces: Piece[];
  colors: Swatch[];
  silhouette: Silhouette;
  tip: string;
}

export interface ScheduleOption {
  id: string;
  label: string;
  short: string;
  /** '직접 추가' 일정일 때만: 어떤 분위기로 코디를 만들지 */
  mood?: MoodId;
  custom?: boolean;
}

export interface Profile {
  height: number;
  /** 몸무게 (kg) — 40~95, 기본 55 */
  weightKg: number;
  /** 신발 사이즈 (mm) — 220~265, 5mm 단위, 기본 240 */
  shoeSize: number;
  body: BodyId;
  /** 선호 색상 톤 (여러 개 선택) */
  colors: ColorToneId[];
  /** 평소 스타일 (여러 개 선택) */
  styles: StylePrefId[];
  /** 나잇대별 코디 가이드 (기본 40s) */
  ageGroup: AgeGroupId;
}

export interface DayPlan {
  /** 코디 캘린더: 일정 제목 */
  title?: string;
  /** 코디 캘린더: 코디 다이어리 메모 */
  memo?: string;
  /** 이날의 분위기 / 주간 에딧 '이날의 특별 일정' (ScheduleOption.id) */
  schedId?: string;
  /** 주간 에딧: 세부 일정 메모 */
  note?: string;
  /** 코디 캘린더에서 고른 추천 코디 */
  pickedImg?: string;
  pickedTitle?: string;
  /** 코디 캘린더: 고른 코디 제안 모드 (closet_only · mix · app_only) */
  pickedMode?: OutfitMode;
  /** 코디 캘린더: 고른 코디의 구성 아이템 ("역할: 이름") */
  pickedItems?: string[];
  /** 코디 캘린더: 고른 코디의 메모 반영 한 줄 이유 */
  pickedReason?: string;
}

export interface ClosetItem {
  id: string;
  source: 'catalog' | 'owned' | 'scrap';
  category: Category;
  name: string;
  image: string;
  hex: string;
  seeded?: boolean;
}

export interface SavedBoard {
  id: string;
  /** SUNDAY EDIT 워터마크가 박힌 JPEG data URL */
  src: string;
  title: string;
  createdAt: string;
}

/** 내 취향 스크랩 — 말로 설명하기 어려운 선호 스타일을 좋아하는 코디 사진으로 보관 (최대 12장) */
export interface InspirationImage {
  id: string;
  /** 리사이즈·압축한 JPEG data URL (최대 변 640px · 품질 0.72) */
  src: string;
  /** 선택형 한 줄 메모 (사진만 올려도 빈 문자열로 저장) */
  note: string;
  /** ISO 저장 시각 */
  createdAt: string;
}

export interface WeatherDay {
  date: string; // YYYY-MM-DD (Asia/Seoul)
  weekday: DayId;
  high: number;
  low: number;
  condition: string;
  glyph: WeatherGlyph;
  precipitationProbability: number | null;
}

export interface WeatherOk {
  ok: true;
  location: { name: string; lat: number; lon: number };
  days: WeatherDay[];
  source: 'open-meteo';
  fetchedAt: string;
}

export interface WeatherError {
  ok: false;
  error: string;
  message: string;
}

export interface GenerateBoardOk {
  ok: true;
  provider: string;
  model: string;
  /** data:image/...;base64,... */
  image: string;
  prompt: string;
  creditCost: number;
  /** 스타일링 룰북(src/data/stylingRules.ts)에서 실제로 적용된 룰 */
  appliedRules?: { id: string; title: string }[];
  stylingSeason?: string;
  /** 요청에 사용된 스타일 무드 */
  styleMood?: StyleMoodId;
  /** 화면 배지용 무드 라벨 (예: '포멀 · 클래식') */
  styleMoodLabel?: string;
  /** 요청에 사용된 연령대 */
  ageGroup?: AgeGroupId;
  /** 화면 배지용 연령대 라벨 (예: '40대') */
  ageGroupLabel?: string;
}

export interface GenerateBoardError {
  ok: false;
  error: string;
  message: string;
  hint?: string;
  exampleBoard?: string;
}

export interface LightboxState {
  src: string;
  title: string;
}
