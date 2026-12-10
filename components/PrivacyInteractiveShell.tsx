'use client';

import React, { useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';
import { PRIVACY_META } from '@/lib/privacy-content';

type PrivacyLangMode = 'both' | 'en' | 'vi';

interface PrivacyInteractiveShellProps {
  children: React.ReactNode;
}

export function PrivacyInteractiveShell({ children }: PrivacyInteractiveShellProps) {
  const [langMode, setLangMode] = useState<PrivacyLangMode>('both');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PRIVACY_META.contactEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard API unavailable; mailto link remains available
    }
  };

  return (
    <div data-privacy-lang={langMode} className="privacy-lang-root">
      {/* Control Strip */}
      <div className="mb-8 pb-5 border-b border-on-surface/10 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-md bg-surface-container-low border border-on-surface/10"
          role="group"
          aria-label="Privacy policy language view"
        >
          {(
            [
              { id: 'both', label: 'Bilingual · EN + VI' },
              { id: 'en', label: 'English' },
              { id: 'vi', label: 'Tiếng Việt' },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setLangMode(option.id)}
              aria-pressed={langMode === option.id}
              className={`px-3 py-1.5 rounded-xs text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                langMode === option.id
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyEmail()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-mono text-on-surface-variant hover:border-primary/40 hover:text-on-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedEmail ? (
              <>
                <Check className="w-3.5 h-3.5 text-tertiary" />
                <span>Copied {PRIVACY_META.contactEmail}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-outline" />
                <span>{PRIVACY_META.contactEmail}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest border border-on-surface/15 text-xs font-medium text-on-surface-variant hover:border-on-surface/30 hover:text-on-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-outline" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {children}
    </div>
  );
}
