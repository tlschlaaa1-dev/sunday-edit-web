'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { FREE_CREDITS } from '@/lib/appConfig';
import { DEFAULT_PROFILE, normalizeProfile } from '@/lib/profile';
import { SCHEDULE_OPTIONS } from '@/lib/looks';
import {
  INSPIRATION_MAX,
  normalizeInspirationImages,
  normalizeInspirationNote,
} from '@/lib/inspiration';
import { STORAGE_KEYS, readJSON, writeJSON } from '@/lib/storage';
import type {
  DayPlan,
  InspirationImage,
  LightboxState,
  MoodId,
  Profile,
  SavedBoard,
  ScheduleOption,
  TabId,
} from '@/lib/types';

const MAX_SAVED_BOARDS = 6;

function isTabId(value: unknown): value is TabId {
  return value === 'weekly' || value === 'calendar' || value === 'closet' || value === 'profile';
}

export interface ToastState {
  id: number;
  message: string;
}

export interface InspirationAddResult {
  /** localStorage 저장까지 성공했는지 (용량 초과 시 false) */
  ok: boolean;
  /** 실제로 새로 추가된 장수 */
  added: number;
  /** 추가 후 전체 장수 */
  total: number;
}

export interface AppContextValue {
  hydrated: boolean;
  // 프로필
  profile: Profile;
  updateProfile: (patch: Partial<Profile>) => void;
  // 내 취향 스크랩 (스타일 프로필 > 좋아하는 코디 사진, 최대 12장)
  inspirationImages: InspirationImage[];
  addInspirationImages: (items: InspirationImage[]) => InspirationAddResult;
  updateInspirationNote: (id: string, note: string) => void;
  removeInspirationImage: (id: string) => void;
  // 날짜별 코디 계획 (주간 에딧 일정 + 코디 캘린더가 함께 사용)
  plans: Record<string, DayPlan>;
  updatePlan: (dateKey: string, patch: Partial<DayPlan>) => void;
  clearPlan: (dateKey: string) => void;
  // 찜하기
  likes: Record<string, boolean>;
  toggleLike: (dateKey: string) => boolean;
  // AI 변환 크레딧 (가입 시 무료 7회)
  credits: number;
  spendCredit: () => boolean;
  // 저장된 보드
  boards: SavedBoard[];
  addBoard: (board: SavedBoard) => void;
  removeBoard: (id: string) => void;
  // 직접 추가한 일정
  customSchedules: ScheduleOption[];
  addCustomSchedule: (label: string, mood: MoodId) => ScheduleOption | null;
  allSchedules: ScheduleOption[];
  // UI
  toast: ToastState | null;
  showToast: (message: string) => void;
  lightbox: LightboxState | null;
  openLightbox: (src: string, title: string) => void;
  closeLightbox: () => void;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp 은 <AppProvider> 안에서만 써야 해요.');
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [plans, setPlans] = useState<Record<string, DayPlan>>({});
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [credits, setCredits] = useState<number>(FREE_CREDITS);
  const [boards, setBoards] = useState<SavedBoard[]>([]);
  const [inspirationImages, setInspirationImages] = useState<InspirationImage[]>([]);
  const [customSchedules, setCustomSchedules] = useState<ScheduleOption[]>([]);
  const [activeTab, setActiveTabState] = useState<TabId>('weekly');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const creditsRef = useRef<number>(FREE_CREDITS);

  // ① 첫 마운트: localStorage 에서 복원 (SSR 과의 날짜·저장값 불일치를 피하려고 effect 안에서)
  useEffect(() => {
    // 옛 프로필(단일 body·style·accent)도 새 형식으로 안전하게 마이그레이션
    const storedProfile = readJSON<unknown>(STORAGE_KEYS.profile, {});
    setProfile(normalizeProfile(storedProfile));

    setPlans(readJSON<Record<string, DayPlan>>(STORAGE_KEYS.plans, {}));
    setLikes(readJSON<Record<string, boolean>>(STORAGE_KEYS.likes, {}));

    const storedCredits = readJSON<number>(STORAGE_KEYS.credits, FREE_CREDITS);
    const safeCredits =
      typeof storedCredits === 'number' && Number.isFinite(storedCredits)
        ? Math.max(0, Math.floor(storedCredits))
        : FREE_CREDITS;
    creditsRef.current = safeCredits;
    setCredits(safeCredits);

    setBoards(readJSON<SavedBoard[]>(STORAGE_KEYS.boards, []));
    setInspirationImages(normalizeInspirationImages(readJSON<unknown>(STORAGE_KEYS.inspiration, [])));
    setCustomSchedules(readJSON<ScheduleOption[]>(STORAGE_KEYS.customSchedules, []));

    // PWA 바로가기(?tab=closet 등) → 그 탭으로 열기, 아니면 마지막 탭 복원
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const storedTab = readJSON<TabId | null>(STORAGE_KEYS.activeTab, null);
    if (isTabId(tabParam)) setActiveTabState(tabParam);
    else if (isTabId(storedTab)) setActiveTabState(storedTab);

    setHydrated(true);
  }, []);

  // ② 상태가 바뀔 때마다 localStorage 에 저장
  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.profile, profile);
  }, [hydrated, profile]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.plans, plans);
  }, [hydrated, plans]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.likes, likes);
  }, [hydrated, likes]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.credits, credits);
  }, [hydrated, credits]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.boards, boards);
  }, [hydrated, boards]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.inspiration, inspirationImages);
  }, [hydrated, inspirationImages]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.customSchedules, customSchedules);
  }, [hydrated, customSchedules]);

  useEffect(() => {
    if (hydrated) writeJSON(STORAGE_KEYS.activeTab, activeTab);
  }, [hydrated, activeTab]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // ③ 액션들
  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setProfile((prev) => normalizeProfile({ ...prev, ...patch }));
  }, []);

  const updatePlan = useCallback((dateKey: string, patch: Partial<DayPlan>) => {
    setPlans((prev) => ({ ...prev, [dateKey]: { ...prev[dateKey], ...patch } }));
  }, []);

  /** 내 취향 스크랩 — 최대 12장까지 추가. 저장 공간이 부족하면 상태를 바꾸지 않고 ok:false */
  const addInspirationImages = useCallback(
    (items: InspirationImage[]): InspirationAddResult => {
      const current = inspirationImages;
      const room = Math.max(0, INSPIRATION_MAX - current.length);
      if (room === 0) return { ok: true, added: 0, total: current.length };
      const next = normalizeInspirationImages([...current, ...items]).slice(0, INSPIRATION_MAX);
      const added = next.length - current.length;
      if (added <= 0) return { ok: true, added: 0, total: current.length };
      if (!writeJSON(STORAGE_KEYS.inspiration, next)) {
        return { ok: false, added: 0, total: current.length };
      }
      setInspirationImages(next);
      return { ok: true, added, total: next.length };
    },
    [inspirationImages]
  );

  const updateInspirationNote = useCallback(
    (id: string, note: string) => {
      const clean = normalizeInspirationNote(note);
      const next = inspirationImages.map((img) => (img.id === id ? { ...img, note: clean } : img));
      if (!writeJSON(STORAGE_KEYS.inspiration, next)) return;
      setInspirationImages(next);
    },
    [inspirationImages]
  );

  const removeInspirationImage = useCallback(
    (id: string) => {
      const next = inspirationImages.filter((img) => img.id !== id);
      if (next.length === inspirationImages.length) return;
      if (!writeJSON(STORAGE_KEYS.inspiration, next)) return;
      setInspirationImages(next);
    },
    [inspirationImages]
  );

  const clearPlan = useCallback((dateKey: string) => {
    setPlans((prev) => {
      if (!(dateKey in prev)) return prev;
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const toggleLike = useCallback(
    (dateKey: string): boolean => {
      const next = !likes[dateKey];
      setLikes((prev) => ({ ...prev, [dateKey]: !prev[dateKey] }));
      showToast(next ? '이 코디를 찜했어요' : '찜을 해제했어요');
      return next;
    },
    [likes, showToast]
  );

  /** 크레딧이 남아 있으면 1 차감하고 true. 부족하면 false. */
  const spendCredit = useCallback((): boolean => {
    if (creditsRef.current <= 0) return false;
    creditsRef.current -= 1;
    setCredits(creditsRef.current);
    return true;
  }, []);

  const addBoard = useCallback((board: SavedBoard) => {
    setBoards((prev) => [board, ...prev].slice(0, MAX_SAVED_BOARDS));
  }, []);

  const removeBoard = useCallback((id: string) => {
    setBoards((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const addCustomSchedule = useCallback((label: string, mood: MoodId): ScheduleOption | null => {
    const clean = label.trim().slice(0, 16);
    if (!clean) return null;
    const option: ScheduleOption = {
      id: `custom_${Date.now()}`,
      label: clean,
      short: clean.slice(0, 3),
      mood,
      custom: true,
    };
    setCustomSchedules((prev) => [...prev, option]);
    return option;
  }, []);

  const openLightbox = useCallback((src: string, title: string) => {
    setLightbox({ src, title });
  }, []);

  const closeLightbox = useCallback(() => setLightbox(null), []);

  const setActiveTab = useCallback((tab: TabId) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const allSchedules = useMemo<ScheduleOption[]>(
    () => [...SCHEDULE_OPTIONS, ...customSchedules],
    [customSchedules]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      profile,
      updateProfile,
      inspirationImages,
      addInspirationImages,
      updateInspirationNote,
      removeInspirationImage,
      plans,
      updatePlan,
      clearPlan,
      likes,
      toggleLike,
      credits,
      spendCredit,
      boards,
      addBoard,
      removeBoard,
      customSchedules,
      addCustomSchedule,
      allSchedules,
      toast,
      showToast,
      lightbox,
      openLightbox,
      closeLightbox,
      activeTab,
      setActiveTab,
    }),
    [
      hydrated,
      profile,
      updateProfile,
      inspirationImages,
      addInspirationImages,
      updateInspirationNote,
      removeInspirationImage,
      plans,
      updatePlan,
      clearPlan,
      likes,
      toggleLike,
      credits,
      spendCredit,
      boards,
      addBoard,
      removeBoard,
      customSchedules,
      addCustomSchedule,
      allSchedules,
      toast,
      showToast,
      lightbox,
      openLightbox,
      closeLightbox,
      activeTab,
      setActiveTab,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
