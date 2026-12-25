import type { ClosetItem, Category } from './types';
import { STORAGE_KEYS, readJSON } from './storage';

/** 내 옷장이 바뀌면(window) 알리는 이벤트 — 코디 캘린더가 옷장 목록을 다시 읽는다 */
export const CLOSET_UPDATED_EVENT = 'sunday-edit:closet-updated';

/**
 * 옷장 분류 7종 — 예전 '슈즈·소품'(acc) 하나를 슈즈·가방·주얼리·소품으로 나눴다.
 * 순서는 화면의 '올릴 분류' 드롭다운 · 필터 칩과 같다.
 */
export const CATEGORY_ORDER: Category[] = [
  'outer',
  'top',
  'bottom',
  'shoes',
  'bag',
  'jewelry',
  'props',
];

export const CAT_LABELS: Record<Category, string> = {
  outer: '아우터',
  top: '상의',
  bottom: '하의',
  shoes: '슈즈',
  bag: '가방',
  jewelry: '주얼리',
  props: '소품',
};

/** 화면 도움말용 분류 설명 (지금은 소품만) */
export const CAT_HINTS: Partial<Record<Category, string>> = {
  props: '모자·목도리·벨트·선글라스·스카프·양말 등',
};

/** 예전 버전 localStorage 의 '슈즈·소품' 합쳐진 분류 키 */
export const LEGACY_MERGED_CATEGORY = 'acc';

// ── 이름(파일 이름·옷 이름)에서 분류를 추측하는 키워드 ──────────────
// 순서가 중요하다: '슬링백 힐'처럼 슈즈·가방 단서가 겹치면 슈즈가 먼저다.
const CATEGORY_KEYWORDS: [Category, string[]][] = [
  [
    'outer',
    ['코트', '자켓', '재킷', '패딩', '블루종', '무스탕', '가디건', 'coat', 'jacket', 'puffer', 'bomber', 'blouson'],
  ],
  [
    'top',
    ['니트', '블라우스', '셔츠', '티셔츠', '맨투맨', 'knit', 'blouse', 'shirt', 'sweater'],
  ],
  [
    'bottom',
    ['팬츠', '바지', '스커트', '데님', '슬랙스', '원피스', 'pants', 'skirt', 'denim', 'jeans', 'dress', 'trousers'],
  ],
  [
    'shoes',
    [
      '로퍼', '부츠', '스니커즈', '운동화', '구두', '힐', '뮬', '펌프스', '슬링백', '샌들', '웨스턴',
      '첼시', '앵클', '워커', '플랫', '메리제인', '옥스퍼드', '더비', '레인부츠', '신발', '슈즈',
      'boots', 'shoes', 'shoe', 'sneakers', 'sneaker', 'loafers', 'loafer', 'heels', 'pumps', 'sandals', 'slippers',
    ],
  ],
  [
    'bag',
    [
      '가방', '토트', '호보', '클러치', '백팩', '숄더백', '크로스백', '파우치', '버킷백', '미니백', '탑핸들', '백',
      'bag', 'tote', 'hobo', 'clutch', 'backpack', 'crossbody', 'pouch', 'handbag',
    ],
  ],
  [
    'jewelry',
    [
      '목걸이', '귀걸이', '반지', '팔찌', '시계', '이어링', '브로치', '주얼리', '쥬얼리', '진주',
      'necklace', 'earring', 'earrings', 'bracelet', 'watch', 'jewelry', 'jewellery',
    ],
  ],
  [
    'props',
    [
      '모자', '목도리', '머플러', '벨트', '스카프', '선글라스', '양말', '장갑', '버킷햇', '볼캡', '비니',
      'hat', 'scarf', 'muffler', 'belt', 'sunglasses', 'socks', 'gloves', 'beanie',
    ],
  ],
];

/** 이름에 단서가 있으면 옷 분류를 추측 (예: '블루종.jpg' → outer, '토트백' → bag). 없으면 null */
export function guessCategoryFromName(name: string): Category | null {
  const n = (name || '').toLowerCase();
  for (const [cat, words] of CATEGORY_KEYWORDS) {
    if (words.some((w) => n.includes(w))) return cat;
  }
  return null;
}

/**
 * 예전 합쳐진 분류('acc' = 슈즈·소품)를 옷 이름 키워드로 새 4개 분류에 배정한다.
 * 단서가 없으면 잡화 묶음인 '소품'(props)으로 둔다.
 */
export function inferLegacyAccCategory(name: string): Category {
  const n = (name || '').toLowerCase();
  for (const [cat, words] of CATEGORY_KEYWORDS) {
    if (cat === 'outer' || cat === 'top' || cat === 'bottom') continue;
    if (words.some((w) => n.includes(w))) return cat;
  }
  return 'props';
}

/** 알 수 없는 예전 값(합쳐진 분류 포함)을 새 분류로 정규화한다 */
export function normalizeClosetCategory(raw: unknown, name = ''): Category {
  const value = String(raw ?? '').trim().toLowerCase();
  if ((CATEGORY_ORDER as string[]).includes(value)) return value as Category;
  if (value === LEGACY_MERGED_CATEGORY || value === '슈즈·소품' || value === '슈즈소품' || value === 'accessories' || value === 'accessory') {
    return inferLegacyAccCategory(name);
  }
  return guessCategoryFromName(name) ?? 'props';
}

/** localStorage 에 예전 분류('acc')로 저장된 옷도 읽을 때마다 새 분류로 바꿔 보여 준다 */
export function normalizeClosetItem(item: ClosetItem): ClosetItem {
  const category = normalizeClosetCategory((item as { category?: unknown }).category, item.name);
  return category === item.category ? item : { ...item, category };
}

export function normalizeClosetItems(items: unknown): ClosetItem[] {
  if (!Array.isArray(items)) return [];
  return (items as ClosetItem[])
    .filter((i) => i && typeof i === 'object' && 'id' in i)
    .map(normalizeClosetItem);
}

/**
 * 16+ 기본 카탈로그 (고스트 마네킹 단품) + 착장 보드 예시.
 * 시제품에서 이관한 이미지를 public/images/ 아래에서 그대로 쓴다.
 */
export const SEEDED_CLOSET: ClosetItem[] = [
  { id: 'cat-o1', source: 'catalog', category: 'outer', name: '에스프레소 울 블레이저', image: '/images/catalog/o1.jpg', hex: '#3E2C23', seeded: true },
  { id: 'cat-o2', source: 'catalog', category: 'outer', name: '아이보리 트위드 자켓', image: '/images/catalog/o2.jpg', hex: '#EFEAE0', seeded: true },
  { id: 'cat-o3', source: 'catalog', category: 'outer', name: '카멜 캐시미어 롱코트', image: '/images/catalog/o3.jpg', hex: '#B98B5E', seeded: true },
  { id: 'cat-o4', source: 'catalog', category: 'outer', name: '블랙 벨트 숏패딩', image: '/images/catalog/o4.jpg', hex: '#1C1B1A', seeded: true },
  { id: 'cat-t1', source: 'catalog', category: 'top', name: '버터크림 실크 블라우스', image: '/images/catalog/t1.jpg', hex: '#F2E6D0', seeded: true },
  { id: 'cat-t2', source: 'catalog', category: 'top', name: '블랙 캐시미어 터틀넥', image: '/images/catalog/t2.jpg', hex: '#1C1B1A', seeded: true },
  { id: 'cat-t3', source: 'catalog', category: 'top', name: '오트밀 케이블 니트', image: '/images/catalog/t3.jpg', hex: '#D6CBB8', seeded: true },
  { id: 'cat-t4', source: 'catalog', category: 'top', name: '아이보리 리본 실크 블라우스', image: '/images/catalog/t4.jpg', hex: '#FAF6EE', seeded: true },
  { id: 'cat-b1', source: 'catalog', category: 'bottom', name: '아이보리 와이드 울 슬랙스', image: '/images/catalog/b1.jpg', hex: '#EFEAE0', seeded: true },
  { id: 'cat-b2', source: 'catalog', category: 'bottom', name: '차콜 플리츠 와이드 슬랙스', image: '/images/catalog/b2.jpg', hex: '#383635', seeded: true },
  { id: 'cat-b3', source: 'catalog', category: 'bottom', name: '다크 인디고 와이드 데님', image: '/images/catalog/b3.jpg', hex: '#28364A', seeded: true },
  { id: 'cat-b4', source: 'catalog', category: 'bottom', name: '에스프레소 플리츠 미디스커트', image: '/images/catalog/b4.jpg', hex: '#4A3327', seeded: true },
  { id: 'cat-a1', source: 'catalog', category: 'bag', name: '에스프레소 레더 토트백', image: '/images/catalog/a1.jpg', hex: '#3E2C23', seeded: true },
  { id: 'cat-a2', source: 'catalog', category: 'shoes', name: '에스프레소 슬링백 힐', image: '/images/catalog/a2.jpg', hex: '#3E2C23', seeded: true },
  { id: 'cat-a3', source: 'catalog', category: 'props', name: '버건디 캐시미어 머플러', image: '/images/catalog/a3.jpg', hex: '#7A1E2B', seeded: true },
  { id: 'cat-a4', source: 'catalog', category: 'shoes', name: '블랙 첼시 앵클 부츠', image: '/images/catalog/a4.jpg', hex: '#1C1B1A', seeded: true },
  { id: 'seed-fur', source: 'owned', category: 'shoes', name: '퍼 벨벳 뮬 코디 (착장 보드)', image: '/images/fur_loafer_board.jpg', hex: '#8B5A2B', seeded: true },
  { id: 'seed-olive', source: 'owned', category: 'outer', name: '카키 위빙 블루종 (착장 보드)', image: '/images/olive_bomber_board.jpg', hex: '#555B40', seeded: true },
  { id: 'seed-scrap-1', source: 'scrap', category: 'outer', name: '에스프레소 테일러드 코디', image: '/images/mon.jpg', hex: '#3E2C23', seeded: true },
  { id: 'seed-scrap-2', source: 'scrap', category: 'top', name: '트위드·데님 데이트 코디', image: '/images/fri.jpg', hex: '#EFEAE0', seeded: true },
];

/**
 * localStorage 에 저장된 내 옷장(기본 카탈로그 + 내가 올린 옷, 삭제한 기본 아이템 제외)을 읽는다.
 * 서버(SSR)에서는 기본 시드 목록만 돌려준다.
 */
export function readClosetState(): ClosetItem[] {
  const custom = readJSON<ClosetItem[]>(STORAGE_KEYS.closetCustom, []);
  const deleted = readJSON<string[]>(STORAGE_KEYS.closetDeleted, []);
  const safeCustom = normalizeClosetItems(custom);
  const safeDeleted = Array.isArray(deleted) ? deleted : [];
  return [
    ...SEEDED_CLOSET.filter((i) => !safeDeleted.includes(i.id)),
    ...safeCustom,
  ];
}

/** '내 옷장' 탭에 보이는 옷 (owned + 기본 catalog, 스크랩 제외) */
export function ownedClosetItems(all: ClosetItem[]): ClosetItem[] {
  return all.filter((i) => i.source === 'owned' || i.source === 'catalog');
}
