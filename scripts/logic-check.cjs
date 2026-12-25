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

const r1 = rules.selectStylingRules({
  category: 'outer',
  garmentLabel: '블루종.jpg',
  occasion: 'daily',
  month: 1,
});
ok('블루종 outer → R01 최우선', r1[0].id === 'R01', r1.map((r) => r.id).join(','));
const r2 = rules.selectStylingRules({
  category: 'acc',
  garmentLabel: '스니커즈.jpg',
  occasion: 'brunch',
  month: 4,
});
ok('스니커즈 → R02 선택', r2.some((r) => r.id === 'R02'), r2.map((r) => r.id).join(','));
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

console.log(failed === 0 ? '\nALL LOGIC CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
