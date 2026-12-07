import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  FolderOpen,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { formatBRL } from '../../data/catalog';
import { MenuItemRecord } from '../../types/order';
import {
  DISH_COST_UPDATED_EVENT,
  DishCostSnapshot,
  deleteDishCostSnapshot,
  loadDishCostSnapshots,
  normalizeDishCostName,
  saveDishCostSnapshot,
} from '../../utils/dishCostSnapshots';
import {
  deleteDishCostSheetCloud,
  saveDishCostSheetCloud,
} from '../../services/firestoreService';

interface CostRow {
  id: string;
  label: string;
  unitCost: number;
}

interface CalculatorState {
  salePrice: number;
  dailyVolume: number;
  workDaysPerMonth: number;
  monthlyFixedCost: number;
  items: CostRow[];
}

const STORAGE_KEY = 'farofa_profit_calculator_v1';

const DEFAULT_CALCULATOR_STATE: CalculatorState = {
  salePrice: 22,
  dailyVolume: 80,
  workDaysPerMonth: 26,
  monthlyFixedCost: 4200,
  items: [
    { id: 'c-proteina', label: 'Proteína (carne / frango / peixe)', unitCost: 5.8 },
    { id: 'c-base', label: 'Arroz, feijão, farofa e guarnição', unitCost: 2.6 },
    { id: 'c-embalagem', label: 'Embalagem articulada + sacola + talher', unitCost: 1.35 },
    { id: 'c-temperos', label: 'Temperos, óleo, alho, sal e gás/prato', unitCost: 1.15 },
    { id: 'c-perda', label: 'Margem de perda / quebra operacional', unitCost: 0.6 },
  ],
};

function parseDecimal(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function loadCalculatorState(): CalculatorState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CALCULATOR_STATE;
    const parsed = JSON.parse(raw) as Partial<CalculatorState>;
    if (!parsed || !Array.isArray(parsed.items)) return DEFAULT_CALCULATOR_STATE;
    const validItems: CostRow[] = parsed.items
      .filter(
        (row): row is CostRow =>
          Boolean(row) &&
          typeof row.id === 'string' &&
          typeof row.label === 'string' &&
          typeof row.unitCost === 'number' &&
          Number.isFinite(row.unitCost)
      )
      .map((row) => ({
        id: row.id,
        label: row.label,
        unitCost: Math.max(0, row.unitCost),
      }));
    return {
      salePrice:
        typeof parsed.salePrice === 'number' && parsed.salePrice >= 0
          ? parsed.salePrice
          : DEFAULT_CALCULATOR_STATE.salePrice,
      dailyVolume:
        typeof parsed.dailyVolume === 'number' && parsed.dailyVolume >= 0
          ? parsed.dailyVolume
          : DEFAULT_CALCULATOR_STATE.dailyVolume,
      workDaysPerMonth:
        typeof parsed.workDaysPerMonth === 'number' && parsed.workDaysPerMonth >= 1
          ? parsed.workDaysPerMonth
          : DEFAULT_CALCULATOR_STATE.workDaysPerMonth,
      monthlyFixedCost:
        typeof parsed.monthlyFixedCost === 'number' && parsed.monthlyFixedCost >= 0
          ? parsed.monthlyFixedCost
          : DEFAULT_CALCULATOR_STATE.monthlyFixedCost,
      items: validItems.length > 0 ? validItems : DEFAULT_CALCULATOR_STATE.items,
    };
  } catch {
    return DEFAULT_CALCULATOR_STATE;
  }
}

interface ProfitabilityCalculatorPanelProps {
  suggestedAvgTicket?: number;
  menuItems?: MenuItemRecord[];
  isAdmin?: boolean;
  currentUserUid?: string | null;
  currentUserEmail?: string | null;
  simulationTopic?: string | null;
  onClearSimulationTopic?: () => void;
}

export const ProfitabilityCalculatorPanel: React.FC<ProfitabilityCalculatorPanelProps> = ({
  suggestedAvgTicket,
  menuItems = [],
  isAdmin = false,
  currentUserUid,
  currentUserEmail,
  simulationTopic,
  onClearSimulationTopic,
}) => {
  const [state, setState] = useState<CalculatorState>(() =>
    typeof window !== 'undefined' ? loadCalculatorState() : DEFAULT_CALCULATOR_STATE
  );
  const [newLabel, setNewLabel] = useState('');
  const [newCostStr, setNewCostStr] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<DishCostSnapshot[]>(() =>
    typeof window !== 'undefined' ? loadDishCostSnapshots() : []
  );
  const [selectedDishId, setSelectedDishId] = useState('');
  const [snapshotName, setSnapshotName] = useState('');
  const [snapshotFeedback, setSnapshotFeedback] = useState<string | null>(null);
  const [confirmDeleteSnapId, setConfirmDeleteSnapId] = useState<string | null>(null);

  const catalogDishes = useMemo(
    () =>
      menuItems
        .filter((item) => item.category === 'prato')
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99) || a.name.localeCompare(b.name)),
    [menuItems]
  );

  useEffect(() => {
    const syncSnapshots = () => setSnapshots(loadDishCostSnapshots());
    window.addEventListener(DISH_COST_UPDATED_EVENT, syncSnapshots);
    window.addEventListener('storage', syncSnapshots);
    return () => {
      window.removeEventListener(DISH_COST_UPDATED_EVENT, syncSnapshots);
      window.removeEventListener('storage', syncSnapshots);
    };
  }, []);

  useEffect(() => {
    if (simulationTopic && !snapshotName.trim()) {
      setSnapshotName(simulationTopic.slice(0, 60));
    }
  }, [simulationTopic, snapshotName]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const metrics = useMemo(() => {
    const variableUnitCost = state.items.reduce(
      (sum, row) => sum + (Number.isFinite(row.unitCost) ? Math.max(0, row.unitCost) : 0),
      0
    );
    const monthlyVolume = Math.max(0, state.dailyVolume * state.workDaysPerMonth);
    const fixedPerUnit = monthlyVolume > 0 ? state.monthlyFixedCost / monthlyVolume : 0;
    const totalUnitCost = variableUnitCost + fixedPerUnit;
    const contributionUnit = state.salePrice - variableUnitCost;
    const netUnitProfit = state.salePrice - totalUnitCost;
    const netMarginPct = state.salePrice > 0 ? (netUnitProfit / state.salePrice) * 100 : 0;
    const cmvPct = state.salePrice > 0 ? (variableUnitCost / state.salePrice) * 100 : 0;
    const dailyRevenue = state.salePrice * state.dailyVolume;
    const dailyNetProfit = netUnitProfit * state.dailyVolume;
    const monthlyRevenue = dailyRevenue * state.workDaysPerMonth;
    const monthlyNetProfit =
      contributionUnit * monthlyVolume - state.monthlyFixedCost;
    const breakEvenMonthlyUnits =
      contributionUnit > 0 ? Math.ceil(state.monthlyFixedCost / contributionUnit) : 0;
    const breakEvenDailyUnits =
      state.workDaysPerMonth > 0
        ? Math.ceil(breakEvenMonthlyUnits / state.workDaysPerMonth)
        : 0;

    return {
      variableUnitCost,
      fixedPerUnit,
      totalUnitCost,
      contributionUnit,
      netUnitProfit,
      netMarginPct,
      cmvPct,
      dailyRevenue,
      dailyNetProfit,
      monthlyRevenue,
      monthlyNetProfit,
      breakEvenDailyUnits,
    };
  }, [state]);

  const handleAddCostItem = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    const value = parseDecimal(newCostStr);
    if (!label) {
      setFormError('Informe o nome do custo antes de adicionar.');
      return;
    }
    setFormError(null);
    const nextItem: CostRow = {
      id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: label.slice(0, 80),
      unitCost: value,
    };
    setState((prev) => ({ ...prev, items: [...prev.items, nextItem] }));
    setNewLabel('');
    setNewCostStr('');
  };

  const handleUpdateItemLabel = (id: string, label: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, label } : item)),
    }));
  };

  const handleUpdateItemCost = (id: string, raw: string) => {
    const val = parseDecimal(raw);
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, unitCost: val } : item)),
    }));
  };

  const handleDeleteItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  const handleReset = () => {
    setState(DEFAULT_CALCULATOR_STATE);
    setFormError(null);
  };

  const handleSelectCatalogDish = (dishId: string) => {
    setSelectedDishId(dishId);
    setSnapshotFeedback(null);
    const chosen = catalogDishes.find((item) => item.id === dishId);
    if (!chosen) return;
    setSnapshotName(chosen.name);
    if (chosen.price > 0) {
      setState((prev) => ({
        ...prev,
        salePrice: Number(chosen.price.toFixed(2)),
      }));
    }
  };

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = snapshotName.trim();
    if (!trimmedName) {
      setSnapshotFeedback('Informe o nome do prato ou escolha um item do cardápio antes de salvar.');
      return;
    }
    const normalized = normalizeDishCostName(trimmedName);
    const existing = snapshots.find(
      (entry) =>
        (selectedDishId && entry.dishId === selectedDishId) ||
        entry.normalizedName === normalized
    );
    const snapshotToSave: DishCostSnapshot = {
      id: existing?.id || `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dishId: selectedDishId || undefined,
      dishName: trimmedName.slice(0, 70),
      normalizedName: normalized,
      salePrice: state.salePrice,
      dailyVolume: state.dailyVolume,
      workDaysPerMonth: state.workDaysPerMonth,
      monthlyFixedCost: state.monthlyFixedCost,
      variableUnitCost: metrics.variableUnitCost,
      fixedPerUnit: metrics.fixedPerUnit,
      totalUnitCost: metrics.totalUnitCost,
      netUnitProfit: metrics.netUnitProfit,
      netMarginPct: metrics.netMarginPct,
      cmvPct: metrics.cmvPct,
      items: state.items.map((row) => ({ ...row })),
      updatedAtMs: Date.now(),
    };

    const nextList = saveDishCostSnapshot(snapshotToSave);
    setSnapshots(nextList);

    if (isAdmin) {
      try {
        await saveDishCostSheetCloud(snapshotToSave, {
          uid: currentUserUid,
          email: currentUserEmail,
        });
        setSnapshotFeedback(
          `Ficha "${trimmedName}" salva na nuvem (margem ${metrics.netMarginPct.toFixed(1)}%). Disponível em todos os dispositivos e no Prato do Dia.`
        );
      } catch {
        setSnapshotFeedback(
          `Ficha "${trimmedName}" salva neste dispositivo (margem ${metrics.netMarginPct.toFixed(1)}%). A nuvem sincronizará ao reconectar.`
        );
      }
    } else {
      setSnapshotFeedback(
        `Ficha "${trimmedName}" salva (margem ${metrics.netMarginPct.toFixed(1)}%). Já disponível no Prato do Dia.`
      );
    }
  };

  const handleLoadSnapshot = (snap: DishCostSnapshot) => {
    setState({
      salePrice: snap.salePrice,
      dailyVolume: snap.dailyVolume,
      workDaysPerMonth: snap.workDaysPerMonth,
      monthlyFixedCost: snap.monthlyFixedCost,
      items:
        snap.items.length > 0
          ? snap.items.map((row) => ({ ...row }))
          : DEFAULT_CALCULATOR_STATE.items,
    });
    setSelectedDishId(snap.dishId || '');
    setSnapshotName(snap.dishName);
    setSnapshotFeedback(`Ficha "${snap.dishName}" carregada na calculadora.`);
  };

  const handleDeleteSnapshot = async (id: string) => {
    const nextList = deleteDishCostSnapshot(id);
    setSnapshots(nextList);
    setConfirmDeleteSnapId(null);
    if (isAdmin) {
      try {
        await deleteDishCostSheetCloud(id);
        setSnapshotFeedback('Ficha técnica removida da nuvem e deste dispositivo.');
      } catch {
        setSnapshotFeedback('Ficha técnica removida localmente.');
      }
    } else {
      setSnapshotFeedback('Ficha técnica removida.');
    }
  };

  const isHealthyMargin = metrics.netMarginPct >= 20;
  const isNegativeProfit = metrics.netUnitProfit < 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3 sm:p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)] font-brand-sans">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
        <div className="flex items-center gap-2 min-w-0">
          <Calculator className="w-4 h-4 text-[#3E482A] shrink-0" />
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#2D1C15]">
              Calculadora de Custos & Lucros (Tempo Real)
            </h3>
            <p className="text-[11px] text-[#6B4D3E]">
              Edite preços, adicione ou exclua custos por marmita e veja margem, lucro e ponto de equilíbrio na hora.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {typeof suggestedAvgTicket === 'number' && suggestedAvgTicket > 0 && (
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  salePrice: Number(suggestedAvgTicket.toFixed(2)),
                }))
              }
              className="min-h-[44px] px-2.5 rounded-[3px] text-[11px] font-bold uppercase tracking-wider text-[#3E482A] hover:bg-[#FBF7F0] transition-colors"
              title="Puxar ticket médio real das vendas atuais"
            >
              Usar Ticket ({formatBRL(suggestedAvgTicket)})
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            title="Restaurar simulação padrão"
            aria-label="Restaurar simulação padrão"
            className="min-h-[44px] min-w-[44px] px-2 rounded-[3px] text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#FBF7F0] inline-flex items-center justify-center gap-1 text-[11px] font-bold uppercase transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Padrão</span>
          </button>
        </div>
      </div>

      {simulationTopic && (
        <div className="bg-[#EEF3EB] rounded-[3px] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#3E482A]">
              Simulando tema da Gastronomia
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#2D1C15] truncate">
              {simulationTopic}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNewLabel(`Insumo · ${simulationTopic.slice(0, 48)}`);
                setFormError(null);
              }}
              className="min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider whitespace-nowrap"
            >
              Aplicar como custo especial
            </button>
            {onClearSimulationTopic && (
              <button
                type="button"
                onClick={onClearSimulationTopic}
                aria-label="Fechar aviso de simulação"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[3px] text-[#4F362B] hover:bg-[#FFFFFF]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Live Symmetrical KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/10 p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Custo Total / Prato
          </p>
          <p className="font-price text-lg font-bold text-[#2D1C15] tabular-nums">
            {formatBRL(metrics.totalUnitCost)}
          </p>
          <p className="text-[11px] text-[#6B4D3E] font-price">
            CMV {metrics.cmvPct.toFixed(1)}% · Fixo {formatBRL(metrics.fixedPerUnit)}
          </p>
        </div>

        <div
          className={`rounded-lg border p-2.5 ${
            isNegativeProfit
              ? 'bg-red-50 border-red-200'
              : isHealthyMargin
                ? 'bg-[#EEF3EB] border-[#3E482A]/25'
                : 'bg-[#FBF0CE]/60 border-[#F0B41E]/50'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Lucro Líquido / Prato
          </p>
          <p
            className={`font-price text-lg font-bold tabular-nums ${
              isNegativeProfit ? 'text-red-700' : 'text-[#3E482A]'
            }`}
          >
            {formatBRL(metrics.netUnitProfit)}
          </p>
          <p className="text-[11px] font-bold text-[#2D1C15] font-price">
            Margem: {metrics.netMarginPct.toFixed(1)}%
          </p>
        </div>

        <div className="rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/10 p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Lucro Estimado / Dia
          </p>
          <p
            className={`font-price text-lg font-bold tabular-nums ${
              metrics.dailyNetProfit < 0 ? 'text-red-700' : 'text-[#2D1C15]'
            }`}
          >
            {formatBRL(metrics.dailyNetProfit)}
          </p>
          <p className="text-[11px] text-[#6B4D3E] font-price">
            Bruto: {formatBRL(metrics.dailyRevenue)}
          </p>
        </div>

        <div className="rounded-lg bg-[#2D1C15] text-[#FAF6EA] p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#F0B41E]">
            Lucro / Mês ({state.workDaysPerMonth}d)
          </p>
          <p className="font-price text-lg font-bold tabular-nums">
            {formatBRL(metrics.monthlyNetProfit)}
          </p>
          <p className="text-[11px] text-[#FAF6EA]/80 font-price">
            Equilíbrio: {metrics.breakEvenDailyUnits} marmitas/dia
          </p>
        </div>
      </div>

      {/* Symmetrical Core Parameters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Preço de Venda (R$)
          </span>
          <input
            type="number"
            min="0"
            step="0.50"
            value={state.salePrice}
            onChange={(e) =>
              setState((prev) => ({ ...prev, salePrice: parseDecimal(e.target.value) }))
            }
            className="w-full min-h-[44px] px-2.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/16 font-price text-sm font-bold text-[#2D1C15]"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Marmitas / Dia
          </span>
          <input
            type="number"
            min="0"
            step="1"
            value={state.dailyVolume}
            onChange={(e) =>
              setState((prev) => ({
                ...prev,
                dailyVolume: Math.max(0, Math.floor(parseDecimal(e.target.value))),
              }))
            }
            className="w-full min-h-[44px] px-2.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/16 font-price text-sm font-bold text-[#2D1C15]"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Dias / Mês
          </span>
          <input
            type="number"
            min="1"
            max="31"
            step="1"
            value={state.workDaysPerMonth}
            onChange={(e) =>
              setState((prev) => ({
                ...prev,
                workDaysPerMonth: Math.min(31, Math.max(1, Math.floor(parseDecimal(e.target.value)))),
              }))
            }
            className="w-full min-h-[44px] px-2.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/16 font-price text-sm font-bold text-[#2D1C15]"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Custo Fixo / Mês (R$)
          </span>
          <input
            type="number"
            min="0"
            step="50"
            value={state.monthlyFixedCost}
            onChange={(e) =>
              setState((prev) => ({
                ...prev,
                monthlyFixedCost: parseDecimal(e.target.value),
              }))
            }
            className="w-full min-h-[44px] px-2.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/16 font-price text-sm font-bold text-[#2D1C15]"
          />
        </label>
      </div>

      {/* Editable Cost Rows List (Minimalist, Zero Icon Squares) */}
      <div className="rounded-lg border border-[#2D1C15]/12 overflow-hidden bg-[#FFFFFF]">
        <div className="px-3 py-2 bg-[#FBF7F0] border-b border-[#2D1C15]/10 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2D1C15]">
            Composição de Custos por Marmita ({state.items.length})
          </span>
          <span className="text-[11px] font-price font-bold text-[#3E482A]">
            Variável: {formatBRL(metrics.variableUnitCost)}
          </span>
        </div>

        <div className="divide-y divide-[#2D1C15]/8">
          {state.items.map((item) => (
            <div
              key={item.id}
              className="px-2.5 py-1.5 flex items-center gap-2 hover:bg-[#FBF7F0]/70 transition-colors"
            >
              <input
                type="text"
                value={item.label}
                aria-label="Nome do custo"
                onChange={(e) => handleUpdateItemLabel(item.id, e.target.value)}
                className="flex-1 min-w-0 min-h-[44px] px-2 bg-transparent border-b border-transparent focus:border-[#3E482A]/40 focus:outline-none text-xs sm:text-sm font-medium text-[#2D1C15]"
              />
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-[11px] font-price text-[#6B4D3E]">R$</span>
                <input
                  type="number"
                  min="0"
                  step="0.05"
                  value={item.unitCost}
                  aria-label={`Valor de ${item.label}`}
                  onChange={(e) => handleUpdateItemCost(item.id, e.target.value)}
                  className="w-20 sm:w-24 min-h-[44px] px-2 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/14 font-price text-xs sm:text-sm font-bold text-[#2D1C15] text-right tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={() => handleDeleteItem(item.id)}
                title={`Excluir ${item.label}`}
                aria-label={`Excluir ${item.label}`}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6B4D3E] hover:text-red-700 transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Add New Cost Item Row */}
        <form
          onSubmit={handleAddCostItem}
          className="p-2.5 bg-[#FBF7F0]/75 border-t border-[#2D1C15]/10 flex flex-wrap sm:flex-nowrap items-center gap-2"
        >
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Novo custo (ex.: Taxa cartão, Molho especial, Adesivo)..."
            className="flex-1 min-w-[180px] min-h-[44px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/16 text-xs text-[#2D1C15]"
          />
          <input
            type="number"
            min="0"
            step="0.05"
            value={newCostStr}
            onChange={(e) => setNewCostStr(e.target.value)}
            placeholder="R$ 0,00"
            className="w-24 sm:w-28 min-h-[44px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/16 font-price text-xs font-bold text-[#2D1C15]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar</span>
          </button>
        </form>
        {formError && (
          <p className="px-3 pb-2 text-xs font-semibold text-red-700 bg-[#FBF7F0]/75">
            {formError}
          </p>
        )}
      </div>

      {/* Saved Dish Cost Sheets (Integrated with Catalog & Prato do Dia) */}
      <div className="rounded-lg border border-[#2D1C15]/12 overflow-hidden bg-[#FFFFFF]">
        <div className="px-3 py-2 bg-[#FBF7F0] border-b border-[#2D1C15]/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <FolderOpen className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#2D1C15]">
              Fichas Técnicas Salvas por Prato ({snapshots.length})
            </span>
          </div>
          <span className="text-[11px] text-[#6B4D3E]">
            Sincroniza margem estimada com o Prato do Dia
          </span>
        </div>

        <form
          onSubmit={handleSaveSnapshot}
          className="p-2.5 bg-[#FFFFFF] border-b border-[#2D1C15]/10 grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
        >
          {catalogDishes.length > 0 && (
            <select
              value={selectedDishId}
              onChange={(e) => handleSelectCatalogDish(e.target.value)}
              aria-label="Vincular a um prato do cardápio"
              className="md:col-span-4 min-h-[44px] px-2.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/16 text-xs font-medium text-[#2D1C15]"
            >
              <option value="">Puxar prato do cardápio (opcional)...</option>
              {catalogDishes.map((dish) => (
                <option key={dish.id} value={dish.id}>
                  {dish.name} ({formatBRL(dish.price)})
                </option>
              ))}
            </select>
          )}

          <input
            type="text"
            value={snapshotName}
            onChange={(e) => {
              setSnapshotName(e.target.value);
              if (selectedDishId) setSelectedDishId('');
            }}
            placeholder="Nome da ficha (ex.: Feijoada da Casa, Frango Grelhado)..."
            aria-label="Nome da ficha técnica do prato"
            className={`${
              catalogDishes.length > 0 ? 'md:col-span-5' : 'md:col-span-9'
            } min-h-[44px] px-2.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/16 text-xs font-semibold text-[#2D1C15]`}
          />

          <button
            type="submit"
            className="md:col-span-3 min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>Salvar Ficha</span>
          </button>
        </form>

        {snapshotFeedback && (
          <div className="px-3 py-2 bg-[#EEF3EB] border-b border-[#3E482A]/20 text-xs font-semibold text-[#3E482A] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{snapshotFeedback}</span>
          </div>
        )}

        {snapshots.length === 0 ? (
          <p className="px-3 py-3 text-xs text-[#6B4D3E]">
            Salve os custos reais de cada prato acima para comparar margens e ver o lucro estimado automaticamente ao agendar o Prato do Dia.
          </p>
        ) : (
          <div className="divide-y divide-[#2D1C15]/8 max-h-[260px] overflow-y-auto">
            {snapshots.map((snap) => {
              const marginTone =
                snap.netUnitProfit < 0 || snap.netMarginPct < 10
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : snap.netMarginPct >= 20
                    ? 'bg-[#EEF3EB] border-[#3E482A]/25 text-[#3E482A]'
                    : 'bg-[#FBF0CE]/75 border-[#F0B41E]/60 text-[#2D1C15]';

              return (
                <div
                  key={snap.id}
                  className="px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 hover:bg-[#FBF7F0]/70 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-[#2D1C15] truncate">
                        {snap.dishName}
                      </span>
                      <span
                        className={`text-[11px] font-price font-bold px-2 py-0.5 rounded-[2px] border ${marginTone}`}
                      >
                        Margem {snap.netMarginPct.toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-[11px] font-price text-[#6B4D3E]">
                      Venda {formatBRL(snap.salePrice)} · Custo {formatBRL(snap.totalUnitCost)} · Lucro{' '}
                      <strong className="text-[#2D1C15]">{formatBRL(snap.netUnitProfit)}</strong> ·{' '}
                      {snap.items.length} {snap.items.length === 1 ? 'item' : 'itens'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadSnapshot(snap)}
                      className="min-h-[44px] px-3 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-xs font-bold text-[#2D1C15] uppercase tracking-wider transition-colors"
                    >
                      Carregar
                    </button>

                    {confirmDeleteSnapId === snap.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSnapId(null)}
                          className="min-h-[44px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-xs font-bold text-[#2D1C15]"
                        >
                          Não
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSnapshot(snap.id)}
                          className="min-h-[44px] px-2.5 rounded-[3px] bg-red-600 text-white text-xs font-bold"
                        >
                          Apagar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSnapId(snap.id)}
                        aria-label={`Excluir ficha de ${snap.dishName}`}
                        title={`Excluir ficha de ${snap.dishName}`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[3px] text-[#6B4D3E] hover:text-red-700 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
