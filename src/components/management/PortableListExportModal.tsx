import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  ImageDown,
  MessageCircle,
  NotebookPen,
  X,
} from 'lucide-react';
import { lockBodyScroll } from '../../utils/bodyScrollLock';
import {
  PortableListSource,
  PortablePhotoExportItem,
  appendToQuickNotes,
  copyTextToClipboard,
  downloadCsvFile,
  downloadDocFile,
  downloadPhotoFilesBatch,
  downloadPortableCardPng,
  downloadTxtFile,
  openWhatsAppMessage,
  savePortableList,
  splitWhatsAppParts,
} from '../../utils/portableListExport';

export interface SupplierWhatsAppGroup {
  supplier: string;
  count: number;
  whatsAppText: string;
}

export interface PortableListExportPayload {
  defaultTitle: string;
  subtitle?: string;
  source: PortableListSource;
  plainText: string;
  whatsAppText: string;
  csvHeaders?: string[];
  csvRows?: string[][];
  itemIds?: string[];
  quickNotesItems?: {
    category: 'caixa' | 'compras' | 'cliente' | 'ideia';
    text: string;
  }[];
  supplierGroups?: SupplierWhatsAppGroup[];
  photoItems?: PortablePhotoExportItem[];
}

interface PortableListExportModalProps {
  isOpen: boolean;
  payload: PortableListExportPayload | null;
  onClose: () => void;
  onSavedList?: () => void;
}

export const PortableListExportModal: React.FC<PortableListExportModalProps> = ({
  isOpen,
  payload,
  onClose,
  onSavedList,
}) => {
  const [title, setTitle] = useState('');
  const [editableText, setEditableText] = useState('');
  const [viewFormat, setViewFormat] = useState<'whatsapp' | 'texto'>('whatsapp');
  const [groupBySupplier, setGroupBySupplier] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedModel, setSavedModel] = useState(false);
  const [sentToNotes, setSentToNotes] = useState(false);
  const [exportingImage, setExportingImage] = useState(false);
  const [downloadingBatch, setDownloadingBatch] = useState(false);

  useEffect(() => {
    if (!isOpen || !payload) return;
    setTitle(payload.defaultTitle);
    setViewFormat('whatsapp');
    setEditableText(payload.whatsAppText);
    setGroupBySupplier(false);
    setFeedback(null);
    setCopied(false);
    setSavedModel(false);
    setSentToNotes(false);
  }, [isOpen, payload]);

  useEffect(() => {
    if (!isOpen) return;
    const unlock = lockBodyScroll();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      unlock();
    };
  }, [isOpen, onClose]);

  const whatsAppParts = useMemo(
    () => splitWhatsAppParts(editableText),
    [editableText]
  );

  if (!isOpen || !payload || typeof document === 'undefined') return null;

  const hasCsv = Boolean(
    payload.csvHeaders && payload.csvRows && payload.csvRows.length > 0
  );
  const hasSuppliers = Boolean(
    payload.supplierGroups && payload.supplierGroups.length > 1
  );
  const hasQuickNotes = Boolean(
    payload.quickNotesItems && payload.quickNotesItems.length > 0
  );
  const hasPhotos = Boolean(payload.photoItems && payload.photoItems.length > 0);

  const handleExportPng = async () => {
    setExportingImage(true);
    try {
      const ok = await downloadPortableCardPng({
        title: title.trim() || payload.defaultTitle,
        subtitle: payload.subtitle,
        plainText: editableText,
        photoItems: payload.photoItems,
      });
      setFeedback(
        ok
          ? hasPhotos
            ? 'Foto-catálogo (.png) pronta para salvar ou enviar.'
            : 'Imagem (.png) gerada e salva no aparelho.'
          : 'Não foi possível gerar a imagem neste navegador.'
      );
    } finally {
      setExportingImage(false);
    }
  };

  const handleDownloadPhotosBatch = async () => {
    if (!payload.photoItems || payload.photoItems.length === 0) return;
    setDownloadingBatch(true);
    try {
      const count = await downloadPhotoFilesBatch(payload.photoItems);
      setFeedback(`${count} foto(s) original(is) baixada(s).`);
    } finally {
      setDownloadingBatch(false);
    }
  };

  const handleSwitchFormat = (next: 'whatsapp' | 'texto') => {
    setViewFormat(next);
    setEditableText(next === 'whatsapp' ? payload.whatsAppText : payload.plainText);
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(editableText);
    if (ok) {
      setCopied(true);
      setFeedback('Conteúdo copiado.');
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      setFeedback('Não foi possível copiar automaticamente neste aparelho.');
    }
  };

  const handleSaveModel = () => {
    savePortableList({
      title: title.trim() || payload.defaultTitle,
      source: payload.source,
      plainText: viewFormat === 'texto' ? editableText : payload.plainText,
      whatsAppText: viewFormat === 'whatsapp' ? editableText : payload.whatsAppText,
      itemIds: payload.itemIds,
      csvHeaders: payload.csvHeaders,
      csvRows: payload.csvRows,
    });
    setSavedModel(true);
    setFeedback('Lista salva no aparelho para reutilizar quando quiser.');
    onSavedList?.();
  };

  const handleSendToNotes = () => {
    if (!payload.quickNotesItems || payload.quickNotesItems.length === 0) return;
    const added = appendToQuickNotes(payload.quickNotesItems);
    if (added > 0) {
      setSentToNotes(true);
      setFeedback(
        `${added} ${added === 1 ? 'item enviado' : 'itens enviados'} para o Bloco de Notas.`
      );
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Salvar e Exportar Lista"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[135] bg-[#1C120E]/65 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] bg-[#FAF6EA] border border-[#2D1C15]/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Compact 1-Line Header */}
        <div className="px-4 py-2.5 bg-[#FFFFFF] border-b border-[#2D1C15]/10 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#2D1C15] truncate">
              Salvar &amp; Exportar
            </h2>
            {payload.subtitle && (
              <p className="text-[11px] text-[#6B4D3E] truncate">{payload.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar exportação"
            className="w-9 h-9 rounded-lg border border-[#2D1C15]/12 bg-[#FAF6EA] hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3.5">
          {/* Editable List Name */}
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Nome do arquivo / registro
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              className="w-full min-h-[40px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/16 text-xs font-bold text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
            />
          </div>

          {/* Primary Export Format Buttons (Symmetrical, Clean) */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => openWhatsAppMessage(whatsAppParts[0] || editableText)}
                className="min-h-[42px] px-3 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-4 h-4 text-[#F0B41E] shrink-0" />
                <span>
                  {whatsAppParts.length > 1 ? 'WhatsApp (1)' : 'WhatsApp'}
                </span>
              </button>

              <button
                type="button"
                disabled={exportingImage}
                onClick={() => void handleExportPng()}
                className="min-h-[42px] px-3 rounded-lg bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <ImageDown className="w-4 h-4 shrink-0" />
                <span>
                  {exportingImage
                    ? 'Gerando...'
                    : hasPhotos
                      ? 'Catálogo (.png)'
                      : 'Foto (.png)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="min-h-[42px] px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 text-[#3E482A] shrink-0" />
                )}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  downloadTxtFile(
                    title || payload.defaultTitle,
                    viewFormat === 'texto' ? editableText : payload.plainText
                  );
                  setFeedback('Arquivo .txt (Bloco de Notas) baixado.');
                }}
                className="min-h-[42px] px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <FileText className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Texto (.txt)</span>
              </button>
            </div>

            {/* Extra WhatsApp Parts if Long Text */}
            {whatsAppParts.length > 1 && (
              <div className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/12 p-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#6B4D3E]">
                  Texto longo dividido em {whatsAppParts.length} partes para não cortar no WhatsApp:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {whatsAppParts.map((part, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => openWhatsAppMessage(part)}
                      className="min-h-[30px] px-2.5 rounded-md bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#2D1C15] inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3 text-[#3E482A]" />
                      <span>Parte {idx + 1}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Secondary Row: Word + CSV + Photo Batch + Save Model + Send to Quick Notes */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  downloadDocFile({
                    title: title.trim() || payload.defaultTitle,
                    subtitle: payload.subtitle,
                    plainText: viewFormat === 'texto' ? editableText : payload.plainText,
                    tableHeaders: payload.csvHeaders,
                    tableRows: payload.csvRows,
                  });
                  setFeedback('Documento .doc (Word / Google Docs) baixado.');
                }}
                className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-[#3E482A]" />
                <span>Word (.doc)</span>
              </button>

              {hasCsv && (
                <button
                  type="button"
                  onClick={() => {
                    downloadCsvFile(
                      title || payload.defaultTitle,
                      payload.csvHeaders!,
                      payload.csvRows!
                    );
                    setFeedback('Planilha .csv (Excel / Google Planilhas) baixada.');
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>Planilha (.csv)</span>
                </button>
              )}

              {hasPhotos && payload.photoItems && (
                <button
                  type="button"
                  disabled={downloadingBatch}
                  onClick={() => void handleDownloadPhotosBatch()}
                  className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>
                    {downloadingBatch
                      ? 'Baixando fotos...'
                      : `Baixar Fotos (${payload.photoItems.length})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSaveModel}
                className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5"
              >
                {savedModel ? (
                  <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                ) : (
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#3E482A]" />
                )}
                <span>{savedModel ? 'Salva no Aparelho' : 'Salvar Modelo'}</span>
              </button>

              {hasQuickNotes && (
                <button
                  type="button"
                  onClick={handleSendToNotes}
                  className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5"
                >
                  {sentToNotes ? (
                    <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                  ) : (
                    <NotebookPen className="w-3.5 h-3.5 text-[#3E482A]" />
                  )}
                  <span>
                    {sentToNotes ? 'Enviado às Notas' : 'Mandar p/ Bloco de Notas'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {feedback && (
            <p className="text-xs font-semibold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg px-3 py-2">
              {feedback}
            </p>
          )}

          {/* Optional Per-Supplier WhatsApp Shortcuts */}
          {hasSuppliers && payload.supplierGroups && (
            <div className="rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#2D1C15]">
                  Enviar separado por fornecedor ({payload.supplierGroups.length})
                </span>
                <button
                  type="button"
                  onClick={() => setGroupBySupplier((prev) => !prev)}
                  className="text-[11px] font-bold text-[#3E482A] hover:underline"
                >
                  {groupBySupplier ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              {groupBySupplier && (
                <div className="flex flex-wrap gap-1.5">
                  {payload.supplierGroups.map((sg) => (
                    <button
                      key={sg.supplier}
                      type="button"
                      onClick={() => openWhatsAppMessage(sg.whatsAppText)}
                      className="min-h-[32px] px-2.5 rounded-md bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-xs font-semibold text-[#2D1C15] inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>{sg.supplier}</span>
                      <span className="font-price text-[11px] text-[#6B4D3E]">
                        ({sg.count})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Editable Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#6B4D3E]">
                Prévia editável antes de enviar/baixar
              </span>
              <div className="grid grid-cols-2 gap-1 bg-[#FFFFFF] p-0.5 rounded-md border border-[#2D1C15]/12">
                <button
                  type="button"
                  onClick={() => handleSwitchFormat('whatsapp')}
                  className={`min-h-[26px] px-2 rounded text-[11px] font-bold transition-colors ${
                    viewFormat === 'whatsapp'
                      ? 'bg-[#2D1C15] text-[#F0B41E]'
                      : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                  }`}
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchFormat('texto')}
                  className={`min-h-[26px] px-2 rounded text-[11px] font-bold transition-colors ${
                    viewFormat === 'texto'
                      ? 'bg-[#2D1C15] text-[#F0B41E]'
                      : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                  }`}
                >
                  Texto Simples
                </button>
              </div>
            </div>

            <textarea
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              rows={9}
              className="w-full p-3 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs font-mono leading-relaxed text-[#2D1C15] focus:outline-none focus:border-[#3E482A] resize-y"
            />
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
