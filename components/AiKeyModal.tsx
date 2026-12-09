'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';

export function AiKeyModal() {
  const { geminiKeyModalOpen } = useKoto();
  if (!geminiKeyModalOpen) return null;
  return <AiKeyModalContent />;
}

function AiKeyModalContent() {
  const {
    geminiKeyActive,
    geminiKeyMasked,
    setGeminiKeyModalOpen,
    geminiKeyValidating,
    activateGeminiKey,
    clearGeminiKey,
    activeTtsEngine,
    t,
  } = useKoto();

  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGeminiKeyModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setGeminiKeyModalOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim() || geminiKeyValidating) return;
    setErrorMsg(null);
    const res = await activateGeminiKey(keyInput);
    if (!res.ok) {
      setErrorMsg(
        res.error ||
          t(
            'Không thể xác thực Gemini API Key. Vui lòng kiểm tra lại.',
            'Unable to verify Gemini API key. Please check and try again.'
          )
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/45 backdrop-blur-xs"
      onClick={() => setGeminiKeyModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="koto-ai-key-modal-title"
    >
      <div
        className="w-full max-w-lg bg-surface-container-lowest rounded-lg border border-on-surface/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-sm flex items-center justify-center border ${
                geminiKeyActive
                  ? 'bg-primary-fixed/40 border-primary/40 text-primary'
                  : 'bg-surface-container border-on-surface/15 text-outline'
              }`}
            >
              {geminiKeyActive ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </div>
            <div>
              <h2
                id="koto-ai-key-modal-title"
                className="font-serif text-base font-bold text-on-surface"
              >
                {t('Kích hoạt AI Sensei & Gemini TTS', 'Activate AI Sensei & Gemini TTS')}
              </h2>
              <div className="text-[11px] font-mono text-outline">
                {geminiKeyActive
                  ? t('Trạng thái: Đang hoạt động · BYOK', 'Status: Active · BYOK')
                  : t('Trạng thái: Chưa kích hoạt (Tĩnh)', 'Status: Inactive (Locked)')}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGeminiKeyModalOpen(false)}
            className="p-1.5 rounded-sm text-outline hover:text-on-surface hover:bg-surface-container cursor-pointer"
            aria-label={t('Đóng cửa sổ', 'Close dialog')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {geminiKeyActive && (
            <div className="p-3.5 rounded-md bg-tertiary-fixed/30 border border-tertiary/30 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-tertiary">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t('Gemini API Key đã kích hoạt', 'Gemini API Key Active')}</span>
                </div>
                <div className="text-[11px] font-mono text-on-surface-variant">
                  Key: {geminiKeyMasked} ·{' '}
                  {activeTtsEngine === 'gemini-tts'
                    ? t('Âm thanh: Gemini TTS', 'Audio: Gemini TTS')
                    : t('Âm thanh: Web Speech (Ngoại tuyến)', 'Audio: Web Speech (Offline)')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => clearGeminiKey()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-error/35 text-error text-xs font-semibold hover:bg-error-container/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('Xóa Key', 'Remove Key')}</span>
              </button>
            </div>
          )}

          <p className="text-xs text-on-surface-variant leading-relaxed">
            {t(
              'KOTO chạy 100% trực tiếp trên trình duyệt (không qua server trung gian). Nhập Gemini API Key miễn phí của riêng bạn để mở khóa hội thoại AI Sensei, hỏi đáp ngữ pháp, chấm bài viết và tự động bật giọng đọc tự nhiên Gemini TTS.',
              'KOTO runs 100% client-side with zero server proxies. Enter your own free Gemini API key to unlock AI Sensei roleplay, grammar tutoring, writing evaluation, and automatically upgrade speech to Gemini TTS.'
            )}
          </p>

          <div className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant/25 space-y-2 text-xs">
            <div className="font-semibold text-on-surface">
              {t('Cách lấy Key miễn phí (30 giây):', 'Get a free key (30 seconds):')}
            </div>
            <ol className="list-decimal list-inside space-y-1 text-on-surface-variant text-[11px]">
              <li>
                {t('Mở Google AI Studio và đăng nhập tài khoản Google.', 'Open Google AI Studio and sign in.')}
              </li>
              <li>
                {t('Chọn «Create API key» để tạo khóa miễn phí (Free Tier).', 'Click «Create API key» for a free-tier key.')}
              </li>
              <li>
                {t('Dán vào ô bên dưới — key chỉ lưu cục bộ trong localStorage trên máy bạn.', 'Paste below — stored strictly in your browser localStorage.')}
              </li>
            </ol>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-secondary hover:text-primary pt-1"
            >
              <span>{t('Lấy Gemini API Key tại Google AI Studio', 'Get Gemini API key at Google AI Studio')}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-outline font-semibold">
                {geminiKeyActive
                  ? t('Thay thế bằng Gemini API Key mới', 'Replace with New Gemini API Key')
                  : t('Nhập Gemini API Key của bạn', 'Enter Your Gemini API Key')}
              </span>
              <div className="relative flex items-center">
                <KeyRound className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
                <input
                  type={showKey ? 'text' : 'password'}
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full pl-9 pr-10 py-2.5 rounded-md bg-surface-container-low border border-outline-variant/40 font-mono text-xs text-on-surface outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-2.5 p-1 text-outline hover:text-on-surface cursor-pointer"
                  aria-label={showKey ? t('Ẩn key', 'Hide key') : t('Hiện key', 'Show key')}
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {errorMsg && (
              <div className="p-3 rounded-md bg-error-container/50 border border-error/30 text-xs text-on-error-container">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-outline">
                <Volume2 className="w-3.5 h-3.5 text-secondary" />
                <span>
                  {t(
                    'Chưa có key vẫn nghe bằng Web Speech API (ja-JP).',
                    'Without a key, audio plays via Web Speech API (ja-JP).'
                  )}
                </span>
              </div>

              <button
                type="submit"
                disabled={geminiKeyValidating || !keyInput.trim()}
                className="px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                {geminiKeyValidating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t('Đang kiểm tra Key...', 'Validating Key...')}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t('Kiểm tra & Kích hoạt', 'Validate & Activate')}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
