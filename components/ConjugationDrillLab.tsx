'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import {
  buildConjugationDrillQuestion,
  CONJUGATION_FORM_LABELS,
  ConjugationDrillQuestion,
  ConjugationTargetForm,
  ConjugationWordGroup,
  CORE_FIVE_FORMS,
  filterConjugationItems,
  getSupportedTargetForms,
  isTypedConjugationMatch,
  PARTICLE_DRILL_BANK,
  ParticleDrillItem,
  VERB_TARGET_FORMS,
} from '@/lib/minna/conjugation-engine';

const SPRINT_STORAGE_KEY = 'koto_dojo_best_sprint_v1';

const N5_MIX_FORMS: ConjugationTargetForm[] = ['te', 'nai', 'ta', 'dict'];
const N4_MIX_FORMS: ConjugationTargetForm[] = [
  'te',
  'nai',
  'ta',
  'dict',
  'potential',
  'volitional',
  'passive',
  'causative',
];

type DojoMode = 'targeted' | 'sprint-60s' | 'particles';
type ScopeMode = 'all' | 'n5' | 'n4' | 'n3' | 'n2' | 'n1' | 'up-to-lesson';

interface SprintWrongEntry {
  prompt: string;
  chosen: string;
  expected: string;
  note: string;
}

interface ConjugationDrillLabProps {
  defaultLessonNumber?: number;
  compactHeader?: boolean;
}

export function ConjugationDrillLab({
  defaultLessonNumber,
  compactHeader = false,
}: ConjugationDrillLabProps) {
  const { activeLessonNumber, speakJapanese, addSrsCard, recordSkillMistake, uiLocale, t } =
    useKoto();
  const isVi = uiLocale === 'vi';
  const effectiveLesson = defaultLessonNumber ?? activeLessonNumber;

  const [dojoMode, setDojoMode] = useState<DojoMode>('targeted');
  const [scopeMode, setScopeMode] = useState<ScopeMode>(
    defaultLessonNumber ? 'up-to-lesson' : 'all'
  );
  const [groupFilter, setGroupFilter] = useState<'all' | 'verbs' | 'adj' | ConjugationWordGroup>(
    'all'
  );
  const [formFilter, setFormFilter] = useState<'mix' | 'mix-n4' | ConjugationTargetForm>('mix');
  const [inputMode, setInputMode] = useState<'choice' | 'type'>('choice');

  const pool = useMemo(
    () =>
      filterConjugationItems({
        groupFilter,
        levelFilter:
          scopeMode === 'n5'
            ? 'N5'
            : scopeMode === 'n4'
              ? 'N4'
              : scopeMode === 'n3'
                ? 'N3'
                : scopeMode === 'n2'
                  ? 'N2'
                  : scopeMode === 'n1'
                    ? 'N1'
                    : 'all',
        maxLesson:
          scopeMode === 'up-to-lesson' ? Math.max(8, effectiveLesson) : undefined,
      }),
    [groupFilter, scopeMode, effectiveLesson]
  );

  const pickQuestion = useCallback(
    (
      items = pool,
      targetOverride: 'mix' | 'mix-n4' | ConjugationTargetForm = formFilter,
      avoidId?: string
    ): ConjugationDrillQuestion => {
      const safeItems = items.length > 0 ? items : filterConjugationItems({ groupFilter: 'all' });
      const filteredForForm =
        targetOverride === 'potential' ||
        targetOverride === 'volitional' ||
        targetOverride === 'passive' ||
        targetOverride === 'causative' ||
        targetOverride === 'mix-n4'
          ? safeItems.filter((it) => it.group === 'group1' || it.group === 'group2' || it.group === 'group3')
          : safeItems;

      const workingPool = filteredForForm.length > 0 ? filteredForForm : safeItems;
      const candidates =
        avoidId && workingPool.length > 1
          ? workingPool.filter((it) => it.id !== avoidId)
          : workingPool;
      const chosenItem = candidates[Math.floor(Math.random() * candidates.length)] ?? workingPool[0];
      const supported = getSupportedTargetForms(chosenItem);

      let chosenForm: ConjugationTargetForm = 'te';
      if (targetOverride === 'mix') {
        const mixPool = N5_MIX_FORMS.filter((f) => supported.includes(f));
        chosenForm = mixPool[Math.floor(Math.random() * mixPool.length)] ?? 'te';
      } else if (targetOverride === 'mix-n4') {
        const mixPool = N4_MIX_FORMS.filter((f) => supported.includes(f));
        chosenForm = mixPool[Math.floor(Math.random() * mixPool.length)] ?? 'potential';
      } else {
        chosenForm = supported.includes(targetOverride) ? targetOverride : 'te';
      }

      const fromForm: ConjugationTargetForm = chosenForm === 'masu' ? 'dict' : 'masu';
      return buildConjugationDrillQuestion(chosenItem, chosenForm, fromForm);
    },
    [pool, formFilter]
  );

  const [question, setQuestion] = useState<ConjugationDrillQuestion>(() => pickQuestion());
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [typedSubmitted, setTypedSubmitted] = useState(false);
  const [typedCorrect, setTypedCorrect] = useState(false);

  const [totalAttempts, setTotalAttempts] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [streak, setStreak] = useState(0);

  // Sprint 60s State
  const [sprintRunning, setSprintRunning] = useState(false);
  const [sprintFinished, setSprintFinished] = useState(false);
  const [sprintSecondsLeft, setSprintSecondsLeft] = useState(60);
  const [sprintScore, setSprintScore] = useState(0);
  const [sprintCombo, setSprintCombo] = useState(0);
  const [sprintBestCombo, setSprintBestCombo] = useState(0);
  const [sprintAnsweredCount, setSprintAnsweredCount] = useState(0);
  const [sprintCorrectCount, setSprintCorrectCount] = useState(0);
  const [sprintFlash, setSprintFlash] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [sprintWrongList, setSprintWrongList] = useState<SprintWrongEntry[]>([]);
  const [bestSprintScore, setBestSprintScore] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      return Number(window.localStorage.getItem(SPRINT_STORAGE_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  });

  const sprintTimeoutRef = useRef<number | null>(null);

  // Particle Dojo State
  const filteredParticles = useMemo<ParticleDrillItem[]>(() => {
    const base = PARTICLE_DRILL_BANK.filter((pt) => {
      if (scopeMode === 'n5') return pt.jlpt === 'N5';
      if (scopeMode === 'n4') return pt.jlpt === 'N4';
      if (scopeMode === 'n3') return pt.jlpt === 'N3';
      if (scopeMode === 'n2') return pt.jlpt === 'N2';
      if (scopeMode === 'n1') return pt.jlpt === 'N1';
      if (scopeMode === 'up-to-lesson') return pt.lesson <= Math.max(10, effectiveLesson);
      return true;
    });
    return base.length > 0 ? base : PARTICLE_DRILL_BANK;
  }, [scopeMode, effectiveLesson]);

  const [particleIdx, setParticleIdx] = useState(0);
  const [particlePickedIdx, setParticlePickedIdx] = useState<number | null>(null);

  const safeParticleIdx = Math.min(particleIdx, Math.max(0, filteredParticles.length - 1));
  const activeParticle = filteredParticles[safeParticleIdx] ?? PARTICLE_DRILL_BANK[0];

  useEffect(() => {
    if (!sprintRunning) return;
    const timer = window.setInterval(() => {
      setSprintSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setSprintRunning(false);
          setSprintFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sprintRunning]);

  useEffect(() => {
    return () => {
      if (sprintTimeoutRef.current !== null) {
        window.clearTimeout(sprintTimeoutRef.current);
      }
    };
  }, []);

  const refreshQuestion = (
    nextGroup: 'all' | 'verbs' | 'adj' | ConjugationWordGroup = groupFilter,
    nextForm: 'mix' | 'mix-n4' | ConjugationTargetForm = formFilter,
    nextScope: ScopeMode = scopeMode
  ) => {
    const nextPool = filterConjugationItems({
      groupFilter: nextGroup,
      levelFilter:
        nextScope === 'n5'
          ? 'N5'
          : nextScope === 'n4'
            ? 'N4'
            : nextScope === 'n3'
              ? 'N3'
              : nextScope === 'n2'
                ? 'N2'
                : nextScope === 'n1'
                  ? 'N1'
                  : 'all',
      maxLesson: nextScope === 'up-to-lesson' ? Math.max(8, effectiveLesson) : undefined,
    });
    setQuestion(pickQuestion(nextPool, nextForm, question.item.id));
    setSelectedIdx(null);
    setTypedAnswer('');
    setTypedSubmitted(false);
    setTypedCorrect(false);
  };

  const startSprintRound = () => {
    if (sprintTimeoutRef.current !== null) {
      window.clearTimeout(sprintTimeoutRef.current);
      sprintTimeoutRef.current = null;
    }
    setSprintSecondsLeft(60);
    setSprintScore(0);
    setSprintCombo(0);
    setSprintBestCombo(0);
    setSprintAnsweredCount(0);
    setSprintCorrectCount(0);
    setSprintWrongList([]);
    setSprintFlash('idle');
    setSprintFinished(false);
    setSprintRunning(true);
    setSelectedIdx(null);
    refreshQuestion(groupFilter, formFilter, scopeMode);
  };

  const handleSprintPick = (idx: number) => {
    if (!sprintRunning || selectedIdx !== null) return;
    setSelectedIdx(idx);
    const ok = idx === question.correctIdx;
    setSprintAnsweredCount((c) => c + 1);
    setTotalAttempts((c) => c + 1);

    if (ok) {
      const nextCombo = sprintCombo + 1;
      const multiplier = nextCombo >= 10 ? 3 : nextCombo >= 5 ? 2 : 1;
      const nextScore = sprintScore + 100 * multiplier;
      setSprintCombo(nextCombo);
      setSprintBestCombo((best) => Math.max(best, nextCombo));
      setSprintScore(nextScore);
      if (nextScore > bestSprintScore) {
        setBestSprintScore(nextScore);
        try {
          window.localStorage.setItem(SPRINT_STORAGE_KEY, String(nextScore));
        } catch {
          // Ignore storage error
        }
      }
      setSprintCorrectCount((c) => c + 1);
      setTotalCorrect((c) => c + 1);
      setStreak((s) => s + 1);
      setSprintFlash('ok');
    } else {
      setSprintCombo(0);
      setStreak(0);
      setSprintFlash('bad');
      recordSkillMistake({
        key: `dojo-conj-${question.item.id}-${question.targetForm}`,
        front: `${question.promptWord.display} → ${question.expected.display}`,
        reading: `${question.promptWord.kana} → ${question.expected.kana}`,
        meaning: `${isVi ? question.item.meaningVi : question.item.meaningEn} (${CONJUGATION_FORM_LABELS[question.targetForm].jp})`,
        jlpt: question.item.jlpt,
        lesson: question.item.lesson,
        kind: 'grammar',
        context: isVi ? question.ruleExplanationVi : question.ruleExplanationEn,
        silent: true,
      });
      setSprintWrongList((prev) => [
        ...prev.slice(-14),
        {
          prompt: `${question.promptWord.display} → ${CONJUGATION_FORM_LABELS[question.targetForm].jp}`,
          chosen: question.options[idx] ?? '—',
          expected: question.expected.display,
          note: isVi ? question.item.ruleTagVi : question.item.ruleTagEn,
        },
      ]);
    }

    sprintTimeoutRef.current = window.setTimeout(() => {
      setSprintFlash('idle');
      refreshQuestion();
    }, ok ? 260 : 620);
  };

  const isAnswered = inputMode === 'choice' ? selectedIdx !== null : typedSubmitted;
  const isCurrentCorrect =
    inputMode === 'choice'
      ? selectedIdx === question.correctIdx
      : typedSubmitted && typedCorrect;

  const handleChoicePick = (idx: number) => {
    if (dojoMode === 'sprint-60s') {
      handleSprintPick(idx);
      return;
    }
    if (selectedIdx !== null) return;
    setSelectedIdx(idx);
    const ok = idx === question.correctIdx;
    setTotalAttempts((c) => c + 1);
    if (ok) {
      setTotalCorrect((c) => c + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
      recordSkillMistake({
        key: `dojo-conj-${question.item.id}-${question.targetForm}`,
        front: `${question.promptWord.display} → ${question.expected.display}`,
        reading: `${question.promptWord.kana} → ${question.expected.kana}`,
        meaning: `${isVi ? question.item.meaningVi : question.item.meaningEn} (${CONJUGATION_FORM_LABELS[question.targetForm].jp})`,
        jlpt: question.item.jlpt,
        lesson: question.item.lesson,
        kind: 'grammar',
        context: isVi ? question.ruleExplanationVi : question.ruleExplanationEn,
      });
    }
    speakJapanese(question.expected.display);
  };

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typedSubmitted || !typedAnswer.trim()) return;
    const ok = isTypedConjugationMatch(typedAnswer, question.expected);
    setTypedSubmitted(true);
    setTypedCorrect(ok);
    setTotalAttempts((c) => c + 1);
    if (ok) {
      setTotalCorrect((c) => c + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
      recordSkillMistake({
        key: `dojo-conj-${question.item.id}-${question.targetForm}`,
        front: `${question.promptWord.display} → ${question.expected.display}`,
        reading: `${question.promptWord.kana} → ${question.expected.kana}`,
        meaning: `${isVi ? question.item.meaningVi : question.item.meaningEn} (${CONJUGATION_FORM_LABELS[question.targetForm].jp})`,
        jlpt: question.item.jlpt,
        lesson: question.item.lesson,
        kind: 'grammar',
        context: isVi ? question.ruleExplanationVi : question.ruleExplanationEn,
      });
    }
    speakJapanese(question.expected.display);
  };

  const handleParticlePick = (idx: number) => {
    if (particlePickedIdx !== null) return;
    setParticlePickedIdx(idx);
    const ok = idx === activeParticle.correctIdx;
    setTotalAttempts((c) => c + 1);
    const fullSentence = `${activeParticle.promptBefore}${activeParticle.options[activeParticle.correctIdx]}${activeParticle.promptAfter}`;
    if (ok) {
      setTotalCorrect((c) => c + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
      recordSkillMistake({
        key: `dojo-particle-${activeParticle.id}`,
        front: fullSentence,
        reading: activeParticle.options[activeParticle.correctIdx] ?? '',
        meaning: isVi ? activeParticle.meaningVi : activeParticle.meaningEn,
        jlpt: activeParticle.jlpt,
        lesson: effectiveLesson,
        kind: 'grammar',
        context: isVi ? activeParticle.explanationVi : activeParticle.explanationEn,
      });
    }
    speakJapanese(fullSentence);
  };

  const accuracyPct =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  const paradigmForms: ConjugationTargetForm[] =
    question.item.group === 'i-adj' || question.item.group === 'na-adj'
      ? CORE_FIVE_FORMS
      : VERB_TARGET_FORMS.filter((f) => Boolean(question.item.forms[f]));

  return (
    <div className="space-y-5">
      {/* Control Toolbar */}
      <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-primary font-bold">
              {t('活用道場 · Dojo Chia Thể & Trợ Từ N5–N1', '活用道場 · N5–N1 Conjugation & Particle Dojo')}
            </div>
            {!compactHeader && (
              <h2 className="font-serif text-xl font-bold text-on-surface mt-0.5">
                {t('Phòng Luyện Chia Thể Động Từ & Phản Xạ Trợ Từ', 'Verb Inflection & Particle Sprint Dojo')}
              </h2>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums">
            <div className="px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10 inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-primary" />
              <span>{t('Chuỗi:', 'Streak:')}</span>
              <strong className="text-primary">{streak}</strong>
            </div>
            <div className="px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/10">
              {t('Chính xác:', 'Accuracy:')}{' '}
              <strong className="text-tertiary">
                {totalCorrect}/{totalAttempts} ({accuracyPct}%)
              </strong>
            </div>
            {bestSprintScore > 0 && (
              <div className="px-3 py-1.5 rounded-md bg-secondary-fixed/25 border border-secondary/25 inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-secondary" />
                <span>{t('Kỷ lục 60s:', '60s Best:')}</span>
                <strong className="text-secondary">{bestSprintScore}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Dojo Mode Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-md bg-surface-container border border-on-surface/10 w-fit">
          <button
            type="button"
            onClick={() => {
              setSprintRunning(false);
              setDojoMode('targeted');
            }}
            className={`px-3 py-1.5 rounded-sm text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              dojoMode === 'targeted'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t('Chia thể 9 dạng', '9-Form Drill')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDojoMode('sprint-60s');
              setInputMode('choice');
            }}
            className={`px-3 py-1.5 rounded-sm text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              dojoMode === 'sprint-60s'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>{t('Phản xạ 60 giây', '60s Sprint')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSprintRunning(false);
              setDojoMode('particles');
            }}
            className={`px-3 py-1.5 rounded-sm text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              dojoMode === 'particles'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{t('Đấu trường Trợ từ', 'Particle Dojo')}</span>
          </button>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Scope Filter */}
          <div className="space-y-1">
            <div className="text-[10px] font-mono uppercase text-outline">
              {t('Phạm vi bài học', 'Curriculum Scope')}
            </div>
            <select
              value={scopeMode}
              onChange={(e) => {
                const next = e.target.value as ScopeMode;
                setScopeMode(next);
                setParticleIdx(0);
                setParticlePickedIdx(null);
                refreshQuestion(groupFilter, formFilter, next);
              }}
              className="w-full px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface outline-none focus:border-primary"
            >
              <option value="all">{t('Toàn bộ N5–N1 (L04–102)', 'All N5–N1 (L04–102)')}</option>
              <option value="n5">{t('Chỉ N5 (Bài 04–25)', 'N5 Core Only (L04–25)')}</option>
              <option value="n4">{t('Chỉ N4 Unit 6–10 (Bài 26–50)', 'N4 Unit 6–10 Only (L26–50)')}</option>
              <option value="n3">{t('Chỉ N3 Trung cấp Unit 11–15 (Bài 51–74)', 'N3 Chūkyū Unit 11–15 (L51–74)')}</option>
              <option value="n2">{t('Chỉ N2 Thượng trung cấp Unit 16–19 (Bài 75–90)', 'N2 Jōkyū Unit 16–19 (L75–90)')}</option>
              <option value="n1">{t('Chỉ N1 Cao cấp Unit 20–22 (Bài 91–102)', 'N1 Mastery Unit 20–22 (L91–102)')}</option>
              <option value="up-to-lesson">
                {t(`Theo tiến độ (Đến Bài ${Math.max(8, effectiveLesson)})`, `Up to Lesson ${Math.max(8, effectiveLesson)}`)}
              </option>
            </select>
          </div>

          {dojoMode !== 'particles' && (
            <>
              {/* Group Filter */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-outline">
                  {t('Nhóm từ luyện tập', 'Word Class')}
                </div>
                <select
                  value={groupFilter}
                  onChange={(e) => {
                    const next = e.target.value as 'all' | 'verbs' | 'adj' | ConjugationWordGroup;
                    setGroupFilter(next);
                    refreshQuestion(next, formFilter, scopeMode);
                  }}
                  className="w-full px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface outline-none focus:border-primary"
                >
                  <option value="all">{t('Tất cả (Động từ & Tính từ)', 'All (Verbs & Adjectives)')}</option>
                  <option value="verbs">{t('Chỉ Động từ (Nhóm I · II · III)', 'Verbs Only (G1 · G2 · G3)')}</option>
                  <option value="group1">{t('Động từ Nhóm I (五段)', 'Group I Verbs (Godan)')}</option>
                  <option value="group2">{t('Động từ Nhóm II (一段)', 'Group II Verbs (Ichidan)')}</option>
                  <option value="group3">{t('Động từ Nhóm III (する・来る)', 'Group III (Irregular)')}</option>
                  <option value="adj">{t('Chỉ Tính từ (い & な)', 'Adjectives Only (い & な)')}</option>
                </select>
              </div>

              {/* Target Form Filter */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-outline">
                  {t('Thể mục tiêu', 'Target Form')}
                </div>
                <select
                  value={formFilter}
                  onChange={(e) => {
                    const next = e.target.value as 'mix' | 'mix-n4' | ConjugationTargetForm;
                    setFormFilter(next);
                    refreshQuestion(groupFilter, next, scopeMode);
                  }}
                  className="w-full px-3 py-1.5 rounded-md bg-surface-container-low border border-on-surface/15 text-xs font-semibold text-on-surface outline-none focus:border-primary"
                >
                  <option value="mix">{t('Trộn 4 thể N5 (て・ない・た・辞書)', 'N5 Core Mix (て・ない・た・辞書)')}</option>
                  <option value="mix-n4">{t('Trộn toàn bộ 8 thể N5+N4 (Khả năng·Ý chí·Bị động·Sai khiến)', 'Full N5+N4 Verb Mix (9 Forms)')}</option>
                  <option value="potential">{t('Thể Khả năng (可能形 · N4 L27)', 'Potential Form (可能形)')}</option>
                  <option value="volitional">{t('Thể Ý chí (意向形 · N4 L31)', 'Volitional Form (意向形)')}</option>
                  <option value="passive">{t('Thể Bị động (受身形 · N4 L37)', 'Passive Form (受身形)')}</option>
                  <option value="causative">{t('Thể Sai khiến (使役形 · N4 L48)', 'Causative Form (使役形)')}</option>
                  <option value="te">{t('Thể て (て形)', 'Te-form (て形)')}</option>
                  <option value="nai">{t('Thể ない (Phủ định ngắn)', 'Nai-form (ない形)')}</option>
                  <option value="ta">{t('Thể た (Quá khứ ngắn)', 'Ta-form (た形)')}</option>
                  <option value="dict">{t('Thể Từ điển (辞書形)', 'Dictionary Form (辞書形)')}</option>
                  <option value="masu">{t('Thể lịch sự (ます)', 'Polite Form (ます形)')}</option>
                </select>
              </div>

              {/* Input Mode */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-outline">
                  {t('Chế độ trả lời', 'Answer Mode')}
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-surface-container border border-on-surface/10">
                  <button
                    type="button"
                    onClick={() => {
                      setInputMode('choice');
                      setSelectedIdx(null);
                      setTypedSubmitted(false);
                    }}
                    className={`py-1 px-2 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      inputMode === 'choice'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {t('4 Lựa chọn', '4 Choices')}
                  </button>
                  <button
                    type="button"
                    disabled={dojoMode === 'sprint-60s'}
                    onClick={() => {
                      setInputMode('type');
                      setSelectedIdx(null);
                      setTypedSubmitted(false);
                    }}
                    className={`py-1 px-2 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-45 ${
                      inputMode === 'type'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {t('Tự gõ Kana', 'Type Answer')}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mode 3: Particle Dojo */}
      {dojoMode === 'particles' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-outline-variant/15 pb-3">
              <div className="text-xs font-mono text-secondary font-bold">
                {activeParticle.jlpt} · L{String(activeParticle.lesson).padStart(2, '0')} ·{' '}
                {isVi ? activeParticle.patternTag : activeParticle.patternTagEn}
              </div>
              <span className="text-xs font-mono text-outline tabular-nums">
                {safeParticleIdx + 1} / {filteredParticles.length}
              </span>
            </div>

            <div className="p-5 rounded-lg bg-surface-container-low border border-outline-variant/20 space-y-2">
              <div className="font-serif text-2xl font-bold text-on-surface leading-relaxed">
                {activeParticle.promptBefore}
                <span className="inline-block min-w-14 mx-1.5 px-2 py-0.5 rounded-sm bg-surface-container-lowest border border-primary/50 text-center text-primary">
                  {particlePickedIdx !== null
                    ? activeParticle.options[particlePickedIdx]
                    : '（ ？ ）'}
                </span>
                {activeParticle.promptAfter}
              </div>
              <div className="text-xs font-mono text-outline">{activeParticle.kanaReading}</div>
              <div className="text-xs text-on-surface-variant">
                {isVi ? activeParticle.meaningVi : activeParticle.meaningEn}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {activeParticle.options.map((opt, idx) => {
                const picked = particlePickedIdx === idx;
                const isRight = idx === activeParticle.correctIdx;
                let cls =
                  'bg-surface-container-low border-on-surface/15 text-on-surface hover:border-primary/50';
                if (particlePickedIdx !== null) {
                  if (isRight) cls = 'bg-tertiary-fixed/45 border-tertiary text-tertiary';
                  else if (picked) cls = 'bg-error-container/50 border-error text-on-error-container';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={particlePickedIdx !== null}
                    onClick={() => handleParticlePick(idx)}
                    className={`p-3.5 rounded-md border font-serif text-lg font-bold flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span>{opt}</span>
                    {particlePickedIdx !== null && isRight && (
                      <CheckCircle2 className="w-4 h-4 text-tertiary shrink-0" />
                    )}
                    {particlePickedIdx !== null && picked && !isRight && (
                      <XCircle className="w-4 h-4 text-error shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {particlePickedIdx !== null && (
              <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant/20 space-y-3">
                <p className="text-xs text-on-surface leading-relaxed">
                  {isVi ? activeParticle.explanationVi : activeParticle.explanationEn}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setParticleIdx((i) => (i + 1) % filteredParticles.length);
                      setParticlePickedIdx(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                  >
                    <span>{t('Câu trợ từ tiếp theo', 'Next Particle')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="lg:col-span-4 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-outline">
              {t('Danh sách bẫy trợ từ', 'Particle Contrast Queue')}
            </div>
            <div className="space-y-1.5 max-h-[380px] overflow-y-auto">
              {filteredParticles.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setParticleIdx(idx);
                    setParticlePickedIdx(null);
                  }}
                  className={`w-full p-2.5 rounded-md border text-left text-xs cursor-pointer transition-colors ${
                    safeParticleIdx === idx
                      ? 'bg-primary-fixed/30 border-primary/50 text-on-surface font-semibold'
                      : 'bg-surface-container-low border-outline-variant/20 text-on-surface-variant'
                  }`}
                >
                  <div className="font-mono text-[10px] text-primary font-bold">
                    {item.jlpt} · L{String(item.lesson).padStart(2, '0')}
                  </div>
                  <div className="mt-0.5 truncate">
                    {isVi ? item.patternTag : item.patternTagEn}
                  </div>
                </button>
              ))}
            </div>
          </aside>
        </div>
      ) : dojoMode === 'sprint-60s' && !sprintRunning ? (
        /* Mode 2 Intro / Summary Card */
        <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 sm:p-8 space-y-5">
          {sprintFinished ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant/15 pb-4">
                <div>
                  <div className="text-[11px] font-mono uppercase text-primary font-bold">
                    {t('KẾT THÚC HIỆP SPRINT 60 GIÂY', '60-SECOND SPRINT COMPLETE')}
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-on-surface mt-1">
                    {t(`Tổng điểm: ${sprintScore}`, `Total Score: ${sprintScore}`)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={startSprintRound}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t('Chạy hiệp mới (60s)', 'Run Another 60s Sprint')}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                <div className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10">
                  <div className="text-[10px] uppercase text-outline">{t('Số câu đã làm', 'Answered')}</div>
                  <div className="text-xl font-bold text-on-surface mt-1">{sprintAnsweredCount}</div>
                </div>
                <div className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10">
                  <div className="text-[10px] uppercase text-outline">{t('Tỷ lệ đúng', 'Accuracy')}</div>
                  <div className="text-xl font-bold text-tertiary mt-1">
                    {sprintAnsweredCount > 0
                      ? Math.round((sprintCorrectCount / sprintAnsweredCount) * 100)
                      : 0}
                    %
                  </div>
                </div>
                <div className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10">
                  <div className="text-[10px] uppercase text-outline">{t('Combo cao nhất', 'Best Combo')}</div>
                  <div className="text-xl font-bold text-primary mt-1">{sprintBestCombo}x</div>
                </div>
                <div className="p-3.5 rounded-md bg-surface-container-low border border-on-surface/10">
                  <div className="text-[10px] uppercase text-outline">{t('Kỷ lục cá nhân', 'Personal Best')}</div>
                  <div className="text-xl font-bold text-secondary mt-1">{bestSprintScore}</div>
                </div>
              </div>

              {sprintWrongList.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-mono uppercase text-error font-bold">
                    {t(`Cần ôn lại (${sprintWrongList.length})`, `Review Slips (${sprintWrongList.length})`)}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {sprintWrongList.map((w, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-md bg-error-container/25 border border-error/25 text-xs space-y-1"
                      >
                        <div className="font-serif font-bold text-on-surface">{w.prompt}</div>
                        <div className="flex items-center gap-2">
                          <span className="line-through text-error">{w.chosen}</span>
                          <span className="text-tertiary font-bold">→ {w.expected}</span>
                        </div>
                        <div className="text-[11px] text-outline">{w.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="text-[11px] font-mono uppercase text-primary font-bold">
                  {t('CHẾ ĐỘ PHẢN XẠ NHANH N5 → N4', 'HIGH-SPEED REFLEX MODE N5 → N4')}
                </div>
                <h3 className="font-serif text-2xl font-bold text-on-surface">
                  {t('Dojo Phản Xạ Chia Thể 60 Giây', '60-Second Conjugation Sprint')}
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  {t(
                    'Trả lời liên tiếp càng nhanh càng tốt trong 60 giây. Đạt chuỗi 5 câu đúng để nhân x2 điểm, chuỗi 10 câu để nhân x3 điểm! Bạn có thể chọn lọc N4 (Khả năng, Ý chí, Bị động, Sai khiến) ở thanh trên trước khi bấm bắt đầu.',
                    'Answer as many conjugations as possible in 60 seconds. Hit a 5x streak for 2× points and 10x streak for 3× points! Adjust your N5/N4 filter above before starting.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={startSprintRound}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t('Bắt đầu Sprint 60s', 'Start 60s Sprint')}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Main Two-Zone Sandbox Stage (Targeted OR Active 60s Sprint) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Zone (7 cols): Interactive Transformation Stage */}
          <section
            className={`lg:col-span-7 bg-surface-container-lowest rounded-lg border p-6 space-y-5 transition-colors ${
              sprintFlash === 'ok'
                ? 'border-tertiary bg-tertiary-fixed/15'
                : sprintFlash === 'bad'
                  ? 'border-error bg-error-container/15'
                  : 'border-on-surface/10'
            }`}
          >
            {dojoMode === 'sprint-60s' && (
              <div className="p-3 rounded-md bg-primary-fixed/25 border border-primary/30 flex flex-wrap items-center justify-between gap-3 font-mono tabular-nums">
                <div className="flex items-center gap-2 text-primary font-bold text-sm">
                  <Timer className="w-4 h-4" />
                  <span>00:{String(sprintSecondsLeft).padStart(2, '0')}</span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span>
                    {t('Điểm:', 'Score:')} <strong className="text-on-surface">{sprintScore}</strong>
                  </span>
                  <span>
                    Combo:{' '}
                    <strong className="text-primary">
                      {sprintCombo}x ({sprintCombo >= 10 ? '×3' : sprintCombo >= 5 ? '×2' : '×1'})
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSprintRunning(false);
                    setSprintFinished(true);
                  }}
                  className="text-[11px] font-semibold text-outline hover:text-error cursor-pointer"
                >
                  {t('Kết thúc sớm', 'End Run')}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-outline-variant/15">
              <div className="text-xs font-mono text-secondary font-bold">
                {question.item.jlpt} · L{String(question.item.lesson).padStart(2, '0')} ·{' '}
                {isVi ? question.item.groupLabelVi : question.item.groupLabelEn}
              </div>
              {dojoMode !== 'sprint-60s' && (
                <button
                  type="button"
                  onClick={() => refreshQuestion()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-outline hover:text-primary cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('Đổi từ khác', 'Skip / Next Word')}</span>
                </button>
              )}
            </div>

            {/* Prompt Transformation Visual */}
            <div className="p-5 rounded-lg bg-surface-container-low border border-outline-variant/20 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase text-outline">
                    {CONJUGATION_FORM_LABELS[question.fromForm].jp} ·{' '}
                    {isVi
                      ? CONJUGATION_FORM_LABELS[question.fromForm].vi
                      : CONJUGATION_FORM_LABELS[question.fromForm].en}
                  </div>
                  <div className="font-serif text-3xl font-bold text-on-surface mt-1">
                    {question.promptWord.display}
                  </div>
                  <div className="text-xs font-mono text-outline mt-1">
                    {question.promptWord.kana} ({question.promptWord.romaji}) ·{' '}
                    <strong className="text-on-surface">
                      {isVi ? question.item.meaningVi : question.item.meaningEn}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => speakJapanese(question.promptWord.display)}
                  className="p-2.5 rounded-md bg-surface-container-lowest border border-on-surface/10 text-secondary hover:text-primary cursor-pointer shrink-0"
                  aria-label={t('Nghe từ gốc', 'Listen to base form')}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/15">
                <ArrowRight className="w-4 h-4 text-primary shrink-0" />
                <div className="text-xs font-semibold text-on-surface">
                  {t('Hãy chuyển sang:', 'Convert to:')}{' '}
                  <span className="font-serif text-sm font-bold text-primary">
                    {CONJUGATION_FORM_LABELS[question.targetForm].jp}
                  </span>{' '}
                  <span className="text-outline">
                    (
                    {isVi
                      ? CONJUGATION_FORM_LABELS[question.targetForm].vi
                      : CONJUGATION_FORM_LABELS[question.targetForm].en}
                    )
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Input Stage */}
            {inputMode === 'choice' || dojoMode === 'sprint-60s' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {question.options.map((opt, idx) => {
                  const picked = selectedIdx === idx;
                  const isCorrectOpt = idx === question.correctIdx;

                  let cls =
                    'bg-surface-container-low border-on-surface/12 text-on-surface hover:border-primary/50';
                  if (isAnswered) {
                    if (isCorrectOpt) {
                      cls = 'bg-tertiary-fixed/45 border-tertiary text-tertiary';
                    } else if (picked) {
                      cls = 'bg-error-container/50 border-error text-on-error-container';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleChoicePick(idx)}
                      className={`p-4 rounded-md border text-left transition-colors cursor-pointer disabled:cursor-default flex items-center justify-between gap-2 ${cls}`}
                    >
                      <span className="font-serif text-lg font-bold">{opt}</span>
                      {isAnswered && isCorrectOpt && (
                        <CheckCircle2 className="w-4 h-4 text-tertiary shrink-0" />
                      )}
                      {isAnswered && picked && !isCorrectOpt && (
                        <XCircle className="w-4 h-4 text-error shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={handleTypedSubmit} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={typedAnswer}
                    disabled={typedSubmitted}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    placeholder={t(
                      `Nhập dạng ${CONJUGATION_FORM_LABELS[question.targetForm].jp} (hiragana, kanji hoặc romaji)...`,
                      `Type ${CONJUGATION_FORM_LABELS[question.targetForm].jp} in kana, kanji, or romaji...`
                    )}
                    className="flex-1 px-4 py-3 rounded-md bg-surface-container-low border border-outline-variant/35 font-serif text-lg outline-none focus:border-primary disabled:opacity-75"
                  />
                  {!typedSubmitted && (
                    <button
                      type="submit"
                      disabled={!typedAnswer.trim()}
                      className="px-5 py-3 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {t('Kiểm tra', 'Check')}
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* Immediate Rule Feedback & Next (Targeted mode) */}
            {dojoMode === 'targeted' && isAnswered && (
              <div
                className={`p-4 rounded-md border space-y-3 ${
                  isCurrentCorrect
                    ? 'bg-tertiary-fixed/30 border-tertiary/30'
                    : 'bg-error-container/30 border-error/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {isCurrentCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-tertiary" />
                        <span className="text-tertiary">
                          {t('Chính xác! (正解)', 'Correct! (正解)')}
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-error" />
                        <span className="text-on-error-container">
                          {t('Chưa khớp — Đáp án đúng:', 'Review — Correct Form:')}{' '}
                          <strong className="font-serif text-sm ml-1">
                            {question.expected.display} ({question.expected.kana})
                          </strong>
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => speakJapanese(question.expected.display)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-[11px] font-semibold text-secondary hover:text-primary cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{question.expected.romaji}</span>
                  </button>
                </div>

                <div className="p-3 rounded-sm bg-surface-container-lowest border border-on-surface/10 text-xs text-on-surface space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-primary font-bold">
                    <Sparkles className="w-3 h-3" />
                    <span>{isVi ? question.item.ruleTagVi : question.item.ruleTagEn}</span>
                  </div>
                  <p className="text-on-surface-variant leading-relaxed">
                    {isVi ? question.ruleExplanationVi : question.ruleExplanationEn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      addSrsCard({
                        sourceId: `${question.item.id}_${question.targetForm}`,
                        front: `${question.promptWord.display} → ${question.expected.display}`,
                        reading: `${question.promptWord.kana} → ${question.expected.kana}`,
                        meaning: `${isVi ? question.item.meaningVi : question.item.meaningEn} (${CONJUGATION_FORM_LABELS[question.targetForm].jp})`,
                        jlpt: question.item.jlpt,
                        context: isVi ? question.ruleExplanationVi : question.ruleExplanationEn,
                        lesson: question.item.lesson,
                        kind: 'grammar',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-semibold text-on-surface hover:border-primary cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    <span>{t('Lưu thể này vào SM-2', 'Pin Form to SM-2')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => refreshQuestion()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer"
                  >
                    <span>{t('Câu tiếp theo', 'Next Drill')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Right Zone (5 cols): Full 9-Form Paradigm Matrix for Active Word */}
          <aside className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-on-surface/10 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/15 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-outline">
                  {t(
                    `Bảng biến thể (${paradigmForms.length} thể)`,
                    `${paradigmForms.length}-Form Inflection Matrix`
                  )}
                </div>
                <div className="font-serif text-lg font-bold text-on-surface mt-0.5">
                  {question.item.baseKanji} ({question.item.baseKana}) ·{' '}
                  {isVi ? question.item.meaningVi : question.item.meaningEn}
                </div>
              </div>
              <span className="text-[11px] font-mono text-primary font-bold">
                {question.item.jlpt} · L{String(question.item.lesson).padStart(2, '0')}
              </span>
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
              {paradigmForms.map((fKey) => {
                const entry = question.item.forms[fKey];
                if (!entry) return null;
                const isTargetHidden = fKey === question.targetForm && !isAnswered;
                const isHighlighted = fKey === question.targetForm && isAnswered;

                return (
                  <div
                    key={fKey}
                    className={`p-2.5 rounded-md border flex items-center justify-between gap-3 ${
                      isHighlighted
                        ? 'bg-primary-fixed/25 border-primary/40'
                        : 'bg-surface-container-low border-outline-variant/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase text-outline flex items-center gap-1.5">
                        <span>{CONJUGATION_FORM_LABELS[fKey].jp}</span>
                        <span>·</span>
                        <span>
                          {isVi ? CONJUGATION_FORM_LABELS[fKey].vi : CONJUGATION_FORM_LABELS[fKey].en}
                        </span>
                      </div>
                      {isTargetHidden ? (
                        <div className="font-mono text-sm font-bold text-primary mt-0.5">
                          {t('（ ？ Hãy chia thể này ）', '（ ？ Solve this form ）')}
                        </div>
                      ) : (
                        <div className="mt-0.5">
                          <span className="font-serif text-base font-bold text-on-surface">
                            {entry.display}
                          </span>
                          <span className="text-xs font-mono text-outline ml-2">
                            {entry.kana} · {entry.romaji}
                          </span>
                        </div>
                      )}
                    </div>

                    {!isTargetHidden && (
                      <button
                        type="button"
                        onClick={() => speakJapanese(entry.display)}
                        className="p-2 rounded-md bg-surface-container-lowest border border-on-surface/10 text-secondary hover:text-primary shrink-0 cursor-pointer"
                        aria-label={t('Nghe phát âm', 'Play form audio')}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
