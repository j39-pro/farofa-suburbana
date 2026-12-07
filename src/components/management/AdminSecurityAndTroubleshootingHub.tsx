import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Code2,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileDown,
  Fingerprint,
  HardDrive,
  KeyRound,
  Lightbulb,
  Lock,
  Monitor,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Unlock,
  UserCheck,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import firebaseConfig from '../../../firebase-applet-config.json';
import { auth, reconnectFirestoreNetwork } from '../../firebase';
import {
  invalidatePublicReadCache,
  saveStoreSettings,
} from '../../services/firestoreService';
import {
  clearLocalSnapshots,
  clearQuarantinedPendingOps,
  getOfflineQueueSummary,
} from '../../services/offlineDb';
import { StoreSettings } from '../../types/order';
import {
  ALL_ERROR_ENTRIES,
  ERROR_GUIDE_MODULES,
  ErrorGuideModuleId,
  ErrorMatchResult,
  ErrorProcedureLesson,
  RepairActionKey,
  formatErrorGuideMarkdown,
  formatErrorGuidePlainText,
  matchErrorProcedures,
} from '../../data/errorProceduresGuide';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';
import {
  clearAdminAuthRateLimits,
  getStandaloneBiometricUrl,
  isRunningInsideIframe,
} from '../../utils/biometricPasskey';
import {
  OptimizedImageCacheStats,
  clearOptimizedImageCache,
  getOptimizedImageCacheStats,
} from '../../utils/optimizedImageCacheDb';
import {
  PortalReadingScale,
  VisualAccessibilityMenu,
} from './PortalReadingBar';
import { NarrationControl } from '../NarrationControl';

export interface AdminSecurityAndTroubleshootingHubProps {
  storeSettings: StoreSettings;
  currentUserUid?: string;
  role?: 'admin' | 'developer';
  initialErrorQuery?: string;
  developerToken?: string | null;
  inModal?: boolean;
  onTriggerSync?: () => Promise<void>;
  onOpenBiometricModal?: () => void;
}

type HubTopicId = 'reparo' | ErrorGuideModuleId | 'favoritos';
type DeviceGuideTab = 'mobile' | 'desktop';
type AudienceView = 'adm' | 'dev';
type AuditSubFilter = 'bookmarks' | 'atual' | 'preventivo' | 'all';

interface LiveHealthSnapshot {
  checkedAt: string;
  latencyMs: number;
  uptimeSeconds: number;
  memoryMb: { rss: number; heapUsed: number };
  integrations: {
    geminiReady: boolean;
    mercadoPagoReady: boolean;
    whatsappCloudApiReady: boolean;
    whatsappTokenLooksLikePhone: boolean;
    whatsappWebhookReady: boolean;
    pixWebhookSecretConfigured: boolean;
  };
  assistantAudio: {
    readyCount: number;
    totalCount: number;
    ttsCoolingDown: boolean;
  };
}

const BOOKMARK_STORAGE_KEY = 'farofa_error_guide_bookmarks_v1';

const QUICK_ERROR_SHORTCUTS: { label: string; query: string }[] = [
  { label: 'Digital', query: 'NotAllowedError digital nao autorizada' },
  { label: 'Offline', query: 'client is offline currently offline' },
  { label: 'Permissão', query: 'Missing or insufficient permissions' },
  { label: 'Target ID', query: 'Target ID already exists' },
  { label: 'HTTP 429', query: 'HTTP 429 muitas tentativas bloqueado' },
  { label: 'Câmera', query: 'camera permissao negada NotAllowedError' },
  { label: 'PIX 503', query: 'PIX 503 502 gateway mercado pago' },
];

function readStoredBookmarks(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}

export const AdminSecurityAndTroubleshootingHub: React.FC<
  AdminSecurityAndTroubleshootingHubProps
> = ({
  storeSettings,
  currentUserUid,
  role = 'admin',
  initialErrorQuery = '',
  developerToken = null,
  inModal = false,
  onTriggerSync,
  onOpenBiometricModal,
}) => {
  const [audienceView, setAudienceView] = useState<AudienceView>(
    role === 'developer' ? 'dev' : 'adm'
  );
  // Panoramic 6-card hub by default (null = all 6 symmetrical topic cards visible without scrolling)
  const [activeTopic, setActiveTopic] = useState<HubTopicId | null>(null);
  const [auditSubFilter, setAuditSubFilter] =
    useState<AuditSubFilter>('bookmarks');
  const [searchQuery, setSearchQuery] = useState(initialErrorQuery);
  const [readingScale, setReadingScale] =
    useState<PortalReadingScale>('standard');
  const [focusReadingMode, setFocusReadingMode] = useState(false);
  const [deviceTab, setDeviceTab] = useState<DeviceGuideTab>('mobile');
  const [bookmarks, setBookmarks] = useState<string[]>(() =>
    readStoredBookmarks()
  );
  const [openLessonId, setOpenLessonId] = useState<string | null>(null);

  // Live Repair & Health States
  const [busyAction, setBusyAction] = useState<RepairActionKey | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [liveHealth, setLiveHealth] = useState<LiveHealthSnapshot | null>(null);
  const [copiedGuide, setCopiedGuide] = useState(false);
  const [cacheStats, setCacheStats] = useState<OptimizedImageCacheStats>({
    count: 0,
    totalKb: 0,
    supported: true,
  });
  const [queuePendingCount, setQueuePendingCount] = useState<{
    active: number;
    quarantined: number;
  }>({ active: 0, quarantined: 0 });

  const hubTopRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Sync external pre-filled error query (from SystemDiagnosticsPanel / DeveloperPortal)
  useEffect(() => {
    const trimmed = initialErrorQuery.trim();
    if (trimmed) {
      setSearchQuery(trimmed);
      const matches = matchErrorProcedures(trimmed);
      if (matches.length > 0) {
        setActiveTopic(matches[0].entry.moduleId);
        setOpenLessonId(matches[0].entry.id);
      }
    }
  }, [initialErrorQuery]);

  useEffect(() => {
    setAudienceView(role === 'developer' ? 'dev' : 'adm');
  }, [role]);

  const screenCaptureBlocked = storeSettings.blockScreenCapture === true;
  const runningInIframe = useMemo(() => isRunningInsideIframe(), []);
  const standaloneHref = useMemo(
    () => getStandaloneBiometricUrl(role === 'developer' ? 'desenvolvedor' : 'gestao'),
    [role]
  );
  const firebaseQuotaHref = useMemo(() => {
    const projectId = firebaseConfig.projectId || '';
    const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
    return `https://console.firebase.google.com/project/${encodeURIComponent(
      projectId
    )}/firestore/databases/${encodeURIComponent(dbId)}/data?openUpgradeDialog=true`;
  }, []);

  const refreshLocalMetrics = useCallback(async () => {
    const [stats, qSummary] = await Promise.all([
      getOptimizedImageCacheStats(),
      getOfflineQueueSummary().catch(() => ({
        total: 0,
        active: 0,
        quarantined: 0,
        items: [],
      })),
    ]);
    setCacheStats(stats);
    setQueuePendingCount({
      active: qSummary.active,
      quarantined: qSummary.quarantined,
    });
  }, []);

  useEffect(() => {
    void refreshLocalMetrics();
  }, [refreshLocalMetrics]);

  const toggleBookmark = (lessonId: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId];
      try {
        window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const catalogStats = useMemo(() => {
    const atualCount = ALL_ERROR_ENTRIES.filter((e) => e.origin === 'atual').length;
    const prevCount = ALL_ERROR_ENTRIES.filter(
      (e) => e.origin === 'preventivo'
    ).length;
    const moduleCounts: Record<ErrorGuideModuleId, number> = {
      acesso_digital: 0,
      nuvem_atualizacoes: 0,
      camera_fotos: 0,
      caixa_operacao: 0,
    };
    ALL_ERROR_ENTRIES.forEach((e) => {
      moduleCounts[e.moduleId] += 1;
    });
    return {
      total: ALL_ERROR_ENTRIES.length,
      atualCount,
      prevCount,
      moduleCounts,
    };
  }, []);

  const matchedResults: ErrorMatchResult[] = useMemo(
    () => matchErrorProcedures(searchQuery),
    [searchQuery]
  );

  const topMatch = matchedResults[0] || null;
  const secondaryMatches = matchedResults.slice(1, 4);
  const hasSearchQuery = searchQuery.trim().length > 0;

  const frameHubTop = useCallback(() => {
    window.requestAnimationFrame(() => {
      hubTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const openTopic = useCallback(
    (topic: HubTopicId) => {
      setActiveTopic(topic);
      if (topic === 'favoritos') {
        setAuditSubFilter(bookmarks.length > 0 ? 'bookmarks' : 'atual');
      }
      if (
        topic === 'acesso_digital' ||
        topic === 'nuvem_atualizacoes' ||
        topic === 'camera_fotos' ||
        topic === 'caixa_operacao'
      ) {
        const mod = ERROR_GUIDE_MODULES.find((m) => m.id === topic);
        const firstLesson = mod?.chapters[0]?.lessons[0]?.id || null;
        setOpenLessonId(firstLesson);
      } else {
        setOpenLessonId(null);
      }
      frameHubTop();
    },
    [bookmarks.length, frameHubTop]
  );

  const closeActiveTopic = useCallback(() => {
    setActiveTopic(null);
    setOpenLessonId(null);
    frameHubTop();
  }, [frameHubTop]);

  const jumpToLesson = useCallback(
    (lessonId: string, moduleId: ErrorGuideModuleId) => {
      setActiveTopic(moduleId);
      setOpenLessonId(lessonId);
      window.setTimeout(() => {
        const el = document.getElementById(`error-lesson-${lessonId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 70);
    },
    []
  );

  // 6 Symmetrical Panoramic Cards (Zero-Scroll Overview)
  const topicCards = useMemo(
    () => [
      {
        id: 'reparo' as HubTopicId,
        shortLabel: 'Reparo',
        title: 'Reparo Rápido (1 Clique)',
        subtitle: '8 ações diretas para destravar sem esperar',
        meta:
          queuePendingCount.quarantined > 0
            ? `${queuePendingCount.quarantined} item(ns) em quarentena`
            : `Print ${screenCaptureBlocked ? 'bloqueado' : 'livre'} · ${cacheStats.count} fotos em cache`,
        icon: <Wrench className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'acesso_digital' as HubTopicId,
        shortLabel: '1. Acesso',
        title: '1. Acesso & Digital',
        subtitle: 'Biometria, Login Google, HTTP 429 e travas',
        meta: `${catalogStats.moduleCounts.acesso_digital} cenários`,
        icon: <Fingerprint className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'nuvem_atualizacoes' as HubTopicId,
        shortLabel: '2. Nuvem',
        title: '2. Nuvem & Atualizações',
        subtitle: 'Offline, Target ID, fila presa e cota Firebase',
        meta: `${catalogStats.moduleCounts.nuvem_atualizacoes} cenários`,
        icon: <Wifi className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'camera_fotos' as HubTopicId,
        shortLabel: '3. Câmera',
        title: '3. Câmera, Fotos & Print',
        subtitle: 'Permissão, espaço cheio, SSIM e cartão ISO',
        meta: `${catalogStats.moduleCounts.camera_fotos} cenários`,
        icon: <Camera className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'caixa_operacao' as HubTopicId,
        shortLabel: '4. Caixa',
        title: '4. Caixa, PIX & Servidor',
        subtitle: 'PIX manual, Gateway 503, IA, WhatsApp e 403',
        meta: `${catalogStats.moduleCounts.caixa_operacao} cenários`,
        icon: <Server className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'favoritos' as HubTopicId,
        shortLabel: 'Favoritos',
        title: 'Favoritos & Auditoria',
        subtitle: 'Atalho para salvos, erros atuais e preventivos',
        meta: `${bookmarks.length} salvo(s) · ${catalogStats.atualCount} atuais · ${catalogStats.prevCount} preventivos`,
        icon: <Bookmark className="w-4 h-4 shrink-0" />,
      },
    ],
    [
      bookmarks.length,
      cacheStats.count,
      catalogStats,
      queuePendingCount.quarantined,
      screenCaptureBlocked,
    ]
  );

  // Active module chapters (when a module 1..4 or favoritos is open)
  const activeTopicChapters = useMemo(() => {
    if (
      activeTopic === 'acesso_digital' ||
      activeTopic === 'nuvem_atualizacoes' ||
      activeTopic === 'camera_fotos' ||
      activeTopic === 'caixa_operacao'
    ) {
      const mod = ERROR_GUIDE_MODULES.find((m) => m.id === activeTopic);
      if (!mod) return [];
      return mod.chapters.map((chap) => ({
        ...chap,
        moduleId: mod.id,
        moduleTitle: mod.tabLabel,
      }));
    }

    if (activeTopic === 'favoritos') {
      return ERROR_GUIDE_MODULES.flatMap((mod) =>
        mod.chapters.map((chap) => ({
          ...chap,
          moduleId: mod.id,
          moduleTitle: mod.tabLabel,
          lessons: chap.lessons.filter((lesson) => {
            if (auditSubFilter === 'bookmarks') {
              return bookmarks.includes(lesson.id);
            }
            if (auditSubFilter === 'atual') return lesson.origin === 'atual';
            if (auditSubFilter === 'preventivo') {
              return lesson.origin === 'preventivo';
            }
            return true;
          }),
        }))
      ).filter((chap) => chap.lessons.length > 0);
    }

    return [];
  }, [activeTopic, auditSubFilter, bookmarks]);

  // =========================================================================
  // 14 REAL 1-CLICK REPAIR ACTION EXECUTORS
  // =========================================================================
  const executeRepairAction = async (key: RepairActionKey) => {
    if (key === 'open_full_tab' || key === 'open_firebase_quota') {
      return;
    }

    setBusyAction(key);
    setActionFeedback(null);

    try {
      switch (key) {
        case 'refresh_google_session': {
          const current = auth.currentUser;
          if (!current) {
            setActionFeedback({
              type: 'err',
              text: 'Nenhuma sessão Google ativa encontrada neste aparelho. Saia e entre novamente com sua conta Google.',
            });
            return;
          }
          await current.getIdToken(true);
          setActionFeedback({
            type: 'ok',
            text: `Crachá digital renovado com sucesso para ${
              current.email || 'sua conta'
            }. Já pode salvar ou consultar a nuvem normalmente.`,
          });
          return;
        }

        case 'reconnect_cloud': {
          await reconnectFirestoreNetwork(true);
          if (onTriggerSync) {
            await onTriggerSync();
          }
          await refreshLocalMetrics();
          setActionFeedback({
            type: 'ok',
            text: 'Conexão com a nuvem restabelecida e fila de pedidos verificada.',
          });
          return;
        }

        case 'clear_quarantined_queue': {
          const removed = await clearQuarantinedPendingOps();
          if (onTriggerSync) {
            await onTriggerSync();
          }
          await refreshLocalMetrics();
          setActionFeedback({
            type: 'ok',
            text:
              removed > 0
                ? `${removed} item(ns) travado(s) em quarentena removido(s) com segurança. Vendas salvas na nuvem seguem intactas.`
                : 'Nenhum item estava em quarentena neste aparelho. Fila local está saudável.',
          });
          return;
        }

        case 'clear_corrupted_snapshots': {
          await clearLocalSnapshots();
          invalidatePublicReadCache();
          if (onTriggerSync) {
            await onTriggerSync();
          }
          await refreshLocalMetrics();
          setActionFeedback({
            type: 'ok',
            text: 'Snapshots locais e cache público limpos. Nenhum dado da nuvem foi apagado — se a tela ainda exibir erro de renderização, clique em "Recarregar App Limpo".',
          });
          return;
        }

        case 'clear_rate_limits': {
          const idToken = auth.currentUser
            ? await auth.currentUser.getIdToken().catch(() => null)
            : null;
          const result = await clearAdminAuthRateLimits(
            idToken,
            developerToken || null
          );
          if (result.ok) {
            const total = result.clearedCount ?? 0;
            const details: string[] = [];
            if ((result.clearedAuthCount ?? 0) > 0) {
              details.push(`${result.clearedAuthCount} bloqueio(s) de login`);
            }
            if ((result.clearedApiBuckets ?? 0) > 0) {
              details.push(`${result.clearedApiBuckets} trava(s) HTTP 429`);
            }
            if ((result.clearedTtsCooldowns ?? 0) > 0) {
              details.push(`${result.clearedTtsCooldowns} pausa(s) de voz IA`);
            }
            setActionFeedback({
              type: 'ok',
              text:
                total > 0
                  ? `Desbloqueio concluído no servidor (${details.join(' · ')}). Toda a equipe e as rotas já estão liberadas.`
                  : 'Nenhum bloqueio temporário (429/login/voz) estava ativo no servidor — tudo 100% liberado.',
            });
          } else {
            setActionFeedback({
              type: 'err',
              text:
                result.error ||
                'Não foi possível limpar os bloqueios agora. Renove a sessão Google (ou login Dev) e tente novamente.',
            });
          }
          return;
        }

        case 'toggle_screen_capture': {
          const nextValue = !screenCaptureBlocked;
          await saveStoreSettings(
            {
              ...storeSettings,
              blockScreenCapture: nextValue,
            },
            currentUserUid || auth.currentUser?.uid || 'admin'
          );
          setActionFeedback({
            type: 'ok',
            text: nextValue
              ? 'Proteção contra print/cópia ATIVADA. Se notar qualquer incômodo ao copiar dados, desligue em 1 clique aqui.'
              : 'Proteção contra print/cópia DESATIVADA. Copiar, colar e tirar prints estão totalmente livres.',
          });
          return;
        }

        case 'test_camera': {
          if (
            typeof navigator === 'undefined' ||
            !navigator.mediaDevices ||
            typeof navigator.mediaDevices.getUserMedia !== 'function'
          ) {
            setActionFeedback({
              type: 'err',
              text: 'Este navegador não liberou o acesso à câmera aqui. Abra o app em uma aba própria com HTTPS (Chrome ou Safari).',
            });
            return;
          }
          const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
          });
          stream.getTracks().forEach((track) => track.stop());
          setActionFeedback({
            type: 'ok',
            text: 'Câmera testada e autorizada com sucesso neste aparelho. Você já pode tirar fotos sem bloqueios.',
          });
          return;
        }

        case 'open_biometric_modal': {
          if (onOpenBiometricModal) {
            onOpenBiometricModal();
          } else {
            setActionFeedback({
              type: 'err',
              text: 'Abra a barra superior do Painel ADM e clique em "Senha Digital" para cadastrar sua biometria.',
            });
          }
          return;
        }

        case 'clear_image_cache': {
          await clearOptimizedImageCache();
          await refreshLocalMetrics();
          setActionFeedback({
            type: 'ok',
            text: 'Cache local de imagens otimizadas (IndexedDB) limpo com sucesso. Todas as fotos oficiais da nuvem seguem preservadas.',
          });
          return;
        }

        case 'free_browser_storage': {
          await clearOptimizedImageCache();
          await clearLocalSnapshots();
          invalidatePublicReadCache();
          await refreshLocalMetrics();
          setActionFeedback({
            type: 'ok',
            text: 'Espaço do navegador liberado (cache de imagens + snapshots locais + cache de leitura removidos). Nenhuma venda ou produto na nuvem foi apagado.',
          });
          return;
        }

        case 'check_server_health': {
          const headers: Record<string, string> = {};
          if (auth.currentUser) {
            const idToken = await auth.currentUser.getIdToken().catch(() => '');
            if (idToken) headers['x-firebase-id-token'] = idToken;
          }
          if (developerToken) {
            headers['Authorization'] = `Bearer ${developerToken}`;
          }
          const t0 = performance.now();
          const res = await fetch('/api/system/health-check', {
            cache: 'no-store',
            credentials: 'include',
            headers,
          });
          const latencyMs = Math.round(performance.now() - t0);
          if (!res.ok) {
            setActionFeedback({
              type: 'err',
              text:
                res.status === 401 || res.status === 403
                  ? `Servidor pediu autenticação renovada (HTTP ${res.status}). Clique em "Renovar Sessão Google" e teste novamente.`
                  : `Servidor respondeu com HTTP ${res.status}. Aguarde 15 segundos e tente novamente.`,
            });
            return;
          }
          const data = (await res.json()) as {
            uptimeSeconds: number;
            memoryMb: { rss: number; heapUsed: number };
            integrations: LiveHealthSnapshot['integrations'];
            assistantAudio: LiveHealthSnapshot['assistantAudio'];
          };
          setLiveHealth({
            checkedAt: new Date().toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            latencyMs,
            uptimeSeconds: data.uptimeSeconds,
            memoryMb: data.memoryMb,
            integrations: data.integrations,
            assistantAudio: data.assistantAudio,
          });
          const waPhoneAlert = data.integrations.whatsappTokenLooksLikePhone
            ? ' Atenção: WHATSAPP_CLOUD_API_TOKEN contém um número de telefone em vez de um token da Meta.'
            : '';
          setActionFeedback({
            type: 'ok',
            text: `Servidor saudável (${latencyMs} ms · RAM ${data.memoryMb.rss} MB). Gemini ${
              data.integrations.geminiReady ? 'OK' : 'pausado'
            } · Mercado Pago ${
              data.integrations.mercadoPagoReady ? 'OK' : 'manual'
            } · Áudios ${data.assistantAudio.readyCount}/${
              data.assistantAudio.totalCount
            }.${waPhoneAlert}`,
          });
          return;
        }

        case 'reload_app_safely': {
          try {
            if (typeof window !== 'undefined' && 'caches' in window) {
              const keys = await window.caches.keys();
              await Promise.all(keys.map((k) => window.caches.delete(k)));
            }
          } catch {
            // ignore cache API restrictions
          }
          window.location.reload();
          return;
        }
      }
    } catch (err) {
      const rawName = err instanceof Error ? err.name : '';
      const rawMsg = err instanceof Error ? err.message : '';
      if (key === 'test_camera' && rawName === 'NotAllowedError') {
        setActionFeedback({
          type: 'err',
          text: 'Câmera bloqueada no navegador. Toque no cadeado ao lado do endereço do site, mude Câmera para "Permitir" e atualize.',
        });
      } else {
        setActionFeedback({
          type: 'err',
          text: rawMsg
            ? `Não foi possível concluir o reparo agora (${rawMsg}). Tente renovar a sessão Google ou recarregar o app.`
            : 'Não foi possível concluir o reparo agora. Verifique sua conexão e tente novamente.',
        });
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyFullGuide = async () => {
    try {
      const text = formatErrorGuidePlainText(screenCaptureBlocked);
      await navigator.clipboard.writeText(text);
      setCopiedGuide(true);
      setActionFeedback({
        type: 'ok',
        text: 'Guia completo de erros e soluções copiado para a área de transferência.',
      });
      window.setTimeout(() => setCopiedGuide(false), 2600);
    } catch {
      setActionFeedback({
        type: 'err',
        text: 'Não foi possível copiar automaticamente. Use "Imprimir / PDF" no menu de opções (⋮).',
      });
    }
  };

  const handleDownloadGuideHtml = () => {
    downloadScandinavianOfflineHtml({
      fileName: 'central_erros_solucoes_farofa_suburbana',
      title: 'Central de Erros & Soluções em 1 Clique',
      subtitle: 'Diagnóstico prático, soluções para celular e PC, prevenção e notas técnicas.',
      markdown: formatErrorGuideMarkdown(screenCaptureBlocked),
      footerNote: 'Guia de suporte offline · Farofa Suburbana',
    });
  };

  const handleDownloadGuideWord = () => {
    downloadScandinavianWordDoc({
      fileName: 'central_erros_solucoes_farofa_suburbana',
      title: 'Central de Erros & Soluções em 1 Clique',
      subtitle: 'Diagnóstico prático, soluções para celular e PC, prevenção e notas técnicas.',
      markdown: formatErrorGuideMarkdown(screenCaptureBlocked),
      footerNote: 'Guia de suporte offline · Farofa Suburbana',
    });
  };

  const handlePrintGuide = () => {
    printScandinavianPdf({
      title: 'Central de Erros & Soluções em 1 Clique',
      subtitle: 'Diagnóstico prático, soluções para celular e PC, prevenção e notas técnicas.',
      markdown: formatErrorGuideMarkdown(screenCaptureBlocked),
      footerNote: 'Guia de suporte offline · Farofa Suburbana',
    });
  };

  // Typography scale tokens mapped from PortalReadingScale
  const bodySizeClass =
    readingScale === 'extra_large'
      ? 'text-[16.5px] leading-[1.78]'
      : readingScale === 'large'
      ? 'text-[15px] leading-[1.74]'
      : 'text-[14px] leading-[1.68]';

  const headingSizeClass =
    readingScale === 'extra_large'
      ? 'text-[18.5px]'
      : readingScale === 'large'
      ? 'text-[16.5px]'
      : 'text-[15.5px]';

  const renderActionControl = (
    action: { key: RepairActionKey; label: string },
    variant: 'primary' | 'secondary' = 'primary'
  ) => {
    const isBusy = busyAction === action.key;
    const baseClasses =
      variant === 'primary'
        ? 'inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] hover:bg-[#2F3720] text-xs font-extrabold uppercase tracking-wider transition-colors disabled:opacity-60'
        : 'inline-flex items-center justify-center gap-2 min-h-[42px] px-3.5 py-2 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/20 text-[#2D1C15] hover:bg-[#EFE7DC] text-xs font-bold transition-colors disabled:opacity-60';

    if (action.key === 'open_full_tab') {
      return (
        <a
          key={action.key}
          href={standaloneHref}
          target="_blank"
          rel="noopener noreferrer"
          className={baseClasses}
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{action.label}</span>
        </a>
      );
    }

    if (action.key === 'open_firebase_quota') {
      return (
        <a
          key={action.key}
          href={firebaseQuotaHref}
          target="_blank"
          rel="noopener noreferrer"
          className={baseClasses}
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{action.label}</span>
        </a>
      );
    }

    const iconMap: Partial<Record<RepairActionKey, React.ReactNode>> = {
      refresh_google_session: <KeyRound className="w-3.5 h-3.5 shrink-0" />,
      reconnect_cloud: <Wifi className="w-3.5 h-3.5 shrink-0" />,
      clear_quarantined_queue: <Database className="w-3.5 h-3.5 shrink-0" />,
      clear_corrupted_snapshots: <Trash2 className="w-3.5 h-3.5 shrink-0" />,
      clear_rate_limits: <Unlock className="w-3.5 h-3.5 shrink-0" />,
      toggle_screen_capture: screenCaptureBlocked ? (
        <Unlock className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Lock className="w-3.5 h-3.5 shrink-0" />
      ),
      test_camera: <Camera className="w-3.5 h-3.5 shrink-0" />,
      open_biometric_modal: <Fingerprint className="w-3.5 h-3.5 shrink-0" />,
      clear_image_cache: <HardDrive className="w-3.5 h-3.5 shrink-0" />,
      free_browser_storage: <HardDrive className="w-3.5 h-3.5 shrink-0" />,
      check_server_health: <Server className="w-3.5 h-3.5 shrink-0" />,
      reload_app_safely: <RotateCcw className="w-3.5 h-3.5 shrink-0" />,
    };

    const resolvedLabel =
      action.key === 'toggle_screen_capture'
        ? screenCaptureBlocked
          ? 'Desligar Trava de Print Agora'
          : 'Ligar Trava de Print (Opcional)'
        : action.label;

    return (
      <button
        key={action.key}
        type="button"
        disabled={busyAction !== null}
        onClick={() => void executeRepairAction(action.key)}
        className={baseClasses}
      >
        {isBusy ? (
          <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          iconMap[action.key] || <Wrench className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{isBusy ? 'Executando reparo...' : resolvedLabel}</span>
      </button>
    );
  };

  const renderLessonCard = (
    lesson: ErrorProcedureLesson,
    moduleTag?: string
  ) => {
    const isOpen = openLessonId === lesson.id;
    const isBookmarked = bookmarks.includes(lesson.id);
    const steps = deviceTab === 'mobile' ? lesson.mobileSteps : lesson.desktopSteps;

    const policyLabel =
      lesson.securityPolicy.level === 'pode_desligar'
        ? 'Pode desligar'
        : lesson.securityPolicy.level === 'opcional'
        ? 'Opcional'
        : 'Proteção automática';

    const originText =
      lesson.origin === 'atual' ? 'Erro atual' : 'Preventivo';

    return (
      <article
        key={lesson.id}
        id={`error-lesson-${lesson.id}`}
        className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-[4px] transition-colors scroll-mt-16"
      >
        <div className="flex items-start gap-2 px-4 sm:px-5 py-3.5">
          <button
            type="button"
            onClick={() => setOpenLessonId(isOpen ? null : lesson.id)}
            aria-expanded={isOpen}
            className="flex-1 text-left space-y-1 min-w-0"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              <span className="font-mono text-[#3E482A]">{lesson.code}</span>
              <span aria-hidden="true">·</span>
              <span>{originText}</span>
              <span aria-hidden="true">·</span>
              <span>{policyLabel}</span>
              {moduleTag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{moduleTag}</span>
                </>
              )}
            </div>

            <h4
              className={`${headingSizeClass} font-bold text-[#2D1C15] leading-snug`}
            >
              {lesson.title}
            </h4>

            <p className="text-xs text-[#59473A] leading-relaxed">
              {lesson.oneClickSummary}
            </p>
          </button>

          <div className="flex items-center gap-1 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => toggleBookmark(lesson.id)}
              aria-pressed={isBookmarked}
              aria-label={
                isBookmarked ? 'Remover dos favoritos' : 'Salvar nos favoritos'
              }
              title={isBookmarked ? 'Salvo nos favoritos — toque para remover' : 'Salvar como favorito'}
              className={`min-h-[36px] min-w-[36px] bg-transparent inline-flex items-center justify-center transition-colors ${
                isBookmarked
                  ? 'text-[#B57B0E]'
                  : 'text-[#6B4D3E]/60 hover:text-[#3E482A]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => setOpenLessonId(isOpen ? null : lesson.id)}
              aria-label={isOpen ? 'Recolher procedimento' : 'Abrir procedimento'}
              className="min-h-[36px] min-w-[36px] bg-transparent inline-flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
            >
              {isOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-[#2D1C15]/10 space-y-4">
            <div className="flex items-center justify-end">
              <NarrationControl
                channel="erros"
                narrationId={`error:${lesson.id}`}
                title={lesson.title}
                label="Ouvir explicação"
                text={[
                  lesson.title,
                  lesson.oneClickSummary,
                  `Por que isso acontece: ${lesson.causeAndReason}`,
                  `${lesson.techConcept.elementName}: ${lesson.techConcept.howItWorks}. ${lesson.techConcept.analogy}`,
                  steps.length > 0
                    ? `Passo a passo no ${deviceTab === 'mobile' ? 'celular' : 'computador'}: ${steps.join('. ')}`
                    : '',
                  lesson.prevention.length > 0
                    ? `Como evitar: ${lesson.prevention.join('. ')}`
                    : '',
                ]
                  .filter(Boolean)
                  .join('. ')}
              />
            </div>

            {/* 1-Click Direct Repair Strip */}
            {(lesson.recommendedAction || lesson.secondaryAction) && (
              <div className="bg-[#FAF6EA] border border-[#3E482A]/25 rounded-[4px] p-3.5 space-y-2.5">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                    Resolução em 1 Clique
                  </p>
                  <p className="text-xs text-[#2D1C15] leading-relaxed">
                    {lesson.oneClickSummary}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {lesson.recommendedAction &&
                    renderActionControl(lesson.recommendedAction, 'primary')}
                  {lesson.secondaryAction &&
                    renderActionControl(lesson.secondaryAction, 'secondary')}
                </div>
              </div>
            )}

            {/* Exact screen / console message */}
            <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-[3px] px-3.5 py-2.5 space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                Mensagem na tela ou console
              </p>
              <p className="text-xs font-mono text-[#2D1C15] break-words">
                {lesson.screenMessage}
              </p>
            </div>

            {/* Developer Technical Note (when in Visão Dev) */}
            {audienceView === 'dev' && (
              <div className="bg-[#F4F6F0] border border-[#3E482A]/25 rounded-[3px] px-3.5 py-3 space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Causa Raiz Técnica (Visão Dev)</span>
                </p>
                <p className="text-xs text-[#2D1C15] leading-relaxed font-mono">
                  {lesson.developerTechNote}
                </p>
              </div>
            )}

            {/* Motivo e Causa */}
            <section className="space-y-1">
              <h5 className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                1. Por que isso acontece
              </h5>
              <p className={`${bodySizeClass} text-[#2D1C15]`}>
                {lesson.causeAndReason}
              </p>
            </section>

            {/* Conceito técnico + analogia */}
            <section className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-[4px] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-[#3E482A]">
                <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                <h5 className="text-[11px] font-extrabold uppercase tracking-wider">
                  2. Tecnologia explicada: {lesson.techConcept.elementName}
                </h5>
              </div>
              <div className={`space-y-2 ${bodySizeClass} text-[#2D1C15]`}>
                <p>
                  <strong className="font-bold">Como funciona:</strong>{' '}
                  {lesson.techConcept.howItWorks}
                </p>
                <p>
                  <strong className="font-bold">Por que existe:</strong>{' '}
                  {lesson.techConcept.whyItMatters}
                </p>
                <p className="pt-2 border-t border-[#2D1C15]/10 text-[#4A372B]">
                  <strong className="font-bold text-[#2D1C15]">Analogia:</strong>{' '}
                  {lesson.techConcept.analogy}
                </p>
              </div>
            </section>

            {/* Passo a passo Celular / PC */}
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                  3. Passo a passo ({deviceTab === 'mobile' ? 'Celular' : 'PC / Notebook'})
                </h5>
                <div
                  role="tablist"
                  aria-label="Alternar passos Celular ou PC"
                  className="inline-flex border border-[#2D1C15]/18 rounded-[3px] overflow-hidden bg-[#FAF6EA]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={deviceTab === 'mobile'}
                    onClick={() => setDeviceTab('mobile')}
                    className={`px-2.5 py-1 text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                      deviceTab === 'mobile'
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'text-[#2D1C15] hover:bg-[#EFE7DC]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Celular</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={deviceTab === 'desktop'}
                    onClick={() => setDeviceTab('desktop')}
                    className={`px-2.5 py-1 text-xs font-bold inline-flex items-center gap-1 border-l border-[#2D1C15]/15 transition-colors ${
                      deviceTab === 'desktop'
                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                        : 'text-[#2D1C15] hover:bg-[#EFE7DC]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PC</span>
                  </button>
                </div>
              </div>

              <ol className={`space-y-1.5 pl-5 list-decimal ${bodySizeClass} text-[#2D1C15]`}>
                {steps.map((step, idx) => (
                  <li key={`${lesson.id}-${deviceTab}-${idx}`} className="pl-1">
                    {step}
                  </li>
                ))}
              </ol>
            </section>

            {/* Prevenção & Atualização */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <section className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-[3px] p-3.5 space-y-1.5">
                <h5 className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                  4. Como evitar no dia a dia
                </h5>
                <ul className="space-y-1 list-disc pl-4 text-xs leading-relaxed text-[#2D1C15]">
                  {lesson.prevention.map((item, idx) => (
                    <li key={`${lesson.id}-prev-${idx}`}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-[3px] p-3.5 space-y-1.5">
                <h5 className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                  5. Atualização e segurança
                </h5>
                <p className="text-xs leading-relaxed text-[#2D1C15]">
                  <strong className="font-bold">Quando atualizar:</strong>{' '}
                  {lesson.whenToRefresh}
                </p>
                <p className="text-xs leading-relaxed text-[#4A372B] pt-1.5 border-t border-[#2D1C15]/10">
                  <strong className="font-bold text-[#2D1C15]">
                    Controle ({policyLabel}):
                  </strong>{' '}
                  {lesson.securityPolicy.explanation}
                </p>
              </section>
            </div>

            {/* Bottom Collapse Button inside the lesson (zero scroll back up) */}
            <div className="pt-2 border-t border-[#2D1C15]/10 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setOpenLessonId(null)}
                className="min-h-[36px] px-2 bg-transparent text-xs font-semibold text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1 transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Recolher procedimento</span>
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  // All Hub Accessibility & Utility Options tucked cleanly inside the single vertical `⋮` button
  const hubOverflowExtraContent = (
    <>
      <div className="space-y-1">
        <p className="text-[10px] text-[#6B4D3E]/75">Modo de explicação</p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-pressed={audienceView === 'adm'}
            onClick={() => setAudienceView('adm')}
            className={`min-h-[40px] px-2 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
              audienceView === 'adm'
                ? 'bg-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#F8F2EA]/70 text-[#2D1C15] hover:bg-[#EFE7DC]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span>ADM</span>
          </button>
          <button
            type="button"
            aria-pressed={audienceView === 'dev'}
            onClick={() => setAudienceView('dev')}
            className={`min-h-[40px] px-2 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
              audienceView === 'dev'
                ? 'bg-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#F8F2EA]/70 text-[#2D1C15] hover:bg-[#EFE7DC]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 shrink-0" />
            <span>Dev</span>
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-[10px] text-[#6B4D3E]/75">Passos padrão</p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-pressed={deviceTab === 'mobile'}
            onClick={() => setDeviceTab('mobile')}
            className={`min-h-[40px] px-2 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
              deviceTab === 'mobile'
                ? 'bg-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#F8F2EA]/70 text-[#2D1C15] hover:bg-[#EFE7DC]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Celular</span>
          </button>
          <button
            type="button"
            aria-pressed={deviceTab === 'desktop'}
            onClick={() => setDeviceTab('desktop')}
            className={`min-h-[40px] px-2 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
              deviceTab === 'desktop'
                ? 'bg-[#3E482A] text-[#FAF6EA]'
                : 'bg-[#F8F2EA]/70 text-[#2D1C15] hover:bg-[#EFE7DC]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 shrink-0" />
            <span>PC</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={handleDownloadGuideHtml}
          className="min-h-[40px] px-2 rounded-md bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Baixar (.html)</span>
        </button>
        <button
          type="button"
          onClick={handleDownloadGuideWord}
          className="min-h-[40px] px-2 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
        >
          <FileDown className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <span>Word (.doc)</span>
        </button>
        <button
          type="button"
          onClick={() => void handleCopyFullGuide()}
          className="min-h-[40px] px-2 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
        >
          {copiedGuide ? (
            <Check className="w-3.5 h-3.5 text-[#3E482A]" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
          )}
          <span>{copiedGuide ? 'Copiado' : 'Copiar'}</span>
        </button>
        <button
          type="button"
          onClick={handlePrintGuide}
          className="min-h-[40px] px-2 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
        >
          <Printer className="w-3.5 h-3.5 text-[#3E482A]" />
          <span>PDF A4</span>
        </button>
      </div>
    </>
  );

  const activeTopicCard = topicCards.find((c) => c.id === activeTopic) || null;
  const activeModuleMeta =
    activeTopic &&
    activeTopic !== 'reparo' &&
    activeTopic !== 'favoritos'
      ? ERROR_GUIDE_MODULES.find((m) => m.id === activeTopic) || null
      : null;

  return (
    <div
      ref={hubTopRef}
      className={`space-y-3.5 scroll-mt-14 ${
        focusReadingMode ? 'max-w-3xl mx-auto' : 'w-full'
      }`}
    >
      {/* =================================================================== */}
      {/* 1. ALWAYS-VISIBLE STICKY SEARCH + SINGLE VERTICAL `⋮` MENU          */}
      {/* =================================================================== */}
      <div
        className={`sticky ${
          inModal ? 'top-0' : 'top-[54px]'
        } z-20 bg-[#FFFFFF]/96 backdrop-blur-xs border border-[#2D1C15]/16 rounded-[4px] px-2.5 py-1.5 shadow-[0_2px_10px_rgba(45,28,21,0.05)]`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="relative flex-1 min-w-0 flex items-center">
            <Search
              className="w-4 h-4 text-[#3E482A] shrink-0 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                audienceView === 'dev'
                  ? 'Digite ou cole o erro, HTTP 429/503 ou código ERR-... (solução em 1 clique)'
                  : 'Digite ou cole o erro que apareceu na tela (ex: digital, offline, câmera, PIX)'
              }
              aria-label="Pesquisar erro para solução em 1 clique"
              className="w-full min-h-[42px] pl-2.5 pr-9 bg-transparent text-sm text-[#2D1C15] placeholder:text-[#7A6352] focus:outline-none"
            />
            {hasSearchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Limpar pesquisa de erro"
                className="absolute right-0 min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="shrink-0 border-l border-[#2D1C15]/12 pl-1">
            <VisualAccessibilityMenu
              readingScale={readingScale}
              onChangeScale={setReadingScale}
              focusMode={focusReadingMode}
              onToggleFocusMode={() => setFocusReadingMode((v) => !v)}
              variant={role === 'developer' ? 'developer' : 'admin'}
              triggerAriaLabel="Opções de acessibilidade, visão ADM/Dev e exportação"
              extraContent={hubOverflowExtraContent}
            />
          </div>
        </div>
      </div>

      {/* Live Action Feedback Banner */}
      {actionFeedback && (
        <div
          role="status"
          className={`p-3 rounded-[3px] border text-xs sm:text-sm flex items-start justify-between gap-3 ${
            actionFeedback.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#1F2A14]'
              : 'bg-[#FDF1EE] border-[#A63A2B]/35 text-[#6D1E14]'
          }`}
        >
          <div className="flex items-start gap-2">
            {actionFeedback.type === 'ok' ? (
              <CheckCircle2
                className="w-4 h-4 text-[#3E482A] shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="w-4 h-4 text-[#A63A2B] shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <p className="leading-relaxed font-medium">{actionFeedback.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-xs font-bold underline shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Live Server Health Readout (shown when Verificar Servidor runs) */}
      {liveHealth && (
        <div className="bg-[#FFFFFF] border border-[#3E482A]/25 rounded-[4px] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#3E482A]">
              <Activity className="w-4 h-4" aria-hidden="true" />
              <span>Servidor ao Vivo</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-[#6B4D3E]">
              <span>
                {liveHealth.checkedAt} · {liveHealth.latencyMs} ms · RAM{' '}
                {liveHealth.memoryMb.rss} MB
              </span>
              <button
                type="button"
                onClick={() => setLiveHealth(null)}
                className="font-sans font-bold text-[#2D1C15] underline"
              >
                Ocultar
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-[3px] p-2">
              <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">
                Gemini OCR
              </p>
              <p className="font-bold text-[#2D1C15] mt-0.5">
                {liveHealth.integrations.geminiReady ? 'Ativo' : 'Pausado'}
              </p>
            </div>
            <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-[3px] p-2">
              <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">
                Mercado Pago
              </p>
              <p className="font-bold text-[#2D1C15] mt-0.5">
                {liveHealth.integrations.mercadoPagoReady ? 'Gateway OK' : 'Manual'}
              </p>
            </div>
            <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-[3px] p-2">
              <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">
                WhatsApp API
              </p>
              <p className="font-bold text-[#2D1C15] mt-0.5">
                {liveHealth.integrations.whatsappTokenLooksLikePhone
                  ? 'Telefone no token'
                  : liveHealth.integrations.whatsappCloudApiReady
                  ? 'Configurado'
                  : 'Link wa.me'}
              </p>
            </div>
            <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-[3px] p-2">
              <p className="text-[10px] font-bold uppercase text-[#6B4D3E]">
                Áudios IA
              </p>
              <p className="font-bold text-[#2D1C15] mt-0.5">
                {liveHealth.assistantAudio.readyCount}/
                {liveHealth.assistantAudio.totalCount}
                {liveHealth.assistantAudio.ttsCoolingDown ? ' · Pausa' : ''}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. INSTANT 1-CLICK RESOLUTION WHEN USER TYPES/PASTES AN ERROR       */}
      {/* =================================================================== */}
      {hasSearchQuery && (
        <section className="border border-[#3E482A]/30 bg-[#FFFFFF] rounded-[4px] p-4 space-y-3.5">
          {topMatch ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#2D1C15]/10 pb-2.5">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {topMatch.confidence === 'exata'
                        ? 'Correspondência exata'
                        : topMatch.confidence === 'alta'
                        ? 'Alta precisão'
                        : 'Relacionado'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{topMatch.entry.code}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#6B4D3E]">
                      {topMatch.entry.origin === 'atual'
                        ? 'Erro atual'
                        : 'Preventivo'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#2D1C15]">
                    {topMatch.entry.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    jumpToLesson(topMatch.entry.id, topMatch.entry.moduleId)
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3E482A] hover:underline shrink-0"
                >
                  <span>Abrir explicação completa</span>
                  <ChevronRight className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
                </button>
              </div>

              <p className="text-sm text-[#2D1C15] leading-relaxed">
                <strong className="font-bold">Solução direta:</strong>{' '}
                {topMatch.entry.oneClickSummary}
              </p>

              {audienceView === 'dev' && (
                <p className="text-xs font-mono text-[#2D1C15] bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-[3px] px-3 py-2 leading-relaxed">
                  {topMatch.entry.developerTechNote}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {topMatch.entry.recommendedAction &&
                  renderActionControl(topMatch.entry.recommendedAction, 'primary')}
                {topMatch.entry.secondaryAction &&
                  renderActionControl(topMatch.entry.secondaryAction, 'secondary')}
              </div>

              {secondaryMatches.length > 0 && (
                <div className="pt-2.5 border-t border-[#2D1C15]/10 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#6B4D3E] mr-1">
                    Também pode ser:
                  </span>
                  {secondaryMatches.map((m) => (
                    <button
                      key={m.entry.id}
                      type="button"
                      onClick={() =>
                        jumpToLesson(m.entry.id, m.entry.moduleId)
                      }
                      className="px-2.5 py-1 bg-[#FAF6EA] border border-[#2D1C15]/15 rounded-[3px] hover:border-[#3E482A] text-xs text-[#2D1C15] transition-colors"
                    >
                      <span className="font-mono font-bold text-[#3E482A] mr-1">
                        {m.entry.code}
                      </span>
                      <span>{m.entry.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-bold text-[#2D1C15]">
                Nenhum erro idêntico encontrado — execute o destravamento universal em 1 clique:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {renderActionControl(
                  { key: 'refresh_google_session', label: 'Renovar Sessão Google' },
                  'primary'
                )}
                {renderActionControl(
                  { key: 'reconnect_cloud', label: 'Reconectar Nuvem' },
                  'secondary'
                )}
                {renderActionControl(
                  { key: 'check_server_health', label: 'Verificar Servidor' },
                  'secondary'
                )}
                {renderActionControl(
                  { key: 'reload_app_safely', label: 'Recarregar App Limpo' },
                  'secondary'
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* =================================================================== */}
      {/* 3. ZERO-SCROLL SYMMETRICAL 6-CARD HUB (WHEN NO TOPIC IS OPEN)       */}
      {/* =================================================================== */}
      {activeTopic === null ? (
        <section className="space-y-3">
          {/* Quiet 1-line frequent shortcuts */}
          {!hasSearchQuery && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#6B4D3E] mr-0.5">
                Erros frequentes:
              </span>
              {QUICK_ERROR_SHORTCUTS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setSearchQuery(chip.query)}
                  className="px-2.5 py-1 text-xs font-semibold text-[#2D1C15] bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-[3px] hover:border-[#3E482A] hover:bg-[#FAF6EA] transition-colors"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          {/* 6 Symmetrical Clean Cards: Reparo Rápido + Modules 1..4 + Favoritos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {topicCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => openTopic(card.id)}
                className="group text-left bg-[#FFFFFF] border border-[#2D1C15]/15 hover:border-[#3E482A] rounded-[4px] p-4 flex flex-col justify-between gap-2.5 min-h-[112px] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/12 text-[#3E482A] inline-flex items-center justify-center shrink-0">
                      {card.icon}
                    </span>
                    <h3 className="text-sm font-bold text-[#2D1C15] leading-snug">
                      {card.title}
                    </h3>
                  </div>
                  <ChevronRight
                    className="w-4 h-4 text-[#6B4D3E] group-hover:text-[#3E482A] shrink-0 mt-1 transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs text-[#59473A] leading-relaxed">
                  {card.subtitle}
                </p>
                <p className="text-[11px] font-semibold text-[#6B4D3E] pt-0.5">
                  {card.meta}
                </p>
              </button>
            ))}
          </div>
        </section>
      ) : (
        /* ================================================================= */
        /* 4. FOCUSED OPEN TOPIC WITH TOP & BOTTOM COLLAPSE/SWITCH CONTROLS  */
        /* ================================================================= */
        <section className="bg-[#FFFFFF] border border-[#3E482A]/30 rounded-[4px] overflow-hidden">
          {/* Top Header Bar with Recolher / Fechar */}
          <div className="bg-[#3E482A] text-[#FAF6EA] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-[#F0B41E] shrink-0">
                {activeTopicCard?.icon}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-snug truncate">
                  {activeTopicCard?.title}
                </h3>
                <p className="text-[11px] text-[#FAF6EA]/80 truncate">
                  {activeTopicCard?.subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeActiveTopic}
              aria-label="Recolher assunto e voltar aos 6 cartões"
              className="min-h-[36px] px-2 bg-transparent hover:text-[#F0B41E] text-[#FAF6EA] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-colors"
            >
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Recolher</span>
            </button>
          </div>

          {/* Open Topic Workspace Body */}
          <div className="p-4 sm:p-5 bg-[#FAF6EA]/45 space-y-4">
            {/* TOPIC A: REPARO RÁPIDO (1 CLIQUE) */}
            {activeTopic === 'reparo' && (
              <div className="space-y-3">
                <p className="text-xs text-[#59473A]">
                  Cache de fotos: {cacheStats.count} arquivo(s) ({cacheStats.totalKb}{' '}
                  KB) · Fila offline: {queuePendingCount.active} pendente(s),{' '}
                  {queuePendingCount.quarantined} em quarentena · Trava de print:{' '}
                  {screenCaptureBlocked ? 'Ativada' : 'Desativada (livre)'}
                  {runningInIframe ? ' · Pré-visualização (iframe)' : ''}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void executeRepairAction('refresh_google_session')}
                    className="text-left p-3 bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] rounded-[3px] space-y-1 transition-colors disabled:opacity-60"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15]">
                      <KeyRound className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Renovar Sessão Google</span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug">
                      Corrige permissão negada e token expirado sem sair.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void executeRepairAction('reconnect_cloud')}
                    className="text-left p-3 bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] rounded-[3px] space-y-1 transition-colors disabled:opacity-60"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15]">
                      <Wifi className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Reconectar Nuvem</span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug">
                      Destrava "currently offline" e reenvia pendências.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void executeRepairAction('clear_rate_limits')}
                    className="text-left p-3 bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] rounded-[3px] space-y-1 transition-colors disabled:opacity-60"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15]">
                      <Unlock className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Limpar Bloqueios (429/IA)</span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug">
                      Libera travas de login, limite de taxa e voz IA.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void executeRepairAction('check_server_health')}
                    className="text-left p-3 bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] rounded-[3px] space-y-1 transition-colors disabled:opacity-60"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15]">
                      <Server className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Verificar Servidor</span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug">
                      Testa Gemini, Mercado Pago, WhatsApp e RAM.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void executeRepairAction('free_browser_storage')}
                    className="text-left p-3 bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] rounded-[3px] space-y-1 transition-colors disabled:opacity-60"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15]">
                      <HardDrive className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Liberar Cache & Espaço</span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug">
                      Limpa cache local e snapshots (nuvem intacta).
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void executeRepairAction('clear_quarantined_queue')
                    }
                    className="text-left p-3 bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] rounded-[3px] space-y-1 transition-colors disabled:opacity-60"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15]">
                      <Database className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Limpar Fila Travada</span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug">
                      Remove apenas itens presos em quarentena.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void executeRepairAction('toggle_screen_capture')
                    }
                    className="text-left p-3 bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] rounded-[3px] space-y-1 transition-colors disabled:opacity-60"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15]">
                      {screenCaptureBlocked ? (
                        <Unlock className="w-3.5 h-3.5 text-[#3E482A]" />
                      ) : (
                        <Shield className="w-3.5 h-3.5 text-[#3E482A]" />
                      )}
                      <span>
                        {screenCaptureBlocked
                          ? 'Desligar Trava de Print'
                          : 'Trava de Print (Desligada)'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug">
                      {screenCaptureBlocked
                        ? 'Ativa agora — clique para liberar cópia/print.'
                        : 'Opcional — mantenha desligada para fluidez.'}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void executeRepairAction('reload_app_safely')}
                    className="text-left p-3 bg-[#FFFFFF] border border-[#2D1C15]/14 hover:border-[#3E482A] rounded-[3px] space-y-1 transition-colors disabled:opacity-60"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D1C15]">
                      <RotateCcw className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Recarregar App Limpo</span>
                    </div>
                    <p className="text-[11px] text-[#6B4D3E] leading-snug">
                      Resolve Target ID, módulo antigo e tela travada.
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* TOPIC B: FAVORITOS & AUDITORIA */}
            {activeTopic === 'favoritos' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'bookmarks', label: `Favoritos (${bookmarks.length})` },
                    { id: 'atual', label: `Erros Atuais (${catalogStats.atualCount})` },
                    { id: 'preventivo', label: `Preventivos (${catalogStats.prevCount})` },
                    { id: 'all', label: `Todos (${catalogStats.total})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAuditSubFilter(tab.id)}
                    className={`min-h-[38px] px-3 text-xs font-bold rounded-[3px] border transition-colors ${
                      auditSubFilter === tab.id
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#EFE7DC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {/* MODULE FOUNDATION NOTE (Modules 1..4) */}
            {activeModuleMeta && (
              <p className="text-xs text-[#3E482A] font-medium bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-[3px] px-3.5 py-2.5 leading-relaxed">
                {activeModuleMeta.foundationNote}
              </p>
            )}

            {/* CHAPTERS & ERROR CARDS (Modules 1..4 or Favoritos) */}
            {activeTopic !== 'reparo' &&
              (activeTopicChapters.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[4px] p-5 text-center space-y-2">
                  <ShieldCheck
                    className="w-5 h-5 text-[#3E482A] mx-auto"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold text-[#2D1C15]">
                    {auditSubFilter === 'bookmarks'
                      ? 'Nenhum procedimento salvo nos favoritos ainda.'
                      : 'Nenhum item encontrado neste filtro.'}
                  </p>
                  {auditSubFilter === 'bookmarks' && (
                    <p className="text-xs text-[#6B4D3E]">
                      Toque no ícone de marcador em qualquer erro para fixá-lo aqui.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {activeTopicChapters.map((chapter) => (
                    <div key={chapter.id} className="space-y-2.5">
                      <div className="px-0.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                          Capítulo {chapter.number}
                          {activeTopic === 'favoritos' &&
                            ` · ${chapter.moduleTitle}`}
                        </p>
                        <h4 className="font-serif text-base font-bold text-[#2D1C15]">
                          {chapter.title}
                        </h4>
                      </div>
                      <div className="space-y-2.5">
                        {chapter.lessons.map((lesson) =>
                          renderLessonCard(
                            lesson,
                            activeTopic === 'favoritos'
                              ? chapter.moduleTitle
                              : undefined
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
          </div>

          {/* Bottom Collapse + Quick Topic Switcher Bar (zero scroll back up!) */}
          <div className="px-4 py-3 bg-[#FFFFFF] border-t border-[#2D1C15]/14 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-bold text-[#6B4D3E] mr-1">
                Ir para:
              </span>
              {topicCards
                .filter((c) => c.id !== activeTopic)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openTopic(c.id)}
                    className="min-h-[34px] px-2.5 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/14 hover:border-[#3E482A] text-[11px] font-bold text-[#2D1C15] transition-colors"
                  >
                    {c.shortLabel}
                  </button>
                ))}
            </div>

            <button
              type="button"
              onClick={closeActiveTopic}
              className="min-h-[36px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1 transition-colors shrink-0"
            >
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Recolher e ver todos</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
