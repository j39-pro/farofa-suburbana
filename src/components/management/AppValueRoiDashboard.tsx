import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Clock,
  FileText,
  Printer,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { CompletedOrder } from '../../types/order';
import { formatBRL } from '../../data/catalog';
import { OwnerProposalA4Document } from './OwnerProposalA4Document';
import { printOwnerProposalA4Pdf } from '../../utils/ownerProposalA4Exporter';

interface AppValueRoiDashboardProps {
  orders: CompletedOrder[];
}

interface VolumeScenarioPoint {
  label: string;
  ordersPerDay: number;
  ticketGain: number;
  commissionSaved: number;
  errorsAvoided: number;
  totalGain: number;
  hoursSaved: number;
  isCurrent: boolean;
}

interface YearlyProjectionPoint {
  month: string;
  ganhoAcumulado: number;
  horasAcumuladas: number;
  ganhoMensal: number;
}

const PRESET_SCENARIOS = [
  { label: 'Conservador', ordersPerDay: 25, avgTicket: 32, platformSharePct: 30 },
  { label: 'Ritmo Atual', ordersPerDay: 40, avgTicket: 36, platformSharePct: 35 },
  { label: 'Crescimento', ordersPerDay: 65, avgTicket: 40, platformSharePct: 45 },
  { label: 'Escala', ordersPerDay: 95, avgTicket: 42, platformSharePct: 50 },
] as const;

const PLATFORM_COMMISSION_RATE = 0.18;
const VISUAL_UPSELL_LIFT_RATE = 0.14;
const ERROR_LOSS_RATE_BEFORE = 0.032;
const MANUAL_MINUTES_PER_ORDER_BEFORE = 5.5;

function computeMonthlyMetrics(params: {
  ordersPerDay: number;
  avgTicket: number;
  operatingDays: number;
  platformSharePct: number;
  minutesSavedPerOrder: number;
}) {
  const monthlyOrders = params.ordersPerDay * params.operatingDays;
  const monthlyRevenue = monthlyOrders * params.avgTicket;

  // 1. Visual menu + 1-tap drinks/portions upsell (+14% on direct orders)
  const ticketGain = Math.round(monthlyRevenue * VISUAL_UPSELL_LIFT_RATE);

  // 2. Commission saved migrating orders from third-party platforms (18% avg) to 0% own app
  const migratedRevenue = monthlyRevenue * (params.platformSharePct / 100);
  const commissionSaved = Math.round(migratedRevenue * PLATFORM_COMMISSION_RATE);

  // 3. Silent losses avoided (forgotten items, wrong change, abandoned slow WhatsApp replies)
  const errorsAvoided = Math.round(monthlyRevenue * ERROR_LOSS_RATE_BEFORE);

  const totalMonthlyGain = ticketGain + commissionSaved + errorsAvoided;

  // Time saved in WhatsApp quoting, confirming addresses, calculating change & paper lists
  const monthlyHoursSaved = Number(
    ((monthlyOrders * params.minutesSavedPerOrder) / 60).toFixed(1)
  );
  const manualHoursBefore = Number(
    ((monthlyOrders * MANUAL_MINUTES_PER_ORDER_BEFORE) / 60).toFixed(1)
  );
  const digitalHoursAfter = Number(
    Math.max(4, manualHoursBefore - monthlyHoursSaved).toFixed(1)
  );

  // Equivalent 8-hour workdays returned per month
  const workdaysReturned = Number((monthlyHoursSaved / 8).toFixed(1));

  return {
    monthlyOrders,
    monthlyRevenue,
    ticketGain,
    commissionSaved,
    errorsAvoided,
    totalMonthlyGain,
    monthlyHoursSaved,
    manualHoursBefore,
    digitalHoursAfter,
    workdaysReturned,
    annualGain: totalMonthlyGain * 12,
    annualHoursSaved: Math.round(monthlyHoursSaved * 12),
  };
}

export const AppValueRoiDashboard: React.FC<AppValueRoiDashboardProps> = ({
  orders,
}) => {
  const [subView, setSubView] = useState<'dashboard' | 'documento'>('dashboard');

  const realStoreBaseline = useMemo(() => {
    const validOrders = orders.filter(
      (o) => !o.isTestOrder && o.workflowStatus !== 'cancelado'
    );
    if (validOrders.length < 3) {
      return {
        hasRealData: false,
        ordersPerDay: 40,
        avgTicket: 36,
      };
    }

    const uniqueDays = new Set(
      validOrders.map((o) => o.dateKey).filter(Boolean)
    );
    const daysCount = Math.max(1, uniqueDays.size);
    const avgDaily = Math.min(
      120,
      Math.max(15, Math.round(validOrders.length / daysCount))
    );
    const totalSum = validOrders.reduce(
      (acc, o) => acc + (Number(o.total) || 0),
      0
    );
    const avgTicket = Math.min(
      80,
      Math.max(20, Math.round(totalSum / validOrders.length))
    );

    return {
      hasRealData: true,
      ordersPerDay: avgDaily,
      avgTicket,
    };
  }, [orders]);

  const [ordersPerDay, setOrdersPerDay] = useState<number>(
    realStoreBaseline.ordersPerDay
  );
  const [avgTicket, setAvgTicket] = useState<number>(realStoreBaseline.avgTicket);
  const [operatingDays, setOperatingDays] = useState<number>(26);
  const [platformSharePct, setPlatformSharePct] = useState<number>(35);
  const [minutesSavedPerOrder, setMinutesSavedPerOrder] = useState<number>(4.5);

  const currentMetrics = useMemo(
    () =>
      computeMonthlyMetrics({
        ordersPerDay,
        avgTicket,
        operatingDays,
        platformSharePct,
        minutesSavedPerOrder,
      }),
    [
      ordersPerDay,
      avgTicket,
      operatingDays,
      platformSharePct,
      minutesSavedPerOrder,
    ]
  );

  const volumeComparisonData = useMemo<VolumeScenarioPoint[]>(() => {
    const baseTiers = [15, 30, 50, 75, 100];
    const hasNear = baseTiers.some((t) => Math.abs(t - ordersPerDay) <= 4);
    const tiers = hasNear
      ? baseTiers.map((t) => (Math.abs(t - ordersPerDay) <= 4 ? ordersPerDay : t))
      : [...baseTiers, ordersPerDay].sort((a, b) => a - b);

    return tiers.map((vol) => {
      const m = computeMonthlyMetrics({
        ordersPerDay: vol,
        avgTicket,
        operatingDays,
        platformSharePct,
        minutesSavedPerOrder,
      });
      return {
        label: `${vol}/dia`,
        ordersPerDay: vol,
        ticketGain: m.ticketGain,
        commissionSaved: m.commissionSaved,
        errorsAvoided: m.errorsAvoided,
        totalGain: m.totalMonthlyGain,
        hoursSaved: m.monthlyHoursSaved,
        isCurrent: vol === ordersPerDay,
      };
    });
  }, [
    ordersPerDay,
    avgTicket,
    operatingDays,
    platformSharePct,
    minutesSavedPerOrder,
  ]);

  const yearlyProjectionData = useMemo<YearlyProjectionPoint[]>(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const monthNum = idx + 1;
      // Gentle adoption ramp in months 1-2 (75%, 90%), full steady rhythm from month 3 onward
      const ramp = monthNum === 1 ? 0.75 : monthNum === 2 ? 0.9 : 1;
      const monthly = Math.round(currentMetrics.totalMonthlyGain * ramp);
      const prevSum = Array.from({ length: idx }, (__, prevIdx) => {
        const prevRamp = prevIdx === 0 ? 0.75 : prevIdx === 1 ? 0.9 : 1;
        return Math.round(currentMetrics.totalMonthlyGain * prevRamp);
      }).reduce((a, b) => a + b, 0);

      return {
        month: `Mês ${monthNum}`,
        ganhoMensal: monthly,
        ganhoAcumulado: prevSum + monthly,
        horasAcumuladas: Math.round(currentMetrics.monthlyHoursSaved * monthNum),
      };
    });
  }, [currentMetrics.totalMonthlyGain, currentMetrics.monthlyHoursSaved]);

  const timeComparisonData = useMemo(
    () => [
      {
        stage: 'WhatsApp manual (antes)',
        horas: currentMetrics.manualHoursBefore,
        fill: '#A38B7D',
      },
      {
        stage: 'Plataforma digital (hoje)',
        horas: currentMetrics.digitalHoursAfter,
        fill: '#3E482A',
      },
      {
        stage: 'Tempo devolvido ao dono',
        horas: currentMetrics.monthlyHoursSaved,
        fill: '#B8871B',
      },
    ],
    [
      currentMetrics.manualHoursBefore,
      currentMetrics.digitalHoursAfter,
      currentMetrics.monthlyHoursSaved,
    ]
  );

  const handleResetDefaults = () => {
    setOrdersPerDay(realStoreBaseline.ordersPerDay);
    setAvgTicket(realStoreBaseline.avgTicket);
    setOperatingDays(26);
    setPlatformSharePct(35);
    setMinutesSavedPerOrder(4.5);
  };

  return (
    <div className="font-calm-ui space-y-5 text-[#2D1C15]">
      {/* Top Calm Navigation Bar: Visual ROI Dashboard <-> 4-Page A4 Proposal */}
      <div className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-brand-logo text-lg sm:text-xl font-bold text-[#2D1C15] leading-snug">
              Apresentação, Frutos &amp; Engenharia Sazonal (A4)
            </h2>
            <p className="text-xs sm:text-sm text-[#5C473C] mt-0.5 leading-relaxed">
              Simule o retorno mensal por volume de pedidos e tempo devolvido, ou abra o caderno A4 de Apresentação, Boas-Vindas e Frutos e Importância.
            </p>
          </div>

          <button
            type="button"
            onClick={() => printOwnerProposalA4Pdf()}
            className="min-h-[44px] px-4 rounded-lg bg-[#3E482A] hover:bg-[#313A21] text-[#FAF6EA] text-xs sm:text-sm font-medium flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Imprimir / PDF A4</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setSubView('dashboard')}
            className={`min-h-[44px] px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
              subView === 'dashboard'
                ? 'bg-[#2D1C15] text-[#FAF6EA]'
                : 'bg-[#F5F2EA] text-[#2D1C15] hover:bg-[#EAE5DA] border border-[#E0D9CA]'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Painel Visual de Valor (Gráficos)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubView('documento')}
            className={`min-h-[44px] px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
              subView === 'documento'
                ? 'bg-[#2D1C15] text-[#FAF6EA]'
                : 'bg-[#F5F2EA] text-[#2D1C15] hover:bg-[#EAE5DA] border border-[#E0D9CA]'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Apresentação, Boas-Vindas &amp; Frutos (A4)</span>
          </button>
        </div>
      </div>

      {subView === 'documento' ? (
        <OwnerProposalA4Document />
      ) : (
        <div className="space-y-5">
          {/* Interactive Simulation Controls */}
          <section className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFEAE0]">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-[#2D1C15]">
                  Simulador de Cenário da Casa
                </h3>
                <p className="text-xs text-[#6B574B] mt-0.5">
                  Ajuste o ritmo de pedidos para visualizar o impacto real em faturamento e horas livres.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="min-h-[38px] px-3 rounded-lg border border-[#DDD5C5] bg-[#FAF6EA] hover:bg-[#F1EAD8] text-xs font-medium text-[#2D1C15] flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#3E482A]" />
                <span>
                  {realStoreBaseline.hasRealData
                    ? 'Usar média real da casa'
                    : 'Restaurar padrão'}
                </span>
              </button>
            </div>

            {/* Scenario Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESET_SCENARIOS.map((preset) => {
                const isSelected =
                  ordersPerDay === preset.ordersPerDay &&
                  avgTicket === preset.avgTicket;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setOrdersPerDay(preset.ordersPerDay);
                      setAvgTicket(preset.avgTicket);
                      setPlatformSharePct(preset.platformSharePct);
                    }}
                    className={`min-h-[42px] px-3 py-2 rounded-lg text-left border transition-colors ${
                      isSelected
                        ? 'border-[#3E482A] bg-[#FAF6EA] text-[#2D1C15]'
                        : 'border-[#E6E0D3] bg-[#FDFCF9] hover:bg-[#FAF6EA] text-[#4A382E]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{preset.label}</div>
                    <div className="text-[11px] text-[#6B574B] tabular-nums">
                      {preset.ordersPerDay} ped/dia · R$ {preset.avgTicket}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Sliders Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-[#4A382E] font-medium">Pedidos por dia</span>
                  <span className="font-semibold text-[#2D1C15] tabular-nums">
                    {ordersPerDay} pedidos
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={120}
                  step={5}
                  value={ordersPerDay}
                  onChange={(e) => setOrdersPerDay(Number(e.target.value))}
                  className="w-full accent-[#3E482A] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#7A695E] tabular-nums">
                  <span>10/dia</span>
                  <span>{currentMetrics.monthlyOrders} pedidos/mês</span>
                  <span>120/dia</span>
                </div>
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-[#4A382E] font-medium">Ticket médio</span>
                  <span className="font-semibold text-[#2D1C15] tabular-nums">
                    {formatBRL(avgTicket)}
                  </span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={80}
                  step={2}
                  value={avgTicket}
                  onChange={(e) => setAvgTicket(Number(e.target.value))}
                  className="w-full accent-[#3E482A] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#7A695E] tabular-nums">
                  <span>R$ 18</span>
                  <span>Receita base: {formatBRL(currentMetrics.monthlyRevenue)}</span>
                  <span>R$ 80</span>
                </div>
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-[#4A382E] font-medium">
                    Minutos salvos por pedido
                  </span>
                  <span className="font-semibold text-[#2D1C15] tabular-nums">
                    {minutesSavedPerOrder.toFixed(1).replace('.', ',')} min
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={8}
                  step={0.5}
                  value={minutesSavedPerOrder}
                  onChange={(e) => setMinutesSavedPerOrder(Number(e.target.value))}
                  className="w-full accent-[#3E482A] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#7A695E] tabular-nums">
                  <span>2 min</span>
                  <span>Atendimento + conferência</span>
                  <span>8 min</span>
                </div>
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-[#4A382E] font-medium">
                    Migração de apps (18% taxa → 0%)
                  </span>
                  <span className="font-semibold text-[#2D1C15] tabular-nums">
                    {platformSharePct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  value={platformSharePct}
                  onChange={(e) => setPlatformSharePct(Number(e.target.value))}
                  className="w-full accent-[#B8871B] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#7A695E] tabular-nums">
                  <span>0%</span>
                  <span>Pedidos no canal próprio</span>
                  <span>80%</span>
                </div>
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-[#4A382E] font-medium">Dias abertos no mês</span>
                  <span className="font-semibold text-[#2D1C15] tabular-nums">
                    {operatingDays} dias
                  </span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={30}
                  step={1}
                  value={operatingDays}
                  onChange={(e) => setOperatingDays(Number(e.target.value))}
                  className="w-full accent-[#3E482A] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#7A695E] tabular-nums">
                  <span>16 dias</span>
                  <span>Operação mensal</span>
                  <span>30 dias</span>
                </div>
              </label>
            </div>
          </section>

          {/* 4 Calm Editorial KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-xl border border-[#DFD7C8] bg-[#FFFFFF] p-4 space-y-1.5">
              <div className="text-xs font-medium text-[#5C473C]">
                <span className="text-[#3E482A] mr-1">↗</span>
                Ganho mensal potencial
              </div>
              <div className="font-brand-logo text-2xl font-black text-[#3E482A] tabular-nums">
                {formatBRL(currentMetrics.totalMonthlyGain)}
              </div>
              <p className="text-xs text-[#6B574B] leading-relaxed">
                Soma de ticket (+14%), comissões poupadas e erros evitados.
              </p>
            </div>

            <div className="rounded-xl border border-[#DFD7C8] bg-[#FFFFFF] p-4 space-y-1.5">
              <div className="text-xs font-medium text-[#5C473C]">
                <span className="text-[#B8871B] mr-1">◷</span>
                Tempo devolvido / mês
              </div>
              <div className="font-brand-logo text-2xl font-black text-[#2D1C15] tabular-nums">
                {currentMetrics.monthlyHoursSaved.toFixed(1).replace('.', ',')} h
              </div>
              <p className="text-xs text-[#6B574B] leading-relaxed">
                Equivale a{' '}
                <strong className="text-[#2D1C15] tabular-nums">
                  {currentMetrics.workdaysReturned.toFixed(1).replace('.', ',')} dias úteis
                </strong>{' '}
                livres do WhatsApp manual.
              </p>
            </div>

            <div className="rounded-xl border border-[#DFD7C8] bg-[#FFFFFF] p-4 space-y-1.5">
              <div className="text-xs font-medium text-[#5C473C]">
                <span className="text-[#3E482A] mr-1">✓</span>
                Comissões economizadas
              </div>
              <div className="font-brand-logo text-2xl font-black text-[#2D1C15] tabular-nums">
                {formatBRL(currentMetrics.commissionSaved)}
              </div>
              <p className="text-xs text-[#6B574B] leading-relaxed">
                Por mês com pedidos diretos a 0% de taxa no app próprio.
              </p>
            </div>

            <div className="rounded-xl border border-[#DFD3B4] bg-[#FAF6EA] p-4 space-y-1.5">
              <div className="text-xs font-medium text-[#5C473C]">
                <span className="text-[#B8871B] mr-1">✦</span>
                Projeção anual (12 meses)
              </div>
              <div className="font-brand-logo text-2xl font-black text-[#3E482A] tabular-nums">
                {formatBRL(currentMetrics.annualGain)}
              </div>
              <p className="text-xs text-[#4A382E] leading-relaxed">
                Com{' '}
                <strong className="text-[#2D1C15] tabular-nums">
                  {currentMetrics.annualHoursSaved} horas
                </strong>{' '}
                devolvidas à família, novas ideias, música e projetos pessoais.
              </p>
            </div>
          </div>

          {/* Chart 1: Stacked Potential Earnings by Daily Order Volume */}
          <section className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-[#2D1C15] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span>Ganho Mensal Potencial por Volume de Pedidos</span>
                </h3>
                <p className="text-xs text-[#6B574B] mt-0.5">
                  Composição do retorno mensal conforme o movimento diário cresce (ticket médio {formatBRL(avgTicket)}).
                </p>
              </div>
            </div>

            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={volumeComparisonData}
                  margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EDE8DC" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#5C473C', fontSize: 12 }}
                    axisLine={{ stroke: '#DDD5C5' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) =>
                      v >= 1000 ? `R$ ${(v / 1000).toFixed(0)}k` : `R$ ${v}`
                    }
                    tick={{ fill: '#6B574B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      formatBRL(Number(value) || 0),
                      String(name || ''),
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #DDD5C5',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#2D1C15',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  />
                  <Bar
                    dataKey="ticketGain"
                    name="Aumento de ticket (+14%)"
                    stackId="roi"
                    fill="#3E482A"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="commissionSaved"
                    name="Economia de comissão (0%)"
                    stackId="roi"
                    fill="#B8871B"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="errorsAvoided"
                    name="Erros e perdas evitados"
                    stackId="roi"
                    fill="#8C6B58"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Charts 2 & 3 Side by Side on Desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Chart 2: 12-Month Cumulative Gain */}
            <section className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-[#2D1C15]">
                  Valor Acumulado ao Longo de 12 Meses
                </h3>
                <p className="text-xs text-[#6B574B] mt-0.5">
                  Evolução progressiva com adaptação gradual nos dois primeiros meses.
                </p>
              </div>

              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={yearlyProjectionData}
                    margin={{ top: 10, right: 10, left: 2, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="farofaRoiArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3E482A" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#3E482A" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE8DC" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: '#5C473C', fontSize: 11 }}
                      axisLine={{ stroke: '#DDD5C5' }}
                      tickLine={false}
                      interval={1}
                    />
                    <YAxis
                      tickFormatter={(v) =>
                        v >= 1000 ? `R$ ${(v / 1000).toFixed(0)}k` : `R$ ${v}`
                      }
                      tick={{ fill: '#6B574B', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                    />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        name === 'Ganho acumulado'
                          ? formatBRL(Number(value) || 0)
                          : `${Number(value) || 0} h`,
                        String(name || ''),
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #DDD5C5',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#2D1C15',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="ganhoAcumulado"
                      name="Ganho acumulado"
                      stroke="#3E482A"
                      strokeWidth={2.4}
                      fill="url(#farofaRoiArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Chart 3: Monthly Time Comparison */}
            <section className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-[#2D1C15] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#B8871B] shrink-0" />
                  <span>Tempo Mensal: Manual × Plataforma (Horas)</span>
                </h3>
                <p className="text-xs text-[#6B574B] mt-0.5">
                  Comparativo de horas mensais no atendimento de pedidos e tempo devolvido ao dono.
                </p>
              </div>

              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={timeComparisonData}
                    layout="vertical"
                    margin={{ top: 10, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE8DC" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => `${v}h`}
                      tick={{ fill: '#6B574B', fontSize: 11 }}
                      axisLine={{ stroke: '#DDD5C5' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="stage"
                      width={148}
                      tick={{ fill: '#2D1C15', fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value: unknown) => [
                        `${Number(value).toFixed(1).replace('.', ',')} horas/mês`,
                        'Tempo',
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #DDD5C5',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#2D1C15',
                      }}
                    />
                    <Bar dataKey="horas" radius={[0, 6, 6, 0]} barSize={28}>
                      {timeComparisonData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Calm Bottom CTA to Open the Full 4-Page A4 Proposal */}
          <div className="rounded-xl border border-[#DFD3B4] bg-[#FAF6EA] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-[#2D1C15]">
                Pronto para apresentar ao diretor com calma e clareza?
              </div>
              <p className="text-xs sm:text-sm text-[#5C473C]">
                Abra a versão editorial A4 completa (5 páginas) com Apresentação e Boas Vindas, engenharia sazonal de lucro (%), frutos e caminhos de parceria.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubView('documento')}
              className="min-h-[44px] px-4 rounded-lg bg-[#2D1C15] hover:bg-[#3F2920] text-[#FAF6EA] text-sm font-medium flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Abrir Documento A4</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
