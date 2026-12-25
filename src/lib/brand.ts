// ─────────────────────────────────────────────────────────────
// SUNDAY EDIT 출처 워터마크를 박은 보드 이미지 만들기 · 저장 · 공유
// (워터마크 문구는 src/lib/appConfig.ts 의 APP_NAME 을 따라간다 — 이름을 바꾸면 여기도 자동 변경)
// ─────────────────────────────────────────────────────────────

import { APP_NAME } from './appConfig';

const FOOTER_BG = '#FAF9F6';
const INK = '#141311';
const MUTED = '#6C655B';
const ACCENT = '#7A1E2B';

/**
 * 이미지 아래에 "SUNDAY EDIT · 출처: SUNDAY EDIT" 푸터를 붙인 JPEG data URL을 만든다.
 * (시제품의 prepareBrandedLink 로직을 함수로 옮김)
 */
export function createBrandedBoardDataUrl(src: string, label: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => resolve(src);
    img.onload = () => {
      try {
        const w = img.naturalWidth || 800;
        const h = img.naturalHeight || 1200;
        const footerH = Math.max(84, Math.round(w * 0.14));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h + footerH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.fillStyle = FOOTER_BG;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, w, h);

        // 구분 헤어라인
        ctx.strokeStyle = 'rgba(20, 19, 17, 0.22)';
        ctx.lineWidth = Math.max(1, Math.round(w / 400));
        ctx.beginPath();
        ctx.moveTo(w * 0.04, h + 1);
        ctx.lineTo(w * 0.96, h + 1);
        ctx.stroke();

        const titleSize = Math.max(15, Math.round(w * 0.038));
        const subSize = Math.max(12, Math.round(w * 0.027));
        const pad = Math.round(w * 0.04);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = INK;
        ctx.font = `700 ${titleSize}px "Bodoni Moda", Georgia, serif`;
        ctx.fillText(APP_NAME, pad, h + Math.round(footerH * 0.46));

        ctx.fillStyle = MUTED;
        ctx.font = `500 ${subSize}px "Pretendard", -apple-system, sans-serif`;
        ctx.fillText((label || 'Weekly Styling Issue').slice(0, 30), pad, h + Math.round(footerH * 0.79));

        ctx.textAlign = 'right';
        ctx.fillStyle = ACCENT;
        ctx.font = `600 ${subSize}px "Pretendard", -apple-system, sans-serif`;
        ctx.fillText(`출처: ${APP_NAME}`, canvas.width - pad, h + Math.round(footerH * 0.46));

        ctx.fillStyle = MUTED;
        ctx.font = `500 ${subSize - 1}px "Pretendard", -apple-system, sans-serif`;
        ctx.fillText(`${APP_NAME.toLocaleLowerCase('en')} · beta`, canvas.width - pad, h + Math.round(footerH * 0.79));

        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(src);
      }
    };
    img.src = src;
  });
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  try {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch {
    window.open(dataUrl, '_blank', 'noopener');
  }
}

export type ShareResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * 웹 공유 API(카톡·인스타 등)로 보드 이미지를 공유하고,
 * 지원하지 않는 브라우저에서는 이미지 저장으로 대체한다.
 */
export async function shareBoardDataUrl(dataUrl: string, title: string, filename: string): Promise<ShareResult> {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
    const nav = navigator as Navigator & {
      canShare?: (data: { files?: File[] }) => boolean;
    };
    if (typeof navigator.share === 'function' && nav.canShare?.({ files: [file] })) {
      await navigator.share({
        files: [file],
        title,
        text: `${APP_NAME} · 오늘의 고스트 마네킹 보드`,
      });
      return 'shared';
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') return 'cancelled';
    // 공유 실패 시 아래 저장으로 폴백
  }
  downloadDataUrl(dataUrl, filename);
  return 'downloaded';
}

export function safeFilename(prefix: string): string {
  return `${prefix.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/-+/g, '-').toUpperCase()}.jpg`;
}
