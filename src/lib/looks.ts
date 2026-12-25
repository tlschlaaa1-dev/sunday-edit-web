import type { BodyId, DayId, Look, MoodId, Profile, ScheduleOption } from './types';
import { colorListLabel, normalizeProfile } from './profile';

// ─────────────────────────────────────────────────────────────
// 7일 기본 에디토리얼 룩 (시제품 SUNDAY EDIT · Vol.01 의 콘텐츠를 그대로 계승)
// 기온·날씨는 /api/weather 예보로 덮어쓰고, 예보가 없으면 아래 기본값을 쓴다.
// ─────────────────────────────────────────────────────────────

export const LOOKS: Look[] = [
  {
    id: 'mon',
    index: 0,
    week: 'MON',
    high: 7,
    low: -1,
    condition: '대체로 맑음',
    glyph: 'sun',
    theme: 'LOOK 01 · MONDAY TAILORING',
    title: '카멜 코트로 여는 단정한 월요일',
    summary:
      '일교차가 큰 월요일. 부드러운 캐시미어 터틀넥에 구조적인 롱코트를 얹어 출근길과 미팅 모두 기품 있게 정리했습니다.',
    pieces: [
      { role: '아우터', name: '카멜 핸드메이드 롱코트' },
      { role: '이너', name: '아이보리 캐시미어 터틀넥' },
      { role: '하의', name: '차콜 울 와이드 슬랙스' },
      { role: '슈즈', name: '블랙 스퀘어토 앵클부츠' },
      { role: '포인트', name: '버건디 레더 미니 토트' },
    ],
    colors: [
      { name: '카멜', hex: '#B98B5E' },
      { name: '차콜', hex: '#383635' },
      { name: '아이보리', hex: '#F2ECE1' },
    ],
    silhouette: 'coat',
    tip: '코트 버튼은 다 채우지 않고 벨트만 허리 살짝 위에서 묶어 주면 시선이 위로 올라가 비율이 훨씬 길어 보입니다.',
  },
  {
    id: 'tue',
    index: 1,
    week: 'TUE',
    high: 4,
    low: -2,
    condition: '대체로 맑음',
    glyph: 'sun',
    theme: 'LOOK 02 · CHIC MONOCHROME',
    title: '에스프레소 톤온온 니트 셋업',
    summary:
      '낮 기온이 4도까지 내려가는 화요일. 진한 브라운과 오트밀을 겹쳐 입어 차가운 공기 속에서도 따뜻하고 고급스러운 인상을 줍니다.',
    pieces: [
      { role: '아우터', name: '에스프레소 시어링 숏자켓' },
      { role: '이너', name: '오트밀 케이블 울 니트' },
      { role: '하의', name: '딥브라운 플리츠 롱스커트' },
      { role: '슈즈', name: '다크브라운 롱부츠' },
      { role: '포인트', name: '골드 볼 이어링' },
    ],
    colors: [
      { name: '에스프레소', hex: '#3E2C23' },
      { name: '오트밀', hex: '#DDD2C2' },
      { name: '골드', hex: '#C2A15D' },
    ],
    silhouette: 'jacket',
    tip: '상의 소매를 아우터 밖으로 1cm만 살짝 빼면 겹쳐 입은 질감이 살아나 훨씬 공들인 느낌을 줍니다.',
  },
  {
    id: 'wed',
    index: 2,
    week: 'WED',
    high: 5,
    low: -4,
    condition: '대체로 맑음',
    glyph: 'sun',
    theme: 'LOOK 03 · QUIET LUXURY',
    title: '네이비와 실크 스카프의 절제된 한 끗',
    summary:
      '아침 영하권으로 손끝이 시린 수요일. 단정한 네이비 코트에 광택 도는 스카프를 넥라인 안쪽으로 얹어 얼굴빛을 환하게 살렸습니다.',
    pieces: [
      { role: '아우터', name: '미드나잇 네이비 더블 코트' },
      { role: '이너', name: '그레이 메리노 울 라운드 니트' },
      { role: '하의', name: '크림 코듀로이 스트레이트 팬츠' },
      { role: '슈즈', name: '블랙 페니 로퍼 + 울 삭스' },
      { role: '포인트', name: '실크 트윌 쁘띠 스카프' },
    ],
    colors: [
      { name: '네이비', hex: '#1F293B' },
      { name: '크림', hex: '#F0E9DC' },
      { name: '그레이', hex: '#8B8A86' },
    ],
    silhouette: 'coat',
    tip: '어두운 코트에 크림 하의를 매치하면 겨울 거리에서 단번에 눈에 띄는 깨끗한 대비가 만들어집니다.',
  },
  {
    id: 'thu',
    index: 3,
    week: 'THU',
    high: 7,
    low: 0,
    condition: '가랑비 48%',
    glyph: 'droplet',
    theme: 'LOOK 04 · RAINY YEAR-END',
    title: '비 오는 밤의 블랙 벨벳 포인트',
    summary:
      '비 예보가 있어 젖어도 부담 없는 발수 숏패딩을 기본으로 두고 이너와 가방에 포인트 무드를 담았습니다.',
    pieces: [
      { role: '아우터', name: '블랙 벨트 경량 숏패딩' },
      { role: '이너', name: '아이보리 리본 레이스 블라우스' },
      { role: '하의', name: '블랙 테이퍼드 슬랙스' },
      { role: '슈즈', name: '방수 첼시 부츠' },
      { role: '포인트', name: '펄 드롭 이어링 & 미니 클러치' },
    ],
    colors: [
      { name: '블랙', hex: '#191918' },
      { name: '아이보리', hex: '#F4EFE6' },
      { name: '펄 실버', hex: '#C8C6C2' },
    ],
    silhouette: 'puffer',
    tip: '비 오는 날엔 긴 와이드 팬츠 대신 발목이 딱 떨어지는 핏을 골라야 밑단이 깔끔하게 유지됩니다.',
  },
  {
    id: 'fri',
    index: 4,
    week: 'FRI',
    high: 3,
    low: -4,
    condition: '대체로 맑음',
    glyph: 'sun',
    theme: 'LOOK 05 · FRIDAY GLOW',
    title: '주말의 문을 여는 크림과 레드 포인트',
    summary:
      '맑지만 쌀쌀한 금요일. 얼굴이 화사해 보이는 크림 톤을 중심으로 두고 작은 버건디·레드 포인트로 기분 좋은 마무리를 연출합니다.',
    pieces: [
      { role: '아우터', name: '크림 부클 트위드 하프코트' },
      { role: '이너', name: '블랙 슬림 모크넥 니트' },
      { role: '하의', name: '중청 생지 스트레이트 데님' },
      { role: '슈즈', name: '블랙 슬링백/앵클부츠' },
      { role: '포인트', name: '레드 캐시미어 머플러' },
    ],
    colors: [
      { name: '크림', hex: '#EFEAE0' },
      { name: '인디고', hex: '#2E4360' },
      { name: '딥레드', hex: '#8B1F2B' },
    ],
    silhouette: 'jacket',
    tip: '강렬한 레드는 코트보다 머플러나 가방 같은 작은 면적으로 쓰면 과하지 않으면서 세련된 포인트가 됩니다.',
  },
  {
    id: 'sat',
    index: 5,
    week: 'SAT',
    high: -2,
    low: -7,
    condition: '맑음 · 한파',
    glyph: 'sun',
    theme: 'LOOK 06 · COLD SNAP CHIC',
    title: '영하 7도에도 무너지지 않는 롱패딩 룩',
    summary:
      '이번 주 가장 추운 토요일. 넉넉한 구스 롱패딩을 입되, 안에 니트 셋업을 맞춰 실내에서 벗었을 때도 완성도가 떨어지지 않게 잡았습니다.',
    pieces: [
      { role: '아우터', name: '토프 그레이 구스 롱다운' },
      { role: '이너', name: '차콜 하프집업 울 니트' },
      { role: '하의', name: '기모 와이드 니트 팬츠' },
      { role: '슈즈', name: '스웨이드 방한 부츠' },
      { role: '포인트', name: '캐시미어 비니 & 레더 장갑' },
    ],
    colors: [
      { name: '토프', hex: '#8D8278' },
      { name: '차콜', hex: '#353332' },
      { name: '스노우', hex: '#EFECE6' },
    ],
    silhouette: 'puffer',
    tip: '패딩이 부해 보일 땐 목과 손목에 얇은 캐시미어 질감을 더해 주면 훨씬 가볍고 고급스러운 인상이 됩니다.',
  },
  {
    id: 'sun',
    index: 6,
    week: 'SUN',
    high: 5,
    low: -6,
    condition: '맑음',
    glyph: 'sun',
    theme: 'LOOK 07 · SUNDAY BRUNCH',
    title: '가볍게 차려입는 일요일 브런치 룩',
    summary:
      '다음 주 코디를 준비하는 여유로운 일요일. 부드러운 카키 브라운 자켓에 니트 가디건을 레이어드해 꾸민 듯 안 꾸민 듯 우아하게 마무리합니다.',
    pieces: [
      { role: '아우터', name: '카키 브라운 울 블루종' },
      { role: '이너', name: '헤더 그레이 앙고라 가디건' },
      { role: '하의', name: '오프화이트 세미와이드 진' },
      { role: '슈즈', name: '화이트/베이지 레더 스니커즈' },
      { role: '포인트', name: '캔버스·레더 믹스 숄더백' },
    ],
    colors: [
      { name: '카키 브라운', hex: '#6F6452' },
      { name: '그레이', hex: '#A3A19D' },
      { name: '오프화이트', hex: '#F5F2EB' },
    ],
    silhouette: 'jacket',
    tip: '일요일 오후엔 오늘 입은 아이템 중 마음에 든 한 가지를 기준으로 다음 주 7벌을 맞춰 보면 옷장 활용도가 배가 됩니다.',
  },
];

export const LOOK_MAP: Record<DayId, Look> = LOOKS.reduce(
  (acc, look) => {
    acc[look.id] = look;
    return acc;
  },
  {} as Record<DayId, Look>
);

// ── 이날의 특별 일정 ───────────────────────────────────────────

export const SCHEDULE_OPTIONS: ScheduleOption[] = [
  { id: 'daily', label: '기본 일상', short: '' },
  { id: 'meeting', label: '중요한 회의', short: '회의' },
  { id: 'client', label: '외부 미팅', short: '미팅' },
  { id: 'date', label: '데이트 룩', short: '데이트' },
  { id: 'drinks', label: '지인 술자리', short: '모임' },
  { id: 'formal', label: '격식·행사', short: '행사' },
  { id: 'brunch', label: '브런치·휴식', short: '휴식' },
];

export const CUSTOM_MOODS: { id: MoodId; label: string; base: string }[] = [
  { id: 'point', label: '화사·포인트', base: 'date' },
  { id: 'formal', label: '단정·포멀', base: 'meeting' },
  { id: 'evening', label: '고급·저녁모임', base: 'drinks' },
  { id: 'casual', label: '편안·캐주얼', base: 'brunch' },
];

export function customMoodLabel(mood?: MoodId): string {
  return CUSTOM_MOODS.find((m) => m.id === mood)?.label ?? CUSTOM_MOODS[0].label;
}

/**
 * 기본 룩(날씨 반영 후)에 일정/분위기를 입혀 그날의 코디로 바꾼다.
 * 시제품의 getOccasionOverride 로직을 그대로 옮겼다.
 */
export function getOccasionLook(look: Look, schedId: string, customObj: ScheduleOption | null): Look {
  if (!schedId || schedId === 'daily') return look;

  const effectiveType = customObj
    ? CUSTOM_MOODS.find((m) => m.id === customObj.mood)?.base || 'date'
    : schedId;
  const prefix = customObj ? `${customObj.label} · ` : '';
  const cold = look.low <= -2;
  const rainy = look.glyph === 'droplet';
  const head = look.theme.split(' · ')[0];

  if (effectiveType === 'date') {
    return {
      ...look,
      theme: `${head} · ${customObj ? 'CUSTOM DATE MOOD' : 'ROMANTIC DATE'}`,
      title: `${prefix}설렘과 품격을 살리는 데이트 룩`,
      summary: `${look.high}°/${look.low}° 날씨에 맞춰 따뜻함은 지키고, 얼굴선을 부드럽게 살리는 넥라인과 은은한 소재 대비로 로맨틱한 인상을 완성했습니다.`,
      pieces: [
        { role: '아우터', name: cold ? '아이보리/카멜 울 롱코트' : '트위드/부클 숏자켓' },
        { role: '이너', name: '소프트 리본 레이스 블라우스 or 캐시미어 니트' },
        { role: '하의', name: '미디 플리츠 스커트 or 슬림 스트레이트 팬츠' },
        { role: '슈즈', name: rainy ? '블랙 슬림 방수 부츠' : '스웨이드 앵클부츠/펌프스' },
        { role: '포인트', name: '로즈버건디 미니 숄더백 & 진주 이어링' },
      ],
      colors: [
        { name: '로즈버건디', hex: '#8B2F43' },
        { name: '크림', hex: '#F4EFE6' },
        { name: '에스프레소', hex: '#3D2C26' },
      ],
      silhouette: 'jacket',
      tip: '데이트 룩은 과하게 꾸민 티보다 가까운 거리에서 예뻐 보이는 목선·손목 디테일과 은은한 향이 가장 오래 기억에 남습니다.',
    };
  }

  if (effectiveType === 'meeting') {
    return {
      ...look,
      theme: `${head} · IMPORTANT MEETING`,
      title: `${prefix}신뢰감을 세우는 파워 테일러링`,
      summary: `${look.high}°/${look.low}° 날씨에 맞춰 보온성은 챙기고, 어깨선과 허리선이 또렷한 재킷·코트 조합으로 설득력 있는 인상을 만듭니다.`,
      pieces: [
        { role: '아우터', name: cold ? '블랙 캐시미어 테일러드 롱코트' : '다크차콜 싱글 울 블레이저 + 코트' },
        { role: '이너', name: '아이보리 하이넥 실크 블라우스' },
        { role: '하의', name: '하이웨이스트 센터프레스 슬랙스' },
        { role: '슈즈', name: rainy ? '블랙 방수 스퀘어 앵클부츠' : '블랙 포인티드 펌프스/부츠' },
        { role: '포인트', name: '구조적인 탑핸들 레더 백 & 골드 워치' },
      ],
      colors: [
        { name: '딥차콜', hex: '#2A2927' },
        { name: '아이보리', hex: '#F3EFE7' },
        { name: '골드', hex: '#B99752' },
      ],
      silhouette: 'coat',
      tip: '중요한 회의일수록 액세서리는 시계·귀걸이 두 가지 안쪽으로 줄이고, 가방 각이 잡힌 모델을 들면 단번에 중심이 잡힙니다.',
    };
  }

  if (effectiveType === 'client') {
    return {
      ...look,
      theme: `${head} · CLIENT MEETING`,
      title: `${prefix}부드럽고 세련된 첫인상 룩`,
      summary:
        '딱딱하지 않으면서 신뢰감을 주는 미팅 조합입니다. 얼굴을 환하게 받쳐주는 톤을 상체에 두고 정돈된 실루엣으로 마무리했어요.',
      pieces: [
        { role: '아우터', name: '오트밀/카멜 더블 페이스 하프코트' },
        { role: '이너', name: '크림 파인 울 브이넥 니트' },
        { role: '하의', name: '네이비 세미와이드 울 팬츠' },
        { role: '슈즈', name: '에스프레소 로퍼/앵클부츠' },
        { role: '포인트', name: '실크 스카프 & 슬림 레더 벨트' },
      ],
      colors: [
        { name: '카멜', hex: '#B98B5E' },
        { name: '네이비', hex: '#1F2A3E' },
        { name: '크림', hex: '#F2ECE0' },
      ],
      silhouette: 'coat',
      tip: '마주 앉는 시간이 긴 미팅은 상체 디테일이 핵심이에요. 깔끔한 브이넥과 광택 있는 스카프 하나만으로도 기억에 남습니다.',
    };
  }

  if (effectiveType === 'drinks') {
    return {
      ...look,
      theme: `${head} · EVENING GATHERING`,
      title: `${prefix}조명 아래 살아나는 저녁 모임 룩`,
      summary: '지인들과 편하게 즐기는 술자리! 아우터를 벗었을 때 은은한 소재 대비와 포인트 컬러가 살아나도록 구성했습니다.',
      pieces: [
        { role: '아우터', name: cold ? '에스프레소 시어링/무스탕 숏자켓' : '블랙 크롭 트위드 자켓' },
        { role: '이너', name: '버건디/딥레드 립 니트 또는 레이스 블라우스' },
        { role: '하의', name: '다크인디고 스트레이트 데님' },
        { role: '슈즈', name: '블랙 슬림 앵클부츠' },
        { role: '포인트', name: '드롭 이어링 & 미니 숄더백' },
      ],
      colors: [
        { name: '버건디', hex: '#7A1E2B' },
        { name: '블랙', hex: '#1C1B1A' },
        { name: '인디고', hex: '#2C3E55' },
      ],
      silhouette: 'jacket',
      tip: '술자리엔 소매가 너무 길거나 밝은 화이트 이너는 피하고, 목선과 귀걸이에 포인트를 두면 앉아 있어도 훨씬 화사해 보여요.',
    };
  }

  if (effectiveType === 'formal') {
    return {
      ...look,
      theme: `${head} · FORMAL EVENT`,
      title: `${prefix}품격 있는 격식·행사 시그니처 룩`,
      summary:
        '결혼식·기념일·공식 행사처럼 사진을 많이 남기는 날을 위한 우아한 조합. 군더더기 없는 실루엣에 은은한 광택을 더했습니다.',
      pieces: [
        { role: '아우터', name: '블랙 또는 딥네이비 벨티드 울 코트' },
        { role: '이너', name: '실버·아이보리 새틴/실크 원피스' },
        { role: '하의', name: '(원피스 코디 · 타이츠 매치)' },
        { role: '슈즈', name: '블랙 스웨이드 펌프스/슬림 부츠' },
        { role: '포인트', name: '진주 이어링 & 체인 클러치' },
      ],
      colors: [
        { name: '미드나잇', hex: '#1A1E28' },
        { name: '새틴 아이보리', hex: '#EFEAE1' },
        { name: '펄 실버', hex: '#C8C6C2' },
      ],
      silhouette: 'coat',
      tip: '사진에 가장 잘 나오는 조합은 얼굴 가까운 곳에 진주·새틴 같은 은은한 반사광 소재를 두는 거예요.',
    };
  }

  // brunch · 휴식 (기본 폴백)
  return {
    ...look,
    theme: `${head} · EFFORTLESS BRUNCH`,
    title: `${prefix}꾸민 듯 안 꾸민 듯 여유로운 휴식 룩`,
    summary:
      '편안함이 우선이지만 거울 봤을 때 기분 좋은 세련됨은 놓치지 않는 조합. 부드러운 니트와 가벼운 아우터로 여유를 담았습니다.',
    pieces: [
      { role: '아우터', name: cold ? '토프 그레이 경량 패딩/블루종' : '카키 브라운 울 가디건 자켓' },
      { role: '이너', name: '헤더 그레이 앙고라 라운드 니트' },
      { role: '하의', name: '오프화이트 세미와이드 데님' },
      { role: '슈즈', name: '베이지 레더 스니커즈' },
      { role: '포인트', name: '레더·캔버스 믹스 토트백' },
    ],
    colors: [
      { name: '토프', hex: '#8B8075' },
      { name: '헤더 그레이', hex: '#A5A39F' },
      { name: '오프화이트', hex: '#F5F2EB' },
    ],
    silhouette: cold ? 'puffer' : 'jacket',
    tip: '편한 옷일수록 상·하의 중 하나는 몸선을 살짝 정리해 주는 핏으로 잡아야 흐트러져 보이지 않아요.',
  };
}

const BODY_TIPS: Record<BodyId, (p: Profile, colorText: string) => string> = {
  slim: (p) =>
    `${p.height}cm · ${p.weightKg}kg 슬림 체형엔 레이어드와 볼륨 있는 소재로 풍성한 비율을 살리고, 허리선을 높게 잡으면 더 균형 있어 보여요.`,
  balanced: (p) =>
    `${p.height}cm · ${p.weightKg}kg 균형 잡힌 체형엔 어떤 핏이든 무난해요. 상·하의 중 한쪽에 구조적인 실루엣을 주면 한층 더 세련돼 보여요.`,
  upper_curvy: (p) =>
    `${p.height}cm · ${p.weightKg}kg 상체가 통통한 편엔 브이넥·오픈 넥라인으로 목선을 길게 보이고, 상체는 어두운 단색으로 슬림하게 정리해 주세요.`,
  lower_curvy: (p, colorText) =>
    `${p.height}cm · ${p.weightKg}kg 하체가 통통한 편엔 시선을 위쪽으로 끌어올리는 ${colorText} 스카프·이어링 포인트와 와이드 팬츠가 유리해요.`,
  curvy: (p) =>
    `${p.height}cm · ${p.weightKg}kg 전체적으로 통통한 편엔 세로선이 살아 있는 롱 카디건·세미와이드로 여유 핏을 만들고, ${p.shoeSize}mm에 맞는 굽 있는 앵클부츠로 비율을 살려 보세요.`,
  plus: (p) =>
    `${p.height}cm · ${p.weightKg}kg 플러스 사이즈엔 몸을 부드럽게 감싸는 롱 실루엣과 어두운 매트 소재로 체형을 커버하고, ${p.shoeSize}mm에 맞는 안정적인 로퍼·부츠가 편해요.`,
};

/** 내 키·몸무게·신발 사이즈·체형·선호 색상·스타일을 반영한 멋쟁이 한 끗 */
export function personalTip(look: Look, profile: Profile): string {
  const p = normalizeProfile(profile);
  const colorText = colorListLabel(p.colors);
  const bodyLine = (BODY_TIPS[p.body] ?? BODY_TIPS.balanced)(p, colorText);
  return `${look.tip} ${bodyLine}`;
}

// ─────────────────────────────────────────────────────────────
// 코디 캘린더: 분위기(일정)별 추천 코디 3안
// ─────────────────────────────────────────────────────────────

export interface CandidateSet {
  label: string;
  ids: DayId[];
  titles: string[];
}

export const CALENDAR_CANDIDATES: Record<string, CandidateSet> = {
  daily: {
    label: '럭셔리·포멀',
    ids: ['mon', 'wed', 'thu'],
    titles: ['에스프레소 테일러링', '네이비 클래식 룩', '블랙 시그니처 룩'],
  },
  meeting: {
    label: '럭셔리·포멀',
    ids: ['mon', 'wed', 'thu'],
    titles: ['카멜 테일러링', '네이비 클래식 룩', '블랙 시그니처 룩'],
  },
  client: {
    label: '시크·모던',
    ids: ['tue', 'thu', 'fri'],
    titles: ['카멜·차콜 모던 룩', '블랙 모노크롬', '데님·트위드 믹스'],
  },
  date: {
    label: '화사·데이트',
    ids: ['fri', 'wed', 'mon'],
    titles: ['아이보리 트위드 데이트', '실크 스카프 포인트', '카멜 로맨틱 룩'],
  },
  drinks: {
    label: '저녁·모임',
    ids: ['thu', 'fri', 'wed'],
    titles: ['블랙 시그니처 룩', '버건디 포인트 룩', '미드나잇 네이비 룩'],
  },
  formal: {
    label: '럭셔리·포멀',
    ids: ['thu', 'mon', 'wed'],
    titles: ['블랙 시그니처 룩', '에스프레소 테일러링', '네이비 클래식 룩'],
  },
  brunch: {
    label: '여행·편안',
    ids: ['sun', 'sat', 'tue'],
    titles: ['카키 브런치 룩', '토프 캐시미어 룩', '오트밀 니트 셋업'],
  },
};

export function getCalendarCandidates(schedId: string, customObj: ScheduleOption | null): CandidateSet {
  if (customObj) {
    const base = CUSTOM_MOODS.find((m) => m.id === customObj.mood)?.base || 'date';
    return CALENDAR_CANDIDATES[base] ?? CALENDAR_CANDIDATES.date;
  }
  return CALENDAR_CANDIDATES[schedId] ?? CALENDAR_CANDIDATES.daily;
}
