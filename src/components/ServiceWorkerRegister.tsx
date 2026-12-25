'use client';

import { useEffect } from 'react';

/**
 * 베타 PWA 서비스 워커 등록.
 * 개발 모드(next dev)에서는 캐시 때문에 코드 변경이 가려질 수 있어
 * 프로덕션 빌드에서만 등록한다.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') return;

    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // 등록 실패는 앱 동작에 영향 없음 (오프라인 캐시만 비활성)
      });
    };

    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });

    return () => window.removeEventListener('load', register);
  }, []);

  return null;
}
