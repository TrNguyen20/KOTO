'use client';

import React, { useState } from 'react';
import { RubySegment } from '@/lib/koto-data';
import { useKoto } from '@/context/KotoContext';
import { shouldAutoConcealFurigana } from '@/lib/pedagogy-engine';

interface RubyTextProps {
  segments: RubySegment[];
  highlightParticle?: string;
  className?: string;
  rtClassName?: string;
  disableSmart?: boolean;
}

export function RubyText({
  segments,
  highlightParticle,
  className = '',
  rtClassName = 'font-sans text-outline font-normal',
  disableSmart = false,
}: RubyTextProps) {
  const { furiganaMode, activeJlpt, masteredSrsFrontSet, fragileSrsFrontSet, t } = useKoto();
  const [revealedIndices, setRevealedIndices] = useState<Record<number, boolean>>({});

  const plainLabel = segments.map((s) => s.text).join('');
  const hasRuby = segments.some((s) => Boolean(s.rt));

  const toggleReveal = (idx: number) => {
    setRevealedIndices((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <span
      aria-label={plainLabel}
      className={`${hasRuby ? 'koto-editorial-text inline-block' : ''} ${className}`.trim()}
    >
      <span aria-hidden="true">
        {segments.map((seg, i) => {
          const isHighlighted = highlightParticle && seg.text === highlightParticle;
          if (seg.rt) {
            const autoConceal =
              !disableSmart &&
              shouldAutoConcealFurigana({
                baseText: seg.text,
                furigana: seg.rt,
                mode: furiganaMode,
                activeJlpt,
                masteredFrontSet: masteredSrsFrontSet,
                fragileFrontSet: fragileSrsFrontSet,
              });
            const isRevealed = Boolean(revealedIndices[i]);
            const stateClass = autoConceal
              ? isRevealed
                ? 'koto-rt-revealed cursor-pointer border-b border-dotted border-tertiary/55'
                : 'koto-rt-concealed cursor-pointer border-b border-dotted border-primary/45 hover:border-primary'
              : '';

            return (
              <ruby
                key={i}
                role={autoConceal ? 'button' : undefined}
                tabIndex={autoConceal ? 0 : undefined}
                title={
                  autoConceal
                    ? isRevealed
                      ? t('Nhấn để ẩn cách đọc', 'Tap to hide reading')
                      : t('Nhấn để xem cách đọc', 'Tap to peek reading')
                    : undefined
                }
                onClick={autoConceal ? () => toggleReveal(i) : undefined}
                onKeyDown={
                  autoConceal
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleReveal(i);
                        }
                      }
                    : undefined
                }
                className={`${isHighlighted ? 'text-primary font-bold' : ''} ${stateClass}`.trim()}
              >
                {seg.text}
                <rt className={rtClassName}>{seg.rt}</rt>
              </ruby>
            );
          }
          if (
            highlightParticle &&
            seg.text.includes(highlightParticle) &&
            seg.text !== highlightParticle
          ) {
            const parts = seg.text.split(highlightParticle);
            return (
              <React.Fragment key={i}>
                {parts.map((part, pIdx) => (
                  <React.Fragment key={pIdx}>
                    {part}
                    {pIdx < parts.length - 1 && (
                      <span className="text-primary font-bold underline decoration-primary/40 underline-offset-4">
                        {highlightParticle}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </React.Fragment>
            );
          }
          return (
            <span
              key={i}
              className={
                isHighlighted
                  ? 'text-primary font-bold underline decoration-primary/40 underline-offset-4'
                  : ''
              }
            >
              {seg.text}
            </span>
          );
        })}
      </span>
    </span>
  );
}
