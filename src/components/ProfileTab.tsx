'use client';

import { useState, type ChangeEvent } from 'react';
import { useApp } from './AppProvider';
import { CameraIcon, PlusIcon, XIcon } from './icons';
import { APP_NAME, APP_TAGLINE, APP_VERSION, FREE_CREDITS } from '@/lib/appConfig';
import {
  INSPIRATION_JPEG_QUALITY,
  INSPIRATION_MAX,
  INSPIRATION_MAX_SIDE,
  inspirationCountLabel,
  inspirationRemaining,
} from '@/lib/inspiration';
import { compressFileToDataUrlMaxSide } from '@/lib/image';
import {
  BODY_OPTIONS,
  COLOR_OPTIONS,
  HEIGHT_MAX,
  HEIGHT_MIN,
  SHOE_SIZE_OPTIONS,
  STYLE_OPTIONS,
  WEIGHT_MAX,
  WEIGHT_MIN,
  bodyLabel,
  colorListLabel,
  styleListLabel,
} from '@/lib/profile';
import { AGE_GROUPS, ageGroupPreset, stylingRulebookStats } from '@/data/stylingRules';
import type { AgeGroupId, BodyId, ColorToneId, InspirationImage, StylePrefId } from '@/lib/types';

// ─────────────────────────────────────────────────────────────
// 탭 4 · 내 프로필
// 키 · 몸무게 · 신발 사이즈 · 연령대 · 체형(6종) ·
// 평소 스타일(8종, 중복 선택) · 선호 색상(5종, 중복 선택) ·
// 내 취향 스크랩(좋아하는 코디 사진 최대 12장) ·
// 크레딧 잔여량 (가입 시 무료 7회)
// ─────────────────────────────────────────────────────────────

export default function ProfileTab() {
  const {
    profile,
    updateProfile,
    inspirationImages,
    addInspirationImages,
    updateInspirationNote,
    removeInspirationImage,
    openLightbox,
    credits,
    hydrated,
    showToast,
  } = useApp();

  /** 내 취향 스크랩 — 사진을 640px JPEG로 줄여 바로 저장하는 처리 중 상태 */
  const [scrapBusy, setScrapBusy] = useState(false);

  const handleInspirationFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // 같은 사진을 다시 골라도 동작하게
    if (files.length === 0 || scrapBusy) return;

    const room = inspirationRemaining(inspirationImages.length);
    if (room <= 0) {
      showToast(`내 취향 스크랩은 최대 ${INSPIRATION_MAX}장까지 저장할 수 있어요`);
      return;
    }
    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      showToast('이미지 파일만 올릴 수 있어요');
      return;
    }
    const picked = imageFiles.slice(0, room);
    const overflow = files.length - picked.length;

    setScrapBusy(true);
    try {
      const now = Date.now();
      const created: InspirationImage[] = [];
      for (let i = 0; i < picked.length; i++) {
        try {
          const src = await compressFileToDataUrlMaxSide(
            picked[i],
            INSPIRATION_MAX_SIDE,
            INSPIRATION_JPEG_QUALITY
          );
          if (src.startsWith('data:image/')) {
            created.push({
              id: `scrap_${now}_${i}_${Math.random().toString(36).slice(2, 7)}`,
              src,
              note: '',
              createdAt: new Date().toISOString(),
            });
          }
        } catch {
          // 읽지 못한 사진은 건너뛴다
        }
      }
      if (created.length === 0) {
        showToast('사진을 불러오지 못했어요. 다른 사진으로 다시 시도해 주세요.');
        return;
      }
      const res = addInspirationImages(created);
      if (!res.ok) {
        showToast('저장 공간이 부족해요. 스크랩 사진 몇 장을 삭제한 뒤 다시 시도해 주세요.');
        return;
      }
      const skipped = picked.length - res.added;
      if (overflow > 0 || skipped > 0) {
        showToast(`${res.added}장 저장 · 최대 ${INSPIRATION_MAX}장까지만 담을 수 있어요`);
      } else {
        showToast(`취향 스크랩에 ${res.added}장을 저장했어요`);
      }
    } finally {
      setScrapBusy(false);
    }
  };

  const handleRemoveInspiration = (img: InspirationImage, index: number) => {
    removeInspirationImage(img.id);
    showToast(`취향 스크랩 ${index + 1}번 사진을 삭제했어요`);
  };

  const handleInspirationNote = (id: string, value: string) => {
    updateInspirationNote(id, value);
  };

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

  const handleShoeSize = (size: number) => {
    updateProfile({ shoeSize: size });
    showToast(`신발 사이즈 ${size}mm를 반영했어요`);
  };

  const handleToggleStyle = (id: StylePrefId) => {
    const selected = profile.styles.includes(id);
    if (selected && profile.styles.length <= 1) {
      showToast('평소 스타일은 최소 1개는 선택해 주세요');
      return;
    }
    const next = selected
      ? profile.styles.filter((s) => s !== id)
      : [...profile.styles, id];
    updateProfile({ styles: next });
    showToast('평소 스타일을 반영했어요');
  };

  const handleToggleColor = (id: ColorToneId) => {
    const selected = profile.colors.includes(id);
    if (selected && profile.colors.length <= 1) {
      showToast('선호 색상은 최소 1개는 선택해 주세요');
      return;
    }
    const next = selected
      ? profile.colors.filter((c) => c !== id)
      : [...profile.colors, id];
    updateProfile({ colors: next });
    showToast('선호 색상을 반영했어요');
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
            min={HEIGHT_MIN}
            max={HEIGHT_MAX}
            step={1}
            value={profile.height}
            onChange={(e) => updateProfile({ height: Number(e.target.value) })}
            aria-label="키 (cm)"
            className="h-9 w-full cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[var(--ink-muted)]">
            <span>{HEIGHT_MIN}</span>
            <span>{HEIGHT_MAX}</span>
          </div>
        </div>

        {/* 몸무게 */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 flex items-baseline justify-between">
            <span className="font-display text-[16px] font-bold">몸무게</span>
            <span className="font-serif text-[18px] text-[var(--accent)]">
              {profile.weightKg} kg
            </span>
          </div>
          <input
            type="range"
            min={WEIGHT_MIN}
            max={WEIGHT_MAX}
            step={1}
            value={profile.weightKg}
            onChange={(e) => updateProfile({ weightKg: Number(e.target.value) })}
            aria-label="몸무게 (kg)"
            className="h-9 w-full cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[var(--ink-muted)]">
            <span>{WEIGHT_MIN}</span>
            <span>{WEIGHT_MAX}</span>
          </div>
        </div>

        {/* 신발 사이즈 */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 flex items-baseline justify-between">
            <span className="font-display text-[16px] font-bold">신발 사이즈</span>
            <span className="font-serif text-[18px] text-[var(--accent)]">
              {profile.shoeSize} mm
            </span>
          </div>
          <div
            className="grid grid-cols-5 gap-1.5"
            role="group"
            aria-label="신발 사이즈 선택 (mm)"
          >
            {SHOE_SIZE_OPTIONS.map((size) => {
              const selected = profile.shoeSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => handleShoeSize(size)}
                  aria-pressed={selected}
                  className={`min-h-[44px] rounded-sm border px-1 text-[13px] font-semibold transition-colors ${
                    selected
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                      : 'border-[var(--rule)] bg-[var(--surface)]'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-[var(--ink-muted)]">
            <span>220mm</span>
            <span>5mm 단위 · 265mm</span>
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

        {/* 체형 (6종) */}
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

        {/* 평소 스타일 (8종, 여러 개 선택) */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <span className="font-display text-[16px] font-bold">평소 스타일</span>
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              여러 개 선택 · {profile.styles.length}개 선택됨
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="평소 스타일 선택 (여러 개)">
            {STYLE_OPTIONS.map((o) => {
              const selected = profile.styles.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => handleToggleStyle(o.id)}
                  aria-pressed={selected}
                  className={`min-h-[52px] rounded-sm border px-3.5 py-3 text-left transition-colors ${
                    selected
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                      : 'border-[var(--rule)] bg-[var(--surface)]'
                  }`}
                >
                  <strong className="block text-[14px] font-semibold">
                    {selected ? '✓ ' : ''}
                    {o.label}
                  </strong>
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

        {/* 선호 색상 (톤별 5종, 여러 개 선택) */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <span className="font-display text-[16px] font-bold">선호 색상</span>
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              여러 개 선택 · {profile.colors.length}개 선택됨
            </span>
          </div>
          <div className="grid gap-2" role="group" aria-label="선호 색상 선택 (여러 개)">
            {COLOR_OPTIONS.map((o) => {
              const selected = profile.colors.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => handleToggleColor(o.id)}
                  aria-pressed={selected}
                  className={`flex min-h-[58px] items-center gap-3 rounded-sm border px-3 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-[var(--ink)] bg-[var(--accent-soft)]'
                      : 'border-[var(--rule)] bg-[var(--surface)]'
                  }`}
                >
                  <span className="flex shrink-0 gap-1" aria-hidden="true">
                    {o.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-[17px] w-[17px] rounded-full border border-[var(--rule)]"
                        style={{ background: hex }}
                      />
                    ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block text-[14px] font-semibold">
                      {selected ? '✓ ' : ''}
                      {o.label}
                    </strong>
                    <span className="mt-0.5 block text-[12px] leading-snug text-[var(--ink-muted)]">
                      {o.desc}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 내 취향 스크랩 — 좋아하는 코디 사진으로 취향 기록 */}
        <div className="border-b border-[var(--rule)] pb-5">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <span className="font-display text-[16px] font-bold">내 취향 스크랩</span>
            <span className="font-serif text-[15px] text-[var(--accent)]">
              {inspirationCountLabel(inspirationImages.length)}
            </span>
          </div>
          <p className="text-[12.5px] leading-snug text-[var(--ink-soft)]">
            말로 설명하기 어려웠던 스타일, 좋아하는 코디 사진을 올려 두면 당신의 취향을 파악해 코디
            제안에 반영해요.
          </p>

          {inspirationImages.length === 0 ? (
            <div className="mt-3 rounded-sm border-[1.5px] border-dashed border-[var(--rule-strong)] bg-[var(--surface)] px-4 py-5 text-center">
              <p className="font-serif text-[15px] font-semibold text-[var(--ink-soft)]">
                아직 스크랩한 사진이 없어요
              </p>
              <p className="mt-1 text-[12px] leading-snug text-[var(--ink-muted)]">
                마음에 든 옷차림·코디 사진을 최대 {INSPIRATION_MAX}장까지 모아 보세요.
              </p>
            </div>
          ) : (
            <div
              className="mt-3 grid grid-cols-3 gap-1.5"
              role="list"
              aria-label="내 취향 스크랩 사진"
            >
              {inspirationImages.map((img, idx) => (
                <div
                  key={img.id}
                  role="listitem"
                  className="relative flex min-w-0 flex-col overflow-hidden border border-[var(--rule)] bg-[var(--surface)]"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--surface-alt)]">
                    <button
                      type="button"
                      onClick={() =>
                        openLightbox(img.src, img.note || `내 취향 스크랩 ${idx + 1}`)
                      }
                      className="block h-full w-full cursor-zoom-in"
                      aria-label={`취향 스크랩 ${idx + 1}${img.note ? ` · ${img.note}` : ''} 크게 보기`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.src}
                        alt={img.note || `내 취향 스크랩 ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveInspiration(img, idx)}
                      aria-label={`취향 스크랩 ${idx + 1} 삭제`}
                      className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--rule)] bg-[rgba(255,253,249,0.92)] text-[#141311]"
                    >
                      <XIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    defaultValue={img.note}
                    maxLength={40}
                    placeholder="한 줄 메모 (선택)"
                    aria-label={`취향 스크랩 ${idx + 1} 한 줄 메모`}
                    onBlur={(e) => handleInspirationNote(img.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    className="w-full border-t border-[var(--rule)] bg-transparent px-1.5 py-1.5 text-[11px] leading-tight placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-alt)] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          {inspirationImages.length < INSPIRATION_MAX ? (
            <label
              htmlFor="inspiration-file-input"
              className="mt-2.5 flex min-h-[58px] cursor-pointer items-center justify-between gap-3 border-[1.5px] border-dashed border-[var(--rule-strong)] bg-[var(--surface)] px-4 py-3 active:bg-[var(--surface-alt)]"
            >
              <span className="flex min-w-0 items-center gap-3">
                <CameraIcon className="h-[20px] w-[20px] shrink-0 text-[var(--accent)]" />
                <span className="min-w-0">
                  <span className="block text-[14.5px] font-semibold">
                    {scrapBusy ? '사진 준비 중…' : '좋아하는 코디 사진 올리기'}
                  </span>
                  <span className="block text-[12px] text-[var(--ink-muted)]">
                    여러 장 선택 가능 · 사진만 올리면 바로 저장 · 남은{' '}
                    {inspirationRemaining(inspirationImages.length)}장
                  </span>
                </span>
              </span>
              <PlusIcon className="h-[18px] w-[18px] shrink-0 text-[var(--ink-muted)]" />
            </label>
          ) : (
            <p className="mt-2.5 rounded-sm border border-[var(--rule)] bg-[var(--surface-alt)] px-3 py-2.5 text-center text-[12px] text-[var(--ink-soft)]">
              최대 {INSPIRATION_MAX}장을 모두 담았어요. 새 사진을 넣으려면 한 장을 삭제해 주세요.
            </p>
          )}
          <input
            id="inspiration-file-input"
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={scrapBusy || inspirationImages.length >= INSPIRATION_MAX}
            onChange={handleInspirationFiles}
          />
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
            {profile.height}cm · {profile.weightKg}kg · {profile.shoeSize}mm · {agePreset.label}
          </div>
          <div className="mt-0.5 font-semibold">
            {bodyLabel(profile.body)} · {styleListLabel(profile.styles)}
          </div>
          <div className="mt-0.5 text-[var(--ink-soft)]">
            선호 색상: {colorListLabel(profile.colors)}
          </div>
          <div className="mt-0.5 text-[var(--ink-soft)]">
            내 취향 스크랩: {inspirationCountLabel(inspirationImages.length)}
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
