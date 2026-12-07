import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  BellRing,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  FileDown,
  Fingerprint,
  Globe,
  GraduationCap,
  HardDrive,
  Home,
  KeyRound,
  Layers,
  Link2,
  Lock,
  LogIn,
  LogOut,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  Sliders,
  Smartphone,
  Trash2,
  User as UserIcon,
  UtensilsCrossed,
  Volume2,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { signInWithPopup, User } from 'firebase/auth';
import { SmartSearchModal } from '../SmartSearchModal';
import {
  CashierToolsModal,
  type CashierToolMode,
} from './CashierSplitCalculatorAndNotesPanel';
import {
  PortalChromaticGroupBar,
  type ChromaticGroupOption,
  type ChromaticGroupTone,
} from './PortalChromaticGroupBar';
import {
  SmartSearchEntry,
  SmartSearchQuickChip,
} from '../../utils/smartSearchEngine';
import { buildKnowledgeSearchEntries } from '../../utils/portalSearchIndex';
import { frameElementAtTop, frameScreenTop } from '../../utils/uiAutomation';
import type { SafetyModuleId } from '../../data/safetyAndHealingManual';
import type { OperationalManualAudience } from '../../data/operationalManuals';
import { auth, googleProvider, testFirestoreConnection } from '../../firebase';
import firebaseConfig from '../../../firebase-applet-config.json';
import {
  AUTHORIZED_DEVELOPER_EMAILS,
  DEVELOPER_BRAND,
  DEVELOPER_BRAND_FULL,
  DEVELOPER_NAME,
  isAuthorizedDeveloperEmail,
} from '../../data/developer';
import {
  J9TekBrandLogo,
  downloadJ9TekPng,
  downloadJ9TekSvg,
} from '../J9TekBrandLogo';
import type { DeveloperIpBlueprintPayload } from '../../data/developerArchitectureSpec';
import {
  DeveloperCredentialRecord,
  DeveloperRuntimeConfig,
  DeveloperVaultCategory,
  DeveloperVaultEntry,
  MenuItemRecord,
  PratoDiaSchedule,
  StoreSettings,
} from '../../types/order';
import {
  deleteDeveloperVaultEntry,
  saveDeveloperCredential,
  saveDeveloperRuntimeConfig,
  saveDeveloperVaultEntry,
  saveOfficialCredential,
  saveStoreSettings,
  subscribeDeveloperCredentials,
  subscribeDeveloperVault,
  wipeAllTestTracesForLaunch,
} from '../../services/firestoreService';
import {
  clearAllPendingOps,
  clearLocalSnapshots,
  getPendingOps,
} from '../../services/offlineDb';
import type { DeveloperSessionState } from '../DeveloperAccessModal';
import { SystemDiagnosticsPanel } from './SystemDiagnosticsPanel';
import { AdminSecurityAndTroubleshootingHub } from './AdminSecurityAndTroubleshootingHub';
import { DevEnvVariablesGuidePanel } from './DevEnvVariablesGuidePanel';
import { DevNordicSuburbanDnaPanel } from './DevNordicSuburbanDnaPanel';
import { DevJ9StudioMarketingHub } from './DevJ9StudioMarketingHub';
import { RichDocumentViewer } from './RichDocumentViewer';
import { DevUnifiedBlueprintFolder } from './DevUnifiedBlueprintFolder';
import { VoiceStudioPanel } from './VoiceStudioPanel';
import { OwnerProposalA4Document } from './OwnerProposalA4Document';
import { J9SalesPlaybookA4Document } from './J9SalesPlaybookA4Document';
import { DevAppSalesSecretsA4Document } from './DevAppSalesSecretsA4Document';
import { SubsectionJumpBar } from './SubsectionJumpBar';
import { PortalAccordionSection } from './PortalAccordionSection';
import {
  PortalAccordionSearchIndexItem,
  PortalGlobalSearchBar,
  computePortalAccordionMatches,
} from './PortalGlobalSearchBar';
import { usePixArrivalNarrator } from '../../hooks/usePixArrivalNarrator';
import {
  WorkerCredentialData,
  WorkerCredentialModal,
} from './WorkerCredentialModal';
import {
  CANONICAL_JULIO_CRED_ID,
  GerenciadorCredenciais,
  readCachedOfficialCredentials,
} from './GerenciadorCredenciais';
import { CnpjPurchasingGuideCard } from './CnpjPurchasingGuideCard';
import { DevCatalogCardsGallery } from './DevCatalogCardsGallery';
import { JULIO_OFFICIAL_CNH } from '../../utils/credentialCnhDefaults';
import {
  normalizeEmailList,
  normalizePhoneList,
} from '../../utils/staffDirectoryMatch';
import {
  BiometricEnvironmentDiagnostic,
  BiometricPasskeySummary,
  fetchBiometricStatus,
  getStandaloneBiometricUrl,
  inspectBiometricEnvironment,
  isBiometricPasskeySupported,
  isRunningInsideIframe,
  registerStaffBiometricPasskey,
  removeBiometricPasskey,
} from '../../utils/biometricPasskey';

const KitchenAcademyModal = React.lazy(() =>
  import('./KitchenAcademyModal').then((m) => ({
    default: m.KitchenAcademyModal,
  }))
);
const SafetyAndHealingManualModal = React.lazy(() =>
  import('./SafetyAndHealingManualModal').then((m) => ({
    default: m.SafetyAndHealingManualModal,
  }))
);
const OperationalManualsModal = React.lazy(() =>
  import('./OperationalManualsModal').then((m) => ({
    default: m.OperationalManualsModal,
  }))
);
const PixArrivalNarratorModal = React.lazy(() =>
  import('./PixArrivalNarratorModal').then((m) => ({
    default: m.PixArrivalNarratorModal,
  }))
);
const CropperUI = React.lazy(() => import('./CropperUI'));
const ImageCropper = React.lazy(() =>
  import('./ImageCropper').then((m) => ({ default: m.ImageCropper }))
);
const BatchImageProcessor = React.lazy(() => import('./BatchImageProcessor'));
import { computeAdaptiveImageBudget } from '../../services/adaptiveImagePipeline';
import { formatBRL } from '../../data/catalog';
import {
  PortalReadingScale,
  VisualAccessibilityMenu,
  readStoredPortalReadingScale,
  savePortalReadingScale,
  usePortalLayoutMode,
} from './PortalReadingBar';
import { useAppTheme } from '../../utils/appTheme';
import type { AcademyModuleId } from '../../data/kitchenAcademyCourse';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';
import {
  BRAND_ROUTE_SLUG,
  DIRECT_STORE_ROUTES,
  OFFICIAL_CUSTOM_DOMAIN,
  OFFICIAL_PRODUCTION_URL,
  REGISTRO_BR_DOMAIN_CHECK_URL,
  REGISTRO_BR_HOME_URL,
  buildDisplayPathForScreen,
  buildShareableStoreUrl,
  ensureFarofaInAppLink,
  isAiStudioDevHost,
  validateOfficialAppLink,
} from '../../utils/appRoutes';
import {
  FOUNDER_NEGOTIATION_SECTIONS,
  FOUNDER_PERSONAL_BRAND_TITLES,
  OWNER_NEGOTIATION_QA,
  formatFounderNegotiationGuideMarkdown,
} from '../../data/founderNegotiationGuide';

type DevTabId =
  | 'dominio'
  | 'negociacao'
  | 'saude'
  | 'comando'
  | 'manual_dev'
  | 'especificacoes'
  | 'voz'
  | 'flags'
  | 'cofre'
  | 'dados'
  | 'credenciais'
  | 'simulador'
  | 'compras_cnpj'
  | 'catalogo_cards';

interface DiagnosticsResponse {
  brand: string;
  authSession: { method: string; email: string | null };
  authorizedEmails: string[];
  serverTimeIso: string;
  runtime: {
    nodeVersion: string;
    platform: string;
    uptimeSeconds: number;
    rssMb: number;
    heapUsedMb: number;
    nodeEnv: string;
    port: number;
  };
  integrations: {
    hasGeminiApiKey: boolean;
    hasMercadoPagoToken: boolean;
  };
  caches: {
    gatewayStatusCount: number;
    usedReceiptE2ECount: number;
    usedReceiptHashesCount: number;
    ttsMemoryCacheCount: number;
    ttsInFlightCount: number;
  };
  assistantAudio: {
    voiceProfileVersion: string;
    isPrewarmingStaticAudios: boolean;
    totalStaticPhrases: number;
    readyStaticPhrases: number;
    modelCooldowns: {
      model: string;
      coolingDown: boolean;
      remainingSeconds: number;
    }[];
    staticEntries: {
      key: string;
      ready: boolean;
      url: string | null;
      sizeKb: number;
      preview: string;
    }[];
  };
}

interface DeveloperPortalProps {
  session: DeveloperSessionState;
  currentUser: User | null;
  storeSettings: StoreSettings;
  runtimeConfig: DeveloperRuntimeConfig;
  menuItems?: MenuItemRecord[];
  pratoDiaSchedules?: PratoDiaSchedule[];
  isOnline: boolean;
  pendingSyncCount: number;
  onUpdateSession: (next: DeveloperSessionState) => void;
  onTriggerSync: () => Promise<void>;
  onOpenManagement: () => void;
  onOpenHome?: () => void;
  onOpenStudioShowcase?: () => void;
  onBackToStore: () => void;
  onEnterStorefrontEdit?: () => void;
  onLogoutDeveloper: () => void;
}

const VAULT_CATEGORY_LABELS: Record<DeveloperVaultCategory, string> = {
  nota_tecnica: 'Nota Técnica',
  changelog: 'Changelog',
  seguranca: 'Segurança',
  runbook: 'Runbook',
};

export const DeveloperPortal: React.FC<DeveloperPortalProps> = ({
  session,
  currentUser,
  storeSettings,
  runtimeConfig,
  menuItems,
  pratoDiaSchedules,
  isOnline,
  pendingSyncCount,
  onUpdateSession,
  onTriggerSync,
  onOpenManagement,
  onOpenHome,
  onOpenStudioShowcase,
  onBackToStore,
  onEnterStorefrontEdit,
  onLogoutDeveloper,
}) => {
  const [activeTab, setActiveTab] = useState<DevTabId | null>(null);
  const [devBookmarkedTabs, setDevBookmarkedTabs] = useState<DevTabId[]>(() => {
    try {
      const raw = localStorage.getItem('farofa_dev_bookmarked_tabs_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed.filter((x): x is DevTabId => typeof x === 'string')) : [];
    } catch {
      return [];
    }
  });
  const toggleDevTabBookmark = (tabId: DevTabId) => {
    setDevBookmarkedTabs((prev) => {
      const next = prev.includes(tabId)
        ? prev.filter((id) => id !== tabId)
        : [...prev, tabId];
      try {
        localStorage.setItem('farofa_dev_bookmarked_tabs_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };
  const [activeDevGroup, setActiveDevGroup] = useState<
    'sistema' | 'negocio' | 'cofre_base' | 'oficina_dev'
  >('sistema');
  const [portalReadingScale, setPortalReadingScale] = useState<PortalReadingScale>(() =>
    readStoredPortalReadingScale()
  );
  const [portalLayoutMode, setPortalLayoutMode] = usePortalLayoutMode();
  const [portalFocusMode, setPortalFocusMode] = useState(false);
  const [saudeSubView, setSaudeSubView] = useState<
    'checkup' | 'erros' | 'codigos' | 'servidor' | 'integracoes' | 'todos' | ''
  >('');
  const [devErrorLookupQuery, setDevErrorLookupQuery] = useState('');
  const [flagsSubView, setFlagsSubView] = useState<
    'manutencao' | 'licenca' | 'recursos' | 'todos' | ''
  >('');
  const [dadosSubView, setDadosSubView] = useState<
    'estreia' | 'cache' | 'contas' | 'todos' | ''
  >('');
  const [negociacaoSubView, setNegociacaoSubView] = useState<
    'marketing_j9' | 'dna_nordico' | 'posicionamento' | 'roteiro' | 'todos' | ''
  >('marketing_j9');
  const [devSimulatorMode, setDevSimulatorMode] = useState<
    'simulador' | 'canvas' | 'lote'
  >('simulador');
  const [openSpecSectionId, setOpenSpecSectionId] = useState<string>('__closed__');
  const [openVaultIds, setOpenVaultIds] = useState<Record<string, boolean>>({});
  const [showVoiceEntries, setShowVoiceEntries] = useState(false);
  const [showAcademyModal, setShowAcademyModal] = useState(false);
  const [showSafetyManualModal, setShowSafetyManualModal] = useState(false);
  const [safetyInitialModule, setSafetyInitialModule] =
    useState<SafetyModuleId>('socorros');
  const [safetyInitialSearchQuery, setSafetyInitialSearchQuery] = useState('');
  const [showManualsModal, setShowManualsModal] = useState(false);
  const [manualInitialAudience, setManualInitialAudience] =
    useState<OperationalManualAudience>('administrador');
  const [manualInitialSearchQuery, setManualInitialSearchQuery] = useState('');
  const [showPixNarratorModal, setShowPixNarratorModal] = useState(false);
  const [showDevSearchModal, setShowDevSearchModal] = useState(false);
  const [cashierModalTool, setCashierModalTool] = useState<CashierToolMode | null>(null);
  const [showDevCredentialModal, setShowDevCredentialModal] = useState(false);
  const [showDevBiometricModal, setShowDevBiometricModal] = useState(false);
  const [devCredentialsCount, setDevCredentialsCount] = useState<number>(() =>
    readCachedOfficialCredentials().length
  );
  const [selectedDevBiometricEmail, setSelectedDevBiometricEmail] = useState<string>(() => {
    const candidate = (currentUser?.email || session.email || '').trim().toLowerCase();
    return isAuthorizedDeveloperEmail(candidate)
      ? candidate
      : AUTHORIZED_DEVELOPER_EMAILS[0];
  });
  const [devBiometricPasskeys, setDevBiometricPasskeys] = useState<BiometricPasskeySummary[]>([]);
  const [devBiometricLoading, setDevBiometricLoading] = useState(false);
  const [devBiometricBusy, setDevBiometricBusy] = useState(false);
  const [devBiometricFeedback, setDevBiometricFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [devBiometricEnv, setDevBiometricEnv] = useState<BiometricEnvironmentDiagnostic | null>(
    null
  );
  const [devBiometricNeedsTab, setDevBiometricNeedsTab] = useState(false);
  const [devBiometricAlreadyRegistered, setDevBiometricAlreadyRegistered] = useState(false);
  const [devBiometricLinkCopied, setDevBiometricLinkCopied] = useState(false);
  const devBiometricSupported = isBiometricPasskeySupported();
  const devInEmbeddedIframe = devBiometricEnv?.isEmbeddedIframe ?? isRunningInsideIframe();
  const standaloneDevBiometricUrl = useMemo(
    () => getStandaloneBiometricUrl('desenvolvedor', { openDigital: true }),
    []
  );
  const [portalTheme, setPortalTheme] = useAppTheme();
  const [devCredential, setDevCredential] = useState<DeveloperCredentialRecord>(() => {
    const fallback: DeveloperCredentialRecord = {
      id: 'dev-primary',
      name: DEVELOPER_NAME,
      jobTitle: 'Arquiteto de Produtos e Serviços',
      additionalJobTitles: ['ADM', 'Motociclista'],
      email: currentUser?.email || session.email || 'j39.pro@gmail.com',
      ...JULIO_OFFICIAL_CNH,
      holderSignatureMode: 'caneta_impressa',
      active: true,
    };
    try {
      const raw = localStorage.getItem('farofa_dev_credential_v1');
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<DeveloperCredentialRecord>;
      const rawName = (parsed.name || '').trim();
      const isLegacyJulioAlias =
        !rawName || /^julio(\s+(miceli|araujo|cesar(\s+araujo)?(\s+miceli)?))?$/i.test(rawName);
      const rawTitle = (parsed.jobTitle || '').trim();
      const normalizedTitle =
        !rawTitle || /^arquiteto de produtos\s*&\s*sistemas$/i.test(rawTitle)
          ? fallback.jobTitle
          : rawTitle;
      const resolvedAdditionalTitles =
        Array.isArray(parsed.additionalJobTitles) && parsed.additionalJobTitles.length > 0
          ? parsed.additionalJobTitles
          : fallback.additionalJobTitles;
      return {
        ...fallback,
        ...parsed,
        id: parsed.id || fallback.id,
        name: isLegacyJulioAlias ? DEVELOPER_NAME : rawName,
        jobTitle: normalizedTitle,
        additionalJobTitles: resolvedAdditionalTitles,
        cnh: parsed.cnh?.trim() || JULIO_OFFICIAL_CNH.cnh,
        cnhCategory: parsed.cnhCategory?.trim() || JULIO_OFFICIAL_CNH.cnhCategory,
        cnhValidity: parsed.cnhValidity?.trim() || JULIO_OFFICIAL_CNH.cnhValidity,
        cnhFirstLicense:
          parsed.cnhFirstLicense?.trim() || JULIO_OFFICIAL_CNH.cnhFirstLicense,
        cnhObservations:
          parsed.cnhObservations?.trim() || JULIO_OFFICIAL_CNH.cnhObservations,
        active: parsed.active !== false,
      };
    } catch {
      return fallback;
    }
  });
  const [academyInitialModule, setAcademyInitialModule] =
    useState<AcademyModuleId>('higienizacao');
  const [academyInitialSearchQuery, setAcademyInitialSearchQuery] = useState('');
  const [diagnostics, setDiagnostics] = useState<DiagnosticsResponse | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagError, setDiagError] = useState<string | null>(null);
  const [firestoreOk, setFirestoreOk] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Static Audio Prewarm state
  const [prewarming, setPrewarming] = useState(false);
  const [playingAudioKey, setPlayingAudioKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Runtime Flags draft
  const [flagsDraft, setFlagsDraft] = useState<DeveloperRuntimeConfig>(runtimeConfig);
  const [savingFlags, setSavingFlags] = useState(false);

  const pixNarrator = usePixArrivalNarrator({
    active: Boolean(session.unlocked),
    currentUser,
    devToken: session.token || null,
    defaultHolderName: storeSettings.pixHolder || 'Walter Lopes Viana Junior',
  });

  // Confidential Vault
  const [vaultEntries, setVaultEntries] = useState<DeveloperVaultEntry[]>([]);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultFilter, setVaultFilter] = useState('');
  const [editingEntry, setEditingEntry] = useState<{
    id: string;
    title: string;
    category: DeveloperVaultCategory;
    content: string;
    versionTag: string;
    pinned: boolean;
    isNew: boolean;
  } | null>(null);
  const [savingVault, setSavingVault] = useState(false);
  const [confirmDeleteVaultId, setConfirmDeleteVaultId] = useState<string | null>(null);

  // LocalStorage & IndexedDB inspector
  const [localStorageSnapshot, setLocalStorageSnapshot] = useState<
    { key: string; bytes: number; preview: string }[]
  >([]);
  const [pendingOpsList, setPendingOpsList] = useState<
    { id: string; action: string; collection: string; createdAtMs: number }[]
  >([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [specFilter, setSpecFilter] = useState('');
  const [devDocView, setDevDocView] = useState<
    'dossie' | 'contrato' | 'proposta' | 'vendas' | 'segredos'
  >('dossie');
  const [ipBlueprint, setIpBlueprint] = useState<DeveloperIpBlueprintPayload | null>(null);
  const [ipBlueprintLoading, setIpBlueprintLoading] = useState(false);
  const [ipBlueprintError, setIpBlueprintError] = useState<string | null>(null);

  // Editable Official App Link (must contain farofasuburbana)
  const activeOfficialShareUrl = buildShareableStoreUrl(
    'presentation',
    storeSettings.publicAppUrl
  );
  const autoFallbackShareUrl = buildShareableStoreUrl('presentation');
  const [officialLinkDraft, setOfficialLinkDraft] = useState<string>(
    storeSettings.publicAppUrl || activeOfficialShareUrl
  );
  const [savingOfficialLink, setSavingOfficialLink] = useState(false);
  const [officialLinkFeedback, setOfficialLinkFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    setOfficialLinkDraft(storeSettings.publicAppUrl || activeOfficialShareUrl);
  }, [storeSettings.publicAppUrl, activeOfficialShareUrl]);

  const officialLinkValidation = validateOfficialAppLink(officialLinkDraft);

  const handleSaveOfficialAppLink = async (overrideUrl?: string) => {
    if (!currentUser) {
      setOfficialLinkFeedback({
        type: 'err',
        text: 'Conecte sua conta Google de Desenvolvedor para salvar o link oficial.',
      });
      return;
    }
    const rawCandidate =
      overrideUrl !== undefined ? overrideUrl : officialLinkDraft;
    const validation = validateOfficialAppLink(rawCandidate);
    if (!validation.valid) {
      setOfficialLinkFeedback({
        type: 'err',
        text:
          validation.error ||
          `O link do app precisa conter "${BRAND_ROUTE_SLUG}".`,
      });
      return;
    }
    setSavingOfficialLink(true);
    setOfficialLinkFeedback(null);
    try {
      await saveStoreSettings(
        {
          ...storeSettings,
          publicAppUrl: validation.normalizedUrl,
        },
        currentUser.uid
      );
      setOfficialLinkDraft(
        validation.normalizedUrl || buildShareableStoreUrl('presentation')
      );
      setOfficialLinkFeedback({
        type: 'ok',
        text: validation.normalizedUrl
          ? 'Link oficial salvo! Compartilhar, Painel ADM e Desenvolvedor atualizados.'
          : 'Link oficial restaurado para o endereço automático com /farofasuburbana.',
      });
    } catch (err) {
      setOfficialLinkFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível salvar o link oficial do app.',
      });
    } finally {
      setSavingOfficialLink(false);
    }
  };

  // Pre-launch clean-slate reset state (Developer only)
  const [showLaunchWipeBox, setShowLaunchWipeBox] = useState(false);
  const [launchWipeConfirmText, setLaunchWipeConfirmText] = useState('');
  const [launchWiping, setLaunchWiping] = useState(false);
  const [launchWipeReceipt, setLaunchWipeReceipt] = useState<string | null>(null);

  const isCloudDeveloperVerified = Boolean(
    currentUser?.emailVerified && isAuthorizedDeveloperEmail(currentUser.email)
  );

  useEffect(() => {
    setFlagsDraft(runtimeConfig);
  }, [runtimeConfig]);

  useEffect(() => {
    if (!isCloudDeveloperVerified) return;
    const unsub = subscribeDeveloperCredentials((list) => {
      if (list.length === 0) return;
      const preferredId = currentUser?.uid ? `dev-${currentUser.uid}` : 'dev-primary';
      const matched =
        list.find((item) => item.id === preferredId) ||
        list.find((item) => item.id === 'dev-primary') ||
        list[0];
      if (!matched) return;
      setDevCredential(matched);
      try {
        localStorage.setItem('farofa_dev_credential_v1', JSON.stringify(matched));
      } catch {
        // ignore storage quota
      }
    });
    return () => unsub();
  }, [isCloudDeveloperVerified, currentUser?.uid]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const buildDevHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (session.token) {
      headers.Authorization = `Bearer ${session.token}`;
    }
    if (currentUser && isAuthorizedDeveloperEmail(currentUser.email)) {
      try {
        const fbToken = await currentUser.getIdToken();
        if (fbToken) headers['x-developer-firebase-token'] = fbToken;
      } catch {
        // ignore
      }
    }
    return headers;
  }, [session.token, currentUser]);

  const loadDiagnostics = useCallback(async () => {
    setDiagLoading(true);
    setDiagError(null);
    try {
      const headers = await buildDevHeaders();
      const [resp, fsAlive] = await Promise.all([
        fetch('/api/developer/diagnostics', { headers }),
        testFirestoreConnection(),
      ]);
      setFirestoreOk(fsAlive);
      if (!resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { error?: string };
        setDiagError(data.error || 'Não foi possível carregar diagnóstico do servidor.');
        return;
      }
      const data = (await resp.json()) as DiagnosticsResponse;
      setDiagnostics(data);
    } catch {
      setDiagError('Servidor indisponível para telemetria neste momento.');
    } finally {
      setDiagLoading(false);
    }
  }, [buildDevHeaders]);

  const refreshBrowserStorage = useCallback(async () => {
    try {
      const entries: { key: string; bytes: number; preview: string }[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        const val = localStorage.getItem(key) || '';
        entries.push({
          key,
          bytes: new Blob([val]).size,
          preview: val.slice(0, 140) + (val.length > 140 ? '...' : ''),
        });
      }
      entries.sort((a, b) => b.bytes - a.bytes);
      setLocalStorageSnapshot(entries);
    } catch {
      setLocalStorageSnapshot([]);
    }

    try {
      const ops = await getPendingOps();
      setPendingOpsList(
        ops.map((o) => ({
          id: o.id,
          action: o.action,
          collection: o.collection,
          createdAtMs: o.createdAtMs,
        }))
      );
    } catch {
      setPendingOpsList([]);
    }
  }, []);

  const loadIpBlueprint = useCallback(async () => {
    setIpBlueprintLoading(true);
    setIpBlueprintError(null);
    try {
      const headers = await buildDevHeaders();
      const resp = await fetch('/api/developer/ip-blueprint', { headers });
      if (!resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { error?: string };
        setIpBlueprintError(
          data.error || `Acesso restrito aos arquivos proprietários ${DEVELOPER_BRAND_FULL}.`
        );
        setIpBlueprint(null);
        return;
      }
      const data = (await resp.json()) as DeveloperIpBlueprintPayload;
      setIpBlueprint(data);
    } catch {
      setIpBlueprintError('Servidor indisponível para carregar o cofre de arquitetura.');
    } finally {
      setIpBlueprintLoading(false);
    }
  }, [buildDevHeaders]);

  useEffect(() => {
    void loadDiagnostics();
    void loadIpBlueprint();
    void refreshBrowserStorage();
  }, [loadDiagnostics, loadIpBlueprint, refreshBrowserStorage]);

  // Subscribe to confidential Developer Vault when verified developer Google account is signed in
  useEffect(() => {
    if (!isCloudDeveloperVerified) {
      setVaultEntries([]);
      return;
    }
    setVaultError(null);
    return subscribeDeveloperVault(
      (list) => setVaultEntries(list),
      (err) => {
        setVaultError(
          err instanceof Error ? err.message : 'Sem permissão para ler o Cofre J9.'
        );
      }
    );
  }, [isCloudDeveloperVerified]);

  const handleLinkAuthorizedGoogle = async () => {
    setFeedback(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedDeveloperEmail(cred.user.email)) {
        setFeedback({
          type: 'err',
          text: `A conta ${cred.user.email || ''} não está na lista autorizada da ${DEVELOPER_BRAND}.`,
        });
        return;
      }
      const idToken = await cred.user.getIdToken();
      const resp = await fetch('/api/developer/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firebaseIdToken: idToken }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        token?: string;
        expiresAtMs?: number;
      };
      onUpdateSession({
        unlocked: true,
        method: 'google',
        email: cred.user.email?.toLowerCase() || null,
        token: data.token || session.token,
        expiresAtMs: data.expiresAtMs || session.expiresAtMs,
      });
      setFeedback({
        type: 'ok',
        text: `Conta verificada com sucesso: ${cred.user.email}`,
      });
      void loadDiagnostics();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao autenticar conta Google.',
      });
    }
  };

  const handleClearCaches = async (target: 'tts_cache' | 'tts_cooldowns' | 'all') => {
    setFeedback(null);
    try {
      const headers = await buildDevHeaders();
      const resp = await fetch('/api/developer/clear-caches', {
        method: 'POST',
        headers,
        body: JSON.stringify({ target }),
      });
      if (!resp.ok) {
        setFeedback({ type: 'err', text: 'Não foi possível limpar caches do servidor.' });
        return;
      }
      setFeedback({ type: 'ok', text: 'Caches de TTS / cooldowns limpos no servidor.' });
      void loadDiagnostics();
    } catch {
      setFeedback({ type: 'err', text: 'Erro ao comunicar com o servidor.' });
    }
  };

  const handlePrewarmStaticAudio = async () => {
    setPrewarming(true);
    setFeedback(null);
    try {
      const headers = await buildDevHeaders();
      const resp = await fetch('/api/assistant/prewarm-static', {
        method: 'POST',
        headers,
      });
      if (!resp.ok) {
        setFeedback({ type: 'err', text: 'Autorização J9 necessária para pré-aquecer áudios.' });
        return;
      }
      const data = (await resp.json()) as {
        total: number;
        generated: number;
        remaining: number;
      };
      setFeedback({
        type: 'ok',
        text: `Pré-aquecimento concluído: +${data.generated} gerados (${data.total - data.remaining}/${data.total} prontos).`,
      });
      void loadDiagnostics();
    } catch {
      setFeedback({ type: 'err', text: 'Falha ao disparar geração de áudios estáticos.' });
    } finally {
      setPrewarming(false);
    }
  };

  const handlePreviewStaticAudio = (key: string, url: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (playingAudioKey === key) {
      setPlayingAudioKey(null);
      return;
    }
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingAudioKey(key);
    audio.onended = () => setPlayingAudioKey(null);
    audio.onerror = () => setPlayingAudioKey(null);
    void audio.play().catch(() => setPlayingAudioKey(null));
  };

  const handleSaveRuntimeFlags = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCloudDeveloperVerified || !currentUser?.email) {
      setFeedback({
        type: 'err',
        text: 'Conecte uma das 3 contas Google autorizadas acima para gravar flags na nuvem.',
      });
      return;
    }
    setSavingFlags(true);
    setFeedback(null);
    try {
      await saveDeveloperRuntimeConfig(flagsDraft, currentUser.email);
      setFeedback({
        type: 'ok',
        text: 'Flags operacionais e modo de manutenção atualizados em tempo real!',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar flags no Firestore.',
      });
    } finally {
      setSavingFlags(false);
    }
  };

  const handleSaveVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry || !currentUser?.uid || !currentUser.email) return;
    if (!editingEntry.title.trim() || !editingEntry.content.trim()) {
      setFeedback({ type: 'err', text: 'Preencha título e conteúdo técnico.' });
      return;
    }
    setSavingVault(true);
    setFeedback(null);
    try {
      await saveDeveloperVaultEntry(
        {
          id: editingEntry.id,
          title: editingEntry.title,
          category: editingEntry.category,
          content: editingEntry.content,
          versionTag: editingEntry.versionTag,
          pinned: editingEntry.pinned,
          updatedByEmail: currentUser.email,
          isNew: editingEntry.isNew,
        },
        currentUser.uid,
        currentUser.email
      );
      setEditingEntry(null);
      setFeedback({ type: 'ok', text: `Registro salvo no Cofre Sigiloso ${DEVELOPER_BRAND}.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar no Cofre J9.',
      });
    } finally {
      setSavingVault(false);
    }
  };

  const handleDeleteVault = async (id: string) => {
    setFeedback(null);
    try {
      await deleteDeveloperVaultEntry(id);
      setFeedback({ type: 'ok', text: 'Registro removido do Cofre J9.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao excluir registro.',
      });
    }
  };

  const handleClearCartDraft = () => {
    localStorage.removeItem('farofa_suburbana_cart_draft_v1');
    void refreshBrowserStorage();
    setFeedback({
      type: 'ok',
      text: 'Rascunho de carrinho local limpo com segurança.',
    });
  };

  const handleClearPwaCaches = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
        setFeedback({
          type: 'ok',
          text: `${keys.length} cache(s) offline do Service Worker (PWA) limpo(s).`,
        });
      } else {
        setFeedback({ type: 'ok', text: 'Cache API não ativa neste navegador.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Não foi possível limpar caches do PWA.' });
    }
  };

  const handleExportDiagnosticsJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      brand: DEVELOPER_BRAND_FULL,
      storeName: storeSettings.storeName,
      firebaseProjectId: firebaseConfig.projectId,
      firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
      runtimeConfig,
      diagnostics,
      localStorageKeys: localStorageSnapshot.map((k) => ({ key: k.key, bytes: k.bytes })),
      pendingOfflineOps: pendingOpsList,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `j9-diagnostico-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredVault = useMemo(() => {
    const q = vaultFilter.trim().toLowerCase();
    if (!q) return vaultEntries;
    return vaultEntries.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.content.toLowerCase().includes(q) ||
        (v.versionTag || '').toLowerCase().includes(q)
    );
  }, [vaultEntries, vaultFilter]);

  const formatUptime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h}h ${m}m ${s}s`;
  };

  const handleCopyText = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setFeedback({ type: 'ok', text: `${label} copiado para a área de transferência.` });
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2800);
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível copiar automaticamente. Selecione o texto abaixo manualmente.',
      });
    }
  };

  const handleDownloadTextFile = (filename: string, content: string, mime = 'text/markdown;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExecutePreLaunchCleanSlate = async () => {
    if (launchWipeConfirmText.trim().toUpperCase() !== 'ZERAR') return;
    setLaunchWiping(true);
    setLaunchWipeReceipt(null);
    setFeedback(null);

    try {
      // 1. Wipe all test orders, test financial entries, and test fee logs from Firestore
      const cloudRes = await wipeAllTestTracesForLaunch();

      // 2. Wipe all server in-memory PIX/WhatsApp/TTS test queues
      const headers = await buildDevHeaders();
      await fetch('/api/developer/clear-caches', {
        method: 'POST',
        headers,
        body: JSON.stringify({ target: 'full_reset' }),
      }).catch(() => null);

      // 3. Wipe local IndexedDB pending queue & local cached snapshots
      await clearAllPendingOps();
      await clearLocalSnapshots();

      // 4. Wipe localStorage test traces (cart, local orders, drafts, hints) while preserving developer session
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (
          key.startsWith('farofa_') &&
          !key.includes('dev_session') &&
          !key.includes('developer')
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      window.dispatchEvent(new CustomEvent('farofa:orders-reset'));

      // 5. Clear browser Cache Storage (PWA caches)
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }

      await refreshBrowserStorage();
      await loadDiagnostics();

      const summary = `Movimentos zerados com sucesso! Removidos da nuvem: ${cloudRes.ordersDeleted} pedido(s), ${cloudRes.financialDeleted} lançamento(s) financeiro(s), ${cloudRes.dailyMetricsDeleted} métrica(s) do funil, ${cloudRes.feeLogsDeleted} log(s) de taxa, ${cloudRes.suggestionsDeleted} sugestão(ões) de prato; ${cloudRes.couriersReset} motoboy(s) liberado(s), ${cloudRes.menuQuotasRestored} cota(s) de estoque restaurada(s), ${cloudRes.birthdayClaimsReset} resgate(s) de aniversário zerado(s)${cloudRes.communityWinnerCleared ? ', destaque de vencedor limpo' : ''}, ${keysToRemove.length} rastro(s) deste aparelho e filas em memória do servidor. Cardápio, bairros, ruas, equipe, credenciais, insumos, fichas técnicas, clientes e configurações foram 100% preservados.`;
      setLaunchWipeReceipt(summary);
      setFeedback({ type: 'ok', text: 'App zerado e pronto para operação real!' });
      setShowLaunchWipeBox(false);
      setLaunchWipeConfirmText('');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir a limpeza completa. Verifique se você está conectado com sua conta Google de Desenvolvedor.';
      setFeedback({ type: 'err', text: msg });
    } finally {
      setLaunchWiping(false);
    }
  };

  const filteredSpecSections = useMemo(() => {
    const sections = ipBlueprint?.specSections || [];
    const q = specFilter.trim().toLowerCase();
    if (!q) return sections;
    return sections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.detail.toLowerCase().includes(q) ||
            item.techOrFormat.toLowerCase().includes(q)
        ),
      }))
      .filter(
        (sec) =>
          sec.items.length > 0 ||
          sec.title.toLowerCase().includes(q) ||
          sec.subtitle.toLowerCase().includes(q)
      );
  }, [ipBlueprint, specFilter]);

  const tabs: {
    id: DevTabId;
    label: string;
    summary: string;
    icon: React.ReactNode;
    badge?: number | string;
    badgeTone?: 'default' | 'alert' | 'success';
  }[] = [
    {
      id: 'saude',
      label: 'Saúde & Servidor',
      summary: `Firestore ${
        firestoreOk === null ? 'verificando' : firestoreOk ? 'conectado' : 'restrito'
      } · ${isOnline ? 'Online' : 'Offline'}${
        diagnostics ? ` · Node ${diagnostics.runtime.nodeVersion} · ${diagnostics.runtime.rssMb} MB` : ''
      }`,
      icon: <Server className="w-4 h-4 shrink-0" />,
      badge: pendingSyncCount > 0 ? pendingSyncCount : undefined,
      badgeTone: pendingSyncCount > 0 ? 'alert' : 'default',
    },
    {
      id: 'comando',
      label: 'Pasta Mestra · Tudo em 1',
      summary: 'Comandos, Stack, Layout, 25 Entidades, Automações & Dossiê em 1 pasta progressiva',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'manual_dev',
      label: 'Manual Dev & Contrato',
      summary: 'Dossiê Técnico J9 e Checklist de Repasse SaaS (PDF / Word)',
      icon: <FileCode2 className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'especificacoes',
      label: 'Design & Stack',
      summary: ipBlueprint?.specSections?.length
        ? `${ipBlueprint.specSections.length} grupos técnicos · paleta, tipografia, medidas e stack`
        : 'Paleta, tipografia, medidas, formatos e arquitetura',
      icon: <Layers className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'voz',
      label: 'Voz & Áudios',
      summary: diagnostics
        ? `${diagnostics.assistantAudio.readyStaticPhrases}/${diagnostics.assistantAudio.totalStaticPhrases} frases estáticas prontas · ${diagnostics.assistantAudio.voiceProfileVersion}`
        : 'Áudios estáticos da Assistente Mineira e cooldowns',
      icon: <Volume2 className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'flags',
      label: 'Flags & Manutenção',
      summary: `${flagsDraft.maintenanceMode ? 'Manutenção ativa' : 'Vitrine normal'} · v${flagsDraft.appVersion}${
        flagsDraft.subscriptionSuspended ? ' · Licença pausada' : ''
      }`,
      icon: <Sliders className="w-4 h-4 shrink-0" />,
      badge:
        flagsDraft.maintenanceMode || flagsDraft.subscriptionSuspended
          ? 'Alerta'
          : undefined,
      badgeTone: 'alert',
    },
    {
      id: 'cofre',
      label: 'Cofre Técnico J9',
      summary: isCloudDeveloperVerified
        ? `${vaultEntries.length} registros sigilosos sincronizados`
        : 'Conecte a conta Google J9 para acessar o cofre',
      icon: <Lock className="w-4 h-4 shrink-0" />,
      badge: vaultEntries.length > 0 ? vaultEntries.length : undefined,
    },
    {
      id: 'dados',
      label: 'Cache & Esquema',
      summary: `Zerar testes (estreia), cache PWA e ${localStorageSnapshot.length} chaves locais`,
      icon: <Database className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'dominio',
      label: 'Domínio & Links',
      summary: `Link compartilhável gratuito (/farofasuburbana), rotas /cardapio e guia oficial Registro.br (${OFFICIAL_CUSTOM_DOMAIN})`,
      icon: <Globe className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'negociacao',
      label: 'Negociação & Marca',
      summary: 'DNA Nórdico-Suburbano (Ciência, A+, 8 Entidades), postura, título profissional e modelos justos',
      icon: <Briefcase className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'credenciais',
      label: 'Credenciais da Equipe',
      summary: 'Gerenciador unificado de foto 3×4, placa, CNH, assinatura manual e impressão limpa',
      icon: <BadgeCheck className="w-4 h-4 shrink-0" />,
      badge: devCredentialsCount,
    },
    {
      id: 'simulador',
      label: 'Simulador Mobile',
      summary: 'PreviewWindow iOS/Android em tempo real com CropperUI (1:1 · 4:3 · 9:16) e compressão adaptativa',
      icon: <Smartphone className="w-4 h-4 shrink-0" />,
      badge: 'Preview',
    },
    {
      id: 'compras_cnpj',
      label: 'Compras CNPJ',
      summary: 'Canais PJ online com entrega (Juntos+, BEES, Compra Agora, Frubana), polos Jacarezinho/RJ e cotação semanal',
      icon: <Building2 className="w-4 h-4 shrink-0" />,
      badge: 'Guia PJ',
    },
    {
      id: 'catalogo_cards',
      label: 'Cards, Fotos & Bebidas',
      summary: 'Todos os cards oficiais ao vivo: 16 bebidas (latas, 2L, sucos e outras), 9 pratos + Feijoada das Sextas e 10 porções',
      icon: <UtensilsCrossed className="w-4 h-4 shrink-0" />,
      badge: menuItems && menuItems.length > 0 ? menuItems.length : 35,
    },
  ];

  const [devGlobalQuery, setDevGlobalQuery] = useState('');

  const devAccordionSearchIndex = useMemo<PortalAccordionSearchIndexItem[]>(() => {
    const meta: Record<
      DevTabId,
      {
        subsections: string[];
        topics: string[];
        intentIds?: PortalAccordionSearchIndexItem['intentIds'];
      }
    > = {
      saude: {
        subsections: [
          'Check-up 8 Pontos',
          'Guia de Códigos (.env)',
          'Servidor & Memória',
          'Integrações & Cache',
        ],
        topics: [
          'saude',
          'servidor',
          'node',
          'firestore',
          'online',
          'latencia',
          'memoria',
          'env',
          'variavel',
          'codigo',
          'whatsapp',
          'owner',
          'adm',
          'mercadopago',
          'passcode',
        ],
      },
      comando: {
        subsections: [
          '01 Comandos & Kits',
          '02 Stack & APIs',
          '03 Layout, Cores & Mídia',
          '04 25 Entidades & Automações',
          '05 Dossiê & Tudo em 1',
        ],
        topics: [
          'comando',
          'mestre',
          'pasta',
          'unificada',
          'tudo',
          'arquitetura',
          'stack',
          'tecnologias',
          'layout',
          'cores',
          'entidades',
          'automacoes',
          'dossie',
          'contrato',
          'escandinava',
          'hierarquia',
          'progressiva',
          'sistema',
        ],
      },
      manual_dev: {
        subsections: [
          'Dossiê Técnico J9',
          'Checklist Repasse SaaS',
          'Apresentação & Frutos A4',
          'Vendas & Dissertação A4',
        ],
        topics: [
          'manual',
          'contrato',
          'saas',
          'pdf',
          'word',
          'repasse',
          'dossie',
          'vendas',
          'dissertacao',
          'treinamento',
          'objecoes',
          'lojas',
          'alimentos',
          'escandinavo',
        ],
      },
      especificacoes: {
        subsections: ['Paleta & Tipografia', 'Medidas & Formatos', 'Stack Técnica'],
        topics: ['design', 'stack', 'especificacoes', 'paleta', 'tipografia', 'tailwind', 'firebase'],
      },
      voz: {
        subsections: ['Central de Voz & Áudios', 'Gravar & Enviar Áudio', 'Canais de Voz', 'Frases Estáticas'],
        topics: ['voz', 'audio', 'audios', 'gravar', 'gravacao', 'microfone', 'upload', 'tts', 'narrador', 'mineira', 'fala', 'silenciar', 'mudo', 'ouvir'],
      },
      flags: {
        subsections: ['Modo Manutenção', 'Licença SaaS', 'Recursos da Vitrine'],
        topics: ['flags', 'manutencao', 'licenca', 'bloqueio', 'captura', 'versao'],
      },
      cofre: {
        subsections: ['Registros Sigilosos', 'Chaves & Credenciais J9'],
        topics: ['cofre', 'tecnico', 'j9', 'segredo', 'chave', 'google'],
      },
      dados: {
        subsections: ['Zerar Testes', 'Cache PWA', 'Chaves Locais'],
        topics: ['dados', 'cache', 'esquema', 'localstorage', 'pwa', 'limpar', 'estreia'],
      },
      dominio: {
        subsections: [
          'Registrar Domínio .com.br (Registro.br)',
          'Link Gratuito /farofasuburbana',
          'Rotas /cardapio',
          'Guia Registro.br',
        ],
        topics: [
          'dominio',
          'dominios',
          'registrar',
          'registrar dominio',
          'com.br',
          '.com.br',
          'farofasuburbana.com.br',
          'link',
          'url',
          'site',
          'registro.br',
          'dns',
          'hospedagem',
          'publicar',
          'compartilhar',
        ],
        intentIds: ['domain-link-registro'],
      },
      negociacao: {
        subsections: [
          'DNA Nórdico-Suburbano',
          'Abordagem Comercial',
          'Título Profissional',
          'Modelos & Q&A',
        ],
        topics: [
          'negociacao',
          'postura',
          'marca',
          'pessoal',
          'proposta',
          'valor',
          'nordico',
          'escandinavo',
          'lagom',
          'hygge',
          'jante',
          'sisu',
          'fika',
          'tillit',
          'genetica',
          'mc1r',
          'ruivo',
          'sangue',
          'a+',
          'dna',
          'entidades',
          'zona norte',
        ],
      },
      credenciais: {
        subsections: ['Foto 3x4', 'Placa & CNH', 'Assinatura Manual', 'Impressão Lote A4'],
        topics: ['credencial', 'cracha', 'julio', 'alan', 'allan', 'walter', 'cnh', 'fs01', 'fs03', 'fs09'],
      },
      simulador: {
        subsections: ['Preview iOS / Android', 'CropperUI 1:1 · 4:3 · 9:16', 'Compressão WebP'],
        topics: ['simulador', 'mobile', 'ios', 'android', 'cropper', 'imagem', 'webp'],
      },
      compras_cnpj: {
        subsections: ['Online & Entrega PJ', 'Presencial Perto (CADEG / Maria da Graça)', '5 Regras de Ouro & Lista Cotação'],
        topics: [
          'cnpj',
          'compras',
          'pj',
          'atacado',
          'jacarezinho',
          'cadeg',
          'ceasa',
          'bees',
          'juntos+',
          'frubana',
          'compra agora',
          'assai',
          'atacadao',
          'fornecedores',
          'gasolina',
        ],
      },
      catalogo_cards: {
        subsections: ['Bebidas (16 Cards)', 'Pratos + Feijoada das Sextas', 'Porções & Adicionais (10 Cards)'],
        topics: [
          'cards',
          'fotos',
          'bebidas',
          'bebida',
          'coca',
          'guarana',
          'fanta',
          'sprite',
          'limao',
          'laranja',
          'uva',
          'suco',
          'maracuja',
          'agua',
          'guaravita',
          'guaraviton',
          'lata',
          '350ml',
          '2 litros',
          'feijoada',
          'pratos',
          'porcoes',
          'valores',
          'precos',
          'catalogo',
          'cardapio',
        ],
      },
    };

    const items: PortalAccordionSearchIndexItem[] = tabs.map((t) => ({
      id: t.id,
      title: t.label,
      subsections: meta[t.id]?.subsections || [],
      topics: [...(meta[t.id]?.topics || []), t.summary],
      ...(meta[t.id]?.intentIds ? { intentIds: meta[t.id].intentIds } : {}),
    }));

    items.push(
      {
        id: 'seguranca',
        title: 'Segurança & Vida (Primeiros Socorros)',
        subsections: [
          'Primeiros Socorros',
          'Alergias & Restrições',
          'Cura Natural Ancestral',
          'Farmácia Viva',
        ],
        topics: [
          'seguranca',
          'primeiros',
          'primeiros socorros',
          'socorro',
          'socorros',
          'emergencia',
          'queimadura',
          'corte',
          'engasgo',
          'alergia',
          'samu',
          'bombeiro',
          'cura',
          'natural',
          'jejum',
          'farmacia viva',
          'saude',
          'vida',
        ],
        intentIds: ['safety-academy'],
        priority: 3,
      },
      {
        id: 'gastronomia',
        title: 'Gastronomia & Sabedoria',
        subsections: [
          'Higienização Natural',
          'Dicas de Cozinha',
          'Gastronomia do Brasil & Mundo',
          'Sabedoria Financeira',
          'Plantação',
          'Impressora 80mm',
        ],
        topics: [
          'academia',
          'gastronomia',
          'aula',
          'sabedoria',
          'financas',
          'higienizacao',
          'plantacao',
          'impressora',
          '80mm',
          'vinagre',
        ],
        intentIds: ['safety-academy'],
        priority: 2,
      },
      {
        id: 'manuais',
        title: 'Manuais Operacionais',
        subsections: ['Manual do Administrador', 'Manual da Equipe', 'Guia Ilustrativo A4'],
        topics: ['manual', 'manuais', 'operacional', 'treinamento', 'guia', 'rotina'],
        intentIds: ['safety-academy'],
        priority: 2,
      },
      {
        id: 'erros',
        title: 'Central de Erros & Soluções (1 Clique)',
        subsections: ['Diagnóstico Técnico', 'Reparo Rápido', 'Acesso, Nuvem, Câmera & Caixa'],
        topics: ['erro', 'erros', 'solucao', 'reparo', 'destravar', 'offline', '429', '503', 'permissao', 'camera'],
        priority: 3,
      },
      {
        id: 'voz_pix',
        title: 'Voz Pix ao Vivo',
        subsections: ['Narradora de Pix', 'Webhook & MacroDroid'],
        topics: ['voz pix', 'narradora pix', 'webhook pix', 'macrodroid', 'alerta pix'],
        intentIds: ['pix-voice-narrator'],
        priority: 2,
      }
    );

    return items;
  }, [tabs]);

  const devAccordionMatches = useMemo(
    () => computePortalAccordionMatches(devGlobalQuery, devAccordionSearchIndex),
    [devGlobalQuery, devAccordionSearchIndex]
  );

  const hasDevGlobalQuery = devGlobalQuery.trim().length > 0;

  // Unified Full-Portal Deep Search Index (shared by top sticky search bar AND SmartSearchModal)
  // Computed lazily only when typing or opening Busca Avançada
  const devDeepSearchEntries = useMemo<SmartSearchEntry[]>(() => {
    if (!hasDevGlobalQuery && !showDevSearchModal) {
      return [];
    }

    const entries: SmartSearchEntry[] = [
      {
        id: 'dev-tab-dominio',
        title: 'Registrar Domínio Próprio (.com.br · Registro.br) & Links /farofasuburbana',
        subtitle: 'Consultar farofasuburbana.com.br no Registro.br, passo a passo via Pix, link oficial e rotas /cardapio /pedidos /portal',
        category: 'Domínio & Links',
        pathLabel: 'Domínio & Links',
        intentId: 'domain-link-registro',
        keywords: [
          'dominio',
          'dominios',
          'registrar',
          'registrar dominio',
          'com.br',
          '.com.br',
          'com br',
          'farofasuburbana.com.br',
          'farofasuburbana',
          'registro.br',
          'registro br',
          'comprar dominio',
          'site',
          'link',
          'url',
          'rotas',
          'compartilhar',
          'dns',
          'hospedagem',
          'publicar',
        ],
        badgeText: 'Registro.br · .com.br',
        badgeTone: 'gold',
        priority: 10,
        onSelect: () => setActiveTab('dominio'),
      },
      {
        id: 'dev-tab-saude',
        title: 'Saúde do Sistema, Servidor & Check-up 8 Pontos',
        subtitle: 'Diagnóstico Firestore, memória, guia de códigos (.env), integrações e status do servidor Express',
        category: 'Infraestrutura',
        pathLabel: 'Saúde & Servidor',
        keywords: ['saude', 'servidor', 'checkup', 'firestore', 'memoria', 'diagnostico', 'erro'],
        priority: 6,
        onSelect: () => {
          setActiveTab('saude');
          setSaudeSubView('todos');
        },
      },
      {
        id: 'dev-tab-codigos-env',
        title: 'Guia Prático de Códigos & Variáveis (.env) — ADM vs Dev',
        subtitle: 'Entenda por que o AI Studio pede códigos (WhatsApp, Owner, ADM, Pix) e o que é obrigatório ou opcional',
        category: 'Infraestrutura',
        pathLabel: 'Saúde & Servidor › Códigos (.env)',
        keywords: [
          'env',
          'variavel',
          'environment',
          'codigo',
          'whatsapp',
          'owner',
          'adm',
          'mercadopago',
          'gemini',
          'passcode',
          'token',
          'chave',
        ],
        priority: 7,
        onSelect: () => {
          setActiveTab('saude');
          setSaudeSubView('codigos');
        },
      },
      {
        id: 'dev-tab-comando',
        title: 'Pasta Mestra Unificada · Tudo em 1 (v8.4.0-j9)',
        subtitle: 'Comandos, Stack, Layout & Cores, 25 Entidades Firestore, Automações e Dossiê em 5 camadas progressivas',
        category: 'Arquitetura',
        pathLabel: 'Pasta Mestra · Tudo em 1',
        keywords: [
          'pasta', 'mestra', 'tudo', 'comando', 'mestre', 'arquitetura', 'prompt', 'sistema',
          'stack', 'tecnologias', 'layout', 'cores', 'paleta', 'entidades', '25 colecoes',
          'automacoes', 'dossie', 'contrato', 'camera', 'biblioteca', 'historico', 'selo',
          'escandinava', 'hierarquia', 'progressiva', 'insumos', 'divisao',
        ],
        priority: 6,
        onSelect: () => setActiveTab('comando'),
      },
      {
        id: 'dev-tab-manual',
        title: 'Manual Dev, Dossiê Técnico & Contrato de Repasse',
        subtitle: 'Checklist de repasse, domínio .com.br, propriedade intelectual e documentação técnica v8.4',
        category: 'Documentação',
        pathLabel: 'Manual Dev & Contrato',
        keywords: ['manual', 'contrato', 'dossie', 'repasse', 'propriedade', 'documento', 'dominio'],
        priority: 5,
        onSelect: () => setActiveTab('manual_dev'),
      },
      {
        id: 'dev-tab-design',
        title: 'Design System & Stack Tecnológica',
        subtitle: 'Paleta Quiet Luxury, Canvas 2D Autoajuste, DeviceOrientation, WebAuthn, Tailwind e React',
        category: 'Interface',
        pathLabel: 'Design & Stack',
        keywords: [
          'design', 'stack', 'paleta', 'cor', 'cores', 'fonte', 'tailwind',
          'quiet luxury', 'canvas', 'webp', 'camera', 'selo', 'deviceorientation',
        ],
        priority: 5,
        onSelect: () => setActiveTab('especificacoes'),
      },
      {
        id: 'dev-tab-voz',
        title: 'Central de Voz & Áudios (Gravar, Enviar, Canais & Estáticos)',
        subtitle: 'Gravar frases no microfone, subir áudio curto, ligar/desligar cada voz e gerenciar áudios estáticos',
        category: 'Áudio',
        pathLabel: '06 · Voz & Áudios',
        intentId: 'pix-voice-narrator',
        keywords: ['voz', 'audio', 'audios', 'gravar', 'gravacao', 'microfone', 'upload', 'mineira', 'prewarm', 'som', 'fala', 'silenciar', 'ouvir'],
        priority: 7,
        onSelect: () => setActiveTab('voz'),
      },
      {
        id: 'dev-tab-flags',
        title: 'Flags em Tempo Real, Modo Manutenção & Licença SaaS',
        subtitle: 'Ativar manutenção, suspensão de assinatura, anti-captura, confete, aniversário e validação Pix',
        category: 'Controle',
        pathLabel: 'Flags & Manutenção',
        keywords: ['flags', 'manutencao', 'licenca', 'saas', 'bloqueio', 'print', 'captura', 'confete', 'pix'],
        badgeText: runtimeConfig.maintenanceMode ? 'Manutenção On' : 'Runtime',
        badgeTone: runtimeConfig.maintenanceMode ? 'gold' : 'olive',
        priority: 6,
        onSelect: () => {
          setActiveTab('flags');
          setFlagsSubView('todos');
        },
      },
      {
        id: 'dev-tab-cofre',
        title: 'Cofre Técnico J9 (Notas, Changelog & Runbook)',
        subtitle: `${vaultEntries.length} registro(s) confidenciais sincronizados no Firestore`,
        category: 'Cofre J9',
        pathLabel: 'Cofre Técnico',
        keywords: ['cofre', 'j9', 'nota', 'changelog', 'runbook', 'seguranca'],
        priority: 6,
        onSelect: () => setActiveTab('cofre'),
      },
      {
        id: 'dev-tab-dados-estreia',
        title: 'Zerar Testes para Estreia Oficial (Reset Seguro)',
        subtitle: 'Limpar pedidos de teste, caixa simulado e preparar a loja zerada para inauguração',
        category: 'Dados & Reset',
        pathLabel: 'Cache & Esquema → Estreia',
        keywords: ['zerar', 'reset', 'limpar', 'estreia', 'inauguracao', 'teste', 'pedidos'],
        badgeText: 'Reset',
        badgeTone: 'gold',
        priority: 6,
        onSelect: () => {
          setActiveTab('dados');
          setDadosSubView('estreia');
        },
      },
      {
        id: 'dev-tab-dados-cache',
        title: 'Cache Local, Exportação JSON & Contas',
        subtitle: 'Inspecionar localStorage, IndexedDB, exportar backup e gerenciar sessões',
        category: 'Dados & Cache',
        pathLabel: 'Cache & Esquema',
        keywords: ['cache', 'backup', 'exportar', 'localstorage', 'indexeddb', 'esquema', 'contas'],
        priority: 5,
        onSelect: () => {
          setActiveTab('dados');
          setDadosSubView('cache');
        },
      },
      {
        id: 'dev-tool-gestao',
        title: 'Abrir Portal de Gestão (ADM)',
        subtitle: 'Acessar Pedidos, Cozinha KDS, Divulgação / Cartão WhatsApp, Taxas e Financeiro',
        category: 'Navegação',
        pathLabel: 'Gestão ADM',
        keywords: ['gestao', 'adm', 'admin', 'cartao', 'whatsapp', 'cozinha', 'pedidos'],
        priority: 5,
        onSelect: onOpenManagement,
      },
      {
        id: 'dev-tab-negociacao',
        title: 'Negociação com o Dono, Postura & Marca Pessoal',
        subtitle: 'Guia completo de abordagem discreta, título profissional (Arquiteto de Soluções Digitais) e Q&A',
        category: 'Estratégia',
        pathLabel: 'Negociação & Marca',
        keywords: ['negociacao', 'dono', 'abordagem', 'marca pessoal', 'arquiteto', 'preco', 'contrato', 'comissao', 'mensalidade'],
        badgeText: 'Guia',
        badgeTone: 'gold',
        priority: 7,
        onSelect: () => {
          setActiveTab('negociacao');
          setNegociacaoSubView('todos');
        },
      },
      {
        id: 'dev-tab-dna-nordico',
        title: 'DNA Nórdico-Suburbano: Genética, Sangue A+, Cultura & 8 Entidades',
        subtitle: 'Ciência real sobre ancestralidade, Escandinávia vs Nórdicos, Lagom, Hygge, Sisu, Tillit e aplicação prática no app',
        category: 'Identidade & Método',
        pathLabel: 'Negociação & Marca › DNA Nórdico',
        keywords: [
          'nordico',
          'escandinavo',
          'escandinavia',
          'lagom',
          'hygge',
          'jante',
          'janteloven',
          'friluftsliv',
          'sisu',
          'fika',
          'tillit',
          'genetica',
          'mc1r',
          'ruivo',
          'sangue',
          'a+',
          'viking',
          'dna',
          'entidades',
          'zona norte',
        ],
        badgeText: 'Dossiê',
        badgeTone: 'olive',
        priority: 8,
        onSelect: () => {
          setActiveTab('negociacao');
          setNegociacaoSubView('dna_nordico');
        },
      },
      {
        id: 'dev-tab-compras-cnpj',
        title: 'Guia de Compras CNPJ · Jacarezinho & Zona Norte RJ',
        subtitle: 'Juntos+, BEES, Compra Agora, Frubana, CADEG Benfica, Maria da Graça, CEASA e lista padrão de cotação PJ',
        category: 'Operação & Compras',
        pathLabel: 'Compras CNPJ',
        keywords: ['cnpj', 'compras', 'pj', 'atacado', 'jacarezinho', 'cadeg', 'ceasa', 'bees', 'juntos', 'frubana', 'assai', 'atacadao', 'fornecedores'],
        badgeText: 'Guia PJ',
        badgeTone: 'olive',
        priority: 7,
        onSelect: () => setActiveTab('compras_cnpj'),
      },
      {
        id: 'dev-tab-catalogo-cards',
        title: 'Cards, Fotos & Bebidas (Catálogo Visual Completo)',
        subtitle: 'Todas as 16 bebidas com fotos, nomes e valores (latas 350 ml, 2L, sucos, água, Guaravita/Guaraviton), pratos, Feijoada das Sextas e porções',
        category: 'Catálogo & Mídia',
        pathLabel: '14 · Cards, Fotos & Bebidas',
        keywords: [
          'bebidas', 'bebida', 'cards', 'fotos', 'valores', 'precos', 'nomes',
          'coca', 'guarana', 'suco', 'agua', 'guaravita', 'guaraviton',
          'feijoada', 'pratos', 'porcoes', 'cardapio', 'catalogo',
        ],
        badgeText: '16 Bebidas',
        badgeTone: 'olive',
        priority: 8,
        onSelect: () => setActiveTab('catalogo_cards'),
      },
      {
        id: 'dev-tool-voz-pix',
        title: 'Narradora de Pix por Voz (Ao Vivo)',
        subtitle: 'Monitorar chegadas de Pix e testar narração automática',
        category: 'Ferramenta Rápida',
        pathLabel: 'Menu Ferramentas',
        intentId: 'pix-voice-narrator',
        keywords: ['voz pix', 'narradora', 'webhook', 'pix', 'alerta'],
        priority: 5,
        onSelect: () => setShowPixNarratorModal(true),
      },
      {
        id: 'dev-tab-credenciais',
        title: 'Gerenciador de Credenciais Oficiais (Equipe)',
        subtitle:
          'Editar foto 3×4, cargo/título, placa, CNH, assinatura manual na tela e impressão limpa sincronizada com o ADM',
        category: 'Operação & Segurança',
        pathLabel: 'Credenciais Oficiais',
        keywords: [
          'credencial',
          'credenciais',
          'gerenciador',
          'julio',
          'alan',
          'allan',
          'walter',
          'proprietario',
          'adm',
          'placa',
          'cnh',
          'assinatura',
          'imprimir',
        ],
        badgeText: `${devCredentialsCount} crachás`,
        badgeTone: 'gold',
        priority: 7,
        onSelect: () => setActiveTab('credenciais'),
      },
      {
        id: 'dev-tab-simulador',
        title: 'Simulador Mobile (PreviewWindow iOS / Android) & CropperUI',
        subtitle:
          'Simular telas iOS e Android em tempo real com proporções 1:1, 4:3, 9:16 e compressão adaptativa Canvas',
        category: 'Interface & Performance',
        pathLabel: 'Simulador Mobile',
        keywords: [
          'simulador',
          'previewwindow',
          'cropper',
          'cropperui',
          'ios',
          'android',
          'mobile',
          'imagem',
          'redimensionamento',
          'compressao',
          '9:16',
          '4:3',
          '1:1',
        ],
        badgeText: 'iOS / Android',
        badgeTone: 'olive',
        priority: 7,
        onSelect: () => setActiveTab('simulador'),
      },
      {
        id: 'dev-tool-credential',
        title: 'Credencial Oficial do Desenvolvedor',
        subtitle:
          'Editar foto 3×4, documentos, placa do veículo, assinar na tela ou imprimir para caneta',
        category: 'Ferramenta Rápida',
        pathLabel: 'Menu Ferramentas',
        keywords: [
          'credencial',
          'crachá',
          'documento',
          'desenvolvedor',
          'dev',
          'placa',
          'assinatura',
          'foto',
        ],
        priority: 5,
        onSelect: () => setShowDevCredentialModal(true),
      },
    ];

    // Cofre Técnico J9 live entries
    vaultEntries.forEach((entry) => {
      entries.push({
        id: `dev-vault-${entry.id}`,
        title: entry.title,
        subtitle: entry.content.slice(0, 120),
        category: 'Cofre Técnico J9',
        pathLabel: entry.versionTag || entry.category,
        keywords: [entry.category, entry.versionTag || '', 'cofre', 'j9'],
        body: entry.content,
        badgeText: entry.pinned ? 'Fixado' : undefined,
        badgeTone: 'gold',
        priority: 3,
        onSelect: () => {
          setActiveTab('cofre');
          setVaultFilter(entry.title);
          setOpenVaultIds((prev) => ({ ...prev, [entry.id]: true }));
        },
      });
    });

    // Full Knowledge Base (Segurança & Vida / Primeiros Socorros + Gastronomia + Manuais + Central de Erros)
    entries.push(
      ...buildKnowledgeSearchEntries({
        onOpenSafety: (modId, term) => {
          setSafetyInitialModule(modId);
          setSafetyInitialSearchQuery(term);
          setShowSafetyManualModal(true);
        },
        onOpenAcademy: (modId, term) => {
          setAcademyInitialModule(modId);
          setAcademyInitialSearchQuery(term);
          setShowAcademyModal(true);
        },
        onOpenManual: (audience, term) => {
          setManualInitialAudience(audience);
          setManualInitialSearchQuery(term);
          setShowManualsModal(true);
        },
        onOpenErrorGuide: (term) => {
          setDevErrorLookupQuery(term);
          setActiveTab('saude');
          setSaudeSubView('erros');
        },
      })
    );

    return entries;
  }, [
    hasDevGlobalQuery,
    showDevSearchModal,
    runtimeConfig.maintenanceMode,
    vaultEntries,
    devCredentialsCount,
    onOpenManagement,
  ]);

  const getDevGroupForTab = (
    tabId: DevTabId
  ): 'sistema' | 'negocio' | 'cofre_base' | 'oficina_dev' => {
    if (
      tabId === 'saude' ||
      tabId === 'flags' ||
      tabId === 'dados' ||
      tabId === 'dominio'
    ) {
      return 'sistema';
    }
    if (
      tabId === 'negociacao' ||
      tabId === 'manual_dev' ||
      tabId === 'compras_cnpj'
    ) {
      return 'negocio';
    }
    if (
      tabId === 'cofre' ||
      tabId === 'credenciais' ||
      tabId === 'especificacoes'
    ) {
      return 'cofre_base';
    }
    return 'oficina_dev';
  };

  const getDevGroupTone = (tabId: DevTabId): ChromaticGroupTone => {
    const grp = getDevGroupForTab(tabId);
    if (grp === 'sistema') return 'terracotta';
    if (grp === 'negocio') return 'amber';
    if (grp === 'cofre_base') return 'olive';
    return 'plum';
  };

  const shouldShowDevSection = (tabId: DevTabId): boolean => {
    if (activeTab !== null) return activeTab === tabId;
    if (hasDevGlobalQuery) return true;
    return getDevGroupForTab(tabId) === activeDevGroup;
  };

  const devGroupOptions: ChromaticGroupOption<
    'sistema' | 'negocio' | 'cofre_base' | 'oficina_dev'
  >[] = useMemo(() => {
    const defs: Array<{
      id: 'sistema' | 'negocio' | 'cofre_base' | 'oficina_dev';
      label: string;
      tone: ChromaticGroupTone;
      icon: React.ReactNode;
    }> = [
      {
        id: 'sistema',
        label: 'Sistema & Ar',
        tone: 'terracotta',
        icon: <Activity className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'negocio',
        label: 'Negócio & Marca',
        tone: 'amber',
        icon: <Briefcase className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'cofre_base',
        label: 'Cofre & Base',
        tone: 'olive',
        icon: <Lock className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'oficina_dev',
        label: 'Oficina & Kits',
        tone: 'plum',
        icon: <Wrench className="w-4 h-4 shrink-0" />,
      },
    ];
    return defs.map((def) => {
      const groupTabs = tabs.filter((t) => getDevGroupForTab(t.id) === def.id);
      let alertCount = 0;
      for (const t of groupTabs) {
        if (t.badgeTone === 'alert') {
          alertCount += typeof t.badge === 'number' ? t.badge : 1;
        }
      }
      return {
        ...def,
        itemCount: groupTabs.length,
        alertCount: alertCount > 0 ? alertCount : undefined,
      };
    });
  }, [tabs]);

  const getDevSearchProps = (tabId: DevTabId) => {
    const match = devAccordionMatches.get(tabId);
    return {
      groupTone: getDevGroupTone(tabId),
      highlighted: hasDevGlobalQuery && Boolean(match),
      dimmed: hasDevGlobalQuery && !match,
      matchHint: match?.matchedLabel,
      isBookmarked: devBookmarkedTabs.includes(tabId),
      onToggleBookmark: () => toggleDevTabBookmark(tabId),
    };
  };

  useEffect(() => {
    frameScreenTop('auto');
  }, []);

  useEffect(() => {
    if (!activeTab) return;
    setActiveDevGroup(getDevGroupForTab(activeTab));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        frameElementAtTop(document.getElementById(`dev-section-${activeTab}`), {
          extraMargin: 8,
        });
      });
    });
  }, [activeTab]);

  const toggleDevAccordion = (tabId: DevTabId) => {
    setActiveTab((prev) => (prev === tabId ? null : tabId));
  };

  useEffect(() => {
    if (
      activeTab === null ||
      showAcademyModal ||
      showSafetyManualModal ||
      showManualsModal ||
      showPixNarratorModal ||
      showDevSearchModal ||
      showDevBiometricModal ||
      showDevCredentialModal
    ) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveTab(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    showAcademyModal,
    showSafetyManualModal,
    showManualsModal,
    showPixNarratorModal,
    showDevSearchModal,
    showDevBiometricModal,
    showDevCredentialModal,
  ]);

  useEffect(() => {
    if (!showDevBiometricModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !devBiometricBusy) {
        setShowDevBiometricModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDevBiometricModal, devBiometricBusy]);

  // Auto-open Developer Senha Digital modal when opened via ?digital=1 in standalone browser tab
  useEffect(() => {
    if (devInEmbeddedIframe || typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('digital') === '1') {
        setShowDevBiometricModal(true);
        url.searchParams.delete('digital');
        const nextSearch = url.searchParams.toString();
        const nextPath = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
        window.history.replaceState({}, '', nextPath);
      }
    } catch {
      // ignore invalid URL
    }
  }, [devInEmbeddedIframe]);

  useEffect(() => {
    if (!showDevBiometricModal) return;
    let cancelled = false;
    setDevBiometricLoading(true);
    setDevBiometricFeedback(null);
    setDevBiometricNeedsTab(false);
    setDevBiometricAlreadyRegistered(false);
    void inspectBiometricEnvironment().then((env) => {
      if (!cancelled) setDevBiometricEnv(env);
    });
    const loadPasskeys = async () => {
      const idToken = currentUser ? await currentUser.getIdToken().catch(() => null) : null;
      const targetUid = `dev-${selectedDevBiometricEmail.toLowerCase()}`;
      const res = await fetchBiometricStatus(idToken, targetUid, session.token);
      if (!cancelled) {
        setDevBiometricPasskeys(res.credentials);
        setDevBiometricLoading(false);
      }
    };
    void loadPasskeys();
    return () => {
      cancelled = true;
    };
  }, [showDevBiometricModal, selectedDevBiometricEmail, currentUser, session.token]);

  const handleRegisterDevBiometric = async (opts?: { allowReplace?: boolean }) => {
    setDevBiometricBusy(true);
    setDevBiometricFeedback(null);
    setDevBiometricNeedsTab(false);
    setDevBiometricAlreadyRegistered(false);
    try {
      const idToken = currentUser ? await currentUser.getIdToken().catch(() => null) : null;
      const cleanEmail = selectedDevBiometricEmail.toLowerCase();
      const targetUid = `dev-${cleanEmail}`;
      const result = await registerStaffBiometricPasskey({
        firebaseIdToken: idToken,
        developerToken: session.token,
        allowReplace: Boolean(opts?.allowReplace),
        targetUid,
        targetProfile: {
          name: DEVELOPER_NAME,
          email: cleanEmail,
          jobTitle: 'Arquiteto de Produtos e Serviços',
          role: 'admin',
          canOrders: true,
          canKitchen: true,
          canDelivery: true,
          canFinance: true,
          active: true,
        },
      });
      if (result.ok && result.credential) {
        setDevBiometricPasskeys((prev) => [
          result.credential!,
          ...prev.filter((c) => c.credentialId !== result.credential!.credentialId),
        ]);
        setDevBiometricFeedback({
          ok: true,
          text: `Senha Digital ativada para ${cleanEmail}. Agora você pode desbloquear o Painel Dev e o Portal de Gestão usando a biometria deste aparelho.`,
        });
      } else {
        setDevBiometricNeedsTab(Boolean(result.needsStandaloneTab));
        setDevBiometricAlreadyRegistered(Boolean(result.alreadyRegistered));
        setDevBiometricFeedback({
          ok: false,
          text: result.error || 'Não foi possível ativar a Senha Digital neste aparelho.',
        });
      }
    } finally {
      setDevBiometricBusy(false);
    }
  };

  const handleRemoveDevBiometric = async (credentialId: string) => {
    setDevBiometricBusy(true);
    setDevBiometricFeedback(null);
    try {
      const idToken = currentUser ? await currentUser.getIdToken().catch(() => null) : null;
      const result = await removeBiometricPasskey({
        credentialId,
        firebaseIdToken: idToken,
        developerToken: session.token,
      });
      if (result.ok) {
        setDevBiometricPasskeys((prev) =>
          prev.filter((item) => item.credentialId !== credentialId)
        );
        setDevBiometricFeedback({
          ok: true,
          text: 'Senha Digital removida deste aparelho.',
        });
      } else {
        setDevBiometricFeedback({
          ok: false,
          text: result.error || 'Não foi possível remover a Senha Digital.',
        });
      }
    } finally {
      setDevBiometricBusy(false);
    }
  };

  const handleCopyStandaloneDevBiometricUrl = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(standaloneDevBiometricUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = standaloneDevBiometricUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setDevBiometricLinkCopied(true);
      window.setTimeout(() => setDevBiometricLinkCopied(false), 3500);
    } catch {
      setDevBiometricFeedback({
        ok: false,
        text: `Copie este endereço e abra no Chrome/Safari: ${standaloneDevBiometricUrl}`,
      });
    }
  };

  // Global Ctrl+K / Cmd+K shortcut for Developer Smart Search
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        typeof event.key === 'string' &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        setShowDevSearchModal((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div
      data-portal-reading={portalReadingScale}
      className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#FBF7F0] text-[#2D1C15] p-3 sm:p-5 font-brand-sans"
    >
      <div className="max-w-7xl mx-auto space-y-3 sm:space-y-4 min-w-0">
        {/* Top Developer Header (Compact, Symmetrical, Low-Scroll — hidden in Foco Leitura) */}
        {!portalFocusMode && (
          <header
            data-portal-toolbar="true"
            className="w-full max-w-full min-w-0 overflow-hidden bg-[#2D1C15] text-[#FDF7ED] rounded-xl px-3 py-2 border border-[#F0B41E]/25 shadow-[0_6px_20px_rgba(45,28,21,0.14)] space-y-2"
          >
            {/* Slim Single-Row Developer Header: Brand + Primary Portal Navigation */}
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="bg-gradient-to-br from-[#262A30] to-[#121418] border border-[#E5E7EB]/20 rounded-lg px-2.5 py-1 shrink-0">
                  <J9TekBrandLogo
                    variant="metallic-dark"
                    layout="horizontal"
                    className="h-7 sm:h-8 w-auto"
                    ariaLabel={DEVELOPER_BRAND_FULL}
                  />
                </div>
                <div className="min-w-0 flex items-center gap-1.5">
                  <h1 className="sr-only">{DEVELOPER_BRAND_FULL}</h1>
                  <span className="px-1.5 py-0.5 rounded-[4px] bg-[#1B3448] border border-[#7EB8E2]/40 text-[#9CC9E8] font-extrabold text-[10px] uppercase tracking-wider shrink-0">
                    DEV
                  </span>
                  <span className="font-brand-sans text-[11px] font-semibold text-[#F5EDE3]/70 truncate">
                    v{runtimeConfig.appVersion}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  title={
                    isCloudDeveloperVerified && currentUser?.email
                      ? currentUser.email
                      : 'Sessão por Senha'
                  }
                  className="hidden md:inline-flex items-center gap-1 px-2 text-[11px] text-[#F5EDE3]/80"
                >
                  {isCloudDeveloperVerified && currentUser?.email ? (
                    <>
                      <UserIcon className="w-3.5 h-3.5 text-[#A7D17E] shrink-0" aria-hidden="true" />
                      <span className="max-w-[140px] truncate">{currentUser.email}</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5 text-[#9CC9E8] shrink-0" />
                      <span>Senha</span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={onOpenManagement}
                  title="Abrir Painel de Gestão ADM"
                  className="min-h-[38px] px-2.5 rounded-[5px] bg-[#264359]/75 hover:bg-[#2F536E] border border-[#7EB8E2]/30 text-[#A4D0EE] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Gestão</span>
                </button>
                {onEnterStorefrontEdit && (
                  <button
                    type="button"
                    onClick={onEnterStorefrontEdit}
                    title="Ativar Modo Edição na Vitrine (DEV — itens e todos os textos)"
                    className="min-h-[38px] px-2.5 rounded-[5px] bg-[#2D1C15] hover:bg-[#3B261D] border border-[#F0B41E]/55 text-[#F0B41E] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Editar Vitrine</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onBackToStore}
                  title="Abrir Cardápio"
                  className="min-h-[38px] px-2.5 rounded-[5px] bg-[#3E482A]/85 hover:bg-[#495532] border border-[#8FB06E]/30 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#DCE8CE] shrink-0" />
                  <span className="hidden sm:inline">Cardápio</span>
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Live Incoming Pix Arrival Banner */}
        {pixNarrator.latestToast && (
          <div
            role="status"
            className="bg-[#EEF3EB] border border-[#3E482A]/35 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_4px_14px_rgba(45,28,21,0.08)]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BellRing className="w-5 h-5 text-[#3E482A] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#2D1C15]">
                  Pix Recebido · {formatBRL(pixNarrator.latestToast.amount)} ·{' '}
                  {pixNarrator.latestToast.payerName || 'Pagador não informado'}
                </p>
                <p className="text-xs text-[#4F362B] truncate">
                  Conta: {pixNarrator.latestToast.accountHolder}
                  {pixNarrator.latestToast.institution
                    ? ` · Instituição: ${pixNarrator.latestToast.institution}`
                    : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  pixNarrator.latestToast &&
                  pixNarrator.speakAnnouncement(pixNarrator.latestToast, false)
                }
                className="min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4 text-[#F0B41E]" />
                <span>Repetir</span>
              </button>
              <button
                type="button"
                onClick={pixNarrator.dismissToast}
                aria-label="Fechar aviso de Pix"
                className="min-h-[40px] px-2 bg-transparent text-xs font-bold text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1 transition-colors"
              >
                <X className="w-4 h-4" />
                <span>Fechar</span>
              </button>
            </div>
          </div>
        )}

        {/* Cloud Authorization Banner if unlocked via password only */}
        {!isCloudDeveloperVerified && (
          <div className="bg-[#FFFFFF] border border-[#F0B41E]/45 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-[#4F362B]">
                <p className="font-bold text-[#2D1C15]">
                  Sessão local/servidor ativa por senha
                </p>
                <p className="mt-0.5 leading-relaxed">
                  As ferramentas de diagnóstico e áudios estão liberadas. Para gravar no Cofre Técnico J9 ou alterar flags globais no Firestore, conecte uma das contas Google autorizadas.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleLinkAuthorizedGoogle()}
              className="px-4 min-h-[44px] rounded-[3px] bg-[#2D1C15] text-[#F0B41E] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 transition-all"
            >
              <LogIn className="w-4 h-4" />
              <span>Conectar Conta J9</span>
            </button>
          </div>
        )}

        {/* Feedback Toast */}
        {feedback && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center justify-between gap-2 border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Fechar aviso"
              className="min-h-[36px] px-2 bg-transparent text-xs font-bold uppercase inline-flex items-center gap-1 hover:opacity-75 transition-opacity"
            >
              <X className="w-4 h-4" />
              <span>Fechar</span>
            </button>
          </div>
        )}

        {/* Always-Visible Sticky Search + Vertical Three-Dots (`⋮`) Accessibility Bar */}
        <PortalGlobalSearchBar
          sticky
          isSectionOpen={activeTab !== null}
          query={devGlobalQuery}
          onChangeQuery={setDevGlobalQuery}
          matches={devAccordionMatches}
          deepEntries={devDeepSearchEntries}
          onOpenTopMatch={(matchedId) => {
            if (matchedId === 'seguranca') {
              setSafetyInitialModule('socorros');
              setSafetyInitialSearchQuery('');
              setShowSafetyManualModal(true);
            } else if (matchedId === 'gastronomia') {
              setAcademyInitialModule('higienizacao');
              setAcademyInitialSearchQuery('');
              setShowAcademyModal(true);
            } else if (matchedId === 'manuais') {
              setManualInitialAudience('administrador');
              setManualInitialSearchQuery('');
              setShowManualsModal(true);
            } else if (matchedId === 'erros') {
              setActiveTab('saude');
              setSaudeSubView('erros');
            } else if (matchedId === 'voz_pix') {
              setShowPixNarratorModal(true);
            } else {
              toggleDevAccordion(matchedId as DevTabId);
            }
            setDevGlobalQuery('');
          }}
          onOpenDeepSearch={() => setShowDevSearchModal(true)}
          placeholder="Buscar tudo no painel DEV (ex: primeiros socorros, erros, voz, cofre, flags)..."
          variant="developer"
          rightSlot={
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCashierModalTool('calculadora')}
                title="Calculadora de Caixa (Pix, Dinheiro, Troco, Cartão e Voucher)"
                aria-label="Abrir Calculadora de Caixa"
                className="w-9 h-9 rounded-[5px] border border-[#2D1C15]/12 bg-[#FAF6EA]/85 hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
              >
                <Calculator className="w-[17px] h-[17px] text-[#3E482A]" />
              </button>
              <button
                type="button"
                onClick={() => setCashierModalTool('notas')}
                title="Bloco de Notas Rápido"
                aria-label="Abrir Bloco de Notas"
                className="w-9 h-9 rounded-[5px] border border-[#2D1C15]/12 bg-[#FAF6EA]/85 hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
              >
                <NotebookPen className="w-[17px] h-[17px] text-[#3E482A]" />
              </button>
              <VisualAccessibilityMenu
              readingScale={portalReadingScale}
              onChangeScale={(nextScale) => {
                setPortalReadingScale(nextScale);
                savePortalReadingScale(nextScale);
              }}
              portalTheme={portalTheme}
              onChangePortalTheme={setPortalTheme}
              focusMode={portalFocusMode}
              onToggleFocusMode={() => setPortalFocusMode((prev) => !prev)}
              layoutMode={portalLayoutMode}
              onChangeLayoutMode={setPortalLayoutMode}
              variant="developer"
              menuTitle="Ferramentas Dev & Acessibilidade"
              triggerAriaLabel="Menu de ferramentas, conta e acessibilidade do painel do desenvolvedor"
              showTriggerLabel={false}
              extraContent={(closeMenu) => (
                <div className="space-y-3">
                  {/* Ferramentas & Conhecimento */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]/80">
                      Ferramentas & Guias
                    </p>
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setShowDevSearchModal(true);
                          closeMenu();
                        }}
                        className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                      >
                        <Search className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Busca Avançada (Ctrl+K)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowPixNarratorModal(true);
                          closeMenu();
                        }}
                        className={`w-full min-h-[42px] px-2.5 rounded-md text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                          pixNarrator.prefs.enabled
                            ? 'bg-[#2D1C15] text-[#F0B41E]'
                            : 'bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <BellRing className={`w-4 h-4 shrink-0 ${pixNarrator.prefs.enabled ? 'text-[#F0B41E]' : 'text-[#3E482A]'}`} />
                          <span className="truncate">Voz Pix ao Vivo</span>
                        </span>
                        <span className="text-[10px] font-bold uppercase shrink-0">
                          {pixNarrator.prefs.enabled ? 'On' : 'Off'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAcademyInitialModule('higienizacao');
                          setAcademyInitialSearchQuery('');
                          setShowAcademyModal(true);
                          closeMenu();
                        }}
                        className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                      >
                        <GraduationCap className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Gastronomia & POP</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAcademyInitialModule('financeiro');
                          setAcademyInitialSearchQuery('');
                          setShowAcademyModal(true);
                          closeMenu();
                        }}
                        className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                      >
                        <Wallet className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Sabedoria Financeira</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowManualsModal(true);
                          closeMenu();
                        }}
                        className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                      >
                        <BookOpen className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Manuais de Operação</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSafetyInitialModule('socorros');
                          setSafetyInitialSearchQuery('');
                          setShowSafetyManualModal(true);
                          closeMenu();
                        }}
                        className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Segurança & Vida</span>
                      </button>
                    </div>
                  </div>

                  {/* Conta & Acesso Dev */}
                  <div className="space-y-1 pt-2 border-t border-[#2D1C15]/10">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]/80">
                      Conta & Acesso Dev
                    </p>
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setShowDevCredentialModal(true);
                          closeMenu();
                        }}
                        className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                      >
                        <BadgeCheck className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Credencial Oficial Dev</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowDevBiometricModal(true);
                          closeMenu();
                        }}
                        className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                      >
                        <Fingerprint className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Senha Digital (Biometria)</span>
                      </button>

                      {onEnterStorefrontEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            closeMenu();
                            onEnterStorefrontEdit();
                          }}
                          className="w-full min-h-[42px] px-2.5 rounded-md bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E] text-xs font-bold flex items-center justify-between gap-2 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2 truncate">
                            <Pencil className="w-4 h-4 shrink-0" />
                            <span className="truncate">Editar pela Vitrine</span>
                          </span>
                          <span className="text-[10px] font-bold uppercase shrink-0 text-[#FAF6EA]/80">
                            DEV
                          </span>
                        </button>
                      )}

                      {onOpenHome && (
                        <button
                          type="button"
                          onClick={() => {
                            closeMenu();
                            onOpenHome();
                          }}
                          className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                        >
                          <Home className="w-4 h-4 text-[#3E482A] shrink-0" />
                          <span className="truncate">Voltar ao Início</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          closeMenu();
                          onLogoutDeveloper();
                        }}
                        className="w-full min-h-[42px] px-2.5 rounded-md bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-2 transition-colors"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span className="truncate">Encerrar Sessão Dev</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            />
            </div>
          }
        />

        {/* Quick-Jump Strip for Pinned DEV Modules */}
        {activeTab === null && devBookmarkedTabs.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 pb-0.5 text-xs">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              <Bookmark className="w-3 h-3 text-[#B57B0E]" fill="currentColor" />
              <span>Fixados:</span>
            </span>
            {devBookmarkedTabs.map((bmId) => {
              const targetTab = tabs.find((t) => t.id === bmId);
              if (!targetTab) return null;
              return (
                <button
                  key={`dev-bm-${targetTab.id}`}
                  type="button"
                  onClick={() => toggleDevAccordion(targetTab.id)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#2D1C15] hover:text-[#3E482A] underline-offset-4 hover:underline transition-colors"
                >
                  <span>{targetTab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Chromatic 4-Group Navigation Bar (Sistema & Ar open by default) */}
        {activeTab === null && (
          <PortalChromaticGroupBar
            groups={devGroupOptions}
            activeGroupId={activeDevGroup}
            onSelectGroup={setActiveDevGroup}
            ariaLabel="Grupos do painel desenvolvedor"
          />
        )}

        {/* Symmetric Panoramic Grid */}
        <div
          aria-label="Seções do painel do desenvolvedor"
          className={
            activeTab !== null
              ? 'grid grid-cols-1 gap-2 min-w-0'
              : portalLayoutMode === 'list'
                ? 'grid grid-cols-1 gap-1.5 min-w-0'
                : !hasDevGlobalQuery &&
                    (activeDevGroup === 'sistema' || activeDevGroup === 'oficina_dev')
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 min-w-0'
                  : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 min-w-0'
          }
        >
        {/* SECTION 05: DOMINIO, LINKS & GUIA REGISTRO.BR */}
        {shouldShowDevSection('dominio') && (
          <div className="min-w-0 order-[5]">
            <PortalAccordionSection
              id="dev-section-dominio"
              indexLabel="05"
              title={tabs[8].label}
              summary={tabs[8].summary}
              icon={tabs[8].icon}
              isOpen={activeTab === 'dominio'}
              onToggle={() => toggleDevAccordion('dominio')}
              variant="developer"
              layoutMode={portalLayoutMode}
              {...getDevSearchProps('dominio')}
            >
              <div className="space-y-4">
                {/* 1. Link Oficial Editável + Compartilhável Atual */}
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1.5">
                        <Link2 className="w-4 h-4 shrink-0" />
                        <span>Link Oficial Ativo do App (com {BRAND_ROUTE_SLUG})</span>
                      </p>
                      <p className="text-xs text-[#6B4D3E] leading-relaxed">
                        Este link é usado em <strong>Compartilhar (WhatsApp e outras plataformas)</strong>, no <strong>Painel ADM</strong> e nos atalhos abaixo.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 shrink-0 w-full sm:w-auto sm:min-w-[260px]">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(
                            'dev-share-main',
                            activeOfficialShareUrl,
                            'Link oficial do app'
                          )
                        }
                        className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        {copiedId === 'dev-share-main' ? (
                          <>
                            <Check className="w-4 h-4 shrink-0" />
                            <span className="truncate">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4 shrink-0" />
                            <span className="truncate">Copiar Link</span>
                          </>
                        )}
                      </button>
                      <a
                        href={activeOfficialShareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/18 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Abrir</span>
                      </a>
                    </div>
                  </div>

                  <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-lg px-3.5 py-2.5">
                    <p className="text-xs font-mono font-semibold text-[#2D1C15] break-all">
                      {activeOfficialShareUrl}
                    </p>
                  </div>

                  {/* Editor do Link Oficial do App */}
                  <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="dev-official-app-url"
                        className="text-xs font-bold uppercase tracking-wider text-[#2D1C15]"
                      >
                        Editar Link Oficial do App (obrigatório conter &ldquo;{BRAND_ROUTE_SLUG}&rdquo;)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setOfficialLinkDraft(autoFallbackShareUrl);
                            setOfficialLinkFeedback(null);
                          }}
                          className="min-h-[32px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/18 hover:bg-[#EFE7DC] text-[#2D1C15] text-[10px] font-bold uppercase tracking-wider"
                        >
                          Link Gratuito Atual
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOfficialLinkDraft(`https://${OFFICIAL_CUSTOM_DOMAIN}`);
                            setOfficialLinkFeedback(null);
                          }}
                          className="min-h-[32px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#3E482A]/35 hover:bg-[#3E482A]/10 text-[#3E482A] text-[10px] font-bold uppercase tracking-wider"
                        >
                          {OFFICIAL_CUSTOM_DOMAIN}
                        </button>
                        {storeSettings.publicAppUrl && (
                          <button
                            type="button"
                            disabled={savingOfficialLink}
                            onClick={() => void handleSaveOfficialAppLink('')}
                            className="min-h-[32px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#6B4D3E] text-[10px] font-bold uppercase tracking-wider"
                          >
                            Restaurar Automático
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <input
                        id="dev-official-app-url"
                        type="url"
                        value={officialLinkDraft}
                        onChange={(e) => {
                          setOfficialLinkDraft(e.target.value);
                          setOfficialLinkFeedback(null);
                        }}
                        placeholder={`https://${OFFICIAL_CUSTOM_DOMAIN}`}
                        className="flex-1 min-w-[220px] min-h-[44px] px-3.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/20 text-xs sm:text-sm font-mono text-[#2D1C15]"
                      />
                      {!officialLinkValidation.valid && officialLinkDraft.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setOfficialLinkDraft(
                              ensureFarofaInAppLink(officialLinkDraft)
                            );
                            setOfficialLinkFeedback(null);
                          }}
                          className="min-h-[44px] px-3.5 rounded-[3px] bg-[#F0B41E] text-[#2D1C15] text-xs font-bold uppercase tracking-wider hover:brightness-105"
                        >
                          Incluir /{BRAND_ROUTE_SLUG}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={savingOfficialLink || !officialLinkValidation.valid}
                        onClick={() => void handleSaveOfficialAppLink()}
                        className="min-h-[44px] px-4 rounded-[3px] bg-[#3E482A] hover:brightness-110 disabled:opacity-45 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                      >
                        <Save className="w-4 h-4 shrink-0" />
                        <span>
                          {savingOfficialLink ? 'Salvando...' : 'Salvar Link Oficial'}
                        </span>
                      </button>
                    </div>

                    {!officialLinkValidation.valid && officialLinkDraft.trim() && (
                      <p className="text-xs font-bold text-red-700">
                        {officialLinkValidation.error}
                      </p>
                    )}
                    {officialLinkFeedback && (
                      <p
                        className={`text-xs font-bold ${
                          officialLinkFeedback.type === 'ok'
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        }`}
                      >
                        {officialLinkFeedback.text}
                      </p>
                    )}
                  </div>

                  {isAiStudioDevHost() && !storeSettings.publicAppUrl && (
                    <p className="text-xs text-[#6B4D3E] leading-relaxed">
                      <strong className="text-[#2D1C15]">Domínio oficial ativo:</strong> você está no ambiente de edição (<span className="font-mono">ais-dev-</span>), mas todos os botões de compartilhamento, QR Code e redes sociais apontam automaticamente para a URL oficial de produção (<span className="font-mono">{OFFICIAL_PRODUCTION_URL}</span>).
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                    <div className="bg-[#EEF3EB] border border-[#3E482A]/20 rounded-xl p-3 space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A]">
                        1. Área do Cliente (Livre)
                      </p>
                      <p className="text-xs text-[#2D1C15] leading-relaxed">
                        <strong>Sem necessidade de login:</strong> qualquer pessoa com acesso ao link navega no cardápio, monta marmita, calcula taxa, gera Pix e fecha pedido completo.
                      </p>
                    </div>
                    <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#2D1C15]">
                        2. Portal da Equipe (Login)
                      </p>
                      <p className="text-xs text-[#4F362B] leading-relaxed">
                        Acesso em <span className="font-mono font-semibold">/farofasuburbana/portal</span> exige conta Google autorizada (Dono/Admin ou funcionário convidado conforme cargo).
                      </p>
                    </div>
                    <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#2D1C15]">
                        3. Visibilidade Pré-Publicação
                      </p>
                      <p className="text-xs text-[#4F362B] leading-relaxed">
                        Antes de publicar oficialmente, o link <span className="font-mono">ais-pre-</span> segue a permissão de compartilhamento do Google AI Studio. Se o celular exibir <strong>&ldquo;Cookie check / Action required&rdquo;</strong>, abra fora do navegador interno (use Chrome/Safari) ou toque em <em>Authenticate in new window</em>. Ao publicar no domínio próprio, essa verificação some definitivamente.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. Rotas Diretas da Loja */}
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1.5">
                      <Link2 className="w-4 h-4 shrink-0" />
                      <span>Rotas Diretas Ativas (/farofasuburbana/...)</span>
                    </p>
                    <p className="text-xs text-[#6B4D3E] mt-0.5">
                      Todas as barras já funcionam no link gratuito e migram automaticamente quando conectar o domínio próprio.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {[
                      ...DIRECT_STORE_ROUTES,
                      {
                        id: 'dev',
                        label: 'Painel Desenvolvedor',
                        description: 'Acesso técnico exclusivo para contas autorizadas J9.',
                        screen: 'desenvolvedor' as const,
                      },
                    ].map((route) => {
                      const fullUrl = buildShareableStoreUrl(
                        route.screen,
                        storeSettings.publicAppUrl
                      );
                      const shortPath = buildDisplayPathForScreen(
                        route.screen,
                        storeSettings.publicAppUrl
                      );
                      const copyKey = `dev-route-${route.id}`;
                      return (
                        <div
                          key={route.id}
                          className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-xl p-3 flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#2D1C15]">{route.label}</p>
                            <p className="text-[11px] font-mono font-semibold text-[#3E482A] truncate">
                              {shortPath}
                            </p>
                            <p className="text-[11px] text-[#6B4D3E] leading-snug mt-0.5">
                              {route.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyText(copyKey, fullUrl, `Rota ${route.label}`)
                            }
                            className="min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 transition-colors"
                          >
                            {copiedId === copyKey ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Guia Completo de Registro do Domínio Oficial (Registro.br) */}
                <div className="bg-[#FAF6EA] border border-[#3E482A]/30 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1.5">
                        <Globe className="w-4 h-4 shrink-0" />
                        <span>Guia Oficial: Registrar {OFFICIAL_CUSTOM_DOMAIN}</span>
                      </p>
                      <p className="text-xs text-[#6B4D3E] leading-relaxed">
                        Registro direto no órgão oficial brasileiro (NIC.br / Registro.br), sem intermediários nem taxas extras.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0 w-full sm:w-auto sm:min-w-[360px]">
                      <a
                        href={REGISTRO_BR_DOMAIN_CHECK_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4 shrink-0" />
                        <span className="truncate">Registrar {OFFICIAL_CUSTOM_DOMAIN}</span>
                      </a>
                      <a
                        href={REGISTRO_BR_HOME_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] px-3.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/20 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span className="truncate">Site Registro.br</span>
                      </a>
                    </div>
                  </div>

                  <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs text-[#2D1C15]">
                    <li className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3 leading-relaxed">
                      <strong className="text-[#3E482A] block mb-0.5">1. Consultar &amp; Registrar</strong>
                      Clique em <strong>Registrar {OFFICIAL_CUSTOM_DOMAIN}</strong> acima — a tela já abre consultando o endereço exato.
                    </li>
                    <li className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3 leading-relaxed">
                      <strong className="text-[#3E482A] block mb-0.5">2. Conta CPF ou CNPJ</strong>
                      Cadastre seus dados reais (MEI ou Pessoa Física) e confirme o e-mail de titularidade.
                    </li>
                    <li className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3 leading-relaxed">
                      <strong className="text-[#3E482A] block mb-0.5">3. Anuidade (~R$ 40/ano)</strong>
                      Pague 1 ou 2 anos via Pix (liberação em minutos) ou boleto. O domínio passa a ser 100% seu.
                    </li>
                    <li className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3 leading-relaxed">
                      <strong className="text-[#3E482A] block mb-0.5">4. Conectar DNS na Publicação</strong>
                      Ao apontar o domínio para a hospedagem (Cloud Run / Vercel / Firebase), todas as barras (<span className="font-mono">/cardapio</span>, <span className="font-mono">/pedidos</span>, <span className="font-mono">/portal</span>) passam a rodar limpas sem precisar alterar código.
                    </li>
                  </ol>
                </div>

                {/* 4. Guia Direto para Leigos: Publicação, Virar App (PWA), Logo no Ícone & Custos */}
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A] inline-flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 shrink-0" />
                        <span>Guia Descomplicado: Publicar, Virar App, Logo e Custos</span>
                      </p>
                      <p className="text-xs text-[#6B4D3E] leading-relaxed">
                        Resumo direto, sem jargões técnicos, para saber exatamente o que muda ao publicar e o que já está pronto hoje.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-lg px-3 py-2 shrink-0">
                      <img
                        src="/pwa-192x192.png?v=oficial4"
                        alt="Ícone oficial do app Farofa Suburbana"
                        className="w-10 h-10 rounded-lg border border-[#2D1C15]/15 bg-[#FAF6EA] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#2D1C15] leading-tight">
                          Ícone Oficial Ativo
                        </p>
                        <p className="text-[10px] text-[#3E482A] font-semibold">
                          Android · iPhone · Computador
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    <div className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-lg p-3.5 space-y-1.5">
                      <p className="font-bold text-[#3E482A] uppercase tracking-wider text-[11px]">
                        1. Quando publicar, o domínio muda?
                      </p>
                      <p className="text-[#2D1C15] leading-relaxed">
                        <strong>Sim, para melhor.</strong> Hoje você usa um link temporário de testes (<span className="font-mono">ais-pre-...</span>). Ao publicar no Google Cloud Run, o app ganha um link público definitivo (<span className="font-mono">*.run.app</span>) que abre direto sem tela de bloqueio ou cookie. E quando você conectar <span className="font-mono font-semibold">{OFFICIAL_CUSTOM_DOMAIN}</span> no DNS, o endereço vira oficialmente o nome da marca.
                      </p>
                    </div>

                    <div className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-lg p-3.5 space-y-1.5">
                      <p className="font-bold text-[#3E482A] uppercase tracking-wider text-[11px]">
                        2. Como transformar em App? (Já está pronto!)
                      </p>
                      <p className="text-[#2D1C15] leading-relaxed">
                        O sistema já é um <strong>App Instalável (PWA)</strong>. O cliente não precisa baixar nada pesado da Play Store: basta tocar no botão <strong>&ldquo;Instalar App na Tela Inicial&rdquo;</strong> no rodapé da loja (no Android Chrome aparece a janelinha de instalar; no iPhone Safari é só tocar em <em>Compartilhar → Adicionar à Tela de Início</em>). Ele abre em tela cheia igual app de loja e funciona mesmo em sinal fraco.
                      </p>
                    </div>

                    <div className="bg-[#FBF7F0] border border-[#2D1C15]/12 rounded-lg p-3.5 space-y-1.5">
                      <p className="font-bold text-[#3E482A] uppercase tracking-wider text-[11px]">
                        3. Como o ícone vira a nossa Logo?
                      </p>
                      <p className="text-[#2D1C15] leading-relaxed">
                        <strong>Já foi configurado automaticamente.</strong> O selo oficial da Farofa Suburbana (ao lado) já está cadastrado nos tamanhos certos para Android (com margem de segurança para não cortar em círculo/quadrado), iPhone/iPad e computador. Assim que alguém instala, a logo aparece direto na tela do celular.
                      </p>
                    </div>

                    <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg p-3.5 space-y-1.5">
                      <p className="font-bold text-[#3E482A] uppercase tracking-wider text-[11px]">
                        4. Tem que pagar? (Mapa real de custos)
                      </p>
                      <ul className="space-y-1 text-[#2D1C15] leading-relaxed">
                        <li>
                          • <strong>App instalável (PWA) + Ícone com Logo:</strong> <strong>R$ 0</strong> (grátis).
                        </li>
                        <li>
                          • <strong>Hospedagem inicial + Banco Firebase:</strong> cota gratuita generosa do Google para começar e validar vendas reais (<strong>R$ 0</strong> no plano inicial).
                        </li>
                        <li>
                          • <strong>Domínio próprio (.com.br) — opcional:</strong> cerca de <strong>R$ 40 por ano</strong> direto no Registro.br.
                        </li>
                        <li>
                          • <strong>Play Store / App Store — opcional e desnecessário agora:</strong> Google cobra US$ 25 (taxa única) e Apple US$ 99/ano. O PWA resolve 100% do dia a dia sem custo de loja.
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 12: NEGOCIACAO, POSTURA & MARCA PESSOAL */}
        {shouldShowDevSection('negociacao') && (
          <div className="min-w-0 order-[12]">
            <PortalAccordionSection
              id="dev-section-negociacao"
              indexLabel="12"
              title={tabs[9].label}
              summary={tabs[9].summary}
              icon={tabs[9].icon}
              isOpen={activeTab === 'negociacao'}
              onToggle={() => toggleDevAccordion('negociacao')}
              variant="developer"
              layoutMode={portalLayoutMode}
              {...getDevSearchProps('negociacao')}
            >
              <div className="space-y-4">
                <SubsectionJumpBar
                  variant="developer"
                  title="Identidade, Marketing J9, DNA & Negociação"
                  activeId={negociacaoSubView}
                  allowCollapseActive
                  onSelect={(id) =>
                    setNegociacaoSubView(
                      id as
                        | 'marketing_j9'
                        | 'dna_nordico'
                        | 'posicionamento'
                        | 'roteiro'
                        | 'todos'
                        | ''
                    )
                  }
                  items={[
                    { id: 'marketing_j9', label: 'Marketing J9, Cartão & Ideias' },
                    { id: 'dna_nordico', label: 'DNA Nórdico-Suburbano' },
                    { id: 'posicionamento', label: 'Posicionamento & Marca' },
                    { id: 'roteiro', label: 'Roteiro & Q&A' },
                    { id: 'todos', label: 'Ver Tudo' },
                  ]}
                />

                {(negociacaoSubView === 'todos' || negociacaoSubView === 'marketing_j9') && (
                  <DevJ9StudioMarketingHub onOpenStudioShowcase={onOpenStudioShowcase} />
                )}

                {(negociacaoSubView === 'todos' || negociacaoSubView === 'dna_nordico') && (
                  <DevNordicSuburbanDnaPanel />
                )}

                {(negociacaoSubView === 'todos' || negociacaoSubView === 'posicionamento') && (
                  <>
                {/* Offline Download Strip — Read outside the app */}
                <div className="bg-[#FAF8F4] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A]">
                      Baixar para Leitura Offline
                    </p>
                    <p className="text-xs text-[#6B4D3E] leading-relaxed">
                      Salve todo este guia de postura, marca pessoal e negociação para ler com calma no celular ou PC sem manter o app aberto.
                    </p>
                  </div>
                  <div className="grid grid-cols-3 sm:flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        downloadScandinavianOfflineHtml({
                          fileName: 'guia_negociacao_sabedoria_j9_farofa',
                          title: 'Negociação com o Dono, Postura & Marca Pessoal',
                          subtitle:
                            'Posicionamento verdadeiro, roteiro de abordagem serena, modelos éticos de acordo e respostas prontas.',
                          markdown: formatFounderNegotiationGuideMarkdown(),
                          footerNote: 'Guia de sabedoria & negociação · Leitura offline',
                        })
                      }
                      className="min-h-[40px] px-3 rounded-[6px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Leitura (.html)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadScandinavianWordDoc({
                          fileName: 'guia_negociacao_sabedoria_j9_farofa',
                          title: 'Negociação com o Dono, Postura & Marca Pessoal',
                          subtitle:
                            'Posicionamento verdadeiro, roteiro de abordagem serena, modelos éticos de acordo e respostas prontas.',
                          markdown: formatFounderNegotiationGuideMarkdown(),
                          footerNote: 'Guia de sabedoria & negociação · Leitura offline',
                        })
                      }
                      className="min-h-[40px] px-3 rounded-[6px] bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                    >
                      <FileDown className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Word (.doc)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        printScandinavianPdf({
                          title: 'Negociação com o Dono, Postura & Marca Pessoal',
                          subtitle:
                            'Posicionamento verdadeiro, roteiro de abordagem serena, modelos éticos de acordo e respostas prontas.',
                          markdown: formatFounderNegotiationGuideMarkdown(),
                          footerNote: 'Guia de sabedoria & negociação · Leitura offline',
                        })
                      }
                      className="min-h-[40px] px-3 rounded-[6px] bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>PDF A4</span>
                    </button>
                  </div>
                </div>

                {/* Personal Branding Titles */}
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A]">
                      Seu Posicionamento Profissional Verdadeiro (Melhor que &ldquo;Desenvolvedor&rdquo;)
                    </p>
                    <p className="text-xs text-[#6B4D3E] mt-0.5 leading-relaxed">
                      Você é o criador da visão, das regras operacionais, da arquitetura e da experiência real — não precisa se rotular como programador tradicional.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {FOUNDER_PERSONAL_BRAND_TITLES.map((item) => (
                      <div
                        key={item.title}
                        className="rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/12 p-3 space-y-1.5"
                      >
                        <p className="text-sm font-extrabold text-[#2D1C15]">{item.title}</p>
                        <p className="text-[11px] font-bold text-[#3E482A]">{item.subtitle}</p>
                        <p className="text-xs text-[#4F362B] leading-relaxed">{item.whenToUse}</p>
                        <p className="text-[11px] font-semibold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/20 rounded px-2 py-1">
                          Apresentação: {item.pitchOneLiner}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                  </>
                )}

                {(negociacaoSubView === 'todos' || negociacaoSubView === 'roteiro') && (
                  <>
                {/* Strategic Playbook Sections */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {FOUNDER_NEGOTIATION_SECTIONS.map((sec) => (
                    <div
                      key={sec.id}
                      className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-2.5"
                    >
                      <div>
                        <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#3E482A]">
                          Parte {sec.number}
                        </p>
                        <h3 className="text-sm font-extrabold text-[#2D1C15]">{sec.title}</h3>
                        <p className="text-xs text-[#6B4D3E]">{sec.subtitle}</p>
                      </div>
                      <div className="space-y-2">
                        {sec.items.map((entry) => (
                          <div
                            key={entry.id}
                            className="rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/10 p-2.5 space-y-1"
                          >
                            <p className="text-xs font-extrabold text-[#2D1C15]">{entry.heading}</p>
                            <p className="text-xs text-[#4F362B] leading-relaxed">{entry.body}</p>
                            {entry.highlight && (
                              <p className="text-[11px] font-semibold text-[#3E482A] bg-[#EEF3EB] border-l-2 border-[#3E482A] pl-2 py-1">
                                {entry.highlight}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Owner Negotiation Q&A */}
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#3E482A]">
                    Perguntas Reais que o Dono Pode Fazer — e Respostas Serenas &amp; Firmes
                  </p>
                  <div className="space-y-2">
                    {OWNER_NEGOTIATION_QA.map((qa, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-[#FBF7F0] border border-[#2D1C15]/10 p-3 space-y-1"
                      >
                        <p className="text-xs font-extrabold text-[#2D1C15]">{qa.question}</p>
                        <p className="text-xs text-[#4F362B] leading-relaxed">{qa.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
                  </>
                )}
              </div>
            </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 01: SAUDE & SERVIDOR */}
        {shouldShowDevSection('saude') && (
          <div className="min-w-0 order-[1]">
          <PortalAccordionSection
            id="dev-section-saude"
            indexLabel="01"
            title={tabs[0].label}
            summary={tabs[0].summary}
            icon={tabs[0].icon}
            badge={tabs[0].badge}
            badgeTone={tabs[0].badgeTone}
            isOpen={activeTab === 'saude'}
            onToggle={() => toggleDevAccordion('saude')}
            variant="developer"
            layoutMode={portalLayoutMode}
            {...getDevSearchProps('saude')}
          >
          <div className="space-y-4">
            <SubsectionJumpBar
              variant="developer"
              title="Saúde & Servidor"
              activeId={saudeSubView}
              allowCollapseActive
              onSelect={(id) =>
                setSaudeSubView(
                  id as
                    | 'checkup'
                    | 'erros'
                    | 'codigos'
                    | 'servidor'
                    | 'integracoes'
                    | 'todos'
                    | ''
                )
              }
              items={[
                { id: 'checkup', label: 'Check-up 8 Pontos' },
                { id: 'erros', label: 'Central de Erros (1 Clique)' },
                { id: 'codigos', label: 'Guia de Códigos (.env)' },
                { id: 'servidor', label: 'Servidor & Memória' },
                { id: 'integracoes', label: 'Integrações & Cache' },
                { id: 'todos', label: 'Ver Tudo' },
              ]}
            />

            {(saudeSubView === 'todos' || saudeSubView === 'checkup') && (
              <SystemDiagnosticsPanel
                role="developer"
                storeSettings={storeSettings}
                isOnline={isOnline}
                onTriggerSync={onTriggerSync}
              />
            )}

            {(saudeSubView === 'todos' || saudeSubView === 'erros') && (
              <AdminSecurityAndTroubleshootingHub
                role="developer"
                storeSettings={storeSettings}
                currentUserUid={currentUser?.uid}
                developerToken={session.token}
                initialErrorQuery={devErrorLookupQuery}
                onTriggerSync={onTriggerSync}
              />
            )}

            {(saudeSubView === 'todos' || saudeSubView === 'codigos') && (
              <DevEnvVariablesGuidePanel />
            )}

            {(saudeSubView === 'todos' || saudeSubView === 'servidor') && (
              <>
            <div className="flex items-center justify-between pt-2">
              <h2 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#465032]" />
                Telemetria Técnica & Servidor
              </h2>
              <button
                type="button"
                onClick={() => void loadDiagnostics()}
                disabled={diagLoading}
                className="px-4 min-h-[40px] rounded-[8px] bg-[#FFFFFF] border border-[#2D1C15]/12 hover:bg-[#F5EDE3] text-xs font-extrabold uppercase flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${diagLoading ? 'animate-spin' : ''}`} />
                <span>Atualizar</span>
              </button>
            </div>

            {diagError && (
              <div className="bg-red-50 border border-red-200 text-red-900 rounded-2xl p-3 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
                <span>{diagError}</span>
                <button
                  type="button"
                  onClick={() => {
                    setDevErrorLookupQuery(diagError);
                    setSaudeSubView('erros');
                  }}
                  className="px-3 py-1.5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] hover:bg-[#2F3720] text-[11px] font-extrabold uppercase tracking-wider shrink-0"
                >
                  Buscar solução em 1 clique →
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase text-[#6B4D3E]">Firestore Cloud</p>
                <p className="text-base font-black text-[#2D1C15]">
                  {firestoreOk === null
                    ? 'Verificando...'
                    : firestoreOk
                    ? 'Conectado'
                    : 'Offline / Restrito'}
                </p>
                <p className="text-[11px] text-[#6B4D3E] truncate">
                  Projeto: {firebaseConfig.projectId}
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase text-[#6B4D3E]">Servidor Node</p>
                <p className="text-base font-black text-[#2D1C15]">
                  {diagnostics ? diagnostics.runtime.nodeVersion : '—'}
                </p>
                <p className="text-[11px] text-[#6B4D3E]">
                  Uptime: {diagnostics ? formatUptime(diagnostics.runtime.uptimeSeconds) : '—'}
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase text-[#6B4D3E]">Memória RSS / Heap</p>
                <p className="text-base font-black text-[#2D1C15]">
                  {diagnostics
                    ? `${diagnostics.runtime.rssMb} / ${diagnostics.runtime.heapUsedMb} MB`
                    : '—'}
                </p>
                <p className="text-[11px] text-[#6B4D3E]">
                  Ambiente: {diagnostics?.runtime.nodeEnv || '—'} (:{diagnostics?.runtime.port || 3000})
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase text-[#6B4D3E]">Rede & Fila Offline</p>
                <p className="text-base font-black text-[#2D1C15]">
                  {isOnline ? 'Online' : 'Offline'} • {pendingSyncCount} pendente(s)
                </p>
                {pendingSyncCount > 0 && isOnline && (
                  <button
                    type="button"
                    onClick={() => void onTriggerSync()}
                    className="text-[11px] font-extrabold text-[#465032] underline"
                  >
                    Forçar sincronização
                  </button>
                )}
              </div>
            </div>
              </>
            )}

            {(saudeSubView === 'todos' || saudeSubView === 'integracoes') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                  Integrações & Chaves no Servidor
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between bg-[#FDF7ED] px-3 py-2.5 rounded-xl">
                    <span className="font-semibold">Gemini API (Assistente & Comprovante PIX)</span>
                    <span
                      className={`font-black px-2.5 py-0.5 rounded-full text-[11px] ${
                        diagnostics?.integrations.hasGeminiApiKey
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {diagnostics?.integrations.hasGeminiApiKey ? 'Configurada' : 'Ausente'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-[#FDF7ED] px-3 py-2.5 rounded-xl">
                    <span className="font-semibold">Gateway Mercado Pago (PIX Automático)</span>
                    <span
                      className={`font-black px-2.5 py-0.5 rounded-full text-[11px] ${
                        diagnostics?.integrations.hasMercadoPagoToken
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {diagnostics?.integrations.hasMercadoPagoToken ? 'Ativo' : 'Não configurado'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                  Contadores Anti-Replay & Memória Runtime
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#FDF7ED] px-3 py-2 rounded-xl">
                    <p className="text-[10px] font-bold text-[#6B4D3E] uppercase">E2E PIX Usados</p>
                    <p className="font-black text-sm">{diagnostics?.caches.usedReceiptE2ECount ?? 0}</p>
                  </div>
                  <div className="bg-[#FDF7ED] px-3 py-2 rounded-xl">
                    <p className="text-[10px] font-bold text-[#6B4D3E] uppercase">Hashes Comprovantes</p>
                    <p className="font-black text-sm">{diagnostics?.caches.usedReceiptHashesCount ?? 0}</p>
                  </div>
                  <div className="bg-[#FDF7ED] px-3 py-2 rounded-xl">
                    <p className="text-[10px] font-bold text-[#6B4D3E] uppercase">Status Gateway</p>
                    <p className="font-black text-sm">{diagnostics?.caches.gatewayStatusCount ?? 0}</p>
                  </div>
                  <div className="bg-[#FDF7ED] px-3 py-2 rounded-xl">
                    <p className="text-[10px] font-bold text-[#6B4D3E] uppercase">Cache TTS RAM</p>
                    <p className="font-black text-sm">{diagnostics?.caches.ttsMemoryCacheCount ?? 0}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleClearCaches('all')}
                  className="w-full min-h-[42px] rounded-[8px] bg-[#FDF7ED] hover:bg-[#F5EDE3] border border-[#2D1C15]/12 text-xs font-extrabold uppercase text-[#2D1C15] transition-colors"
                >
                  Limpar Cache TTS & Resetar Cooldowns
                </button>
              </div>
            </div>
            )}
            </div>
          </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 09: PASTA MESTRA UNIFICADA (TUDO EM 1 · HIERARQUIA PROGRESSIVA ESCANDINAVA) */}
        {shouldShowDevSection('comando') && (
          <div className="min-w-0 order-[9]">
            <PortalAccordionSection
              id="dev-section-comando"
              indexLabel="09"
              title={tabs[1].label}
              summary={tabs[1].summary}
              icon={tabs[1].icon}
              isOpen={activeTab === 'comando'}
              onToggle={() => toggleDevAccordion('comando')}
              variant="developer"
              layoutMode={portalLayoutMode}
              {...getDevSearchProps('comando')}
            >
              <DevUnifiedBlueprintFolder
                ipBlueprint={ipBlueprint}
                isLoading={ipBlueprintLoading}
                error={ipBlueprintError}
                onRetry={() => void loadIpBlueprint()}
                copiedId={copiedId}
                onCopyText={handleCopyText}
                onDownloadTextFile={handleDownloadTextFile}
                developerBrand={DEVELOPER_BRAND}
              />
            </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 10: DESIGN SYSTEM, MEDIDAS, ARQUIVOS & TECNOLOGIAS */}
        {shouldShowDevSection('especificacoes') && (
          <div className="min-w-0 order-[10]">
          <PortalAccordionSection
            id="dev-section-especificacoes"
            indexLabel="10"
            title={tabs[3].label}
            summary={tabs[3].summary}
            icon={tabs[3].icon}
            isOpen={activeTab === 'especificacoes'}
            onToggle={() => toggleDevAccordion('especificacoes')}
            variant="developer"
            layoutMode={portalLayoutMode}
            {...getDevSearchProps('especificacoes')}
          >
          <div className="space-y-4">
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#465032] shrink-0" />
                  <span>Inventário Completo: Design System, Medidas, Formatos &amp; Stack</span>
                </h2>
                <p className="text-xs text-[#6B4D3E] mt-0.5 leading-relaxed">
                  Tipografias, cores, dimensões exatas, formatos de mídia e 25 entidades Firestore entregues sob demanda pelo servidor.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('comando')}
                  className="w-full min-w-0 px-3.5 min-h-[44px] rounded-[3px] bg-[#2D1C15] hover:bg-[#3E271E] text-[#F0B41E] text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Pasta Mestra</span>
                </button>
                <button
                  type="button"
                  disabled={!ipBlueprint?.fullSpecText}
                  onClick={() =>
                    ipBlueprint?.fullSpecText &&
                    void handleCopyText(
                      'spec-full',
                      ipBlueprint.fullSpecText,
                      'Inventário Técnico e Visual'
                    )
                  }
                  className="w-full min-w-0 px-3.5 min-h-[44px] rounded-[3px] bg-[#465032] hover:brightness-110 disabled:opacity-45 text-[#FDF7ED] text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all"
                >
                  {copiedId === 'spec-full' ? (
                    <Check className="w-4 h-4 text-[#F0B41E] shrink-0" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#F0B41E] shrink-0" />
                  )}
                  <span>
                    {copiedId === 'spec-full' ? 'Lista Copiada!' : 'Copiar Lista'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!ipBlueprint?.fullSpecText}
                  onClick={() =>
                    ipBlueprint?.fullSpecText &&
                    handleDownloadTextFile(
                      `especificacoes-farofa-j9-${new Date().toISOString().slice(0, 10)}.txt`,
                      ipBlueprint.fullSpecText,
                      'text/plain;charset=utf-8'
                    )
                  }
                  className="w-full min-w-0 px-3.5 min-h-[44px] rounded-[3px] bg-[#FDF7ED] hover:bg-[#F5EDE3] disabled:opacity-45 border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-extrabold uppercase flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4 text-[#465032] shrink-0" />
                  <span>Baixar .TXT</span>
                </button>
              </div>
            </div>

            {ipBlueprintLoading ? (
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-6 text-center text-xs font-bold text-[#6B4D3E]">
                Carregando especificações protegidas...
              </div>
            ) : ipBlueprintError ? (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold text-red-900">{ipBlueprintError}</p>
                <button
                  type="button"
                  onClick={() => void loadIpBlueprint()}
                  className="px-4 min-h-[44px] rounded-[8px] bg-[#2D1C15] text-[#F0B41E] text-xs font-extrabold uppercase"
                >
                  Tentar Novamente
                </button>
              </div>
            ) : (
              <>
                <input
                  type="search"
                  value={specFilter}
                  onChange={(e) => setSpecFilter(e.target.value)}
                  placeholder="Filtrar por cor, fonte, medida, entidade, automação, formato (.webp, .wav, .svg) ou tecnologia..."
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/12 text-xs text-[#2D1C15] focus:border-[#465032] focus:outline-none"
                />

                <div
                  className={
                    portalLayoutMode === 'grid'
                      ? 'grid grid-cols-2 gap-2'
                      : 'grid grid-cols-1 gap-2'
                  }
                >
                  {filteredSpecSections.map((section, idx) => {
                    const effectiveOpenId =
                      openSpecSectionId || filteredSpecSections[0]?.id || '';
                    const isSpecOpen =
                      specFilter.trim().length > 0 ||
                      (openSpecSectionId === '__closed__'
                        ? false
                        : section.id === effectiveOpenId || (idx === 0 && !openSpecSectionId));
                    return (
                    <div
                      key={section.id}
                      className={`bg-[#FFFFFF] border rounded-xl overflow-hidden transition-colors ${
                        isSpecOpen
                          ? `${portalLayoutMode === 'grid' ? 'col-span-2' : ''} border-[#3E482A]/35`
                          : 'border-[#2D1C15]/12'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isSpecOpen}
                        onClick={() =>
                          setOpenSpecSectionId(isSpecOpen ? '__closed__' : section.id)
                        }
                        className="w-full min-h-[52px] px-3 sm:px-4 py-2.5 text-left flex items-center justify-between gap-2.5 hover:bg-[#FBF7F0] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-brand-sans font-black text-xs sm:text-sm uppercase tracking-wider text-[#2D1C15] leading-snug">
                              {section.title}
                            </h3>
                            <span className="px-2 py-0.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/12 font-price text-[11px] font-bold text-[#4F362B]">
                              {section.items.length} itens
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6B4D3E] leading-snug mt-0.5">{section.subtitle}</p>
                        </div>
                        {isSpecOpen && (
                          <span className="min-h-[40px] min-w-[40px] rounded-[3px] bg-[#2D1C15] text-[#F0B41E] flex items-center justify-center shrink-0">
                            <X className="w-4 h-4" />
                          </span>
                        )}
                      </button>

                      {isSpecOpen && (
                      <div className="px-4 pb-4 pt-3 border-t border-[#2D1C15]/10 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {section.items.map((item) => (
                          <div
                            key={item.name}
                            className="bg-[#FDF7ED] border border-[#2D1C15]/8 rounded-xl p-3 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#2D1C15]">
                                {item.name}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[#2D1C15] text-[#F0B41E] font-mono text-[10px] font-bold">
                                {item.techOrFormat}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#4F362B] leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              </>
            )}
            </div>
          </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 11: MANUAL DEV & CONTRATO SAAS */}
        {shouldShowDevSection('manual_dev') && (
          <div className="min-w-0 order-[11]">
          <PortalAccordionSection
            id="dev-section-manual_dev"
            indexLabel="11"
            title={tabs[2].label}
            summary={tabs[2].summary}
            icon={tabs[2].icon}
            isOpen={activeTab === 'manual_dev'}
            onToggle={() => toggleDevAccordion('manual_dev')}
            variant="developer"
            layoutMode={portalLayoutMode}
            {...getDevSearchProps('manual_dev')}
          >
          <div className="space-y-5">
            <div className="bg-[#FCFBF8] text-[#1C1917] border border-[#E5E0D5] rounded-lg p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs font-medium tracking-widest uppercase text-[#57534E]">
                    {DEVELOPER_BRAND} · {DEVELOPER_NAME} · Documento Protegido
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
                    Dossiê Técnico & Checklist de Repasse
                  </h2>
                  <p className="text-[15px] text-[#44403C] leading-relaxed">
                    Organizado em leitura calma e minimalista para visualização confortável em tela, impressão em PDF A4 ou edição no Microsoft Word.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full">
                  <button
                    type="button"
                    disabled={!ipBlueprint}
                    onClick={() => {
                      if (!ipBlueprint) return;
                      const combinedMd = `${ipBlueprint.developerDossierMd}\n\n---\n\n${ipBlueprint.saasContractMd}`;
                      printScandinavianPdf({
                        title: 'Dossiê Técnico & Checklist de Repasse — Farofa Suburbana',
                        subtitle:
                          'Pacote completo em formato A4 escandinavo para leitura confortável, arquivo ou impressão.',
                        authorLine: `${DEVELOPER_BRAND} · ${DEVELOPER_NAME}`,
                        markdown: combinedMd,
                        fontSize: 'large',
                      });
                    }}
                    className="w-full min-w-0 min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:bg-[#323B22] disabled:opacity-50 text-[#FAF6EA] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Printer className="w-4 h-4 shrink-0" />
                    <span className="truncate">Pacote Completo PDF</span>
                  </button>

                  <button
                    type="button"
                    disabled={!ipBlueprint}
                    onClick={() => {
                      if (!ipBlueprint) return;
                      const combinedMd = `${ipBlueprint.developerDossierMd}\n\n---\n\n${ipBlueprint.saasContractMd}`;
                      downloadScandinavianWordDoc({
                        fileName: 'DOSSIE_E_CHECKLIST_FAROFA_SUBURBANA_J9',
                        title: 'Dossiê Técnico & Checklist de Repasse — Farofa Suburbana',
                        subtitle:
                          'Pacote completo editável (Microsoft Word, Google Docs e LibreOffice).',
                        authorLine: `${DEVELOPER_BRAND} · ${DEVELOPER_NAME}`,
                        markdown: combinedMd,
                        fontSize: 'large',
                      });
                    }}
                    className="w-full min-w-0 min-h-[44px] px-3.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F4F1EA] disabled:opacity-50 border border-[#CFCAC0] text-[#1C1917] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <FileDown className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span className="truncate">Pacote Word (.doc)</span>
                  </button>

                  <button
                    type="button"
                    disabled={!ipBlueprint}
                    onClick={() => {
                      const activeText =
                        devDocView === 'dossie'
                          ? ipBlueprint?.developerDossierMd
                          : ipBlueprint?.saasContractMd;
                      if (activeText) {
                        void handleCopyText(
                          devDocView === 'dossie' ? 'copy-dossie-md' : 'copy-contrato-md',
                          activeText,
                          devDocView === 'dossie'
                            ? 'Dossiê Técnico J9'
                            : 'Checklist & Contrato SaaS J9'
                        );
                      }
                    }}
                    className="w-full min-w-0 min-h-[44px] px-3.5 rounded-[3px] bg-[#F4F2EC] hover:bg-[#EAE6DC] disabled:opacity-50 border border-[#DDD8CC] text-[#292524] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    {copiedId ===
                    (devDocView === 'dossie' ? 'copy-dossie-md' : 'copy-contrato-md') ? (
                      <>
                        <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                        <span className="truncate">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[#57534E] shrink-0" />
                        <span className="truncate">Copiar texto</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Clean Segmented Document Switcher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-1 border-t border-[#E7E5E4]">
                <button
                  type="button"
                  onClick={() => setDevDocView('dossie')}
                  className={`min-h-[46px] px-3 py-2 rounded-md text-xs font-semibold leading-snug flex items-center justify-center text-center gap-1.5 transition-colors ${
                    devDocView === 'dossie'
                      ? 'bg-[#1C1917] text-[#FCFBF8]'
                      : 'bg-[#FFFFFF] text-[#292524] hover:bg-[#F4F1EA] border border-[#DDD8CC]'
                  }`}
                >
                  <FileCode2 className="w-4 h-4 shrink-0" />
                  <span>01. Dossiê Técnico</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDevDocView('contrato')}
                  className={`min-h-[46px] px-3 py-2 rounded-md text-xs font-semibold leading-snug flex items-center justify-center text-center gap-1.5 transition-colors ${
                    devDocView === 'contrato'
                      ? 'bg-[#1C1917] text-[#FCFBF8]'
                      : 'bg-[#FFFFFF] text-[#292524] hover:bg-[#F4F1EA] border border-[#DDD8CC]'
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>02. Checklist &amp; Contrato</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDevDocView('proposta')}
                  className={`min-h-[46px] px-3 py-2 rounded-md text-xs font-semibold leading-snug flex items-center justify-center text-center gap-1.5 transition-colors ${
                    devDocView === 'proposta'
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] text-[#292524] hover:bg-[#F4F1EA] border border-[#DDD8CC]'
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>03. Apresentação A4</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDevDocView('vendas')}
                  className={`min-h-[46px] px-3 py-2 rounded-md text-xs font-semibold leading-snug flex items-center justify-center text-center gap-1.5 transition-colors ${
                    devDocView === 'vendas'
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#FFFFFF] text-[#292524] hover:bg-[#F4F1EA] border border-[#DDD8CC]'
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>04. Vendas &amp; A4</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDevDocView('segredos')}
                  className={`min-h-[46px] px-3 py-2 rounded-md text-xs font-semibold leading-snug flex items-center justify-center text-center gap-1.5 transition-colors ${
                    devDocView === 'segredos'
                      ? 'bg-[#1C1917] text-[#FCFBF8]'
                      : 'bg-[#FFFFFF] text-[#292524] hover:bg-[#F4F1EA] border border-[#DDD8CC]'
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>05. Segredos da Venda</span>
                </button>
              </div>
            </div>

            {devDocView === 'proposta' ? (
              <OwnerProposalA4Document />
            ) : devDocView === 'vendas' ? (
              <J9SalesPlaybookA4Document />
            ) : devDocView === 'segredos' ? (
              <DevAppSalesSecretsA4Document />
            ) : ipBlueprintLoading && !ipBlueprint ? (
              <div className="bg-[#FCFBF8] border border-[#E5E0D5] rounded-lg p-8 text-center space-y-2">
                <RefreshCw className="w-6 h-6 text-[#3E482A] animate-spin mx-auto" />
                <p className="text-sm font-medium text-[#292524]">
                  Carregando documento protegido da {DEVELOPER_BRAND_FULL}...
                </p>
              </div>
            ) : ipBlueprintError ? (
              <div className="bg-red-50 border border-red-300 rounded-lg p-5 space-y-3">
                <div className="flex items-start gap-2.5 text-red-900">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">
                      Acesso negado ou falha ao carregar o dossiê
                    </p>
                    <p className="text-sm mt-1">{ipBlueprintError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadIpBlueprint()}
                  className="min-h-[44px] px-4 rounded-md bg-[#1C1917] text-[#FCFBF8] text-sm font-medium"
                >
                  Tentar novamente
                </button>
              </div>
            ) : (
              <RichDocumentViewer
                markdown={
                  devDocView === 'dossie'
                    ? ipBlueprint?.developerDossierMd || ''
                    : ipBlueprint?.saasContractMd || ''
                }
                documentTitle={
                  devDocView === 'dossie'
                    ? 'Dossiê Técnico — Farofa Suburbana'
                    : 'Checklist de Repasse & Contrato SaaS'
                }
                documentSubtitle={
                  devDocView === 'dossie'
                    ? 'Guia técnico claro de arquitetura, segurança, economia de banco e replicação.'
                    : 'Conferência passo a passo para entrega oficial ao cliente + licença SaaS.'
                }
                fileBaseName={
                  devDocView === 'dossie'
                    ? 'DOSSIE_TECNICO_FAROFA_SUBURBANA_J9'
                    : 'CHECKLIST_REPASSE_CONTRATO_SAAS_J9'
                }
                enableExports
                emptyMessage={
                  devDocView === 'dossie'
                    ? 'Dossiê indisponível.'
                    : 'Checklist e contrato indisponíveis.'
                }
              />
            )}
            </div>
          </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 06: VOZ & AUDIOS ESTATICOS */}
        {shouldShowDevSection('voz') && (
          <div className="min-w-0 order-[6]">
          <PortalAccordionSection
            id="dev-section-voz"
            indexLabel="06"
            title={tabs[4].label}
            summary={tabs[4].summary}
            icon={tabs[4].icon}
            isOpen={activeTab === 'voz'}
            onToggle={() => toggleDevAccordion('voz')}
            variant="developer"
            layoutMode={portalLayoutMode}
            {...getDevSearchProps('voz')}
          >
          <div className="space-y-4">
            <VoiceStudioPanel />

            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15]">
                  Áudios Estáticos da Assistente Mineira
                </h2>
                <p className="text-xs text-[#6B4D3E] mt-0.5">
                  Perfil ativo:{' '}
                  <span className="font-bold text-[#2D1C15]">
                    {diagnostics?.assistantAudio.voiceProfileVersion || '—'}
                  </span>{' '}
                  • Prontos:{' '}
                  <span className="font-black text-[#465032]">
                    {diagnostics?.assistantAudio.readyStaticPhrases ?? 0}/
                    {diagnostics?.assistantAudio.totalStaticPhrases ?? 0}
                  </span>
                </p>
              </div>
              <button
                type="button"
                disabled={prewarming}
                onClick={() => void handlePrewarmStaticAudio()}
                className="px-5 min-h-[44px] rounded-[8px] bg-[#3E482A] hover:brightness-110 disabled:opacity-60 text-[#FDF7ED] text-xs font-extrabold uppercase tracking-wide flex items-center gap-2 transition-all"
              >
                <RefreshCw className={`w-4 h-4 text-[#F0B41E] ${prewarming ? 'animate-spin' : ''}`} />
                <span>{prewarming ? 'Gerando áudios...' : 'Gerar Áudios Faltantes'}</span>
              </button>
            </div>

            {diagnostics?.assistantAudio.modelCooldowns && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {diagnostics.assistantAudio.modelCooldowns.map((mc) => (
                  <div
                    key={mc.model}
                    className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl px-4 py-3 flex items-center justify-between text-xs"
                  >
                    <span className="font-bold text-[#2D1C15]">{mc.model}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-black text-[11px] ${
                        mc.coolingDown
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {mc.coolingDown ? `Pausa (${mc.remainingSeconds}s)` : 'Disponível'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl overflow-hidden">
              <button
                type="button"
                aria-expanded={showVoiceEntries}
                onClick={() => setShowVoiceEntries((prev) => !prev)}
                className="w-full min-h-[54px] px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FBF7F0] transition-colors"
              >
                <div>
                  <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2D1C15]">
                    Lista Detalhada de Frases Estáticas (
                    {(diagnostics?.assistantAudio.staticEntries || []).length})
                  </p>
                  <p className="text-xs text-[#6B4D3E]">
                    {showVoiceEntries
                      ? 'Toque para recolher e manter apenas o resumo acima.'
                      : 'Recolhida por padrão para leitura limpa — toque para ouvir ou inspecionar.'}
                  </p>
                </div>
                <span
                  className="min-h-[36px] px-1 text-xs font-bold uppercase tracking-wider text-[#3E482A] flex items-center gap-1 shrink-0"
                >
                  <span>{showVoiceEntries ? 'Recolher' : 'Abrir Lista'}</span>
                  {showVoiceEntries ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </button>

              {showVoiceEntries && (
                <div className="border-t border-[#2D1C15]/10 divide-y divide-[#2D1C15]/8">
                  {(diagnostics?.assistantAudio.staticEntries || []).map((entry) => (
                    <div
                      key={entry.key}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#2D1C15]">
                            {entry.key}
                          </span>
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              entry.ready
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {entry.ready ? `${entry.sizeKb} KB` : 'Pendente'}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B4D3E] truncate mt-0.5">{entry.preview}</p>
                      </div>
                      {entry.ready && entry.url && (
                        <button
                          type="button"
                          onClick={() => handlePreviewStaticAudio(entry.key, entry.url!)}
                          className="px-3.5 min-h-[44px] rounded-[8px] bg-[#FDF7ED] hover:bg-[#F5EDE3] border border-[#2D1C15]/12 text-xs font-bold text-[#2D1C15]"
                        >
                          {playingAudioKey === entry.key ? 'Parar' : 'Ouvir'}
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="px-3 py-1.5 bg-[#FBF7F0] flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => setShowVoiceEntries(false)}
                      className="min-h-[36px] px-2 bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      <ChevronUp className="w-4 h-4" />
                      <span>Recolher Lista</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            </div>
          </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 02: FLAGS & MANUTENCAO */}
        {shouldShowDevSection('flags') && (
          <div className="min-w-0 order-[2]">
          <PortalAccordionSection
            id="dev-section-flags"
            indexLabel="02"
            title={tabs[5].label}
            summary={tabs[5].summary}
            icon={tabs[5].icon}
            badge={tabs[5].badge}
            badgeTone={tabs[5].badgeTone}
            isOpen={activeTab === 'flags'}
            onToggle={() => toggleDevAccordion('flags')}
            variant="developer"
            layoutMode={portalLayoutMode}
            {...getDevSearchProps('flags')}
          >
          <div className="space-y-4">
            <SubsectionJumpBar
              variant="developer"
              title="Flags & Manutenção"
              activeId={flagsSubView}
              allowCollapseActive
              onSelect={(id) =>
                setFlagsSubView(
                  id as 'manutencao' | 'licenca' | 'recursos' | 'todos' | ''
                )
              }
              items={[
                { id: 'manutencao', label: 'Modo Manutenção' },
                { id: 'licenca', label: 'Licença SaaS' },
                { id: 'recursos', label: 'Recursos da Vitrine' },
                { id: 'todos', label: 'Ver Tudo' },
              ]}
            />

            <form
              onSubmit={handleSaveRuntimeFlags}
              className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 sm:p-5 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-3">
                <div>
                  <h2 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15]">
                    Controle de Recursos & Manutenção (Tempo Real)
                  </h2>
                  <p className="text-xs text-[#6B4D3E] mt-0.5">
                    Alterações publicadas refletem imediatamente na vitrine dos clientes.
                  </p>
                </div>
                <span className="text-[11px] font-bold text-[#6B4D3E]">
                  Última edição: {runtimeConfig.updatedByEmail || '—'}
                </span>
              </div>

              {/* Maintenance Mode Card */}
              {(flagsSubView === 'todos' || flagsSubView === 'manutencao') && (
              <div className="bg-[#FDF7ED] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="text-sm font-extrabold text-[#2D1C15]">
                      Modo Manutenção da Vitrine
                    </p>
                    <p className="text-xs text-[#6B4D3E]">
                      Exibe aviso elegante de pausa aos clientes (desenvolvedores ignoram automaticamente).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={flagsDraft.maintenanceMode}
                    onChange={(e) =>
                      setFlagsDraft((prev) => ({
                        ...prev,
                        maintenanceMode: e.target.checked,
                      }))
                    }
                    className="w-5 h-5 accent-[#2D1C15]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#4F362B] mb-1">
                      Título da Manutenção
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={flagsDraft.maintenanceTitle}
                      onChange={(e) =>
                        setFlagsDraft((prev) => ({
                          ...prev,
                          maintenanceTitle: e.target.value,
                        }))
                      }
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 text-xs text-[#2D1C15]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#4F362B] mb-1">
                      Versão do App
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={flagsDraft.appVersion}
                      onChange={(e) =>
                        setFlagsDraft((prev) => ({
                          ...prev,
                          appVersion: e.target.value,
                        }))
                      }
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 text-xs text-[#2D1C15]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#4F362B] mb-1">
                    Mensagem aos Clientes
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={flagsDraft.maintenanceMessage}
                    onChange={(e) =>
                      setFlagsDraft((prev) => ({
                        ...prev,
                        maintenanceMessage: e.target.value,
                      }))
                    }
                    className="w-full p-3 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 text-xs text-[#2D1C15]"
                  />
                </div>
              </div>
              )}

              {/* Remote SaaS Commercial License Switch (J9 tek Exclusive) */}
              {(flagsSubView === 'todos' || flagsSubView === 'licenca') && (
              <div className="bg-[#FDF7ED] border-2 border-[#F0B41E]/60 rounded-2xl p-4 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#2D1C15]" />
                      <p className="text-sm font-extrabold text-[#2D1C15]">
                        Licença Comercial SaaS — Pausa Remota do Painel de Gestão
                      </p>
                    </div>
                    <p className="text-xs text-[#6B4D3E] mt-0.5">
                      Quando ativada, pausa educadamente o acesso administrativo/equipe (o cardápio público continua no ar e sua conta {DEVELOPER_BRAND} permanece liberada).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(flagsDraft.subscriptionSuspended)}
                    onChange={(e) =>
                      setFlagsDraft((prev) => ({
                        ...prev,
                        subscriptionSuspended: e.target.checked,
                      }))
                    }
                    className="w-5 h-5 accent-[#2D1C15] shrink-0"
                  />
                </label>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#4F362B] mb-1">
                    Aviso de Regularização Comercial (Exibido ao Dono / Equipe)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={flagsDraft.subscriptionNotice || ''}
                    onChange={(e) =>
                      setFlagsDraft((prev) => ({
                        ...prev,
                        subscriptionNotice: e.target.value,
                      }))
                    }
                    placeholder="Licença comercial temporariamente pausada. Entre em contato com o suporte J9 tek — Design & Soluções para regularização."
                    className="w-full p-3 rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 text-xs text-[#2D1C15]"
                  />
                </div>
              </div>
              )}

              {/* Feature Toggles Grid */}
              {(flagsSubView === 'todos' || flagsSubView === 'recursos') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    key: 'enableVoiceAssistant' as const,
                    title: 'Assistente Virtual com Voz Mineira',
                    desc: 'Habilita painel interativo e narração neural/estática.',
                  },
                  {
                    key: 'enablePixReceiptValidation' as const,
                    title: 'Validação Inteligente de Comprovante PIX',
                    desc: 'Permite leitura automática de comprovantes na finalização.',
                  },
                  {
                    key: 'enableBirthdayBenefit' as const,
                    title: 'Benefício Aniversariante do Dia',
                    desc: 'Libera porção + bebida cortesia na compra de um prato.',
                  },
                  {
                    key: 'enableConfetti' as const,
                    title: 'Animação de Confete ao Confirmar',
                    desc: 'Celebração visual discreta após concluir o pedido.',
                  },
                  {
                    key: 'enableOrderSoundFx' as const,
                    title: 'Efeitos Sonoros Táteis (Web Audio)',
                    desc: 'Feedback sonoro suave ao navegar e confirmar pedidos.',
                  },
                  {
                    key: 'blockScreenCapture' as const,
                    title: 'Proteção Anti-Captura de Tela (Exclusivo Dev)',
                    desc: 'Ativa ou desativa globalmente o bloqueio de PrintScreen, clique direito, inspeção e cortina de privacidade na vitrine e gestão (comandas 80mm e contas J9 livres).',
                  },
                ].map((toggle) => {
                  const isChecked =
                    toggle.key === 'blockScreenCapture'
                      ? flagsDraft.blockScreenCapture === true
                      : Boolean(flagsDraft[toggle.key]);
                  return (
                  <label
                    key={toggle.key}
                    className="flex items-start justify-between gap-3 bg-[#FDF7ED] border border-[#2D1C15]/10 rounded-xl p-3 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-[#2D1C15]">{toggle.title}</p>
                      <p className="text-[11px] text-[#6B4D3E] mt-0.5">{toggle.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) =>
                        setFlagsDraft((prev) => ({
                          ...prev,
                          [toggle.key]: e.target.checked,
                        }))
                      }
                      className="w-5 h-5 accent-[#465032] mt-0.5 shrink-0"
                    />
                  </label>
                  );
                })}
              </div>
              )}

              <button
                type="submit"
                disabled={savingFlags || !isCloudDeveloperVerified}
                className="w-full sm:w-auto px-6 min-h-[44px] rounded-[8px] bg-[#2D1C15] hover:bg-[#3E271E] disabled:opacity-50 text-[#F0B41E] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{savingFlags ? 'Publicando...' : 'Salvar Flags no Firestore'}</span>
              </button>
            </form>
            </div>
          </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 08: COFRE TECNICO J9 */}
        {shouldShowDevSection('cofre') && (
          <div className="min-w-0 order-[8]">
          <PortalAccordionSection
            id="dev-section-cofre"
            indexLabel="08"
            title={tabs[6].label}
            summary={tabs[6].summary}
            icon={tabs[6].icon}
            badge={tabs[6].badge}
            isOpen={activeTab === 'cofre'}
            onToggle={() => toggleDevAccordion('cofre')}
            variant="developer"
            layoutMode={portalLayoutMode}
            {...getDevSearchProps('cofre')}
          >
          <div className="space-y-4">
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#465032]" />
                  Cofre Técnico Sigiloso — {DEVELOPER_BRAND}
                </h2>
                <p className="text-xs text-[#6B4D3E] mt-0.5">
                  Leitura e escrita isoladas por regras Firestore exclusivamente para as 3 contas autorizadas.
                </p>
              </div>
              {isCloudDeveloperVerified && (
                <button
                  type="button"
                  onClick={() =>
                    setEditingEntry({
                      id: `j9-${Date.now()}`,
                      title: '',
                      category: 'nota_tecnica',
                      content: '',
                      versionTag: runtimeConfig.appVersion,
                      pinned: false,
                      isNew: true,
                    })
                  }
                  className="px-4 min-h-[40px] rounded-[8px] bg-[#3E482A] hover:brightness-110 text-[#FDF7ED] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all"
                >
                  <Plus className="w-4 h-4 text-[#F0B41E]" />
                  <span>Novo Registro</span>
                </button>
              )}
            </div>

            {!isCloudDeveloperVerified ? (
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-8 text-center space-y-3">
                <Lock className="w-8 h-8 text-[#6B4D3E] mx-auto" />
                <p className="text-sm font-bold text-[#2D1C15]">
                  Autenticação Google {DEVELOPER_BRAND} necessária para descriptografar acesso ao Cofre
                </p>
                <p className="text-xs text-[#6B4D3E] max-w-md mx-auto">
                  As regras de segurança do banco bloqueiam qualquer leitura ou escrita desta coleção sem uma conta verificada da equipe {DEVELOPER_BRAND_FULL}.
                </p>
                <button
                  type="button"
                  onClick={() => void handleLinkAuthorizedGoogle()}
                  className="px-5 min-h-[42px] rounded-[8px] bg-[#2D1C15] text-[#F0B41E] text-xs font-bold uppercase tracking-wider"
                >
                  Conectar Conta Autorizada
                </button>
              </div>
            ) : (
              <>
                {vaultError && (
                  <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3 text-xs font-semibold">
                    {vaultError}
                  </div>
                )}

                {editingEntry && (
                  <form
                    onSubmit={handleSaveVault}
                    className="bg-[#FFFFFF] border border-[#3E482A] rounded-xl p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        maxLength={140}
                        placeholder="Título do registro técnico"
                        value={editingEntry.title}
                        onChange={(e) =>
                          setEditingEntry((prev) =>
                            prev ? { ...prev, title: e.target.value } : null
                          )
                        }
                        className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-[#FDF7ED] border border-[#2D1C15]/12 text-xs font-bold"
                      />
                      <select
                        value={editingEntry.category}
                        onChange={(e) =>
                          setEditingEntry((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  category: e.target.value as DeveloperVaultCategory,
                                }
                              : null
                          )
                        }
                        className="min-h-[42px] px-3 rounded-xl bg-[#FDF7ED] border border-[#2D1C15]/12 text-xs font-bold"
                      >
                        {Object.entries(VAULT_CATEGORY_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <textarea
                      rows={5}
                      maxLength={4000}
                      placeholder="Conteúdo sigiloso, parâmetros de deploy, runbook ou changelog..."
                      value={editingEntry.content}
                      onChange={(e) =>
                        setEditingEntry((prev) =>
                          prev ? { ...prev, content: e.target.value } : null
                        )
                      }
                      className="w-full p-3 rounded-xl bg-[#FDF7ED] border border-[#2D1C15]/12 text-xs font-mono"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          maxLength={40}
                          placeholder="Tag versão (ex: 3.9.0)"
                          value={editingEntry.versionTag}
                          onChange={(e) =>
                            setEditingEntry((prev) =>
                              prev ? { ...prev, versionTag: e.target.value } : null
                            )
                          }
                          className="w-40 min-h-[38px] px-3 rounded-xl bg-[#FDF7ED] border border-[#2D1C15]/12 text-xs"
                        />
                        <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingEntry.pinned}
                            onChange={(e) =>
                              setEditingEntry((prev) =>
                                prev ? { ...prev, pinned: e.target.checked } : null
                              )
                            }
                            className="w-4 h-4 accent-[#2D1C15]"
                          />
                          Fixar no topo
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingEntry(null)}
                          className="px-4 min-h-[40px] rounded-[8px] bg-[#FDF7ED] border border-[#2D1C15]/12 text-xs font-bold"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={savingVault}
                          className="px-5 min-h-[40px] rounded-[8px] bg-[#2D1C15] text-[#F0B41E] text-xs font-bold uppercase tracking-wider"
                        >
                          {savingVault ? 'Salvando...' : 'Salvar'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <input
                  type="search"
                  value={vaultFilter}
                  onChange={(e) => setVaultFilter(e.target.value)}
                  placeholder="Buscar no cofre técnico J9..."
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/10 text-xs"
                />

                {filteredVault.length === 0 ? (
                  <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-6 text-center text-xs text-[#6B4D3E]">
                    Nenhum registro no Cofre Técnico J9 ainda. Clique em "Novo Registro" para documentar configurações, changelog ou runbooks.
                  </div>
                ) : (
                  <div
                    className={
                      portalLayoutMode === 'grid'
                        ? 'grid grid-cols-2 gap-2'
                        : 'grid grid-cols-1 gap-2'
                    }
                  >
                    {filteredVault.map((item) => {
                      const isVaultOpen =
                        vaultFilter.trim().length > 0 || Boolean(openVaultIds[item.id]);
                      return (
                        <article
                          key={item.id}
                          className={`bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl overflow-hidden ${
                            isVaultOpen && portalLayoutMode === 'grid' ? 'col-span-2' : ''
                          }`}
                        >
                          <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              aria-expanded={isVaultOpen}
                              onClick={() =>
                                setOpenVaultIds((prev) => ({
                                  ...prev,
                                  [item.id]: !prev[item.id],
                                }))
                              }
                              className="flex items-center gap-2 min-w-0 flex-1 text-left min-h-[44px]"
                            >
                              {item.pinned && (
                                <Pin className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-sm font-extrabold text-[#2D1C15] truncate">
                                    {item.title}
                                  </h3>
                                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/12 text-[#4F362B]">
                                    {VAULT_CATEGORY_LABELS[item.category]}
                                  </span>
                                  {item.versionTag && (
                                    <span className="text-[10px] font-mono font-bold text-[#465032]">
                                      {item.versionTag}
                                    </span>
                                  )}
                                </div>
                                {!isVaultOpen && (
                                  <p className="text-xs text-[#6B4D3E] truncate mt-0.5">
                                    {item.content.replace(/\s+/g, ' ').slice(0, 96)}
                                  </p>
                                )}
                              </div>
                              {isVaultOpen && (
                                <span className="min-h-[36px] min-w-[36px] rounded-[3px] bg-[#2D1C15] text-[#F0B41E] flex items-center justify-center shrink-0">
                                  <X className="w-4 h-4" />
                                </span>
                              )}
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingEntry({
                                    id: item.id,
                                    title: item.title,
                                    category: item.category,
                                    content: item.content,
                                    versionTag: item.versionTag || '',
                                    pinned: item.pinned,
                                    isNew: false,
                                  })
                                }
                                className="min-h-[40px] px-3 rounded-[3px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/12 text-[11px] font-bold"
                              >
                                Editar
                              </button>
                              {confirmDeleteVaultId === item.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteVaultId(null)}
                                    className="min-h-[40px] px-2.5 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/15 text-[11px] font-bold text-[#2D1C15]"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void handleDeleteVault(item.id);
                                      setConfirmDeleteVaultId(null);
                                    }}
                                    className="min-h-[40px] px-2.5 rounded-[3px] bg-red-600 text-white text-[11px] font-bold"
                                  >
                                    Confirmar
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteVaultId(item.id)}
                                  aria-label="Excluir registro"
                                  className="min-h-[40px] min-w-[40px] rounded-[3px] bg-red-50 text-red-700 hover:bg-red-100 flex items-center justify-center"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          {isVaultOpen && (
                            <div className="px-3.5 pb-3.5 pt-2 border-t border-[#2D1C15]/10 space-y-1.5">
                              <pre className="text-xs text-[#4F362B] whitespace-pre-wrap font-mono bg-[#FBF7F0] p-3 rounded-lg border border-[#2D1C15]/10">
                                {item.content}
                              </pre>
                              <p className="text-[10px] text-[#6B4D3E]">
                                Atualizado por {item.updatedByEmail}
                              </p>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
            </div>
          </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 03: CACHE, DADOS & ESQUEMA */}
        {shouldShowDevSection('dados') && (
          <div className="min-w-0 order-[3]">
          <PortalAccordionSection
            id="dev-section-dados"
            indexLabel="03"
            title={tabs[7].label}
            summary={tabs[7].summary}
            icon={tabs[7].icon}
            isOpen={activeTab === 'dados'}
            onToggle={() => toggleDevAccordion('dados')}
            variant="developer"
            layoutMode={portalLayoutMode}
            {...getDevSearchProps('dados')}
          >
          <div className="space-y-4">
            <SubsectionJumpBar
              variant="developer"
              title="Cache & Esquema"
              activeId={dadosSubView}
              allowCollapseActive
              onSelect={(id) =>
                setDadosSubView(
                  id as 'estreia' | 'cache' | 'contas' | 'todos' | ''
                )
              }
              items={[
                { id: 'estreia', label: 'Zerar Testes (Estreia)' },
                { id: 'cache', label: 'Cache & Exportar' },
                { id: 'contas', label: 'Contas & LocalStorage' },
                { id: 'todos', label: 'Ver Tudo' },
              ]}
            />

            {/* Developer Pre-Launch Clean Slate Panel */}
            {(dadosSubView === 'todos' || dadosSubView === 'estreia') && (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <h2 className="text-base font-bold text-[#2D1C15] flex items-center gap-2">
                    <Trash2 className="w-4 h-4 text-[#B91C1C]" />
                    Zerar Todos os Rastros de Teste (Preparar para Estreia)
                  </h2>
                  <p className="text-sm text-[#4F362B] leading-relaxed">
                    Use quando terminar os testes no modo desenvolvedor. Limpa pedidos completos, pedidos incompletos, testes fora do horário, caixa de teste, histórico de taxas, fila offline e rascunhos deste aparelho — deixando o app zerado como novo para o primeiro dia de vendas reais.
                  </p>
                </div>

                {!showLaunchWipeBox && (
                  <button
                    type="button"
                    disabled={!isCloudDeveloperVerified || launchWiping}
                    onClick={() => {
                      setShowLaunchWipeBox(true);
                      setLaunchWipeConfirmText('');
                    }}
                    className="min-h-[44px] px-4 rounded-lg bg-[#2D1C15] hover:bg-[#3E271E] disabled:opacity-45 text-[#F0B41E] text-xs font-bold uppercase tracking-wider shrink-0"
                  >
                    Zerar Testes para Estreia
                  </button>
                )}
              </div>

              {!isCloudDeveloperVerified && (
                <div className="bg-[#FFF9EC] border border-[#F0B41E] rounded-lg px-4 py-3 text-sm text-[#4F362B]">
                  Para zerar os dados na nuvem, entre primeiro com sua conta Google de Desenvolvedor (<strong className="text-[#2D1C15]">j39.pro@gmail.com</strong>) no topo do painel.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3.5 space-y-1">
                  <p className="font-semibold text-[#991B1B]">O que será apagado</p>
                  <ul className="text-[13px] text-[#7F1D1D] space-y-1 list-disc pl-4">
                    <li>Todos os pedidos na nuvem (completos, incompletos e de teste)</li>
                    <li>Todos os lançamentos financeiros e histórico de taxas de teste</li>
                    <li>Sugestões de pratos de teste, banner de vencedor e resgates de aniversário de teste</li>
                    <li>Filas temporárias de PIX (incluindo narrador), fila offline e rascunhos deste aparelho</li>
                  </ul>
                </div>

                <div className="bg-[#EEF3EB] border border-[#3E482A]/20 rounded-xl p-3.5 space-y-1">
                  <p className="font-semibold text-[#2D1C15]">O que continua 100% preservado</p>
                  <ul className="text-[13px] text-[#3E482A] space-y-1 list-disc pl-4">
                    <li>Cardápio completo, fotos, selos de destaque, preços, cotas diárias restauradas, agenda e Biblioteca Anual do Prato do Dia</li>
                    <li>28 bairros, 225 locais, fichas técnicas (CMV) e 57 insumos cadastrados</li>
                    <li>Configurações da loja, PIX, equipe, credenciais, motoboys (liberados) e cadastros de clientes</li>
                    <li>Cofre Técnico {DEVELOPER_BRAND_FULL} e textos da vitrine</li>
                  </ul>
                </div>
              </div>

              {showLaunchWipeBox && (
                <div className="bg-[#FBF7F0] border border-[#B91C1C]/35 rounded-xl p-4 space-y-3">
                  <p className="text-sm font-semibold text-[#2D1C15]">
                    Confirmação de segurança: digite <span className="font-mono bg-[#FFFFFF] px-1.5 py-0.5 rounded border border-[#2D1C15]/15">ZERAR</span> abaixo para limpar todos os rastros de teste agora.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={launchWipeConfirmText}
                      onChange={(e) => setLaunchWipeConfirmText(e.target.value)}
                      placeholder="Digite ZERAR"
                      className="min-h-[44px] px-3.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/20 text-sm font-mono text-[#2D1C15] w-44"
                    />
                    <button
                      type="button"
                      disabled={
                        launchWiping ||
                        launchWipeConfirmText.trim().toUpperCase() !== 'ZERAR'
                      }
                      onClick={() => void handleExecutePreLaunchCleanSlate()}
                      className="min-h-[44px] px-5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-45 text-[#FFFFFF] text-xs font-bold uppercase tracking-wider"
                    >
                      {launchWiping ? 'Zerando tudo...' : 'Confirmar e Zerar Tudo'}
                    </button>
                    <button
                      type="button"
                      disabled={launchWiping}
                      onClick={() => {
                        setShowLaunchWipeBox(false);
                        setLaunchWipeConfirmText('');
                      }}
                      className="min-h-[44px] px-4 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-xs font-semibold text-[#2D1C15]"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {launchWipeReceipt && (
                <div className="bg-[#EEF3EB] border border-[#3E482A]/30 rounded-xl p-4 text-sm text-[#2D1C15] leading-relaxed">
                  <p className="font-bold text-[#3E482A] mb-1">Limpeza concluída</p>
                  <p>{launchWipeReceipt}</p>
                </div>
              )}
            </div>
            )}

            {(dadosSubView === 'todos' || dadosSubView === 'cache') && (
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-3">
              <h2 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#465032]" />
                Armazenamento Local, Permissões & Exportação
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => void handleClearPwaCaches()}
                  className="w-full min-w-0 px-3 py-2 min-h-[44px] rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/15 text-xs font-bold leading-snug text-[#2D1C15] hover:bg-[#EFE7DC] flex items-center justify-center text-center"
                >
                  <span>Limpar Cache Offline (PWA)</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearCartDraft}
                  className="w-full min-w-0 px-3 py-2 min-h-[44px] rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/15 text-xs font-bold leading-snug text-[#2D1C15] hover:bg-[#EFE7DC] flex items-center justify-center text-center"
                >
                  <span>Limpar Rascunho Carrinho</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportDiagnosticsJson}
                  className="w-full min-w-0 px-3 py-2 min-h-[44px] rounded-[3px] bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E] text-xs font-extrabold uppercase leading-snug flex items-center justify-center text-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Exportar Diagnóstico JSON</span>
                </button>
              </div>
            </div>
            )}

            {(dadosSubView === 'todos' || dadosSubView === 'contas') && (
            <div className="space-y-4">
              {/* Official Brand Kit Showcase & Vector/PNG Downloads */}
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
                      Kit Oficial da Marca · {DEVELOPER_BRAND_FULL}
                    </h3>
                    <p className="text-[11px] text-[#6B4D3E]">
                      Wordmark limpo (Opção 3 evoluída, sem micro-ícone borrado) + Monograma J9 simplificado em Flat 2D (uso diário) e Aço Escovado (apresentações).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                  {/* 1. Wordmark Aço Escovado (Arte Oficial da Opção 3) */}
                  <div className="rounded-xl border border-[#2D1C15]/12 overflow-hidden flex flex-col">
                    <div className="bg-gradient-to-br from-[#262A30] via-[#15171B] to-[#0B0C0E] p-4 flex items-center justify-center min-h-[116px]">
                      <J9TekBrandLogo variant="metallic-dark" layout="wordmark" className="h-14 w-auto" />
                    </div>
                    <div className="p-2.5 bg-[#FBF7F0] space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-extrabold text-[#2D1C15]">Principal · Aço Escovado</p>
                        <p className="text-[10px] text-[#6B4D3E]">Mesma tipografia customizada, fundo transparente.</p>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => downloadJ9TekSvg('metallic-dark', 'wordmark', false)}
                          className="min-h-[34px] px-2 rounded-[3px] bg-[#2D1C15] text-[#FAF6EA] text-[10px] font-bold uppercase tracking-wider hover:brightness-110"
                        >
                          SVG
                        </button>
                        <button
                          type="button"
                          onClick={() => void downloadJ9TekPng('metallic-dark', 'wordmark', false)}
                          className="min-h-[34px] px-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-[#2D1C15] text-[10px] font-bold uppercase tracking-wider hover:bg-[#EFE7DC]"
                        >
                          PNG HD
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 2. Wordmark Flat Claro */}
                  <div className="rounded-xl border border-[#2D1C15]/12 overflow-hidden flex flex-col">
                    <div className="bg-[#FFFFFF] p-5 flex items-center justify-center min-h-[112px] border-b border-[#2D1C15]/10">
                      <J9TekBrandLogo variant="flat-light" layout="wordmark" className="h-14 w-auto" />
                    </div>
                    <div className="p-2.5 bg-[#FBF7F0] space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-extrabold text-[#2D1C15]">Principal Flat · Fundo Claro</p>
                        <p className="text-[10px] text-[#6B4D3E]">Contratos, PDF, notas e crachás.</p>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => downloadJ9TekSvg('flat-light', 'wordmark', false)}
                          className="min-h-[34px] px-2 rounded-[3px] bg-[#2D1C15] text-[#FAF6EA] text-[10px] font-bold uppercase tracking-wider hover:brightness-110"
                        >
                          SVG
                        </button>
                        <button
                          type="button"
                          onClick={() => void downloadJ9TekPng('flat-light', 'wordmark', false)}
                          className="min-h-[34px] px-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-[#2D1C15] text-[10px] font-bold uppercase tracking-wider hover:bg-[#EFE7DC]"
                        >
                          PNG HD
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 3. Assinatura Horizontal Aço Escovado */}
                  <div className="rounded-xl border border-[#2D1C15]/12 overflow-hidden flex flex-col">
                    <div className="bg-gradient-to-br from-[#262A30] via-[#15171B] to-[#0B0C0E] p-4 flex items-center justify-center min-h-[112px]">
                      <J9TekBrandLogo variant="metallic-dark" layout="horizontal" className="h-12 w-auto" />
                    </div>
                    <div className="p-2.5 bg-[#FBF7F0] space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-extrabold text-[#2D1C15]">Horizontal Aço Escovado</p>
                        <p className="text-[10px] text-[#6B4D3E]">Capas, portfólio e apresentações.</p>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => downloadJ9TekSvg('metallic-dark', 'horizontal', true)}
                          className="min-h-[34px] px-2 rounded-[3px] bg-[#2D1C15] text-[#FAF6EA] text-[10px] font-bold uppercase tracking-wider hover:brightness-110"
                        >
                          SVG
                        </button>
                        <button
                          type="button"
                          onClick={() => void downloadJ9TekPng('metallic-dark', 'horizontal', false)}
                          className="min-h-[34px] px-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-[#2D1C15] text-[10px] font-bold uppercase tracking-wider hover:bg-[#EFE7DC]"
                        >
                          PNG HD
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 4. Ícone Monograma J9 (Avatar / Favicon) */}
                  <div className="rounded-xl border border-[#2D1C15]/12 overflow-hidden flex flex-col">
                    <div className="bg-[#121418] p-4 flex items-center justify-center gap-4 min-h-[112px]">
                      <J9TekBrandLogo variant="metallic-dark" layout="icon" className="w-16 h-16" />
                      <div className="bg-[#FFFFFF] p-2 rounded-xl">
                        <J9TekBrandLogo variant="flat-light" layout="icon" className="w-11 h-11" />
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#FBF7F0] space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-extrabold text-[#2D1C15]">Ícone Monograma J9</p>
                        <p className="text-[10px] text-[#6B4D3E]">Perfil WhatsApp, Instagram e favicon.</p>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => downloadJ9TekSvg('metallic-dark', 'icon', true)}
                          className="min-h-[34px] px-2 rounded-[3px] bg-[#2D1C15] text-[#FAF6EA] text-[10px] font-bold uppercase tracking-wider hover:brightness-110"
                        >
                          SVG
                        </button>
                        <button
                          type="button"
                          onClick={() => void downloadJ9TekPng('metallic-dark', 'icon', true)}
                          className="min-h-[34px] px-2 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/18 text-[#2D1C15] text-[10px] font-bold uppercase tracking-wider hover:bg-[#EFE7DC]"
                        >
                          PNG HD
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#465032]" />
                  Contas Autorizadas ({DEVELOPER_BRAND_FULL})
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {AUTHORIZED_DEVELOPER_EMAILS.map((email) => (
                    <li
                      key={email}
                      className="flex items-center justify-between bg-[#FDF7ED] px-3 py-2 rounded-xl font-mono"
                    >
                      <span>{email}</span>
                      <span className="text-[10px] font-sans font-extrabold uppercase text-[#465032]">
                        Acesso Sigiloso
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-[#6B4D3E]">
                  Responsável técnico: <strong className="text-[#2D1C15]">{DEVELOPER_NAME} ({DEVELOPER_BRAND_FULL})</strong>
                </p>
                <p className="text-[11px] text-[#6B4D3E]">
                  Gatilho Dev: <strong className="text-[#2D1C15]">Farofa &gt; Suburbana &gt; J9 tek</strong>.
                </p>
                <div className="pt-2 border-t border-[#2D1C15]/10 space-y-1 text-xs">
                  <p className="font-extrabold text-[#2D1C15] uppercase text-[11px]">
                    Dono da Loja (Atribuição por Telefone)
                  </p>
                  <p className="text-[11px] text-[#4F362B]">
                    Telefone vinculado: <strong className="font-mono">{storeSettings.ownerPhone || '21991719686'}</strong>
                  </p>
                  <p className="text-[11px] text-[#6B4D3E] font-mono break-all">
                    E-mails: {Array.from(new Set(['walterjr.viana10@gmail.com', ...(storeSettings.ownerEmails || []), 'j39.pro@gmail.com'])).join(', ')}
                  </p>
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                  <FileCode2 className="w-4 h-4 text-[#465032]" />
                  Chaves LocalStorage ({localStorageSnapshot.length})
                </h3>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {localStorageSnapshot.map((item) => (
                    <div
                      key={item.key}
                      className="bg-[#FDF7ED] rounded-xl px-3 py-2 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold truncate">{item.key}</span>
                        <span className="text-[10px] font-bold text-[#6B4D3E] shrink-0">
                          {(item.bytes / 1024).toFixed(1)} KB
                        </span>
                      </div>
                      <p className="text-[10px] font-mono text-[#6B4D3E] truncate">
                        {item.preview}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              </div>
            </div>
            )}
            </div>
          </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 04: GERENCIADOR DE CREDENCIAIS OFICIAIS UNIFICADO */}
        {shouldShowDevSection('credenciais') && (
          <div className="min-w-0 order-[4]">
            <PortalAccordionSection
              id="dev-section-credenciais"
              indexLabel="04"
              title={tabs[10].label}
              summary={tabs[10].summary}
              icon={tabs[10].icon}
              badge={tabs[10].badge}
              isOpen={activeTab === 'credenciais'}
              onToggle={() => toggleDevAccordion('credenciais')}
              variant="developer"
              layoutMode={portalLayoutMode}
              {...getDevSearchProps('credenciais')}
            >
              <GerenciadorCredenciais
                storeSettings={storeSettings}
                canSyncCloud={isCloudDeveloperVerified}
                onCountChange={setDevCredentialsCount}
              />
            </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 07: SIMULADOR MOBILE (PreviewWindow iOS/Android + CropperUI + Pipeline Adaptativo) */}
        {shouldShowDevSection('simulador') && (
          <div className="min-w-0 order-[7]">
            <PortalAccordionSection
              id="dev-section-simulador"
              indexLabel="07"
              title={tabs[11].label}
              summary={tabs[11].summary}
              icon={tabs[11].icon}
              badge={tabs[11].badge}
              isOpen={activeTab === 'simulador'}
              onToggle={() => toggleDevAccordion('simulador')}
              variant="developer"
              layoutMode={portalLayoutMode}
              {...getDevSearchProps('simulador')}
            >
              <div className="space-y-4">
                {(() => {
                  const cardBudget = computeAdaptiveImageBudget('card');
                  const thumbBudget = computeAdaptiveImageBudget('thumbnail');
                  const heroBudget = computeAdaptiveImageBudget('hero');
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl p-3 text-xs">
                      <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 p-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                          Slot Card Vitrine
                        </p>
                        <p className="font-mono font-extrabold text-[#2D1C15] mt-0.5">
                          {cardBudget.targetWidthPx}px · {Math.round(cardBudget.quality * 100)}% · {cardBudget.format.toUpperCase()}
                        </p>
                      </div>
                      <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 p-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                          Slot Miniatura
                        </p>
                        <p className="font-mono font-extrabold text-[#2D1C15] mt-0.5">
                          {thumbBudget.targetWidthPx}px · {Math.round(thumbBudget.quality * 100)}% · {thumbBudget.format.toUpperCase()}
                        </p>
                      </div>
                      <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 p-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                          Slot Destaque / Hero
                        </p>
                        <p className="font-mono font-extrabold text-[#2D1C15] mt-0.5">
                          {heroBudget.targetWidthPx}px · {Math.round(heroBudget.quality * 100)}% · {heroBudget.format.toUpperCase()}
                        </p>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="Modo de validação de imagem mobile"
                    className="inline-flex flex-wrap border border-[#2D1C15]/18 overflow-hidden rounded-[3px]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={devSimulatorMode === 'simulador'}
                      onClick={() => setDevSimulatorMode('simulador')}
                      className={`min-h-[44px] px-3 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                        devSimulatorMode === 'simulador'
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FAF6EA] text-[#2D1C15] hover:bg-[#EFE7DC]'
                      }`}
                    >
                      Simulador iOS/Android (CropperUI)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={devSimulatorMode === 'canvas'}
                      onClick={() => setDevSimulatorMode('canvas')}
                      className={`min-h-[44px] px-3 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                        devSimulatorMode === 'canvas'
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FAF6EA] text-[#2D1C15] hover:bg-[#EFE7DC]'
                      }`}
                    >
                      Recorte Canvas + Comparação (ImageCropper)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={devSimulatorMode === 'lote'}
                      onClick={() => setDevSimulatorMode('lote')}
                      className={`min-h-[44px] px-3 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                        devSimulatorMode === 'lote'
                          ? 'bg-[#3E482A] text-[#FAF6EA]'
                          : 'bg-[#FAF6EA] text-[#2D1C15] hover:bg-[#EFE7DC]'
                      }`}
                    >
                      Lote + ZIP
                    </button>
                  </div>
                </div>

                <React.Suspense
                  fallback={
                    <p className="text-xs text-[#6B4D3E] py-4">
                      Carregando Simulador Mobile e Recortador Canvas...
                    </p>
                  }
                >
                  {devSimulatorMode === 'lote' ? (
                    <BatchImageProcessor
                      presetImages={[
                        {
                          id: 'almoco',
                          label: 'Almoço (Capa)',
                          src: '/assets/cropped/card_almoco.webp',
                        },
                        {
                          id: 'feijoada',
                          label: 'Feijoada (Sextas)',
                          src: '/assets/cropped/prato_dia_feijoada.webp?v=2',
                        },
                        {
                          id: 'contra-file',
                          label: 'Contra Filé',
                          src: '/assets/cropped/contra_file.webp',
                        },
                        {
                          id: 'frango',
                          label: 'Franguinho Grelhado',
                          src: '/assets/cropped/franguinho_grelhado.webp',
                        },
                        {
                          id: 'coca-lata',
                          label: 'Coca Lata 350 ml',
                          src: '/assets/aistudio/Meta_AI_padrao_lata_vermelha_20261120_224756_a4f73554.png',
                        },
                      ]}
                      defaultPrefix="farofa-dev-lote"
                    />
                  ) : devSimulatorMode === 'canvas' ? (
                    <ImageCropper
                      initialImageSrc="/assets/cropped/prato_dia_feijoada.webp?v=2"
                      initialAspectRatio="1:1"
                      allowedRatios={['1:1', '4:3', '3:4', '9:16']}
                      presetImages={[
                        {
                          id: 'feijoada',
                          label: 'Feijoada (Sextas)',
                          src: '/assets/cropped/prato_dia_feijoada.webp?v=2',
                          priceLabel: 'R$ 25,00',
                        },
                        {
                          id: 'contra-file',
                          label: 'Contra Filé',
                          src: '/assets/cropped/contra_file.webp',
                          priceLabel: 'R$ 24,99',
                        },
                        {
                          id: 'frango',
                          label: 'Franguinho Grelhado',
                          src: '/assets/cropped/franguinho_grelhado.webp',
                          priceLabel: 'R$ 19,99',
                        },
                        {
                          id: 'coca-lata',
                          label: 'Coca Lata 350 ml',
                          src: '/assets/aistudio/Meta_AI_padrao_lata_vermelha_20261120_224756_a4f73554.png',
                          priceLabel: 'R$ 7,00',
                        },
                      ]}
                      showResizePreview
                      showDownloadButton
                      fileNamePrefix="farofa-canvas-mobile"
                    />
                  ) : (
                    <CropperUI
                      initialImageSrc="/assets/cropped/prato_dia_feijoada.webp?v=2"
                      initialAspectRatio="1:1"
                      allowedRatios={['1:1', '4:3', '9:16']}
                      presetImages={[
                        {
                          id: 'feijoada',
                          label: 'Feijoada (Sextas)',
                          src: '/assets/cropped/prato_dia_feijoada.webp?v=2',
                          priceLabel: 'R$ 25,00',
                        },
                        {
                          id: 'contra-file',
                          label: 'Contra Filé',
                          src: '/assets/cropped/contra_file.webp',
                          priceLabel: 'R$ 24,99',
                        },
                        {
                          id: 'frango',
                          label: 'Franguinho Grelhado',
                          src: '/assets/cropped/franguinho_grelhado.webp',
                          priceLabel: 'R$ 19,99',
                        },
                        {
                          id: 'coca-lata',
                          label: 'Coca Lata 350 ml',
                          src: '/assets/aistudio/Meta_AI_padrao_lata_vermelha_20261120_224756_a4f73554.png',
                          priceLabel: 'R$ 7,00',
                        },
                      ]}
                      captionTitle="Feijoada Completa · Farofa Suburbana"
                      captionSubtitle="Validação em tempo real de proporção iOS e Android"
                      showMobilePreview
                      showDownloadButton
                      defaultPlatform="ios"
                      fileNamePrefix="farofa-preview-mobile"
                    />
                  )}
                </React.Suspense>
              </div>
            </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 13: COMPRAS CNPJ & FORNECEDORES (Jacarezinho · Zona Norte RJ) */}
        {shouldShowDevSection('compras_cnpj') && (
          <div className="min-w-0 order-[13]">
            <PortalAccordionSection
              id="dev-section-compras_cnpj"
              indexLabel="13"
              title={tabs[12].label}
              summary={tabs[12].summary}
              icon={tabs[12].icon}
              badge={tabs[12].badge}
              isOpen={activeTab === 'compras_cnpj'}
              onToggle={() => toggleDevAccordion('compras_cnpj')}
              variant="developer"
              layoutMode={portalLayoutMode}
              {...getDevSearchProps('compras_cnpj')}
            >
              <CnpjPurchasingGuideCard />
            </PortalAccordionSection>
          </div>
        )}

        {/* SECTION 14: CARDS, FOTOS & BEBIDAS (Catálogo Visual Completo) */}
        {shouldShowDevSection('catalogo_cards') && (
          <div className="min-w-0 order-[14]">
            <PortalAccordionSection
              id="dev-section-catalogo_cards"
              indexLabel="14"
              title={tabs[13].label}
              summary={tabs[13].summary}
              icon={tabs[13].icon}
              badge={tabs[13].badge}
              isOpen={activeTab === 'catalogo_cards'}
              onToggle={() => toggleDevAccordion('catalogo_cards')}
              variant="developer"
              layoutMode={portalLayoutMode}
              {...getDevSearchProps('catalogo_cards')}
            >
              <DevCatalogCardsGallery
                menuItems={menuItems}
                pratoDiaSchedules={pratoDiaSchedules}
                onEnterStorefrontEdit={onEnterStorefrontEdit}
                onOpenManagement={onOpenManagement}
              />
            </PortalAccordionSection>
          </div>
        )}
        </div>

        {/* Dedicated Symmetrical 4-Column Knowledge Bar (Gastronomia, Segurança, Finanças, Manuais) */}
        {activeTab === null && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-1 min-w-0">
            {[
              {
                id: 'dev-know-gastronomia',
                title: 'Gastronomia',
                summary: 'Higienização natural, técnicas, molhos, nutrição e sabedoria',
                icon: <GraduationCap className="w-4 h-4 shrink-0" />,
                onClick: () => {
                  setAcademyInitialModule('higienizacao');
                  setShowAcademyModal(true);
                },
              },
              {
                id: 'dev-know-seguranca',
                title: 'Segurança',
                summary: 'Primeiros socorros, alergias, cura natural e raízes ancestrais',
                icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
                onClick: () => setShowSafetyManualModal(true),
              },
              {
                id: 'dev-know-financas',
                title: 'Finanças',
                summary: 'Gestão de caixa, multiplicação, liderança e princípios bíblicos',
                icon: <Wallet className="w-4 h-4 shrink-0" />,
                onClick: () => {
                  setAcademyInitialModule('financeiro');
                  setShowAcademyModal(true);
                },
              },
              {
                id: 'dev-know-manuais',
                title: 'Manuais',
                summary: 'Guias operacionais do administrador, equipe e atendimento',
                icon: <BookOpen className="w-4 h-4 shrink-0" />,
                onClick: () => setShowManualsModal(true),
              },
            ].map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className="w-full min-w-0 min-h-[54px] px-3 py-2.5 rounded-[4px] border border-[#3E482A]/25 bg-[#EEF5EC] hover:bg-[#E2EDE0] hover:border-[#3E482A]/45 text-left flex items-start gap-2 transition-colors"
              >
                <span className="text-[#3E482A] shrink-0 mt-0.5">{card.icon}</span>
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#2D1C15] leading-snug">
                    {card.title}
                  </p>
                  <p className="text-[10.5px] text-[#4F362B] line-clamp-2 leading-snug mt-0.5">
                    {card.summary}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {showAcademyModal && (
        <React.Suspense fallback={null}>
          <KitchenAcademyModal
            isOpen={showAcademyModal}
            initialModule={academyInitialModule}
            initialSearchQuery={academyInitialSearchQuery}
            onClose={() => {
              setShowAcademyModal(false);
              setAcademyInitialSearchQuery('');
            }}
          />
        </React.Suspense>
      )}

      {showSafetyManualModal && (
        <React.Suspense fallback={null}>
          <SafetyAndHealingManualModal
            isOpen={showSafetyManualModal}
            initialModule={safetyInitialModule}
            initialSearchQuery={safetyInitialSearchQuery}
            onClose={() => {
              setShowSafetyManualModal(false);
              setSafetyInitialSearchQuery('');
            }}
          />
        </React.Suspense>
      )}

      {/* Instant Cashier Split Calculator & Quick Notepad Modal */}
      {cashierModalTool !== null && (
        <CashierToolsModal
          isOpen
          initialTool={cashierModalTool}
          onClose={() => setCashierModalTool(null)}
        />
      )}

      {/* Universal Developer Smart Search Modal */}
      {showDevSearchModal && (
        <SmartSearchModal
          isOpen={showDevSearchModal}
          scope="dev"
          initialQuery={devGlobalQuery}
          title="Pesquisar no Painel Desenvolvedor"
          subtitle="Módulos técnicos, domínio, flags, cofre J9, manuais e cursos"
          placeholder="Digite uma palavra-chave (ex: dominio, zerar, flags, cofre, jejum, voz)..."
          emptyHint="Encontre rapidamente qualquer ferramenta técnica, rota /farofasuburbana, entrada do Cofre J9, capítulo do Manual de Segurança & Cura ou aula da Academia."
          quickChips={
            [
              {
                label: 'Cards, Fotos & Bebidas (16)',
                onSelect: () => setActiveTab('catalogo_cards'),
              },
              {
                label: 'Simulador Mobile (iOS / Android)',
                onSelect: () => setActiveTab('simulador'),
              },
              {
                label: 'Credenciais Oficiais (Equipe)',
                onSelect: () => setActiveTab('credenciais'),
              },
              {
                label: 'Domínio & /farofasuburbana',
                onSelect: () => setActiveTab('dominio'),
              },
              {
                label: 'Zerar Testes (Estreia)',
                onSelect: () => {
                  setActiveTab('dados');
                  setDadosSubView('estreia');
                },
              },
              {
                label: 'Flags & Manutenção',
                onSelect: () => {
                  setActiveTab('flags');
                  setFlagsSubView('todos');
                },
              },
              {
                label: 'Cofre Técnico J9',
                onSelect: () => setActiveTab('cofre'),
              },
              {
                label: 'Saúde & Servidor',
                onSelect: () => {
                  setActiveTab('saude');
                  setSaudeSubView('todos');
                },
              },
              {
                label: 'Jejum & 5 Elementos',
                onSelect: () => {
                  setSafetyInitialModule('ancestral');
                  setSafetyInitialSearchQuery('jejum');
                  setShowSafetyManualModal(true);
                },
              },
              {
                label: 'Ir para Gestão (ADM)',
                onSelect: onOpenManagement,
              },
            ] satisfies SmartSearchQuickChip[]
          }
          entries={devDeepSearchEntries}
          onClose={() => setShowDevSearchModal(false)}
        />
      )}

      {showManualsModal && (
        <React.Suspense fallback={null}>
          <OperationalManualsModal
            isOpen={showManualsModal}
            initialAudience={manualInitialAudience}
            initialSearchQuery={manualInitialSearchQuery}
            onClose={() => {
              setShowManualsModal(false);
              setManualInitialSearchQuery('');
            }}
            onOpenAcademy={(mod) => {
              setAcademyInitialModule(mod);
              setAcademyInitialSearchQuery('');
              setShowAcademyModal(true);
            }}
            onOpenSafety={() => {
              setSafetyInitialModule('socorros');
              setSafetyInitialSearchQuery('');
              setShowSafetyManualModal(true);
            }}
          />
        </React.Suspense>
      )}

      {showPixNarratorModal && (
        <React.Suspense fallback={null}>
          <PixArrivalNarratorModal
            isOpen={showPixNarratorModal}
            onClose={() => setShowPixNarratorModal(false)}
            prefs={pixNarrator.prefs}
            onUpdatePrefs={pixNarrator.updatePrefs}
            onToggleEnabled={pixNarrator.toggleEnabled}
            events={pixNarrator.events}
            webhookSecretConfigured={pixNarrator.webhookSecretConfigured}
            isStreamConnected={pixNarrator.isStreamConnected}
            lastError={pixNarrator.lastError}
            onSpeakAnnouncement={pixNarrator.speakAnnouncement}
            onSendTestNotification={pixNarrator.sendTestNotification}
            onRefreshEvents={pixNarrator.refreshEvents}
          />
        </React.Suspense>
      )}

      {showDevCredentialModal && (
        <WorkerCredentialModal
          isOpen={showDevCredentialModal}
          worker={{
            id: devCredential.id,
            name: devCredential.name,
            email: devCredential.email || currentUser?.email || session.email || 'j39.pro@gmail.com',
            additionalEmails: devCredential.additionalEmails,
            jobTitle: devCredential.jobTitle,
            additionalJobTitles: devCredential.additionalJobTitles,
            isCourier: false,
            credentialTier: 'desenvolvedor',
            photoUrl: devCredential.photoUrl,
            rg: devCredential.rg,
            cpf: devCredential.cpf,
            cnh: devCredential.cnh || JULIO_OFFICIAL_CNH.cnh,
            cnhCategory: devCredential.cnhCategory || JULIO_OFFICIAL_CNH.cnhCategory,
            cnhValidity: devCredential.cnhValidity || JULIO_OFFICIAL_CNH.cnhValidity,
            cnhFirstLicense:
              devCredential.cnhFirstLicense || JULIO_OFFICIAL_CNH.cnhFirstLicense,
            cnhObservations:
              devCredential.cnhObservations || JULIO_OFFICIAL_CNH.cnhObservations,
            plate: devCredential.plate,
            phone: devCredential.phone,
            additionalPhones: devCredential.additionalPhones,
            signatureName: devCredential.signatureName,
            holderSignatureMode:
              devCredential.holderSignatureMode || 'caneta_impressa',
            holderSignatureDataUrl: devCredential.holderSignatureDataUrl,
            hasCnh: devCredential.hasCnh !== false,
            credentialIssuedAt: devCredential.credentialIssuedAt,
            credentialLastPrintedAt: devCredential.credentialLastPrintedAt,
            credentialRevoked: devCredential.credentialRevoked,
            credentialRevokedAt: devCredential.credentialRevokedAt,
            active: devCredential.active !== false,
          }}
          storeSettings={storeSettings}
          onSaveCredential={async (updated: WorkerCredentialData) => {
            const targetId = currentUser?.uid
              ? `dev-${currentUser.uid}`
              : devCredential.id || 'dev-primary';
            const nextRecord: DeveloperCredentialRecord = {
              id: targetId,
              name: updated.name,
              jobTitle: updated.jobTitle,
              additionalJobTitles: updated.additionalJobTitles,
              email: updated.email || currentUser?.email || devCredential.email || session.email || 'j39.pro@gmail.com',
              additionalEmails: updated.additionalEmails,
              phone: updated.phone,
              additionalPhones: updated.additionalPhones,
              plate: updated.plate,
              photoUrl: updated.photoUrl,
              rg: updated.rg,
              cpf: updated.cpf,
              hasCnh: updated.hasCnh,
              cnh: updated.cnh,
              cnhCategory: updated.cnhCategory,
              cnhValidity: updated.cnhValidity,
              cnhFirstLicense: updated.cnhFirstLicense,
              cnhObservations: updated.cnhObservations,
              signatureName: updated.signatureName,
              holderSignatureMode: updated.holderSignatureMode,
              holderSignatureDataUrl: updated.holderSignatureDataUrl,
              credentialIssuedAt: updated.credentialIssuedAt,
              credentialLastPrintedAt: updated.credentialLastPrintedAt,
              credentialRevoked: updated.credentialRevoked,
              credentialRevokedAt: updated.credentialRevokedAt,
              active: updated.active !== false,
              updatedAtMs: Date.now(),
            };
            setDevCredential(nextRecord);
            try {
              localStorage.setItem(
                'farofa_dev_credential_v1',
                JSON.stringify(nextRecord)
              );
            } catch {
              // ignore storage quota
            }
            if (isCloudDeveloperVerified) {
              await saveDeveloperCredential(nextRecord);
              // Mantém a Credencial Oficial de Júlio sincronizada entre DEV e ADM ("o novo prevalece")
              const syncedEmails = normalizeEmailList(
                nextRecord.email,
                nextRecord.additionalEmails
              );
              const syncedPhones = normalizePhoneList(
                nextRecord.phone,
                nextRecord.additionalPhones
              );
              void saveOfficialCredential({
                id: CANONICAL_JULIO_CRED_ID,
                name: nextRecord.name,
                jobTitle: nextRecord.jobTitle,
                additionalJobTitles: nextRecord.additionalJobTitles || [],
                tier: 'desenvolvedor',
                isCourier: true,
                hasCnh: nextRecord.hasCnh !== false,
                email: syncedEmails[0] || 'j39.pro@gmail.com',
                additionalEmails: syncedEmails.slice(1),
                phone: syncedPhones[0] || undefined,
                additionalPhones: syncedPhones.slice(1),
                plate: nextRecord.plate || '',
                photoUrl: nextRecord.photoUrl,
                rg: nextRecord.rg || '',
                cpf: nextRecord.cpf || '',
                cnh: nextRecord.cnh || '',
                cnhCategory: nextRecord.cnhCategory || '',
                cnhValidity: nextRecord.cnhValidity || '',
                cnhFirstLicense: nextRecord.cnhFirstLicense || '',
                cnhObservations: nextRecord.cnhObservations || '',
                signatureName: nextRecord.signatureName,
                holderSignatureMode: nextRecord.holderSignatureMode || 'caneta_impressa',
                holderSignatureDataUrl: nextRecord.holderSignatureDataUrl,
                credentialIssuedAt:
                  nextRecord.credentialIssuedAt || new Date().toLocaleDateString('pt-BR'),
                credentialLastPrintedAt: nextRecord.credentialLastPrintedAt,
                credentialRevoked: nextRecord.credentialRevoked,
                credentialRevokedAt: nextRecord.credentialRevokedAt,
                active: nextRecord.active !== false,
                updatedAtMs: nextRecord.updatedAtMs,
              }).catch(() => {});
              setFeedback({
                type: 'ok',
                text: 'Credencial oficial do Desenvolvedor salva na nuvem e sincronizada com o ADM.',
              });
            } else {
              setFeedback({
                type: 'ok',
                text: 'Credencial salva neste aparelho. Entre com sua conta Google autorizada para sincronizar na nuvem.',
              });
            }
          }}
          onClose={() => setShowDevCredentialModal(false)}
        />
      )}

      {showDevBiometricModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dev-biometric-modal-title"
            className="fixed inset-0 z-[162] bg-[#2D1C15]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget && !devBiometricBusy) {
                setShowDevBiometricModal(false);
              }
            }}
          >
            <div className="w-full max-w-md max-h-[92dvh] flex flex-col bg-[#FAF6EA] border border-[#2D1C15]/15 rounded-2xl shadow-[0_24px_64px_rgba(45,28,21,0.35)] overflow-hidden font-brand-sans">
              <div className="px-5 py-4 bg-[#2D1C15] text-[#FAF6EA] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Fingerprint className="w-5 h-5 text-[#F0B41E] shrink-0" />
                  <div className="min-w-0">
                    <h2
                      id="dev-biometric-modal-title"
                      className="text-sm font-extrabold uppercase tracking-wider truncate"
                    >
                      Senha Digital · Desenvolvedor
                    </h2>
                    <p className="text-[11px] text-[#E6D8C7] truncate">
                      {DEVELOPER_NAME}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={devBiometricBusy}
                  onClick={() => setShowDevBiometricModal(false)}
                  aria-label="Fechar janela de Senha Digital"
                  className="min-h-[44px] min-w-[44px] -mr-2 rounded-lg text-[#E6D8C7] hover:text-[#FAF6EA] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 max-h-[82dvh] overflow-y-auto">
                <p className="text-xs text-[#4F362B] leading-relaxed">
                  Cadastre a <strong>Senha Digital</strong> (digital, Face ID ou PIN do seu aparelho) em qualquer uma das suas contas autorizadas de desenvolvedor. Não existe um sensor desenhado na página: ao ativar abaixo em uma aba normal do navegador, o próprio celular ou computador abre a confirmação oficial de biometria.
                </p>

                {/* Account selector across all 3 authorized developer emails */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Conta vinculada do desenvolvedor
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {AUTHORIZED_DEVELOPER_EMAILS.map((email) => {
                      const active =
                        selectedDevBiometricEmail.toLowerCase() === email.toLowerCase();
                      return (
                        <button
                          key={email}
                          type="button"
                          disabled={devBiometricBusy}
                          onClick={() => setSelectedDevBiometricEmail(email)}
                          className={`min-h-[40px] px-3 py-2 rounded-lg border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-[#2D1C15] text-[#FAF6EA] border-[#2D1C15]'
                              : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#F3ECDC]'
                          }`}
                        >
                          <span className="truncate">{email}</span>
                          {active && (
                            <span className="text-[10px] uppercase tracking-wider text-[#F0B41E] shrink-0">
                              Selecionada
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(!devBiometricSupported || devInEmbeddedIframe || devBiometricNeedsTab) && (
                  <div className="rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 p-4 space-y-3 text-xs text-[#4F362B]">
                    <div className="space-y-1">
                      <p className="font-bold text-[#2D1C15]">
                        {devInEmbeddedIframe || devBiometricNeedsTab
                          ? 'Passo único para liberar sua digital'
                          : 'Biometria indisponível nesta janela'}
                      </p>
                      <p className="leading-relaxed">
                        {devInEmbeddedIframe || devBiometricNeedsTab
                          ? 'Você está vendo o app dentro da janela de prévia do editor. Por segurança do celular/navegador, o leitor de digital só abre quando o painel está em uma aba própria (tela cheia).'
                          : 'Este navegador não liberou biometria nesta janela. Abra o painel em uma aba própria do Chrome ou Safari com HTTPS.'}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <a
                        href={standaloneDevBiometricUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 w-full transition-colors"
                      >
                        <ExternalLink className="w-4 h-4 text-[#F0B41E] shrink-0" />
                        <span>Abrir Painel Dev em Aba Direta</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => void handleCopyStandaloneDevBiometricUrl()}
                        className="min-h-[42px] px-3.5 rounded-[3px] bg-[#FAF6EA] hover:bg-[#F3ECDC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 w-full transition-colors"
                      >
                        {devBiometricLinkCopied ? (
                          <>
                            <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                            <span>Link Copiado! Cole no Chrome ou Safari</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                            <span>Copiar Link para Abrir no Navegador</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {devBiometricFeedback && (
                  <div
                    role="status"
                    className={`rounded-lg border p-3 text-xs font-semibold ${
                      devBiometricFeedback.ok
                        ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                        : 'bg-red-50 border-red-300 text-red-800'
                    }`}
                  >
                    {devBiometricFeedback.text}
                  </div>
                )}

                {devBiometricSupported && !devInEmbeddedIframe && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={devBiometricBusy}
                      onClick={() => void handleRegisterDevBiometric()}
                      className="btn-quiet-primary w-full min-h-[46px] px-4 flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-wider disabled:opacity-60"
                    >
                      <Fingerprint className="w-4 h-4" />
                      <span>
                        {devBiometricBusy
                          ? 'Aguardando biometria...'
                          : `Ativar Digital para ${selectedDevBiometricEmail}`}
                      </span>
                    </button>

                    {(devBiometricAlreadyRegistered || devBiometricPasskeys.length > 0) && (
                      <button
                        type="button"
                        disabled={devBiometricBusy}
                        onClick={() =>
                          void handleRegisterDevBiometric({ allowReplace: true })
                        }
                        className="w-full min-h-[42px] px-4 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F3ECDC] border border-[#2D1C15]/18 text-[#2D1C15] flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider disabled:opacity-60 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#3E482A]" />
                        <span>Substituir / Recadastrar Digital</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="space-y-2 pt-1 border-t border-[#2D1C15]/10">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                      Aparelhos em {selectedDevBiometricEmail} ({devBiometricPasskeys.length})
                    </span>
                    {devBiometricLoading && (
                      <RefreshCw className="w-3.5 h-3.5 text-[#3E482A] animate-spin" />
                    )}
                  </div>

                  {!devBiometricLoading && devBiometricPasskeys.length === 0 ? (
                    <p className="text-xs text-[#6B4D3E] bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-3">
                      Nenhuma Senha Digital cadastrada nesta conta ainda.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {devBiometricPasskeys.map((cred) => (
                        <div
                          key={cred.credentialId}
                          className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#2D1C15] truncate">
                              {cred.deviceLabel}
                            </p>
                            <p className="text-[10.5px] text-[#6B4D3E]">
                              Cadastrado em{' '}
                              {new Date(cred.createdAtMs).toLocaleDateString('pt-BR')}
                              {cred.lastUsedAtMs
                                ? ` · Último uso: ${new Date(
                                    cred.lastUsedAtMs
                                  ).toLocaleDateString('pt-BR')}`
                                : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={devBiometricBusy}
                            onClick={() => void handleRemoveDevBiometric(cred.credentialId)}
                            aria-label={`Remover Senha Digital de ${cred.deviceLabel}`}
                            className="min-h-[40px] min-w-[40px] rounded-md text-[#6B4D3E] hover:text-red-700 hover:bg-red-50 flex items-center justify-center shrink-0 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
