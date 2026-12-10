'use client';

import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import {
  buildKanjiMindmapForChar,
  getKanjiSrsStatus,
  RADICAL_FAMILIES,
  UnifiedKanjiEntry,
} from '@/lib/kanji-knowledge';
import { useKoto } from '@/context/KotoContext';

export type MindmapMode = 'radial' | 'constellation';
export type EdgeFilter = 'all' | 'radical' | 'phonetic' | 'compound' | 'confusable';

interface KanjiMindmapPanelProps {
  centerChar: string;
  catalog: UnifiedKanjiEntry[];
  filteredCatalog: UnifiedKanjiEntry[];
  onSelectKanji: (char: string) => void;
  onJumpToTab: (tab: 'dissection' | 'strokes' | 'lexicon') => void;
}

interface PositionedNode {
  entry: UnifiedKanjiEntry;
  x: number;
  y: number;
  kind: Exclude<EdgeFilter, 'all'>;
  subLabel?: string;
  compoundWord?: string;
  compoundReading?: string;
  compoundMeaning?: string;
}

const CANVAS_W = 860;
const CANVAS_H = 540;
const CX = CANVAS_W / 2;
const CY = CANVAS_H / 2;

function layoutQuadrantNodes(
  items: {
    entry: UnifiedKanjiEntry;
    subLabel?: string;
    compoundWord?: string;
    compoundReading?: string;
    compoundMeaning?: string;
  }[],
  kind: Exclude<EdgeFilter, 'all'>,
  startDeg: number,
  endDeg: number,
  radiusX: number,
  radiusY: number
): PositionedNode[] {
  const limited = items.slice(0, 6);
  const count = limited.length;
  if (count === 0) return [];
  return limited.map((item, idx) => {
    const ratio = count === 1 ? 0.5 : idx / (count - 1);
    const deg = startDeg + (endDeg - startDeg) * ratio;
    const rad = (deg * Math.PI) / 180;
    const rFactor = count >= 5 && idx % 2 === 1 ? 1.12 : 0.94;
    return {
      entry: item.entry,
      x: CX + Math.cos(rad) * radiusX * rFactor,
      y: CY + Math.sin(rad) * radiusY * rFactor,
      kind,
      subLabel: item.subLabel,
      compoundWord: item.compoundWord,
      compoundReading: item.compoundReading,
      compoundMeaning: item.compoundMeaning,
    };
  });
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
  const [edgeFilter, setEdgeFilter] = useState<EdgeFilter>('all');
  const [trail, setTrail] = useState<string[]>([centerChar]);
  const [expandedHubKey, setExpandedHubKey] = useState<string | null>(null);

  const displayTrail = useMemo(() => {
    if (trail[trail.length - 1] === centerChar) return trail;
    return [...trail.slice(-6), centerChar];
  }, [trail, centerChar]);

  const mindmap = useMemo(
    () => buildKanjiMindmapForChar(centerChar, catalog),
    [centerChar, catalog]
  );

  const navigateCenter = (nextChar: string) => {
    setTrail((prev) => {
      const idx = prev.indexOf(nextChar);
      if (idx !== -1) return prev.slice(0, idx + 1);
      return [...prev.slice(-6), nextChar];
    });
    onSelectKanji(nextChar);
  };

  const positionedNodes = useMemo(() => {
    if (!mindmap) return [];
    const nodes: PositionedNode[] = [];

    if (edgeFilter === 'all' || edgeFilter === 'radical') {
      nodes.push(
        ...layoutQuadrantNodes(
          mindmap.radicalPeers.map((entry) => ({
            entry,
            subLabel: isVi ? entry.meaningVi.split('/')[0] : entry.meaningEn.split('/')[0],
          })),
          'radical',
          198,
          254,
          315,
          195
        )
      );
    }

    if (edgeFilter === 'all' || edgeFilter === 'phonetic') {
      nodes.push(
        ...layoutQuadrantNodes(
          mindmap.phoneticPeers.map((entry) => ({
            entry,
            subLabel: `${entry.onyomi.split('・')[0]}`,
          })),
          'phonetic',
          286,
          342,
          315,
          195
        )
      );
    }

    if (edgeFilter === 'all' || edgeFilter === 'compound') {
      nodes.push(
        ...layoutQuadrantNodes(
          mindmap.compoundBridges.map((b) => ({
            entry: b.partner,
            subLabel: b.compounds[0]?.word,
            compoundWord: b.compounds[0]?.word,
            compoundReading: b.compounds[0]?.reading,
            compoundMeaning: isVi
              ? b.compounds[0]?.meaningVi
              : b.compounds[0]?.meaningEn,
          })),
          'compound',
          18,
          74,
          320,
          195
        )
      );
    }

    if (edgeFilter === 'all' || edgeFilter === 'confusable') {
      nodes.push(
        ...layoutQuadrantNodes(
          mindmap.confusablePeers.map((cp) => ({
            entry: cp.entry,
            subLabel: isVi
              ? cp.entry.meaningVi.split('/')[0]
              : cp.entry.meaningEn.split('/')[0],
          })),
          'confusable',
          106,
          162,
          315,
          195
        )
      );
    }

    return nodes;
  }, [mindmap, edgeFilter, isVi]);

  // Constellation radical hubs built from filteredCatalog
  const constellationHubs = useMemo(() => {
    const groups = new Map<string, UnifiedKanjiEntry[]>();
    for (const item of filteredCatalog) {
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
        const st = getKanjiSrsStatus(it.char, srsCards).status;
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

    // Group remaining smaller radicals into "Other Radicals"
    const restItems: UnifiedKanjiEntry[] = [];
    for (const arr of groups.values()) {
      restItems.push(...arr);
    }
    if (restItems.length > 0) {
      let masteredCount = 0;
      let inSrsCount = 0;
      for (const it of restItems) {
        const st = getKanjiSrsStatus(it.char, srsCards).status;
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
  }, [filteredCatalog, srsCards, isVi, t]);

  if (!mindmap) return null;

  const centerSrs = getKanjiSrsStatus(mindmap.center.char, srsCards);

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

  const isWordInSrs = (word: string) =>
    srsCards.some((c) => c.front === word);

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Mode Switch + Breadcrumb + Quick Actions */}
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
              <span>{t('Sơ đồ tư duy theo chữ', 'Radial Kanji Mindmap')}</span>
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
                  `Toàn cảnh kết nối (${filteredCatalog.length})`,
                  `Curriculum Constellation (${filteredCatalog.length})`
                )}
              </span>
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
          {/* Branch Layer Filter + Legend */}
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
                'Bấm vào nút chữ bất kỳ để xoay tâm sơ đồ và khám phá dây chuyền Kanji.',
                'Click any connected Kanji node to re-center the mindmap.'
              )}
            </div>
          </div>

          {/* Desktop Interactive Radial SVG + Nodes Canvas */}
          <div className="hidden lg:block bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 overflow-hidden">
            <div className="relative mx-auto" style={{ width: CANVAS_W, height: CANVAS_H }}>
              {/* Quadrant Annotations */}
              <div className="absolute top-2 left-3 text-xs font-semibold text-primary">
                {t(`Cùng bộ thủ · ${mindmap.center.radicalNormalized}`, `Shared Radical · ${mindmap.center.radicalNormalized}`)}
              </div>
              <div className="absolute top-2 right-3 text-xs font-semibold text-secondary text-right">
                {mindmap.center.phoneticFamily
                  ? t(
                      `Chuỗi thanh phù · ${mindmap.center.phoneticFamily.primitive} (${mindmap.center.phoneticFamily.onyomi})`,
                      `Phonetic Series · ${mindmap.center.phoneticFamily.primitive} (${mindmap.center.phoneticFamily.onyomi})`
                    )
                  : t('Chuỗi đồng âm / Thanh phù', 'Phonetic Series')}
              </div>
              <div className="absolute bottom-2 left-3 text-xs font-semibold text-amber-700">
                {t('Cặp dễ nhầm lẫn (類似漢字)', 'Confusable Twins (類似漢字)')}
              </div>
              <div className="absolute bottom-2 right-3 text-xs font-semibold text-tertiary text-right">
                {t('Cầu nối từ ghép (熟語ネットワーク)', 'Compound Vocabulary Bridges')}
              </div>

              {/* Curved SVG Connector Layer */}
              <svg
                width={CANVAS_W}
                height={CANVAS_H}
                viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
                className="absolute inset-0 pointer-events-none"
              >
                <ellipse
                  cx={CX}
                  cy={CY}
                  rx={290}
                  ry={180}
                  fill="none"
                  stroke="#8f706b"
                  strokeOpacity={0.14}
                  strokeDasharray="4 5"
                />
                {positionedNodes.map((node) => {
                  const mx = (CX + node.x) / 2;
                  const my = CY + (node.y - CY) * 0.35;
                  return (
                    <path
                      key={`edge-${node.kind}-${node.entry.char}`}
                      d={`M ${CX} ${CY} Q ${mx} ${my} ${node.x} ${node.y}`}
                      fill="none"
                      stroke={edgeColorHex(node.kind)}
                      strokeOpacity={0.38}
                      strokeWidth={1.8}
                    />
                  );
                })}
              </svg>

              {/* Center Focal Node */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 w-40 rounded-xl bg-surface-container-lowest border-2 border-primary p-3 text-center shadow-sm z-20"
                style={{ left: CX, top: CY }}
              >
                <div className="text-[11px] font-mono text-outline tabular-nums">
                  {mindmap.center.jlpt} · {mindmap.center.strokes} {t('nét', 'str')}
                </div>
                <div className="font-serif text-5xl font-bold text-primary my-1">
                  {mindmap.center.char}
                </div>
                <div className="text-xs font-bold text-on-surface truncate">
                  {isVi ? mindmap.center.meaningVi : mindmap.center.meaningEn}
                </div>
                <div className="text-[11px] text-outline truncate mt-0.5">
                  {mindmap.center.onyomi} · {mindmap.center.kunyomi}
                </div>
                <div className="mt-2 flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      speakJapanese(
                        mindmap.center.compounds[0]?.word ?? mindmap.center.char
                      )
                    }
                    className="p-1.5 rounded-md bg-surface-container-low text-secondary hover:text-primary cursor-pointer"
                    title={t('Nghe phát âm', 'Play audio')}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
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
                        jlpt: mindmap.center.jlpt,
                        context: isVi
                          ? mindmap.center.mnemonicVi
                          : mindmap.center.mnemonicEn,
                        lesson: mindmap.center.lesson,
                        kind: 'kanji',
                      })
                    }
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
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

              {/* Satellite Nodes */}
              {positionedNodes.map((node) => {
                const st = getKanjiSrsStatus(node.entry.char, srsCards).status;
                const borderStyle =
                  node.kind === 'radical'
                    ? 'border-primary/35 hover:border-primary'
                    : node.kind === 'phonetic'
                      ? 'border-secondary/35 hover:border-secondary'
                      : node.kind === 'compound'
                        ? 'border-tertiary/40 hover:border-tertiary'
                        : 'border-amber-600/40 hover:border-amber-700';

                return (
                  <button
                    key={`node-${node.kind}-${node.entry.char}`}
                    type="button"
                    onClick={() => navigateCenter(node.entry.char)}
                    style={{ left: node.x, top: node.y }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[104px] max-w-[132px] px-2.5 py-2 rounded-lg bg-surface-container-lowest border transition-transform hover:scale-105 cursor-pointer text-center z-10 ${borderStyle}`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="font-serif text-xl font-bold text-on-surface">
                        {node.entry.char}
                      </span>
                      {st === 'mastered' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-tertiary shrink-0" />
                      )}
                    </div>
                    {node.subLabel && (
                      <div className="text-[11px] font-medium text-on-surface-variant truncate mt-0.5">
                        {node.subLabel}
                      </div>
                    )}
                    <div className="text-[10px] font-mono text-outline tabular-nums">
                      {node.entry.jlpt}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile/Tablet + Detailed 4-Branch Relationship Explorer */}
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
                    'Chưa có từ ghép liên kết chéo với chữ khác trong tập bài học đã tải.',
                    'No cross-character compound bridges in the loaded packs yet.'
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
                          <span className="w-8 h-8 rounded-xs bg-surface-container-lowest border border-on-surface/10 flex items-center justify-center font-serif text-lg font-bold text-tertiary group-hover:border-primary">
                            {bridge.partner.char}
                          </span>
                          <div>
                            <div className="text-xs font-bold text-on-surface group-hover:text-primary">
                              {isVi ? bridge.partner.meaningVi : bridge.partner.meaningEn}
                            </div>
                            <div className="text-[11px] text-outline">
                              {bridge.partner.jlpt} · {t('Bấm để đặt làm tâm', 'Focus node')}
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
                                <div className="flex items-baseline gap-2">
                                  <span className="font-serif text-sm font-bold text-on-surface">
                                    {comp.word}
                                  </span>
                                  {showFurigana && (
                                    <span className="text-xs text-outline">
                                      {comp.reading}
                                    </span>
                                  )}
                                  {showRomaji && comp.romaji && (
                                    <span className="text-[11px] font-mono text-outline">
                                      {comp.romaji}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-on-surface-variant truncate">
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
                                      bridge.partner.jlpt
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
                  {mindmap.radicalPeers.map((peer) => (
                    <button
                      key={`rad-${peer.char}`}
                      type="button"
                      onClick={() => navigateCenter(peer.char)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-container-low border border-primary/20 hover:border-primary text-xs cursor-pointer"
                    >
                      <span className="font-serif text-base font-bold text-primary">
                        {peer.char}
                      </span>
                      <span className="text-on-surface-variant truncate max-w-[110px]">
                        {(isVi ? peer.meaningVi : peer.meaningEn).split('/')[0]}
                      </span>
                    </button>
                  ))}
                  {mindmap.phoneticPeers.map((peer) => (
                    <button
                      key={`pho-${peer.char}`}
                      type="button"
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
                      {mindmap.confusablePeers.map((cp) => (
                        <button
                          key={`conf-${cp.entry.char}`}
                          type="button"
                          onClick={() => navigateCenter(cp.entry.char)}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-surface-container-low border border-amber-600/30 hover:border-amber-700 text-xs cursor-pointer"
                        >
                          <span className="font-serif text-lg font-bold text-on-surface">
                            {cp.entry.char}
                          </span>
                          <span className="text-on-surface-variant">
                            {(isVi ? cp.entry.meaningVi : cp.entry.meaningEn).split('/')[0]}
                          </span>
                        </button>
                      ))}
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
                `Bản đồ chòm sao theo Bộ thủ · ${constellationHubs.length} nhóm (${filteredCatalog.length} chữ Kanji)`,
                `Radical Constellation Map · ${constellationHubs.length} hubs (${filteredCatalog.length} Kanji)`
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
                {t('Bấm vào chữ bất kỳ để mở Sơ đồ tư duy', 'Click any Kanji to open Radial Mindmap')}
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
                      const st = getKanjiSrsStatus(item.char, srsCards).status;
                      const isCenter = item.char === centerChar;
                      return (
                        <button
                          key={item.char}
                          type="button"
                          onClick={() => {
                            navigateCenter(item.char);
                            setMode('radial');
                          }}
                          title={`${item.char} — ${isVi ? item.meaningVi : item.meaningEn} (${item.jlpt})`}
                          className={`w-9 h-9 rounded-sm font-serif text-lg font-bold border transition-colors cursor-pointer flex items-center justify-center ${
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
                      onClick={() =>
                        setExpandedHubKey(isExpanded ? null : hub.key)
                      }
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
