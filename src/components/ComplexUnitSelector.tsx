import React, { useEffect, useMemo, useState } from 'react';
import { Building2 } from 'lucide-react';
import { ComplexStructureConfig } from '../types/order';

interface ComplexUnitSelectorProps {
  locationId: string;
  locationName: string;
  structure: ComplexStructureConfig;
  currentNumber: string;
  onSelectNumber: (num: string) => void;
  onSelectComplement: (complement: string) => void;
}

export const ComplexUnitSelector: React.FC<ComplexUnitSelectorProps> = ({
  locationId,
  locationName,
  structure,
  currentNumber,
  onSelectNumber,
  onSelectComplement,
}) => {
  const sections = structure.sections || [];
  const staircases = structure.staircases || [];
  const officialNumbers = structure.officialNumbers || [];

  const [selectedSectionIdx, setSelectedSectionIdx] = useState<number>(0);
  const [selectedBlock, setSelectedBlock] = useState<number | null>(null);
  const [selectedStairIdx, setSelectedStairIdx] = useState<number>(0);
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [selectedApt, setSelectedApt] = useState<number | null>(null);

  // Reset internal selections when switching to another complex
  useEffect(() => {
    setSelectedSectionIdx(0);
    setSelectedBlock(null);
    setSelectedStairIdx(0);
    setSelectedFloor(null);
    setSelectedApt(null);
  }, [locationId]);

  const activeSection = sections[selectedSectionIdx] || sections[0];
  const activeStair = staircases[selectedStairIdx] || staircases[0];

  const floorOptions = useMemo(() => {
    const count = activeStair?.floors || structure.floors || 0;
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [activeStair, structure.floors]);

  const apartmentOptions = useMemo(() => {
    if (!activeStair || !selectedFloor) return [];
    return activeStair.unitSuffixes.map((suffix) => selectedFloor * 100 + suffix);
  }, [activeStair, selectedFloor]);

  const composeComplement = (next: {
    sectionIdx?: number;
    block?: number | null;
    stairIdx?: number;
    floor?: number | null;
    apt?: number | null;
  }) => {
    const secIdx = next.sectionIdx ?? selectedSectionIdx;
    const blk = next.block !== undefined ? next.block : selectedBlock;
    const stIdx = next.stairIdx ?? selectedStairIdx;
    const flr = next.floor !== undefined ? next.floor : selectedFloor;
    const apt = next.apt !== undefined ? next.apt : selectedApt;

    const sec = sections[secIdx];
    const parts: string[] = [];

    if (sec && sections.length > 1 && !sec.label.toLowerCase().startsWith('bloco direto')) {
      parts.push(sec.label);
    }
    if (blk !== null) {
      parts.push(`Bloco ${blk}`);
    }
    if (staircases.length > 0 && apt !== null) {
      const stairShort = staircases[stIdx]?.label.split('(')[0].trim();
      if (stairShort) parts.push(stairShort);
      parts.push(`Apto ${apt}`);
    } else if (staircases.length === 0 && flr !== null) {
      parts.push(`${flr}º andar`);
    }

    if (parts.length > 0) {
      onSelectComplement(parts.join(' · '));
    }
  };

  return (
    <div className="mt-2 rounded-2xl bg-[#FAF6EA] border border-[#2D1C15]/10 px-3 py-2.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Building2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <p className="font-brand-sans text-[11px] font-extrabold text-[#3E482A] uppercase tracking-wide truncate">
            Estrutura · {locationName}
          </p>
        </div>
        {structure.structureNote && (
          <span className="font-brand-sans text-[10.5px] text-[#6B4D3E] hidden sm:inline truncate">
            {structure.structureNote}
          </span>
        )}
      </div>

      {/* Official Entrance Numbers (e.g., 1501 / 1495) */}
      {officialNumbers.length > 0 && (
        <div className="space-y-1">
          <p className="font-brand-sans text-[10.5px] font-bold text-[#5C463B]">
            Número de acesso
          </p>
          <div className="flex flex-wrap gap-1.5">
            {officialNumbers.map((num) => {
              const active = currentNumber.trim() === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onSelectNumber(num)}
                  className={`px-2.5 py-1 rounded-[4px] font-price text-xs font-bold tabular-nums border transition-colors ${
                    active
                      ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                      : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#EEF3EB]'
                  }`}
                >
                  Nº {num}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quadra / Entrada Switcher (when multiple sections exist) */}
      {sections.length > 1 && (
        <div className="space-y-1">
          <p className="font-brand-sans text-[10.5px] font-bold text-[#5C463B]">
            Quadra ou Entrada
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sections.map((sec, idx) => {
              const active = idx === selectedSectionIdx;
              return (
                <button
                  key={sec.label}
                  type="button"
                  onClick={() => {
                    setSelectedSectionIdx(idx);
                    setSelectedBlock(null);
                    setSelectedApt(null);
                  }}
                  className={`px-2.5 py-1 rounded-[4px] text-[11px] font-semibold border transition-colors ${
                    active
                      ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                      : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#EEF3EB]'
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Block Grid */}
      {activeSection && activeSection.blocks.length > 0 && (
        <div className="space-y-1">
          <p className="font-brand-sans text-[10.5px] font-bold text-[#5C463B]">
            Bloco
          </p>
          <div className="flex flex-wrap gap-1">
            {activeSection.blocks.map((blk) => {
              const active = selectedBlock === blk;
              return (
                <button
                  key={blk}
                  type="button"
                  onClick={() => {
                    const nextBlk = active ? null : blk;
                    setSelectedBlock(nextBlk);
                    composeComplement({ block: nextBlk });
                  }}
                  className={`min-w-[32px] h-[28px] px-1.5 rounded-[4px] font-price text-xs font-semibold tabular-nums border transition-colors ${
                    active
                      ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                      : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EEF3EB]'
                  }`}
                >
                  {blk}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Staircase + Floor + Apartment (for COHAB / Dilermando Reis 2-staircase layout) */}
      {staircases.length > 0 && selectedBlock !== null && (
        <div className="space-y-2 pt-1.5 border-t border-[#2D1C15]/8">
          <div className="flex flex-wrap items-center gap-1.5">
            {staircases.map((st, idx) => {
              const active = idx === selectedStairIdx;
              return (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => {
                    setSelectedStairIdx(idx);
                    setSelectedApt(null);
                  }}
                  className={`px-2.5 py-1 rounded-[4px] text-[11px] font-semibold border transition-colors ${
                    active
                      ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                      : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EEF3EB]'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-brand-sans text-[10.5px] font-bold text-[#5C463B] mr-1">
              Andar:
            </span>
            {floorOptions.map((fl) => {
              const active = selectedFloor === fl;
              return (
                <button
                  key={fl}
                  type="button"
                  onClick={() => {
                    setSelectedFloor(fl);
                    setSelectedApt(null);
                  }}
                  className={`min-w-[34px] h-[28px] px-2 rounded-[4px] font-price text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                      : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EEF3EB]'
                  }`}
                >
                  {fl}º
                </button>
              );
            })}
          </div>

          {apartmentOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-brand-sans text-[10.5px] font-bold text-[#5C463B] mr-1">
                Apto:
              </span>
              {apartmentOptions.map((apt) => {
                const active = selectedApt === apt;
                return (
                  <button
                    key={apt}
                    type="button"
                    onClick={() => {
                      setSelectedApt(apt);
                      composeComplement({ apt });
                    }}
                    className={`min-w-[44px] h-[30px] px-2.5 rounded-[4px] font-price text-xs font-bold tabular-nums border transition-colors ${
                      active
                        ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                        : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EEF3EB]'
                    }`}
                  >
                    {apt}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Simple Floor Selector (e.g., CCPL 4 floors without fixed unit suffixes yet) */}
      {staircases.length === 0 && floorOptions.length > 0 && selectedBlock !== null && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#2D1C15]/8">
          <span className="font-brand-sans text-[10.5px] font-bold text-[#5C463B] mr-1">
            Andar:
          </span>
          {floorOptions.map((fl) => {
            const active = selectedFloor === fl;
            return (
              <button
                key={fl}
                type="button"
                onClick={() => {
                  const nextFl = active ? null : fl;
                  setSelectedFloor(nextFl);
                  composeComplement({ floor: nextFl });
                }}
                className={`min-w-[34px] h-[28px] px-2 rounded-[4px] font-price text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                    : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EEF3EB]'
                }`}
              >
                {fl}º
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
