// ─────────────────────────────────────────────────────────────
// SUNDAY EDIT — 핵심 로직 간단 셀프 체크 (외부 API 호출 없음)
//   node scripts/logic-check.cjs
// 날짜 계산 · 무료 크레딧 7회 · 스타일링 룰북 선택 · 일정별 코디 변환을 점검한다.
// ─────────────────────────────────────────────────────────────
const ts = require('typescript');
const fs = require('fs');
const path = require('path');
const os = require('os');

const root = path.join(__dirname, '..');
const out = path.join(os.tmpdir(), 'sunday-edit-logic-check');

fs.rmSync(out, { recursive: true, force: true });

const files = [
  'src/lib/types.ts',
  'src/lib/appConfig.ts',
  'src/lib/profile.ts',
  'src/lib/date.ts',
  'src/lib/weather.ts',
  'src/lib/looks.ts',
  'src/lib/storage.ts',
  'src/lib/closet.ts',
  'src/lib/inspiration.ts',
  'src/lib/outfitSuggest.ts',
  'src/data/stylingRules.ts',
];

for (const f of files) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;
  const dest = path.join(out, f.replace(/\.ts$/, '.js'));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, js);
}

const date = require(path.join(out, 'src/lib/date.js'));
const rules = require(path.join(out, 'src/data/stylingRules.js'));
const looks = require(path.join(out, 'src/lib/looks.js'));
const profile = require(path.join(out, 'src/lib/profile.js'));
const weather = require(path.join(out, 'src/lib/weather.js'));
const cfg = require(path.join(out, 'src/lib/appConfig.js'));
const closet = require(path.join(out, 'src/lib/closet.js'));
const outfit = require(path.join(out, 'src/lib/outfitSuggest.js'));
const inspiration = require(path.join(out, 'src/lib/inspiration.js'));

let failed = 0;
const ok = (name, cond, extra) => {
  if (!cond) failed += 1;
  console.log(`${cond ? 'PASS' : 'FAIL'} · ${name}${extra !== undefined ? ' → ' + extra : ''}`);
};

const mon = date.getUpcomingWeekMonday(new Date(2026, 11, 25));
ok('금요일(12-25) → 다음 주 월요일 2026-12-28', date.toDateKey(mon) === '2026-12-28', date.toDateKey(mon));
const week = date.getWeekDates(mon);
ok('주간 7일, 마지막은 2027-01-03', week.length === 7 && date.toDateKey(week[6]) === '2027-01-03', date.toDateKey(week[6]));
ok('주간 범위 라벨 12.28 — 01.03', date.weekRangeLabel(week) === '12.28 — 01.03', date.weekRangeLabel(week));
ok(
  '일요일 → 다음 날(월요일)이 새 에디션',
  date.toDateKey(date.getUpcomingWeekMonday(new Date(2026, 11, 27))) === '2026-12-28'
);
ok(
  '월요일 → 7일 뒤 월요일이 새 에디션',
  date.toDateKey(date.getUpcomingWeekMonday(new Date(2026, 11, 28))) === '2027-01-04'
);
ok(
  '2026년 12월 달력 = 35칸, 1일은 3번째 칸(화요일)',
  date.monthMatrix(2026, 11).length === 35 &&
    date.monthMatrix(2026, 11)[0] === null &&
    date.monthMatrix(2026, 11)[2] === '2026-12-01'
);
ok('FREE_CREDITS = 7 (가입 시 무료 7회)', profile.FREE_CREDITS === 7 && cfg.FREE_CREDITS === 7, profile.FREE_CREDITS);

// ── 새 스타일 프로필: 몸무게·신발 사이즈·체형 6종·색상 다중·스타일 다중 ──
ok(
  'DEFAULT_PROFILE: 55kg · 240mm · 기본 체형 balanced · 배열형 colors/styles',
  profile.DEFAULT_PROFILE.weightKg === 55 &&
    profile.DEFAULT_PROFILE.shoeSize === 240 &&
    profile.DEFAULT_PROFILE.body === 'balanced' &&
    Array.isArray(profile.DEFAULT_PROFILE.colors) &&
    profile.DEFAULT_PROFILE.colors.length >= 1 &&
    Array.isArray(profile.DEFAULT_PROFILE.styles) &&
    profile.DEFAULT_PROFILE.styles.length >= 1,
  JSON.stringify(profile.DEFAULT_PROFILE)
);
ok(
  '옵션 개수: 체형 6종 · 평소 스타일 8종 · 색상 톤 5종 · 신발 220~265(5mm) 10개',
  profile.BODY_OPTIONS.length === 6 &&
    profile.STYLE_OPTIONS.length === 8 &&
    profile.COLOR_OPTIONS.length === 5 &&
    profile.SHOE_SIZE_OPTIONS.length === 10 &&
    profile.SHOE_SIZE_OPTIONS[0] === 220 &&
    profile.SHOE_SIZE_OPTIONS[9] === 265,
  `body=${profile.BODY_OPTIONS.length}, style=${profile.STYLE_OPTIONS.length}, color=${profile.COLOR_OPTIONS.length}, shoe=${profile.SHOE_SIZE_OPTIONS.join('/')}`
);
ok(
  '체형 6종 라벨',
  profile.BODY_OPTIONS.map((o) => o.label).join(' / ') ===
    '마른 · 슬림한 편 / 보통 · 균형 잡힌 편 / 상체가 통통한 편 / 하체가 통통한 편 / 전체적으로 통통한 편 / 플러스 사이즈',
  profile.BODY_OPTIONS.map((o) => o.id).join(',')
);
ok(
  '평소 스타일 8종 라벨',
  profile.STYLE_OPTIONS.map((o) => o.label).join(' / ') ===
    '럭셔리 · 페미닌 / 클래식 · 미니멀 / 시크 · 모던 / 이지 · 캐주얼 / 로맨틱 · 러블리 / 매니시 · 보이시 / 스포티 · 애슬레저 / 리조트 · 보헤미안'
);
ok(
  '선호 색상 5종 라벨',
  profile.COLOR_OPTIONS.map((o) => o.label).join(' / ') ===
    '무채색 / 뉴트럴 · 어스톤 / 파스텔 계열 / 고채도 · 비비드 / 딥 · 뮤트 톤'
);

// 옛 localStorage 프로필 마이그레이션
const legacyProfile = profile.normalizeProfile({
  height: 163,
  body: 'hourglass',
  style: 'luxury',
  accent: 'burgundy',
  ageGroup: '40s',
});
ok(
  '옛 프로필(body hourglass·style luxury·accent burgundy) → 새 형식으로 마이그레이션',
  legacyProfile.body === 'balanced' &&
    legacyProfile.styles.length === 1 &&
    legacyProfile.styles[0] === 'luxury' &&
    legacyProfile.colors.length === 1 &&
    legacyProfile.colors[0] === 'deep_mute' &&
    legacyProfile.weightKg === 55 &&
    legacyProfile.shoeSize === 240 &&
    legacyProfile.ageGroup === '40s',
  JSON.stringify(legacyProfile)
);
ok(
  '옛 체형·포인트 컬러 매핑 (petite→slim, pear→lower_curvy, straight→balanced, cobalt→비비드)',
  profile.normalizeBodyId('petite') === 'slim' &&
    profile.normalizeBodyId('hourglass') === 'balanced' &&
    profile.normalizeBodyId('pear') === 'lower_curvy' &&
    profile.normalizeBodyId('straight') === 'balanced' &&
    profile.normalizeColorTones(undefined, 'mono')[0] === 'achromatic' &&
    profile.normalizeColorTones(undefined, 'cobalt')[0] === 'vivid' &&
    profile.normalizeColorTones(undefined, 'emerald')[0] === 'deep_mute' &&
    profile.normalizeColorTones(undefined, 'burgundy')[0] === 'deep_mute' &&
    profile.colorLabel('mono') === '무채색' &&
    profile.colorLabel('cobalt') === '고채도 · 비비드' &&
    profile.colorLabel('emerald') === '딥 · 뮤트 톤'
);
const multiProfile = profile.normalizeProfile({
  height: 165,
  weightKg: 62,
  shoeSize: 245,
  body: 'upper_curvy',
  colors: ['neutral', 'pastel', 'neutral'],
  styles: ['classic', 'romantic', 'sporty'],
  ageGroup: '30s',
});
ok(
  '새 프로필 다중 선택(색상 2종·스타일 3종) 유지 · 중복 제거 · 몸무게/신발 반영',
  multiProfile.weightKg === 62 &&
    multiProfile.shoeSize === 245 &&
    multiProfile.body === 'upper_curvy' &&
    multiProfile.colors.join(',') === 'neutral,pastel' &&
    multiProfile.styles.join(',') === 'classic,romantic,sporty' &&
    multiProfile.ageGroup === '30s',
  JSON.stringify(multiProfile)
);
ok(
  '범위 보정: 몸무게 40~95 · 신발 220~265(5mm 반올림) · 키 150~178',
  profile.normalizeWeightKg(10) === 40 &&
    profile.normalizeWeightKg(200) === 95 &&
    profile.normalizeShoeSize(237) === 235 &&
    profile.normalizeShoeSize(300) === 265 &&
    profile.normalizeShoeSize(100) === 220 &&
    profile.normalizeHeight(120) === 150 &&
    profile.normalizeHeight(999) === 178
);
ok(
  '잘못된/빈 값도 기본값으로 안전 복구 · 콤마 문자열 목록 허용',
  JSON.stringify(profile.normalizeProfile(null)) === JSON.stringify(profile.DEFAULT_PROFILE) &&
    JSON.stringify(
      profile.normalizeProfile({ body: '이상한값', styles: ['없는스타일'], colors: ['없는색'] })
    ) === JSON.stringify(profile.DEFAULT_PROFILE) &&
    profile.normalizeStylePrefs('luxury,chic').join(',') === 'luxury,chic' &&
    profile.normalizeColorTones('neutral, vivid').join(',') === 'neutral,vivid'
);
ok(
  '프롬프트 힌트: 체형 6 · 스타일 8 · 색상 5 모두 있어요',
  profile.BODY_OPTIONS.every(
    (o) => typeof profile.BODY_PROMPT_HINT[o.id] === 'string' && profile.BODY_PROMPT_HINT[o.id].length > 0
  ) &&
    profile.STYLE_OPTIONS.every(
      (o) => typeof profile.STYLE_PROMPT_HINT[o.id] === 'string' && profile.STYLE_PROMPT_HINT[o.id].length > 0
    ) &&
    profile.COLOR_OPTIONS.every(
      (o) => typeof profile.COLOR_TONE_PROMPT_HINT[o.id] === 'string' && profile.COLOR_TONE_PROMPT_HINT[o.id].length > 0
    )
);
const monLook = looks.LOOK_MAP.mon;
const curvyTip = looks.personalTip(monLook, {
  ...profile.DEFAULT_PROFILE,
  height: 165,
  weightKg: 62,
  shoeSize: 245,
  body: 'curvy',
});
const multiTip = looks.personalTip(monLook, multiProfile);
ok(
  '맞춤 팁에 몸무게·신발 사이즈·새 체형·선호 색상/스타일 반영',
  curvyTip.includes('165cm') &&
    curvyTip.includes('62kg') &&
    curvyTip.includes('245mm') &&
    multiTip.includes('165cm') &&
    multiTip.includes('62kg'),
  curvyTip.slice(-70)
);

const r1 = rules.selectStylingRules({
  category: 'outer',
  garmentLabel: '블루종.jpg',
  occasion: 'daily',
  month: 1,
});
ok('블루종 outer → R01 최우선', r1[0].id === 'R01', r1.map((r) => r.id).join(','));
const r2 = rules.selectStylingRules({
  category: 'shoes',
  garmentLabel: '스니커즈.jpg',
  occasion: 'brunch',
  month: 4,
});
ok('스니커즈(shoes) → R02 선택', r2.some((r) => r.id === 'R02'), r2.map((r) => r.id).join(','));
const r2Legacy = rules.selectStylingRules({
  category: 'acc',
  garmentLabel: '스니커즈.jpg',
  occasion: 'brunch',
  month: 4,
});
ok('예전 acc 분류 요청 → 슈즈 룰 R02 유지', r2Legacy.some((r) => r.id === 'R02'), r2Legacy.map((r) => r.id).join(','));

// ── 옷장 분류 7종 분리 (아우터·상의·하의·슈즈·가방·주얼리·소품) ──
ok(
  '분류 순서 7종: 아우터·상의·하의·슈즈·가방·주얼리·소품',
  closet.CATEGORY_ORDER.join(',') === 'outer,top,bottom,shoes,bag,jewelry,props' &&
    closet.CATEGORY_ORDER.map((c) => closet.CAT_LABELS[c]).join('·') ===
      '아우터·상의·하의·슈즈·가방·주얼리·소품',
  closet.CATEGORY_ORDER.map((c) => closet.CAT_LABELS[c]).join('·')
);
ok(
  '기본 카탈로그 재배정: 토트백→가방 · 슬링백 힐→슈즈 · 머플러→소품 · 앵클 부츠→슈즈 · 뮬→슈즈',
  closet.SEEDED_CLOSET.find((i) => i.id === 'cat-a1').category === 'bag' &&
    closet.SEEDED_CLOSET.find((i) => i.id === 'cat-a2').category === 'shoes' &&
    closet.SEEDED_CLOSET.find((i) => i.id === 'cat-a3').category === 'props' &&
    closet.SEEDED_CLOSET.find((i) => i.id === 'cat-a4').category === 'shoes' &&
    closet.SEEDED_CLOSET.find((i) => i.id === 'seed-fur').category === 'shoes' &&
    closet.SEEDED_CLOSET.every((i) => closet.CATEGORY_ORDER.includes(i.category)),
  closet.SEEDED_CLOSET.filter((i) => ['bag', 'shoes', 'props'].includes(i.category))
    .map((i) => `${i.name}:${i.category}`)
    .join(' | ')
);
ok(
  '예전 acc 저장 옷 → 이름 키워드로 재분류 (토트백→가방, 부츠/힐/뮬→슈즈, 머플러→소품, 목걸이→주얼리, 모자→소품)',
  closet.normalizeClosetCategory('acc', '에스프레소 레더 토트백') === 'bag' &&
    closet.normalizeClosetCategory('acc', '블랙 첼시 앵클 부츠') === 'shoes' &&
    closet.normalizeClosetCategory('acc', '에스프레소 슬링백 힐') === 'shoes' &&
    closet.normalizeClosetCategory('acc', '퍼 벨벳 뮬 코디') === 'shoes' &&
    closet.normalizeClosetCategory('acc', '버건디 캐시미어 머플러') === 'props' &&
    closet.normalizeClosetCategory('acc', '골드 볼 목걸이') === 'jewelry' &&
    closet.normalizeClosetCategory('acc', '블랙 버킷햇 모자') === 'props' &&
    closet.normalizeClosetCategory('acc', '이름 모를 잡화') === 'props' &&
    closet.normalizeClosetCategory('shoes', '아무 이름') === 'shoes' &&
    closet.normalizeClosetCategory('props', '가방 고리형 키링') === 'props',
  ['토트백', '앵클 부츠', '슬링백 힐', '뮬', '머플러', '목걸이', '모자', '잡화'].map((n) => closet.normalizeClosetCategory('acc', n)).join(',')
);
ok(
  'normalizeClosetItems: 예전 acc 로 저장된 항목을 새 분류로 바꿔 준다',
  closet
    .normalizeClosetItems([
      { id: 'x1', source: 'owned', category: 'acc', name: '카멜 토트백', image: '', hex: '' },
      { id: 'x2', source: 'owned', category: 'acc', name: '실버 귀걸이', image: '', hex: '' },
      { id: 'x3', source: 'owned', category: 'acc', name: '니트 머플러', image: '', hex: '' },
    ])
    .map((i) => i.category)
    .join(',') === 'bag,jewelry,props'
);
const r3 = rules.selectStylingRules({
  category: 'outer',
  garmentLabel: '트위드 자켓.jpg',
  occasion: 'meeting',
  month: 12,
});
ok('겨울 회의 → R10 선택', r3.some((r) => r.id === 'R10'), r3.map((r) => r.id).join(','));

// 원아이템 3무드: 같은 '블루종' 한 장으로 무드마다 다른 코디 룰을 맨 앞에 둔다
const rFormal = rules.selectStylingRules({
  category: 'outer',
  garmentLabel: '블루종.jpg',
  occasion: 'daily',
  month: 12,
  styleMood: 'formal',
});
ok('3무드 formal → R15 우선', rFormal[0].id === 'R15', rFormal.map((r) => r.id).join(','));
const rSemi = rules.selectStylingRules({
  category: 'outer',
  garmentLabel: '블루종.jpg',
  occasion: 'daily',
  month: 12,
  styleMood: 'semi_casual',
});
ok('3무드 semi_casual → R16 우선', rSemi[0].id === 'R16', rSemi.map((r) => r.id).join(','));
const rCasual = rules.selectStylingRules({
  category: 'outer',
  garmentLabel: '블루종.jpg',
  occasion: 'daily',
  month: 12,
  styleMood: 'casual',
});
ok('3무드 casual → R17 우선', rCasual[0].id === 'R17', rCasual.map((r) => r.id).join(','));
ok(
  '3무드 프리셋 라벨 3종',
  rules.STYLE_MOODS.length === 3 &&
    rules.styleMoodLabel('formal') === '포멀 · 클래식' &&
    rules.styleMoodLabel('semi_casual') === '세미 캐주얼' &&
    rules.styleMoodLabel('casual') === '캐주얼',
  rules.STYLE_MOODS.map((m) => m.label).join(' / ')
);
ok(
  '정규화: 기본값 semi_casual · 잘못된 값 보정',
  rules.normalizeStyleMood(undefined) === 'semi_casual' &&
    rules.normalizeStyleMood('formal') === 'formal' &&
    rules.normalizeStyleMood('이상한값') === 'semi_casual'
);
const moodBlock = rules.buildStylingPromptBlock(rFormal, {
  season: 'winter',
  occasion: 'daily',
  accentLabel: '버건디',
  styleMood: 'formal',
});
ok(
  '프롬프트 블록에 STYLE MOOD + 무드 가이드',
  moodBlock.includes('STYLE MOOD') &&
    moodBlock.includes('포멀 · 클래식') &&
    moodBlock.includes('정장 스커트') &&
    moodBlock.includes('[R15]'),
  moodBlock.split('\n')[1]
);
const block = rules.buildStylingPromptBlock(r1, {
  season: 'winter',
  occasion: 'daily',
  accentLabel: '버건디',
});
ok(
  '프롬프트 블록에 STYLING RULEBOOK + R01 + 포인트 컬러',
  block.includes('STYLING RULEBOOK') && block.includes('[R01]') && block.includes('버건디'),
  block.split('\n')[0]
);
ok(
  '룰북 통계 (룰 21 · 컬러 5 · 연령대 4)',
  rules.STYLING_RULES.length === 21 &&
    rules.COLOR_PAIRING_RULES.length === 5 &&
    rules.stylingRulebookStats().ageGroups === 4,
  JSON.stringify(rules.stylingRulebookStats())
);

// 연령대별 코디 가이드: 나잇대에 따라 다른 룰을 맨 앞에 두고 프롬프트에 AGE GROUP을 넣는다
ok(
  '연령대 4종 라벨 (20대 / 30대 / 40대 / 50대+) · 기본값 40s',
  rules.AGE_GROUPS.length === 4 &&
    rules.AGE_GROUPS.map((g) => g.label).join(' / ') === '20대 / 30대 / 40대 / 50대+' &&
    rules.DEFAULT_AGE_GROUP === '40s' &&
    profile.DEFAULT_PROFILE.ageGroup === '40s' &&
    rules.AGE_GROUP_MAP['50s+'].ruleId === 'R21',
  rules.AGE_GROUPS.map((g) => `${g.label}→${g.ruleId}`).join(', ')
);
ok(
  '연령대 정규화: 빈 값 → 40s · 한글·기호 표기 보정',
  rules.normalizeAgeGroup(undefined) === '40s' &&
    rules.normalizeAgeGroup('20대') === '20s' &&
    rules.normalizeAgeGroup('30s') === '30s' &&
    rules.normalizeAgeGroup('40대') === '40s' &&
    rules.normalizeAgeGroup('50대+') === '50s+' &&
    rules.normalizeAgeGroup('50s+') === '50s+' &&
    rules.normalizeAgeGroup('이상한값') === '40s',
  [undefined, '20대', '30s', '40대', '50대+', '50s+', '이상한값']
    .map((v) => rules.normalizeAgeGroup(v))
    .join(',')
);
const ageRules = ['20s', '30s', '40s', '50s+'].map((ag) =>
  rules.selectStylingRules({
    category: 'outer',
    garmentLabel: '블루종.jpg',
    occasion: 'daily',
    month: 12,
    ageGroup: ag,
  })
);
ok(
  '연령대별 룰 우선 선택: 20s→R18 · 30s→R19 · 40s→R20 · 50s+→R21 (각 5개)',
  ageRules[0][0].id === 'R18' &&
    ageRules[1][0].id === 'R19' &&
    ageRules[2][0].id === 'R20' &&
    ageRules[3][0].id === 'R21' &&
    ageRules.every((list) => list.length === 5),
  ageRules.map((l) => l[0].id).join(', ')
);
const moodAge = rules.selectStylingRules({
  category: 'outer',
  garmentLabel: '블루종.jpg',
  occasion: 'daily',
  month: 12,
  styleMood: 'formal',
  ageGroup: '30s',
});
ok(
  '무드 + 연령대 동시 선택 → 무드 룰 다음 연령대 룰',
  moodAge[0].id === 'R15' &&
    moodAge[1].id === 'R19' &&
    new Set(moodAge.map((r) => r.id)).size === moodAge.length,
  moodAge.map((r) => r.id).join(',')
);
const ageBlock = rules.buildStylingPromptBlock(ageRules[0], {
  season: 'winter',
  occasion: 'daily',
  accentLabel: '버건디',
  ageGroup: '20s',
});
ok(
  '프롬프트 블록에 AGE GROUP + 연령대 가이드 + R18',
  ageBlock.includes('AGE GROUP SELECTED') &&
    ageBlock.includes('20대') &&
    ageBlock.includes('AGE 20s') &&
    ageBlock.includes('[R18]') &&
    ageBlock.includes('age: 20s'),
  ageBlock.split('\n')[1].slice(0, 60)
);

const base = looks.LOOK_MAP.mon;
const meetingLook = looks.getOccasionLook({ ...base, high: 9, low: -1 }, 'meeting', null);
ok(
  '일정 변환: 중요한 회의',
  meetingLook.theme.includes('IMPORTANT MEETING') && meetingLook.summary.includes('9°/-1°'),
  meetingLook.title
);
const custom = { id: 'custom_1', label: '전시회', short: '전시회', mood: 'point', custom: true };
const customLook = looks.getOccasionLook(base, custom.id, custom);
ok(
  '직접 추가 일정 변환 (화사·포인트 → 데이트 계열)',
  customLook.title.startsWith('전시회 · ') && customLook.theme.includes('CUSTOM DATE MOOD'),
  customLook.title
);
const tip = looks.personalTip(base, {
  height: 163,
  body: 'hourglass',
  style: 'luxury',
  accent: 'burgundy',
});
ok('맞춤 팁에 키 반영', tip.includes('163cm'), tip.slice(-36));
ok(
  '날씨 코드 해석',
  weather.describeWeather(61).glyph === 'droplet' &&
    weather.describeWeather(0).glyph === 'sun' &&
    weather.describeWeather(75).glyph === 'snow'
);
const cal = looks.getCalendarCandidates('meeting', null);
ok('캘린더 추천 코디 3안', cal.ids.length === 3 && cal.label === '럭셔리·포멀', cal.titles.join(' / '));

// 코디 캘린더 '코디 제안 바로 받기' 3모드 (내 옷장만 / 믹스매치 / 앱 제안)
const surgeryCtx = {
  dateKey: '2027-02-05',
  title: '성형수술',
  memo: '안경을 껴야 해서 캐주얼 코디. 편한 옷으로 부탁해',
  schedId: 'daily',
  customObj: null,
};
const toneInfo = outfit.resolveTone(surgeryCtx);
ok(
  '메모 키워드(수술·안경·캐주얼·편한) → 편안·캐주얼 톤',
  toneInfo.tone === 'comfort' &&
    toneInfo.memoDriven === true &&
    toneInfo.matched.includes('안경') &&
    toneInfo.matched.includes('수술') &&
    toneInfo.matched.includes('캐주얼'),
  `${toneInfo.tone} · ${toneInfo.matched.join('/')}`
);
const plainCtx = { ...surgeryCtx, title: '중요한 미팅', memo: '오전 계약 회의', schedId: 'daily' };
ok(
  '회의·계약 메모 → 단정·포멀 톤',
  outfit.resolveTone(plainCtx).tone === 'formal',
  outfit.resolveTone(plainCtx).tone
);

const closetPool = closet.SEEDED_CLOSET.filter(
  (i) => i.source === 'owned' || i.source === 'catalog'
);
const onlyCards = outfit.suggestFromCloset(closetPool, surgeryCtx);
ok(
  '① 내 옷장으로만 → 조합 3안 · 출처 배지 내 옷장',
  onlyCards.length === 3 && onlyCards.every((c) => c.mode === 'closet_only' && c.badge === '내 옷장'),
  onlyCards.map((c) => c.title).join(' / ')
);
ok(
  '① 내 옷장으로만 → 스크랩 제외 · 구성은 내 옷장(owned+catalog) 아이템만',
  onlyCards.every(
    (c) =>
      c.items.length > 0 &&
      c.items.every((it) => it.from === 'closet' && closetPool.some((p) => p.name === it.name))
  ) &&
    onlyCards.every((c) => c.items.every((it) => !it.name.includes('데이트 코디'))),
  onlyCards[0].items.map((it) => `${it.role}:${it.name}`).join(' | ')
);
ok(
  '① 내 옷장으로만 → 메모 반영 이유 · 3안 서로 다른 조합',
  onlyCards.every((c) => c.reason.includes('메모 반영')) &&
    new Set(onlyCards.map((c) => c.imgKey)).size === 3,
  onlyCards.map((c) => c.reason).join(' / ')
);
ok(
  '① 편안 키워드 → 첫 추천에 케이블 니트·데님·블루종 계열(힐 제외)',
  onlyCards[0].items.some((it) => it.name.includes('니트') || it.name.includes('데님') || it.name.includes('블루종')) &&
    onlyCards[0].items.every((it) => !it.name.includes('힐') && !it.name.includes('펌프스')),
  onlyCards[0].items.map((it) => it.name).join(', ')
);
ok('① 옷장이 비면 제안 0안', outfit.suggestFromCloset([], surgeryCtx).length === 0);

const mixCards = outfit.suggestMix(closetPool, surgeryCtx);
ok(
  '② 내 옷장 + 믹스매치 → 3안 · 배지 믹스매치 · 내 옷 1벌 고정 + 앱 카탈로그/룩북',
  mixCards.length === 3 &&
    mixCards.every((c) => c.mode === 'mix' && c.badge === '믹스매치') &&
    mixCards.every((c) => {
      const anchors = c.items.filter((it) => it.from === 'closet');
      const mixed = c.items.filter((it) => it.from === 'catalog' || it.from === 'lookbook');
      return anchors.length === 1 && mixed.length >= 2;
    }),
  mixCards.map((c) => c.title).join(' / ')
);
ok(
  '② 믹스매치 → 중심 아이템이 안마다 다름',
  new Set(mixCards.map((c) => c.items.find((it) => it.from === 'closet').name)).size === 3,
  mixCards.map((c) => c.items.find((it) => it.from === 'closet').name).join(' / ')
);
const oneItemMix = outfit.suggestMix([closetPool[0]], surgeryCtx);
ok(
  '② 내 옷이 1벌뿐이면 그 1벌을 중심으로 가능한 만큼 제안',
  oneItemMix.length >= 1 && oneItemMix[0].items.some((it) => it.from === 'closet'),
  `${oneItemMix.length}안`
);

const appCards = outfit.suggestAppOnly({ ...surgeryCtx, schedId: 'meeting', customObj: null });
ok(
  '③ 앱 코디 제안 → 룩북 3안 · 배지 앱 제안 · 룩북 커버',
  appCards.length === 3 &&
    appCards.every((c) => c.mode === 'app_only' && c.badge === '앱 제안' && c.coverKind === 'lookbook') &&
    appCards.every((c) => c.items.length === 5),
  appCards.map((c) => `${c.imgKey}:${c.title}`).join(' / ')
);
ok(
  '③ 앱 코디 제안 → 메모 편안 키워드면 편안 세트(sun/sat/tue)로 바꿔 제안',
  appCards[0].imgKey === 'sun' && appCards.every((c) => c.reason.includes('메모 반영')),
  appCards.map((c) => c.imgKey).join(',') + ' · ' + appCards[0].reason
);
const appMeeting = outfit.suggestAppOnly({ ...plainCtx, schedId: 'meeting', customObj: null });
ok(
  '③ 분위기(중요한 회의)만 있으면 기존 회의 추천 3안 유지(mon/wed/thu)',
  appMeeting.map((c) => c.imgKey).join(',') === 'mon,wed,thu' &&
    appMeeting[0].items.some((it) => it.name.includes('테일러드') || it.name.includes('슬랙스')),
  appMeeting.map((c) => c.imgKey).join(',')
);
ok(
  '모드 정규화: 잘못된 값 → app_only',
  outfit.normalizeOutfitMode(undefined) === 'app_only' &&
    outfit.normalizeOutfitMode('이상한값') === 'app_only' &&
    outfit.normalizeOutfitMode('closet_only') === 'closet_only' &&
    outfit.normalizeOutfitMode('mix') === 'mix' &&
    outfit.OUTFIT_MODES.length === 3,
  outfit.OUTFIT_MODES.map((m) => m.label).join(' / ')
);
ok(
  'suggestOutfits 모드 분기 3종',
  outfit.suggestOutfits('closet_only', closetPool, surgeryCtx).every((c) => c.mode === 'closet_only') &&
    outfit.suggestOutfits('mix', closetPool, surgeryCtx).every((c) => c.mode === 'mix') &&
    outfit.suggestOutfits('app_only', closetPool, surgeryCtx).every((c) => c.mode === 'app_only')
);

// ── 내 취향 스크랩 (스타일 프로필 > 좋아하는 코디 사진) ──
// localStorage 별도 키(sunday-edit:inspiration)에 최대 12장 · 사진만 올려도 바로 저장
const sampleScraps = [
  { id: 's1', src: 'data:image/jpeg;base64,AAA', note: '  캐시미어  코트 핏  ', createdAt: '2026-12-25T00:00:00.000Z' },
  { id: 's2', src: 'data:image/png;base64,BBB', note: 'x'.repeat(80) },
  { id: 'bad1', src: 'https://example.com/a.jpg', note: '외부 URL' },
  { id: 'bad2', note: '사진 없음' },
  null,
];
const scraps = inspiration.normalizeInspirationImages(sampleScraps);
ok(
  '취향 스크랩: 최대 12장 · 이미지 data URL만 유지 · 메모 정리(공백 정돈·40자 제한) · 잘못된 항목 제거',
  inspiration.INSPIRATION_MAX === 12 &&
    inspiration.INSPIRATION_MAX_SIDE === 640 &&
    inspiration.INSPIRATION_JPEG_QUALITY === 0.72 &&
    scraps.length === 2 &&
    scraps[0].id === 's1' &&
    scraps[0].note === '캐시미어 코트 핏' &&
    scraps[1].note.length === 40,
  `${scraps.length}장 · ${scraps.map((s) => s.note.length).join('/')}`
);
const manyScraps = inspiration.normalizeInspirationImages(
  Array.from({ length: 20 }, (_, i) => ({ id: `m${i}`, src: `data:image/jpeg;base64,${i}`, note: '' }))
);
ok('취향 스크랩: 20장을 넣어도 12장까지만 보관', manyScraps.length === 12, manyScraps.length);
ok(
  '취향 스크랩: 카운트 라벨 "N / 12" · 남은 장수 · 빈/잘못된 저장값 안전 처리',
  inspiration.inspirationCountLabel(3) === '3 / 12' &&
    inspiration.inspirationCountLabel(99) === '12 / 12' &&
    inspiration.inspirationCountLabel(-1) === '0 / 12' &&
    inspiration.inspirationRemaining(10) === 2 &&
    inspiration.normalizeInspirationImages(null).length === 0 &&
    inspiration.normalizeInspirationImages('이상한값').length === 0,
  inspiration.inspirationCountLabel(3)
);
const scrapBlock = inspiration.buildInspirationPromptBlock(scraps);
ok(
  '취향 스크랩: AI 프롬프트 블록에 장수·메모 포함 · 빈 목록이면 빈 문자열',
  scrapBlock.includes('2 inspiration photos') &&
    scrapBlock.includes('캐시미어 코트 핏') &&
    inspiration.buildInspirationPromptBlock([]) === '',
  scrapBlock.split('\n')[0]
);
ok(
  '기존 스타일 프로필과 분리: normalizeProfile 은 취향 스크랩 키를 넣지 않고 기존 저장값을 그대로 둔다',
  !('inspirationImages' in profile.normalizeProfile({ ...profile.DEFAULT_PROFILE, inspirationImages: ['x'] })) &&
    JSON.stringify(profile.normalizeProfile(profile.DEFAULT_PROFILE)) === JSON.stringify(profile.DEFAULT_PROFILE) &&
    JSON.stringify(profile.normalizeProfile(multiProfile)) === JSON.stringify(multiProfile),
  Object.keys(profile.normalizeProfile({ ...profile.DEFAULT_PROFILE, inspirationImages: ['x'] })).join(',')
);
ok(
  '코디 제안 컨텍스트에 취향 스크랩 장수(선택)를 실어도 기존 추천이 그대로다',
  JSON.stringify(outfit.suggestOutfits('app_only', closetPool, { ...surgeryCtx, inspirationCount: 3 }, 3).map((c) => c.imgKey)) ===
    JSON.stringify(outfit.suggestOutfits('app_only', closetPool, surgeryCtx, 3).map((c) => c.imgKey)),
  outfit.suggestOutfits('app_only', closetPool, { ...surgeryCtx, inspirationCount: 3 }, 3)[0].imgKey
);

console.log(failed === 0 ? '\nALL LOGIC CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
