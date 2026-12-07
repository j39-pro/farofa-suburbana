import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DEFAULT_PIX_ACCOUNT_HOLDER,
  IncomingPixAnnouncement,
  buildPixArrivalSpeechText,
  parseBankPixNotification,
} from '../../utils/pixNotificationParser';
import type { PixNarratorPrefs } from '../../hooks/usePixArrivalNarrator';
import { formatBRL } from '../../data/catalog';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface PixArrivalNarratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: PixNarratorPrefs;
  onUpdatePrefs: (patch: Partial<PixNarratorPrefs>) => void;
  onToggleEnabled: () => void;
  events: IncomingPixAnnouncement[];
  webhookSecretConfigured: boolean;
  isStreamConnected: boolean;
  lastError: string | null;
  onSpeakAnnouncement: (item: IncomingPixAnnouncement, playChime?: boolean) => void;
  onSendTestNotification: (payload: {
    title?: string;
    text?: string;
    appName?: string;
  }) => Promise<{ ok: boolean; error?: string; announcement?: IncomingPixAnnouncement }>;
  onRefreshEvents: (announceNew: boolean) => Promise<void>;
}

const SAMPLE_BANK_NOTIFICATIONS: {
  label: string;
  appName: string;
  title: string;
  text: string;
}[] = [
  {
    label: 'Nubank',
    appName: 'Nubank',
    title: 'Transferência recebida',
    text: 'Você recebeu uma transferência de R$ 42,50 de Maria Aparecida Silva.',
  },
  {
    label: 'Mercado Pago',
    appName: 'Mercado Pago',
    title: 'Pix recebido',
    text: 'Você recebeu R$ 68,00 de Carlos Eduardo Oliveira via Pix pelo Mercado Pago.',
  },
  {
    label: 'Banco Inter',
    appName: 'Banco Inter',
    title: 'Pix recebido na sua conta',
    text: 'Pix recebido de Ana Paula Ferreira no valor de R$ 35,90. Instituição: Banco Inter.',
  },
  {
    label: 'Itaú',
    appName: 'Itaú',
    title: 'Você recebeu um Pix',
    text: 'João Pedro Santos enviou um Pix de R$ 115,00 pelo Itaú.',
  },
];

function formatTimeShort(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

function getSourceLabel(source: IncomingPixAnnouncement['source']): string {
  if (source === 'notificacao_android') return 'Notificação Android';
  if (source === 'gateway_pix') return 'Gateway Pix';
  if (source === 'comprovante_ocr') return 'Comprovante';
  return 'Teste no Painel';
}

export const PixArrivalNarratorModal: React.FC<PixArrivalNarratorModalProps> = ({
  isOpen,
  onClose,
  prefs,
  onUpdatePrefs,
  onToggleEnabled,
  events,
  webhookSecretConfigured,
  isStreamConnected,
  lastError,
  onSpeakAnnouncement,
  onSendTestNotification,
  onRefreshEvents,
}) => {
  const [focusMode, setFocusMode] = useState(false);
  const [sampleTitle, setSampleTitle] = useState(SAMPLE_BANK_NOTIFICATIONS[0].title);
  const [sampleText, setSampleText] = useState(SAMPLE_BANK_NOTIFICATIONS[0].text);
  const [sampleAppName, setSampleAppName] = useState(SAMPLE_BANK_NOTIFICATIONS[0].appName);
  const [testing, setTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<'url' | 'json' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const livePreview = useMemo(() => {
    const parsed = parseBankPixNotification({
      title: sampleTitle,
      text: sampleText,
      appName: sampleAppName,
      accountHolder: prefs.accountHolder || DEFAULT_PIX_ACCOUNT_HOLDER,
    });
    const speech =
      parsed.amount !== null
        ? buildPixArrivalSpeechText(
            {
              amount: parsed.amount,
              payerName: parsed.payerName,
              institution: parsed.institution,
              accountHolder: parsed.accountHolder,
            },
            { includeHolder: prefs.includeHolder }
          )
        : '';
    return { parsed, speech };
  }, [sampleTitle, sampleText, sampleAppName, prefs.accountHolder, prefs.includeHolder]);

  if (!isOpen || typeof document === 'undefined') return null;

  const webhookUrl = `${window.location.origin}/api/pix/incoming-notification`;
  const macrodroidJson = JSON.stringify(
    {
      title: '[not_title]',
      text: '[not_text]',
      appName: '[not_app_name]',
      packageName: '[not_app_package]',
      accountHolder: prefs.accountHolder || DEFAULT_PIX_ACCOUNT_HOLDER,
    },
    null,
    2
  );

  const handleCopy = async (id: 'url' | 'json', content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleRunTest = async () => {
    setTesting(true);
    setTestFeedback(null);
    const res = await onSendTestNotification({
      title: sampleTitle,
      text: sampleText,
      appName: sampleAppName,
    });
    setTesting(false);
    if (res.ok) {
      setTestFeedback('Notificação lida e narrada com sucesso.');
    } else if (res.error) {
      setTestFeedback(res.error);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pix-narrator-title"
      className="fixed inset-0 z-[126] bg-[#2D1C15]/68 backdrop-blur-xs flex items-center justify-center p-0 sm:p-2"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full bg-[#FFFFFF] border-0 sm:border border-[#2D1C15]/15 flex flex-col overflow-hidden font-brand-sans shadow-[0_24px_60px_rgba(45,28,21,0.28)] text-[#2D1C15] ${
          focusMode
            ? 'h-[100dvh] max-w-none rounded-none'
            : 'max-w-[100vw] sm:max-w-[98vw] xl:max-w-[1440px] h-[100dvh] sm:h-[96dvh] rounded-none sm:rounded-xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Slim Single-Row Header */}
        <div className="bg-[#FFFFFF] border-b border-[#2D1C15]/12 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/25 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5 text-[#3E482A]" />
            </div>
            <h2
              id="pix-narrator-title"
              className="text-sm sm:text-lg font-bold tracking-tight text-[#2D1C15] truncate"
            >
              Narradora de Pix Recebido · {prefs.accountHolder || DEFAULT_PIX_ACCOUNT_HOLDER}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFocusMode((prev) => !prev)}
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-[3px] border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                focusMode
                  ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                  : 'bg-[#F8F2EA] hover:bg-[#EFE7DC] text-[#2D1C15] border-[#2D1C15]/12'
              }`}
            >
              {focusMode ? (
                <>
                  <Minimize2 className="w-4 h-4 shrink-0" />
                  <span className="hidden md:inline">Normal</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4 shrink-0 text-[#3E482A]" />
                  <span className="hidden md:inline">Tela Cheia</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Narradora de Pix"
              className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Wide 2-Column Calm Reading & Control Canvas */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-10 py-4 sm:py-5 bg-[#FBF7F0]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {/* COLUMN 1: Live Narrator Controls + Incoming Pix Feed */}
            <div className="space-y-4">
              {/* Primary Activation Card */}
              <section className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3.5 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#2D1C15]">
                      Narração Automática de Pix
                    </h3>
                    <p className="text-xs text-[#6B4D3E]">
                      Voz nativa do aparelho (zero custo). Anuncia valor, pagador e instituição.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleEnabled}
                    className={`min-h-[44px] px-4 rounded-[3px] text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors whitespace-nowrap ${
                      prefs.enabled
                        ? 'bg-[#3E482A] text-[#FAF6EA] hover:brightness-110'
                        : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/20 hover:bg-[#EFE7DC]'
                    }`}
                  >
                    {prefs.enabled ? (
                      <>
                        <Volume2 className="w-4 h-4 text-[#F0B41E]" />
                        <span>Narradora Ligada</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-4 h-4 text-[#6B4D3E]" />
                        <span>Ligar Narradora</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Holder & Voice Cadence Settings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#2D1C15]/10">
                  <div className="space-y-1">
                    <label
                      htmlFor="pix-holder-input"
                      className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]"
                    >
                      Titular da Conta Pix
                    </label>
                    <input
                      id="pix-holder-input"
                      type="text"
                      value={prefs.accountHolder}
                      onChange={(e) => onUpdatePrefs({ accountHolder: e.target.value })}
                      className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/16 text-sm font-medium text-[#2D1C15]"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Ritmo da Voz
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdatePrefs({ speed: 'normal' })}
                        className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-bold text-left transition-colors ${
                          prefs.speed === 'normal'
                            ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                            : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#F8F2EA]'
                        }`}
                      >
                        Normal
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdatePrefs({ speed: 'slow' })}
                        className={`min-h-[44px] px-3 rounded-[3px] border text-xs font-bold text-left transition-colors ${
                          prefs.speed === 'slow'
                            ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                            : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#F8F2EA]'
                        }`}
                      >
                        Calma
                      </button>
                    </div>
                  </div>
                </div>

                <label className="min-h-[44px] flex items-center gap-2.5 cursor-pointer select-none text-xs sm:text-sm text-[#2D1C15]">
                  <input
                    type="checkbox"
                    checked={prefs.includeHolder}
                    onChange={(e) => onUpdatePrefs({ includeHolder: e.target.checked })}
                    className="w-5 h-5 accent-[#3E482A]"
                  />
                  <span>
                    Anunciar o nome completo do titular na frase ({prefs.accountHolder || DEFAULT_PIX_ACCOUNT_HOLDER})
                  </span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2D1C15]/10 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#3E482A]">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {isStreamConnected
                        ? 'Escuta em tempo real ativa'
                        : 'Sincronização automática ativa'}
                    </span>
                  </span>
                  <span
                    className={`font-semibold ${
                      webhookSecretConfigured ? 'text-[#3E482A]' : 'text-[#9A3412]'
                    }`}
                  >
                    {webhookSecretConfigured
                      ? 'Chave PIX_WEBHOOK_SECRET pronta'
                      : 'Configure PIX_WEBHOOK_SECRET para ponte Android'}
                  </span>
                </div>
              </section>

              {/* Recent Incoming Pix History */}
              <section className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#2D1C15]">
                    Pix Recebidos (Últimas 24h)
                  </h3>
                  <button
                    type="button"
                    onClick={() => void onRefreshEvents(false)}
                    className="min-h-[44px] px-3 rounded-[3px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-xs font-semibold text-[#2D1C15] inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Atualizar</span>
                  </button>
                </div>

                {events.length === 0 ? (
                  <div className="bg-[#FBF7F0] border border-[#2D1C15]/10 rounded-lg p-4 text-xs sm:text-sm text-[#6B4D3E]">
                    Nenhum Pix recebido registrado neste turno. Use o simulador ao lado para ouvir a narração agora ou conecte a ponte Android.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-lg p-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-price font-extrabold text-base text-[#3E482A]">
                              {formatBRL(ev.amount)}
                            </span>
                            <span className="text-xs font-bold text-[#2D1C15] truncate">
                              {ev.payerName || 'Pagador não informado'}
                            </span>
                          </div>
                          <p className="text-xs text-[#4F362B]">
                            {ev.institution || 'Instituição não informada'} ·{' '}
                            {formatTimeShort(ev.receivedAtMs)} · {getSourceLabel(ev.source)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSpeakAnnouncement(ev, false)}
                          className="min-h-[44px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EEF3EB] border border-[#3E482A]/30 text-xs font-bold text-[#3E482A] inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Narrar</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* COLUMN 2: Test Real Bank Notification + Honest Android Top-Bar Bridge Setup */}
            <div className="space-y-4">
              {/* Interactive Notification Parser & Voice Test */}
              <section className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#2D1C15]">
                    Testar Leitura de Notificação Bancária
                  </h3>
                  <p className="text-xs text-[#6B4D3E]">
                    Cole qualquer notificação real do seu banco ou escolha um exemplo para testar o extrator e a voz.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {SAMPLE_BANK_NOTIFICATIONS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setSampleAppName(sample.appName);
                        setSampleTitle(sample.title);
                        setSampleText(sample.text);
                        setTestFeedback(null);
                      }}
                      className="min-h-[44px] px-2.5 rounded-[3px] bg-[#FBF7F0] hover:bg-[#EEF3EB] border border-[#2D1C15]/14 text-xs font-semibold text-left text-[#2D1C15] truncate"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={sampleAppName}
                    onChange={(e) => setSampleAppName(e.target.value)}
                    placeholder="App / Banco (ex: Nubank)"
                    className="min-h-[44px] px-3 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/14 text-xs sm:text-sm text-[#2D1C15]"
                  />
                  <input
                    type="text"
                    value={sampleTitle}
                    onChange={(e) => setSampleTitle(e.target.value)}
                    placeholder="Título da notificação"
                    className="min-h-[44px] px-3 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/14 text-xs sm:text-sm text-[#2D1C15]"
                  />
                </div>

                <textarea
                  rows={2}
                  value={sampleText}
                  onChange={(e) => setSampleText(e.target.value)}
                  placeholder="Texto exibido na barra superior do celular..."
                  className="w-full p-3 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/14 text-xs sm:text-sm text-[#2D1C15] resize-none"
                />

                {/* Live Extracted Preview */}
                <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg p-3 space-y-1.5 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-[#6B4D3E]">
                        Valor
                      </span>
                      <span className="font-price font-extrabold text-sm text-[#2D1C15]">
                        {livePreview.parsed.amount !== null
                          ? formatBRL(livePreview.parsed.amount)
                          : 'Não detectado'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase text-[#6B4D3E]">
                        Quem Enviou
                      </span>
                      <span className="font-bold text-[#2D1C15] block truncate">
                        {livePreview.parsed.payerName || 'Não detectado'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase text-[#6B4D3E]">
                        Instituição
                      </span>
                      <span className="font-bold text-[#2D1C15] block truncate">
                        {livePreview.parsed.institution || 'Não detectada'}
                      </span>
                    </div>
                  </div>
                  {livePreview.speech && (
                    <p className="pt-1.5 border-t border-[#3E482A]/15 text-[#2D1C15] italic">
                      &ldquo;{livePreview.speech}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={testing || livePreview.parsed.amount === null}
                    onClick={() => void handleRunTest()}
                    className="btn-quiet-primary min-h-[44px] px-4 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{testing ? 'Narrando...' : 'Testar Narração Agora'}</span>
                  </button>
                  {(testFeedback || lastError) && (
                    <span className="text-xs font-semibold text-[#3E482A]">
                      {testFeedback || lastError}
                    </span>
                  )}
                </div>
              </section>

              {/* Honest Android Notification Bridge Guide (MacroDroid / Tasker) */}
              <section className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
                <div className="flex items-start gap-2.5">
                  <Smartphone className="w-5 h-5 text-[#3E482A] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-[#2D1C15]">
                      Conectar Notificações da Barra Superior (Android)
                    </h3>
                    <p className="text-xs text-[#4F362B] leading-relaxed">
                      Por segurança do Android e iOS, nenhum site no navegador pode ler sozinho as notificações bancárias da barra superior. Para funcionar automaticamente com <strong>qualquer banco</strong> (sem taxas), use o app gratuito <strong>MacroDroid</strong> no celular onde a conta de {prefs.accountHolder || DEFAULT_PIX_ACCOUNT_HOLDER} está instalada:
                    </p>
                  </div>
                </div>

                {!webhookSecretConfigured && (
                  <div className="bg-[#FBF0CE]/70 border border-[#F0B41E] rounded-lg p-3 text-xs text-[#2D1C15] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                    <span>
                      Antes de ligar o MacroDroid, defina uma senha forte na variável{' '}
                      <strong className="font-mono">PIX_WEBHOOK_SECRET</strong> (Segredos do app) para impedir avisos falsos de terceiros.
                    </span>
                  </div>
                )}

                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#2D1C15] leading-relaxed">
                  <li>
                    Instale o <strong>MacroDroid</strong> na Play Store e conceda permissão de{' '}
                    <strong>Acesso às Notificações</strong>.
                  </li>
                  <li>
                    Crie uma Macro com <strong>Gatilho:</strong> Notificação Recebida → selecione o app do seu banco → texto contém <strong>Pix</strong> ou <strong>recebeu</strong>.
                  </li>
                  <li>
                    Em <strong>Ação:</strong> Web / Solicitação HTTP → Método <strong>POST</strong> → cole a URL abaixo e adicione o cabeçalho <strong className="font-mono">x-webhook-secret</strong> com sua senha secreta.
                  </li>
                  <li>
                    Em <strong>Corpo da Solicitação (application/json)</strong>, cole o modelo pronto abaixo. Assim que o Pix cair na barra superior, a narradora anuncia na hora!
                  </li>
                </ol>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={webhookUrl}
                      aria-label="URL do Webhook de Notificação Pix"
                      className="flex-1 min-h-[44px] px-3 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/14 font-mono text-[11px] text-[#2D1C15]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopy('url', webhookUrl)}
                      className="min-h-[44px] px-3 rounded-[3px] bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/30 text-xs font-bold text-[#3E482A] inline-flex items-center gap-1.5 shrink-0"
                    >
                      {copiedId === 'url' ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>{copiedId === 'url' ? 'Copiada' : 'Copiar URL'}</span>
                    </button>
                  </div>

                  <div className="bg-[#2D1C15] text-[#FAF6EA] rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#F0B41E]">
                        Corpo JSON (MacroDroid)
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy('json', macrodroidJson)}
                        className="min-h-[36px] px-2.5 rounded-[3px] bg-[#FAF6EA]/15 hover:bg-[#FAF6EA]/25 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        {copiedId === 'json' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#F0B41E]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#F0B41E]" />
                        )}
                        <span>{copiedId === 'json' ? 'Copiado' : 'Copiar JSON'}</span>
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono overflow-x-auto leading-relaxed">
                      {macrodroidJson}
                    </pre>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
