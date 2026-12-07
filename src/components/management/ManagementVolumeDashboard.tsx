import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock,
  CupSoda,
  Minus,
  TrendingUp,
  Users,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import { CompletedOrder } from '../../types/order';
import { formatBRL } from '../../data/catalog';

interface ManagementVolumeDashboardProps {
  orders: CompletedOrder[];
}

type DashboardCategoryFilter = 'todos' | 'almoco' | 'porcoes' | 'bebidas';

interface DailyPoint {
  dateKey: string;
  label: string;
  volume: number;
  faturamento: number;
}

interface HourlyPoint {
  hour: number;
  label: string;
  volume: number;
  faturamento: number;
  isPeak: boolean;
}

interface WeeklyCategoryStat {
  id: Exclude<DashboardCategoryFilter, 'todos'>;
  label: string;
  unitLabel: string;
  currentWeek: number;
  previousWeek: number;
  deltaPct: number | null;
  peakHourLabel: string;
}

const CATEGORY_FILTER_OPTIONS: ReadonlyArray<{
  id: DashboardCategoryFilter;
  label: string;
  unitSingular: string;
  unitPlural: string;
}> = [
  { id: 'todos', label: 'Todos', unitSingular: 'pedido', unitPlural: 'pedidos' },
  { id: 'almoco', label: 'Almoço', unitSingular: 'marmita', unitPlural: 'marmitas' },
  { id: 'porcoes', label: 'Porções', unitSingular: 'porção', unitPlural: 'porções' },
  { id: 'bebidas', label: 'Bebidas', unitSingular: 'bebida', unitPlural: 'bebidas' },
];

function getOrderDate(order: CompletedOrder): Date | null {
  if (typeof order.createdAtMs === 'number' && Number.isFinite(order.createdAtMs)) {
    return new Date(order.createdAtMs);
  }
  if (order.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(order.dateKey)) {
    const [y, m, d] = order.dateKey.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }
  return null;
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isBeverageSelection(p: {
  item?: { category?: string; name?: string };
  name?: string;
}): boolean {
  const cat = String(p.item?.category || '').toLowerCase();
  if (cat === 'bebidas' || cat === 'bebida') return true;
  const label = String(p.item?.name || p.name || '').toLowerCase();
  return /\b(coca|guaran[aá]|fanta|sprite|suco|refri|[aá]gua|h2oh|matte|mate|cerveja|lata|600ml|2l)\b/.test(
    label
  );
}

function extractOrderCategoryBreakdown(order: CompletedOrder): {
  almocoQty: number;
  almocoRevenue: number;
  porcoesQty: number;
  porcoesRevenue: number;
  bebidasQty: number;
  bebidasRevenue: number;
} {
  let almocoQty = 0;
  let almocoRevenue = 0;
  (order.dishes || []).forEach((d) => {
    almocoQty += 1;
    const rec = d as unknown as {
      dish?: { price?: number };
      accompaniments?: { price?: number }[];
      price?: number;
    };
    const base = Number(rec.dish?.price ?? rec.price ?? 0) || 0;
    const extra = Array.isArray(rec.accompaniments)
      ? rec.accompaniments.reduce((s, a) => s + (Number(a.price) || 0), 0)
      : 0;
    almocoRevenue += base + extra;
  });

  let porcoesQty = 0;
  let porcoesRevenue = 0;
  let bebidasQty = 0;
  let bebidasRevenue = 0;
  let foundBeverageInPortions = false;

  (order.portions || []).forEach((p) => {
    const qty = Math.max(1, Number(p.quantity) || 1);
    const unitPrice = Number(p.item?.price) || 0;
    if (isBeverageSelection(p)) {
      foundBeverageInPortions = true;
      bebidasQty += qty;
      bebidasRevenue += qty * unitPrice;
    } else {
      porcoesQty += qty;
      porcoesRevenue += qty * unitPrice;
    }
  });

  // Fallback for manual/legacy orders that saved beverages only in order.beverages
  if (!foundBeverageInPortions && Array.isArray(order.beverages)) {
    order.beverages.forEach((b) => {
      const qty = Math.max(1, Number(b.quantity) || 1);
      const unitPrice = Number(b.item?.price) || 0;
      bebidasQty += qty;
      bebidasRevenue += qty * unitPrice;
    });
  }

  return {
    almocoQty,
    almocoRevenue,
    porcoesQty,
    porcoesRevenue,
    bebidasQty,
    bebidasRevenue,
  };
}

function getOrderMetricForCategory(
  order: CompletedOrder,
  category: DashboardCategoryFilter
): { volume: number; faturamento: number } {
  if (category === 'todos') {
    return { volume: 1, faturamento: Number(order.total) || 0 };
  }
  const b = extractOrderCategoryBreakdown(order);
  if (category === 'almoco') {
    return { volume: b.almocoQty, faturamento: b.almocoRevenue };
  }
  if (category === 'porcoes') {
    return { volume: b.porcoesQty, faturamento: b.porcoesRevenue };
  }
  return { volume: b.bebidasQty, faturamento: b.bebidasRevenue };
}

export const ManagementVolumeDashboard: React.FC<ManagementVolumeDashboardProps> = ({
  orders,
}) => {
  const [rangeDays, setRangeDays] = useState<7 | 14>(7);
  const [categoryFilter, setCategoryFilter] =
    useState<DashboardCategoryFilter>('todos');

  const activeCategoryMeta =
    CATEGORY_FILTER_OPTIONS.find((opt) => opt.id === categoryFilter) ||
    CATEGORY_FILTER_OPTIONS[0];

  const validOrders = useMemo(
    () =>
      orders.filter(
        (o) => !o.isTestOrder && o.workflowStatus !== 'cancelado'
      ),
    [orders]
  );

  const {
    dailyData,
    hourlyData,
    peakHour,
    busiestDay,
    totalVolume,
    avgPerDay,
    weeklyCategoryStats,
  } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dayBuckets = new Map<string, DailyPoint>();
    const dayKeys: string[] = [];

    for (let offset = rangeDays - 1; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = toLocalDateKey(d);
      dayKeys.push(key);
      const label = d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      });
      dayBuckets.set(key, {
        dateKey: key,
        label,
        volume: 0,
        faturamento: 0,
      });
    }

    const hourBuckets = new Map<number, { volume: number; faturamento: number }>();
    for (let h = 9; h <= 18; h += 1) {
      hourBuckets.set(h, { volume: 0, faturamento: 0 });
    }

    // Current 7 days vs Previous 7 days boundaries for Weekly Category Comparison
    const curWeekStartDate = new Date(today);
    curWeekStartDate.setDate(today.getDate() - 6);
    const curWeekStartKey = toLocalDateKey(curWeekStartDate);

    const prevWeekStartDate = new Date(today);
    prevWeekStartDate.setDate(today.getDate() - 13);
    const prevWeekStartKey = toLocalDateKey(prevWeekStartDate);

    const weekCatTotals: Record<
      Exclude<DashboardCategoryFilter, 'todos'>,
      { current: number; previous: number; hours: Map<number, number> }
    > = {
      almoco: { current: 0, previous: 0, hours: new Map() },
      porcoes: { current: 0, previous: 0, hours: new Map() },
      bebidas: { current: 0, previous: 0, hours: new Map() },
    };

    const minDateKey = dayKeys[0] || '';
    let periodTotalVolume = 0;

    validOrders.forEach((order) => {
      const dt = getOrderDate(order);
      const key =
        order.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(order.dateKey)
          ? order.dateKey
          : dt
            ? toLocalDateKey(dt)
            : '';

      if (!key) return;

      const breakdown = extractOrderCategoryBreakdown(order);
      const clampedHour = dt ? Math.min(18, Math.max(9, dt.getHours())) : null;

      // Accumulate Weekly Category Comparison (Current 7d vs Previous 7d)
      if (key >= curWeekStartKey) {
        weekCatTotals.almoco.current += breakdown.almocoQty;
        weekCatTotals.porcoes.current += breakdown.porcoesQty;
        weekCatTotals.bebidas.current += breakdown.bebidasQty;

        if (clampedHour !== null) {
          if (breakdown.almocoQty > 0) {
            weekCatTotals.almoco.hours.set(
              clampedHour,
              (weekCatTotals.almoco.hours.get(clampedHour) || 0) + breakdown.almocoQty
            );
          }
          if (breakdown.porcoesQty > 0) {
            weekCatTotals.porcoes.hours.set(
              clampedHour,
              (weekCatTotals.porcoes.hours.get(clampedHour) || 0) + breakdown.porcoesQty
            );
          }
          if (breakdown.bebidasQty > 0) {
            weekCatTotals.bebidas.hours.set(
              clampedHour,
              (weekCatTotals.bebidas.hours.get(clampedHour) || 0) + breakdown.bebidasQty
            );
          }
        }
      } else if (key >= prevWeekStartKey && key < curWeekStartKey) {
        weekCatTotals.almoco.previous += breakdown.almocoQty;
        weekCatTotals.porcoes.previous += breakdown.porcoesQty;
        weekCatTotals.bebidas.previous += breakdown.bebidasQty;
      }

      // Accumulate selected period & selected category filter
      if (key >= minDateKey) {
        const metric = getOrderMetricForCategory(order, categoryFilter);
        if (metric.volume > 0) {
          const bucket = dayBuckets.get(key);
          if (bucket) {
            bucket.volume += metric.volume;
            bucket.faturamento += metric.faturamento;
            periodTotalVolume += metric.volume;
          }

          if (clampedHour !== null) {
            const hBucket = hourBuckets.get(clampedHour);
            if (hBucket) {
              hBucket.volume += metric.volume;
              hBucket.faturamento += metric.faturamento;
            }
          }
        }
      }
    });

    const computedDaily = dayKeys.map(
      (key) =>
        dayBuckets.get(key) || {
          dateKey: key,
          label: key.slice(5),
          volume: 0,
          faturamento: 0,
        }
    );

    let maxHourCount = 0;
    hourBuckets.forEach((v) => {
      if (v.volume > maxHourCount) maxHourCount = v.volume;
    });

    const computedHourly: HourlyPoint[] = Array.from(hourBuckets.entries()).map(
      ([hour, val]) => ({
        hour,
        label: `${String(hour).padStart(2, '0')}h`,
        volume: val.volume,
        faturamento: val.faturamento,
        isPeak:
          maxHourCount > 0 &&
          val.volume >= Math.max(1, Math.ceil(maxHourCount * 0.75)),
      })
    );

    const topHour = computedHourly.reduce<HourlyPoint | null>(
      (best, cur) => (!best || cur.volume > best.volume ? cur : best),
      null
    );

    const topDay = computedDaily.reduce<DailyPoint | null>(
      (best, cur) => (!best || cur.volume > best.volume ? cur : best),
      null
    );

    const buildCatStat = (
      id: Exclude<DashboardCategoryFilter, 'todos'>,
      label: string,
      unitLabel: string
    ): WeeklyCategoryStat => {
      const entry = weekCatTotals[id];
      let deltaPct: number | null = null;
      if (entry.previous > 0) {
        deltaPct = Math.round(((entry.current - entry.previous) / entry.previous) * 100);
      } else if (entry.current > 0) {
        deltaPct = 100;
      }

      let bestHour: number | null = null;
      let bestCount = 0;
      entry.hours.forEach((cnt, hr) => {
        if (cnt > bestCount) {
          bestCount = cnt;
          bestHour = hr;
        }
      });

      return {
        id,
        label,
        unitLabel,
        currentWeek: entry.current,
        previousWeek: entry.previous,
        deltaPct,
        peakHourLabel:
          bestHour !== null
            ? `${String(bestHour).padStart(2, '0')}h–${String(bestHour + 1).padStart(2, '0')}h`
            : '11h–13h',
      };
    };

    const computedWeeklyCats: WeeklyCategoryStat[] = [
      buildCatStat('almoco', 'Almoço', 'marmitas'),
      buildCatStat('porcoes', 'Porções', 'porções'),
      buildCatStat('bebidas', 'Bebidas', 'bebidas'),
    ];

    return {
      dailyData: computedDaily,
      hourlyData: computedHourly,
      peakHour: topHour && topHour.volume > 0 ? topHour : null,
      busiestDay: topDay && topDay.volume > 0 ? topDay : null,
      totalVolume: periodTotalVolume,
      avgPerDay:
        rangeDays > 0 ? (periodTotalVolume / rangeDays).toFixed(1) : '0.0',
      weeklyCategoryStats: computedWeeklyCats,
    };
  }, [validOrders, rangeDays, categoryFilter]);

  const prepRecommendation = useMemo(() => {
    const peakText = peakHour ? `às ${peakHour.label}` : 'antes das 11h30';
    if (categoryFilter === 'almoco') {
      return `Adiantar pré-preparo de proteínas e guarnições antes das 11h30 (pico ${peakText}).`;
    }
    if (categoryFilter === 'bebidas') {
      return `Reforçar freezer de bebidas geladas antes das 11h30 (pico ${peakText}).`;
    }
    if (categoryFilter === 'porcoes') {
      return `Deixar porções e adicionais porcionados antes das 11h30 (pico ${peakText}).`;
    }
    return peakHour
      ? `Reforçar linha, proteínas e entregas ${peakText}.`
      : 'Equipe base pronta para abertura às 11h.';
  }, [categoryFilter, peakHour]);

  return (
    <section
      aria-label="Dashboard de Volume e Horários de Pico"
      className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-4 shadow-[0_2px_8px_rgba(45,28,21,0.03)] font-brand-sans"
    >
      {/* Header + Period Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-3">
        <div className="min-w-0">
          <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide uppercase flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span>Volume Diário &amp; Pico por Categoria</span>
          </h3>
          <p className="text-xs text-[#6B4D3E]">
            Filtre por categoria para antecipar pré-preparo de proteínas, porções e bebidas geladas antes das 11h30.
          </p>
        </div>

        <div
          role="group"
          aria-label="Período do gráfico"
          className="inline-flex border border-[#2D1C15]/18 overflow-hidden rounded-[3px] shrink-0"
        >
          {([7, 14] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`min-h-[44px] px-3 text-xs font-bold uppercase tracking-wider transition-colors ${
                rangeDays === days
                  ? 'bg-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FAF6EA] text-[#2D1C15] hover:bg-[#EFE7DC]'
              }`}
            >
              {days} dias
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filtrar gráficos por categoria"
          className="grid grid-cols-2 sm:inline-flex gap-1.5 w-full sm:w-auto"
        >
          {CATEGORY_FILTER_OPTIONS.map((opt) => {
            const active = categoryFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoryFilter(opt.id)}
                className={`min-h-[44px] px-3.5 rounded-[3px] border text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                    : 'bg-[#FBF7F0] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#EFE7DC]'
                }`}
              >
                {opt.id === 'almoco' && <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" />}
                {opt.id === 'porcoes' && <Utensils className="w-3.5 h-3.5 shrink-0" />}
                {opt.id === 'bebidas' && <CupSoda className="w-3.5 h-3.5 shrink-0" />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-semibold text-[#6B4D3E]">
          Exibindo: <strong className="text-[#2D1C15]">{activeCategoryMeta.label}</strong>
        </span>
      </div>

      {/* Weekly Category Comparison Strip (7d atual vs 7d anterior) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {weeklyCategoryStats.map((stat) => {
          const isSelected = categoryFilter === stat.id;
          const isPositive = stat.deltaPct !== null && stat.deltaPct > 0;
          const isNegative = stat.deltaPct !== null && stat.deltaPct < 0;
          return (
            <button
              key={stat.id}
              type="button"
              onClick={() =>
                setCategoryFilter((prev) => (prev === stat.id ? 'todos' : stat.id))
              }
              className={`text-left rounded-lg p-3 border transition-colors min-h-[44px] ${
                isSelected
                  ? 'bg-[#EEF3EB] border-[#3E482A] ring-1 ring-[#3E482A]/25'
                  : 'bg-[#FBF7F0] border-[#2D1C15]/12 hover:bg-[#F3ECE0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#2D1C15]">
                  {stat.label} · 7d vs anterior
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 text-[10.5px] font-price font-bold px-1.5 py-0.5 rounded-[2px] ${
                    isPositive
                      ? 'bg-[#EEF3EB] text-[#3E482A]'
                      : isNegative
                        ? 'bg-red-50 text-red-700'
                        : 'bg-[#2D1C15]/8 text-[#6B4D3E]'
                  }`}
                >
                  {isPositive ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : isNegative ? (
                    <ArrowDownRight className="w-3 h-3" />
                  ) : (
                    <Minus className="w-3 h-3" />
                  )}
                  {stat.deltaPct === null
                    ? '0%'
                    : `${stat.deltaPct > 0 ? '+' : ''}${stat.deltaPct}%`}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <p className="font-price text-lg font-extrabold text-[#2D1C15]">
                  {stat.currentWeek}{' '}
                  <span className="text-[11px] font-semibold text-[#6B4D3E]">
                    {stat.unitLabel}
                  </span>
                </p>
                <span className="text-[10.5px] font-semibold text-[#3E482A]">
                  Pico {stat.peakHourLabel}
                </span>
              </div>
              <p className="text-[10px] text-[#6B4D3E] mt-0.5">
                Semana anterior: <strong className="font-price">{stat.previousWeek}</strong> {stat.unitLabel}
              </p>
            </button>
          );
        })}
      </div>

      {/* Compact Operational KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-lg p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-[#3E482A]" />
            <span>
              {activeCategoryMeta.label} ({rangeDays}d)
            </span>
          </p>
          <p className="font-price text-xl font-extrabold text-[#2D1C15] mt-1">
            {totalVolume}
          </p>
          <p className="text-[10.5px] text-[#6B4D3E]">
            Média {avgPerDay} {activeCategoryMeta.unitPlural}/dia
          </p>
        </div>

        <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-lg p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#9A6E00]" />
            <span>Horário de Pico</span>
          </p>
          <p className="font-price text-xl font-extrabold text-[#3E482A] mt-1">
            {peakHour
              ? `${peakHour.label}–${String(peakHour.hour + 1).padStart(2, '0')}h`
              : '11h–13h'}
          </p>
          <p className="text-[10.5px] text-[#6B4D3E]">
            {peakHour
              ? `${peakHour.volume} ${peakHour.volume === 1 ? activeCategoryMeta.unitSingular : activeCategoryMeta.unitPlural} na faixa`
              : 'Aguardando movimento'}
          </p>
        </div>

        <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-lg p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Dia Mais Forte
          </p>
          <p className="font-price text-xl font-extrabold text-[#2D1C15] mt-1">
            {busiestDay ? busiestDay.label : '—'}
          </p>
          <p className="text-[10.5px] text-[#6B4D3E]">
            {busiestDay
              ? `${busiestDay.volume} ${activeCategoryMeta.unitPlural} · ${formatBRL(busiestDay.faturamento)}`
              : 'Sem dados no período'}
          </p>
        </div>

        <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#3E482A] flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            <span>Pré-Preparo 11h30</span>
          </p>
          <p className="text-xs font-bold text-[#2D1C15] mt-1 leading-snug">
            {prepRecommendation}
          </p>
        </div>
      </div>

      {/* Charts Grid (Responsive Side-by-Side on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Chart 1: Volume Diário */}
        <div className="bg-[#FBF7F0] border border-[#2D1C15]/10 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Volume Diário · {activeCategoryMeta.label}
            </p>
            <span className="text-[10px] font-semibold text-[#6B4D3E]">
              Últimos {rangeDays} dias
            </span>
          </div>
          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={dailyData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="farofaDailyOrdersFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3E482A" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#3E482A" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,28,21,0.1)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#6B4D3E' }}
                  axisLine={{ stroke: 'rgba(45,28,21,0.15)' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#6B4D3E' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => {
                    const num = Number(value) || 0;
                    if (name === 'faturamento') return [formatBRL(num), 'Faturamento'];
                    return [
                      `${num} ${num === 1 ? activeCategoryMeta.unitSingular : activeCategoryMeta.unitPlural}`,
                      activeCategoryMeta.label,
                    ];
                  }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid rgba(45,28,21,0.18)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#2D1C15',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#3E482A"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#farofaDailyOrdersFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Horas de Maior Movimento por Categoria */}
        <div className="bg-[#FBF7F0] border border-[#2D1C15]/10 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Horas de Maior Movimento · {activeCategoryMeta.label}
            </p>
            <span className="text-[10px] font-semibold text-[#9A6E00]">
              Dourado = faixa de pico
            </span>
          </div>
          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={hourlyData}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(45,28,21,0.1)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#6B4D3E' }}
                  axisLine={{ stroke: 'rgba(45,28,21,0.15)' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#6B4D3E' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => {
                    const num = Number(value) || 0;
                    return [
                      `${num} ${num === 1 ? activeCategoryMeta.unitSingular : activeCategoryMeta.unitPlural}`,
                      `Pico (${activeCategoryMeta.label})`,
                    ];
                  }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid rgba(45,28,21,0.18)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#2D1C15',
                  }}
                />
                <Bar dataKey="volume" radius={[3, 3, 0, 0]}>
                  {hourlyData.map((entry) => (
                    <Cell
                      key={entry.label}
                      fill={entry.isPeak ? '#F0B41E' : '#3E482A'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ManagementVolumeDashboard;
