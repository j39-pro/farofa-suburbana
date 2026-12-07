import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, LogIn, RotateCcw, X } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  FirstSaleResetResult,
  resetOrdersAndEarningsForFirstSale,
} from '../../services/firestoreService';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface ResetFirstSaleModalProps {
  isOpen: boolean;
  ordersCount: number;
  financialEntriesCount?: number;
  currentUser?: User | null;
  onConnectGoogle?: () => Promise<void> | void;
  onClose: () => void;
  onCompleted?: (summary: string, result: FirstSaleResetResult) => void;
}

export const ResetFirstSaleModal: React.FC<ResetFirstSaleModalProps> = ({
  isOpen,
  ordersCount,
  financialEntriesCount,
  currentUser,
  onConnectGoogle,
  onClose,
  onCompleted,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [running, setRunning] = useState(false);
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FirstSaleResetResult | null>(null);

  const isCloudVerified = Boolean(currentUser && currentUser.emailVerified);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmText('');
    setError(null);
    setResult(null);
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !running) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, running]);

  if (!isOpen) return null;

  const canConfirm =
    !running && isCloudVerified && confirmText.trim().toUpperCase() === 'ZERAR';

  const handleConnectGoogleClick = async () => {
    if (!onConnectGoogle) return;
    setConnectingGoogle(true);
    setError(null);
    try {
      await onConnectGoogle();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível conectar sua conta Google agora.'
      );
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setRunning(true);
    setError(null);
    try {
      const res = await resetOrdersAndEarningsForFirstSale();
      setResult(res);
      const summary = `Histórico zerado para a 1ª venda: ${res.ordersDeleted} pedido(s), ${res.financialDeleted} lançamento(s) financeiro(s) e ${res.dailyMetricsDeleted} métrica(s) removidos; ${res.menuQuotasRestored} cota(s) restaurada(s) e ${res.couriersReset} motoboy(s) liberado(s). Cardápio, bairros, taxas e equipe preservados.`;
      onCompleted?.(summary, res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível zerar os dados agora. Verifique se você está conectado como Administrador.'
      );
    } finally {
      setRunning(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-first-sale-title"
      className="fixed inset-0 z-[120] bg-[#1D120E]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !running) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl shadow-[0_20px_50px_rgba(45,28,21,0.22)] overflow-hidden font-brand-sans">
        <div className="shrink-0 px-4 py-3 border-b border-[#2D1C15]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <RotateCcw className="w-4 h-4 text-[#991B1B] shrink-0" />
            <h3
              id="reset-first-sale-title"
              className="text-sm font-bold text-[#2D1C15] truncate"
            >
              Zerar Pedidos e Ganhos (1ª Venda)
            </h3>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={onClose}
            aria-label="Fechar janela"
            className="w-8 h-8 rounded-md hover:bg-[#F6EFE6] text-[#6B4D3E] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-xs text-[#2D1C15]">
          {result ? (
            <div className="space-y-3">
              <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg p-3.5 space-y-1.5">
                <p className="font-bold text-[#3E482A] flex items-center gap-1.5 text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Pronto para a primeira venda</span>
                </p>
                <p className="text-[#2D1C15] leading-relaxed">
                  Foram removidos{' '}
                  <strong className="font-price">{result.ordersDeleted}</strong> pedido(s),{' '}
                  <strong className="font-price">{result.financialDeleted}</strong> lançamento(s)
                  financeiro(s) e{' '}
                  <strong className="font-price">{result.dailyMetricsDeleted}</strong> métrica(s)
                  diária(s).
                  {result.menuQuotasRestored > 0 &&
                    ` ${result.menuQuotasRestored} cota(s) do cardápio restaurada(s).`}
                  {result.couriersReset > 0 &&
                    ` ${result.couriersReset} motoboy(s) liberado(s).`}
                </p>
                <p className="text-[#3E482A]">
                  Cardápio, bairros, ruas, taxas, equipe, insumos e clientes foram 100% mantidos.
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="adm-btn adm-btn-primary"
                >
                  Concluir
                </button>
              </div>
            </div>
          ) : (
            <>
              {!isCloudVerified && (
                <div className="bg-[#FAF6EA] border border-[#3E482A]/25 rounded-lg p-3 space-y-2">
                  <p className="font-semibold text-[#2D1C15]">
                    Conecte sua conta Google ADM para liberar a exclusão na nuvem
                  </p>
                  <p className="text-[11px] text-[#6B4D3E] leading-relaxed">
                    Você entrou pela sessão local. Para apagar os pedidos e ganhos diretamente no
                    banco de dados, confirme sua conta Google de Administrador abaixo.
                  </p>
                  {onConnectGoogle && (
                    <button
                      type="button"
                      disabled={connectingGoogle}
                      onClick={() => void handleConnectGoogleClick()}
                      className="adm-btn adm-btn-primary"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>
                        {connectingGoogle ? 'Conectando...' : 'Conectar Google ADM'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              <div className="bg-[#FFF9E8] border border-[#C4922E]/35 rounded-lg px-3 py-2.5 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#8F6415] shrink-0 mt-0.5" />
                <p className="leading-relaxed text-[#4F362B]">
                  Use esta ação para apagar todos os pedidos e valores gerados em testes antes de
                  iniciar a operação real. Esta ação não pode ser desfeita.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-[#FEF2F2]/75 border border-red-200 rounded-lg p-2.5 space-y-1">
                  <p className="font-semibold text-[#991B1B]">Será zerado</p>
                  <ul className="text-[11px] text-[#7F1D1D] space-y-0.5 list-disc pl-3.5">
                    <li>Todos os pedidos ({ordersCount} carregados)</li>
                    <li>
                      Lançamentos e ganhos do Financeiro
                      {typeof financialEntriesCount === 'number'
                        ? ` (${financialEntriesCount})`
                        : ''}
                    </li>
                    <li>Métricas diárias e histórico local</li>
                    <li>Motoboys liberados e cotas restauradas</li>
                  </ul>
                </div>

                <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-lg p-2.5 space-y-1">
                  <p className="font-semibold text-[#3E482A]">Será preservado</p>
                  <ul className="text-[11px] text-[#4F362B] space-y-0.5 list-disc pl-3.5">
                    <li>Cardápio, fotos e preços</li>
                    <li>Bairros, ruas, CEPs e taxas</li>
                    <li>Equipe, motoboys e configurações</li>
                    <li>Insumos, fichas técnicas e clientes</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reset-first-sale-input"
                  className="block text-[11px] font-semibold text-[#6B4D3E]"
                >
                  Digite <span className="font-mono font-bold text-[#2D1C15]">ZERAR</span> para
                  confirmar
                </label>
                <input
                  id="reset-first-sale-input"
                  type="text"
                  autoComplete="off"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="ZERAR"
                  disabled={running || !isCloudVerified}
                  className="w-full min-h-[38px] px-3 rounded-md bg-[#FAF6EA]/60 border border-[#2D1C15]/16 text-sm font-mono text-[#2D1C15] focus:outline-none focus:border-[#991B1B] disabled:opacity-50"
                />
              </div>

              {error && (
                <p className="text-[11px] font-medium text-[#991B1B] bg-[#FEF2F2] border border-red-200 rounded-md px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={running}
                  onClick={onClose}
                  className="adm-btn adm-btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!canConfirm}
                  onClick={() => void handleConfirm()}
                  className="min-h-[34px] px-3.5 rounded-[5px] bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-40 text-[#FFFFFF] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
                  <span>{running ? 'Zerando...' : 'Zerar Tudo Agora'}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
