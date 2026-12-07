import React, { useState } from 'react';
import { BellRing, Check, MessageCircle } from 'lucide-react';
import { CompletedOrder, StoreSettings } from '../../types/order';
import { updateOrderWorkflow } from '../../services/firestoreService';
import {
  QUICK_ORDER_NOTICES,
  QuickOrderNoticePreset,
  buildQuickNoticeWhatsappUrl,
  formatQuickNoticeTime,
} from '../../utils/quickOrderNotices';

interface QuickOrderNoticeBarProps {
  order: CompletedOrder;
  storeSettings: StoreSettings;
  onNoticeSent?: () => void;
  defaultExpanded?: boolean;
}

export const QuickOrderNoticeBar: React.FC<QuickOrderNoticeBarProps> = ({
  order,
  storeSettings,
  onNoticeSent,
  defaultExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<{
    text: string;
    waUrl: string;
    atMs: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!order.id) return null;

  const activeNoticeText = sentNotice?.text || order.latestTeamNotice || '';
  const activeNoticeAtMs = sentNotice?.atMs || order.latestTeamNoticeAtMs;
  const activeWaUrl =
    sentNotice?.waUrl ||
    (activeNoticeText
      ? buildQuickNoticeWhatsappUrl(order, activeNoticeText, storeSettings)
      : '');

  const handleSendNotice = async (preset: QuickOrderNoticePreset) => {
    if (!order.id) return;
    setSendingId(preset.id);
    setErrorMsg(null);
    const nowMs = Date.now();
    try {
      await updateOrderWorkflow(order.id, {
        latestTeamNotice: preset.noticeText,
        latestTeamNoticeAtMs: nowMs,
      });
      setSentNotice({
        text: preset.noticeText,
        waUrl: buildQuickNoticeWhatsappUrl(order, preset.noticeText, storeSettings),
        atMs: nowMs,
      });
      onNoticeSent?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar o recado rápido agora.'
      );
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-lg p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BellRing className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2D1C15] truncate">
            Recados Rápidos (App + WhatsApp)
          </span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="min-h-[36px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[10px] font-bold uppercase tracking-wider text-[#2D1C15] shrink-0 transition-colors"
        >
          {expanded ? 'Recolher' : 'Avisar Cliente'}
        </button>
      </div>

      {activeNoticeText && (
        <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-md px-2.5 py-2 space-y-1.5">
          <p className="text-[11px] text-[#2D1C15] leading-snug">
            <strong className="text-[#3E482A]">
              Último aviso{activeNoticeAtMs ? ` (${formatQuickNoticeTime(activeNoticeAtMs)})` : ''}:
            </strong>{' '}
            {activeNoticeText}
          </p>
          {activeWaUrl && (
            <a
              href={activeWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#25D366] hover:brightness-105 text-white text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Enviar Este Recado no WhatsApp</span>
            </a>
          )}
        </div>
      )}

      {expanded && (
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_ORDER_NOTICES.map((preset) => {
              const isSending = sendingId === preset.id;
              const isCurrent = activeNoticeText === preset.noticeText;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={Boolean(sendingId)}
                  onClick={() => void handleSendNotice(preset)}
                  className={`w-full min-h-[44px] px-2 py-1.5 rounded-[3px] border text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 text-center transition-colors disabled:opacity-60 ${
                    isCurrent
                      ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#EFE7DC]'
                  }`}
                >
                  {isCurrent && <Check className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />}
                  <span className="truncate">
                    {isSending ? 'Enviando...' : preset.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
          {errorMsg && (
            <p role="alert" className="text-[11px] font-semibold text-red-700">
              {errorMsg}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
