// ─────────────────────────────────────────────────────────────
// src/lib/appConfig.ts 의 APP_NAME 등 한 곳의 설정을 읽어
// public/manifest.json (PWA 매니페스트) 을 자동으로 다시 쓴다.
//   npm run dev   → predev 에서 자동 실행
//   npm run build → prebuild 에서 자동 실행
// 덕분에 앱 이름을 appConfig.ts 한 줄만 고치면 홈 화면 앱 이름도 따라 바뀐다.
// ─────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const configPath = join(root, 'src', 'lib', 'appConfig.ts');
const manifestPath = join(root, 'public', 'manifest.json');

const src = readFileSync(configPath, 'utf8');

/** appConfig.ts 에서 `export const NAME = '...';` 형태의 문자열 상수를 읽는다. */
function pick(name, fallback = '') {
  const lines = src.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith(`export const ${name} `) && !trimmed.startsWith(`export const ${name}:`)) {
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const rhs = trimmed.slice(eq + 1).trim();
    const m = /^(['"`])(.*)\1\s*;?\s*(\/\/.*)?$/.exec(rhs);
    if (m) return m[2];
  }
  return fallback;
}

const appName = pick('APP_NAME', 'SUNDAY EDIT');
const shortName = pick('APP_SHORT_NAME', appName);
const tagline = pick('APP_TAGLINE', '');
const description = pick('APP_DESCRIPTION', '');
const themeColor = pick('APP_THEME_COLOR', '#F7F4EE');
const bgColor = pick('APP_BG_COLOR', '#F7F4EE');
const locale = pick('APP_LOCALE', 'ko');

const manifest = {
  name: tagline ? `${appName} — ${tagline}` : appName,
  short_name: shortName,
  description,
  lang: locale,
  dir: 'ltr',
  id: '/',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  display_override: ['standalone', 'minimal-ui'],
  orientation: 'portrait',
  background_color: bgColor,
  theme_color: themeColor,
  categories: ['lifestyle', 'shopping', 'photo'],
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  shortcuts: [
    {
      name: '주간 에딧',
      short_name: '주간 에딧',
      url: '/?tab=weekly',
      icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
    },
    {
      name: 'AI 마네킹 변환',
      short_name: 'AI 변환',
      url: '/?tab=closet',
      icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
    },
  ],
};

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`[sync-manifest] public/manifest.json ← APP_NAME="${appName}"`);
