import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import {
  Activity,
  AlertTriangle,
  ChefHat,
  Clock,
  Code2,
  Home,
  LayoutDashboard,
  LogOut,
  Package,
  Radio,
  Receipt,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CompletedOrder,
  MenuItemRecord,
  StoreSettings,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import {
  resolveStaffProfile,
  subscribeOrdersForStaff,
} from '../../services/firestoreService';
import { loadLocalSnapshot } from '../../services/offlineDb';
import { usePixArrivalNarrator } from '../../hooks/usePixArrivalNarrator';
import {
  getActiveStorefrontShift,
  isItemLowStockForShift,
  resolveEffectiveItemStock,
} from '../../utils/shiftStock';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

export type StorefrontOperatorScreen =
  | 'presentation'
  | 'menu_main'
  | 'almoco_pratos'
  | 'almoco_arroz'
  | 'almoco_guarnicao'
  | 'almoco_acompanhamentos'
  | 'porcoes'
  | 'bebidas'
  | 'pos_selecao'
  | 'finalize_pedido'
  | 'resumo_pedido'
  | 'pedido_confirmado'
  | 'meus_pedidos';

interface StorefrontLiveMovementBarProps {
  isAdmin: boolean;
  isDeveloper: boolean;
  currentScreen: StorefrontOperatorScreen;
  currentUser: User | null;
  devToken?: string | null;
  storeSettings: StoreSettings;
  menuItems: MenuItemRecord[];
  onNavigateHome: () => void;
  onNavigateMenu: () => void;
  onOpenAdmin: () => void;
  onOpenDeveloper: () => void;
  onPreviewAsCustomer?: () => void;
}

const STATUS_BADGE_MAP: Record<string, { label: string; tone: string }> = {
  recebido: {
    label: 'Novo',
    tone: 'bg-[#FBF0CE] text-[#2D1C15] border-[#F0B41E]',
  },
  em_preparo: {
    label: 'Cozinha',
    tone: 'bg-[#EEF3EB] text-[#3E482A] border-[#3E482A]/35',
  },
  pronto: {
    label: 'Pronto',
    tone: 'bg-[#E6EFE2] text-[#2B3D1D] border-[#3E482A]/50',
  },
  saiu_entrega: {
    label: 'Em Rota',
    tone: 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]',
  },
  entregue: {
    label: 'Entregue',
    tone: 'bg-[#F8F2EA] text-[#6B4D3E] border-[#2D1C15]/15',
  },
  cancelado: {
    label: 'Cancelado',
    tone: 'bg-[#FEF2F2] text-red-800 border-red-300',
  },
};

function summarizeOrderItems(order: CompletedOrder): string {
  const parts: string[] = [];
  if (order.dishes.length > 0) {
    parts.push(
      order.dishes
        .map((d) => d.dish?.name || 'Prato')
        .slice(0, 2)
        .join(', ') + (order.dishes.length > 2 ? ` +${order.dishes.length - 2}` : '')
    );
  }
  const portionCount = order.portions.reduce((acc, p) => acc + (p.quantity || 1), 0);
  if (portionCount > 0) {
    parts.push(`${portionCount} porção/adicional`);
  }
  const bevCount = (order.beverages || []).reduce((acc, b) => acc + (b.quantity || 1), 0);
  if (bevCount > 0) {
    parts.push(`${bevCount} bebida${bevCount > 1 ? 's' : ''}`);
  }
  return parts.join(' · ') || 'Itens do pedido';
}

export const StorefrontLiveMovementBar: React.FC<StorefrontLiveMovementBarProps> = ({
  isAdmin,
  isDeveloper,
  currentScreen,
  currentUser,
  devToken = null,
  storeSettings,
  menuItems,
  onNavigateHome,
  onNavigateMenu,
  onOpenAdmin,
  onOpenDeveloper,
  onPreviewAsCustomer,
}) => {
  const [orders, setOrders] = useState<CompletedOrder[]>([]);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const pixNarrator = usePixArrivalNarrator({
    active: true,
    currentUser,
    devToken,
    defaultHolderName: storeSettings.pixHolder,
  });

  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | null = null;

    const loadCachedOrders = () => {
      void loadLocalSnapshot<CompletedOrder[]>('staff_orders')
        .then((cached) => {
          if (!cancelled && Array.isArray(cached) && cached.length > 0) {
            setOrders(cached);
          }
        })
        .catch(() => {
          // ignore local cache read issues
        });
    };

    if (!currentUser || !currentUser.emailVerified) {
      loadCachedOrders();
      setOrdersError(
        'Conecte sua conta Google de Administrador ou Desenvolvedor no painel para sincronizar os pedidos em tempo real.'
      );
      return () => {
        cancelled = true;
      };
    }

    setOrdersError(null);
    void resolveStaffProfile(currentUser)
      .then((profile) => {
        if (cancelled) return;
        if (!profile) {
          loadCachedOrders();
          setOrdersError(
            'Conecte sua conta Google de Administrador ou Desenvolvedor no painel para sincronizar os pedidos em tempo real.'
          );
          return;
        }
        unsub = subscribeOrdersForStaff(
          (list) => {
            if (!cancelled) {
              setOrders(list);
              setOrdersError(null);
            }
          },
          {
            limitCount: 120,
            onError: () => {
              if (!cancelled) {
                setOrdersError(
                  'Conecte sua conta Google de Administrador ou Desenvolvedor no painel para sincronizar os pedidos em tempo real.'
                );
              }
            },
          }
        );
      })
      .catch(() => {
        if (!cancelled) {
          loadCachedOrders();
          setOrdersError(
            'Conecte sua conta Google de Administrador ou Desenvolvedor no painel para sincronizar os pedidos em tempo real.'
          );
        }
      });

    return () => {
      cancelled = true;
      if (unsub) {
        unsub();
      }
    };
  }, [currentUser, isAdmin, isDeveloper]);

  useEffect(() => {
    if (!drawerOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const todayKey = getTodayDateKey();

  const metrics = useMemo(() => {
    const todayOrders = orders.filter((o) => (o.dateKey || todayKey) === todayKey);
    const validToday = todayOrders.filter((o) => o.workflowStatus !== 'cancelado');

    let newCount = 0;
    let kitchenCount = 0;
    let readyCount = 0;
    let routeCount = 0;
    let deliveredCount = 0;
    let todayRevenue = 0;

    validToday.forEach((order) => {
      todayRevenue += Number(order.total || 0);
      const wf = order.workflowStatus || 'recebido';
      if (wf === 'recebido') newCount += 1;
      else if (wf === 'em_preparo') kitchenCount += 1;
      else if (wf === 'pronto') readyCount += 1;
      else if (wf === 'saiu_entrega') routeCount += 1;
      else if (wf === 'entregue') deliveredCount += 1;
    });

    const activeCount = newCount + kitchenCount + readyCount + routeCount;

    const activeShift = getActiveStorefrontShift();
    const lowStockItems = menuItems.filter((item) => {
      if (!item.active) return false;
      const eff = resolveEffectiveItemStock(item, activeShift);
      return (typeof eff === 'number' && eff === 0) || isItemLowStockForShift(item, activeShift);
    });

    return {
      todayOrders,
      validCount: validToday.length,
      activeCount,
      newCount,
      kitchenCount,
      readyAndRouteCount: readyCount + routeCount,
      deliveredCount,
      todayRevenue,
      lowStockItems,
    };
  }, [orders, todayKey, menuItems]);

  const isOnHome = currentScreen === 'presentation';
  const isOnMenu = currentScreen === 'menu_main';
  const latestPix = pixNarrator.events[0] || null;
  const roleLabel = isDeveloper ? 'DEV + ADM' : 'ADM';

  return (
    <>
      <div
        role="region"
        aria-label="Radar operacional em tempo real"
        className="sticky top-0 z-40 w-full bg-[#2D1C15]/96 backdrop-blur-xs text-[#FAF6EA] border-b border-[#FAF6EA]/12 font-brand-sans"
      >
        <div className="max-w-6xl mx-auto px-2.5 sm:px-4 py-1 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          {/* Left: Functional Hierarchy — Storefront (Cream/Olive) + System Portals (Institutional Blue) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#9CC9E8] pr-1.5 border-r border-[#FAF6EA]/15">
              <Radio className="w-3 h-3 shrink-0" />
              <span>{roleLabel}</span>
            </span>

            <nav
              aria-label="Navegação rápida ADM"
              className="inline-flex items-center gap-1 bg-[#FAF6EA]/[0.05] border border-[#FAF6EA]/12 rounded-[6px] p-0.5"
            >
              {/* Storefront destinations: Cream inactive, Botanical Olive active */}
              <button
                type="button"
                onClick={onNavigateHome}
                title="Início"
                aria-label="Ir para o Início"
                className={`min-h-[32px] min-w-[34px] px-2 rounded-[4px] inline-flex items-center justify-center transition-colors ${
                  isOnHome
                    ? 'bg-[#3E482A] text-[#FAF6EA] ring-1 ring-[#9CB87E]/30'
                    : 'text-[#FAF6EA]/75 hover:text-[#FAF6EA] hover:bg-[#FAF6EA]/10'
                }`}
              >
                <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onNavigateMenu}
                title="Cardápio"
                aria-label="Ir para o Cardápio"
                className={`min-h-[32px] min-w-[34px] px-2 rounded-[4px] inline-flex items-center justify-center transition-colors ${
                  isOnMenu
                    ? 'bg-[#3E482A] text-[#FAF6EA] ring-1 ring-[#9CB87E]/30'
                    : 'text-[#FAF6EA]/75 hover:text-[#FAF6EA] hover:bg-[#FAF6EA]/10'
                }`}
              >
                <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>

              {(isAdmin || isDeveloper) && (
                <span className="h-4 w-px bg-[#FAF6EA]/14 mx-0.5" aria-hidden="true" />
              )}

              {/* System Portals: Institutional Slate-Cerulean Blue */}
              {(isAdmin || isDeveloper) && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  title="Painel ADM"
                  aria-label="Abrir Painel ADM"
                  className="min-h-[32px] min-w-[34px] px-2 rounded-[4px] bg-[#264359]/75 hover:bg-[#2F536E] text-[#A4D0EE] border border-[#7EB8E2]/30 inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider">
                    ADM
                  </span>
                </button>
              )}

              {isDeveloper && (
                <button
                  type="button"
                  onClick={onOpenDeveloper}
                  title="Painel Desenvolvedor"
                  aria-label="Abrir Painel Desenvolvedor"
                  className="min-h-[32px] min-w-[34px] px-2 rounded-[4px] bg-[#1B3448]/90 hover:bg-[#264863] text-[#7CC0EB] border border-[#7EB8E2]/45 inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider">
                    DEV
                  </span>
                </button>
              )}
            </nav>
          </div>

          {/* Right: Semantic Radar (Active Orders / Stock), Pix Audio Toggle, Customer Preview Exit */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              title={`Radar operacional: ${metrics.activeCount} pedido(s) ativo(s) · ${formatBRL(metrics.todayRevenue)}`}
              aria-label={`Radar operacional: ${metrics.activeCount} pedido(s) ativo(s)`}
              className={`relative min-h-[32px] min-w-[34px] px-2 rounded-[4px] border inline-flex items-center justify-center gap-1 transition-colors ${
                metrics.activeCount > 0
                  ? 'bg-[#3E482A] hover:bg-[#495532] text-[#E4F0D6] border-[#8FB06E]/45'
                  : metrics.lowStockItems.length > 0
                    ? 'bg-[#4A381D]/80 hover:bg-[#5A4423] text-[#F2CE6E] border-[#D9A73E]/40'
                    : 'bg-[#FAF6EA]/[0.06] hover:bg-[#FAF6EA]/14 text-[#FAF6EA]/75 hover:text-[#FAF6EA] border-[#FAF6EA]/14'
              }`}
            >
              <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {metrics.activeCount > 0 && (
                <span className="font-price text-[11px] font-bold tabular-nums leading-none">
                  {metrics.activeCount}
                </span>
              )}
              {metrics.activeCount === 0 && metrics.lowStockItems.length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#F2CE6E]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => pixNarrator.updatePrefs({ enabled: !pixNarrator.prefs.enabled })}
              title={
                pixNarrator.prefs.enabled
                  ? 'Som de Pix ativo (toque para silenciar)'
                  : 'Ativar som de Pix ao vivo na vitrine'
              }
              aria-label={
                pixNarrator.prefs.enabled
                  ? 'Desativar som de Pix'
                  : 'Ativar som de Pix'
              }
              aria-pressed={pixNarrator.prefs.enabled}
              className={`min-h-[32px] min-w-[34px] px-2 rounded-[4px] border inline-flex items-center justify-center transition-colors ${
                pixNarrator.prefs.enabled
                  ? 'bg-[#3E482A] text-[#DCE8CE] border-[#8FB06E]/35 hover:bg-[#495532]'
                  : 'bg-transparent border-transparent text-[#FAF6EA]/55 hover:text-[#FAF6EA] hover:bg-[#FAF6EA]/10'
              }`}
            >
              {pixNarrator.prefs.enabled ? (
                <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>

            {onPreviewAsCustomer && (
              <button
                type="button"
                onClick={onPreviewAsCustomer}
                title="Sair da barra ADM e visualizar como cliente"
                aria-label="Sair da barra ADM e visualizar como cliente"
                className="min-h-[32px] min-w-[34px] px-2 rounded-[4px] text-[#FAF6EA]/65 hover:text-[#F4B8A8] hover:bg-[#FAF6EA]/10 inline-flex items-center justify-center transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Live Pix Arrival Banner when a Pix arrives while navigating */}
        {pixNarrator.latestToast && (
          <div className="bg-[#3E482A] border-t border-[#F0B41E]/40 px-3 py-1.5">
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 text-xs text-[#FAF6EA]">
              <span className="font-semibold truncate">
                Pix recebido: <strong className="text-[#F0B41E] font-price">{formatBRL(pixNarrator.latestToast.amount)}</strong> ·{' '}
                {pixNarrator.latestToast.payerName} ({pixNarrator.latestToast.institution})
              </span>
              <button
                type="button"
                onClick={pixNarrator.dismissToast}
                className="text-[11px] font-extrabold uppercase text-[#F0B41E] shrink-0 px-2 py-1"
              >
                Ok
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Movements Modal (createPortal, ESC close, scroll lock) */}
      {drawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="live-movements-title"
            className="fixed inset-0 z-[130] bg-[#2D1C15]/68 backdrop-blur-xs flex items-center justify-center p-0 sm:p-3"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <div
              className="w-full max-w-[100vw] sm:max-w-5xl h-[100dvh] sm:h-[92dvh] bg-[#FFFFFF] border-0 sm:border border-[#2D1C15]/15 rounded-none sm:rounded-xl flex flex-col overflow-hidden font-brand-sans text-[#2D1C15] shadow-[0_24px_60px_rgba(45,28,21,0.3)]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-[#2D1C15] text-[#FAF6EA] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#3E482A] border border-[#F0B41E]/40 flex items-center justify-center shrink-0">
                    <Activity className="w-5 h-5 text-[#F0B41E]" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="live-movements-title"
                      className="text-base sm:text-lg font-bold tracking-tight truncate"
                    >
                      Movimentos em Tempo Real · {storeSettings.storeName}
                    </h2>
                    <p className="text-xs text-[#F5EDE3]/80 truncate">
                      Pedidos de hoje, fila da cozinha, entregas, estoque e chegadas de Pix
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Fechar Movimentos em Tempo Real"
                  className="min-h-[40px] min-w-[40px] bg-transparent text-[#FAF6EA]/80 hover:text-[#F0B41E] flex items-center justify-center shrink-0 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#FBF7F0] space-y-4">
                {ordersError && (
                  <div className="bg-[#FBF0CE] border border-[#F0B41E] rounded-lg px-4 py-3 text-xs sm:text-sm font-semibold text-[#2D1C15]">
                    {ordersError}
                  </div>
                )}

                {/* KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Novos
                    </p>
                    <p className="font-price text-2xl font-extrabold text-[#2D1C15] mt-0.5">
                      {metrics.newCount}
                    </p>
                  </div>
                  <div className="bg-[#FFFFFF] border border-[#3E482A]/25 rounded-lg p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#3E482A]">
                      Cozinha
                    </p>
                    <p className="font-price text-2xl font-extrabold text-[#3E482A] mt-0.5">
                      {metrics.kitchenCount}
                    </p>
                  </div>
                  <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Pronto / Rota
                    </p>
                    <p className="font-price text-2xl font-extrabold text-[#2D1C15] mt-0.5">
                      {metrics.readyAndRouteCount}
                    </p>
                  </div>
                  <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Entregues
                    </p>
                    <p className="font-price text-2xl font-extrabold text-[#2D1C15] mt-0.5">
                      {metrics.deliveredCount}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1 bg-[#EEF3EB] border border-[#3E482A]/30 rounded-lg p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#3E482A]">
                      Hoje ({metrics.validCount})
                    </p>
                    <p className="font-price text-xl font-extrabold text-[#2D1C15] mt-0.5 truncate">
                      {formatBRL(metrics.todayRevenue)}
                    </p>
                  </div>
                </div>

                {/* 2-Column Live Feed */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Left: Today's Orders Stream */}
                  <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                      <h3 className="text-sm sm:text-base font-bold text-[#2D1C15] flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-[#3E482A]" />
                        <span>Pedidos de Hoje ({metrics.todayOrders.length})</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onOpenAdmin();
                        }}
                        className="min-h-[40px] px-3 rounded-[3px] bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/25 text-xs font-bold text-[#3E482A]"
                      >
                        Abrir Gestão Completa
                      </button>
                    </div>

                    {metrics.todayOrders.length === 0 ? (
                      <div className="py-8 text-center text-sm text-[#6B4D3E]">
                        Nenhum pedido registrado hoje até o momento.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[46dvh] overflow-y-auto pr-1">
                        {metrics.todayOrders.slice(0, 30).map((order) => {
                          const wf = order.workflowStatus || 'recebido';
                          const badge =
                            STATUS_BADGE_MAP[wf] || STATUS_BADGE_MAP.recebido;
                          return (
                            <div
                              key={order.id || order.orderNumber}
                              className="p-3 rounded-lg border border-[#2D1C15]/12 bg-[#FBF7F0] flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-price font-extrabold text-sm text-[#2D1C15]">
                                    #{order.orderNumber}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-[2px] border text-[11px] font-bold ${badge.tone}`}
                                  >
                                    {badge.label}
                                  </span>
                                  <span className="text-xs text-[#6B4D3E] inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {order.createdAt}
                                  </span>
                                </div>
                                <p className="text-sm font-bold text-[#2D1C15] truncate">
                                  {order.customerName || 'Cliente'} ·{' '}
                                  <span className="font-medium text-[#6B4D3E]">
                                    {order.serviceType === 'retirar'
                                      ? 'Retirada'
                                      : order.address?.neighborhood || 'Entrega'}
                                  </span>
                                </p>
                                <p className="text-xs text-[#4F362B] line-clamp-1">
                                  {summarizeOrderItems(order)}
                                </p>
                              </div>

                              <div className="text-right shrink-0 space-y-0.5">
                                <p className="font-price font-extrabold text-sm text-[#3E482A]">
                                  {formatBRL(order.total || 0)}
                                </p>
                                <p className="text-[11px] font-semibold uppercase text-[#6B4D3E]">
                                  {order.paymentMethod === 'pix'
                                    ? order.pixPaid
                                      ? 'Pix Pago'
                                      : 'Pix'
                                    : order.paymentMethod === 'cartao'
                                      ? 'Cartão'
                                      : 'Dinheiro'}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Right: Live Pix + Low Stock */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* Live Pix Arrivals */}
                    <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                        <h3 className="text-sm sm:text-base font-bold text-[#2D1C15] flex items-center gap-2">
                          <Volume2 className="w-4 h-4 text-[#3E482A]" />
                          <span>Pix em Tempo Real</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            pixNarrator.updatePrefs({
                              enabled: !pixNarrator.prefs.enabled,
                            })
                          }
                          className={`min-h-[40px] px-3 rounded-[3px] border text-xs font-bold ${
                            pixNarrator.prefs.enabled
                              ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                              : 'bg-[#F8F2EA] text-[#2D1C15] border-[#2D1C15]/15'
                          }`}
                        >
                          {pixNarrator.prefs.enabled ? 'Narradora Ativa' : 'Ativar Voz'}
                        </button>
                      </div>

                      {latestPix ? (
                        <div className="space-y-2 max-h-[22dvh] overflow-y-auto pr-1">
                          {pixNarrator.events.slice(0, 6).map((evt) => (
                            <div
                              key={evt.id}
                              className="p-2.5 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/25 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#2D1C15] truncate">
                                  {evt.payerName}
                                </p>
                                <p className="text-[11px] text-[#4F362B] truncate">
                                  {evt.institution} ·{' '}
                                  {new Date(evt.receivedAtMs).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                              </div>
                              <span className="font-price font-extrabold text-sm text-[#3E482A] shrink-0">
                                {formatBRL(evt.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#6B4D3E]">
                          Aguardando notificações de Pix na conta de{' '}
                          <strong className="text-[#2D1C15]">
                            {pixNarrator.prefs.accountHolder}
                          </strong>
                          .
                        </p>
                      )}
                    </section>

                    {/* Low Stock Alert */}
                    <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-2.5">
                      <h3 className="text-sm sm:text-base font-bold text-[#2D1C15] flex items-center gap-2 pb-2 border-b border-[#2D1C15]/10">
                        <Package className="w-4 h-4 text-[#3E482A]" />
                        <span>Estoque Baixo ({metrics.lowStockItems.length})</span>
                      </h3>

                      {metrics.lowStockItems.length === 0 ? (
                        <p className="text-xs text-[#3E482A] font-semibold flex items-center gap-1.5">
                          <ChefHat className="w-4 h-4 shrink-0" />
                          <span>Todos os itens ativos estão com estoque confortável.</span>
                        </p>
                      ) : (
                        <div className="space-y-1.5 max-h-[20dvh] overflow-y-auto pr-1">
                          {metrics.lowStockItems.map((item) => {
                            const effQty = resolveEffectiveItemStock(
                              item,
                              getActiveStorefrontShift()
                            );
                            return (
                              <div
                                key={item.id}
                                className="px-3 py-2 rounded-lg bg-[#FBF0CE]/75 border border-[#F0B41E] flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="font-bold text-[#2D1C15] truncate">
                                  {item.name}
                                </span>
                                <span className="font-price font-extrabold text-[#2D1C15] shrink-0">
                                  {effQty === 0 ? 'Esgotado' : `${effQty ?? item.quantity} un`}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              </div>

              {/* Footer Quick Jumps */}
              <div className="bg-[#FFFFFF] border-t border-[#2D1C15]/10 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onNavigateHome();
                    }}
                    className="adm-btn adm-btn-secondary"
                  >
                    <Home className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Tela Inicial</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onNavigateMenu();
                    }}
                    className="adm-btn adm-btn-secondary"
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Cardápio</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenAdmin();
                    }}
                    className="adm-btn adm-btn-primary"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Ir para Painel ADM</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
