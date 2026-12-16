'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  LayoutDashboard,
  Map,
  Layers,
  BookOpen,
  Grid2x2,
  GitBranch,
  Headphones,
  Mic,
  Library,
  PenTool,
  Award,
  Sparkles,
  Landmark,
  Search,
  Flame,
  Inbox,
  Timer,
  Volume2,
  VolumeX,
  Settings,
  Menu,
  X,
  ArrowRight,
  Check,
  Languages,
  WifiOff,
  Database,
  LogOut,
  Loader2,
  Lock,
  UserRound,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { AiKeyModal } from '@/components/AiKeyModal';
import { PlacementDiagnosticModal } from '@/components/PlacementDiagnosticModal';
import { KanaQuickDrawer } from '@/components/KanaQuickDrawer';
import { OfflineIndicator } from '@/components/PwaManager';
import { KotoRoute } from '@/lib/koto-data';
import { buildKanaSearchEntries } from '@/lib/kana-data';
import {
  localizePos,
  NAV_SECTION_LABELS,
  ROUTE_LABELS,
  tx,
} from '@/lib/koto-i18n';
import {
  buildN5SearchIndex,
  filterN5SearchIndex,
  N5SearchEntry,
} from '@/lib/minna/n5-engine';

interface NavItem {
  id: KotoRoute;
  jpLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const ECOSYSTEM_NAV: NavItem[] = [
  { id: 'dashboard', jpLabel: 'ホーム', icon: LayoutDashboard },
  { id: 'learning-path', jpLabel: 'N5–N1', icon: Map },
  { id: 'review-center', jpLabel: 'SRS', icon: Layers },
];

const PILLARS_NAV: NavItem[] = [
  { id: 'vocabulary-lab', jpLabel: '語彙', icon: BookOpen },
  { id: 'kanji-studio', jpLabel: '漢字', icon: Grid2x2 },
  { id: 'grammar-studio', jpLabel: '文法', icon: GitBranch },
  { id: 'listening-and-shadowing', jpLabel: '聴解', icon: Headphones },
  { id: 'speaking-and-dialogue', jpLabel: '会話', icon: Mic },
  { id: 'reading-and-library', jpLabel: '読解', icon: Library },
  { id: 'writing-and-composition', jpLabel: '作文', icon: PenTool },
];

const MASTERY_NAV: NavItem[] = [
  { id: 'jlpt-exam-center', jpLabel: '模擬試験', icon: Award },
  { id: 'ai-sensei-tutor', jpLabel: '先生AI', icon: Sparkles, badge: 'AI' },
  { id: 'culture-and-keigo', jpLabel: '文化・敬語', icon: Landmark },
];

const ADMIN_NAV: NavItem[] = [
  { id: 'admin-database', jpLabel: '管理', icon: Database },
];

export function KotoShell({ children }: { children: React.ReactNode }) {
  const {
    userAccount,
    userPhotoUrl,
    isGuestSession,
    signOut,
    route,
    setRoute,
    activeJlpt,
    activeLessonNumber,
    completedLessons,
    lessonStats,
    streakDays,
    weeklyMinutes,
    uiLocale,
    setUiLocale,
    t,
    showFurigana,
    furiganaMode,
    cycleFuriganaMode,
    showRomaji,
    audioEnabled,
    toggleAudioEnabled,
    dueCount,
    commandOpen,
    setCommandOpen,
    setKanaDrawerOpen,
    openVocab,
    openKanji,
    openKana,
    openGrammar,
    speakJapanese,
    isOnline,
    toastMessage,
    geminiKeyActive,
  } = useKoto();

  const routeMeta = ROUTE_LABELS[route] ?? ROUTE_LABELS.dashboard;
  const breadcrumb = {
    realm: uiLocale === 'vi' ? routeMeta.realmVi : routeMeta.realmEn,
    module:
      route === 'lesson'
        ? t(`Bài ${String(activeLessonNumber).padStart(2, '0')}`, `Lesson ${String(activeLessonNumber).padStart(2, '0')}`)
        : uiLocale === 'vi'
          ? routeMeta.moduleVi
          : routeMeta.moduleEn,
    jp: routeMeta.jp,
  };

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchKind, setSearchKind] = useState<'all' | 'vocab' | 'kanji' | 'grammar' | 'kana'>('all');
  const [n5Index, setN5Index] = useState<N5SearchEntry[] | null>(null);
  const indexLoading = commandOpen && n5Index === null;

  useEffect(() => {
    if (!commandOpen || n5Index !== null) return;
    let cancelled = false;
    void buildN5SearchIndex()
      .then((entries) => {
        if (!cancelled) {
          setN5Index(entries);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setN5Index([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [commandOpen, n5Index]);

  const completedN5Count = useMemo(
    () => completedLessons.filter((n) => n >= 1 && n <= 25).length,
    [completedLessons]
  );
  const masteredN5Count = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, s]) => {
        const num = Number(k);
        return num >= 1 && num <= 25 && s.mastered;
      }).length,
    [lessonStats]
  );
  const completedN4Count = useMemo(
    () => completedLessons.filter((n) => n >= 26 && n <= 50).length,
    [completedLessons]
  );
  const completedN3Count = useMemo(
    () => completedLessons.filter((n) => n >= 51 && n <= 74).length,
    [completedLessons]
  );
  const completedN2Count = useMemo(
    () => completedLessons.filter((n) => n >= 75 && n <= 90).length,
    [completedLessons]
  );
  const completedN1Count = useMemo(
    () => completedLessons.filter((n) => n >= 91 && n <= 102).length,
    [completedLessons]
  );
  const masteredActiveLevelCount = useMemo(
    () =>
      Object.entries(lessonStats).filter(([k, s]) => {
        const num = Number(k);
        if (!s.mastered) return false;
        if (activeJlpt === 'N1') return num >= 91 && num <= 102;
        if (activeJlpt === 'N2') return num >= 75 && num <= 90;
        if (activeJlpt === 'N3') return num >= 51 && num <= 74;
        if (activeJlpt === 'N4') return num >= 26 && num <= 50;
        return num >= 1 && num <= 25;
      }).length,
    [lessonStats, activeJlpt]
  );
  const n5Pct = Math.round((completedN5Count / 25) * 100);
  const n4Pct = Math.round((completedN4Count / 25) * 100);
  const n3Pct = Math.round((completedN3Count / 24) * 100);
  const n2Pct = Math.round((completedN2Count / 16) * 100);
  const n1Pct = Math.round((completedN1Count / 12) * 100);
  const activeLevelDoneCount =
    activeJlpt === 'N1'
      ? completedN1Count
      : activeJlpt === 'N2'
        ? completedN2Count
        : activeJlpt === 'N3'
          ? completedN3Count
          : activeJlpt === 'N4'
            ? completedN4Count
            : completedN5Count;
  const activeLevelTotalCount =
    activeJlpt === 'N1'
      ? 12
      : activeJlpt === 'N2'
        ? 16
        : activeJlpt === 'N3'
          ? 24
          : 25;
  const activeMasteryPct =
    activeJlpt === 'N1'
      ? n1Pct
      : activeJlpt === 'N2'
        ? n2Pct
        : activeJlpt === 'N3'
          ? n3Pct
          : activeJlpt === 'N4'
            ? n4Pct
            : n5Pct;

  const completedMinutes = useMemo(() => {
    const todayIdx = (new Date().getDay() + 6) % 7;
    return weeklyMinutes[todayIdx] ?? 0;
  }, [weeklyMinutes]);

  const displayName = userAccount?.displayName || t('Học viên', 'Learner');
  const shortName = displayName.split(' ')[0] || displayName;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'K';

  const kanaSearchIndex = useMemo(() => buildKanaSearchEntries(), []);

  const kanaResults = useMemo(() => {
    if (searchKind !== 'all' && searchKind !== 'kana') return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return searchKind === 'kana' ? kanaSearchIndex.slice(0, 36) : [];
    }
    return kanaSearchIndex
      .filter(
        (k) =>
          k.hiragana.includes(q) ||
          k.katakana.includes(q) ||
          k.romaji.toLowerCase().includes(q) ||
          k.rowLabel.toLowerCase().includes(q) ||
          k.exampleVi.toLowerCase().includes(q) ||
          k.exampleEn.toLowerCase().includes(q)
      )
      .slice(0, searchKind === 'kana' ? 36 : 8);
  }, [kanaSearchIndex, searchQuery, searchKind]);

  const searchResults = useMemo(() => {
    if (!n5Index || searchKind === 'kana') return [];
    return filterN5SearchIndex(n5Index, searchQuery, searchKind, 36);
  }, [n5Index, searchQuery, searchKind]);

  const indexCounts = useMemo(() => {
    const kana = kanaSearchIndex.length;
    if (!n5Index) return { total: kana, vocab: 0, kanji: 0, grammar: 0, kana };
    let vocab = 0;
    let kanji = 0;
    let grammar = 0;
    for (const e of n5Index) {
      if (e.kind === 'vocab') vocab++;
      else if (e.kind === 'kanji') kanji++;
      else grammar++;
    }
    return { total: n5Index.length + kana, vocab, kanji, grammar, kana };
  }, [n5Index, kanaSearchIndex.length]);

  const handleNavClick = (id: KotoRoute) => {
    setRoute(id);
    setMobileNavOpen(false);
  };

  const renderNavSection = (title: string, items: NavItem[]) => (
    <div className="mb-4">
      <div className="px-4 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-outline/75">
        {title}
      </div>
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            route === item.id ||
            (item.id === 'learning-path' &&
              (route === 'lesson' || route === 'kana-foundation'));
          const isAiLocked = item.id === 'ai-sensei-tutor' && !geminiKeyActive;
          const itemLabel = ROUTE_LABELS[item.id]?.[uiLocale] ?? item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-4 py-2 text-[13px] transition-colors text-left cursor-pointer ${
                isActive
                  ? isAiLocked
                    ? 'bg-surface-container text-on-surface-variant font-semibold border-r-2 border-outline'
                    : 'bg-surface-container-lowest text-primary font-semibold border-r-2 border-primary'
                  : isAiLocked
                    ? 'text-outline/80 hover:bg-surface-container hover:text-on-surface-variant font-medium'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-medium'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isAiLocked
                      ? 'text-outline/70'
                      : isActive
                        ? 'text-primary'
                        : 'text-outline'
                  }`}
                />
                <span className="truncate">{itemLabel}</span>
              </span>
              {item.id === 'review-center' ? (
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-primary-fixed text-primary tabular-nums">
                  {dueCount}
                </span>
              ) : isAiLocked ? (
                <span
                  className="inline-flex items-center gap-1 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-xs bg-surface-container text-outline border border-on-surface/15 shrink-0"
                  title={t('Chưa kích hoạt Gemini API Key', 'Gemini API key inactive')}
                >
                  <Lock className="w-2.5 h-2.5" />
                  <span>{t('CHƯA BẬT', 'OFF')}</span>
                </span>
              ) : item.badge ? (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-primary text-on-primary">
                  {item.badge}
                </span>
              ) : (
                <span className="text-[10px] font-serif text-outline/70 shrink-0">
                  {item.jpLabel}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-surface-container-low border-r border-outline-variant/25">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-4 flex items-center gap-3 border-b border-outline-variant/15">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <div className="relative w-10 h-10 rounded-xs overflow-hidden shrink-0 border border-on-surface/15 bg-surface-container-lowest">
            <Image
              src="/images/koto_brand_emblem.jpg"
              alt="KOTO Hanko Emblem"
              fill
              sizes="40px"
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>
          <div>
            <div className="font-serif text-lg font-bold tracking-tight text-primary leading-none flex items-center gap-1.5">
              <span>KOTO</span>
              <span className="text-sm font-normal text-outline">言登</span>
            </div>
            <div className="text-[9.5px] uppercase tracking-[0.16em] text-outline mt-1 font-semibold">
              {t('Làm chủ Tiếng Nhật', 'Japanese Mastery')}
            </div>
          </div>
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto py-4" aria-label={t('Điều hướng chính', 'Main navigation')}>
        {renderNavSection(NAV_SECTION_LABELS.ecosystem[uiLocale], ECOSYSTEM_NAV)}
        {renderNavSection(NAV_SECTION_LABELS.pillars[uiLocale], PILLARS_NAV)}
        {renderNavSection(NAV_SECTION_LABELS.mastery[uiLocale], MASTERY_NAV)}
        {userAccount?.role === 'admin' && renderNavSection(NAV_SECTION_LABELS.admin[uiLocale], ADMIN_NAV)}
      </nav>

      {/* Bottom Mastery Card & Footer Links */}
      <div className="p-3.5 border-t border-outline-variant/25 bg-surface-container-low space-y-2.5">
        <button
          type="button"
          onClick={() => handleNavClick('learning-path')}
          className="w-full text-left bg-surface-container-lowest rounded-md p-3 border border-on-surface/10 hover:border-primary/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-on-surface">
              {t(`Tiến độ ${activeJlpt}`, `${activeJlpt} Mastery`)}
            </span>
            <span className="font-mono font-bold text-primary tabular-nums">
              {activeMasteryPct}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-surface-container rounded-xs overflow-hidden">
            <div
              className="h-full bg-primary rounded-xs transition-all"
              style={{ width: `${activeMasteryPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-outline tabular-nums">
            <span>
              {activeLevelDoneCount}/{activeLevelTotalCount} {t('Xong', 'Done')}
              {(activeJlpt === 'N5' || activeJlpt === 'N4' || activeJlpt === 'N3')
                ? ` · ${masteredActiveLevelCount} ${t('Đạt chuẩn', 'Mastered')}`
                : ''}
            </span>
            <span className="text-secondary font-medium">{t('Lộ trình →', 'View Path →')}</span>
          </div>
        </button>

        <div className="flex items-center justify-between gap-2 px-1 pt-0.5 text-xs text-on-surface-variant">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            className={`flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              route === 'settings' ? 'text-primary font-semibold' : ''
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{t('Cài đặt', 'Preferences')}</span>
          </button>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setKanaDrawerOpen(true);
                setMobileNavOpen(false);
              }}
              className="flex items-center gap-1 hover:text-primary transition-colors cursor-pointer font-jp font-semibold whitespace-nowrap shrink-0"
              title={t('Bảng chữ cái nhanh あ/ア (Alt+K)', 'Quick Kana Chart あ/ア (Alt+K)')}
            >
              <span>あ/ア</span>
            </button>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-1 hover:text-primary transition-colors cursor-pointer font-serif whitespace-nowrap shrink-0"
              title={t('Mở Từ điển & Tìm kiếm nhanh (⌘K)', 'Open Dictionary & Quick Search (⌘K)')}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>辞書</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex items-center gap-1 hover:text-error transition-colors cursor-pointer shrink-0"
              title={t('Đăng xuất', 'Sign Out')}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen bg-surface text-on-surface ${
        showFurigana ? '' : 'furigana-hidden'
      } ${showRomaji ? '' : 'romaji-hidden'}`}
    >
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block fixed left-0 top-0 bottom-0 w-[260px] z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-on-surface/35 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-[270px] max-w-[85vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg bg-surface-container text-on-surface z-20"
              aria-label={t('Đóng thanh điều hướng', 'Close navigation')}
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Top Sticky Header */}
      <header className="fixed top-0 right-0 left-0 lg:left-[260px] h-16 bg-surface/95 backdrop-blur-md border-b border-on-surface/10 z-30 px-4 md:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="lg:hidden p-2 rounded-md bg-surface-container-low border border-on-surface/10 text-on-surface hover:bg-surface-container"
            aria-label={t('Mở thanh điều hướng', 'Open navigation')}
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Canonical 2-Tier Breadcrumb */}
          <div className="hidden xl:flex items-center gap-1.5 pr-2.5 mr-0.5 border-r border-on-surface/10 text-[11px] font-mono shrink-0">
            <span className="text-outline tracking-wider">{breadcrumb.realm}</span>
            <span className="text-outline-variant">/</span>
            <span className="font-semibold text-on-surface">{breadcrumb.module}</span>
            <span className="text-primary font-serif font-bold">({breadcrumb.jp})</span>
          </div>

          {/* Search Bar Trigger (⌘K) */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden sm:flex items-center justify-between gap-3 w-48 md:w-64 px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs text-outline hover:border-on-surface/25 hover:bg-surface-container transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {tx(uiLocale, 'searchPlaceholderHeader')}
              </span>
            </span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-xs bg-surface-container-lowest border border-on-surface/15 text-on-surface-variant shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right Utility Cluster */}
        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          {!isOnline && (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary-fixed/50 border border-secondary/30 text-[11px] font-mono font-semibold text-secondary"
              title={tx(uiLocale, 'offlineTitle')}
            >
              <WifiOff className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {tx(uiLocale, 'offlineSavedDesktop')}
              </span>
              <span className="md:hidden">{tx(uiLocale, 'offlineMobile')}</span>
            </div>
          )}

          {/* Streak */}
          <div
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface tabular-nums"
            title={t('Chuỗi ngày học liên tiếp', 'Active daily study streak')}
          >
            <Flame className="w-3.5 h-3.5 text-primary" />
            <span>
              {streakDays} {t('ngày', streakDays === 1 ? 'day' : 'days')}
            </span>
          </div>

          {/* Due Counter */}
          <button
            type="button"
            onClick={() => setRoute('review-center')}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary-fixed/60 border border-primary/20 text-primary text-xs font-semibold hover:bg-primary-fixed transition-colors cursor-pointer tabular-nums"
            title={t('Mở hàng đợi ôn tập SRS', 'Open SRS Review Queue')}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>{dueCount} {t('Đến hạn', 'Due')}</span>
          </button>

          {/* Daily Goal */}
          <div className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container-low border border-on-surface/10 text-xs text-on-surface-variant tabular-nums">
            <Timer className="w-3.5 h-3.5 text-tertiary" />
            <span>
              <strong className="text-on-surface">{completedMinutes}</strong>/30{t('ph', 'm')}
            </span>
          </div>

          {/* VI | EN Language Switcher */}
          <div
            className="inline-flex rounded-md border border-on-surface/15 bg-surface-container-lowest p-0.5"
            role="group"
            aria-label={t('Chuyển ngôn ngữ giao diện', 'Switch UI Language')}
          >
            <button
              type="button"
              onClick={() => setUiLocale('vi')}
              className={`px-2 py-1 rounded-xs text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                uiLocale === 'vi'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              title="Tiếng Việt"
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => setUiLocale('en')}
              className={`px-2 py-1 rounded-xs text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                uiLocale === 'en'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              title="English"
            >
              EN
            </button>
          </div>

          {/* Audio Toggle */}
          <button
            type="button"
            onClick={toggleAudioEnabled}
            className={`p-2 rounded-md border transition-colors cursor-pointer ${
              audioEnabled
                ? 'bg-surface-container-lowest border-on-surface/15 text-on-surface hover:border-primary/40'
                : 'bg-surface-container border-on-surface/10 text-outline'
            }`}
            title={audioEnabled ? t('Đang bật phát âm thanh', 'Audio Synthesis Enabled') : t('Đang tắt âm thanh', 'Audio Muted')}
            aria-label={t('Bật/tắt âm thanh tiếng Nhật', 'Toggle Japanese audio')}
          >
            {audioEnabled ? (
              <Volume2 className="w-4 h-4 text-secondary" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          {/* Furigana Mode Cycle (Always / Smart / Off) */}
          <button
            type="button"
            onClick={cycleFuriganaMode}
            className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              furiganaMode === 'always'
                ? 'bg-primary-fixed/40 border-primary/35 text-primary font-semibold'
                : furiganaMode === 'smart'
                  ? 'bg-secondary-fixed/45 border-secondary/35 text-secondary font-semibold'
                  : 'bg-surface-container-lowest border-on-surface/15 text-outline'
            }`}
            title={tx(uiLocale, 'furiganaTitle')}
          >
            <Languages className="w-3.5 h-3.5 shrink-0" />
            <span className="font-serif">振仮名</span>
            <span className="text-[10px] font-mono uppercase">
              {furiganaMode === 'always'
                ? tx(uiLocale, 'furiganaOn')
                : furiganaMode === 'smart'
                  ? tx(uiLocale, 'furiganaSmart')
                  : tx(uiLocale, 'furiganaOff')}
            </span>
          </button>

          {/* Learner Profile */}
          <button
            type="button"
            onClick={() => setRoute('settings')}
            className="flex items-center gap-2 pl-2 border-l border-on-surface/10 cursor-pointer group"
            title={t('Hồ sơ & Cài đặt học viên', 'Learner Profile & Preferences')}
          >
            <div className="relative w-8 h-8 rounded-sm overflow-hidden border border-on-surface/15 bg-primary-fixed/40 flex items-center justify-center text-xs font-serif font-bold text-primary">
              {userPhotoUrl ? (
                <Image
                  src={userPhotoUrl}
                  alt={displayName}
                  fill
                  sizes="32px"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-xs font-semibold text-on-surface group-hover:text-primary transition-colors">
                {shortName}
              </div>
              <div className="text-[10px] text-outline">
                {isGuestSession
                  ? t('Học thử cục bộ', 'Guest Local')
                  : userAccount?.role === 'admin'
                    ? t('Quản trị', 'Admin')
                    : t(`Lộ trình ${activeJlpt}`, `${activeJlpt} Track`)}
              </div>
            </div>
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="lg:pl-[260px] pt-16 min-h-screen flex flex-col">
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          {isGuestSession && (
            <div className="mb-5 p-3.5 rounded-md bg-secondary-fixed/35 border border-secondary/30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-on-surface min-w-0">
                <UserRound className="w-4 h-4 text-secondary shrink-0" />
                <span>
                  {t(
                    'Bạn đang ở Chế độ Học thử (Anonymous): tiến độ chỉ lưu cục bộ trên trình duyệt này.',
                    'Guest Trial Active: progress is saved locally in this browser with zero cloud sync.'
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRoute('settings')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-secondary text-on-secondary text-xs font-semibold hover:opacity-95 cursor-pointer shrink-0"
              >
                <span>{t('Nâng cấp & Lưu vĩnh viễn', 'Upgrade & Sync')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {children}
        </div>

        <footer className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-on-surface/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-outline">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif font-semibold text-on-surface-variant">
              KOTO (KOTO&apos;s Apps) · 言登
            </span>
            <span aria-hidden="true">·</span>
            <span>{t('Hệ sinh thái Làm chủ Tiếng Nhật', 'Japanese Language Mastery Ecosystem')}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/privacy"
              className="hover:text-primary hover:underline underline-offset-4 transition-colors"
            >
              {t('Chính sách bảo mật', 'Privacy Policy')}
            </Link>
            <span aria-hidden="true">·</span>
            <a
              href="mailto:trung.persie96@gmail.com"
              className="font-mono hover:text-primary hover:underline underline-offset-4 transition-colors"
            >
              trung.persie96@gmail.com
            </a>
          </div>
        </footer>
      </main>

      {/* ⌘K Global Dictionary & N5 Corpus Search Modal */}
      {commandOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-14 px-4">
          <div
            className="fixed inset-0 bg-on-surface/40 backdrop-blur-xs"
            onClick={() => setCommandOpen(false)}
          />
          <div className="relative w-full max-w-2xl bg-surface-container-lowest rounded-lg border border-on-surface/20 shadow-lg overflow-hidden z-10">
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-on-surface/10">
              <Search className="w-4 h-4 text-primary shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'Tìm từ vựng, Kanji, ngữ pháp N5–N1 (Tiếng Nhật, romaji, Việt, Anh, L01–L102)...',
                  'Search N5–N1 vocab, kanji, grammar (JP, romaji, EN, VI, L01–L102)...'
                )}
                className="w-full text-sm bg-transparent outline-none text-on-surface placeholder:text-outline"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="text-xs font-mono px-2 py-1 rounded-xs bg-surface-container border border-on-surface/10 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Category Filter Tabs */}
            <div className="px-4 py-2 bg-surface-container-low border-b border-on-surface/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: 'all', label: `${t('Tất cả', 'All')} (${indexCounts.total})` },
                    { id: 'kana', label: `あ/ア Kana (${indexCounts.kana})` },
                    { id: 'vocab', label: `${t('Từ vựng', 'Vocab')} (${indexCounts.vocab})` },
                    { id: 'kanji', label: `Kanji (${indexCounts.kanji})` },
                    { id: 'grammar', label: `${t('Ngữ pháp', 'Grammar')} (${indexCounts.grammar})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSearchKind(tab.id)}
                    className={`px-2.5 py-1 rounded-xs text-[11px] font-mono font-semibold cursor-pointer tabular-nums whitespace-nowrap ${
                      searchKind === tab.id
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-[10px] font-mono text-outline">
                {t('Kho chỉ mục trọn bộ N5–N1 · Bài 00–102', 'Full N5–N1 Corpus Index · L00–102')}
              </span>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 sm:p-4 space-y-1.5">
              {indexLoading && !n5Index && searchKind !== 'kana' ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-outline">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>
                    {t(
                      'Đang lập chỉ mục trọn bộ 102 bài (N5 L01–25, N4 L26–50, N3 L51–74, N2 L75–90 & N1 L91–102)...',
                      'Indexing all 102 lessons (N5 L01–25, N4 L26–50, N3 L51–74, N2 L75–90 & N1 L91–102)...'
                    )}
                  </span>
                </div>
              ) : searchResults.length === 0 && kanaResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-outline">
                  {t(
                    `Không tìm thấy kết quả trong kho N5–N1 cho「${searchQuery}」. Hãy thử tiếng Nhật, romaji, tiếng Việt hoặc tiếng Anh.`,
                    `No matches in the N5–N1 corpus for「${searchQuery}」. Try Japanese, romaji, English, or Vietnamese.`
                  )}
                </div>
              ) : (
                <>
                  {kanaResults.map((k) => (
                    <div
                      key={`cmd-kana-${k.id}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-md hover:bg-surface-container-low border border-transparent hover:border-on-surface/10 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          openKana(k.hiragana);
                          setCommandOpen(false);
                        }}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <span className="text-[10px] font-jp font-bold px-1.5 py-0.5 rounded-xs shrink-0 bg-primary-fixed text-primary">
                          あ/ア
                        </span>
                        <span className="text-[9px] font-mono font-bold px-1 py-0.5 rounded-xs shrink-0 bg-surface-container text-outline">
                          L00
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-jp text-base font-bold text-on-surface">
                              {k.hiragana} / {k.katakana}
                            </span>
                            <span className="text-[11px] font-mono text-primary font-semibold">
                              /{k.romaji}/
                            </span>
                            <span className="text-[11px] text-outline">
                              {k.rowLabel}
                            </span>
                          </div>
                          <div className="text-xs text-on-surface-variant truncate">
                            {uiLocale === 'vi' ? k.exampleVi : k.exampleEn}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakJapanese(k.ttsText)}
                          className="p-1.5 rounded-sm text-secondary hover:bg-secondary-fixed/40 cursor-pointer"
                          title={t('Nghe phát âm', 'Listen')}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            openKana(k.hiragana);
                            setCommandOpen(false);
                          }}
                          className="p-1.5 rounded-sm text-outline hover:text-primary cursor-pointer"
                          title={t('Mở trong Bài 00 Kana', 'Open in Lesson 00 Kana')}
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {searchResults.map((entry) => {
                  const kindTag =
                    entry.kind === 'vocab'
                      ? { label: '語彙', cls: 'bg-secondary-fixed text-secondary' }
                      : entry.kind === 'kanji'
                        ? { label: '漢字', cls: 'bg-primary-fixed text-primary' }
                        : { label: '文法', cls: 'bg-tertiary-fixed text-tertiary' };

                  const handleSelect = () => {
                    if (entry.kind === 'vocab') {
                      openVocab(entry.sourceId, entry.lesson);
                    } else if (entry.kind === 'kanji') {
                      openKanji(entry.sourceId, entry.lesson);
                    } else {
                      openGrammar(entry.sourceId, entry.lesson);
                    }
                    setCommandOpen(false);
                  };

                  return (
                    <div
                      key={entry.key}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-md hover:bg-surface-container-low border border-transparent hover:border-on-surface/10 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={handleSelect}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <span
                          className={`text-[10px] font-serif font-bold px-1.5 py-0.5 rounded-xs shrink-0 ${kindTag.cls}`}
                        >
                          {kindTag.label}
                        </span>
                        <span
                          className={`text-[9px] font-mono font-bold px-1 py-0.5 rounded-xs shrink-0 ${
                            entry.jlpt === 'N1' || entry.jlpt === 'N2'
                              ? 'bg-primary-fixed text-primary'
                              : entry.jlpt === 'N3'
                                ? 'bg-tertiary-fixed text-tertiary'
                                : entry.jlpt === 'N4'
                                  ? 'bg-secondary-fixed text-secondary'
                                  : 'bg-surface-container text-outline'
                          }`}
                        >
                          {entry.jlpt}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-serif text-base font-bold text-on-surface">
                              {entry.title}
                            </span>
                            {entry.reading && (
                              <span className="text-xs text-outline truncate">
                                {entry.reading}
                              </span>
                            )}
                            {entry.romaji && (
                              <span className="text-[11px] font-mono text-outline/80 romaji-sub">
                                /{entry.romaji}/
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-on-surface-variant truncate">
                            {uiLocale === 'vi' ? entry.meaningVi : entry.meaningEn}
                          </div>
                          <div className="text-[10px] font-mono text-outline mt-0.5">
                            {entry.meta
                              .split(' · ')
                              .map((part, idx) =>
                                idx === 1 && entry.kind === 'vocab'
                                  ? localizePos(part, uiLocale)
                                  : part
                              )
                              .join(' · ')}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {entry.kind !== 'grammar' && (
                          <button
                            type="button"
                            onClick={() => speakJapanese(entry.title)}
                            className="p-1.5 rounded-sm text-secondary hover:bg-secondary-fixed/40 cursor-pointer"
                            title={t('Nghe phát âm', 'Listen')}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleSelect}
                          className="p-1.5 rounded-sm text-outline hover:text-primary cursor-pointer"
                          title={t(`Mở trong Bài ${entry.lesson}`, `Open in Lesson ${entry.lesson}`)}
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Kana Lookup Drawer (あ/ア · Alt+K) */}
      <KanaQuickDrawer />

      {/* BYOK Gemini API Key Popup */}
      <AiKeyModal />

      {/* 5-Minute Adaptive Placement Diagnostic Modal */}
      <PlacementDiagnosticModal />

      {/* Floating Offline & Auto-Sync Indicator */}
      <OfflineIndicator />

      {/* Transient Toast Banner */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-md bg-inverse-surface text-inverse-on-surface text-xs font-medium shadow-md border border-on-surface/20">
          <Check className="w-3.5 h-3.5 text-tertiary-fixed" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
