import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  ClipboardCheck,
  ChevronRight,
  Compass,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Check,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  StoreSettings,
  MenuItemRecord,
  DeliveryZone,
  PratoDiaSchedule,
  CompletedOrder,
  Courier,
} from '../../types/order';
import {
  DishCostSnapshot,
  DISH_COST_UPDATED_EVENT,
  loadDishCostSnapshots,
} from '../../utils/dishCostSnapshots';
import {
  deleteOrderDoc,
  submitOrderToCloud,
} from '../../services/firestoreService';
import { getTodayDateKey } from '../../data/catalog';

const MANUAL_PRELAUNCH_STORAGE_KEY = 'farofa_prelaunch_manual_checks_v1';
const REHEARSAL_STEPS_STORAGE_KEY = 'farofa_prelaunch_rehearsal_steps_v1';

export type PreLaunchNavTarget =
  | 'pedidos'
  | 'cozinha'
  | 'entregas'
  | 'financeiro'
  | 'insumos'
  | 'cardapio'
  | 'bairros'
  | 'cms'
  | 'divulgacao'
  | 'sugestoes'
  | 'config';

interface ManualChecksState {
  thermalPrinterTested: boolean;
  teamAligned: boolean;
  hygieneAndMiseReady: boolean;
}

const DEFAULT_MANUAL_CHECKS: ManualChecksState = {
  thermalPrinterTested: false,
  teamAligned: false,
  hygieneAndMiseReady: false,
};

function loadManualChecks(): ManualChecksState {
  if (typeof window === 'undefined') return DEFAULT_MANUAL_CHECKS;
  try {
    const raw = window.localStorage.getItem(MANUAL_PRELAUNCH_STORAGE_KEY);
    if (!raw) return DEFAULT_MANUAL_CHECKS;
    const parsed = JSON.parse(raw) as Partial<ManualChecksState>;
    return {
      thermalPrinterTested: Boolean(parsed.thermalPrinterTested),
      teamAligned: Boolean(parsed.teamAligned),
      hygieneAndMiseReady: Boolean(parsed.hygieneAndMiseReady),
    };
  } catch {
    return DEFAULT_MANUAL_CHECKS;
  }
}

interface RehearsalStepsState {
  step1Print: boolean;
  step2KitchenReady: boolean;
  step3StreetAndChange: boolean;
  step4CleanTests: boolean;
}

const DEFAULT_REHEARSAL_STEPS: RehearsalStepsState = {
  step1Print: false,
  step2KitchenReady: false,
  step3StreetAndChange: false,
  step4CleanTests: false,
};

function loadRehearsalSteps(): RehearsalStepsState {
  if (typeof window === 'undefined') return DEFAULT_REHEARSAL_STEPS;
  try {
    const raw = window.localStorage.getItem(REHEARSAL_STEPS_STORAGE_KEY);
    if (!raw) return DEFAULT_REHEARSAL_STEPS;
    const parsed = JSON.parse(raw) as Partial<RehearsalStepsState>;
    return {
      step1Print: Boolean(parsed.step1Print),
      step2KitchenReady: Boolean(parsed.step2KitchenReady),
      step3StreetAndChange: Boolean(parsed.step3StreetAndChange),
      step4CleanTests: Boolean(parsed.step4CleanTests),
    };
  } catch {
    return DEFAULT_REHEARSAL_STEPS;
  }
}

interface PreLaunchChecklistPanelProps {
  storeSettings: StoreSettings;
  menuItems: MenuItemRecord[];
  deliveryZones: DeliveryZone[];
  pratoDiaSchedules: PratoDiaSchedule[];
  orders: CompletedOrder[];
  couriers: Courier[];
  currentUser?: User | null;
  onNavigateTab?: (tabId: PreLaunchNavTarget) => void;
  onOpenQuickGuide?: () => void;
}

interface AutoCheckItem {
  id: string;
  label: string;
  detail: string;
  passed: boolean;
  actionLabel?: string;
  targetTab?: PreLaunchNavTarget;
}

export const PreLaunchChecklistPanel: React.FC<PreLaunchChecklistPanelProps> = ({
  storeSettings,
  menuItems,
  deliveryZones,
  pratoDiaSchedules,
  orders,
  couriers,
  currentUser = null,
  onNavigateTab,
  onOpenQuickGuide,
}) => {
  const [manualChecks, setManualChecks] = useState<ManualChecksState>(() => loadManualChecks());
  const [rehearsalSteps, setRehearsalSteps] = useState<RehearsalStepsState>(() =>
    loadRehearsalSteps()
  );
  const [runningRehearsalAction, setRunningRehearsalAction] = useState(false);
  const [confirmCleanTests, setConfirmCleanTests] = useState(false);
  const [rehearsalFeedback, setRehearsalFeedback] = useState<string | null>(null);
  const [costSnapshots, setCostSnapshots] = useState<DishCostSnapshot[]>(() => loadDishCostSnapshots());

  useEffect(() => {
    const refresh = () => setCostSnapshots(loadDishCostSnapshots());
    window.addEventListener(DISH_COST_UPDATED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(DISH_COST_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const persistManualChecks = (next: ManualChecksState) => {
    setManualChecks(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MANUAL_PRELAUNCH_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
    }
  };

  const toggleManual = (key: keyof ManualChecksState) => {
    persistManualChecks({
      ...manualChecks,
      [key]: !manualChecks[key],
    });
  };

  const persistRehearsalSteps = (next: RehearsalStepsState) => {
    setRehearsalSteps(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(REHEARSAL_STEPS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
    }
  };

  const toggleRehearsalStep = (key: keyof RehearsalStepsState) => {
    persistRehearsalSteps({
      ...rehearsalSteps,
      [key]: !rehearsalSteps[key],
    });
  };

  const testOrders = useMemo(
    () => orders.filter((o) => Boolean(o.isTestOrder)),
    [orders]
  );

  const handleStartDressRehearsal = async () => {
    setRunningRehearsalAction(true);
    setRehearsalFeedback(null);
    try {
      const now = Date.now();
      const todayKey = getTodayDateKey();
      const sampleDish =
        menuItems.find((m) => m.active && m.category === 'prato') || menuItems[0];
      const dishName = sampleDish?.name || 'Prato do Dia (Ensaio)';
      const dishPrice = sampleDish?.price || 25;
      const sampleZone = deliveryZones.find((z) => z.active);
      const deliveryFee = sampleZone?.fee ?? 6;
      const neighborhood = sampleZone?.neighborhood || 'Realengo';
      const timeStr = new Date(now).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const orderDelivery: CompletedOrder = {
        id: `ord-ensaio-ent-${now}`,
        orderNumber: `#TESTE-E${String(now).slice(-3)}`,
        createdAt: timeStr,
        createdAtMs: now,
        dateKey: todayKey,
        status: 'em_aberto',
        source: 'whatsapp',
        workflowStatus: 'recebido',
        statusLabel: 'Pedido Recebido',
        customerName: '[TESTE] Cliente Ensaio Entrega',
        customerPhone: '(21) 99999-0001',
        serviceType: 'entregar',
        zoneId: sampleZone?.id,
        address: {
          street: 'Rua do Ensaio Geral',
          number: '100',
          complement: 'Casa 1',
          neighborhood,
          deliveryNotes: 'Pedido de simulação para treino de balcão, cozinha e moto.',
        },
        cutlery: 'sim',
        paymentMethod: 'dinheiro',
        cardSubType: null,
        pixPaid: false,
        needsChange: true,
        changeFor: '50,00',
        changeAmount: Math.max(0, 50 - (dishPrice + deliveryFee)),
        paymentConfirmed: false,
        confirmedByTeam: false,
        isTestOrder: true,
        dishes: [
          {
            uid: `dish-ens-${now}`,
            dish: {
              id: sampleDish?.id || 'ensaio-prato',
              name: dishName,
              price: dishPrice,
              description: '',
              image: sampleDish?.image || '',
            },
            rice: { id: 'branco', name: 'Arroz Branco', emoji: '' },
            garnish: { id: 'feijao', name: 'Feijão Carioca', emoji: '' },
            accompaniments: [],
            notes: 'SEM CEBOLA (ENSAIO)',
          },
        ],
        portions: [],
        beverages: [],
        portionsNotes: '',
        itemsTotal: dishPrice,
        deliveryFee,
        total: dishPrice + deliveryFee,
        whatsappSent: false,
      };

      const orderPickup: CompletedOrder = {
        id: `ord-ensaio-ret-${now + 1}`,
        orderNumber: `#TESTE-R${String(now + 1).slice(-3)}`,
        createdAt: timeStr,
        createdAtMs: now + 1,
        dateKey: todayKey,
        status: 'em_aberto',
        source: 'online',
        workflowStatus: 'recebido',
        statusLabel: 'Pedido Recebido',
        customerName: '[TESTE] Cliente Ensaio Retirada',
        customerPhone: '(21) 99999-0002',
        serviceType: 'retirar',
        address: {
          street: '',
          number: '',
          complement: '',
          neighborhood: '',
          deliveryNotes: 'Retirada no balcão (ensaio Pix).',
        },
        cutlery: 'nao',
        paymentMethod: 'pix',
        cardSubType: null,
        needsChange: false,
        changeFor: '',
        paymentConfirmed: false,
        pixPaid: false,
        confirmedByTeam: false,
        isTestOrder: true,
        dishes: [
          {
            uid: `dish-ens-ret-${now + 1}`,
            dish: {
              id: sampleDish?.id || 'ensaio-prato',
              name: dishName,
              price: dishPrice,
              description: '',
              image: sampleDish?.image || '',
            },
            rice: { id: 'branco', name: 'Arroz Branco', emoji: '' },
            garnish: { id: 'feijao', name: 'Feijão Carioca', emoji: '' },
            accompaniments: [],
            notes: '',
          },
        ],
        portions: [],
        beverages: [],
        portionsNotes: '',
        itemsTotal: dishPrice,
        deliveryFee: 0,
        total: dishPrice,
        whatsappSent: false,
      };

      await Promise.all([
        submitOrderToCloud(orderDelivery, currentUser),
        submitOrderToCloud(orderPickup, currentUser),
      ]);
      persistRehearsalSteps(DEFAULT_REHEARSAL_STEPS);
      setRehearsalFeedback(
        '2 pedidos [TESTE] criados (1 entrega com troco + 1 retirada Pix). Siga os 4 passos e depois clique em Limpar [TESTE]!'
      );
    } catch {
      setRehearsalFeedback(
        'Não foi possível criar os pedidos de ensaio agora. Verifique sua conexão e tente novamente.'
      );
    } finally {
      setRunningRehearsalAction(false);
    }
  };

  const handleCleanAllTestOrders = async () => {
    setRunningRehearsalAction(true);
    setRehearsalFeedback(null);
    try {
      const idsToDelete = testOrders
        .map((o) => o.id)
        .filter((id): id is string => Boolean(id));
      for (const orderId of idsToDelete) {
        await deleteOrderDoc(orderId);
      }
      persistRehearsalSteps({
        ...rehearsalSteps,
        step4CleanTests: true,
      });
      setConfirmCleanTests(false);
      setRehearsalFeedback(
        idsToDelete.length > 0
          ? `${idsToDelete.length} pedido(s) [TESTE] removidos com sucesso! Fila limpa para abrir o expediente.`
          : 'A fila já está 100% limpa de pedidos [TESTE].'
      );
    } catch {
      setRehearsalFeedback(
        'Não foi possível remover todos os pedidos [TESTE]. Tente novamente ou apague pela aba Pedidos.'
      );
    } finally {
      setRunningRehearsalAction(false);
    }
  };

  const autoChecks = useMemo<AutoCheckItem[]>(() => {
    const hasPixAndWhatsapp =
      Boolean(storeSettings.pixKey?.trim()) &&
      Boolean(storeSettings.pixHolder?.trim()) &&
      Boolean(storeSettings.whatsappDigits?.replace(/\D/g, '').length >= 10) &&
      Boolean(storeSettings.hours?.trim());

    const activeMainDishes = menuItems.filter(
      (item) => item.active && item.category === 'prato' && (item.quantity ?? 0) > 0
    );
    const activeDishesMissingRealPhoto = activeMainDishes.filter(
      (item) =>
        !item.image?.trim() ||
        item.image.includes('silhueta') ||
        item.image.includes('card_almoco.webp')
    );
    const activeZones = deliveryZones.filter((z) => z.active);
    const activeSchedules = pratoDiaSchedules.filter((s) => s.active);
    const activeCouriers = couriers.filter((c) => c.active);
    const testOrdersCount = orders.filter((o) => o.isTestOrder).length;

    return [
      {
        id: 'store-identity',
        label: 'Dados da Loja, Pix e WhatsApp',
        detail: hasPixAndWhatsapp
          ? `Pix (${storeSettings.pixBank}), WhatsApp e horário (${storeSettings.hours}) configurados.`
          : 'Revise chave Pix, titular, WhatsApp e horário de funcionamento logo abaixo.',
        passed: hasPixAndWhatsapp,
      },
      {
        id: 'menu-stock',
        label: 'Cardápio Ativo com Estoque Disponível',
        detail:
          activeMainDishes.length > 0
            ? `${activeMainDishes.length} prato(s) principal(is) ativo(s) e com estoque liberado na vitrine.`
            : 'Nenhum prato principal ativo com estoque acima de zero.',
        passed: activeMainDishes.length > 0,
        actionLabel: 'Abrir Cardápio',
        targetTab: 'cardapio',
      },
      {
        id: 'menu-real-photos',
        label: 'Fotos Reais nos Pratos Ativos',
        detail:
          activeMainDishes.length === 0
            ? 'Ative ao menos um prato principal para validar as fotos da vitrine.'
            : activeDishesMissingRealPhoto.length === 0
              ? `Todos os ${activeMainDishes.length} pratos ativos possuem fotografia real publicada.`
              : `${activeDishesMissingRealPhoto.length} prato(s) ativo(s) ainda estão com foto provisória (${activeDishesMissingRealPhoto
                  .slice(0, 2)
                  .map((d) => d.name)
                  .join(', ')}${activeDishesMissingRealPhoto.length > 2 ? '...' : ''}).`,
        passed:
          activeMainDishes.length > 0 && activeDishesMissingRealPhoto.length === 0,
        actionLabel: 'Atualizar Fotos',
        targetTab: 'cardapio',
      },
      {
        id: 'delivery-zones',
        label: 'Bairros e Taxas de Entrega',
        detail:
          activeZones.length > 0
            ? `${activeZones.length} bairro(s) ativo(s) prontos para cálculo automático no checkout.`
            : 'Cadastre ao menos um bairro ativo com taxa de entrega.',
        passed: activeZones.length > 0,
        actionLabel: 'Abrir Bairros',
        targetTab: 'bairros',
      },
      {
        id: 'prato-dia-schedule',
        label: 'Agenda do Prato do Dia',
        detail:
          activeSchedules.length > 0
            ? `${activeSchedules.length} programação(ões) ativa(s) no cronograma automático.`
            : 'Nenhuma programação ativa para o Prato do Dia no momento.',
        passed: activeSchedules.length > 0,
        actionLabel: 'Programar',
        targetTab: 'cardapio',
      },
      {
        id: 'cost-sheets',
        label: 'Fichas Técnicas de Custo & Margem',
        detail:
          costSnapshots.length > 0
            ? `${costSnapshots.length} ficha(s) de custo salva(s) para controle de lucro líquido.`
            : 'Salve ao menos uma ficha técnica de custo no Simulador Financeiro.',
        passed: costSnapshots.length > 0,
        actionLabel: 'Abrir Financeiro',
        targetTab: 'financeiro',
      },
      {
        id: 'couriers-ready',
        label: 'Entregadores Cadastrados',
        detail:
          activeCouriers.length > 0
            ? `${activeCouriers.length} entregador(es) ativo(s) disponíveis para despacho.`
            : 'Cadastre pelo menos 1 entregador ativo na seção de equipe/entregadores.',
        passed: activeCouriers.length > 0,
        actionLabel: 'Ver Entregas',
        targetTab: 'entregas',
      },
      {
        id: 'test-orders-clean',
        label: 'Base Limpa de Pedidos de Treino',
        detail:
          testOrdersCount === 0
            ? 'Nenhum pedido de teste pendente poluindo a fila do almoço.'
            : `${testOrdersCount} pedido(s) de treino ainda listado(s) — limpe antes de abrir o expediente.`,
        passed: testOrdersCount === 0,
        actionLabel: 'Ver Pedidos',
        targetTab: 'pedidos',
      },
    ];
  }, [storeSettings, menuItems, deliveryZones, pratoDiaSchedules, couriers, orders, costSnapshots]);

  const manualItems: Array<{
    key: keyof ManualChecksState;
    label: string;
    detail: string;
  }> = [
    {
      key: 'thermalPrinterTested',
      label: 'Impressora térmica 80mm testada com bobina reserva',
      detail: 'Imprima uma comanda de teste e confirme legibilidade de exceções (talher, troco, sem feijão).',
    },
    {
      key: 'hygieneAndMiseReady',
      label: 'Higienização, água limpa e mise en place concluídos',
      detail: 'Bancada limpa, embalagens H-03 separadas, temperos naturais prontos e temperatura verificada.',
    },
    {
      key: 'teamAligned',
      label: 'Cozinha, balcão e moto alinhados para o pico (11h–14h)',
      detail: 'Equipe confirmada com acesso ao portal e fluxo de conferência antes da saída da moto.',
    },
  ];

  const totalChecks = autoChecks.length + manualItems.length;
  const completedAuto = autoChecks.filter((c) => c.passed).length;
  const completedManual = manualItems.filter((m) => manualChecks[m.key]).length;
  const completedTotal = completedAuto + completedManual;
  const readyPct = Math.round((completedTotal / totalChecks) * 100);
  const allReady = completedTotal === totalChecks;

  return (
    <section
      aria-label="Checklist Interativo de Pré-Abertura Operacional"
      className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_2px_10px_rgba(45,28,21,0.03)]"
    >
      {/* Header & Progress Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#3E482A]/10 text-[#3E482A] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-[#2D1C15] leading-snug">
              Checklist de Pré-Abertura (Go-Live)
            </h3>
            <p className="text-xs text-[#6B4D3E] mt-0.5 leading-relaxed">
              Verificação automática do sistema + conferência prática antes de abrir o expediente.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenQuickGuide && (
            <button
              type="button"
              onClick={onOpenQuickGuide}
              className="min-h-[44px] px-3 rounded-[3px] border border-[#3E482A]/30 bg-[#EEF3EB] hover:brightness-95 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
              title="Abrir guia imprimível de 1 página por função (Balcão, Cozinha, Motociclista, ADM)"
            >
              <Compass className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span>Guia 1 Pág.</span>
            </button>
          )}
          <div
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold tabular-nums ${
              allReady
                ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                : 'bg-[#FAF6EA] border-[#F0B41E]/45 text-[#7A5404]'
            }`}
          >
            {completedTotal}/{totalChecks} prontos ({readyPct}%)
          </div>
          {completedManual > 0 && (
            <button
              type="button"
              onClick={() => persistManualChecks(DEFAULT_MANUAL_CHECKS)}
              className="min-h-[44px] px-3 rounded-xl border border-[#2D1C15]/15 bg-[#FBF7F0] text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#F3ECE0] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              title="Zerar marcações manuais para o próximo dia"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar Dia
            </button>
          )}
        </div>
      </div>

      {/* Segmented Visual Readiness Bar */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-10 gap-1.5">
          {Array.from({ length: totalChecks }).map((_, idx) => (
            <div
              key={idx}
              className={`h-2 rounded-sm transition-colors ${
                idx < completedTotal ? 'bg-[#3E482A]' : 'bg-[#2D1C15]/10'
              }`}
            />
          ))}
        </div>
        {allReady && (
          <div className="flex items-center gap-2 rounded-xl bg-[#EEF3EB] border border-[#3E482A]/25 px-3 py-2 text-xs font-bold text-[#3E482A]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Operação 100% verificada — pronto para abrir o turno com tranquilidade e zero erro.</span>
          </div>
        )}
      </div>

      {/* Automatic System Verifications */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
          Verificação Automática do Sistema ({completedAuto}/{autoChecks.length})
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {autoChecks.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                item.passed
                  ? 'bg-[#FBF7F0]/70 border-[#3E482A]/20'
                  : 'bg-[#FAF6EA] border-[#F0B41E]/45'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {item.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#3E482A] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#9A6A08] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1C15] leading-snug">{item.label}</p>
                  <p className="text-[11px] text-[#6B4D3E] mt-0.5 leading-relaxed">{item.detail}</p>
                </div>
              </div>

              {!item.passed && item.targetTab && onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab(item.targetTab!)}
                  className="min-h-[44px] px-3 rounded-xl bg-[#3E482A] hover:bg-[#465032] text-[#FFFFFF] text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <span>{item.actionLabel || 'Ajustar'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Manual Pre-Shift Checks */}
      <div className="space-y-2 pt-1 border-t border-[#2D1C15]/10">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
          Conferência Física Antes de Abrir ({completedManual}/{manualItems.length})
        </p>
        <div className="space-y-2">
          {manualItems.map((item) => {
            const checked = manualChecks[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleManual(item.key)}
                className={`w-full min-h-[48px] text-left rounded-xl border p-3 flex items-start gap-3 transition-colors ${
                  checked
                    ? 'bg-[#EEF3EB]/75 border-[#3E482A]/30'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/14 hover:bg-[#FBF7F0]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                    checked
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] border-[#2D1C15]/30 text-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <Check className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-bold leading-snug ${
                      checked ? 'text-[#3E482A] line-through' : 'text-[#2D1C15]'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="text-[11px] text-[#6B4D3E] mt-0.5 leading-relaxed">{item.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Guided 10-Minute Dress Rehearsal & 1-Tap [TESTE] Cleanup */}
      <div className="space-y-3 pt-3 border-t border-[#2D1C15]/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
              <FlaskConical className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>Ensaio Geral de Virada (10 min · Zero Caixa e Zero Estoque)</span>
            </p>
            <p className="text-[11px] text-[#6B4D3E] mt-0.5">
              Treine balcão, cozinha e moto com 2 pedidos simulados e limpe a fila em 1 toque antes das 10h.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={runningRehearsalAction}
              onClick={() => void handleStartDressRehearsal()}
              className="min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] disabled:opacity-50 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5 shrink-0" />
              <span>
                {runningRehearsalAction ? 'Processando...' : 'Criar 2 Pedidos [TESTE]'}
              </span>
            </button>

            {testOrders.length > 0 &&
              (confirmCleanTests ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={runningRehearsalAction}
                    onClick={() => setConfirmCleanTests(false)}
                    className="min-h-[44px] px-2.5 rounded-[3px] border border-[#2D1C15]/20 bg-[#FFFFFF] text-[#2D1C15] text-xs font-bold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={runningRehearsalAction}
                    onClick={() => void handleCleanAllTestOrders()}
                    className="min-h-[44px] px-3 rounded-[3px] bg-red-700 hover:bg-red-800 text-[#FFFFFF] text-xs font-bold uppercase tracking-wider"
                  >
                    Confirmar Limpeza ({testOrders.length})
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={runningRehearsalAction}
                  onClick={() => setConfirmCleanTests(true)}
                  className="min-h-[44px] px-3.5 rounded-[3px] border border-red-700/35 bg-[#FFFFFF] hover:bg-red-50 text-red-700 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Limpar [TESTE] ({testOrders.length})</span>
                </button>
              ))}
          </div>
        </div>

        {rehearsalFeedback && (
          <p
            role="status"
            className="rounded-lg bg-[#EEF3EB] border border-[#3E482A]/25 px-3 py-2 text-xs font-semibold text-[#2D1C15]"
          >
            {rehearsalFeedback}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(
            [
              {
                key: 'step1Print' as const,
                label: '1. Confirmar & imprimir 80mm na aba Pedidos',
                target: 'pedidos' as const,
              },
              {
                key: 'step2KitchenReady' as const,
                label: '2. Marcar Pronto na tela Cozinha (KDS)',
                target: 'cozinha' as const,
              },
              {
                key: 'step3StreetAndChange' as const,
                label: '3. Conferir troco na sacola & Modo Rua em Entregas',
                target: 'entregas' as const,
              },
              {
                key: 'step4CleanTests' as const,
                label: '4. Limpar todos os [TESTE] e abrir o expediente (10h)',
                target: undefined,
              },
            ] as const
          ).map((step) => {
            const done = rehearsalSteps[step.key];
            return (
              <div
                key={step.key}
                className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                  done
                    ? 'bg-[#EEF3EB]/70 border-[#3E482A]/30'
                    : 'bg-[#FBF7F0] border-[#2D1C15]/12'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleRehearsalStep(step.key)}
                  className="flex items-center gap-2 text-left min-w-0 flex-1 min-h-[38px]"
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/30 text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </span>
                  <span
                    className={`text-[11px] font-semibold leading-snug ${
                      done ? 'text-[#3E482A] line-through' : 'text-[#2D1C15]'
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
                {step.target && onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(step.target)}
                    className="min-h-[36px] px-2 text-[10px] font-bold uppercase text-[#3E482A] hover:text-[#2D1C15] shrink-0"
                  >
                    Ir
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
