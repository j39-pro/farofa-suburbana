import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Banknote,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCopy,
  CreditCard,
  FileDown,
  Filter,
  Lock,
  MapPin,
  MessageCircle,
  NotebookPen,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Send,
  Ticket,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import type {
  CompletedOrder,
  StoreSettings,
  TeamNotice,
  TeamNoticeCategory,
} from '../../types/order';
import {
  createTeamNotice,
  deleteTeamNotice,
  toggleAckTeamNotice,
  togglePinTeamNotice,
  updateOrderWorkflow,
} from '../../services/firestoreService';
import {
  QUICK_ORDER_NOTICES,
  buildDirectCustomerWhatsappUrl,
  buildQuickNoticeWhatsappUrl,
  hasValidCustomerWhatsappPhone,
} from '../../utils/quickOrderNotices';
import { lockBodyScroll } from '../../utils/bodyScrollLock';
import { QUICK_NOTES_UPDATED_EVENT } from '../../utils/portableListExport';
import {
  PortableListExportModal,
  PortableListExportPayload,
} from './PortableListExportModal';
import { StandardMathCalculator } from './StandardMathCalculator';

const LEDGER_STORAGE_KEY = 'fs_cashier_split_ledger_v1';
const NOTES_STORAGE_KEY = 'fs_cashier_notepad_v1';

export type PaymentChannel = 'pix' | 'cash' | 'credit' | 'debit' | 'voucher';

export const PAYMENT_CHANNEL_LABELS: Record<PaymentChannel, string> = {
  pix: 'PIX',
  cash: 'Dinheiro',
  credit: 'Crédito',
  debit: 'Débito',
  voucher: 'Voucher',
};

const CARD_CHANNELS: PaymentChannel[] = ['credit', 'debit', 'voucher'];
const ALL_CHANNELS: PaymentChannel[] = ['pix', 'cash', 'credit', 'debit', 'voucher'];

export interface CashierSplitParticipant {
  id: string;
  name: string;
  channel: PaymentChannel;
  amount: number;
}

interface ParticipantDraft {
  id: string;
  name: string;
  channel: PaymentChannel;
  amountStr: string;
}

export interface CashierSplitEntry {
  id: string;
  dateKey: string;
  timeLabel: string;
  label: string;
  orderTotal: number;
  pix: number;
  cashReceived: number;
  cashChange: number;
  cashNet: number;
  credit: number;
  debit: number;
  voucher: number;
  participants?: CashierSplitParticipant[];
}

export type QuickNoteCategory = 'caixa' | 'compras' | 'cliente' | 'ideia';

export interface CashierQuickNote {
  id: string;
  category: QuickNoteCategory;
  text: string;
  done: boolean;
  updatedAtLabel: string;
}

const NOTE_CATEGORY_LABELS: Record<QuickNoteCategory, string> = {
  caixa: 'Caixa',
  compras: 'Compras',
  cliente: 'Cliente',
  ideia: 'Ideia',
};

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function parseMoneyInput(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;
  if (lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma && lastComma !== -1) {
    normalized = cleaned.replace(/,/g, '');
  } else {
    normalized = cleaned.replace(',', '.');
  }
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100) / 100;
}

function formatMoneyInput(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  return value.toFixed(2).replace('.', ',');
}

function getNowTimeLabel(): string {
  try {
    return new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

function createInitialParticipants(): ParticipantDraft[] {
  return [
    { id: 'p_1', name: 'Pessoa 1', channel: 'pix', amountStr: '' },
    { id: 'p_2', name: 'Pessoa 2', channel: 'cash', amountStr: '' },
  ];
}

function loadLedger(): CashierSplitEntry[] {
  try {
    const raw = localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadNotes(): CashierQuickNote[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export type CashierToolMode = 'ambos' | 'calculadora' | 'notas';
export type NotesScopeTab = 'pessoal' | 'equipe' | 'cliente';

export interface TeamNotesStaffContext {
  uid: string;
  name: string;
  isAdmin: boolean;
  canWrite: boolean;
}

export interface TeamNotesMemberOption {
  uid: string;
  name: string;
  role: 'admin' | 'funcionario';
  jobTitle?: string;
}

const TEAM_NOTICE_CATEGORY_LABELS: Record<TeamNoticeCategory, string> = {
  conferencia: 'Conferência',
  operacao: 'Operação',
  caixa: 'Caixa',
  entrega: 'Entrega',
  aviso: 'Aviso',
};

const TEAM_NOTICE_CATEGORIES: TeamNoticeCategory[] = [
  'conferencia',
  'operacao',
  'caixa',
  'entrega',
  'aviso',
];

function formatTeamNoticeTimestamp(createdAtMs?: number, dateKey?: string): string {
  const ts = typeof createdAtMs === 'number' && createdAtMs > 0 ? createdAtMs : Date.now();
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const today = getTodayDateKey();
  if (dateKey === today) {
    return `Hoje · ${hh}:${mm}`;
  }
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mo} · ${hh}:${mm}`;
}

interface CashierSplitCalculatorAndNotesPanelProps {
  compactTitle?: boolean;
  initialTool?: CashierToolMode;
  initialNotesTab?: NotesScopeTab;
  teamNotices?: TeamNotice[];
  teamStaff?: TeamNotesStaffContext;
  teamMembers?: TeamNotesMemberOption[];
  activeDeliveryOrders?: CompletedOrder[];
  activeCustomerOrders?: CompletedOrder[];
  storeSettings?: StoreSettings;
  isOnline?: boolean;
  teamChimeEnabled?: boolean;
  onToggleTeamChime?: () => void;
}

const CUSTOMER_ORDER_STATUS_LABELS: Record<string, string> = {
  saiu_entrega: 'Em rota',
  pronto: 'Pronto',
  em_preparo: 'Preparo',
  novo: 'Novo',
  entregue: 'Entregue hoje',
};

export const CashierSplitCalculatorAndNotesPanel: React.FC<
  CashierSplitCalculatorAndNotesPanelProps
> = ({
  compactTitle = false,
  initialTool = 'ambos',
  initialNotesTab = 'pessoal',
  teamNotices = [],
  teamStaff,
  teamMembers = [],
  activeDeliveryOrders = [],
  activeCustomerOrders = [],
  storeSettings,
  isOnline = true,
  teamChimeEnabled = true,
  onToggleTeamChime,
}) => {
  const todayKey = getTodayDateKey();
  const [activeTool, setActiveTool] = useState<CashierToolMode>(initialTool);
  const [notesScopeTab, setNotesScopeTab] = useState<NotesScopeTab>(
    teamStaff ? initialNotesTab : 'pessoal'
  );
  const [teamCategory, setTeamCategory] = useState<TeamNoticeCategory>('conferencia');
  const [teamText, setTeamText] = useState('');
  const [teamPinNew, setTeamPinNew] = useState(false);
  const [selectedRecipientUids, setSelectedRecipientUids] = useState<string[]>([]);
  const [teamFilter, setTeamFilter] = useState<'todos' | TeamNoticeCategory>('todos');
  const [teamUserFilter, setTeamUserFilter] = useState<string>('todos');
  const [showDeliveryNotifyDrawer, setShowDeliveryNotifyDrawer] = useState(false);
  const [notifyingOrderId, setNotifyingOrderId] = useState<string | null>(null);
  const [notifiedOrderMap, setNotifiedOrderMap] = useState<
    Record<string, { waUrl: string }>
  >({});
  const [teamSubmitting, setTeamSubmitting] = useState(false);
  const [teamBusyId, setTeamBusyId] = useState<string | null>(null);
  const [teamConfirmDeleteId, setTeamConfirmDeleteId] = useState<string | null>(null);
  const [teamFeedback, setTeamFeedback] = useState<string | null>(null);
  const [teamError, setTeamError] = useState<string | null>(null);

  // Customer WhatsApp + App quick message composer state
  const customerOrdersPool = useMemo<CompletedOrder[]>(() => {
    if (activeCustomerOrders.length > 0) return activeCustomerOrders;
    return activeDeliveryOrders;
  }, [activeCustomerOrders, activeDeliveryOrders]);

  const [selectedCustomerOrderId, setSelectedCustomerOrderId] = useState<string>(() => {
    const first = activeCustomerOrders[0] || activeDeliveryOrders[0];
    return first ? first.id || first.orderNumber : '__manual__';
  });
  const [customerManualName, setCustomerManualName] = useState('');
  const [customerManualPhone, setCustomerManualPhone] = useState('');
  const [customerMessageText, setCustomerMessageText] = useState('');
  const [alsoNotifyOrderApp, setAlsoNotifyOrderApp] = useState(true);
  const [customerAppSending, setCustomerAppSending] = useState(false);
  const [customerMsgFeedback, setCustomerMsgFeedback] = useState<string | null>(null);
  const [customerMsgError, setCustomerMsgError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTool(initialTool);
  }, [initialTool]);

  useEffect(() => {
    if (teamStaff) {
      setNotesScopeTab(initialNotesTab);
    } else {
      setNotesScopeTab('pessoal');
    }
  }, [initialNotesTab, teamStaff]);

  useEffect(() => {
    if (selectedCustomerOrderId === '__manual__') {
      if (customerOrdersPool.length > 0 && !customerManualPhone.trim()) {
        const first = customerOrdersPool[0];
        setSelectedCustomerOrderId(first.id || first.orderNumber);
      }
      return;
    }
    const stillExists = customerOrdersPool.some(
      (o) => (o.id || o.orderNumber) === selectedCustomerOrderId
    );
    if (!stillExists) {
      const first = customerOrdersPool[0];
      setSelectedCustomerOrderId(first ? first.id || first.orderNumber : '__manual__');
    }
  }, [customerOrdersPool, selectedCustomerOrderId, customerManualPhone]);

  const selectedCustomerOrder = useMemo<CompletedOrder | null>(() => {
    if (selectedCustomerOrderId === '__manual__') return null;
    return (
      customerOrdersPool.find(
        (o) => (o.id || o.orderNumber) === selectedCustomerOrderId
      ) || null
    );
  }, [customerOrdersPool, selectedCustomerOrderId]);

  const selectedOrderHasPhone = useMemo(
    () =>
      selectedCustomerOrder
        ? hasValidCustomerWhatsappPhone(selectedCustomerOrder.customerPhone)
        : false,
    [selectedCustomerOrder]
  );

  const customerWhatsappUrl = useMemo<string | null>(() => {
    if (!storeSettings) return null;
    const cleanText = customerMessageText.trim();
    if (!cleanText) return null;

    if (selectedCustomerOrder) {
      if (selectedOrderHasPhone) {
        return buildQuickNoticeWhatsappUrl(selectedCustomerOrder, cleanText, storeSettings, {
          senderName: teamStaff?.name,
        });
      }
      if (hasValidCustomerWhatsappPhone(customerManualPhone)) {
        return buildQuickNoticeWhatsappUrl(selectedCustomerOrder, cleanText, storeSettings, {
          phoneOverride: customerManualPhone,
          senderName: teamStaff?.name,
        });
      }
      return null;
    }

    return buildDirectCustomerWhatsappUrl({
      phone: customerManualPhone,
      customerName: customerManualName,
      message: cleanText,
      storeSettings,
      senderName: teamStaff?.name,
    });
  }, [
    storeSettings,
    customerMessageText,
    selectedCustomerOrder,
    selectedOrderHasPhone,
    customerManualPhone,
    customerManualName,
    teamStaff?.name,
  ]);

  const selectableTeamMembers = useMemo<TeamNotesMemberOption[]>(() => {
    const map = new Map<string, TeamNotesMemberOption>();
    for (const m of teamMembers) {
      if (m.uid && m.uid !== teamStaff?.uid && m.name.trim()) {
        map.set(m.uid, m);
      }
    }
    for (const n of teamNotices) {
      if (n.authorUid && n.authorUid !== teamStaff?.uid && !map.has(n.authorUid)) {
        map.set(n.authorUid, {
          uid: n.authorUid,
          name: n.authorName,
          role: n.authorRole,
        });
      }
      if (Array.isArray(n.targetUids) && Array.isArray(n.targetNames)) {
        n.targetUids.forEach((uid, idx) => {
          if (uid && uid !== teamStaff?.uid && !map.has(uid)) {
            map.set(uid, {
              uid,
              name: n.targetNames?.[idx] || 'Equipe',
              role: 'funcionario',
            });
          }
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR')
    );
  }, [teamMembers, teamNotices, teamStaff?.uid]);

  // Visible notices: public notices OR direct notices where user is author or recipient
  const visibleTeamNotices = useMemo(() => {
    const myUid = teamStaff?.uid || '';
    return teamNotices.filter((n) => {
      if (n.targetMode !== 'direct') return true;
      if (!myUid) return false;
      return (
        n.authorUid === myUid ||
        (Array.isArray(n.targetUids) && n.targetUids.includes(myUid))
      );
    });
  }, [teamNotices, teamStaff?.uid]);

  const filterablePeople = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of selectableTeamMembers) {
      map.set(m.uid, m.name);
    }
    for (const n of visibleTeamNotices) {
      if (n.authorUid && n.authorName) {
        map.set(n.authorUid, n.authorName);
      }
      if (Array.isArray(n.targetUids) && Array.isArray(n.targetNames)) {
        n.targetUids.forEach((uid, idx) => {
          if (uid && n.targetNames?.[idx]) {
            map.set(uid, n.targetNames[idx]);
          }
        });
      }
    }
    return Array.from(map.entries())
      .map(([uid, name]) => ({ uid, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [selectableTeamMembers, visibleTeamNotices]);

  const unreadTeamCount = useMemo(() => {
    if (!teamStaff?.uid) return 0;
    return visibleTeamNotices.filter(
      (n) =>
        n.authorUid !== teamStaff.uid &&
        !(Array.isArray(n.ackedByUids) && n.ackedByUids.includes(teamStaff.uid))
    ).length;
  }, [visibleTeamNotices, teamStaff?.uid]);

  const sortedFilteredTeamNotices = useMemo(() => {
    const myUid = teamStaff?.uid || '';
    const filtered = visibleTeamNotices.filter((n) => {
      if (teamFilter !== 'todos' && n.category !== teamFilter) return false;
      if (teamUserFilter === 'para_mim') {
        return (
          n.targetMode === 'direct' &&
          Boolean(myUid) &&
          Array.isArray(n.targetUids) &&
          n.targetUids.includes(myUid)
        );
      }
      if (teamUserFilter !== 'todos') {
        const isAuthor = n.authorUid === teamUserFilter;
        const isTarget =
          Array.isArray(n.targetUids) && n.targetUids.includes(teamUserFilter);
        return isAuthor || isTarget;
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });
  }, [visibleTeamNotices, teamFilter, teamUserFilter, teamStaff?.uid]);

  const toggleRecipientSelection = (uid: string) => {
    setSelectedRecipientUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid].slice(0, 20)
    );
  };

  const handleSendTeamNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamStaff) return;
    const clean = teamText.trim();
    if (!clean) return;
    setTeamError(null);
    setTeamFeedback(null);
    setTeamSubmitting(true);
    const chosenRecipients = selectableTeamMembers.filter((m) =>
      selectedRecipientUids.includes(m.uid)
    );
    const isDirect = chosenRecipients.length > 0;
    try {
      await createTeamNotice({
        category: teamCategory,
        text: clean,
        authorName: teamStaff.name,
        authorRole: teamStaff.isAdmin ? 'admin' : 'funcionario',
        pinned: teamStaff.isAdmin && teamPinNew && !isDirect,
        targetMode: isDirect ? 'direct' : 'all',
        targetUids: isDirect ? chosenRecipients.map((m) => m.uid) : [],
        targetNames: isDirect ? chosenRecipients.map((m) => m.name) : [],
      });
      setTeamText('');
      setTeamPinNew(false);
      setSelectedRecipientUids([]);
      setTeamFeedback(
        isOnline
          ? isDirect
            ? `Recado enviado para ${chosenRecipients.map((m) => m.name).join(', ')}.`
            : 'Recado enviado para toda a equipe.'
          : 'Salvo offline — será enviado assim que a internet voltar.'
      );
      window.setTimeout(() => setTeamFeedback(null), 3500);
    } catch (err) {
      setTeamError(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar o recado agora.'
      );
    } finally {
      setTeamSubmitting(false);
    }
  };

  const handleSendCustomCustomerAppNotice = async (
    order: CompletedOrder,
    rawText: string,
    viaWhatsapp = false
  ) => {
    const cleanText = rawText.trim().slice(0, 260);
    if (!order.id || !cleanText) return;
    setCustomerAppSending(true);
    setCustomerMsgError(null);
    try {
      await updateOrderWorkflow(order.id, {
        latestTeamNotice: cleanText,
        latestTeamNoticeAtMs: Date.now(),
      });
      setCustomerMsgFeedback(
        viaWhatsapp
          ? `WhatsApp aberto e aviso registrado no app para ${order.customerName} (${order.orderNumber}).`
          : `Aviso publicado na tela do pedido de ${order.customerName} (${order.orderNumber}).`
      );
      window.setTimeout(() => setCustomerMsgFeedback(null), 4000);
    } catch (err) {
      setCustomerMsgError(
        err instanceof Error
          ? err.message
          : 'Não foi possível registrar o aviso no app agora.'
      );
    } finally {
      setCustomerAppSending(false);
    }
  };

  const handleOpenCustomerComposeForOrder = (order: CompletedOrder) => {
    setSelectedCustomerOrderId(order.id || order.orderNumber);
    setNotesScopeTab('cliente');
  };

  const handleQuickNotifyCustomerArrived = async (order: CompletedOrder) => {
    if (!order.id || !storeSettings) return;
    const arrivalPreset =
      QUICK_ORDER_NOTICES.find((p) => p.id === 'no_portao') || QUICK_ORDER_NOTICES[0];
    setNotifyingOrderId(order.id);
    setTeamError(null);
    try {
      await updateOrderWorkflow(order.id, {
        latestTeamNotice: arrivalPreset.noticeText,
        latestTeamNoticeAtMs: Date.now(),
      });
      const waUrl = buildQuickNoticeWhatsappUrl(
        order,
        arrivalPreset.noticeText,
        storeSettings,
        { senderName: teamStaff?.name }
      );
      setNotifiedOrderMap((prev) => ({ ...prev, [order.id!]: { waUrl } }));
      setTeamFeedback(
        `Aviso de chegada enviado no app para ${order.customerName} (${order.orderNumber}).`
      );
      window.setTimeout(() => setTeamFeedback(null), 4000);
    } catch (err) {
      setTeamError(
        err instanceof Error
          ? err.message
          : 'Não foi possível avisar o cliente agora.'
      );
    } finally {
      setNotifyingOrderId(null);
    }
  };

  const handleToggleTeamAck = async (notice: TeamNotice) => {
    if (!teamStaff) return;
    setTeamError(null);
    setTeamBusyId(notice.id);
    try {
      await toggleAckTeamNotice(notice, teamStaff.uid, teamStaff.name);
    } catch (err) {
      setTeamError(
        err instanceof Error ? err.message : 'Não foi possível atualizar conferência.'
      );
    } finally {
      setTeamBusyId(null);
    }
  };

  const handleToggleTeamPin = async (notice: TeamNotice) => {
    if (!teamStaff?.isAdmin) return;
    setTeamError(null);
    setTeamBusyId(notice.id);
    try {
      await togglePinTeamNotice(notice);
    } catch (err) {
      setTeamError(
        err instanceof Error ? err.message : 'Não foi possível fixar/desafixar o recado.'
      );
    } finally {
      setTeamBusyId(null);
    }
  };

  const handleConfirmDeleteTeamNotice = async (noticeId: string) => {
    setTeamError(null);
    setTeamBusyId(noticeId);
    try {
      await deleteTeamNotice(noticeId);
      setTeamConfirmDeleteId(null);
    } catch (err) {
      setTeamError(
        err instanceof Error ? err.message : 'Não foi possível excluir o recado.'
      );
    } finally {
      setTeamBusyId(null);
    }
  };

  // Calculator main mode (ADM & Dev): Separar Pagamento vs Calculadora Comum (+ - × ÷ % xʸ √)
  const [calcType, setCalcType] = useState<'caixa' | 'comum'>('caixa');

  // Split Mode: Por Forma (click-to-open buttons) vs Por Pessoa ("inteira")
  const [splitMode, setSplitMode] = useState<'forma' | 'pessoa'>('forma');

  // Click-to-open payment channel visibility
  const [cardMenuOpen, setCardMenuOpen] = useState(false);
  const [openChannels, setOpenChannels] = useState<PaymentChannel[]>([]);

  // Calculator inputs
  const [entryLabel, setEntryLabel] = useState('');
  const [totalStr, setTotalStr] = useState('');
  const [channelValues, setChannelValues] = useState<Record<PaymentChannel, string>>({
    pix: '',
    cash: '',
    credit: '',
    debit: '',
    voucher: '',
  });
  const [participants, setParticipants] = useState<ParticipantDraft[]>(() =>
    createInitialParticipants()
  );

  // Ledger & On-demand Filters
  const [ledger, setLedger] = useState<CashierSplitEntry[]>(() => loadLedger());
  const [showLedgerPanel, setShowLedgerPanel] = useState(false);
  const [showLedgerFilters, setShowLedgerFilters] = useState(false);
  const [ledgerMethodFilter, setLedgerMethodFilter] = useState<'todos' | PaymentChannel>('todos');
  const [ledgerPersonFilter, setLedgerPersonFilter] = useState('');
  const [ledgerMinStr, setLedgerMinStr] = useState('');
  const [ledgerMaxStr, setLedgerMaxStr] = useState('');

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [exportPayload, setExportPayload] = useState<PortableListExportPayload | null>(null);

  // Notepad state
  const [notes, setNotes] = useState<CashierQuickNote[]>(() => loadNotes());
  const [noteText, setNoteText] = useState('');
  const [noteCategory, setNoteCategory] = useState<QuickNoteCategory>('caixa');
  const [noteFilter, setNoteFilter] = useState<'todos' | QuickNoteCategory>('todos');
  const [noteSearch, setNoteSearch] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(ledger.slice(0, 120)));
    } catch {
      // ignore storage quota errors
    }
  }, [ledger]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes.slice(0, 150)));
    } catch {
      // ignore storage quota errors
    }
  }, [notes]);

  useEffect(() => {
    const syncExternalNotes = () => {
      setNotes(loadNotes());
    };
    window.addEventListener(QUICK_NOTES_UPDATED_EVENT, syncExternalNotes);
    return () => window.removeEventListener(QUICK_NOTES_UPDATED_EVENT, syncExternalNotes);
  }, []);

  const parsedParticipants = useMemo<CashierSplitParticipant[]>(() => {
    return participants
      .map((p, index) => ({
        id: p.id,
        name: p.name.trim() || `Pessoa ${index + 1}`,
        channel: p.channel,
        amount: parseMoneyInput(p.amountStr),
      }))
      .filter((p) => p.amount > 0);
  }, [participants]);

  const groupedParticipantsSummary = useMemo(() => {
    const map = new Map<
      string,
      { displayName: string; total: number; channels: PaymentChannel[] }
    >();
    for (const p of parsedParticipants) {
      const key = normalizeText(p.name) || p.id;
      const existing = map.get(key);
      if (existing) {
        existing.total = Math.round((existing.total + p.amount) * 100) / 100;
        if (!existing.channels.includes(p.channel)) {
          existing.channels.push(p.channel);
        }
      } else {
        map.set(key, {
          displayName: p.name,
          total: p.amount,
          channels: [p.channel],
        });
      }
    }
    return Array.from(map.values());
  }, [parsedParticipants]);

  const calc = useMemo(() => {
    const orderTotal = parseMoneyInput(totalStr);

    let pix = 0;
    let cashReceived = 0;
    let credit = 0;
    let debit = 0;
    let voucher = 0;

    if (splitMode === 'pessoa') {
      for (const p of parsedParticipants) {
        if (p.channel === 'pix') pix += p.amount;
        if (p.channel === 'cash') cashReceived += p.amount;
        if (p.channel === 'credit') credit += p.amount;
        if (p.channel === 'debit') debit += p.amount;
        if (p.channel === 'voucher') voucher += p.amount;
      }
      pix = Math.round(pix * 100) / 100;
      cashReceived = Math.round(cashReceived * 100) / 100;
      credit = Math.round(credit * 100) / 100;
      debit = Math.round(debit * 100) / 100;
      voucher = Math.round(voucher * 100) / 100;
    } else {
      pix = parseMoneyInput(channelValues.pix);
      cashReceived = parseMoneyInput(channelValues.cash);
      credit = parseMoneyInput(channelValues.credit);
      debit = parseMoneyInput(channelValues.debit);
      voucher = parseMoneyInput(channelValues.voucher);
    }

    const nonCashPaid = Math.round((pix + credit + debit + voucher) * 100) / 100;
    const totalReceived = Math.round((nonCashPaid + cashReceived) * 100) / 100;
    const diff = Math.round((totalReceived - orderTotal) * 100) / 100;

    const remaining = orderTotal > 0 && diff < 0 ? Math.abs(diff) : 0;
    const rawChange = orderTotal > 0 && diff > 0 ? diff : 0;
    const cashChange = Math.min(cashReceived, rawChange);
    const nonCashExcess = Math.max(0, Math.round((rawChange - cashChange) * 100) / 100);
    const cashNet = Math.max(0, Math.round((cashReceived - cashChange) * 100) / 100);

    return {
      orderTotal,
      pix,
      cashReceived,
      credit,
      debit,
      voucher,
      nonCashPaid,
      totalReceived,
      remaining,
      cashChange,
      nonCashExcess,
      cashNet,
    };
  }, [splitMode, parsedParticipants, totalStr, channelValues]);

  const activeCardCount = useMemo(
    () =>
      CARD_CHANNELS.filter(
        (ch) => openChannels.includes(ch) || parseMoneyInput(channelValues[ch]) > 0
      ).length,
    [openChannels, channelValues]
  );

  const todayLedger = useMemo(
    () => ledger.filter((entry) => entry.dateKey === todayKey),
    [ledger, todayKey]
  );

  const todayPeopleNames = useMemo(() => {
    const seen = new Map<string, string>();
    for (const entry of todayLedger) {
      for (const p of entry.participants || []) {
        const norm = normalizeText(p.name);
        if (norm && !seen.has(norm)) {
          seen.set(norm, p.name.trim());
        }
      }
    }
    return Array.from(seen.values());
  }, [todayLedger]);

  const hasActiveLedgerFilters =
    ledgerMethodFilter !== 'todos' ||
    ledgerPersonFilter.trim().length > 0 ||
    ledgerMinStr.trim().length > 0 ||
    ledgerMaxStr.trim().length > 0;

  const filteredTodayLedger = useMemo(() => {
    const personQ = normalizeText(ledgerPersonFilter);
    const minVal = ledgerMinStr.trim() ? parseMoneyInput(ledgerMinStr) : null;
    const maxVal = ledgerMaxStr.trim() ? parseMoneyInput(ledgerMaxStr) : null;

    return todayLedger.filter((entry) => {
      if (ledgerMethodFilter !== 'todos') {
        const hasChannel =
          (ledgerMethodFilter === 'pix' && entry.pix > 0) ||
          (ledgerMethodFilter === 'cash' && (entry.cashNet > 0 || entry.cashReceived > 0)) ||
          (ledgerMethodFilter === 'credit' && entry.credit > 0) ||
          (ledgerMethodFilter === 'debit' && entry.debit > 0) ||
          (ledgerMethodFilter === 'voucher' && entry.voucher > 0);
        if (!hasChannel) return false;
      }

      if (minVal !== null && entry.orderTotal < minVal) return false;
      if (maxVal !== null && entry.orderTotal > maxVal) return false;

      if (personQ) {
        const labelMatches = normalizeText(entry.label).includes(personQ);
        const participantMatches = (entry.participants || []).some((p) =>
          normalizeText(p.name).includes(personQ)
        );
        if (!labelMatches && !participantMatches) return false;
      }

      return true;
    });
  }, [todayLedger, ledgerMethodFilter, ledgerPersonFilter, ledgerMinStr, ledgerMaxStr]);

  const filteredPersonContribution = useMemo(() => {
    const personQ = normalizeText(ledgerPersonFilter);
    if (!personQ) return null;
    let total = 0;
    let lines = 0;
    for (const entry of filteredTodayLedger) {
      for (const p of entry.participants || []) {
        if (normalizeText(p.name).includes(personQ)) {
          if (ledgerMethodFilter === 'todos' || p.channel === ledgerMethodFilter) {
            total += p.amount;
            lines += 1;
          }
        }
      }
    }
    if (lines === 0) return null;
    return { total: Math.round(total * 100) / 100, lines };
  }, [filteredTodayLedger, ledgerPersonFilter, ledgerMethodFilter]);

  const shiftTotals = useMemo(() => {
    return filteredTodayLedger.reduce(
      (acc, item) => {
        acc.count += 1;
        acc.orderTotal += item.orderTotal;
        acc.pix += item.pix;
        acc.cashReceived += item.cashReceived;
        acc.cashChange += item.cashChange;
        acc.cashNet += item.cashNet;
        acc.credit += item.credit;
        acc.debit += item.debit;
        acc.voucher += item.voucher;
        return acc;
      },
      {
        count: 0,
        orderTotal: 0,
        pix: 0,
        cashReceived: 0,
        cashChange: 0,
        cashNet: 0,
        credit: 0,
        debit: 0,
        voucher: 0,
      }
    );
  }, [filteredTodayLedger]);

  const filteredNotes = useMemo(() => {
    const q = normalizeText(noteSearch);
    return notes.filter((n) => {
      if (noteFilter !== 'todos' && n.category !== noteFilter) return false;
      if (q && !normalizeText(n.text).includes(q)) return false;
      return true;
    });
  }, [notes, noteFilter, noteSearch]);

  const triggerCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setStatusMessage('Não foi possível copiar automaticamente neste aparelho.');
    }
  };

  const toggleChannelBox = (channel: PaymentChannel) => {
    setOpenChannels((prev) => {
      if (prev.includes(channel)) {
        // Close & clear value
        setChannelValues((vals) => ({ ...vals, [channel]: '' }));
        return prev.filter((c) => c !== channel);
      }
      return [...prev, channel];
    });
  };

  const closeChannelBox = (channel: PaymentChannel) => {
    setOpenChannels((prev) => prev.filter((c) => c !== channel));
    setChannelValues((vals) => ({ ...vals, [channel]: '' }));
  };

  const handleSwitchSplitMode = (nextMode: 'forma' | 'pessoa') => {
    if (nextMode === splitMode) return;
    if (nextMode === 'pessoa') {
      const hasAnyParticipantAmount = participants.some(
        (p) => parseMoneyInput(p.amountStr) > 0
      );
      if (!hasAnyParticipantAmount) {
        const seeded: ParticipantDraft[] = [];
        ALL_CHANNELS.forEach((ch) => {
          if (parseMoneyInput(channelValues[ch]) > 0) {
            seeded.push({
              id: `p_${Date.now()}_${seeded.length + 1}`,
              name: `Pessoa ${seeded.length + 1}`,
              channel: ch,
              amountStr: channelValues[ch],
            });
          }
        });
        if (seeded.length > 0) {
          if (seeded.length === 1) {
            seeded.push({
              id: `p_${Date.now()}_2`,
              name: 'Pessoa 2',
              channel: 'pix',
              amountStr: '',
            });
          }
          setParticipants(seeded);
        }
      }
    }
    setSplitMode(nextMode);
  };

  const fillRemainingInto = (channel: PaymentChannel) => {
    const currentByChannel: Record<PaymentChannel, number> = {
      pix: calc.pix,
      cash: calc.cashReceived,
      credit: calc.credit,
      debit: calc.debit,
      voucher: calc.voucher,
    };
    const otherTotal = Math.round((calc.totalReceived - currentByChannel[channel]) * 100) / 100;
    const needed = Math.max(0, Math.round((calc.orderTotal - otherTotal) * 100) / 100);
    setChannelValues((prev) => ({ ...prev, [channel]: formatMoneyInput(needed) }));
  };

  const handleAddParticipant = () => {
    setParticipants((prev) => [
      ...prev,
      {
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: `Pessoa ${prev.length + 1}`,
        channel: 'pix',
        amountStr: '',
      },
    ]);
  };

  const handleUpdateParticipant = (
    id: string,
    patch: Partial<Omit<ParticipantDraft, 'id'>>
  ) => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleFillRemainingForParticipant = (id: string) => {
    const target = participants.find((p) => p.id === id);
    if (!target) return;
    const currentVal = parseMoneyInput(target.amountStr);
    const otherTotal = Math.round((calc.totalReceived - currentVal) * 100) / 100;
    const needed = Math.max(0, Math.round((calc.orderTotal - otherTotal) * 100) / 100);
    handleUpdateParticipant(id, { amountStr: formatMoneyInput(needed) });
  };

  const handleDivideEqually = () => {
    if (calc.orderTotal <= 0 || participants.length === 0) {
      setStatusMessage('Informe o Valor da Conta antes de dividir igualmente.');
      return;
    }
    const count = participants.length;
    const baseCents = Math.floor((calc.orderTotal * 100) / count);
    const totalCents = Math.round(calc.orderTotal * 100);
    const remainderCents = totalCents - baseCents * count;

    setParticipants((prev) =>
      prev.map((p, idx) => {
        const cents = idx === prev.length - 1 ? baseCents + remainderCents : baseCents;
        return { ...p, amountStr: formatMoneyInput(cents / 100) };
      })
    );
    setStatusMessage(null);
  };

  const clearCalculator = () => {
    setEntryLabel('');
    setTotalStr('');
    setChannelValues({ pix: '', cash: '', credit: '', debit: '', voucher: '' });
    setOpenChannels([]);
    setCardMenuOpen(false);
    setParticipants(createInitialParticipants());
    setStatusMessage(null);
  };

  const clearLedgerFilters = () => {
    setLedgerMethodFilter('todos');
    setLedgerPersonFilter('');
    setLedgerMinStr('');
    setLedgerMaxStr('');
  };

  const buildCurrentSplitSummary = () => {
    const lines: string[] = [];
    lines.push(
      `Conferência de Pagamento${entryLabel.trim() ? ` — ${entryLabel.trim()}` : ''}`
    );
    lines.push(`Total da conta: ${formatBRL(calc.orderTotal)}`);

    if (splitMode === 'pessoa' && parsedParticipants.length > 0) {
      lines.push('Divisão por pessoa:');
      for (const p of parsedParticipants) {
        lines.push(`• ${p.name} (${PAYMENT_CHANNEL_LABELS[p.channel]}): ${formatBRL(p.amount)}`);
      }
      lines.push('Resumo por forma:');
    }

    if (calc.pix > 0) lines.push(`• PIX: ${formatBRL(calc.pix)}`);
    if (calc.cashReceived > 0) {
      lines.push(
        `• Dinheiro recebido: ${formatBRL(calc.cashReceived)}${
          calc.cashChange > 0
            ? ` (Troco: ${formatBRL(calc.cashChange)} · Líquido: ${formatBRL(calc.cashNet)})`
            : ''
        }`
      );
    }
    if (calc.credit > 0) lines.push(`• Cartão Crédito: ${formatBRL(calc.credit)}`);
    if (calc.debit > 0) lines.push(`• Cartão Débito: ${formatBRL(calc.debit)}`);
    if (calc.voucher > 0) lines.push(`• Voucher (VR/VA): ${formatBRL(calc.voucher)}`);
    if (calc.remaining > 0) lines.push(`Falta receber: ${formatBRL(calc.remaining)}`);
    if (calc.cashChange > 0) lines.push(`Troco a devolver: ${formatBRL(calc.cashChange)}`);
    return lines.join('\n');
  };

  const handleOpenCurrentCalcExport = () => {
    const effectiveTotal = calc.orderTotal > 0 ? calc.orderTotal : calc.totalReceived;
    if (effectiveTotal <= 0 && calc.totalReceived <= 0) return;

    const dateBr = todayKey.split('-').reverse().join('/');
    const heading = entryLabel.trim()
      ? `Conta — ${entryLabel.trim()}`
      : `Resultado da Calculadora (${dateBr})`;

    const waLines: string[] = [
      `*${heading}*`,
      `Total da conta: *${formatBRL(effectiveTotal)}*`,
      `Total recebido: *${formatBRL(calc.totalReceived)}*`,
    ];

    if (splitMode === 'pessoa' && parsedParticipants.length > 0) {
      waLines.push('', '*Divisão por pessoa:*');
      for (const p of parsedParticipants) {
        waLines.push(`• ${p.name} (${PAYMENT_CHANNEL_LABELS[p.channel]}): ${formatBRL(p.amount)}`);
      }
      if (groupedParticipantsSummary.length > 0) {
        waLines.push('', '*Total por pessoa:*');
        for (const g of groupedParticipantsSummary) {
          waLines.push(
            `• ${g.displayName}: *${formatBRL(g.total)}* (${g.channels.map((c) => PAYMENT_CHANNEL_LABELS[c]).join(' + ')})`
          );
        }
      }
    }

    waLines.push('', '*Formas de pagamento:*');
    if (calc.pix > 0) waLines.push(`• PIX: ${formatBRL(calc.pix)}`);
    if (calc.cashReceived > 0) {
      waLines.push(
        `• Dinheiro recebido: ${formatBRL(calc.cashReceived)}${
          calc.cashChange > 0
            ? ` · Troco: *${formatBRL(calc.cashChange)}* · Líquido: ${formatBRL(calc.cashNet)}`
            : ''
        }`
      );
    }
    if (calc.credit > 0) waLines.push(`• Cartão Crédito: ${formatBRL(calc.credit)}`);
    if (calc.debit > 0) waLines.push(`• Cartão Débito: ${formatBRL(calc.debit)}`);
    if (calc.voucher > 0) waLines.push(`• Voucher (VR/VA): ${formatBRL(calc.voucher)}`);

    waLines.push('');
    if (calc.remaining > 0) {
      waLines.push(`*Falta pagar: ${formatBRL(calc.remaining)}*`);
    } else if (calc.orderTotal > 0) {
      waLines.push('*Situação: Quitado*');
    }
    if (calc.cashChange > 0) {
      waLines.push(`*Troco a devolver: ${formatBRL(calc.cashChange)}*`);
    }

    const plainLines = waLines.map((line) => line.replace(/\*/g, ''));

    const csvHeaders = ['Item / Pessoa', 'Forma', 'Valor (R$)'];
    const csvRows: string[][] = [];
    if (splitMode === 'pessoa' && parsedParticipants.length > 0) {
      for (const p of parsedParticipants) {
        csvRows.push([
          p.name,
          PAYMENT_CHANNEL_LABELS[p.channel],
          p.amount.toFixed(2).replace('.', ','),
        ]);
      }
    } else {
      if (calc.pix > 0) csvRows.push(['Pagamento', 'PIX', calc.pix.toFixed(2).replace('.', ',')]);
      if (calc.cashReceived > 0) {
        csvRows.push([
          'Pagamento',
          'Dinheiro recebido',
          calc.cashReceived.toFixed(2).replace('.', ','),
        ]);
      }
      if (calc.cashChange > 0) {
        csvRows.push(['Troco', 'Dinheiro', calc.cashChange.toFixed(2).replace('.', ',')]);
      }
      if (calc.credit > 0) {
        csvRows.push(['Pagamento', 'Crédito', calc.credit.toFixed(2).replace('.', ',')]);
      }
      if (calc.debit > 0) {
        csvRows.push(['Pagamento', 'Débito', calc.debit.toFixed(2).replace('.', ',')]);
      }
      if (calc.voucher > 0) {
        csvRows.push(['Pagamento', 'Voucher', calc.voucher.toFixed(2).replace('.', ',')]);
      }
    }
    csvRows.push(['TOTAL DA CONTA', '', effectiveTotal.toFixed(2).replace('.', ',')]);

    setExportPayload({
      defaultTitle: heading,
      subtitle: `Total ${formatBRL(effectiveTotal)} · Recebido ${formatBRL(calc.totalReceived)}${
        calc.cashChange > 0 ? ` · Troco ${formatBRL(calc.cashChange)}` : ''
      }`,
      source: 'caixa',
      whatsAppText: waLines.join('\n'),
      plainText: plainLines.join('\n'),
      csvHeaders,
      csvRows,
      quickNotesItems: [
        {
          category: 'caixa',
          text: plainLines.filter(Boolean).join(' | '),
        },
      ],
    });
  };

  const handleOpenSingleEntryExport = (item: CashierSplitEntry) => {
    const dateBr = item.dateKey.split('-').reverse().join('/');
    const waLines: string[] = [
      `*${item.label}* (${dateBr} · ${item.timeLabel})`,
      `Total: *${formatBRL(item.orderTotal)}*`,
      '',
    ];
    if (item.participants && item.participants.length > 0) {
      waLines.push('*Divisão por pessoa:*');
      for (const p of item.participants) {
        waLines.push(`• ${p.name} (${PAYMENT_CHANNEL_LABELS[p.channel]}): ${formatBRL(p.amount)}`);
      }
      waLines.push('');
    }
    waLines.push('*Pagamentos:*');
    if (item.pix > 0) waLines.push(`• PIX: ${formatBRL(item.pix)}`);
    if (item.cashReceived > 0 || item.cashNet > 0) {
      waLines.push(
        `• Dinheiro líquido: ${formatBRL(item.cashNet)}${
          item.cashChange > 0
            ? ` (recebido ${formatBRL(item.cashReceived)} · troco ${formatBRL(item.cashChange)})`
            : ''
        }`
      );
    }
    if (item.credit > 0) waLines.push(`• Crédito: ${formatBRL(item.credit)}`);
    if (item.debit > 0) waLines.push(`• Débito: ${formatBRL(item.debit)}`);
    if (item.voucher > 0) waLines.push(`• Voucher: ${formatBRL(item.voucher)}`);

    const plainLines = waLines.map((line) => line.replace(/\*/g, ''));
    setExportPayload({
      defaultTitle: `${item.label} — ${dateBr}`,
      subtitle: `${item.timeLabel} · Total ${formatBRL(item.orderTotal)}`,
      source: 'caixa',
      whatsAppText: waLines.join('\n'),
      plainText: plainLines.join('\n'),
      quickNotesItems: [
        {
          category: 'caixa',
          text: plainLines.filter(Boolean).join(' | '),
        },
      ],
    });
  };

  const handleRegisterEntry = () => {
    const effectiveTotal = calc.orderTotal > 0 ? calc.orderTotal : calc.totalReceived;
    if (effectiveTotal <= 0 || calc.totalReceived <= 0) {
      setStatusMessage('Informe o valor da conta e ao menos um pagamento.');
      return;
    }
    const entryParticipants =
      splitMode === 'pessoa' && parsedParticipants.length > 0
        ? parsedParticipants
        : undefined;

    const defaultLabel =
      entryParticipants && entryParticipants.length > 0
        ? `Inteira (${groupedParticipantsSummary.map((g) => g.displayName).join(', ')})`
        : `Atendimento #${todayLedger.length + 1}`;

    const newEntry: CashierSplitEntry = {
      id: `cx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dateKey: todayKey,
      timeLabel: getNowTimeLabel(),
      label: entryLabel.trim() || defaultLabel,
      orderTotal: effectiveTotal,
      pix: calc.pix,
      cashReceived: calc.cashReceived,
      cashChange: calc.cashChange,
      cashNet: calc.cashNet,
      credit: calc.credit,
      debit: calc.debit,
      voucher: calc.voucher,
      participants: entryParticipants,
    };
    setLedger((prev) => [newEntry, ...prev]);
    clearCalculator();
    setShowLedgerPanel(true);
    setStatusMessage('Registrado no fechamento de hoje.');
  };

  const handleCopyShiftSummary = () => {
    const filterNotes: string[] = [];
    if (ledgerMethodFilter !== 'todos') {
      filterNotes.push(`Forma: ${PAYMENT_CHANNEL_LABELS[ledgerMethodFilter]}`);
    }
    if (ledgerPersonFilter.trim()) {
      filterNotes.push(`Pessoa: ${ledgerPersonFilter.trim()}`);
    }
    if (ledgerMinStr.trim() || ledgerMaxStr.trim()) {
      filterNotes.push(
        `Valor: ${ledgerMinStr.trim() ? `mín R$ ${ledgerMinStr.trim()}` : ''}${
          ledgerMinStr.trim() && ledgerMaxStr.trim() ? ' até ' : ''
        }${ledgerMaxStr.trim() ? `máx R$ ${ledgerMaxStr.trim()}` : ''}`
      );
    }

    const lines = [
      `Fechamento de Caixa (${todayKey})${
        filterNotes.length > 0 ? ` — ${filterNotes.join(' · ')}` : ''
      }`,
      `Atendimentos: ${shiftTotals.count}`,
      `• PIX: ${formatBRL(shiftTotals.pix)}`,
      `• Dinheiro líquido: ${formatBRL(shiftTotals.cashNet)} (recebido ${formatBRL(shiftTotals.cashReceived)} · troco ${formatBRL(shiftTotals.cashChange)})`,
      `• Crédito: ${formatBRL(shiftTotals.credit)}`,
      `• Débito: ${formatBRL(shiftTotals.debit)}`,
      `• Voucher: ${formatBRL(shiftTotals.voucher)}`,
      `Total: ${formatBRL(shiftTotals.orderTotal)}`,
    ];
    if (filteredPersonContribution) {
      lines.push(
        `Total pago por "${ledgerPersonFilter.trim()}": ${formatBRL(filteredPersonContribution.total)}`
      );
    }
    void triggerCopy('shift-summary', lines.join('\n'));
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = noteText.trim();
    if (!cleaned) return;
    const item: CashierQuickNote = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: noteCategory,
      text: cleaned,
      done: false,
      updatedAtLabel: `${todayKey.split('-').reverse().join('/')} ${getNowTimeLabel()}`,
    };
    setNotes((prev) => [item, ...prev]);
    setNoteText('');
  };

  const handleToggleNote = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, done: !n.done } : n))
    );
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleOpenShiftExport = () => {
    if (filteredTodayLedger.length === 0) return;
    const dateBr = todayKey.split('-').reverse().join('/');
    const filterNotes: string[] = [];
    if (ledgerMethodFilter !== 'todos') {
      filterNotes.push(`Forma: ${PAYMENT_CHANNEL_LABELS[ledgerMethodFilter]}`);
    }
    if (ledgerPersonFilter.trim()) {
      filterNotes.push(`Pessoa: ${ledgerPersonFilter.trim()}`);
    }
    if (ledgerMinStr.trim() || ledgerMaxStr.trim()) {
      filterNotes.push(
        `Valor: ${ledgerMinStr.trim() ? `mín R$ ${ledgerMinStr.trim()}` : ''}${
          ledgerMinStr.trim() && ledgerMaxStr.trim() ? ' até ' : ''
        }${ledgerMaxStr.trim() ? `máx R$ ${ledgerMaxStr.trim()}` : ''}`
      );
    }

    const filterSuffix = filterNotes.length > 0 ? ` — ${filterNotes.join(' · ')}` : '';
    const waLines: string[] = [
      `*Fechamento de Caixa (${dateBr})*${filterSuffix}`,
      `Atendimentos: *${shiftTotals.count}* · Total: *${formatBRL(shiftTotals.orderTotal)}*`,
      '',
      `• PIX: ${formatBRL(shiftTotals.pix)}`,
      `• Dinheiro líquido: ${formatBRL(shiftTotals.cashNet)} (recebido ${formatBRL(shiftTotals.cashReceived)} · troco ${formatBRL(shiftTotals.cashChange)})`,
      `• Crédito: ${formatBRL(shiftTotals.credit)}`,
      `• Débito: ${formatBRL(shiftTotals.debit)}`,
      `• Voucher: ${formatBRL(shiftTotals.voucher)}`,
    ];
    if (filteredPersonContribution) {
      waLines.push(
        `• Total pago por "${ledgerPersonFilter.trim()}": *${formatBRL(filteredPersonContribution.total)}*`
      );
    }
    waLines.push('', '*Lançamentos:*');
    for (const item of filteredTodayLedger) {
      const parts: string[] = [];
      if (item.pix > 0) parts.push(`PIX ${formatBRL(item.pix)}`);
      if (item.cashNet > 0 || item.cashReceived > 0) {
        parts.push(
          `Dinheiro ${formatBRL(item.cashNet)}${
            item.cashChange > 0 ? ` (troco ${formatBRL(item.cashChange)})` : ''
          }`
        );
      }
      if (item.credit > 0) parts.push(`Crédito ${formatBRL(item.credit)}`);
      if (item.debit > 0) parts.push(`Débito ${formatBRL(item.debit)}`);
      if (item.voucher > 0) parts.push(`Voucher ${formatBRL(item.voucher)}`);
      const peopleStr =
        item.participants && item.participants.length > 0
          ? ` | ${item.participants
              .map((p) => `${p.name}: ${PAYMENT_CHANNEL_LABELS[p.channel]} ${formatBRL(p.amount)}`)
              .join(', ')}`
          : '';
      waLines.push(
        `- ${item.timeLabel} · ${item.label} (${formatBRL(item.orderTotal)}) — ${parts.join(' · ')}${peopleStr}`
      );
    }

    const plainLines = waLines.map((line) => line.replace(/\*/g, ''));

    const csvHeaders = [
      'Data',
      'Hora',
      'Identificação',
      'Total (R$)',
      'PIX (R$)',
      'Dinheiro Líquido (R$)',
      'Troco (R$)',
      'Crédito (R$)',
      'Débito (R$)',
      'Voucher (R$)',
      'Pessoas',
    ];
    const csvRows = filteredTodayLedger.map((item) => [
      dateBr,
      item.timeLabel,
      item.label,
      item.orderTotal.toFixed(2).replace('.', ','),
      item.pix.toFixed(2).replace('.', ','),
      item.cashNet.toFixed(2).replace('.', ','),
      item.cashChange.toFixed(2).replace('.', ','),
      item.credit.toFixed(2).replace('.', ','),
      item.debit.toFixed(2).replace('.', ','),
      item.voucher.toFixed(2).replace('.', ','),
      (item.participants || [])
        .map((p) => `${p.name} (${PAYMENT_CHANNEL_LABELS[p.channel]}: ${formatBRL(p.amount)})`)
        .join(' | '),
    ]);

    setExportPayload({
      defaultTitle: `Fechamento de Caixa — ${dateBr}`,
      subtitle: `${shiftTotals.count} lançamento(s) · ${formatBRL(shiftTotals.orderTotal)}`,
      source: 'caixa',
      whatsAppText: waLines.join('\n'),
      plainText: plainLines.join('\n'),
      csvHeaders,
      csvRows,
    });
  };

  const handleCopyAllNotes = () => {
    if (filteredNotes.length === 0) return;
    const lines = [
      `Bloco de Notas (${todayKey.split('-').reverse().join('/')})`,
      ...filteredNotes.map(
        (n) => `${n.done ? '[OK]' : '[ ]'} (${NOTE_CATEGORY_LABELS[n.category]}) ${n.text}`
      ),
    ];
    void triggerCopy('all-notes', lines.join('\n'));
  };

  const handleOpenNotesExport = () => {
    if (filteredNotes.length === 0) return;
    const dateBr = todayKey.split('-').reverse().join('/');
    const filterTitle =
      noteFilter === 'todos' ? 'Bloco de Notas' : `Notas — ${NOTE_CATEGORY_LABELS[noteFilter]}`;

    const waLines: string[] = [`*${filterTitle} (${dateBr})*`, ''];
    const plainLines: string[] = [`${filterTitle} (${dateBr})`, ''];
    for (const n of filteredNotes) {
      const marker = n.done ? '[x]' : '[ ]';
      const catLabel = NOTE_CATEGORY_LABELS[n.category];
      waLines.push(`${marker} *${catLabel}:* ${n.text}`);
      plainLines.push(`${marker} (${catLabel}) ${n.text}`);
    }

    const csvHeaders = ['Status', 'Categoria', 'Texto', 'Data/Hora'];
    const csvRows = filteredNotes.map((n) => [
      n.done ? 'Concluída' : 'Pendente',
      NOTE_CATEGORY_LABELS[n.category],
      n.text,
      n.updatedAtLabel,
    ]);

    setExportPayload({
      defaultTitle: `${filterTitle} — ${dateBr}`,
      subtitle: `${filteredNotes.length} anotação(ões)`,
      source: 'notas',
      whatsAppText: waLines.join('\n'),
      plainText: plainLines.join('\n'),
      csvHeaders,
      csvRows,
    });
  };

  const handleOpenSingleNoteExport = (note: CashierQuickNote) => {
    const catLabel = NOTE_CATEGORY_LABELS[note.category];
    const firstLine = note.text.split('\n')[0]?.trim() || 'Anotação';
    const shortHeading = firstLine.length > 48 ? `${firstLine.slice(0, 48)}...` : firstLine;
    setExportPayload({
      defaultTitle: `${catLabel} — ${shortHeading}`,
      subtitle: note.updatedAtLabel,
      source: 'notas',
      whatsAppText: `*${catLabel}* (${note.updatedAtLabel})\n\n${note.text}`,
      plainText: `${catLabel} (${note.updatedAtLabel})\n\n${note.text}`,
    });
  };

  const renderChannelIcon = (channel: PaymentChannel) => {
    if (channel === 'pix') return <Wallet className="w-3.5 h-3.5 text-[#3E482A]" />;
    if (channel === 'cash') return <Banknote className="w-3.5 h-3.5 text-[#3E482A]" />;
    if (channel === 'voucher') return <Ticket className="w-3.5 h-3.5 text-[#3E482A]" />;
    return <CreditCard className="w-3.5 h-3.5 text-[#3E482A]" />;
  };

  const hasAnyInput =
    totalStr.trim() !== '' ||
    entryLabel.trim() !== '' ||
    openChannels.length > 0 ||
    parsedParticipants.length > 0;

  return (
    <div className="space-y-3">
      {/* Slim 2-Tab Top Switcher (Zero clutter) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!compactTitle ? (
          <h3 className="font-brand-header-title text-base font-bold text-[#2D1C15]">
            Calculadora &amp; Bloco de Notas
          </h3>
        ) : (
          <span className="text-[11px] font-semibold text-[#6B4D3E]">
            Salvo no aparelho · custo zero
          </span>
        )}

        <div className="grid grid-cols-2 gap-1 bg-[#FFFFFF] p-0.5 rounded-lg border border-[#2D1C15]/14 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTool('calculadora')}
            className={`min-h-[32px] px-3 rounded-[5px] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTool !== 'notas'
                ? 'bg-[#2D1C15] text-[#F0B41E]'
                : 'text-[#4F362B] hover:text-[#2D1C15]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Calculadora</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTool('notas')}
            className={`min-h-[32px] px-3 rounded-[5px] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTool === 'notas'
                ? 'bg-[#2D1C15] text-[#F0B41E]'
                : 'text-[#4F362B] hover:text-[#2D1C15]'
            }`}
          >
            <NotebookPen className="w-3.5 h-3.5" />
            <span>Notas ({notes.filter((n) => !n.done).length})</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: CALCULADORA (SEPARAR PAGAMENTO + COMUM +−×÷%xʸ√) */}
      {(activeTool === 'ambos' || activeTool === 'calculadora') && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 space-y-4">
          {/* Top Mode Bar: Separar Pagamento vs Comum (+ − × ÷) */}
          <div className="grid grid-cols-2 gap-1.5 bg-[#FAF6EA] p-1 rounded-xl border border-[#2D1C15]/12">
            <button
              type="button"
              onClick={() => setCalcType('caixa')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-extrabold transition-colors ${
                calcType === 'caixa'
                  ? 'bg-[#2D1C15] text-[#F0B41E] shadow-2xs'
                  : 'text-[#4F362B] hover:text-[#2D1C15]'
              }`}
            >
              Separar Pagamento
            </button>
            <button
              type="button"
              onClick={() => setCalcType('comum')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-extrabold transition-colors ${
                calcType === 'comum'
                  ? 'bg-[#2D1C15] text-[#F0B41E] shadow-2xs'
                  : 'text-[#4F362B] hover:text-[#2D1C15]'
              }`}
            >
              Comum (+ − × ÷)
            </button>
          </div>

          {calcType === 'comum' ? (
            <StandardMathCalculator
              onSendResultToCashier={(value) => {
                setTotalStr(formatMoneyInput(value));
                setCalcType('caixa');
                setStatusMessage(
                  `Valor ${formatBRL(value)} enviado para o campo Valor da Conta.`
                );
              }}
              onExportCalculation={(expression, resultFormatted, historyItems) => {
                const dateBr = todayKey.split('-').reverse().join('/');
                const waLines = [
                  `*Cálculo (${dateBr})*`,
                  `${expression} *${resultFormatted}*`,
                ];
                if (historyItems.length > 0) {
                  waLines.push('', '*Histórico recente:*');
                  for (const h of historyItems) {
                    waLines.push(`• ${h.expression} = *${h.resultFormatted}*`);
                  }
                }
                const plainLines = waLines.map((line) => line.replace(/\*/g, ''));
                setExportPayload({
                  defaultTitle: `Cálculo — ${dateBr}`,
                  subtitle: `Resultado: ${resultFormatted}`,
                  source: 'caixa',
                  whatsAppText: waLines.join('\n'),
                  plainText: plainLines.join('\n'),
                  quickNotesItems: [
                    {
                      category: 'caixa',
                      text: `${expression} ${resultFormatted}`,
                    },
                  ],
                });
              }}
            />
          ) : (
            <div className="space-y-4">
              {/* STEP 1: VALOR DA CONTA */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                    1 · Valor da Conta
                  </span>
                  {hasAnyInput && (
                    <button
                      type="button"
                      onClick={clearCalculator}
                      className="text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Limpar tudo</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-6 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-price text-sm font-extrabold text-[#6B4D3E]">
                      R$
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={totalStr}
                      onChange={(e) => setTotalStr(e.target.value)}
                      placeholder="0,00"
                      aria-label="Valor da conta em reais"
                      className="w-full min-h-[48px] pl-10 pr-3 rounded-xl bg-[#FAF6EA] border-2 border-[#2D1C15]/18 text-lg font-price font-extrabold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <input
                      type="text"
                      value={entryLabel}
                      onChange={(e) => setEntryLabel(e.target.value)}
                      placeholder="Nome ou mesa (opcional)"
                      aria-label="Identificação opcional"
                      className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/14 text-xs font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                    />
                  </div>
                </div>
              </div>

              {/* STEP 2: COMO VAI PAGAR? */}
              <div className="space-y-2.5 pt-1 border-t border-[#2D1C15]/8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                    2 · Como vai pagar?
                  </span>
                  <div className="grid grid-cols-2 gap-1 bg-[#FAF6EA] p-0.5 rounded-lg border border-[#2D1C15]/12">
                    <button
                      type="button"
                      onClick={() => handleSwitchSplitMode('forma')}
                      className={`min-h-[28px] px-2.5 rounded-[5px] text-[11px] font-bold transition-colors ${
                        splitMode === 'forma'
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'text-[#4F362B] hover:text-[#2D1C15]'
                      }`}
                    >
                      Por Forma
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchSplitMode('pessoa')}
                      className={`min-h-[28px] px-2.5 rounded-[5px] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                        splitMode === 'pessoa'
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'text-[#4F362B] hover:text-[#2D1C15]'
                      }`}
                    >
                      <Users className="w-3 h-3" />
                      <span>Por Pessoa</span>
                    </button>
                  </div>
                </div>

                {splitMode === 'forma' ? (
                  <div className="space-y-2.5">
                    {/* 3 Main Symmetrical Payment Buttons */}
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => toggleChannelBox('pix')}
                        className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          openChannels.includes('pix')
                            ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                            : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                        }`}
                      >
                        <Wallet className="w-4 h-4 shrink-0" />
                        <span>PIX</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleChannelBox('cash')}
                        className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          openChannels.includes('cash')
                            ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                            : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                        }`}
                      >
                        <Banknote className="w-4 h-4 shrink-0" />
                        <span>Dinheiro</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCardMenuOpen((prev) => !prev)}
                        className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          cardMenuOpen || activeCardCount > 0
                            ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                            : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                        }`}
                      >
                        <CreditCard className="w-4 h-4 shrink-0" />
                        <span>
                          Cartão{activeCardCount > 0 ? ` (${activeCardCount})` : ''}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            cardMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {/* Card Sub-Buttons: Crédito | Débito | Voucher */}
                    {cardMenuOpen && (
                      <div className="grid grid-cols-3 gap-2 pl-2 border-l-2 border-[#3E482A]/35">
                        {CARD_CHANNELS.map((ch) => {
                          const isOpen = openChannels.includes(ch);
                          return (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => toggleChannelBox(ch)}
                              className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                                isOpen
                                  ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                  : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#FAF6EA]'
                              }`}
                            >
                              {ch === 'voucher' ? (
                                <Ticket className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <CreditCard className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{PAYMENT_CHANNEL_LABELS[ch]}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Opened Channel Inputs ONLY */}
                    {openChannels.length > 0 ? (
                      <div className="space-y-2">
                        {openChannels.map((ch) => (
                          <div
                            key={ch}
                            className="flex items-center gap-2 rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/14 px-3 py-2"
                          >
                            <span className="w-24 shrink-0 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5">
                              {renderChannelIcon(ch)}
                              <span>{PAYMENT_CHANNEL_LABELS[ch]}</span>
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={channelValues[ch]}
                              onChange={(e) =>
                                setChannelValues((prev) => ({
                                  ...prev,
                                  [ch]: e.target.value,
                                }))
                              }
                              placeholder="0,00"
                              aria-label={`Valor em ${PAYMENT_CHANNEL_LABELS[ch]}`}
                              className="flex-1 min-w-0 min-h-[38px] px-2.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/16 font-price text-sm font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                            />
                            {calc.orderTotal > 0 && (
                              <button
                                type="button"
                                onClick={() => fillRemainingInto(ch)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/12 text-[11px] font-bold text-[#3E482A] shrink-0"
                              >
                                Completar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => closeChannelBox(ch)}
                              aria-label={`Remover ${PAYMENT_CHANNEL_LABELS[ch]}`}
                              className="w-8 h-8 rounded-lg hover:bg-red-50 text-[#6B4D3E] hover:text-red-700 flex items-center justify-center shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11.5px] text-[#6B4D3E] text-center py-1">
                        Toque em PIX, Dinheiro ou Cartão acima para informar o valor recebido.
                      </p>
                    )}
                  </div>
                ) : (
                  /* MODE B: Per-Person Split ("Inteira na mesma conta") */
                  <div className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2D1C15]">
                        Pessoas na conta ({participants.length})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleDivideEqually}
                          className="min-h-[30px] px-2.5 rounded-md bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#2D1C15]"
                        >
                          Dividir Igual
                        </button>
                        <button
                          type="button"
                          onClick={handleAddParticipant}
                          className="min-h-[30px] px-2.5 rounded-md bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-[#F0B41E]" />
                          <span>+ Pessoa</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {participants.map((p, idx) => (
                        <div
                          key={p.id}
                          className="grid grid-cols-12 gap-1.5 items-center bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-1.5"
                        >
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) =>
                              handleUpdateParticipant(p.id, { name: e.target.value })
                            }
                            placeholder={`Pessoa ${idx + 1}`}
                            aria-label={`Nome da pessoa ${idx + 1}`}
                            className="col-span-5 sm:col-span-4 min-h-[36px] px-2.5 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/14 text-xs font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                          />
                          <select
                            value={p.channel}
                            onChange={(e) =>
                              handleUpdateParticipant(p.id, {
                                channel: e.target.value as PaymentChannel,
                              })
                            }
                            aria-label={`Forma de pagamento de ${p.name || `Pessoa ${idx + 1}`}`}
                            className="col-span-4 sm:col-span-3 min-h-[36px] px-2 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/14 text-xs font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                          >
                            <option value="pix">PIX</option>
                            <option value="cash">Dinheiro</option>
                            <option value="credit">Crédito</option>
                            <option value="debit">Débito</option>
                            <option value="voucher">Voucher</option>
                          </select>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={p.amountStr}
                            onChange={(e) =>
                              handleUpdateParticipant(p.id, { amountStr: e.target.value })
                            }
                            placeholder="0,00"
                            aria-label={`Valor de ${p.name || `Pessoa ${idx + 1}`}`}
                            className="col-span-3 sm:col-span-3 min-h-[36px] px-2.5 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/16 font-price text-xs sm:text-sm font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                          />
                          <div className="col-span-12 sm:col-span-2 flex items-center justify-end gap-1">
                            {calc.orderTotal > 0 && (
                              <button
                                type="button"
                                onClick={() => handleFillRemainingForParticipant(p.id)}
                                className="min-h-[30px] px-2 rounded bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/12 text-[11px] font-bold text-[#3E482A]"
                              >
                                Completar
                              </button>
                            )}
                            {participants.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveParticipant(p.id)}
                                aria-label={`Remover ${p.name || `Pessoa ${idx + 1}`}`}
                                className="w-7 h-7 rounded hover:bg-red-50 text-[#6B4D3E] hover:text-red-700 flex items-center justify-center"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {groupedParticipantsSummary.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2D1C15]/10">
                        {groupedParticipantsSummary.map((person) => (
                          <span
                            key={person.displayName}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#2D1C15]/12 text-[11px] text-[#2D1C15]"
                          >
                            <strong className="font-bold">{person.displayName}:</strong>
                            <span className="font-price font-extrabold text-[#3E482A] tabular-nums">
                              {formatBRL(person.total)}
                            </span>
                            <span className="text-[#6B4D3E]">
                              ({person.channels.map((c) => PAYMENT_CHANNEL_LABELS[c]).join(' + ')})
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* STEP 3: HERO RESULT BANNER (Clear at 1 Glance) */}
              {(calc.orderTotal > 0 || calc.totalReceived > 0) && (
                <div className="space-y-2.5 pt-1 border-t border-[#2D1C15]/8">
                  <div
                    className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${
                      calc.cashChange > 0
                        ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                        : calc.remaining > 0
                          ? 'bg-[#FDF4DE] border-[#D99808]/45 text-[#2D1C15]'
                          : 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#2D1C15]'
                    }`}
                  >
                    <div>
                      <p
                        className={`text-[11px] font-extrabold uppercase tracking-wider ${
                          calc.cashChange > 0
                            ? 'text-[#F0B41E]'
                            : calc.remaining > 0
                              ? 'text-[#9A6E00]'
                              : 'text-[#3E482A]'
                        }`}
                      >
                        {calc.cashChange > 0
                          ? 'Devolver de Troco'
                          : calc.remaining > 0
                            ? 'Falta Receber'
                            : calc.orderTotal > 0
                              ? 'Conta Quitada'
                              : 'Total Recebido'}
                      </p>
                      <p className="font-price text-2xl font-extrabold tabular-nums leading-tight">
                        {calc.cashChange > 0
                          ? formatBRL(calc.cashChange)
                          : calc.remaining > 0
                            ? formatBRL(calc.remaining)
                            : formatBRL(calc.totalReceived)}
                      </p>
                    </div>

                    <div className="text-right text-xs space-y-0.5">
                      <p
                        className={
                          calc.cashChange > 0 ? 'text-[#FAF6EA]/80' : 'text-[#6B4D3E]'
                        }
                      >
                        Recebido:{' '}
                        <strong
                          className={`font-price tabular-nums ${
                            calc.cashChange > 0 ? 'text-[#FAF6EA]' : 'text-[#2D1C15]'
                          }`}
                        >
                          {formatBRL(calc.totalReceived)}
                        </strong>
                      </p>
                      {calc.cashReceived > 0 && (
                        <p
                          className={
                            calc.cashChange > 0 ? 'text-[#F0B41E]' : 'text-[#3E482A]'
                          }
                        >
                          Dinheiro líquido:{' '}
                          <strong className="font-price tabular-nums">
                            {formatBRL(calc.cashNet)}
                          </strong>
                        </p>
                      )}
                    </div>
                  </div>

                  {calc.nonCashExcess > 0 && (
                    <p className="text-xs font-semibold text-[#9A6E00] bg-[#FDF4DE] border border-[#D99808]/35 rounded-lg px-3 py-2">
                      PIX/Cartão/Voucher passa do valor da conta em{' '}
                      <span className="font-price font-bold">
                        {formatBRL(calc.nonCashExcess)}
                      </span>
                      .
                    </p>
                  )}
                </div>
              )}

              {statusMessage && (
                <p className="text-xs font-semibold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg px-3 py-2">
                  {statusMessage}
                </p>
              )}

              {/* Clean Action Row */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRegisterEntry}
                  className="min-h-[40px] px-4 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5 transition-all"
                >
                  <Plus className="w-4 h-4 text-[#F0B41E]" />
                  <span>Salvar no Dia</span>
                </button>
                {(calc.totalReceived > 0 || calc.orderTotal > 0) && (
                  <>
                    <button
                      type="button"
                      onClick={handleOpenCurrentCalcExport}
                      className="min-h-[40px] px-3 rounded-lg bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Exportar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void triggerCopy('current-split', buildCurrentSplitSummary())
                      }
                      className="min-h-[40px] px-3 rounded-lg bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      {copiedId === 'current-split' ? (
                        <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                      ) : (
                        <ClipboardCopy className="w-3.5 h-3.5 text-[#3E482A]" />
                      )}
                      <span>{copiedId === 'current-split' ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Collapsible Fechamento de Hoje (Slim when empty or closed) */}
          <div className="pt-3 border-t border-[#2D1C15]/10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowLedgerPanel((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-left text-xs font-extrabold text-[#2D1C15] hover:text-[#3E482A]"
              >
                <ChevronDown
                  className={`w-4 h-4 text-[#3E482A] transition-transform ${
                    showLedgerPanel ? 'rotate-180' : ''
                  }`}
                />
                <span>
                  Fechamento de Hoje ({todayLedger.length})
                  {todayLedger.length > 0 && (
                    <span className="font-price font-extrabold text-[#3E482A] ml-1.5 tabular-nums">
                      · {formatBRL(shiftTotals.orderTotal)}
                    </span>
                  )}
                </span>
              </button>

              {todayLedger.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowLedgerPanel(true);
                      setShowLedgerFilters((prev) => !prev);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                      showLedgerFilters || hasActiveLedgerFilters
                        ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                        : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                    }`}
                  >
                    <Filter className="w-3 h-3" />
                    <span>Filtros{hasActiveLedgerFilters ? ' •' : ''}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyShiftSummary}
                    className="min-h-[30px] px-2.5 rounded-md bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#2D1C15] inline-flex items-center gap-1"
                  >
                    {copiedId === 'shift-summary' ? (
                      <Check className="w-3 h-3 text-[#3E482A]" />
                    ) : (
                      <ClipboardCopy className="w-3 h-3 text-[#3E482A]" />
                    )}
                    <span>{copiedId === 'shift-summary' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenShiftExport}
                    className="min-h-[30px] px-2.5 rounded-md bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <FileDown className="w-3 h-3 text-[#F0B41E]" />
                    <span>Exportar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLedger((prev) => prev.filter((item) => item.dateKey !== todayKey));
                      clearLedgerFilters();
                      setShowLedgerPanel(false);
                    }}
                    className="min-h-[30px] px-2 rounded-md bg-[#FFFFFF] hover:bg-red-50 border border-[#2D1C15]/14 text-[11px] font-bold text-[#6B4D3E] hover:text-red-700"
                  >
                    Zerar
                  </button>
                </div>
              )}
            </div>

            {showLedgerPanel && todayLedger.length > 0 && (
              <div className="space-y-2.5">
                {/* On-Demand Filter Bar */}
                {showLedgerFilters && (
                  <div className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {(
                          [
                            { id: 'todos', label: 'Todas' },
                            { id: 'pix', label: 'PIX' },
                            { id: 'cash', label: 'Dinheiro' },
                            { id: 'credit', label: 'Crédito' },
                            { id: 'debit', label: 'Débito' },
                            { id: 'voucher', label: 'Voucher' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setLedgerMethodFilter(opt.id)}
                            className={`min-h-[28px] px-2 rounded-md text-[11px] font-bold border transition-colors ${
                              ledgerMethodFilter === opt.id
                                ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                                : 'bg-[#FFFFFF] text-[#4F362B] border-[#2D1C15]/12 hover:text-[#2D1C15]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      {hasActiveLedgerFilters && (
                        <button
                          type="button"
                          onClick={clearLedgerFilters}
                          className="text-[11px] font-bold text-[#3E482A] hover:underline"
                        >
                          Limpar
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-6 relative">
                        <Users className="w-3.5 h-3.5 text-[#6B4D3E] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={ledgerPersonFilter}
                          onChange={(e) => setLedgerPersonFilter(e.target.value)}
                          placeholder="Filtrar por pessoa ou atendimento..."
                          className="w-full min-h-[34px] pl-8 pr-2.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ledgerMinStr}
                          onChange={(e) => setLedgerMinStr(e.target.value)}
                          placeholder="Mín. R$"
                          aria-label="Valor mínimo em reais"
                          className="w-full min-h-[34px] px-2.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 font-price text-xs font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ledgerMaxStr}
                          onChange={(e) => setLedgerMaxStr(e.target.value)}
                          placeholder="Máx. R$"
                          aria-label="Valor máximo em reais"
                          className="w-full min-h-[34px] px-2.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 font-price text-xs font-semibold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                        />
                      </div>
                    </div>

                    {todayPeopleNames.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        {todayPeopleNames.slice(0, 12).map((personName) => {
                          const active =
                            normalizeText(ledgerPersonFilter) === normalizeText(personName);
                          return (
                            <button
                              key={personName}
                              type="button"
                              onClick={() =>
                                setLedgerPersonFilter(active ? '' : personName)
                              }
                              className={`min-h-[24px] px-2 rounded text-[11px] font-semibold border transition-colors ${
                                active
                                  ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                  : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/12 hover:bg-[#EFE7DA]'
                              }`}
                            >
                              {personName}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {filteredPersonContribution && (
                      <p className="text-xs font-semibold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/20 rounded-lg px-2.5 py-1.5">
                        Total pago por <strong>{ledgerPersonFilter.trim()}</strong>:{' '}
                        <span className="font-price font-extrabold tabular-nums">
                          {formatBRL(filteredPersonContribution.total)}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {/* Symmetrical 6-Cell Totals Strip */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[
                    { label: 'PIX', value: shiftTotals.pix },
                    { label: 'Dinheiro', value: shiftTotals.cashNet },
                    { label: 'Crédito', value: shiftTotals.credit },
                    { label: 'Débito', value: shiftTotals.debit },
                    { label: 'Voucher', value: shiftTotals.voucher },
                    {
                      label: hasActiveLedgerFilters ? 'Filtrado' : 'Total',
                      value: shiftTotals.orderTotal,
                      strong: true,
                    },
                  ].map((cell) => (
                    <div
                      key={cell.label}
                      className={`rounded-lg px-2.5 py-1.5 border ${
                        cell.strong
                          ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                          : 'bg-[#FAF6EA] border-[#2D1C15]/12 text-[#2D1C15]'
                      }`}
                    >
                      <p
                        className={`text-[10px] font-semibold ${
                          cell.strong ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                        }`}
                      >
                        {cell.label}
                      </p>
                      <p className="font-price text-xs font-extrabold tabular-nums">
                        {formatBRL(cell.value)}
                      </p>
                    </div>
                  ))}
                </div>

                {filteredTodayLedger.length === 0 ? (
                  <p className="text-xs text-[#6B4D3E] bg-[#FAF6EA] rounded-xl px-3 py-3 text-center">
                    Nenhum lançamento corresponde aos filtros.
                  </p>
                ) : (
                  <div className="divide-y divide-[#2D1C15]/10 border border-[#2D1C15]/12 rounded-xl overflow-hidden">
                    {filteredTodayLedger.slice(0, 20).map((item) => {
                      const parts: string[] = [];
                      if (item.pix > 0) parts.push(`PIX ${formatBRL(item.pix)}`);
                      if (item.cashNet > 0 || item.cashReceived > 0) {
                        parts.push(
                          `Dinheiro ${formatBRL(item.cashNet)}${
                            item.cashChange > 0 ? ` (troco ${formatBRL(item.cashChange)})` : ''
                          }`
                        );
                      }
                      if (item.credit > 0) parts.push(`Crédito ${formatBRL(item.credit)}`);
                      if (item.debit > 0) parts.push(`Débito ${formatBRL(item.debit)}`);
                      if (item.voucher > 0) parts.push(`Voucher ${formatBRL(item.voucher)}`);
                      return (
                        <div
                          key={item.id}
                          className="px-3 py-2 bg-[#FFFFFF] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="truncate">
                              <span className="font-price text-[11px] text-[#6B4D3E] mr-2">
                                {item.timeLabel}
                              </span>
                              <span className="font-bold text-[#2D1C15]">{item.label}</span>
                            </div>
                            <p className="text-[11px] text-[#6B4D3E] truncate">
                              {parts.join(' · ')}
                            </p>
                            {item.participants && item.participants.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                {item.participants.map((p) => (
                                  <span
                                    key={p.id}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FAF6EA] border border-[#2D1C15]/10 text-[10px] text-[#4F362B]"
                                  >
                                    <strong className="font-bold text-[#2D1C15]">{p.name}</strong>
                                    <span>{PAYMENT_CHANNEL_LABELS[p.channel]}</span>
                                    <span className="font-price font-bold text-[#3E482A] tabular-nums">
                                      {formatBRL(p.amount)}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="font-price font-extrabold text-[#2D1C15] tabular-nums mr-0.5">
                              {formatBRL(item.orderTotal)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenSingleEntryExport(item)}
                              aria-label={`Exportar ${item.label}`}
                              title="WhatsApp, Foto PNG, .txt ou .doc"
                              className="p-1 rounded hover:bg-[#FAF6EA] text-[#3E482A] hover:text-[#2D1C15]"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setLedger((prev) => prev.filter((x) => x.id !== item.id))
                              }
                              aria-label={`Excluir ${item.label}`}
                              className="p-1 rounded hover:bg-red-50 text-[#6B4D3E] hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: BLOCO DE NOTAS OPERACIONAL (Pessoal + Equipe · Conferência) */}
      {(activeTool === 'ambos' || activeTool === 'notas') && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-[#3E482A]" />
              <h4 className="text-sm font-extrabold text-[#2D1C15]">Bloco de Notas</h4>
            </div>
            {notesScopeTab === 'pessoal' && filteredNotes.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyAllNotes}
                  className="min-h-[30px] px-2.5 rounded-md bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#2D1C15] inline-flex items-center gap-1"
                >
                  {copiedId === 'all-notes' ? (
                    <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                  ) : (
                    <ClipboardCopy className="w-3.5 h-3.5 text-[#3E482A]" />
                  )}
                  <span>{copiedId === 'all-notes' ? 'Copiado' : 'Copiar'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenNotesExport}
                  className="min-h-[30px] px-2.5 rounded-md bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#F0B41E]" />
                  <span>Exportar</span>
                </button>
              </div>
            )}
            {notesScopeTab === 'equipe' && onToggleTeamChime && (
              <button
                type="button"
                onClick={onToggleTeamChime}
                title={
                  teamChimeEnabled
                    ? 'Sinal sonoro ligado para novos recados da equipe (toque para silenciar)'
                    : 'Sinal sonoro silenciado neste aparelho (toque para ativar)'
                }
                className={`min-h-[30px] px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                  teamChimeEnabled
                    ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A] hover:bg-[#E2ECDD]'
                    : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#6B4D3E] hover:bg-[#EFE7DA]'
                }`}
              >
                {teamChimeEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{teamChimeEnabled ? 'Som ativo' : 'Som mudo'}</span>
              </button>
            )}
          </div>

          {/* Tab Switcher: Minhas Notas | Equipe · Conferência | Cliente · Zap */}
          {teamStaff && (
            <div
              role="tablist"
              aria-label="Modo do Bloco de Notas"
              className={`grid gap-1.5 p-1 rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 ${
                storeSettings ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={notesScopeTab === 'pessoal'}
                onClick={() => setNotesScopeTab('pessoal')}
                className={`min-h-[36px] px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-colors ${
                  notesScopeTab === 'pessoal'
                    ? 'bg-[#2D1C15] text-[#FAF6EA] shadow-sm'
                    : 'text-[#5A3F32] hover:bg-[#EFE7DA]'
                }`}
              >
                <NotebookPen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Minhas</span>
                {notes.length > 0 && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      notesScopeTab === 'pessoal'
                        ? 'bg-[#FAF6EA]/15 text-[#FAF6EA]'
                        : 'bg-[#2D1C15]/10 text-[#5A3F32]'
                    }`}
                  >
                    {notes.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={notesScopeTab === 'equipe'}
                onClick={() => setNotesScopeTab('equipe')}
                className={`min-h-[36px] px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-colors ${
                  notesScopeTab === 'equipe'
                    ? 'bg-[#3E482A] text-[#FAF6EA] shadow-sm'
                    : 'text-[#5A3F32] hover:bg-[#EFE7DA]'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Equipe</span>
                {unreadTeamCount > 0 ? (
                  <span className="min-w-[18px] h-[18px] px-1 rounded bg-[#F0B41E] text-[#2D1C15] text-[10px] font-black inline-flex items-center justify-center">
                    {unreadTeamCount > 9 ? '9+' : unreadTeamCount}
                  </span>
                ) : teamNotices.length > 0 ? (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      notesScopeTab === 'equipe'
                        ? 'bg-[#FAF6EA]/15 text-[#FAF6EA]'
                        : 'bg-[#2D1C15]/10 text-[#5A3F32]'
                    }`}
                  >
                    {teamNotices.length}
                  </span>
                ) : null}
              </button>

              {storeSettings && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={notesScopeTab === 'cliente'}
                  onClick={() => setNotesScopeTab('cliente')}
                  className={`min-h-[36px] px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-colors ${
                    notesScopeTab === 'cliente'
                      ? 'bg-[#1D7A43] text-[#FFFFFF] shadow-sm'
                      : 'text-[#245C3A] hover:bg-[#E7F4EC]'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Cliente · Zap</span>
                  {customerOrdersPool.length > 0 && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        notesScopeTab === 'cliente'
                          ? 'bg-white/20 text-white'
                          : 'bg-[#1D7A43]/12 text-[#1D7A43]'
                      }`}
                    >
                      {customerOrdersPool.length}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}

          {notesScopeTab === 'pessoal' ? (
            <>
              <form onSubmit={handleAddNote} className="space-y-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {(['caixa', 'compras', 'cliente', 'ideia'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNoteCategory(cat)}
                      className={`min-h-[34px] rounded-md text-xs font-bold border transition-colors ${
                        noteCategory === cat
                          ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                          : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                      }`}
                    >
                      {NOTE_CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
                <div className="flex items-start gap-2">
                  <textarea
                    rows={noteText.includes('\n') || noteText.length > 70 ? 3 : 1}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Digite anotação curta ou cole texto longo..."
                    className="flex-1 min-h-[42px] px-3 py-2.5 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-medium text-[#2D1C15] focus:outline-none focus:border-[#3E482A] resize-y"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 rounded-lg bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Anotar</span>
                  </button>
                </div>
              </form>

              {notes.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {(['todos', 'caixa', 'compras', 'cliente', 'ideia'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNoteFilter(cat)}
                        className={`min-h-[28px] px-2 rounded-md text-[11px] font-bold border transition-colors ${
                          noteFilter === cat
                            ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                            : 'bg-[#FAF6EA] text-[#6B4D3E] border-[#2D1C15]/12 hover:text-[#2D1C15]'
                        }`}
                      >
                        {cat === 'todos' ? 'Todas' : NOTE_CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>

                  <div className="relative sm:w-48">
                    <Search className="w-3.5 h-3.5 text-[#6B4D3E] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={noteSearch}
                      onChange={(e) => setNoteSearch(e.target.value)}
                      placeholder="Buscar nota..."
                      className="w-full min-h-[32px] pl-8 pr-2.5 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                    />
                  </div>
                </div>
              )}

              {filteredNotes.length === 0 ? (
                <p className="text-xs text-[#6B4D3E] bg-[#FAF6EA] rounded-xl px-3 py-3 text-center">
                  Nenhuma anotação pessoal registrada neste aparelho.
                </p>
              ) : (
                <div className="divide-y divide-[#2D1C15]/10 border border-[#2D1C15]/12 rounded-xl overflow-hidden">
                  {filteredNotes.map((note) => (
                    <div
                      key={note.id}
                      className={`px-3 py-2 flex items-start justify-between gap-2 ${
                        note.done ? 'bg-[#FAF6EA]/60' : 'bg-[#FFFFFF]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleNote(note.id)}
                        className="flex items-start gap-2 text-left min-w-0 flex-1"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            note.done ? 'text-[#3E482A]' : 'text-[#2D1C15]/25'
                          }`}
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-xs leading-relaxed whitespace-pre-wrap break-words ${
                              note.done
                                ? 'line-through text-[#6B4D3E]'
                                : 'font-semibold text-[#2D1C15]'
                            }`}
                          >
                            {note.text}
                          </p>
                          <p className="text-[11px] text-[#6B4D3E]">
                            {NOTE_CATEGORY_LABELS[note.category]} · {note.updatedAtLabel}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenSingleNoteExport(note)}
                          aria-label="Exportar ou enviar anotação"
                          title="WhatsApp, .txt ou .doc"
                          className="p-1.5 rounded hover:bg-[#FAF6EA] text-[#3E482A] hover:text-[#2D1C15]"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void triggerCopy(note.id, note.text)}
                          aria-label="Copiar anotação"
                          className="p-1.5 rounded hover:bg-[#FAF6EA] text-[#6B4D3E] hover:text-[#2D1C15]"
                        >
                          {copiedId === note.id ? (
                            <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                          ) : (
                            <ClipboardCopy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note.id)}
                          aria-label="Excluir anotação"
                          className="p-1.5 rounded hover:bg-red-50 text-[#6B4D3E] hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : notesScopeTab === 'equipe' ? (
            <div className="space-y-3">
              {!isOnline && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#FDF8E8] border border-[#B7791F]/30 text-[11px] font-semibold text-[#8F5D14]">
                  <WifiOff className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Modo offline: recados salvos aqui serão sincronizados com a equipe assim que a conexão voltar.
                  </span>
                </div>
              )}

              {teamStaff && !teamStaff.canWrite ? (
                <p className="text-xs text-[#6B4D3E] bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl px-3 py-2.5">
                  Entre com sua conta verificada no painel para publicar ou confirmar recados da equipe.
                </p>
              ) : (
                <form onSubmit={(e) => void handleSendTeamNotice(e)} className="space-y-2">
                  <div className="grid grid-cols-5 gap-1">
                    {TEAM_NOTICE_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTeamCategory(cat)}
                        className={`min-h-[32px] px-1 rounded-md text-[11px] font-bold border transition-colors truncate ${
                          teamCategory === cat
                            ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                            : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                        }`}
                      >
                        {TEAM_NOTICE_CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    {/* Recipient Picker: Toda a equipe vs Pessoas exatas */}
                    {selectableTeamMembers.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#5C4335]">
                          <UserCheck className="w-3.5 h-3.5 text-[#3E482A]" />
                          <span>Enviar para:</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedRecipientUids([])}
                            className={`min-h-[28px] px-2.5 rounded-md text-[11px] font-bold border transition-colors ${
                              selectedRecipientUids.length === 0
                                ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                                : 'bg-[#FAF6EA] text-[#5A3F32] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                            }`}
                          >
                            Toda a equipe
                          </button>
                          {selectableTeamMembers.map((member) => {
                            const selected = selectedRecipientUids.includes(member.uid);
                            return (
                              <button
                                key={member.uid}
                                type="button"
                                onClick={() => toggleRecipientSelection(member.uid)}
                                className={`min-h-[28px] px-2.5 rounded-md text-[11px] font-bold border transition-colors inline-flex items-center gap-1 ${
                                  selected
                                    ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                    : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                                }`}
                              >
                                {selected && <Check className="w-3 h-3 text-[#F0B41E]" />}
                                <span>{member.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <textarea
                      rows={teamText.includes('\n') || teamText.length > 75 ? 3 : 2}
                      maxLength={600}
                      value={teamText}
                      onChange={(e) => setTeamText(e.target.value)}
                      placeholder={
                        selectedRecipientUids.length > 0
                          ? 'Escreva o recado direto para a(s) pessoa(s) selecionada(s)...'
                          : 'Escreva um recado para toda a equipe (ex: conferência de turno, aviso de cozinha ou entrega)...'
                      }
                      className="w-full min-h-[56px] px-3 py-2 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-medium text-[#2D1C15] focus:outline-none focus:border-[#3E482A] resize-y"
                    />
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        {teamStaff?.isAdmin && selectedRecipientUids.length === 0 && (
                          <button
                            type="button"
                            onClick={() => setTeamPinNew((prev) => !prev)}
                            aria-pressed={teamPinNew}
                            className={`min-h-[32px] px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                              teamPinNew
                                ? 'bg-[#FDF8E8] border-[#B7791F]/45 text-[#8F5D14]'
                                : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#6B4D3E] hover:text-[#2D1C15]'
                            }`}
                          >
                            <Pin className="w-3 h-3" />
                            <span>{teamPinNew ? 'Fixar no topo' : 'Fixar'}</span>
                          </button>
                        )}
                        {teamText.length > 420 && (
                          <span className="text-[11px] text-[#6B4D3E] tabular-nums">
                            {teamText.length}/600
                          </span>
                        )}
                      </div>
                      <button
                        type="submit"
                        disabled={teamSubmitting || !teamText.trim()}
                        className="min-h-[36px] px-4 rounded-lg bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Send className="w-3.5 h-3.5 text-[#F0B41E]" />
                        <span>
                          {teamSubmitting
                            ? 'Enviando...'
                            : selectedRecipientUids.length === 1
                              ? `Enviar p/ ${
                                  selectableTeamMembers.find(
                                    (m) => m.uid === selectedRecipientUids[0]
                                  )?.name.split(/\s+/)[0] || 'Pessoa'
                                }`
                              : selectedRecipientUids.length > 1
                                ? `Enviar p/ ${selectedRecipientUids.length} pessoas`
                                : 'Enviar p/ Equipe'}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Optional 1-Tap Customer Arrival Notice Strip (only when there are orders out for delivery) */}
              {activeDeliveryOrders.length > 0 && storeSettings && (
                <div className="rounded-xl border border-[#3E482A]/25 bg-[#F5F9F2] p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#2D1C15] min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span className="truncate">
                        {activeDeliveryOrders.length}{' '}
                        {activeDeliveryOrders.length === 1
                          ? 'entrega em rota'
                          : 'entregas em rota'}{' '}
                        · Avisar cliente que chegou
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDeliveryNotifyDrawer((prev) => !prev)}
                      className="min-h-[28px] px-2.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 hover:bg-[#EFE7DA] text-[11px] font-bold text-[#2D1C15] shrink-0"
                    >
                      {showDeliveryNotifyDrawer ? 'Recolher' : 'Abrir'}
                    </button>
                  </div>

                  {showDeliveryNotifyDrawer && (
                    <div className="space-y-1.5 pt-1 border-t border-[#3E482A]/15">
                      {activeDeliveryOrders.slice(0, 8).map((order) => {
                        const oid = order.id || order.orderNumber;
                        const sent = order.id ? notifiedOrderMap[order.id] : undefined;
                        const addr = [order.address?.street, order.address?.number]
                          .filter(Boolean)
                          .join(', ');
                        return (
                          <div
                            key={oid}
                            className="bg-[#FFFFFF] rounded-lg border border-[#2D1C15]/10 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-[#2D1C15] truncate">
                                {order.orderNumber} · {order.customerName}
                              </p>
                              {addr && (
                                <p className="text-[11px] text-[#6B4D3E] truncate">
                                  {addr}
                                  {order.address?.neighborhood
                                    ? ` — ${order.address.neighborhood}`
                                    : ''}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={!order.id || notifyingOrderId === order.id}
                                onClick={() => void handleQuickNotifyCustomerArrived(order)}
                                className="min-h-[30px] px-2.5 rounded-md bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <MapPin className="w-3 h-3 text-[#F0B41E]" />
                                <span>
                                  {notifyingOrderId === order.id
                                    ? 'Avisando...'
                                    : sent
                                      ? 'Avisado no App ✓'
                                      : 'Cheguei (App)'}
                                </span>
                              </button>
                                <a
                                  href={buildQuickNoticeWhatsappUrl(
                                    order,
                                    'O entregador chegou no endereço! Pode atender no portão?',
                                    storeSettings,
                                    { senderName: teamStaff?.name }
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[30px] px-2.5 rounded-md bg-[#25D366] hover:brightness-105 text-white text-[11px] font-bold inline-flex items-center gap-1"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>WhatsApp</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleOpenCustomerComposeForOrder(order)}
                                  className="min-h-[30px] px-2 rounded-md bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[#2D1C15] text-[11px] font-bold"
                                  title="Escrever mensagem personalizada para este cliente"
                                >
                                  Escrever
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {teamFeedback && (
                <p className="text-xs font-semibold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg px-3 py-2">
                  {teamFeedback}
                </p>
              )}
              {teamError && (
                <p className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {teamError}
                </p>
              )}

              {visibleTeamNotices.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {(['todos', ...TEAM_NOTICE_CATEGORIES] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTeamFilter(cat)}
                        className={`min-h-[26px] px-2 rounded-md text-[11px] font-bold border transition-colors ${
                          teamFilter === cat
                            ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                            : 'bg-[#FAF6EA] text-[#6B4D3E] border-[#2D1C15]/12 hover:text-[#2D1C15]'
                        }`}
                      >
                        {cat === 'todos' ? 'Todos' : TEAM_NOTICE_CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>

                  {filterablePeople.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Filter className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
                      <select
                        value={teamUserFilter}
                        onChange={(e) => setTeamUserFilter(e.target.value)}
                        aria-label="Filtrar recados por pessoa"
                        className="min-h-[28px] px-2 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                      >
                        <option value="todos">Todas as pessoas</option>
                        <option value="para_mim">Direto para mim</option>
                        {filterablePeople.map((p) => (
                          <option key={p.uid} value={p.uid}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {sortedFilteredTeamNotices.length === 0 ? (
                <p className="text-xs text-[#6B4D3E] bg-[#FAF6EA] rounded-xl px-3 py-4 text-center">
                  {visibleTeamNotices.length === 0
                    ? 'Nenhum recado da equipe registrado ainda. Envie o primeiro aviso acima.'
                    : 'Nenhum recado corresponde ao filtro selecionado.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {sortedFilteredTeamNotices.map((notice) => {
                    const isAcked = Boolean(
                      teamStaff?.uid && notice.ackedByUids.includes(teamStaff.uid)
                    );
                    const isDirectNotice =
                      notice.targetMode === 'direct' &&
                      Array.isArray(notice.targetNames) &&
                      notice.targetNames.length > 0;
                    const isUnreadFromOther = Boolean(
                      teamStaff?.uid &&
                        notice.authorUid !== teamStaff.uid &&
                        !isAcked
                    );
                    const canDelete = Boolean(
                      teamStaff?.canWrite &&
                        (teamStaff.isAdmin || notice.authorUid === teamStaff.uid)
                    );
                    const isBusy = teamBusyId === notice.id;
                    const ackNames = (notice.ackedByNames || []).filter(Boolean);

                    return (
                      <div
                        key={notice.id}
                        className={`rounded-xl border p-3 space-y-2 transition-colors ${
                          notice.pinned
                            ? 'bg-[#FDFBF4] border-[#B7791F]/40'
                            : isUnreadFromOther
                              ? 'bg-[#F5F9F2] border-[#3E482A]/35'
                              : 'bg-[#FFFFFF] border-[#2D1C15]/12'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0 text-[11px]">
                            {notice.pinned && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FDF2D0] text-[#8F5D14] font-extrabold">
                                <Pin className="w-3 h-3" />
                                Fixado
                              </span>
                            )}
                            {isDirectNotice && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#2D1C15] text-[#F0B41E] font-bold text-[10px]">
                                <Lock className="w-2.5 h-2.5" />
                                Para: {notice.targetNames?.join(', ')}
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 rounded bg-[#FAF6EA] border border-[#2D1C15]/12 text-[#3E482A] font-bold">
                              {TEAM_NOTICE_CATEGORY_LABELS[notice.category]}
                            </span>
                            <span className="font-extrabold text-[#2D1C15] truncate">
                              {notice.authorName}
                            </span>
                            {notice.authorRole === 'admin' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#2D1C15]/8 text-[#5A3F32] font-bold text-[10px]">
                                Gestor
                              </span>
                            )}
                            <span className="text-[#6B4D3E]">
                              · {formatTeamNoticeTimestamp(notice.createdAtMs, notice.dateKey)}
                            </span>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => void triggerCopy(notice.id, notice.text)}
                              aria-label="Copiar recado"
                              title="Copiar recado"
                              className="p-1.5 rounded hover:bg-[#FAF6EA] text-[#6B4D3E] hover:text-[#2D1C15]"
                            >
                              {copiedId === notice.id ? (
                                <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                              ) : (
                                <ClipboardCopy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {teamStaff?.isAdmin && teamStaff.canWrite && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleToggleTeamPin(notice)}
                                aria-label={notice.pinned ? 'Desafixar recado' : 'Fixar recado'}
                                title={notice.pinned ? 'Desafixar do topo' : 'Fixar no topo'}
                                className={`p-1.5 rounded hover:bg-[#FAF6EA] ${
                                  notice.pinned
                                    ? 'text-[#B7791F]'
                                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                                }`}
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setTeamConfirmDeleteId((prev) =>
                                    prev === notice.id ? null : notice.id
                                  )
                                }
                                aria-label="Excluir recado"
                                title="Excluir recado"
                                className="p-1.5 rounded hover:bg-red-50 text-[#6B4D3E] hover:text-red-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-[#2D1C15] font-medium whitespace-pre-wrap break-words">
                          {notice.text}
                        </p>

                        {teamConfirmDeleteId === notice.id ? (
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-red-200/70">
                            <span className="text-[11px] font-bold text-red-700">
                              Apagar este recado para toda a equipe?
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setTeamConfirmDeleteId(null)}
                                className="min-h-[28px] px-2.5 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#2D1C15]"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleConfirmDeleteTeamNotice(notice.id)}
                                className="min-h-[28px] px-2.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold"
                              >
                                {isBusy ? 'Apagando...' : 'Confirmar'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#2D1C15]/8 flex-wrap">
                            <button
                              type="button"
                              disabled={!teamStaff?.canWrite || isBusy}
                              onClick={() => void handleToggleTeamAck(notice)}
                              className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors disabled:opacity-50 ${
                                isAcked
                                  ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                  : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/16 hover:bg-[#EEF3EB] hover:border-[#3E482A]/40'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {isAcked
                                  ? `Conferido (${ackNames.length || notice.ackedByUids.length})`
                                  : 'Marcar conferido'}
                              </span>
                            </button>

                            {ackNames.length > 0 && (
                              <span className="text-[11px] text-[#6B4D3E] truncate max-w-full">
                                Conferido por: {ackNames.slice(0, 6).join(', ')}
                                {ackNames.length > 6 ? ` +${ackNames.length - 6}` : ''}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {notesScopeTab === 'cliente' && storeSettings && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="notepad-customer-order-select"
                  className="block text-[11px] font-bold text-[#5C4335]"
                >
                  Escolha o pedido / cliente
                </label>
                <select
                  id="notepad-customer-order-select"
                  value={selectedCustomerOrderId}
                  onChange={(e) => {
                    setSelectedCustomerOrderId(e.target.value);
                    setCustomerMsgFeedback(null);
                    setCustomerMsgError(null);
                  }}
                  className="w-full min-h-[38px] px-3 py-2 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-bold text-[#2D1C15] focus:outline-none focus:border-[#1D7A43]"
                >
                  {customerOrdersPool.map((order) => {
                    const oid = order.id || order.orderNumber;
                    const statusLabel =
                      CUSTOMER_ORDER_STATUS_LABELS[order.workflowStatus || 'novo'] ||
                      'Ativo';
                    const neighborhood = order.address?.neighborhood
                      ? ` · ${order.address.neighborhood}`
                      : '';
                    return (
                      <option key={oid} value={oid}>
                        {order.orderNumber} — {order.customerName} ({statusLabel}
                        {neighborhood})
                      </option>
                    );
                  })}
                  <option value="__manual__">
                    Outro cliente (digitar WhatsApp manualmente)
                  </option>
                </select>
              </div>

              {selectedCustomerOrder ? (
                <div className="rounded-lg bg-[#F5F9F2] border border-[#1D7A43]/20 px-3 py-2 text-[11px] text-[#2D1C15] space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-extrabold">
                      {selectedCustomerOrder.orderNumber} ·{' '}
                      {selectedCustomerOrder.customerName}
                    </span>
                    <span className="font-semibold text-[#1D7A43]">
                      {selectedOrderHasPhone
                        ? selectedCustomerOrder.customerPhone
                        : 'Sem WhatsApp no pedido'}
                    </span>
                  </div>
                  {(selectedCustomerOrder.address?.street ||
                    selectedCustomerOrder.address?.neighborhood) && (
                    <p className="text-[#5A3F32] truncate">
                      {[
                        selectedCustomerOrder.address?.street,
                        selectedCustomerOrder.address?.number,
                        selectedCustomerOrder.address?.neighborhood,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                  {!selectedOrderHasPhone && (
                    <div className="pt-1">
                      <input
                        type="tel"
                        value={customerManualPhone}
                        onChange={(e) => setCustomerManualPhone(e.target.value)}
                        placeholder="Digite o WhatsApp do cliente com DDD (ex: 71 99999-9999)"
                        className="w-full min-h-[34px] px-2.5 py-1.5 rounded-md bg-white border border-[#1D7A43]/35 text-xs font-medium text-[#2D1C15] focus:outline-none focus:border-[#1D7A43]"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customerManualName}
                    onChange={(e) => setCustomerManualName(e.target.value)}
                    placeholder="Nome do cliente (opcional)"
                    className="w-full min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-medium text-[#2D1C15] focus:outline-none focus:border-[#1D7A43]"
                  />
                  <input
                    type="tel"
                    value={customerManualPhone}
                    onChange={(e) => setCustomerManualPhone(e.target.value)}
                    placeholder="WhatsApp com DDD (ex: 71 99999-9999)"
                    className="w-full min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-medium text-[#2D1C15] focus:outline-none focus:border-[#1D7A43]"
                  />
                </div>
              )}

              {/* Quick 1-tap message presets */}
              <div className="flex flex-wrap items-center gap-1">
                {QUICK_ORDER_NOTICES.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setCustomerMessageText(preset.noticeText)}
                    className="min-h-[28px] px-2.5 rounded-md bg-[#FAF6EA] hover:bg-[#E7F4EC] border border-[#2D1C15]/14 hover:border-[#1D7A43]/35 text-[11px] font-bold text-[#2D1C15] transition-colors"
                  >
                    {preset.shortLabel}
                  </button>
                ))}
              </div>

              <textarea
                rows={customerMessageText.includes('\n') || customerMessageText.length > 75 ? 4 : 3}
                maxLength={600}
                value={customerMessageText}
                onChange={(e) => setCustomerMessageText(e.target.value)}
                placeholder="Escreva a mensagem livre para o cliente (ex: cheguei no portão azul, estou na portaria, confirmar troco ou ponto da carne)..."
                className="w-full min-h-[76px] px-3 py-2 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-medium text-[#2D1C15] focus:outline-none focus:border-[#1D7A43] resize-y"
              />

              {selectedCustomerOrder?.id && (
                <label className="flex items-center gap-2 text-[11px] font-semibold text-[#5A3F32] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={alsoNotifyOrderApp}
                    onChange={(e) => setAlsoNotifyOrderApp(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#1D7A43]"
                  />
                  <span>
                    Também mostrar esta mensagem ao vivo na tela do pedido no app
                  </span>
                </label>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                {selectedCustomerOrder?.id ? (
                  <button
                    type="button"
                    disabled={customerAppSending || !customerMessageText.trim()}
                    onClick={() =>
                      void handleSendCustomCustomerAppNotice(
                        selectedCustomerOrder,
                        customerMessageText,
                        false
                      )
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] hover:bg-[#EFE7DA] disabled:opacity-45 border border-[#2D1C15]/16 text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>{customerAppSending ? 'Enviando...' : 'Só na tela do App'}</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-[#6B4D3E]">
                    Abre o WhatsApp já pronto no contato do cliente.
                  </span>
                )}

                {customerWhatsappUrl ? (
                  <a
                    href={customerWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (
                        selectedCustomerOrder?.id &&
                        alsoNotifyOrderApp &&
                        customerMessageText.trim()
                      ) {
                        void handleSendCustomCustomerAppNotice(
                          selectedCustomerOrder,
                          customerMessageText,
                          true
                        );
                      } else {
                        setCustomerMsgFeedback(
                          'WhatsApp aberto com a mensagem preenchida — basta confirmar o envio.'
                        );
                        window.setTimeout(() => setCustomerMsgFeedback(null), 4000);
                      }
                    }}
                    className="min-h-[38px] px-4 rounded-lg bg-[#25D366] hover:brightness-105 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar no WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="min-h-[38px] px-4 rounded-lg bg-[#25D366]/45 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar no WhatsApp</span>
                  </button>
                )}
              </div>

              {customerMsgFeedback && (
                <p className="text-xs font-semibold text-[#1D7A43] bg-[#E7F4EC] border border-[#1D7A43]/25 rounded-lg px-3 py-2">
                  {customerMsgFeedback}
                </p>
              )}
              {customerMsgError && (
                <p className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {customerMsgError}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <PortableListExportModal
        isOpen={exportPayload !== null}
        payload={exportPayload}
        onClose={() => setExportPayload(null)}
      />
    </div>
  );
};

interface CashierToolsModalProps {
  isOpen: boolean;
  initialTool?: CashierToolMode;
  initialNotesTab?: NotesScopeTab;
  teamNotices?: TeamNotice[];
  teamStaff?: TeamNotesStaffContext;
  teamMembers?: TeamNotesMemberOption[];
  activeDeliveryOrders?: CompletedOrder[];
  activeCustomerOrders?: CompletedOrder[];
  storeSettings?: StoreSettings;
  isOnline?: boolean;
  teamChimeEnabled?: boolean;
  onToggleTeamChime?: () => void;
  onClose: () => void;
}

export const CashierToolsModal: React.FC<CashierToolsModalProps> = ({
  isOpen,
  initialTool = 'calculadora',
  initialNotesTab = 'pessoal',
  teamNotices,
  teamStaff,
  teamMembers,
  activeDeliveryOrders,
  activeCustomerOrders,
  storeSettings,
  isOnline = true,
  teamChimeEnabled = true,
  onToggleTeamChime,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const unlock = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      unlock();
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const modalTitle =
    initialTool === 'notas'
      ? 'Bloco de Notas'
      : initialTool === 'calculadora'
        ? 'Calculadora de Caixa'
        : 'Caixa & Bloco de Notas';

  return createPortal(
    <div
      className="fixed inset-0 z-[120] bg-[#1C120E]/65 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] bg-[#FAF6EA] border border-[#2D1C15]/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 bg-[#FFFFFF] border-b border-[#2D1C15]/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#2D1C15] text-[#F0B41E] flex items-center justify-center shrink-0">
              {initialTool === 'notas' ? (
                <NotebookPen className="w-4 h-4" />
              ) : (
                <Calculator className="w-4 h-4" />
              )}
            </span>
            <h2 className="text-sm font-extrabold text-[#2D1C15] truncate">
              {modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            title="Fechar (Esc)"
            className="w-9 h-9 rounded-lg border border-[#2D1C15]/12 bg-[#FAF6EA] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          <CashierSplitCalculatorAndNotesPanel
            initialTool={initialTool}
            initialNotesTab={initialNotesTab}
            teamNotices={teamNotices}
            teamStaff={teamStaff}
            teamMembers={teamMembers}
            activeDeliveryOrders={activeDeliveryOrders}
            activeCustomerOrders={activeCustomerOrders}
            storeSettings={storeSettings}
            isOnline={isOnline}
            teamChimeEnabled={teamChimeEnabled}
            onToggleTeamChime={onToggleTeamChime}
            compactTitle
          />
        </div>
      </div>
    </div>,
    document.body
  );
};
