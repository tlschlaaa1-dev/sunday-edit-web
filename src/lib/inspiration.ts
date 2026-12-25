// ─────────────────────────────────────────────────────────────
// 내 취향 스크랩 — 좋아하는 코디 사진으로 취향을 기록하는 데이터 유틸
//   · 스타일 프로필 안에서 최대 12장까지 보관 (사진만 올리면 바로 저장)
//   · localStorage 별도 키(sunday-edit:inspiration)에 640px JPEG data URL 로 저장
//   · 향후 AI 코디 제안·보드 프롬프트에서 장수·메모를 읽어 갈 수 있게 요약 함수를 둔다
// ─────────────────────────────────────────────────────────────
import type { InspirationImage } from './types';

export const INSPIRATION_MAX = 12;
export const INSPIRATION_MAX_SIDE = 640;
export const INSPIRATION_JPEG_QUALITY = 0.72;
export const INSPIRATION_NOTE_MAX = 40;

/** 한 줄 메모 정리 — 공백 정돈 · 앞뒤 공백 제거 · 40자 제한 */
export function normalizeInspirationNote(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, INSPIRATION_NOTE_MAX);
}

/** 저장할 수 있는 이미지 data URL 인지 (외부 URL·빈 값은 거른다) */
export function isInspirationDataUrl(raw: unknown): raw is string {
  return typeof raw === 'string' && /^data:image\/[a-z0-9.+-]+;base64,/i.test(raw);
}

/** localStorage 에서 읽은 취향 스크랩 원본을 항상 안전한 목록으로 정규화 (최대 12장) */
export function normalizeInspirationImages(raw: unknown): InspirationImage[] {
  if (!Array.isArray(raw)) return [];
  const out: InspirationImage[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (out.length >= INSPIRATION_MAX) break;
    if (!item || typeof item !== 'object') continue;
    const src = (item as { src?: unknown }).src;
    if (!isInspirationDataUrl(src)) continue;
    const rawId = (item as { id?: unknown }).id;
    const id =
      typeof rawId === 'string' && rawId.trim()
        ? rawId.trim().slice(0, 64)
        : `scrap_${out.length + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const rawCreatedAt = (item as { createdAt?: unknown }).createdAt;
    const createdAt =
      typeof rawCreatedAt === 'string' && rawCreatedAt.trim() ? rawCreatedAt.trim() : '';
    out.push({
      id,
      src,
      note: normalizeInspirationNote((item as { note?: unknown }).note),
      createdAt,
    });
  }
  return out;
}

/** 화면 표시용 카운트 라벨 — 예: "3 / 12" */
export function inspirationCountLabel(count: number): string {
  const safe = Math.max(0, Math.min(INSPIRATION_MAX, Math.floor(Number(count) || 0)));
  return `${safe} / ${INSPIRATION_MAX}`;
}

/** 남은 저장 장수 */
export function inspirationRemaining(count: number): number {
  return Math.max(0, INSPIRATION_MAX - Math.max(0, Math.floor(Number(count) || 0)));
}

/**
 * 향후 AI 코디 제안·보드 프롬프트에 붙일 취향 스크랩 요약 블록.
 * 사진 자체(용량 큰 data URL)는 프롬프트에 넣지 않고, 장수와 사용자가 적은 메모만 텍스트로 정리한다.
 * 저장된 사진이 없으면 빈 문자열을 돌려주므로 프롬프트 조립 쪽에서 그냥 이어 붙이면 된다.
 */
export function buildInspirationPromptBlock(images: unknown): string {
  const list = normalizeInspirationImages(images);
  if (list.length === 0) return '';
  const notes = list
    .map((img, i) => (img.note ? `- photo ${i + 1}: ${img.note}` : ''))
    .filter(Boolean);
  const lines = [
    `STYLE PREFERENCES (inspiration scrap): the user saved ${list.length} inspiration photo${
      list.length > 1 ? 's' : ''
    } of outfits they like.`,
    'Use them as a mood reference for silhouette, palette and styling mood when suggesting outfits.',
  ];
  if (notes.length > 0) {
    lines.push('User notes on the scrap photos:');
    lines.push(...notes);
  }
  return lines.join('\n');
}
