# SUNDAY EDIT — 2단계 베타 웹앱 (PWA)

> **“매일 아침, 오늘 뭐 입지?” — 일요일마다 내 날씨·일정·체형·옷장으로 완성하는 럭셔리 AI 스타일리스트**

---

## 0. 이게 뭔가요? (비개발자용 3줄 요약)

- **베타 웹앱 = 플레이스토어에 정식 출시하기 전, 링크만 누르면 폰에서 바로 써 볼 수 있는 시험판**이에요. 앱을 설치하지 않아도 되고, 폰 브라우저에서 “홈 화면에 추가”를 누르면 진짜 앱처럼 아이콘이 생겨요. (이런 웹앱을 **PWA**라고 불러요.)
- 지금은 **파일을 폰/PC에 저장하지 않아요.** 내 옷장·캘린더 메모·찜한 코디·크레딧은 그 사람 폰 브라우저 안(`localStorage`)에만 조용히 저장돼요. (그래서 가입·로그인도 아직 없어요.)
- **3월 정식 출시 로드맵**
  1. **지금 (12월)** — 베타 웹앱 완성 · 지인 30~50명에게 링크 공유해 반응 보기
  2. **1~2월** — **스타일링 룰북(코디 공식 DB) 축적** (`src/data/stylingRules.ts`) → 앱이 똑똑해짐
  3. **3월** — Google Play 정식 출시 (Android `.aab` + 로그인/DB + 인앱결제)

### 지금 들어 있는 4개 탭

| 탭 | 할 수 있는 것 |
|---|---|
| **주간 에딧** | 다음 주 월~일 7일 코디 카드. 부산 날씨 예보(Open-Meteo) · 이날의 특별 일정(중요한 회의·외부 미팅·데이트·지인 술자리·격식/행사·직접 추가) · 고스트 마네킹 이미지 · 컬러 스와치 · 아이템 리스트 · **찜하기** · 저장/공유(출처 워터마크) · **청담제시 바로구매 링크 슬롯** |
| **코디 캘린더** | 달력 월 이동, 날짜별 일정 제목·원하는 분위기(5종 + 직접 추가)·코디 다이어리 메모·**코디 제안 바로 받기 3모드**(내 옷장으로만 / 내 옷장 + 믹스매치 / 앱 코디 제안)·메모 키워드(캐주얼·안경·편한·병원·수술 등) 반영 추천 3안 저장 |
| **내 옷장** | 옷 사진 올리기(미리보기) → **3무드 선택(포멀 · 클래식 / 세미 캐주얼 / 캐주얼) AI 고스트 마네킹 풀코디 보드 변환** · 저장/공유 · 분류 선택 후 사진·이름 확인 → **내 옷장에 저장** · 내 옷장/스크랩북 분리 보관 · 최근 보드 |
| **내 프로필** | 키·체형·평소 스타일·포인트 컬러 · **AI 변환 크레딧 잔여량(가입 시 무료 7회 = 일주일 7벌 체험)** · 스타일링 룰북 현황 |

### 무료 크레딧 안내
- 가입 시 **무료 7회** (일주일 7벌 체험 컨셉). AI 보드 변환 1회 = 크레딧 1회.
- 변환이 **실패했거나 AI 키가 아직 없을 때는 차감되지 않아요.**
- 숫자는 `src/lib/appConfig.ts` 의 `FREE_CREDITS` 한 곳에서 바꿀 수 있어요.

### 앱 이름 바꾸기 (한 줄만 고치면 돼요)
`src/lib/appConfig.ts` 맨 위의 `APP_NAME` 만 바꾸고 저장하세요.

```ts
export const APP_NAME = 'SUNDAY EDIT';   // ← 여기 한 줄!
```

바뀌는 곳: 화면 상단 로고 · 브라우저 탭 제목 · PWA 홈 화면 앱 이름(`public/manifest.json`, `npm run dev/build` 때 `scripts/sync-manifest.mjs` 가 자동으로 다시 씀) · 이미지에 찍히는 출처 워터마크.

---

## 1. 폴더 구조 한눈에 보기

```
apps/sunday-edit-web/
├─ public/
│  ├─ manifest.json            ← PWA 매니페스트 (홈 화면 앱 이름·아이콘)
│  ├─ sw.js                    ← 서비스 워커 (오프라인 캐시)
│  ├─ icons/                   ← 앱 아이콘 (192·512·maskable·apple-touch)
│  └─ images/                  ← 고스트 마네킹 보드 7종 + 기본 카탈로그 16종
├─ scripts/sync-manifest.mjs   ← APP_NAME → manifest.json 자동 반영
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx            ← 메타데이터·폰트·PWA 연결
│  │  ├─ page.tsx              ← 앱 진입점
│  │  ├─ globals.css           ← 아트지 배경·먹색 잉크·버건디 토큰
│  │  └─ api/
│  │     ├─ weather/route.ts          ← Open-Meteo 부산 7일(최대 16일) 예보
│  │     └─ generate-board/route.ts   ← 옷 사진 → 고스트 마네킹 보드 (AI 프롬프트 조립)
│  ├─ components/              ← 4개 탭 UI (WeeklyEdit · CalendarTab · ClosetTab · ProfileTab 등)
│  ├─ data/
│  │  └─ stylingRules.ts       ← ★ 스타일링 룰북(코디 공식 DB) — 1~2월 내내 여기에 축적!
│  └─ lib/
│     ├─ appConfig.ts          ← ★ 앱 이름·크레딧 등 단일 설정
│     ├─ looks.ts              ← 7일 기본 룩 · 일정별 코디 변환 로직
│     ├─ date.ts / weather.ts  ← 날짜 계산 · 날씨 코드 해석
│     ├─ api.ts / image.ts     ← 서버 API 호출 · 사진 압축/변환
│     ├─ brand.ts / storage.ts ← 워터마크 저장·공유 · localStorage 래퍼
│     └─ types.ts
├─ .env.example                ← 환경변수 예시 (복사해서 .env.local 로)
├─ capacitor.config.example.ts ← 나중에 Play 앱으로 감쌀 때 쓰는 예시
└─ package.json
```

---

## 2. ① 로컬에서 실행하기 (내 PC에서 먼저 보기)

**준비물:** [Node.js 20 LTS](https://nodejs.org/ko) (설치 파일 받아서 “다음”만 누르면 돼요)

```bash
# 1) 이 폴더로 이동
cd apps/sunday-edit-web

# 2) 필요한 부품 내려받기 (처음 한 번, 1~2분)
npm install

# 3) 환경변수 파일 만들기 (비워 둔 채로도 실행됩니다!)
cp .env.example .env.local        # Windows 는: copy .env.example .env.local

# 4) 개발 서버 켜기
npm run dev
```

→ 브라우저에서 **http://localhost:3000** 을 열면 앱이 보여요.

- **같은 와이파이의 폰에서 보기:** PC의 내부 IP 주소(예: `192.168.0.12`)를 알아내서 폰 브라우저에 `http://192.168.0.12:3000` 입력.
- **실제 배포용 빌드 확인:**

  ```bash
  npm run build && npm start
  ```

  (`npm run dev` 와 `npm run build` 는 시작할 때 `scripts/sync-manifest.mjs` 가 앱 이름을 매니페스트에 자동 반영해요.)

> 팁: Node 가 처음이면 `npm` 명령을 터미널(Windows: 명령 프롬프트 또는 PowerShell)에 그대로 붙여넣으면 돼요.

---

## 3. ② Vercel 에 무료로 배포하기 (링크 만들기)

Vercel 은 Next.js 만든 회사가 운영하는 무료 웹 호스팅이에요. 지금은 무료(Hobby) 플랜으로 충분해요.

1. **GitHub 에 코드 올리기** — [github.com](https://github.com) 로그인 → 오른쪽 위 **+** → **New repository** → 이름 `sunday-edit-web` → **Create repository**. 그다음 이 폴더에서:

   ```bash
   git init
   git add .
   git commit -m "SUNDAY EDIT beta web app"
   git branch -M main
   git remote add origin https://github.com/내아이디/sunday-edit-web.git
   git push -u origin main
   ```

   (`.env.local` 은 `.gitignore` 에 들어 있어서 **API 키는 절대 GitHub 에 올라가지 않아요.**)

2. **Vercel 가입** — [vercel.com](https://vercel.com) → **Sign Up** → **Continue with GitHub**.
3. **프로젝트 만들기** — **Add New… → Project** → `sunday-edit-web` 저장소 **Import**.
   - Framework Preset: **Next.js** (자동으로 잡혀요)
   - Build Command / Output: 건드리지 말고 그대로
   - **Environment Variables** 는 ③ 을 보고 나중에 넣어도 돼요. (키 없이도 배포되고, 앱은 예시 보드로 동작해요.)
4. **Deploy** 누르고 1~2분 기다리면 `https://sunday-edit-web-xxxx.vercel.app` 주소가 나와요.
5. **폰에서 열기** → 브라우저 메뉴(⋮ 또는 공유) → **홈 화면에 추가** → 아이콘이 생기고 진짜 앱처럼 열려요!
6. 나중에 코드를 고칠 때는 `git push` 만 하면 Vercel 이 자동으로 다시 배포해요.

> 카톡·인스타로 링크를 보낼 때는 미리보기 제목이 예쁘게 나오도록 Vercel → Settings → Environment Variables 에 `NEXT_PUBLIC_SITE_URL = https://내주소.vercel.app` 을 넣어 주면 좋아요.

---

## 4. ③ AI API 키 연결하기 (내 옷 사진 → 고스트 마네킹 보드)

키가 없으면 앱은 **“아직 AI 키가 연결되지 않았어요”** 안내와 함께 **예시 보드**를 보여 줘요. (크레딧도 차감하지 않아요.) 키를 넣으면 진짜 변환이 시작돼요.

### 방법 A — OpenAI (기본값)
1. [platform.openai.com/api-keys](https://platform.openai.com/api-keys) 가입 → **Create new secret key** → `sk-...` 복사
2. 결제(Billing) 메뉴에서 소액(예: $5) 충전 — gpt-image-1 은 유료예요.
3. Vercel → 내 프로젝트 → **Settings → Environment Variables** 에 추가:

   | 이름 | 값 |
   |---|---|
   | `AI_IMAGE_PROVIDER` | `openai` |
   | `AI_IMAGE_API_KEY` | `sk-...` |
   | `AI_IMAGE_MODEL` | (비워 둠 → `gpt-image-1`) |
   | `AI_IMAGE_SIZE` | `1024x1536` (선택, 세로형 보드) |

4. **Deployments → 최신 배포 → ⋯ → Redeploy** (환경변수를 바꾸면 재배포해야 적용돼요)
5. 앱 → **내 옷장** → 사진 올리기 → [AI 고스트 마네킹 보드로 변환]

### 방법 B — Google Gemini (대안)
1. [aistudio.google.com/apikey](https://aistudio.google.com/apikey) 에서 **Get API key**
2. 같은 환경변수에:

   | 이름 | 값 |
   |---|---|
   | `AI_IMAGE_PROVIDER` | `gemini` |
   | `AI_IMAGE_API_KEY` | 내 Gemini 키 |
   | `AI_IMAGE_MODEL` | (비워 둠 → `gemini-2.5-flash-image`) |

### 로컬에서 키를 넣을 땐?
`.env.local` 파일에 같은 이름으로 넣고 `npm run dev` 를 다시 켜면 돼요. 예시:

```env
AI_IMAGE_PROVIDER=openai
AI_IMAGE_API_KEY=sk-xxxxxxxx
AI_IMAGE_SIZE=1024x1536
```

### 비용 감각 (참고용 · 실제 요금·환율에 따라 달라져요)
- OpenAI `gpt-image-1` 세로형 1장 ≈ **50~150원대** 수준으로 알려져 있어요(품질·크기 옵션에 따라 다름).
- 베타 30명 × 무료 7회 = 210장 → **대략 1~3만 원대**로 예상돼요. (`quality=medium`, `1024x1536` 기준)
- `AI_IMAGE_QUALITY` 환경변수로 `low` / `medium` / `high` 조절 가능(기본 `medium`).
- 월 한도(Usage limit)를 OpenAI 대시보드에서 꼭 걸어 두세요.

### 개발자용 자체 점검 명령 (선택)
```bash
npm run typecheck          # TypeScript 타입 오류 확인
npm run check:logic        # 날짜 계산·크레딧 7회·룰북 선택 등 핵심 로직 셀프 체크
python3 scripts/verify-static.py   # manifest·import·이미지 경로 등 정적 점검 (Node 없이도 가능)
```

### 동작 확인
- 키 상태: 브라우저에서 `https://내주소.vercel.app/api/generate-board` 를 열면 `configured: true/false` 가 보여요.
- 날씨: `https://내주소.vercel.app/api/weather?days=7` → 부산 7일 예보 JSON (Open-Meteo, **API 키 불필요**).

### 청담제시 바로구매 링크 슬롯 (선택)
`NEXT_PUBLIC_SMARTSTORE_URL` 에 스마트스토어 주소를 넣으면 주간 에딧의 **“SHOP THE EDIT · 청담제시 → 바로 구매”** 버튼이 그 주소로 연결돼요. 비어 있으면 “링크 준비 중”으로 보여요.

---

## 5. ④ 나중에 Google Play 앱(`.aab`)으로 빌드하기 (Capacitor)

> **언제 하나요?** 3단계(3월 정식 출시) 때. 지금은 몰라도 괜찮아요. 아래는 나중에 그대로 따라 하면 되는 순서예요.

### 먼저 알아 둘 것
- **Google Play 개발자 계정**은 **$25(약 3.5만 원, 평생 1회)** 이에요. [play.google.com/console](https://play.google.com/console)
- 개인 개발자 계정은 처음 정식 출시 전에 **비공개 테스트(테스터 12명, 14일)** 를 거쳐야 해요. (2024년 이후 구글 정책 — 최신 기준은 Play Console 안내 확인)
- Play Console 에 **개인정보처리방침 URL**과 **데이터 보안(Data safety) 설문**이 필요해요.
- 정식 출시 전에 로그인(Supabase)·인앱결제(Play Billing)·약관을 붙이는 작업이 남아 있어요.

### 준비물
- Node.js 20+, **Android Studio** (최신), **JDK 17** (Android Studio 에 포함)
- 배포된 Vercel 주소 (②에서 만든 것)

### 순서
```bash
cd apps/sunday-edit-web

# 1) Capacitor 설치 (앱 껍데기)
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli

# 2) 설정 파일 만들기
#    capacitor.config.example.ts 를 복사해서 capacitor.config.ts 로 저장한 뒤
#    appId(예: com.sundayedit.app)와 server.url(내 Vercel 주소)을 실제 값으로 수정
cp capacitor.config.example.ts capacitor.config.ts

# 3) Android 프로젝트 생성
npx cap add android
npx cap sync android

# 4) Android Studio 열기
npx cap open android
```

Android Studio 안에서:
1. 상단 메뉴 **Build → Generate Signed Bundle / APK…**
2. **Android App Bundle** 선택 → **Next**
3. **Create new…** 로 키스토어(keystore) 파일을 만들고 **비밀번호·경로를 꼭 따로 기록해 둬요.** (잃어버리면 업데이트를 못 올려요!)
4. **release** 선택 → **Create** → 완료되면 `android/app/release/app-release.aab` 파일이 생겨요.
5. **Play Console → 내 앱 → 프로덕션 → 새 버전 만들기** → 그 `.aab` 파일 업로드 → 출시 검토 요청.

> 왜 `server.url` 방식인가요? 이 앱의 AI 변환·날씨는 Next.js **서버(`/api`)** 에서 처리해요. 앱 껍데기가 배포된 웹앱 주소를 그대로 불러오면, 서버 코드를 앱에 다시 넣을 필요 없이 **웹과 똑같이 최신 버전으로** 동작해요. 나중에 오프라인 완전 번들(정적 `output: 'export'` + 별도 API 주소)로 바꿀 수도 있어요.
>
> Play 스토어에 올리기 전에 `capacitor.config.ts` 의 `appName` 도 바꿔야 해요 (앱 이름을 바꿨다면!).

---

## 6. ★ 1~2월 핵심 작업: 스타일링 룰북(코디 공식 DB) 쌓기

**`src/data/stylingRules.ts`** 가 이 앱의 두뇌이자 가장 큰 경쟁력이에요.
사용자가 직접 예로 든 공식이 이미 씨앗 데이터로 들어 있어요:

- **R01** 블루종 × 와이드 아이보리 팬츠 → 아이보리 웨스턴/앵글 부츠 매칭
- **R02** 스니커즈 착용 시 → 가방 컬러를 스니커즈 톤과 매칭
- R03 롱코트 × 터틀넥 · R04 숏패딩·무스탕 → 슬림 하의 · R05 트위드 × 데님 · R06 포인트 컬러 한 군데 · R07 와이드 팬츠 · R08 미디 스커트 × 롱부츠 · R09 비 오는 날 · R10 중요한 회의 · R11 가방·슈즈 톤 매칭 · R12 저녁 모임 · R13 격식·행사 · R14 여름 … (총 14개 룰 + 컬러 조합 5개)

### 동작 방식
1. 앱이 `POST /api/generate-board` 로 옷 사진·옷 종류·일정·프로필을 보냄
2. 서버(`src/app/api/generate-board/route.ts`)가 `selectStylingRules()` 로 **지금 조건(계절·일정·옷 종류·사진 이름 키워드)에 맞는 룰을 최대 5개 선택**
3. `buildStylingPromptBlock()` 이 그 룰들을 **AI 이미지 프롬프트의 `STYLING RULEBOOK` 블록**에 자동으로 넣음
4. 결과 화면에 **“적용된 스타일링 룰북”** 으로 어떤 룰이 쓰였는지 보여 줌

### 새 룰 추가하는 법 (코드 한 줄도 안 건드려도 돼요)
`src/data/stylingRules.ts` 의 `STYLING_RULES` 배열에 객체 하나만 붙여 넣으세요:

```ts
{
  id: 'R15',
  title: '가죽 자켓 × 슬랙스 → 앵클부츠',
  formula: '블랙 레더 자켓 + 차콜 슬랙스 → 블랙 앵클부츠',
  logic: '가죽의 광택과 매트한 슬랙스의 질감 대비가 시크한 중심을 만든다.',
  heroCategories: ['outer'],
  keywords: ['가죽', '레더', 'jacket'],      // 사진 파일 이름에서 찾을 단어
  occasions: ['date', 'drinks'],             // 어울리는 일정
  seasons: ['autumn', 'winter'],             // 계절
  palette: [
    { name: '블랙', hex: '#191918' },
    { name: '차콜', hex: '#383635' },
  ],
  promptHint: 'Pair the leather jacket with charcoal tailored trousers and black ankle boots; keep the palette dark and tonal.',
  priority: 2,                               // 1(중요) ~ 5
},
```

저장 → `git push` → Vercel 자동 배포 → **다음 변환부터 바로 반영**돼요.

### 1~2월 축적 캘린더(예시)
| 시기 | 할 일 |
|---|---|
| 1월 1~2주 | 실제 판매·고객 반응 좋은 코디 30개를 R15~R44 로 정리 (상의·하의·신발·가방·액세서리 공식) |
| 1월 3~4주 | 계절·체형·일정별 조합 보강, 컬러 하모니(`COLOR_PAIRING_RULES`) 확장 |
| 2월 1~2주 | "이 옷엔 이 신발" 룰 품질 점검 — 실제 변환 결과를 보며 `promptHint` 다듬기 |
| 2월 3~4주 | 정식 출시용 테스트(테스터 12명·14일) + 서버 DB(Supabase)로 옮길지 결정 |

> 룰이 많아져도 `selectStylingRules()` 가 점수순으로 가장 잘 맞는 것만 골라 프롬프트에 넣기 때문에, **룰북이 커질수록 결과가 더 정교해져요.**

---

## 7. 자주 겪는 문제 (FAQ)

- **AI 변환을 눌렀는데 예시 보드가 나와요** → `AI_IMAGE_API_KEY` 가 비어 있거나, 환경변수 추가 후 **Redeploy** 를 안 한 거예요. `/api/generate-board` 를 열어 `configured: true` 인지 확인.
- **날씨가 안 떠요** → `/api/weather` 가 `ok: true` 인지 확인. 인터넷이 없거나 Open-Meteo 가 응답을 못 하면 에디토리얼 기본 기온으로 보여 줘요.
- **사진 저장이 안 돼요(특히 아이폰)** → “저장”을 누르면 다운로드 폴더에 저장돼요. 카톡·인스타로 보내려면 **공유**를 누르세요(지원 브라우저에선 공유 창이 열려요).
- **크레딧을 처음 7회로 되돌리고 싶어요(테스트)** → 브라우저 → 설정 → 사이트 데이터 지우기. 또는 개발자 도구 → Application → Local Storage → `sunday-edit:credits` 삭제. (베타는 기기 저장 방식이에요)
- **최근 보드가 안 보여요** → 저장 용량을 아끼려 최근 6장까지만, 720px로 줄여 기기에 저장해요.
- **앱 이름을 바꿨는데 홈 화면 이름이 그대로예요** → `npm run dev`/`build` 를 다시 실행해 `public/manifest.json` 을 갱신하고, 폰에서는 홈 화면 아이콘을 지웠다가 다시 추가하세요.

---

## 8. 이번 베타의 한계 & 다음 단계

| 지금 (베타 웹앱) | 3월 정식 출시 전에 붙일 것 |
|---|---|
| 로그인 없이 기기(`localStorage`)에만 저장 | Supabase 로그인·DB·사진 저장(기기 바뀌어도 이어짐) |
| 무료 크레딧 7회 고정 | 유료 구독·크레딧(웹: 토스페이먼츠 / 앱: Google Play 인앱결제) |
| 청담제시 링크 슬롯(준비 중) | 상품별 제휴·바로구매 링크 연결 |
| 스타일링 룰북 14개 씨앗 | 1~2월 동안 룰북 수십~수백 개로 확장 |

---

## 9. 다음에 준비하면 되는 것 3가지

1. **AI API 키** — OpenAI (`AI_IMAGE_API_KEY`) 또는 Gemini. (없어도 앱은 예시 보드로 동작해요)
2. **배포 계정** — Vercel 계정(무료, GitHub 로그인) → 링크 발급 → 지인에게 공유
3. **Google Play 개발자 계정** — $25 1회 결제 (3월 정식 출시 때 필요)

문의·수정은 언제든 편하게 요청해 주세요. 🖤
