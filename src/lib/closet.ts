import type { ClosetItem, Category } from './types';
import { STORAGE_KEYS, readJSON } from './storage';

/** 내 옷장이 바뀌면(window) 알리는 이벤트 — 코디 캘린더가 옷장 목록을 다시 읽는다 */
export const CLOSET_UPDATED_EVENT = 'sunday-edit:closet-updated';

export const CAT_LABELS: Record<Category, string> = {
  outer: '아우터',
  top: '상의',
  bottom: '하의',
  acc: '슈즈·소품',
};

export const CATEGORY_ORDER: Category[] = ['outer', 'top', 'bottom', 'acc'];

/** 사진 파일 이름에 단서가 있으면 옷 종류를 자동으로 추천 (예: '블루종.jpg' → outer) */
export function guessCategoryFromName(name: string): Category | null {
  const n = (name || '').toLowerCase();
  const checks: [Category, string[]][] = [
    ['outer', ['코트', '자켓', '재킷', '패딩', '블루종', '무스탕', '가디건', 'coat', 'jacket', 'puffer', 'bomber', 'blouson']],
    ['top', ['니트', '블라우스', '셔츠', '티셔츠', '맨투맨', 'knit', 'blouse', 'shirt', 'sweater']],
    ['bottom', ['팬츠', '바지', '스커트', '데님', '슬랙스', '원피스', 'pants', 'skirt', 'denim', 'jeans', 'dress', 'trousers']],
    ['acc', ['가방', '부츠', '신발', '슈즈', '스니커즈', '머플러', '스카프', '백', 'bag', 'boots', 'shoes', 'sneakers', 'scarf', 'loafer']],
  ];
  for (const [cat, words] of checks) {
    if (words.some((w) => n.includes(w))) return cat;
  }
  return null;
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
  { id: 'cat-a1', source: 'catalog', category: 'acc', name: '에스프레소 레더 토트백', image: '/images/catalog/a1.jpg', hex: '#3E2C23', seeded: true },
  { id: 'cat-a2', source: 'catalog', category: 'acc', name: '에스프레소 슬링백 힐', image: '/images/catalog/a2.jpg', hex: '#3E2C23', seeded: true },
  { id: 'cat-a3', source: 'catalog', category: 'acc', name: '버건디 캐시미어 머플러', image: '/images/catalog/a3.jpg', hex: '#7A1E2B', seeded: true },
  { id: 'cat-a4', source: 'catalog', category: 'acc', name: '블랙 첼시 앵클 부츠', image: '/images/catalog/a4.jpg', hex: '#1C1B1A', seeded: true },
  { id: 'seed-fur', source: 'owned', category: 'acc', name: '퍼 벨벳 뮬 코디 (착장 보드)', image: '/images/fur_loafer_board.jpg', hex: '#8B5A2B', seeded: true },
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
  const safeCustom = Array.isArray(custom) ? custom : [];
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
