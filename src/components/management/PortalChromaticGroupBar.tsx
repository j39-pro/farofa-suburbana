import React from 'react';
import { ChevronDown } from 'lucide-react';

export type ChromaticGroupTone = 'terracotta' | 'amber' | 'olive' | 'plum';

export interface ChromaticGroupOption<TGroupId extends string = string> {
  id: TGroupId;
  label: string;
  tone: ChromaticGroupTone;
  icon: React.ReactNode;
  itemCount: number;
  alertCount?: number;
}

interface PortalChromaticGroupBarProps<TGroupId extends string> {
  groups: ChromaticGroupOption<TGroupId>[];
  activeGroupId: TGroupId;
  onSelectGroup: (groupId: TGroupId) => void;
  ariaLabel?: string;
}

const TONE_STYLES: Record<
  ChromaticGroupTone,
  {
    active: string;
    activeMeta: string;
    activeAlert: string;
    inactive: string;
    inactiveIcon: string;
    inactiveAlert: string;
  }
> = {
  terracotta: {
    active: 'bg-[#B84A27] border-[#B84A27] text-[#FAF6EA] shadow-xs',
    activeMeta: 'text-[#FAF6EA]/85',
    activeAlert: 'bg-[#FAF6EA] text-[#9E3B1C]',
    inactive:
      'bg-[#FFFFFF] border-[#2D1C15]/14 border-l-[4px] border-l-[#B84A27] hover:bg-[#FDF1EC] text-[#2D1C15]',
    inactiveIcon: 'text-[#B84A27]',
    inactiveAlert: 'bg-[#FDF1EC] text-[#9E3B1C] border border-[#B84A27]/30',
  },
  amber: {
    active: 'bg-[#B7791F] border-[#B7791F] text-[#FAF6EA] shadow-xs',
    activeMeta: 'text-[#FAF6EA]/85',
    activeAlert: 'bg-[#FAF6EA] text-[#8A5610]',
    inactive:
      'bg-[#FFFFFF] border-[#2D1C15]/14 border-l-[4px] border-l-[#B7791F] hover:bg-[#FDF7E4] text-[#2D1C15]',
    inactiveIcon: 'text-[#B7791F]',
    inactiveAlert: 'bg-[#FDF7E4] text-[#8A5610] border border-[#B7791F]/35',
  },
  olive: {
    active: 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA] shadow-xs',
    activeMeta: 'text-[#FAF6EA]/85',
    activeAlert: 'bg-[#F0B41E] text-[#2D1C15]',
    inactive:
      'bg-[#FFFFFF] border-[#2D1C15]/14 border-l-[4px] border-l-[#3E482A] hover:bg-[#EFF5EC] text-[#2D1C15]',
    inactiveIcon: 'text-[#3E482A]',
    inactiveAlert: 'bg-[#EFF5EC] text-[#3E482A] border border-[#3E482A]/30',
  },
  plum: {
    active: 'bg-[#6B3FA0] border-[#6B3FA0] text-[#FAF6EA] shadow-xs',
    activeMeta: 'text-[#FAF6EA]/85',
    activeAlert: 'bg-[#FAF6EA] text-[#552D85]',
    inactive:
      'bg-[#FFFFFF] border-[#2D1C15]/14 border-l-[4px] border-l-[#6B3FA0] hover:bg-[#F5F0FA] text-[#2D1C15]',
    inactiveIcon: 'text-[#6B3FA0]',
    inactiveAlert: 'bg-[#F5F0FA] text-[#552D85] border border-[#6B3FA0]/30',
  },
};

/**
 * Symmetrical 4-group chromatic navigation bar shared by ADM and DEV portals.
 * Uses calm, noble earthy tones (Terracotta, Amber, Olive, Plum) so the eye
 * recognizes each functional world instantaneously without visual fatigue.
 */
export function PortalChromaticGroupBar<TGroupId extends string>({
  groups,
  activeGroupId,
  onSelectGroup,
  ariaLabel = 'Grupos de navegação',
}: PortalChromaticGroupBarProps<TGroupId>) {
  if (groups.length <= 1) return null;

  const gridClass =
    groups.length === 2
      ? 'grid-cols-2'
      : groups.length === 3
        ? 'grid-cols-3'
        : 'grid-cols-2 lg:grid-cols-4';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`grid ${gridClass} gap-2 min-w-0`}
    >
      {groups.map((group) => {
        const isActive = group.id === activeGroupId;
        const styles = TONE_STYLES[group.tone];
        const hasAlert = Boolean(group.alertCount && group.alertCount > 0);

        return (
          <button
            key={group.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectGroup(group.id)}
            className={`h-full min-h-[52px] px-2.5 sm:px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-1.5 sm:gap-2 transition-colors touch-manipulation min-w-0 ${
              isActive ? styles.active : styles.inactive
            }`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span
                className={`shrink-0 ${
                  isActive ? 'text-[#FAF6EA]' : styles.inactiveIcon
                }`}
              >
                {group.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-[13px] font-extrabold leading-snug break-words">
                  {group.label}
                </p>
                <p
                  className={`font-price tabular-nums text-[10.5px] font-semibold leading-tight mt-0.5 ${
                    isActive ? styles.activeMeta : 'text-[#6B4D3E]'
                  }`}
                >
                  {group.itemCount} {group.itemCount === 1 ? 'item' : 'itens'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {hasAlert && (
                <span
                  className={`font-price tabular-nums text-[10.5px] font-extrabold px-1.5 py-0.5 rounded-md leading-none ${
                    isActive ? styles.activeAlert : styles.inactiveAlert
                  }`}
                >
                  {group.alertCount}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform shrink-0 ${
                  isActive
                    ? 'rotate-180 text-[#FAF6EA]/90'
                    : 'text-[#6B4D3E]/55'
                }`}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
