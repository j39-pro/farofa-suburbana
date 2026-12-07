import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageCircle,
  Star,
  Trash2,
  Trophy,
  UtensilsCrossed,
} from 'lucide-react';
import {
  CommunityWinnerShowcase,
  DishSuggestion,
  DishSuggestionStatus,
  StoreSettings,
} from '../../types/order';
import {
  deleteDishSuggestion,
  extractPublicFirstName,
  formatSuggestionCycleLabel,
  getCurrentSuggestionCycleKey,
  saveCommunityWinner,
  subscribeCommunityWinner,
  updateDishSuggestionStatus,
} from '../../services/firestoreService';
import { SubsectionJumpBar } from './SubsectionJumpBar';

interface AdminDishSuggestionsTabProps {
  suggestions: DishSuggestion[];
  storeSettings: StoreSettings;
  currentUserUid?: string;
}

const STATUS_META: Record<
  DishSuggestionStatus,
  { label: string; badgeClass: string }
> = {
  pendente: {
    label: 'Em avaliação',
    badgeClass: 'bg-[#F8F2EA] text-[#2D1C15] border-[#2D1C15]/15',
  },
  destaque: {
    label: 'Finalista / Destaque',
    badgeClass: 'bg-[#EEF3EB] text-[#3E482A] border-[#3E482A]/30',
  },
  vencedora: {
    label: 'Vencedora do Mês (Prêmio Liberado)',
    badgeClass: 'bg-[#F0B41E] text-[#2D1C15] border-[#2D1C15]/25',
  },
  premio_entregue: {
    label: 'Prêmio Entregue',
    badgeClass: 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]',
  },
  arquivada: {
    label: 'Arquivada',
    badgeClass: 'bg-[#FFFFFF] text-[#6B4D3E] border-[#2D1C15]/12',
  },
};

export const AdminDishSuggestionsTab: React.FC<AdminDishSuggestionsTabProps> = ({
  suggestions,
  storeSettings,
  currentUserUid,
}) => {
  const currentCycle = getCurrentSuggestionCycleKey();
  const [activeSection, setActiveSection] = useState<'sug-regras' | 'sug-lista' | ''>(
    'sug-regras'
  );
  const [selectedCycle, setSelectedCycle] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | DishSuggestionStatus>('todos');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showcaseBusy, setShowcaseBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [communityWinner, setCommunityWinner] = useState<CommunityWinnerShowcase | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeCommunityWinner((winner) => {
      setCommunityWinner(winner);
    });
    return () => unsubscribe();
  }, []);

  const availableCycles = useMemo(() => {
    const set = new Set<string>([currentCycle]);
    suggestions.forEach((s) => {
      if (s.cycleKey) set.add(s.cycleKey);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [suggestions, currentCycle]);

  const filtered = useMemo(() => {
    return suggestions.filter((s) => {
      if (selectedCycle !== 'todos' && s.cycleKey !== selectedCycle) return false;
      if (statusFilter !== 'todos' && s.status !== statusFilter) return false;
      return true;
    });
  }, [suggestions, selectedCycle, statusFilter]);

  const pendingCount = useMemo(
    () => suggestions.filter((s) => s.status === 'pendente').length,
    [suggestions]
  );
  const winnerCount = useMemo(
    () => suggestions.filter((s) => s.status === 'vencedora' || s.status === 'premio_entregue').length,
    [suggestions]
  );

  const publishToStorefront = async (item: DishSuggestion) => {
    const payload: CommunityWinnerShowcase = {
      active: true,
      dishName: item.dishName,
      firstName: extractPublicFirstName(item.customerName),
      neighborhood: item.neighborhood,
      cycleKey: item.cycleKey,
      suggestionId: item.id,
    };
    await saveCommunityWinner(payload, currentUserUid);
  };

  const handleHideFromStorefront = async () => {
    setShowcaseBusy(true);
    setFeedback(null);
    try {
      await saveCommunityWinner(null, currentUserUid);
      setFeedback({
        type: 'ok',
        text: 'Selo comunitário ocultado da vitrine do cardápio.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível ocultar o selo comunitário agora.',
      });
    } finally {
      setShowcaseBusy(false);
    }
  };

  const handlePublishOnly = async (item: DishSuggestion) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      await publishToStorefront(item);
      setFeedback({
        type: 'ok',
        text: `Selo "${item.dishName}" publicado na vitrine com o primeiro nome "${extractPublicFirstName(item.customerName)}" (sem expor dados pessoais).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível publicar na vitrine. Tente novamente.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateStatus = async (
    item: DishSuggestion,
    nextStatus: DishSuggestionStatus
  ) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const note =
        noteDrafts[item.id] !== undefined ? noteDrafts[item.id] : item.adminNote;
      await updateDishSuggestionStatus(item.id, nextStatus, note);

      if (nextStatus === 'vencedora') {
        await publishToStorefront(item);
        setFeedback({
          type: 'ok',
          text: `"${item.dishName}" escolhida como Vencedora e publicada automaticamente no Selo Comunitário da Vitrine (${extractPublicFirstName(item.customerName)}${item.neighborhood ? ` · ${item.neighborhood}` : ''}).`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text: `Sugestão "${item.dishName}" atualizada para: ${STATUS_META[nextStatus].label}.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível atualizar esta sugestão. Tente novamente.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      await deleteDishSuggestion(id);
      if (communityWinner?.suggestionId === id) {
        await saveCommunityWinner(null, currentUserUid);
      }
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: 'Sugestão removida.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível remover esta sugestão.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const buildWinnerWhatsappHref = (item: DishSuggestion): string | null => {
    const digits = (item.customerPhone || '').replace(/\D/g, '');
    if (digits.length < 10) return null;
    const phone = digits.startsWith('55') ? digits : `55${digits}`;
    const cycleLabel = formatSuggestionCycleLabel(item.cycleKey);
    const msg = [
      `Olá ${item.customerName}! Aqui é da *${storeSettings.storeName}*!`,
      `Parabéns! Sua sugestão de prato *"${item.dishName}"* foi a *VENCEDORA* do ciclo de ${cycleLabel}!`,
      `Na compra de *1 prato (refeição)*, você ganha *1 Porção Padrão + 1 Bebida Lata 350ml* por nossa conta (mesma regra do presente de aniversariante · validade de 7 dias para retirar ou pedir).`,
      `Responda esta mensagem para combinarmos o dia do seu prêmio!`,
    ].join('\n\n');
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-4">
      <SubsectionJumpBar
        title="Sugestões de Pratos"
        activeId={activeSection}
        allowCollapseActive
        onSelect={(id) => setActiveSection(id as 'sug-regras' | 'sug-lista' | '')}
        items={[
          { id: 'sug-regras', label: 'Resumo & Selo Vitrine' },
          {
            id: 'sug-lista',
            label: 'Lista & Curadoria',
            count: suggestions.length,
            badge: pendingCount > 0 ? `${pendingCount} pend.` : undefined,
            tone: pendingCount > 0 ? 'alert' : 'default',
          },
        ]}
      />

      {/* Shielded Campaign Summary Card */}
      {activeSection === 'sug-regras' && (
      <section
        id="sug-regras"
        className="scroll-mt-4 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-brand-impact text-xl sm:text-2xl tracking-wide text-[#2D1C15] uppercase flex items-center gap-2">
              <Award className="w-5 h-5 text-[#3E482A]" />
              <span>Sugestões de Pratos · Curadoria Mensal</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#6B4D3E]">
              Clientes autenticados podem sugerir <strong>1 prato por mês</strong> em Favoritos. Regra do prêmio (igual ao aniversariante):{' '}
              <strong>na compra de 1 prato (refeição), ganha 1 Porção Padrão + 1 Bebida Lata 350ml</strong>. Ao escolher a{' '}
              <strong>Vencedora do Mês</strong>, o selo comunitário é publicado na vitrine apenas com o{' '}
              <strong>primeiro nome + bairro</strong> (zero dados pessoais expostos).
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 w-full sm:w-auto sm:min-w-[290px]">
            <div className="px-3 py-2 rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/10 text-center">
              <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">Total</p>
              <p className="font-price text-lg font-extrabold text-[#2D1C15]">{suggestions.length}</p>
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#FAF6EA] border border-[#F0B41E]/50 text-center">
              <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">Pendentes</p>
              <p className="font-price text-lg font-extrabold text-[#2D1C15]">{pendingCount}</p>
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/25 text-center">
              <p className="text-[10px] font-bold uppercase text-[#3E482A]">Vencedoras</p>
              <p className="font-price text-lg font-extrabold text-[#3E482A]">{winnerCount}</p>
            </div>
          </div>
        </div>

        {/* Active Storefront Community Seal Banner */}
        <div
          className={`rounded-lg p-3.5 border flex flex-wrap items-center justify-between gap-3 ${
            communityWinner?.active
              ? 'bg-[#FBF7F0] border-[#F0B41E]/65'
              : 'bg-[#F8F2EA]/60 border-[#2D1C15]/10'
          }`}
        >
          <div className="space-y-0.5 min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#3E482A] flex items-center gap-1.5">
              {communityWinner?.active ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>Selo Comunitário Ativo na Vitrine (Cardápio Principal)</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-[#6B4D3E]" />
                  <span>Selo Comunitário Oculto na Vitrine</span>
                </>
              )}
            </p>
            {communityWinner?.active ? (
              <p className="text-xs sm:text-sm text-[#2D1C15]">
                <strong>{communityWinner.dishName}</strong> — ideia de{' '}
                <strong>{communityWinner.firstName}</strong>
                {communityWinner.neighborhood ? ` (${communityWinner.neighborhood})` : ''} ·{' '}
                <span className="text-[#6B4D3E]">
                  {formatSuggestionCycleLabel(communityWinner.cycleKey)}
                </span>
              </p>
            ) : (
              <p className="text-xs text-[#6B4D3E]">
                Nenhum prato em destaque agora. Escolha uma sugestão vencedora abaixo para ativar o selo automaticamente.
              </p>
            )}
          </div>

          {communityWinner?.active && (
            <button
              type="button"
              disabled={showcaseBusy}
              onClick={() => void handleHideFromStorefront()}
              className="min-h-[44px] px-3.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/20 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
            >
              <EyeOff className="w-4 h-4 text-[#6B4D3E]" />
              <span>{showcaseBusy ? 'Ocultando...' : 'Ocultar da Vitrine'}</span>
            </button>
          )}
        </div>
      </section>
      )}

      {feedback && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border border-red-300 text-red-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="min-h-[44px] px-2 text-xs underline"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Filters & Suggestions List */}
      {activeSection === 'sug-lista' && (
      <>
      <section
        id="sug-filtros"
        className="scroll-mt-4 bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3.5 space-y-2.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="sug-cycle-select" className="text-xs font-bold text-[#6B4D3E] uppercase">
            Ciclo:
          </label>
          <select
            id="sug-cycle-select"
            value={selectedCycle}
            onChange={(e) => setSelectedCycle(e.target.value)}
            className="min-h-[44px] rounded-md bg-[#F8F2EA] border border-[#2D1C15]/15 px-3 text-xs sm:text-sm font-semibold text-[#2D1C15]"
          >
            <option value="todos">Todos os ciclos ({suggestions.length})</option>
            {availableCycles.map((cycle) => (
              <option key={cycle} value={cycle}>
                {formatSuggestionCycleLabel(cycle)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {(
            [
              { id: 'todos', label: 'Todas' },
              { id: 'pendente', label: 'Em avaliação' },
              { id: 'destaque', label: 'Finalistas' },
              { id: 'vencedora', label: 'Vencedoras' },
              { id: 'premio_entregue', label: 'Entregues' },
              { id: 'arquivada', label: 'Arquivadas' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`w-full min-w-0 min-h-[44px] px-2.5 py-1.5 rounded-[3px] text-xs font-semibold leading-tight flex items-center justify-center text-center transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                  : 'bg-[#F8F2EA] text-[#2D1C15] hover:bg-[#EFE7DC] border border-[#2D1C15]/12'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Suggestions List */}
      <section id="sug-lista" className="scroll-mt-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-8 text-center space-y-2">
            <UtensilsCrossed className="w-8 h-8 text-[#6B4D3E]/50 mx-auto" />
            <p className="text-sm font-bold text-[#2D1C15]">
              Nenhuma sugestão encontrada neste filtro.
            </p>
            <p className="text-xs text-[#6B4D3E]">
              Assim que clientes enviarem sugestões de pratos pela aba Favoritos, elas aparecem aqui em tempo real.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const meta = STATUS_META[item.status];
            const waHref = buildWinnerWhatsappHref(item);
            const noteVal =
              noteDrafts[item.id] !== undefined ? noteDrafts[item.id] : item.adminNote || '';
            const isBusy = busyId === item.id;
            const isPublishedOnStorefront =
              Boolean(communityWinner?.active && communityWinner.suggestionId === item.id);

            return (
              <article
                key={item.id}
                className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 sm:p-5 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#6B4D3E]">
                      {formatSuggestionCycleLabel(item.cycleKey)} ·{' '}
                      <strong className="text-[#2D1C15]">{meta.label}</strong>
                      {isPublishedOnStorefront && (
                        <span className="text-[#3E482A] font-bold">
                          {' '}· Exibida na Vitrine
                        </span>
                      )}
                    </p>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#2D1C15]">
                      {item.dishName}
                    </h3>
                    <p className="text-xs text-[#6B4D3E]">
                      Sugerido por <strong className="text-[#2D1C15]">{item.customerName}</strong>
                      {item.neighborhood ? ` · ${item.neighborhood}` : ''} · {item.customerEmail}
                      {item.customerPhone ? ` · Tel: ${item.customerPhone}` : ''}
                    </p>
                  </div>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(item.id)}
                        className="min-h-[44px] px-3 rounded-[3px] bg-red-600 text-white text-xs font-bold uppercase"
                      >
                        Confirmar Exclusão
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[44px] px-3 rounded-[3px] bg-[#F8F2EA] text-[#2D1C15] text-xs font-semibold"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Remover sugestão ${item.dishName}`}
                      className="min-h-[44px] min-w-[44px] rounded-[3px] bg-[#F8F2EA] hover:bg-red-50 text-[#6B4D3E] hover:text-red-700 border border-[#2D1C15]/10 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="bg-[#FBF7F0] border border-[#2D1C15]/10 rounded-lg p-3">
                  <p className="text-[11px] font-bold uppercase text-[#6B4D3E] mb-1">
                    Por que esse prato tem a cara da Farofa:
                  </p>
                  <p className="text-sm text-[#2D1C15] leading-relaxed whitespace-pre-line">
                    {item.reason}
                  </p>
                </div>

                {/* Optional Admin Note visible to customer */}
                <div className="space-y-1">
                  <label
                    htmlFor={`sug-note-${item.id}`}
                    className="block text-[11px] font-bold uppercase text-[#6B4D3E]"
                  >
                    Recado da Cozinha para o cliente (opcional · até 240 caracteres)
                  </label>
                  <input
                    id={`sug-note-${item.id}`}
                    type="text"
                    maxLength={240}
                    value={noteVal}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Ex: Adoramos a ideia! Vai entrar no cardápio de sexta-feira."
                    className="w-full min-h-[44px] rounded-md bg-[#F8F2EA] border border-[#2D1C15]/15 px-3 text-xs sm:text-sm text-[#2D1C15]"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleUpdateStatus(item, 'destaque')}
                    className="min-h-[44px] px-3.5 rounded-[3px] bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/25 text-[#3E482A] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Star className="w-4 h-4" />
                    <span>Finalista</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleUpdateStatus(item, 'vencedora')}
                    className="min-h-[44px] px-3.5 rounded-[3px] bg-[#F0B41E] hover:brightness-105 border border-[#2D1C15]/20 text-[#2D1C15] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Escolher Vencedora do Mês</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleUpdateStatus(item, 'premio_entregue')}
                    className="min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Prêmio Entregue</span>
                  </button>

                  {(item.status === 'vencedora' || item.status === 'premio_entregue') &&
                    !isPublishedOnStorefront && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handlePublishOnly(item)}
                        className="min-h-[44px] px-3.5 rounded-[3px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#3E482A]/35 text-[#3E482A] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Publicar na Vitrine</span>
                      </button>
                    )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleUpdateStatus(item, 'arquivada')}
                    className="min-h-[44px] px-3.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#6B4D3E] text-xs font-semibold uppercase tracking-wider disabled:opacity-50"
                  >
                    Arquivar
                  </button>

                  {waHref && (item.status === 'vencedora' || item.status === 'destaque') && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-3.5 rounded-[3px] bg-[#2D1C15] hover:bg-[#3B261D] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ml-auto"
                    >
                      <MessageCircle className="w-4 h-4 text-[#F0B41E]" />
                      <span>Avisar no WhatsApp</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
      </>
      )}
    </div>
  );
};
