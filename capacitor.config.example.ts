import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Google Play 앱(.aab)으로 감쌀 때 쓰는 Capacitor 설정 예시.
 * README ④ 를 따라 하면서 이 파일을 `capacitor.config.ts` 로 복사한 뒤
 * appId 와 server.url(내 Vercel 주소)을 실제 값으로 바꾸세요.
 */
const config: CapacitorConfig = {
  appId: 'com.sundayedit.app',
  appName: 'SUNDAY EDIT',
  // 베타 웹앱은 서버(Vercel)에서 /api 를 처리하므로,
  // 앱 껍데기가 배포된 웹앱 주소를 그대로 불러오는 가장 쉬운 방식을 씁니다.
  webDir: 'public',
  server: {
    url: 'https://YOUR-APP.vercel.app',
    cleartext: false,
  },
};

export default config;
