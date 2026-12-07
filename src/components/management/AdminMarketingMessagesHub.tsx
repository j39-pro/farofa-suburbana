import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Instagram,
  Lightbulb,
  MessageCircle,
  Search,
  Shuffle,
  Smartphone,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { formatBRL } from '../../data/catalog';
import {
  MARKETING_TONE_OPTIONS,
  WEEKLY_RHYTHM_PLAN,
  buildMarketingMessagesLibrary,
  generateFreshMarketingMessage,
  type MarketingChannelId,
  type MarketingMessageItem,
  type MarketingMomentId,
  type MarketingToneId,
} from '../../data/marketingMessagesCatalog';
import type { MenuItemRecord, PromoCoupon, StoreSettings } from '../../types/order';
import { buildShareableStoreUrl } from '../../utils/appRoutes';

interface AdminMarketingMessagesHubProps {
  storeSettings: StoreSettings;
  menuItems?: MenuItemRecord[];
  activeCoupons?: PromoCoupon[];
  onFeedback?: (feedback: { type: 'ok' | 'err'; text: string }) => void;
}

type HubLayerId = MarketingChannelId | 'criador';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayWeekdayKey(): string {
  const map = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  return map[new Date().getDay()] || 'seg';
}

function readUsedIdsForToday(storageKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export const AdminMarketingMessagesHub: React.FC<AdminMarketingMessagesHubProps> = ({
  storeSettings,
  menuItems = [],
  activeCoupons = [],
  onFeedback,
}) => {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const todayWeekdayKey = useMemo(() => getTodayWeekdayKey(), []);
  const usedStorageKey = `farofa_mkt_used_${todayKey}`;

  const [activeLayer, setActiveLayer] = useState<HubLayerId>('whatsapp');
  const [momentFilter, setMomentFilter] = useState<MarketingMomentId>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [linkDestination, setLinkDestination] = useState<'menu_main' | 'presentation'>('menu_main');
  const [includeCoupon, setIncludeCoupon] = useState<boolean>(activeCoupons.length > 0);
  const [selectedCouponId, setSelectedCouponId] = useState<string>(activeCoupons[0]?.id || '');
  const [includeHashtags, setIncludeHashtags] = useState<boolean>(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [highlightedCardId, setHighlightedCardId] = useState<string | null>(null);
  const [usedTodayIds, setUsedTodayIds] = useState<string[]>(() =>
    readUsedIdsForToday(usedStorageKey)
  );

  // Featured dish picker (live active dishes from catalog)
  const activeDishes = useMemo(() => {
    const filtered = menuItems.filter((item) => item.active && item.category === 'prato');
    return filtered.sort((a, b) => {
      if (a.isSpecial !== b.isSpecial) return a.isSpecial ? -1 : 1;
      return (a.sortOrder ?? 99) - (b.sortOrder ?? 99);
    });
  }, [menuItems]);

  const [selectedDishId, setSelectedDishId] = useState<string>(() => activeDishes[0]?.id || '');

  useEffect(() => {
    if (!selectedDishId && activeDishes.length > 0) {
      setSelectedDishId(activeDishes[0].id);
    }
  }, [activeDishes, selectedDishId]);

  useEffect(() => {
    if (!selectedCouponId && activeCoupons.length > 0) {
      setSelectedCouponId(activeCoupons[0].id);
    }
  }, [activeCoupons, selectedCouponId]);

  // Creator & Anti-Monotony Remix state
  const [creatorFormat, setCreatorFormat] = useState<'whatsapp' | 'status' | 'instagram'>('whatsapp');
  const [creatorTone, setCreatorTone] = useState<MarketingToneId>('acolhedor');
  const [creatorSeed, setCreatorSeed] = useState<number>(() => new Date().getDate() + new Date().getHours());
  const [creatorDraft, setCreatorDraft] = useState<string>('');
  const [creatorDirty, setCreatorDirty] = useState<boolean>(false);

  const featuredDish = useMemo(
    () => activeDishes.find((d) => d.id === selectedDishId) || activeDishes[0] || null,
    [activeDishes, selectedDishId]
  );

  const selectedCoupon = useMemo(
    () => activeCoupons.find((c) => c.id === selectedCouponId) || activeCoupons[0] || null,
    [activeCoupons, selectedCouponId]
  );

  const shareUrl = useMemo(
    () => buildShareableStoreUrl(linkDestination, storeSettings.publicAppUrl),
    [linkDestination, storeSettings.publicAppUrl]
  );

  const messageCtx = useMemo(
    () => ({
      storeSettings,
      shareUrl,
      featuredDish,
      activeCoupon: selectedCoupon,
      includeCoupon: includeCoupon && Boolean(selectedCoupon),
      includeHashtags,
    }),
    [storeSettings, shareUrl, featuredDish, selectedCoupon, includeCoupon, includeHashtags]
  );

  const allMessages = useMemo(
    () => buildMarketingMessagesLibrary(messageCtx),
    [messageCtx]
  );

  const generatedCreatorText = useMemo(
    () =>
      generateFreshMarketingMessage({
        ctx: messageCtx,
        tone: creatorTone,
        targetFormat: creatorFormat,
        seed: creatorSeed,
      }),
    [messageCtx, creatorTone, creatorFormat, creatorSeed]
  );

  useEffect(() => {
    if (!creatorDirty) {
      setCreatorDraft(generatedCreatorText);
    }
  }, [generatedCreatorText, creatorDirty]);

  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const buildWhatsappHref = (text: string): string => {
    const encoded = encodeURIComponent(text);
    return isMobileDevice ? `whatsapp://send?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  };

  const toggleUsedToday = (id: string) => {
    setUsedTodayIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem(usedStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const resetUsedToday = () => {
    setUsedTodayIds([]);
    try {
      window.localStorage.removeItem(usedStorageKey);
    } catch {
      // ignore
    }
  };

  const handleCopyMessage = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    onFeedback?.({
      type: 'ok',
      text: `"${label}" copiada! Pronta para colar no WhatsApp, Status ou Instagram.`,
    });
  };

  const handleEditInCreator = (item: MarketingMessageItem) => {
    const mappedFormat: 'whatsapp' | 'status' | 'instagram' =
      item.channel === 'instagram'
        ? 'instagram'
        : item.channel === 'status'
          ? 'status'
          : 'whatsapp';
    setCreatorFormat(mappedFormat);
    setCreatorDraft(item.text);
    setCreatorDirty(true);
    setActiveLayer('criador');
  };

  const handleShuffleFreshIdea = () => {
    const tones = MARKETING_TONE_OPTIONS.map((t) => t.id);
    const nextSeed = creatorSeed + 1 + Math.floor(Math.random() * 5);
    const nextTone = tones[nextSeed % tones.length];
    setCreatorTone(nextTone);
    setCreatorSeed(nextSeed);
    setCreatorDirty(false);
    setActiveLayer('criador');
  };

  const handleOpenWeeklyRecommended = (channel: MarketingChannelId, messageId: string) => {
    setActiveLayer(channel);
    setMomentFilter('todos');
    setSearchQuery('');
    setHighlightedCardId(messageId);
    window.setTimeout(() => {
      const el = document.getElementById(`mkt-msg-${messageId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    window.setTimeout(() => {
      setHighlightedCardId((prev) => (prev === messageId ? null : prev));
    }, 3200);
  };

  const channelCounts = useMemo(() => {
    const counts: Record<MarketingChannelId, number> = {
      whatsapp: 0,
      status: 0,
      instagram: 0,
      sugestoes: 0,
    };
    for (const item of allMessages) {
      counts[item.channel] += 1;
    }
    return counts;
  }, [allMessages]);

  const filteredMessages = useMemo(() => {
    if (activeLayer === 'criador') return [];
    const q = searchQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return allMessages.filter((item) => {
      if (item.channel !== activeLayer) return false;
      if (momentFilter !== 'todos' && item.moment !== momentFilter) return false;
      if (!q) return true;
      const haystack = `${item.title} ${item.momentLabel} ${item.formatLabel} ${item.usageTip} ${item.text} ${item.keywords.join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return haystack.includes(q);
    });
  }, [activeLayer, allMessages, momentFilter, searchQuery]);

  const layerTabs: Array<{
    id: HubLayerId;
    step: string;
    label: string;
    sub: string;
    icon: React.ReactNode;
    activeClass: string;
  }> = [
    {
      id: 'whatsapp',
      step: '01',
      label: 'WhatsApp',
      sub: `${channelCounts.whatsapp} modelos`,
      icon: <MessageCircle className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-[#1F6E3D] text-[#FFFFFF] border-[#1F6E3D]',
    },
    {
      id: 'status',
      step: '02',
      label: 'Status & Stories',
      sub: `${channelCounts.status} roteiros`,
      icon: <Smartphone className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-[#B45309] text-[#FFFFFF] border-[#B45309]',
    },
    {
      id: 'instagram',
      step: '03',
      label: 'Instagram',
      sub: `${channelCounts.instagram} legendas`,
      icon: <Instagram className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-[#9D174D] text-[#FFFFFF] border-[#9D174D]',
    },
    {
      id: 'sugestoes',
      step: '04',
      label: 'Sugestões & Clima',
      sub: `${channelCounts.sugestoes} ocasiões`,
      icon: <Lightbulb className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]',
    },
    {
      id: 'criador',
      step: '05',
      label: 'Criador & Agenda',
      sub: 'Sem repetição',
      icon: <Sparkles className="w-4 h-4 shrink-0" />,
      activeClass: 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]',
    },
  ];

  const momentOptions: Array<{ id: MarketingMomentId; label: string }> = [
    { id: 'todos', label: 'Todos' },
    { id: 'manha', label: 'Manhã' },
    { id: 'almoco', label: 'Almoço' },
    { id: 'tarde', label: 'Tarde' },
    { id: 'fidelizacao', label: 'Fidelização' },
    { id: 'especial', label: 'Especiais' },
  ];

  return (
    <div className="space-y-4 font-brand-sans">
      {/* 1. Header & Live Context Controls (Single-Elevation Scandinavian Bar) */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 className="text-sm sm:text-[15px] font-extrabold text-[#2D1C15] tracking-tight">
              Central de Mensagens &amp; Legendas Anti-Monotonia
            </h2>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              {allMessages.length} modelos reais + gerador por tom de voz e agenda semanal · atualizados automaticamente com o prato, cupom e link oficial da loja.
            </p>
          </div>
          <button
            type="button"
            onClick={handleShuffleFreshIdea}
            className="min-h-[42px] px-4 rounded-[8px] bg-[#2D1C15] hover:bg-[#3E271E] text-[#F0B41E] text-xs font-bold inline-flex items-center gap-2 transition-colors shrink-0"
          >
            <Shuffle className="w-4 h-4 shrink-0" />
            <span>Sortear Nova Ideia</span>
          </button>
        </div>

        {/* Live Dynamic Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-[#2D1C15]/10">
          {/* Featured Dish Selector */}
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#6B4D3E]">
              Prato em destaque nos textos
            </span>
            <select
              value={selectedDishId}
              onChange={(e) => {
                setSelectedDishId(e.target.value);
                setCreatorDirty(false);
              }}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF7F2] border border-[#2D1C15]/14 text-xs font-semibold text-[#2D1C15] focus:border-[#3E482A] focus:outline-none"
            >
              {activeDishes.length === 0 ? (
                <option value="">Prato do Dia (Automático)</option>
              ) : (
                activeDishes.map((dish) => (
                  <option key={dish.id} value={dish.id}>
                    {dish.name} {dish.price > 0 ? `(${formatBRL(dish.price)})` : ''}
                  </option>
                ))
              )}
            </select>
          </label>

          {/* Link Destination Selector */}
          <div className="space-y-1">
            <span className="block text-[11px] font-semibold text-[#6B4D3E]">
              Destino do link nas mensagens
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FAF7F2] border border-[#2D1C15]/12">
              <button
                type="button"
                onClick={() => {
                  setLinkDestination('menu_main');
                  setCreatorDirty(false);
                }}
                className={`min-h-[34px] px-2 rounded-lg text-[11.5px] font-bold transition-colors ${
                  linkDestination === 'menu_main'
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'text-[#4F362B] hover:bg-[#FFFFFF]'
                }`}
              >
                Direto no Cardápio
              </button>
              <button
                type="button"
                onClick={() => {
                  setLinkDestination('presentation');
                  setCreatorDirty(false);
                }}
                className={`min-h-[34px] px-2 rounded-lg text-[11.5px] font-bold transition-colors ${
                  linkDestination === 'presentation'
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'text-[#4F362B] hover:bg-[#FFFFFF]'
                }`}
              >
                Capa do App
              </button>
            </div>
          </div>

          {/* Optional Coupon & Hashtags Toggles */}
          <div className="space-y-1">
            <span className="block text-[11px] font-semibold text-[#6B4D3E]">
              Extras automáticos
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {activeCoupons.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setIncludeCoupon((prev) => !prev);
                    setCreatorDirty(false);
                  }}
                  className={`min-h-[40px] px-3 rounded-xl border text-[11.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    includeCoupon
                      ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#2D1C15]'
                      : 'bg-[#FAF7F2] border-[#2D1C15]/12 text-[#6B4D3E]'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  <span>
                    {includeCoupon && selectedCoupon
                      ? `Cupom ${selectedCoupon.code}`
                      : 'Incluir Cupom'}
                  </span>
                </button>
              ) : (
                <span className="text-[11px] text-[#6B4D3E] py-2">
                  Sem cupom ativo no momento
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  setIncludeHashtags((prev) => !prev);
                  setCreatorDirty(false);
                }}
                className={`min-h-[40px] px-3 rounded-xl border text-[11.5px] font-semibold transition-colors ${
                  includeHashtags
                    ? 'bg-[#EEF3EB] border-[#3E482A]/45 text-[#2D1C15]'
                    : 'bg-[#FAF7F2] border-[#2D1C15]/12 text-[#6B4D3E]'
                }`}
              >
                {includeHashtags ? '# Hashtags RJ: Sim' : '# Hashtags RJ: Não'}
              </button>
            </div>

            {includeCoupon && activeCoupons.length > 1 && (
              <select
                value={selectedCouponId}
                onChange={(e) => {
                  setSelectedCouponId(e.target.value);
                  setCreatorDirty(false);
                }}
                aria-label="Escolher cupom ativo"
                className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/14 text-[11.5px] font-semibold text-[#2D1C15]"
              >
                {activeCoupons.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* 2. Progressive 5-Layer Chromatic Navigation (Zero Truncate) */}
      <div
        role="tablist"
        aria-label="Canais de divulgação"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
      >
        {layerTabs.map((tab) => {
          const isActive = activeLayer === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveLayer(tab.id)}
              className={`min-h-[58px] px-3 py-2.5 rounded-xl border text-left flex flex-col justify-between gap-1 transition-colors ${
                isActive
                  ? tab.activeClass
                  : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#FAF7F2] text-[#2D1C15]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-price tabular-nums font-bold opacity-80">
                  {tab.icon}
                  <span>{tab.step}</span>
                </span>
                <span className="text-[10.5px] font-medium opacity-80">{tab.sub}</span>
              </div>
              <span className="text-xs font-extrabold leading-snug">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Channel Views (01 WhatsApp, 02 Status, 03 Instagram, 04 Sugestões) */}
      {activeLayer !== 'criador' ? (
        <div className="space-y-3">
          {/* Search + Moment Filter + Daily Anti-Monotony Counter */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B4D3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por assunto (ex.: chuva, feijoada, equipe, reels, cupom, sumido)..."
                  className="w-full min-h-[42px] pl-9 pr-8 rounded-lg bg-[#FAF7F2] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:border-[#3E482A] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Limpar busca"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[30px] min-w-[30px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 text-[11.5px] text-[#6B4D3E] shrink-0">
                <span className="font-price tabular-nums font-semibold">
                  {usedTodayIds.length} de {allMessages.length} usadas hoje
                </span>
                {usedTodayIds.length > 0 && (
                  <button
                    type="button"
                    onClick={resetUsedToday}
                    className="text-[11px] font-semibold text-[#3E482A] underline underline-offset-2 hover:text-[#2D1C15]"
                  >
                    Zerar marcações
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {momentOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMomentFilter(opt.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                    momentFilter === opt.id
                      ? 'bg-[#2D1C15] text-[#FAF6EA]'
                      : 'bg-[#FAF7F2] text-[#4F362B] hover:bg-[#EFE7DC]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages Grid */}
          {filteredMessages.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-6 text-center space-y-2">
              <p className="text-xs font-semibold text-[#2D1C15]">
                Nenhuma mensagem encontrada com este filtro.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMomentFilter('todos');
                  setSearchQuery('');
                }}
                className="min-h-[40px] px-4 rounded-lg bg-[#3E482A] text-[#FAF6EA] text-xs font-bold"
              >
                Mostrar todas deste canal
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {filteredMessages.map((item) => {
                const isUsed = usedTodayIds.includes(item.id);
                const isCopied = copiedId === item.id;
                const isHighlighted = highlightedCardId === item.id;

                return (
                  <article
                    key={item.id}
                    id={`mkt-msg-${item.id}`}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isHighlighted
                        ? 'bg-[#FAF6EA] border-[#3E482A]'
                        : isUsed
                          ? 'bg-[#F8F5EE] border-[#2D1C15]/10 opacity-85'
                          : 'bg-[#FFFFFF] border-[#2D1C15]/12'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#6B4D3E]">
                            <span className="font-semibold text-[#3E482A]">{item.momentLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.formatLabel}</span>
                            {isUsed && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-bold text-[#1F6E3D]">Usada hoje</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-sm font-extrabold text-[#2D1C15] leading-snug">
                            {item.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleUsedToday(item.id)}
                          aria-pressed={isUsed}
                          title={isUsed ? 'Desmarcar uso de hoje' : 'Marcar como já usada hoje'}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors ${
                            isUsed
                              ? 'bg-[#EEF3EB] border-[#3E482A]/40 text-[#1F6E3D]'
                              : 'bg-[#FAF7F2] border-[#2D1C15]/10 text-[#6B4D3E] hover:text-[#2D1C15]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{isUsed ? 'Usada' : 'Marcar'}</span>
                        </button>
                      </div>

                      <p className="text-[11.5px] text-[#6B4D3E] leading-relaxed">
                        {item.usageTip}
                      </p>

                      <pre className="bg-[#FAF7F2] border border-[#2D1C15]/10 rounded-xl p-3 text-xs text-[#2D1C15] font-brand-sans whitespace-pre-wrap break-words leading-relaxed select-all">
                        {item.text}
                      </pre>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(item.id, item.text, item.title)}
                        className="min-h-[42px] px-2.5 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isCopied ? 'Copiado' : 'Copiar'}</span>
                      </button>

                      <a
                        href={buildWhatsappHref(item.text)}
                        target={isMobileDevice ? undefined : '_blank'}
                        rel={isMobileDevice ? undefined : 'noopener noreferrer'}
                        onClick={() => {
                          if (!isUsed) toggleUsedToday(item.id);
                        }}
                        className="min-h-[42px] px-2.5 rounded-lg bg-[#1F8A4C] hover:bg-[#19743F] text-[#FFFFFF] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleEditInCreator(item)}
                        className="min-h-[42px] px-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                        <span>Editar</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* 4. Layer 05: Anti-Monotony Combinatorial Creator + Weekly Rhythm Plan */
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2D1C15]/10">
              <div className="space-y-0.5">
                <h3 className="text-sm font-extrabold text-[#2D1C15]">
                  Criador Anti-Monotonia — Monte ou Sorteie na Hora
                </h3>
                <p className="text-xs text-[#6B4D3E]">
                  Combine formato e tom de voz para gerar textos novos todos os dias, ou edite livremente abaixo.
                </p>
              </div>
              <button
                type="button"
                onClick={handleShuffleFreshIdea}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#2D1C15] hover:bg-[#3E271E] text-[#F0B41E] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Shuffle className="w-3.5 h-3.5 shrink-0" />
                <span>Sortear Outra Variação</span>
              </button>
            </div>

            {/* Format + Tone Selectors */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#6B4D3E]">
                  1. Escolha o formato de saída
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'whatsapp', label: 'WhatsApp' },
                      { id: 'status', label: 'Status / Story' },
                      { id: 'instagram', label: 'Instagram Feed' },
                    ] as const
                  ).map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => {
                        setCreatorFormat(fmt.id);
                        setCreatorDirty(false);
                      }}
                      className={`min-h-[40px] px-3 rounded-lg border text-xs font-bold transition-colors ${
                        creatorFormat === fmt.id
                          ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FAF7F2] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#EFE7DC]'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#6B4D3E]">
                  2. Escolha o tom de voz (muda o estilo da escrita)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-1.5">
                  {MARKETING_TONE_OPTIONS.map((tone) => (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => {
                        setCreatorTone(tone.id);
                        setCreatorDirty(false);
                      }}
                      className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-colors ${
                        creatorTone === tone.id
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                          : 'bg-[#FAF7F2] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#EFE7DC]'
                      }`}
                    >
                      <span className="block text-xs font-bold leading-snug">{tone.label}</span>
                      <span
                        className={`block text-[10.5px] leading-snug mt-0.5 ${
                          creatorTone === tone.id ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                        }`}
                      >
                        {tone.shortDesc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Editable Live Draft */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B4D3E]">
                <span className="font-semibold">
                  3. Texto pronto (pode editar qualquer palavra à vontade)
                </span>
                <span className="font-price tabular-nums">
                  {creatorDraft.length} caracteres
                </span>
              </div>
              <textarea
                value={creatorDraft}
                onChange={(e) => {
                  setCreatorDraft(e.target.value);
                  setCreatorDirty(true);
                }}
                rows={8}
                className="w-full p-3.5 rounded-xl bg-[#FAF7F2] border border-[#2D1C15]/14 text-xs sm:text-[13px] text-[#2D1C15] leading-relaxed focus:border-[#3E482A] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  void handleCopyMessage('creator-draft', creatorDraft, 'Mensagem personalizada')
                }
                className="min-h-[44px] px-4 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-2 transition-all"
              >
                {copiedId === 'creator-draft' ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" />
                )}
                <span>{copiedId === 'creator-draft' ? 'Texto Copiado!' : 'Copiar Texto'}</span>
              </button>

              <a
                href={buildWhatsappHref(creatorDraft)}
                target={isMobileDevice ? undefined : '_blank'}
                rel={isMobileDevice ? undefined : 'noopener noreferrer'}
                className="min-h-[44px] px-4 rounded-lg bg-[#1F8A4C] hover:bg-[#19743F] text-[#FFFFFF] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Enviar pelo WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  setCreatorSeed((s) => s + 1);
                  setCreatorDirty(false);
                }}
                className="min-h-[44px] px-4 rounded-lg bg-[#FAF7F2] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Shuffle className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Nova Variação neste Tom</span>
              </button>
            </div>
          </div>

          {/* Weekly Rhythm Calendar (Zero Monotony Monday → Saturday) */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#3E482A] shrink-0" />
              <div>
                <h3 className="text-sm font-extrabold text-[#2D1C15]">
                  Roteiro Semanal Anti-Monotonia (Segunda a Sábado)
                </h3>
                <p className="text-xs text-[#6B4D3E]">
                  Uma sugestão diferente para cada dia da semana — clique para abrir o modelo exato pronto para enviar.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {WEEKLY_RHYTHM_PLAN.map((slot) => {
                const isToday = slot.dayKey === todayWeekdayKey;
                return (
                  <div
                    key={slot.dayKey}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      isToday
                        ? 'bg-[#EEF3EB] border-[#3E482A]/45'
                        : 'bg-[#FAF7F2] border-[#2D1C15]/10'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#2D1C15]">
                          {slot.dayLabel}
                        </span>
                        {isToday && (
                          <span className="text-[11px] font-bold text-[#1F6E3D]">
                            Hoje
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#3E482A]">{slot.theme}</p>
                      <p className="text-[11px] text-[#4F362B] leading-relaxed">
                        <strong>Manhã:</strong> {slot.morningAction}
                      </p>
                      <p className="text-[11px] text-[#4F362B] leading-relaxed">
                        <strong>Almoço:</strong> {slot.lunchAction}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleOpenWeeklyRecommended(
                          slot.recommendedChannel,
                          slot.recommendedMessageId
                        )
                      }
                      className="min-h-[38px] w-full px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#2D1C15] hover:text-[#FAF6EA] border border-[#2D1C15]/14 text-xs font-bold text-[#2D1C15] transition-colors"
                    >
                      Abrir Modelo Sugerido
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
