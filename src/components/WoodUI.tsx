import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { formatBRL } from '../data/catalog';

interface ChalkboardBoxProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Ultra-Premium Soft Elevated Card: light ivory/warm cream surface (#FFFFFF / #FDF7ED)
 * with whisper-soft contours, refined 22px radius, and subtle ambient shadow
 * for maximum legibility and sophistication without heavy clunky frames.
 */
export const ChalkboardBox: React.FC<ChalkboardBoxProps> = ({
  children,
  className = '',
}) => {
  return (
    <div
      className={`relative bg-[#FFFFFF] text-[#2D1C15] rounded-[20px] p-3.5 sm:p-4 border border-[#2D1C15]/10 shadow-[0_6px_22px_-6px_rgba(45,28,21,0.06),0_1px_4px_rgba(45,28,21,0.03)] transition-all duration-200 ${className}`}
    >
      {children}
    </div>
  );
};

export const PremiumBox = ChalkboardBox;

interface StepProgressInfo {
  current: number;
  total: number;
  label?: string;
}

interface StepHeaderBarProps {
  backLabel: string;
  onBack: () => void;
  stepPill?: string;
  stepProgress?: StepProgressInfo;
  subtotal?: number;
  title: string;
  subtitle?: string;
}

function resolveStepProgress(
  stepProgress?: StepProgressInfo,
  stepPill?: string
): StepProgressInfo | null {
  if (stepProgress && stepProgress.total > 0) {
    return stepProgress;
  }
  if (!stepPill) return null;
  const match = stepPill.trim().match(/^ETAPA\s+(\d+)\s+DE\s+(\d+)$/i);
  if (!match) return null;
  const current = Number(match[1]);
  const total = Number(match[2]);
  if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) {
    return null;
  }
  return { current, total };
}

export const StepHeaderBar: React.FC<StepHeaderBarProps> = ({
  backLabel,
  onBack,
  stepPill,
  stepProgress,
  subtotal,
  title,
  subtitle,
}) => {
  const progress = resolveStepProgress(stepProgress, stepPill);

  return (
    <div className="space-y-2.5 mb-3">
      {/* Top Row: Clean Back Control, Segmented Progress Bar or Label, Live Total */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="bg-transparent hover:text-[#3E482A] px-1 py-1.5 min-h-[40px] flex items-center gap-1 text-[#2D1C15] font-brand-sans font-semibold text-xs sm:text-[13px] tracking-wide active:scale-[0.98] transition-colors shrink-0"
        >
          <ChevronLeft className="w-5 h-5 text-[#2D1C15] stroke-[2.2]" />
          <span>{backLabel}</span>
        </button>

        {progress ? (
          <div
            role="progressbar"
            aria-valuenow={progress.current}
            aria-valuemin={1}
            aria-valuemax={progress.total}
            aria-label={
              progress.label
                ? `${progress.label} (${progress.current} de ${progress.total})`
                : `Progresso ${progress.current} de ${progress.total}`
            }
            className="flex-1 max-w-[152px] sm:max-w-[184px] mx-auto flex flex-col items-center gap-1.5 px-1"
          >
            {progress.label && (
              <span className="text-[#3E482A] font-brand-sans font-bold text-[10px] uppercase tracking-[0.14em] leading-none truncate max-w-full">
                {progress.label}
              </span>
            )}
            <div className="w-full flex items-center gap-1.5">
              {Array.from({ length: progress.total }).map((_, idx) => {
                const isCompleted = idx < progress.current - 1;
                const isCurrent = idx === progress.current - 1;
                return (
                  <span
                    key={idx}
                    className={`h-[5px] flex-1 rounded-full transition-all duration-300 ${
                      isCompleted
                        ? 'bg-[#3E482A]'
                        : isCurrent
                          ? 'bg-[#F0B41E] ring-1 ring-[#2D1C15]/20'
                          : 'bg-[#2D1C15]/12'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        ) : stepPill ? (
          <span className="text-[#3E482A] font-brand-sans font-bold text-[11px] uppercase tracking-[0.14em]">
            {stepPill}
          </span>
        ) : null}

        {typeof subtotal === 'number' ? (
          <div className="text-right px-1.5 shrink-0">
            <span className="block text-[9px] font-brand-sans font-bold text-[#6B4D3E] leading-none uppercase tracking-wider">
              Subtotal
            </span>
            <span className="font-price font-bold text-xs sm:text-sm text-[#2D1C15] leading-tight">
              {formatBRL(subtotal)}
            </span>
          </div>
        ) : (
          <div className="w-12 shrink-0" />
        )}
      </div>

      {/* Clean Section Title — pure typography on canvas, zero horizontal line clutter */}
      <div className="pt-0.5 pb-1 text-center">
        <h1 className="font-brand-impact text-xl sm:text-2xl tracking-[0.06em] text-[#2D1C15] uppercase leading-tight">
          {title}
        </h1>
      </div>
    </div>
  );
};
