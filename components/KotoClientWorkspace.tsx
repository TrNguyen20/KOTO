'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import { KotoProvider, useKoto } from '@/context/KotoContext';
import { ServiceWorkerRegistrar } from '@/components/PwaManager';
import { LoginGateView } from '@/components/views/LoginGateView';

function ViewLoadingFallback() {
  return (
    <div className="py-16 flex items-center justify-center">
      <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-md bg-surface-container-low border border-outline-variant/30 text-xs font-mono text-outline">
        <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
        <span>KOTO · Loading module...</span>
      </div>
    </div>
  );
}

const KotoShell = dynamic(
  () => import('@/components/KotoShell').then((m) => m.KotoShell),
  { ssr: false }
);
const AdminSheetsView = dynamic(
  () => import('@/components/views/AdminSheetsView').then((m) => m.AdminSheetsView),
  { ssr: false, loading: ViewLoadingFallback }
);
const DashboardView = dynamic(
  () => import('@/components/views/DashboardView').then((m) => m.DashboardView),
  { ssr: false, loading: ViewLoadingFallback }
);
const LearningPathView = dynamic(
  () => import('@/components/views/LearningPathView').then((m) => m.LearningPathView),
  { ssr: false, loading: ViewLoadingFallback }
);
const InteractiveLessonView = dynamic(
  () => import('@/components/views/InteractiveLessonView').then((m) => m.InteractiveLessonView),
  { ssr: false, loading: ViewLoadingFallback }
);
const VocabularyLabView = dynamic(
  () => import('@/components/views/VocabularyLabView').then((m) => m.VocabularyLabView),
  { ssr: false, loading: ViewLoadingFallback }
);
const KanjiStudioView = dynamic(
  () => import('@/components/views/KanjiStudioView').then((m) => m.KanjiStudioView),
  { ssr: false, loading: ViewLoadingFallback }
);
const KanaFoundationView = dynamic(
  () => import('@/components/views/KanaFoundationView').then((m) => m.KanaFoundationView),
  { ssr: false, loading: ViewLoadingFallback }
);
const GrammarStudioView = dynamic(
  () => import('@/components/views/GrammarStudioView').then((m) => m.GrammarStudioView),
  { ssr: false, loading: ViewLoadingFallback }
);
const ListeningLabView = dynamic(
  () => import('@/components/views/ListeningLabView').then((m) => m.ListeningLabView),
  { ssr: false, loading: ViewLoadingFallback }
);
const ExamCenterView = dynamic(
  () => import('@/components/views/ExamCenterView').then((m) => m.ExamCenterView),
  { ssr: false, loading: ViewLoadingFallback }
);
const AiSenseiTutorView = dynamic(
  () => import('@/components/views/AiSenseiTutorView').then((m) => m.AiSenseiTutorView),
  { ssr: false, loading: ViewLoadingFallback }
);
const CultureKeigoView = dynamic(
  () => import('@/components/views/SecondaryPillarsView').then((m) => m.CultureKeigoView),
  { ssr: false, loading: ViewLoadingFallback }
);
const ReadingLibraryView = dynamic(
  () => import('@/components/views/SecondaryPillarsView').then((m) => m.ReadingLibraryView),
  { ssr: false, loading: ViewLoadingFallback }
);
const ReviewCenterView = dynamic(
  () => import('@/components/views/SecondaryPillarsView').then((m) => m.ReviewCenterView),
  { ssr: false, loading: ViewLoadingFallback }
);
const SettingsView = dynamic(
  () => import('@/components/views/SecondaryPillarsView').then((m) => m.SettingsView),
  { ssr: false, loading: ViewLoadingFallback }
);
const SpeakingDialogueView = dynamic(
  () => import('@/components/views/SecondaryPillarsView').then((m) => m.SpeakingDialogueView),
  { ssr: false, loading: ViewLoadingFallback }
);
const WritingCompositionView = dynamic(
  () => import('@/components/views/SecondaryPillarsView').then((m) => m.WritingCompositionView),
  { ssr: false, loading: ViewLoadingFallback }
);

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class KotoErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected application error.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface-container-lowest rounded-lg border border-error/30 p-6 space-y-3">
            <h1 className="font-serif text-xl font-bold text-primary">
              KOTO Workspace Error
            </h1>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Something interrupted the current session. Reload the page to restore your synced state.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function KotoRouteViewport() {
  const { route } = useKoto();

  const renderView = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardView />;
      case 'learning-path':
        return <LearningPathView />;
      case 'lesson':
        return <InteractiveLessonView />;
      case 'vocabulary-lab':
        return <VocabularyLabView />;
      case 'kanji-studio':
        return <KanjiStudioView />;
      case 'kana-foundation':
        return <KanaFoundationView />;
      case 'grammar-studio':
        return <GrammarStudioView />;
      case 'listening-and-shadowing':
        return <ListeningLabView />;
      case 'jlpt-exam-center':
        return <ExamCenterView />;
      case 'ai-sensei-tutor':
        return <AiSenseiTutorView />;
      case 'review-center':
        return <ReviewCenterView />;
      case 'speaking-and-dialogue':
        return <SpeakingDialogueView />;
      case 'reading-and-library':
        return <ReadingLibraryView />;
      case 'writing-and-composition':
        return <WritingCompositionView />;
      case 'culture-and-keigo':
        return <CultureKeigoView />;
      case 'settings':
        return <SettingsView />;
      case 'admin-database':
        return <AdminSheetsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={route}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
      >
        {renderView()}
      </motion.div>
    </AnimatePresence>
  );
}

function AuthenticatedWorkspace() {
  const { firebaseUser, userAccount } = useKoto();

  if (!firebaseUser || userAccount?.status !== 'active') {
    return <LoginGateView />;
  }

  return (
    <KotoShell>
      <KotoRouteViewport />
    </KotoShell>
  );
}

export function KotoClientWorkspace() {
  return (
    <KotoErrorBoundary>
      <KotoProvider>
        <ServiceWorkerRegistrar />
        <AuthenticatedWorkspace />
      </KotoProvider>
    </KotoErrorBoundary>
  );
}
