import { NextRequest, NextResponse } from 'next/server';
import { describeWeather } from '@/lib/weather';
import type { DayId, WeatherDay, WeatherError, WeatherOk } from '@/lib/types';

export const dynamic = 'force-dynamic';

// ─────────────────────────────────────────────────────────────
// GET /api/weather?lat=35.1796&lon=129.0756&days=7&name=부산
// Open-Meteo 무료 API (키 불필요) — 기본 좌표는 부산, 최대 16일 예보
// ─────────────────────────────────────────────────────────────

const DEFAULT_LAT = Number.parseFloat(process.env.WEATHER_DEFAULT_LAT || '') || 35.1796;
const DEFAULT_LON = Number.parseFloat(process.env.WEATHER_DEFAULT_LON || '') || 129.0756;
const DEFAULT_NAME = (process.env.WEATHER_DEFAULT_NAME || '부산').trim() || '부산';

const WEEKDAY_MAP: DayId[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

interface OpenMeteoDaily {
  time?: string[];
  weather_code?: number[];
  temperature_2m_max?: number[];
  temperature_2m_min?: number[];
  precipitation_probability_max?: (number | null)[];
}

interface OpenMeteoResponse {
  latitude?: number;
  longitude?: number;
  timezone?: string;
  daily?: OpenMeteoDaily;
}

function parseNumberParam(raw: string | null, min: number, max: number, fallback: number): number {
  if (!raw) return fallback;
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return n;
}

function parseDays(raw: string | null): number {
  const n = Number.parseInt(raw || '7', 10);
  if (!Number.isFinite(n)) return 7;
  return Math.min(16, Math.max(1, n));
}

function weatherError(error: string, message: string, status: number) {
  const payload: WeatherError = { ok: false, error, message };
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lat = parseNumberParam(sp.get('lat'), -90, 90, DEFAULT_LAT);
  const lon = parseNumberParam(sp.get('lon'), -180, 180, DEFAULT_LON);
  const days = parseDays(sp.get('days'));
  const isDefaultPlace = lat === DEFAULT_LAT && lon === DEFAULT_LON;
  const name = (sp.get('name') || '').trim().slice(0, 24) || (isDefaultPlace ? DEFAULT_NAME : '지정 지역');

  const upstream = new URL('https://api.open-meteo.com/v1/forecast');
  upstream.searchParams.set('latitude', lat.toFixed(4));
  upstream.searchParams.set('longitude', lon.toFixed(4));
  upstream.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
  );
  upstream.searchParams.set('timezone', 'Asia/Seoul');
  upstream.searchParams.set('forecast_days', String(days));

  try {
    const res = await fetch(upstream.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 1800 }, // 30분 캐시
    });

    if (!res.ok) {
      return weatherError('WEATHER_UPSTREAM_ERROR', `날씨 서비스가 응답하지 않아요 (${res.status}).`, 502);
    }

    const data = (await res.json()) as OpenMeteoResponse;
    const daily = data?.daily;
    if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
      return weatherError('WEATHER_PARSE_ERROR', '날씨 예보 형식이 예상과 달라요.', 502);
    }

    const parsedDays: WeatherDay[] = daily.time.map((date, i) => {
      const code = Number(daily.weather_code?.[i] ?? 3);
      const { condition, glyph } = describeWeather(code);
      const highRaw = Number(daily.temperature_2m_max?.[i]);
      const lowRaw = Number(daily.temperature_2m_min?.[i]);
      const popRaw = daily.precipitation_probability_max?.[i];
      const utcDow = new Date(`${date}T00:00:00Z`).getUTCDay();

      return {
        date,
        weekday: WEEKDAY_MAP[utcDow],
        high: Number.isFinite(highRaw) ? Math.round(highRaw) : 0,
        low: Number.isFinite(lowRaw) ? Math.round(lowRaw) : 0,
        condition,
        glyph,
        precipitationProbability:
          typeof popRaw === 'number' && Number.isFinite(popRaw) ? Math.round(popRaw) : null,
      };
    });

    const payload: WeatherOk = {
      ok: true,
      location: { name, lat, lon },
      days: parsedDays,
      source: 'open-meteo',
      fetchedAt: new Date().toISOString(),
    };

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
      },
    });
  } catch (err) {
    const errName = (err as Error)?.name;
    const timedOut = errName === 'TimeoutError' || errName === 'AbortError';
    return weatherError(
      timedOut ? 'WEATHER_TIMEOUT' : 'WEATHER_UNREACHABLE',
      timedOut ? '날씨 서비스 응답이 늦어요. 잠시 후 다시 시도해 주세요.' : '날씨 서비스를 불러오지 못했어요.',
      timedOut ? 504 : 502
    );
  }
}
