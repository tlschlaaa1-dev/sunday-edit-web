import type { AccentId, BodyId, Profile, StyleId } from './types';

export interface Option<T extends string> {
  id: T;
  label: string;
  desc?: string;
}

export const BODY_OPTIONS: Option<BodyId>[] = [
  { id: 'petite', label: '아담·슬림', desc: '비율 강조·하이웨이스트' },
  { id: 'hourglass', label: '모래시계', desc: '허리선 살리는 테일러링' },
  { id: 'pear', label: '하체 볼륨', desc: '상체 포인트·세미와이드' },
  { id: 'straight', label: '직선·스트레이트', desc: '깔끔한 H라인·구조적 핏' },
];

export const STYLE_OPTIONS: Option<StyleId>[] = [
  { id: 'luxury', label: '럭셔리·페미닌', desc: '고급스러운 포인트 룩' },
  { id: 'classic', label: '클래식·미니멀', desc: '단정하고 오래 가는 무드' },
  { id: 'chic', label: '시크·모던', desc: '도시적인 실루엣·대비' },
  { id: 'easy', label: '이지·캐주얼', desc: '편안하면서 센스 있는 핏' },
];

export const COLOR_OPTIONS: (Option<AccentId> & { hex: string })[] = [
  { id: 'burgundy', label: '버건디', hex: '#7A1E2B' },
  { id: 'cobalt', label: '코발트 블루', hex: '#204A87' },
  { id: 'emerald', label: '딥 에메랄드', hex: '#1F5D4A' },
  { id: 'mono', label: '모노톤·실버', hex: '#4D4A45' },
];

export const DEFAULT_PROFILE: Profile = {
  height: 163,
  body: 'hourglass',
  style: 'luxury',
  accent: 'burgundy',
  ageGroup: '40s',
};

// 가입 시 무료 체험 크레딧은 src/lib/appConfig.ts 의 FREE_CREDITS (7회) 를 씁니다.
export { FREE_CREDITS } from './appConfig';

export function bodyLabel(id: BodyId): string {
  return BODY_OPTIONS.find((o) => o.id === id)?.label ?? id;
}

export function styleLabel(id: StyleId): string {
  return STYLE_OPTIONS.find((o) => o.id === id)?.label ?? id;
}

export function accentLabel(id: AccentId): string {
  return COLOR_OPTIONS.find((o) => o.id === id)?.label ?? id;
}

export function accentHex(id: AccentId): string {
  return COLOR_OPTIONS.find((o) => o.id === id)?.hex ?? '#7A1E2B';
}

/** AI 프롬프트에 넣을 영어 스타일 설명 */
export const STYLE_PROMPT_HINT: Record<StyleId, string> = {
  luxury: 'quiet-luxury feminine editorial, refined textures (cashmere, tweed, silk), elegant and polished',
  classic: 'classic minimal wardrobe, clean lines, timeless tailored pieces, understated',
  chic: 'modern urban chic, sharp silhouettes, confident contrast, high-fashion editorial',
  easy: 'effortless casual elegance, relaxed but considered fit, soft knits and denim',
};

export const BODY_PROMPT_HINT: Record<BodyId, string> = {
  petite: 'petite slim frame, high-waist proportion, cropped or hip-length outerwear',
  hourglass: 'hourglass frame, belted or gently fitted waist, balanced silhouette',
  pear: 'lower-body volume frame, detail and light colors on top, semi-wide bottoms',
  straight: 'straight H-line frame, structured shoulders, clean straight-cut fit',
};
