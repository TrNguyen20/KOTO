import { KotoRoute } from '@/lib/koto-data';

export type UiLocale = 'vi' | 'en';

export function pickLocale(locale: UiLocale, vi: string, en: string): string {
  return locale === 'vi' ? vi : en;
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
