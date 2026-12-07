import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Home,
  MapPin,
  Search,
  Store,
  X,
} from 'lucide-react';
import { MotorcycleIcon } from './MotorcycleIcon';
import { formatBRL } from '../data/catalog';
import {
  computeEffectiveFee,
  LOCATION_TYPE_LABELS,
  matchDeliveryLocations,
  matchDeliveryZones,
  normalizeTextKey,
} from '../data/deliveryCatalog';
import type { SavedFavoriteAddress } from '../data/favoriteAddresses';
import { matchesMultiKeywordText } from '../utils/smartSearchEngine';
import { getStoreOperatingStatus } from '../utils/sundaySchedule';
import { DeliveryLocation, DeliveryZone, StoreSettings } from '../types/order';
import { lockBodyScroll } from '../utils/bodyScrollLock';

function renderHighlightedMatch(text: string, query: string): React.ReactNode {
  const cleanQuery = query.trim();
  if (!cleanQuery) return text;
  const tokens = cleanQuery
    .split(/\s+/)
    .map((t) => normalizeTextKey(t))
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return text;

  // Build accent-normalized index map back to original string indices
  let normalized = '';
  const origIndices: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    for (let k = 0; k < ch.length; k++) {
      normalized += ch[k];
      origIndices.push(i);
    }
  }

  const ranges: [number, number][] = [];
  for (const token of tokens) {
    let startAt = 0;
    while (startAt < normalized.length) {
      const idx = normalized.indexOf(token, startAt);
      if (idx === -1) break;
      const origStart = origIndices[idx];
      const origEnd = origIndices[idx + token.length - 1] + 1;
      ranges.push([origStart, origEnd]);
      startAt = idx + token.length;
    }
  }

  if (ranges.length === 0) return text;
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (!last || r[0] > last[1]) {
      merged.push([r[0], r[1]]);
    } else {
      last[1] = Math.max(last[1], r[1]);
    }
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([start, end], i) => {
    if (cursor < start) {
      parts.push(text.slice(cursor, start));
    }
    parts.push(
      <mark
        key={`hl-${i}-${start}`}
        className="bg-[#F0B41E]/25 text-[#2D1C15] rounded-[2px] px-0.5"
      >
        {text.slice(start, end)}
      </mark>
    );
    cursor = end;
  });
  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }
  return parts;
}

interface LocaisModalProps {
  isOpen: boolean;
  initialQuery?: string;
  storeSettings: StoreSettings;
  deliveryZones: DeliveryZone[];
  deliveryLocations: DeliveryLocation[];
  savedAddresses?: SavedFavoriteAddress[];
  onSelectSavedAddress?: (addr: SavedFavoriteAddress) => void;
  onSaveFavoriteLocation?: (
    zone: DeliveryZone,
    location: DeliveryLocation,
    label: string,
    details?: { number?: string; complement?: string }
  ) => void;
  onRemoveSavedAddress?: (id: string) => void;
  onSelectLocation?: (zone: DeliveryZone, location: DeliveryLocation) => void;
  onClose: () => void;
}

export const LocaisModal: React.FC<LocaisModalProps> = ({
  isOpen,
  initialQuery = '',
  storeSettings,
  deliveryZones,
  deliveryLocations,
  savedAddresses = [],
  onSelectSavedAddress,
  onSaveFavoriteLocation,
  onRemoveSavedAddress,
  onSelectLocation,
  onClose,
}) => {
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [expandedZoneId, setExpandedZoneId] = useState<string | null>(null);
  const [savingLocId, setSavingLocId] = useState<string | null>(null);
  const [draftNumber, setDraftNumber] = useState('');
  const [draftComplement, setDraftComplement] = useState('');
  const [draftCustomLabel, setDraftCustomLabel] = useState('');
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const handleCopyStoreAddress = async () => {
    try {
      await navigator.clipboard.writeText(storeSettings.address);
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2200);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = storeSettings.address;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) {
          setCopiedAddress(true);
          window.setTimeout(() => setCopiedAddress(false), 2200);
        }
      } catch {
        // Ignore if clipboard is completely unavailable
      }
    }
  };

  const activeZones = useMemo(
    () => deliveryZones.filter((z) => z.active),
    [deliveryZones]
  );

  const activeLocations = useMemo(
    () => deliveryLocations.filter((l) => l.active),
    [deliveryLocations]
  );

  const normalizedQuery = normalizeTextKey(searchTerm);

  const zoneEntries = useMemo(() => {
    if (!normalizedQuery) {
      return activeZones.map((zone) => {
        const locsInZone = activeLocations.filter((l) => l.zoneId === zone.id);
        return {
          zone,
          totalLocs: locsInZone.length,
          visibleLocs: locsInZone,
          relevanceScore: 0,
        };
      });
    }

    const smartZoneSuggestions = matchDeliveryZones(activeZones, searchTerm).suggestions;
    const zoneOrderMap = new Map<string, number>();
    smartZoneSuggestions.forEach((z, idx) => zoneOrderMap.set(z.id, idx));

    const smartLocSuggestions = matchDeliveryLocations(activeLocations, searchTerm).suggestions;
    const locOrderMap = new Map<string, number>();
    smartLocSuggestions.forEach((l, idx) => locOrderMap.set(l.id, idx));

    return activeZones
      .map((zone) => {
        const locsInZone = activeLocations.filter((l) => l.zoneId === zone.id);
        const zoneDirectRank = zoneOrderMap.get(zone.id);
        const zoneMatchedDirectly = zoneDirectRank !== undefined;

        const matchedLocs = locsInZone
          .filter((l) => {
            if (locOrderMap.has(l.id)) return true;
            return normalizeTextKey(
              `${l.name} ${l.reference} ${LOCATION_TYPE_LABELS[l.locationType]}`
            ).includes(normalizedQuery);
          })
          .sort((a, b) => {
            const rankA = locOrderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
            const rankB = locOrderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
            if (rankA !== rankB) return rankA - rankB;
            return a.name.localeCompare(b.name, 'pt-BR');
          });

        if (!zoneMatchedDirectly && matchedLocs.length === 0) {
          return null;
        }

        const visibleLocs =
          matchedLocs.length > 0 ? matchedLocs : zoneMatchedDirectly ? locsInZone : [];

        const relevanceScore = zoneMatchedDirectly
          ? zoneDirectRank!
          : 1000 +
            Math.min(
              ...matchedLocs.map((l) => locOrderMap.get(l.id) ?? 999)
            );

        return {
          zone,
          totalLocs: locsInZone.length,
          visibleLocs,
          relevanceScore,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .sort(
        (a, b) =>
          a.relevanceScore - b.relevanceScore ||
          a.zone.neighborhood.localeCompare(b.zone.neighborhood, 'pt-BR')
      );
  }, [activeZones, activeLocations, normalizedQuery, searchTerm]);

  const visibleLocationsCount = useMemo(
    () => zoneEntries.reduce((sum, entry) => sum + entry.visibleLocs.length, 0),
    [zoneEntries]
  );

  const matchingSavedAddresses = useMemo(() => {
    if (!normalizedQuery) return savedAddresses;
    return savedAddresses.filter((addr) =>
      matchesMultiKeywordText(
        searchTerm,
        addr.label,
        addr.street,
        addr.neighborhood,
        addr.number,
        addr.complement,
        addr.reference
      )
    );
  }, [savedAddresses, normalizedQuery, searchTerm]);

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
      setExpandedZoneId(null);
      setSavingLocId(null);
      setDraftNumber('');
      setDraftComplement('');
      setDraftCustomLabel('');
      return;
    }
    if (initialQuery) {
      setSearchTerm(initialQuery);
    }
    setNowTick(Date.now());
    const intervalId = window.setInterval(() => setNowTick(Date.now()), 60000);
    const unlockScroll = lockBodyScroll();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearInterval(intervalId);
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, initialQuery, onClose]);

  const operatingStatus = useMemo(
    () => getStoreOperatingStatus(new Date(nowTick)),
    [nowTick]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const mapsQuery = encodeURIComponent(storeSettings.address);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#2D1C15]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="locais-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md md:max-w-2xl bg-[#FFFFFF] text-[#2D1C15] rounded-[20px] border border-[#2D1C15]/12 shadow-[0_24px_60px_rgba(45,28,21,0.22)] h-[min(90dvh,720px)] max-h-[90dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FAF6EA] px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MotorcycleIcon className="w-4 h-4 text-[#3E482A] shrink-0" />
            <h2
              id="locais-modal-title"
              className="font-brand-impact text-base sm:text-lg tracking-wide text-[#2D1C15] truncate uppercase"
            >
              NOSSO LOCAL &amp; ENTREGA
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de locais"
            className="w-9 h-9 bg-transparent text-[#2D1C15] hover:text-[#3E482A] flex items-center justify-center active:scale-95 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Compact Store Metadata Strip (Live Operating Status + Discreet Actions, Full-Width Single-Line Address) */}
        <div className="shrink-0 bg-[#F8F3EB] border-b border-[#2D1C15]/10 px-4 py-2.5 space-y-1.5 font-brand-sans">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B4D3E]">
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              <Clock className="w-3.5 h-3.5 shrink-0 text-[#6B4D3E]/80" />
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  operatingStatus.isOpen
                    ? operatingStatus.closingSoon
                      ? 'bg-[#C4922E]'
                      : 'bg-[#3E482A]'
                    : 'bg-[#6B4D3E]/45'
                }`}
              />
              <span
                className={`truncate ${
                  operatingStatus.isOpen
                    ? 'font-semibold text-[#3E482A]'
                    : 'font-medium text-[#6B4D3E]'
                }`}
              >
                {operatingStatus.label}
              </span>
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyStoreAddress}
                aria-label="Copiar endereço da loja"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B4D3E] hover:text-[#2D1C15] py-0.5 transition-colors whitespace-nowrap"
              >
                {copiedAddress ? (
                  <>
                    <Check className="w-3 h-3 text-[#3E482A]" />
                    <span className="text-[#3E482A] font-semibold">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copiar</span>
                  </>
                )}
              </button>

              <span className="text-[#2D1C15]/20 select-none" aria-hidden="true">
                ·
              </span>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir localização no Google Maps"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B4D3E] hover:text-[#2D1C15] py-0.5 transition-colors whitespace-nowrap"
              >
                <MapPin className="w-3 h-3" />
                <span>Mapa</span>
              </a>
            </div>
          </div>

          <div className="flex items-center gap-1.5 w-full min-w-0">
            <Store className="w-3.5 h-3.5 shrink-0 text-[#6B4D3E]/80" />
            <p
              title={storeSettings.address}
              className="text-[11.5px] sm:text-xs font-medium text-[#2D1C15]/90 truncate w-full"
            >
              {storeSettings.address}
            </p>
          </div>
        </div>

        {/* Primary Focus: Search & Generous Scrollable Delivery Zones */}
        <div className="flex-1 min-h-0 flex flex-col px-4 pt-3 pb-2 bg-[#FFFFFF] font-brand-sans">
          <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B4D3E]">
              {normalizedQuery
                ? `Resultados (${zoneEntries.length} ${zoneEntries.length === 1 ? 'bairro' : 'bairros'})`
                : `Bairros e taxas de entrega (${activeZones.length})`}
            </span>
            <span className="text-[11px] text-[#6B4D3E]/80 tabular-nums">
              {normalizedQuery
                ? `${visibleLocationsCount} ${visibleLocationsCount === 1 ? 'local' : 'locais'}`
                : `${activeLocations.length} locais`}
            </span>
          </div>

          {matchingSavedAddresses.length > 0 && (
            <div className="flex items-center gap-1.5 mb-2 overflow-x-auto no-scrollbar shrink-0">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#6B4D3E]/85 shrink-0">
                Salvos:
              </span>
              {matchingSavedAddresses.map((addr) => {
                const lowerLabel = addr.label.toLowerCase();
                const LabelIcon =
                  lowerLabel === 'casa'
                    ? Home
                    : lowerLabel === 'trabalho'
                      ? Briefcase
                      : MapPin;
                return (
                  <div
                    key={addr.id}
                    className="inline-flex items-center bg-[#EEF3EB] border border-[#3E482A]/20 rounded-[3px] shrink-0 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSavedAddress?.(addr)}
                      title={`${addr.label}: ${addr.street}${addr.number ? `, ${addr.number}` : ''} (${addr.neighborhood})`}
                      className="inline-flex items-center gap-1.5 px-2.5 min-h-[32px] text-[11px] font-semibold text-[#2D1C15] hover:bg-[#E2ECDC] transition-colors"
                    >
                      <LabelIcon className="w-3 h-3 text-[#3E482A] shrink-0" />
                      <span>{addr.label}</span>
                      <span className="text-[10px] font-normal text-[#6B4D3E] max-w-[130px] truncate">
                        · {addr.street}
                        {addr.number ? `, ${addr.number}` : ''}
                      </span>
                    </button>
                    {onRemoveSavedAddress && (
                      <button
                        type="button"
                        onClick={() => onRemoveSavedAddress(addr.id)}
                        aria-label={`Remover endereço salvo ${addr.label}`}
                        className="px-1.5 min-h-[32px] text-[#6B4D3E]/70 hover:text-[#2D1C15] hover:bg-[#E2ECDC] transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2 bg-[#FAF7F2] border border-[#2D1C15]/12 focus-within:border-[#3E482A]/50 rounded-[4px] px-3 py-2 mb-2.5 shrink-0 transition-colors">
            <Search className="w-4 h-4 text-[#6B4D3E] shrink-0" />
            <input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
              aria-label="Filtrar bairros, ruas, becos, travessas, referências ou CEP"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Ex: rua barcelona cachambi, beco, CEP ou bairro..."
              className="w-full bg-transparent text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Limpar busca"
                className="p-0.5 text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
            {zoneEntries.map(({ zone, totalLocs, visibleLocs }) => {
              const isExpanded =
                Boolean(normalizedQuery) || expandedZoneId === zone.id;
              return (
                <div
                  key={zone.id}
                  className="rounded-[4px] bg-[#FAF7F2]/70 border border-[#2D1C15]/10 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedZoneId((prev) =>
                        prev === zone.id ? null : zone.id
                      )
                    }
                    className="w-full min-h-[46px] px-3 py-2 flex items-center justify-between gap-2.5 text-left hover:bg-[#F3ECE1] transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-[#3E482A] shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#6B4D3E] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#2D1C15] truncate">
                          {renderHighlightedMatch(zone.neighborhood, searchTerm)}
                        </p>
                        <p className="text-[11px] text-[#6B4D3E]">
                          {normalizedQuery
                            ? `${visibleLocs.length} de ${totalLocs} ${totalLocs === 1 ? 'local' : 'locais'}`
                            : `${totalLocs} ${totalLocs === 1 ? 'local' : 'locais'}`}{' '}
                          · ~{zone.estimatedMinutes} min
                        </p>
                      </div>
                    </div>
                    <span className="font-price text-xs font-semibold text-[#2D1C15] bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-[3px] px-2 py-1 shrink-0">
                      {zone.fee > 0 ? formatBRL(zone.fee) : 'A definir'}
                    </span>
                  </button>

                  {isExpanded && visibleLocs.length > 0 && (
                    <div className="border-t border-[#2D1C15]/8 bg-[#FFFFFF] divide-y divide-[#2D1C15]/6">
                      {visibleLocs.map((loc) => {
                        const eff = computeEffectiveFee(loc, zone);
                        const savedMatch = savedAddresses.find(
                          (addr) =>
                            addr.locationId === loc.id ||
                            normalizeTextKey(addr.street) === normalizeTextKey(loc.name)
                        );
                        const isPickingLabel = savingLocId === loc.id;
                        const rowContent = (
                          <>
                            <div className="min-w-0 leading-snug text-left">
                              <span className="text-[#2D1C15] font-medium">
                                {renderHighlightedMatch(loc.name, searchTerm)}
                              </span>
                              {loc.reference && (
                                <span className="text-[#6B4D3E]">
                                  {' '}
                                  ({renderHighlightedMatch(loc.reference, searchTerm)})
                                </span>
                              )}
                              <span className="ml-1.5 text-[10px] text-[#6B4D3E]/75 uppercase">
                                {LOCATION_TYPE_LABELS[loc.locationType]}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`font-price text-xs font-semibold ${
                                  eff <= 0
                                    ? 'text-[#6B4D3E]'
                                    : !loc.usesZoneDefaultFee
                                      ? 'text-[#3E482A]'
                                      : 'text-[#2D1C15]'
                                }`}
                              >
                                {eff > 0 ? formatBRL(eff) : 'A definir'}
                              </span>
                              {onSelectLocation && (
                                <ChevronRight className="w-3.5 h-3.5 text-[#6B4D3E]/55 group-hover:text-[#3E482A] transition-colors" />
                              )}
                            </div>
                          </>
                        );

                        return onSelectLocation ? (
                          <div key={loc.id}>
                            <div className="flex items-stretch">
                              <button
                                type="button"
                                onClick={() => onSelectLocation(zone, loc)}
                                title={`Selecionar ${loc.name} para entrega`}
                                className="group flex-1 min-w-0 min-h-[42px] px-3 py-2 flex items-center justify-between gap-2.5 text-xs hover:bg-[#FAF7F2] active:bg-[#EEF3EB] transition-colors cursor-pointer"
                              >
                                {rowContent}
                              </button>
                              {onSaveFavoriteLocation && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isPickingLabel) {
                                      setSavingLocId(null);
                                      return;
                                    }
                                    setSavingLocId(loc.id);
                                    setDraftNumber(savedMatch?.number || '');
                                    setDraftComplement(savedMatch?.complement || '');
                                    setDraftCustomLabel(
                                      savedMatch &&
                                        !['casa', 'trabalho'].includes(
                                          savedMatch.label.toLowerCase()
                                        )
                                        ? savedMatch.label
                                        : ''
                                    );
                                  }}
                                  aria-label={`Salvar ${loc.name} como favorito`}
                                  title={
                                    savedMatch
                                      ? `Salvo como ${savedMatch.label}`
                                      : 'Salvar como endereço favorito'
                                  }
                                  className={`px-2.5 min-w-[38px] min-h-[42px] flex items-center justify-center border-l border-[#2D1C15]/6 transition-colors ${
                                    savedMatch || isPickingLabel
                                      ? 'text-[#3E482A] bg-[#EEF3EB]/70'
                                      : 'text-[#6B4D3E]/60 hover:text-[#3E482A] hover:bg-[#FAF7F2]'
                                  }`}
                                >
                                  <Bookmark
                                    className={`w-3.5 h-3.5 ${
                                      savedMatch ? 'fill-[#3E482A]' : ''
                                    }`}
                                  />
                                </button>
                              )}
                            </div>

                            {isPickingLabel && onSaveFavoriteLocation && (
                              <div className="px-3 py-2.5 bg-[#F8F3EB] border-t border-[#2D1C15]/8 space-y-2">
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input
                                    type="text"
                                    value={draftNumber}
                                    onChange={(e) => setDraftNumber(e.target.value)}
                                    placeholder="Número (ex: 120)"
                                    aria-label="Número do endereço"
                                    className="w-full min-h-[34px] px-2.5 bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-[3px] text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/55 focus:outline-none focus:border-[#3E482A]/60"
                                  />
                                  <input
                                    type="text"
                                    value={draftComplement}
                                    onChange={(e) => setDraftComplement(e.target.value)}
                                    placeholder="Complemento (opcional)"
                                    aria-label="Complemento do endereço"
                                    className="w-full min-h-[34px] px-2.5 bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-[3px] text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/55 focus:outline-none focus:border-[#3E482A]/60"
                                  />
                                </div>

                                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                  <div className="flex items-center gap-1.5">
                                    {(['Casa', 'Trabalho'] as const).map((preset) => (
                                      <button
                                        key={preset}
                                        type="button"
                                        onClick={() => {
                                          onSaveFavoriteLocation(zone, loc, preset, {
                                            number: draftNumber,
                                            complement: draftComplement,
                                          });
                                          setSavingLocId(null);
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 min-h-[32px] bg-[#FFFFFF] border border-[#3E482A]/30 text-[11px] font-semibold text-[#3E482A] hover:bg-[#EEF3EB] transition-colors"
                                      >
                                        {preset === 'Casa' ? (
                                          <Home className="w-3 h-3" />
                                        ) : (
                                          <Briefcase className="w-3 h-3" />
                                        )}
                                        <span>{preset}</span>
                                      </button>
                                    ))}
                                  </div>

                                  <div className="flex items-center gap-1 flex-1 min-w-[140px]">
                                    <input
                                      type="text"
                                      maxLength={18}
                                      value={draftCustomLabel}
                                      onChange={(e) => setDraftCustomLabel(e.target.value)}
                                      placeholder="Outro apelido..."
                                      aria-label="Apelido personalizado do endereço"
                                      className="flex-1 min-w-0 min-h-[32px] px-2 bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-[3px] text-[11px] text-[#2D1C15] placeholder:text-[#6B4D3E]/55 focus:outline-none focus:border-[#3E482A]/60"
                                    />
                                    {draftCustomLabel.trim() && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onSaveFavoriteLocation(
                                            zone,
                                            loc,
                                            draftCustomLabel.trim(),
                                            {
                                              number: draftNumber,
                                              complement: draftComplement,
                                            }
                                          );
                                          setSavingLocId(null);
                                        }}
                                        className="px-2.5 min-h-[32px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-semibold hover:bg-[#4B5734] transition-colors"
                                      >
                                        Salvar
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setSavingLocId(null)}
                                      aria-label="Cancelar salvamento"
                                      className="px-1.5 min-h-[32px] text-[11px] text-[#6B4D3E] hover:text-[#2D1C15]"
                                    >
                                      Fechar
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div
                            key={loc.id}
                            className="px-3 py-2 flex items-start justify-between gap-2.5 text-xs"
                          >
                            {rowContent}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {zoneEntries.length === 0 && (
              <div className="text-center py-8 space-y-2.5">
                <p className="text-xs text-[#6B4D3E]">
                  Nenhum bairro ou logradouro encontrado para "{searchTerm.trim()}".
                </p>
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="inline-flex items-center justify-center px-3.5 min-h-[36px] text-xs font-medium text-[#3E482A] border border-[#3E482A]/30 hover:bg-[#EEF3EB] transition-colors"
                >
                  Limpar busca
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Quiet Footer */}
        <div className="shrink-0 px-4 py-3 bg-[#F8F3EB] border-t border-[#2D1C15]/10 space-y-2 font-brand-sans">
          <p className="text-[11px] text-[#6B4D3E] text-center">
            {onSelectLocation
              ? 'Toque em uma rua para pré-selecionar a entrega · Sem valor listado: a confirmar.'
              : 'Locais sem valor listado têm taxa confirmada pela equipe.'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn-quiet-primary w-full font-brand-sans"
          >
            Voltar ao cardápio
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
