'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useApp } from './AppProvider';
import {
  AlertIcon,
  CameraIcon,
  ChevronRightIcon,
  DownloadIcon,
  PlusIcon,
  ShareIcon,
  SparkleIcon,
  TrashIcon,
  XIcon,
} from './icons';
import {
  APP_NAME,
  EXAMPLE_BOARD,
  EXAMPLE_BOARDS,
  FREE_CREDITS,
} from '@/lib/appConfig';
import {
  CATEGORY_ORDER,
  CAT_HINTS,
  CAT_LABELS,
  CLOSET_UPDATED_EVENT,
  SEEDED_CLOSET,
  guessCategoryFromName,
  normalizeClosetItems,
} from '@/lib/closet';
import { bodyLabel, colorListLabel, styleListLabel } from '@/lib/profile';
import { SCHEDULE_OPTIONS } from '@/lib/looks';
import { STORAGE_KEYS, readJSON, writeJSON } from '@/lib/storage';
import { requestBoard } from '@/lib/api';
import {
  compressDataUrl,
  compressFileToDataUrl,
  dataUrlToFile,
  fileFromImageUrl,
} from '@/lib/image';
import {
  createBrandedBoardDataUrl,
  downloadDataUrl,
  safeFilename,
  shareBoardDataUrl,
} from '@/lib/brand';
import type { Category, ClosetItem, SavedBoard, StyleMoodId } from '@/lib/types';
import {
  DEFAULT_STYLE_MOOD,
  STYLE_MOODS,
  ageGroupPreset,
  styleMoodPreset,
} from '@/data/stylingRules';

// ─────────────────────────────────────────────────────────────
// 탭 3 · 내 옷장 & AI 마네킹 보드 변환
// 옷 사진 업로드(미리보기) → POST /api/generate-board →
//   · 성공: 워터마크 보드 저장/공유 + 크레딧 1 차감
//   · 503 (키 미설정): 안내 메시지 + 예시 보드 미리보기 (크레딧 차감 없음)
// 내 옷장(가진 옷 + 기본 카탈로그) / 스크랩북 분리 저장
// ─────────────────────────────────────────────────────────────

type SubTab = 'owned' | 'scrap';
type Filter = 'all' | Category;
type NoticeKind = 'info' | 'warn' | 'error';

interface Notice {
  kind: NoticeKind;
  title: string;
  message: string;
  hint?: string;
}

interface PhotoState {
  file: File;
  preview: string;
  name: string;
}

interface BoardResult {
  src: string; // 워터마크가 박힌 최종 보드
  title: string;
  source: 'ai' | 'example';
  appliedRules?: string[];
  styleMood?: StyleMoodId;
  styleMoodLabel?: string;
  ageGroupLabel?: string;
}

/** 사진을 고른 뒤 이름·분류를 확인해 [내 옷장에 저장]으로 저장할 대기 항목 */
interface PendingClosetItem {
  key: string;
  image: string;
  name: string;
  category: Category;
  target: SubTab;
}

/** 사진 파일 이름이 IMG_1234·카카오톡 같은 기계적인 이름이면 분류 기반 기본 이름을 쓴다 */
function defaultClosetName(fileName: string, category: Category): string {
  const base = (fileName || '').replace(/\.[^.]+$/, '').trim();
  const generic =
    !base ||
    base.length < 3 ||
    /^(img|image|photo|kakao|capture|screenshot|download|다운로드|사진|카카오|스크린샷|file)/i.test(base);
  return generic ? `${CAT_LABELS[category]} 사진` : base.slice(0, 22);
}

export default function ClosetTab() {
  const {
    profile,
    credits,
    spendCredit,
    boards,
    addBoard,
    removeBoard,
    inspirationImages,
    showToast,
    openLightbox,
    hydrated,
  } = useApp();

  // ── AI 변환 상태 ───────────────────────────────────────────
  const [photo, setPhoto] = useState<PhotoState | null>(null);
  const [category, setCategory] = useState<Category>('outer');
  const [occasion, setOccasion] = useState('daily');
  /** 원아이템 3무드: 포멀 · 클래식 / 세미 캐주얼 / 캐주얼 */
  const [styleMood, setStyleMood] = useState<StyleMoodId>(DEFAULT_STYLE_MOOD);
  const [generating, setGenerating] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<BoardResult | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** 상세 설정(옷 종류·입는 상황·프로필·무드 가이드)은 기본 접힘 */
  const [detailsOpen, setDetailsOpen] = useState(false);

  const aiInputRef = useRef<HTMLInputElement | null>(null);
  const closetInputRef = useRef<HTMLInputElement | null>(null);
  const aiBoxRef = useRef<HTMLDivElement | null>(null);

  // ── 옷장 상태 ──────────────────────────────────────────────
  const [customItems, setCustomItems] = useState<ClosetItem[]>([]);
  const [deletedSeeds, setDeletedSeeds] = useState<string[]>([]);
  const [subtab, setSubtab] = useState<SubTab>('owned');
  const [filter, setFilter] = useState<Filter>('all');
  const [uploadCategory, setUploadCategory] = useState<Category>('outer');
  /** 사진을 고른 직후 — 이름·분류를 확인하고 [내 옷장에 저장]을 누르면 옷장에 들어간다 */
  const [pending, setPending] = useState<PendingClosetItem[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    // 예전 '슈즈·소품'(acc) 분류로 저장된 옷은 읽을 때 새 분류(슈즈·가방·주얼리·소품)로 옮긴다
    setCustomItems(normalizeClosetItems(readJSON<ClosetItem[]>(STORAGE_KEYS.closetCustom, [])));
    setDeletedSeeds(readJSON<string[]>(STORAGE_KEYS.closetDeleted, []));
  }, []);

  const saveCustomItems = (next: ClosetItem[]) => {
    setCustomItems(next);
    const saved = writeJSON(STORAGE_KEYS.closetCustom, next);
    if (!saved) {
      showToast('저장 공간이 부족해요. 사진 몇 장을 정리해 주세요.');
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(CLOSET_UPDATED_EVENT));
    }
  };

  const saveDeletedSeeds = (next: string[]) => {
    setDeletedSeeds(next);
    writeJSON(STORAGE_KEYS.closetDeleted, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(CLOSET_UPDATED_EVENT));
    }
  };

  const allItems = useMemo<ClosetItem[]>(
    () => [...SEEDED_CLOSET.filter((i) => !deletedSeeds.includes(i.id)), ...customItems],
    [customItems, deletedSeeds]
  );

  const subItems = useMemo(() => {
    const pool =
      subtab === 'scrap'
        ? allItems.filter((i) => i.source === 'scrap')
        : allItems.filter((i) => i.source === 'owned' || i.source === 'catalog');
    return filter === 'all' ? pool : pool.filter((i) => i.category === filter);
  }, [allItems, subtab, filter]);

  const creditsShown = hydrated ? credits : FREE_CREDITS;
  const occasionLabel =
    SCHEDULE_OPTIONS.find((s) => s.id === occasion)?.label || '기본 일상';
  const selectedMood = styleMoodPreset(styleMood);
  const selectedAge = ageGroupPreset(profile.ageGroup);

  // ── AI 변환 핸들러 ─────────────────────────────────────────
  const handleAiFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    e.target.value = ''; // 같은 사진을 다시 골라도 동작하게
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('이미지 파일만 올릴 수 있어요');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      showToast('사진은 25MB 이하로 올려 주세요');
      return;
    }
    setProcessing(true);
    try {
      // 브라우저에서 1200px JPEG 로 줄여 올려 전송 크기를 아낀다
      const dataUrl = await compressFileToDataUrl(file, 1200, 0.86);
      const compressed = dataUrlToFile(
        dataUrl,
        `${(file.name || 'garment').replace(/\.[^.]+$/, '')}.jpg`
      );
      setPhoto({ file: compressed, preview: dataUrl, name: file.name || '내 옷 사진' });
      const guessed = guessCategoryFromName(file.name || '');
      if (guessed) setCategory(guessed);
      setResult(null);
      setNotice(null);
    } catch (err) {
      showToast((err as Error)?.message || '사진을 읽지 못했어요. 다른 사진으로 시도해 주세요.');
    } finally {
      setProcessing(false);
    }
  };

  const handleClearPhoto = () => {
    setPhoto(null);
    setResult(null);
    setNotice(null);
  };

  const handleGenerate = async () => {
    if (!photo || generating) return;

    // 크레딧 확인 (성공했을 때만 차감)
    if ((hydrated ? credits : FREE_CREDITS) <= 0) {
      setNotice({
        kind: 'warn',
        title: `무료 크레딧 ${FREE_CREDITS}회를 모두 사용했어요`,
        message: `가입 축하 무료 체험 ${FREE_CREDITS}회(일주일 7벌 체험)를 모두 썼어요. 추가 크레딧과 프리미엄 구독은 베타 기간 동안 준비 중이에요.`,
      });
      showToast('무료 크레딧을 모두 사용했어요');
      return;
    }

    setGenerating(true);
    setResult(null);
    setNotice(null);

    try {
      const res = await requestBoard({
        file: photo.file,
        styles: profile.styles,
        occasion,
        body: profile.body,
        height: profile.height,
        weightKg: profile.weightKg,
        shoeSize: profile.shoeSize,
        colors: profile.colors,
        category,
        garmentLabel: photo.name,
        styleMood,
        ageGroup: profile.ageGroup,
      });

      if (res.ok) {
        spendCredit();
        const moodLabel = res.data.styleMoodLabel || selectedMood.label;
        const ageLabel = res.data.ageGroupLabel || selectedAge.label;
        const title = `${moodLabel} · ${occasionLabel}`;
        const branded = await createBrandedBoardDataUrl(res.data.image, title);
        setResult({
          src: branded,
          title,
          source: 'ai',
          appliedRules: res.data.appliedRules?.map((r) => r.title),
          styleMood: res.data.styleMood || styleMood,
          styleMoodLabel: moodLabel,
          ageGroupLabel: ageLabel,
        });

        // 최근 보드에 저장 (localStorage 용량을 아끼려 720px JPEG 로 축소)
        try {
          const light = await compressDataUrl(branded, 720, 0.78);
          const board: SavedBoard = {
            id: `board_${Date.now()}`,
            src: light,
            title,
            createdAt: new Date().toISOString(),
          };
          addBoard(board);
        } catch {
          // 저장 실패해도 화면 결과는 그대로 보여 준다
        }
        showToast('고스트 마네킹 보드가 완성됐어요!');
      } else if (res.status === 503 && res.error.error === 'AI_NOT_CONFIGURED') {
        // API 키 미설정 → 사용자 친화적 안내 + 예시 보드 미리보기 (크레딧 차감 없음)
        const exampleSrc = res.error.exampleBoard || EXAMPLE_BOARD;
        const title = '예시 보드 · 에스프레소 테일러링';
        const branded = await createBrandedBoardDataUrl(exampleSrc, title);
        setResult({
          src: branded,
          title,
          source: 'example',
          styleMood,
          styleMoodLabel: selectedMood.label,
          ageGroupLabel: selectedAge.label,
        });
        setNotice({
          kind: 'info',
          title: '아직 AI 이미지 생성 키가 연결되지 않았어요',
          message: res.error.message,
          hint: res.error.hint,
        });
        showToast('AI 키가 없어 예시 보드로 대신 보여 드려요');
      } else {
        setNotice({
          kind: 'error',
          title: '보드를 만들지 못했어요',
          message: res.error.message || '잠시 후 다시 시도해 주세요.',
          hint: res.error.hint,
        });
        showToast('보드 생성에 실패했어요');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleResultSave = () => {
    if (!result) return;
    downloadDataUrl(result.src, safeFilename(`${APP_NAME}-board-${result.source}`));
    showToast('출처 워터마크가 박힌 이미지로 저장했어요');
  };

  const handleResultShare = async () => {
    if (!result) return;
    const shared = await shareBoardDataUrl(
      result.src,
      result.title,
      safeFilename(`${APP_NAME}-board-${result.source}`)
    );
    if (shared === 'downloaded') {
      showToast('공유를 지원하지 않는 브라우저라 이미지로 저장했어요');
    }
  };

  // ── 옷장 핸들러 ────────────────────────────────────────────
  const handleClosetFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 5);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    const added: PendingClosetItem[] = [];
    const pickedTarget = subtab;
    const pickedCategory = uploadCategory;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f.type.startsWith('image/')) continue;
      try {
        const dataUrl = await compressFileToDataUrl(f, 360, 0.72);
        added.push({
          key: `pend_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
          image: dataUrl,
          name: defaultClosetName(f.name || '', pickedCategory),
          category: pickedCategory,
          target: pickedTarget,
        });
      } catch {
        // 읽지 못한 사진은 건너뛴다
      }
    }
    setUploading(false);

    if (added.length > 0) {
      setPending((prev) => [...prev, ...added].slice(0, 12));
      showToast(
        `${added.length}장을 불러왔어요. 이름을 확인하고 아래 [${pickedTarget === 'scrap' ? '스크랩북' : '내 옷장'}에 저장]을 눌러 주세요`
      );
    } else {
      showToast('사진을 불러오지 못했어요');
    }
  };

  const updatePending = (key: string, patch: Partial<PendingClosetItem>) => {
    setPending((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  };

  const removePending = (key: string) => {
    setPending((prev) => prev.filter((p) => p.key !== key));
  };

  /** [내 옷장에 저장] — 대기 중인 사진과 이름·분류를 한 번에 옷장에 저장 */
  const handleSavePending = () => {
    if (pending.length === 0) return;
    const now = Date.now();
    const created: ClosetItem[] = pending.map((p, i) => ({
      id: `own_${now}_${i}`,
      source: p.target,
      category: p.category,
      name: (p.name || '').trim().slice(0, 24) || `${CAT_LABELS[p.category]} 사진`,
      image: p.image,
      hex: '#C5BEB2',
    }));
    saveCustomItems([...customItems, ...created]);
    const ownCount = pending.filter((p) => p.target === 'owned').length;
    const scrapCount = pending.length - ownCount;
    const parts: string[] = [];
    if (ownCount > 0) parts.push(`내 옷장에 ${ownCount}벌`);
    if (scrapCount > 0) parts.push(`스크랩북에 ${scrapCount}장`);
    setPending([]);
    showToast(`${parts.join(' · ')} 저장했어요`);
  };

  const handleDeleteItem = (item: ClosetItem) => {
    if (typeof window !== 'undefined' && !window.confirm(`'${item.name}' 을(를) 옷장에서 삭제할까요?`)) {
      return;
    }
    if (item.seeded) saveDeletedSeeds([...deletedSeeds, item.id]);
    else saveCustomItems(customItems.filter((i) => i.id !== item.id));
    showToast('목록에서 정리했어요');
  };

  const handleDeleteBoard = (board: SavedBoard) => {
    if (typeof window !== 'undefined' && !window.confirm('이 보드를 최근 보드에서 지울까요?')) {
      return;
    }
    removeBoard(board.id);
    showToast('보드를 정리했어요');
  };

  /** 옷장 카드의 사진을 AI 변환 입력으로 올린다 */
  const handleUseClosetItem = async (item: ClosetItem) => {
    try {
      const file = item.image.startsWith('data:')
        ? dataUrlToFile(item.image, `${item.name}.jpg`)
        : await fileFromImageUrl(item.image, `${item.name}.jpg`);
      if (!file) {
        showToast('이미지를 불러오지 못했어요');
        return;
      }
      setPhoto({ file, preview: item.image, name: item.name });
      setCategory(item.category);
      setResult(null);
      setNotice(null);
      aiBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast(`'${item.name}' 사진을 변환 준비했어요`);
    } catch {
      showToast('이미지를 불러오지 못했어요');
    }
  };

  // ── 렌더 ───────────────────────────────────────────────────
  return (
    <div>
      <div className="section-head">
        <div>
          <h2 className="section-title">내 옷장 · AI 마네킹 보드</h2>
          <p className="section-sub">
            바닥·침대 위에 찍은 내 옷 사진 한 장으로 고스트 마네킹 보드를 만들어요
          </p>
        </div>
        <span className="font-serif text-[18px] text-[var(--accent)]">{allItems.length}</span>
      </div>

      {/* ── AI 코디 제안 (초심플 3단계: 사진 → 무드 → 버튼 하나) ── */}
      <div
        ref={aiBoxRef}
        className="mx-5 mt-[18px] border border-[var(--rule-strong)] bg-[var(--surface)] p-[18px]"
      >
        <h3 className="font-display text-[18px] font-bold">AI 코디 제안</h3>

        {/* ① 옷 사진 업로드 / 미리보기 */}
        {!photo ? (
          <label
            htmlFor="ai-photo-input"
            className="mt-3 flex min-h-[96px] cursor-pointer items-center justify-between gap-3 border-[1.5px] border-dashed border-[var(--rule-strong)] bg-[var(--surface)] px-4 py-4 active:bg-[var(--surface-alt)]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <CameraIcon className="h-[22px] w-[22px] shrink-0 text-[var(--accent)]" />
              <span className="min-w-0">
                <span className="block text-[15.5px] font-semibold">① 옷 사진 올리기</span>
                <span className="block text-[12.5px] text-[var(--ink-muted)]">
                  갤러리 선택 또는 바로 촬영 · 옷 1장
                </span>
              </span>
            </span>
            <PlusIcon className="h-[18px] w-[18px] shrink-0 text-[var(--ink-muted)]" />
          </label>
        ) : (
          <div className="mt-3 flex gap-3">
            <div className="relative aspect-[4/5] w-[88px] shrink-0 overflow-hidden rounded-sm border border-[var(--rule)] bg-[var(--surface-alt)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.preview} alt={photo.name} className="h-full w-full object-cover" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <div className="text-[12.5px] font-semibold text-[var(--ink-soft)]">① 옷 사진</div>
              <div className="truncate text-[14px] font-semibold">{photo.name}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <label htmlFor="ai-photo-input" className="chip min-h-[36px] px-3 text-[12px]">
                  다른 사진
                </label>
                <button
                  type="button"
                  className="chip min-h-[36px] px-3 text-[12px]"
                  onClick={handleClearPhoto}
                >
                  비우기
                </button>
              </div>
            </div>
          </div>
        )}
        <input
          ref={aiInputRef}
          id="ai-photo-input"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAiFileChange}
        />

        {/* ② 스타일 무드 3칩 */}
        <div className="mt-3.5">
          <span className="mb-1.5 block text-[12.5px] font-semibold text-[var(--ink-soft)]">
            ② 스타일 무드
          </span>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="스타일 무드 선택">
            {STYLE_MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setStyleMood(m.id)}
                aria-pressed={styleMood === m.id}
                title={m.summary}
                className={`chip min-h-[44px] w-full px-1 text-[12.5px] leading-tight tracking-[-0.01em] ${
                  styleMood === m.id ? 'chip-active' : ''
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 truncate text-[12px] font-medium leading-snug text-[var(--ink-soft)]">
            {selectedMood.blousonExample}
          </p>
        </div>

        {/* ③ 메인 버튼 하나 — 사진을 올린 뒤 코디 제안 */}
        <button
          type="button"
          className="btn-primary mt-3.5 min-h-[54px] w-full text-[15.5px]"
          onClick={handleGenerate}
          disabled={!photo || generating || processing}
        >
          <SparkleIcon className={`h-[20px] w-[20px] ${generating ? 'animate-pulse-soft' : ''}`} />
          <span>
            {processing
              ? '사진 준비 중…'
              : generating
                ? '코디 제안 만드는 중…'
                : '이 옷으로 코디 제안받기'}
          </span>
        </button>
        <p className="mt-1.5 text-center text-[11.5px] text-[var(--ink-muted)]">
          {generating
            ? '변환 중… 잠시만 기다려 주세요'
            : `남은 크레딧 ${creditsShown} / ${FREE_CREDITS} · 변환 1회 = 크레딧 1회 · 실패 시 차감 없음`}
        </p>

        {/* 상세 설정 — 기본 접힘, 필요한 사람만 펼쳐서 조정 */}
        <div className="mt-3 border-t border-[var(--rule)] pt-2">
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            aria-expanded={detailsOpen}
            aria-controls="ai-details"
            className="flex w-full items-center justify-between gap-2 py-1.5 text-left text-[12.5px] font-semibold text-[var(--ink-muted)]"
          >
            <span>상세 설정</span>
            <ChevronRightIcon
              className={`h-4 w-4 transition-transform ${detailsOpen ? 'rotate-90' : ''}`}
            />
          </button>
          {detailsOpen && (
            <div id="ai-details" className="mt-2 space-y-3">
              {/* 옷 종류 · 입는 상황 */}
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold text-[var(--ink-muted)]">
                    옷 종류
                  </span>
                  <select
                    className="field"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                  >
                    {CATEGORY_ORDER.map((c) => (
                      <option key={c} value={c}>
                        {CAT_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold text-[var(--ink-muted)]">
                    입는 상황
                  </span>
                  <select
                    className="field"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                  >
                    {SCHEDULE_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <p className="text-[12px] leading-snug text-[var(--ink-soft)]">
                내 프로필 반영: {profile.height}cm · {profile.weightKg}kg · {profile.shoeSize}mm ·{' '}
                {selectedAge.label} · {bodyLabel(profile.body)} · {styleListLabel(profile.styles)} ·{' '}
                {colorListLabel(profile.colors)}
                {inspirationImages.length > 0 ? ` · 취향 스크랩 ${inspirationImages.length}장` : ''}
              </p>

              <div className="border-t border-[var(--rule)] pt-2.5">
                <div className="text-[12px] font-semibold text-[var(--ink-muted)]">무드 가이드</div>
                <p className="mt-1 text-[12px] font-medium leading-snug text-[var(--ink-soft)]">
                  {selectedMood.label} — {selectedMood.summary}
                </p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--ink-muted)]">
                  예: 블루종 → 정장 스커트+구두 / 와이드 팬츠+부츠 / 트레이닝복+스니커즈
                </p>
                <p className="mt-1 text-[11.5px] leading-snug text-[var(--ink-muted)]">
                  하의 {selectedMood.bottom} · 슈즈 {selectedMood.shoes} · 가방 {selectedMood.bag}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 안내 / 오류 박스 */}
      {notice && (
        <div
          role="status"
          className={`mx-5 mt-3 flex gap-2.5 rounded-sm border px-3.5 py-3 text-[13px] leading-relaxed ${
            notice.kind === 'error'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--rule-strong)] bg-[var(--surface)]'
          }`}
        >
          <AlertIcon className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--accent)]" />
          <div className="min-w-0">
            <div className="font-semibold">{notice.title}</div>
            <p className="mt-0.5 text-[var(--ink-soft)]">{notice.message}</p>
            {notice.hint && (
              <p className="mt-1 break-words text-[11.5px] text-[var(--ink-muted)]">{notice.hint}</p>
            )}
          </div>
        </div>
      )}

      {/* 생성 중 스켈레톤 */}
      {generating && (
        <div className="mx-5 mt-4 border border-[var(--rule)] bg-[var(--surface)] p-3">
          <div className="shimmer aspect-[3/4] w-full rounded-sm" />
          <p className="mt-2.5 animate-pulse-soft text-center text-[13px] text-[var(--ink-soft)]">
            고스트 마네킹을 세우는 중… 보통 3~5초 걸려요
          </p>
        </div>
      )}

      {/* 결과 보드 */}
      {result && !generating && (
        <div className="mx-5 mt-4 border border-[var(--rule-strong)] bg-[var(--surface)] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <span
                className={`rounded-sm px-2 py-0.5 text-[11px] font-bold ${
                  result.source === 'ai'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--ink)] text-[var(--bg)]'
                }`}
              >
                {result.source === 'ai' ? 'AI 생성 보드' : '예시 보드'}
              </span>
              {result.styleMoodLabel && (
                <span className="rounded-sm border border-[var(--rule-strong)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-soft)]">
                  {result.styleMoodLabel}
                </span>
              )}
              {result.ageGroupLabel && (
                <span className="rounded-sm border border-[var(--rule-strong)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                  {result.ageGroupLabel}
                </span>
              )}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">출처 워터마크 포함</span>
          </div>

          <button
            type="button"
            onClick={() => openLightbox(result.src, result.title)}
            className="mt-2 block w-full cursor-zoom-in overflow-hidden border border-[var(--rule)] bg-[#FAF9F6]"
            aria-label="보드 확대해서 보기"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result.src} alt={result.title} className="block h-auto w-full" />
          </button>

          <div className="mt-2 text-[14px] font-semibold">{result.title}</div>
          {result.appliedRules && result.appliedRules.length > 0 && (
            <div className="mt-1 text-[12px] leading-snug text-[var(--ink-soft)]">
              적용된 스타일링 룰북: {result.appliedRules.join(' · ')}
            </div>
          )}
          {result.source === 'example' && (
            <p className="mt-1 text-[12px] leading-snug text-[var(--ink-muted)]">
              이 보드는 예시예요. AI_IMAGE_API_KEY를 연결하면 방금 올린 내 옷으로 실제 보드가
              만들어져요.
            </p>
          )}

          <div className="mt-3 flex gap-2">
            <button type="button" className="btn-primary flex-1" onClick={handleResultSave}>
              <DownloadIcon className="h-[18px] w-[18px]" />
              <span>저장</span>
            </button>
            <button type="button" className="btn-outline flex-1" onClick={handleResultShare}>
              <ShareIcon className="h-[18px] w-[18px]" />
              <span>공유</span>
            </button>
          </div>

          {result.source === 'ai' && (
            <button
              type="button"
              className="btn-outline mt-2 w-full text-[13px]"
              onClick={handleGenerate}
              disabled={creditsShown <= 0}
            >
              같은 사진으로 다시 만들기 (크레딧 1)
            </button>
          )}
        </div>
      )}

      {/* 최근 보드 */}
      {boards.length > 0 && (
        <div className="mt-5 px-5">
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="font-display text-[15px] font-bold">최근 보드</h3>
            <span className="text-[11.5px] text-[var(--ink-muted)]">이 기기에 최대 6장 저장</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {boards.map((b) => (
              <div
                key={b.id}
                className="relative overflow-hidden border border-[var(--rule)] bg-[var(--surface)]"
              >
                <button
                  type="button"
                  onClick={() => openLightbox(b.src, b.title)}
                  className="block w-full cursor-zoom-in"
                  aria-label={`${b.title} 보드 확대`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.src} alt={b.title} className="block aspect-[3/4] w-full object-cover" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteBoard(b)}
                  aria-label="보드 삭제"
                  className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--rule)] bg-[rgba(255,253,249,0.92)] text-[#141311]"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 예시 보드 미리보기 */}
      {!result && !generating && (
        <div className="mt-5 px-5">
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="font-display text-[15px] font-bold">예시 보드 미리보기</h3>
            <span className="text-[11.5px] text-[var(--ink-muted)]">이런 보드가 나와요</span>
          </div>
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {EXAMPLE_BOARDS.map((ex) => (
              <button
                key={ex.src}
                type="button"
                onClick={() => openLightbox(ex.src, `${ex.title} · ${ex.caption}`)}
                className="w-[132px] shrink-0 overflow-hidden rounded-sm border border-[var(--rule)] bg-[var(--surface)] text-left"
              >
                <div className="ghost-canvas aspect-[3/4] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ex.src} alt={ex.title} className="h-full w-full object-cover" />
                </div>
                <div className="border-t border-[var(--rule)] px-2 py-1.5">
                  <div className="font-cond text-[11px] tracking-[0.08em] text-[var(--accent)]">
                    {ex.title}
                  </div>
                  <div className="text-[11px] leading-tight text-[var(--ink-soft)]">
                    {ex.caption}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── 내 옷장 · 스크랩북 ──────────────────────────────── */}
      <div className="mt-8 border-t border-[var(--rule)]">
        <div className="mx-5 mt-5 grid grid-cols-2 border-b-[1.5px] border-[var(--rule-strong)]">
          {(
            [
              { id: 'owned', label: '내 옷장 (가진 옷·기본)' },
              { id: 'scrap', label: '스크랩북 (예쁜 캡처)' },
            ] as { id: SubTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubtab(t.id)}
              className={`relative min-h-[48px] text-[13.5px] font-semibold ${
                subtab === t.id ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {t.label}
              {subtab === t.id && (
                <span className="absolute inset-x-0 -bottom-[1.5px] h-[3px] bg-[var(--accent)]" />
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 px-5 pt-3.5">
          <label htmlFor="closet-upload-category" className="whitespace-nowrap text-[13px] text-[var(--ink-soft)]">
            올릴 분류
          </label>
          <select
            id="closet-upload-category"
            className="field flex-1"
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as Category)}
          >
            {CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>
                {CAT_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
        {CAT_HINTS[uploadCategory] && (
          <p className="px-5 pt-1.5 text-[11.5px] leading-snug text-[var(--ink-muted)]">
            {CAT_LABELS[uploadCategory]}에는 {CAT_HINTS[uploadCategory]}이 들어가요
          </p>
        )}

        <label
          htmlFor="closet-file-input"
          className="mx-5 mt-3.5 flex min-h-[76px] cursor-pointer items-center justify-between gap-3 border-[1.5px] border-dashed border-[var(--rule-strong)] bg-[var(--surface)] px-4 py-3.5 active:bg-[var(--surface-alt)]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <CameraIcon className="h-[22px] w-[22px] shrink-0 text-[var(--accent)]" />
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">
                {subtab === 'scrap' ? '예쁜 옷 캡처 사진 올리기' : '내 옷 사진 올리기'}
              </span>
              <span className="block text-[13px] text-[var(--ink-muted)]">
                {subtab === 'scrap'
                  ? '인스타·쇼핑몰 캡처 저장 → 이름 확인 후 스크랩북에 저장'
                  : '갤러리 선택 또는 바로 촬영 · 여러 장 선택 → 이름 확인 후 내 옷장에 저장'}
              </span>
            </span>
          </span>
          <PlusIcon className="h-[18px] w-[18px] shrink-0 text-[var(--ink-muted)]" />
        </label>
        <input
          ref={closetInputRef}
          id="closet-file-input"
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleClosetFileChange}
        />

        {/* 고른 사진의 이름·분류 확인 → 내 옷장에 저장 */}
        {(uploading || pending.length > 0) && (
          <div className="mx-5 mt-3 rounded-sm border border-[var(--rule-strong)] bg-[var(--surface)] p-3">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-bold">
                저장할 옷 {pending.length > 0 ? `${pending.length}장` : ''}
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                이름·분류를 확인하고 저장하세요
              </span>
            </div>
            {uploading && <div className="shimmer mb-2 h-12 w-full rounded-sm" />}
            <div className="grid gap-2">
              {pending.map((p) => (
                <div
                  key={p.key}
                  className="flex items-center gap-2 border border-[var(--rule)] bg-[var(--bg)] p-1.5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.image}
                    alt={p.name}
                    className="h-[58px] w-[46px] shrink-0 rounded-sm object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <input
                      className="field min-h-[38px] px-2 py-1.5 text-[13px]"
                      type="text"
                      maxLength={24}
                      value={p.name}
                      onChange={(e) => updatePending(p.key, { name: e.target.value })}
                      placeholder="예: 카멜 롱코트"
                      aria-label="옷 이름"
                    />
                    <div className="mt-1 flex items-center gap-1.5">
                      <select
                        className="field min-h-[34px] w-auto flex-1 px-1.5 py-1 text-[11.5px]"
                        value={p.category}
                        onChange={(e) =>
                          updatePending(p.key, { category: e.target.value as Category })
                        }
                        aria-label="옷 분류"
                      >
                        {CATEGORY_ORDER.map((c) => (
                          <option key={c} value={c}>
                            {CAT_LABELS[c]}
                          </option>
                        ))}
                      </select>
                      <span className="shrink-0 text-[10.5px] font-semibold text-[var(--accent)]">
                        {p.target === 'scrap' ? '스크랩북' : '내 옷장'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removePending(p.key)}
                    aria-label="저장 목록에서 빼기"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[var(--rule)] text-[var(--ink-muted)]"
                  >
                    <XIcon className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn-primary mt-3 w-full"
              onClick={handleSavePending}
              disabled={pending.length === 0 || uploading}
            >
              <PlusIcon className="h-[18px] w-[18px]" />
              <span>
                {subtab === 'scrap' ? '스크랩북' : '내 옷장'}에 저장
                {pending.length > 0 ? ` (${pending.length}장)` : ''}
              </span>
            </button>
            {pending.some((p) => p.target !== subtab) && (
              <p className="mt-1.5 text-center text-[11px] text-[var(--ink-muted)]">
                다른 탭에서 고른 사진은 그 탭에 저장돼요
              </p>
            )}
          </div>
        )}

        {/* 분류 필터 칩 — 좁은 화면에서 8개 칩이 잘리지 않게 가로 스크롤 */}
        <div className="py-3.5">
          <div
            className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto whitespace-nowrap px-5 pb-1"
            role="group"
            aria-label="옷 분류 필터"
          >
            {(['all', ...CATEGORY_ORDER] as Filter[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilter(c)}
                aria-pressed={filter === c}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-sm border px-4 text-[13px] ${
                  filter === c
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                    : 'border-[var(--rule)] text-[var(--ink-soft)]'
                }`}
              >
                {c === 'all' ? '전체' : CAT_LABELS[c]}
              </button>
            ))}
          </div>
          {CAT_HINTS[filter as Category] && (
            <p className="px-5 pt-1.5 text-[11.5px] leading-snug text-[var(--ink-muted)]">
              {CAT_LABELS[filter as Category]}에는 {CAT_HINTS[filter as Category]}이 들어가요
            </p>
          )}
        </div>

        {subItems.length === 0 ? (
          <div className="px-5 pb-6 pt-4 text-center text-[14px] text-[var(--ink-muted)]">
            {subtab === 'scrap'
              ? '저장한 예쁜 옷 캡처가 없어요. 위 버튼으로 올려 보세요.'
              : '아직 이 분류의 옷이 없어요. 위 버튼으로 사진을 올려 보세요.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 px-5 pb-6 sm:grid-cols-3">
            {subItems.map((item) => (
              <div
                key={item.id}
                className="relative flex flex-col border border-[var(--rule)] bg-[var(--surface)]"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--surface-alt)]">
                  <span
                    className={`absolute left-1.5 top-1.5 z-[1] rounded-sm px-1.5 py-0.5 text-[10px] font-bold ${
                      item.source === 'scrap'
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : item.source === 'catalog'
                          ? 'bg-[var(--ink-muted)] text-[#FFFDF9]'
                          : 'bg-[var(--ink)] text-[var(--bg)]'
                    }`}
                  >
                    {item.source === 'scrap' ? '스크랩' : item.source === 'catalog' ? '기본' : '내 옷'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openLightbox(item.image, item.name)}
                    className="block h-full w-full cursor-zoom-in"
                    aria-label={`${item.name} 확대`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item)}
                    aria-label="삭제"
                    className="absolute right-1.5 top-1.5 z-[1] inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--rule)] bg-[rgba(255,253,249,0.92)] text-[#141311]"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
                <div className="border-t border-[var(--rule)] px-2.5 py-2">
                  <div className="text-[11px] font-semibold tracking-[0.04em] text-[var(--accent)]">
                    {CAT_LABELS[item.category]}
                  </div>
                  <div className="truncate text-[13px] font-medium" title={item.name}>
                    {item.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUseClosetItem(item)}
                    className="btn-outline mt-1.5 min-h-[36px] w-full px-2 text-[11.5px]"
                  >
                    <SparkleIcon className="h-3.5 w-3.5" />
                    이 옷으로 보드 변환
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="h-2" />
    </div>
  );
}
