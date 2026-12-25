import type {
  Category,
  ClosetItem,
  DayId,
  OutfitMode,
  ScheduleOption,
} from './types';
import {
  CALENDAR_CANDIDATES,
  LOOK_MAP,
  getCalendarCandidates,
  getOccasionLook,
} from './looks';

// ─────────────────────────────────────────────────────────────
// 코디 캘린더 — '코디 제안 바로 받기' 3모드 추천 엔진
//   ① closet_only : 내 옷장(owned + 기본 catalog)만으로 아우터·상의·하의·슈즈·가방·주얼리·소품 조합
//   ② mix         : 내 옷장 아이템 1벌을 중심(고정)으로 앱 카탈로그·룩북을 섞은 코디
//   ③ app_only    : 앱 룩북·분위기 + 메모 키워드로 새 풀코디
// 메모/제목에 '캐주얼·안경·편한·병원·수술' 같은 키워드가 있으면 편안한 아이템에 가중치.
// 모두 순수 함수(외부 API 호출 없음) — 같은 날짜·메모·옷장이면 같은 결과.
// ─────────────────────────────────────────────────────────────

export type OutfitTone = 'comfort' | 'formal' | 'evening' | 'point' | 'daily';

export interface OutfitModeMeta {
  id: OutfitMode;
  label: string;
  badge: string;
  hint: string;
  note: string;
}

export const OUTFIT_MODES: OutfitModeMeta[] = [
  {
    id: 'closet_only',
    label: '내 옷장으로만',
    badge: '내 옷장',
    hint: '가진 옷만 조합',
    note: '내 옷장(가진 옷·기본)만으로 어울리는 조합을 맞춰요',
  },
  {
    id: 'mix',
    label: '내 옷장 + 믹스매치',
    badge: '믹스매치',
    hint: '내 옷 1벌 + 앱 추천',
    note: '내 옷 1벌을 중심으로 앱 카탈로그·룩북을 섞어요',
  },
  {
    id: 'app_only',
    label: '앱 코디 제안',
    badge: '앱 제안',
    hint: '룩북에서 새로 제안',
    note: '앱 룩북·분위기에 메모 키워드를 반영한 새 풀코디예요',
  },
];

export const DEFAULT_OUTFIT_MODE: OutfitMode = 'app_only';

export function normalizeOutfitMode(value: unknown): OutfitMode {
  return value === 'closet_only' || value === 'mix' || value === 'app_only'
    ? value
    : DEFAULT_OUTFIT_MODE;
}

export function outfitModeMeta(mode: OutfitMode): OutfitModeMeta {
  return OUTFIT_MODES.find((m) => m.id === mode) || OUTFIT_MODES[OUTFIT_MODES.length - 1];
}

export interface OutfitItemRef {
  /** 'closet' = 내 옷장 아이템(중심), 'catalog' = 앱 기본 카탈로그, 'lookbook' = 앱 룩북 */
  from: 'closet' | 'catalog' | 'lookbook';
  role: string;
  name: string;
  category?: Category;
  image?: string;
}

export interface OutfitSuggestion {
  id: string;
  mode: OutfitMode;
  badge: string;
  title: string;
  /** 메모 반영 한 줄 이유 (예: "안경·캐주얼 메모 반영") */
  reason: string;
  items: OutfitItemRef[];
  /** 룩북 커버 이미지 (app_only) — 없으면 아이템 콜라주로 보여 준다 */
  cover?: string;
  coverKind: 'lookbook' | 'collage';
  /** plans[날짜].pickedImg 에 저장되는 키 (app_only 는 룩 id 'mon' 등) */
  imgKey: string;
  tone: OutfitTone;
  score: number;
}

export interface SuggestionContext {
  dateKey: string;
  title: string;
  memo: string;
  schedId: string;
  customObj: ScheduleOption | null;
  /** 내 취향 스크랩(스타일 프로필 > 좋아하는 코디 사진) 장수 — 향후 AI 코디 제안 프롬프트에서 취향 참고로 읽는다 */
  inspirationCount?: number;
}

// ── 메모·분위기 키워드 → 톤 ──────────────────────────────────

const TONE_WORDS: Record<Exclude<OutfitTone, 'daily'>, string[]> = {
  comfort: [
    '캐주얼',
    '편한',
    '편하게',
    '편안',
    '안경',
    '병원',
    '수술',
    '루즈',
    '데일리',
    '산책',
    '여행',
    '가벼',
    '가볍',
    '운동',
    '공항',
    '주말',
    '브런치',
    '휴식',
    '시술',
    '검진',
    '통원',
    '동네',
  ],
  formal: [
    '회의',
    '미팅',
    '격식',
    '행사',
    '결혼식',
    '발표',
    '면접',
    '중요',
    '정장',
    '비즈니스',
    '상담',
    '계약',
    '출근',
    '법인',
  ],
  evening: ['저녁', '술자리', '모임', '데이트', '파티', '와인', '소개팅', '기념일', '만찬'],
  point: ['화사', '포인트', '밝은', '컬러', '핑크', '레드', '사진', '전시', '화보', '봄', '가을', '생일'],
};

const TONE_LABEL: Record<OutfitTone, string> = {
  comfort: '편안·캐주얼',
  formal: '단정·포멀',
  evening: '고급·저녁모임',
  point: '화사·포인트',
  daily: '기본 일상',
};

const TONE_TITLE: Record<OutfitTone, string> = {
  comfort: '캐주얼',
  formal: '포멀',
  evening: '이브닝',
  point: '포인트',
  daily: '데일리',
};

const ITEM_TONE_WORDS: Record<OutfitTone, string[]> = {
  comfort: [
    '니트',
    '가디건',
    '데님',
    '진',
    '스니커즈',
    '블루종',
    '와이드',
    '플리츠',
    '머플러',
    '숄더백',
    '토트백',
    '무스탕',
    '패딩',
    '롱다운',
    '케이블',
    '앙고라',
    '오프화이트',
    '베이지',
    '카키',
    '세미와이드',
    '뮬',
    '로퍼',
    '캐주얼',
  ],
  formal: [
    '블레이저',
    '슬랙스',
    '코트',
    '터틀넥',
    '힐',
    '펌프스',
    '트위드',
    '실크',
    '블라우스',
    '미디스커트',
    '스카프',
    '슬링백',
    '앵클',
    '테일러드',
  ],
  evening: ['벨벳', '새틴', '실크', '드롭', '미니', '버건디', '레드', '뮬', '힐', '펄', '실버', '블랙'],
  point: ['크림', '아이보리', '버터', '레드', '버건디', '펄', '트위드', '화사', '핑크', '실크', '리본', '레이스'],
  daily: ['니트', '슬랙스', '코트', '블라우스', '토트', '로퍼', '데님', '자켓'],
};

const ITEM_TONE_AVOID: Record<OutfitTone, string[]> = {
  comfort: ['힐', '펌프스', '슬링백', '미디스커트', '블레이저', '테일러드', '벨벳'],
  formal: ['스니커즈', '후드', '맨투맨', '트레이닝', '뮬'],
  evening: ['스니커즈', '후드', '맨투맨', '패딩', '롱다운'],
  point: ['롱다운', '방한'],
  daily: [],
};

function moodToTone(mood?: string): OutfitTone {
  switch (mood) {
    case 'point':
      return 'point';
    case 'formal':
      return 'formal';
    case 'evening':
      return 'evening';
    case 'casual':
      return 'comfort';
    default:
      return 'daily';
  }
}

function scheduleTone(schedId: string, customObj: ScheduleOption | null): OutfitTone {
  if (customObj) return moodToTone(customObj.mood);
  switch (schedId) {
    case 'meeting':
    case 'client':
    case 'formal':
      return 'formal';
    case 'date':
      return 'point';
    case 'drinks':
      return 'evening';
    case 'brunch':
      return 'comfort';
    default:
      return 'daily';
  }
}

export interface ToneResolution {
  tone: OutfitTone;
  baseTone: OutfitTone;
  matched: string[];
  memoDriven: boolean;
}

/** 제목·메모 키워드와 날짜 분위기를 합쳐 이날의 코디 톤을 정한다 */
export function resolveTone(ctx: SuggestionContext): ToneResolution {
  const text = `${ctx.title || ''} ${ctx.memo || ''}`.toLowerCase();
  const baseTone = scheduleTone(ctx.schedId, ctx.customObj);
  const scores: Record<OutfitTone, number> = {
    comfort: 0,
    formal: 0,
    evening: 0,
    point: 0,
    daily: 0,
  };
  const hits: Record<OutfitTone, string[]> = {
    comfort: [],
    formal: [],
    evening: [],
    point: [],
    daily: [],
  };
  (Object.keys(TONE_WORDS) as Exclude<OutfitTone, 'daily'>[]).forEach((tone) => {
    for (const word of TONE_WORDS[tone]) {
      if (text.includes(word)) {
        hits[tone].push(word);
        scores[tone] += 2;
      }
    }
  });
  scores[baseTone] += 1;

  let tone: OutfitTone = baseTone;
  let best = scores[baseTone];
  for (const t of ['comfort', 'formal', 'evening', 'point'] as OutfitTone[]) {
    if (scores[t] > best) {
      best = scores[t];
      tone = t;
    }
  }
  const matched = [...hits[tone]].sort((a, b) => text.indexOf(a) - text.indexOf(b));
  const memoDriven = tone !== baseTone;
  return { tone, baseTone, matched, memoDriven };
}

function reasonLine(res: ToneResolution): string {
  if (res.matched.length > 0) {
    return `${res.matched.slice(0, 3).join('·')} 메모 반영`;
  }
  return `${TONE_LABEL[res.tone]} 분위기 반영`;
}

// ── 점수 계산 유틸 ───────────────────────────────────────────

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function jitter(key: string, seed: number): number {
  return (hashStr(`${key}:${seed}`) % 1000) / 1000;
}

function scoreItem(item: ClosetItem, tone: OutfitTone, seed: number): number {
  const name = (item.name || '').toLowerCase();
  let score = 0;
  for (const w of ITEM_TONE_WORDS[tone]) if (name.includes(w)) score += 2;
  for (const w of ITEM_TONE_AVOID[tone]) if (name.includes(w)) score -= 1.5;
  // 내가 직접 올린 옷을 살짝 우선
  if (item.source === 'owned' && !item.seeded) score += 1.2;
  score += jitter(item.id, seed) * 0.6;
  return score;
}

function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim());
  if (!m) return null;
  const v = parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function rgbHue([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function isNeutral([r, g, b]: [number, number, number]): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (max + min) / 2;
  return max - min < 45 || lum > 205 || lum < 55;
}

/** 두 아이템 색이 잘 어울리는지 (중성색은 잘 받고, 비슷한 색상끼리 보너스) */
function harmonyScore(a?: string, b?: string): number {
  const ra = a ? parseHex(a) : null;
  const rb = b ? parseHex(b) : null;
  if (!ra || !rb) return 0;
  if (isNeutral(ra) || isNeutral(rb)) return 1.1;
  const d = Math.abs(rgbHue(ra) - rgbHue(rb));
  const dist = Math.min(d, 360 - d);
  if (dist <= 45) return 1.0;
  if (dist <= 90) return 0.4;
  return -0.6;
}

/** '오트밀 케이블 니트' → '오트밀 니트' (색 + 품목만 남긴 짧은 이름) */
function compactName(name: string): string {
  const clean = (name || '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return parts.join(' ');
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

function clampTitle(t: string): string {
  return t.length > 22 ? t.slice(0, 22).trim() : t;
}

const CLOSET_SLOTS: Category[] = ['outer', 'top', 'bottom', 'shoes', 'bag', 'jewelry', 'props'];

const CLOSET_ROLE: Record<Category, string> = {
  outer: '아우터',
  top: '상의',
  bottom: '하의',
  shoes: '슈즈',
  bag: '가방',
  jewelry: '주얼리',
  props: '소품',
};

/** 7개 분류 조합의 폭발을 막으려고 분류마다 점수 상위 3개만 후보로 남긴다 */
const MAX_OPTIONS_PER_SLOT = 3;

const TONE_LOOK: Record<OutfitTone, DayId> = {
  comfort: 'sun',
  formal: 'mon',
  evening: 'thu',
  point: 'fri',
  daily: 'wed',
};

function ownedPool(items: ClosetItem[]): ClosetItem[] {
  return items.filter((i) => i.source === 'owned' || i.source === 'catalog');
}

interface ScoredCombo<T> {
  score: number;
  items: T[];
  anchorId?: string;
}

function pickDiverse<T extends { id: string }>(
  cands: ScoredCombo<T>[],
  limit: number,
  sharedPenalty = 2.2
): ScoredCombo<T>[] {
  const remaining = cands.map((c) => ({ ...c, items: [...c.items] }));
  const picked: ScoredCombo<T>[] = [];
  while (picked.length < limit && remaining.length > 0) {
    remaining.sort((a, b) => b.score - a.score);
    const best = remaining.shift() as ScoredCombo<T>;
    picked.push(best);
    for (const r of remaining) {
      let shared = 0;
      for (const it of r.items) {
        if (best.items.some((b) => b.id === it.id)) shared += 1;
      }
      r.score -= shared * sharedPenalty;
    }
  }
  return picked;
}

// ── ① 내 옷장으로만 ─────────────────────────────────────────

export function suggestFromCloset(
  items: ClosetItem[],
  ctx: SuggestionContext,
  limit = 3
): OutfitSuggestion[] {
  const pool = ownedPool(items);
  if (pool.length === 0) return [];

  const toneRes = resolveTone(ctx);
  const tone = toneRes.tone;
  const seed = hashStr(`${ctx.dateKey || 'sunday'}:closet`);

  const slots = CLOSET_SLOTS.map((cat) => ({
    cat,
    list: pool
      .filter((i) => i.category === cat)
      .map((it) => ({ it, s: scoreItem(it, tone, seed) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, MAX_OPTIONS_PER_SLOT)
      .map((x) => x.it),
  })).filter((s) => s.list.length > 0);
  if (slots.length === 0) return [];

  const combos: ScoredCombo<ClosetItem>[] = [];
  const build = (idx: number, cur: ClosetItem[]) => {
    if (idx === slots.length) {
      let score = 0;
      for (const it of cur) score += scoreItem(it, tone, seed);
      for (let i = 0; i < cur.length; i += 1) {
        for (let j = i + 1; j < cur.length; j += 1) {
          score += harmonyScore(cur[i].hex, cur[j].hex) * 0.8;
        }
      }
      combos.push({ score, items: [...cur] });
      return;
    }
    for (const it of slots[idx].list) {
      cur.push(it);
      build(idx + 1, cur);
      cur.pop();
    }
  };
  build(0, []);

  const picked = pickDiverse(combos, limit);
  return picked.map((combo, index) => {
    const ordered = CLOSET_SLOTS.flatMap((cat) => combo.items.filter((i) => i.category === cat));
    const top = ordered.find((i) => i.category === 'top');
    const bottom = ordered.find((i) => i.category === 'bottom');
    const lead = top || ordered.find((i) => i.category === 'outer') || ordered[0];
    const title = clampTitle(
      top && bottom
        ? `${compactName(top.name)} + ${compactName(bottom.name)}`
        : `${compactName(lead.name)} ${TONE_TITLE[tone]}`
    );
    return {
      id: `closet_only-${index}`,
      mode: 'closet_only' as OutfitMode,
      badge: '내 옷장',
      title,
      reason: reasonLine(toneRes),
      items: ordered.map((it) => ({
        from: 'closet' as const,
        role: CLOSET_ROLE[it.category],
        name: it.name,
        category: it.category,
        image: it.image,
      })),
      coverKind: 'collage' as const,
      imgKey: `closet_only-${index}-${ordered.map((i) => i.id).join('_')}`,
      tone,
      score: Math.round(combo.score * 10) / 10,
    };
  });
}

// ── ② 내 옷장 + 믹스매치 ────────────────────────────────────

function lookbookFallback(category: Category, tone: OutfitTone): ClosetItem {
  const lookId = TONE_LOOK[tone];
  const look = LOOK_MAP[lookId];
  let name = '';
  if (look) {
    if (category === 'outer') name = look.pieces.find((p) => p.role === '아우터')?.name || '';
    else if (category === 'top') name = look.pieces.find((p) => p.role === '이너')?.name || '';
    else if (category === 'bottom') name = look.pieces.find((p) => p.role === '하의')?.name || '';
    else if (category === 'shoes') name = look.pieces.find((p) => p.role === '슈즈')?.name || '';
    else name = look.pieces.find((p) => p.role === '포인트')?.name || '';
  }
  return {
    id: `look:${tone}:${category}`,
    source: 'catalog',
    category,
    name: name || `${CLOSET_ROLE[category]} 룩북 제안`,
    image: `/images/${lookId}.jpg`,
    hex: '#C5BEB2',
    seeded: true,
  };
}

function isLookFallback(item: ClosetItem): boolean {
  return item.id.startsWith('look:');
}

export function suggestMix(
  items: ClosetItem[],
  ctx: SuggestionContext,
  limit = 3
): OutfitSuggestion[] {
  const pool = ownedPool(items);
  if (pool.length === 0) return [];

  const toneRes = resolveTone(ctx);
  const tone = toneRes.tone;
  const seed = hashStr(`${ctx.dateKey || 'sunday'}:mix`);
  const catalogPool = items.filter((i) => i.source === 'catalog');

  const catWeight: Record<Category, number> = {
    top: 2.2,
    outer: 1.4,
    bottom: 1.0,
    shoes: 0.9,
    bag: 0.8,
    jewelry: 0.5,
    props: 0.5,
  };
  const anchorRanked = pool
    .map((it) => ({
      it,
      rank:
        scoreItem(it, tone, seed) +
        catWeight[it.category] +
        (it.source === 'owned' && !it.seeded ? 1.5 : 0),
    }))
    .sort((a, b) => b.rank - a.rank)
    .map((x) => x.it);

  // 중심 아이템 3벌: 서로 다른 분류를 우선 고르고, 부족하면 남은 아이템으로 채운다
  const anchors: ClosetItem[] = [];
  const usedCats: Category[] = [];
  for (const a of anchorRanked) {
    if (anchors.length >= limit) break;
    if (!usedCats.includes(a.category)) {
      anchors.push(a);
      usedCats.push(a.category);
    }
  }
  for (const a of anchorRanked) {
    if (anchors.length >= limit) break;
    if (!anchors.some((x) => x.id === a.id)) anchors.push(a);
  }

  interface AnchorCand extends ScoredCombo<ClosetItem> {
    anchor: ClosetItem;
    variant: number;
  }
  const perAnchor: AnchorCand[][] = [];

  for (const anchor of anchors) {
    const needSlots = CLOSET_SLOTS.filter((c) => c !== anchor.category);
    const slotOptions: ClosetItem[][] = needSlots.map((cat) => {
      const ranked = catalogPool
        .filter((i) => i.category === cat)
        .map((it) => ({
          it,
          s: scoreItem(it, tone, seed) + harmonyScore(anchor.hex, it.hex) * 1.2,
        }))
        .sort((a, b) => b.s - a.s)
        .map((x) => x.it);
      const top = ranked.slice(0, 2);
      return top.length > 0 ? top : [lookbookFallback(cat, tone)];
    });

    const combos: AnchorCand[] = [];
    const walk = (idx: number, cur: ClosetItem[]) => {
      if (idx === slotOptions.length) {
        let score = scoreItem(anchor, tone, seed) * 0.5;
        const all = [anchor, ...cur];
        for (const it of cur) {
          score += scoreItem(it, tone, seed) + harmonyScore(anchor.hex, it.hex) * 1.2;
        }
        for (let i = 0; i < all.length; i += 1) {
          for (let j = i + 1; j < all.length; j += 1) {
            score += harmonyScore(all[i].hex, all[j].hex) * 0.5;
          }
        }
        combos.push({ score, items: all, anchorId: anchor.id, anchor, variant: 0 });
        return;
      }
      for (const it of slotOptions[idx]) {
        cur.push(it);
        walk(idx + 1, cur);
        cur.pop();
      }
    };
    walk(0, []);
    combos.sort((a, b) => b.score - a.score);
    combos.forEach((c, i) => {
      c.variant = i;
    });
    perAnchor.push(combos.slice(0, limit));
  }

  // 앵커별 최고안 → 두 번째 안 → 세 번째 안 순으로 모아 다양하게 고른다
  const finalCands: AnchorCand[] = [];
  for (let v = 0; v < limit; v += 1) {
    for (const list of perAnchor) {
      const c = list[v];
      if (c) finalCands.push({ ...c, score: c.score - v * 1.5 });
    }
  }
  // 같은 앵커가 연달아 나오지 않게 앵커 공유 페널티를 크게 준다
  const picked: AnchorCand[] = [];
  const remaining = finalCands.map((c) => ({ ...c }));
  while (picked.length < limit && remaining.length > 0) {
    remaining.sort((a, b) => b.score - a.score);
    const best = remaining.shift() as AnchorCand;
    picked.push(best);
    for (const r of remaining) {
      if (r.anchorId === best.anchorId) r.score -= 4;
    }
  }

  return picked.map((combo, index) => {
    const anchor = combo.anchor;
    const others = combo.items.filter((i) => i.id !== anchor.id);
    const ordered = CLOSET_SLOTS.flatMap((cat) =>
      combo.items.filter((i) => i.category === cat)
    );
    const partner =
      others.find((i) => i.category === 'bottom') ||
      others.find((i) => i.category === 'outer') ||
      others[0];
    const title = clampTitle(
      partner
        ? `${compactName(anchor.name)} + ${compactName(partner.name)}`
        : `${compactName(anchor.name)} 믹스매치`
    );
    return {
      id: `mix-${index}-${anchor.id}`,
      mode: 'mix' as OutfitMode,
      badge: '믹스매치',
      title,
      reason: reasonLine(toneRes),
      items: ordered.map((it) => ({
        from: (it.id === anchor.id ? 'closet' : isLookFallback(it) ? 'lookbook' : 'catalog') as
          | 'closet'
          | 'catalog'
          | 'lookbook',
        role: CLOSET_ROLE[it.category],
        name: it.name,
        category: it.category,
        image: it.image,
      })),
      coverKind: 'collage' as const,
      imgKey: `mix-${anchor.id}-${ordered.map((i) => i.id).join('_')}`,
      tone,
      score: Math.round(combo.score * 10) / 10,
    };
  });
}

// ── ③ 앱 코디 제안 ──────────────────────────────────────────

function mapLookRole(role: string): string {
  if (role === '이너') return '상의';
  if (role === '포인트') return '소품';
  return role;
}

const TONE_CANDIDATE_KEY: Record<OutfitTone, string | null> = {
  comfort: 'brunch',
  formal: 'meeting',
  evening: 'drinks',
  point: 'date',
  daily: null,
};

export function suggestAppOnly(ctx: SuggestionContext, limit = 3): OutfitSuggestion[] {
  const toneRes = resolveTone(ctx);
  const base = getCalendarCandidates(ctx.schedId, ctx.customObj);
  let set = base;
  if (toneRes.memoDriven) {
    const key = TONE_CANDIDATE_KEY[toneRes.tone];
    if (key && CALENDAR_CANDIDATES[key]) set = CALENDAR_CANDIDATES[key];
  }
  const overridden = set !== base;
  const results: OutfitSuggestion[] = [];
  const count = Math.min(limit, set.ids.length);
  for (let i = 0; i < count; i += 1) {
    const dayId = set.ids[i];
    const title = set.titles[i] || '추천 코디';
    const look = overridden
      ? LOOK_MAP[dayId]
      : getOccasionLook(LOOK_MAP[dayId], ctx.schedId, ctx.customObj);
    const items: OutfitItemRef[] = look.pieces.map((p) => ({
      from: 'lookbook' as const,
      role: mapLookRole(p.role),
      name: p.name,
    }));
    results.push({
      id: `app_only-${dayId}-${i}`,
      mode: 'app_only',
      badge: '앱 제안',
      title,
      reason: reasonLine(toneRes),
      items,
      cover: `/images/${dayId}.jpg`,
      coverKind: 'lookbook',
      imgKey: dayId,
      tone: toneRes.tone,
      score: 0,
    });
  }
  return results;
}

/** 모드 하나로 3안 받기 */
export function suggestOutfits(
  mode: OutfitMode,
  items: ClosetItem[],
  ctx: SuggestionContext,
  limit = 3
): OutfitSuggestion[] {
  if (mode === 'closet_only') return suggestFromCloset(items, ctx, limit);
  if (mode === 'mix') return suggestMix(items, ctx, limit);
  return suggestAppOnly(ctx, limit);
}
