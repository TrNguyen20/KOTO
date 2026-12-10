'use client';

import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CurriculumOverridesRecord,
  CustomDrillOverride,
  CustomVocabOverride,
} from '@/lib/koto-db-types';
import { AVAILABLE_LESSONS_COUNT } from '@/lib/minna-index';

interface CurriculumOverridesEditorProps {
  overrides: CurriculumOverridesRecord | null;
  saving: boolean;
  tr: (vi: string, en: string) => string;
  onSave: (
    nextVocab: CustomVocabOverride[],
    nextDrills: CustomDrillOverride[]
  ) => Promise<void>;
}

const POS_OPTIONS = [
  'Noun',
  'Verb (I)',
  'Verb (II)',
  'Verb (III)',
  'i-Adjective',
  'na-Adjective',
  'Adverb',
  'Expression',
  'Particle',
];

const PITCH_OPTIONS = [
  'Heiban [0]',
  'Atamadaka [1]',
  'Nakadaka [2]',
  'Nakadaka [3]',
  'Odaka [2]',
  'Odaka [3]',
];

function makeVocabDraft(lesson = 1): CustomVocabOverride {
  return {
    id: `custom-v-${Date.now().toString(36)}`,
    lesson,
    word: '',
    reading: '',
    romaji: '',
    pos: 'Noun',
    meaningEn: '',
    meaningVi: '',
    pitchType: 'Heiban [0]',
    audioUrl: '',
  };
}

function makeDrillDraft(lesson = 1): CustomDrillOverride {
  return {
    id: `custom-d-${Date.now().toString(36)}`,
    lesson,
    prompt: '',
    en: '',
    options: ['', '', '', ''],
    correctIdx: 0,
    explanation: '',
  };
}

export function CurriculumOverridesEditor({
  overrides,
  saving,
  tr,
  onSave,
}: CurriculumOverridesEditorProps) {
  const [activeTab, setActiveTab] = useState<'vocab' | 'drills'>('vocab');
  const [searchQuery, setSearchQuery] = useState('');
  const [lessonFilter, setLessonFilter] = useState<string>('');

  const [vocabDraft, setVocabDraft] = useState<CustomVocabOverride>(() =>
    makeVocabDraft(1)
  );
  const [editingVocabId, setEditingVocabId] = useState<string | null>(null);

  const [drillDraft, setDrillDraft] = useState<CustomDrillOverride>(() =>
    makeDrillDraft(1)
  );
  const [editingDrillId, setEditingDrillId] = useState<string | null>(null);

  const [localError, setLocalError] = useState<string | null>(null);

  const currentVocab = useMemo(
    () => overrides?.customVocab ?? [],
    [overrides?.customVocab]
  );
  const currentDrills = useMemo(
    () => overrides?.customDrills ?? [],
    [overrides?.customDrills]
  );

  const filteredVocab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const lf = lessonFilter.trim() ? Number(lessonFilter) : null;
    return currentVocab.filter((item) => {
      if (lf !== null && Number.isFinite(lf) && item.lesson !== lf) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.word.toLowerCase().includes(q) ||
        item.reading.toLowerCase().includes(q) ||
        item.romaji.toLowerCase().includes(q) ||
        item.meaningVi.toLowerCase().includes(q) ||
        item.meaningEn.toLowerCase().includes(q)
      );
    });
  }, [currentVocab, searchQuery, lessonFilter]);

  const filteredDrills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const lf = lessonFilter.trim() ? Number(lessonFilter) : null;
    return currentDrills.filter((item) => {
      if (lf !== null && Number.isFinite(lf) && item.lesson !== lf) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.options.some((o) => o.toLowerCase().includes(q))
      );
    });
  }, [currentDrills, searchQuery, lessonFilter]);

  const handleSaveVocabItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const id = vocabDraft.id.trim();
    const word = vocabDraft.word.trim();
    const lesson = Math.max(
      1,
      Math.min(AVAILABLE_LESSONS_COUNT, Math.round(Number(vocabDraft.lesson) || 1))
    );
    if (!id || !word) {
      setLocalError(
        tr(
          'Vui lòng nhập Mã ID và Từ tiếng Nhật.',
          'Please provide both Override ID and Japanese word.'
        )
      );
      return;
    }

    const cleanItem: CustomVocabOverride = {
      ...vocabDraft,
      id,
      lesson,
      word,
      reading: vocabDraft.reading.trim() || word,
      romaji: vocabDraft.romaji.trim(),
      pos: vocabDraft.pos.trim() || 'Noun',
      meaningEn: vocabDraft.meaningEn.trim(),
      meaningVi: vocabDraft.meaningVi.trim(),
      pitchType: vocabDraft.pitchType.trim() || 'Heiban [0]',
      audioUrl: vocabDraft.audioUrl?.trim() || '',
    };

    const nextVocab = [...currentVocab];
    const targetId = editingVocabId ?? id;
    const existingIdx = nextVocab.findIndex((v) => v.id === targetId);
    if (existingIdx !== -1) {
      nextVocab[existingIdx] = cleanItem;
    } else {
      nextVocab.unshift(cleanItem);
    }

    await onSave(nextVocab, currentDrills);
    setEditingVocabId(null);
    setVocabDraft(makeVocabDraft(lesson));
  };

  const handleDeleteVocab = async (id: string) => {
    const nextVocab = currentVocab.filter((v) => v.id !== id);
    if (editingVocabId === id) {
      setEditingVocabId(null);
      setVocabDraft(makeVocabDraft(1));
    }
    await onSave(nextVocab, currentDrills);
  };

  const handleSaveDrillItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const id = drillDraft.id.trim();
    const prompt = drillDraft.prompt.trim();
    const cleanedOptions = drillDraft.options.map((o) => o.trim()).filter(Boolean);
    const lesson = Math.max(
      1,
      Math.min(AVAILABLE_LESSONS_COUNT, Math.round(Number(drillDraft.lesson) || 1))
    );
    if (!id || !prompt || cleanedOptions.length < 2) {
      setLocalError(
        tr(
          'Vui lòng nhập Mã ID, Câu hỏi và ít nhất 2 phương án trả lời.',
          'Please enter Override ID, prompt, and at least 2 answer options.'
        )
      );
      return;
    }

    const safeCorrectIdx = Math.max(
      0,
      Math.min(cleanedOptions.length - 1, drillDraft.correctIdx)
    );
    const cleanItem: CustomDrillOverride = {
      id,
      lesson,
      prompt,
      en: drillDraft.en.trim(),
      options: cleanedOptions,
      correctIdx: safeCorrectIdx,
      explanation: drillDraft.explanation.trim(),
    };

    const nextDrills = [...currentDrills];
    const targetId = editingDrillId ?? id;
    const existingIdx = nextDrills.findIndex((d) => d.id === targetId);
    if (existingIdx !== -1) {
      nextDrills[existingIdx] = cleanItem;
    } else {
      nextDrills.unshift(cleanItem);
    }

    await onSave(currentVocab, nextDrills);
    setEditingDrillId(null);
    setDrillDraft(makeDrillDraft(lesson));
  };

  const handleDeleteDrill = async (id: string) => {
    const nextDrills = currentDrills.filter((d) => d.id !== id);
    if (editingDrillId === id) {
      setEditingDrillId(null);
      setDrillDraft(makeDrillDraft(1));
    }
    await onSave(currentVocab, nextDrills);
  };

  return (
    <div className="mt-3 p-4 rounded-md bg-surface-container-low border border-on-surface/15 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-on-surface/10">
        <div className="flex items-center gap-2">
          <BookMarked className="w-4 h-4 text-primary shrink-0" />
          <div>
            <h3 className="text-xs font-bold text-on-surface">
              {tr(
                'Biên tập Giáo trình Trực tiếp (Lưu thẳng Firestore · Không cần OAuth)',
                'Inline Curriculum Overrides Editor (Direct to Firestore · Zero-OAuth)'
              )}
            </h3>
            <p className="text-[11px] text-outline">
              {tr(
                'Thêm từ vựng hoặc câu trắc nghiệm mới (hoặc nhập đúng ID sẵn có để ghi đè bài học). Toàn bộ học viên nhận ngay bản mới.',
                'Add custom vocabulary or drills (or reuse an existing base ID to override it). Changes sync immediately across all learners.'
              )}
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-md border border-on-surface/15 bg-surface-container-lowest p-0.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setActiveTab('vocab');
              setLocalError(null);
            }}
            className={`px-3 py-1 rounded-xs font-semibold cursor-pointer ${
              activeTab === 'vocab'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {tr(`Từ vựng (${currentVocab.length})`, `Vocab (${currentVocab.length})`)}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('drills');
              setLocalError(null);
            }}
            className={`px-3 py-1 rounded-xs font-semibold cursor-pointer ${
              activeTab === 'drills'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {tr(`Bài tập (${currentDrills.length})`, `Drills (${currentDrills.length})`)}
          </button>
        </div>
      </div>

      {localError && (
        <div className="p-2.5 rounded-sm bg-error-container/60 border border-error/30 text-xs text-on-error-container">
          {localError}
        </div>
      )}

      {activeTab === 'vocab' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Vocab Form */}
          <form
            onSubmit={(e) => void handleSaveVocabItem(e)}
            className="xl:col-span-5 p-3.5 rounded-md bg-surface-container-lowest border border-on-surface/12 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-on-surface">
                {editingVocabId
                  ? tr(`Đang sửa: ${editingVocabId}`, `Editing: ${editingVocabId}`)
                  : tr('Thêm / Ghi đè Từ vựng', 'Add / Override Vocabulary')}
              </span>
              {editingVocabId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingVocabId(null);
                    setVocabDraft(makeVocabDraft(1));
                  }}
                  className="text-[11px] text-outline hover:text-on-surface inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>{tr('Hủy sửa', 'Cancel Edit')}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 space-y-1">
                <span className="text-[10px] font-mono text-outline">ID</span>
                <input
                  type="text"
                  value={vocabDraft.id}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({ ...prev, id: e.target.value }))
                  }
                  placeholder="custom-v-1"
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">
                  {tr('Bài (1–102)', 'Lesson')}
                </span>
                <input
                  type="number"
                  min={1}
                  max={AVAILABLE_LESSONS_COUNT}
                  value={vocabDraft.lesson}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({
                      ...prev,
                      lesson: Number(e.target.value) || 1,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">
                  {tr('Từ (Kanji/Kana)*', 'Word*')}
                </span>
                <input
                  type="text"
                  value={vocabDraft.word}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({ ...prev, word: e.target.value }))
                  }
                  placeholder="喫茶店"
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">
                  {tr('Cách đọc (Hiragana)', 'Reading')}
                </span>
                <input
                  type="text"
                  value={vocabDraft.reading}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({ ...prev, reading: e.target.value }))
                  }
                  placeholder="きっさてん"
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">Romaji</span>
                <input
                  type="text"
                  value={vocabDraft.romaji}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({ ...prev, romaji: e.target.value }))
                  }
                  placeholder="kissaten"
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">
                  {tr('Từ loại', 'POS')}
                </span>
                <select
                  value={vocabDraft.pos}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({ ...prev, pos: e.target.value }))
                  }
                  className="w-full px-2 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
                >
                  {POS_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">
                  {tr('Trọng âm', 'Pitch')}
                </span>
                <select
                  value={vocabDraft.pitchType}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({ ...prev, pitchType: e.target.value }))
                  }
                  className="w-full px-2 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
                >
                  {PITCH_OPTIONS.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">
                  {tr('Nghĩa tiếng Việt', 'Vietnamese Meaning')}
                </span>
                <input
                  type="text"
                  value={vocabDraft.meaningVi}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({ ...prev, meaningVi: e.target.value }))
                  }
                  placeholder="quán cà phê"
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">
                  {tr('Nghĩa tiếng Anh', 'English Meaning')}
                </span>
                <input
                  type="text"
                  value={vocabDraft.meaningEn}
                  onChange={(e) =>
                    setVocabDraft((prev) => ({ ...prev, meaningEn: e.target.value }))
                  }
                  placeholder="coffee shop"
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : editingVocabId ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>
                {editingVocabId
                  ? tr('Cập nhật & Lưu Firestore', 'Update & Save to Firestore')
                  : tr('Thêm Từ vựng vào Firestore', 'Add Vocab Override to Firestore')}
              </span>
            </button>
          </form>

          {/* Vocab List */}
          <div className="xl:col-span-7 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-outline absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('Tìm từ, đọc, nghĩa hoặc ID...', 'Search word, reading, meaning, or ID...')}
                  className="w-full pl-8 pr-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs"
                />
              </div>
              <input
                type="number"
                min={1}
                max={AVAILABLE_LESSONS_COUNT}
                value={lessonFilter}
                onChange={(e) => setLessonFilter(e.target.value)}
                placeholder={tr('Lọc Bài #', 'Lesson #')}
                className="w-24 px-2.5 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-mono"
              />
            </div>

            <div className="max-h-72 overflow-y-auto rounded-md bg-surface-container-lowest border border-on-surface/12 divide-y divide-on-surface/8">
              {filteredVocab.length === 0 ? (
                <div className="p-6 text-center text-xs text-outline">
                  {tr(
                    'Chưa có từ vựng tùy chỉnh nào khớp bộ lọc.',
                    'No custom vocabulary overrides match this filter.'
                  )}
                </div>
              ) : (
                filteredVocab.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 flex items-center justify-between gap-3 text-xs hover:bg-surface-container-low/60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded-xs bg-primary-fixed text-primary font-mono text-[10px] font-bold">
                          L{String(item.lesson).padStart(2, '0')}
                        </span>
                        <span className="font-bold text-on-surface">{item.word}</span>
                        <span className="text-on-surface-variant">{item.reading}</span>
                        <span className="font-mono text-[10px] text-outline">
                          [{item.id}]
                        </span>
                      </div>
                      <div className="text-[11px] text-on-surface-variant truncate mt-0.5">
                        {item.meaningVi || item.meaningEn} · {item.pos} · {item.pitchType}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setEditingVocabId(item.id);
                          setVocabDraft(item);
                        }}
                        className="p-1.5 rounded-xs hover:bg-surface-container text-secondary cursor-pointer"
                        title={tr('Sửa', 'Edit')}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeleteVocab(item.id)}
                        className="p-1.5 rounded-xs hover:bg-error-container/40 text-error cursor-pointer"
                        title={tr('Xóa', 'Delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Drill Form */}
          <form
            onSubmit={(e) => void handleSaveDrillItem(e)}
            className="xl:col-span-5 p-3.5 rounded-md bg-surface-container-lowest border border-on-surface/12 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-on-surface">
                {editingDrillId
                  ? tr(`Đang sửa: ${editingDrillId}`, `Editing: ${editingDrillId}`)
                  : tr('Thêm / Ghi đè Câu Trắc Nghiệm', 'Add / Override Drill Question')}
              </span>
              {editingDrillId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingDrillId(null);
                    setDrillDraft(makeDrillDraft(1));
                  }}
                  className="text-[11px] text-outline hover:text-on-surface inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>{tr('Hủy sửa', 'Cancel Edit')}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 space-y-1">
                <span className="text-[10px] font-mono text-outline">ID</span>
                <input
                  type="text"
                  value={drillDraft.id}
                  onChange={(e) =>
                    setDrillDraft((prev) => ({ ...prev, id: e.target.value }))
                  }
                  placeholder="custom-d-1"
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-mono text-outline">
                  {tr('Bài (1–102)', 'Lesson')}
                </span>
                <input
                  type="number"
                  min={1}
                  max={AVAILABLE_LESSONS_COUNT}
                  value={drillDraft.lesson}
                  onChange={(e) =>
                    setDrillDraft((prev) => ({
                      ...prev,
                      lesson: Number(e.target.value) || 1,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs font-mono"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[10px] font-mono text-outline">
                {tr('Câu hỏi tiếng Nhật*', 'Japanese Prompt*')}
              </span>
              <input
                type="text"
                value={drillDraft.prompt}
                onChange={(e) =>
                  setDrillDraft((prev) => ({ ...prev, prompt: e.target.value }))
                }
                placeholder="わたし（　）がくせいです。"
                className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-mono text-outline">
                {tr('Dịch nghĩa / Gợi ý', 'Translation / Hint')}
              </span>
              <input
                type="text"
                value={drillDraft.en}
                onChange={(e) =>
                  setDrillDraft((prev) => ({ ...prev, en: e.target.value }))
                }
                placeholder="Tôi là sinh viên."
                className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-outline block">
                {tr('Phương án (chọn nút tròn làm đáp án đúng)', 'Options (select correct answer)')}
              </span>
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="drill-correct-idx"
                    checked={drillDraft.correctIdx === idx}
                    onChange={() =>
                      setDrillDraft((prev) => ({ ...prev, correctIdx: idx }))
                    }
                    className="accent-primary cursor-pointer"
                  />
                  <input
                    type="text"
                    value={drillDraft.options[idx] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDrillDraft((prev) => {
                        const next = [...prev.options];
                        while (next.length < 4) next.push('');
                        next[idx] = val;
                        return { ...prev, options: next };
                      });
                    }}
                    placeholder={`${tr('Phương án', 'Option')} ${idx + 1}`}
                    className="flex-1 px-2.5 py-1 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
                  />
                </div>
              ))}
            </div>

            <label className="block space-y-1">
              <span className="text-[10px] font-mono text-outline">
                {tr('Giải thích đáp án', 'Explanation')}
              </span>
              <input
                type="text"
                value={drillDraft.explanation}
                onChange={(e) =>
                  setDrillDraft((prev) => ({ ...prev, explanation: e.target.value }))
                }
                placeholder="Trợ từ は đánh dấu chủ đề câu."
                className="w-full px-2.5 py-1.5 rounded-xs bg-surface-container-low border border-on-surface/15 text-xs"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : editingDrillId ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>
                {editingDrillId
                  ? tr('Cập nhật & Lưu Firestore', 'Update & Save to Firestore')
                  : tr('Thêm Câu hỏi vào Firestore', 'Add Drill Override to Firestore')}
              </span>
            </button>
          </form>

          {/* Drills List */}
          <div className="xl:col-span-7 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-outline absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('Tìm câu hỏi, đáp án hoặc ID...', 'Search prompt, options, or ID...')}
                  className="w-full pl-8 pr-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs"
                />
              </div>
              <input
                type="number"
                min={1}
                max={AVAILABLE_LESSONS_COUNT}
                value={lessonFilter}
                onChange={(e) => setLessonFilter(e.target.value)}
                placeholder={tr('Lọc Bài #', 'Lesson #')}
                className="w-24 px-2.5 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-mono"
              />
            </div>

            <div className="max-h-72 overflow-y-auto rounded-md bg-surface-container-lowest border border-on-surface/12 divide-y divide-on-surface/8">
              {filteredDrills.length === 0 ? (
                <div className="p-6 text-center text-xs text-outline">
                  {tr(
                    'Chưa có câu bài tập tùy chỉnh nào khớp bộ lọc.',
                    'No custom drill overrides match this filter.'
                  )}
                </div>
              ) : (
                filteredDrills.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 flex items-center justify-between gap-3 text-xs hover:bg-surface-container-low/60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded-xs bg-primary-fixed text-primary font-mono text-[10px] font-bold">
                          L{String(item.lesson).padStart(2, '0')}
                        </span>
                        <span className="font-bold text-on-surface truncate">
                          {item.prompt}
                        </span>
                        <span className="font-mono text-[10px] text-outline shrink-0">
                          [{item.id}]
                        </span>
                      </div>
                      <div className="text-[11px] text-on-surface-variant truncate mt-0.5">
                        {tr('Đáp án', 'Ans')}: {item.options[item.correctIdx] ?? '—'} ·{' '}
                        {item.en}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setEditingDrillId(item.id);
                          const padded = [...item.options];
                          while (padded.length < 4) padded.push('');
                          setDrillDraft({ ...item, options: padded });
                        }}
                        className="p-1.5 rounded-xs hover:bg-surface-container text-secondary cursor-pointer"
                        title={tr('Sửa', 'Edit')}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeleteDrill(item.id)}
                        className="p-1.5 rounded-xs hover:bg-error-container/40 text-error cursor-pointer"
                        title={tr('Xóa', 'Delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
