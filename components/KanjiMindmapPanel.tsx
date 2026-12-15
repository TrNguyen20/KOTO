'use client';

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  GitFork,
  Grid,
  Volume2,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  BookOpen,
  PenTool,
  AlertTriangle,
  SlidersHorizontal,
  Search,
  X,
  Crosshair,
  ChevronDown,
  ChevronUp,
  Orbit,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  PanelRightOpen,
  PanelRightClose,
  Info,
  Boxes,
  Eye,
  EyeOff,
  Check,
  PlusSquare,
  ArrowLeftRight,
} from 'lucide-react';
import {
  buildKanjiMindmapForChar,
  buildKanjiSrsIndex,
  ComponentRole,
  formatShortKanjiMeaning,
  getKanjiSrsStatus,
  HEN_TSUKURI_META,
  HenTsukuriPosition,
  KANGXI_RADICALS,
  KanjiSrsStatusMeta,
  KangxiRadicalMeta,
  MindmapRelationKind,
  UnifiedKanjiEntry,
} from '@/lib/kanji-knowledge';
import {
  buildCompactEdgeLabel,
  computeCompoundJlptUsageDensity,
  computeKanjiJlptUsageDensity,
  computePolarMindmapLayout,
  POLAR_CENTER_HEIGHT,
  POLAR_CENTER_WIDTH,
  POLAR_NODE_HEIGHT,
  POLAR_NODE_WIDTH,
  PolarNodeInput,
} from '@/lib/kanji-mindmap-layout';
import { WritingMasterySummary } from '@/components/KanjiQuickSelfTest';
import { HenTsukuriDiagram } from '@/components/HenTsukuriDiagram';
import { RubyText } from '@/components/RubyText';
import { JlptLevel, RubySegment } from '@/lib/koto-data';
import { ensureJoyoCompoundsForChar } from '@/lib/kanji-vocab-loader';
import { useKoto } from '@/context/KotoContext';

export type MindmapMode = 'polar' | 'bilateral' | 'decomposition' | 'radicals';
export type EdgeFilter = 'all' | MindmapRelationKind;
export type MindmapScope = 'filtered' | 'curriculum' | 'joyo';
export type MindmapColorLens = 'relation' | 'jlpt' | 'memory';
export type BlindRecallMode = 'off' | 'hide-char' | 'hide-meaning';
type BlindNodeStatus = 'revealed' | 'known' | 'forgot';
type RadicalStrokeBand = 'all' | '1-3' | '4-6' | '7-9' | '10+';

interface KanjiMindmapPanelProps {
  centerChar: string;
  catalog: UnifiedKanjiEntry[];
  filteredCatalog: UnifiedKanjiEntry[];
  writingMasteryMap: Map<string, WritingMasterySummary>;
  activeFilterCount?: number;
  filterPopoverContent?: React.ReactNode;
  onSelectKanji: (char: string) => void;
  onJumpToTab: (tab: 'dissection' | 'strokes' | 'lexicon') => void;
}

interface BezierCurveItem {
  key: string;
  char: string;
  d: string;
  kind: MindmapRelationKind;
}

interface LensVisualStyle {
  edgeHex: string;
  cardIdle: string;
  cardHovered: string;
  cardPinned: string;
  badgeText: string;
  badgeClass: string;
  priorityUrgent: boolean;
}

const POLAR_DEFAULT_CAP = 28;
const ZOOM_MIN = 0.52;
const ZOOM_MAX = 2.2;

function clampZoom(z: number): number {
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
}

function buildCompoundRubySegments(
  word: string,
  reading: string,
  showRuby: boolean
): RubySegment[] {
  if (!showRuby || !reading || word === reading) {
    return [{ text: word }];
  }
  const okuriMatch = word.match(/^([\u4e00-\u9faf々]+)([\u3040-\u309f]+)$/);
  if (okuriMatch && reading.endsWith(okuriMatch[2])) {
    const stemReading = reading.slice(0, reading.length - okuriMatch[2].length);
    if (stemReading) {
      return [{ text: okuriMatch[1], rt: stemReading }, { text: okuriMatch[2] }];
    }
  }
  return [{ text: word, rt: reading }];
}

const JLPT_LENS_STYLES: Record<
  JlptLevel,
  { hex: string; idle: string; hovered: string; pinned: string; badgeClass: string }
> = {
  N5: {
    hex: '#2f6f44',
    idle: 'bg-surface-container-lowest border-emerald-700/35 hover:border-emerald-700',
    hovered: 'bg-surface-container-lowest border-emerald-700',
    pinned: 'bg-emerald-500/12 border-emerald-700 ring-1 ring-emerald-700/35',
    badgeClass: 'text-emerald-800',
  },
  N4: {
    hex: '#0369a1',
    idle: 'bg-surface-container-lowest border-sky-700/35 hover:border-sky-700',
    hovered: 'bg-surface-container-lowest border-sky-700',
    pinned: 'bg-sky-500/12 border-sky-700 ring-1 ring-sky-700/35',
    badgeClass: 'text-sky-800',
  },
  N3: {
    hex: '#4338ca',
    idle: 'bg-surface-container-lowest border-indigo-700/35 hover:border-indigo-700',
    hovered: 'bg-surface-container-lowest border-indigo-700',
    pinned: 'bg-indigo-500/12 border-indigo-700 ring-1 ring-indigo-700/35',
    badgeClass: 'text-indigo-800',
  },
  N2: {
    hex: '#b45309',
    idle: 'bg-surface-container-lowest border-amber-700/40 hover:border-amber-700',
    hovered: 'bg-surface-container-lowest border-amber-700',
    pinned: 'bg-amber-500/14 border-amber-700 ring-1 ring-amber-700/35',
    badgeClass: 'text-amber-800',
  },
  N1: {
    hex: '#ae1d14',
    idle: 'bg-surface-container-lowest border-primary/45 hover:border-primary',
    hovered: 'bg-surface-container-lowest border-primary',
    pinned: 'bg-primary-fixed/35 border-primary ring-1 ring-primary/35',
    badgeClass: 'text-primary font-semibold',
  },
};

function formatCompactOnKun(entry?: UnifiedKanjiEntry): string {
  if (!entry) return '—';
  const onToken = entry.onyomi
    ?.split(/[・,、/\s]+/)
    .map((s) => s.trim())
    .find((s) => s && s !== '—' && s !== '-');
  const rawKun = entry.kunyomi
    ?.split(/[・,、/\s]+/)
    .map((s) => s.trim())
    .find((s) => s && s !== '—' && s !== '-');
  const kunToken = rawKun ? rawKun.replace(/^[-]/, '') : undefined;
  if (onToken && kunToken) return `${onToken} · ${kunToken}`;
  return onToken || kunToken || '—';
}

function srsStatusDotClass(status: KanjiSrsStatusMeta['status']): string {
  switch (status) {
    case 'mastered':
      return 'bg-tertiary';
    case 'due':
      return 'bg-red-600';
    case 'learning':
      return 'bg-secondary';
    case 'unqueued':
    default:
      return 'border border-outline/60 bg-surface-container-lowest';
  }
}

function densityTierStyles(tier: 'high' | 'medium' | 'low'): {
  text: string;
  bar: string;
} {
  switch (tier) {
    case 'high':
      return { text: 'text-tertiary font-semibold', bar: 'bg-tertiary' };
    case 'medium':
      return { text: 'text-secondary font-semibold', bar: 'bg-secondary' };
    case 'low':
    default:
      return { text: 'text-outline', bar: 'bg-outline/60' };
  }
}



export function KanjiMindmapPanel({
  centerChar,
  catalog,
  filteredCatalog,
  writingMasteryMap,
  activeFilterCount = 0,
  filterPopoverContent,
  onSelectKanji,
  onJumpToTab,
}: KanjiMindmapPanelProps) {
  const {
    srsCards,
    addSrsCard,
    addSrsCardsBatch,
    gradeOrAddKanjiSrs,
    speakJapanese,
    showFurigana,
    showRomaji,
    uiLocale,
    t,
  } = useKoto();
  const isVi = uiLocale === 'vi';

  const [mode, setMode] = useState<MindmapMode>('polar');
  const [scope, setScope] = useState<MindmapScope>('curriculum');
  const [edgeFilter, setEdgeFilter] = useState<EdgeFilter>('all');
  const [colorLens, setColorLens] = useState<MindmapColorLens>('relation');
  const [trail, setTrail] = useState<string[]>([centerChar]);
  const [radicalSearchQuery, setRadicalSearchQuery] = useState('');
  const [radicalPosFilter, setRadicalPosFilter] = useState<'all' | HenTsukuriPosition>('all');
  const [radicalStrokeFilter, setRadicalStrokeFilter] = useState<RadicalStrokeBand>('all');
  const [showFullKangxi, setShowFullKangxi] = useState(false);
  const [selectedRadicalKey, setSelectedRadicalKey] = useState<string | null>(null);
  const [radicalBatchFeedback, setRadicalBatchFeedback] = useState<{
    key: string;
    added: number;
  } | null>(null);
  const [pinnedState, setPinnedState] = useState<{ center: string; char: string } | null>(null);
  const [hoveredState, setHoveredState] = useState<{ center: string; char: string } | null>(null);

  const pinnedChar = pinnedState?.center === centerChar ? pinnedState.char : null;
  const hoveredChar = hoveredState?.center === centerChar ? hoveredState.char : null;

  const setPinnedChar = useCallback(
    (next: string | null | ((prev: string | null) => string | null)) => {
      setPinnedState((prev) => {
        const prevChar = prev?.center === centerChar ? prev.char : null;
        const resolved = typeof next === 'function' ? next(prevChar) : next;
        return resolved ? { center: centerChar, char: resolved } : null;
      });
    },
    [centerChar]
  );

  const setHoveredChar = useCallback(
    (next: string | null | ((prev: string | null) => string | null)) => {
      setHoveredState((prev) => {
        const prevChar = prev?.center === centerChar ? prev.char : null;
        const resolved = typeof next === 'function' ? next(prevChar) : next;
        return resolved ? { center: centerChar, char: resolved } : null;
      });
    },
    [centerChar]
  );

  const [showAllRadicals, setShowAllRadicals] = useState(false);
  const [showAllPhonetics, setShowAllPhonetics] = useState(false);
  const [showAllCompounds, setShowAllCompounds] = useState(false);
  const [showAllConfusables, setShowAllConfusables] = useState(false);
  const [showAllAntonyms, setShowAllAntonyms] = useState(false);
  const [showAllComponents, setShowAllComponents] = useState(false);
  const [showAllPolarNodes, setShowAllPolarNodes] = useState(false);
  const [expandedDecompKeys, setExpandedDecompKeys] = useState<Record<string, boolean>>({});
  const [curves, setCurves] = useState<BezierCurveItem[]>([]);

  // 2-Way Blind Mindmap Recall state keyed on centerChar + scope + blindMode
  const [blindMode, setBlindMode] = useState<BlindRecallMode>('off');
  const [blindRecallState, setBlindRecallState] = useState<{
    key: string;
    map: Record<string, BlindNodeStatus>;
  }>({ key: '', map: {} });
  const [batchFeedback, setBatchFeedback] = useState<{
    key: string;
    added: number;
  } | null>(null);

  // Fullscreen & Collapsed Floating Washi Drawer state
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenDrawerOpen, setFullscreenDrawerOpen] = useState(false);

  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const [quickJumpQuery, setQuickJumpQuery] = useState('');
  const [quickJumpFocused, setQuickJumpFocused] = useState(false);

  // Polar canvas dimensions + Pan & Zoom state keyed cleanly by layout identity
  const polarViewportRef = useRef<HTMLDivElement | null>(null);
  const [polarBoxSize, setPolarBoxSize] = useState<{ width: number; height: number }>({
    width: 760,
    height: 560,
  });
  const [userViewport, setUserViewport] = useState<{
    key: string;
    tx: number;
    ty: number;
    scale: number;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const panSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  // Bilateral DOM curve refs
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const centerNodeRef = useRef<HTMLButtonElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLElement | null>>({});
  const popoverWrapRef = useRef<HTMLDivElement | null>(null);
  const quickJumpWrapRef = useRef<HTMLDivElement | null>(null);

  const kanjiSrsIndex = useMemo(() => buildKanjiSrsIndex(srsCards), [srsCards]);
  const vocabSrsFrontSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of srsCards) {
      if (c.kind === 'vocab') set.add(c.front);
    }
    return set;
  }, [srsCards]);

  const displayTrail = useMemo(() => {
    if (trail[trail.length - 1] === centerChar) return trail;
    return [...trail.slice(-6), centerChar];
  }, [trail, centerChar]);

  const curriculumCatalog = useMemo(
    () => catalog.filter((c) => c.sourceTier !== 'joyo_extended'),
    [catalog]
  );

  const activeNetworkPool = useMemo(() => {
    if (scope === 'joyo') return catalog;
    const pool = scope === 'filtered' ? filteredCatalog : curriculumCatalog;
    if (pool.some((c) => c.char === centerChar)) return pool;
    const centerEntry = catalog.find((c) => c.char === centerChar);
    return centerEntry ? [centerEntry, ...pool] : pool;
  }, [scope, catalog, filteredCatalog, curriculumCatalog, centerChar]);

  const mindmap = useMemo(
    () => buildKanjiMindmapForChar(centerChar, activeNetworkPool),
    [centerChar, activeNetworkPool]
  );

  const navigateCenter = useCallback(
    (nextChar: string) => {
      setHoveredState(null);
      setPinnedState(null);
      setShowAllRadicals(false);
      setShowAllPhonetics(false);
      setShowAllCompounds(false);
      setShowAllConfusables(false);
      setShowAllAntonyms(false);
      setShowAllComponents(false);
      setShowAllPolarNodes(false);
      setExpandedDecompKeys({});
      setUserViewport(null);
      setTrail((prev) => {
        const idx = prev.indexOf(nextChar);
        if (idx !== -1) return prev.slice(0, idx + 1);
        return [...prev.slice(-6), nextChar];
      });
      onSelectKanji(nextChar);
    },
    [onSelectKanji]
  );

  const enterFullscreen = useCallback(() => {
    setIsFullscreen(true);
    setFullscreenDrawerOpen(false);
    setUserViewport(null);
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    setFullscreenDrawerOpen(false);
    setUserViewport(null);
  }, []);

  const blindSessionKey = `${centerChar}:${scope}:${blindMode}`;
  const blindMap = useMemo(
    () => (blindRecallState.key === blindSessionKey ? blindRecallState.map : {}),
    [blindRecallState, blindSessionKey]
  );

  const revealBlindNode = useCallback(
    (char: string) => {
      if (blindMode === 'off') return;
      setBlindRecallState((prev) => {
        const curMap = prev.key === blindSessionKey ? prev.map : {};
        if (curMap[char]) return prev;
        return {
          key: blindSessionKey,
          map: { ...curMap, [char]: 'revealed' },
        };
      });
    },
    [blindMode, blindSessionKey]
  );

  const gradeBlindNode = useCallback(
    (entry: UnifiedKanjiEntry, grade: 'good' | 'again') => {
      gradeOrAddKanjiSrs(
        {
          char: entry.char,
          reading: `${entry.onyomi} / ${entry.kunyomi}`,
          meaning: isVi ? entry.meaningVi : entry.meaningEn,
          jlpt: entry.officialJlpt,
          lesson: entry.lesson,
          context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
        },
        grade
      );
      setBlindRecallState((prev) => {
        const curMap = prev.key === blindSessionKey ? prev.map : {};
        return {
          key: blindSessionKey,
          map: { ...curMap, [entry.char]: grade === 'good' ? 'known' : 'forgot' },
        };
      });
    },
    [gradeOrAddKanjiSrs, isVi, blindSessionKey]
  );

  const resetBlindSession = useCallback(() => {
    setBlindRecallState({ key: blindSessionKey, map: {} });
  }, [blindSessionKey]);

  const validPinnedChar =
    pinnedChar && mindmap?.relationsByChar[pinnedChar] ? pinnedChar : null;

  const pinnedDetail = useMemo(() => {
    if (!mindmap || !validPinnedChar) return null;
    return mindmap.relationsByChar[validPinnedChar] ?? null;
  }, [mindmap, validPinnedChar]);

  // Lazy-hydrate bilingual compound chunks for extended Jōyō center or pinned nodes
  useEffect(() => {
    const targets = [mindmap?.center, pinnedDetail?.entry];
    for (const entry of targets) {
      if (
        entry?.sourceTier === 'joyo_extended' &&
        entry.vocabPackId &&
        entry.compounds.length === 0
      ) {
        void ensureJoyoCompoundsForChar(entry.char, entry.vocabPackId);
      }
    }
  }, [mindmap?.center, pinnedDetail?.entry]);

  // Quick-jump matches across full catalog
  const quickJumpResults = useMemo(() => {
    const q = quickJumpQuery.trim().toLowerCase();
    if (!q) return [];
    return catalog
      .filter(
        (c) =>
          c.char.includes(q) ||
          c.hanViet.toLowerCase().includes(q) ||
          c.shortMeaningVi.toLowerCase().includes(q) ||
          c.shortMeaningEn.toLowerCase().includes(q) ||
          c.meaningVi.toLowerCase().includes(q) ||
          c.meaningEn.toLowerCase().includes(q) ||
          c.onyomi.toLowerCase().includes(q) ||
          c.kunyomi.toLowerCase().includes(q)
      )
      .slice(0, 7);
  }, [catalog, quickJumpQuery]);

  // Outside click closes Filter Popover & Quick Jump
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (filterPopoverOpen && popoverWrapRef.current && !popoverWrapRef.current.contains(target)) {
        setFilterPopoverOpen(false);
      }
      if (quickJumpFocused && quickJumpWrapRef.current && !quickJumpWrapRef.current.contains(target)) {
        setQuickJumpFocused(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [filterPopoverOpen, quickJumpFocused]);

  // Deduplicated / branch-filtered node lists
  const fullConfusableList = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter === 'confusable') return mindmap.confusablePeers;
    if (edgeFilter === 'all') {
      return mindmap.confusablePeers.filter(
        (cp) => mindmap.relationsByChar[cp.char]?.primaryKind === 'confusable'
      );
    }
    return [];
  }, [mindmap, edgeFilter]);

  const fullAntonymList = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter === 'antonym') return mindmap.antonymPeers;
    if (edgeFilter === 'all') {
      return mindmap.antonymPeers.filter(
        (ap) => mindmap.relationsByChar[ap.entry.char]?.primaryKind === 'antonym'
      );
    }
    return [];
  }, [mindmap, edgeFilter]);

  const fullRadicalList = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter === 'radical') return mindmap.radicalPeers;
    if (edgeFilter === 'all') {
      return mindmap.radicalPeers.filter(
        (p) => mindmap.relationsByChar[p.char]?.primaryKind === 'radical'
      );
    }
    return [];
  }, [mindmap, edgeFilter]);

  const fullPhoneticList = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter === 'phonetic') return mindmap.phoneticPeers;
    if (edgeFilter === 'all') {
      return mindmap.phoneticPeers.filter(
        (p) => mindmap.relationsByChar[p.char]?.primaryKind === 'phonetic'
      );
    }
    return [];
  }, [mindmap, edgeFilter]);

  const fullCompoundList = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter === 'compound') return mindmap.compoundBridges;
    if (edgeFilter === 'all') {
      return mindmap.compoundBridges.filter(
        (b) => mindmap.relationsByChar[b.partner.char]?.primaryKind === 'compound'
      );
    }
    return [];
  }, [mindmap, edgeFilter]);

  const fullComponentList = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter === 'component') return mindmap.componentPeers;
    if (edgeFilter === 'all') {
      return mindmap.componentPeers.filter(
        (cp) => mindmap.relationsByChar[cp.entry.char]?.primaryKind === 'component'
      );
    }
    return [];
  }, [mindmap, edgeFilter]);

  const visibleConfusables = showAllConfusables
    ? fullConfusableList
    : fullConfusableList.slice(0, 6);
  const visibleAntonyms = showAllAntonyms
    ? fullAntonymList
    : fullAntonymList.slice(0, 6);
  const visibleRadicalPeers = showAllRadicals
    ? fullRadicalList
    : fullRadicalList.slice(0, 6);
  const visiblePhoneticPeers = showAllPhonetics
    ? fullPhoneticList
    : fullPhoneticList.slice(0, 6);
  const visibleCompoundBridges = showAllCompounds
    ? fullCompoundList
    : fullCompoundList.slice(0, 6);
  const visibleComponentPeers = showAllComponents
    ? fullComponentList
    : fullComponentList.slice(0, 6);

  // Batch Branch-to-SRS candidates capped at max 25 unqueued cards in active branch/view
  const batchBranchKey = `${centerChar}:${scope}:${edgeFilter}:${mode}`;
  const batchCandidates = useMemo(() => {
    if (!mindmap || mode === 'radicals') return [] as UnifiedKanjiEntry[];
    const seen = new Set<string>();
    const list: UnifiedKanjiEntry[] = [];
    const pushIfUnqueued = (entry?: UnifiedKanjiEntry) => {
      if (!entry || seen.has(entry.char)) return;
      seen.add(entry.char);
      if (getKanjiSrsStatus(entry.char, kanjiSrsIndex).status === 'unqueued') {
        list.push(entry);
      }
    };

    pushIfUnqueued(mindmap.center);
    if (mode === 'decomposition') {
      for (const branch of mindmap.decompositionTree) {
        for (const p of branch.peers) {
          pushIfUnqueued(p);
        }
      }
    } else {
      for (const cp of fullConfusableList) pushIfUnqueued(cp.entry);
      for (const ant of fullAntonymList) pushIfUnqueued(ant.entry);
      for (const peer of fullPhoneticList) pushIfUnqueued(peer);
      for (const bridge of fullCompoundList) pushIfUnqueued(bridge.partner);
      for (const compPeer of fullComponentList) pushIfUnqueued(compPeer.entry);
      for (const peer of fullRadicalList) pushIfUnqueued(peer);
    }

    return list.slice(0, 25);
  }, [
    mindmap,
    mode,
    kanjiSrsIndex,
    fullConfusableList,
    fullAntonymList,
    fullPhoneticList,
    fullCompoundList,
    fullComponentList,
    fullRadicalList,
  ]);

  // Polar graph node assembly & collision-free spatial layout
  const { allPolarInputs, cappedPolarInputs } = useMemo(() => {
    if (!mindmap) {
      return { allPolarInputs: [] as PolarNodeInput[], cappedPolarInputs: [] as PolarNodeInput[] };
    }
    const items: PolarNodeInput[] = [];
    const seen = new Set<string>();

    const pushItem = (
      char: string,
      wingKind: MindmapRelationKind,
      baseScore: number
    ) => {
      if (seen.has(char)) return;
      const detail = mindmap.relationsByChar[char];
      if (!detail) return;
      seen.add(char);
      items.push({
        char,
        detail,
        wingKind,
        edgeLabel: buildCompactEdgeLabel(wingKind, mindmap.center, detail, isVi),
        priorityScore: baseScore + (detail.kinds.length - 1) * 15,
      });
    };

    fullConfusableList.forEach((cp, idx) =>
      pushItem(cp.char, 'confusable', 120 - idx * 3)
    );
    fullAntonymList.forEach((ant, idx) =>
      pushItem(ant.entry.char, 'antonym', 116 - idx * 3)
    );
    fullPhoneticList.forEach((peer, idx) =>
      pushItem(peer.char, 'phonetic', 105 - idx * 2)
    );
    fullCompoundList.forEach((bridge, idx) =>
      pushItem(
        bridge.partner.char,
        'compound',
        110 - idx * 2 + Math.min(12, bridge.compounds.length * 4)
      )
    );
    fullComponentList.forEach((compPeer, idx) =>
      pushItem(
        compPeer.entry.char,
        'component',
        94 - idx * 2 + compPeer.sharedComponents.length * 6
      )
    );
    fullRadicalList.forEach((peer, idx) =>
      pushItem(peer.char, 'radical', 85 - idx * 2)
    );

    let limited = items;
    if (!showAllPolarNodes && items.length > POLAR_DEFAULT_CAP) {
      // Interleave fairly by priorityScore so top branches never get starved
      const top = [...items]
        .sort((a, b) => b.priorityScore - a.priorityScore)
        .slice(0, POLAR_DEFAULT_CAP);
      const topSet = new Set(top.map((tItem) => tItem.char));
      limited = items.filter((it) => topSet.has(it.char));
    }

    return { allPolarInputs: items, cappedPolarInputs: limited };
  }, [
    mindmap,
    fullConfusableList,
    fullAntonymList,
    fullPhoneticList,
    fullCompoundList,
    fullComponentList,
    fullRadicalList,
    showAllPolarNodes,
    isVi,
  ]);

  const polarLayout = useMemo(
    () => computePolarMindmapLayout(cappedPolarInputs, edgeFilter),
    [cappedPolarInputs, edgeFilter]
  );

  const fitKey = `${centerChar}:${scope}:${edgeFilter}:${showAllPolarNodes ? 'all' : 'cap'}`;

  const autoFitViewport = useMemo(() => {
    const bw = Math.max(300, polarBoxSize.width);
    const bh = Math.max(300, polarBoxSize.height);
    const { worldBounds } = polarLayout;
    const scaleX = (bw - 36) / Math.max(1, worldBounds.width);
    const scaleY = (bh - 36) / Math.max(1, worldBounds.height);
    const scale = clampZoom(Math.min(1.02, Math.min(scaleX, scaleY)));
    const worldMidX = (worldBounds.minX + worldBounds.maxX) / 2;
    const worldMidY = (worldBounds.minY + worldBounds.maxY) / 2;
    return {
      tx: -worldMidX * scale,
      ty: -worldMidY * scale,
      scale,
    };
  }, [polarBoxSize, polarLayout]);

  const activeViewport =
    userViewport && userViewport.key === fitKey ? userViewport : autoFitViewport;

  const zoomAroundScreenOffset = useCallback(
    (nextRawScale: number, offsetFromCenterX = 0, offsetFromCenterY = 0) => {
      const nextScale = clampZoom(nextRawScale);
      const prev = activeViewport;
      const worldX = (offsetFromCenterX - prev.tx) / prev.scale;
      const worldY = (offsetFromCenterY - prev.ty) / prev.scale;
      setUserViewport({
        key: fitKey,
        scale: nextScale,
        tx: offsetFromCenterX - worldX * nextScale,
        ty: offsetFromCenterY - worldY * nextScale,
      });
    },
    [activeViewport, fitKey]
  );

  // Measure polar container dynamically
  useEffect(() => {
    if (mode !== 'polar') return;
    const el = polarViewportRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setPolarBoxSize((prev) =>
          Math.abs(prev.width - rect.width) > 1 || Math.abs(prev.height - rect.height) > 1
            ? { width: rect.width, height: rect.height }
            : prev
        );
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  // Non-passive mouse wheel zoom inside Polar viewport anchored on cursor
  useEffect(() => {
    if (mode !== 'polar') return;
    const el = polarViewportRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const offsetX = e.clientX - rect.left - rect.width / 2;
      const offsetY = e.clientY - rect.top - rect.height / 2;
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      zoomAroundScreenOffset(activeViewport.scale * factor, offsetX, offsetY);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [mode, activeViewport, zoomAroundScreenOffset]);

  // Keyboard navigation + Polar zoom shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        if (e.key === 'Escape') {
          setQuickJumpFocused(false);
          setFilterPopoverOpen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (filterPopoverOpen) {
          setFilterPopoverOpen(false);
        } else if (isFullscreen && fullscreenDrawerOpen) {
          setFullscreenDrawerOpen(false);
        } else if (isFullscreen) {
          exitFullscreen();
        } else if (validPinnedChar) {
          setPinnedState(null);
        }
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'f') {
        if (mode !== 'radicals') {
          e.preventDefault();
          if (isFullscreen) {
            exitFullscreen();
          } else {
            enterFullscreen();
          }
        }
        return;
      }

      if (e.altKey && e.key === 'ArrowLeft' && displayTrail.length > 1) {
        e.preventDefault();
        const prevChar = displayTrail[displayTrail.length - 2];
        if (prevChar) navigateCenter(prevChar);
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 's') {
        if (pinnedDetail?.entry) {
          speakJapanese(pinnedDetail.entry.compounds[0]?.word ?? pinnedDetail.entry.char);
        } else if (mindmap) {
          speakJapanese(mindmap.center.compounds[0]?.word ?? mindmap.center.char);
        }
        return;
      }

      if (mode === 'polar' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === '=' || e.key === '+') {
          e.preventDefault();
          zoomAroundScreenOffset(activeViewport.scale + 0.16);
        } else if (e.key === '-') {
          e.preventDefault();
          zoomAroundScreenOffset(activeViewport.scale - 0.16);
        } else if (e.key === '0') {
          e.preventDefault();
          setUserViewport(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    filterPopoverOpen,
    isFullscreen,
    fullscreenDrawerOpen,
    enterFullscreen,
    exitFullscreen,
    validPinnedChar,
    displayTrail,
    navigateCenter,
    pinnedDetail,
    mindmap,
    speakJapanese,
    mode,
    activeViewport.scale,
    zoomAroundScreenOffset,
  ]);

  // Bilateral DOM Bezier curves recomputation
  const recomputeBezierCurves = useCallback(() => {
    const container = canvasRef.current;
    const centerEl = centerNodeRef.current;
    if (!container || !centerEl) {
      setCurves([]);
      return;
    }

    const rootRect = container.getBoundingClientRect();
    const cRect = centerEl.getBoundingClientRect();
    if (rootRect.width === 0 || cRect.width === 0) return;

    const cLeft = cRect.left - rootRect.left;
    const cRight = cRect.right - rootRect.left;
    const cMidX = cLeft + cRect.width / 2;
    const cMidY = cRect.top - rootRect.top + cRect.height / 2;

    const nextCurves: BezierCurveItem[] = [];
    for (const [key, el] of Object.entries(nodeRefs.current)) {
      if (!el) continue;
      const nRect = el.getBoundingClientRect();
      if (nRect.width === 0) continue;

      const colonIdx = key.indexOf(':');
      const kind = key.slice(0, colonIdx) as MindmapRelationKind;
      const char = key.slice(colonIdx + 1);
      const nMidX = nRect.left - rootRect.left + nRect.width / 2;
      const nMidY = nRect.top - rootRect.top + nRect.height / 2;

      const isLeftWing = nMidX < cMidX;
      const x1 = isLeftWing ? cLeft : cRight;
      const x2 = isLeftWing
        ? nRect.right - rootRect.left
        : nRect.left - rootRect.left;

      const dx = x2 - x1;
      const cx1 = x1 + dx * 0.48;
      const cx2 = x1 + dx * 0.52;

      nextCurves.push({
        key,
        char,
        kind,
        d: `M ${x1.toFixed(1)} ${cMidY.toFixed(1)} C ${cx1.toFixed(1)} ${cMidY.toFixed(1)}, ${cx2.toFixed(1)} ${nMidY.toFixed(1)}, ${x2.toFixed(1)} ${nMidY.toFixed(1)}`,
      });
    }

    setCurves(nextCurves);
  }, []);

  useLayoutEffect(() => {
    if (mode !== 'bilateral') return;
    const raf = requestAnimationFrame(() => {
      recomputeBezierCurves();
    });
    return () => cancelAnimationFrame(raf);
  }, [
    mode,
    recomputeBezierCurves,
    visibleRadicalPeers,
    visiblePhoneticPeers,
    visibleCompoundBridges,
    visibleConfusables,
    visibleAntonyms,
    visibleComponentPeers,
    centerChar,
    edgeFilter,
    blindMode,
  ]);

  useEffect(() => {
    if (mode !== 'bilateral') return;
    const container = canvasRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        recomputeBezierCurves();
      });
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [mode, recomputeBezierCurves]);

  // 214 Kangxi Radicals + Hen-tsukuri Dictionary Pool & Indexes
  const radicalsPool =
    scope === 'filtered'
      ? filteredCatalog
      : scope === 'curriculum'
        ? curriculumCatalog
        : catalog;

  const radicalCatalogRows = useMemo(() => {
    const groups = new Map<string, UnifiedKanjiEntry[]>();
    for (const item of radicalsPool) {
      const key = item.radicalNormalized || '他';
      const arr = groups.get(key) ?? [];
      arr.push(item);
      groups.set(key, arr);
    }

    const jlptOrder: Record<JlptLevel, number> = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };

    return KANGXI_RADICALS.map((meta: KangxiRadicalMeta) => {
      const rawItems = groups.get(meta.key) ?? [];
      const items = [...rawItems].sort(
        (a, b) =>
          jlptOrder[a.officialJlpt] - jlptOrder[b.officialJlpt] ||
          a.strokes - b.strokes ||
          a.lesson - b.lesson
      );
      let masteredCount = 0;
      let inSrsCount = 0;
      let blindPassedCount = 0;
      for (const it of items) {
        const st = getKanjiSrsStatus(it.char, kanjiSrsIndex).status;
        if (st === 'mastered') masteredCount++;
        if (st !== 'unqueued') inSrsCount++;
        if (writingMasteryMap.get(it.char)?.blindPassed) blindPassedCount++;
      }
      return {
        meta,
        items,
        masteredCount,
        inSrsCount,
        blindPassedCount,
      };
    });
  }, [radicalsPool, kanjiSrsIndex, writingMasteryMap]);

  const activeRadicalTotalCount = useMemo(
    () => radicalCatalogRows.filter((r) => r.items.length > 0).length,
    [radicalCatalogRows]
  );

  const radicalPositionCounts = useMemo(() => {
    const counts: Record<'all' | HenTsukuriPosition, number> = {
      all: 0,
      hen: 0,
      tsukuri: 0,
      kanmuri: 0,
      ashi: 0,
      tare: 0,
      nyou: 0,
      kamae: 0,
      independent: 0,
    };
    const q = radicalSearchQuery.trim().toLowerCase();
    for (const row of radicalCatalogRows) {
      if (!showFullKangxi && row.items.length === 0) continue;
      if (radicalStrokeFilter !== 'all') {
        const s = row.meta.strokes;
        if (radicalStrokeFilter === '1-3' && (s < 1 || s > 3)) continue;
        if (radicalStrokeFilter === '4-6' && (s < 4 || s > 6)) continue;
        if (radicalStrokeFilter === '7-9' && (s < 7 || s > 9)) continue;
        if (radicalStrokeFilter === '10+' && s < 10) continue;
      }
      if (q) {
        const hit =
          row.meta.key.includes(q) ||
          row.meta.glyph.includes(q) ||
          row.meta.variants.some((v) => v.includes(q)) ||
          String(row.meta.number) === q ||
          `#${row.meta.number}` === q ||
          row.meta.hanViet.toLowerCase().includes(q) ||
          row.meta.meaningVi.toLowerCase().includes(q) ||
          row.meta.meaningEn.toLowerCase().includes(q);
        if (!hit) continue;
      }
      counts.all++;
      for (const pos of row.meta.positions) {
        counts[pos] = (counts[pos] ?? 0) + 1;
      }
    }
    return counts;
  }, [radicalCatalogRows, showFullKangxi, radicalStrokeFilter, radicalSearchQuery]);

  const filteredRadicalCards = useMemo(() => {
    const q = radicalSearchQuery.trim().toLowerCase();
    return radicalCatalogRows
      .filter((row) => {
        if (!showFullKangxi && row.items.length === 0) return false;
        if (radicalPosFilter !== 'all' && !row.meta.positions.includes(radicalPosFilter)) {
          return false;
        }
        if (radicalStrokeFilter !== 'all') {
          const s = row.meta.strokes;
          if (radicalStrokeFilter === '1-3' && (s < 1 || s > 3)) return false;
          if (radicalStrokeFilter === '4-6' && (s < 4 || s > 6)) return false;
          if (radicalStrokeFilter === '7-9' && (s < 7 || s > 9)) return false;
          if (radicalStrokeFilter === '10+' && s < 10) return false;
        }
        if (q) {
          const hit =
            row.meta.key.includes(q) ||
            row.meta.glyph.includes(q) ||
            row.meta.variants.some((v) => v.includes(q)) ||
            String(row.meta.number) === q ||
            `#${row.meta.number}` === q ||
            row.meta.hanViet.toLowerCase().includes(q) ||
            row.meta.meaningVi.toLowerCase().includes(q) ||
            row.meta.meaningEn.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (!showFullKangxi) {
          return b.items.length - a.items.length || a.meta.number - b.meta.number;
        }
        return a.meta.number - b.meta.number;
      });
  }, [
    radicalCatalogRows,
    showFullKangxi,
    radicalPosFilter,
    radicalStrokeFilter,
    radicalSearchQuery,
  ]);

  const activeRadicalRow = useMemo(() => {
    if (selectedRadicalKey) {
      const exact = filteredRadicalCards.find((r) => r.meta.key === selectedRadicalKey);
      if (exact) return exact;
    }
    const fromCenter = filteredRadicalCards.find(
      (r) => r.meta.key === mindmap?.center.radicalNormalized
    );
    return fromCenter ?? filteredRadicalCards[0] ?? null;
  }, [selectedRadicalKey, filteredRadicalCards, mindmap]);

  if (!mindmap) return null;

  const centerSrs = getKanjiSrsStatus(mindmap.center.char, kanjiSrsIndex);
  const centerWriting = writingMasteryMap.get(mindmap.center.char);

  const relationColorHex = (kind: MindmapRelationKind) => {
    switch (kind) {
      case 'radical':
        return '#ae1d14';
      case 'phonetic':
        return '#485f84';
      case 'compound':
        return '#35633e';
      case 'confusable':
        return '#b45309';
      case 'antonym':
        return '#0f766e';
      case 'component':
        return '#6d28d9';
    }
  };

  const relationShortLabel = (kind: MindmapRelationKind) => {
    switch (kind) {
      case 'radical':
        return t('Bộ thủ', 'Radical');
      case 'phonetic':
        return t('Thanh phù', 'Phonetic');
      case 'compound':
        return t('Từ ghép', 'Compound');
      case 'confusable':
        return t('Dễ nhầm', 'Lookalike');
      case 'antonym':
        return t('Trái nghĩa', 'Antonym');
      case 'component':
        return t('Thành phần', 'Component');
    }
  };

  const componentRoleLabel = (role: ComponentRole) => {
    switch (role) {
      case 'radical':
        return t('Bộ thủ chính', 'Primary Radical');
      case 'phonetic':
        return t('Thanh phù (âm)', 'Phonetic');
      case 'frame':
        return t('Khung bao', 'Frame');
      case 'semantic':
      default:
        return t('Hội ý (nghĩa)', 'Semantic');
    }
  };

  const resolveNodeVisualStyle = (
    char: string,
    entry: UnifiedKanjiEntry | undefined,
    wingKind: MindmapRelationKind,
    srsMeta: KanjiSrsStatusMeta,
    writing: WritingMasterySummary | undefined
  ): LensVisualStyle => {
    if (colorLens === 'jlpt') {
      const lvl = entry?.officialJlpt ?? 'N3';
      const st = JLPT_LENS_STYLES[lvl];
      return {
        edgeHex: st.hex,
        cardIdle: st.idle,
        cardHovered: st.hovered,
        cardPinned: st.pinned,
        badgeText: entry ? lvl : t('Đối chiếu', 'Ref'),
        badgeClass: st.badgeClass,
        priorityUrgent: false,
      };
    }

    if (colorLens === 'memory') {
      if (srsMeta.status === 'due') {
        const alsoNeedsBlind = !writing?.blindPassed;
        return {
          edgeHex: '#dc2626',
          cardIdle: 'bg-red-500/8 border-red-600/60 hover:border-red-700',
          cardHovered: 'bg-red-500/14 border-red-700',
          cardPinned: 'bg-red-500/20 border-red-700 ring-1 ring-red-700/40',
          badgeText: alsoNeedsBlind
            ? t('Hạn · Chưa mù', 'Due · Unblind')
            : t('Hạn SRS', 'SRS Due'),
          badgeClass: 'text-red-700 font-semibold',
          priorityUrgent: true,
        };
      }
      if (!writing?.blindPassed) {
        return {
          edgeHex: '#d97706',
          cardIdle: 'bg-amber-500/8 border-amber-600/50 hover:border-amber-700',
          cardHovered: 'bg-amber-500/14 border-amber-700',
          cardPinned: 'bg-amber-500/20 border-amber-700 ring-1 ring-amber-700/40',
          badgeText:
            srsMeta.status === 'learning'
              ? t('Ôn · Chưa mù', 'SRS · Unblind')
              : t('Chưa viết mù', 'Needs Blind'),
          badgeClass: 'text-amber-800 font-semibold',
          priorityUrgent: true,
        };
      }
      if (srsMeta.status === 'mastered') {
        return {
          edgeHex: '#35633e',
          cardIdle: 'bg-surface-container-lowest border-tertiary/40 hover:border-tertiary',
          cardHovered: 'bg-tertiary-fixed/20 border-tertiary',
          cardPinned: 'bg-tertiary-fixed/35 border-tertiary ring-1 ring-tertiary/40',
          badgeText: t('Thuộc ✓', 'Mastered ✓'),
          badgeClass: 'text-tertiary font-semibold',
          priorityUrgent: false,
        };
      }
      if (srsMeta.status === 'learning') {
        return {
          edgeHex: '#485f84',
          cardIdle: 'bg-surface-container-lowest border-secondary/35 hover:border-secondary',
          cardHovered: 'bg-secondary-fixed/20 border-secondary',
          cardPinned: 'bg-secondary-fixed/35 border-secondary ring-1 ring-secondary/40',
          badgeText: t('Đang ôn', 'In SRS'),
          badgeClass: 'text-secondary',
          priorityUrgent: false,
        };
      }
      return {
        edgeHex: '#78716c',
        cardIdle: 'bg-surface-container-lowest border-on-surface/15 hover:border-primary/45',
        cardHovered: 'bg-surface-container-low border-on-surface/35',
        cardPinned: 'bg-surface-container border-primary ring-1 ring-primary/30',
        badgeText: t('Chưa nạp', 'Unqueued'),
        badgeClass: 'text-outline',
        priorityUrgent: false,
      };
    }

    // Default 'relation' lens
    switch (wingKind) {
      case 'confusable':
        return {
          edgeHex: '#b45309',
          cardIdle: entry
            ? 'bg-surface-container-lowest border-amber-600/35 hover:border-amber-700'
            : 'bg-surface-container-lowest border-dashed border-amber-600/35 hover:border-amber-700',
          cardHovered: 'bg-surface-container-low border-amber-700',
          cardPinned: 'bg-amber-500/15 border-amber-700 ring-1 ring-amber-600/35',
          badgeText: entry ? entry.officialJlpt : t('Đối chiếu', 'Ref'),
          badgeClass: 'text-outline',
          priorityUrgent: false,
        };
      case 'antonym':
        return {
          edgeHex: '#0f766e',
          cardIdle: 'bg-surface-container-lowest border-teal-700/35 hover:border-teal-700',
          cardHovered: 'bg-teal-500/10 border-teal-700',
          cardPinned: 'bg-teal-500/15 border-teal-700 ring-1 ring-teal-700/35',
          badgeText: t('⇄ Trái', '⇄ Opp'),
          badgeClass: 'text-teal-800 font-semibold',
          priorityUrgent: false,
        };
      case 'phonetic':
        return {
          edgeHex: '#485f84',
          cardIdle: 'bg-surface-container-lowest border-secondary/30 hover:border-secondary',
          cardHovered: 'bg-surface-container-low border-secondary',
          cardPinned: 'bg-secondary-fixed/35 border-secondary ring-1 ring-secondary/35',
          badgeText: entry?.onyomi.split('・')[0] || entry?.officialJlpt || '',
          badgeClass: 'text-secondary font-semibold',
          priorityUrgent: false,
        };
      case 'compound':
        return {
          edgeHex: '#35633e',
          cardIdle: 'bg-surface-container-lowest border-tertiary/30 hover:border-tertiary',
          cardHovered: 'bg-surface-container-low border-tertiary',
          cardPinned: 'bg-tertiary-fixed/30 border-tertiary ring-1 ring-tertiary/35',
          badgeText: entry?.officialJlpt ?? '',
          badgeClass: 'text-outline',
          priorityUrgent: false,
        };
      case 'component':
        return {
          edgeHex: '#6d28d9',
          cardIdle: 'bg-surface-container-lowest border-violet-700/30 hover:border-violet-700',
          cardHovered: 'bg-violet-500/10 border-violet-700',
          cardPinned: 'bg-violet-500/15 border-violet-700 ring-1 ring-violet-700/35',
          badgeText: entry?.officialJlpt ?? '',
          badgeClass: 'text-violet-800 font-semibold',
          priorityUrgent: false,
        };
      case 'radical':
      default:
        return {
          edgeHex: '#ae1d14',
          cardIdle: 'bg-surface-container-lowest border-primary/25 hover:border-primary',
          cardHovered: 'bg-surface-container-low border-primary',
          cardPinned: 'bg-primary-fixed/30 border-primary ring-1 ring-primary/35',
          badgeText: entry?.officialJlpt ?? '',
          badgeClass: 'text-outline',
          priorityUrgent: false,
        };
    }
  };

  const queueKanjiEntry = (entry: UnifiedKanjiEntry) => {
    addSrsCard({
      sourceId: `kanji_l${entry.lesson}_${entry.char}`,
      front: entry.char,
      reading: `${entry.onyomi} / ${entry.kunyomi}`,
      meaning: isVi ? entry.meaningVi : entry.meaningEn,
      jlpt: entry.officialJlpt,
      context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
      lesson: entry.lesson,
      kind: 'kanji',
    });
  };

  const queueCompoundWord = (
    word: string,
    reading: string,
    meaning: string,
    lesson: number,
    jlpt: UnifiedKanjiEntry['jlpt']
  ) => {
    addSrsCard({
      sourceId: `vocab_kanji_bridge_${word}`,
      front: word,
      reading,
      meaning,
      jlpt,
      context: `${mindmap.center.char} · ${t('Cầu nối từ ghép Kanji', 'Kanji Compound Bridge')}`,
      lesson,
      kind: 'vocab',
    });
  };

  const isWordInSrs = (word: string) => vocabSrsFrontSet.has(word);

  const registerNodeRef = (key: string) => (el: HTMLElement | null) => {
    if (el) {
      nodeRefs.current[key] = el;
    } else {
      delete nodeRefs.current[key];
    }
  };

  const formatSrsSummary = (char: string) => {
    const srs = getKanjiSrsStatus(char, kanjiSrsIndex);
    const w = writingMasteryMap.get(char);
    const srsText =
      srs.status === 'mastered'
        ? t(`Thuộc (${srs.recallPct ?? 100}%)`, `Mastered (${srs.recallPct ?? 100}%)`)
        : srs.status === 'due'
          ? t(`Đến hạn SRS (${srs.recallPct ?? 0}%)`, `SRS Due (${srs.recallPct ?? 0}%)`)
          : srs.status !== 'unqueued'
            ? t(`Đang ôn (${srs.recallPct ?? 0}%)`, `In SRS (${srs.recallPct ?? 0}%)`)
            : t('Chưa nạp SRS', 'Not in SRS');
    const writeText = w?.blindPassed
      ? t(`Viết mù ✓ (${w.bestScore}%)`, `Blind ✓ (${w.bestScore}%)`)
      : w?.traced
        ? t(`Tập nét (${w.bestScore}%)`, `Traced (${w.bestScore}%)`)
        : t('Chưa viết mù', 'Needs Blind');
    return { srs, w, srsText, writeText };
  };

  const renderSecondaryMarkers = (char: string, wingKind: MindmapRelationKind) => {
    const det = mindmap.relationsByChar[char];
    if (!det || det.kinds.length <= 1) return null;
    const extras = det.kinds.filter((k) => k !== wingKind);
    if (extras.length === 0) return null;
    return (
      <div className="text-[10px] font-mono text-outline mt-0.5 truncate">
        {extras.map((k) => `+${relationShortLabel(k)}`).join(' · ')}
      </div>
    );
  };

  // Pan pointer handlers for Polar Canvas
  const handlePolarPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    // Do not intercept clicks on floating zoom control buttons
    if ((e.target as HTMLElement).closest('[data-pan-ignore="true"]')) return;
    panSessionRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTx: activeViewport.tx,
      startTy: activeViewport.ty,
      moved: false,
    };
    suppressClickRef.current = false;
  };

  const handlePolarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sess = panSessionRef.current;
    if (!sess || sess.pointerId !== e.pointerId) return;
    const dx = e.clientX - sess.startX;
    const dy = e.clientY - sess.startY;
    if (!sess.moved && Math.hypot(dx, dy) > 5) {
      sess.moved = true;
      suppressClickRef.current = true;
      setIsPanning(true);
    }
    if (sess.moved) {
      setUserViewport({
        key: fitKey,
        scale: activeViewport.scale,
        tx: sess.startTx + dx,
        ty: sess.startTy + dy,
      });
    }
  };

  const endPolarPan = (e: React.PointerEvent<HTMLDivElement>) => {
    const sess = panSessionRef.current;
    if (!sess || sess.pointerId !== e.pointerId) return;
    panSessionRef.current = null;
    setIsPanning(false);
    if (sess.moved) {
      requestAnimationFrame(() => {
        suppressClickRef.current = false;
      });
    }
  };

  const handlePolarClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressClickRef.current = false;
    }
  };

  const showLeftRadical =
    edgeFilter === 'radical' || (edgeFilter === 'all' && fullRadicalList.length > 0);
  const showLeftConfusable =
    edgeFilter === 'confusable' || (edgeFilter === 'all' && fullConfusableList.length > 0);
  const showLeftAntonym =
    edgeFilter === 'antonym' || (edgeFilter === 'all' && fullAntonymList.length > 0);
  const showRightPhonetic =
    edgeFilter === 'phonetic' || (edgeFilter === 'all' && fullPhoneticList.length > 0);
  const showRightCompound =
    edgeFilter === 'compound' || (edgeFilter === 'all' && fullCompoundList.length > 0);
  const showRightComponent =
    edgeFilter === 'component' || (edgeFilter === 'all' && fullComponentList.length > 0);

  const focusChar = hoveredChar ?? validPinnedChar;
  const focusPolarNode = focusChar
    ? polarLayout.nodes.find((n) => n.char === focusChar) ?? null
    : null;

  const blindTargetChars = (() => {
    const set = new Set<string>();
    if (mode === 'decomposition') {
      for (const br of mindmap.decompositionTree) {
        for (const p of br.peers) set.add(p.char);
      }
    } else if (mode === 'polar') {
      for (const n of cappedPolarInputs) set.add(n.char);
    } else if (mode === 'bilateral') {
      for (const p of visibleRadicalPeers) set.add(p.char);
      for (const cp of visibleConfusables) set.add(cp.char);
      for (const ant of visibleAntonyms) set.add(ant.entry.char);
      for (const p of visiblePhoneticPeers) set.add(p.char);
      for (const br of visibleCompoundBridges) set.add(br.partner.char);
      for (const cp of visibleComponentPeers) set.add(cp.entry.char);
    }
    return Array.from(set);
  })();

  let blindKnownCount = 0;
  let blindForgotCount = 0;
  let blindRevealedCount = 0;
  for (const ch of blindTargetChars) {
    const st = blindMap[ch];
    if (st === 'known') blindKnownCount++;
    else if (st === 'forgot') blindForgotCount++;
    else if (st === 'revealed') blindRevealedCount++;
  }
  const blindGradedCount = blindKnownCount + blindForgotCount;

  const handleBatchQueueBranch = () => {
    if (batchCandidates.length === 0) return;
    const added = addSrsCardsBatch(
      batchCandidates.map((entry) => ({
        sourceId: `kanji_l${entry.lesson}_${entry.char}`,
        front: entry.char,
        reading: `${entry.onyomi} / ${entry.kunyomi}`,
        meaning: isVi ? entry.meaningVi : entry.meaningEn,
        jlpt: entry.officialJlpt,
        context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
        lesson: entry.lesson,
        kind: 'kanji' as const,
      }))
    );
    setBatchFeedback({ key: batchBranchKey, added });
  };

  const renderLegendContent = () => {
    if (colorLens === 'jlpt') {
      return (
        <div className="flex flex-wrap items-center gap-3.5">
          {(['N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lvl) => (
            <span key={lvl} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <span
                className="w-3 h-0.5 inline-block"
                style={{ backgroundColor: JLPT_LENS_STYLES[lvl].hex }}
              />
              <span className={JLPT_LENS_STYLES[lvl].badgeClass}>{lvl}</span>
            </span>
          ))}
        </div>
      );
    }
    if (colorLens === 'memory') {
      return (
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5 text-red-700 font-semibold">
            <span className="w-3 h-0.5 bg-red-600 inline-block" />
            {t('Hạn SRS (ưu tiên)', 'SRS Due')}
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-800 font-semibold">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" />
            {t('Chưa viết mù', 'Needs Blind')}
          </span>
          <span className="inline-flex items-center gap-1.5 text-secondary">
            <span className="w-3 h-0.5 bg-secondary inline-block" />
            {t('Đang ôn', 'In SRS')}
          </span>
          <span className="inline-flex items-center gap-1.5 text-tertiary">
            <span className="w-3 h-0.5 bg-tertiary inline-block" />
            {t('Thuộc ✓', 'Mastered')}
          </span>
          <span className="inline-flex items-center gap-1.5 text-outline">
            <span className="w-3 h-0.5 bg-outline/60 inline-block" />
            {t('Chưa nạp', 'Unqueued')}
          </span>
        </div>
      );
    }

    const relationLegendItems: {
      kind: MindmapRelationKind;
      label: string;
      count: number;
      lineClass: string;
    }[] = [
      {
        kind: 'radical',
        label: t('Cùng bộ thủ', 'Same Radical'),
        count: mindmap.radicalPeers.length,
        lineClass: 'bg-primary',
      },
      {
        kind: 'phonetic',
        label: t('Thanh phù', 'Phonetic'),
        count: mindmap.phoneticPeers.length,
        lineClass: 'bg-secondary',
      },
      {
        kind: 'compound',
        label: t('Từ ghép', 'Compound'),
        count: mindmap.compoundBridges.length,
        lineClass: 'bg-tertiary',
      },
      {
        kind: 'antonym',
        label: t('Trái nghĩa', 'Antonym'),
        count: mindmap.antonymPeers.length,
        lineClass: 'bg-teal-700',
      },
      {
        kind: 'component',
        label: t('Thành phần', 'Component'),
        count: mindmap.componentPeers.length,
        lineClass: 'bg-violet-700',
      },
      {
        kind: 'confusable',
        label: t('Dễ nhầm', 'Lookalike'),
        count: mindmap.confusablePeers.length,
        lineClass: 'border-t-2 border-dashed border-amber-700',
      },
    ];

    if (mode === 'decomposition') {
      return (
        <div className="flex flex-wrap items-center gap-3.5">
          {relationLegendItems.map((it) => (
            <span key={it.kind} className="inline-flex items-center gap-1.5">
              <span className={`w-3 h-0.5 inline-block ${it.lineClass}`} />
              <span>{it.label}</span>
            </span>
          ))}
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {relationLegendItems.map((it) => {
          const isFocused = edgeFilter === it.kind;
          const isOtherDimmed = edgeFilter !== 'all' && !isFocused;
          return (
            <button
              key={it.kind}
              type="button"
              onClick={() => setEdgeFilter((prev) => (prev === it.kind ? 'all' : it.kind))}
              title={
                isFocused
                  ? t('Bấm lần nữa để hiện lại tất cả nhánh', 'Click again to show all branches')
                  : t(`Tập trung 360° nhánh ${it.label}`, `Focus 360° on ${it.label}`)
              }
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-sm border text-xs transition-[opacity,background-color,border-color,color] duration-150 cursor-pointer tabular-nums ${
                isFocused
                  ? 'bg-surface-container-low border-on-surface/25 text-on-surface font-semibold'
                  : isOtherDimmed
                    ? 'border-transparent text-outline opacity-55 hover:opacity-100 hover:bg-surface-container-low/60'
                    : 'border-transparent text-on-surface-variant hover:bg-surface-container-low hover:border-on-surface/10'
              }`}
            >
              <span className={`w-3 h-0.5 inline-block shrink-0 ${it.lineClass}`} />
              <span>{it.label}</span>
              <span className="text-[10px] font-mono text-outline">{it.count}</span>
            </button>
          );
        })}
        {edgeFilter !== 'all' && (
          <button
            type="button"
            onClick={() => setEdgeFilter('all')}
            className="px-2 py-1 rounded-sm text-[11px] font-mono font-semibold text-primary hover:bg-primary-fixed/25 cursor-pointer"
          >
            {t('Hiện tất cả', 'Show all')}
          </button>
        )}
      </div>
    );
  };

  const polarAnimKey = `${centerChar}:${edgeFilter}:${scope}`;
  const isSecondaryBranchActive =
    edgeFilter === 'confusable' || edgeFilter === 'antonym' || edgeFilter === 'component';
  const secondaryBranchTotalCount =
    mindmap.confusablePeers.length +
    mindmap.antonymPeers.length +
    mindmap.componentPeers.length;

  const centerDensity = computeKanjiJlptUsageDensity(mindmap.center, catalog);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-surface p-3 sm:p-4 flex flex-col gap-3 overflow-hidden'
          : 'space-y-4'
      }
    >
      {/* Compact 2-Row Command Bar */}
      <div
        ref={popoverWrapRef}
        className="relative bg-surface-container-lowest rounded-lg border border-on-surface/10 px-3.5 py-2.5 space-y-2"
      >
        {/* Row 1: Mode Tabs + Scope + Filter + Jump + Recall/Batch/Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex flex-wrap items-center gap-0.5 p-0.5 rounded-md bg-surface-container border border-on-surface/10">
              <button
                type="button"
                onClick={() => setMode('polar')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'polar'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>{t('Tỏa tròn 360°', 'Polar 360°')}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('bilateral')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'bilateral'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                <GitFork className="w-3.5 h-3.5" />
                <span>{t('Cánh đối xứng', 'Bilateral')}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('decomposition')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  mode === 'decomposition'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                <Boxes className="w-3.5 h-3.5" />
                <span>
                  {t(
                    `Chiết tự (${mindmap.centerComponents.length})`,
                    `Tree (${mindmap.centerComponents.length})`
                  )}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMode('radicals')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  mode === 'radicals'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>
                  {t('Từ điển Bộ thủ (214)', 'Radicals (214)')}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-surface-container border border-on-surface/10">
              <button
                type="button"
                onClick={() => setScope('filtered')}
                className={`px-2 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  scope === 'filtered'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                {t(`Khớp lọc (${filteredCatalog.length})`, `Filtered (${filteredCatalog.length})`)}
              </button>
              <button
                type="button"
                onClick={() => setScope('curriculum')}
                className={`px-2 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  scope === 'curriculum'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                {t(`Giáo trình (${curriculumCatalog.length})`, `Curriculum (${curriculumCatalog.length})`)}
              </button>
              <button
                type="button"
                onClick={() => setScope('joyo')}
                className={`px-2 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  scope === 'joyo'
                    ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                }`}
              >
                {t(`Toàn Jōyō (${catalog.length})`, `Jōyō (${catalog.length})`)}
              </button>
            </div>

            {filterPopoverContent && (
              <button
                type="button"
                aria-expanded={filterPopoverOpen}
                onClick={() => setFilterPopoverOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  filterPopoverOpen || activeFilterCount > 0
                    ? 'bg-primary-fixed/35 border-primary/40 text-primary'
                    : 'bg-surface-container-low border-on-surface/10 text-on-surface hover:border-primary/40'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>
                  {activeFilterCount > 0
                    ? t(`Bộ lọc (${activeFilterCount})`, `Filters (${activeFilterCount})`)
                    : t('Bộ lọc', 'Filters')}
                </span>
                {filterPopoverOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {/* Quick Jump-to-Kanji Search */}
            <div ref={quickJumpWrapRef} className="relative">
              <Search className="w-3.5 h-3.5 text-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={quickJumpQuery}
                onFocus={() => setQuickJumpFocused(true)}
                onChange={(e) => {
                  setQuickJumpQuery(e.target.value);
                  setQuickJumpFocused(true);
                }}
                placeholder={t('Nhảy nhanh chữ...', 'Jump Kanji...')}
                className="w-36 xl:w-44 pl-8 pr-7 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
              {quickJumpQuery && (
                <button
                  type="button"
                  onClick={() => setQuickJumpQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-outline hover:text-primary cursor-pointer"
                  aria-label={t('Xóa tìm nhanh', 'Clear jump search')}
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              {quickJumpFocused && quickJumpResults.length > 0 && (
                <div className="absolute left-0 top-full mt-1.5 w-72 rounded-lg bg-surface-container-lowest border border-on-surface/15 shadow-lg z-40 py-1 max-h-72 overflow-y-auto">
                  {quickJumpResults.map((item) => (
                    <button
                      key={item.char}
                      type="button"
                      onClick={() => {
                        navigateCenter(item.char);
                        if (mode === 'radicals') setMode('polar');
                        setQuickJumpQuery('');
                        setQuickJumpFocused(false);
                      }}
                      className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-surface-container-low text-left cursor-pointer"
                    >
                      <span className="font-serif text-xl font-bold text-primary w-7 text-center shrink-0">
                        {item.char}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-on-surface truncate">
                          {isVi ? item.shortMeaningVi : item.shortMeaningEn}
                          {isVi && item.hanViet ? ` · ${item.hanViet}` : ''}
                        </div>
                        <div className="text-[11px] font-mono text-outline truncate tabular-nums">
                          {item.officialJlpt} · {item.onyomi.split('・')[0] || item.kunyomi.split('・')[0]}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right cluster: 2-Way Blind Recall + Batch Branch-to-SRS + Fullscreen + Workspace Tab Jumps */}
          <div className="flex flex-wrap items-center gap-1.5">
            {mode !== 'radicals' && (
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-surface-container border border-on-surface/10">
                <button
                  type="button"
                  onClick={() =>
                    setBlindMode((prev) => (prev === 'hide-char' ? 'off' : 'hide-char'))
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    blindMode === 'hide-char'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                  title={t('Che chữ Kanji (?), nhìn nghĩa nhớ chữ', 'Hide Kanji (?), recall character')}
                >
                  {blindMode === 'hide-char' ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-primary" />
                  )}
                  <span>{t('Che chữ ?', 'Hide ?')}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBlindMode((prev) => (prev === 'hide-meaning' ? 'off' : 'hide-meaning'))
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    blindMode === 'hide-meaning'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                  title={t('Chỉ giữ Kanji và chấm SRS, che toàn bộ nghĩa & âm đọc', 'Keep only Kanji + SRS dot, hide meaning & readings')}
                >
                  <span>{t('Che nghĩa & âm', 'Hide Meaning')}</span>
                </button>
              </div>
            )}
            {mode !== 'radicals' && batchCandidates.length > 0 && (
              <button
                type="button"
                onClick={handleBatchQueueBranch}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-primary-fixed/35 border border-primary/40 text-xs font-semibold text-primary hover:bg-primary-fixed/55 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
              >
                <PlusSquare className="w-3.5 h-3.5" />
                <span>
                  {t(
                    `Nạp lô SRS (${batchCandidates.length})`,
                    `Batch SRS (${batchCandidates.length})`
                  )}
                </span>
              </button>
            )}
            {batchFeedback &&
              batchFeedback.key === batchBranchKey &&
              batchFeedback.added > 0 && (
                <span className="text-xs font-mono font-semibold text-tertiary whitespace-nowrap tabular-nums">
                  {t(`✓ Đã nạp +${batchFeedback.added}`, `✓ Added +${batchFeedback.added}`)}
                </span>
              )}
            {mode !== 'radicals' && (
              <button
                type="button"
                onClick={() => (isFullscreen ? exitFullscreen() : enterFullscreen())}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isFullscreen
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low border-on-surface/10 text-on-surface hover:border-primary/40'
                }`}
                title={t('Toàn màn hình đồ thị (F)', 'Fullscreen canvas (F)')}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 text-primary" />
                )}
                <span>{isFullscreen ? t('Thu gọn (F)', 'Exit (F)') : t('Toàn màn (F)', 'Full (F)')}</span>
              </button>
            )}
            {!isFullscreen && (
              <>
                <button
                  type="button"
                  onClick={() => onJumpToTab('dissection')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5 text-primary" />
                  <span>{t('Chiết tự', 'Dissect')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToTab('strokes')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PenTool className="w-3.5 h-3.5 text-secondary" />
                  <span>{t('Tập viết', 'Write')}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Row 2: Dynamic Context Strip (Graph Modes vs Hen-tsukuri Radicals Dictionary) */}
        {mode !== 'radicals' ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/15 text-xs">
            {/* Trail breadcrumbs */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] text-outline font-mono mr-0.5">
                {t('Lộ trình:', 'Trail:')}
              </span>
              {displayTrail.map((ch, idx) => (
                <React.Fragment key={`${ch}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => navigateCenter(ch)}
                    className={`px-1.5 py-0.5 rounded-xs font-serif font-bold cursor-pointer transition-colors ${
                      ch === centerChar
                        ? 'bg-primary-fixed/40 text-primary border border-primary/30'
                        : 'bg-surface-container-low text-on-surface hover:text-primary'
                    }`}
                  >
                    {ch}
                  </button>
                  {idx < displayTrail.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-outline shrink-0" />
                  )}
                </React.Fragment>
              ))}
              {displayTrail.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => navigateCenter(displayTrail[displayTrail.length - 2])}
                    className="ml-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-surface-container-low border border-on-surface/10 text-on-surface-variant hover:text-primary cursor-pointer whitespace-nowrap"
                    title={t('Quay lại tâm trước (Alt + ←)', 'Step back (Alt + ←)')}
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>{t('Lùi', 'Back')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrail([centerChar])}
                    className="p-1 text-outline hover:text-primary cursor-pointer"
                    title={t('Xóa lịch sử nhánh', 'Reset trail')}
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>

            {/* Compact Branch Layer Filter (4 primary + grouped secondary select) + Color Lens */}
            <div className="flex flex-wrap items-center gap-2">
              {mode !== 'decomposition' ? (
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'all' as const, label: t('Tất cả', 'All') },
                      {
                        id: 'radical' as const,
                        label: t(
                          `Bộ thủ (${mindmap.radicalPeers.length})`,
                          `Radical (${mindmap.radicalPeers.length})`
                        ),
                      },
                      {
                        id: 'phonetic' as const,
                        label: t(
                          `Thanh phù (${mindmap.phoneticPeers.length})`,
                          `Phonetic (${mindmap.phoneticPeers.length})`
                        ),
                      },
                      {
                        id: 'compound' as const,
                        label: t(
                          `Từ ghép (${mindmap.compoundBridges.length})`,
                          `Compounds (${mindmap.compoundBridges.length})`
                        ),
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setEdgeFilter(item.id)}
                      className={`px-2 py-1 rounded-sm text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                        edgeFilter === item.id
                          ? 'bg-primary-fixed/35 border-primary/40 text-primary'
                          : 'bg-surface-container-low border-outline-variant/20 text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}

                  <select
                    aria-label={t('Nhánh phụ đối chiếu và cấu tạo', 'Secondary connection branches')}
                    value={isSecondaryBranchActive ? edgeFilter : ''}
                    onChange={(e) => {
                      const v = e.target.value as EdgeFilter | '';
                      setEdgeFilter(v === '' ? 'all' : v);
                    }}
                    className={`px-2 py-1 rounded-sm text-xs font-semibold border cursor-pointer tabular-nums focus:outline-none ${
                      isSecondaryBranchActive
                        ? 'bg-primary-fixed/35 border-primary/40 text-primary'
                        : 'bg-surface-container-low border-outline-variant/20 text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <option value="">
                      {t(
                        `Nhánh phụ (${secondaryBranchTotalCount})`,
                        `More (${secondaryBranchTotalCount})`
                      )}
                    </option>
                    <option value="confusable">
                      {t(
                        `Dễ nhầm (${mindmap.confusablePeers.length})`,
                        `Lookalikes (${mindmap.confusablePeers.length})`
                      )}
                    </option>
                    <option value="antonym">
                      {t(
                        `Trái nghĩa (${mindmap.antonymPeers.length})`,
                        `Antonyms (${mindmap.antonymPeers.length})`
                      )}
                    </option>
                    <option value="component">
                      {t(
                        `Thành phần (${mindmap.componentPeers.length})`,
                        `Components (${mindmap.componentPeers.length})`
                      )}
                    </option>
                  </select>
                </div>
              ) : (
                <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
                  {t(
                    `Cây 2 tầng · ${mindmap.centerComponents.length} thành phần`,
                    `2-Tier Tree · ${mindmap.centerComponents.length} parts`
                  )}
                </span>
              )}

              {/* Color Lens Selector */}
              <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-surface-container border border-on-surface/10">
                <span className="text-[11px] font-mono text-outline px-1.5 whitespace-nowrap hidden xl:inline">
                  {t('Lăng kính:', 'Lens:')}
                </span>
                {(
                  [
                    { id: 'relation' as const, label: t('Quan hệ', 'Relation') },
                    { id: 'jlpt' as const, label: 'JLPT' },
                    { id: 'memory' as const, label: t('Trí nhớ', 'Memory') },
                  ] as const
                ).map((lens) => (
                  <button
                    key={lens.id}
                    type="button"
                    onClick={() => setColorLens(lens.id)}
                    className={`px-2 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      colorLens === lens.id
                        ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                        : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                    }`}
                  >
                    {lens.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Row 2 for Từ điển Bộ thủ (Hen-tsukuri) */
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/15 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={radicalSearchQuery}
                  onChange={(e) => setRadicalSearchQuery(e.target.value)}
                  placeholder={t('Tìm bộ (水, 氵, #85, Thủy, nước)...', 'Search radical (#, glyph, meaning)...')}
                  className="w-56 sm:w-64 pl-8 pr-7 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
                {radicalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setRadicalSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-outline hover:text-primary cursor-pointer"
                    aria-label={t('Xóa tìm bộ thủ', 'Clear radical search')}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-surface-container border border-on-surface/10">
                {(
                  [
                    { id: 'all' as const, label: t('Mọi nét', 'All') },
                    { id: '1-3' as const, label: t('1–3n', '1–3s') },
                    { id: '4-6' as const, label: t('4–6n', '4–6s') },
                    { id: '7-9' as const, label: t('7–9n', '7–9s') },
                    { id: '10+' as const, label: t('10+n', '10+s') },
                  ] as const
                ).map((band) => (
                  <button
                    key={band.id}
                    type="button"
                    onClick={() => setRadicalStrokeFilter(band.id)}
                    className={`px-2 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                      radicalStrokeFilter === band.id
                        ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                        : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                    }`}
                  >
                    {band.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-surface-container border border-on-surface/10">
                <button
                  type="button"
                  onClick={() => setShowFullKangxi(false)}
                  className={`px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    !showFullKangxi
                      ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                      : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                  }`}
                >
                  {t(`Có chữ trong kho (${activeRadicalTotalCount})`, `Active (${activeRadicalTotalCount})`)}
                </button>
                <button
                  type="button"
                  onClick={() => setShowFullKangxi(true)}
                  className={`px-2.5 py-1 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    showFullKangxi
                      ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                      : 'text-on-surface-variant hover:text-on-surface border border-transparent'
                  }`}
                >
                  {t('Đủ 214 Kangxi', 'All 214 Kangxi')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Consolidated Studio Filter Popover */}
        {filterPopoverOpen && filterPopoverContent && (
          <div className="absolute left-0 right-0 top-full mt-2 z-30 rounded-lg bg-surface-container-lowest border border-on-surface/15 shadow-xl p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/15">
              <div className="text-xs font-semibold text-on-surface">
                {t(
                  `Bộ lọc toàn kho (${filteredCatalog.length}/${catalog.length} chữ đang khớp)`,
                  `Catalog Filters (${filteredCatalog.length}/${catalog.length} matching)`
                )}
              </div>
              <button
                type="button"
                onClick={() => setFilterPopoverOpen(false)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-xs text-xs font-semibold text-outline hover:text-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('Đóng', 'Close')}</span>
              </button>
            </div>
            {filterPopoverContent}
          </div>
        )}
      </div>

      {mode !== 'radicals' ? (
        /* Master-Detail Two-Zone Split OR Expanded Fullscreen Stage */
        <div
          className={
            isFullscreen
              ? 'relative flex-1 min-h-0 flex flex-col'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
          }
        >
          {/* LEFT STAGE (~68% normal, 100% Fullscreen) */}
          <div
            className={
              isFullscreen
                ? 'flex-1 min-h-0 flex flex-col gap-3 min-w-0'
                : 'lg:col-span-8 min-w-0 space-y-4'
            }
          >
            {/* Blind Recall Live Session Banner */}
            {blindMode !== 'off' && (
              <div className="bg-primary-fixed/20 rounded-lg border border-primary/30 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-semibold text-primary inline-flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5" />
                    {blindMode === 'hide-char'
                      ? t('Recall: Che chữ Kanji (?)', 'Recall: Hide Kanji (?)')
                      : t('Recall: Che nghĩa & âm (chỉ giữ Kanji + SRS)', 'Recall: Hide Meaning & Readings')}
                  </span>
                  <span className="font-mono text-on-surface-variant tabular-nums">
                    {t(
                      `Đã chấm ${blindGradedCount}/${blindTargetChars.length} · Nhớ ${blindKnownCount} · Quên ${blindForgotCount}${blindRevealedCount > 0 ? ` · Đang mở ${blindRevealedCount}` : ''}`,
                      `Graded ${blindGradedCount}/${blindTargetChars.length} · Known ${blindKnownCount} · Forgot ${blindForgotCount}${blindRevealedCount > 0 ? ` · Open ${blindRevealedCount}` : ''}`
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={resetBlindSession}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-on-surface hover:text-primary cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t('Ẩn lại tất cả', 'Reset Blind')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlindMode('off')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-outline hover:text-primary cursor-pointer whitespace-nowrap"
                  >
                    <X className="w-3 h-3" />
                    <span>{t('Thoát ẩn', 'Exit')}</span>
                  </button>
                </div>
              </div>
            )}

            {mode === 'polar' ? (
              /* MODE A: COLLISION-FREE 360° POLAR CANVAS WITH 4-TIER LAYERING, METRO TRUNKS & WASHI-INK MICRO-CARDS */
              <div
                className={`bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 ${
                  isFullscreen ? 'flex-1 min-h-0 flex flex-col gap-3' : 'space-y-3'
                }`}
              >
                <div
                  ref={polarViewportRef}
                  onPointerDown={handlePolarPointerDown}
                  onPointerMove={handlePolarPointerMove}
                  onPointerUp={endPolarPan}
                  onPointerCancel={endPolarPan}
                  onClickCapture={handlePolarClickCapture}
                  className={`relative rounded-md border border-on-surface/10 bg-surface-container-low/55 overflow-hidden select-none touch-none ${
                    isFullscreen ? 'flex-1 min-h-0' : 'h-[520px] sm:h-[600px]'
                  } ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, rgba(120, 113, 108, 0.16) 1px, transparent 1px)',
                    backgroundSize: '22px 22px',
                  }}
                >
                  {/* Unified World Transform Group */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      transformOrigin: '0 0',
                      transform: `translate(${(polarBoxSize.width / 2 + activeViewport.tx).toFixed(1)}px, ${(polarBoxSize.height / 2 + activeViewport.ty).toFixed(1)}px) scale(${activeViewport.scale.toFixed(4)})`,
                    }}
                  >
                    {/* LAYER 1 (z-0): Base SVG Layer — Guide Rings, Metro Trunks & Idle Edges */}
                    <svg
                      width="1"
                      height="1"
                      style={{ position: 'absolute', left: 0, top: 0, zIndex: 0 }}
                      className="overflow-visible pointer-events-none"
                      aria-hidden="true"
                    >
                      {/* Subtle concentric guide rings */}
                      {[238, 378].map((r) => (
                        <circle
                          key={r}
                          cx={0}
                          cy={0}
                          r={r}
                          fill="none"
                          stroke="currentColor"
                          className="text-on-surface/6"
                          strokeDasharray="3 5"
                          strokeWidth={1}
                        />
                      ))}

                      <g key={`edges-${polarAnimKey}`} className="kanji-mindmap-edge-in">
                        {/* Metro Shared Trunks for crowded wings (>= 6 nodes) */}
                        {polarLayout.trunkPaths.map((trunk) => {
                          const trunkHex =
                            colorLens === 'relation'
                              ? relationColorHex(trunk.wingKind)
                              : '#78716c';
                          const isTrunkActive = Boolean(
                            focusPolarNode &&
                              focusPolarNode.usesTrunk &&
                              focusPolarNode.wingKind === trunk.wingKind
                          );
                          const trunkDimmed = focusChar !== null && !isTrunkActive;
                          return (
                            <g key={`trunk-${trunk.wingKind}`}>
                              <path
                                d={trunk.d}
                                fill="none"
                                stroke={trunkHex}
                                strokeOpacity={
                                  isTrunkActive ? 0.92 : trunkDimmed ? 0.14 : 0.45
                                }
                                strokeWidth={isTrunkActive ? 2.8 : 2.3}
                                strokeLinecap="round"
                              />
                              <circle
                                cx={trunk.hubX}
                                cy={trunk.hubY}
                                r={isTrunkActive ? 4 : 3.2}
                                fill={trunkHex}
                                fillOpacity={
                                  isTrunkActive ? 0.95 : trunkDimmed ? 0.2 : 0.65
                                }
                              />
                            </g>
                          );
                        })}

                        {polarLayout.nodes.map((node) => {
                          const isPinned = validPinnedChar === node.char;
                          const isHovered = hoveredChar === node.char;
                          const active = isPinned || isHovered;
                          const dimmed = focusChar !== null && !active;

                          const srsMeta = getKanjiSrsStatus(node.char, kanjiSrsIndex);
                          const writing = writingMasteryMap.get(node.char);
                          const vis = resolveNodeVisualStyle(
                            node.char,
                            node.detail.entry,
                            node.wingKind,
                            srsMeta,
                            writing
                          );
                          const strokeColor =
                            colorLens === 'relation'
                              ? relationColorHex(node.wingKind)
                              : vis.edgeHex;

                          return (
                            <g key={`edge-${node.char}`}>
                              <path
                                d={node.edgePath}
                                fill="none"
                                stroke={strokeColor}
                                strokeOpacity={
                                  active
                                    ? 0.92
                                    : dimmed
                                      ? 0.12
                                      : vis.priorityUrgent
                                        ? 0.65
                                        : 0.36
                                }
                                strokeWidth={active ? 2.6 : vis.priorityUrgent ? 2 : 1.5}
                                strokeDasharray={
                                  !isPinned &&
                                  node.wingKind === 'confusable' &&
                                  colorLens === 'relation'
                                    ? '4 3'
                                    : undefined
                                }
                              />
                              <path
                                d={node.edgePath}
                                fill="none"
                                stroke="transparent"
                                strokeWidth={16}
                                className="pointer-events-auto cursor-pointer"
                                onMouseEnter={() => setHoveredChar(node.char)}
                                onMouseLeave={() =>
                                  setHoveredChar((prev) => (prev === node.char ? null : prev))
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (blindMode !== 'off' && !blindMap[node.char]) {
                                    revealBlindNode(node.char);
                                    setPinnedChar(node.char);
                                  } else {
                                    setPinnedChar((prev) => (prev === node.char ? null : node.char));
                                  }
                                }}
                              />
                            </g>
                          );
                        })}
                      </g>
                    </svg>

                    {/* LAYER 1B (z-15): Idle / Dimmed Inline Edge Labels */}
                    {polarLayout.nodes.map((node) => {
                      const isPinned = validPinnedChar === node.char;
                      const isHovered = hoveredChar === node.char;
                      const active = isPinned || isHovered;
                      if (active) return null;

                      const isMeaningHiddenUnrevealed =
                        blindMode === 'hide-meaning' && !blindMap[node.char];
                      if (isMeaningHiddenUnrevealed) return null;

                      const showLabel =
                        activeViewport.scale >= 1.15 ||
                        edgeFilter !== 'all' ||
                        node.isTopPriorityLabel;

                      if (!showLabel) return null;

                      const dimmed = focusChar !== null;
                      const srsMeta = getKanjiSrsStatus(node.char, kanjiSrsIndex);
                      const writing = writingMasteryMap.get(node.char);
                      const vis = resolveNodeVisualStyle(
                        node.char,
                        node.detail.entry,
                        node.wingKind,
                        srsMeta,
                        writing
                      );

                      return (
                        <button
                          key={`lbl-idle-${node.char}`}
                          type="button"
                          style={{
                            left: `${node.labelX.toFixed(1)}px`,
                            top: `${node.labelY.toFixed(1)}px`,
                            transform: 'translate(-50%, -50%)',
                            zIndex: 15,
                          }}
                          onMouseEnter={() => setHoveredChar(node.char)}
                          onMouseLeave={() =>
                            setHoveredChar((prev) => (prev === node.char ? null : prev))
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            setPinnedChar((prev) => (prev === node.char ? null : node.char));
                          }}
                          className={`absolute px-1.5 py-0.5 rounded-sm border text-[10px] font-medium leading-none whitespace-nowrap cursor-pointer transition-opacity duration-150 ${
                            dimmed
                              ? 'bg-surface-container-lowest border-on-surface/10 text-outline opacity-20'
                              : vis.priorityUrgent
                                ? 'bg-surface-container-lowest border-amber-600/45 text-amber-800 hover:border-primary opacity-100'
                                : 'bg-surface-container-lowest border-on-surface/15 text-on-surface-variant hover:border-primary hover:text-primary opacity-100'
                          }`}
                        >
                          {node.edgeLabel}
                        </button>
                      );
                    })}

                    {/* LAYER 3A (z-28): Active Continuous Edge SVG Overlay (Center -> Metro Hub -> Active Node + Directional Flow) */}
                    {polarLayout.nodes.some(
                      (n) => validPinnedChar === n.char || hoveredChar === n.char
                    ) && (
                      <svg
                        width="1"
                        height="1"
                        style={{ position: 'absolute', left: 0, top: 0, zIndex: 28 }}
                        className="overflow-visible pointer-events-none"
                        aria-hidden="true"
                      >
                        {polarLayout.nodes.map((node) => {
                          const isPinned = validPinnedChar === node.char;
                          const isHovered = hoveredChar === node.char;
                          if (!isPinned && !isHovered) return null;

                          const srsMeta = getKanjiSrsStatus(node.char, kanjiSrsIndex);
                          const writing = writingMasteryMap.get(node.char);
                          const vis = resolveNodeVisualStyle(
                            node.char,
                            node.detail.entry,
                            node.wingKind,
                            srsMeta,
                            writing
                          );
                          const strokeColor =
                            colorLens === 'relation'
                              ? relationColorHex(node.wingKind)
                              : vis.edgeHex;

                          return (
                            <g key={`active-edge-${node.char}`}>
                              <path
                                d={node.fullEdgePath}
                                fill="none"
                                stroke={strokeColor}
                                strokeOpacity={0.96}
                                strokeWidth={2.8}
                                strokeLinecap="round"
                              />
                              <path
                                d={node.fullEdgePath}
                                fill="none"
                                stroke="#ffffff"
                                strokeOpacity={0.44}
                                strokeWidth={1.3}
                                strokeLinecap="round"
                                className="kanji-mindmap-edge-flow"
                              />
                              <polygon
                                points="-8,-4 0,0 -8,4"
                                transform={`translate(${node.edgeEndX.toFixed(1)}, ${node.edgeEndY.toFixed(1)}) rotate(${node.arrivalAngleDeg.toFixed(1)})`}
                                fill={strokeColor}
                              />
                            </g>
                          );
                        })}
                      </svg>
                    )}

                    {/* LAYER 3B (z-38): Active Solid Washi Semantic Edge Stamp */}
                    {polarLayout.nodes.map((node) => {
                      const isPinned = validPinnedChar === node.char;
                      const isHovered = hoveredChar === node.char;
                      if (!isPinned && !isHovered) return null;

                      const srsMeta = getKanjiSrsStatus(node.char, kanjiSrsIndex);
                      const writing = writingMasteryMap.get(node.char);
                      const vis = resolveNodeVisualStyle(
                        node.char,
                        node.detail.entry,
                        node.wingKind,
                        srsMeta,
                        writing
                      );
                      const stampHex =
                        colorLens === 'relation'
                          ? relationColorHex(node.wingKind)
                          : vis.edgeHex;
                      const isMeaningHiddenUnrevealed =
                        blindMode === 'hide-meaning' && !blindMap[node.char];
                      const extraKinds = node.detail.kinds.filter((k) => k !== node.wingKind);

                      return (
                        <button
                          key={`lbl-active-${node.char}`}
                          type="button"
                          style={{
                            left: `${node.labelX.toFixed(1)}px`,
                            top: `${node.labelY.toFixed(1)}px`,
                            transform: 'translate(-50%, -50%)',
                            zIndex: 38,
                            backgroundColor: stampHex,
                            borderColor: stampHex,
                          }}
                          onMouseEnter={() => setHoveredChar(node.char)}
                          onMouseLeave={() =>
                            setHoveredChar((prev) => (prev === node.char ? null : prev))
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            if (blindMode !== 'off' && !blindMap[node.char]) {
                              revealBlindNode(node.char);
                              setPinnedChar(node.char);
                            } else {
                              setPinnedChar((prev) => (prev === node.char ? null : node.char));
                            }
                          }}
                          className="absolute px-2 py-0.5 rounded-sm border text-[10.5px] font-semibold leading-tight text-white whitespace-nowrap cursor-pointer shadow-md ring-2 ring-surface-container-low"
                        >
                          {isMeaningHiddenUnrevealed ? (
                            '•••'
                          ) : (
                            <>
                              {node.edgeLabel}
                              {extraKinds.length > 0
                                ? ` · +${relationShortLabel(extraKinds[0])}${extraKinds.length > 1 ? ` +${extraKinds.length - 1}` : ''}`
                                : ''}
                            </>
                          )}
                        </button>
                      );
                    })}

                    {/* LAYER 4A (z-45): Center Focal Hub Card at World (0, 0) */}
                    <button
                      key={`hub-${polarAnimKey}`}
                      type="button"
                      onClick={() => setPinnedChar(null)}
                      style={{
                        width: `${POLAR_CENTER_WIDTH}px`,
                        height: `${POLAR_CENTER_HEIGHT}px`,
                        left: `${(-POLAR_CENTER_WIDTH / 2).toFixed(1)}px`,
                        top: `${(-POLAR_CENTER_HEIGHT / 2).toFixed(1)}px`,
                        zIndex: 45,
                      }}
                      className={`absolute rounded-xl bg-surface-container-lowest border-2 p-3 text-center cursor-pointer flex flex-col justify-between transition-colors shadow-sm kanji-mindmap-hub-in ${
                        validPinnedChar === null
                          ? 'border-primary ring-2 ring-primary/15'
                          : 'border-primary/75 hover:border-primary'
                      }`}
                    >
                      <div className="text-[10px] font-mono text-outline tabular-nums truncate">
                        {mindmap.center.officialJlpt}
                        {mindmap.center.lesson >= 1
                          ? ` · L${String(mindmap.center.lesson).padStart(2, '0')}`
                          : ''}
                        {` · ${mindmap.center.strokes}${t('n', 's')}`}
                        {centerDensity ? ` · ${centerDensity.densityPct}%` : ''}
                      </div>
                      <div className="font-serif text-5xl font-bold text-primary leading-none my-0.5">
                        {mindmap.center.char}
                      </div>
                      <div>
                        {isVi && mindmap.center.hanViet && (
                          <div className="text-[10px] font-mono uppercase tracking-wider text-secondary truncate">
                            {mindmap.center.hanViet}
                          </div>
                        )}
                        <div className="text-xs font-bold text-on-surface truncate">
                          {isVi ? mindmap.center.shortMeaningVi : mindmap.center.shortMeaningEn}
                        </div>
                      </div>
                      <div className="text-[10px] font-mono text-outline truncate pt-1 border-t border-outline-variant/15 tabular-nums">
                        {centerSrs.status === 'mastered'
                          ? t('Thuộc SRS', 'Mastered')
                          : centerSrs.status === 'due'
                            ? t('Đến hạn SRS', 'SRS Due')
                            : centerSrs.status !== 'unqueued'
                              ? t('Đang ôn', 'In SRS')
                              : t('Chưa nạp', 'Unqueued')}
                        {centerWriting?.blindPassed ? t(' · Mù ✓', ' · Blind ✓') : ''}
                      </div>
                    </button>

                    {/* LAYER 2 & 4B (z-20 idle, z-48 pinned, z-50 hovered): 100% Opaque 3-Tier Washi-Ink Micro-Cards */}
                    {polarLayout.nodes.map((node, idx) => {
                      const entry = node.detail.entry;
                      const fullMeaning = entry
                        ? isVi
                          ? entry.meaningVi
                          : entry.meaningEn
                        : '';
                      const shortMeaning = entry
                        ? isVi
                          ? entry.shortMeaningVi
                          : entry.shortMeaningEn
                        : t('Đối chiếu', 'Ref');
                      const isPinned = validPinnedChar === node.char;
                      const isHovered = hoveredChar === node.char;
                      const srsMeta = getKanjiSrsStatus(node.char, kanjiSrsIndex);
                      const writing = writingMasteryMap.get(node.char);
                      const vis = resolveNodeVisualStyle(
                        node.char,
                        entry,
                        node.wingKind,
                        srsMeta,
                        writing
                      );
                      const dimmed = focusChar !== null && !isPinned && !isHovered;
                      const bStatus = blindMap[node.char];
                      const isBlindHidden = blindMode !== 'off' && !bStatus;
                      const isHideMeaningUnrevealed =
                        blindMode === 'hide-meaning' && isBlindHidden;
                      const isHideCharUnrevealed =
                        blindMode === 'hide-char' && isBlindHidden;

                      const topCompound = node.detail.compounds[0];
                      const entryDensity = computeKanjiJlptUsageDensity(entry, catalog);
                      const compDensity = topCompound
                        ? computeCompoundJlptUsageDensity(
                            topCompound.word,
                            mindmap.center,
                            entry,
                            catalog,
                            0
                          )
                        : null;
                      const showCompoundFooter =
                        (edgeFilter === 'compound' || node.wingKind === 'compound') &&
                        Boolean(topCompound) &&
                        Boolean(compDensity);

                      const compensatedHoverScale = Math.min(
                        1.34,
                        Math.max(1.1, 0.85 / Math.max(0.45, activeViewport.scale))
                      );
                      const nodeScale = isHovered
                        ? compensatedHoverScale
                        : isPinned
                          ? 1.06
                          : 1;
                      const staggerDelayMs = Math.min(260, node.ring * 48 + idx * 7);

                      return (
                        <div
                          key={`polar-node-${node.char}`}
                          style={{
                            position: 'absolute',
                            width: `${POLAR_NODE_WIDTH}px`,
                            height: `${POLAR_NODE_HEIGHT}px`,
                            left: `${(node.x - POLAR_NODE_WIDTH / 2).toFixed(1)}px`,
                            top: `${(node.y - POLAR_NODE_HEIGHT / 2).toFixed(1)}px`,
                            zIndex: isHovered ? 50 : isPinned ? 48 : 20,
                          }}
                        >
                          <div
                            key={`enter-${polarAnimKey}-${node.char}`}
                            className="w-full h-full rounded-lg bg-surface-container-lowest kanji-mindmap-node-in"
                            style={{ animationDelay: `${staggerDelayMs}ms` }}
                          >
                            <button
                              type="button"
                              title={
                                isHideMeaningUnrevealed
                                  ? t('Bấm để lật nghĩa & âm đọc', 'Click to reveal meaning & reading')
                                  : isHideCharUnrevealed
                                    ? `${shortMeaning}${entry?.onyomi ? ` (${entry.onyomi.split('・')[0]})` : ''}`
                                    : `${node.char} — ${fullMeaning}`
                              }
                              style={{
                                transform:
                                  nodeScale === 1 ? 'scale(1)' : `scale(${nodeScale.toFixed(3)})`,
                                transformOrigin: 'center center',
                                boxShadow: isHovered
                                  ? '0 12px 26px -6px rgba(27,27,29,0.20)'
                                  : isPinned
                                    ? '0 8px 18px -4px rgba(27,27,29,0.14)'
                                    : undefined,
                              }}
                              onMouseEnter={() => setHoveredChar(node.char)}
                              onFocus={() => setHoveredChar(node.char)}
                              onMouseLeave={() =>
                                setHoveredChar((prev) => (prev === node.char ? null : prev))
                              }
                              onClick={() => {
                                if (isBlindHidden) {
                                  revealBlindNode(node.char);
                                  setPinnedChar(node.char);
                                } else {
                                  setPinnedChar((prev) => (prev === node.char ? null : node.char));
                                }
                              }}
                              onDoubleClick={() => {
                                if (entry && !isBlindHidden) navigateCenter(node.char);
                              }}
                              className={`w-full h-full rounded-lg text-left border overflow-hidden transition-[transform,border-color,background-color,box-shadow] duration-150 ease-out cursor-pointer ${
                                isPinned
                                  ? vis.cardPinned
                                  : isHovered
                                    ? vis.cardHovered
                                    : isBlindHidden
                                      ? 'bg-surface-container-lowest border-dashed border-primary/45 hover:border-primary'
                                      : vis.cardIdle
                              }`}
                            >
                              <div
                                className={`w-full h-full flex flex-col justify-between transition-opacity duration-150 ${
                                  dimmed ? 'opacity-35' : 'opacity-100'
                                }`}
                              >
                                {isHideMeaningUnrevealed ? (
                                  /* STRICT HIDE-MEANING MODE: Keep ONLY Kanji character + 6px SRS status dot */
                                  <>
                                    <div className="flex-1 px-2.5 pt-1.5 flex items-center justify-between">
                                      <span className="font-serif text-[26px] font-bold leading-none text-on-surface">
                                        {node.char}
                                      </span>
                                      <span
                                        className={`w-2 h-2 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                        aria-hidden="true"
                                      />
                                    </div>
                                    <div className="px-2 py-1 bg-surface-container-low border-t border-outline-variant/15 flex items-center justify-between text-[9.5px] font-mono text-outline leading-none">
                                      <span>•••</span>
                                      <span className="text-primary font-semibold">?</span>
                                    </div>
                                  </>
                                ) : (
                                  /* STANDARD / HIDE-CHAR / REVEALED 3-TIER WASHI-INK MICRO-CARD */
                                  <>
                                    {/* Tier 1: Kanji + JLPT / Recall Status + 6px SRS dot */}
                                    <div className="px-2 pt-1.5 flex items-center justify-between gap-1">
                                      <span
                                        className={`font-serif text-[21px] font-bold leading-none ${
                                          isHideCharUnrevealed ? 'text-primary' : 'text-on-surface'
                                        }`}
                                      >
                                        {isHideCharUnrevealed ? '?' : node.char}
                                      </span>
                                      <div className="flex items-center gap-1 min-w-0">
                                        <span
                                          className={`text-[10px] font-mono tabular-nums truncate max-w-[66px] ${
                                            blindMode !== 'off' && bStatus === 'known'
                                              ? 'text-tertiary font-semibold'
                                              : blindMode !== 'off' && bStatus === 'forgot'
                                                ? 'text-red-700 font-semibold'
                                                : blindMode !== 'off' && bStatus === 'revealed'
                                                  ? 'text-secondary font-semibold'
                                                  : isHideCharUnrevealed
                                                    ? 'text-primary font-semibold'
                                                    : vis.badgeClass
                                          }`}
                                        >
                                          {blindMode !== 'off'
                                            ? bStatus === 'known'
                                              ? t('✓ Nhớ', '✓ Known')
                                              : bStatus === 'forgot'
                                                ? t('↻ Quên', '↻ Forgot')
                                                : bStatus === 'revealed'
                                                  ? t('Chấm', 'Grade')
                                                  : t('Lật ?', 'Flip ?')
                                            : vis.badgeText}
                                        </span>
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                          aria-hidden="true"
                                        />
                                      </div>
                                    </div>

                                    {/* Tier 2: Unified Reading Order [HÁN-VIỆT · Nghĩa ngắn] */}
                                    <div className="px-2 text-[10.5px] font-medium text-on-surface-variant leading-tight truncate">
                                      {isVi && entry?.hanViet
                                        ? `${entry.hanViet} · ${shortMeaning}`
                                        : shortMeaning}
                                    </div>

                                    {/* Tier 3: Washi Footer (On/Kun default OR Compound + JLPT Usage Density %) */}
                                    <div className="relative px-2 py-1 bg-surface-container-low border-t border-outline-variant/15 flex items-center justify-between gap-1 text-[9.5px] leading-none">
                                      {!isHideCharUnrevealed &&
                                      showCompoundFooter &&
                                      topCompound &&
                                      compDensity ? (
                                        <>
                                          <span className="font-serif font-bold text-tertiary truncate">
                                            {topCompound.word}
                                          </span>
                                          <span
                                            className={`font-mono tabular-nums shrink-0 ${densityTierStyles(compDensity.tier).text}`}
                                          >
                                            {compDensity.jlpt} · {compDensity.densityPct}%
                                          </span>
                                          <span
                                            className={`absolute left-0 bottom-0 h-[1.5px] ${densityTierStyles(compDensity.tier).bar}`}
                                            style={{ width: `${compDensity.densityPct}%` }}
                                          />
                                        </>
                                      ) : (
                                        <>
                                          <span className="font-mono text-on-surface-variant truncate">
                                            {formatCompactOnKun(entry)}
                                          </span>
                                          {entryDensity ? (
                                            <span className="font-mono text-outline tabular-nums shrink-0">
                                              {entryDensity.densityPct}%
                                            </span>
                                          ) : node.detail.kinds.length > 1 ? (
                                            <span className="font-mono text-outline tabular-nums shrink-0">
                                              +{node.detail.kinds.length - 1}
                                            </span>
                                          ) : null}
                                        </>
                                      )}
                                    </div>
                                  </>
                                )}
                              </div>
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {/* INLINE PIN ACTION STRIP anchored below Pinned Satellite Card (z-50) */}
                    {validPinnedChar &&
                      (() => {
                        const pinnedNode = polarLayout.nodes.find(
                          (n) => n.char === validPinnedChar
                        );
                        if (!pinnedNode) return null;
                        const pEntry = pinnedNode.detail.entry;
                        const pSrs = getKanjiSrsStatus(pinnedNode.char, kanjiSrsIndex).status;
                        const pBlindStatus = blindMap[pinnedNode.char];
                        const invScale = Math.min(
                          1.45,
                          Math.max(0.88, 1 / Math.max(0.45, activeViewport.scale))
                        );

                        return (
                          <div
                            data-pan-ignore="true"
                            style={{
                              position: 'absolute',
                              left: `${pinnedNode.x.toFixed(1)}px`,
                              top: `${(pinnedNode.y + POLAR_NODE_HEIGHT / 2 + 8).toFixed(1)}px`,
                              transform: `translate(-50%, 0) scale(${invScale.toFixed(3)})`,
                              transformOrigin: 'top center',
                              zIndex: 50,
                            }}
                            className="flex items-center gap-1 p-1 rounded-md bg-surface-container-lowest/96 backdrop-blur-sm border border-on-surface/15 shadow-lg whitespace-nowrap"
                          >
                            {pEntry && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigateCenter(pinnedNode.char);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-primary text-on-primary text-[11px] font-semibold hover:opacity-95 cursor-pointer"
                                title={t('Đặt làm chữ trung tâm mới', 'Set as new center Kanji')}
                              >
                                <Crosshair className="w-3 h-3" />
                                <span>{t('Đặt làm tâm', 'Center')}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakJapanese(
                                  pinnedNode.detail.compounds[0]?.word ??
                                    pEntry?.compounds[0]?.word ??
                                    pinnedNode.char
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-surface-container-low border border-on-surface/10 text-[11px] font-semibold text-secondary hover:text-primary cursor-pointer"
                              title={t('Phát âm (S)', 'Speak (S)')}
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>{t('Âm', 'Audio')}</span>
                            </button>
                            {pEntry && (
                              <button
                                type="button"
                                disabled={pSrs !== 'unqueued'}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  queueKanjiEntry(pEntry);
                                }}
                                className={`px-2 py-1 rounded-sm text-[11px] font-semibold cursor-pointer disabled:cursor-default ${
                                  pSrs === 'mastered'
                                    ? 'bg-tertiary-fixed/45 text-tertiary'
                                    : pSrs !== 'unqueued'
                                      ? 'bg-secondary-fixed/45 text-secondary'
                                      : 'bg-surface-container-low border border-primary/30 text-primary hover:bg-primary-fixed/25'
                                }`}
                              >
                                {pSrs === 'mastered'
                                  ? t('✓ SRS', '✓ SRS')
                                  : pSrs !== 'unqueued'
                                    ? t('● SRS', '● SRS')
                                    : t('+ SRS', '+ SRS')}
                              </button>
                            )}
                            {blindMode !== 'off' && pEntry && pBlindStatus === 'revealed' && (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    gradeBlindNode(pEntry, 'good');
                                  }}
                                  className="px-2 py-1 rounded-sm bg-tertiary text-on-primary text-[11px] font-semibold cursor-pointer"
                                >
                                  {t('✓ Nhớ', '✓ Known')}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    gradeBlindNode(pEntry, 'again');
                                  }}
                                  className="px-2 py-1 rounded-sm bg-red-700 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  {t('↻ Quên', '↻ Forgot')}
                                </button>
                              </>
                            )}
                            {isFullscreen && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFullscreenDrawerOpen(true);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-surface-container-low border border-on-surface/15 text-[11px] font-semibold text-on-surface hover:text-primary cursor-pointer"
                                title={t('Mở ngăn kéo chi tiết chữ này', 'Open detail drawer')}
                              >
                                <Info className="w-3 h-3" />
                                <span>{t('Chi tiết', 'Details')}</span>
                              </button>
                            )}
                          </div>
                        );
                      })()}
                  </div>

                  {/* Top-left Graph Status Strip inside Viewport */}
                  <div
                    data-pan-ignore="true"
                    className="absolute top-2.5 left-2.5 z-30 flex flex-wrap items-center gap-2 pointer-events-none"
                  >
                    <div className="pointer-events-auto px-2.5 py-1 rounded-md bg-surface-container-lowest/94 border border-on-surface/10 text-[11px] font-mono text-outline tabular-nums">
                      {cappedPolarInputs.length}/{allPolarInputs.length} {t('nút', 'nodes')}
                    </div>
                    {allPolarInputs.length > POLAR_DEFAULT_CAP && (
                      <button
                        type="button"
                        onClick={() => setShowAllPolarNodes((v) => !v)}
                        className="pointer-events-auto px-2.5 py-1 rounded-md bg-surface-container-lowest/95 border border-primary/30 text-[11px] font-semibold text-primary hover:bg-primary-fixed/25 cursor-pointer whitespace-nowrap"
                      >
                        {showAllPolarNodes
                          ? t(`Thu về ${POLAR_DEFAULT_CAP}`, `Cap ${POLAR_DEFAULT_CAP}`)
                          : t(`+ Hiện đủ ${allPolarInputs.length} chữ`, `+ Show all ${allPolarInputs.length}`)}
                      </button>
                    )}
                  </div>

                  {/* Top-Right Fullscreen Drawer Toggle inside Polar Viewport */}
                  {isFullscreen && (
                    <div
                      data-pan-ignore="true"
                      className="absolute top-2.5 right-2.5 z-30"
                    >
                      <button
                        type="button"
                        onClick={() => setFullscreenDrawerOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container-lowest/95 border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary hover:text-primary shadow-sm cursor-pointer whitespace-nowrap"
                        title={t('Mở/đóng ngăn kéo chi tiết', 'Toggle inspector drawer')}
                      >
                        {fullscreenDrawerOpen ? (
                          <PanelRightClose className="w-3.5 h-3.5 text-primary" />
                        ) : (
                          <PanelRightOpen className="w-3.5 h-3.5 text-primary" />
                        )}
                        <span>
                          {t(
                            `Chi tiết · ${validPinnedChar ?? mindmap.center.char}`,
                            `Details · ${validPinnedChar ?? mindmap.center.char}`
                          )}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Floating Pan/Zoom Toolbar Bottom-Right */}
                  <div
                    data-pan-ignore="true"
                    className="absolute bottom-2.5 right-2.5 z-30 flex items-center gap-1 p-1 rounded-md bg-surface-container-lowest/95 border border-on-surface/15 shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => zoomAroundScreenOffset(activeViewport.scale - 0.16)}
                      disabled={activeViewport.scale <= ZOOM_MIN + 0.01}
                      className="p-1.5 rounded-xs text-on-surface hover:text-primary disabled:opacity-35 cursor-pointer"
                      title={t('Thu nhỏ (-)', 'Zoom out (-)')}
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => zoomAroundScreenOffset(1)}
                      className="px-2 py-1 rounded-xs text-[11px] font-mono font-semibold text-on-surface hover:text-primary cursor-pointer tabular-nums min-w-[46px] text-center"
                      title={t('Về tỷ lệ 100%', 'Reset 100%')}
                    >
                      {Math.round(activeViewport.scale * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => zoomAroundScreenOffset(activeViewport.scale + 0.16)}
                      disabled={activeViewport.scale >= ZOOM_MAX - 0.01}
                      className="p-1.5 rounded-xs text-on-surface hover:text-primary disabled:opacity-35 cursor-pointer"
                      title={t('Phóng to (+)', 'Zoom in (+)')}
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-px h-4 bg-outline-variant/30 mx-0.5" />
                    <button
                      type="button"
                      onClick={() => setUserViewport(null)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-xs text-[11px] font-semibold text-primary hover:bg-primary-fixed/25 cursor-pointer whitespace-nowrap"
                      title={t('Căn vừa khung (0)', 'Fit to view (0)')}
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>{t('Vừa khung', 'Fit')}</span>
                    </button>
                  </div>
                </div>

                {/* Interactive Focus Legend Strip */}
                <div className="pt-2 border-t border-outline-variant/15 flex flex-wrap items-center justify-between gap-3 text-xs text-outline shrink-0">
                  {renderLegendContent()}
                  <span className="text-[11px] font-mono">
                    {activeViewport.scale >= 1.15
                      ? t('Đang hiện đầy đủ nhãn cạnh', 'All edge labels expanded')
                      : t('Phóng to ≥115% để hiện mọi nhãn · Bấm chú giải để cô lập nhánh', 'Zoom ≥115% for all labels · Click legend to isolate')}
                  </span>
                </div>
              </div>
            ) : mode === 'bilateral' ? (
              /* MODE B: BILATERAL 2-WING GRAPH WITH OPAQUE CARDS, 2-WAY RECALL & JLPT DENSITY */
              <div
                key={`bilateral-${polarAnimKey}`}
                className={`bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 sm:p-5 kanji-panel-fade-slide ${
                  isFullscreen ? 'flex-1 min-h-0 flex flex-col gap-3' : 'space-y-4'
                }`}
              >
                {isFullscreen && (
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-outline">
                      {t('Sơ đồ 2 cánh đối xứng', 'Bilateral Symmetry View')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFullscreenDrawerOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary hover:text-primary cursor-pointer whitespace-nowrap"
                      title={t('Mở/đóng ngăn kéo chi tiết', 'Toggle inspector drawer')}
                    >
                      {fullscreenDrawerOpen ? (
                        <PanelRightClose className="w-3.5 h-3.5 text-primary" />
                      ) : (
                        <PanelRightOpen className="w-3.5 h-3.5 text-primary" />
                      )}
                      <span>
                        {t(
                          `Chi tiết · ${validPinnedChar ?? mindmap.center.char}`,
                          `Details · ${validPinnedChar ?? mindmap.center.char}`
                        )}
                      </span>
                    </button>
                  </div>
                )}

                <div
                  ref={canvasRef}
                  className={`relative ${isFullscreen ? 'flex-1 min-h-0 overflow-y-auto pr-1' : ''}`}
                >
                  <svg
                    className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
                    aria-hidden="true"
                  >
                    {curves.map((c) => {
                      const isPinned = validPinnedChar === c.char;
                      const isHovered = hoveredChar === c.char;
                      const active = isPinned || isHovered;
                      const dimmed = focusChar !== null && !active;
                      const srsMeta = getKanjiSrsStatus(c.char, kanjiSrsIndex);
                      const writing = writingMasteryMap.get(c.char);
                      const entry = mindmap.relationsByChar[c.char]?.entry;
                      const vis = resolveNodeVisualStyle(
                        c.char,
                        entry,
                        c.kind,
                        srsMeta,
                        writing
                      );
                      return (
                        <g key={c.key}>
                          <path
                            d={c.d}
                            fill="none"
                            stroke={vis.edgeHex}
                            strokeOpacity={active ? 0.94 : dimmed ? 0.1 : 0.3}
                            strokeWidth={active ? 2.5 : 1.5}
                            strokeDasharray={
                              isPinned
                                ? undefined
                                : c.kind === 'confusable' && colorLens === 'relation'
                                  ? '4 3'
                                  : undefined
                            }
                            className="transition-all duration-150"
                          />
                          <path
                            d={c.d}
                            fill="none"
                            stroke="transparent"
                            strokeWidth={14}
                            className="pointer-events-auto cursor-pointer"
                            onMouseEnter={() => setHoveredChar(c.char)}
                            onMouseLeave={() =>
                              setHoveredChar((prev) => (prev === c.char ? null : prev))
                            }
                            onClick={() => {
                              revealBlindNode(c.char);
                              setPinnedChar((prev) => (prev === c.char ? null : c.char));
                            }}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-center">
                    {/* LEFT WING: Radical Peers + Confusable Twins + Antonyms */}
                    <div className="lg:col-span-4 space-y-4 order-2 lg:order-1 min-w-0">
                      {showLeftRadical && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-primary">
                              {t(
                                `Cùng bộ thủ · ${mindmap.center.radicalNormalized}`,
                                `Same Radical · ${mindmap.center.radicalNormalized}`
                              )}
                            </span>
                            {fullRadicalList.length > 6 && (
                              <button
                                type="button"
                                onClick={() => setShowAllRadicals((p) => !p)}
                                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
                              >
                                {showAllRadicals
                                  ? t('Thu gọn', 'Show 6')
                                  : t(`+${fullRadicalList.length - 6} chữ`, `+${fullRadicalList.length - 6} more`)}
                              </button>
                            )}
                          </div>
                          {visibleRadicalPeers.length === 0 ? (
                            <div className="p-2.5 rounded-md bg-surface-container-low text-xs text-outline">
                              {t('Không có chữ cùng bộ thủ trong phạm vi này.', 'No radical peers in this scope.')}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {visibleRadicalPeers.map((peer) => {
                                const nodeKey = `radical:${peer.char}`;
                                const shortMeaning = isVi ? peer.shortMeaningVi : peer.shortMeaningEn;
                                const fullMeaning = isVi ? peer.meaningVi : peer.meaningEn;
                                const srsMeta = getKanjiSrsStatus(peer.char, kanjiSrsIndex);
                                const writing = writingMasteryMap.get(peer.char);
                                const vis = resolveNodeVisualStyle(
                                  peer.char,
                                  peer,
                                  'radical',
                                  srsMeta,
                                  writing
                                );
                                const pinned = validPinnedChar === peer.char;
                                const hovered = hoveredChar === peer.char;
                                const dimmed = focusChar !== null && !pinned && !hovered;
                                const bStatus = blindMap[peer.char];
                                const isBlindHidden = blindMode !== 'off' && !bStatus;
                                const isHideMeaningUnrevealed =
                                  blindMode === 'hide-meaning' && isBlindHidden;
                                const isHideCharUnrevealed =
                                  blindMode === 'hide-char' && isBlindHidden;
                                const entryDensity = computeKanjiJlptUsageDensity(peer, catalog);

                                return (
                                  <button
                                    key={nodeKey}
                                    ref={registerNodeRef(nodeKey)}
                                    type="button"
                                    title={
                                      isHideMeaningUnrevealed
                                        ? t('Bấm để lật nghĩa & âm đọc', 'Click to reveal meaning & reading')
                                        : isHideCharUnrevealed
                                          ? `${shortMeaning} (${peer.onyomi.split('・')[0] || peer.officialJlpt})`
                                          : `${peer.char} — ${fullMeaning} (${peer.officialJlpt})`
                                    }
                                    onMouseEnter={() => setHoveredChar(peer.char)}
                                    onFocus={() => setHoveredChar(peer.char)}
                                    onMouseLeave={() =>
                                      setHoveredChar((prev) => (prev === peer.char ? null : prev))
                                    }
                                    onClick={() => {
                                      if (isBlindHidden) {
                                        revealBlindNode(peer.char);
                                        setPinnedChar(peer.char);
                                      } else {
                                        setPinnedChar((prev) => (prev === peer.char ? null : peer.char));
                                      }
                                    }}
                                    onDoubleClick={() => {
                                      if (!isBlindHidden) navigateCenter(peer.char);
                                    }}
                                    className="min-h-[62px] rounded-lg text-left transition-all cursor-pointer bg-surface-container-lowest overflow-hidden"
                                  >
                                    <div
                                      className={`h-full w-full p-2 rounded-lg border transition-colors ${
                                        pinned
                                          ? vis.cardPinned
                                          : hovered
                                            ? vis.cardHovered
                                            : isBlindHidden
                                              ? 'bg-surface-container-lowest border-dashed border-primary/45 hover:border-primary'
                                              : vis.cardIdle
                                      }`}
                                    >
                                      <div
                                        className={`h-full flex flex-col justify-between transition-opacity duration-150 ${
                                          dimmed ? 'opacity-35' : 'opacity-100'
                                        }`}
                                      >
                                        {isHideMeaningUnrevealed ? (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="font-serif text-2xl font-bold leading-none text-on-surface">
                                                {peer.char}
                                              </span>
                                              <span
                                                className={`w-2 h-2 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                aria-hidden="true"
                                              />
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-outline">
                                              <span>•••</span>
                                              <span className="text-primary font-semibold">?</span>
                                            </div>
                                          </>
                                        ) : (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span
                                                className={`font-serif text-xl font-bold leading-none ${
                                                  isHideCharUnrevealed ? 'text-primary' : 'text-on-surface'
                                                }`}
                                              >
                                                {isHideCharUnrevealed ? '?' : peer.char}
                                              </span>
                                              <div className="flex items-center gap-1 min-w-0">
                                                <span
                                                  className={`text-[10px] font-mono tabular-nums truncate ${
                                                    blindMode !== 'off' && bStatus === 'known'
                                                      ? 'text-tertiary font-semibold'
                                                      : blindMode !== 'off' && bStatus === 'forgot'
                                                        ? 'text-red-700 font-semibold'
                                                        : blindMode !== 'off' && bStatus === 'revealed'
                                                          ? 'text-secondary font-semibold'
                                                          : isHideCharUnrevealed
                                                            ? 'text-primary font-semibold'
                                                            : vis.badgeClass
                                                  }`}
                                                >
                                                  {blindMode !== 'off'
                                                    ? bStatus === 'known'
                                                      ? t('✓ Nhớ', '✓ Known')
                                                      : bStatus === 'forgot'
                                                        ? t('↻ Quên', '↻ Forgot')
                                                        : bStatus === 'revealed'
                                                          ? t('Chấm', 'Grade')
                                                          : t('Lật ?', 'Flip ?')
                                                    : vis.badgeText}
                                                </span>
                                                <span
                                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                  aria-hidden="true"
                                                />
                                              </div>
                                            </div>
                                            <div className="text-[11px] font-medium text-on-surface-variant mt-1 leading-snug truncate">
                                              {isVi && peer.hanViet
                                                ? `${peer.hanViet} · ${shortMeaning}`
                                                : shortMeaning}
                                            </div>
                                            <div className="mt-1 pt-1 border-t border-outline-variant/15 flex items-center justify-between gap-1 text-[9.5px] font-mono text-outline">
                                              <span className="truncate text-on-surface-variant">
                                                {formatCompactOnKun(peer)}
                                              </span>
                                              {entryDensity && (
                                                <span className="tabular-nums shrink-0">
                                                  {entryDensity.densityPct}%
                                                </span>
                                              )}
                                            </div>
                                            {edgeFilter === 'all' && renderSecondaryMarkers(peer.char, 'radical')}
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {showLeftConfusable && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-amber-700">
                              {t('Dễ nhầm lẫn (類似)', 'Lookalikes (類似)')}
                            </span>
                            {fullConfusableList.length > 6 && (
                              <button
                                type="button"
                                onClick={() => setShowAllConfusables((p) => !p)}
                                className="text-[11px] font-semibold text-amber-700 hover:underline cursor-pointer whitespace-nowrap"
                              >
                                {showAllConfusables
                                  ? t('Thu gọn', 'Show 6')
                                  : t(`+${fullConfusableList.length - 6}`, `+${fullConfusableList.length - 6}`)}
                              </button>
                            )}
                          </div>
                          {visibleConfusables.length === 0 ? (
                            <div className="p-2.5 rounded-md bg-surface-container-low text-xs text-outline">
                              {t('Chưa có cặp dễ nhầm nổi bật cho chữ này.', 'No lookalike pairs flagged.')}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {visibleConfusables.map((cp) => {
                                const nodeKey = `confusable:${cp.char}`;
                                const fullMeaning = isVi ? cp.meaningVi : cp.meaningEn;
                                const shortMeaning = isVi ? cp.shortMeaningVi : cp.shortMeaningEn;
                                const inCat = Boolean(cp.entry);
                                const srsMeta = getKanjiSrsStatus(cp.char, kanjiSrsIndex);
                                const writing = writingMasteryMap.get(cp.char);
                                const vis = resolveNodeVisualStyle(
                                  cp.char,
                                  cp.entry,
                                  'confusable',
                                  srsMeta,
                                  writing
                                );
                                const pinned = validPinnedChar === cp.char;
                                const hovered = hoveredChar === cp.char;
                                const dimmed = focusChar !== null && !pinned && !hovered;
                                const bStatus = blindMap[cp.char];
                                const isBlindHidden = blindMode !== 'off' && !bStatus;
                                const isHideMeaningUnrevealed =
                                  blindMode === 'hide-meaning' && isBlindHidden;
                                const isHideCharUnrevealed =
                                  blindMode === 'hide-char' && isBlindHidden;
                                const entryDensity = computeKanjiJlptUsageDensity(cp.entry, catalog);

                                return (
                                  <button
                                    key={nodeKey}
                                    ref={registerNodeRef(nodeKey)}
                                    type="button"
                                    title={
                                      isHideMeaningUnrevealed
                                        ? t('Bấm để lật nghĩa & âm đọc', 'Click to reveal meaning & reading')
                                        : isHideCharUnrevealed
                                          ? shortMeaning
                                          : `${cp.char} — ${fullMeaning}`
                                    }
                                    onMouseEnter={() => setHoveredChar(cp.char)}
                                    onFocus={() => setHoveredChar(cp.char)}
                                    onMouseLeave={() =>
                                      setHoveredChar((prev) => (prev === cp.char ? null : prev))
                                    }
                                    onClick={() => {
                                      if (isBlindHidden) {
                                        revealBlindNode(cp.char);
                                        setPinnedChar(cp.char);
                                      } else {
                                        setPinnedChar((prev) => (prev === cp.char ? null : cp.char));
                                      }
                                    }}
                                    onDoubleClick={() => {
                                      if (inCat && !isBlindHidden) navigateCenter(cp.char);
                                    }}
                                    className="min-h-[62px] rounded-lg text-left transition-all cursor-pointer bg-surface-container-lowest overflow-hidden"
                                  >
                                    <div
                                      className={`h-full w-full p-2 rounded-lg border transition-colors ${
                                        pinned
                                          ? vis.cardPinned
                                          : hovered
                                            ? vis.cardHovered
                                            : isBlindHidden
                                              ? 'bg-surface-container-lowest border-dashed border-primary/45 hover:border-primary'
                                              : vis.cardIdle
                                      }`}
                                    >
                                      <div
                                        className={`h-full flex flex-col justify-between transition-opacity duration-150 ${
                                          dimmed ? 'opacity-35' : 'opacity-100'
                                        }`}
                                      >
                                        {isHideMeaningUnrevealed ? (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="font-serif text-2xl font-bold leading-none text-on-surface">
                                                {cp.char}
                                              </span>
                                              <span
                                                className={`w-2 h-2 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                aria-hidden="true"
                                              />
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-outline">
                                              <span>•••</span>
                                              <span className="text-primary font-semibold">?</span>
                                            </div>
                                          </>
                                        ) : (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span
                                                className={`font-serif text-xl font-bold leading-none ${
                                                  isHideCharUnrevealed ? 'text-primary' : 'text-on-surface'
                                                }`}
                                              >
                                                {isHideCharUnrevealed ? '?' : cp.char}
                                              </span>
                                              <div className="flex items-center gap-1 min-w-0">
                                                <span
                                                  className={`text-[10px] font-mono tabular-nums truncate ${
                                                    blindMode !== 'off' && bStatus === 'known'
                                                      ? 'text-tertiary font-semibold'
                                                      : blindMode !== 'off' && bStatus === 'forgot'
                                                        ? 'text-red-700 font-semibold'
                                                        : blindMode !== 'off' && bStatus === 'revealed'
                                                          ? 'text-secondary font-semibold'
                                                          : isHideCharUnrevealed
                                                            ? 'text-primary font-semibold'
                                                            : vis.badgeClass
                                                  }`}
                                                >
                                                  {blindMode !== 'off'
                                                    ? bStatus === 'known'
                                                      ? t('✓ Nhớ', '✓ Known')
                                                      : bStatus === 'forgot'
                                                        ? t('↻ Quên', '↻ Forgot')
                                                        : bStatus === 'revealed'
                                                          ? t('Chấm', 'Grade')
                                                          : t('Lật ?', 'Flip ?')
                                                    : vis.badgeText}
                                                </span>
                                                <span
                                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                  aria-hidden="true"
                                                />
                                              </div>
                                            </div>
                                            <div className="text-[11px] font-medium text-on-surface-variant mt-1 leading-snug truncate">
                                              {isVi && cp.entry?.hanViet
                                                ? `${cp.entry.hanViet} · ${shortMeaning}`
                                                : shortMeaning}
                                            </div>
                                            <div className="mt-1 pt-1 border-t border-outline-variant/15 flex items-center justify-between gap-1 text-[9.5px] font-mono text-outline">
                                              <span className="truncate text-on-surface-variant">
                                                {formatCompactOnKun(cp.entry)}
                                              </span>
                                              {entryDensity && (
                                                <span className="tabular-nums shrink-0">
                                                  {entryDensity.densityPct}%
                                                </span>
                                              )}
                                            </div>
                                            {edgeFilter === 'all' && renderSecondaryMarkers(cp.char, 'confusable')}
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {showLeftAntonym && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-teal-800">
                              {t('Trái nghĩa (対義)', 'Antonyms (対義)')}
                            </span>
                            {fullAntonymList.length > 6 && (
                              <button
                                type="button"
                                onClick={() => setShowAllAntonyms((p) => !p)}
                                className="text-[11px] font-semibold text-teal-800 hover:underline cursor-pointer whitespace-nowrap"
                              >
                                {showAllAntonyms
                                  ? t('Thu gọn', 'Show 6')
                                  : t(`+${fullAntonymList.length - 6}`, `+${fullAntonymList.length - 6}`)}
                              </button>
                            )}
                          </div>
                          {visibleAntonyms.length === 0 ? (
                            <div className="p-2.5 rounded-md bg-surface-container-low text-xs text-outline">
                              {t('Chưa có cặp trái nghĩa tương ứng.', 'No antonym pairs in this scope.')}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {visibleAntonyms.map((ant) => {
                                const peer = ant.entry;
                                const nodeKey = `antonym:${peer.char}`;
                                const shortMeaning = isVi ? peer.shortMeaningVi : peer.shortMeaningEn;
                                const fullMeaning = isVi ? peer.meaningVi : peer.meaningEn;
                                const srsMeta = getKanjiSrsStatus(peer.char, kanjiSrsIndex);
                                const writing = writingMasteryMap.get(peer.char);
                                const vis = resolveNodeVisualStyle(
                                  peer.char,
                                  peer,
                                  'antonym',
                                  srsMeta,
                                  writing
                                );
                                const pinned = validPinnedChar === peer.char;
                                const hovered = hoveredChar === peer.char;
                                const dimmed = focusChar !== null && !pinned && !hovered;
                                const bStatus = blindMap[peer.char];
                                const isBlindHidden = blindMode !== 'off' && !bStatus;
                                const isHideMeaningUnrevealed =
                                  blindMode === 'hide-meaning' && isBlindHidden;
                                const isHideCharUnrevealed =
                                  blindMode === 'hide-char' && isBlindHidden;
                                const entryDensity = computeKanjiJlptUsageDensity(peer, catalog);

                                return (
                                  <button
                                    key={nodeKey}
                                    ref={registerNodeRef(nodeKey)}
                                    type="button"
                                    title={
                                      isHideMeaningUnrevealed
                                        ? t('Bấm để lật nghĩa & âm đọc', 'Click to reveal meaning & reading')
                                        : isHideCharUnrevealed
                                          ? shortMeaning
                                          : `${peer.char} — ${fullMeaning}`
                                    }
                                    onMouseEnter={() => setHoveredChar(peer.char)}
                                    onFocus={() => setHoveredChar(peer.char)}
                                    onMouseLeave={() =>
                                      setHoveredChar((prev) => (prev === peer.char ? null : prev))
                                    }
                                    onClick={() => {
                                      if (isBlindHidden) {
                                        revealBlindNode(peer.char);
                                        setPinnedChar(peer.char);
                                      } else {
                                        setPinnedChar((prev) => (prev === peer.char ? null : peer.char));
                                      }
                                    }}
                                    onDoubleClick={() => {
                                      if (!isBlindHidden) navigateCenter(peer.char);
                                    }}
                                    className="min-h-[62px] rounded-lg text-left transition-all cursor-pointer bg-surface-container-lowest overflow-hidden"
                                  >
                                    <div
                                      className={`h-full w-full p-2 rounded-lg border transition-colors ${
                                        pinned
                                          ? vis.cardPinned
                                          : hovered
                                            ? vis.cardHovered
                                            : isBlindHidden
                                              ? 'bg-surface-container-lowest border-dashed border-primary/45 hover:border-primary'
                                              : vis.cardIdle
                                      }`}
                                    >
                                      <div
                                        className={`h-full flex flex-col justify-between transition-opacity duration-150 ${
                                          dimmed ? 'opacity-35' : 'opacity-100'
                                        }`}
                                      >
                                        {isHideMeaningUnrevealed ? (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="font-serif text-2xl font-bold leading-none text-on-surface">
                                                {peer.char}
                                              </span>
                                              <span
                                                className={`w-2 h-2 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                aria-hidden="true"
                                              />
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-outline">
                                              <span>•••</span>
                                              <span className="text-primary font-semibold">?</span>
                                            </div>
                                          </>
                                        ) : (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span
                                                className={`font-serif text-xl font-bold leading-none ${
                                                  isHideCharUnrevealed ? 'text-primary' : 'text-on-surface'
                                                }`}
                                              >
                                                {isHideCharUnrevealed ? '?' : peer.char}
                                              </span>
                                              <div className="flex items-center gap-1 min-w-0">
                                                <span
                                                  className={`text-[10px] font-mono tabular-nums truncate ${
                                                    blindMode !== 'off' && bStatus === 'known'
                                                      ? 'text-tertiary font-semibold'
                                                      : blindMode !== 'off' && bStatus === 'forgot'
                                                        ? 'text-red-700 font-semibold'
                                                        : blindMode !== 'off' && bStatus === 'revealed'
                                                          ? 'text-secondary font-semibold'
                                                          : isHideCharUnrevealed
                                                            ? 'text-primary font-semibold'
                                                            : vis.badgeClass
                                                  }`}
                                                >
                                                  {blindMode !== 'off'
                                                    ? bStatus === 'known'
                                                      ? t('✓ Nhớ', '✓ Known')
                                                      : bStatus === 'forgot'
                                                        ? t('↻ Quên', '↻ Forgot')
                                                        : bStatus === 'revealed'
                                                          ? t('Chấm', 'Grade')
                                                          : t('Lật ?', 'Flip ?')
                                                    : vis.badgeText}
                                                </span>
                                                <span
                                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                  aria-hidden="true"
                                                />
                                              </div>
                                            </div>
                                            <div className="text-[11px] font-medium text-on-surface-variant mt-1 leading-snug truncate">
                                              {isVi && peer.hanViet
                                                ? `${peer.hanViet} · ${shortMeaning}`
                                                : shortMeaning}
                                            </div>
                                            <div className="mt-1 pt-1 border-t border-outline-variant/15 flex items-center justify-between gap-1 text-[9.5px] font-mono text-outline">
                                              <span className="truncate text-on-surface-variant">
                                                {formatCompactOnKun(peer)}
                                              </span>
                                              {entryDensity && (
                                                <span className="tabular-nums shrink-0">
                                                  {entryDensity.densityPct}%
                                                </span>
                                              )}
                                            </div>
                                            {edgeFilter === 'all' && renderSecondaryMarkers(peer.char, 'antonym')}
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* CENTER FOCAL HUB */}
                    <div className="lg:col-span-4 flex flex-col items-center justify-center order-1 lg:order-2 min-w-0">
                      <button
                        ref={centerNodeRef}
                        type="button"
                        onClick={() => setPinnedChar(null)}
                        className={`w-full max-w-[228px] rounded-xl bg-surface-container-lowest border-2 p-4 text-center cursor-pointer transition-colors ${
                          validPinnedChar === null
                            ? 'border-primary ring-2 ring-primary/15'
                            : 'border-primary/70 hover:border-primary'
                        }`}
                      >
                        <div className="text-[11px] font-mono text-outline tabular-nums">
                          {mindmap.center.officialJlpt}
                          {mindmap.center.lesson >= 1
                            ? ` · L${String(mindmap.center.lesson).padStart(2, '0')}`
                            : mindmap.center.sourceTier === 'joyo_extended'
                              ? ' · Jōyō'
                              : ` · ${t('Đối chiếu', 'Ref')}`}
                          {` · ${mindmap.center.strokes}${t('n', 's')}`}
                          {centerDensity ? ` · ${centerDensity.densityPct}%` : ''}
                        </div>
                        <div className="font-serif text-6xl font-bold text-primary my-1.5 leading-none">
                          {mindmap.center.char}
                        </div>
                        {isVi && mindmap.center.hanViet && (
                          <div className="text-[11px] font-mono uppercase tracking-wider text-secondary">
                            {mindmap.center.hanViet}
                          </div>
                        )}
                        <div className="text-sm font-bold text-on-surface leading-snug mt-0.5">
                          {isVi ? mindmap.center.shortMeaningVi : mindmap.center.shortMeaningEn}
                        </div>
                        <div className="text-[11px] text-outline mt-1 truncate">
                          {formatCompactOnKun(mindmap.center)}
                        </div>
                        <div className="text-[11px] font-mono text-outline mt-2 pt-2 border-t border-outline-variant/15 tabular-nums flex items-center justify-center gap-1.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(centerSrs.status)}`}
                            aria-hidden="true"
                          />
                          <span>
                            {centerSrs.status === 'mastered'
                              ? t('Thuộc SRS', 'Mastered')
                              : centerSrs.status === 'due'
                                ? t('Đến hạn SRS', 'SRS Due')
                                : centerSrs.status !== 'unqueued'
                                  ? t('Đang ôn SRS', 'In SRS')
                                  : t('Chưa nạp SRS', 'Not queued')}
                            {centerWriting?.blindPassed ? t(' · Mù ✓', ' · Blind ✓') : ''}
                          </span>
                        </div>
                      </button>
                    </div>

                    {/* RIGHT WING: Phonetic Series + Compound Vocabulary Bridges + Shared Components */}
                    <div className="lg:col-span-4 space-y-4 order-3 min-w-0">
                      {showRightPhonetic && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-secondary truncate">
                              {mindmap.center.phoneticFamily
                                ? t(
                                    `Thanh phù · ${mindmap.center.phoneticFamily.primitive} (${mindmap.center.phoneticFamily.onyomi})`,
                                    `Phonetic · ${mindmap.center.phoneticFamily.primitive} (${mindmap.center.phoneticFamily.onyomi})`
                                  )
                                : t('Chuỗi thanh phù', 'Phonetic Series')}
                            </span>
                            {fullPhoneticList.length > 6 && (
                              <button
                                type="button"
                                onClick={() => setShowAllPhonetics((p) => !p)}
                                className="text-[11px] font-semibold text-secondary hover:underline cursor-pointer whitespace-nowrap"
                              >
                                {showAllPhonetics
                                  ? t('Thu gọn', 'Show 6')
                                  : t(`+${fullPhoneticList.length - 6}`, `+${fullPhoneticList.length - 6}`)}
                              </button>
                            )}
                          </div>

                          {visiblePhoneticPeers.length === 0 ? (
                            <div className="p-2.5 rounded-md bg-surface-container-low text-xs text-outline">
                              {t(
                                `「${mindmap.center.char}」 đứng độc lập ngoài chuỗi thanh phù.`,
                                `「${mindmap.center.char}」 stands outside standard phonetic series.`
                              )}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {visiblePhoneticPeers.map((peer) => {
                                const nodeKey = `phonetic:${peer.char}`;
                                const fullMeaning = isVi ? peer.meaningVi : peer.meaningEn;
                                const shortMeaning = isVi ? peer.shortMeaningVi : peer.shortMeaningEn;
                                const srsMeta = getKanjiSrsStatus(peer.char, kanjiSrsIndex);
                                const writing = writingMasteryMap.get(peer.char);
                                const vis = resolveNodeVisualStyle(
                                  peer.char,
                                  peer,
                                  'phonetic',
                                  srsMeta,
                                  writing
                                );
                                const pinned = validPinnedChar === peer.char;
                                const hovered = hoveredChar === peer.char;
                                const dimmed = focusChar !== null && !pinned && !hovered;
                                const bStatus = blindMap[peer.char];
                                const isBlindHidden = blindMode !== 'off' && !bStatus;
                                const isHideMeaningUnrevealed =
                                  blindMode === 'hide-meaning' && isBlindHidden;
                                const isHideCharUnrevealed =
                                  blindMode === 'hide-char' && isBlindHidden;
                                const entryDensity = computeKanjiJlptUsageDensity(peer, catalog);

                                return (
                                  <button
                                    key={nodeKey}
                                    ref={registerNodeRef(nodeKey)}
                                    type="button"
                                    title={
                                      isHideMeaningUnrevealed
                                        ? t('Bấm để lật nghĩa & âm đọc', 'Click to reveal meaning & reading')
                                        : isHideCharUnrevealed
                                          ? shortMeaning
                                          : `${peer.char} — ${fullMeaning}`
                                    }
                                    onMouseEnter={() => setHoveredChar(peer.char)}
                                    onFocus={() => setHoveredChar(peer.char)}
                                    onMouseLeave={() =>
                                      setHoveredChar((prev) => (prev === peer.char ? null : prev))
                                    }
                                    onClick={() => {
                                      if (isBlindHidden) {
                                        revealBlindNode(peer.char);
                                        setPinnedChar(peer.char);
                                      } else {
                                        setPinnedChar((prev) => (prev === peer.char ? null : peer.char));
                                      }
                                    }}
                                    onDoubleClick={() => {
                                      if (!isBlindHidden) navigateCenter(peer.char);
                                    }}
                                    className="min-h-[62px] rounded-lg text-left transition-all cursor-pointer bg-surface-container-lowest overflow-hidden"
                                  >
                                    <div
                                      className={`h-full w-full p-2 rounded-lg border transition-colors ${
                                        pinned
                                          ? vis.cardPinned
                                          : hovered
                                            ? vis.cardHovered
                                            : isBlindHidden
                                              ? 'bg-surface-container-lowest border-dashed border-primary/45 hover:border-primary'
                                              : vis.cardIdle
                                      }`}
                                    >
                                      <div
                                        className={`h-full flex flex-col justify-between transition-opacity duration-150 ${
                                          dimmed ? 'opacity-35' : 'opacity-100'
                                        }`}
                                      >
                                        {isHideMeaningUnrevealed ? (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="font-serif text-2xl font-bold leading-none text-on-surface">
                                                {peer.char}
                                              </span>
                                              <span
                                                className={`w-2 h-2 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                aria-hidden="true"
                                              />
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-outline">
                                              <span>•••</span>
                                              <span className="text-primary font-semibold">?</span>
                                            </div>
                                          </>
                                        ) : (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span
                                                className={`font-serif text-xl font-bold leading-none ${
                                                  isHideCharUnrevealed ? 'text-primary' : 'text-on-surface'
                                                }`}
                                              >
                                                {isHideCharUnrevealed ? '?' : peer.char}
                                              </span>
                                              <div className="flex items-center gap-1 min-w-0">
                                                <span
                                                  className={`text-[10px] font-mono tabular-nums truncate ${
                                                    blindMode !== 'off' && bStatus === 'known'
                                                      ? 'text-tertiary font-semibold'
                                                      : blindMode !== 'off' && bStatus === 'forgot'
                                                        ? 'text-red-700 font-semibold'
                                                        : blindMode !== 'off' && bStatus === 'revealed'
                                                          ? 'text-secondary font-semibold'
                                                          : isHideCharUnrevealed
                                                            ? 'text-primary font-semibold'
                                                            : vis.badgeClass
                                                  }`}
                                                >
                                                  {blindMode !== 'off'
                                                    ? bStatus === 'known'
                                                      ? t('✓ Nhớ', '✓ Known')
                                                      : bStatus === 'forgot'
                                                        ? t('↻ Quên', '↻ Forgot')
                                                        : bStatus === 'revealed'
                                                          ? t('Chấm', 'Grade')
                                                          : t('Lật ?', 'Flip ?')
                                                    : vis.badgeText}
                                                </span>
                                                <span
                                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                  aria-hidden="true"
                                                />
                                              </div>
                                            </div>
                                            <div className="text-[11px] font-medium text-on-surface-variant mt-1 leading-snug truncate">
                                              {isVi && peer.hanViet
                                                ? `${peer.hanViet} · ${shortMeaning}`
                                                : shortMeaning}
                                            </div>
                                            <div className="mt-1 pt-1 border-t border-outline-variant/15 flex items-center justify-between gap-1 text-[9.5px] font-mono text-outline">
                                              <span className="truncate text-on-surface-variant">
                                                {formatCompactOnKun(peer)}
                                              </span>
                                              {entryDensity && (
                                                <span className="tabular-nums shrink-0">
                                                  {entryDensity.densityPct}%
                                                </span>
                                              )}
                                            </div>
                                            {edgeFilter === 'all' && renderSecondaryMarkers(peer.char, 'phonetic')}
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {showRightCompound && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-tertiary">
                              {t('Cầu nối từ ghép (熟語)', 'Compound Bridges (熟語)')}
                            </span>
                            {fullCompoundList.length > 6 && (
                              <button
                                type="button"
                                onClick={() => setShowAllCompounds((p) => !p)}
                                className="text-[11px] font-semibold text-tertiary hover:underline cursor-pointer whitespace-nowrap"
                              >
                                {showAllCompounds
                                  ? t('Thu gọn', 'Show 6')
                                  : t(`+${fullCompoundList.length - 6} chữ`, `+${fullCompoundList.length - 6} more`)}
                              </button>
                            )}
                          </div>

                          {visibleCompoundBridges.length === 0 ? (
                            <div className="p-2.5 rounded-md bg-surface-container-low text-xs text-outline">
                              {t('Chưa có từ ghép liên kết chéo cho chữ này.', 'No cross-character compound bridges yet.')}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {visibleCompoundBridges.map((bridge) => {
                                const p = bridge.partner;
                                const topComp = bridge.compounds[0];
                                const nodeKey = `compound:${p.char}`;
                                const fullMeaning = isVi ? p.meaningVi : p.meaningEn;
                                const compMeaning = topComp
                                  ? isVi
                                    ? topComp.meaningVi
                                    : topComp.meaningEn
                                  : '';
                                const srsMeta = getKanjiSrsStatus(p.char, kanjiSrsIndex);
                                const writing = writingMasteryMap.get(p.char);
                                const vis = resolveNodeVisualStyle(
                                  p.char,
                                  p,
                                  'compound',
                                  srsMeta,
                                  writing
                                );
                                const pinned = validPinnedChar === p.char;
                                const hovered = hoveredChar === p.char;
                                const dimmed = focusChar !== null && !pinned && !hovered;
                                const bStatus = blindMap[p.char];
                                const isBlindHidden = blindMode !== 'off' && !bStatus;
                                const isHideMeaningUnrevealed =
                                  blindMode === 'hide-meaning' && isBlindHidden;
                                const isHideCharUnrevealed =
                                  blindMode === 'hide-char' && isBlindHidden;
                                const compDensity = topComp
                                  ? computeCompoundJlptUsageDensity(
                                      topComp.word,
                                      mindmap.center,
                                      p,
                                      catalog,
                                      0
                                    )
                                  : null;

                                return (
                                  <button
                                    key={nodeKey}
                                    ref={registerNodeRef(nodeKey)}
                                    type="button"
                                    title={
                                      isHideMeaningUnrevealed
                                        ? t('Bấm để lật nghĩa & âm đọc', 'Click to reveal meaning & reading')
                                        : isHideCharUnrevealed
                                          ? formatShortKanjiMeaning(compMeaning || fullMeaning)
                                          : `${p.char} (${topComp?.word ?? ''}) — ${compMeaning || fullMeaning}`
                                    }
                                    onMouseEnter={() => setHoveredChar(p.char)}
                                    onFocus={() => setHoveredChar(p.char)}
                                    onMouseLeave={() =>
                                      setHoveredChar((prev) => (prev === p.char ? null : prev))
                                    }
                                    onClick={() => {
                                      if (isBlindHidden) {
                                        revealBlindNode(p.char);
                                        setPinnedChar(p.char);
                                      } else {
                                        setPinnedChar((prev) => (prev === p.char ? null : p.char));
                                      }
                                    }}
                                    onDoubleClick={() => {
                                      if (!isBlindHidden) navigateCenter(p.char);
                                    }}
                                    className="min-h-[66px] rounded-lg text-left transition-all cursor-pointer bg-surface-container-lowest overflow-hidden"
                                  >
                                    <div
                                      className={`relative h-full w-full p-2 rounded-lg border transition-colors overflow-hidden ${
                                        pinned
                                          ? vis.cardPinned
                                          : hovered
                                            ? vis.cardHovered
                                            : isBlindHidden
                                              ? 'bg-surface-container-lowest border-dashed border-primary/45 hover:border-primary'
                                              : vis.cardIdle
                                      }`}
                                    >
                                      <div
                                        className={`h-full flex flex-col justify-between transition-opacity duration-150 ${
                                          dimmed ? 'opacity-35' : 'opacity-100'
                                        }`}
                                      >
                                        {isHideMeaningUnrevealed ? (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="font-serif text-2xl font-bold leading-none text-on-surface">
                                                {p.char}
                                              </span>
                                              <span
                                                className={`w-2 h-2 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                aria-hidden="true"
                                              />
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-outline">
                                              <span>•••</span>
                                              <span className="text-primary font-semibold">?</span>
                                            </div>
                                          </>
                                        ) : (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span
                                                className={`font-serif text-xl font-bold leading-none ${
                                                  isHideCharUnrevealed ? 'text-primary' : 'text-on-surface'
                                                }`}
                                              >
                                                {isHideCharUnrevealed ? '?' : p.char}
                                              </span>
                                              <div className="flex items-center gap-1 min-w-0">
                                                <span
                                                  className={`text-[10px] font-mono tabular-nums truncate ${
                                                    blindMode !== 'off' && bStatus === 'known'
                                                      ? 'text-tertiary font-semibold'
                                                      : blindMode !== 'off' && bStatus === 'forgot'
                                                        ? 'text-red-700 font-semibold'
                                                        : blindMode !== 'off' && bStatus === 'revealed'
                                                          ? 'text-secondary font-semibold'
                                                          : isHideCharUnrevealed
                                                            ? 'text-primary font-semibold'
                                                            : vis.badgeClass
                                                  }`}
                                                >
                                                  {blindMode !== 'off'
                                                    ? bStatus === 'known'
                                                      ? t('✓ Nhớ', '✓ Known')
                                                      : bStatus === 'forgot'
                                                        ? t('↻ Quên', '↻ Forgot')
                                                        : bStatus === 'revealed'
                                                          ? t('Chấm', 'Grade')
                                                          : t('Lật ?', 'Flip ?')
                                                    : vis.badgeText}
                                                </span>
                                                <span
                                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                  aria-hidden="true"
                                                />
                                              </div>
                                            </div>
                                            <div className="text-[11px] text-on-surface-variant leading-snug mt-0.5 truncate">
                                              {formatShortKanjiMeaning(compMeaning || fullMeaning)}
                                            </div>
                                            {topComp && (
                                              <div className="mt-1 pt-1 border-t border-outline-variant/15 flex items-center justify-between gap-1 text-[9.5px] leading-none">
                                                <span className="font-serif font-bold text-tertiary truncate">
                                                  {isHideCharUnrevealed ? topComp.reading : topComp.word}
                                                </span>
                                                {!isHideCharUnrevealed && compDensity && (
                                                  <span
                                                    className={`font-mono tabular-nums shrink-0 ${densityTierStyles(compDensity.tier).text}`}
                                                  >
                                                    {compDensity.jlpt} · {compDensity.densityPct}%
                                                  </span>
                                                )}
                                              </div>
                                            )}
                                            {edgeFilter === 'all' && renderSecondaryMarkers(p.char, 'compound')}
                                          </>
                                        )}
                                      </div>
                                      {!isHideMeaningUnrevealed &&
                                        !isHideCharUnrevealed &&
                                        compDensity && (
                                          <span
                                            className={`absolute left-0 bottom-0 h-[1.5px] ${densityTierStyles(compDensity.tier).bar}`}
                                            style={{ width: `${compDensity.densityPct}%` }}
                                          />
                                        )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {showRightComponent && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-violet-800">
                              {t('Thành phần chung (構成)', 'Shared Components (構成)')}
                            </span>
                            {fullComponentList.length > 6 && (
                              <button
                                type="button"
                                onClick={() => setShowAllComponents((p) => !p)}
                                className="text-[11px] font-semibold text-violet-800 hover:underline cursor-pointer whitespace-nowrap"
                              >
                                {showAllComponents
                                  ? t('Thu gọn', 'Show 6')
                                  : t(`+${fullComponentList.length - 6}`, `+${fullComponentList.length - 6}`)}
                              </button>
                            )}
                          </div>
                          {visibleComponentPeers.length === 0 ? (
                            <div className="p-2.5 rounded-md bg-surface-container-low text-xs text-outline">
                              {t('Chưa có chữ chung thành phần phụ trong phạm vi này.', 'No cross-radical component peers in scope.')}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {visibleComponentPeers.map((cp) => {
                                const peer = cp.entry;
                                const nodeKey = `component:${peer.char}`;
                                const shortMeaning = isVi ? peer.shortMeaningVi : peer.shortMeaningEn;
                                const fullMeaning = isVi ? peer.meaningVi : peer.meaningEn;
                                const srsMeta = getKanjiSrsStatus(peer.char, kanjiSrsIndex);
                                const writing = writingMasteryMap.get(peer.char);
                                const vis = resolveNodeVisualStyle(
                                  peer.char,
                                  peer,
                                  'component',
                                  srsMeta,
                                  writing
                                );
                                const pinned = validPinnedChar === peer.char;
                                const hovered = hoveredChar === peer.char;
                                const dimmed = focusChar !== null && !pinned && !hovered;
                                const bStatus = blindMap[peer.char];
                                const isBlindHidden = blindMode !== 'off' && !bStatus;
                                const isHideMeaningUnrevealed =
                                  blindMode === 'hide-meaning' && isBlindHidden;
                                const isHideCharUnrevealed =
                                  blindMode === 'hide-char' && isBlindHidden;
                                const firstShared = cp.sharedComponents[0];
                                const entryDensity = computeKanjiJlptUsageDensity(peer, catalog);

                                return (
                                  <button
                                    key={nodeKey}
                                    ref={registerNodeRef(nodeKey)}
                                    type="button"
                                    title={
                                      isHideMeaningUnrevealed
                                        ? t('Bấm để lật nghĩa & âm đọc', 'Click to reveal meaning & reading')
                                        : isHideCharUnrevealed
                                          ? shortMeaning
                                          : `${peer.char} — ${fullMeaning}`
                                    }
                                    onMouseEnter={() => setHoveredChar(peer.char)}
                                    onFocus={() => setHoveredChar(peer.char)}
                                    onMouseLeave={() =>
                                      setHoveredChar((prev) => (prev === peer.char ? null : prev))
                                    }
                                    onClick={() => {
                                      if (isBlindHidden) {
                                        revealBlindNode(peer.char);
                                        setPinnedChar(peer.char);
                                      } else {
                                        setPinnedChar((prev) => (prev === peer.char ? null : peer.char));
                                      }
                                    }}
                                    onDoubleClick={() => {
                                      if (!isBlindHidden) navigateCenter(peer.char);
                                    }}
                                    className="min-h-[62px] rounded-lg text-left transition-all cursor-pointer bg-surface-container-lowest overflow-hidden"
                                  >
                                    <div
                                      className={`h-full w-full p-2 rounded-lg border transition-colors ${
                                        pinned
                                          ? vis.cardPinned
                                          : hovered
                                            ? vis.cardHovered
                                            : isBlindHidden
                                              ? 'bg-surface-container-lowest border-dashed border-primary/45 hover:border-primary'
                                              : vis.cardIdle
                                      }`}
                                    >
                                      <div
                                        className={`h-full flex flex-col justify-between transition-opacity duration-150 ${
                                          dimmed ? 'opacity-35' : 'opacity-100'
                                        }`}
                                      >
                                        {isHideMeaningUnrevealed ? (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="font-serif text-2xl font-bold leading-none text-on-surface">
                                                {peer.char}
                                              </span>
                                              <span
                                                className={`w-2 h-2 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                aria-hidden="true"
                                              />
                                            </div>
                                            <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-outline">
                                              <span>•••</span>
                                              <span className="text-primary font-semibold">?</span>
                                            </div>
                                          </>
                                        ) : (
                                          <>
                                            <div className="flex items-center justify-between gap-1">
                                              <span
                                                className={`font-serif text-xl font-bold leading-none ${
                                                  isHideCharUnrevealed ? 'text-primary' : 'text-on-surface'
                                                }`}
                                              >
                                                {isHideCharUnrevealed ? '?' : peer.char}
                                              </span>
                                              <div className="flex items-center gap-1 min-w-0">
                                                <span
                                                  className={`text-[10px] font-mono tabular-nums truncate ${
                                                    blindMode !== 'off' && bStatus === 'known'
                                                      ? 'text-tertiary font-semibold'
                                                      : blindMode !== 'off' && bStatus === 'forgot'
                                                        ? 'text-red-700 font-semibold'
                                                        : blindMode !== 'off' && bStatus === 'revealed'
                                                          ? 'text-secondary font-semibold'
                                                          : isHideCharUnrevealed
                                                            ? 'text-primary font-semibold'
                                                            : vis.badgeClass
                                                  }`}
                                                >
                                                  {blindMode !== 'off'
                                                    ? bStatus === 'known'
                                                      ? t('✓ Nhớ', '✓ Known')
                                                      : bStatus === 'forgot'
                                                        ? t('↻ Quên', '↻ Forgot')
                                                        : bStatus === 'revealed'
                                                          ? t('Chấm', 'Grade')
                                                          : t('Lật ?', 'Flip ?')
                                                    : vis.badgeText}
                                                </span>
                                                <span
                                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                  aria-hidden="true"
                                                />
                                              </div>
                                            </div>
                                            <div className="text-[11px] font-medium text-on-surface-variant mt-1 leading-snug truncate">
                                              {isVi && peer.hanViet
                                                ? `${peer.hanViet} · ${shortMeaning}`
                                                : shortMeaning}
                                            </div>
                                            <div className="mt-1 pt-1 border-t border-outline-variant/15 flex items-center justify-between gap-1 text-[9.5px] font-mono text-outline">
                                              <span className="truncate text-on-surface-variant">
                                                {formatCompactOnKun(peer)}
                                              </span>
                                              <span className="tabular-nums shrink-0 text-violet-800">
                                                {firstShared
                                                  ? `⊞${firstShared.glyph}`
                                                  : entryDensity
                                                    ? `${entryDensity.densityPct}%`
                                                    : ''}
                                              </span>
                                            </div>
                                            {edgeFilter === 'all' && renderSecondaryMarkers(peer.char, 'component')}
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quiet Legend Strip */}
                <div className="pt-3 border-t border-outline-variant/15 flex flex-wrap items-center justify-between gap-3 text-xs text-outline shrink-0">
                  {renderLegendContent()}
                  <span className="text-[11px] font-mono">
                    {t(
                      '1 nút xuất hiện 1 lần theo quan hệ ưu tiên',
                      'Deduplicated nodes · click edge or card to inspect'
                    )}
                  </span>
                </div>
              </div>
            ) : (
              /* MODE C: 2-TIER COMPONENT DECOMPOSITION TREE */
              <div
                className={`bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 sm:p-5 ${
                  isFullscreen ? 'flex-1 min-h-0 flex flex-col gap-4' : 'space-y-5'
                }`}
              >
                {isFullscreen && (
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-outline">
                      {t('Cây phân rã thành phần', 'Component Decomposition Tree')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFullscreenDrawerOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary hover:text-primary cursor-pointer whitespace-nowrap"
                      title={t('Mở/đóng ngăn kéo chi tiết', 'Toggle inspector drawer')}
                    >
                      {fullscreenDrawerOpen ? (
                        <PanelRightClose className="w-3.5 h-3.5 text-primary" />
                      ) : (
                        <PanelRightOpen className="w-3.5 h-3.5 text-primary" />
                      )}
                      <span>
                        {t(
                          `Chi tiết · ${validPinnedChar ?? mindmap.center.char}`,
                          `Details · ${validPinnedChar ?? mindmap.center.char}`
                        )}
                      </span>
                    </button>
                  </div>
                )}

                <div className={isFullscreen ? 'flex-1 min-h-0 overflow-y-auto pr-1 space-y-5' : 'space-y-5'}>
                  {/* Tree Root Banner + Structural Equation */}
                  <div className="rounded-lg bg-surface-container-low border border-primary/25 p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setPinnedChar(null)}
                        className="w-16 h-16 rounded-lg bg-surface-container-lowest border-2 border-primary flex items-center justify-center font-serif text-4xl font-bold text-primary shrink-0 cursor-pointer"
                      >
                        {mindmap.center.char}
                      </button>
                      <div className="min-w-0 space-y-1">
                        <div className="text-[11px] font-mono text-outline tabular-nums">
                          {mindmap.center.officialJlpt} · {mindmap.center.strokes} {t('nét', 'strokes')}
                          {isVi && mindmap.center.hanViet ? ` · ${mindmap.center.hanViet}` : ''}
                          {centerDensity ? ` · ${centerDensity.densityPct}%` : ''}
                        </div>
                        <div className="text-base font-bold text-on-surface leading-snug">
                          {isVi ? mindmap.center.meaningVi : mindmap.center.meaningEn}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          {isVi
                            ? mindmap.center.structuralNoteVi || mindmap.center.mnemonicVi
                            : mindmap.center.structuralNoteEn || mindmap.center.mnemonicEn}
                        </div>
                      </div>
                    </div>

                    {/* Clean Structural Formula */}
                    <div className="px-3.5 py-2.5 rounded-md bg-surface-container-lowest border border-on-surface/10 flex flex-wrap items-center gap-2 shrink-0">
                      <span className="font-serif text-xl font-bold text-primary">
                        {mindmap.center.char}
                      </span>
                      <span className="text-xs font-mono text-outline">=</span>
                      {mindmap.centerComponents.map((comp, idx) => (
                        <React.Fragment key={`${comp.normalizedKey}-${idx}`}>
                          <div className="text-center px-1.5">
                            <div className="font-serif text-xl font-bold text-on-surface leading-none">
                              {comp.glyph}
                            </div>
                            <div className="text-[10px] font-mono text-outline mt-0.5">
                              {comp.role === 'radical'
                                ? t('Bộ', 'Rad')
                                : comp.role === 'phonetic'
                                  ? t('Âm', 'Phon')
                                  : comp.role === 'frame'
                                    ? t('Khung', 'Frame')
                                    : t('Ý', 'Sem')}
                            </div>
                          </div>
                          {idx < mindmap.centerComponents.length - 1 && (
                            <span className="text-xs font-mono text-outline">+</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  {/* Tier 1 Component Branches -> Tier 2 Sibling Kanji */}
                  <div
                    className={`grid grid-cols-1 gap-4 ${
                      mindmap.decompositionTree.length > 1 ? 'md:grid-cols-2' : ''
                    }`}
                  >
                    {mindmap.decompositionTree.map((branch, idx) => {
                      const comp = branch.component;
                      const compKey = `${comp.normalizedKey}-${idx}`;
                      const isExpanded = Boolean(expandedDecompKeys[compKey]);
                      const visiblePeers = isExpanded ? branch.peers : branch.peers.slice(0, 12);

                      return (
                        <div
                          key={compKey}
                          style={{ animationDelay: `${Math.min(180, idx * 45)}ms` }}
                          className="rounded-lg border border-on-surface/10 bg-surface-container-low/45 p-4 space-y-3 kanji-panel-fade-slide"
                        >
                          {/* Tier 1 Header */}
                          <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-outline-variant/15">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-12 rounded-md bg-surface-container-lowest border border-violet-700/30 flex items-center justify-center font-serif text-2xl font-bold text-violet-800 shrink-0">
                                {comp.glyph}
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] font-mono uppercase tracking-wider text-violet-800 font-semibold">
                                  {componentRoleLabel(comp.role)}
                                </div>
                                <div className="text-sm font-bold text-on-surface truncate">
                                  {isVi ? comp.meaningVi : comp.meaningEn}
                                </div>
                              </div>
                            </div>
                            <span className="text-[11px] font-mono text-outline tabular-nums shrink-0">
                              {branch.peers.length} {t('chữ chung', 'peers')}
                            </span>
                          </div>

                          {/* Tier 2 Sibling Kanji */}
                          {branch.peers.length === 0 ? (
                            <p className="text-xs text-outline py-2">
                              {t(
                                'Chưa có chữ cùng thành phần này trong phạm vi đang chọn.',
                                'No sibling Kanji sharing this component in current scope.'
                              )}
                            </p>
                          ) : (
                            <>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {visiblePeers.map((peer) => {
                                  const detail = mindmap.relationsByChar[peer.char];
                                  const wingKind = detail?.primaryKind ?? 'component';
                                  const srsMeta = getKanjiSrsStatus(peer.char, kanjiSrsIndex);
                                  const writing = writingMasteryMap.get(peer.char);
                                  const vis = resolveNodeVisualStyle(
                                    peer.char,
                                    peer,
                                    wingKind,
                                    srsMeta,
                                    writing
                                  );
                                  const pinned = validPinnedChar === peer.char;
                                  const hovered = hoveredChar === peer.char;
                                  const dimmed = focusChar !== null && !pinned && !hovered;
                                  const bStatus = blindMap[peer.char];
                                  const isBlindHidden = blindMode !== 'off' && !bStatus;
                                  const isHideMeaningUnrevealed =
                                    blindMode === 'hide-meaning' && isBlindHidden;
                                  const isHideCharUnrevealed =
                                    blindMode === 'hide-char' && isBlindHidden;
                                  const shortMeaning = isVi
                                    ? peer.shortMeaningVi
                                    : peer.shortMeaningEn;
                                  const entryDensity = computeKanjiJlptUsageDensity(peer, catalog);

                                  return (
                                    <button
                                      key={`${compKey}-${peer.char}`}
                                      type="button"
                                      title={
                                        isHideMeaningUnrevealed
                                          ? t('Bấm để lật nghĩa & âm đọc', 'Click to reveal meaning & reading')
                                          : isHideCharUnrevealed
                                            ? shortMeaning
                                            : `${peer.char} — ${isVi ? peer.meaningVi : peer.meaningEn} (${peer.officialJlpt})`
                                      }
                                      onMouseEnter={() => setHoveredChar(peer.char)}
                                      onFocus={() => setHoveredChar(peer.char)}
                                      onMouseLeave={() =>
                                        setHoveredChar((prev) => (prev === peer.char ? null : prev))
                                      }
                                      onClick={() => {
                                        if (isBlindHidden) {
                                          revealBlindNode(peer.char);
                                          setPinnedChar(peer.char);
                                        } else {
                                          setPinnedChar((prev) =>
                                            prev === peer.char ? null : peer.char
                                          );
                                        }
                                      }}
                                      onDoubleClick={() => {
                                        if (!isBlindHidden) navigateCenter(peer.char);
                                      }}
                                      className="min-h-[60px] rounded-md text-left transition-all cursor-pointer bg-surface-container-lowest overflow-hidden"
                                    >
                                      <div
                                        className={`h-full w-full p-2 rounded-md border transition-colors ${
                                          pinned
                                            ? vis.cardPinned
                                            : hovered
                                              ? vis.cardHovered
                                              : isBlindHidden
                                                ? 'bg-surface-container-lowest border-dashed border-primary/45 hover:border-primary'
                                                : vis.cardIdle
                                        }`}
                                      >
                                        <div
                                          className={`h-full flex flex-col justify-between transition-opacity duration-150 ${
                                            dimmed ? 'opacity-35' : 'opacity-100'
                                          }`}
                                        >
                                          {isHideMeaningUnrevealed ? (
                                            <>
                                              <div className="flex items-center justify-between gap-1">
                                                <span className="font-serif text-xl font-bold leading-none text-on-surface">
                                                  {peer.char}
                                                </span>
                                                <span
                                                  className={`w-2 h-2 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                  aria-hidden="true"
                                                />
                                              </div>
                                              <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-outline">
                                                <span>•••</span>
                                                <span className="text-primary font-semibold">?</span>
                                              </div>
                                            </>
                                          ) : (
                                            <>
                                              <div className="flex items-center justify-between gap-1">
                                                <span
                                                  className={`font-serif text-lg font-bold leading-none ${
                                                    isHideCharUnrevealed ? 'text-primary' : 'text-on-surface'
                                                  }`}
                                                >
                                                  {isHideCharUnrevealed ? '?' : peer.char}
                                                </span>
                                                <div className="flex items-center gap-1 min-w-0">
                                                  <span
                                                    className={`text-[10px] font-mono tabular-nums truncate ${
                                                      blindMode !== 'off' && bStatus === 'known'
                                                        ? 'text-tertiary font-semibold'
                                                        : blindMode !== 'off' && bStatus === 'forgot'
                                                          ? 'text-red-700 font-semibold'
                                                          : blindMode !== 'off' && bStatus === 'revealed'
                                                            ? 'text-secondary font-semibold'
                                                            : isHideCharUnrevealed
                                                              ? 'text-primary font-semibold'
                                                              : vis.badgeClass
                                                    }`}
                                                  >
                                                    {blindMode !== 'off'
                                                      ? bStatus === 'known'
                                                        ? t('✓ Nhớ', '✓ Known')
                                                        : bStatus === 'forgot'
                                                          ? t('↻ Quên', '↻ Forgot')
                                                          : bStatus === 'revealed'
                                                            ? t('Chấm', 'Grade')
                                                            : t('Lật ?', 'Flip ?')
                                                      : vis.badgeText}
                                                  </span>
                                                  <span
                                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${srsStatusDotClass(srsMeta.status)}`}
                                                    aria-hidden="true"
                                                  />
                                                </div>
                                              </div>
                                              <div className="text-[11px] font-medium text-on-surface-variant mt-1 truncate">
                                                {isVi && peer.hanViet
                                                  ? `${peer.hanViet} · ${shortMeaning}`
                                                  : shortMeaning}
                                              </div>
                                              <div className="mt-1 pt-1 border-t border-outline-variant/15 flex items-center justify-between gap-1 text-[9px] font-mono text-outline">
                                                <span className="truncate text-on-surface-variant">
                                                  {formatCompactOnKun(peer)}
                                                </span>
                                                {entryDensity && (
                                                  <span className="tabular-nums shrink-0">
                                                    {entryDensity.densityPct}%
                                                  </span>
                                                )}
                                              </div>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>

                              {branch.peers.length > 12 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedDecompKeys((prev) => ({
                                      ...prev,
                                      [compKey]: !prev[compKey],
                                    }))
                                  }
                                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                                >
                                  {isExpanded
                                    ? t('Thu gọn', 'Show fewer')
                                    : t(
                                        `+ Xem đủ ${branch.peers.length} chữ`,
                                        `+ View all ${branch.peers.length}`
                                      )}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Quiet Legend Strip */}
                <div className="pt-2 border-t border-outline-variant/15 flex flex-wrap items-center justify-between gap-3 text-xs text-outline shrink-0">
                  {renderLegendContent()}
                  <span className="text-[11px] font-mono">
                    {t(
                      'Bấm để soi & đối chiếu · Bấm đúp để xoay tâm mới',
                      'Click to inspect · Double-click to set as new center'
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT STICKY INSPECTOR PANEL (normal) OR FLOATING WASHI GLASS DRAWER (fullscreen, collapsed by default) */}
          {(!isFullscreen || fullscreenDrawerOpen) && (
            <aside
              className={
                isFullscreen
                  ? 'absolute top-2.5 right-2.5 bottom-2.5 w-[360px] xl:w-[400px] max-w-[calc(100%-20px)] z-50 rounded-xl bg-surface-container-lowest/94 backdrop-blur-md border border-on-surface/15 shadow-2xl overflow-y-auto p-4 sm:p-5 space-y-4 kanji-panel-fade-slide'
                  : 'lg:col-span-4 lg:sticky lg:top-4 min-w-0'
              }
            >
              <div
                className={
                  isFullscreen
                    ? 'space-y-4'
                    : 'bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 sm:p-5 space-y-4'
                }
              >
                {pinnedDetail ? (
                  /* CASE B: SIDE-BY-SIDE PINNED COMPARISON */
                  <>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/15">
                      <div className="text-xs font-mono uppercase tracking-wider text-primary font-semibold">
                        {t('Đối chiếu kết nối', 'Side-by-Side Compare')}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPinnedChar(null)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-outline hover:text-primary cursor-pointer whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t('Về tổng quan', 'Overview')}</span>
                        </button>
                        {isFullscreen && (
                          <button
                            type="button"
                            onClick={() => setFullscreenDrawerOpen(false)}
                            className="p-1 rounded-sm text-outline hover:text-primary cursor-pointer"
                            title={t('Thu gọn ngăn kéo (Esc)', 'Collapse drawer (Esc)')}
                          >
                            <PanelRightClose className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Two-column Mini Cards: Center vs Pinned */}
                    {(() => {
                      const cMeta = formatSrsSummary(mindmap.center.char);
                      const pEntry = pinnedDetail.entry;
                      const pMeta = pEntry ? formatSrsSummary(pEntry.char) : null;
                      const pDensity = computeKanjiJlptUsageDensity(pEntry, catalog);

                      return (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-3 rounded-md bg-surface-container-low border border-primary/25 space-y-1">
                            <div className="text-[10px] font-mono uppercase text-primary">
                              {t('Tâm hiện tại', 'Center')}
                            </div>
                            <div className="flex items-baseline justify-between gap-1">
                              <span className="font-serif text-3xl font-bold text-primary leading-none">
                                {mindmap.center.char}
                              </span>
                              <span className="text-[11px] font-mono text-outline tabular-nums">
                                {mindmap.center.officialJlpt} · {mindmap.center.strokes}n
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-on-surface truncate">
                              {isVi ? mindmap.center.shortMeaningVi : mindmap.center.shortMeaningEn}
                              {isVi && mindmap.center.hanViet ? ` · ${mindmap.center.hanViet}` : ''}
                            </div>
                            <div className="text-[11px] text-outline truncate">
                              {formatCompactOnKun(mindmap.center)}
                            </div>
                            <div className="text-[10px] font-mono text-outline tabular-nums pt-0.5 truncate">
                              {cMeta.srsText}
                              {centerDensity ? ` · ${centerDensity.densityPct}%` : ''}
                            </div>
                          </div>

                          <div className="p-3 rounded-md bg-surface-container-low border border-secondary/30 space-y-1">
                            <div className="text-[10px] font-mono uppercase text-secondary">
                              {t('Đang soi', 'Pinned')}
                            </div>
                            <div className="flex items-baseline justify-between gap-1">
                              <span className="font-serif text-3xl font-bold text-on-surface leading-none">
                                {pinnedDetail.char}
                              </span>
                              <span className="text-[11px] font-mono text-outline tabular-nums">
                                {pEntry ? `${pEntry.officialJlpt} · ${pEntry.strokes}n` : t('Đối chiếu', 'Ref')}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-on-surface truncate">
                              {pEntry
                                ? `${isVi ? pEntry.shortMeaningVi : pEntry.shortMeaningEn}${isVi && pEntry.hanViet ? ` · ${pEntry.hanViet}` : ''}`
                                : t('Chữ đối chiếu', 'Reference Kanji')}
                            </div>
                            <div className="text-[11px] text-outline truncate">
                              {formatCompactOnKun(pEntry)}
                            </div>
                            <div className="text-[10px] font-mono text-outline tabular-nums pt-0.5 truncate">
                              {pMeta
                                ? `${pMeta.srsText}${pDensity ? ` · ${pDensity.densityPct}%` : ''}`
                                : t('Ngoài phạm vi lọc', 'Outside filter')}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Blind Recall Self-Grade Controls inside Sticky Inspector */}
                    {blindMode !== 'off' && pinnedDetail.entry && (() => {
                      const pBlindStatus = blindMap[pinnedDetail.char];
                      return (
                        <div className="p-3 rounded-md bg-primary-fixed/20 border border-primary/30 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-primary">
                              {t('Tự chấm ôn tập (SM-2)', 'Self-Grade Recall (SM-2)')}
                            </span>
                            {pBlindStatus === 'known' ? (
                              <span className="font-mono text-tertiary font-semibold">
                                {t('✓ Đã chấm: Nhớ', '✓ Marked Known')}
                              </span>
                            ) : pBlindStatus === 'forgot' ? (
                              <span className="font-mono text-red-700 font-semibold">
                                {t('↻ Đã chấm: Quên', '↻ Marked Forgot')}
                              </span>
                            ) : (
                              <span className="font-mono text-outline">
                                {t('Chờ tự chấm', 'Pending')}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => pinnedDetail.entry && gradeBlindNode(pinnedDetail.entry, 'good')}
                              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                                pBlindStatus === 'known'
                                  ? 'bg-tertiary text-on-primary border-tertiary'
                                  : 'bg-surface-container-lowest border-tertiary/45 text-tertiary hover:bg-tertiary-fixed/25'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{t('Nhớ rõ', 'Known')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => pinnedDetail.entry && gradeBlindNode(pinnedDetail.entry, 'again')}
                              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                                pBlindStatus === 'forgot'
                                  ? 'bg-red-700 text-white border-red-700'
                                  : 'bg-surface-container-lowest border-red-600/45 text-red-700 hover:bg-red-500/10'
                              }`}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{t('Quên', 'Forgot')}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Primary Action Row for Pinned Node */}
                    <div className="flex flex-wrap items-center gap-2">
                      {pinnedDetail.entry && (
                        <button
                          type="button"
                          onClick={() => navigateCenter(pinnedDetail.char)}
                          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          <span>
                            {t(`Đặt 「${pinnedDetail.char}」 làm tâm mới`, `Make 「${pinnedDetail.char}」 Center`)}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          speakJapanese(
                            pinnedDetail.compounds[0]?.word ??
                              pinnedDetail.entry?.compounds[0]?.word ??
                              pinnedDetail.char
                          )
                        }
                        className="min-h-[44px] px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/10 text-secondary hover:text-primary cursor-pointer"
                        title={t('Nghe phát âm', 'Play audio')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      {pinnedDetail.entry && (() => {
                        const pSrs = getKanjiSrsStatus(pinnedDetail.char, kanjiSrsIndex).status;
                        return (
                          <button
                            type="button"
                            disabled={pSrs !== 'unqueued'}
                            onClick={() => pinnedDetail.entry && queueKanjiEntry(pinnedDetail.entry)}
                            className={`min-h-[44px] px-3 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap disabled:cursor-default ${
                              pSrs === 'mastered'
                                ? 'bg-tertiary-fixed/40 text-tertiary'
                                : pSrs !== 'unqueued'
                                  ? 'bg-secondary-fixed/40 text-secondary'
                                  : 'bg-surface-container-low border border-primary/30 text-primary hover:bg-primary-fixed/20'
                            }`}
                          >
                            {pSrs === 'mastered'
                              ? t('✓ Thuộc', '✓ Mastered')
                              : pSrs !== 'unqueued'
                                ? t('● Trong SRS', '● In SRS')
                                : t('+ SRS', '+ SRS')}
                          </button>
                        );
                      })()}
                    </div>

                    {/* Connection Reasons Breakdown */}
                    <div className="space-y-3 pt-2 border-t border-outline-variant/15">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                        {t('Lý do kết nối', 'Why Connected')} ·{' '}
                        {pinnedDetail.kinds.map(relationShortLabel).join(' · ')}
                      </div>

                      {pinnedDetail.kinds.includes('confusable') && (
                        <div className="p-3 rounded-md bg-amber-500/10 border border-amber-600/30 space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{t('Điểm dễ nhầm hình tự', 'Visual Lookalike Cue')}</span>
                          </div>
                          <p className="text-xs text-on-surface-variant leading-relaxed">
                            {(isVi
                              ? pinnedDetail.confusableTipsVi[0]
                              : pinnedDetail.confusableTipsEn[0]) ||
                              t(
                                `So sánh kỹ từng nét khác nhau giữa 「${mindmap.center.char}」 và 「${pinnedDetail.char}」.`,
                                `Compare stroke differences carefully between 「${mindmap.center.char}」 and 「${pinnedDetail.char}」.`
                              )}
                          </p>
                        </div>
                      )}

                      {pinnedDetail.kinds.includes('antonym') && (
                        <div className="p-2.5 rounded-md bg-teal-500/8 border border-teal-700/30 text-xs text-on-surface-variant space-y-1">
                          <div className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
                            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                            <span>{t('Cặp đối nghĩa trực tiếp', 'Direct Antonym Pair')}</span>
                          </div>
                          <p className="leading-relaxed">
                            {(isVi
                              ? pinnedDetail.antonymNotesVi[0]
                              : pinnedDetail.antonymNotesEn[0]) ||
                              `${mindmap.center.char} ↔ ${pinnedDetail.char}`}
                          </p>
                        </div>
                      )}

                      {pinnedDetail.kinds.includes('component') && pinnedDetail.sharedComponents.length > 0 && (
                        <div className="p-2.5 rounded-md bg-violet-500/8 border border-violet-700/25 text-xs text-on-surface-variant space-y-1">
                          <div className="font-semibold text-violet-800">
                            {t('Thành phần cấu tạo chung:', 'Shared Structural Components:')}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {pinnedDetail.sharedComponents.map((sc, scIdx) => (
                              <span key={`${sc.normalizedKey}-${scIdx}`} className="inline-flex items-center gap-1">
                                <span className="font-serif text-sm font-bold text-on-surface">
                                  {sc.glyph}
                                </span>
                                <span>({isVi ? sc.meaningVi : sc.meaningEn})</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {pinnedDetail.kinds.includes('phonetic') && (
                        <div className="p-2.5 rounded-md bg-surface-container-low border border-secondary/25 text-xs text-on-surface-variant">
                          <span className="font-semibold text-secondary">
                            {t('Chung thanh phù:', 'Shared Phonetic:')}{' '}
                          </span>
                          {mindmap.center.phoneticFamily
                            ? `${mindmap.center.phoneticFamily.primitive} → ${mindmap.center.phoneticFamily.onyomi}`
                            : mindmap.center.onyomi.split('・')[0]}{' '}
                          ({mindmap.center.char}: {mindmap.center.onyomi.split('・')[0]} · {pinnedDetail.char}:{' '}
                          {pinnedDetail.entry?.onyomi.split('・')[0] ?? '—'})
                        </div>
                      )}

                      {pinnedDetail.kinds.includes('radical') && (
                        <div className="p-2.5 rounded-md bg-surface-container-low border border-primary/20 text-xs text-on-surface-variant">
                          <span className="font-semibold text-primary">
                            {t('Chung bộ thủ:', 'Shared Radical:')}{' '}
                          </span>
                          {mindmap.center.radicalNormalized} ({mindmap.center.radical})
                        </div>
                      )}

                      {pinnedDetail.compounds.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-xs font-semibold text-tertiary">
                            {t(
                              `Từ ghép chứa 「${mindmap.center.char}」 & 「${pinnedDetail.char}」 (${pinnedDetail.compounds.length})`,
                              `Shared Compounds with 「${mindmap.center.char}」 & 「${pinnedDetail.char}」 (${pinnedDetail.compounds.length})`
                            )}
                          </div>
                          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                            {pinnedDetail.compounds.map((comp, cIdx) => {
                              const queued = isWordInSrs(comp.word);
                              const rubySegs = buildCompoundRubySegments(
                                comp.word,
                                comp.reading,
                                showFurigana
                              );
                              const compDensity = computeCompoundJlptUsageDensity(
                                comp.word,
                                mindmap.center,
                                pinnedDetail.entry,
                                catalog,
                                cIdx
                              );
                              return (
                                <div
                                  key={`${pinnedDetail.char}:${comp.word}:${cIdx}`}
                                  className="relative overflow-hidden flex items-center justify-between gap-2 px-2.5 py-2 rounded-sm bg-surface-container-low border border-outline-variant/15"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-baseline gap-2">
                                      <span className="font-serif text-sm font-bold text-on-surface">
                                        <RubyText segments={rubySegs} disableSmart />
                                      </span>
                                      {!showFurigana && (
                                        <span className="text-[11px] text-outline">{comp.reading}</span>
                                      )}
                                      {showRomaji && comp.romaji && (
                                        <span className="text-[11px] font-mono text-outline">
                                          {comp.romaji}
                                        </span>
                                      )}
                                      <span
                                        className={`text-[10px] font-mono tabular-nums ${densityTierStyles(compDensity.tier).text}`}
                                      >
                                        {compDensity.jlpt} · {compDensity.densityPct}%
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-on-surface-variant">
                                      {isVi ? comp.meaningVi : comp.meaningEn}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => speakJapanese(comp.word)}
                                      className="p-1.5 rounded-sm bg-surface-container-lowest text-secondary hover:text-primary cursor-pointer"
                                      title={t('Nghe từ ghép', 'Play audio')}
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={queued}
                                      onClick={() =>
                                        queueCompoundWord(
                                          comp.word,
                                          comp.reading,
                                          isVi ? comp.meaningVi : comp.meaningEn,
                                          pinnedDetail.entry?.lesson ?? mindmap.center.lesson,
                                          pinnedDetail.entry?.officialJlpt ?? mindmap.center.officialJlpt
                                        )
                                      }
                                      className="px-2 py-1 rounded-sm text-[11px] font-semibold bg-primary text-on-primary disabled:opacity-45 cursor-pointer whitespace-nowrap"
                                    >
                                      {queued ? t('✓ SRS', '✓ SRS') : t('+ SRS', '+ SRS')}
                                    </button>
                                  </div>
                                  <span
                                    className={`absolute left-0 bottom-0 h-[1.5px] ${densityTierStyles(compDensity.tier).bar}`}
                                    style={{ width: `${compDensity.densityPct}%` }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  /* CASE A: CENTER KANJI DEEP OVERVIEW */
                  <>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/15">
                      <div className="text-xs font-mono uppercase tracking-wider text-outline font-semibold">
                        {t('Tổng quan chữ tâm', 'Center Inspector')}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-outline tabular-nums">
                          {mindmap.center.officialJlpt}
                          {mindmap.center.lesson >= 1
                            ? ` · L${String(mindmap.center.lesson).padStart(2, '0')}`
                            : mindmap.center.sourceTier === 'joyo_extended'
                              ? ` · ${mindmap.center.grade ? (mindmap.center.grade === 8 ? t('THCS', 'Gr S') : t(`Lớp ${mindmap.center.grade}`, `Gr ${mindmap.center.grade}`)) : 'Jōyō'}`
                              : ''}
                          {mindmap.center.frequency ? ` · #${mindmap.center.frequency}` : ''}
                        </span>
                        {isFullscreen && (
                          <button
                            type="button"
                            onClick={() => setFullscreenDrawerOpen(false)}
                            className="p-1 rounded-sm text-outline hover:text-primary cursor-pointer"
                            title={t('Thu gọn ngăn kéo (Esc)', 'Collapse drawer (Esc)')}
                          >
                            <PanelRightClose className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Center Header Identity */}
                    <div className="flex items-start gap-3.5">
                      <div className="w-16 h-16 rounded-lg bg-primary-fixed/30 border border-primary/25 flex items-center justify-center font-serif text-4xl font-bold text-primary shrink-0">
                        {mindmap.center.char}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-base font-bold text-on-surface leading-snug">
                          {isVi ? mindmap.center.meaningVi : mindmap.center.meaningEn}
                        </div>
                        <div className="text-[11px] font-mono text-outline tabular-nums">
                          {isVi && mindmap.center.hanViet ? `${mindmap.center.hanViet} · ` : ''}
                          {mindmap.center.strokes} {t('nét', 'strokes')} · {t('Bộ', 'Rad')}{' '}
                          {mindmap.center.radicalNormalized}
                          {centerDensity
                            ? ` · ${t('Mật độ', 'Density')} ${centerDensity.densityPct}%`
                            : ''}
                        </div>
                        <div className="text-xs text-on-surface-variant">
                          <span className="text-secondary font-medium">On:</span> {mindmap.center.onyomi || '—'} ·{' '}
                          <span className="text-tertiary font-medium">Kun:</span> {mindmap.center.kunyomi || '—'}
                        </div>
                      </div>
                    </div>

                    {/* Dual Progress Metrics (No pills) */}
                    {(() => {
                      const { srsText, writeText } = formatSrsSummary(mindmap.center.char);
                      return (
                        <div className="px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs font-mono text-on-surface-variant flex flex-wrap items-center justify-between gap-2 tabular-nums">
                          <span>{srsText}</span>
                          <span>{writeText}</span>
                        </div>
                      );
                    })()}

                    {/* Audio + SRS */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          speakJapanese(mindmap.center.compounds[0]?.word ?? mindmap.center.char)
                        }
                        className="min-h-[44px] px-3 py-2 rounded-md bg-surface-container-low border border-on-surface/10 text-secondary hover:text-primary inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>{t('Nghe', 'Speak')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={centerSrs.status !== 'unqueued'}
                        onClick={() => queueKanjiEntry(mindmap.center)}
                        className={`flex-1 min-h-[44px] px-3 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap disabled:cursor-default ${
                          centerSrs.status === 'mastered'
                            ? 'bg-tertiary-fixed/40 text-tertiary'
                            : centerSrs.status !== 'unqueued'
                              ? 'bg-secondary-fixed/40 text-secondary'
                              : 'bg-primary text-on-primary'
                        }`}
                      >
                        {centerSrs.status === 'mastered'
                          ? t('✓ Đã thuộc SRS', '✓ Mastered')
                          : centerSrs.status !== 'unqueued'
                            ? t('● Đang ôn SRS', '● In SRS')
                            : t('+ Nạp vào SRS', '+ Add to SRS')}
                      </button>
                    </div>

                    {/* Quick Mnemonic */}
                    {(isVi ? mindmap.center.mnemonicVi : mindmap.center.mnemonicEn) && (
                      <p className="text-xs text-on-surface-variant leading-relaxed pt-1 border-t border-outline-variant/15">
                        {isVi ? mindmap.center.mnemonicVi : mindmap.center.mnemonicEn}
                      </p>
                    )}

                    {/* Quick Pin for Confusable Twins */}
                    {mindmap.confusablePeers.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-outline-variant/15">
                        <div className="text-xs font-semibold text-amber-800 inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>{t('Bấm để soi cặp dễ nhầm:', 'Click to compare lookalikes:')}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {mindmap.confusablePeers.map((cp) => {
                            const isCpHiddenMeaning =
                              blindMode === 'hide-meaning' && !blindMap[cp.char];
                            return (
                              <button
                                key={cp.char}
                                type="button"
                                onClick={() => {
                                  if (blindMode !== 'off' && !blindMap[cp.char]) {
                                    revealBlindNode(cp.char);
                                  }
                                  setPinnedChar(cp.char);
                                }}
                                className="min-h-[44px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-surface-container-low border border-amber-600/30 hover:border-amber-700 text-xs cursor-pointer"
                              >
                                <span className="font-serif text-base font-bold text-on-surface">
                                  {cp.char}
                                </span>
                                <span className="text-on-surface-variant">
                                  {isCpHiddenMeaning
                                    ? '•••'
                                    : isVi
                                      ? cp.shortMeaningVi
                                      : cp.shortMeaningEn}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Top Compound Vocabulary Bridges */}
                    <div className="space-y-2 pt-2 border-t border-outline-variant/15">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-tertiary">
                          {t('Từ ghép cầu nối tiêu biểu', 'Top Compound Bridges')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onJumpToTab('lexicon')}
                          className="text-[11px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {t('Mở kho từ ghép →', 'All Compounds →')}
                        </button>
                      </div>

                      {mindmap.compoundBridges.length === 0 ? (
                        <p className="text-xs text-outline">
                          {t('Chưa có từ ghép liên kết chéo trong phạm vi đang chọn.', 'No cross-character compound bridges in active scope.')}
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {mindmap.compoundBridges.slice(0, 4).map((bridge, bIdx) => {
                            const comp = bridge.compounds[0];
                            if (!comp) return null;
                            const queued = isWordInSrs(comp.word);
                            const rubySegs = buildCompoundRubySegments(
                              comp.word,
                              comp.reading,
                              showFurigana
                            );
                            const compDensity = computeCompoundJlptUsageDensity(
                              comp.word,
                              mindmap.center,
                              bridge.partner,
                              catalog,
                              bIdx
                            );
                            return (
                              <div
                                key={`${bridge.partner.char}:${comp.word}:${bIdx}`}
                                className="relative overflow-hidden flex items-center justify-between gap-2 px-2.5 py-2 rounded-sm bg-surface-container-low border border-outline-variant/15"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (blindMode !== 'off' && !blindMap[bridge.partner.char]) {
                                      revealBlindNode(bridge.partner.char);
                                    }
                                    setPinnedChar(bridge.partner.char);
                                  }}
                                  className="min-w-0 flex-1 text-left cursor-pointer group"
                                >
                                  <div className="flex flex-wrap items-baseline gap-2">
                                    <span className="font-serif text-sm font-bold text-on-surface group-hover:text-primary">
                                      <RubyText segments={rubySegs} disableSmart />
                                    </span>
                                    {!showFurigana && (
                                      <span className="text-[11px] text-outline">{comp.reading}</span>
                                    )}
                                    {showRomaji && comp.romaji && (
                                      <span className="text-[11px] font-mono text-outline">
                                        {comp.romaji}
                                      </span>
                                    )}
                                    <span
                                      className={`text-[10px] font-mono tabular-nums ${densityTierStyles(compDensity.tier).text}`}
                                    >
                                      {compDensity.jlpt} · {compDensity.densityPct}%
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-on-surface-variant truncate">
                                    {isVi ? comp.meaningVi : comp.meaningEn}
                                  </div>
                                </button>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => speakJapanese(comp.word)}
                                    className="p-1.5 rounded-sm bg-surface-container-lowest text-secondary hover:text-primary cursor-pointer"
                                    title={t('Nghe từ ghép', 'Play audio')}
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={queued}
                                    onClick={() =>
                                      queueCompoundWord(
                                        comp.word,
                                        comp.reading,
                                        isVi ? comp.meaningVi : comp.meaningEn,
                                        bridge.partner.lesson,
                                        bridge.partner.officialJlpt
                                      )
                                    }
                                    className="px-2 py-1 rounded-sm text-[11px] font-semibold bg-primary text-on-primary disabled:opacity-45 cursor-pointer whitespace-nowrap"
                                  >
                                    {queued ? t('✓ SRS', '✓ SRS') : t('+ SRS', '+ SRS')}
                                  </button>
                                </div>
                                <span
                                  className={`absolute left-0 bottom-0 h-[1.5px] ${densityTierStyles(compDensity.tier).bar}`}
                                  style={{ width: `${compDensity.densityPct}%` }}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </aside>
          )}
        </div>
      ) : (
        /* MODE 4: 70/30 TỪ ĐIỂN BỘ THỦ & CẤU TRÚC HEN-TSUKURI (偏旁) */
        <div
          className={`grid grid-cols-1 lg:grid-cols-12 gap-5 items-start kanji-panel-fade-slide ${
            isFullscreen ? 'flex-1 min-h-0 overflow-y-auto pr-1' : ''
          }`}
        >
          {/* LEFT 70% WORKSPACE (lg:col-span-8): Hen-tsukuri Position Strip + 214 Kangxi Grid */}
          <div className="lg:col-span-8 min-w-0 space-y-4">
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-on-surface">
                    {t(
                      'Từ điển 214 Bộ thủ Kangxi & Cấu trúc Hen-tsukuri (偏旁)',
                      '214 Kangxi Radicals & Hen-tsukuri Structure (偏旁)'
                    )}
                  </h3>
                  <p className="text-xs font-mono text-outline tabular-nums mt-0.5">
                    {t(
                      `${filteredRadicalCards.length} bộ đang hiển thị · ${radicalsPool.length} chữ Kanji trong phạm vi`,
                      `${filteredRadicalCards.length} radicals shown · ${radicalsPool.length} Kanji in scope`
                    )}
                  </p>
                </div>
                {radicalPosFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setRadicalPosFilter('all')}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {t('Hiện mọi vị trí', 'All positions')}
                  </button>
                )}
              </div>

              {/* 7+1 Hen-tsukuri Structural Position Tabs with SVG Diagrams */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setRadicalPosFilter('all')}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    radicalPosFilter === 'all'
                      ? 'bg-primary-fixed/35 border-primary/45 text-primary'
                      : 'bg-surface-container-low border-on-surface/10 text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <HenTsukuriDiagram position="all" active={radicalPosFilter === 'all'} />
                  <span>{t('Tất cả', 'All')}</span>
                  <span className="text-[11px] font-mono text-outline">
                    ({radicalPositionCounts.all})
                  </span>
                </button>
                {HEN_TSUKURI_META.map((cat) => {
                  const isActive = radicalPosFilter === cat.id;
                  const count = radicalPositionCounts[cat.id] ?? 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setRadicalPosFilter(cat.id)}
                      title={isVi ? cat.descVi : cat.descEn}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                        isActive
                          ? 'bg-primary-fixed/35 border-primary/45 text-primary'
                          : 'bg-surface-container-low border-on-surface/10 text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <HenTsukuriDiagram position={cat.id} active={isActive} />
                      <span className="font-serif">{cat.kanji}</span>
                      <span>
                        {cat.id === 'independent' ? t('Độc thể', 'Solo') : cat.romaji}
                      </span>
                      <span className="text-[11px] font-mono text-outline">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Hen-tsukuri Structural Rule Note */}
              {radicalPosFilter !== 'all' && (() => {
                const posMeta = HEN_TSUKURI_META.find((m) => m.id === radicalPosFilter);
                if (!posMeta) return null;
                return (
                  <div className="px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant/20 text-xs text-on-surface-variant flex items-center gap-2.5">
                    <HenTsukuriDiagram position={posMeta.id} size="md" active />
                    <div className="min-w-0">
                      <span className="font-semibold text-primary">
                        {isVi ? posMeta.labelVi : posMeta.labelEn}:{' '}
                      </span>
                      <span>{isVi ? posMeta.descVi : posMeta.descEn}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {filteredRadicalCards.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-on-surface">
                  {t(
                    'Không tìm thấy bộ thủ khớp bộ lọc hiện tại.',
                    'No radicals match the current filters.'
                  )}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRadicalSearchQuery('');
                      setRadicalPosFilter('all');
                      setRadicalStrokeFilter('all');
                    }}
                    className="px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                  >
                    {t('Đặt lại bộ lọc bộ thủ', 'Reset radical filters')}
                  </button>
                  {!showFullKangxi && (
                    <button
                      type="button"
                      onClick={() => setShowFullKangxi(true)}
                      className="px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer"
                    >
                      {t('Mở đủ 214 bộ Kangxi', 'Show all 214 Kangxi')}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredRadicalCards.map((row) => {
                  const { meta, items, masteredCount } = row;
                  const isSelected = activeRadicalRow?.meta.key === meta.key;
                  const pct = items.length > 0 ? Math.round((masteredCount / items.length) * 100) : 0;
                  const primaryPosMeta = HEN_TSUKURI_META.find((m) => m.id === meta.primaryPosition);

                  return (
                    <button
                      key={`rad-card-${meta.number}-${meta.key}`}
                      type="button"
                      onClick={() => setSelectedRadicalKey(meta.key)}
                      className={`min-h-[44px] text-left rounded-lg border p-3.5 space-y-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-primary-fixed/20 border-primary ring-1 ring-primary/30'
                          : 'bg-surface-container-lowest border-on-surface/10 hover:border-primary/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="font-serif text-3xl font-bold text-primary leading-none shrink-0">
                            {meta.key}
                          </span>
                          {meta.variants.length > 1 && (
                            <span className="font-serif text-sm text-on-surface-variant truncate">
                              {meta.variants.filter((v) => v !== meta.key).join(' · ')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 text-on-surface-variant">
                          <HenTsukuriDiagram position={meta.primaryPosition} active={isSelected} />
                          <span className="text-[11px] font-mono text-outline tabular-nums">
                            #{meta.number} · {meta.strokes}
                            {t('n', 's')}
                          </span>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="text-sm font-bold text-on-surface truncate">
                          {isVi ? `${meta.hanViet} · ${meta.meaningVi}` : meta.meaningEn}
                        </div>
                        <div className="text-[11px] font-mono text-outline truncate mt-0.5">
                          {primaryPosMeta
                            ? isVi
                              ? `${primaryPosMeta.kanji} ${primaryPosMeta.romaji}`
                              : `${primaryPosMeta.kanji} ${primaryPosMeta.romaji}`
                            : meta.primaryPosition}
                          {meta.positions.length > 1
                            ? ` (+${meta.positions.length - 1})`
                            : ''}
                        </div>
                      </div>

                      {items.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[11px] font-mono text-outline tabular-nums">
                            <span>
                              {items.length} {t('chữ Kanji', 'Kanji')}
                            </span>
                            <span>
                              {masteredCount} {t('thuộc', 'mastered')} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1 rounded-full bg-surface-container overflow-hidden">
                            <div
                              className="h-full bg-tertiary transition-all duration-200"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] font-mono text-outline pt-1">
                          {t(
                            'Bộ chuẩn Kangxi · Sẵn sàng cho kho N1+ (2.136)',
                            'Kangxi ready · Queued for 2,136 Jōyō expansion'
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT 30% STICKY INSPECTOR (lg:col-span-4) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-4 min-w-0">
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 sm:p-5 space-y-4">
              {activeRadicalRow ? (
                (() => {
                  const { meta, items, masteredCount, inSrsCount, blindPassedCount } =
                    activeRadicalRow;
                  const primaryPosMeta = HEN_TSUKURI_META.find(
                    (m) => m.id === meta.primaryPosition
                  );
                  const unqueuedInRadical = items
                    .filter((it) => getKanjiSrsStatus(it.char, kanjiSrsIndex).status === 'unqueued')
                    .slice(0, 25);
                  const jlptOrder: readonly JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
                  const groupedByJlpt = jlptOrder
                    .map((lvl) => ({
                      lvl,
                      chars: items.filter((it) => it.officialJlpt === lvl),
                    }))
                    .filter((g) => g.chars.length > 0);

                  return (
                    <>
                      {/* Radical Identity Header */}
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/15">
                        <div className="text-xs font-mono uppercase tracking-wider text-primary font-semibold">
                          {t('Chi tiết Bộ thủ · Hen-tsukuri', 'Radical Inspector · Hen-tsukuri')}
                        </div>
                        <span className="text-[11px] font-mono text-outline tabular-nums">
                          Kangxi #{meta.number} · {meta.strokes} {t('nét', 'strokes')}
                        </span>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-16 rounded-lg bg-primary-fixed/30 border border-primary/25 flex flex-col items-center justify-center shrink-0">
                          <span className="font-serif text-4xl font-bold text-primary leading-none">
                            {meta.key}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-base font-bold text-on-surface leading-snug">
                            {isVi ? `${meta.hanViet} (${meta.meaningVi})` : meta.meaningEn}
                          </div>
                          {meta.variants.length > 1 && (
                            <div className="text-xs text-on-surface-variant font-serif">
                              <span className="font-sans text-[11px] font-mono text-outline mr-1.5">
                                {t('Biến thể:', 'Variants:')}
                              </span>
                              {meta.variants.join(' · ')}
                            </div>
                          )}
                          <div className="text-[11px] font-mono text-outline tabular-nums">
                            {items.length > 0
                              ? t(
                                  `${items.length} chữ · ${inSrsCount} trong SRS · ${masteredCount} thuộc · ${blindPassedCount} viết mù`,
                                  `${items.length} Kanji · ${inSrsCount} SRS · ${masteredCount} mastered · ${blindPassedCount} blind`
                                )
                              : t('0 chữ trong phạm vi lọc hiện tại', '0 Kanji in current filter')}
                          </div>
                        </div>
                      </div>

                      {/* Etymology & Mnemonic */}
                      <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant/15 space-y-1">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                          {t('Ý nghĩa gốc & Mẹo nhớ', 'Origin & Mnemonic')}
                        </div>
                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {isVi ? meta.mnemonicVi : meta.mnemonicEn}
                        </p>
                      </div>

                      {/* Hen-tsukuri Position Breakdown */}
                      <div className="space-y-2 pt-1 border-t border-outline-variant/15">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-outline">
                          {t('Vị trí cấu tạo (偏旁 · Hen-tsukuri)', 'Structural Placement (偏旁)')}
                        </div>

                        {meta.variantPlacements && meta.variantPlacements.length > 0 ? (
                          <div className="space-y-1.5">
                            {meta.variantPlacements.map((vp, vpIdx) => {
                              const posObj = HEN_TSUKURI_META.find((m) => m.id === vp.position);
                              return (
                                <div
                                  key={`${meta.key}-vp-${vp.form}-${vp.position}-${vpIdx}`}
                                  className="flex items-start gap-2.5 p-2.5 rounded-md bg-surface-container-low border border-outline-variant/15"
                                >
                                  <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                                    <span className="w-7 h-7 rounded-xs bg-surface-container-lowest border border-primary/25 font-serif text-base font-bold text-primary flex items-center justify-center">
                                      {vp.form}
                                    </span>
                                    <HenTsukuriDiagram position={vp.position} size="md" active />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-on-surface">
                                      {posObj
                                        ? isVi
                                          ? posObj.labelVi
                                          : posObj.labelEn
                                        : vp.position}
                                    </div>
                                    <div className="text-[11px] text-on-surface-variant leading-snug">
                                      {isVi ? vp.noteVi : vp.noteEn}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex items-start gap-2.5 p-2.5 rounded-md bg-surface-container-low border border-outline-variant/15">
                            <HenTsukuriDiagram position={meta.primaryPosition} size="md" active />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-xs font-semibold text-on-surface">
                                {primaryPosMeta
                                  ? isVi
                                    ? primaryPosMeta.labelVi
                                    : primaryPosMeta.labelEn
                                  : meta.primaryPosition}
                              </div>
                              <div className="text-[11px] text-on-surface-variant">
                                {primaryPosMeta
                                  ? isVi
                                    ? primaryPosMeta.descVi
                                    : primaryPosMeta.descEn
                                  : ''}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Batch Queue SRS for Radical */}
                      {items.length > 0 && (
                        <div className="space-y-3 pt-2 border-t border-outline-variant/15">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs font-semibold text-on-surface tabular-nums">
                              {t(
                                `Chữ Kanji thuộc bộ ${meta.key} (${items.length})`,
                                `Kanji using ${meta.key} (${items.length})`
                              )}
                            </div>
                            {unqueuedInRadical.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const added = addSrsCardsBatch(
                                    unqueuedInRadical.map((entry) => ({
                                      sourceId: `kanji_l${entry.lesson}_${entry.char}`,
                                      front: entry.char,
                                      reading: `${entry.onyomi} / ${entry.kunyomi}`,
                                      meaning: isVi ? entry.meaningVi : entry.meaningEn,
                                      jlpt: entry.officialJlpt,
                                      context: isVi ? entry.mnemonicVi : entry.mnemonicEn,
                                      lesson: entry.lesson,
                                      kind: 'kanji' as const,
                                    }))
                                  );
                                  setRadicalBatchFeedback({ key: meta.key, added });
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-primary text-on-primary text-[11px] font-semibold cursor-pointer whitespace-nowrap tabular-nums"
                              >
                                <PlusSquare className="w-3.5 h-3.5" />
                                <span>
                                  {t(
                                    `Nạp lô +${unqueuedInRadical.length} SRS`,
                                    `Queue +${unqueuedInRadical.length} SRS`
                                  )}
                                </span>
                              </button>
                            )}
                          </div>

                          {radicalBatchFeedback &&
                            radicalBatchFeedback.key === meta.key &&
                            radicalBatchFeedback.added > 0 && (
                              <div className="text-xs font-mono font-semibold text-tertiary tabular-nums">
                                {t(
                                  `✓ Đã nạp +${radicalBatchFeedback.added} chữ thuộc bộ ${meta.key} vào SRS.`,
                                  `✓ Queued +${radicalBatchFeedback.added} Kanji from ${meta.key} into SRS.`
                                )}
                              </div>
                            )}

                          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-0.5">
                            {groupedByJlpt.map((group) => (
                              <div key={`${meta.key}-${group.lvl}`} className="space-y-1.5">
                                <div className="text-[11px] font-mono font-semibold text-outline tabular-nums">
                                  {group.lvl} · {group.chars.length} {t('chữ', 'Kanji')}
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {group.chars.map((item) => {
                                    const srsSt = getKanjiSrsStatus(item.char, kanjiSrsIndex).status;
                                    const wMeta = writingMasteryMap.get(item.char);
                                    const isCenter = item.char === centerChar;
                                    const srsSymbol =
                                      srsSt === 'mastered'
                                        ? '✓'
                                        : srsSt === 'due'
                                          ? '!'
                                          : srsSt !== 'unqueued'
                                            ? '●'
                                            : '○';

                                    return (
                                      <button
                                        key={`${meta.key}-${group.lvl}-${item.char}`}
                                        type="button"
                                        onClick={() => {
                                          navigateCenter(item.char);
                                          setMode('polar');
                                        }}
                                        title={t(
                                          `Mở sơ đồ Tỏa tròn 360° cho chữ ${item.char}`,
                                          `Open 360° Polar Mindmap for ${item.char}`
                                        )}
                                        className={`min-h-[44px] px-2.5 py-2 rounded-md border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                                          isCenter
                                            ? 'bg-primary text-on-primary border-primary'
                                            : srsSt === 'mastered'
                                              ? 'bg-tertiary-fixed/25 border-tertiary/35 text-on-surface hover:border-primary'
                                              : srsSt === 'due'
                                                ? 'bg-red-500/8 border-red-600/35 text-on-surface hover:border-primary'
                                                : srsSt !== 'unqueued'
                                                  ? 'bg-secondary-fixed/25 border-secondary/35 text-on-surface hover:border-primary'
                                                  : 'bg-surface-container-low border-on-surface/10 text-on-surface hover:border-primary/45'
                                        }`}
                                      >
                                        <span
                                          className={`font-serif text-xl font-bold leading-none shrink-0 ${
                                            isCenter ? 'text-on-primary' : 'text-primary'
                                          }`}
                                        >
                                          {item.char}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                          <div
                                            className={`text-xs font-semibold truncate ${
                                              isCenter ? 'text-on-primary' : 'text-on-surface'
                                            }`}
                                          >
                                            {isVi ? item.shortMeaningVi : item.shortMeaningEn}
                                          </div>
                                          <div
                                            className={`text-[10px] font-mono truncate tabular-nums ${
                                              isCenter ? 'text-on-primary/85' : 'text-outline'
                                            }`}
                                          >
                                            {isVi && item.hanViet ? `${item.hanViet} · ` : ''}
                                            {srsSymbol}
                                            {wMeta?.blindPassed ? t(' · Viết✓', ' · Write✓') : ''}
                                          </div>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>

                          <p className="text-[11px] font-mono text-outline pt-1 border-t border-outline-variant/15">
                            {t(
                              'Bấm vào bất kỳ chữ nào để mở Sơ đồ Tỏa tròn 360°.',
                              'Click any Kanji to open its 360° Polar Mindmap.'
                            )}
                          </p>
                        </div>
                      )}

                      {items.length === 0 && scope !== 'joyo' && (
                        <button
                          type="button"
                          onClick={() => setScope('joyo')}
                          className="w-full min-h-[44px] px-3 py-2 rounded-md bg-surface-container-low border border-primary/35 text-xs font-semibold text-primary hover:bg-primary-fixed/20 cursor-pointer"
                        >
                          {t(
                            `Chuyển sang Toàn Jōyō (${catalog.length}) để kiểm tra chữ thuộc bộ này`,
                            `Switch to Full Jōyō (${catalog.length}) to inspect Kanji`
                          )}
                        </button>
                      )}
                    </>
                  );
                })()
              ) : (
                <div className="text-xs text-outline py-6 text-center">
                  {t(
                    'Chọn một bộ thủ bên trái để xem vị trí Hen-tsukuri và các chữ liên quan.',
                    'Select a radical on the left to inspect Hen-tsukuri placements and Kanji.'
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
