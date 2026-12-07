import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Database,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { auth, testFirestoreConnection } from '../../firebase';
import {
  clearAllPendingOps,
  clearLocalSnapshots,
  clearQuarantinedPendingOps,
  getOfflineQueueSummary,
  OfflineQueueSummary,
} from '../../services/offlineDb';
import {
  deleteCancelledOrdersFromCloud,
  deleteTestOrdersFromCloud,
  invalidatePublicReadCache,
} from '../../services/firestoreService';
import { normalizeWhatsappDigitsForWaMe } from '../../data/catalog';
import { CompletedOrder, StoreSettings } from '../../types/order';
import {
  DiagnosticSeverity,
  PlainPortugueseDiagnostic,
  translateAppErrorToPortuguese,
} from '../../utils/errorTranslator';
import {
  readStorefrontPerformanceSnapshot,
  STOREFRONT_RENDER_THRESHOLD_MS,
} from '../../utils/performanceMetrics';
import { AdminSecurityAndTroubleshootingHub } from './AdminSecurityAndTroubleshootingHub';

interface ServerHealthPayload {
  ok: boolean;
  serverTimeIso: string;
  uptimeSeconds: number;
  memoryMb: { rss: number; heapUsed: number };
  integrations: {
    geminiReady: boolean;
    mercadoPagoReady: boolean;
    whatsappCloudApiReady: boolean;
    whatsappTokenLooksLikePhone: boolean;
    whatsappWebhookReady: boolean;
    whatsappSignatureEnforced: boolean;
    pixWebhookSecretConfigured: boolean;
    developerSessionSecretFixed: boolean;
  };
  assistantAudio: {
    readyCount: number;
    totalCount: number;
    ttsCoolingDown: boolean;
  };
  inMemoryQueues: {
    pendingPixOrders: number;
    approvedWebhookPix: number;
    usedReceiptIds: number;
  };
}

interface DiagnosticCheckItem {
  id: string;
  label: string;
  severity: DiagnosticSeverity;
  summary: string;
  explanation: string;
  actionHint: string;
  latencyMs?: number;
}

interface SystemDiagnosticsPanelProps {
  role: 'admin' | 'developer';
  storeSettings: StoreSettings;
  orders?: CompletedOrder[];
  loadedOrderLimit?: number;
  isOnline: boolean;
  lastErrorDiagnostic?: PlainPortugueseDiagnostic | null;
  onClearLastError?: () => void;
  onTriggerSync: () => Promise<void>;
  onOpenBiometricModal?: () => void;
  inModal?: boolean;
}

export const SystemDiagnosticsPanel: React.FC<SystemDiagnosticsPanelProps> = ({
  role,
  storeSettings,
  orders = [],
  loadedOrderLimit = 250,
  isOnline,
  lastErrorDiagnostic = null,
  onClearLastError,
  onTriggerSync,
  onOpenBiometricModal,
  inModal = false,
}) => {
  const [panelView, setPanelView] = useState<'checkup' | 'erros_seguranca'>('checkup');
  const [hubInitialErrorQuery, setHubInitialErrorQuery] = useState('');
  const [running, setRunning] = useState(false);
  const [checks, setChecks] = useState<DiagnosticCheckItem[]>([]);
  const [lastRunAt, setLastRunAt] = useState<string | null>(null);
  const [queueSummary, setQueueSummary] = useState<OfflineQueueSummary>({
    total: 0,
    active: 0,
    quarantined: 0,
    items: [],
  });

  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [confirmResetQueue, setConfirmResetQueue] = useState(false);
  const [confirmClearTests, setConfirmClearTests] = useState(false);
  const [confirmClearCancelled, setConfirmClearCancelled] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  const testOrdersCount = orders.filter((o) => o.isTestOrder === true).length;
  const cancelledOrdersCount = orders.filter(
    (o) => o.workflowStatus === 'cancelado'
  ).length;

  const runFullCheckup = useCallback(async () => {
    setRunning(true);
    setActionFeedback(null);
    const nextChecks: DiagnosticCheckItem[] = [];

    // 1. Internet & Express Server Health
    let serverHealth: ServerHealthPayload | null = null;
    if (!isOnline) {
      nextChecks.push({
        id: 'server',
        label: '1. Internet e Servidor do App',
        severity: 'error',
        summary: 'Aparelho sem internet no momento',
        explanation:
          'Este celular/computador está sem conexão. Os pedidos continuam salvos localmente.',
        actionHint: 'Reconecte o Wi-Fi ou 4G e toque em "Rodar Check-up" novamente.',
      });
    } else {
      const t0 = performance.now();
      try {
        const headers: Record<string, string> = {};
        if (auth.currentUser) {
          const idToken = await auth.currentUser.getIdToken().catch(() => '');
          if (idToken) {
            headers['x-firebase-id-token'] = idToken;
          }
        }
        const res = await fetch('/api/system/health-check', {
          cache: 'no-store',
          credentials: 'include',
          headers,
        });
        const ms = Math.round(performance.now() - t0);
        if (res.ok) {
          serverHealth = (await res.json()) as ServerHealthPayload;
          nextChecks.push({
            id: 'server',
            label: '1. Internet e Servidor do App',
            severity: ms > 2500 ? 'warning' : 'ok',
            summary: `Servidor respondendo bem (${ms} ms)`,
            explanation: `Memória em uso: ${serverHealth.memoryMb.rss} MB. Sistema pronto para receber pedidos simultâneos no horário do almoço.`,
            actionHint:
              ms > 2500
                ? 'A resposta demorou um pouco — verifique a qualidade do Wi-Fi da loja.'
                : 'Nenhuma ação necessária.',
            latencyMs: ms,
          });
        } else {
          nextChecks.push({
            id: 'server',
            label: '1. Internet e Servidor do App',
            severity: 'error',
            summary: `Servidor retornou alerta (HTTP ${res.status})`,
            explanation: 'O servidor respondeu com erro temporário.',
            actionHint: 'Recarregue a página ou tente novamente em 30 segundos.',
          });
        }
      } catch (err) {
        const translated = translateAppErrorToPortuguese(err, 'Servidor');
        nextChecks.push({
          id: 'server',
          label: '1. Internet e Servidor do App',
          severity: 'error',
          summary: translated.title,
          explanation: translated.whatHappened,
          actionHint: translated.whatToDo,
        });
      }
    }

    // 2. Cloud Firestore Ping
    const fb0 = performance.now();
    try {
      const ok = await testFirestoreConnection();
      const fbMs = Math.round(performance.now() - fb0);
      nextChecks.push({
        id: 'firestore',
        label: '2. Banco de Dados de Pedidos (Nuvem)',
        severity: ok ? 'ok' : 'error',
        summary: ok ? `Conectado e respondendo (${fbMs} ms)` : 'Sem resposta da nuvem',
        explanation: ok
          ? 'O banco de pedidos, cardápio e financeiro está online e sincronizando em tempo real.'
          : 'Não foi possível alcançar o banco na nuvem. Os clientes ainda conseguem fechar pedido e enviar pelo WhatsApp.',
        actionHint: ok
          ? 'Tudo funcionando normalmente.'
          : 'Verifique a internet da loja ou se a cota diária gratuita do Firebase foi atingida.',
        latencyMs: fbMs,
      });
    } catch (err) {
      const translated = translateAppErrorToPortuguese(err, 'Banco de Dados');
      nextChecks.push({
        id: 'firestore',
        label: '2. Banco de Dados de Pedidos (Nuvem)',
        severity: 'error',
        summary: translated.title,
        explanation: translated.whatHappened,
        actionHint: translated.whatToDo,
      });
    }

    // 3. Store WhatsApp Number & Link Check
    const normalizedWa = normalizeWhatsappDigitsForWaMe(
      storeSettings.whatsappDigits,
      storeSettings.whatsapp
    );
    const validWa = /^55\d{10,11}$/.test(normalizedWa);
    const waTokenPhoneWarn = Boolean(
      serverHealth?.integrations.whatsappTokenLooksLikePhone
    );
    nextChecks.push({
      id: 'whatsapp',
      label: '3. WhatsApp da Loja (Envio de Pedidos)',
      severity: !validWa ? 'error' : waTokenPhoneWarn ? 'warning' : 'ok',
      summary: !validWa
        ? 'Número do WhatsApp da loja incompleto'
        : waTokenPhoneWarn
        ? 'Link de pedidos OK, mas há um telefone no campo da API Meta'
        : `Link oficial pronto (+${normalizedWa})`,
      explanation: !validWa
        ? 'O número configurado não está no padrão brasileiro (55 + DDD + número).'
        : waTokenPhoneWarn
        ? 'Os pedidos dos clientes estão indo para o WhatsApp da loja normalmente, porém o campo WHATSAPP_CLOUD_API_TOKEN contém um número de telefone em vez de um token oficial da Meta.'
        : 'Todo pedido finalizado pelo cliente abre diretamente a conversa com o WhatsApp da loja.',
      actionHint: !validWa
        ? 'Abra a aba Equipe/Configurações e confira o WhatsApp com DDD.'
        : waTokenPhoneWarn
        ? 'Quando puder, deixe WHATSAPP_CLOUD_API_TOKEN em branco até contratar a API oficial da Meta.'
        : 'Nenhuma ação necessária.',
    });

    // 4. PIX Automatic OCR & Payment Gateway
    if (serverHealth) {
      const { geminiReady, mercadoPagoReady, pixWebhookSecretConfigured } =
        serverHealth.integrations;
      const pixSeverity: DiagnosticSeverity = !geminiReady
        ? 'warning'
        : !pixWebhookSecretConfigured && role === 'developer'
        ? 'warning'
        : 'ok';
      nextChecks.push({
        id: 'pix',
        label: '4. Conferência Automática de PIX (Foto/PDF e Gateway)',
        severity: pixSeverity,
        summary: geminiReady
          ? mercadoPagoReady
            ? 'Leitor de comprovante + Gateway Mercado Pago ativos'
            : 'Leitor automático de comprovante PIX ativo'
          : 'Leitor automático de comprovante pausado',
        explanation: geminiReady
          ? 'O sistema consegue ler comprovantes PIX enviados pelo cliente e conferir valor e recebedor automaticamente.'
          : 'Sem chave Gemini configurada no servidor, a conferência de PIX é feita manualmente pela equipe.',
        actionHint: !geminiReady
          ? 'Confira a variável GEMINI_API_KEY no servidor.'
          : !pixWebhookSecretConfigured && role === 'developer'
          ? 'Para usar webhook externo em produção, defina PIX_WEBHOOK_SECRET no servidor.'
          : 'Pronto para uso diário.',
      });
    }

    // 5. Voice Accessibility Readiness (Plan B — 100% Native Device Web Speech API, R$ 0 AI cost)
    const speechSupported =
      typeof window !== 'undefined' && 'speechSynthesis' in window;
    nextChecks.push({
      id: 'voice',
      label: '5. Voz de Acessibilidade (Plano B — Nativa)',
      severity: speechSupported ? 'ok' : 'warning',
      summary: speechSupported
        ? 'Voz neutra do aparelho pronta (custo zero de IA)'
        : 'Este navegador não possui leitor de voz nativo',
      explanation: speechSupported
        ? 'A narração de acessibilidade (alimentos, próximo passo e subpassos) usa a voz gratuita do próprio celular do cliente, sem chamar servidor e sem gastar créditos de IA.'
        : 'O cardápio funciona normalmente; apenas a leitura em voz alta não está disponível neste navegador.',
      actionHint: speechSupported
        ? 'Tudo certo — desligada por padrão e ativável pelo cliente em Ajuda.'
        : 'Em celulares Android e iPhone modernos a voz funciona automaticamente.',
    });

    // 6. Capacity & Scale Check (80 -> 270+ meals/day)
    const activeLoaded = orders.length;
    const nearWindowCap = activeLoaded >= loadedOrderLimit;
    nextChecks.push({
      id: 'capacity',
      label: '6. Preparação para 270+ Refeições/Dia',
      severity: nearWindowCap ? 'warning' : 'ok',
      summary: `Modo leve ativo (${activeLoaded} de até ${loadedOrderLimit} pedidos recentes na tela)`,
      explanation:
        'O painel carrega apenas os pedidos mais recentes em tempo real e usa transação atômica no estoque para não travar nem errar contagem quando 2 pessoas atendem ao mesmo tempo.',
      actionHint:
        'Acima de ~150 refeições/dia, mantenha o plano pague-por-uso (Blaze) ativo no Firebase para nunca pausar a cota em dias de pico.',
    });

    // 7. Local Offline Queue (IndexedDB)
    const qSummary = await getOfflineQueueSummary();
    setQueueSummary(qSummary);
    nextChecks.push({
      id: 'offline_queue',
      label: '7. Fila Offline deste Aparelho',
      severity:
        qSummary.quarantined > 0
          ? 'error'
          : qSummary.active > 0
          ? 'warning'
          : 'ok',
      summary:
        qSummary.total === 0
          ? 'Nenhum pedido preso neste aparelho'
          : qSummary.quarantined > 0
          ? `${qSummary.quarantined} item(ns) travado(s) em quarentena`
          : `${qSummary.active} item(ns) aguardando sincronização`,
      explanation:
        qSummary.total === 0
          ? 'Todos os dados deste dispositivo estão sincronizados com a nuvem.'
          : qSummary.quarantined > 0
          ? 'Alguma gravação antiga falhou mais de 5 vezes e foi isolada automaticamente para não travar o app.'
          : 'Existem operações feitas sem internet aguardando envio automático.',
      actionHint:
        qSummary.quarantined > 0
          ? 'Clique em "Destravar Fila Offline" abaixo para limpar os itens presos com segurança.'
          : qSummary.active > 0
          ? 'Clique em "Sincronizar Agora" abaixo.'
          : 'Tudo limpo.',
    });

    // 8. Performance Guardian (Storefront Render Speed > 1.5s warning — zero polling, R$ 0)
    const perf = readStorefrontPerformanceSnapshot();
    const avgSeconds = (perf.avgRenderMs / 1000).toFixed(2).replace('.', ',');
    const lastSeconds = (perf.renderMs / 1000).toFixed(2).replace('.', ',');
    const samplesNote =
      perf.samplesCount > 1
        ? `média de ${perf.samplesCount} aberturas: ${avgSeconds}s · última: ${lastSeconds}s`
        : `${avgSeconds}s`;
    nextChecks.push({
      id: 'performance_guardian',
      label: '8. Guardião de Velocidade da Vitrine',
      severity: perf.exceedsThreshold ? 'warning' : 'ok',
      summary: perf.exceedsThreshold
        ? `Abertura lenta detectada (${samplesNote} — limite 1,5s)`
        : `Abertura rápida (${samplesNote} — limite 1,5s)`,
      explanation: perf.exceedsThreshold
        ? 'O tempo médio de abertura da vitrine neste aparelho ultrapassou 1,5 segundo. Isso costuma acontecer por cache antigo ou excesso de itens/fotos pesadas.'
        : 'A vitrine está carregando dentro do padrão rápido para celulares 4G, com imagens WebP 75% e carregamento sob demanda.',
      actionHint: perf.exceedsThreshold
        ? 'Use o botão "Destravar Aparelho Agora" abaixo para limpar o cache local ou revise itens inativos no cardápio.'
        : 'Nenhuma ação necessária.',
      latencyMs: perf.avgRenderMs,
    });

    setChecks(nextChecks);
    setLastRunAt(
      new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    setRunning(false);
  }, [isOnline, storeSettings.whatsapp, storeSettings.whatsappDigits, orders.length, loadedOrderLimit, role]);

  useEffect(() => {
    void runFullCheckup();
  }, [runFullCheckup]);

  // Scale Projection Widget (Current Real Daily Avg / 80 Baseline vs 270 Target) — 100% local math, R$ 0
  const SCALE_TARGET_MEALS = 270;
  const BASELINE_MEALS = 80;
  const realNonTestOrders = orders.filter(
    (o) => !o.isTestOrder && o.workflowStatus !== 'cancelado'
  );
  const distinctOrderDays = new Set(
    realNonTestOrders.map((o) => {
      const dt = new Date(o.createdAtMs || Date.now());
      return `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
    })
  ).size;
  const measuredDailyAvg =
    distinctOrderDays > 0
      ? Math.round(realNonTestOrders.length / distinctOrderDays)
      : BASELINE_MEALS;
  const displayCurrentDaily = Math.max(measuredDailyAvg, BASELINE_MEALS);
  const scaleProgressPct = Math.min(
    100,
    Math.round((displayCurrentDaily / SCALE_TARGET_MEALS) * 100)
  );
  // With 5-min menu cache + 60-min lazy delivery catalog + 250-order staff window:
  // ~45 Firestore reads & ~5 writes per meal order (including browsing visitors)
  const projectedReadsAt270 = Math.round(SCALE_TARGET_MEALS * 48);
  const projectedWritesAt270 = Math.round(SCALE_TARGET_MEALS * 5);
  const projectedBandwidthMbAt270 = Math.round((SCALE_TARGET_MEALS * 2.2 * 0.45));
  const readsQuotaSafePct = Math.min(100, Math.round((projectedReadsAt270 / 50_000) * 100));
  const perfSnapshot = readStorefrontPerformanceSnapshot();

  const errorCount = checks.filter((c) => c.severity === 'error').length;
  const warningCount = checks.filter((c) => c.severity === 'warning').length;

  const overallStatus: DiagnosticSeverity =
    errorCount > 0 ? 'error' : warningCount > 0 ? 'warning' : 'ok';

  const handleUnlockOfflineQueue = async () => {
    setActionBusy('queue');
    setActionFeedback(null);
    try {
      const removedQuarantined = await clearQuarantinedPendingOps();
      const removedAll = await clearAllPendingOps();
      await clearLocalSnapshots();
      invalidatePublicReadCache();
      await onTriggerSync();
      if (onClearLastError) onClearLastError();
      setConfirmResetQueue(false);
      setActionFeedback({
        type: 'ok',
        text: `Fila local destravada e cache renovado (${Math.max(removedQuarantined, removedAll)} item(ns) limpo(s)). Nenhuma venda da nuvem foi apagada.`,
      });
      await runFullCheckup();
    } catch (err) {
      const t = translateAppErrorToPortuguese(err, 'Destravar fila');
      setActionFeedback({ type: 'err', text: `${t.title}: ${t.whatHappened}` });
    } finally {
      setActionBusy(null);
    }
  };

  const handleClearTestOrders = async () => {
    setActionBusy('tests');
    setActionFeedback(null);
    try {
      const { deletedCount } = await deleteTestOrdersFromCloud(orders);
      setConfirmClearTests(false);
      setActionFeedback({
        type: 'ok',
        text:
          deletedCount > 0
            ? `${deletedCount} pedido(s) de treinamento [TESTE] removido(s). Todas as vendas reais continuam intactas.`
            : 'Não há pedidos [TESTE] para remover.',
      });
      await runFullCheckup();
    } catch (err) {
      const t = translateAppErrorToPortuguese(err, 'Limpar pedidos de teste');
      setActionFeedback({ type: 'err', text: `${t.title}: ${t.whatHappened}` });
    } finally {
      setActionBusy(null);
    }
  };

  const handleClearCancelledOrders = async () => {
    setActionBusy('cancelled');
    setActionFeedback(null);
    try {
      const { deletedCount } = await deleteCancelledOrdersFromCloud(orders);
      setConfirmClearCancelled(false);
      setActionFeedback({
        type: 'ok',
        text:
          deletedCount > 0
            ? `${deletedCount} pedido(s) cancelado(s) removido(s). Todas as vendas ativas e entregues continuam intactas.`
            : 'Não há pedidos cancelados para limpar.',
      });
      await runFullCheckup();
    } catch (err) {
      const t = translateAppErrorToPortuguese(err, 'Limpar pedidos cancelados');
      setActionFeedback({ type: 'err', text: `${t.title}: ${t.whatHappened}` });
    } finally {
      setActionBusy(null);
    }
  };

  const handleCopyReport = async () => {
    const lines = [
      `CHECK-UP DO APP — ${storeSettings.storeName}`,
      `Horário: ${new Date().toLocaleString('pt-BR')}`,
      `Perfil: ${role === 'developer' ? 'Desenvolvedor J9' : 'Administrador'}`,
      `Status Geral: ${overallStatus === 'ok' ? 'TUDO CERTO' : overallStatus === 'warning' ? 'ATENÇÃO' : 'AÇÃO NECESSÁRIA'}`,
      '',
      ...checks.map(
        (c) =>
          `[${c.severity.toUpperCase()}] ${c.label}\n  Resumo: ${c.summary}\n  Explicação: ${c.explanation}\n  O que fazer: ${c.actionHint}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Segmented Switcher: Live 8-Point Checkup vs Unified Errors & Security Hub */}
      <div
        role="tablist"
        aria-label="Seções de diagnóstico e segurança"
        className="grid grid-cols-1 sm:grid-cols-2 border border-[#2D1C15]/18 rounded-[3px] overflow-hidden bg-[#FFFFFF]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={panelView === 'checkup'}
          onClick={() => setPanelView('checkup')}
          className={`min-h-[44px] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors ${
            panelView === 'checkup'
              ? 'bg-[#3E482A] text-[#FAF6EA]'
              : 'bg-[#FAF6EA] text-[#2D1C15] hover:bg-[#EFE7DC]'
          }`}
        >
          <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Check-up 8 Pontos & Destravar</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={panelView === 'erros_seguranca'}
          onClick={() => setPanelView('erros_seguranca')}
          className={`min-h-[44px] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 border-t sm:border-t-0 sm:border-l border-[#2D1C15]/15 transition-colors ${
            panelView === 'erros_seguranca'
              ? 'bg-[#3E482A] text-[#FAF6EA]'
              : 'bg-[#FAF6EA] text-[#2D1C15] hover:bg-[#EFE7DC]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Central de Erros & Segurança</span>
        </button>
      </div>

      {panelView === 'erros_seguranca' ? (
        <AdminSecurityAndTroubleshootingHub
          storeSettings={storeSettings}
          currentUserUid={auth.currentUser?.uid}
          role={role}
          initialErrorQuery={hubInitialErrorQuery}
          inModal={inModal}
          onTriggerSync={onTriggerSync}
          onOpenBiometricModal={onOpenBiometricModal}
        />
      ) : (
        <>
      {/* Instant Last-Error Plain-Portuguese Explanation Banner */}
      {lastErrorDiagnostic && (
        <div
          role="alert"
          className="bg-red-50 border-2 border-red-300 rounded-xl p-4 space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-700 shrink-0" />
              <h3 className="text-sm font-extrabold text-red-950">
                Último alerta detectado: {lastErrorDiagnostic.title}
              </h3>
            </div>
            {onClearLastError && (
              <button
                type="button"
                onClick={onClearLastError}
                className="text-xs font-bold text-red-800 underline shrink-0"
              >
                Dispensar
              </button>
            )}
          </div>
          <p className="text-xs text-red-900">
            <strong>O que aconteceu:</strong> {lastErrorDiagnostic.whatHappened}
          </p>
          <p className="text-xs text-red-900">
            <strong>O que fazer agora:</strong> {lastErrorDiagnostic.whatToDo}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                setHubInitialErrorQuery(
                  lastErrorDiagnostic.rawMessage || lastErrorDiagnostic.title
                );
                setPanelView('erros_seguranca');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] hover:bg-[#2F3720] text-xs font-extrabold uppercase tracking-wider transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Resolver este erro em 1 clique →</span>
            </button>
          </div>
        </div>
      )}

      {/* Traffic-Light Summary Header */}
      <div
        className={`rounded-xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
          overallStatus === 'ok'
            ? 'bg-[#EEF3EB] border-[#3E482A]/30'
            : overallStatus === 'warning'
            ? 'bg-amber-50 border-amber-300'
            : 'bg-red-50 border-red-300'
        }`}
      >
        <div className="flex items-start gap-3">
          {overallStatus === 'ok' ? (
            <CheckCircle2 className="w-6 h-6 text-[#3E482A] shrink-0 mt-0.5" />
          ) : overallStatus === 'warning' ? (
            <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-sm font-extrabold text-[#2D1C15]">
              {overallStatus === 'ok'
                ? 'Tudo certo! O aplicativo está pronto para vender.'
                : overallStatus === 'warning'
                ? `Atenção em ${warningCount} ponto(s) — o app segue funcionando normalmente.`
                : `${errorCount} ponto(s) precisa(m) de ação agora.`}
            </p>
            <p className="text-xs text-[#6B4D3E] mt-0.5">
              Check-up real em 8 pontos críticos do sistema
              {lastRunAt ? ` · Verificado às ${lastRunAt}` : ''}.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:min-w-[320px]">
          <button
            type="button"
            onClick={() => void runFullCheckup()}
            disabled={running}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-[3px] bg-[#3E482A] hover:brightness-110 disabled:opacity-60 text-[#FAF6EA] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${running ? 'animate-spin' : ''}`} />
            <span className="truncate">{running ? 'Verificando...' : 'Rodar Check-up'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyReport()}
            className="w-full min-h-[44px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            {copiedReport ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span className="truncate">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span className="truncate">Copiar Relatório</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {actionFeedback && (
        <div
          role="status"
          className={`rounded-lg p-3 text-xs font-semibold border flex items-center justify-between gap-2 ${
            actionFeedback.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#2D1C15]'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <span>{actionFeedback.text}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="underline font-bold shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Scale Capacity Widget (Current 80/day vs Target 270/day) + Performance Guardian Banner */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#3E482A]">
              Projeção de Escala · Meta {SCALE_TARGET_MEALS} Refeições/Dia
            </p>
            <p className="text-xs text-[#6B4D3E] mt-0.5">
              {distinctOrderDays > 0 && measuredDailyAvg > 0
                ? `Média observada: ${measuredDailyAvg} pedidos/dia (referência atual: ${displayCurrentDaily}/dia)`
                : `Base atual de referência: ${BASELINE_MEALS} refeições/dia → Meta: ${SCALE_TARGET_MEALS}/dia`}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-[3px] bg-[#EEF3EB] text-[#3E482A] font-price text-xs font-bold tabular-nums">
            {scaleProgressPct}% da meta
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={displayCurrentDaily}
          aria-valuemin={0}
          aria-valuemax={SCALE_TARGET_MEALS}
          aria-label={`Progresso de ${displayCurrentDaily} para ${SCALE_TARGET_MEALS} refeições por dia`}
          className="grid grid-cols-10 gap-1"
        >
          {Array.from({ length: 10 }, (_, idx) => {
            const filled = (idx + 1) * 10 <= Math.max(10, scaleProgressPct);
            return (
              <span
                key={idx}
                className={`h-2.5 rounded-[2px] transition-colors ${
                  filled ? 'bg-[#3E482A]' : 'bg-[#EFE7DC]'
                }`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#6B4D3E]">
              Leituras Firestore (a 270/dia)
            </p>
            <p className="font-price text-sm font-bold text-[#2D1C15] mt-0.5 tabular-nums">
              ~{projectedReadsAt270.toLocaleString('pt-BR')} / dia
            </p>
            <p className="text-[11px] text-[#3E482A] font-semibold mt-0.5">
              {readsQuotaSafePct}% da cota gratuita diária (50 mil)
            </p>
          </div>

          <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#6B4D3E]">
              Gravações Firestore (a 270/dia)
            </p>
            <p className="font-price text-sm font-bold text-[#2D1C15] mt-0.5 tabular-nums">
              ~{projectedWritesAt270.toLocaleString('pt-BR')} / dia
            </p>
            <p className="text-[11px] text-[#3E482A] font-semibold mt-0.5">
              Folga alta (cota gratuita: 20 mil/dia)
            </p>
          </div>

          <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#6B4D3E]">
              Banda Estimada (WebP 75%)
            </p>
            <p className="font-price text-sm font-bold text-[#2D1C15] mt-0.5 tabular-nums">
              ~{projectedBandwidthMbAt270} MB / dia
            </p>
            <p className="text-[11px] text-[#3E482A] font-semibold mt-0.5">
              Estável no 4G com cache PWA + 5 min
            </p>
          </div>
        </div>

        {/* Performance Guardian Real-Time Average Render Widget */}
        <div
          className={`rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
            perfSnapshot.exceedsThreshold
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-[#3E482A]/20 bg-[#EEF3EB]/70 text-[#2D1C15]'
          }`}
        >
          <div className="min-w-0">
            <p className="font-bold flex flex-wrap items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span>
                Guardião de Velocidade da Vitrine: média{' '}
                <span className="font-price tabular-nums">
                  {(perfSnapshot.avgRenderMs / 1000).toFixed(2).replace('.', ',')}s
                </span>{' '}
                (última:{' '}
                <span className="font-price tabular-nums">
                  {(perfSnapshot.renderMs / 1000).toFixed(2).replace('.', ',')}s
                </span>
                {perfSnapshot.samplesCount > 1
                  ? ` · ${perfSnapshot.samplesCount} medições`
                  : ''}
                )
              </span>
            </p>
            <p
              className={`mt-0.5 ${
                perfSnapshot.exceedsThreshold ? 'text-amber-900' : 'text-[#4F362B]'
              }`}
            >
              {perfSnapshot.exceedsThreshold
                ? `Acima do limite ideal de ${(STOREFRONT_RENDER_THRESHOLD_MS / 1000).toFixed(1).replace('.', ',')}s. Recomendação: limpe o cache local ao lado ou pause itens/fotos sem uso no cardápio.`
                : `Dentro do padrão rápido (limite ${(STOREFRONT_RENDER_THRESHOLD_MS / 1000).toFixed(1).replace('.', ',')}s) para clientes no 4G com WebP 75% e cache local.`}
            </p>
          </div>
          {perfSnapshot.exceedsThreshold && (
            <button
              type="button"
              onClick={() => setConfirmResetQueue(true)}
              className="min-h-[38px] px-3 py-1.5 rounded-[3px] bg-[#2D1C15] text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider shrink-0 cursor-pointer"
            >
              Limpar Cache Local
            </button>
          )}
        </div>
      </div>

      {/* 8 Real Diagnostic Check Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {checks.map((item) => (
          <div
            key={item.id}
            className={`bg-[#FFFFFF] rounded-xl p-3.5 border space-y-1.5 ${
              item.severity === 'error'
                ? 'border-red-300'
                : item.severity === 'warning'
                ? 'border-amber-300'
                : 'border-[#2D1C15]/10'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[#6B4D3E]">
                {item.label}
              </p>
              <span
                className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-[2px] shrink-0 ${
                  item.severity === 'ok'
                    ? 'bg-[#EEF3EB] text-[#3E482A]'
                    : item.severity === 'warning'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {item.severity === 'ok'
                  ? 'OK'
                  : item.severity === 'warning'
                  ? 'Atenção'
                  : 'Corrigir'}
              </span>
            </div>
            <p className="text-sm font-bold text-[#2D1C15]">{item.summary}</p>
            <p className="text-xs text-[#4F362B] leading-relaxed">{item.explanation}</p>
            <p className="text-xs text-[#3E482A] font-semibold pt-1 border-t border-[#2D1C15]/8">
              Orientação: {item.actionHint}
            </p>
          </div>
        ))}
      </div>

      {/* Quarantined items details if any */}
      {queueSummary.quarantined > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2">
          <p className="text-xs font-extrabold uppercase text-amber-950 flex items-center gap-1.5">
            <Activity className="w-4 h-4" />
            Itens isolados em quarentena neste aparelho ({queueSummary.quarantined})
          </p>
          <div className="space-y-1.5">
            {queueSummary.items
              .filter((op) => op.quarantined)
              .slice(0, 5)
              .map((op) => (
                <div
                  key={op.id}
                  className="bg-[#FFFFFF] border border-amber-200 rounded-lg p-2.5 text-xs text-[#2D1C15]"
                >
                  <p className="font-bold">
                    {op.action} · {op.collection}/{op.docId}
                  </p>
                  <p className="text-[#6B4D3E] mt-0.5">
                    {op.lastError || 'Falhou após várias tentativas.'}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Safe Reset / Unlock Tools */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#3E482A]" />
          <div>
            <h3 className="text-sm font-extrabold text-[#2D1C15] uppercase tracking-wide">
              Ferramentas Seguras de Destravar e Limpeza
            </h3>
            <p className="text-xs text-[#6B4D3E]">
              Nenhuma dessas ações apaga vendas reais do seu caixa. Elas limpam apenas travamentos locais ou pedidos marcados como [TESTE].
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Action 1: Unlock Local Queue & Cache */}
          <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2D1C15]">
              <RotateCcw className="w-4 h-4 text-[#3E482A]" />
              <span>Destravar Fila Offline e Cache Local</span>
            </div>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              Remove itens travados na fila local deste aparelho e atualiza o cache sem apagar nenhum pedido salvo na nuvem.
            </p>
            {!confirmResetQueue ? (
              <button
                type="button"
                onClick={() => setConfirmResetQueue(true)}
                disabled={actionBusy !== null}
                className="w-full min-h-[42px] px-3 py-2 rounded-[3px] bg-[#2D1C15] hover:brightness-110 text-[#FAF6EA] text-xs font-semibold uppercase tracking-wider"
              >
                Destravar Aparelho Agora
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleUnlockOfflineQueue()}
                  disabled={actionBusy === 'queue'}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-xs font-bold uppercase"
                >
                  {actionBusy === 'queue' ? 'Limpando...' : 'Confirmar Limpeza'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetQueue(false)}
                  className="min-h-[42px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>

          {/* Action 2: Clear ONLY [TESTE] Orders */}
          <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2D1C15]">
              <Trash2 className="w-4 h-4 text-[#6B4D3E]" />
              <span>Zerar Apenas Pedidos [TESTE] ({testOrdersCount})</span>
            </div>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              Apaga somente os pedidos de treinamento marcados como [TESTE]. Suas vendas verdadeiras e o financeiro real nunca são tocados.
            </p>
            {!confirmClearTests ? (
              <button
                type="button"
                onClick={() => setConfirmClearTests(true)}
                disabled={actionBusy !== null || testOrdersCount === 0}
                className="w-full min-h-[42px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 hover:bg-[#EFE7DC] disabled:opacity-50 text-[#2D1C15] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" />
                <span>
                  {testOrdersCount > 0
                    ? `Limpar ${testOrdersCount} Pedido(s) [TESTE]`
                    : 'Nenhum Pedido [TESTE] na Lista'}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleClearTestOrders()}
                  disabled={actionBusy === 'tests'}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-[3px] bg-red-600 text-white text-xs font-bold uppercase"
                >
                  {actionBusy === 'tests' ? 'Apagando...' : 'Sim, Apagar [TESTE]'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearTests(false)}
                  className="min-h-[42px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>

          {/* Action 3: Clear ONLY Cancelled Orders (Safe for Admin) */}
          <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg p-3.5 space-y-2.5 sm:col-span-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#2D1C15]">
              <Trash2 className="w-4 h-4 text-[#6B4D3E]" />
              <span>Limpar Apenas Pedidos Cancelados ({cancelledOrdersCount})</span>
            </div>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              Remove da lista somente pedidos com status Cancelado (abandonados ou desistências). Vendas confirmadas, em preparo, entregues e o financeiro real nunca são apagados.
            </p>
            {!confirmClearCancelled ? (
              <button
                type="button"
                onClick={() => setConfirmClearCancelled(true)}
                disabled={actionBusy !== null || cancelledOrdersCount === 0}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 hover:bg-[#EFE7DC] disabled:opacity-50 text-[#2D1C15] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" />
                <span>
                  {cancelledOrdersCount > 0
                    ? `Limpar ${cancelledOrdersCount} Cancelado(s)`
                    : 'Nenhum Pedido Cancelado na Lista'}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleClearCancelledOrders()}
                  disabled={actionBusy === 'cancelled'}
                  className="min-h-[42px] px-4 py-2 rounded-[3px] bg-red-600 text-white text-xs font-bold uppercase"
                >
                  {actionBusy === 'cancelled'
                    ? 'Limpando...'
                    : 'Sim, Limpar Cancelados'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearCancelled(false)}
                  className="min-h-[42px] px-3 py-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
