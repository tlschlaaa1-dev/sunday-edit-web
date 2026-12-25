// ═════════════════════════════════════════════════════════════
// SUNDAY EDIT — 스타일링 룰북 / 레퍼런스 DB  (v0.1 · 2026-12 씨앗 데이터)
//
// 목표: 2027년 1~2월 동안 "정교한 코디 공식"을 이 파일에 계속 쌓아
//       3월 Google Play 정식 출시 때 앱의 핵심 경쟁력(우리만의 스타일링 DB)으로 만든다.
//
// 사용 방법:
//   - 새 룰은 STYLING_RULES 배열에 객체 하나만 추가하면 됩니다.
//   - POST /api/generate-board 가 이 파일을 자동으로 읽어,
//     업로드된 옷 카테고리·일정·계절·포인트 컬러에 맞는 룰을 골라
//     AI 이미지 생성 프롬프트에 "STYLING RULEBOOK" 블록으로 넣습니다.
//   - 앱 화면(내 옷장 탭 결과 카드)에는 실제 적용된 룰 제목이 표시됩니다.
//
// 필드 설명:
//   id             : 고유 ID (예: 'R01') — 결과 화면·로그에서 추적용
//   title          : 사람이 읽는 공식 제목 (한국어)
//   formula        : 한 줄 공식 (예: "블루종 + 와이드 아이보리 팬츠 → 아이보리 웨스턴 부츠")
//   logic          : 왜 예쁜지 (스타일링 원리, 짧은 메모)
//   heroCategories : 이 룰이 제안하는 주인공 옷 종류 ['outer'|'top'|'bottom'|'shoes'|'bag'|'jewelry'|'props']
//   keywords       : 업로드 사진 이름/메모에서 찾을 단서 (예: '블루종', 'bomber')
//   occasions      : 어울리는 일정 id (빈 배열 = 모든 일정) — daily/meeting/client/date/drinks/formal/brunch
//   seasons        : ['spring'|'summer'|'autumn'|'winter'|'all']
//   palette        : 추천 컬러 조합 (이름·HEX)
//   promptHint     : AI 프롬프트에 들어가는 영어 지시문 (구체적으로!)
//   priority       : 1(가장 중요) ~ 5
// ═════════════════════════════════════════════════════════════

import type { AgeGroupId, StyleMoodId } from '@/lib/types';

export type StylingCategory = 'outer' | 'top' | 'bottom' | 'shoes' | 'bag' | 'jewelry' | 'props';
/** 예전 버전 클라이언트 호환용 — 슈즈·소품이 합쳐진 분류 */
export const LEGACY_MERGED_STYLING_CATEGORY = 'acc';
const ACCESSORY_STYLING_CATEGORIES: StylingCategory[] = ['shoes', 'bag', 'jewelry', 'props'];
export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'all';
export type { AgeGroupId, StyleMoodId };

export interface StylingRule {
  id: string;
  title: string;
  formula: string;
  logic: string;
  heroCategories: StylingCategory[];
  keywords: string[];
  occasions: string[];
  seasons: Season[];
  palette?: { name: string; hex: string }[];
  promptHint: string;
  priority: number;
  /** 이 룰이 속한 3무드 (무드 프리셋 룰에만 지정) */
  mood?: StyleMoodId;
  /** 이 룰이 속한 연령대 (연령대 룰에만 지정) */
  ageGroup?: AgeGroupId;
}

// ─────────────────────────────────────────────────────────────
// 0) 원아이템 3무드 프리셋 — 같은 옷 한 장으로도 분위기를 바꾼다
//    formal : 포멀 · 클래식   (격식 있는 정장 느낌)
//    semi_casual : 세미 캐주얼  (꾸민 듯 안 꾸민 듯)
//    casual : 캐주얼          (편하고 자연스러운 느낌)
//    ※ 사용자 예시: 블루종 하나로도 정장 스커트+구두 / 와이드 팬츠+부츠 /
//      트레이닝복+스니커즈 — 하의·슈즈·가방 가이드를 무드마다 정해 둔다.
// ─────────────────────────────────────────────────────────────
export interface StyleMoodPreset {
  id: StyleMoodId;
  /** 칩·배지에 보이는 이름 */
  label: string;
  /** 짧은 분위기 설명 */
  summary: string;
  /** 블루종 예시 한 줄 (화면 설명용) */
  blousonExample: string;
  /** 하의 가이드 */
  bottom: string;
  /** 슈즈 가이드 */
  shoes: string;
  /** 가방 가이드 */
  bag: string;
  /** 이 무드가 어울리는 일정 id */
  occasions: string[];
  /** AI 프롬프트용 영어 지시문 */
  promptHint: string;
  /** 무드 전용 룰북 룰 id */
  ruleId: string;
}

export const DEFAULT_STYLE_MOOD: StyleMoodId = 'semi_casual';

export const STYLE_MOODS: StyleMoodPreset[] = [
  {
    id: 'formal',
    label: '포멀 · 클래식',
    summary: '격식 있는 정장 느낌',
    blousonExample: '블루종 → 정장 스커트 + 구두',
    bottom: '정장 스커트(테일러드 미디·펜슬) 또는 센터프레스 정장 슬랙스',
    shoes: '포인티드·스퀘어 토 가죽 구두(펌프스)',
    bag: '각 잡힌 탑핸들 레더 백, 구두와 같은 톤',
    occasions: ['formal', 'meeting', 'client'],
    promptHint:
      'FORMAL CLASSIC mood: partner the hero piece with a tailored suit skirt (structured pencil or midi) or centre-press tailored slacks, pointed or square-toe leather pumps, and a structured top-handle leather bag in the same dark tone; keep the silhouette sharp and professional, jewellery minimal, no casual denim or sneakers.',
    ruleId: 'R15',
  },
  {
    id: 'semi_casual',
    label: '세미 캐주얼',
    summary: '꾸민 듯 안 꾸민 듯한 균형',
    blousonExample: '블루종 → 와이드 팬츠 + 웨스턴/앵클 부츠',
    bottom: '하이웨이스트 와이드 팬츠(슬랙스·데님)',
    shoes: '웨스턴 부츠 또는 앵클 부츠',
    bag: '부츠와 같은 톤의 숄더백·슬링백',
    occasions: ['daily', 'date', 'brunch', 'client'],
    promptHint:
      'SEMI CASUAL mood: partner the hero piece with high-waist wide-leg trousers (tailored slacks or clean denim), western or ankle boots in a tone matching the bag, and a fine knit tucked at the waist; balanced and polished but relaxed, between formal and sporty.',
    ruleId: 'R16',
  },
  {
    id: 'casual',
    label: '캐주얼',
    summary: '편안하고 자연스러운 데일리',
    blousonExample: '블루종 → 트레이닝/조거 팬츠 + 스니커즈',
    bottom: '트레이닝 팬츠·조거 팬츠 또는 릴랙스 데님',
    shoes: '깔끔한 레더 스니커즈',
    bag: '가방 컬러를 스니커즈 톤과 매칭',
    occasions: ['daily', 'brunch'],
    promptHint:
      'CASUAL mood: partner the hero piece with jogger or track trousers (or relaxed straight denim), clean leather sneakers, and match the bag color to the sneakers tone (cream bag with cream sneakers, black with black); keep it sporty-luxury and neat, never sloppy.',
    ruleId: 'R17',
  },
];

export const STYLE_MOOD_MAP: Record<StyleMoodId, StyleMoodPreset> = {
  formal: STYLE_MOODS[0],
  semi_casual: STYLE_MOODS[1],
  casual: STYLE_MOODS[2],
};

/** 어떤 값이 와도 3무드 중 하나로 정규화 (기본값 semi_casual) */
export function normalizeStyleMood(raw: unknown): StyleMoodId {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]/g, '_');
  if (value === 'formal' || value === 'semi_casual' || value === 'casual') return value;
  if (value === 'semi' || value === 'semicasual') return 'semi_casual';
  return DEFAULT_STYLE_MOOD;
}

export function styleMoodPreset(id: unknown): StyleMoodPreset {
  return STYLE_MOOD_MAP[normalizeStyleMood(id)];
}

export function styleMoodLabel(id: unknown): string {
  return styleMoodPreset(id).label;
}

// ─────────────────────────────────────────────────────────────
// 0-b) 연령대별 코디 가이드 (AGE GROUPS) — 나잇대마다 실루엣·기장·소재·포인트가 다르다
//    20s  : 크롭·트렌디 실루엣, 과감한 컬러/스니커즈 포인트
//    30s  : 단정한 오피스·꾸안꾸 믹스, 미니멀한 소재감
//    40s  : 체형 보완 하이웨이스트, 고급 원단, 포인트 컬러 1~2개 (최은경·기은세 무드)
//    50s+ : 품격 있는 여유 핏, 얼굴을 환하게 하는 톤, 편안하고 우아한 슈즈
// ─────────────────────────────────────────────────────────────
export interface AgeGroupPreset {
  id: AgeGroupId;
  /** 칩·배지에 보이는 이름 */
  label: string;
  /** 칩 아래 한 줄 설명 */
  summary: string;
  /** 실루엣 가이드 */
  silhouette: string;
  /** 기장 가이드 */
  length: string;
  /** 소재·원단 가이드 */
  fabric: string;
  /** 슈즈 가이드 */
  shoes: string;
  /** 포인트(컬러·액세서리) 가이드 */
  point: string;
  /** AI 프롬프트용 영어 지시문 */
  promptHint: string;
  /** 연령대 전용 룰북 룰 id */
  ruleId: string;
}

export const DEFAULT_AGE_GROUP: AgeGroupId = '40s';

export const AGE_GROUPS: AgeGroupPreset[] = [
  {
    id: '20s',
    label: '20대',
    summary: '크롭·트렌디 실루엣, 과감한 컬러와 스니커즈 포인트',
    silhouette: '크롭 니트·숏자켓으로 허리선을 높인 경쾌한 실루엣, 크롭 상의와 와이드 팬츠·미니스커트의 대비되는 비율',
    length: '크롭 또는 짧은 상의 + 하이웨이스트 하의, 발목이 보이는 기장',
    fabric: '데님·코튼·니트·레더 등 캐주얼 소재와 과감한 컬러 블록',
    shoes: '스니커즈, 앵클부츠, 메리제인 등 가벼운 신발',
    point: '컬러 한두 가지를 과감하게, 미니백·볼캡·레이어드 액세서리',
    promptHint:
      'AGE 20s — youthful, fashion-forward styling: cropped or boxy tops with high-waist wide trousers or a mini skirt, fresh bold color blocking or a statement sneaker/ankle boot, playful layered accessories (mini bag, cap, chunky hoops); proportions look trendy and energetic, never overly formal.',
    ruleId: 'R18',
  },
  {
    id: '30s',
    label: '30대',
    summary: '단정한 오피스·꾸안꾸 믹스, 미니멀한 소재감',
    silhouette: '테일러드 블레이저·트렌치로 라인을 잡은 단정한 실루엣, 스트레이트 슬랙스·미디 스커트',
    length: '힙을 덮는 자켓 + 발목까지 떨어지는 스트레이트 또는 미디 기장',
    fabric: '울·캐시미어·코튼 트윌 등 미니멀한 소재감',
    shoes: '로퍼, 앵클부츠, 낮은 스틸레토 펌프스',
    point: '무채색 베이스에 작은 골드 주얼리, 스퀘어 토트백',
    promptHint:
      'AGE 30s — polished office-to-everyday "kku-an-kku" mix: tailored blazer or trench over a fine minimal knit, straight ankle-length slacks or a clean midi skirt, leather loafers, ankle boots or low pumps, restrained neutral palette with refined fabric texture, small gold jewellery and a structured tote.',
    ruleId: 'R19',
  },
  {
    id: '40s',
    label: '40대',
    summary: '체형 보완 하이웨이스트, 고급 원단, 포인트 컬러 1~2개 (최은경·기은세 무드)',
    silhouette: '체형을 자연스럽게 보완하는 하이웨이스트, 허리선이 살아 있는 테일러드 실루엣',
    length: '무릎 아래 또는 종아리 중간의 우아한 기장, 아우터는 힙~무릎',
    fabric: '캐시미어·실크·트위드·양가죽·울 등 고급 원단',
    shoes: '포인티드 펌프스, 앵클부츠, 스퀘어 토 로퍼',
    point: '무채색 베이스에 포인트 컬러 1~2개(스카프·가방·이어링), 정돈된 디테일',
    promptHint:
      'AGE 40s — elegant editorial styling like Choi Eun-kyung / Ki Eun-se: high-waist cuts that flatter and smooth the figure, knee-length or mid-calf graceful lengths, premium fabrics (cashmere, silk, tweed, soft leather, wool), a neutral base with one or two refined point colors on a scarf, bag or earrings, pointed pumps or ankle boots and a structured top-handle bag; polished and timeless.',
    ruleId: 'R20',
  },
  {
    id: '50s+',
    label: '50대+',
    summary: '품격 있는 여유 핏, 얼굴을 환하게 하는 톤, 편안하고 우아한 슈즈',
    silhouette: '몸을 조이지 않는 여유 핏과 자연스럽게 떨어지는 우아한 드레이프',
    length: '밑단이 깔끔하게 떨어지는 무릎 아래 미디·롱 기장, 허리 부담 없는 밴딩·벨티드',
    fabric: '모·캐시미어·린넨·실크 등 질감이 좋고 편안한 원단',
    shoes: '낮은 굽 로퍼, 편한 펌프스·뮬, 깔끔한 스니커즈',
    point: '얼굴 가까이에 아이보리·크림·파스텔 등 환한 톤, 진주·골드 이어링으로 얼굴을 밝게',
    promptHint:
      'AGE 50s+ — dignified, relaxed elegance: an easy fit with graceful drape, light brightening tones near the face (ivory, cream, soft pastel, camel) for a luminous complexion, quality comfortable fabrics (wool, cashmere, linen, silk), comfortable yet elegant low-heel loafers, pumps or clean sneakers, pearl or gold earrings, minimal accessories; refined and never stiff.',
    ruleId: 'R21',
  },
];

export const AGE_GROUP_MAP: Record<AgeGroupId, AgeGroupPreset> = {
  '20s': AGE_GROUPS[0],
  '30s': AGE_GROUPS[1],
  '40s': AGE_GROUPS[2],
  '50s+': AGE_GROUPS[3],
};

/** 어떤 값이 와도 4연령대 중 하나로 정규화 (기본값 40s) */
export function normalizeAgeGroup(raw: unknown): AgeGroupId {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, '');
  if (value === '20' || value === '20s' || value === '20대') return '20s';
  if (value === '30' || value === '30s' || value === '30대') return '30s';
  if (value === '40' || value === '40s' || value === '40대') return '40s';
  if (value === '50' || value === '50+' || value === '50s' || value === '50s+' || value === '50대' || value === '50대+') {
    return '50s+';
  }
  return DEFAULT_AGE_GROUP;
}

export function ageGroupPreset(id: unknown): AgeGroupPreset {
  return AGE_GROUP_MAP[normalizeAgeGroup(id)];
}

export function ageGroupLabel(id: unknown): string {
  return ageGroupPreset(id).label;
}

// ─────────────────────────────────────────────────────────────
// 1) 코디 공식 룰 (STYLING RULES)
//    ※ 아래 R01·R02 는 사용자가 직접 예로 든 공식입니다.
// ─────────────────────────────────────────────────────────────
export const STYLING_RULES: StylingRule[] = [
  {
    id: 'R01',
    title: '블루종 × 와이드 아이보리 팬츠 → 아이보리 웨스턴/앵클 부츠',
    formula: '블루종 + 와이드 아이보리 팬츠 → 아이보리 웨스턴 부츠(또는 앵클 부츠)',
    logic: '상체는 짧고 구조적인 블루종, 하체는 길게 떨어지는 와이드 팬츠로 비율을 살리고, 밝은 아이보리 부츠를 이어 신어 다리를 길게 보이게 한다. 부츠 컬러가 바지와 톤온온이라 시선이 끊기지 않는다.',
    heroCategories: ['outer', 'top'],
    keywords: ['블루종', 'blouson', 'bomber', '봄버', '카키 자켓', '숏자켓'],
    occasions: ['daily', 'brunch', 'date', 'client'],
    seasons: ['spring', 'autumn', 'winter'],
    palette: [
      { name: '카키 브라운', hex: '#6F6452' },
      { name: '아이보리', hex: '#F2ECE0' },
      { name: '에스프레소', hex: '#3E2C23' },
    ],
    promptHint:
      'Pair the hero blouson/bomber jacket with wide-leg ivory trousers and ivory western-style ankle boots (same light tone as the trousers to elongate the legs); tuck a slim cream knit into high waist, keep the jacket hip-length and structured.',
    priority: 1,
  },
  {
    id: 'R02',
    title: '스니커즈 데일리 → 가방 컬러를 스니커즈 톤과 매칭',
    formula: '스니커즈 착용 시 → 가방 컬러를 스니커즈(또는 아우터) 톤과 맞춘다',
    logic: '편한 스니커즈를 신을 때 가방 색을 스니커즈와 같은 톤(화이트·베이지·블랙)으로 맞추면 캐주얼한 신발이 코디의 중심에서 자연스럽게 정리돼 통일감이 생긴다.',
    heroCategories: ['shoes', 'bag', 'top', 'outer'],
    keywords: ['스니커즈', 'sneakers', '운동화', '데일리', '니트', '가디건'],
    occasions: ['daily', 'brunch', 'date'],
    seasons: ['all'],
    palette: [
      { name: '오프화이트', hex: '#F5F2EB' },
      { name: '베이지', hex: '#D8C7B0' },
      { name: '토프', hex: '#8B8075' },
    ],
    promptHint:
      'When styling with leather sneakers, match the handbag color to the sneakers tone (cream bag with cream sneakers, black bag with black sneakers) or to the outerwear tone; keep the rest of the palette soft and tonal so the casual shoes look intentional.',
    priority: 1,
  },
  {
    id: 'R03',
    title: '롱코트 × 터틀넥 → 벨트는 허리 위, 가방·부츠는 한 톤',
    formula: '카멜/네이비 롱코트 + 캐시미어 터틀넥 + 와이드 슬랙스 → 앵클부츠',
    logic: '코트 버튼을 다 채우지 않고 벨트만 허리 살짝 위에서 묶으면 시선이 위로 올라가 비율이 길어 보인다. 가방과 부츠를 같은 어두운 톤으로 맞추면 안정된 기품이 난다.',
    heroCategories: ['outer'],
    keywords: ['롱코트', '코트', 'coat', '핸드메이드', '터틀넥'],
    occasions: ['meeting', 'client', 'formal', 'daily'],
    seasons: ['autumn', 'winter'],
    palette: [
      { name: '카멜', hex: '#B98B5E' },
      { name: '차콜', hex: '#383635' },
      { name: '아이보리', hex: '#F2ECE1' },
    ],
    promptHint:
      'With a long tailored coat, add a fine cashmere turtleneck, wide tailored trousers and square-toe ankle boots; belt the coat slightly above the natural waist, leave the top button open; keep bag and boots in the same dark tone.',
    priority: 2,
  },
  {
    id: 'R04',
    title: '숏패딩·무스탕 = 볼륨 아우터 → 하의는 슬림·스트레이트로',
    formula: '볼륨 숏패딩/무스탕 + 슬림·테이퍼드 팬츠 → 첼시 부츠',
    logic: '상체에 볼륨이 가는 날은 하의 핏을 떨어뜨리지 않고 발목으로 좁혀야 부해 보이지 않는다. 액세서리는 얇은 캐시미어로 가볍게.',
    heroCategories: ['outer'],
    keywords: ['패딩', '무스탕', 'puffer', 'padding', '숏패딩', '시어링'],
    occasions: ['daily', 'brunch', 'drinks', 'date'],
    seasons: ['winter'],
    palette: [
      { name: '블랙', hex: '#191918' },
      { name: '아이보리', hex: '#F4EFE6' },
      { name: '토프', hex: '#8D8278' },
    ],
    promptHint:
      'With a voluminous short puffer or shearling jacket, choose slim tapered trousers or straight ankle-length pants and slim ankle/chelsea boots; avoid wide bottoms; add a thin cashmere scarf and small drop earrings to keep the look light.',
    priority: 2,
  },
  {
    id: 'R05',
    title: '트위드 자켓 × 데님 → 화이트·블랙으로 캐주얼 다운',
    formula: '크림/아이보리 트위드 자켓 + 생지 스트레이트 데님 + 앵클부츠',
    logic: '격식 있는 트위드에 데님을 매치하면 꾸민 듯 안 꾸민 듯한 균형이 생긴다. 이너는 블랙 모크넥으로 꼬리를 잡고, 머플러·가방에 포인트 컬러를 둔다.',
    heroCategories: ['outer', 'top'],
    keywords: ['트위드', 'tweed', '부클', '자켓', '하프코트'],
    occasions: ['date', 'daily', 'client', 'brunch'],
    seasons: ['autumn', 'winter', 'spring'],
    palette: [
      { name: '크림', hex: '#EFEAE0' },
      { name: '인디고', hex: '#2E4360' },
      { name: '딥레드', hex: '#8B1F2B' },
    ],
    promptHint:
      'Pair a cream tweed/bouclé jacket with straight raw-indigo denim and black ankle boots or slingbacks; use a black slim mock-neck knit under the jacket; add one small deep-red or burgundy point on a scarf or bag.',
    priority: 2,
  },
  {
    id: 'R06',
    title: '무채색 베이스 + 포인트 컬러는 한 군데만',
    formula: '카멜·차콜·아이보리 베이스 → 포인트 컬러 1개(가방·머플러·이어링 중 택 1)',
    logic: '고급스러운 룩의 핵심은 절제. 베이스는 무채색·뉴트럴로 깔고 포인트 컬러는 면적이 작은 소품 한 곳에만 쓴다.',
    heroCategories: ['outer', 'top', 'bottom', 'shoes', 'bag', 'jewelry', 'props'],
    keywords: [],
    occasions: [],
    seasons: ['all'],
    palette: [
      { name: '뉴트럴', hex: '#C9BFB1' },
      { name: '버건디', hex: '#7A1E2B' },
      { name: '딥 에메랄드', hex: '#1F5D4A' },
    ],
    promptHint:
      'Build a neutral base (camel, charcoal, ivory, taupe) and use the signature accent color on exactly ONE small-area item — a scarf, a mini bag, an earring or the inner top; never spread the accent across two or more pieces.',
    priority: 2,
  },
  {
    id: 'R07',
    title: '와이드 팬츠 = 하이웨이스트 + 크롭/짧은 상의, 신발은 발목 기장',
    formula: '하이웨이스트 와이드 팬츠 + 크롭 니트/숏자켓 → 발목이 떨어지는 부츠',
    logic: '와이드 팬츠는 허리선을 높게 잡고 상의를 짧게 해 주어야 다리가 길어 보인다. 바지 밑단이 구두를 덮지 않게 발목이 딱 떨어지는 부츠를 고른다.',
    heroCategories: ['bottom'],
    keywords: ['와이드', 'wide', '슬랙스', '팬츠', 'wide-leg'],
    occasions: ['daily', 'meeting', 'client', 'date'],
    seasons: ['all'],
    promptHint:
      'With wide-leg trousers, keep the top short or tucked at a high waist (cropped knit or hip-length jacket) and choose ankle-length boots so the hem does not swallow the shoes; keep a clean vertical line in one tonal family.',
    priority: 3,
  },
  {
    id: 'R08',
    title: '미디 스커트 × 니트 → 롱부츠로 겨울 실루엣 완성',
    formula: '미디 스커트 + 터틀넥 니트 → 롱부츠(또는 니삭스+로퍼)',
    logic: '종아리 중간까지 오는 미디 스커트와 롱부츠가 만나면 다리 선이 길게 이어져 우아하다. 상의는 목을 덮는 터틀넥으로 차분하게.',
    heroCategories: ['bottom', 'top'],
    keywords: ['스커트', 'skirt', '미디', '원피스', 'dress'],
    occasions: ['date', 'daily', 'formal', 'meeting'],
    seasons: ['autumn', 'winter', 'spring'],
    promptHint:
      'Style a midi skirt or dress with a fine turtleneck knit and tall boots (or loafers with socks); keep the skirt hem below mid-calf and let the boots continue the line in the same dark tone.',
    priority: 3,
  },
  {
    id: 'R09',
    title: '비 오는 날 = 발수 숏패딩 + 발목이 떨어지는 핏 + 방수 부츠',
    formula: '비 예보 → 발수 아우터 + 테이퍼드 팬츠 + 방수 첼시 부츠',
    logic: '긴 와이드 팬츠는 밑단이 젖어 지저분해진다. 발목이 딱 떨어지는 핏에 방수 부츠를 신어 깔끔함을 유지한다.',
    heroCategories: ['outer', 'shoes'],
    keywords: ['패딩', '방수', '비', '부츠', '비옷'],
    occasions: ['daily', 'meeting', 'client', 'drinks'],
    seasons: ['all'],
    promptHint:
      'For rainy weather choose water-repellent outerwear, ankle-length tapered or straight trousers that stop at the ankle, and water-resistant chelsea or square ankle boots; avoid long wide hems that drag on the floor.',
    priority: 3,
  },
  {
    id: 'R10',
    title: '중요한 회의 = 액세서리 2개 이내 + 각 잡힌 탑핸들 백',
    formula: '테일러드 코트/블레이저 + 하이넥 블라우스 + 센터프레스 슬랙스',
    logic: '중요한 자리일수록 액세서리는 시계·귀걸이 두 가지 안쪽으로 줄이고, 각이 잡힌 탑핸들 레더 백을 들면 중심이 잡혀 신뢰감 있는 인상을 만든다.',
    heroCategories: ['outer', 'top'],
    keywords: ['블레이저', '자켓', '코트', '블라우스', '셔츠'],
    occasions: ['meeting', 'client'],
    seasons: ['all'],
    palette: [
      { name: '딥차콜', hex: '#2A2927' },
      { name: '아이보리', hex: '#F3EFE7' },
      { name: '골드', hex: '#B99752' },
    ],
    promptHint:
      'For an important meeting choose a structured tailored coat or blazer, an ivory high-neck silk blouse, high-waist centre-press trousers and pointed pumps or square ankle boots; limit accessories to a watch and one pair of earrings, and carry a structured top-handle leather bag.',
    priority: 2,
  },
  {
    id: 'R11',
    title: '가방·슈즈 톤 매칭의 기본 — 같은 톤이 가장 안정적',
    formula: '가방과 부츠(슈즈) 컬러를 같은 톤으로 맞춘다',
    logic: '가장 흔하게 쓰이지만 가장 강력한 공식. 슈즈와 가방이 같은 톤이면 어느 코디든 정돈돼 보인다. 예외는 R02(스니커즈 = 가방 톤 매칭).',
    heroCategories: ['shoes', 'bag'],
    keywords: ['가방', '백', '토트', '숄더백', '부츠', '슈즈'],
    occasions: [],
    seasons: ['all'],
    promptHint:
      'Match the handbag tone to the shoes/boots (same brown family with brown boots, black with black) so the accessories read as one intentional set.',
    priority: 3,
  },
  {
    id: 'R12',
    title: '저녁 모임 = 어두운 톤 + 광택 포인트(이어링·클러치)',
    formula: '블랙/버건디 니트 + 다크 데님 → 드롭 이어링 & 미니 클러치',
    logic: '조명 아래서 살아나는 룩은 어두운 베이스에 광택 있는 액세서리 한두 가지를 더한다. 밝은 화이트 이너는 피하고 목선·귀걸이에 포인트를 둔다.',
    heroCategories: ['outer', 'top', 'jewelry', 'bag'],
    keywords: ['니트', '블라우스', '레이스', '숏자켓', '클러치'],
    occasions: ['drinks', 'formal'],
    seasons: ['all'],
    palette: [
      { name: '버건디', hex: '#7A1E2B' },
      { name: '블랙', hex: '#1C1B1A' },
      { name: '펄 실버', hex: '#C8C6C2' },
    ],
    promptHint:
      'For an evening gathering use a dark base (black or burgundy knit, dark indigo denim), slim ankle boots and glossy small accessories — drop earrings, a pearl or chain detail and a mini clutch; avoid bright white inners.',
    priority: 3,
  },
  {
    id: 'R13',
    title: '격식·행사 = 얼굴 가까이에 반사광 소재(새틴·진주)',
    formula: '벨티드 울 코트 + 새틴/실크 원피스 → 진주 이어링 & 체인 클러치',
    logic: '사진에 가장 잘 나오는 조합은 얼굴 가까운 곳에 진주·새틴 같은 은은한 반사광 소재를 두는 것이다.',
    heroCategories: ['outer', 'top', 'jewelry', 'bag'],
    keywords: ['원피스', '새틴', '실크', '코트', '드레스'],
    occasions: ['formal'],
    seasons: ['all'],
    promptHint:
      'For a formal ceremony or event: belted wool coat over a satin or silk ivory/silver dress, suede pumps, pearl earrings and a chain clutch — soft reflective materials near the face, no loud patterns.',
    priority: 3,
  },
  {
    id: 'R14',
    title: '여름 = 통기성 소재 + 얇은 랩/가벼운 셔츠 레이어',
    formula: '린넨·실크 블라우스 + 와이드 팬츠 → 슬링백/뮬',
    logic: '더운 날은 소재가 이긴다. 린넨·실크처럼 공기층을 만드는 소재에 노출을 줄이고, 밝은 톤으로 시원한 인상을 만든다.',
    heroCategories: ['top', 'bottom'],
    keywords: ['린넨', '블라우스', '셔츠', '여름', '반팔'],
    occasions: ['daily', 'brunch', 'date', 'client'],
    seasons: ['summer'],
    promptHint:
      'For hot weather choose breathable linen or silk, wide-leg lightweight trousers or a midi skirt, open-toe slingback mules, and a light tonal palette (ivory, sand, pale blue).',
    priority: 3,
  },
  // ── 원아이템 3무드 룰 (R15~R17) — 선택한 무드를 프롬프트에서 우선 적용 ──
  {
    id: 'R15',
    title: '포멀 · 클래식 — 블루종 × 정장 스커트 → 구두',
    formula: '블루종 + 정장 스커트(또는 센터프레스 슬랙스) → 구두 · 각 잡힌 탑핸들 백',
    logic: '같은 옷이라도 격식 있는 자리에서는 하의를 테일러드 스커트나 정장 슬랙스로, 신발은 가죽 구두로, 가방은 각 잡힌 탑핸들로 맞춰 정장 느낌을 낸다.',
    heroCategories: ['outer', 'top', 'bottom', 'shoes', 'bag', 'jewelry'],
    keywords: ['블루종', 'blouson', 'bomber', '자켓', '재킷', '스커트', '정장', '슬랙스', '블레이저', '코트'],
    occasions: ['formal', 'meeting', 'client'],
    seasons: ['all'],
    palette: [
      { name: '딥차콜', hex: '#2A2927' },
      { name: '아이보리', hex: '#F3EFE7' },
      { name: '블랙', hex: '#191918' },
    ],
    promptHint:
      'STYLE MOOD — FORMAL CLASSIC: tailored suit skirt (structured pencil or midi) or centre-press tailored slacks, pointed or square-toe leather pumps, structured top-handle leather bag in a matching dark tone; sharp professional silhouette, minimal jewellery, no denim or sneakers.',
    priority: 2,
    mood: 'formal',
  },
  {
    id: 'R16',
    title: '세미 캐주얼 — 블루종 × 와이드 팬츠 → 웨스턴/앵클 부츠',
    formula: '블루종 + 하이웨이스트 와이드 팬츠 → 웨스턴/앵클 부츠 · 같은 톤 숄더백',
    logic: '격식과 캐주얼 사이의 균형. 와이드 팬츠로 비율을 살리고 웨스턴·앵클 부츠와 같은 톤의 가방으로 마무리하면 꾸민 듯 안 꾸민 듯 정돈돼 보인다.',
    heroCategories: ['outer', 'top', 'bottom', 'shoes', 'bag'],
    keywords: ['블루종', 'blouson', 'bomber', '와이드', 'wide', '슬랙스', '팬츠', '부츠'],
    occasions: ['daily', 'date', 'brunch', 'client'],
    seasons: ['all'],
    palette: [
      { name: '카키 브라운', hex: '#6F6452' },
      { name: '아이보리', hex: '#F2ECE0' },
      { name: '에스프레소', hex: '#3E2C23' },
    ],
    promptHint:
      'STYLE MOOD — SEMI CASUAL: high-waist wide-leg trousers (tailored slacks or clean denim), western or ankle boots, a shoulder bag in the same tone as the boots, a fine knit tucked at the waist; polished but relaxed, neither stiff formal nor sporty.',
    priority: 2,
    mood: 'semi_casual',
  },
  {
    id: 'R17',
    title: '캐주얼 — 블루종 × 트레이닝/조거 팬츠 → 스니커즈 · 가방 톤매칭',
    formula: '블루종 + 트레이닝/조거 팬츠(또는 릴랙스 데님) → 스니커즈 · 가방은 스니커즈 톤과 매칭',
    logic: '편한 트레이닝·조거 팬츠에 스니커즈를 신고 가방 색을 스니커즈와 같은 톤으로 맞추면 캐주얼이 흐트러지지 않고 스포티-럭셔리하게 정리된다.',
    heroCategories: ['outer', 'top', 'bottom', 'shoes', 'bag'],
    keywords: ['블루종', 'blouson', 'bomber', '트레이닝', '조거', 'jogger', '스니커즈', 'sneakers', '데님'],
    occasions: ['daily', 'brunch'],
    seasons: ['all'],
    palette: [
      { name: '오프화이트', hex: '#F5F2EB' },
      { name: '그레이', hex: '#8B8A86' },
      { name: '블랙', hex: '#191918' },
    ],
    promptHint:
      'STYLE MOOD — CASUAL: jogger or track trousers (or relaxed straight denim), clean leather sneakers, bag color matched to the sneakers tone (cream bag with cream sneakers, black with black); neat sporty-luxury street look, never sloppy.',
    priority: 2,
    mood: 'casual',
  },
  // ── 연령대별 룰 (R18~R21) — 선택한 연령대의 룰을 프롬프트에서 우선 적용 ──
  {
    id: 'R18',
    title: '20대 — 크롭·트렌디 실루엣 → 과감한 컬러·스니커즈 포인트',
    formula: '크롭 니트/숏자켓 + 하이웨이스트 와이드 팬츠(또는 미니 스커트) → 스니커즈·앵클부츠 + 컬러 포인트',
    logic: '20대의 경쾌함은 비율에서 나온다. 크롭 상의로 허리선을 높이고 하의를 길게 또는 짧게 떨어뜨려 대비를 주며, 과감한 컬러 블록이나 스니커즈·레이어드 액세서리로 젊고 트렌디한 인상을 만든다.',
    heroCategories: ['outer', 'top', 'bottom', 'shoes', 'bag', 'jewelry', 'props'],
    keywords: ['20대', '20s', '크롭', 'crop', '트렌디', '숏니트', '미니', '카고', '볼캡', '후드'],
    occasions: ['daily', 'date', 'brunch', 'drinks'],
    seasons: ['all'],
    palette: [
      { name: '코발트 블루', hex: '#204A87' },
      { name: '오프화이트', hex: '#F5F2EB' },
      { name: '딥레드', hex: '#8B1F2B' },
    ],
    promptHint:
      'AGE 20s — youthful, fashion-forward silhouette: cropped knit or short jacket with high-waist wide trousers or a mini skirt, fresh bold color blocking or statement sneakers/ankle boots, playful layered accessories (mini bag, cap, chunky hoops); energetic trendy proportions, never overly formal.',
    priority: 4,
    ageGroup: '20s',
  },
  {
    id: 'R19',
    title: '30대 — 단정한 오피스·꾸안꾸 믹스 → 미니멀한 소재감',
    formula: '테일러드 블레이저/트렌치 + 크림 니트 + 스트레이트 슬랙스(미디 스커트) → 로퍼·앵클부츠',
    logic: '30대는 격식과 편안함의 균형이 핵심. 블레이저·트렌치로 라인을 잡고 무채색 미니멀 소재로 정돈해, 출근과 데일리를 오가는 “꾸안꾸”를 완성한다.',
    heroCategories: ['outer', 'top', 'bottom', 'shoes', 'bag', 'jewelry'],
    keywords: ['30대', '30s', '블레이저', 'blazer', '트렌치', 'trench', '로퍼', 'loafer', '미디'],
    occasions: ['meeting', 'client', 'daily', 'date', 'brunch'],
    seasons: ['all'],
    palette: [
      { name: '크림', hex: '#EFEAE0' },
      { name: '딥차콜', hex: '#2A2927' },
      { name: '카멜', hex: '#B98B5E' },
    ],
    promptHint:
      'AGE 30s — polished office-to-everyday "kku-an-kku" mix: tailored blazer or trench over a fine minimal knit, straight ankle-length slacks or a clean midi skirt, leather loafers, ankle boots or low pumps, restrained neutral palette with refined fabric texture, small gold jewellery and a structured tote.',
    priority: 4,
    ageGroup: '30s',
  },
  {
    id: 'R20',
    title: '40대 — 하이웨이스트·고급 원단 → 포인트 컬러 1~2개',
    formula: '하이웨이스트 테일러드 슬랙스/미디 스커트 + 캐시미어·실크·트위드 → 포인트 컬러 1~2개(스카프·가방·이어링)',
    logic: '40대는 체형을 자연스럽게 보완하는 하이웨이스트와 고급 원단의 질감이 품격을 만든다. 무채색 베이스에 포인트 컬러는 1~2개로 절제해 최은경·기은세 같은 우아한 무드를 낸다.',
    heroCategories: ['outer', 'top', 'bottom', 'shoes', 'bag', 'jewelry', 'props'],
    keywords: ['40대', '40s', '캐시미어', 'cashmere', '실크', 'silk', '하이웨이스트', '펌프스'],
    occasions: ['daily', 'meeting', 'client', 'date', 'formal', 'brunch'],
    seasons: ['all'],
    palette: [
      { name: '아이보리', hex: '#F2ECE0' },
      { name: '카멜', hex: '#B98B5E' },
      { name: '버건디', hex: '#7A1E2B' },
    ],
    promptHint:
      'AGE 40s — elegant editorial styling like Choi Eun-kyung / Ki Eun-se: high-waist cuts that flatter and smooth the figure, knee-length or mid-calf graceful lengths, premium fabrics (cashmere, silk, tweed, soft leather, wool), a neutral base with one or two refined point colors on a scarf, bag or earrings, pointed pumps or ankle boots and a structured top-handle bag; polished and timeless.',
    priority: 4,
    ageGroup: '40s',
  },
  {
    id: 'R21',
    title: '50대+ — 품격 있는 여유 핏 → 얼굴을 환하게 하는 톤 + 편안한 우아한 슈즈',
    formula: '여유 핏 테일러드 자켓/니트 + 미디·롱 스커트(슬랙스) → 아이보리·크림 얼굴 밝히는 톤 + 낮은 굽 로퍼',
    logic: '50대 이상은 몸을 조이지 않는 여유 핏의 드레이프가 품격을 만든다. 얼굴 가까이에 아이보리·크림·파스텔 같은 환한 톤과 진주·골드 이어링을 두어 얼굴을 밝히고, 편하면서도 우아한 낮은 굽 슈즈로 마무리한다.',
    heroCategories: ['outer', 'top', 'bottom', 'shoes', 'bag', 'jewelry'],
    keywords: ['50대', '50s', '여유 핏', '린넨', 'linen', '펄', '진주', '로퍼', 'loafer'],
    occasions: ['daily', 'meeting', 'client', 'formal', 'brunch', 'date'],
    seasons: ['all'],
    palette: [
      { name: '아이보리', hex: '#F4EFE6' },
      { name: '소프트 로즈', hex: '#D9A7A0' },
      { name: '웜 그레이', hex: '#8B8279' },
    ],
    promptHint:
      'AGE 50s+ — dignified, relaxed elegance: an easy fit with graceful drape, light brightening tones near the face (ivory, cream, soft pastel, camel) for a luminous complexion, quality comfortable fabrics (wool, cashmere, linen, silk), comfortable yet elegant low-heel loafers, pumps or clean sneakers, pearl or gold earrings, minimal accessories; refined and never stiff.',
    priority: 4,
    ageGroup: '50s+',
  },
];

// ─────────────────────────────────────────────────────────────
// 2) 컬러 하모니 레퍼런스 (프롬프트 보조 규칙)
// ─────────────────────────────────────────────────────────────
export interface ColorPairingRule {
  id: string;
  title: string;
  colors: string[];
  promptHint: string;
}

export const COLOR_PAIRING_RULES: ColorPairingRule[] = [
  {
    id: 'C01',
    title: '카멜 × 아이보리 × 차콜',
    colors: ['#B98B5E', '#F2ECE1', '#383635'],
    promptHint: 'camel outer + ivory inner + charcoal bottom',
  },
  {
    id: 'C02',
    title: '에스프레소 × 오트밀 × 골드',
    colors: ['#3E2C23', '#DDD2C2', '#C2A15D'],
    promptHint: 'espresso brown + oatmeal + tiny gold jewelry',
  },
  {
    id: 'C03',
    title: '네이비 × 크림 × 그레이',
    colors: ['#1F293B', '#F0E9DC', '#8B8A86'],
    promptHint: 'midnight navy + cream + soft grey',
  },
  {
    id: 'C04',
    title: '크림 × 인디고 × 딥레드 포인트',
    colors: ['#EFEAE0', '#2E4360', '#8B1F2B'],
    promptHint: 'cream + raw indigo denim + one deep red accent',
  },
  {
    id: 'C05',
    title: '블랙 × 아이보리 × 펄 실버',
    colors: ['#191918', '#F4EFE6', '#C8C6C2'],
    promptHint: 'black + ivory + pearl silver evening sheen',
  },
];

// ─────────────────────────────────────────────────────────────
// 3) 룰 선택 엔진 — 요청 조건에 맞는 룰을 골라 프롬프트 블록으로 조립
// ─────────────────────────────────────────────────────────────

export interface RuleSelectionInput {
  style?: string;
  occasion?: string;
  body?: string;
  accent?: string;
  category?: string;
  garmentLabel?: string;
  /** 1~12, 없으면 현재 월 */
  month?: number;
  /** 선택한 3무드 (formal | semi_casual | casual). 넘기면 그 무드 룰을 우선 선택 */
  styleMood?: StyleMoodId | string;
  /** 프로필 연령대 (20s | 30s | 40s | 50s+). 넘기면 그 연령대 룰을 우선 선택 */
  ageGroup?: AgeGroupId | string;
}

export function seasonOfMonth(month: number): Exclude<Season, 'all'> {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/**
 * 업로드 옷 정보·일정·계절을 점수화해 가장 잘 맞는 룰을 위에서부터 고른다.
 * (동점이면 priority 오름차순 = 중요도 높은 룰 먼저)
 */
export function selectStylingRules(input: RuleSelectionInput, limit = 5): StylingRule[] {
  const season = seasonOfMonth(input.month ?? new Date().getMonth() + 1);
  const occasion = (input.occasion || 'daily').trim();
  const category = (input.category || '').trim();
  const label = (input.garmentLabel || '').toLowerCase();
  // 무드를 명시한 경우에만 그 무드 룰을 우선(가점)하고 나머지 무드 룰은 감점
  const mood: StyleMoodId | null = input.styleMood ? normalizeStyleMood(input.styleMood) : null;
  // 연령대를 명시한 경우에만 그 연령대 룰을 우선(가점)하고 나머지 연령대 룰은 감점
  const age: AgeGroupId | null = input.ageGroup ? normalizeAgeGroup(input.ageGroup) : null;

  const scored = STYLING_RULES.map((rule) => {
    let score = Math.max(0, 5 - rule.priority); // 기본 가중치
    if (rule.priority <= 2) score += 1;
    if (label && rule.keywords.some((k) => label.includes(k.toLowerCase()))) score += 6;
    if (
      category &&
      (rule.heroCategories.includes(category as StylingCategory) ||
        (category === LEGACY_MERGED_STYLING_CATEGORY &&
          rule.heroCategories.some((c) => ACCESSORY_STYLING_CATEGORIES.includes(c))))
    ) {
      score += 2;
    }
    if (rule.occasions.length === 0 || rule.occasions.includes(occasion)) score += 2;
    if (rule.seasons.includes('all') || rule.seasons.includes(season)) score += 2;
    if (input.style === 'luxury' && rule.id === 'R06') score += 1;
    if (mood && rule.mood) score += rule.mood === mood ? 8 : -2;
    if (age && rule.ageGroup) score += rule.ageGroup === age ? 8 : -3;
    return { rule, score };
  });

  const picked = scored
    .sort((a, b) => b.score - a.score || a.rule.priority - b.rule.priority || a.rule.id.localeCompare(b.rule.id))
    .slice(0, limit)
    .map((s) => s.rule);

  // 선택한 무드·연령대 룰은 점수와 무관하게 항상 맨 위에 둔다 (무드 → 연령대 순)
  const pinned: StylingRule[] = [];
  if (mood) {
    const moodRule = STYLING_RULES.find((r) => r.mood === mood);
    if (moodRule) pinned.push(moodRule);
  }
  if (age) {
    const ageRule = STYLING_RULES.find((r) => r.ageGroup === age);
    if (ageRule && !pinned.some((r) => r.id === ageRule.id)) pinned.push(ageRule);
  }
  if (pinned.length === 0) return picked;
  const pinnedIds = new Set(pinned.map((r) => r.id));
  const rest = picked.filter((r) => !pinnedIds.has(r.id));
  return [...pinned, ...rest].slice(0, limit);
}

/** 프롬프트에 들어갈 룰북 블록 (한국어 금지문 + 영어 지시문) */
export function buildStylingPromptBlock(
  rules: StylingRule[],
  context: {
    season: Exclude<Season, 'all'>;
    occasion: string;
    accentLabel?: string;
    /** 선호 색상 톤 여러 개 (예: '뉴트럴 · 어스톤 · 무채색') */
    colorTonesLabel?: string;
    styleMood?: StyleMoodId | string;
    ageGroup?: AgeGroupId | string;
  }
): string {
  const moodPreset = context.styleMood ? styleMoodPreset(context.styleMood) : null;
  const agePreset = context.ageGroup ? ageGroupPreset(context.ageGroup) : null;
  if (rules.length === 0 && !moodPreset && !agePreset) return '';
  const lines = [
    `STYLING RULEBOOK (${context.season} / ${context.occasion}${moodPreset ? ` / mood: ${moodPreset.id}` : ''}${agePreset ? ` / age: ${agePreset.id}` : ''}) — silently apply these house styling formulas when choosing partner pieces; never print this text in the image:`,
    ...(agePreset
      ? [
          `AGE GROUP SELECTED — ${agePreset.label} (${agePreset.id}): ${agePreset.promptHint} Silhouette: ${agePreset.silhouette}. Length: ${agePreset.length}. Fabric: ${agePreset.fabric}. Shoes: ${agePreset.shoes}. Point: ${agePreset.point}.`,
        ]
      : []),
    ...(moodPreset
      ? [
          `STYLE MOOD SELECTED — ${moodPreset.label} (${moodPreset.id}): ${moodPreset.promptHint} Bottom: ${moodPreset.bottom}. Shoes: ${moodPreset.shoes}. Bag: ${moodPreset.bag}. The selected mood overrides other mood hints.`,
        ]
      : []),
    ...rules.map((r, i) => `${i + 1}. [${r.id}] ${r.title} → ${r.promptHint}`),
    'COLOR HARMONY LIBRARY: ' + COLOR_PAIRING_RULES.map((c) => `${c.title} (${c.promptHint})`).join(' · '),
    context.accentLabel
      ? `SIGNATURE ACCENT: ${context.accentLabel} — one small controlled touch only.`
      : 'SIGNATURE ACCENT: one small controlled touch only.',
    ...(context.colorTonesLabel
      ? [
          `PREFERRED COLOR TONES: ${context.colorTonesLabel} — build the outfit palette around these tones; keep strong accents to one small controlled touch.`,
        ]
      : []),
  ];
  return lines.join('\n');
}

/** 앱 UI·문서용 요약 */
export function stylingRulebookStats(): {
  rules: number;
  colorRules: number;
  ageGroups: number;
  updatedAt: string;
} {
  return {
    rules: STYLING_RULES.length,
    colorRules: COLOR_PAIRING_RULES.length,
    ageGroups: AGE_GROUPS.length,
    updatedAt: '2026-12-25',
  };
}
