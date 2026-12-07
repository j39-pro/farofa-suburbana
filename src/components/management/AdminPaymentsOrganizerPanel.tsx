import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Edit3,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CompletedOrder,
  FinancialEntry,
  PaymentRecurrence,
  PaymentScheduleStatus,
} from '../../types/order';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import {
  deleteFinancialEntry,
  saveFinancialEntry,
  updateFinancialEntry,
} from '../../services/firestoreService';
import { SubsectionJumpBar } from './SubsectionJumpBar';

interface AdminPaymentsOrganizerPanelProps {
  financialEntries: FinancialEntry[];
  orders: CompletedOrder[];
  currentUser: User | null;
  isAdmin: boolean;
  onSyncNeeded: () => void;
}

type PaymentFilterStatus = 'todos' | 'abertos' | 'urgentes' | 'agendados' | 'pagos';
type PaymentMethodFilter = 'todos' | 'pix' | 'dinheiro' | 'cartao' | 'outro';
type OrderPaymentFilter = 'todos' | 'pix' | 'pix_pendente' | 'dinheiro' | 'cartao';

const PAYMENT_OUT_CATEGORIES = [
  'Insumos / Mercado',
  'Carnes & Proteínas',
  'Embalagens',
  'Gás / Energia / Água',
  'Aluguel / Fixo',
  'Diária Entregador',
  'Diária Cozinha / Caixa',
  'Impostos / MEI / Taxas',
  'Equipamentos / Manutenção',
  'Outros Pagamentos',
];

const PAYMENT_IN_CATEGORIES = [
  'Reforço de Caixa',
  'Venda Balcão Avulsa',
  'Encomenda / Evento',
  'Recebimento Agendado',
  'Outras Entradas',
];

const METHOD_LABELS: Record<FinancialEntry['paymentMethod'], string> = {
  pix: 'PIX',
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  outro: 'Outro',
};

const RECURRENCE_LABELS: Record<PaymentRecurrence, string> = {
  unico: 'Único',
  semanal: 'Semanal (+7d)',
  quinzenal: 'Quinzenal (+15d)',
  mensal: 'Mensal (+1 mês)',
};

function addDaysToDateKey(dateKey: string, days: number): string {
  const parts = dateKey.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return getTodayDateKey();
  }
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addOneMonthToDateKey(dateKey: string): string {
  const parts = dateKey.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return getTodayDateKey();
  }
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setMonth(dt.getMonth() + 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeNextRecurrenceDate(baseDateKey: string, recurrence: PaymentRecurrence): string {
  if (recurrence === 'semanal') return addDaysToDateKey(baseDateKey, 7);
  if (recurrence === 'quinzenal') return addDaysToDateKey(baseDateKey, 15);
  if (recurrence === 'mensal') return addOneMonthToDateKey(baseDateKey);
  return baseDateKey;
}

function formatDateBR(dateKey?: string): string {
  if (!dateKey || dateKey.length !== 10) return '—';
  const [y, m, d] = dateKey.split('-');
  return `${d}/${m}/${y}`;
}

function resolveStatus(entry: FinancialEntry): PaymentScheduleStatus {
  return entry.paymentStatus || 'pago';
}

export const AdminPaymentsOrganizerPanel: React.FC<AdminPaymentsOrganizerPanelProps> = ({
  financialEntries,
  orders,
  currentUser,
  isAdmin,
  onSyncNeeded,
}) => {
  const todayKey = getTodayDateKey();

  // Focus-first subview inside Payments: ONLY 1st topic open by default
  const [subView, setSubView] = useState<'agenda' | 'recebimentos' | ''>('agenda');

  // Filters for Agenda & Controle de Pagamentos
  const [statusFilter, setStatusFilter] = useState<PaymentFilterStatus>('todos');
  const [methodFilter, setMethodFilter] = useState<PaymentMethodFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  // Filters for Recebimentos de Pedidos
  const [orderPayFilter, setOrderPayFilter] = useState<OrderPaymentFilter>('todos');
  const [orderSearch, setOrderSearch] = useState('');

  // Collapsible Form state (clean by default)
  const [showForm, setShowForm] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryType, setEntryType] = useState<'saida' | 'entrada'>('saida');
  const [payeeName, setPayeeName] = useState('');
  const [category, setCategory] = useState(PAYMENT_OUT_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<FinancialEntry['paymentMethod']>('pix');
  const [paymentStatus, setPaymentStatus] = useState<PaymentScheduleStatus>('pendente');
  const [dueDate, setDueDate] = useState(todayKey);
  const [recurrence, setRecurrence] = useState<PaymentRecurrence>('unico');
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const resetForm = () => {
    setEditingEntryId(null);
    setEntryType('saida');
    setPayeeName('');
    setCategory(PAYMENT_OUT_CATEGORIES[0]);
    setDescription('');
    setAmountStr('');
    setPaymentMethod('pix');
    setPaymentStatus('pendente');
    setDueDate(todayKey);
    setRecurrence('unico');
    setNotes('');
  };

  const openEditForm = (entry: FinancialEntry) => {
    setEditingEntryId(entry.id);
    setEntryType(entry.type);
    setPayeeName(entry.payeeName || '');
    setCategory(entry.category || PAYMENT_OUT_CATEGORIES[0]);
    setDescription(entry.description);
    setAmountStr(entry.amount.toFixed(2).replace('.', ','));
    setPaymentMethod(entry.paymentMethod);
    setPaymentStatus(resolveStatus(entry));
    setDueDate(entry.dueDate || entry.dateKey || todayKey);
    setRecurrence(entry.recurrence || 'unico');
    setNotes(entry.notes || '');
    setShowForm(true);
    setFeedback(null);
  };

  // Panoramic Metrics across all financial entries & valid orders
  const panoramic = useMemo(() => {
    let openPayablesTotal = 0;
    let openPayablesCount = 0;
    let overdueOrTodayTotal = 0;
    let overdueOrTodayCount = 0;
    let scheduledTotal = 0;
    let scheduledCount = 0;
    let paidOutTotal = 0;
    let paidOutCount = 0;

    for (const entry of financialEntries) {
      const status = resolveStatus(entry);
      const effectiveDue = entry.dueDate || entry.dateKey;
      if (entry.type === 'saida') {
        if (status === 'pago') {
          paidOutTotal += entry.amount;
          paidOutCount += 1;
        } else {
          openPayablesTotal += entry.amount;
          openPayablesCount += 1;
          if (status === 'agendado') {
            scheduledTotal += entry.amount;
            scheduledCount += 1;
          }
          if (effectiveDue <= todayKey) {
            overdueOrTodayTotal += entry.amount;
            overdueOrTodayCount += 1;
          }
        }
      }
    }

    const validOrders = orders.filter(
      (o) => o.workflowStatus !== 'cancelado' && !o.isTestOrder
    );
    const byPay = { pix: 0, dinheiro: 0, cartao: 0 };
    const byPayCount = { pix: 0, dinheiro: 0, cartao: 0 };
    const bySource = { online: 0, whatsapp: 0, balcao: 0 };
    let pendingPixOrdersCount = 0;
    let pendingPixOrdersTotal = 0;

    for (const o of validOrders) {
      const method = o.paymentMethod || 'pix';
      if (method === 'pix') {
        byPay.pix += o.total;
        byPayCount.pix += 1;
        if (!o.pixPaid && !o.paymentConfirmed) {
          pendingPixOrdersCount += 1;
          pendingPixOrdersTotal += o.total;
        }
      } else if (method === 'dinheiro') {
        byPay.dinheiro += o.total;
        byPayCount.dinheiro += 1;
      } else {
        byPay.cartao += o.total;
        byPayCount.cartao += 1;
      }
      const src = o.source || 'online';
      if (src === 'whatsapp') bySource.whatsapp += 1;
      else if (src === 'balcao') bySource.balcao += 1;
      else bySource.online += 1;
    }

    return {
      openPayablesTotal,
      openPayablesCount,
      overdueOrTodayTotal,
      overdueOrTodayCount,
      scheduledTotal,
      scheduledCount,
      paidOutTotal,
      paidOutCount,
      validOrders,
      byPay,
      byPayCount,
      bySource,
      pendingPixOrdersCount,
      pendingPixOrdersTotal,
    };
  }, [financialEntries, orders, todayKey]);

  // Sorted and filtered payment ledger
  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return financialEntries
      .filter((entry) => {
        const status = resolveStatus(entry);
        const effectiveDue = entry.dueDate || entry.dateKey;
        if (statusFilter === 'abertos' && status === 'pago') return false;
        if (statusFilter === 'urgentes' && (status === 'pago' || effectiveDue > todayKey)) {
          return false;
        }
        if (statusFilter === 'agendados' && status !== 'agendado') return false;
        if (statusFilter === 'pagos' && status !== 'pago') return false;
        if (methodFilter !== 'todos' && entry.paymentMethod !== methodFilter) return false;
        if (q) {
          const hay = [
            entry.description,
            entry.payeeName || '',
            entry.category,
            entry.notes || '',
            entry.dueDate || entry.dateKey,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = (e: FinancialEntry): number => {
          const st = resolveStatus(e);
          const due = e.dueDate || e.dateKey;
          if (st !== 'pago' && due < todayKey) return 0; // Vencido
          if (st !== 'pago' && due === todayKey) return 1; // Vence hoje
          if (st === 'pendente') return 2;
          if (st === 'agendado') return 3;
          return 4; // Pago
        };
        const rA = rank(a);
        const rB = rank(b);
        if (rA !== rB) return rA - rB;
        const dA = a.dueDate || a.dateKey;
        const dB = b.dueDate || b.dateKey;
        return rA < 4 ? dA.localeCompare(dB) : dB.localeCompare(dA);
      });
  }, [financialEntries, methodFilter, searchQuery, statusFilter, todayKey]);

  // Filtered detailed orders for payment reconciliation
  const filteredOrdersForPay = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return panoramic.validOrders.filter((o) => {
      const m = o.paymentMethod || 'pix';
      if (orderPayFilter === 'pix' && m !== 'pix') return false;
      if (
        orderPayFilter === 'pix_pendente' &&
        !(m === 'pix' && !o.pixPaid && !o.paymentConfirmed)
      ) {
        return false;
      }
      if (orderPayFilter === 'dinheiro' && m !== 'dinheiro') return false;
      if (orderPayFilter === 'cartao' && m !== 'cartao') return false;
      if (q) {
        const hay = `${o.orderNumber} ${o.customerName} ${o.address?.neighborhood || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orderPayFilter, orderSearch, panoramic.validOrders]);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const parsed = Number(amountStr.replace(',', '.'));
    if (!description.trim() || Number.isNaN(parsed) || parsed <= 0) {
      setFeedback({ type: 'err', text: 'Informe a descrição e um valor maior que zero.' });
      return;
    }

    setSaving(true);
    try {
      const cleanDue = dueDate.trim().length === 10 ? dueDate.trim() : todayKey;
      const paidDate = paymentStatus === 'pago' ? todayKey : undefined;

      if (editingEntryId) {
        await updateFinancialEntry(editingEntryId, {
          type: entryType,
          category,
          description: description.trim(),
          amount: parsed,
          paymentMethod,
          dateKey: cleanDue,
          paymentStatus,
          dueDate: cleanDue,
          paidDateKey: paidDate || '',
          payeeName: payeeName.trim(),
          recurrence,
          notes: notes.trim(),
        });
        setFeedback({ type: 'ok', text: 'Pagamento atualizado com sucesso.' });
      } else {
        const id = `fin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const res = await saveFinancialEntry({
          id,
          type: entryType,
          category,
          description: description.trim(),
          amount: parsed,
          paymentMethod,
          dateKey: cleanDue,
          paymentStatus,
          dueDate: cleanDue,
          paidDateKey: paidDate,
          payeeName: payeeName.trim() || undefined,
          recurrence,
          notes: notes.trim() || undefined,
          createdByUid: currentUser?.uid || 'local-staff',
        });
        if (!res.synced) onSyncNeeded();
        setFeedback({
          type: 'ok',
          text: res.synced
            ? 'Pagamento organizado e salvo na nuvem.'
            : 'Salvo offline — será sincronizado assim que a conexão voltar.',
        });
      }
      resetForm();
      setShowForm(false);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar pagamento.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePaid = async (entry: FinancialEntry) => {
    if (!isAdmin) return;
    setBusyId(entry.id);
    setFeedback(null);
    try {
      const current = resolveStatus(entry);
      const nextStatus: PaymentScheduleStatus = current === 'pago' ? 'pendente' : 'pago';
      await updateFinancialEntry(entry.id, {
        paymentStatus: nextStatus,
        paidDateKey: nextStatus === 'pago' ? todayKey : '',
      });
      setFeedback({
        type: 'ok',
        text:
          nextStatus === 'pago'
            ? `"${entry.description}" marcado como PAGO.`
            : `"${entry.description}" reaberto como PENDENTE.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível atualizar o status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateNextInstallment = async (entry: FinancialEntry) => {
    if (!isAdmin || !entry.recurrence || entry.recurrence === 'unico') return;
    setBusyId(entry.id);
    setFeedback(null);
    try {
      const baseDate = entry.dueDate || entry.dateKey || todayKey;
      const nextDue = computeNextRecurrenceDate(baseDate, entry.recurrence);
      const id = `fin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const res = await saveFinancialEntry({
        id,
        type: entry.type,
        category: entry.category,
        description: entry.description,
        amount: entry.amount,
        paymentMethod: entry.paymentMethod,
        dateKey: nextDue,
        paymentStatus: 'agendado',
        dueDate: nextDue,
        payeeName: entry.payeeName,
        recurrence: entry.recurrence,
        notes: entry.notes,
        createdByUid: currentUser?.uid || 'local-staff',
      });
      if (!res.synced) onSyncNeeded();
      setFeedback({
        type: 'ok',
        text: `Próxima parcela de "${entry.description}" agendada para ${formatDateBR(nextDue)}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao agendar próxima parcela.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (entry: FinancialEntry) => {
    if (!isAdmin) return;
    setBusyId(entry.id);
    setFeedback(null);
    try {
      await deleteFinancialEntry(entry.id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: `"${entry.description}" removido do controle.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao excluir registro.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4 font-brand-sans">
      {/* Panoramic Payment KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between text-[#6B4D3E] text-[11px] font-bold uppercase tracking-wider">
            <span>Contas em Aberto</span>
            <CalendarClock className="w-4 h-4 text-[#3E482A]" />
          </div>
          <p className="font-price font-bold text-2xl text-[#2D1C15] mt-1">
            {formatBRL(panoramic.openPayablesTotal)}
          </p>
          <p className="text-[11px] text-[#6B4D3E]">
            {panoramic.openPayablesCount} conta(s) · {panoramic.scheduledCount} agendada(s)
          </p>
        </div>

        <div
          className={`rounded-xl p-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)] border ${
            panoramic.overdueOrTodayCount > 0
              ? 'bg-[#FEF2F2] border-red-300'
              : 'bg-[#FFFFFF] border-[#2D1C15]/14'
          }`}
        >
          <div
            className={`flex items-center justify-between text-[11px] font-bold uppercase tracking-wider ${
              panoramic.overdueOrTodayCount > 0 ? 'text-red-800' : 'text-[#6B4D3E]'
            }`}
          >
            <span>Vencidos / Hoje</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                panoramic.overdueOrTodayCount > 0 ? 'text-red-700' : 'text-[#3E482A]'
              }`}
            />
          </div>
          <p
            className={`font-price font-bold text-2xl mt-1 ${
              panoramic.overdueOrTodayCount > 0 ? 'text-red-800' : 'text-[#3E482A]'
            }`}
          >
            {formatBRL(panoramic.overdueOrTodayTotal)}
          </p>
          <p className="text-[11px] text-[#6B4D3E]">
            {panoramic.overdueOrTodayCount > 0
              ? `${panoramic.overdueOrTodayCount} pagamento(s) exigindo atenção`
              : 'Nenhuma conta atrasada hoje'}
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#3E482A]/25 rounded-xl p-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between text-[#3E482A] text-[11px] font-bold uppercase tracking-wider">
            <span>Saídas Quitadas</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="font-price font-bold text-2xl text-[#2D1C15] mt-1">
            {formatBRL(panoramic.paidOutTotal)}
          </p>
          <p className="text-[11px] text-[#6B4D3E]">
            {panoramic.paidOutCount} pagamento(s) já baixado(s)
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider">
            <span>Recebimentos (Pedidos)</span>
            <CreditCard className="w-4 h-4 text-[#3E482A]" />
          </div>
          <p className="font-price font-bold text-2xl text-[#3E482A] mt-1">
            {formatBRL(
              panoramic.byPay.pix + panoramic.byPay.dinheiro + panoramic.byPay.cartao
            )}
          </p>
          <p className="text-[11px] text-[#6B4D3E]">
            {panoramic.pendingPixOrdersCount > 0
              ? `${panoramic.pendingPixOrdersCount} PIX aguardando conferência`
              : `${panoramic.validOrders.length} pedido(s) no período`}
          </p>
        </div>
      </div>

      {/* Focused Sub-Switcher inside Payments (ONLY 1st topic open by default) */}
      <SubsectionJumpBar
        title="Pagamentos"
        activeId={subView}
        allowCollapseActive
        onSelect={(id) => setSubView(id as 'agenda' | 'recebimentos' | '')}
        items={[
          {
            id: 'agenda',
            label: 'Agenda & Controle de Pagamentos',
            count: panoramic.openPayablesCount,
            tone: panoramic.overdueOrTodayCount > 0 ? 'alert' : 'default',
          },
          {
            id: 'recebimentos',
            label: 'Recebimentos & Conferência (Pedidos)',
            count: panoramic.validOrders.length,
            badge:
              panoramic.pendingPixOrdersCount > 0
                ? `${panoramic.pendingPixOrdersCount} PIX pend.`
                : undefined,
            tone: panoramic.pendingPixOrdersCount > 0 ? 'alert' : 'default',
          },
        ]}
        rightActions={
          <button
            type="button"
            onClick={() => {
              setSubView('agenda');
              if (showForm && !editingEntryId) {
                setShowForm(false);
              } else {
                resetForm();
                setShowForm(true);
              }
            }}
            className="min-h-[44px] px-4 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm && !editingEntryId ? 'Fechar Cadastro' : 'Novo Pagamento'}</span>
          </button>
        }
      />

      {feedback && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="min-h-[44px] px-2.5 text-xs font-bold uppercase"
          >
            Fechar
          </button>
        </div>
      )}

      {/* SUBVIEW 1: AGENDA & CONTROLE DE PAGAMENTOS */}
      {subView === 'agenda' && (
        <div className="space-y-3.5">
          {/* Collapsible Create/Edit Form */}
          {showForm && (
            <form
              onSubmit={handleSubmitForm}
              className="bg-[#FFFFFF] border-2 border-[#3E482A]/35 rounded-xl p-4 sm:p-5 space-y-3.5 shadow-[0_6px_18px_rgba(45,28,21,0.06)]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2.5">
                <h3 className="font-brand-impact text-lg text-[#2D1C15] uppercase tracking-wide flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-[#3E482A]" />
                  <span>
                    {editingEntryId ? 'Editar Pagamento' : 'Organizar Novo Pagamento / Conta'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                  aria-label="Fechar formulário de pagamento"
                  className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('saida');
                    setCategory(PAYMENT_OUT_CATEGORIES[0]);
                  }}
                  className={`min-h-[44px] rounded-[3px] text-xs font-bold uppercase tracking-wider border transition-colors ${
                    entryType === 'saida'
                      ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                      : 'bg-[#F8F2EA] text-[#2D1C15] border-[#2D1C15]/15'
                  }`}
                >
                  Conta a Pagar / Saída
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('entrada');
                    setCategory(PAYMENT_IN_CATEGORIES[0]);
                  }}
                  className={`min-h-[44px] rounded-[3px] text-xs font-bold uppercase tracking-wider border transition-colors ${
                    entryType === 'entrada'
                      ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                      : 'bg-[#F8F2EA] text-[#2D1C15] border-[#2D1C15]/15'
                  }`}
                >
                  Recebimento / Entrada
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Fornecedor / Beneficiário
                  </label>
                  <input
                    type="text"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    placeholder="Ex: Açougue Central, Motoboy João, Aluguel..."
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Descrição *
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ex: Compra de peito de frango 15kg"
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Valor (R$) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    placeholder="0,00"
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15] font-price font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15]"
                  >
                    {(entryType === 'saida'
                      ? PAYMENT_OUT_CATEGORIES
                      : PAYMENT_IN_CATEGORIES
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Meio de Pagamento
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as FinancialEntry['paymentMethod'])
                    }
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15]"
                  >
                    <option value="pix">PIX</option>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="cartao">Cartão</option>
                    <option value="outro">Outro / Boleto</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Situação
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) =>
                      setPaymentStatus(e.target.value as PaymentScheduleStatus)
                    }
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15]"
                  >
                    <option value="pendente">Pendente (A Pagar)</option>
                    <option value="agendado">Agendado (Futuro)</option>
                    <option value="pago">Pago / Quitado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Data de Vencimento / Referência
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15] font-price"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Recorrência
                  </label>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as PaymentRecurrence)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15]"
                  >
                    {(Object.keys(RECURRENCE_LABELS) as PaymentRecurrence[]).map((rec) => (
                      <option key={rec} value={rec}>
                        {RECURRENCE_LABELS[rec]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#6B4D3E] mb-1">
                    Observação / Chave PIX (opcional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Chave PIX ou nº da nota"
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/18 text-sm text-[#2D1C15]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                  className="min-h-[44px] px-4 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/18 text-xs font-bold uppercase tracking-wider text-[#2D1C15]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-quiet-primary min-h-[44px] px-5 text-xs font-bold uppercase tracking-wider disabled:opacity-55"
                >
                  {saving
                    ? 'Salvando...'
                    : editingEntryId
                      ? 'Salvar Alterações'
                      : 'Salvar Pagamento'}
                </button>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#6B4D3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por fornecedor, descrição, categoria ou chave PIX..."
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/16 text-sm text-[#2D1C15]"
                />
              </div>

              <select
                aria-label="Filtrar por meio de pagamento"
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as PaymentMethodFilter)}
                className="min-h-[44px] px-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/16 text-xs font-bold text-[#2D1C15]"
              >
                <option value="todos">Todos os Meios</option>
                <option value="pix">Somente PIX</option>
                <option value="dinheiro">Somente Dinheiro</option>
                <option value="cartao">Somente Cartão</option>
                <option value="outro">Outro / Boleto</option>
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {(
                [
                  { id: 'todos', label: `Todos (${financialEntries.length})` },
                  { id: 'abertos', label: `Em Aberto (${panoramic.openPayablesCount})` },
                  {
                    id: 'urgentes',
                    label: `Vencidos / Hoje (${panoramic.overdueOrTodayCount})`,
                  },
                  { id: 'agendados', label: `Agendados (${panoramic.scheduledCount})` },
                  { id: 'pagos', label: 'Pagos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`w-full min-w-0 min-h-[44px] px-2.5 rounded-[3px] text-xs font-bold uppercase tracking-wider border flex items-center justify-center text-center transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                      : 'bg-[#F8F2EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DC]'
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Payment Cards List */}
          {filteredPayments.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-8 text-center space-y-2">
              <CalendarClock className="w-8 h-8 text-[#6B4D3E]/50 mx-auto" />
              <p className="text-sm font-bold text-[#2D1C15]">
                Nenhum pagamento encontrado neste filtro.
              </p>
              <p className="text-xs text-[#6B4D3E]">
                Use o botão <strong>Novo Pagamento</strong> acima para agendar fornecedores, gás, aluguel, diárias ou recebimentos.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredPayments.map((entry) => {
                const status = resolveStatus(entry);
                const effectiveDue = entry.dueDate || entry.dateKey;
                const isOverdue = status !== 'pago' && effectiveDue < todayKey;
                const isDueToday = status !== 'pago' && effectiveDue === todayKey;
                const isBusy = busyId === entry.id;

                let statusLabel = 'Pago';
                let statusTextClass = 'text-[#3E482A]';
                if (isOverdue) {
                  statusLabel = 'Vencido';
                  statusTextClass = 'text-red-700';
                } else if (isDueToday) {
                  statusLabel = 'Vence hoje';
                  statusTextClass = 'text-[#8A5A00]';
                } else if (status === 'pendente') {
                  statusLabel = 'Pendente';
                  statusTextClass = 'text-[#4F362B]';
                } else if (status === 'agendado') {
                  statusLabel = 'Agendado';
                  statusTextClass = 'text-[#3E482A]';
                }

                return (
                  <article
                    key={entry.id}
                    className={`rounded-xl border p-4 bg-[#FFFFFF] flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)] ${
                      isOverdue
                        ? 'border-red-300'
                        : isDueToday
                          ? 'border-[#F0B41E]'
                          : 'border-[#2D1C15]/14'
                    }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h4 className="text-sm sm:text-base font-bold text-[#2D1C15]">
                          {entry.description}
                        </h4>
                        {entry.payeeName && (
                          <span className="text-xs font-semibold text-[#3E482A]">
                            · {entry.payeeName}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#6B4D3E] leading-relaxed">
                        <strong className={`font-bold ${statusTextClass}`}>
                          {statusLabel}
                        </strong>
                        {' · '}
                        {entry.type === 'entrada' ? 'Entrada' : 'Saída'}
                        {' · '}
                        {METHOD_LABELS[entry.paymentMethod]}
                        {' · '}
                        {entry.category}
                        {entry.recurrence && entry.recurrence !== 'unico'
                          ? ` · ${RECURRENCE_LABELS[entry.recurrence]}`
                          : ''}
                        {' · '}
                        Vencimento:{' '}
                        <strong className="font-price text-[#2D1C15]">
                          {formatDateBR(effectiveDue)}
                        </strong>
                        {entry.paidDateKey && status === 'pago' && (
                          <>
                            {' · Quitado: '}
                            <strong className="font-price text-[#3E482A]">
                              {formatDateBR(entry.paidDateKey)}
                            </strong>
                          </>
                        )}
                      </p>

                      {entry.notes && (
                        <p className="text-xs text-[#4F362B]">Obs.: {entry.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 shrink-0 border-t lg:border-t-0 border-[#2D1C15]/10 pt-2.5 lg:pt-0">
                      <span
                        className={`font-price font-extrabold text-lg sm:text-xl mr-1 ${
                          entry.type === 'entrada' ? 'text-[#3E482A]' : 'text-[#2D1C15]'
                        }`}
                      >
                        {entry.type === 'saida' ? '-' : '+'}
                        {formatBRL(entry.amount)}
                      </span>

                      {isAdmin && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleTogglePaid(entry)}
                            className={`min-h-[44px] px-3.5 rounded-[3px] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors ${
                              status === 'pago'
                                ? 'bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15]'
                                : 'bg-[#3E482A] hover:brightness-110 text-[#FAF6EA]'
                            }`}
                          >
                            {status === 'pago' ? (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Reabrir</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Marcar Pago</span>
                              </>
                            )}
                          </button>

                          {entry.recurrence && entry.recurrence !== 'unico' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleCreateNextInstallment(entry)}
                              title="Agendar automaticamente a próxima parcela recorrente"
                              className="min-h-[44px] px-3 rounded-[3px] bg-[#FBF0CE] hover:bg-[#F5E3A8] border border-[#2D1C15]/20 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
                            >
                              <Repeat className="w-3.5 h-3.5" />
                              <span>+ Próxima</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditForm(entry)}
                            aria-label={`Editar ${entry.description}`}
                            className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/18 text-[#2D1C15] flex items-center justify-center"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {confirmDeleteId === entry.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-xs font-bold text-[#2D1C15]"
                              >
                                Não
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDelete(entry)}
                                className="min-h-[44px] px-3 rounded-[3px] bg-red-700 text-white text-xs font-bold"
                              >
                                Excluir
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(entry.id)}
                              aria-label={`Excluir ${entry.description}`}
                              className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#FFFFFF] hover:bg-red-50 border border-red-200 text-red-700 flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 2: RECEBIMENTOS & CONFERÊNCIA DETALHADA DOS PEDIDOS */}
      {subView === 'recebimentos' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-2.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
              <h3 className="font-brand-impact text-base text-[#2D1C15] tracking-wide uppercase">
                Faturamento por Forma de Pagamento
              </h3>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-[#F8F2EA] rounded-lg p-3 border border-[#2D1C15]/10">
                  <p className="text-[#6B4D3E] font-bold">
                    PIX ({panoramic.byPayCount.pix})
                  </p>
                  <p className="font-price text-[#3E482A] font-bold text-base mt-0.5">
                    {formatBRL(panoramic.byPay.pix)}
                  </p>
                </div>
                <div className="bg-[#F8F2EA] rounded-lg p-3 border border-[#2D1C15]/10">
                  <p className="text-[#6B4D3E] font-bold">
                    Dinheiro ({panoramic.byPayCount.dinheiro})
                  </p>
                  <p className="font-price text-[#2D1C15] font-bold text-base mt-0.5">
                    {formatBRL(panoramic.byPay.dinheiro)}
                  </p>
                </div>
                <div className="bg-[#F8F2EA] rounded-lg p-3 border border-[#2D1C15]/10">
                  <p className="text-[#6B4D3E] font-bold">
                    Cartão ({panoramic.byPayCount.cartao})
                  </p>
                  <p className="font-price text-[#2D1C15] font-bold text-base mt-0.5">
                    {formatBRL(panoramic.byPay.cartao)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-2.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
              <h3 className="font-brand-impact text-base text-[#2D1C15] tracking-wide uppercase">
                Volume por Canal de Atendimento
              </h3>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-[#F8F2EA] rounded-lg p-3 border border-[#2D1C15]/10">
                  <p className="text-[#6B4D3E] font-bold">Cardápio Online</p>
                  <p className="font-price text-[#2D1C15] font-bold text-lg mt-0.5">
                    {panoramic.bySource.online}
                  </p>
                </div>
                <div className="bg-[#F8F2EA] rounded-lg p-3 border border-[#2D1C15]/10">
                  <p className="text-[#6B4D3E] font-bold">WhatsApp</p>
                  <p className="font-price text-[#3E482A] font-bold text-lg mt-0.5">
                    {panoramic.bySource.whatsapp}
                  </p>
                </div>
                <div className="bg-[#F8F2EA] rounded-lg p-3 border border-[#2D1C15]/10">
                  <p className="text-[#6B4D3E] font-bold">Balcão</p>
                  <p className="font-price text-[#2D1C15] font-bold text-lg mt-0.5">
                    {panoramic.bySource.balcao}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Orders Payment Reconciliation List */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-brand-impact text-base text-[#2D1C15] uppercase tracking-wide">
                Conferência Detalhada por Pedido ({filteredOrdersForPay.length})
              </h3>
              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 text-[#6B4D3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Buscar nº comanda, cliente ou bairro..."
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/16 text-xs sm:text-sm text-[#2D1C15]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {(
                [
                  { id: 'todos', label: `Todos (${panoramic.validOrders.length})` },
                  { id: 'pix', label: `PIX (${panoramic.byPayCount.pix})` },
                  {
                    id: 'pix_pendente',
                    label: `PIX A Conferir (${panoramic.pendingPixOrdersCount})`,
                  },
                  { id: 'dinheiro', label: `Dinheiro (${panoramic.byPayCount.dinheiro})` },
                  { id: 'cartao', label: `Cartão (${panoramic.byPayCount.cartao})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOrderPayFilter(tab.id)}
                  className={`w-full min-w-0 min-h-[44px] px-2.5 rounded-[3px] text-xs font-bold uppercase tracking-wider border flex items-center justify-center text-center transition-colors ${
                    orderPayFilter === tab.id
                      ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                      : 'bg-[#F8F2EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DC]'
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                </button>
              ))}
            </div>

            {filteredOrdersForPay.length === 0 ? (
              <p className="text-xs text-[#6B4D3E] py-6 text-center">
                Nenhum pedido corresponde ao filtro selecionado neste período.
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredOrdersForPay.map((order) => {
                  const isPix = (order.paymentMethod || 'pix') === 'pix';
                  const pixOk = Boolean(order.pixPaid || order.paymentConfirmed);
                  return (
                    <div
                      key={order.id || order.orderNumber}
                      className="rounded-lg border border-[#2D1C15]/12 bg-[#FBF7F0] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#2D1C15]">
                            #{order.orderNumber}
                          </span>
                          <span className="font-bold text-[#2D1C15]">
                            {order.customerName}
                          </span>
                          <span className="px-2 py-0.5 rounded-[2px] bg-[#FFFFFF] border border-[#2D1C15]/14 text-[10px] font-bold uppercase text-[#2D1C15]">
                            {(order.paymentMethod || 'pix').toUpperCase()}
                          </span>
                          {isPix && (
                            <span
                              className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase ${
                                pixOk
                                  ? 'bg-[#EEF3EB] text-[#3E482A]'
                                  : 'bg-[#FBF0CE] text-[#2D1C15]'
                              }`}
                            >
                              {pixOk ? 'PIX Confirmado' : 'Aguardando Confirmação'}
                            </span>
                          )}
                          {order.paymentMethod === 'dinheiro' && order.needsChange && (
                            <span className="px-2 py-0.5 rounded-[2px] bg-[#FBF0CE] text-[#2D1C15] text-[10px] font-bold uppercase">
                              Troco p/ {order.changeFor}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6B4D3E]">
                          {order.serviceType === 'retirar'
                            ? 'Retirada no balcão'
                            : order.address?.neighborhood || 'Entrega'}{' '}
                          · {order.dateKey || todayKey}
                        </p>
                      </div>
                      <span className="font-price font-extrabold text-sm text-[#3E482A]">
                        {formatBRL(order.total)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
