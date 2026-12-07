import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { CheckSquare, Printer, Square, X } from 'lucide-react';
import { HolderSignatureMode, StoreSettings } from '../../types/order';
import { buildPublicCredentialVerifyUrl } from '../../utils/credentialAlertsAndVerify';
import { OfficialCredentialCard } from './OfficialCredentialCard';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

export interface BatchPrintableCredential {
  id: string;
  name: string;
  email?: string;
  jobTitle: string;
  additionalJobTitles?: string[];
  tier: 'entregador' | 'funcionario' | 'admin' | 'desenvolvedor';
  active: boolean;
  photoUrl?: string;
  cpf?: string;
  rg?: string;
  hasCnh?: boolean;
  plate?: string;
  cnh?: string;
  cnhCategory?: string;
  cnhValidity?: string;
  cnhFirstLicense?: string;
  cnhObservations?: string;
  signatureName?: string;
  holderSignatureMode?: HolderSignatureMode;
  holderSignatureDataUrl?: string;
  credentialIssuedAt?: string;
  credentialRevoked?: boolean;
  credentialRevokedAt?: string;
}

interface BatchCredentialPrintModalProps {
  isOpen: boolean;
  items: BatchPrintableCredential[];
  storeSettings: StoreSettings;
  onMarkPrinted?: (ids: string[], printedAt: string) => void | Promise<void>;
  onClose: () => void;
}

export const BatchCredentialPrintModal: React.FC<BatchCredentialPrintModalProps> = ({
  isOpen,
  items,
  storeSettings,
  onMarkPrinted,
  onClose,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedIds(
      items.filter((it) => it.active && !it.credentialRevoked).map((it) => it.id)
    );
  }, [isOpen, items]);

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const selectedItems = useMemo(
    () => items.filter((it) => selectedIds.includes(it.id)),
    [items, selectedIds]
  );

  // Generate zero-PII verification QR codes for all selected credentials
  useEffect(() => {
    if (!isOpen || selectedItems.length === 0) return;
    let cancelled = false;
    const todayStr = new Date().toLocaleDateString('pt-BR');
    void Promise.all(
      selectedItems.map(async (item) => {
        const url = buildPublicCredentialVerifyUrl({
          name: item.name,
          jobTitle: item.jobTitle,
          plate: item.hasCnh === false ? undefined : item.plate,
          issuedAt: item.credentialIssuedAt || todayStr,
          active: item.active && !item.credentialRevoked,
          revoked: Boolean(item.credentialRevoked),
          revokedAt: item.credentialRevokedAt,
          tier: item.tier,
          storeName: storeSettings.storeName,
        });
        try {
          const dataUrl = await QRCode.toDataURL(url, {
            width: 140,
            margin: 1,
            color: { dark: '#2D1C15', light: '#FFFFFF' },
          });
          return [item.id, dataUrl] as const;
        } catch {
          return [item.id, ''] as const;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      const next: Record<string, string> = {};
      entries.forEach(([id, qr]) => {
        if (qr) next[id] = qr;
      });
      setQrMap(next);
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedItems, storeSettings.storeName]);

  if (!isOpen || typeof document === 'undefined') return null;

  const now = new Date();
  const todayBr = now.toLocaleDateString('pt-BR');
  const batchIssuedStamp = `${todayBr} às ${now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  // Chunk into sheets of 4 cards (A4 2x2)
  const sheets: BatchPrintableCredential[][] = [];
  for (let i = 0; i < selectedItems.length; i += 4) {
    sheets.push(selectedItems.slice(i, i + 4));
  }

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handlePrint = async () => {
    if (selectedItems.length === 0) return;
    setIsPrinting(true);
    try {
      if (onMarkPrinted) {
        const stamp = new Date().toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
        await onMarkPrinted(
          selectedItems.map((it) => it.id),
          stamp
        );
      }
      window.setTimeout(() => {
        window.print();
      }, 120);
    } finally {
      setIsPrinting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="batch-credential-print-title"
      className="fixed inset-0 z-[120] bg-[#2D1C15]/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[94dvh] bg-[#FBF7F0] border border-[#2D1C15]/20 rounded-xl shadow-[0_24px_64px_rgba(45,28,21,0.38)] overflow-hidden flex flex-col my-auto"
      >
        {/* Modal Header (Hidden on Print) */}
        <div className="batch-credentials-controls bg-[#2D1C15] text-[#FAF6EA] px-4 py-3 border-b border-[#F0B41E]/35 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2
              id="batch-credential-print-title"
              className="font-brand-impact text-base sm:text-lg tracking-wide uppercase truncate"
            >
              Impressão em Lote · Folha A4 (2×2 com Linhas de Corte)
            </h2>
            <p className="text-[11px] text-[#F0B41E] truncate">
              {selectedItems.length} selecionado(s) · {Math.max(1, sheets.length)} folha(s) A4
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar impressão em lote"
            className="min-h-[40px] min-w-[40px] bg-transparent text-[#FAF6EA]/80 hover:text-[#F0B41E] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selector Bar (Hidden on Print) */}
        <div className="batch-credentials-controls px-4 py-3 bg-[#FAF6EA] border-b border-[#2D1C15]/12 space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(
                    items.filter((it) => !it.credentialRevoked).map((it) => it.id)
                  )
                }
                className="min-h-[44px] text-xs font-bold text-[#3E482A] hover:text-[#2D1C15] underline underline-offset-4"
              >
                Selecionar Ativos
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="min-h-[44px] text-xs font-semibold text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                Limpar Seleção
              </button>
            </div>
            <button
              type="button"
              disabled={selectedItems.length === 0 || isPrinting}
              onClick={() => void handlePrint()}
              className="min-h-[44px] px-4 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] disabled:opacity-50 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-2 transition-colors"
            >
              <Printer className="w-4 h-4 text-[#F0B41E] shrink-0" />
              <span>
                {isPrinting
                  ? 'Preparando A4...'
                  : `Imprimir Folha A4 (${selectedItems.length})`}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {items.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleId(item.id)}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-[3px] border text-left inline-flex items-center gap-1.5 text-xs transition-colors ${
                    checked
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#F8F2EA]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
                  )}
                  <span className="font-bold truncate max-w-[160px]">{item.name}</span>
                  {item.credentialRevoked && (
                    <span className="text-[9px] font-extrabold uppercase text-red-600 bg-red-50 px-1">
                      Revogada
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Printable A4 2x2 Preview & Print Target */}
        <div className="p-4 overflow-y-auto flex-1 bg-[#EFE8DC]">
          {selectedItems.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 p-8 text-center text-xs text-[#6B4D3E]">
              Marque pelo menos um colaborador acima para montar a folha A4 (grade 2×2).
            </div>
          ) : (
            <div className="batch-credentials-print-root space-y-6">
              {sheets.map((sheet, sheetIdx) => (
                <div
                  key={`sheet-${sheetIdx}`}
                  className={`batch-a4-sheet bg-[#FFFFFF] border border-[#2D1C15]/20 p-4 sm:p-5 mx-auto max-w-[210mm] shadow-sm ${
                    sheetIdx < sheets.length - 1 ? 'batch-a4-page-break' : ''
                  }`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 batch-a4-grid">
                    {sheet.map((item) => (
                      <div
                        key={item.id}
                        className="batch-a4-card border border-dashed border-[#4B5A23]/55 p-1.5 bg-[#FFFFFF]"
                      >
                        <OfficialCredentialCard
                          compact
                          worker={{
                            id: item.id,
                            name: item.name,
                            email: item.email,
                            jobTitle: item.jobTitle,
                            additionalJobTitles: item.additionalJobTitles,
                            isCourier: item.tier === 'entregador',
                            credentialTier: item.tier,
                            active: item.active,
                            photoUrl: item.photoUrl,
                            cpf: item.cpf,
                            rg: item.rg,
                            hasCnh: item.hasCnh,
                            plate: item.plate,
                            cnh: item.cnh,
                            cnhCategory: item.cnhCategory,
                            cnhValidity: item.cnhValidity,
                            cnhFirstLicense: item.cnhFirstLicense,
                            cnhObservations: item.cnhObservations,
                            signatureName: item.signatureName,
                            holderSignatureMode: item.holderSignatureMode,
                            holderSignatureDataUrl: item.holderSignatureDataUrl,
                            credentialIssuedAt: item.credentialIssuedAt || todayBr,
                            credentialRevoked: item.credentialRevoked,
                            credentialRevokedAt: item.credentialRevokedAt,
                          }}
                          storeSettings={storeSettings}
                          verifyQrDataUrl={qrMap[item.id]}
                          showQrOnCard={false}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2.5 pt-1.5 border-t border-[#2D1C15]/10 flex items-center justify-between gap-2 text-[8.5px] font-mono text-[#6B4D3E]/75">
                    <span>
                      Lote emitido em {batchIssuedStamp} · {storeSettings.storeName}
                    </span>
                    <span>
                      Folha {sheetIdx + 1} de {sheets.length}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default BatchCredentialPrintModal;
