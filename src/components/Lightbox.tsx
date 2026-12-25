'use client';

import { useEffect, useState } from 'react';
import { useApp } from './AppProvider';
import { createBrandedBoardDataUrl, downloadDataUrl, safeFilename, shareBoardDataUrl } from '@/lib/brand';
import { APP_NAME } from '@/lib/appConfig';
import { DownloadIcon, ShareIcon, XIcon } from './icons';

export default function Lightbox() {
  const { lightbox, closeLightbox, showToast } = useApp();
  const [zoomed, setZoomed] = useState(false);
  const [branded, setBranded] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // 열릴 때마다 SUNDAY EDIT 출처 워터마크본을 미리 만들어 둔다
  useEffect(() => {
    setZoomed(false);
    setBranded(null);
    if (!lightbox) return;
    let cancelled = false;
    createBrandedBoardDataUrl(lightbox.src, lightbox.title).then((url) => {
      if (!cancelled) setBranded(url);
    });
    return () => {
      cancelled = true;
    };
  }, [lightbox]);

  // ESC 로 닫기 + 배경 스크롤 잠금
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [lightbox, closeLightbox]);

  if (!lightbox) return null;

  const filename = safeFilename(`${APP_NAME}-${lightbox.title}`);

  const handleSave = async () => {
    setBusy(true);
    try {
      const dataUrl = branded || (await createBrandedBoardDataUrl(lightbox.src, lightbox.title));
      downloadDataUrl(dataUrl, filename);
      showToast('워터마크가 박힌 이미지로 저장했어요');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    try {
      const dataUrl = branded || (await createBrandedBoardDataUrl(lightbox.src, lightbox.title));
      const result = await shareBoardDataUrl(dataUrl, lightbox.title, filename);
      if (result === 'downloaded') showToast('공유를 지원하지 않는 브라우저라 이미지로 저장했어요');
      if (result === 'shared') showToast('공유 창을 열었어요');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-[rgba(18,17,16,0.94)]"
      role="dialog"
      aria-modal="true"
      aria-label="사진 확대 보기"
    >
      <div className="flex items-center gap-2 px-3.5 pb-2.5 pt-[calc(10px+var(--safe-top))] text-[#F2EDE4]">
        <div className="min-w-0 flex-1 truncate text-[13px] font-semibold">{lightbox.title}</div>
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={handleSave}
            disabled={busy}
            aria-label="워터마크 이미지 저장"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[rgba(242,237,228,0.28)] bg-[rgba(242,237,228,0.16)] px-3 text-[13px] font-semibold text-[#F2EDE4]"
          >
            <DownloadIcon className="h-4 w-4" />
            저장
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={busy}
            aria-label="보드 공유"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[rgba(242,237,228,0.28)] bg-[rgba(242,237,228,0.16)] px-3 text-[13px] font-semibold text-[#F2EDE4]"
          >
            <ShareIcon className="h-4 w-4" />
            공유
          </button>
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="inline-flex min-h-[44px] items-center rounded-sm border border-[rgba(242,237,228,0.28)] bg-[rgba(242,237,228,0.16)] px-3 text-[13px] font-semibold text-[#F2EDE4]"
          >
            {zoomed ? '축소' : '확대'}
          </button>
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="닫기"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[rgba(242,237,228,0.28)] bg-[rgba(242,237,228,0.16)] text-[#F2EDE4]"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className={`flex flex-1 items-center justify-center overflow-auto p-2 pb-[calc(16px+var(--safe-bottom))] ${
          zoomed ? 'items-start justify-start' : ''
        }`}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeLightbox();
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={lightbox.src}
          alt={lightbox.title}
          onClick={() => setZoomed((z) => !z)}
          className={
            zoomed
              ? 'max-h-none w-[185%] max-w-none cursor-zoom-out bg-[#FAF9F6]'
              : 'max-h-full max-w-full cursor-zoom-in rounded-sm bg-[#FAF9F6]'
          }
        />
      </div>
    </div>
  );
}
