import React, { useState } from 'react';
import { X } from 'lucide-react';
import { usePortalLayoutMode } from './PortalReadingBar';

export interface SubsectionItem {
  id: string;
  label: string;
  count?: number;
  badge?: string | number;
  tone?: 'default' | 'alert';
}

interface SubsectionJumpBarProps {
  items: SubsectionItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  title?: string;
  summary?: string;
  variant?: 'admin' | 'developer';
  rightActions?: React.ReactNode;
  allowCollapseActive?: boolean;
}

export function getSymmetricalGridClass(
  count: number,
  maxDesktopCols: 2 | 3 | 4 | 5 = 4
): string {
  if (count <= 1) return 'grid grid-cols-1 gap-1';
  if (count === 2) return 'grid grid-cols-2 gap-1';
  if (count === 3) return 'grid grid-cols-2 sm:grid-cols-3 gap-1';
  if (count === 4) {
    return maxDesktopCols === 3
      ? 'grid grid-cols-2 gap-1'
      : 'grid grid-cols-2 sm:grid-cols-4 gap-1';
  }
  if (count === 5) {
    return maxDesktopCols === 5
      ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1'
      : 'grid grid-cols-2 sm:grid-cols-3 gap-1';
  }
  if (count === 6) return 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1';
  if (count === 8 && maxDesktopCols >= 4) {
    return 'grid grid-cols-2 sm:grid-cols-4 gap-1';
  }
  if (count === 9) return 'grid grid-cols-2 sm:grid-cols-3 gap-1';
  if (count === 10 && maxDesktopCols === 5) {
    return 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1';
  }
  return maxDesktopCols >= 4
    ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1'
    : 'grid grid-cols-2 sm:grid-cols-3 gap-1';
}

/**
 * Calm, minimalist, symmetrical subsection switcher for Admin and Developer Portals.
 * Single-elevation segmented track with uniform low-profile buttons and unboxed tabular counts.
 */
export const SubsectionJumpBar: React.FC<SubsectionJumpBarProps> = ({
  items,
  activeId,
  onSelect,
  title,
  variant = 'admin',
  rightActions,
  allowCollapseActive = false,
}) => {
  const [lastJumpedId, setLastJumpedId] = useState<string>('');
  const [layoutMode] = usePortalLayoutMode();
  const navRef = React.useRef<HTMLDivElement | null>(null);
  const isDev = variant === 'developer';
  const isControlled = typeof onSelect === 'function';
  const resolvedActiveId = isControlled ? activeId ?? '' : lastJumpedId;

  const cleanTitle = (title || '')
    .replace(/\s*·\s*Subseções\b/gi, '')
    .replace(/\s*·\s*Visão Panorâmica(?:\s*&\s*Detalhada)?\b/gi, '')
    .replace(/^Visão Panorâmica\s*·\s*/i, '')
    .replace(/^Visão panorâmica\s+(?:de|dos)\s+/i, '')
    .trim();

  const frameViewportToNav = () => {
    window.requestAnimationFrame(() => {
      const el = navRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < 8 || rect.top > window.innerHeight * 0.45) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handleClick = (id: string) => {
    if (onSelect) {
      if (allowCollapseActive && resolvedActiveId === id) {
        onSelect('');
        frameViewportToNav();
        return;
      }
      onSelect(id);
      frameViewportToNav();
      return;
    }
    setLastJumpedId(id);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const gridClass =
    layoutMode === 'list'
      ? 'grid grid-cols-1 gap-1'
      : getSymmetricalGridClass(items.length, items.length === 5 ? 5 : 4);

  return (
    <div
      ref={navRef}
      role="navigation"
      aria-label={cleanTitle || 'Navegação da seção'}
      className="scroll-mt-3 w-full max-w-full min-w-0 space-y-1.5 font-brand-sans"
    >
      {(cleanTitle || rightActions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0 px-0.5">
          {cleanTitle ? (
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#6B4D3E] truncate">
              {cleanTitle}
            </span>
          ) : (
            <span />
          )}
          {rightActions && (
            <div className="flex flex-wrap items-center gap-1.5 max-w-full min-w-0">
              {rightActions}
            </div>
          )}
        </div>
      )}

      <div className="w-full rounded-lg bg-[#F2EAE0]/80 border border-[#2D1C15]/10 p-1">
        <div className={gridClass}>
          {items.map((item) => {
            const isActive = Boolean(resolvedActiveId) && item.id === resolvedActiveId;
            const isAlert =
              item.tone === 'alert' && ((item.count ?? 0) > 0 || Boolean(item.badge));

            let btnClass = '';
            if (isActive) {
              btnClass = isDev
                ? 'bg-[#2D1C15] text-[#F0B41E] border-transparent shadow-[0_1px_2px_rgba(45,28,21,0.16)]'
                : 'bg-[#3E482A] text-[#FAF6EA] border-transparent shadow-[0_1px_2px_rgba(45,28,21,0.14)]';
            } else if (isAlert) {
              btnClass =
                'bg-[#FFFFFF] text-[#991B1B] border-[#FCA5A5]/70 hover:bg-[#FEF2F2]';
            } else {
              btnClass =
                'bg-transparent text-[#2D1C15]/85 border-transparent hover:bg-[#FFFFFF]/80 hover:text-[#2D1C15]';
            }

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isActive}
                aria-expanded={isControlled ? isActive : undefined}
                onClick={() => handleClick(item.id)}
                className={`w-full min-w-0 min-h-[36px] px-2.5 py-1.5 rounded-[3px] border text-[11.5px] font-semibold transition-colors flex items-center justify-between text-left gap-1.5 ${btnClass}`}
              >
                <span className="truncate text-left">{item.label}</span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {typeof item.count === 'number' && (
                    <span
                      className={`font-price tabular-nums text-[11px] font-bold ${
                        isActive
                          ? 'text-current opacity-85'
                          : isAlert
                            ? 'text-[#991B1B]'
                            : 'text-[#6B4D3E]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                  {item.badge !== undefined && item.badge !== '' && (
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide ${
                        isActive
                          ? 'text-current opacity-90'
                          : isAlert
                            ? 'text-[#991B1B]'
                            : 'text-[#3E482A]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isControlled && allowCollapseActive && isActive && item.id !== 'todos' && (
                    <X className="w-3 h-3 shrink-0 opacity-80" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
