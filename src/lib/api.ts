import type {
  AgeGroupId,
  BodyId,
  ColorToneId,
  GenerateBoardError,
  GenerateBoardOk,
  StyleMoodId,
  StylePrefId,
  WeatherDay,
  WeatherOk,
} from './types';

// ─────────────────────────────────────────────────────────────
// 브라우저 → 서버 API 호출 헬퍼
// ─────────────────────────────────────────────────────────────

export interface BoardRequestInput {
  file: File;
  /** 평소 스타일 (여러 개 선택) */
  styles: StylePrefId[];
  occasion: string;
  /** 체형 6종 */
  body: BodyId;
  height: number;
  /** 몸무게 (kg) */
  weightKg: number;
  /** 신발 사이즈 (mm) */
  shoeSize: number;
  /** 선호 색상 톤 (여러 개 선택) */
  colors: ColorToneId[];
  /** 옷 종류 (outer | top | bottom | acc) — 룰북 선택·프롬프트에 사용 */
  category?: string;
  /** 사진 이름 (한글 키워드로 룰북 매칭) */
  garmentLabel?: string;
  /** 3무드 선택 (formal | semi_casual | casual, 기본 semi_casual) */
  styleMood?: StyleMoodId;
  /** 프로필 연령대 (기본 40s) */
  ageGroup?: AgeGroupId;
}

export type BoardRequestResult =
  | { ok: true; status: number; data: GenerateBoardOk }
  | { ok: false; status: number; error: GenerateBoardError };

export async function requestBoard(input: BoardRequestInput): Promise<BoardRequestResult> {
  const form = new FormData();
  form.append('image', input.file, input.file.name || 'garment.jpg');
  form.append('styles', input.styles.join(','));
  form.append('occasion', input.occasion);
  form.append('body', input.body);
  form.append('height', String(input.height));
  form.append('weightKg', String(input.weightKg));
  form.append('shoeSize', String(input.shoeSize));
  form.append('colors', input.colors.join(','));
  if (input.category) form.append('category', input.category);
  if (input.garmentLabel) form.append('garmentLabel', input.garmentLabel);
  if (input.styleMood) form.append('styleMood', input.styleMood);
  if (input.ageGroup) form.append('ageGroup', input.ageGroup);

  try {
    const res = await fetch('/api/generate-board', { method: 'POST', body: form });
    const json = (await res.json().catch(() => null)) as GenerateBoardOk | GenerateBoardError | null;

    if (res.ok && json && json.ok === true) {
      return { ok: true, status: res.status, data: json };
    }
    if (json && json.ok === false) {
      return { ok: false, status: res.status, error: json };
    }
    return {
      ok: false,
      status: res.status,
      error: {
        ok: false,
        error: 'AI_REQUEST_FAILED',
        message: '보드 생성에 실패했어요. 잠시 후 다시 시도해 주세요.',
      },
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: {
        ok: false,
        error: 'NETWORK_ERROR',
        message: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.',
      },
    };
  }
}

/** /api/weather 에서 예보(기본 부산, 최대 16일)를 불러온다. 실패하면 null. */
export async function fetchWeather(days = 10): Promise<WeatherOk | null> {
  try {
    const res = await fetch(`/api/weather?days=${days}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as WeatherOk | { ok: false };
    return json.ok ? json : null;
  } catch {
    return null;
  }
}

export function weatherByDate(days: WeatherDay[] | null | undefined): Record<string, WeatherDay> {
  const map: Record<string, WeatherDay> = {};
  (days || []).forEach((d) => {
    map[d.date] = d;
  });
  return map;
}
