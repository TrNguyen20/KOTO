import { KotoRoute } from '@/lib/koto-data';

export type UiLocale = 'vi' | 'en';

export function pickLocale(locale: UiLocale, vi: string, en: string): string {
  return locale === 'vi' ? vi : en;
}

/**
 * Strict single-locale selector that rejects empty fallback mismatches.
 */
export function pickLocalized(
  locale: UiLocale,
  vi: string | undefined,
  en: string | undefined
): string {
  if (locale === 'vi') {
    return (vi && vi.trim()) || (en && en.trim()) || '';
  }
  return (en && en.trim()) || (vi && vi.trim()) || '';
}

/**
 * Typed UI Dictionary (Single Source of Truth for shared shell, controls, and status terms).
 * Both `vi` and `en` satisfy the exact same `UiDictSchema` interface so missing keys fail at compile time.
 */
export interface UiDictSchema {
  brandTagline: string;
  mainNavAria: string;
  openNavAria: string;
  closeNavAria: string;
  switchLangAria: string;
  searchPlaceholderHeader: string;
  searchPlaceholderModal: string;
  searchCorpusBadge: string;
  searchAll: string;
  searchVocab: string;
  searchKanji: string;
  searchGrammar: string;
  searchIndexing: string;
  searchEmptyPrefix: string;
  searchEmptySuffix: string;
  listenPronunciation: string;
  openInLessonPrefix: string;
  offlineMobile: string;
  offlineSavedDesktop: string;
  offlineTitle: string;
  streakTitle: string;
  daySingular: string;
  dayPlural: string;
  dueLabel: string;
  dueQueueTitle: string;
  minuteUnit: string;
  audioOnTitle: string;
  audioOffTitle: string;
  audioToggleAria: string;
  furiganaTitle: string;
  furiganaOn: string;
  furiganaSmart: string;
  furiganaOff: string;
  profileTitle: string;
  roleAdmin: string;
  trackSuffix: string;
  trackPrefixVi: string;
  done: string;
  mastered: string;
  viewPath: string;
  preferences: string;
  openDictTitle: string;
  signOut: string;
  aiLockedBadge: string;
  aiLockedTitle: string;
  learnerFallback: string;
  closeEsc: string;
}

export const UI_DICT: Record<UiLocale, UiDictSchema> = {
  vi: {
    brandTagline: 'Làm chủ Tiếng Nhật',
    mainNavAria: 'Điều hướng chính',
    openNavAria: 'Mở thanh điều hướng',
    closeNavAria: 'Đóng thanh điều hướng',
    switchLangAria: 'Chuyển ngôn ngữ giao diện',
    searchPlaceholderHeader: 'Tìm Kanji, Ngữ pháp, Từ vựng...',
    searchPlaceholderModal:
      'Tìm từ vựng, Kanji, ngữ pháp N5–N1 (Tiếng Nhật, romaji, Việt, Anh, L01–L102)...',
    searchCorpusBadge: 'Kho chỉ mục trọn bộ N5–N1 · Bài 01–102',
    searchAll: 'Tất cả',
    searchVocab: 'Từ vựng',
    searchKanji: 'Kanji',
    searchGrammar: 'Ngữ pháp',
    searchIndexing:
      'Đang lập chỉ mục trọn bộ 102 bài (N5 L01–25, N4 L26–50, N3 L51–74, N2 L75–90 & N1 L91–102)...',
    searchEmptyPrefix: 'Không tìm thấy kết quả trong kho N5–N1 cho',
    searchEmptySuffix: 'Hãy thử tiếng Nhật, romaji, tiếng Việt hoặc tiếng Anh.',
    listenPronunciation: 'Nghe phát âm',
    openInLessonPrefix: 'Mở trong Bài',
    offlineMobile: 'Ngoại tuyến',
    offlineSavedDesktop: 'Đã lưu ngoại tuyến (オフライン保存済)',
    offlineTitle: 'Đang ngoại tuyến — tiến độ đã lưu cục bộ',
    streakTitle: 'Chuỗi ngày học liên tiếp',
    daySingular: 'ngày',
    dayPlural: 'ngày',
    dueLabel: 'Đến hạn',
    dueQueueTitle: 'Mở hàng đợi ôn tập SRS',
    minuteUnit: 'ph',
    audioOnTitle: 'Đang bật phát âm thanh',
    audioOffTitle: 'Đang tắt âm thanh',
    audioToggleAria: 'Bật/tắt âm thanh tiếng Nhật',
    furiganaTitle: 'Chuyển chế độ Furigana: Luôn hiện → Thông minh → Ẩn (chạm để xem)',
    furiganaOn: 'Bật',
    furiganaSmart: 'Thông minh',
    furiganaOff: 'Ẩn',
    profileTitle: 'Hồ sơ & Cài đặt học viên',
    roleAdmin: 'Quản trị',
    trackSuffix: '',
    trackPrefixVi: 'Lộ trình',
    done: 'Xong',
    mastered: 'Đạt chuẩn',
    viewPath: 'Lộ trình →',
    preferences: 'Cài đặt',
    openDictTitle: 'Mở Từ điển & Tìm kiếm nhanh (⌘K)',
    signOut: 'Đăng xuất',
    aiLockedBadge: 'CHƯA BẬT',
    aiLockedTitle: 'Chưa kích hoạt Gemini API Key',
    learnerFallback: 'Học viên',
    closeEsc: 'Đóng',
  },
  en: {
    brandTagline: 'Japanese Mastery',
    mainNavAria: 'Main navigation',
    openNavAria: 'Open navigation',
    closeNavAria: 'Close navigation',
    switchLangAria: 'Switch UI Language',
    searchPlaceholderHeader: 'Search Kanji, Grammar, Vocab...',
    searchPlaceholderModal:
      'Search N5–N1 vocab, kanji, grammar (JP, romaji, EN, VI, L01–L102)...',
    searchCorpusBadge: 'Full N5–N1 Corpus Index · L01–102',
    searchAll: 'All',
    searchVocab: 'Vocab',
    searchKanji: 'Kanji',
    searchGrammar: 'Grammar',
    searchIndexing:
      'Indexing all 102 lessons (N5 L01–25, N4 L26–50, N3 L51–74, N2 L75–90 & N1 L91–102)...',
    searchEmptyPrefix: 'No matches in the N5–N1 corpus for',
    searchEmptySuffix: 'Try Japanese, romaji, English, or Vietnamese.',
    listenPronunciation: 'Listen',
    openInLessonPrefix: 'Open in Lesson',
    offlineMobile: 'Offline',
    offlineSavedDesktop: 'Offline Saved (オフライン保存済)',
    offlineTitle: 'Browser is offline — local progress saved in storage',
    streakTitle: 'Active daily study streak',
    daySingular: 'day',
    dayPlural: 'days',
    dueLabel: 'Due',
    dueQueueTitle: 'Open SRS Review Queue',
    minuteUnit: 'm',
    audioOnTitle: 'Audio Synthesis Enabled',
    audioOffTitle: 'Audio Muted',
    audioToggleAria: 'Toggle Japanese audio',
    furiganaTitle: 'Cycle Furigana mode: Always → Smart → Off (tap to peek)',
    furiganaOn: 'ON',
    furiganaSmart: 'Smart',
    furiganaOff: 'OFF',
    profileTitle: 'Learner Profile & Preferences',
    roleAdmin: 'Admin',
    trackSuffix: 'Track',
    trackPrefixVi: '',
    done: 'Done',
    mastered: 'Mastered',
    viewPath: 'View Path →',
    preferences: 'Preferences',
    openDictTitle: 'Open Dictionary & Quick Search (⌘K)',
    signOut: 'Sign Out',
    aiLockedBadge: 'OFF',
    aiLockedTitle: 'Gemini API key inactive',
    learnerFallback: 'Learner',
    closeEsc: 'ESC',
  },
};

export function tx<K extends keyof UiDictSchema>(
  locale: UiLocale,
  key: K
): UiDictSchema[K] {
  return UI_DICT[locale][key];
}

export const NAV_SECTION_LABELS: Record<
  'ecosystem' | 'pillars' | 'mastery' | 'admin',
  Record<UiLocale, string>
> = {
  ecosystem: { vi: 'Hệ sinh thái', en: 'Ecosystem' },
  pillars: { vi: '7 Kỹ năng cốt lõi', en: 'Core Pillars' },
  mastery: { vi: 'Luyện thi & AI', en: 'Mastery & Tools' },
  admin: { vi: 'Quản trị & Sheets', en: 'Admin & Sheets' },
};

export const ROUTE_LABELS: Record<
  KotoRoute,
  {
    vi: string;
    en: string;
    realmVi: string;
    realmEn: string;
    moduleVi: string;
    moduleEn: string;
    jp: string;
  }
> = {
  dashboard: {
    vi: 'Tổng quan',
    en: 'Dashboard',
    realmVi: 'HỆ THỐNG (基盤)',
    realmEn: 'ECOSYSTEM (基盤)',
    moduleVi: 'Trung tâm điều khiển',
    moduleEn: 'Command Center',
    jp: '台',
  },
  'learning-path': {
    vi: 'Lộ trình học',
    en: 'Learning Path',
    realmVi: 'HỌC TẬP (学習)',
    realmEn: 'LEARN (学習)',
    moduleVi: 'Lộ trình N5–N1',
    moduleEn: 'Mastery Path',
    jp: '道',
  },
  'kana-foundation': {
    vi: 'Bài 00 · Bảng chữ cái Kana',
    en: 'Lesson 00 · Kana Foundation',
    realmVi: 'NHẬP MÔN (入門)',
    realmEn: 'PRE-N5 (入門)',
    moduleVi: 'Bài 00 · Hiragana & Katakana',
    moduleEn: 'Lesson 00 · Kana Studio',
    jp: 'あ・ア',
  },
  lesson: {
    vi: 'Bài học Minna',
    en: 'Minna Lesson',
    realmVi: 'HỌC TẬP (学習)',
    realmEn: 'LEARN (学習)',
    moduleVi: 'Không gian bài học',
    moduleEn: 'Lesson Workspace',
    jp: '課',
  },
  'review-center': {
    vi: 'Ôn tập SRS',
    en: 'Review Center',
    realmVi: 'ĐÁNH GIÁ (評価)',
    realmEn: 'EVALUATE (評価)',
    moduleVi: 'Trung tâm ôn tập SRS',
    moduleEn: 'SRS Review Center',
    jp: '復',
  },
  'vocabulary-lab': {
    vi: 'Kho Từ vựng',
    en: 'Vocabulary Lab',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Phòng Lab Từ vựng',
    moduleEn: 'Vocabulary Lab',
    jp: '語彙',
  },
  'kanji-studio': {
    vi: 'Luyện Kanji',
    en: 'Kanji Studio',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Xưởng chữ Hán & Nét viết',
    moduleEn: 'Kanji Studio',
    jp: '漢字',
  },
  'grammar-studio': {
    vi: 'Ngữ pháp',
    en: 'Grammar Studio',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Xưởng Ngữ pháp',
    moduleEn: 'Grammar Studio',
    jp: '文法',
  },
  'listening-and-shadowing': {
    vi: 'Nghe & Shadowing',
    en: 'Listening & Shadowing',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Phòng Nghe & Nhại âm',
    moduleEn: 'Listening Lab',
    jp: '聴解',
  },
  'speaking-and-dialogue': {
    vi: 'Luyện nói Kaiwa',
    en: 'Speaking & Dialogue',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Phòng Luyện nói & Chấm âm',
    moduleEn: 'Speaking Studio',
    jp: '会話',
  },
  'reading-and-library': {
    vi: 'Đọc hiểu',
    en: 'Reading & Library',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Thư viện Đọc hiểu',
    moduleEn: 'Reading Archive',
    jp: '読解',
  },
  'writing-and-composition': {
    vi: 'Luyện viết Sakubun',
    en: 'Writing & Composition',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Xưởng Tập viết câu',
    moduleEn: 'Writing Critique',
    jp: '作文',
  },
  'jlpt-exam-center': {
    vi: 'Thi thử JLPT',
    en: 'JLPT Exam Center',
    realmVi: 'ĐÁNH GIÁ (評価)',
    realmEn: 'EVALUATE (評価)',
    moduleVi: 'Trung tâm Thi thử JLPT',
    moduleEn: 'JLPT Exam Center',
    jp: '試験',
  },
  'ai-sensei-tutor': {
    vi: 'Gia sư AI Sensei',
    en: 'AI Sensei Tutor',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Gia sư AI Sensei',
    moduleEn: 'AI Sensei Tutor',
    jp: '先生',
  },
  'culture-and-keigo': {
    vi: 'Văn hóa & Kính ngữ',
    en: 'Culture & Keigo',
    realmVi: 'PHÒNG LAB (言語)',
    realmEn: 'LANG LABS (言語)',
    moduleVi: 'Văn hóa & Kính ngữ',
    moduleEn: 'Culture & Keigo',
    jp: '敬語',
  },
  settings: {
    vi: 'Cài đặt',
    en: 'Preferences',
    realmVi: 'HỆ THỐNG (基盤)',
    realmEn: 'ECOSYSTEM (基盤)',
    moduleVi: 'Hồ sơ & Cài đặt',
    moduleEn: 'Preferences',
    jp: '設定',
  },
  'admin-database': {
    vi: 'Cơ sở dữ liệu',
    en: 'Database & Users',
    realmVi: 'QUẢN TRỊ (管理)',
    realmEn: 'ADMIN (管理)',
    moduleVi: 'Google Sheets & Học viên',
    moduleEn: 'Sheets & Users',
    jp: '管理',
  },
};

export const DAY_LABELS_LOCALE: Record<UiLocale, string[]> = {
  vi: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

const POS_VI_EXACT: Record<string, string> = {
  noun: 'Danh từ',
  pronoun: 'Đại từ',
  'proper noun': 'Danh từ riêng',
  verb: 'Động từ',
  'verb (i)': 'Động từ (Nhóm I)',
  'verb (ii)': 'Động từ (Nhóm II)',
  'verb (iii)': 'Động từ (Nhóm III)',
  'verb (group 1)': 'Động từ (Nhóm I)',
  'verb (group 2)': 'Động từ (Nhóm II)',
  'verb (group 3)': 'Động từ (Nhóm III)',
  'i-adjective': 'Tính từ đuôi い',
  'na-adjective': 'Tính từ đuôi な',
  'i-adj': 'Tính từ い',
  'na-adj': 'Tính từ な',
  'な-adj': 'Tính từ な',
  adjective: 'Tính từ',
  adverb: 'Phó từ',
  adv: 'Phó từ',
  particle: 'Trợ từ',
  conjunction: 'Liên từ',
  interjection: 'Thán từ',
  greeting: 'Lời chào',
  expression: 'Cách nói',
  phrase: 'Cụm từ',
  suffix: 'Hậu tố',
  prefix: 'Tiền tố',
  counter: 'Từ đếm',
  number: 'Số từ',
  interrogative: 'Từ để hỏi',
  question: 'Từ nghi vấn',
  modifier: 'Từ bổ nghĩa',
  duration: 'Khoảng thời gian',
  copula: 'Hệ từ (です)',
  name: 'Tên riêng',
  origin: 'Xuất xứ',
  age: 'Tuổi tác',
  possessive: 'Sở hữu',
  price: 'Giá tiền',
  floor: 'Số tầng',
  request: 'Yêu cầu',
  country: 'Quốc gia',
  time: 'Thời gian',
  destination: 'Điểm đến',
  month: 'Tháng',
  day: 'Ngày',
  date: 'Ngày tháng',
  platform: 'Sân ga',
  reason: 'Lý do',
  location: 'Địa điểm',
  'location q': 'Hỏi địa điểm',
  position: 'Vị trí',
  'noun (position)': 'Danh từ (Vị trí)',
  'noun phrase': 'Cụm danh từ',
  'grammar pattern': 'Mẫu ngữ pháp',
  grammar: 'Ngữ pháp',
  'te-form': 'Thể て',
  'verb-て': 'Động từ thể て',
  'verb-ない': 'Động từ thể ない',
  'verb-たり': 'Động từ thể たり',
  'verb (past)': 'Động từ quá khứ',
  'neg verb': 'Động từ phủ định',
  'neg i-adj': 'Tính từ い phủ định',
  'past i-adj': 'Tính từ い quá khứ',
  'na-adj te': 'Tính từ な nối て',
  'adj-て': 'Tính từ nối て',
  'plain verb': 'Động từ thể thông thường',
  'plain past': 'Quá khứ thông thường',
  'plain neg': 'Phủ định thông thường',
  'plain clause': 'Mệnh đề thông thường',
  'casual q': 'Câu hỏi thân mật',
  polite: 'Lịch sự',
  'polite n': 'Danh từ lịch sự',
  honorific: 'Tôn kính ngữ',
  humble: 'Khiêm nhường ngữ',
  superlative: 'So sánh nhất',
  compare: 'So sánh',
  purpose: 'Mục đích',
  path: 'Lộ trình / Con đường',
  direction: 'Phương hướng',
  prohibition: 'Cấm đoán',
  permission: 'Cho phép',
  state: 'Trạng thái',
  'neg state': 'Trạng thái phủ định',
  deadline: 'Thời hạn',
  change: 'Biến đổi',
  experience: 'Kinh nghiệm',
  quote: 'Trích dẫn',
  suggestion: 'Đề xuất / Gợi ý',
  colloquial: 'Khẩu ngữ',
  guess: 'Phỏng đoán',
  clause: 'Mệnh đề',
  explain: 'Giải thích',
  favor: 'Giúp đỡ / Ân huệ',
  'favor out': 'Làm giúp người khác',
  helper: 'Trợ động từ bổ trợ',
  volitional: 'Thể ý định',
  farewell: 'Lời tạm biệt',
  distractor: 'Phương án nhiễu',
  topic: 'Chủ đề',
  subject: 'Chủ ngữ',
  object: 'Tân ngữ',
  predicate: 'Vị ngữ',
  negative: 'Phủ định',
  place: 'Địa điểm',
  action: 'Hành động',
  tool: 'Công cụ / Phương tiện',
  companion: 'Người đi cùng',
  means: 'Phương tiện',
  target: 'Đối tượng',
  condition: 'Điều kiện',
  result: 'Kết quả',
  contrast: 'Tương phản',
  emphasis: 'Nhấn mạnh',
  'ichidan verb': 'Động từ Nhóm II',
  'godan verb': 'Động từ Nhóm I',
  'temporal noun': 'Danh từ thời gian',
  'honorific verb': 'Động từ tôn kính',
  'compound verb': 'Động từ ghép',
  'topic particle': 'Trợ từ chủ đề',
  'target particle': 'Trợ từ chỉ đích',
  'object marker': 'Trợ từ tân ngữ',
  'action venue': 'Nơi hành động',
  loanword: 'Từ vay mượn',
  genitive: 'Trợ từ sở hữu',
};

const POS_FRAGMENT_REPLACEMENTS: [RegExp, string][] = [
  [/\bVerb \(Group 1\)/gi, 'Động từ (Nhóm I)'],
  [/\bVerb \(Group 2\)/gi, 'Động từ (Nhóm II)'],
  [/\bVerb \(Group 3\)/gi, 'Động từ (Nhóm III)'],
  [/\bVerb \(I\)/gi, 'Động từ (Nhóm I)'],
  [/\bVerb \(II\)/gi, 'Động từ (Nhóm II)'],
  [/\bVerb \(III\)/gi, 'Động từ (Nhóm III)'],
  [/\bVerb \(Past\)/gi, 'Động từ quá khứ'],
  [/\bIchidan Verb\b/gi, 'Động từ Nhóm II'],
  [/\bGodan Verb\b/gi, 'Động từ Nhóm I'],
  [/\bTemporal Noun\b/gi, 'Danh từ thời gian'],
  [/\bHonorific Verb\b/gi, 'Động từ tôn kính'],
  [/\bCompound Verb\b/gi, 'Động từ ghép'],
  [/\bTopic Particle\b/gi, 'Trợ từ chủ đề'],
  [/\bTarget Particle\b/gi, 'Trợ từ chỉ đích'],
  [/\bObject Marker\b/gi, 'Trợ từ tân ngữ'],
  [/\bAction Venue\b/gi, 'Nơi hành động'],
  [/\bLoanword\b/gi, 'Từ vay mượn'],
  [/\bGenitive\b/gi, 'Trợ từ sở hữu'],
  [/\bNoun Phrase\b/gi, 'Cụm danh từ'],
  [/\bProper Noun\b/gi, 'Danh từ riêng'],
  [/\bGrammar Pattern\b/gi, 'Mẫu ngữ pháp'],
  [/\bI-Adjective\b/gi, 'Tính từ い'],
  [/\bNa-Adjective\b/gi, 'Tính từ な'],
  [/\bI-Adj\b/gi, 'Tính từ い'],
  [/\bNa-Adj\b/gi, 'Tính từ な'],
  [/\bPronoun\b/gi, 'Đại từ'],
  [/\bNoun\b/gi, 'Danh từ'],
  [/\bVerb\b/gi, 'Động từ'],
  [/\bAdjective\b/gi, 'Tính từ'],
  [/\bAdverb\b/gi, 'Phó từ'],
  [/\bParticle\b/gi, 'Trợ từ'],
  [/\bConjunction\b/gi, 'Liên từ'],
  [/\bInterjection\b/gi, 'Thán từ'],
  [/\bInterrogative\b/gi, 'Từ để hỏi'],
  [/\bExpression\b/gi, 'Cách nói'],
  [/\bCounter\b/gi, 'Từ đếm'],
  [/\bSuffix\b/gi, 'Hậu tố'],
  [/\bPrefix\b/gi, 'Tiền tố'],
  [/\bPhrase\b/gi, 'Cụm từ'],
  [/\bNumber\b/gi, 'Số từ'],
  [/\bModifier\b/gi, 'Từ bổ nghĩa'],
  [/\bGreeting\b/gi, 'Lời chào'],
  [/\bCopula\b/gi, 'Hệ từ'],
  [/\bQuestion\b/gi, 'Câu hỏi'],
  [/\bTime\b/gi, 'Thời gian'],
  [/\bLocation\b/gi, 'Địa điểm'],
  [/\bPosition\b/gi, 'Vị trí'],
  [/\bDuration\b/gi, 'Thời lượng'],
  [/\bTopic\b/gi, 'Chủ đề'],
  [/\bSubject\b/gi, 'Chủ ngữ'],
  [/\bObject\b/gi, 'Tân ngữ'],
  [/\bPredicate\b/gi, 'Vị ngữ'],
  [/\bNegative\b/gi, 'Phủ định'],
  [/\bDistractor\b/gi, 'Nhiễu'],
  [/\bPolite\b/gi, 'Lịch sự'],
  [/\bFormal\b/gi, 'Trang trọng'],
  [/\bCasual\b/gi, 'Thân mật'],
  [/\bHonorific\b/gi, 'Tôn kính'],
  [/\bHumble\b/gi, 'Khiêm nhường'],
  [/\bNeutral\b/gi, 'Trung tính'],
];

export function localizePos(pos: string, locale: UiLocale): string {
  if (locale === 'en' || !pos) return pos;
  const trimmed = pos.trim();
  const exact = POS_VI_EXACT[trimmed.toLowerCase()];
  if (exact) return exact;
  if (trimmed.includes('/')) {
    return trimmed
      .split('/')
      .map((part) => localizePos(part.trim(), locale))
      .join(' / ');
  }
  let out = trimmed;
  for (const [re, rep] of POS_FRAGMENT_REPLACEMENTS) {
    out = out.replace(re, rep);
  }
  return out;
}

const REGISTER_REPLACEMENTS: [RegExp, string][] = [
  [/\bFormal Written\b/gi, 'Văn viết trang trọng'],
  [/\bWritten Business Honorific\b/gi, 'Kính ngữ văn viết công sở'],
  [/\bBusiness Humble\b/gi, 'Khiêm nhường ngữ công sở'],
  [/\bWritten & Spoken\b/gi, 'Văn viết & giao tiếp'],
  [/\bSpoken & Written\b/gi, 'Giao tiếp & văn viết'],
  [/\bFormal\/Polite\b/gi, 'Trang trọng / Lịch sự'],
  [/\bPolite\/Business\b/gi, 'Lịch sự / Công sở'],
  [/\bPolite\/Humble\b/gi, 'Lịch sự / Khiêm nhường'],
  [/\bPolite\/Workplace\b/gi, 'Lịch sự / Nơi làm việc'],
  [/\bPolite\/Retail\b/gi, 'Lịch sự / Bán lẻ'],
  [/\bPolite\/Masu\b/gi, 'Lịch sự / Thể ます'],
  [/\bFormal\/Campus\b/gi, 'Trang trọng / Học đường'],
  [/\bFormal\/Written\b/gi, 'Trang trọng / Văn viết'],
  [/\bCasual\/Warm\b/gi, 'Thân mật / Gần gũi'],
  [/\bNeutral\/Soft\b/gi, 'Trung tính / Nhẹ nhàng'],
  [/\bIrregular Counter\b/gi, 'Từ đếm bất quy tắc'],
  [/\bGeneral Formal\b/gi, 'Trang trọng phổ thông'],
  [/\bOfficial Notice\b/gi, 'Thông báo chính thức'],
  [/\bOfficial Guidelines\b/gi, 'Hướng dẫn chính thức'],
  [/\bPublic Notice\b/gi, 'Thông báo công cộng'],
  [/\bBusiness Ethics\b/gi, 'Đạo đức kinh doanh'],
  [/\bBusiness Email\b/gi, 'Email công việc'],
  [/\bBusiness Strategy\b/gi, 'Chiến lược kinh doanh'],
  [/\bBusiness Management\b/gi, 'Quản trị doanh nghiệp'],
  [/\bBusiness Operations\b/gi, 'Vận hành doanh nghiệp'],
  [/\bBusiness Planning\b/gi, 'Hoạch định kinh doanh'],
  [/\bBusiness Case Studies\b/gi, 'Nghiên cứu tình huống kinh doanh'],
  [/\bCorporate Strategy\b/gi, 'Chiến lược tập đoàn'],
  [/\bCorporate Finance\b/gi, 'Tài chính doanh nghiệp'],
  [/\bPersonal Finance\b/gi, 'Tài chính cá nhân'],
  [/\bWealth Management\b/gi, 'Quản lý tài sản'],
  [/\bAsset Management\b/gi, 'Quản lý quỹ'],
  [/\bRisk Analysis\b/gi, 'Phân tích rủi ro'],
  [/\bQuality Assurance\b/gi, 'Đảm bảo chất lượng'],
  [/\bClimate Policy\b/gi, 'Chính sách khí hậu'],
  [/\bLabor Policy\b/gi, 'Chính sách lao động'],
  [/\bLabor Economics\b/gi, 'Kinh tế lao động'],
  [/\bLabor Trends\b/gi, 'Xu hướng lao động'],
  [/\bAnalytical Essay\b/gi, 'Tiểu luận phân tích'],
  [/\bLogical Argument\b/gi, 'Lập luận logic'],
  [/\bFormal Essay\b/gi, 'Tiểu luận trang trọng'],
  [/\bFormal Report\b/gi, 'Báo cáo chính thức'],
  [/\bExecutive Speech\b/gi, 'Diễn văn lãnh đạo'],
  [/\bTechnical Specs\b/gi, 'Thông số kỹ thuật'],
  [/\bJournalism\b/gi, 'Báo chí'],
  [/\bCommentary\b/gi, 'Bình luận'],
  [/\bEditorial\b/gi, 'Xã luận'],
  [/\bPresentations\b/gi, 'Thuyết trình'],
  [/\bBusiness\b/gi, 'Công sở / Kinh doanh'],
  [/\bCorporate\b/gi, 'Doanh nghiệp'],
  [/\bAcademic\b/gi, 'Học thuật'],
  [/\bAcademia\b/gi, 'Giới học thuật'],
  [/\bEconomics\b/gi, 'Kinh tế học'],
  [/\bMacroeconomics\b/gi, 'Kinh tế vĩ mô'],
  [/\bFinance\b/gi, 'Tài chính'],
  [/\bBanking\b/gi, 'Ngân hàng'],
  [/\bAccounting\b/gi, 'Kế toán'],
  [/\bMarketing\b/gi, 'Tiếp thị'],
  [/\bStrategy\b/gi, 'Chiến lược'],
  [/\bNegotiation\b/gi, 'Đàm phán'],
  [/\bDiplomacy\b/gi, 'Ngoại giao'],
  [/\bCompliance\b/gi, 'Tuân thủ'],
  [/\bGovernance\b/gi, 'Quản trị'],
  [/\bContracts\b/gi, 'Hợp đồng'],
  [/\bLegal\b/gi, 'Pháp lý'],
  [/\bPolicy\b/gi, 'Chính sách'],
  [/\bTechnology\b/gi, 'Công nghệ'],
  [/\bEngineering\b/gi, 'Kỹ thuật'],
  [/\bAnalytics\b/gi, 'Phân tích dữ liệu'],
  [/\bCybersecurity\b/gi, 'An ninh mạng'],
  [/\bSecurity\b/gi, 'Bảo mật'],
  [/\bSustainability\b/gi, 'Phát triển bền vững'],
  [/\bEnvironment\b/gi, 'Môi trường'],
  [/\bEnergy\b/gi, 'Năng lượng'],
  [/\bWorkplace\b/gi, 'Công sở'],
  [/\bCultural\b/gi, 'Văn hóa'],
  [/\bCeremonial\b/gi, 'Nghi lễ'],
  [/\bFormal\b/gi, 'Trang trọng'],
  [/\bPolite\b/gi, 'Lịch sự'],
  [/\bNeutral\b/gi, 'Trung tính'],
  [/\bCasual\b/gi, 'Thân mật'],
  [/\bWritten\b/gi, 'Văn viết'],
  [/\bSpoken\b/gi, 'Văn nói'],
  [/\bEssays\b/gi, 'Tiểu luận'],
  [/\bEssay\b/gi, 'Tiểu luận'],
  [/\bDebate\b/gi, 'Tranh luận'],
  [/\bCritique\b/gi, 'Phê bình'],
  [/\bNarrative\b/gi, 'Tự sự'],
  [/\bReflective\b/gi, 'Chiêm nghiệm'],
  [/\bAnalytical\b/gi, 'Phân tích'],
  [/\bStrategic\b/gi, 'Chiến lược'],
  [/\bOfficial\b/gi, 'Chính thức'],
  [/\bNews\b/gi, 'Tin tức'],
  [/\bPress\b/gi, 'Báo chí'],
  [/\bMedia\b/gi, 'Truyền thông'],
  [/\bTransit\b/gi, 'Giao thông'],
  [/\bCivic\b/gi, 'Công cộng'],
  [/\bWarnings\b/gi, 'Cảnh báo'],
  [/\bRules\b/gi, 'Quy định'],
  [/\bNotices\b/gi, 'Thông báo'],
  [/\bPricing\b/gi, 'Định giá'],
  [/\bManagement\b/gi, 'Quản lý'],
  [/\bHuman Resources\b/gi, 'Nhân sự'],
];

export function localizeRegister(register: string | undefined, locale: UiLocale): string {
  if (!register) return '';
  if (locale === 'en') return register;
  let out = register.trim();
  for (const [re, rep] of REGISTER_REPLACEMENTS) {
    out = out.replace(re, rep);
  }
  return out;
}

export function localizePitchType(pitchType: string, locale: UiLocale): string {
  if (locale === 'en' || !pitchType) return pitchType;
  const trimmed = pitchType.trim();
  if (trimmed === 'Fixed') return 'Cố định';
  if (trimmed === 'Phrase') return 'Cụm từ';
  if (trimmed === 'Suffix') return 'Hậu tố';
  if (trimmed === 'Particle') return 'Trợ từ';
  return trimmed;
}

export function localizeAccountRole(
  role: string | undefined,
  locale: UiLocale
): string {
  const key = (role || 'student').toLowerCase();
  if (locale === 'vi') {
    if (key === 'super_admin') return 'Quản trị cấp cao';
    if (key === 'admin') return 'Quản trị viên';
    return 'Học viên';
  }
  if (key === 'super_admin') return 'Super Admin';
  if (key === 'admin') return 'Admin';
  return 'Student';
}

export function localizeAccountStatus(
  status: string | undefined,
  locale: UiLocale
): string {
  const key = (status || 'pending').toLowerCase();
  if (locale === 'vi') {
    if (key === 'active') return 'Đang hoạt động';
    if (key === 'suspended') return 'Đã tạm khóa';
    return 'Chờ phê duyệt';
  }
  if (key === 'active') return 'Active';
  if (key === 'suspended') return 'Suspended';
  return 'Pending';
}

export function localizeChallengeCode(code: string, locale: UiLocale): string {
  if (locale === 'en' || !code) return code;
  return code
    .replace(/^Prompt\b/i, 'Đề')
    .replace(/\bProduction\b/gi, 'Lắp câu')
    .replace(/\bSynthesis\b/gi, 'Tổng hợp')
    .replace(/\bDialogue\b/gi, 'Hội thoại')
    .replace(/\bDeep Practice\b/gi, 'Luyện sâu');
}
