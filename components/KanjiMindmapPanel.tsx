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
  Layers,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  BookOpen,
  PenTool,
  AlertTriangle,
  Sparkles,
  Eye,
} from 'lucide-react';
import {
  buildKanjiMindmapForChar,
  buildKanjiSrsIndex,
  formatShortKanjiMeaning,
  getKanjiSrsStatus,
  RADICAL_FAMILIES,
  UnifiedKanjiEntry,
} from '@/lib/kanji-knowledge';
import { useKoto } from '@/context/KotoContext';

export type MindmapMode = 'radial' | 'constellation';
export type EdgeFilter = 'all' | 'radical' | 'phonetic' | 'compound' | 'confusable';
export type MindmapScope = 'all' | 'filtered';

interface KanjiMindmapPanelProps {
  centerChar: string;
  catalog: UnifiedKanjiEntry[];
  filteredCatalog: UnifiedKanjiEntry[];
  onSelectKanji: (char: string) => void;
  onJumpToTab: (tab: 'dissection' | 'strokes' | 'lexicon') => void;
}

interface BezierCurveItem {
  key: string;
  d: string;
  kind: Exclude<EdgeFilter, 'all'>;
}

interface InspectedNodeInfo {
  key: string;
  char: string;
  kind: Exclude<EdgeFilter, 'all'>;
  fullMeaning: string;
  onyomi?: string;
  kunyomi?: string;
  officialJlpt?: string;
  strokes?: number;
  compoundWord?: string;
  compoundReading?: string;
  compoundMeaning?: string;
  note?: string;
  inCatalog: boolean;
}

export function KanjiMindmapPanel({
  centerChar,
  catalog,
  filteredCatalog,
  onSelectKanji,
  onJumpToTab,
}: KanjiMindmapPanelProps) {
  const { srsCards, addSrsCard, speakJapanese, showFurigana, showRomaji, uiLocale, t } =
    useKoto();
  const isVi = uiLocale === 'vi';

  const [mode, setMode] = useState<MindmapMode>('radial');
  const [scope, setScope] = useState<MindmapScope>('all');
  const [edgeFilter, setEdgeFilter] = useState<EdgeFilter>('all');
  const [trail, setTrail] = useState<string[]>([centerChar]);
  const [expandedHubKey, setExpandedHubKey] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<InspectedNodeInfo | null>(null);
  const [showAllRadicals, setShowAllRadicals] = useState(false);
  const [showAllCompounds, setShowAllCompounds] = useState(false);
  const [curves, setCurves] = useState<BezierCurveItem[]>([]);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const centerNodeRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLElement | null>>({});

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

  const activeNetworkPool = useMemo(() => {
    if (scope === 'all') return catalog;
    if (filteredCatalog.some((c) => c.char === centerChar)) return filteredCatalog;
    const centerEntry = catalog.find((c) => c.char === centerChar);
    return centerEntry ? [centerEntry, ...filteredCatalog] : filteredCatalog;
  }, [scope, catalog, filteredCatalog, centerChar]);

  const mindmap = useMemo(
    () => buildKanjiMindmapForChar(centerChar, activeNetworkPool),
    [centerChar, activeNetworkPool]
  );

  const navigateCenter = (nextChar: string) => {
    setHoveredNode(null);
    setShowAllRadicals(false);
    setShowAllCompounds(false);
    setTrail((prev) => {
      const idx = prev.indexOf(nextChar);
      if (idx !== -1) return prev.slice(0, idx + 1);
      return [...prev.slice(-6), nextChar];
    });
    onSelectKanji(nextChar);
  };

  const visibleRadicalPeers = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter !== 'all' && edgeFilter !== 'radical') return [];
    return showAllRadicals ? mindmap.radicalPeers : mindmap.radicalPeers.slice(0, 6);
  }, [mindmap, edgeFilter, showAllRadicals]);

  const visiblePhoneticPeers = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter !== 'all' && edgeFilter !== 'phonetic') return [];
    return mindmap.phoneticPeers.slice(0, 6);
  }, [mindmap, edgeFilter]);

  const visibleCompoundBridges = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter !== 'all' && edgeFilter !== 'compound') return [];
    return showAllCompounds ? mindmap.compoundBridges : mindmap.compoundBridges.slice(0, 6);
  }, [mindmap, edgeFilter, showAllCompounds]);

  const visibleConfusables = useMemo(() => {
    if (!mindmap) return [];
    if (edgeFilter !== 'all' && edgeFilter !== 'confusable') return [];
    return mindmap.confusablePeers.slice(0, 6);
  }, [mindmap, edgeFilter]);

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

      const kind = key.split(':')[0] as Exclude<EdgeFilter, 'all'>;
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
        kind,
        d: `M ${x1.toFixed(1)} ${cMidY.toFixed(1)} C ${cx1.toFixed(1)} ${cMidY.toFixed(1)}, ${cx2.toFixed(1)} ${nMidY.toFixed(1)}, ${x2.toFixed(1)} ${nMidY.toFixed(1)}`,
      });
    }

    setCurves(nextCurves);
  }, []);

  useLayoutEffect(() => {
    if (mode !== 'radial') return;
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
    centerChar,
  ]);

  useEffect(() => {
    if (mode !== 'radial') return;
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

  // Constellation radical hubs built from filteredCatalog or full catalog based on scope
  const constellationPool = scope === 'filtered' ? filteredCatalog : catalog;
  const constellationHubs = useMemo(() => {
    const groups = new Map<string, UnifiedKanjiEntry[]>();
    for (const item of constellationPool) {
      const key = item.radicalNormalized || '他';
      const arr = groups.get(key) ?? [];
      arr.push(item);
      groups.set(key, arr);
    }

    const orderedHubs: {
      key: string;
      glyph: string;
      label: string;
      items: UnifiedKanjiEntry[];
      masteredCount: number;
      inSrsCount: number;
    }[] = [];

    for (const fam of RADICAL_FAMILIES) {
      const items = groups.get(fam.key);
      if (!items || items.length === 0) continue;
      groups.delete(fam.key);
      let masteredCount = 0;
      let inSrsCount = 0;
      for (const it of items) {
        const st = getKanjiSrsStatus(it.char, kanjiSrsIndex).status;
        if (st === 'mastered') masteredCount++;
        if (st !== 'unqueued') inSrsCount++;
      }
      orderedHubs.push({
        key: fam.key,
        glyph: fam.glyph,
        label: isVi ? fam.labelVi : fam.labelEn,
        items,
        masteredCount,
        inSrsCount,
      });
    }

    const restItems: UnifiedKanjiEntry[] = [];
    for (const arr of groups.values()) {
      restItems.push(...arr);
    }
    if (restItems.length > 0) {
      let masteredCount = 0;
      let inSrsCount = 0;
      for (const it of restItems) {
        const st = getKanjiSrsStatus(it.char, kanjiSrsIndex).status;
        if (st === 'mastered') masteredCount++;
        if (st !== 'unqueued') inSrsCount++;
      }
      orderedHubs.push({
        key: '__other__',
        glyph: '他',
        label: t('Các bộ thủ khác', 'Other Radicals'),
        items: restItems,
        masteredCount,
        inSrsCount,
      });
    }

    return orderedHubs;
  }, [constellationPool, kanjiSrsIndex, isVi, t]);

  if (!mindmap) return null;

  const centerSrs = getKanjiSrsStatus(mindmap.center.char, kanjiSrsIndex);

  const edgeColorHex = (kind: Exclude<EdgeFilter, 'all'>) => {
    switch (kind) {
      case 'radical':
        return '#ae1d14';
      case 'phonetic':
        return '#485f84';
      case 'compound':
        return '#35633e';
      case 'confusable':
        return '#b45309';
    }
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

  const showLeftRadical =
    (edgeFilter === 'all' || edgeFilter === 'radical') && visibleRadicalPeers.length > 0;
  const showLeftConfusable =
    (edgeFilter === 'all' || edgeFilter === 'confusable') &&
    (visibleConfusables.length > 0 || edgeFilter === 'confusable');
  const showRightPhonetic =
    edgeFilter === 'phonetic' ||
    (edgeFilter === 'all' && visiblePhoneticPeers.length > 0);
  const showRightCompound =
    (edgeFilter === 'all' || edgeFilter === 'compound') &&
    (visibleCompoundBridges.length > 0 || edgeFilter === 'compound');

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Mode Switch + Network Scope Switcher + Breadcrumb + Quick Actions */}
      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
            <button
              type="button"
              onClick={() => setMode('radial')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'radial'
                  ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                  : 'text-on-surface-variant hover:text-on-surface border border-transparent'
              }`}
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>{t('Sơ đồ tư duy theo chữ', 'Kanji Mindmap')}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('constellation')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'constellation'
                  ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                  : 'text-on-surface-variant hover:text-on-surface border border-transparent'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>
                {t(
                  `Chòm sao bộ thủ (${constellationPool.length})`,
                  `Constellation (${constellationPool.length})`
                )}
              </span>
            </button>
          </div>

          {/* Scope Switcher: Filtered vs Full Curriculum Network */}
          <div className="flex items-center gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
            <button
              type="button"
              onClick={() => setScope('filtered')}
              className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                scope === 'filtered'
                  ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                  : 'text-on-surface-variant hover:text-on-surface border border-transparent'
              }`}
            >
              {t(`Trong bộ lọc (${filteredCatalog.length})`, `Filtered (${filteredCatalog.length})`)}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                scope === 'all'
                  ? 'bg-surface-container-lowest text-primary border border-on-surface/15'
                  : 'text-on-surface-variant hover:text-on-surface border border-transparent'
              }`}
            >
              {t(`Toàn mạng (${catalog.length})`, `Full Graph (${catalog.length})`)}
            </button>
          </div>

          {mode === 'radial' && (
            <div className="flex flex-wrap items-center gap-1 text-xs">
              <span className="text-outline font-mono mr-1">
                {t('Lộ trình:', 'Trail:')}
              </span>
              {displayTrail.map((ch, idx) => (
                <React.Fragment key={`${ch}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => navigateCenter(ch)}
                    className={`px-2 py-0.5 rounded-xs font-serif font-bold cursor-pointer transition-colors ${
                      ch === centerChar
                        ? 'bg-primary-fixed/40 text-primary border border-primary/30'
                        : 'bg-surface-container-low text-on-surface hover:text-primary'
                    }`}
                  >
                    {ch}
                  </button>
                  {idx < displayTrail.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-outline" />
                  )}
                </React.Fragment>
              ))}
              {displayTrail.length > 1 && (
                <button
                  type="button"
                  onClick={() => setTrail([centerChar])}
                  className="ml-1 p-1 text-outline hover:text-primary cursor-pointer"
                  title={t('Xóa lịch sử nhánh', 'Reset trail')}
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onJumpToTab('dissection')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-primary" />
            <span>{t('Phân tích nét', 'Dissect')}</span>
          </button>
          <button
            type="button"
            onClick={() => onJumpToTab('strokes')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs font-semibold text-on-surface hover:border-primary/40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PenTool className="w-3.5 h-3.5 text-secondary" />
            <span>{t('Tập viết', 'Practice')}</span>
          </button>
        </div>
      </div>

      {mode === 'radial' ? (
        <div className="space-y-5">
          {/* Branch Layer Filter */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all' as const, label: t('Tất cả nhánh', 'All Branches') },
                  {
                    id: 'radical' as const,
                    label: t(
                      `Cùng bộ thủ (${mindmap.radicalPeers.length})`,
                      `Same Radical (${mindmap.radicalPeers.length})`
                    ),
                  },
                  {
                    id: 'phonetic' as const,
                    label: t(
                      `Chuỗi đồng âm (${mindmap.phoneticPeers.length})`,
                      `Phonetic Series (${mindmap.phoneticPeers.length})`
                    ),
                  },
                  {
                    id: 'compound' as const,
                    label: t(
                      `Cầu nối từ ghép (${mindmap.compoundBridges.length})`,
                      `Compound Links (${mindmap.compoundBridges.length})`
                    ),
                  },
                  {
                    id: 'confusable' as const,
                    label: t(
                      `Dễ nhầm lẫn (${mindmap.confusablePeers.length})`,
                      `Confusable (${mindmap.confusablePeers.length})`
                    ),
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEdgeFilter(item.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    edgeFilter === item.id
                      ? 'bg-primary-fixed/35 border-primary/40 text-primary'
                      : 'bg-surface-container-low border-outline-variant/20 text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-outline">
              {t(
                'Rê chuột xem đầy đủ · Bấm nút chữ để xoay tâm mạng lưới.',
                'Hover to inspect · Click any node to re-center.'
              )}
            </div>
          </div>

          {/* Collision-Free Bilateral Mindmap Canvas + Measured SVG Bezier Layer */}
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 sm:p-6 space-y-4">
            <div ref={canvasRef} className="relative">
              {/* Background SVG Bezier Connectors (Desktop lg+) */}
              <svg
                className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
                aria-hidden="true"
              >
                {curves.map((c) => {
                  const isHovered = hoveredNode?.key === c.key;
                  const dimmed = hoveredNode !== null && !isHovered;
                  return (
                    <path
                      key={c.key}
                      d={c.d}
                      fill="none"
                      stroke={edgeColorHex(c.kind)}
                      strokeOpacity={isHovered ? 0.92 : dimmed ? 0.1 : 0.28}
                      strokeWidth={isHovered ? 2.4 : 1.5}
                      className="transition-all duration-150"
                    />
                  );
                })}
              </svg>

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
                {/* LEFT WING: Radical Peers + Confusable Twins */}
                <div className="lg:col-span-4 space-y-5 order-2 lg:order-1">
                  {showLeftRadical && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-primary">
                          {t(
                            `Cùng bộ thủ · ${mindmap.center.radicalNormalized}`,
                            `Same Radical · ${mindmap.center.radicalNormalized}`
                          )}
                        </span>
                        {mindmap.radicalPeers.length > 6 && (
                          <button
                            type="button"
                            onClick={() => setShowAllRadicals((p) => !p)}
                            className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                          >
                            {showAllRadicals
                              ? t('Thu gọn', 'Show 6')
                              : t(`+${mindmap.radicalPeers.length - 6} chữ`, `+${mindmap.radicalPeers.length - 6} more`)}
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {visibleRadicalPeers.map((peer) => {
                          const nodeKey = `radical:${peer.char}`;
                          const fullMeaning = isVi ? peer.meaningVi : peer.meaningEn;
                          const shortMeaning = isVi
                            ? peer.shortMeaningVi
                            : peer.shortMeaningEn;
                          const st = getKanjiSrsStatus(peer.char, kanjiSrsIndex).status;
                          return (
                            <button
                              key={nodeKey}
                              ref={registerNodeRef(nodeKey)}
                              type="button"
                              title={`${peer.char} — ${fullMeaning} (${peer.officialJlpt})`}
                              onMouseEnter={() =>
                                setHoveredNode({
                                  key: nodeKey,
                                  char: peer.char,
                                  kind: 'radical',
                                  fullMeaning,
                                  onyomi: peer.onyomi,
                                  kunyomi: peer.kunyomi,
                                  officialJlpt: peer.officialJlpt,
                                  strokes: peer.strokes,
                                  inCatalog: true,
                                })
                              }
                              onFocus={() =>
                                setHoveredNode({
                                  key: nodeKey,
                                  char: peer.char,
                                  kind: 'radical',
                                  fullMeaning,
                                  onyomi: peer.onyomi,
                                  kunyomi: peer.kunyomi,
                                  officialJlpt: peer.officialJlpt,
                                  strokes: peer.strokes,
                                  inCatalog: true,
                                })
                              }
                              onMouseLeave={() => setHoveredNode(null)}
                              onClick={() => navigateCenter(peer.char)}
                              className="min-h-[44px] p-2.5 rounded-lg bg-surface-container-lowest border border-primary/25 hover:border-primary text-left transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-serif text-xl font-bold text-on-surface leading-none">
                                  {peer.char}
                                </span>
                                <div className="flex items-center gap-1">
                                  {st === 'mastered' && (
                                    <CheckCircle2 className="w-3 h-3 text-tertiary" />
                                  )}
                                  <span className="text-[10px] font-mono text-outline tabular-nums">
                                    {peer.officialJlpt}
                                  </span>
                                </div>
                              </div>
                              <div className="text-xs font-medium text-on-surface-variant mt-1.5 leading-snug">
                                {shortMeaning}
                              </div>
                              {isVi && peer.hanViet && (
                                <div className="text-[10px] font-mono text-outline uppercase mt-0.5">
                                  {peer.hanViet}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {showLeftConfusable && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold text-amber-700">
                        {t('Cặp dễ nhầm lẫn (類似漢字)', 'Confusable Twins (類似漢字)')}
                      </div>
                      {visibleConfusables.length === 0 ? (
                        <div className="p-3 rounded-md bg-surface-container-low text-xs text-outline">
                          {t('Chưa có cặp dễ nhầm nổi bật cho chữ này.', 'No lookalike pairs flagged.')}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5">
                          {visibleConfusables.map((cp) => {
                            const nodeKey = `confusable:${cp.char}`;
                            const fullMeaning = isVi ? cp.meaningVi : cp.meaningEn;
                            const shortMeaning = isVi ? cp.shortMeaningVi : cp.shortMeaningEn;
                            const tip = isVi ? cp.tipVi : cp.tipEn;
                            const inCat = Boolean(cp.entry);

                            return (
                              <button
                                key={nodeKey}
                                ref={registerNodeRef(nodeKey)}
                                type="button"
                                title={`${cp.char} — ${fullMeaning}`}
                                onMouseEnter={() =>
                                  setHoveredNode({
                                    key: nodeKey,
                                    char: cp.char,
                                    kind: 'confusable',
                                    fullMeaning,
                                    onyomi: cp.entry?.onyomi,
                                    kunyomi: cp.entry?.kunyomi,
                                    officialJlpt: cp.entry?.officialJlpt,
                                    strokes: cp.entry?.strokes,
                                    note: tip,
                                    inCatalog: inCat,
                                  })
                                }
                                onFocus={() =>
                                  setHoveredNode({
                                    key: nodeKey,
                                    char: cp.char,
                                    kind: 'confusable',
                                    fullMeaning,
                                    onyomi: cp.entry?.onyomi,
                                    kunyomi: cp.entry?.kunyomi,
                                    officialJlpt: cp.entry?.officialJlpt,
                                    strokes: cp.entry?.strokes,
                                    note: tip,
                                    inCatalog: inCat,
                                  })
                                }
                                onMouseLeave={() => setHoveredNode(null)}
                                onClick={() => {
                                  if (inCat) navigateCenter(cp.char);
                                }}
                                className={`min-h-[44px] p-2.5 rounded-lg bg-surface-container-lowest border text-left transition-colors ${
                                  inCat
                                    ? 'border-amber-600/35 hover:border-amber-700 cursor-pointer'
                                    : 'border-dashed border-amber-600/35 cursor-default'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-serif text-xl font-bold text-on-surface leading-none">
                                    {cp.char}
                                  </span>
                                  <span className="text-[10px] font-mono text-outline tabular-nums">
                                    {cp.entry ? cp.entry.officialJlpt : t('Đối chiếu', 'Ref')}
                                  </span>
                                </div>
                                <div className="text-xs font-medium text-on-surface-variant mt-1.5 leading-snug">
                                  {shortMeaning}
                                </div>
                                {isVi && cp.entry?.hanViet && (
                                  <div className="text-[10px] font-mono text-outline uppercase mt-0.5">
                                    {cp.entry.hanViet}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* CENTER FOCAL HUB */}
                <div className="lg:col-span-4 flex flex-col items-center justify-center order-1 lg:order-2">
                  <div
                    ref={centerNodeRef}
                    className="w-full max-w-[244px] rounded-xl bg-surface-container-lowest border-2 border-primary p-4 text-center"
                  >
                    <div className="text-[11px] font-mono text-outline tabular-nums">
                      {mindmap.center.officialJlpt}
                      {mindmap.center.lesson >= 1
                        ? ` · L${String(mindmap.center.lesson).padStart(2, '0')}`
                        : ` · ${t('Đối chiếu', 'Ref')}`}
                      {` · ${mindmap.center.strokes} ${t('nét', 'str')}`}
                    </div>
                    <div className="font-serif text-6xl font-bold text-primary my-1.5">
                      {mindmap.center.char}
                    </div>
                    <div className="text-sm font-bold text-on-surface leading-snug">
                      {isVi ? mindmap.center.meaningVi : mindmap.center.meaningEn}
                    </div>
                    <div className="text-xs text-outline mt-1">
                      {mindmap.center.onyomi} · {mindmap.center.kunyomi}
                    </div>
                    <div className="mt-3 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          speakJapanese(
                            mindmap.center.compounds[0]?.word ?? mindmap.center.char
                          )
                        }
                        className="p-2 rounded-md bg-surface-container-low hover:bg-surface-container text-secondary hover:text-primary cursor-pointer"
                        title={t('Nghe phát âm', 'Play audio')}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={centerSrs.status !== 'unqueued'}
                        onClick={() =>
                          addSrsCard({
                            sourceId: `kanji_l${mindmap.center.lesson}_${mindmap.center.char}`,
                            front: mindmap.center.char,
                            reading: `${mindmap.center.onyomi} / ${mindmap.center.kunyomi}`,
                            meaning: isVi
                              ? mindmap.center.meaningVi
                              : mindmap.center.meaningEn,
                            jlpt: mindmap.center.officialJlpt,
                            context: isVi
                              ? mindmap.center.mnemonicVi
                              : mindmap.center.mnemonicEn,
                            lesson: mindmap.center.lesson,
                            kind: 'kanji',
                          })
                        }
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          centerSrs.status === 'mastered'
                            ? 'bg-tertiary-fixed/40 text-tertiary'
                            : centerSrs.status !== 'unqueued'
                              ? 'bg-secondary-fixed/40 text-secondary'
                              : 'bg-primary text-on-primary'
                        }`}
                      >
                        {centerSrs.status === 'mastered'
                          ? t('✓ Đã thuộc', '✓ Mastered')
                          : centerSrs.status !== 'unqueued'
                            ? t('● Đang ôn SRS', '● In SRS')
                            : t('+ Nạp SRS', '+ Add SRS')}
                      </button>
                    </div>
                  </div>
                </div>

                {/* RIGHT WING: Phonetic Series + Compound Vocabulary Bridges */}
                <div className="lg:col-span-4 space-y-5 order-3">
                  {showRightPhonetic && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold text-secondary">
                        {mindmap.center.phoneticFamily
                          ? t(
                              `Chuỗi thanh phù · ${mindmap.center.phoneticFamily.primitive} (${mindmap.center.phoneticFamily.onyomi})`,
                              `Phonetic Series · ${mindmap.center.phoneticFamily.primitive} (${mindmap.center.phoneticFamily.onyomi})`
                            )
                          : t('Chuỗi đồng âm / Thanh phù', 'Phonetic Series')}
                      </div>

                      {visiblePhoneticPeers.length === 0 ? (
                        <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant/20 text-xs text-outline">
                          {t(
                            `「${mindmap.center.char}」 không thuộc chuỗi thanh phù cố định (chữ chỉ sự/tượng hình độc lập).`,
                            `「${mindmap.center.char}」 stands outside standard phonetic series.`
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5">
                          {visiblePhoneticPeers.map((peer) => {
                            const nodeKey = `phonetic:${peer.char}`;
                            const fullMeaning = isVi ? peer.meaningVi : peer.meaningEn;
                            const shortMeaning = isVi
                              ? peer.shortMeaningVi
                              : peer.shortMeaningEn;
                            return (
                              <button
                                key={nodeKey}
                                ref={registerNodeRef(nodeKey)}
                                type="button"
                                title={`${peer.char} — ${fullMeaning}`}
                                onMouseEnter={() =>
                                  setHoveredNode({
                                    key: nodeKey,
                                    char: peer.char,
                                    kind: 'phonetic',
                                    fullMeaning,
                                    onyomi: peer.onyomi,
                                    kunyomi: peer.kunyomi,
                                    officialJlpt: peer.officialJlpt,
                                    strokes: peer.strokes,
                                    inCatalog: true,
                                  })
                                }
                                onFocus={() =>
                                  setHoveredNode({
                                    key: nodeKey,
                                    char: peer.char,
                                    kind: 'phonetic',
                                    fullMeaning,
                                    onyomi: peer.onyomi,
                                    kunyomi: peer.kunyomi,
                                    officialJlpt: peer.officialJlpt,
                                    strokes: peer.strokes,
                                    inCatalog: true,
                                  })
                                }
                                onMouseLeave={() => setHoveredNode(null)}
                                onClick={() => navigateCenter(peer.char)}
                                className="min-h-[44px] p-2.5 rounded-lg bg-surface-container-lowest border border-secondary/30 hover:border-secondary text-left transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-serif text-xl font-bold text-on-surface leading-none">
                                    {peer.char}
                                  </span>
                                  <span className="text-[11px] font-mono font-semibold text-secondary">
                                    {peer.onyomi.split('・')[0]}
                                  </span>
                                </div>
                                <div className="text-xs font-medium text-on-surface-variant mt-1.5 leading-snug">
                                  {shortMeaning}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {showRightCompound && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-tertiary">
                          {t('Cầu nối từ ghép (熟語)', 'Compound Bridges (熟語)')}
                        </span>
                        {mindmap.compoundBridges.length > 6 && (
                          <button
                            type="button"
                            onClick={() => setShowAllCompounds((p) => !p)}
                            className="text-[11px] font-semibold text-tertiary hover:underline cursor-pointer"
                          >
                            {showAllCompounds
                              ? t('Thu gọn', 'Show 6')
                              : t(`+${mindmap.compoundBridges.length - 6} chữ`, `+${mindmap.compoundBridges.length - 6} more`)}
                          </button>
                        )}
                      </div>

                      {visibleCompoundBridges.length === 0 ? (
                        <div className="p-3 rounded-md bg-surface-container-low text-xs text-outline">
                          {t('Chưa có từ ghép liên kết chéo cho chữ này.', 'No cross-character compound bridges yet.')}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5">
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
                            return (
                              <button
                                key={nodeKey}
                                ref={registerNodeRef(nodeKey)}
                                type="button"
                                title={`${p.char} (${topComp?.word ?? ''}) — ${compMeaning || fullMeaning}`}
                                onMouseEnter={() =>
                                  setHoveredNode({
                                    key: nodeKey,
                                    char: p.char,
                                    kind: 'compound',
                                    fullMeaning,
                                    onyomi: p.onyomi,
                                    kunyomi: p.kunyomi,
                                    officialJlpt: p.officialJlpt,
                                    strokes: p.strokes,
                                    compoundWord: topComp?.word,
                                    compoundReading: topComp?.reading,
                                    compoundMeaning: compMeaning,
                                    inCatalog: true,
                                  })
                                }
                                onFocus={() =>
                                  setHoveredNode({
                                    key: nodeKey,
                                    char: p.char,
                                    kind: 'compound',
                                    fullMeaning,
                                    onyomi: p.onyomi,
                                    kunyomi: p.kunyomi,
                                    officialJlpt: p.officialJlpt,
                                    strokes: p.strokes,
                                    compoundWord: topComp?.word,
                                    compoundReading: topComp?.reading,
                                    compoundMeaning: compMeaning,
                                    inCatalog: true,
                                  })
                                }
                                onMouseLeave={() => setHoveredNode(null)}
                                onClick={() => navigateCenter(p.char)}
                                className="min-h-[44px] p-2.5 rounded-lg bg-surface-container-lowest border border-tertiary/30 hover:border-tertiary text-left transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-serif text-xl font-bold text-on-surface leading-none">
                                    {p.char}
                                  </span>
                                  <span className="text-[10px] font-mono text-outline tabular-nums">
                                    {p.officialJlpt}
                                  </span>
                                </div>
                                {topComp && (
                                  <div className="text-xs font-serif font-bold text-tertiary mt-1.5 leading-snug">
                                    {topComp.word}
                                  </div>
                                )}
                                <div className="text-[11px] text-on-surface-variant leading-snug mt-0.5">
                                  {formatShortKanjiMeaning(compMeaning || fullMeaning)}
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

            {/* Live Hover / Focus Inspector Bar */}
            <div className="pt-3 border-t border-outline-variant/15 flex flex-wrap items-center justify-between gap-3 text-xs min-h-[38px]">
              {hoveredNode ? (
                <div className="flex flex-wrap items-center gap-2.5 text-on-surface">
                  <Eye className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="font-serif text-lg font-bold text-primary">
                    {hoveredNode.char}
                  </span>
                  <span className="font-semibold">{hoveredNode.fullMeaning}</span>
                  {hoveredNode.onyomi && (
                    <span className="text-outline font-mono">
                      · On: {hoveredNode.onyomi} · Kun: {hoveredNode.kunyomi}
                    </span>
                  )}
                  {hoveredNode.compoundWord && (
                    <span className="text-tertiary font-medium">
                      · {hoveredNode.compoundWord} ({hoveredNode.compoundReading}):{' '}
                      {hoveredNode.compoundMeaning}
                    </span>
                  )}
                  {hoveredNode.note && (
                    <span className="text-amber-800">· {hoveredNode.note}</span>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-4 text-outline">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-primary inline-block" />
                    {t('Cùng bộ thủ', 'Same Radical')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-secondary inline-block" />
                    {t('Chuỗi đồng âm', 'Phonetic Series')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-tertiary inline-block" />
                    {t('Cầu nối từ ghép', 'Compound Links')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-0.5 bg-amber-700 inline-block" />
                    {t('Dễ nhầm lẫn', 'Confusable')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Detailed 4-Branch Relationship Explorer */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Branch 1: Compound Bridges with direct SRS & Audio */}
            <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-serif text-base font-bold text-on-surface">
                  {t('Cầu nối từ ghép (熟語ネットワーク)', 'Compound Vocabulary Bridges')}
                </h4>
                <Sparkles className="w-4 h-4 text-tertiary" />
              </div>
              {mindmap.compoundBridges.length === 0 ? (
                <p className="text-xs text-outline">
                  {t(
                    'Chưa có từ ghép liên kết chéo với chữ khác trong phạm vi đang chọn.',
                    'No cross-character compound bridges in the active scope yet.'
                  )}
                </p>
              ) : (
                <div className="space-y-2">
                  {mindmap.compoundBridges.map((bridge) => (
                    <div
                      key={`bridge-${bridge.partner.char}`}
                      className="p-3 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => navigateCenter(bridge.partner.char)}
                          className="inline-flex items-center gap-2 text-left cursor-pointer group"
                        >
                          <span className="w-8 h-8 rounded-xs bg-surface-container-lowest border border-on-surface/10 flex items-center justify-center font-serif text-lg font-bold text-tertiary group-hover:border-primary shrink-0">
                            {bridge.partner.char}
                          </span>
                          <div>
                            <div className="text-xs font-bold text-on-surface group-hover:text-primary">
                              {isVi ? bridge.partner.meaningVi : bridge.partner.meaningEn}
                            </div>
                            <div className="text-[11px] font-mono text-outline tabular-nums">
                              {bridge.partner.officialJlpt} · {t('Bấm để đặt làm tâm', 'Focus node')}
                            </div>
                          </div>
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {bridge.compounds.slice(0, 2).map((comp) => {
                          const queued = isWordInSrs(comp.word);
                          return (
                            <div
                              key={comp.word}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-sm bg-surface-container-lowest border border-outline-variant/15"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-baseline gap-2">
                                  <span className="font-serif text-sm font-bold text-on-surface">
                                    {comp.word}
                                  </span>
                                  {showFurigana && (
                                    <span className="text-xs text-outline">{comp.reading}</span>
                                  )}
                                  {showRomaji && comp.romaji && (
                                    <span className="text-[11px] font-mono text-outline">
                                      {comp.romaji}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-on-surface-variant">
                                  {isVi ? comp.meaningVi : comp.meaningEn}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => speakJapanese(comp.word)}
                                  className="p-1.5 rounded-sm bg-surface-container-low text-secondary hover:text-primary cursor-pointer"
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
                                  {queued ? t('Đã có SRS', 'In SRS') : t('+ SRS', '+ SRS')}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Branch 2: Radical + Phonetic + Confusable Explorer */}
            <div className="space-y-4">
              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                <h4 className="font-serif text-base font-bold text-on-surface">
                  {t(
                    `Họ bộ thủ「${mindmap.center.radicalNormalized}」& Chuỗi đồng âm`,
                    `Radical 「${mindmap.center.radicalNormalized}」 & Phonetic Family`
                  )}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {mindmap.radicalPeers.map((peer) => {
                    const full = isVi ? peer.meaningVi : peer.meaningEn;
                    return (
                      <button
                        key={`rad-${peer.char}`}
                        type="button"
                        title={full}
                        onClick={() => navigateCenter(peer.char)}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-container-low border border-primary/20 hover:border-primary text-xs cursor-pointer"
                      >
                        <span className="font-serif text-base font-bold text-primary">
                          {peer.char}
                        </span>
                        <span className="text-on-surface-variant">
                          {isVi ? peer.shortMeaningVi : peer.shortMeaningEn}
                        </span>
                      </button>
                    );
                  })}
                  {mindmap.phoneticPeers.map((peer) => (
                    <button
                      key={`pho-${peer.char}`}
                      type="button"
                      title={isVi ? peer.meaningVi : peer.meaningEn}
                      onClick={() => navigateCenter(peer.char)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary-fixed/20 border border-secondary/25 hover:border-secondary text-xs cursor-pointer"
                    >
                      <span className="font-serif text-base font-bold text-secondary">
                        {peer.char}
                      </span>
                      <span className="text-on-surface-variant">
                        {peer.onyomi.split('・')[0]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-base font-bold text-on-surface">
                    {t('Cặp dễ nhầm lẫn (類似漢字)', 'Confusable Kanji Comparison')}
                  </h4>
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                </div>
                {mindmap.confusablePeers.length === 0 ? (
                  <p className="text-xs text-outline">
                    {t(
                      'Chưa có cặp dễ nhầm nổi bật được gắn cho chữ này.',
                      'No prominent visual lookalikes flagged for this character.'
                    )}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-2">
                      {mindmap.confusablePeers.map((cp) => {
                        const full = isVi ? cp.meaningVi : cp.meaningEn;
                        const inCat = Boolean(cp.entry);
                        return (
                          <button
                            key={`conf-${cp.char}`}
                            type="button"
                            title={full}
                            onClick={() => {
                              if (inCat) navigateCenter(cp.char);
                            }}
                            className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border text-xs ${
                              inCat
                                ? 'bg-surface-container-low border-amber-600/30 hover:border-amber-700 cursor-pointer'
                                : 'bg-surface-container-low border-dashed border-amber-600/30 cursor-default'
                            }`}
                          >
                            <span className="font-serif text-lg font-bold text-on-surface">
                              {cp.char}
                            </span>
                            <span className="text-on-surface-variant">
                              {isVi ? cp.shortMeaningVi : cp.shortMeaningEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {isVi
                        ? mindmap.confusablePeers[0].tipVi
                        : mindmap.confusablePeers[0].tipEn}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mode 2: Macro Curriculum Constellation N5-N1 */
        <div className="space-y-4">
          <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="font-semibold text-on-surface">
              {t(
                `Bản đồ chòm sao theo Bộ thủ · ${constellationHubs.length} nhóm (${constellationPool.length} chữ Kanji)`,
                `Radical Constellation Map · ${constellationHubs.length} hubs (${constellationPool.length} Kanji)`
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-outline">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-tertiary" />
                {t('Đã thuộc SRS', 'Mastered')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-secondary" />
                {t('Đang ôn SRS', 'In Review')}
              </span>
              <span>
                {t(
                  'Bấm vào chữ bất kỳ để mở Sơ đồ tư duy',
                  'Click any Kanji to open Radial Mindmap'
                )}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {constellationHubs.map((hub) => {
              const isExpanded = expandedHubKey === hub.key;
              const visibleItems = isExpanded ? hub.items : hub.items.slice(0, 12);
              const pct =
                hub.items.length > 0
                  ? Math.round((hub.masteredCount / hub.items.length) * 100)
                  : 0;

              return (
                <div
                  key={hub.key}
                  className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-md bg-primary-fixed/30 border border-primary/25 flex items-center justify-center font-serif text-xl font-bold text-primary shrink-0">
                        {hub.glyph.split('・')[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-on-surface truncate">
                          {hub.label}
                        </div>
                        <div className="text-xs font-mono text-outline tabular-nums">
                          {hub.items.length} {t('chữ', 'Kanji')} · {hub.masteredCount}{' '}
                          {t('thuộc', 'mastered')} ({pct}%)
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="h-1 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-tertiary transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {visibleItems.map((item) => {
                      const st = getKanjiSrsStatus(item.char, kanjiSrsIndex).status;
                      const isCenter = item.char === centerChar;
                      return (
                        <button
                          key={item.char}
                          type="button"
                          onClick={() => {
                            navigateCenter(item.char);
                            setMode('radial');
                          }}
                          title={`${item.char} — ${isVi ? item.meaningVi : item.meaningEn} (${item.officialJlpt})`}
                          className={`w-10 h-10 rounded-sm font-serif text-lg font-bold border transition-colors cursor-pointer flex items-center justify-center ${
                            isCenter
                              ? 'bg-primary text-on-primary border-primary'
                              : st === 'mastered'
                                ? 'bg-tertiary-fixed/35 border-tertiary/45 text-tertiary hover:border-primary'
                                : st !== 'unqueued'
                                  ? 'bg-secondary-fixed/30 border-secondary/35 text-secondary hover:border-primary'
                                  : 'bg-surface-container-low border-on-surface/10 text-on-surface hover:border-primary/45'
                          }`}
                        >
                          {item.char}
                        </button>
                      );
                    })}
                  </div>

                  {hub.items.length > 12 && (
                    <button
                      type="button"
                      onClick={() => setExpandedHubKey(isExpanded ? null : hub.key)}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      {isExpanded
                        ? t('Thu gọn', 'Show fewer')
                        : t(
                            `Xem tất cả ${hub.items.length} chữ`,
                            `View all ${hub.items.length} Kanji`
                          )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
