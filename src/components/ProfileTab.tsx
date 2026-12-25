'use client';

import { useApp } from './AppProvider';
import { APP_NAME, APP_TAGLINE, APP_VERSION, FREE_CREDITS } from '@/lib/appConfig';
import {
  BODY_OPTIONS,
  COLOR_OPTIONS,
  STYLE_OPTIONS,
  accentLabel,
  bodyLabel,
  styleLabel,
} from '@/lib/profile';
import { AGE_GROUPS, ageGroupPreset, stylingRulebookStats } from '@/data/stylingRules';
import type { AccentId, AgeGroupId, BodyId, StyleId } from '@/lib/types';

// ─────────────────────────────────────────────────────────────
// 탭 4 · 내 프로필
// 키 · 체형 · 평소 스타일 · 포인트 컬러 · 크레딧 잔여량 (가입 시 무료 7회)
// ─────────────────────────────────────────────────────────────

export default function ProfileTab() {
  const { profile, updateProfile, credits, hydrated, showToast } = useApp();

  const creditsShown = hydrated ? credits : FREE_CREDITS;
  const used = Math.max(0, FREE_CREDITS - creditsShown);
  const rulebook = stylingRulebookStats();
  const agePreset = ageGroupPreset(profile.ageGroup);

  const handleAgeGroup = (id: AgeGroupId) => {
    updateProfile({ ageGroup: id });
    showToast(`${ageGroupPreset(id).label} 맞춤 코디 가이드를 반영했어요`);
  };

  const handleBody = (id: BodyId) => {
    updateProfile({ body: id });
    showToast('체형 맞춤 팁을 업데이트했어요');
  };

  const handleStyle = (id: StyleId) => {
    updateProfile({ style: id });
    showToast('평소 스타일을 반영했어요');
  };

  const handleAccent = (id: AccentId) => {
    updateProfile({ accent: id });
    showToast('포인트 컬러를 바꿨어요');
  };

  return (
    <div>
      <div className="section-head">
        <div>
          <h2 className="section-title">스타일 프로필</h2>
          <p className="section-sub">
            체형과 취향을 바꾸면 주간 코디 팁과 AI 보드 프롬프트가 바로 달라져요
          </p>
        </div>
      </div>

      <div className="grid gap-6 px-5 py-5">
        {/* 키 */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 flex items-baseline justify-between">
            <span className="font-display text-[16px] font-bold">키</span>
            <span className="font-serif text-[18px] text-[var(--accent)]">{profile.height} cm</span>
          </div>
          <input
            type="range"
            min={150}
            max={178}
            step={1}
            value={profile.height}
            onChange={(e) => updateProfile({ height: Number(e.target.value) })}
            aria-label="키 (cm)"
            className="h-9 w-full cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[var(--ink-muted)]">
            <span>150</span>
            <span>178</span>
          </div>
        </div>

        {/* 연령대 */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 font-display text-[16px] font-bold">연령대</div>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="연령대 선택">
            {AGE_GROUPS.map((g) => {
              const selected = profile.ageGroup === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleAgeGroup(g.id)}
                  aria-pressed={selected}
                  className={`min-h-[46px] rounded-sm border px-1 text-[13.5px] font-semibold transition-colors ${
                    selected
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                      : 'border-[var(--rule)] bg-[var(--surface)]'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[12px] leading-snug text-[var(--ink-soft)]">
            <strong className="font-semibold">{agePreset.label}</strong> — {agePreset.summary}
          </p>
        </div>

        {/* 체형 */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 font-display text-[16px] font-bold">체형</div>
          <div className="grid grid-cols-2 gap-2.5">
            {BODY_OPTIONS.map((o) => {
              const selected = profile.body === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => handleBody(o.id)}
                  aria-pressed={selected}
                  className={`min-h-[52px] rounded-sm border px-3.5 py-3 text-left transition-colors ${
                    selected
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                      : 'border-[var(--rule)] bg-[var(--surface)]'
                  }`}
                >
                  <strong className="block text-[14px] font-semibold">{o.label}</strong>
                  <span
                    className={`mt-0.5 block text-[12px] ${
                      selected ? 'text-[var(--bg)] opacity-75' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {o.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 평소 스타일 */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 font-display text-[16px] font-bold">평소 스타일</div>
          <div className="grid grid-cols-2 gap-2.5">
            {STYLE_OPTIONS.map((o) => {
              const selected = profile.style === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => handleStyle(o.id)}
                  aria-pressed={selected}
                  className={`min-h-[52px] rounded-sm border px-3.5 py-3 text-left transition-colors ${
                    selected
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                      : 'border-[var(--rule)] bg-[var(--surface)]'
                  }`}
                >
                  <strong className="block text-[14px] font-semibold">{o.label}</strong>
                  <span
                    className={`mt-0.5 block text-[12px] ${
                      selected ? 'text-[var(--bg)] opacity-75' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {o.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 포인트 컬러 */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 font-display text-[16px] font-bold">선호 포인트 컬러</div>
          <div className="grid grid-cols-2 gap-2.5">
            {COLOR_OPTIONS.map((o) => {
              const selected = profile.accent === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => handleAccent(o.id)}
                  aria-pressed={selected}
                  className={`flex min-h-[48px] items-center gap-2.5 rounded-sm border px-3 py-2.5 text-[14px] ${
                    selected
                      ? 'border-[var(--ink)] bg-[var(--accent-soft)] font-semibold'
                      : 'border-[var(--rule)] bg-[var(--surface)]'
                  }`}
                >
                  <span
                    className="h-[22px] w-[22px] shrink-0 rounded-full border border-[var(--rule)]"
                    style={{ background: o.hex }}
                  />
                  <span>{o.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 크레딧 잔여량 */}
        <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-display text-[16px] font-bold">AI 변환 크레딧</div>
              <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--ink-soft)]">
                가입 축하 무료 {FREE_CREDITS}회 (일주일 7벌 체험)
              </p>
            </div>
            <div className="shrink-0 text-right">
              <span className="font-serif text-[28px] font-bold leading-none text-[var(--accent)]">
                {creditsShown}
              </span>
              <span className="text-[14px] text-[var(--ink-muted)]"> / {FREE_CREDITS}</span>
            </div>
          </div>

          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {Array.from({ length: FREE_CREDITS }, (_, i) => (
              <span
                key={i}
                className={`h-2 flex-1 rounded-full ${
                  i < creditsShown ? 'bg-[var(--accent)]' : 'bg-[var(--surface-alt)]'
                }`}
              />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-[var(--ink-muted)]">
            <span>사용 {used}회</span>
            <span>남은 {creditsShown}회</span>
          </div>

          <p className="mt-3 text-[12px] leading-snug text-[var(--ink-muted)]">
            AI 마네킹 보드 변환 1회 = 크레딧 1회. 실패하거나 AI 키가 연결되지 않았을 때는 차감되지
            않아요. 추가 크레딧과 프리미엄 구독은 베타 기간 동안 준비 중이에요.
          </p>
        </div>

        {/* 현재 프로필 요약 */}
        <div className="rounded-sm border border-[var(--rule)] bg-[var(--accent-soft)] px-4 py-3 text-[13px] leading-relaxed">
          <div className="font-cond text-[11px] tracking-editorial text-[var(--accent)]">
            MY STYLING DNA
          </div>
          <div className="mt-1 font-semibold">
            {profile.height}cm · {agePreset.label} · {bodyLabel(profile.body)} · {styleLabel(profile.style)} ·{' '}
            {accentLabel(profile.accent)} 포인트
          </div>
        </div>

        {/* 스타일링 룰북 현황 — 1~2월 축적 → 3월 정식 출시 */}
        <div className="rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-4 py-3.5 text-[13px] leading-relaxed">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-[14px] font-bold">스타일링 룰북</div>
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              최신 업데이트 {rulebook.updatedAt}
            </span>
          </div>
          <p className="mt-1 text-[var(--ink-soft)]">
            코디 공식 <strong>{rulebook.rules}개</strong> · 연령대 가이드{' '}
            <strong>{rulebook.ageGroups}개</strong> · 컬러 조합{' '}
            <strong>{rulebook.colorRules}개</strong>가 AI 변환 프롬프트에 자동으로 반영돼요.
            1~2월 동안 룰북을 계속 키워 3월 정식 출시에 담을 예정이에요.
          </p>
        </div>

        <p className="text-center text-[12px] leading-relaxed text-[var(--ink-muted)]">
          모든 설정은 이 기기의 브라우저에 자동 저장돼요.
          <br />
          폰 브라우저 메뉴의 &lsquo;홈 화면에 추가&rsquo;를 누르면 앱처럼 쓸 수 있어요.
        </p>

        <div className="pb-2 text-center text-[11.5px] text-[var(--ink-muted)]">
          {APP_NAME} — {APP_TAGLINE} · v{APP_VERSION}
        </div>
      </div>
    </div>
  );
}
