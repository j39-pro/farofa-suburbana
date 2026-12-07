import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Flame,
  Leaf,
  MessageCircle,
  PackageCheck,
  Printer,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { formatBRL } from '../../data/catalog';

/* ============================================================================
 * ENTIDADE 02 — COZINHA (KDS): Checklist 30s de Abertura + Registro "Sobra Zero"
 * ============================================================================ */

interface KitchenOpeningState {
  dateKey: string;
  checks: {
    miseEnPlace: boolean;
    h03Standard: boolean;
    cutleryAndNapkins: boolean;
    temperatureAndSeals: boolean;
  };
  zeroWasteNotes: string;
  savedAt?: string;
}

const KITCHEN_CHECKLIST_STORAGE_KEY = 'fs_kds_nordic_opening_v1';

const getTodayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const loadKitchenOpeningState = (): KitchenOpeningState => {
  const today = getTodayKey();
  try {
    const raw = window.localStorage.getItem(KITCHEN_CHECKLIST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KitchenOpeningState;
      if (parsed && parsed.dateKey === today && parsed.checks) {
        return parsed;
      }
    }
  } catch {
    // ignore storage failures
  }
  return {
    dateKey: today,
    checks: {
      miseEnPlace: false,
      h03Standard: false,
      cutleryAndNapkins: false,
      temperatureAndSeals: false,
    },
    zeroWasteNotes: '',
  };
};

export const KitchenOpeningAndZeroWasteBar: React.FC = () => {
  const [state, setState] = useState<KitchenOpeningState>(() => loadKitchenOpeningState());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(KITCHEN_CHECKLIST_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const items: Array<{ key: keyof KitchenOpeningState['checks']; label: string; detail: string }> = [
    { key: 'miseEnPlace', label: 'Mise en place conferido', detail: 'Arroz, feijão, farofa e proteínas no ponto' },
    { key: 'h03Standard', label: 'Padrão H-03 / porção fiel', detail: 'Embalagem limpa e medida exata da foto' },
    { key: 'cutleryAndNapkins', label: 'Talheres e guardanapos', detail: 'Separados na bancada de saída' },
    { key: 'temperatureAndSeals', label: 'Lacre e temperatura OK', detail: 'Quente bem vedado, salada sempre à parte' },
  ];

  const completedCount = Object.values(state.checks).filter(Boolean).length;
  const allDone = completedCount === items.length;

  const toggleCheck = (key: keyof KitchenOpeningState['checks']) => {
    setState((prev) => ({
      ...prev,
      checks: { ...prev.checks, [key]: !prev.checks[key] },
      savedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    }));
  };

  return (
    <div className="rounded-xl border border-[#2c1a11]/12 bg-[#faf8f4] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#f3eee5] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              allDone ? 'bg-emerald-600 text-white' : 'bg-[#2c1a11] text-[#f5efe6]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#2c1a11] truncate">
              Ritual de Abertura 30s &amp; Sobra Zero (Padrão Lagom)
            </p>
            <p className="text-[11px] text-[#6b5645] truncate">
              {allDone
                ? `Bancada 100% pronta (${state.savedAt || 'hoje'}) · Zero desperdício ativo`
                : `${completedCount}/${items.length} conferidos antes do pico · salvo só no aparelho (R$ 0)`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-[11px] font-extrabold tabular-nums px-2 py-0.5 rounded-md ${
              allDone ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
            }`}
          >
            {completedCount}/{items.length}
          </span>
          {expanded ? <ChevronUp className="w-4 h-4 text-[#6b5645]" /> : <ChevronDown className="w-4 h-4 text-[#6b5645]" />}
        </div>
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#2c1a11]/10 space-y-3 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {items.map((item) => {
              const checked = state.checks[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleCheck(item.key)}
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-left transition-colors ${
                    checked
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-[#faf8f4] border-[#2c1a11]/10 text-[#2c1a11] hover:border-[#2c1a11]/25'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                      checked ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-[#2c1a11]/30'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-xs font-bold ${checked ? 'line-through opacity-80' : ''}`}>
                      {item.label}
                    </span>
                    <span className="block text-[11px] text-[#6b5645] leading-snug">{item.detail}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-2.5 space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
              <Leaf className="w-3.5 h-3.5 text-emerald-700" />
              Registro &ldquo;Sobra Zero&rdquo; do Fechamento (o que sobrou / o que acabou cedo)
            </label>
            <input
              type="text"
              value={state.zeroWasteNotes}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  zeroWasteNotes: e.target.value,
                  savedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                }))
              }
              placeholder="Ex.: Sobrou 2 porções de arroz; filé à parmegiana acabou às 14:15 → comprar +1kg amanhã"
              className="w-full h-9 px-3 rounded-lg border border-emerald-200 bg-white text-xs text-[#2c1a11] placeholder:text-[#8c7865] focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * ENTIDADE 03 — EMBALAGEM & ENTREGADOR: Selo Térmico + Conferência de Saída
 * ============================================================================ */

interface DeliveryCheckBarProps {
  storeName?: string;
}

export const DeliveryThermalSealAndCheckBar: React.FC<DeliveryCheckBarProps> = ({
  storeName = 'Farofa Suburbana',
}) => {
  const [expanded, setExpanded] = useState(false);
  const [checks, setChecks] = useState({
    lacre: false,
    talher: false,
    troco: false,
    maquininha: false,
  });

  const doneCount = Object.values(checks).filter(Boolean).length;

  const printThermalSealsSheet = () => {
    const safeStore = storeName.replace(/[<>&"]/g, (ch) =>
      ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : '&quot;'
    );
    const seals = Array.from({ length: 12 })
      .map(
        () => `
      <div class="seal">
        <div class="brand">${safeStore.toUpperCase()}</div>
        <div class="headline">Feito agora · Bom almoço!</div>
        <div class="meta">Lacre de segurança · Comida caseira na hora</div>
        <div class="line"><span>Hora saída: ___:___</span><span>Conferido: [ ]</span></div>
      </div>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Selos de Lacre — ${safeStore}</title>
  <style>
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 12px; color: #1c120c; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8mm; }
    .seal {
      border: 1.5px dashed #2c1a11;
      border-radius: 10px;
      padding: 10px 12px;
      background: #fffdf8;
      text-align: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .brand { font-size: 9px; font-weight: 800; letter-spacing: 0.14em; color: #7a5c44; }
    .headline { font-size: 14px; font-weight: 900; margin: 4px 0 3px; color: #2c1a11; }
    .meta { font-size: 10px; color: #5b4738; margin-bottom: 8px; }
    .line { display: flex; justify-content: space-between; font-size: 9.5px; font-weight: 700; border-top: 1px solid #e5dccf; padding-top: 6px; }
  </style>
</head>
<body>
  <div class="grid">${seals}</div>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    window.setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        window.setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1200);
      }
    }, 180);
  };

  return (
    <div className="rounded-xl border border-[#2c1a11]/12 bg-[#faf8f4] overflow-hidden">
      <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2.5 text-left min-w-0 flex-1"
        >
          <div className="w-7 h-7 rounded-lg bg-[#2c1a11] text-[#f5efe6] flex items-center justify-center shrink-0">
            <PackageCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#2c1a11] truncate">
              Conferência de Saída &amp; Selo de Lacre (&ldquo;Feito agora · Bom almoço!&rdquo;)
            </p>
            <p className="text-[11px] text-[#6b5645] truncate">
              Zero erro na moto: lacre, talher, troco e maquininha ({doneCount}/4 marcados)
            </p>
          </div>
        </button>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={printThermalSealsSheet}
            className="h-8 px-2.5 rounded-lg bg-[#2c1a11] hover:bg-[#3f2619] text-[#f5efe6] text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir 12 Selos
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="h-8 w-8 rounded-lg border border-[#2c1a11]/15 bg-white flex items-center justify-center text-[#5c4635]"
            aria-label="Expandir conferência de saída"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-3.5 pb-3 pt-2 border-t border-[#2c1a11]/10 bg-white grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { key: 'lacre', label: 'Lacre fechado', sub: 'Marmita firme na bag' },
              { key: 'talher', label: 'Talher & bebida', sub: 'Gelada separada' },
              { key: 'troco', label: 'Troco separado', sub: 'Dinheiro conferido' },
              { key: 'maquininha', label: 'Maquininha OK', sub: 'Bateria e sinal' },
            ] as const
          ).map((item) => {
            const active = checks[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setChecks((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                className={`p-2 rounded-lg border text-left transition-colors ${
                  active
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-[#faf8f4] border-[#2c1a11]/10 text-[#2c1a11]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold">{item.label}</span>
                  <CheckCircle2 className={`w-3.5 h-3.5 ${active ? 'text-emerald-600' : 'text-[#b5a495]'}`} />
                </div>
                <span className="block text-[10px] text-[#6b5645] mt-0.5">{item.sub}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * ENTIDADE 04 — ATENDIMENTO & WHATSAPP: 3 Respostas Serenas (Tillit & Janteloven)
 * ============================================================================ */

interface SereneRepliesProps {
  storeName?: string;
}

export const SereneWhatsappQuickRepliesBar: React.FC<SereneRepliesProps> = ({
  storeName = 'Farofa Suburbana',
}) => {
  const [expanded, setExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const replies = useMemo(
    () => [
      {
        id: 'confirmacao',
        title: '1. Confirmação Carinhosa',
        subtitle: 'Passa calma e clareza assim que o pedido entra',
        text: `Oi! Recebemos seu pedido aqui no ${storeName} 😊 Já foi pra cozinha fresquinho, feito na hora. Assim que sair pra entrega eu te aviso por aqui!`,
      },
      {
        id: 'atraso_honesto',
        title: '2. Atraso Honesto (Antes de Cobrarem)',
        subtitle: 'Confiança nórdica (Tillit): avise antes de atrasar',
        text: `Oi! Passando pra te avisar com transparência: a cozinha pegou um pico agora e seu pedido vai levar cerca de 10 minutinhos a mais pra sair bem quentinho e caprichado. Agradeço demais a compreensão!`,
      },
      {
        id: 'pos_almoco',
        title: '3. Pós-Almoço Gentil (Sem Spam)',
        subtitle: '1 única mensagem respeitosa para fidelizar',
        text: `Oi! Tudo certinho com o seu almoço hoje? Espero que tenha gostado do tempero! Quando quiser repetir, é só pedir em 1 toque pelo nosso App. Bom restante de dia!`,
      },
    ],
    [storeName]
  );

  const copyReply = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-xl border border-[#2c1a11]/12 bg-[#faf8f4] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#f3eee5] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <MessageCircle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#2c1a11] truncate">
              3 Respostas Serenas de WhatsApp (Confiança &amp; Zero Spam)
            </p>
            <p className="text-[11px] text-[#6b5645] truncate">
              Confirmação carinhosa · Aviso honesto de atraso · Pós-almoço gentil em 1 clique
            </p>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-[#6b5645] shrink-0" /> : <ChevronDown className="w-4 h-4 text-[#6b5645] shrink-0" />}
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#2c1a11]/10 bg-white grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {replies.map((reply) => {
            const isCopied = copiedId === reply.id;
            return (
              <div
                key={reply.id}
                className="rounded-lg border border-[#2c1a11]/10 bg-[#faf8f4] p-3 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <p className="text-xs font-extrabold text-[#2c1a11]">{reply.title}</p>
                  <p className="text-[11px] text-[#7a6350] mb-2">{reply.subtitle}</p>
                  <p className="text-xs text-[#3b281c] leading-relaxed bg-white p-2.5 rounded-md border border-[#2c1a11]/8">
                    {reply.text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyReply(reply.id, reply.text)}
                  className={`h-8 w-full rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    isCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#2c1a11] hover:bg-[#3f2619] text-[#f5efe6]'
                  }`}
                >
                  {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {isCopied ? 'Copiado! Só colar no Zap' : 'Copiar Mensagem'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * ENTIDADES 05 & 07 — PAINEL ADM ("LAGOM" 4 NÚMEROS + PICO + SUSTENTABILIDADE R$ 0)
 * ============================================================================ */

interface AdminLagomBriefProps {
  todayOrdersCount: number;
  todayRevenue: number;
  avgTicket: number;
  topDishLabel: string;
  topDishQty: number;
  onOpenCashierTools?: () => void;
}

export const AdminLagomDailyBriefAndPeakAlert: React.FC<AdminLagomBriefProps> = ({
  todayOrdersCount,
  todayRevenue,
  avgTicket,
  topDishLabel,
  topDishQty,
  onOpenCashierTools,
}) => {
  const dayOfWeek = new Date().getDay(); // 0=Dom, 5=Sex, 6=Sab
  const peakBanner =
    dayOfWeek === 5
      ? {
          title: 'Dia de Pico: Sexta de Feijoada',
          detail: 'Confirme estoque de acompanhamentos, embalagens extras e troco antes das 10:30.',
          tone: 'amber' as const,
        }
      : dayOfWeek === 6
      ? {
          title: 'Dia de Pico: Sábado de Almoço Cheio',
          detail: 'Revise motoboys de plantão e ative o ritmo calmo de entrega se a fila passar de 8 pedidos.',
          tone: 'amber' as const,
        }
      : dayOfWeek === 0
      ? {
          title: 'Domingo de Descanso (Friluftsliv)',
          detail: 'Dia de recarregar energias e revisar compras da segunda com tranquilidade.',
          tone: 'emerald' as const,
        }
      : null;

  return (
    <div className="space-y-3">
      {/* Resumo Lagom — 4 Números Essenciais */}
      <div className="rounded-xl border border-[#2c1a11]/12 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#2c1a11] text-[#f5efe6] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2c1a11]">
                Resumo Diário &ldquo;Lagom&rdquo; — 4 Números Essenciais
              </h3>
              <p className="text-[11px] text-[#6b5645]">
                Clareza total sem poluição de gráficos: só o que decide o seu dia
              </p>
            </div>
          </div>
          {onOpenCashierTools && (
            <button
              type="button"
              onClick={onOpenCashierTools}
              className="h-8 px-3 rounded-lg bg-[#2c1a11] hover:bg-[#3f2619] text-[#f5efe6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Abrir Caixa &amp; Notas
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-lg border border-[#2c1a11]/10 bg-[#faf8f4] p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7a6350]">Pedidos no Período</p>
            <p className="text-xl font-black text-[#2c1a11] tabular-nums mt-0.5">{todayOrdersCount}</p>
          </div>
          <div className="rounded-lg border border-[#2c1a11]/10 bg-[#faf8f4] p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7a6350]">Faturamento Bruto</p>
            <p className="text-xl font-black text-emerald-700 tabular-nums mt-0.5">{formatBRL(todayRevenue)}</p>
          </div>
          <div className="rounded-lg border border-[#2c1a11]/10 bg-[#faf8f4] p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7a6350]">Ticket Médio</p>
            <p className="text-xl font-black text-[#2c1a11] tabular-nums mt-0.5">{formatBRL(avgTicket)}</p>
          </div>
          <div className="rounded-lg border border-[#2c1a11]/10 bg-[#faf8f4] p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7a6350]">Prato Campeão</p>
            <p className="text-sm font-black text-[#2c1a11] truncate mt-1" title={topDishLabel}>
              {topDishLabel || 'Aguardando pedidos'}
            </p>
            {topDishQty > 0 && (
              <p className="text-[11px] font-bold text-[#6b5645] tabular-nums">{topDishQty} saídas</p>
            )}
          </div>
        </div>

        {peakBanner && (
          <div
            className={`rounded-lg px-3 py-2.5 border flex items-start gap-2.5 ${
              peakBanner.tone === 'amber'
                ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            }`}
          >
            <Flame className={`w-4 h-4 mt-0.5 shrink-0 ${peakBanner.tone === 'amber' ? 'text-amber-600' : 'text-emerald-600'}`} />
            <div className="text-xs leading-snug">
              <span className="font-extrabold">{peakBanner.title}: </span>
              <span>{peakBanner.detail}</span>
            </div>
          </div>
        )}

        {/* Entidade 07 — Economia & Sustentabilidade Digital R$ 0 */}
        <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-950">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            Operação Enxuta &amp; Sustentável (Custo Extra R$ 0):
          </span>
          <span className="text-emerald-900">
            Caixa, Notas, Checklists e Fotos em WebP rodam 100% no aparelho · Zero taxa por pedido
          </span>
        </div>
      </div>
    </div>
  );
};
