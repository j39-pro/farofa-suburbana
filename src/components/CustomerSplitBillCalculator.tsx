import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  ChevronDown,
  Copy,
  CreditCard,
  Divide,
  MessageCircle,
  Plus,
  QrCode,
  RotateCcw,
  ShoppingBag,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatBRL } from '../data/catalog';

type CustomerSplitMode = 'by_person' | 'by_method';
type PaymentMethodKey = 'pix' | 'dinheiro' | 'credito' | 'debito' | 'voucher';

interface PersonSplitRow {
  id: string;
  name: string;
  method: PaymentMethodKey;
  amount: string;
}

interface CustomerSplitBillCalculatorProps {
  cartSubtotal?: number;
  storeName?: string;
}

const METHOD_LABELS: Record<PaymentMethodKey, string> = {
  pix: 'PIX',
  dinheiro: 'Dinheiro',
  credito: 'Crédito',
  debito: 'Débito',
  voucher: 'Voucher',
};

const CARD_SUBMETHODS: PaymentMethodKey[] = ['credito', 'debito', 'voucher'];

function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;
  const normalized =
    cleaned.includes(',') && cleaned.includes('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100) / 100;
}

function formatInputValue(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  return value.toFixed(2).replace('.', ',');
}

function createInitialPeople(): PersonSplitRow[] {
  return [
    { id: 'p-1', name: 'Pessoa 1', method: 'pix', amount: '' },
    { id: 'p-2', name: 'Pessoa 2', method: 'pix', amount: '' },
  ];
}

export const CustomerSplitBillCalculator: React.FC<CustomerSplitBillCalculatorProps> = ({
  cartSubtotal = 0,
  storeName = 'Farofa Suburbana',
}) => {
  const [billInput, setBillInput] = useState<string>(() =>
    cartSubtotal > 0 ? formatInputValue(cartSubtotal) : ''
  );
  const [mode, setMode] = useState<CustomerSplitMode>('by_person');

  // Mode 1: Por Pessoa
  const [people, setPeople] = useState<PersonSplitRow[]>(createInitialPeople);

  // Mode 2: Por Forma (click-to-open boxes)
  const [openMethods, setOpenMethods] = useState<PaymentMethodKey[]>([]);
  const [methodAmounts, setMethodAmounts] = useState<Partial<Record<PaymentMethodKey, string>>>({});
  const [showCardChoices, setShowCardChoices] = useState(false);

  const [copiedFeedback, setCopiedFeedback] = useState(false);

  const billTotal = useMemo(() => parseAmount(billInput), [billInput]);

  const summary = useMemo(() => {
    let totalEntered = 0;
    let cashEntered = 0;

    if (mode === 'by_person') {
      for (const person of people) {
        const val = parseAmount(person.amount);
        totalEntered += val;
        if (person.method === 'dinheiro') cashEntered += val;
      }
    } else {
      for (const method of openMethods) {
        const val = parseAmount(methodAmounts[method] ?? '');
        totalEntered += val;
        if (method === 'dinheiro') cashEntered += val;
      }
    }

    totalEntered = Math.round(totalEntered * 100) / 100;
    cashEntered = Math.round(cashEntered * 100) / 100;

    const diff = Math.round((totalEntered - billTotal) * 100) / 100;
    const remaining = diff < -0.005 ? Math.abs(diff) : 0;
    const excess = diff > 0.005 ? diff : 0;
    const isCashChange = excess > 0 && cashEntered >= excess - 0.005;
    const isExact = billTotal > 0 && Math.abs(diff) <= 0.005;

    return {
      totalEntered,
      cashEntered,
      remaining,
      excess,
      isCashChange,
      isExact,
    };
  }, [billTotal, mode, people, openMethods, methodAmounts]);

  const handleUseCartSubtotal = () => {
    if (cartSubtotal <= 0) return;
    setBillInput(formatInputValue(cartSubtotal));
  };

  const handleResetAll = () => {
    setBillInput('');
    setPeople(createInitialPeople());
    setOpenMethods([]);
    setMethodAmounts({});
    setShowCardChoices(false);
  };

  // --- Por Pessoa handlers ---
  const handleAddPerson = () => {
    setPeople((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}-${prev.length + 1}`,
        name: `Pessoa ${prev.length + 1}`,
        method: 'pix',
        amount: '',
      },
    ]);
  };

  const handleRemovePerson = (id: string) => {
    setPeople((prev) => (prev.length <= 1 ? prev : prev.filter((item) => item.id !== id)));
  };

  const handleUpdatePerson = (id: string, patch: Partial<PersonSplitRow>) => {
    setPeople((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleSplitEqually = () => {
    if (billTotal <= 0 || people.length === 0) return;
    const totalCents = Math.round(billTotal * 100);
    const baseCents = Math.floor(totalCents / people.length);
    const remainderCents = totalCents - baseCents * people.length;

    setPeople((prev) =>
      prev.map((person, index) => {
        const shareCents = baseCents + (index < remainderCents ? 1 : 0);
        return {
          ...person,
          amount: formatInputValue(shareCents / 100),
        };
      })
    );
  };

  const handleCompletePerson = (id: string) => {
    if (billTotal <= 0) return;
    const othersTotal = people.reduce(
      (acc, p) => (p.id === id ? acc : acc + parseAmount(p.amount)),
      0
    );
    const needed = Math.round((billTotal - othersTotal) * 100) / 100;
    if (needed <= 0) return;
    handleUpdatePerson(id, { amount: formatInputValue(needed) });
  };

  // --- Por Forma handlers ---
  const handleToggleMethod = (method: PaymentMethodKey) => {
    setOpenMethods((prev) => {
      if (prev.includes(method)) {
        return prev.filter((m) => m !== method);
      }
      return [...prev, method];
    });
    if (CARD_SUBMETHODS.includes(method)) {
      setShowCardChoices(false);
    }
  };

  const handleRemoveMethod = (method: PaymentMethodKey) => {
    setOpenMethods((prev) => prev.filter((m) => m !== method));
    setMethodAmounts((prev) => {
      const next = { ...prev };
      delete next[method];
      return next;
    });
  };

  const handleCompleteMethod = (method: PaymentMethodKey) => {
    if (billTotal <= 0) return;
    const othersTotal = openMethods.reduce(
      (acc, m) => (m === method ? acc : acc + parseAmount(methodAmounts[m] ?? '')),
      0
    );
    const needed = Math.round((billTotal - othersTotal) * 100) / 100;
    if (needed <= 0) return;
    setMethodAmounts((prev) => ({
      ...prev,
      [method]: formatInputValue(needed),
    }));
  };

  const buildShareText = (): string => {
    const lines: string[] = [];
    lines.push(`*Divisão da Conta — ${storeName}*`);
    if (billTotal > 0) {
      lines.push(`Total da conta: *${formatBRL(billTotal)}*`);
    }
    lines.push('');

    if (mode === 'by_person') {
      const activePeople = people.filter((p) => parseAmount(p.amount) > 0);
      if (activePeople.length > 0) {
        for (const p of activePeople) {
          const val = parseAmount(p.amount);
          const label = p.name.trim() || 'Pessoa';
          lines.push(`• ${label} (${METHOD_LABELS[p.method]}): *${formatBRL(val)}*`);
        }
      } else {
        lines.push('Nenhum valor informado ainda.');
      }
    } else {
      const activeMethods = openMethods.filter((m) => parseAmount(methodAmounts[m] ?? '') > 0);
      if (activeMethods.length > 0) {
        for (const m of activeMethods) {
          lines.push(`• ${METHOD_LABELS[m]}: *${formatBRL(parseAmount(methodAmounts[m] ?? ''))}*`);
        }
      } else {
        lines.push('Nenhuma forma informada ainda.');
      }
    }

    lines.push('');
    lines.push(`Total separado: ${formatBRL(summary.totalEntered)}`);
    if (summary.remaining > 0) {
      lines.push(`Falta completar: *${formatBRL(summary.remaining)}*`);
    } else if (summary.excess > 0) {
      lines.push(
        summary.isCashChange
          ? `Troco estimado no dinheiro: *${formatBRL(summary.excess)}*`
          : `Passou do total: *${formatBRL(summary.excess)}*`
      );
    } else if (summary.isExact) {
      lines.push('Conta fechada certinha!');
    }

    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    const text = buildShareText();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedFeedback(true);
      window.setTimeout(() => setCopiedFeedback(false), 2000);
    } catch {
      // ignore clipboard errors silently
    }
  };

  const handleSendWhatsApp = () => {
    const text = buildShareText();
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hasAnyData =
    billInput.trim() !== '' ||
    people.some((p) => p.amount.trim() !== '') ||
    openMethods.length > 0;

  const hasCardMethodOpen = CARD_SUBMETHODS.some((m) => openMethods.includes(m));

  return (
    <div className="rounded-[14px] border border-[#2D1C15]/12 bg-[#FAF6EA] p-3 space-y-3">
      {/* Step 1: Valor da Conta */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="customer-split-bill-total"
            className="font-brand-sans text-[11px] font-extrabold uppercase tracking-wider text-[#4F362B]"
          >
            1 · Valor da conta
          </label>
          <div className="flex items-center gap-1.5">
            {cartSubtotal > 0 && Math.abs(billTotal - cartSubtotal) > 0.005 && (
              <button
                type="button"
                onClick={handleUseCartSubtotal}
                className="min-h-[28px] px-2 py-0.5 rounded-[7px] bg-[#3E482A] text-[#FAF6EA] font-brand-sans text-[10.5px] font-bold inline-flex items-center gap-1 hover:bg-[#4B5734] transition-colors"
              >
                <ShoppingBag className="w-3 h-3 shrink-0" />
                <span>Sacola ({formatBRL(cartSubtotal)})</span>
              </button>
            )}
            {hasAnyData && (
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-[28px] px-2 py-0.5 rounded-[7px] bg-[#FFFFFF] border border-[#2D1C15]/12 text-[#6B4D3E] hover:text-[#2D1C15] font-brand-sans text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors"
                title="Limpar valores"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span>Limpar</span>
              </button>
            )}
          </div>
        </div>

        <div className="relative flex items-center">
          <span className="absolute left-3 font-brand-sans text-sm font-extrabold text-[#6B4D3E] pointer-events-none">
            R$
          </span>
          <input
            id="customer-split-bill-total"
            type="text"
            inputMode="decimal"
            value={billInput}
            onChange={(e) => setBillInput(e.target.value)}
            placeholder="0,00"
            className="w-full min-h-[44px] pl-10 pr-3 rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/16 text-[#2D1C15] font-brand-sans font-extrabold text-lg tabular-nums focus:outline-none focus:border-[#3E482A] focus:ring-2 focus:ring-[#3E482A]/15"
          />
        </div>
      </div>

      {/* Step 2: Como separar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-brand-sans text-[11px] font-extrabold uppercase tracking-wider text-[#4F362B]">
            2 · Como separar
          </span>
        </div>

        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-[#EFE6D8] border border-[#2D1C15]/8"
          role="tablist"
          aria-label="Modo de separação"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'by_person'}
            onClick={() => setMode('by_person')}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-[8px] font-brand-sans text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mode === 'by_person'
                ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>Por Pessoa</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'by_method'}
            onClick={() => setMode('by_method')}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-[8px] font-brand-sans text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mode === 'by_method'
                ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs'
                : 'text-[#4F362B] hover:bg-[#FFFFFF]/60'
            }`}
          >
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            <span>Por Forma</span>
          </button>
        </div>

        {mode === 'by_person' ? (
          <div className="space-y-2">
            {/* Equal split & add person actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSplitEqually}
                disabled={billTotal <= 0}
                className="min-h-[36px] px-2.5 py-1.5 rounded-[9px] bg-[#3E482A] text-[#FAF6EA] disabled:opacity-45 font-brand-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#4B5734] transition-colors"
              >
                <Divide className="w-3.5 h-3.5 shrink-0" />
                <span>Dividir Igual</span>
              </button>
              <button
                type="button"
                onClick={handleAddPerson}
                className="min-h-[36px] px-2.5 py-1.5 rounded-[9px] bg-[#FFFFFF] border border-[#2D1C15]/16 text-[#2D1C15] hover:bg-[#F5EDE3] font-brand-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Pessoa</span>
              </button>
            </div>

            {/* People rows */}
            <div className="space-y-1.5">
              {people.map((person, index) => (
                <div
                  key={person.id}
                  className="rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/12 p-2 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={person.name}
                      onChange={(e) =>
                        handleUpdatePerson(person.id, { name: e.target.value })
                      }
                      placeholder={`Pessoa ${index + 1}`}
                      aria-label={`Nome da pessoa ${index + 1}`}
                      className="flex-1 min-w-0 min-h-[34px] px-2.5 rounded-[8px] bg-[#FAF6EA] border border-[#2D1C15]/10 text-[#2D1C15] font-brand-sans text-xs font-bold focus:outline-none focus:border-[#3E482A]"
                    />
                    <select
                      value={person.method}
                      onChange={(e) =>
                        handleUpdatePerson(person.id, {
                          method: e.target.value as PaymentMethodKey,
                        })
                      }
                      aria-label={`Forma de pagamento de ${person.name || `Pessoa ${index + 1}`}`}
                      className="min-h-[34px] px-2 rounded-[8px] bg-[#FAF6EA] border border-[#2D1C15]/10 text-[#2D1C15] font-brand-sans text-xs font-bold focus:outline-none focus:border-[#3E482A]"
                    >
                      <option value="pix">PIX</option>
                      <option value="dinheiro">Dinheiro</option>
                      <option value="credito">Crédito</option>
                      <option value="debito">Débito</option>
                      <option value="voucher">Voucher</option>
                    </select>
                    {people.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePerson(person.id)}
                        aria-label={`Remover ${person.name || `Pessoa ${index + 1}`}`}
                        className="w-8 h-8 rounded-[8px] text-[#6B4D3E] hover:bg-[#F5EDE3] hover:text-[#2D1C15] flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1 flex items-center">
                      <span className="absolute left-2.5 font-brand-sans text-xs font-bold text-[#6B4D3E] pointer-events-none">
                        R$
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={person.amount}
                        onChange={(e) =>
                          handleUpdatePerson(person.id, { amount: e.target.value })
                        }
                        placeholder="0,00"
                        aria-label={`Valor de ${person.name || `Pessoa ${index + 1}`}`}
                        className="w-full min-h-[36px] pl-8 pr-2.5 rounded-[8px] bg-[#FAF6EA] border border-[#2D1C15]/12 text-[#2D1C15] font-brand-sans text-sm font-extrabold tabular-nums focus:outline-none focus:border-[#3E482A]"
                      />
                    </div>
                    {summary.remaining > 0 && (
                      <button
                        type="button"
                        onClick={() => handleCompletePerson(person.id)}
                        className="min-h-[36px] px-2.5 rounded-[8px] bg-[#F0B41E]/25 hover:bg-[#F0B41E]/40 text-[#2D1C15] font-brand-sans text-[11px] font-bold whitespace-nowrap transition-colors"
                      >
                        Completar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Click-to-open payment method buttons */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleToggleMethod('pix')}
                aria-pressed={openMethods.includes('pix')}
                className={`min-h-[38px] px-2 py-1.5 rounded-[9px] border font-brand-sans text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  openMethods.includes('pix')
                    ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                    : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#F5EDE3]'
                }`}
              >
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span>PIX</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleMethod('dinheiro')}
                aria-pressed={openMethods.includes('dinheiro')}
                className={`min-h-[38px] px-2 py-1.5 rounded-[9px] border font-brand-sans text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  openMethods.includes('dinheiro')
                    ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                    : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#F5EDE3]'
                }`}
              >
                <Banknote className="w-3.5 h-3.5 shrink-0" />
                <span>Dinheiro</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCardChoices((prev) => !prev)}
                aria-expanded={showCardChoices}
                className={`min-h-[38px] px-2 py-1.5 rounded-[9px] border font-brand-sans text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                  showCardChoices || hasCardMethodOpen
                    ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                    : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#F5EDE3]'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5 shrink-0" />
                <span>Cartão</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    showCardChoices ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {showCardChoices && (
              <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-[9px] bg-[#EFE6D8] border border-[#2D1C15]/10">
                {CARD_SUBMETHODS.map((sub) => {
                  const active = openMethods.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => handleToggleMethod(sub)}
                      aria-pressed={active}
                      className={`min-h-[34px] px-2 py-1 rounded-[7px] font-brand-sans text-xs font-bold transition-colors ${
                        active
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FFFFFF] text-[#2D1C15] hover:bg-[#FAF6EA]'
                      }`}
                    >
                      {METHOD_LABELS[sub]}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Opened method boxes */}
            {openMethods.length === 0 ? (
              <p className="font-brand-sans text-xs text-[#6B4D3E] text-center py-2">
                Toque em PIX, Dinheiro ou Cartão acima para informar quanto vai em cada forma.
              </p>
            ) : (
              <div className="space-y-1.5">
                {openMethods.map((method) => (
                  <div
                    key={method}
                    className="rounded-[10px] bg-[#FFFFFF] border border-[#2D1C15]/12 p-2 flex items-center gap-2"
                  >
                    <span className="min-w-[66px] font-brand-sans text-xs font-extrabold text-[#2D1C15]">
                      {METHOD_LABELS[method]}
                    </span>
                    <div className="relative flex-1 flex items-center">
                      <span className="absolute left-2.5 font-brand-sans text-xs font-bold text-[#6B4D3E] pointer-events-none">
                        R$
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={methodAmounts[method] ?? ''}
                        onChange={(e) =>
                          setMethodAmounts((prev) => ({
                            ...prev,
                            [method]: e.target.value,
                          }))
                        }
                        placeholder="0,00"
                        aria-label={`Valor em ${METHOD_LABELS[method]}`}
                        className="w-full min-h-[36px] pl-8 pr-2.5 rounded-[8px] bg-[#FAF6EA] border border-[#2D1C15]/12 text-[#2D1C15] font-brand-sans text-sm font-extrabold tabular-nums focus:outline-none focus:border-[#3E482A]"
                      />
                    </div>
                    {summary.remaining > 0 && (
                      <button
                        type="button"
                        onClick={() => handleCompleteMethod(method)}
                        className="min-h-[36px] px-2.5 rounded-[8px] bg-[#F0B41E]/25 hover:bg-[#F0B41E]/40 text-[#2D1C15] font-brand-sans text-[11px] font-bold whitespace-nowrap transition-colors"
                      >
                        Completar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveMethod(method)}
                      aria-label={`Remover ${METHOD_LABELS[method]}`}
                      className="w-8 h-8 rounded-[8px] text-[#6B4D3E] hover:bg-[#F5EDE3] hover:text-[#2D1C15] flex items-center justify-center shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Step 3: Resumo claro */}
      <div
        className={`rounded-[12px] p-3 border transition-colors ${
          summary.isExact || (summary.excess > 0 && summary.isCashChange)
            ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#2D1C15]'
            : summary.remaining > 0 || (summary.excess > 0 && !summary.isCashChange)
            ? 'bg-[#FDF4DC] border-[#D99B16]/40 text-[#2D1C15]'
            : 'bg-[#FFFFFF] border-[#2D1C15]/10 text-[#2D1C15]'
        }`}
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-brand-sans text-[11px] font-extrabold uppercase tracking-wider text-[#4F362B]">
            {billTotal <= 0
              ? 'Total somado'
              : summary.isExact
              ? 'Conta fechada!'
              : summary.remaining > 0
              ? 'Falta completar'
              : summary.isCashChange
              ? 'Troco estimado'
              : 'Passou do total'}
          </span>
          <span className="font-brand-sans text-lg font-extrabold tabular-nums text-[#2D1C15]">
            {billTotal <= 0
              ? formatBRL(summary.totalEntered)
              : summary.isExact
              ? formatBRL(billTotal)
              : summary.remaining > 0
              ? formatBRL(summary.remaining)
              : formatBRL(summary.excess)}
          </span>
        </div>

        {billTotal > 0 && (
          <div className="mt-1 pt-1.5 border-t border-[#2D1C15]/10 flex items-center justify-between text-[11px] font-brand-sans font-semibold text-[#6B4D3E] tabular-nums">
            <span>Informado: {formatBRL(summary.totalEntered)}</span>
            <span>Conta: {formatBRL(billTotal)}</span>
          </div>
        )}
      </div>

      {/* Share / Copy Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleCopySummary}
          disabled={summary.totalEntered <= 0 && billTotal <= 0}
          className="min-h-[38px] px-3 py-1.5 rounded-[9px] bg-[#FFFFFF] border border-[#2D1C15]/16 text-[#2D1C15] hover:bg-[#F5EDE3] disabled:opacity-45 font-brand-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          {copiedFeedback ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Copiado!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>Copiar resumo</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleSendWhatsApp}
          disabled={summary.totalEntered <= 0 && billTotal <= 0}
          className="min-h-[38px] px-3 py-1.5 rounded-[9px] bg-[#3E482A] text-[#FAF6EA] hover:bg-[#4B5734] disabled:opacity-45 font-brand-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
          <span>WhatsApp</span>
        </button>
      </div>
    </div>
  );
};
