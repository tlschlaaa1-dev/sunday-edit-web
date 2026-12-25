import { NextRequest, NextResponse } from 'next/server';
import { APP_NAME, FREE_CREDITS, EXAMPLE_BOARD } from '@/lib/appConfig';
import {
  BODY_PROMPT_HINT,
  COLOR_TONE_PROMPT_HINT,
  STYLE_PROMPT_HINT,
  bodyLabel,
  colorLabel,
  colorListLabel,
  normalizeBodyId,
  normalizeColorTones,
  normalizeHeight,
  normalizeShoeSize,
  normalizeStylePrefs,
  normalizeWeightKg,
  styleLabel,
} from '@/lib/profile';
import {
  AGE_GROUPS,
  STYLING_RULES,
  STYLE_MOODS,
  ageGroupLabel,
  ageGroupPreset,
  buildStylingPromptBlock,
  normalizeAgeGroup,
  normalizeStyleMood,
  seasonOfMonth,
  selectStylingRules,
  styleMoodPreset,
  stylingRulebookStats,
  type StylingCategory,
} from '@/data/stylingRules';
import type { AgeGroupId, BodyId, ColorToneId, StyleMoodId, StylePrefId } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

// ─────────────────────────────────────────────────────────────
// POST /api/generate-board
//   입력: multipart/form-data (image 파일 + styles·occasion·body·height·weightKg·shoeSize·colors·category·garmentLabel·styleMood·ageGroup)
//         또는 JSON { image: "data:image/...;base64,..." | base64, ... }
//         * 예전 요청의 단일 style·accent 값도 자동 매핑 (하위 호환)
//   styles: 평소 스타일 8종 중 여러 개 (콤마 구분)
//   colors: 선호 색상 톤 5종 중 여러 개 (콤마 구분)
//   styleMood: formal | semi_casual | casual (기본값 semi_casual) — 원아이템 3무드 선택
//   ageGroup: 20s | 30s | 40s | 50s+ (기본값 40s) — 프로필 연령대별 코디 가이드
//   환경변수: AI_IMAGE_API_KEY (필수) · AI_IMAGE_PROVIDER (openai|gemini)
//             AI_IMAGE_MODEL (선택) · AI_IMAGE_SIZE (선택, openai)
//   키가 없으면 503 + AI_NOT_CONFIGURED JSON → 앱은 예시 보드로 대체 동작
//
//   ★ 스타일링 룰북: src/data/stylingRules.ts 의 STYLING_RULES·COLOR_PAIRING_RULES 를
//     자동으로 읽어, 요청 조건(카테고리·일정·계절·포인트 컬러)에 맞는 룰을 골라
//     이미지 생성 프롬프트의 STYLING RULEBOOK 블록에 넣는다. (룰이 늘면 자동 반영)
// ─────────────────────────────────────────────────────────────

type Provider = 'openai' | 'gemini';

const DEFAULT_MODELS: Record<Provider, string> = {
  openai: 'gpt-image-1',
  gemini: 'gemini-2.5-flash-image',
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_RULES_IN_PROMPT = 5;

const OCCASION_PROMPT: Record<string, string> = {
  daily: 'everyday elegant day look',
  meeting: 'important business meeting — confident, polished, trustworthy',
  client: 'client meeting — approachable yet professional first impression',
  date: 'romantic date — soft, feminine, refined',
  drinks: 'evening drinks with friends — chic, warm, photo-ready indoors',
  formal: 'formal ceremony or event — graceful and photo-ready',
  brunch: 'relaxed weekend brunch — effortless elegance',
};

const CATEGORY_PROMPT: Record<string, string> = {
  outer: 'the uploaded photo shows an outerwear piece — make it the hero outer layer',
  top: 'the uploaded photo shows a top or knit — make it the hero inner/top piece',
  bottom: 'the uploaded photo shows a bottom (trousers, skirt or denim) — make it the hero bottom piece',
  shoes: 'the uploaded photo shows shoes or boots — make them the hero footwear and build the outfit around their tone',
  bag: 'the uploaded photo shows a bag — make it the hero bag and build the outfit around its tone',
  jewelry: 'the uploaded photo shows jewelry (necklace, earrings, ring, bracelet or watch) — style it as the hero accent near the face and build the outfit around its tone',
  props: 'the uploaded photo shows a fashion accessory such as a hat, scarf, muffler, belt, sunglasses or socks — style it as the hero accessory and build the outfit around its tone',
};

interface RuntimeConfig {
  apiKey: string;
  provider: Provider;
  model: string;
  size: string;
}

function getConfig(): RuntimeConfig {
  const apiKey = (process.env.AI_IMAGE_API_KEY || '').trim();
  const rawProvider = (process.env.AI_IMAGE_PROVIDER || 'openai').trim().toLowerCase();
  const provider: Provider = rawProvider === 'gemini' ? 'gemini' : 'openai';
  const model = (process.env.AI_IMAGE_MODEL || '').trim() || DEFAULT_MODELS[provider];
  const size = (process.env.AI_IMAGE_SIZE || '1024x1536').trim();
  return { apiKey, provider, model, size };
}

function errorJson(
  error: string,
  message: string,
  status: number,
  extra: Record<string, unknown> = {}
) {
  return NextResponse.json(
    { ok: false, error, message, ...extra },
    { status, headers: { 'Cache-Control': 'no-store' } }
  );
}

class ProviderError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
  }
}

interface ParsedInput {
  imageBuffer: Buffer;
  mimeType: string;
  styles: StylePrefId[];
  occasion: string;
  body: BodyId;
  height: number;
  weightKg: number;
  shoeSize: number;
  colors: ColorToneId[];
  category: string;
  garmentLabel: string;
  styleMood: StyleMoodId;
  ageGroup: AgeGroupId;
}

/** 요청에서 읽은 프로필 원본값 (예전 단일 style·accent 포함) */
interface RawProfileFields {
  styles?: unknown;
  style?: unknown;
  occasion?: unknown;
  body?: unknown;
  height?: unknown;
  weightKg?: unknown;
  shoeSize?: unknown;
  colors?: unknown;
  accent?: unknown;
  category?: unknown;
  garmentLabel?: unknown;
  styleMood?: unknown;
  ageGroup?: unknown;
}

// ── GET: 키 연결 상태·룰북 현황 확인 (앱·배포 점검용) ──────────
export async function GET() {
  const cfg = getConfig();
  const stats = stylingRulebookStats();
  return NextResponse.json(
    {
      ok: true,
      configured: Boolean(cfg.apiKey),
      provider: cfg.provider,
      model: cfg.model,
      providers: ['openai', 'gemini'],
      freeTrialCredits: FREE_CREDITS, // 가입 시 무료 7회 (일주일 7벌 체험)
      stylingRulebook: { ...stats, rules: STYLING_RULES.length },
      styleMoods: STYLE_MOODS.map((m) => ({ id: m.id, label: m.label, summary: m.summary })),
      ageGroups: AGE_GROUPS.map((g) => ({ id: g.id, label: g.label, summary: g.summary, ruleId: g.ruleId })),
      message: cfg.apiKey
        ? 'AI 이미지 생성 키가 연결되어 있어요.'
        : 'AI_IMAGE_API_KEY 가 아직 설정되지 않았어요. 설정하면 내 옷 사진이 고스트 마네킹 보드로 변환됩니다.',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

function parseDataUrlString(raw: string): { buffer: Buffer; mimeType: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = /^data:([^;]+);base64,(.+)$/s.exec(trimmed);
  if (match) {
    const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    return buffer.length > 0 ? { buffer, mimeType } : null;
  }
  // 접두사 없는 순수 base64 도 허용
  try {
    const buffer = Buffer.from(trimmed, 'base64');
    return buffer.length > 0 ? { buffer, mimeType: 'image/jpeg' } : null;
  } catch {
    return null;
  }
}

function validateImage(buffer: Buffer, mimeTypeRaw: string): string | null {
  if (buffer.length === 0) return '사진이 비어 있어요. 다른 사진으로 다시 시도해 주세요.';
  if (buffer.length > MAX_IMAGE_BYTES) return '사진은 10MB 이하로 올려 주세요.';
  const mimeType = mimeTypeRaw.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeTypeRaw.toLowerCase();
  if (!ALLOWED_MIME.includes(mimeType)) return 'JPG·PNG·WEBP 사진만 변환할 수 있어요.';
  return null;
}

const VALID_CATEGORIES = ['outer', 'top', 'bottom', 'shoes', 'bag', 'jewelry', 'props'];

function normalizeCategory(raw: unknown): string {
  const value = String(raw || '').trim().toLowerCase();
  // 예전 '슈즈·소품'(acc) 분류로 들어온 요청은 잡화 묶음인 소품으로 처리
  if (value === 'acc') return 'props';
  return VALID_CATEGORIES.includes(value) ? value : 'outer';
}

/** 프로필 원본값을 항상 새 스타일 프로필 형태로 정규화한다 */
function buildInput(
  imageBuffer: Buffer,
  mimeType: string,
  raw: RawProfileFields
): ParsedInput {
  const styles = normalizeStylePrefs(raw.styles, raw.style);
  const colors = normalizeColorTones(raw.colors, raw.accent);
  const occasionRaw = String(raw.occasion || '').trim().toLowerCase();
  return {
    imageBuffer,
    mimeType,
    styles,
    occasion: occasionRaw in OCCASION_PROMPT ? occasionRaw : 'daily',
    body: normalizeBodyId(raw.body),
    height: normalizeHeight(raw.height),
    weightKg: normalizeWeightKg(raw.weightKg),
    shoeSize: normalizeShoeSize(raw.shoeSize),
    colors,
    category: normalizeCategory(raw.category),
    garmentLabel: String(raw.garmentLabel || '').slice(0, 60),
    styleMood: normalizeStyleMood(raw.styleMood),
    ageGroup: normalizeAgeGroup(raw.ageGroup),
  };
}

type ParseResult =
  | { ok: true; input: ParsedInput }
  | { ok: false; error: string; message: string };

async function parseInput(req: NextRequest): Promise<ParseResult> {
  const contentType = (req.headers.get('content-type') || '').toLowerCase();

  if (contentType.includes('multipart/form-data')) {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return { ok: false, error: 'INVALID_REQUEST', message: '업로드 형식을 읽지 못했어요.' };
    }

    const file = form.get('image');
    if (!(file instanceof Blob)) {
      return { ok: false, error: 'IMAGE_REQUIRED', message: '옷 사진(image)을 먼저 올려 주세요.' };
    }

    const rawType = (file.type || 'image/jpeg').toLowerCase();
    const mimeType = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
    const imageBuffer = Buffer.from(await file.arrayBuffer());
    const invalid = validateImage(imageBuffer, mimeType);
    if (invalid) return { ok: false, error: 'IMAGE_INVALID', message: invalid };

    return {
      ok: true,
      input: buildInput(imageBuffer, mimeType, {
        styles: form.getAll('styles'),
        style: form.getAll('style'),
        occasion: form.get('occasion'),
        body: form.get('body'),
        height: form.get('height'),
        weightKg: form.get('weightKg'),
        shoeSize: form.get('shoeSize'),
        colors: form.getAll('colors'),
        accent: form.getAll('accent'),
        category: form.get('category'),
        garmentLabel: form.get('garmentLabel'),
        styleMood: form.get('styleMood'),
        ageGroup: form.get('ageGroup'),
      }),
    };
  }

  // JSON 요청 (data URL 또는 base64)
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return { ok: false, error: 'INVALID_REQUEST', message: '요청 형식을 읽지 못했어요.' };
  }

  const rawImage =
    typeof body.image === 'string'
      ? body.image
      : typeof body.imageBase64 === 'string'
        ? body.imageBase64
        : typeof body.imageDataUrl === 'string'
          ? body.imageDataUrl
          : '';

  if (!rawImage) {
    return { ok: false, error: 'IMAGE_REQUIRED', message: '옷 사진(image 또는 imageBase64)이 필요해요.' };
  }

  const parsed = parseDataUrlString(rawImage);
  if (!parsed) {
    return { ok: false, error: 'IMAGE_INVALID', message: '사진 데이터를 읽지 못했어요.' };
  }

  const invalid = validateImage(parsed.buffer, parsed.mimeType);
  if (invalid) return { ok: false, error: 'IMAGE_INVALID', message: invalid };
  if (!ALLOWED_MIME.includes(parsed.mimeType)) {
    return { ok: false, error: 'IMAGE_INVALID', message: 'JPG·PNG·WEBP 사진만 변환할 수 있어요.' };
  }

  return {
    ok: true,
    input: buildInput(parsed.buffer, parsed.mimeType, body as RawProfileFields),
  };
}

// ── 프롬프트 조립: 기본 지시문 + ★ 스타일링 룰북(자동 반영) ─────
interface BuiltPrompt {
  prompt: string;
  appliedRules: { id: string; title: string }[];
  season: string;
  styleMood: StyleMoodId;
  styleMoodLabel: string;
  ageGroup: AgeGroupId;
  ageGroupLabel: string;
}

function buildPrompt(input: ParsedInput): BuiltPrompt {
  const styles = input.styles.length > 0 ? input.styles : normalizeStylePrefs(undefined);
  const colors = input.colors.length > 0 ? input.colors : normalizeColorTones(undefined);
  const bodyId = normalizeBodyId(input.body);
  const styleId: StylePrefId = styles[0];
  const accentId: ColorToneId = colors[0];
  const accentName = colorLabel(accentId);
  const colorNames = colorListLabel(colors);
  const occasionId = input.occasion in OCCASION_PROMPT ? input.occasion : 'daily';
  const occasionDesc = OCCASION_PROMPT[occasionId];
  const categoryDesc = CATEGORY_PROMPT[input.category] || CATEGORY_PROMPT.outer;
  // 선택한 3무드 (formal | semi_casual | casual, 기본 semi_casual)
  const styleMood = normalizeStyleMood(input.styleMood);
  const mood = styleMoodPreset(styleMood);
  // 프로필 연령대 (20s | 30s | 40s | 50s+, 기본 40s)
  const ageGroup = normalizeAgeGroup(input.ageGroup);
  const age = ageGroupPreset(ageGroup);

  // 키 · 몸무게 · 신발 사이즈 (새 스타일 프로필)
  const height = normalizeHeight(input.height);
  const weightKg = normalizeWeightKg(input.weightKg);
  const shoeSize = normalizeShoeSize(input.shoeSize);
  const styleDescriptions = styles
    .map((s) => `${styleLabel(s)} (${STYLE_PROMPT_HINT[s]})`)
    .join('; ');
  const colorDescriptions = colors
    .map((c) => `${colorLabel(c)} (${COLOR_TONE_PROMPT_HINT[c]})`)
    .join('; ');

  // ★ 1~2월 동안 쌓는 스타일링 룰북에서 이 요청에 맞는 룰 선택 (선택한 무드 우선)
  const month = new Date().getMonth() + 1;
  const season = seasonOfMonth(month);
  const rules = selectStylingRules(
    {
      style: styleId,
      occasion: occasionId,
      body: bodyId,
      accent: accentId,
      category: input.category as StylingCategory,
      garmentLabel: input.garmentLabel,
      month,
      styleMood,
      ageGroup,
    },
    MAX_RULES_IN_PROMPT
  );
  const rulebookBlock = buildStylingPromptBlock(rules, {
    season,
    occasion: occasionId,
    accentLabel: accentName,
    colorTonesLabel: colorNames,
    styleMood,
    ageGroup,
  });

  const prompt = [
    `Editorial fashion magazine "ghost mannequin full-outfit board" for ${APP_NAME}.`,
    'Use the garment(s) in the uploaded photo as the hero piece of ONE complete head-to-toe outfit and present it on an invisible ghost mannequin.',
    `HERO GARMENT: ${categoryDesc}. Keep the uploaded garment's color, fabric texture, cut and details faithful; remove the photo background, hanger, floor, bedding, logos and brand text.`,
    `CLIENT PROFILE: ${height}cm tall, ${weightKg}kg, shoe size ${shoeSize}mm, ${bodyLabel(bodyId)} body (${BODY_PROMPT_HINT[bodyId]}). Style direction: ${styleDescriptions}. Preferred color tones: ${colorDescriptions}. Reflect the height and weight in realistic body proportions and keep footwear proportions realistic for ${shoeSize}mm.`,
    `AGE GROUP: ${age.label} (${age.id}) — ${age.summary}. ${age.promptHint}`,
    `STYLE MOOD: ${mood.label} (${mood.id}) — ${mood.summary}. ${mood.promptHint} Bottom guide: ${mood.bottom}. Shoes: ${mood.shoes}. Bag: ${mood.bag}. Stay consistent with this mood for the whole outfit.`,
    `OCCASION: ${occasionDesc}.`,
    'COMPOSITION: one faceless ghost mannequin — NO head, NO face, NO skin, NO hands; head-to-toe full body, straight front view, centered; wearing the hero piece partnered with complementary quiet-luxury pieces (outerwear, top, bottom, shoes and one bag or accessory) to finish a complete ensemble.',
    'ART DIRECTION: warm art-paper studio backdrop (#F7F4EE), soft diffused daylight, gentle floor shadow, muted tone-on-tone palette, refined Korean high-fashion magazine editorial, vertical 2:3 portrait.',
    rulebookBlock, // ← 룰북 블록 (비어 있지 않을 때만 의미 있음)
    'FORBIDDEN: logos, brand marks, text, captions, watermarks, collage grids, multiple outfits, people, faces. Output one single clean photo-style image.',
  ]
    .filter((line) => Boolean(line && line.trim()))
    .join('\n');

  return {
    prompt,
    appliedRules: rules.map((r) => ({ id: r.id, title: r.title })),
    season,
    styleMood,
    styleMoodLabel: mood.label,
    ageGroup,
    ageGroupLabel: ageGroupLabel(ageGroup),
  };
}

// ── OpenAI (Images Edits: gpt-image-1 등) ──────────────────────
interface OpenAIResponse {
  data?: { b64_json?: string; url?: string }[];
  error?: { message?: string };
}

async function generateWithOpenAI(
  cfg: RuntimeConfig,
  input: ParsedInput,
  prompt: string
): Promise<{ image: string; model: string }> {
  const form = new FormData();
  form.append('model', cfg.model);
  form.append('prompt', prompt);
  form.append('size', cfg.size);
  form.append('quality', (process.env.AI_IMAGE_QUALITY || 'medium').trim());
  form.append('n', '1');
  const ext = input.mimeType === 'image/png' ? 'png' : input.mimeType === 'image/webp' ? 'webp' : 'jpg';
  form.append(
    'image',
    new Blob([new Uint8Array(input.imageBuffer)], { type: input.mimeType }),
    `garment.${ext}`
  );

  const res = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.apiKey}` },
    body: form,
    signal: AbortSignal.timeout(55000),
  });

  const data = (await res.json().catch(() => null)) as OpenAIResponse | null;
  if (!res.ok) {
    throw new ProviderError(data?.error?.message || `OpenAI 이미지 API 오류 (${res.status})`, res.status);
  }

  const item = data?.data?.[0];
  if (item?.b64_json) {
    return { image: `data:image/png;base64,${item.b64_json}`, model: cfg.model };
  }
  if (item?.url) {
    const imgRes = await fetch(item.url, { signal: AbortSignal.timeout(20000) });
    if (!imgRes.ok) throw new ProviderError('생성된 이미지를 내려받지 못했어요.', 502);
    const contentType = imgRes.headers.get('content-type') || 'image/png';
    const b64 = Buffer.from(await imgRes.arrayBuffer()).toString('base64');
    return { image: `data:${contentType};base64,${b64}`, model: cfg.model };
  }
  throw new ProviderError('이미지 결과가 비어 있어요.', 502);
}

// ── Google Gemini (generateContent · 이미지 응답) ──────────────
interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: { text?: string; inlineData?: { mimeType?: string; data?: string } }[];
    };
  }[];
  error?: { message?: string; status?: string };
}

async function generateWithGemini(
  cfg: RuntimeConfig,
  input: ParsedInput,
  prompt: string
): Promise<{ image: string; model: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          { inlineData: { mimeType: input.mimeType, data: input.imageBuffer.toString('base64') } },
        ],
      },
    ],
    generationConfig: {
      responseModalities: ['IMAGE'],
      temperature: 0.9,
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cfg.apiKey,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(55000),
  });

  const data = (await res.json().catch(() => null)) as GeminiResponse | null;
  if (!res.ok) {
    throw new ProviderError(data?.error?.message || `Gemini 이미지 API 오류 (${res.status})`, res.status);
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p?.inlineData?.data);
  if (!imgPart?.inlineData?.data) {
    throw new ProviderError(
      'Gemini가 이미지를 반환하지 않았어요. AI_IMAGE_MODEL(예: gemini-2.5-flash-image)을 확인해 주세요.',
      502
    );
  }
  const mime = imgPart.inlineData.mimeType || 'image/png';
  return { image: `data:${mime};base64,${imgPart.inlineData.data}`, model: cfg.model };
}

function providerErrorCode(status: number): string {
  if (status === 401 || status === 403) return 'AI_PROVIDER_AUTH_ERROR';
  if (status === 429) return 'AI_QUOTA_EXCEEDED';
  return 'AI_PROVIDER_ERROR';
}

// ── POST: 보드 생성 ────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const cfg = getConfig();

  // ① API 키가 없으면 명확한 503 안내 + 예시 보드 경로
  if (!cfg.apiKey) {
    return errorJson(
      'AI_NOT_CONFIGURED',
      '아직 AI 이미지 생성 키(AI_IMAGE_API_KEY)가 연결되지 않았어요. 키를 연결하면 방금 올린 내 옷으로 고스트 마네킹 보드가 만들어집니다. 지금은 예시 보드로 미리보기를 보여 드릴게요.',
      503,
      {
        hint: '.env.local 또는 Vercel 환경변수에 AI_IMAGE_API_KEY 와 AI_IMAGE_PROVIDER 를 설정한 뒤 다시 시도하세요.',
        exampleBoard: EXAMPLE_BOARD,
      }
    );
  }

  // ② 입력 검증
  const parsed = await parseInput(req);
  if (!parsed.ok) {
    return errorJson(parsed.error, parsed.message, 400);
  }
  const input = parsed.input;

  // ③ 프롬프트 조립 (스타일링 룰북 자동 반영)
  const { prompt, appliedRules, season, styleMood, styleMoodLabel, ageGroup, ageGroupLabel: ageLabel } =
    buildPrompt(input);

  // ④ 이미지 생성 API 호출
  try {
    const result =
      cfg.provider === 'gemini'
        ? await generateWithGemini(cfg, input, prompt)
        : await generateWithOpenAI(cfg, input, prompt);

    return NextResponse.json(
      {
        ok: true,
        provider: cfg.provider,
        model: result.model,
        image: result.image,
        prompt,
        creditCost: 1,
        appliedRules,
        stylingSeason: season,
        styleMood,
        styleMoodLabel,
        ageGroup,
        ageGroupLabel: ageLabel,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const errName = (err as Error)?.name;
    if (errName === 'TimeoutError' || errName === 'AbortError') {
      return errorJson(
        'AI_TIMEOUT',
        'AI 생성이 평소보다 오래 걸려요. 잠시 후 다시 시도해 주세요. (크레딧은 차감되지 않았어요)',
        504
      );
    }

    if (err instanceof ProviderError) {
      const code = providerErrorCode(err.status);
      let message: string;
      if (code === 'AI_PROVIDER_AUTH_ERROR') {
        message = 'AI API 키 인증에 실패했어요. AI_IMAGE_API_KEY 값을 확인해 주세요. (크레딧은 차감되지 않았어요)';
      } else if (code === 'AI_QUOTA_EXCEEDED') {
        message = 'AI 사용 한도를 초과했어요. 잠시 후 다시 시도해 주세요. (크레딧은 차감되지 않았어요)';
      } else {
        message = `AI 이미지 생성 중 문제가 생겼어요: ${err.message}`.slice(0, 300);
      }
      return errorJson(code, message, err.status === 429 ? 429 : 502);
    }

    return errorJson(
      'AI_GENERATION_FAILED',
      '보드를 만들지 못했어요. 잠시 후 다시 시도해 주세요. (크레딧은 차감되지 않았어요)',
      500
    );
  }
}
