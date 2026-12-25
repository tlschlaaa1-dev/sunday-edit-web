import type { WeatherGlyph } from './types';

export interface WeatherCodeInfo {
  condition: string;
  glyph: WeatherGlyph;
}

/**
 * Open-Meteo(WMO weather code) → 한국어 설명 + 보드 아이콘 글리프.
 * 참고: https://open-meteo.com/en/docs (Weather variable documentation)
 */
export function describeWeather(code: number): WeatherCodeInfo {
  if (code === 0) return { condition: '맑음', glyph: 'sun' };
  if (code === 1) return { condition: '대체로 맑음', glyph: 'sun' };
  if (code === 2) return { condition: '구름 조금', glyph: 'cloud' };
  if (code === 3) return { condition: '흐림', glyph: 'cloud' };
  if (code === 45 || code === 48) return { condition: '안개', glyph: 'cloud' };
  if (code === 51 || code === 53 || code === 55) return { condition: '이슬비', glyph: 'droplet' };
  if (code === 56 || code === 57) return { condition: '어는 이슬비', glyph: 'droplet' };
  if (code === 61 || code === 63 || code === 65) return { condition: '비', glyph: 'droplet' };
  if (code === 66 || code === 67) return { condition: '어는 비', glyph: 'droplet' };
  if (code === 71 || code === 73 || code === 75 || code === 77) return { condition: '눈', glyph: 'snow' };
  if (code === 80 || code === 81 || code === 82) return { condition: '소나기', glyph: 'droplet' };
  if (code === 85 || code === 86) return { condition: '소낙눈', glyph: 'snow' };
  if (code === 95 || code === 96 || code === 99) return { condition: '천둥번개', glyph: 'droplet' };
  return { condition: '흐림', glyph: 'cloud' };
}

/** 기온대에 맞는 한 줄 코멘트 (주간 에딧 안내용) */
export function temperatureHint(high: number, low: number): string {
  if (low <= -5) return '한파 주의 · 롱패딩과 방한 소품까지';
  if (high <= 0) return '영하권 · 기모·방한 이너 필수';
  if (high <= 6) return '쌀쌀 · 겉옷 두께에 신경 쓰는 날';
  if (high <= 12) return '선선 · 코트·자켓이 간절기 주인공';
  if (high <= 19) return '산책하기 좋은 날 · 가벼운 레이어드';
  if (high <= 26) return '따뜻 · 얇은 셔츠·블라우스 한 장';
  return '더움 · 통기성 좋은 소재로 가볍게';
}
