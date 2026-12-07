import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BadgeCheck,
  BellRing,
  Bookmark,
  BookOpen,
  Calculator,
  Check,
  ChefHat,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  Flame,
  GraduationCap,
  Home,
  Images,
  LayoutTemplate,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Megaphone,
  NotebookPen,
  Package,
  PauseCircle,
  Pencil,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  UtensilsCrossed,
  Volume2,
  Wallet,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { MotorcycleIcon } from '../MotorcycleIcon';
import { SmartSearchModal } from '../SmartSearchModal';
import {
  CashierToolsModal,
  type CashierToolMode,
  type NotesScopeTab,
  type TeamNotesMemberOption,
  type TeamNotesStaffContext,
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
import {
  frameAndHighlightElement,
  frameElementAtTop,
  frameScreenTop,
} from '../../utils/uiAutomation';
import type { SafetyModuleId } from '../../data/safetyAndHealingManual';
import {
  SUPPLY_MIN_ALERTS_EVENT,
  isSupplyBelowMin,
  loadSupplyMinAlertsEnabled,
} from '../../data/suppliesCatalog';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../../firebase';
import {
  CompletedOrder,
  Courier,
  DeliveryFeeAuditLog,
  DeliveryFeeOverride,
  DeliveryLocation,
  DeliveryZone,
  DeveloperRuntimeConfig,
  DishOption,
  DishSuggestion,
  FinancialEntry,
  MenuItemRecord,
  PortionItem,
  PratoDiaSchedule,
  SiteCmsConfig,
  StaffInvite,
  StaffMember,
  StoreSettings,
  SupplyItem,
  TeamNotice,
} from '../../types/order';
import {
  resolveStaffProfile,
  seedDefaultsIfAdmin,
  seedDefaultSuppliesIfEmpty,
  subscribeAllDishSuggestions,
  subscribeCouriers,
  subscribeDeliveryFeeLogs,
  subscribeDeliveryFeeOverrides,
  subscribeDishCostSheets,
  subscribeFinancialEntries,
  subscribeOrdersForStaff,
  subscribeStaffInvites,
  subscribeStaffMembers,
  subscribeSupplyItems,
  subscribeTeamNotices,
  saveOfficialCredential,
  updateOrderWorkflow,
  updateStaffMember,
} from '../../services/firestoreService';
import {
  loadTeamNoticeChimeEnabled,
  playTeamNoticeChime,
  saveTeamNoticeChimeEnabled,
} from '../../utils/counterOperationalPrefs';
import {
  fetchWebhookPixUpdates,
  registerPendingPixOrderForWebhook,
} from '../../services/pixVerificationService';
import { loadLocalSnapshot } from '../../services/offlineDb';
import {
  clearWorkboxOrdersCache,
  readWorkboxOrdersCache,
  readWorkboxSuppliesCache,
  writeWorkboxOrdersCache,
  writeWorkboxSuppliesCache,
} from '../../utils/workboxDataCache';
import { OrdersAndWhatsappTab } from './OrdersAndWhatsappTab';
import { KitchenPanelTab, KdsRestockAlert } from './KitchenPanelTab';
import { usePixArrivalNarrator } from '../../hooks/usePixArrivalNarrator';
import { formatBRL, getTodayDateKey } from '../../data/catalog';
import { getRioNowParts } from '../../utils/sundaySchedule';
import {
  BiometricEnvironmentDiagnostic,
  BiometricPasskeySummary,
  fetchBiometricStatus,
  getStandaloneBiometricUrl,
  inspectBiometricEnvironment,
  isBiometricPasskeySupported,
  isRunningInsideIframe,
  loginWithStaffBiometricPasskey,
  registerStaffBiometricPasskey,
  removeBiometricPasskey,
} from '../../utils/biometricPasskey';
import {
  getActiveStorefrontShift,
  resolveEffectiveItemStock,
} from '../../utils/shiftStock';
import { PortalAccordionSection } from './PortalAccordionSection';
import {
  PortalAccordionSearchIndexItem,
  PortalGlobalSearchBar,
  computePortalAccordionMatches,
} from './PortalGlobalSearchBar';
import {
  ShiftStockEventRecord,
  appendShiftStockEvents,
  clearShiftStockEvents,
  loadShiftStockEvents,
} from '../../utils/shiftStockEventsLog';
import {
  WorkerCredentialData,
  WorkerCredentialModal,
} from './WorkerCredentialModal';
import {
  PortalReadingScale,
  VisualAccessibilityMenu,
  readStoredPortalReadingScale,
  savePortalReadingScale,
  usePortalLayoutMode,
} from './PortalReadingBar';
import { useAppTheme } from '../../utils/appTheme';
import type { AcademyModuleId } from '../../data/kitchenAcademyCourse';
import { isAuthorizedDeveloperEmail } from '../../data/developer';
import type { OperationalManualAudience } from '../../data/operationalManuals';
import { useScreenCaptureGuard } from '../../hooks/useScreenCaptureGuard';
import {
  PlainPortugueseDiagnostic,
  translateAppErrorToPortuguese,
} from '../../utils/errorTranslator';
import {
  isAlanCredentialHolder,
  isJulioCredentialHolder,
  isWalterCredentialHolder,
  resolveCanonicalHolderName,
  resolveOrderedJobTitlesForHolder,
} from '../../utils/credentialCnhDefaults';
import {
  CANONICAL_ALAN_CRED_ID,
  CANONICAL_JULIO_CRED_ID,
  CANONICAL_WALTER_CRED_ID,
} from './GerenciadorCredenciais';
import {
  DeviceSavedStaffAccount,
  forgetDeviceStaffAccount,
  normalizeEmailList,
  normalizePhoneList,
  readDeviceSavedStaffAccounts,
  rememberDeviceStaffAccount,
  tryStoreBrowserPasswordCredential,
} from '../../utils/staffDirectoryMatch';
import { ShiftClosingSummaryModal } from './ShiftClosingSummaryModal';
import { PratoDiaQuickSpotlightBar } from './PratoDiaQuickSpotlightBar';
import { countAllPausedItems } from './QuickPauseMenuModal';
import type { QuickGuideRoleId } from './RoleQuickGuideModal';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

async function retryDynamicImport<T>(factory: () => Promise<T>): Promise<T> {
  try {
    return await factory();
  } catch (firstErr) {
    await new Promise((resolve) => window.setTimeout(resolve, 400));
    try {
      return await factory();
    } catch {
      const msg = firstErr instanceof Error ? firstErr.message : String(firstErr || '');
      const isChunkFetchError =
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Importing a module script failed') ||
        msg.includes('Loading chunk');
      if (isChunkFetchError && typeof window !== 'undefined') {
        const reloadKey = 'farofa_chunk_reload_once_v1';
        try {
          const lastReload = Number(window.sessionStorage.getItem(reloadKey) || '0');
          if (Date.now() - lastReload > 15_000) {
            window.sessionStorage.setItem(reloadKey, String(Date.now()));
            window.location.reload();
            return new Promise<T>(() => {});
          }
        } catch {
          // ignore sessionStorage failure
        }
      }
      throw firstErr;
    }
  }
}

const DeliveryDispatchTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./DeliveryDispatchTab').then((m) => ({
      default: m.DeliveryDispatchTab,
    }))
  )
);
const FinancialReportsTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./FinancialReportsTab').then((m) => ({
      default: m.FinancialReportsTab,
    }))
  )
);
const ManagementVolumeDashboard = React.lazy(() =>
  retryDynamicImport(() =>
    import('./ManagementVolumeDashboard').then((m) => ({
      default: m.ManagementVolumeDashboard,
    }))
  )
);
const CareerAndSuppliersTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./CareerAndSuppliersTab').then((m) => ({
      default: m.CareerAndSuppliersTab,
    }))
  )
);
const AdminCatalogTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./AdminControlTabs').then((m) => ({
      default: m.AdminCatalogTab,
    }))
  )
);
const AdminSettingsTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./AdminControlTabs').then((m) => ({
      default: m.AdminSettingsTab,
    }))
  )
);
const AdminZonesTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./AdminDeliveryZonesTab').then((m) => ({
      default: m.AdminZonesTab,
    }))
  )
);
const AdminCmsTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./AdminCmsTab').then((m) => ({
      default: m.AdminCmsTab,
    }))
  )
);
const AdminSuppliesTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./AdminSuppliesTab').then((m) => ({
      default: m.AdminSuppliesTab,
    }))
  )
);
const SystemDiagnosticsPanel = React.lazy(() =>
  retryDynamicImport(() =>
    import('./SystemDiagnosticsPanel').then((m) => ({
      default: m.SystemDiagnosticsPanel,
    }))
  )
);
const AdminMarketingKitTab = React.lazy(() =>
  retryDynamicImport(() =>
    import('./AdminMarketingKitTab').then((m) => ({
      default: m.AdminMarketingKitTab,
    }))
  )
);
const UnifiedMediaGallery = React.lazy(() =>
  retryDynamicImport(() =>
    import('./UnifiedMediaGallery').then((m) => ({
      default: m.UnifiedMediaGallery,
    }))
  )
);
const QuickPauseMenuModal = React.lazy(() =>
  retryDynamicImport(() =>
    import('./QuickPauseMenuModal').then((m) => ({
      default: m.QuickPauseMenuModal,
    }))
  )
);
const KitchenAcademyModal = React.lazy(() =>
  retryDynamicImport(() =>
    import('./KitchenAcademyModal').then((m) => ({
      default: m.KitchenAcademyModal,
    }))
  )
);
const SafetyAndHealingManualModal = React.lazy(() =>
  retryDynamicImport(() =>
    import('./SafetyAndHealingManualModal').then((m) => ({
      default: m.SafetyAndHealingManualModal,
    }))
  )
);
const OperationalManualsModal = React.lazy(() =>
  retryDynamicImport(() =>
    import('./OperationalManualsModal').then((m) => ({
      default: m.OperationalManualsModal,
    }))
  )
);
const PixArrivalNarratorModal = React.lazy(() =>
  retryDynamicImport(() =>
    import('./PixArrivalNarratorModal').then((m) => ({
      default: m.PixArrivalNarratorModal,
    }))
  )
);
const VoiceStudioModal = React.lazy(() =>
  retryDynamicImport(() =>
    import('./VoiceStudioPanel').then((m) => ({
      default: m.VoiceStudioModal,
    }))
  )
);
const RoleQuickGuideModal = React.lazy(() =>
  retryDynamicImport(() =>
    import('./RoleQuickGuideModal').then((m) => ({
      default: m.RoleQuickGuideModal,
    }))
  )
);

const PEAK_MODE_STORAGE_KEY = 'farofa_admin_peak_mode_v1';
const PEAK_OPERATIONAL_TABS: readonly ManagementTabId[] = [
  'pedidos',
  'cozinha',
  'entregas',
];

type ManagementTabId =
  | 'pedidos'
  | 'cozinha'
  | 'entregas'
  | 'financeiro'
  | 'valor'
  | 'carreira'
  | 'insumos'
  | 'cardapio'
  | 'bairros'
  | 'cms'
  | 'divulgacao'
  | 'galeria'
  | 'sugestoes'
  | 'config';

interface ManagementPortalProps {
  storeSettings: StoreSettings;
  runtimeConfig?: DeveloperRuntimeConfig;
  menuItems: MenuItemRecord[];
  pratoDiaSchedules: PratoDiaSchedule[];
  siteCms: SiteCmsConfig;
  dishesCatalog: DishOption[];
  portionsCatalog: PortionItem[];
  deliveryZones: DeliveryZone[];
  deliveryLocations: DeliveryLocation[];
  isOnline: boolean;
  pendingSyncCount: number;
  adminUnlocked?: boolean;
  staffLoginHint?: string | null;
  serverStaffSession?: StaffMember | null;
  onServerStaffSessionChange?: (profile: StaffMember | null) => void;
  onTriggerSync: () => Promise<void>;
  onOpenHome?: () => void;
  onBackToStore: () => void;
  onEnterStorefrontEdit?: () => void;
  onLogoutAdmin?: () => void;
}

export const ManagementPortal: React.FC<ManagementPortalProps> = ({
  storeSettings,
  runtimeConfig,
  menuItems,
  pratoDiaSchedules,
  siteCms,
  dishesCatalog,
  portionsCatalog,
  deliveryZones,
  deliveryLocations,
  isOnline,
  pendingSyncCount,
  adminUnlocked = false,
  staffLoginHint = null,
  serverStaffSession = null,
  onServerStaffSessionChange,
  onTriggerSync,
  onOpenHome,
  onBackToStore,
  onEnterStorefrontEdit,
  onLogoutAdmin,
}) => {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authLoading, setAuthLoading] = useState(true);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [firebaseStaffProfile, setFirebaseStaffProfile] = useState<StaffMember | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginIdentifier, setLoginIdentifier] = useState(() => {
    if (staffLoginHint) return staffLoginHint;
    return readDeviceSavedStaffAccounts()[0]?.primaryIdentifier || '';
  });
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberDeviceLogin, setRememberDeviceLogin] = useState(true);
  const [passwordLoginLoading, setPasswordLoginLoading] = useState(false);
  const [deviceSavedAccounts, setDeviceSavedAccounts] = useState<DeviceSavedStaffAccount[]>(
    () => readDeviceSavedStaffAccounts()
  );
  const loginPasswordInputRef = useRef<HTMLInputElement | null>(null);
  const [supplyMinAlertsEnabled, setSupplyMinAlertsEnabled] = useState<boolean>(
    () => loadSupplyMinAlertsEnabled()
  );

  useEffect(() => {
    const syncAlerts = () =>
      setSupplyMinAlertsEnabled(loadSupplyMinAlertsEnabled());
    window.addEventListener(SUPPLY_MIN_ALERTS_EVENT, syncAlerts);
    window.addEventListener('storage', syncAlerts);
    return () => {
      window.removeEventListener(SUPPLY_MIN_ALERTS_EVENT, syncAlerts);
      window.removeEventListener('storage', syncAlerts);
    };
  }, []);

  const rawStaffProfile = firebaseStaffProfile || serverStaffSession || null;
  const staffProfile = useMemo<StaffMember | null>(() => {
    if (!rawStaffProfile) return null;
    const cleanEmail = String(rawStaffProfile.email || '').trim().toLowerCase();
    if (
      cleanEmail &&
      isAuthorizedDeveloperEmail(cleanEmail) &&
      (rawStaffProfile.uid === 'owner-session' || /walter\s+lopes/i.test(rawStaffProfile.name || ''))
    ) {
      return {
        ...rawStaffProfile,
        uid: rawStaffProfile.uid === 'owner-session' ? `dev-${cleanEmail}` : rawStaffProfile.uid,
        name: 'Julio Cesar Araujo Miceli',
        jobTitle: 'Arquiteto de Produtos e Serviços',
      };
    }
    return rawStaffProfile;
  }, [rawStaffProfile]);

  const [orders, setOrders] = useState<CompletedOrder[]>([]);
  const [ordersHydrating, setOrdersHydrating] = useState(true);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>([]);
  const [supplyItems, setSupplyItems] = useState<SupplyItem[]>([]);
  const [suppliesHydrating, setSuppliesHydrating] = useState(true);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [staffInvites, setStaffInvites] = useState<StaffInvite[]>([]);
  const [feeAuditLogs, setFeeAuditLogs] = useState<DeliveryFeeAuditLog[]>([]);
  const [deliveryFeeOverrides, setDeliveryFeeOverrides] = useState<DeliveryFeeOverride[]>([]);
  const [dishSuggestions, setDishSuggestions] = useState<DishSuggestion[]>([]);
  const [activeTab, setActiveTab] = useState<ManagementTabId | null>(null);
  const [admBookmarkedTabs, setAdmBookmarkedTabs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('farofa_adm_bookmarked_tabs_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const toggleAdmTabBookmark = (tabId: string) => {
    setAdmBookmarkedTabs((prev) => {
      const next = prev.includes(tabId)
        ? prev.filter((id) => id !== tabId)
        : [...prev, tabId];
      try {
        localStorage.setItem('farofa_adm_bookmarked_tabs_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };
  const [activeAdmGroup, setActiveAdmGroup] = useState<
    'operacao' | 'fluxo' | 'loja' | 'oficina'
  >('operacao');
  const [careerPresentationNonce, setCareerPresentationNonce] = useState(0);
  const [marketingInitialSection, setMarketingInitialSection] = useState<{
    section: '' | 'mkt-sec-sugestoes' | 'mkt-sec-panfleto-a2' | 'mkt-sec-cartao-whatsapp' | 'mkt-sec-qrcode';
    nonce: number;
  }>({ section: '', nonce: 0 });
  const [cmsInitialSubTab, setCmsInitialSubTab] = useState<{
    tab: 'loja' | 'textos' | 'arroz' | 'guarnicao' | 'acompanhamentos' | 'campos';
    nonce: number;
  }>({ tab: 'loja', nonce: 0 });
  const [catalogInitialSubView, setCatalogInitialSubView] = useState<{
    view: 'itens' | 'farofa_sub' | 'pausar' | 'prato_dia' | 'novo' | 'enquadrar' | 'galeria' | 'todos';
    nonce: number;
  }>({ view: 'itens', nonce: 0 });
  const [zonesInitialSubView, setZonesInitialSubView] = useState<{
    view: 'bairros' | 'locais' | 'empresas' | 'compartilhada' | 'beneficios' | 'todos';
    nonce: number;
  }>({ view: 'bairros', nonce: 0 });
  const [portalReadingScale, setPortalReadingScale] = useState<PortalReadingScale>(() =>
    readStoredPortalReadingScale()
  );
  const [portalTheme, setPortalTheme] = useAppTheme();
  const [portalToast, setPortalToast] = useState<{
    id: number;
    title: string;
    detail?: string;
  } | null>(null);
  const portalToastTimerRef = useRef<number | null>(null);

  const notifyItemReactivated = (itemName: string, detail?: string) => {
    setPortalToast({
      id: Date.now(),
      title: `"${itemName}" voltou a ficar ativo no cardápio`,
      detail:
        detail ||
        'Verifique o estoque físico na cozinha para manter a venda sincronizada.',
    });
    if (portalToastTimerRef.current !== null) {
      window.clearTimeout(portalToastTimerRef.current);
    }
    portalToastTimerRef.current = window.setTimeout(() => {
      setPortalToast(null);
      portalToastTimerRef.current = null;
    }, 5200);
  };

  const [kdsRestockAlerts, setKdsRestockAlerts] = useState<KdsRestockAlert[]>([]);
  const [shiftStockEvents, setShiftStockEvents] = useState<ShiftStockEventRecord[]>(() =>
    loadShiftStockEvents()
  );
  const [portalGlobalQuery, setPortalGlobalQuery] = useState('');
  const prevMenuAvailabilityRef = useRef<
    Map<string, { active: boolean; stock: number | undefined }>
  >(new Map());
  const menuAvailabilitySeededRef = useRef(false);

  // Real-time Firestore catalog watcher: logs stockouts/pauses/restocks and syncs KDS alerts
  useEffect(() => {
    if (menuItems.length === 0) return;
    const shift = getActiveStorefrontShift();
    const prevMap = prevMenuAvailabilityRef.current;

    if (!menuAvailabilitySeededRef.current) {
      menuItems.forEach((item) => {
        prevMap.set(item.id, {
          active: item.active !== false,
          stock: resolveEffectiveItemStock(item, shift),
        });
      });
      menuAvailabilitySeededRef.current = true;
      return;
    }

    const now = Date.now();
    const timeLabel = new Date(now).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newlyAvailable: KdsRestockAlert[] = [];
    const loggedEvents: ShiftStockEventRecord[] = [];

    menuItems.forEach((item) => {
      const currentActive = item.active !== false;
      const currentStock = resolveEffectiveItemStock(item, shift);
      const prev = prevMap.get(item.id);

      if (prev) {
        const wasUnavailable = !prev.active || prev.stock === 0;
        const isNowAvailable =
          currentActive && (currentStock === undefined || currentStock > 0);

        if (wasUnavailable && isNowAvailable) {
          const reason = prev.stock === 0 && prev.active ? 'reabastecido' : 'reativado';
          newlyAvailable.push({
            id: `${item.id}-${now}`,
            itemId: item.id,
            itemName: item.name,
            category: item.category,
            newQuantity: currentStock,
            reason,
            detectedAtMs: now,
          });
          loggedEvents.push({
            id: `ev-${item.id}-${now}-${reason}`,
            itemId: item.id,
            itemName: item.name,
            category: item.category,
            eventType: reason,
            timestampMs: now,
            timeLabel,
            quantityAfter: currentStock,
          });
        } else if (prev.active && !currentActive) {
          loggedEvents.push({
            id: `ev-${item.id}-${now}-pausado`,
            itemId: item.id,
            itemName: item.name,
            category: item.category,
            eventType: 'pausado',
            timestampMs: now,
            timeLabel,
            quantityAfter: currentStock,
          });
        } else if (
          currentActive &&
          prev.stock !== undefined &&
          prev.stock > 0 &&
          currentStock === 0
        ) {
          loggedEvents.push({
            id: `ev-${item.id}-${now}-esgotou`,
            itemId: item.id,
            itemName: item.name,
            category: item.category,
            eventType: 'esgotou',
            timestampMs: now,
            timeLabel,
            quantityAfter: 0,
          });
        }
      }

      prevMap.set(item.id, { active: currentActive, stock: currentStock });
    });

    if (loggedEvents.length > 0) {
      setShiftStockEvents(appendShiftStockEvents(loggedEvents));
    }

    if (newlyAvailable.length > 0) {
      const TEN_MIN_MS = 10 * 60 * 1000;
      setKdsRestockAlerts((prev) => {
        const freshPrev = prev.filter(
          (a) =>
            now - a.detectedAtMs < TEN_MIN_MS &&
            !newlyAvailable.some((n) => n.itemId === a.itemId)
        );
        return [...newlyAvailable, ...freshPrev].slice(0, 8);
      });
    }
  }, [menuItems]);

  useEffect(() => {
    return () => {
      if (portalToastTimerRef.current !== null) {
        window.clearTimeout(portalToastTimerRef.current);
      }
    };
  }, []);

  const [portalLayoutMode, setPortalLayoutMode] = usePortalLayoutMode();
  const [portalFocusMode, setPortalFocusMode] = useState(false);
  const [showManualsModal, setShowManualsModal] = useState(false);
  const [manualInitialSearchQuery, setManualInitialSearchQuery] = useState('');
  const [showSafetyManualModal, setShowSafetyManualModal] = useState(false);
  const [safetyInitialModule, setSafetyInitialModule] =
    useState<SafetyModuleId>('socorros');
  const [safetyInitialSearchQuery, setSafetyInitialSearchQuery] = useState('');
  const [showPixNarratorModal, setShowPixNarratorModal] = useState(false);
  const [showVoiceStudioModal, setShowVoiceStudioModal] = useState(false);
  const [showAcademyModal, setShowAcademyModal] = useState(false);
  const [academyInitialModule, setAcademyInitialModule] =
    useState<AcademyModuleId>('higienizacao');
  const [academyInitialSearchQuery, setAcademyInitialSearchQuery] = useState('');
  const [showAdminSearchModal, setShowAdminSearchModal] = useState(false);
  const [cashierModalTool, setCashierModalTool] = useState<CashierToolMode | null>(null);
  const [notesInitialTab, setNotesInitialTab] = useState<NotesScopeTab>('pessoal');
  const [teamNotices, setTeamNotices] = useState<TeamNotice[]>([]);
  const [teamNoticeChimeEnabled, setTeamNoticeChimeEnabled] = useState<boolean>(() =>
    loadTeamNoticeChimeEnabled()
  );
  const [incomingTeamNoticeToast, setIncomingTeamNoticeToast] = useState<{
    id: string;
    authorName: string;
    text: string;
    isDirect?: boolean;
  } | null>(null);
  const teamNoticeChimeEnabledRef = useRef(teamNoticeChimeEnabled);
  const enableOrderSoundFxRef = useRef(runtimeConfig?.enableOrderSoundFx !== false);
  const knownTeamNoticeIdsRef = useRef<Set<string>>(new Set());
  const teamNoticesBootstrappedRef = useRef(false);
  const incomingTeamToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    teamNoticeChimeEnabledRef.current = teamNoticeChimeEnabled;
  }, [teamNoticeChimeEnabled]);

  useEffect(() => {
    enableOrderSoundFxRef.current = runtimeConfig?.enableOrderSoundFx !== false;
  }, [runtimeConfig?.enableOrderSoundFx]);

  useEffect(() => {
    return () => {
      if (incomingTeamToastTimerRef.current !== null) {
        window.clearTimeout(incomingTeamToastTimerRef.current);
      }
    };
  }, []);

  const handleToggleTeamChime = () => {
    setTeamNoticeChimeEnabled((prev) => {
      const next = !prev;
      saveTeamNoticeChimeEnabled(next);
      if (next && runtimeConfig?.enableOrderSoundFx !== false) {
        playTeamNoticeChime();
      }
      return next;
    });
  };

  const currentTeamAuthUid = user?.uid?.trim() || staffProfile?.uid || '';
  const teamStaffContext = useMemo<TeamNotesStaffContext | undefined>(() => {
    if (!staffProfile) return undefined;
    return {
      uid: currentTeamAuthUid,
      name: staffProfile.name || user?.displayName || 'Equipe',
      isAdmin: staffProfile.role === 'admin',
      canWrite: Boolean(user?.uid && user?.emailVerified),
    };
  }, [staffProfile, currentTeamAuthUid, user?.displayName, user?.uid, user?.emailVerified]);

  const teamMemberOptions = useMemo<TeamNotesMemberOption[]>(() => {
    return staffMembers
      .filter((m) => m.active !== false && m.uid && m.uid !== currentTeamAuthUid)
      .map((m) => ({
        uid: m.uid,
        name: m.name || m.email || 'Equipe',
        role: m.role === 'admin' ? 'admin' : 'funcionario',
        jobTitle: m.jobTitle,
      }));
  }, [staffMembers, currentTeamAuthUid]);

  const activeDeliveryOrdersForNotes = useMemo(() => {
    return orders.filter(
      (o) =>
        o.workflowStatus === 'saiu_entrega' &&
        o.serviceType === 'entregar'
    );
  }, [orders]);

  const activeCustomerOrdersForNotes = useMemo(() => {
    const priority: Record<string, number> = {
      saiu_entrega: 0,
      pronto: 1,
      em_preparo: 2,
      novo: 3,
      entregue: 4,
    };
    const todayKey = getTodayDateKey();
    return orders
      .filter((o) => {
        if (o.workflowStatus === 'cancelado') return false;
        if (o.workflowStatus !== 'entregue') return true;
        return o.dateKey === todayKey;
      })
      .sort((a, b) => {
        const pa = priority[a.workflowStatus || 'novo'] ?? 5;
        const pb = priority[b.workflowStatus || 'novo'] ?? 5;
        if (pa !== pb) return pa - pb;
        return (b.createdAtMs || 0) - (a.createdAtMs || 0);
      })
      .slice(0, 30);
  }, [orders]);

  const unreadTeamNoticesCount = useMemo(() => {
    if (!currentTeamAuthUid) return 0;
    return teamNotices.filter((n) => {
      if (n.authorUid === currentTeamAuthUid) return false;
      if (
        n.targetMode === 'direct' &&
        !(Array.isArray(n.targetUids) && n.targetUids.includes(currentTeamAuthUid))
      ) {
        return false;
      }
      return !(
        Array.isArray(n.ackedByUids) && n.ackedByUids.includes(currentTeamAuthUid)
      );
    }).length;
  }, [teamNotices, currentTeamAuthUid]);

  const openNotesModal = (preferredTab?: NotesScopeTab) => {
    const targetTab: NotesScopeTab =
      preferredTab || (unreadTeamNoticesCount > 0 ? 'equipe' : 'pessoal');
    setNotesInitialTab(targetTab);
    setCashierModalTool('notas');
    setIncomingTeamNoticeToast(null);
  };
  const [profitSimulationTopic, setProfitSimulationTopic] = useState<string | null>(null);
  const [showQuickPauseModal, setShowQuickPauseModal] = useState(false);
  const [showCheckupModal, setShowCheckupModal] = useState(false);
  const [showMyCredentialModal, setShowMyCredentialModal] = useState(false);
  const [showQuickGuideModal, setShowQuickGuideModal] = useState(false);
  const [showShiftClosingModal, setShowShiftClosingModal] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const biometricSupported = useMemo(() => isBiometricPasskeySupported(), []);
  const [biometricLoginLoading, setBiometricLoginLoading] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [biometricActionBusy, setBiometricActionBusy] = useState(false);
  const [biometricPasskeys, setBiometricPasskeys] = useState<BiometricPasskeySummary[]>([]);
  const [biometricFeedback, setBiometricFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [rioClockParts, setRioClockParts] = useState(() => getRioNowParts());
  const [closingReminderDismissed, setClosingReminderDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return (
        window.localStorage.getItem(
          `farofa_1445_closing_dismissed_${getTodayDateKey()}`
        ) === '1'
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRioClockParts(getRioNowParts());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!showBiometricModal) return;
    let cancelled = false;
    const unlockScroll = lockBodyScroll();

    const loadStatus = async () => {
      setBiometricLoading(true);
      setBiometricFeedback(null);
      setBiometricNeedsTab(false);
      setBiometricAlreadyRegistered(false);
      try {
        const idToken = user ? await user.getIdToken().catch(() => null) : null;
        const result = await fetchBiometricStatus(idToken);
        if (!cancelled) {
          setBiometricPasskeys(result.credentials);
        }
      } finally {
        if (!cancelled) setBiometricLoading(false);
      }
    };
    void loadStatus();

    return () => {
      cancelled = true;
      unlockScroll();
    };
  }, [showBiometricModal, user]);

  useEffect(() => {
    if (!showBiometricModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !biometricActionBusy) {
        setShowBiometricModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBiometricModal, biometricActionBusy]);
  const [peakMode, setPeakMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(PEAK_MODE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const courierAutoOpenedRef = useRef(false);
  const [orderHistoryLimit, setOrderHistoryLimit] = useState<250 | 750 | 2000>(250);
  const [lastDiagnosticError, setLastDiagnosticError] =
    useState<PlainPortugueseDiagnostic | null>(null);
  const [activeManualAudience, setActiveManualAudience] =
    useState<OperationalManualAudience>('funcionarios');
  const [prefillLocation, setPrefillLocation] = useState<{
    street: string;
    neighborhood: string;
    nonce: number;
  } | null>(null);
  const seededRef = useRef(false);

  const isSubscriptionSuspendedForUser = Boolean(
    runtimeConfig?.subscriptionSuspended &&
      !isAuthorizedDeveloperEmail(user?.email)
  );

  const pixNarrator = usePixArrivalNarrator({
    active: Boolean(staffProfile),
    currentUser: user,
    defaultHolderName: storeSettings.pixHolder || 'Walter Lopes Viana Junior',
  });

  // Lock body scroll & support ESC close when Check-up modal is open
  useEffect(() => {
    if (!showCheckupModal) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowCheckupModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showCheckupModal]);

  // Global Ctrl+K / Cmd+K shortcut to open Admin Smart Search
  useEffect(() => {
    if (!staffProfile || isSubscriptionSuspendedForUser) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        typeof event.key === 'string' &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        setShowAdminSearchModal((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [staffProfile, isSubscriptionSuspendedForUser]);

  // Hydrate offline snapshots immediately from Workbox SWR Cache + IndexedDB
  useEffect(() => {
    readWorkboxOrdersCache()
      .then((d) => {
        if (d) setOrders(d);
      })
      .finally(() => {
        setOrdersHydrating(false);
      });
    loadLocalSnapshot<Courier[]>('couriers').then((d) => {
      if (d) setCouriers(d);
    });
    loadLocalSnapshot<FinancialEntry[]>('financial_entries').then((d) => {
      if (d) setFinancialEntries(d);
    });
    readWorkboxSuppliesCache()
      .then((d) => {
        if (d) setSupplyItems(d);
      })
      .finally(() => {
        setSuppliesHydrating(false);
      });
  }, []);

  useEffect(() => {
    const handleOrdersReset = () => {
      setOrders([]);
      setFinancialEntries([]);
      void clearWorkboxOrdersCache();
    };
    window.addEventListener('farofa:orders-reset', handleOrdersReset);
    return () => window.removeEventListener('farofa:orders-reset', handleOrdersReset);
  }, []);

  const handleOrdersRemovedLocally = (removedIds: string[]) => {
    if (removedIds.length === 0) return;
    const removedSet = new Set(removedIds);
    setOrders((prev) => {
      const next = prev.filter((o) => !o.id || !removedSet.has(o.id));
      void writeWorkboxOrdersCache(next);
      return next;
    });
  };

  // Auth listener + RBAC profile check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser) {
        setFirebaseStaffProfile(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      try {
        const profile = await resolveStaffProfile(nextUser);
        setFirebaseStaffProfile(profile);
        if (profile) {
          const updatedSaved = rememberDeviceStaffAccount({
            id: profile.uid,
            name: profile.name,
            jobTitle: profile.jobTitle || (profile.role === 'admin' ? 'ADM' : 'Equipe'),
            primaryIdentifier: profile.email || nextUser.email || '',
            emails: normalizeEmailList(profile.email || nextUser.email, profile.additionalEmails),
            phones: normalizePhoneList(profile.phone, profile.additionalPhones),
            role: profile.role,
          });
          setDeviceSavedAccounts(updatedSaved);
        }
        if (profile?.role === 'admin' && !seededRef.current) {
          seededRef.current = true;
          await seedDefaultsIfAdmin(nextUser);
          await seedDefaultSuppliesIfEmpty();
        }
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Falha ao validar perfil.'
        );
        setFirebaseStaffProfile(null);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const isAdmin = staffProfile?.role === 'admin';
  const isOwnerOrDeveloperAccount = useMemo(() => {
    const emailCandidates = [user?.email, staffProfile?.email]
      .filter((v): v is string => Boolean(v && v.trim()))
      .map((v) => v.trim().toLowerCase());
    const ownerSet = new Set(
      ['walterjr.viana10@gmail.com', ...(storeSettings.ownerEmails || [])]
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
    );
    if (
      emailCandidates.some(
        (e) => ownerSet.has(e) || isAuthorizedDeveloperEmail(e)
      )
    ) {
      return true;
    }
    return (
      staffProfile?.uid === 'owner-session' ||
      /walter\s+lopes/i.test(staffProfile?.name || '')
    );
  }, [
    user?.email,
    staffProfile?.email,
    staffProfile?.uid,
    staffProfile?.name,
    storeSettings.ownerEmails,
  ]);
  const captureShieldEnabled =
    runtimeConfig?.blockScreenCapture === true &&
    !isAuthorizedDeveloperEmail(user?.email);

  const { privacyCurtainActive, captureNotice, dismissNotice } =
    useScreenCaptureGuard({
      enabled: captureShieldEnabled,
    });

  // Firestore operational listeners (active only for verified staff/admin)
  useEffect(() => {
    if (!staffProfile || !user?.emailVerified) return;
    const unsubs: (() => void)[] = [
      subscribeOrdersForStaff(
        (nextOrders) => {
          setOrders(nextOrders);
          setOrdersHydrating(false);
          void writeWorkboxOrdersCache(nextOrders);
        },
        {
          limitCount: orderHistoryLimit,
          onError: (err) => {
            setOrdersHydrating(false);
            setLastDiagnosticError(
              translateAppErrorToPortuguese(err, 'Carregar lista de pedidos')
            );
          },
        }
      ),
      subscribeCouriers(setCouriers),
      subscribeSupplyItems((nextSupplies) => {
        setSupplyItems(nextSupplies);
        setSuppliesHydrating(false);
        void writeWorkboxSuppliesCache(nextSupplies);
      }),
      subscribeTeamNotices(
        (nextNotices) => {
          setTeamNotices(nextNotices);
          const known = knownTeamNoticeIdsRef.current;
          const myUid = user?.uid?.trim() || '';

          if (!teamNoticesBootstrappedRef.current) {
            nextNotices.forEach((n) => known.add(n.id));
            teamNoticesBootstrappedRef.current = true;
            return;
          }

          const now = Date.now();
          const freshIncoming = nextNotices.filter((n) => {
            if (known.has(n.id) || n.authorUid === myUid) return false;
            if (now - (n.createdAtMs || 0) >= 120_000) return false;
            if (
              n.targetMode === 'direct' &&
              !(Array.isArray(n.targetUids) && n.targetUids.includes(myUid))
            ) {
              return false;
            }
            return true;
          });

          nextNotices.forEach((n) => known.add(n.id));

          if (freshIncoming.length > 0) {
            const latest = freshIncoming[0];
            if (teamNoticeChimeEnabledRef.current && enableOrderSoundFxRef.current) {
              playTeamNoticeChime();
            }
            setIncomingTeamNoticeToast({
              id: latest.id,
              authorName: latest.authorName,
              text: latest.text,
              isDirect: latest.targetMode === 'direct',
            });
            if (incomingTeamToastTimerRef.current !== null) {
              window.clearTimeout(incomingTeamToastTimerRef.current);
            }
            incomingTeamToastTimerRef.current = window.setTimeout(() => {
              setIncomingTeamNoticeToast(null);
            }, 9000);
          }
        },
        { limitCount: 40 }
      ),
    ];

    if (isAdmin || staffProfile.canFinance) {
      unsubs.push(
        subscribeFinancialEntries(setFinancialEntries, {
          limitCount: Math.max(300, orderHistoryLimit),
          onError: (err) => {
            setLastDiagnosticError(
              translateAppErrorToPortuguese(err, 'Carregar lançamentos financeiros')
            );
          },
        })
      );
    }
      unsubs.push(subscribeDeliveryFeeOverrides(setDeliveryFeeOverrides));
    if (isAdmin) {
      unsubs.push(subscribeStaffMembers(setStaffMembers));
      unsubs.push(subscribeStaffInvites(setStaffInvites));
      unsubs.push(subscribeDeliveryFeeLogs(setFeeAuditLogs));
      unsubs.push(subscribeAllDishSuggestions(setDishSuggestions));
      unsubs.push(subscribeDishCostSheets(() => {}));
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [staffProfile, user?.emailVerified, user?.uid, isAdmin, orderHistoryLimit]);

  const registeredPendingPixRef = useRef<Set<string>>(new Set());

  // Register unpaid active PIX orders with backend & automatically apply webhook OCR approvals
  useEffect(() => {
    if (!staffProfile || !isOnline) return;

    const openPixOrders = orders.filter(
      (o) =>
        o.paymentMethod === 'pix' &&
        o.workflowStatus !== 'cancelado' &&
        (!o.pixPaid || !o.paymentConfirmed) &&
        o.total > 0
    );

    openPixOrders.forEach((o) => {
      const regKey = `${o.orderNumber}:${o.total.toFixed(2)}`;
      if (!registeredPendingPixRef.current.has(regKey)) {
        registeredPendingPixRef.current.add(regKey);
        void registerPendingPixOrderForWebhook({
          orderId: o.id,
          orderNumber: o.orderNumber,
          expectedAmount: o.total,
          customerPhone: o.customerPhone,
          pixKey: storeSettings.pixKey,
          pixHolder: storeSettings.pixHolder,
          pixBank: storeSettings.pixBank,
        });
      }
    });

    if (openPixOrders.length === 0) return;

    let cancelled = false;
    const syncWebhookUpdates = async () => {
      const updates = await fetchWebhookPixUpdates();
      if (cancelled || updates.length === 0) return;

      const byCode = new Map(updates.map((u) => [u.normalizedCode, u]));
      for (const order of openPixOrders) {
        if (!order.id) continue;
        const normalized = order.orderNumber.replace(/^#/, '').trim().toUpperCase();
        const match = byCode.get(normalized);
        if (!match) continue;

        await updateOrderWorkflow(
          order.id,
          {
            pixPaid: true,
            paymentConfirmed: true,
            pixVerificationStatus: match.pixVerificationStatus,
            pixEndToEndId: match.pixEndToEndId,
            pixVerifiedAmount: match.pixVerifiedAmount,
            pixVerifiedAtMs: match.pixVerifiedAtMs,
            pixVerificationMessage: match.pixVerificationMessage,
            ...(match.pixPayerName ? { pixPayerName: match.pixPayerName } : {}),
          },
          { silentOnError: true }
        );
      }
    };

    const runIfVisible = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void syncWebhookUpdates();
    };
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void syncWebhookUpdates();
      }
    };

    runIfVisible();
    const timer = window.setInterval(runIfVisible, 10_000);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    staffProfile,
    isOnline,
    orders,
    storeSettings.pixKey,
    storeSettings.pixHolder,
    storeSettings.pixBank,
  ]);

  const availableTabs = useMemo(() => {
    if (!staffProfile) return [];
    const tabs: {
      id: ManagementTabId;
      label: string;
      summary: string;
      icon: React.ReactNode;
      badge?: number;
      badgeTone?: 'default' | 'alert' | 'success';
    }[] = [];

    const todayKey = getTodayDateKey();
    const todayValidOrders = orders.filter(
      (o) => (o.dateKey || todayKey) === todayKey && o.workflowStatus !== 'cancelado'
    );
    const todayRevenue = todayValidOrders.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0
    );

    const openOrdersCount = orders.filter(
      (o) => o.workflowStatus !== 'entregue' && o.workflowStatus !== 'cancelado'
    ).length;
    const kitchenCount = orders.filter(
      (o) => o.workflowStatus === 'recebido' || o.workflowStatus === 'em_preparo'
    ).length;
    const deliveryCount = orders.filter(
      (o) =>
        o.serviceType === 'entregar' &&
        (o.workflowStatus === 'pronto' || o.workflowStatus === 'saiu_entrega')
    ).length;
    const lowCatalogCount = menuItems.filter(
      (m) => m.active !== false && typeof m.quantity === 'number' && m.quantity <= 3
    ).length;
    const activeCatalogCount = menuItems.filter((m) => m.active !== false).length;
    const pausedCatalogCount = menuItems.filter((m) => m.active === false).length;
    const activeCouriersCount = couriers.filter((c) => c.active !== false).length;
    const lowSuppliesCount = supplyItems.filter((s) =>
      isSupplyBelowMin(s, supplyMinAlertsEnabled)
    ).length;
    const pendingSuggestionsCount = dishSuggestions.filter(
      (s) => s.status === 'pendente'
    ).length;

    // Grupo 1 — Operação Principal & Fluxo Base (01–03)
    if (isAdmin || staffProfile.canOrders) {
      tabs.push({
        id: 'pedidos',
        label: 'Pedido',
        summary: `${openOrdersCount} abertos · ${todayValidOrders.length} hoje · ${formatBRL(todayRevenue)}`,
        icon: <ClipboardList className="w-4 h-4 shrink-0" />,
        badge: openOrdersCount,
        badgeTone: openOrdersCount > 0 ? 'alert' : 'default',
      });
    }
    if (isAdmin || staffProfile.canKitchen) {
      const restockNote =
        kdsRestockAlerts.length > 0
          ? ` · ${kdsRestockAlerts.length} reabastecido(s)`
          : '';
      tabs.push({
        id: 'cozinha',
        label: 'Cozinha',
        summary: `${kitchenCount} no preparo · ${lowCatalogCount > 0 ? `${lowCatalogCount} com estoque baixo` : 'estoque estável'}${restockNote}`,
        icon: <ChefHat className="w-4 h-4 shrink-0" />,
        badge: kitchenCount + kdsRestockAlerts.length,
        badgeTone:
          kitchenCount > 0 || kdsRestockAlerts.length > 0 ? 'alert' : 'default',
      });
    }
    if (isAdmin || staffProfile.canDelivery) {
      tabs.push({
        id: 'entregas',
        label: 'Entregas',
        summary: `${deliveryCount} prontos ou em rota · ${activeCouriersCount} motoboys ativos`,
        icon: <MotorcycleIcon className="w-4 h-4 shrink-0" />,
        badge: deliveryCount,
      });
    }

    // Grupo 2 — Movimentos Ligados ao Fluxo (04–06)
    if (isAdmin || staffProfile.canKitchen || staffProfile.canFinance) {
      tabs.push({
        id: 'insumos',
        label: 'Insumos',
        summary:
          lowSuppliesCount > 0
            ? `${supplyItems.length} itens · ${lowSuppliesCount} para repor`
            : `${supplyItems.length} ${supplyItems.length === 1 ? 'item' : 'itens'}`,
        icon: <Package className="w-4 h-4 shrink-0" />,
        badge: lowSuppliesCount,
        badgeTone: lowSuppliesCount > 0 ? 'alert' : 'default',
      });
    }
    if (isAdmin) {
      tabs.push(
        {
          id: 'cardapio',
          label: 'Cardápio',
          summary: `${activeCatalogCount} ativos · ${pausedCatalogCount} pausados${lowCatalogCount > 0 ? ` · ${lowCatalogCount} em alerta` : ''}`,
          icon: <UtensilsCrossed className="w-4 h-4 shrink-0" />,
          badge: lowCatalogCount,
          badgeTone: lowCatalogCount > 0 ? 'alert' : 'default',
        },
        {
          id: 'bairros',
          label: 'Taxas',
          summary: `${deliveryZones.length} bairros · ${deliveryLocations.length} logradouros`,
          icon: <MapPin className="w-4 h-4 shrink-0" />,
        }
      );
    }

    // Ponte de Resultado (07) — ligado diretamente ao resultado das 6 anteriores
    if (isAdmin || staffProfile.canFinance) {
      tabs.push({
        id: 'financeiro',
        label: 'Resultados',
        summary: `Hoje: ${formatBRL(todayRevenue)} · ${financialEntries.length} lançamentos`,
        icon: <Wallet className="w-4 h-4 shrink-0" />,
      });
    }

    // Grupo 3 — Gestão, Marca & Crescimento (08–11 + 12 Gastronomia)
    if (isAdmin) {
      tabs.push(
        {
          id: 'config',
          label: 'Equipe',
          summary: `${staffMembers.length} na equipe · ${couriers.length} motoboys · credenciais`,
          icon: <Settings className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'cms',
          label: 'Personalizar',
          summary: 'Dados da loja, QR Code PIX, textos da vitrine e opções',
          icon: <LayoutTemplate className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'divulgacao',
          label: 'Divulgação',
          summary: 'Artes editáveis, ofertas, uniformes, copos, sugestões e QR Code',
          icon: <Megaphone className="w-4 h-4 shrink-0" />,
          badge: pendingSuggestionsCount > 0 ? pendingSuggestionsCount : undefined,
          badgeTone: pendingSuggestionsCount > 0 ? 'alert' : 'default',
        },
        {
          id: 'carreira',
          label: 'Carreira & Fornecedores',
          summary: isOwnerOrDeveloperAccount
            ? 'Carreira, fases pós-app, fornecedores CNPJ e Apresentação & Frutos'
            : 'Linha do tempo de carreira, fases pós-app, copos e fornecedores MEI/CNPJ',
          icon: <Compass className="w-4 h-4 shrink-0" />,
        }
      );
    }

    return tabs;
  }, [
    staffProfile,
    isAdmin,
    isOwnerOrDeveloperAccount,
    orders,
    supplyItems,
    supplyMinAlertsEnabled,
    menuItems,
    dishSuggestions,
    couriers,
    financialEntries.length,
    deliveryZones.length,
    deliveryLocations.length,
    staffMembers.length,
    kdsRestockAlerts.length,
  ]);

  const isCourierOnly = Boolean(
    staffProfile &&
      !isAdmin &&
      staffProfile.canDelivery &&
      !staffProfile.canOrders &&
      !staffProfile.canKitchen
  );

  const canTogglePeakMode = useMemo(
    () =>
      availableTabs.some(
        (t) => !PEAK_OPERATIONAL_TABS.includes(t.id)
      ),
    [availableTabs]
  );

  const displayedTabs = useMemo(() => {
    if (!peakMode || !canTogglePeakMode) return availableTabs;
    return availableTabs.filter((t) => PEAK_OPERATIONAL_TABS.includes(t.id));
  }, [availableTabs, peakMode, canTogglePeakMode]);

  const togglePeakMode = () => {
    setPeakMode((prev) => {
      const next = !prev;
      try {
        window.sessionStorage.setItem(PEAK_MODE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      if (next && activeTab !== null && !PEAK_OPERATIONAL_TABS.includes(activeTab)) {
        setActiveTab(null);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isCourierOnly) {
      courierAutoOpenedRef.current = false;
      return;
    }
    if (!courierAutoOpenedRef.current && availableTabs.some((t) => t.id === 'entregas')) {
      courierAutoOpenedRef.current = true;
      setActiveTab('entregas');
    }
  }, [isCourierOnly, availableTabs]);

  const defaultQuickGuideRole: QuickGuideRoleId = isAdmin
    ? 'adm'
    : isCourierOnly
      ? 'motociclista'
      : staffProfile?.canKitchen && !staffProfile?.canOrders
        ? 'cozinha'
        : 'balcao';

  const adminAccordionSearchIndex = useMemo<PortalAccordionSearchIndexItem[]>(() => {
    const pixDynamicTokens = [
      storeSettings.pixHolder || 'Walter Lopes Viana Junior',
      storeSettings.pixBank || 'Bradesco',
      storeSettings.pixKey || '(21) 99171-9686',
      (storeSettings.pixKey || '').replace(/\D/g, ''),
      storeSettings.storeName || 'Farofa Suburbana',
      storeSettings.whatsapp || '',
    ].filter(Boolean);

    const topicMap: Record<
      ManagementTabId,
      {
        subsections: string[];
        topics: string[];
        intentIds?: PortalAccordionSearchIndexItem['intentIds'];
      }
    > = {
      pedidos: {
        subsections: ['Fila de Comandas', 'Impressão 80mm', 'Balcão & WhatsApp', 'Conferir PIX de Pedidos'],
        topics: ['pedido', 'comanda', 'troco', 'talher', 'entrega', 'retirada', 'agendamento', 'impressora'],
        intentIds: ['orders-queue'],
      },
      cozinha: {
        subsections: ['Quadro KDS', 'Pré-Preparo 11h', 'Estoque Baixo', 'Fechamento Turno'],
        topics: ['cozinha', 'kds', 'lote', 'reabastecimento', 'pausa', 'som', 'balcao', 'proteinas'],
        intentIds: ['kitchen-kds'],
      },
      entregas: {
        subsections: ['Prontos para Despacho', 'Retirada Balcão', 'Modo Rua', 'Motoboys'],
        topics: ['entrega', 'entregador', 'moto', 'rota', 'saida', 'retirada', 'rua'],
        intentIds: ['delivery-zones'],
      },
      financeiro: {
        subsections: ['Resultados & Volume Diário', 'Comparativo Semanal', 'Fluxo de Caixa', 'Despesas'],
        topics: ['resultados', 'resultado', 'financeiro', 'faturamento', 'lucro', 'dashboard', 'grafico', 'pico', 'categoria', 'relatorio'],
        intentIds: ['finance-control'],
      },
      valor: {
        subsections: ['Simulador de Frutos', 'Engenharia Sazonal', 'Projeção 12 Meses', 'Apresentação A4'],
        topics: ['apresentacao', 'boas vindas', 'frutos', 'importancia', 'sazonal', 'feriados', 'lucro', 'roi', 'retorno', 'tempo', 'pdf'],
      },
      carreira: {
        subsections: [
          'Plano de Carreira',
          'Fases Pós-App',
          'Fornecedores MEI/CNPJ',
          'Copos de Suco (4 Cores)',
          ...(isOwnerOrDeveloperAccount ? ['Apresentação & Frutos do Aplicativo'] : []),
        ],
        topics: [
          'carreira',
          'timeline',
          'linha do tempo',
          'fornecedor',
          'fornecedores',
          'mei',
          'cnpj',
          'estamparia',
          'costura',
          'copo',
          'copos',
          'sacola',
          'carimbo',
          'selo',
          'shopee',
          'mercado livre',
          'orcamento',
          ...(isOwnerOrDeveloperAccount
            ? ['apresentacao', 'boas vindas', 'frutos', 'importancia', 'sazonal', 'roi', 'retorno']
            : []),
        ],
      },
      insumos: {
        subsections: ['Estoque de Insumos', 'Compras', 'Mínimo Crítico'],
        topics: ['insumo', 'ingrediente', 'fornecedor', 'custo', 'reposicao'],
        intentIds: ['kitchen-kds'],
      },
      cardapio: {
        subsections: ['Prato do Dia (Semana Inteira)', 'Lista & Estoque', 'Linha FAROFA SUB', 'Pausa Rápida', 'Fotos & Recorte WebP'],
        topics: ['prato do dia', 'semana', 'programar semana', 'cronograma', 'foto hoje', 'trocar foto', 'cardapio', 'catalogo', 'farofa sub', 'sub urbano', 'sanduiche', 'preco', 'foto', 'sem foto', 'porcoes', 'bebidas', 'prato'],
        intentIds: ['menu-catalog'],
      },
      bairros: {
        subsections: ['Taxas por Bairro', 'Logradouros', 'Importar Excel/CSV', 'Auditoria de Taxas'],
        topics: ['taxa', 'bairro', 'rua', 'logradouro', 'frete', 'excel', 'csv'],
        intentIds: ['delivery-zones'],
      },
      cms: {
        subsections: [
          'Dados da Loja & PIX',
          'QR Code PIX de Pagamento',
          'Textos da Vitrine',
          'Horários',
          'Avisos & Domingos',
        ],
        topics: [
          'vitrine',
          'cms',
          'banner',
          'texto',
          'personalizacao',
          'pix',
          'qrcode pix',
          'pagamento',
          'conta',
          'banco',
          'titular',
          'chave',
          'copia e cola',
          'brcode',
          'desativar pix',
          'excluir pix',
          'editar pix',
          'loja',
          ...pixDynamicTokens,
        ],
        intentIds: ['menu-catalog', 'pix-payment-qr'],
      },
      divulgacao: {
        subsections: [
          'Central de Mensagens (WhatsApp, Insta & Status)',
          'Galeria de Artes',
          'Criador de Oferta',
          'Panfletos A2',
          'Cartões & Redes Sociais',
          'Uniformes',
          'Copos de Suco',
          'Sugestões',
          'Cupons',
          'Cartão WhatsApp',
          'QR Code do App & Domínio (.com.br)',
          'Registrar Domínio Próprio (Registro.br)',
        ],
        topics: [
          'divulgacao',
          'marketing',
          'mensagens',
          'legendas',
          'instagram',
          'insta',
          'status',
          'stories',
          'reels',
          'whatsapp',
          'compartilhar',
          'campanha',
          'oferta',
          'promocao',
          'panfleto',
          'cartao visita',
          'uniforme',
          'camisa',
          'polo',
          'copo',
          'copos',
          'suco',
          'sugestao',
          'sugestoes',
          'comunidade',
          'vencedora',
          'farofa sub',
          'j9tek',
          'qrcode app',
          'dominio',
          'registrar dominio',
          'registro.br',
          'com.br',
          'farofasuburbana.com.br',
          'site',
          'url',
          'link oficial',
          'dns',
        ],
        intentIds: ['marketing-app-qr', 'domain-link-registro'],
      },
      galeria: {
        subsections: [
          'Pratos & Prato do Dia',
          'Porções',
          'Bebidas',
          'Divulgação (Artes)',
          'Camisas (Farofa & J9 tek)',
          'Copos',
          'Marca & Capas',
        ],
        topics: [
          'galeria',
          'fotos',
          'imagens',
          'divulgacao',
          'camisas',
          'polo',
          'uniformes',
          'copos',
          'pratos',
          'porcoes',
          'bebidas',
          'marca',
          'capas',
          'j9',
          'panfleto',
          'status',
        ],
      },
      sugestoes: {
        subsections: ['Sugestões de Clientes', 'Vencedora do Mês', 'Prêmio'],
        topics: ['sugestao', 'comunidade', 'votacao', 'vencedora', 'cliente'],
      },
      config: {
        subsections: [
          'Equipe Cadastrada',
          'Motoboys',
          'Credenciais & CNH',
          'Checklist Pré-Turno',
        ],
        topics: [
          'equipe',
          'funcionario',
          'credencial',
          'cnh',
          'permissao',
          'senha',
          'motoboy',
          'convite',
        ],
        intentIds: ['team-config'],
      },
    };

    const items: PortalAccordionSearchIndexItem[] = displayedTabs.map((t) => ({
      id: t.id,
      title: t.label,
      subsections: topicMap[t.id]?.subsections || [],
      topics: [...(topicMap[t.id]?.topics || []), t.summary],
      intentIds: topicMap[t.id]?.intentIds,
    }));

    if (isAdmin) {
      items.push({
        id: 'galeria',
        title: 'Galeria Oficial (Pratos, Divulgação, Camisas & Copos)',
        subsections: topicMap.galeria.subsections,
        topics: topicMap.galeria.topics,
      });
    }

    if (displayedTabs.some((t) => t.id === 'cms')) {
      items.push({
        id: 'pix-qrcode-loja',
        title: 'QR Code PIX de Pagamento (Conta da Loja)',
        subsections: [
          `${storeSettings.pixBank || 'Bradesco'} · ${storeSettings.pixHolder || 'Walter Lopes Viana Junior'}`,
          'Personalizar → Dados da Loja & PIX · Conferir, Editar, Desativar ou Excluir',
        ],
        topics: [
          'pix',
          'qrcode',
          'qr code',
          'pagamento',
          'pagar',
          'receber',
          'conferir',
          'chave pix',
          'copia e cola',
          'brcode',
          'conta',
          'banco',
          'titular',
          'loja',
          ...pixDynamicTokens,
        ],
        intentIds: ['pix-payment-qr'],
        priority: 4,
      });
    }

    if (!peakMode || !canTogglePeakMode) {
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
            'temperos',
          ],
          intentIds: ['safety-academy'],
          priority: 2,
        }
      );
    }

    items.push(
      {
        id: 'manuais',
        title: 'Manuais Operacionais',
        subsections: ['Manual do Administrador', 'Manual da Equipe', 'Guia Ilustrativo A4'],
        topics: ['manual', 'manuais', 'operacional', 'treinamento', 'guia', 'rotina', 'turno'],
        intentIds: ['safety-academy'],
        priority: 2,
      },
      {
        id: 'voz-studio',
        title: 'Central de Voz & Áudios',
        subsections: ['Gravar Áudio', 'Enviar Arquivo', 'Ligar / Desligar Canais', 'Leitura de Estudos'],
        topics: ['voz', 'audio', 'audios', 'gravar', 'gravacao', 'microfone', 'narradora', 'som', 'mudo', 'silenciar', 'ouvir'],
        intentIds: ['pix-voice-narrator'],
        priority: 2,
      },
      {
        id: 'voz-pix',
        title: 'Voz Pix ao Vivo',
        subsections: ['Narradora de Pix', 'MacroDroid', 'Alertas em Tempo Real'],
        topics: ['voz pix', 'narradora pix', 'alerta pix', 'macrodroid', 'notificacao pix'],
        intentIds: ['pix-voice-narrator'],
        priority: 2,
      },
      {
        id: 'checkup-erros',
        title: 'Check-up & Central de Erros',
        subsections: ['Diagnóstico Rápido', 'Reparo em 1 Clique', 'Destravar Portal'],
        topics: ['erro', 'erros', 'checkup', 'diagnostico', 'destravar', 'reparo', 'offline', 'travado', 'camera'],
        priority: 2,
      }
    );

    return items;
  }, [displayedTabs, peakMode, canTogglePeakMode, storeSettings]);

  const adminAccordionMatches = useMemo(
    () => computePortalAccordionMatches(portalGlobalQuery, adminAccordionSearchIndex),
    [portalGlobalQuery, adminAccordionSearchIndex]
  );

  const hasAdminGlobalQuery = portalGlobalQuery.trim().length > 0;

  // Unified Full-Portal Deep Search Index (shared by top sticky search bar AND SmartSearchModal)
  // Computed lazily only when the user actually types or opens Busca Avançada (zero idle overhead)
  const adminDeepSearchEntries = useMemo<SmartSearchEntry[]>(() => {
    if (!staffProfile || (!hasAdminGlobalQuery && !showAdminSearchModal)) {
      return [];
    }

    const entries: SmartSearchEntry[] = [];

    // 1. Operational Tabs (strictly RBAC-gated)
    if (isAdmin || staffProfile.canOrders) {
      entries.push({
        id: 'adm-tab-pedidos',
        title: 'Pedidos do Dia & Impressão Térmica 80mm',
        subtitle: 'Fila contínua de pedidos, multi-seleção para imprimir, troco, talher e confirmação de Pix',
        category: 'Operação',
        pathLabel: 'Aba Pedido',
        intentId: 'orders-queue',
        keywords: ['pedido', 'pedidos', 'imprimir', '80mm', 'termica', 'comanda', 'troco', 'talher', 'pix'],
        badgeText: `${orders.filter((o) => o.workflowStatus !== 'entregue' && o.workflowStatus !== 'cancelado').length} abertos`,
        badgeTone: 'olive',
        priority: 6,
        onSelect: () => openAccordionSection('pedidos'),
      });
    }
    if (isAdmin || staffProfile.canKitchen) {
      entries.push({
        id: 'adm-tab-cozinha',
        title: 'Painel da Cozinha (KDS) & Estoque Rápido',
        subtitle: 'Contadores de lote, fila de preparo e alerta de estoque baixo com +5 e Pausar',
        category: 'Operação',
        pathLabel: 'Aba Cozinha',
        intentId: 'kitchen-kds',
        keywords: ['cozinha', 'kds', 'lote', 'preparo', 'estoque baixo', 'pausar'],
        priority: 6,
        onSelect: () => openAccordionSection('cozinha'),
      });
    }
    if (isAdmin || staffProfile.canDelivery) {
      entries.push({
        id: 'adm-tab-entregas',
        title: 'Entregas & Motoboys',
        subtitle: 'Despacho de rota, entregadores ativos e acompanhamento de entrega',
        category: 'Operação',
        pathLabel: 'Aba Entregas',
        intentId: 'delivery-zones',
        keywords: ['entrega', 'entregas', 'motoboy', 'entregador', 'rota'],
        priority: 6,
        onSelect: () => openAccordionSection('entregas'),
      });
    }
    if (isAdmin || staffProfile.canFinance) {
      entries.push({
        id: 'adm-tab-financeiro',
        title: 'Resultados, Fluxo de Caixa & Ficha de Custos',
        subtitle: 'Entradas, saídas, lucro por prato, CMV e relatórios financeiros',
        category: 'Resultados',
        pathLabel: 'Aba 07 · Resultados',
        intentId: 'finance-control',
        keywords: ['resultados', 'resultado', 'financeiro', 'caixa', 'lucro', 'custo', 'ficha tecnica', 'relatorio', 'despesa', 'receita'],
        priority: 6,
        onSelect: () => openAccordionSection('financeiro'),
      });
    }
    if (isAdmin || staffProfile.canKitchen || staffProfile.canFinance) {
      entries.push({
        id: 'adm-tab-insumos',
        title: 'Gestão de Insumos & Lista de Compras',
        subtitle: 'Estoque mínimo de armazém, horta, proteínas, descartáveis H-03 e limpeza',
        category: 'Gestão',
        pathLabel: 'Aba Insumos',
        intentId: 'kitchen-kds',
        keywords: ['insumos', 'estoque', 'compras', 'embalagem', 'h-03', 'descartaveis', 'mercado'],
        priority: 5,
        onSelect: () => openAccordionSection('insumos'),
      });
    }
    if (isAdmin) {
      entries.push(
        {
          id: 'adm-prato-do-dia-direto',
          title: 'Prato do Dia · Trocar Foto Hoje & Programar Semana Inteira',
          subtitle: 'Suba a foto do dia em 1 toque ou programe segunda a domingo com repetição semanal',
          category: 'Catálogo',
          pathLabel: 'Prato do Dia · Acesso Direto',
          intentId: 'menu-catalog',
          keywords: [
            'prato do dia',
            'prato',
            'hoje',
            'foto do prato',
            'trocar foto',
            'semana',
            'programar semana',
            'cronograma',
            'agenda',
            'segunda',
            'terca',
            'quarta',
            'quinta',
            'sexta',
            'sabado',
            'feijoada',
          ],
          badgeText: 'Diário / Semanal',
          badgeTone: 'gold',
          priority: 9,
          onSelect: () => {
            setCatalogInitialSubView({ view: 'prato_dia', nonce: Date.now() });
            openAccordionSection('cardapio');
          },
        },
        {
          id: 'adm-pausar-item-direto',
          title: 'Pausar Item em Falta (Pratos, Guarnições, Porções e Bebidas)',
          subtitle: 'Visão panorâmica em 1 toque para tirar da vitrine qualquer prato ou guarnição que zerou',
          category: 'Catálogo',
          pathLabel: 'Pausar em Falta · Acesso Direto',
          intentId: 'menu-catalog',
          keywords: [
            'pausar',
            'pausar item',
            'em falta',
            'zerou',
            'acabou',
            'esgotado',
            'guarnicao',
            'guarnicoes',
            'arroz',
            'batata',
            'macarrao',
            'farofa',
            'feijao',
            'salada',
            'prato',
            'bebida',
            'porcao',
          ],
          badgeText: '1 Toque',
          badgeTone: 'gold',
          priority: 9,
          onSelect: () => setShowQuickPauseModal(true),
        },
        {
          id: 'adm-tab-cardapio',
          title: 'Cardápio, Estoque & Prato do Dia',
          subtitle: 'Editar preços, fotos, filtro Estoque Baixo e cronograma do Prato do Dia',
          category: 'Catálogo',
          pathLabel: 'Aba Cardápio',
          intentId: 'menu-catalog',
          keywords: ['cardapio', 'prato do dia', 'preco', 'foto', 'estoque baixo', 'bebida', 'porcao'],
          priority: 6,
          onSelect: () => openAccordionSection('cardapio'),
        },
        {
          id: 'adm-tab-bairros',
          title: 'Taxas de Entrega, Bairros & Logradouros',
          subtitle: 'Taxas por bairro/rua, importação/exportação Excel/CSV e auditoria de taxas',
          category: 'Logística',
          pathLabel: 'Aba Taxas',
          intentId: 'delivery-zones',
          keywords: ['taxa', 'taxas', 'bairro', 'bairros', 'logradouro', 'rua', 'frete', 'excel', 'csv', 'auditoria'],
          priority: 6,
          onSelect: () => openAccordionSection('bairros'),
        },
        {
          id: 'adm-tab-entrega-compartilhada',
          title: 'Entrega Compartilhada · Empresas Parceiras & Salas',
          subtitle: 'Editar taxas colaborativas, cadastrar empresas parceiras, gerar QR de copa e acompanhar lotes',
          category: 'Logística',
          pathLabel: 'Aba Taxas → Entrega Compartilhada',
          intentId: 'delivery-zones',
          keywords: ['compartilhada', 'entrega compartilhada', 'empresa', 'empresas', 'lote', 'colegas', 'grupo', 'qr', 'copa', 'taxa colaborativa'],
          priority: 7,
          onSelect: () => {
            setZonesInitialSubView({ view: 'compartilhada', nonce: Date.now() });
            openAccordionSection('bairros');
          },
        },
        {
          id: 'adm-tab-cms',
          title: 'Personalizar Vitrine (CMS), Arroz & Guarnições',
          subtitle: 'Textos da vitrine, faixas, opções de arroz, guarnições, acompanhamentos e agendamento domingo',
          category: 'Vitrine',
          pathLabel: 'Aba Personalizar',
          intentId: 'menu-catalog',
          keywords: ['cms', 'personalizar', 'vitrine', 'arroz', 'guarnicao', 'acompanhamento', 'domingo', 'faixa'],
          priority: 5,
          onSelect: () => openAccordionSection('cms'),
        },
        {
          id: 'adm-divulgacao-dominio-registro-br',
          title: 'Registrar Domínio Próprio (.com.br) · Registro.br & Link Oficial',
          subtitle: 'Consultar farofasuburbana.com.br no Registro.br, passo a passo via Pix e campo do link oficial do app',
          category: 'Domínio & Link',
          pathLabel: 'Aba 10 · Divulgação → 07 QR Code & Domínio (.com.br)',
          intentId: 'domain-link-registro',
          keywords: [
            'dominio',
            'dominios',
            'registrar',
            'registrar dominio',
            'registro.br',
            'registro br',
            '.com.br',
            'com.br',
            'com br',
            'farofasuburbana.com.br',
            'farofasuburbana',
            'comprar dominio',
            'link oficial',
            'site',
            'url',
            'dns',
            'hospedagem',
            'publicar',
          ],
          badgeText: '.com.br',
          badgeTone: 'gold',
          priority: 10,
          onSelect: () => {
            setMarketingInitialSection({ section: 'mkt-sec-qrcode', nonce: Date.now() });
            openAccordionSection('divulgacao');
          },
        },
        {
          id: 'adm-tab-divulgacao',
          title: 'Divulgação · Cardápios 4 Estações, Panfletos, Cartões & QR do App',
          subtitle: 'Cardápios Frente & Verso PIX (Filipeta, A5 Bag, A4, A3, A2), Panfletos A2, Feed/Status, uniformes e copos',
          category: 'Marketing',
          pathLabel: 'Aba 10 · Divulgação',
          intentId: 'marketing-app-qr',
          keywords: ['cartao', 'whatsapp', 'status', 'divulgacao', 'marketing', 'oferta', 'promocao', 'panfleto', 'uniforme', 'uniformes', 'camisa', 'polo', 'copo', 'copos', 'suco', 'sugestao', 'sugestoes', 'j9', 'j9tek', 'qr code', 'qrcode', 'filipeta', 'banner', 'faixa', 'registro.br', 'dominio', 'com.br', 'link', 'estacoes', 'primavera', 'verao', 'outono', 'inverno', 'bag', 'a5', 'a4', 'a3', 'a2', 'cardapio impresso'],
          badgeText: 'Tudo em 1',
          badgeTone: 'gold',
          priority: 7,
          onSelect: () => openAccordionSection('divulgacao'),
        },
        {
          id: 'adm-divulgacao-mensagens-hub',
          title: 'Central de Mensagens & Legendas · WhatsApp, Instagram, Status & Sugestões',
          subtitle: '36 textos variados (9 por canal) + criador anti-monotonia por tom de voz, roteiro semanal e envio direto',
          category: 'Marketing',
          pathLabel: 'Aba 10 · Divulgação → 05 Mensagens & Cartão',
          keywords: [
            'mensagens', 'mensagem', 'legendas', 'legenda', 'instagram', 'insta', 'status',
            'stories', 'reels', 'bio', 'direct', 'whatsapp', 'transmissao', 'chuva', 'feijoada',
            'reativacao', 'sumido', 'equipe', 'sortear', 'criador', 'agenda', 'divulgacao',
          ],
          badgeText: '36 Textos',
          badgeTone: 'olive',
          priority: 9,
          onSelect: () => {
            setMarketingInitialSection({ section: 'mkt-sec-cartao-whatsapp', nonce: Date.now() });
            openAccordionSection('divulgacao');
          },
        },
        {
          id: 'adm-divulgacao-cardapio-4-estacoes',
          title: 'Cardápios 4 Estações · Frente & Verso PIX (Filipeta, A5 Bag, A4, A3 e A2)',
          subtitle: 'Primavera, Verão, Outono e Inverno nas 4 cores oficiais · QR do App na frente e PIX com titular discreto no verso',
          category: 'Marketing',
          pathLabel: 'Aba 10 · Divulgação → 01 Cardápios',
          keywords: ['cardapio', 'cardapio impresso', 'estacoes', 'estacao', 'primavera', 'verao', 'outono', 'inverno', 'filipeta', 'bag', 'entregador', 'escudo', 'a5', 'a4', 'a3', 'a2', 'verso', 'pix', 'frente e verso', 'imprimir', 'paleta', '4 cores'],
          badgeText: 'Frente & Verso',
          badgeTone: 'olive',
          priority: 9,
          onSelect: () => {
            setMarketingInitialSection({ section: 'mkt-sec-panfleto-a2', nonce: Date.now() });
            openAccordionSection('divulgacao');
          },
        },
        {
          id: 'adm-tab-carreira',
          title: 'Plano de Carreira, Fases Pós-App & Fornecedores MEI/CNPJ',
          subtitle: 'Linha do tempo visual da equipe, planejamento financeiro pós-app, copos 4 cores e fornecedores RJ/online',
          category: 'Estratégia',
          pathLabel: 'Aba 11 · Carreira & Fornecedores',
          keywords: ['carreira', 'plano de carreira', 'linha do tempo', 'fornecedor', 'fornecedores', 'mei', 'cnpj', 'estamparia', 'costura', 'copos', 'sacolas', 'carimbo', 'selo', 'shopee', 'mercado livre', 'orcamento'],
          priority: 6,
          onSelect: () => openAccordionSection('carreira'),
        },
        ...(isOwnerOrDeveloperAccount
          ? [
              {
                id: 'adm-tab-apresentacao-frutos',
                title: 'Apresentação & Frutos do Aplicativo (Módulo Institucional)',
                subtitle: 'Boas-vindas, engenharia sazonal de lucro (%) e caderno A4 · dentro de Carreira & Fornecedores',
                category: 'Direção',
                pathLabel: 'Carreira & Fornecedores · Módulo Institucional',
                keywords: ['apresentacao', 'frutos', 'boas vindas', 'sazonal', 'roi', 'retorno', 'caderno a4', 'direcao'],
                priority: 6,
                onSelect: () => openAccordionSection('valor'),
              },
            ]
          : []),
        {
          id: 'adm-tab-sugestoes',
          title: 'Sugestões de Pratos da Comunidade',
          subtitle: 'Avaliar ideias enviadas pelos clientes e destacar prato vencedor do mês (em Divulgação)',
          category: 'Relacionamento',
          pathLabel: 'Divulgação · Sugestões',
          keywords: ['sugestao', 'sugestoes', 'comunidade', 'vencedor', 'cliente'],
          priority: 5,
          onSelect: () => openAccordionSection('sugestoes'),
        },
        {
          id: 'adm-pix-qrcode-conferencia',
          title: `QR Code do PIX de Pagamento · ${storeSettings.pixBank || 'Bradesco'} (${storeSettings.pixHolder || 'Walter Lopes Viana Junior'})`,
          subtitle: `Conferir QR Code EMVCo, editar chave, desativar ou excluir · ${storeSettings.pixEnabled !== false && storeSettings.pixKey?.trim() ? `Chave ${storeSettings.pixKey}` : 'PIX desativado ou sem chave'}`,
          category: 'PIX & Pagamento',
          pathLabel: 'Personalizar · Dados da Loja & PIX',
          intentId: 'pix-payment-qr',
          keywords: [
            'pix',
            'qr code',
            'qrcode',
            'pagamento',
            'pagar',
            'receber',
            'conferir',
            'editar pix',
            'desativar pix',
            'excluir pix',
            'conta',
            'banco',
            'titular',
            'chave',
            'copia e cola',
            'brcode',
            'loja',
            storeSettings.pixBank || 'Bradesco',
            storeSettings.pixHolder || 'Walter Lopes Viana Junior',
            storeSettings.pixKey || '(21) 99171-9686',
            (storeSettings.pixKey || '').replace(/\D/g, ''),
            storeSettings.storeName || 'Farofa Suburbana',
          ],
          badgeText:
            storeSettings.pixEnabled !== false && storeSettings.pixKey?.trim()
              ? 'Conferir QR'
              : 'Desativado',
          badgeTone: 'olive',
          priority: 10,
          onSelect: () => openPixQrCodeCard(),
        },
        {
          id: 'adm-tab-config',
          title: 'Equipe, Motoboys & Credenciais',
          subtitle: 'Convites de funcionários, permissões, motoboys, credenciais e checklist pré-turno',
          category: 'Configurações',
          pathLabel: 'Aba Equipe',
          intentId: 'team-config',
          keywords: [
            'equipe',
            'funcionario',
            'convite',
            'pix',
            'horario',
            'endereco',
            'whatsapp',
            'dono',
            'loja',
            storeSettings.pixBank || 'Bradesco',
            storeSettings.pixHolder || 'Walter Lopes Viana Junior',
          ],
          priority: 5,
          onSelect: () => openAccordionSection('config'),
        },
        {
          id: 'adm-tool-pause',
          title: 'Pausar Itens em Falta (1 Toque)',
          subtitle: 'Pausar ou reativar rapidamente pratos, porções e bebidas esgotados',
          category: 'Ferramenta Rápida',
          pathLabel: 'Menu Ferramentas',
          intentId: 'kitchen-kds',
          keywords: ['pausar', 'falta', 'esgotado', 'desativar', 'indisponivel'],
          priority: 6,
          onSelect: () => setShowQuickPauseModal(true),
        },
        {
          id: 'adm-tool-checkup',
          title: 'Check-up, Central de Erros & Destravar Portal',
          subtitle: 'Diagnóstico em português simples, reparo em 1 clique e limpeza segura de travas',
          category: 'Ferramenta Rápida',
          pathLabel: 'Menu Ferramentas',
          keywords: ['checkup', 'diagnostico', 'erro', 'erros', 'destravar', 'teste', 'sincronizar', 'reparo'],
          priority: 6,
          onSelect: () => setShowCheckupModal(true),
        }
      );
    }

    // 2. Shared Quick Tools
    entries.push(
      {
        id: 'adm-tool-voice-studio',
        title: 'Central de Voz & Áudios (Gravar, Enviar & Canais)',
        subtitle: 'Personalizar frases, gravar no microfone, subir áudio curto e ligar/desligar cada voz do app',
        category: 'Ferramenta Rápida',
        pathLabel: 'Menu Ferramentas',
        intentId: 'pix-voice-narrator',
        keywords: ['voz', 'audio', 'audios', 'gravar', 'gravacao', 'microfone', 'upload', 'silenciar', 'mudo', 'narradora', 'som', 'ouvir'],
        badgeText: 'Estúdio',
        badgeTone: 'olive',
        priority: 7,
        onSelect: () => setShowVoiceStudioModal(true),
      },
      {
        id: 'adm-tool-voz-pix',
        title: 'Narradora de Pix por Voz (Ao Vivo)',
        subtitle: 'Configurar aviso falado quando entra Pix na conta da loja',
        category: 'Ferramenta Rápida',
        pathLabel: 'Menu Ferramentas',
        intentId: 'pix-voice-narrator',
        keywords: ['voz pix', 'narradora', 'som', 'alerta pix', 'notificacao', 'macrodroid'],
        priority: 5,
        onSelect: () => setShowPixNarratorModal(true),
      },
      {
        id: 'adm-tool-manuais',
        title: 'Manuais Operacionais (ADM & Equipe)',
        subtitle: 'Guias passo a passo de operação diária, atendimento e rotina do turno',
        category: 'Manuais Operacionais',
        pathLabel: 'Menu Ferramentas',
        keywords: ['manual', 'manuais', 'operacional', 'treinamento', 'turno'],
        priority: 6,
        onSelect: () => {
          setActiveManualAudience(isAdmin ? 'administrador' : 'funcionarios');
          setManualInitialSearchQuery('');
          setShowManualsModal(true);
        },
      },
      {
        id: 'adm-tool-impressora',
        title: 'Guia da Impressora Térmica 80mm',
        subtitle: 'Configuração Bluetooth/USB, papel 80mm e impressão de comandas sem corte',
        category: 'Equipamento',
        pathLabel: 'Menu Ferramentas',
        keywords: ['impressora', 'termica', '80mm', 'bobina', 'bluetooth', 'comanda'],
        priority: 5,
        onSelect: () => {
          setAcademyInitialModule('impressora');
          setAcademyInitialSearchQuery('');
          setShowAcademyModal(true);
        },
      },
      {
        id: 'adm-tool-shift-closing',
        title: 'Fechamento do Turno',
        subtitle: 'Resumo financeiro do turno, conferência de entregas e fechamento limpo',
        category: 'Ferramenta Rápida',
        pathLabel: 'Menu Ferramentas',
        keywords: ['fechamento', 'turno', 'encerrar', 'dia', 'conferencia', 'caixa'],
        priority: 5,
        onSelect: () => setShowShiftClosingModal(true),
      },
      {
        id: 'adm-tool-biometric',
        title: 'Senha Digital (Biometria / Passkey)',
        subtitle: 'Cadastrar ou testar desbloqueio por digital ou reconhecimento facial',
        category: 'Segurança',
        pathLabel: 'Menu Ferramentas',
        keywords: ['biometria', 'digital', 'senha digital', 'passkey', 'face id', 'fingerprint'],
        priority: 5,
        onSelect: () => setShowBiometricModal(true),
      },
      {
        id: 'adm-tool-my-credential',
        title: isAdmin
          ? 'Minha Credencial Oficial (ADM)'
          : 'Minha Credencial Oficial',
        subtitle:
          'Editar foto 3×4, RG, CPF, CNH, placa, assinar à mão na tela ou imprimir para caneta',
        category: 'Ferramenta Rápida',
        pathLabel: 'Menu Ferramentas',
        keywords: [
          'credencial',
          'crachá',
          'documento',
          'adm',
          'administrador',
          'placa',
          'assinatura',
          'foto',
        ],
        priority: 5,
        onSelect: () => setShowMyCredentialModal(true),
      }
    );

    // 3. Full Knowledge Base (Segurança & Vida / Primeiros Socorros + Gastronomia + Manuais + Central de Erros)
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
          setActiveManualAudience(audience);
          setManualInitialSearchQuery(term);
          setShowManualsModal(true);
        },
        onOpenErrorGuide: () => {
          setShowCheckupModal(true);
        },
      })
    );

    // 4. Live Catalog, Supplies & Delivery Zones (RBAC-filtered)
    if (isAdmin) {
      menuItems.forEach((item) => {
        entries.push({
          id: `adm-menu-${item.id}`,
          title: item.name,
          subtitle: `${item.category === 'prato' ? 'Prato' : item.category === 'bebida' ? 'Bebida' : 'Porção'} · ${item.active === false ? 'Pausado' : 'Ativo'}${typeof item.quantity === 'number' ? ` · Estoque: ${item.quantity}` : ''}`,
          category: 'Item do Cardápio',
          pathLabel: 'Aba Cardápio',
          keywords: [item.subCategory || '', item.category, item.description || ''],
          thumbnailUrl: item.image || undefined,
          badgeText: formatBRL(item.price),
          badgeTone: item.active === false ? 'gold' : 'neutral',
          priority: 1,
          onSelect: () => openAccordionSection('cardapio'),
        });
      });

      deliveryZones.forEach((zone) => {
        entries.push({
          id: `adm-zone-${zone.id}`,
          title: `Bairro: ${zone.neighborhood}`,
          subtitle: zone.streets || 'Taxa padrão configurada para este bairro',
          category: 'Bairro & Taxa',
          pathLabel: 'Aba Taxas',
          keywords: [zone.neighborhood, zone.streets || '', 'taxa', 'bairro', 'entrega'],
          badgeText: formatBRL(zone.fee),
          badgeTone: 'neutral',
          priority: 1,
          onSelect: () => openAccordionSection('bairros'),
        });
      });
    }

    if (isAdmin || staffProfile.canKitchen || staffProfile.canFinance) {
      supplyItems.forEach((sup) => {
        const hasMin = supplyMinAlertsEnabled && sup.minStock > 0;
        const isLow = isSupplyBelowMin(sup, supplyMinAlertsEnabled);
        entries.push({
          id: `adm-supply-${sup.id}`,
          title: sup.name,
          subtitle: hasMin
            ? `Estoque atual: ${sup.currentStock} ${sup.unit} (mín: ${sup.minStock} ${sup.unit})`
            : `Estoque atual: ${sup.currentStock} ${sup.unit}`,
          category: 'Insumo',
          pathLabel: 'Aba Insumos',
          keywords: [sup.category, sup.subGroup || '', sup.supplier || '', 'insumo'],
          badgeText: isLow ? 'Repor' : `${sup.currentStock} ${sup.unit}`,
          badgeTone: isLow ? 'gold' : 'neutral',
          priority: 1,
          onSelect: () => openAccordionSection('insumos'),
        });
      });
    }

    return entries;
  }, [
    staffProfile,
    hasAdminGlobalQuery,
    showAdminSearchModal,
    isAdmin,
    isOwnerOrDeveloperAccount,
    orders,
    storeSettings,
    menuItems,
    deliveryZones,
    supplyItems,
    supplyMinAlertsEnabled,
  ]);

  useEffect(() => {
    if (
      activeTab !== null &&
      activeTab !== 'galeria' &&
      displayedTabs.length > 0 &&
      !displayedTabs.some((t) => t.id === activeTab)
    ) {
      setActiveTab(null);
    }
  }, [displayedTabs, activeTab]);

  useEffect(() => {
    frameScreenTop('auto');
  }, []);

  const getAdmGroupForTab = (
    tabId: string
  ): 'operacao' | 'fluxo' | 'loja' | 'oficina' => {
    if (tabId === 'pedidos' || tabId === 'cozinha' || tabId === 'entregas') {
      return 'operacao';
    }
    if (
      tabId === 'insumos' ||
      tabId === 'cardapio' ||
      tabId === 'bairros' ||
      tabId === 'financeiro'
    ) {
      return 'fluxo';
    }
    if (tabId === 'config' || tabId === 'cms') {
      return 'loja';
    }
    return 'oficina';
  };

  const toggleAccordionSection = (tabId: ManagementTabId) => {
    setActiveTab((prev) => {
      const next = prev === tabId ? null : tabId;
      if (next) {
        setActiveAdmGroup(getAdmGroupForTab(next));
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            frameElementAtTop(document.getElementById(`admin-section-${next}`), {
              extraMargin: 8,
            });
          });
        });
      }
      return next;
    });
  };

  useEffect(() => {
    if (
      activeTab === null ||
      showManualsModal ||
      showSafetyManualModal ||
      showPixNarratorModal ||
      showVoiceStudioModal ||
      showAcademyModal ||
      showQuickPauseModal ||
      showCheckupModal ||
      showQuickGuideModal ||
      showShiftClosingModal ||
      showMyCredentialModal ||
      showBiometricModal ||
      showAdminSearchModal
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
    showManualsModal,
    showSafetyManualModal,
    showPixNarratorModal,
    showVoiceStudioModal,
    showAcademyModal,
    showQuickPauseModal,
    showCheckupModal,
    showQuickGuideModal,
    showShiftClosingModal,
    showMyCredentialModal,
    showBiometricModal,
    showAdminSearchModal,
  ]);

  const openAccordionSection = (tabId: ManagementTabId) => {
    const resolvedTab: ManagementTabId =
      tabId === 'sugestoes' ? 'divulgacao' : tabId === 'valor' ? 'carreira' : tabId;
    if (tabId === 'sugestoes') {
      setMarketingInitialSection({ section: 'mkt-sec-sugestoes', nonce: Date.now() });
    }
    if (tabId === 'valor') {
      setCareerPresentationNonce(Date.now());
    }
    if (resolvedTab !== 'galeria') {
      setActiveAdmGroup(getAdmGroupForTab(resolvedTab));
    }
    setActiveTab(resolvedTab);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        frameElementAtTop(document.getElementById(`admin-section-${resolvedTab}`), {
          extraMargin: 8,
        });
      });
    });
  };

  const openPixQrCodeCard = () => {
    setCmsInitialSubTab({ tab: 'loja', nonce: Date.now() });
    setActiveAdmGroup('loja');
    setActiveTab('cms');
    const tryScroll = (attempt = 0) => {
      const card = document.getElementById('admin-pix-qrcode-card');
      if (card) {
        frameAndHighlightElement(card, { preferCenter: true, focus: false });
        return;
      }
      if (attempt < 8) {
        window.setTimeout(() => tryScroll(attempt + 1), 90);
      } else {
        frameElementAtTop(document.getElementById('admin-section-cms'), {
          extraMargin: 8,
        });
      }
    };
    window.setTimeout(() => tryScroll(0), 100);
  };

  const handlePasswordStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = loginIdentifier.trim();
    if (!cleanId || !loginPassword) {
      setAuthError('Informe seu e-mail ou celular e a senha individual.');
      return;
    }
    setPasswordLoginLoading(true);
    setAuthError(null);
    try {
      const resp = await fetch('/api/staff/login', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'FarofaAuth',
        },
        body: JSON.stringify({
          identifier: cleanId,
          password: loginPassword,
          rememberMe: rememberDeviceLogin,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        authorized?: boolean;
        primaryEmail?: string | null;
        staffProfile?: StaffMember;
        error?: string;
      };

      if (resp.ok && data.authorized && data.staffProfile) {
        const directEmail =
          data.primaryEmail ||
          data.staffProfile.email ||
          (cleanId.includes('@') ? cleanId.toLowerCase() : undefined);

        if (rememberDeviceLogin) {
          const updated = rememberDeviceStaffAccount({
            id: data.staffProfile.uid,
            name: data.staffProfile.name,
            jobTitle: data.staffProfile.jobTitle || 'Equipe',
            primaryIdentifier: directEmail || cleanId,
            emails: directEmail ? [directEmail] : [],
            phones: data.staffProfile.phone ? [data.staffProfile.phone] : [],
            role: data.staffProfile.role,
          });
          setDeviceSavedAccounts(updated);
          await tryStoreBrowserPasswordCredential({
            id: directEmail || cleanId,
            password: loginPassword,
            name: data.staffProfile.name,
          });
        }

        if (directEmail && !directEmail.endsWith('.local')) {
          try {
            await signInWithEmailAndPassword(auth, directEmail, loginPassword);
          } catch {
            // Optional Firebase Email/Password auth; server session already unlocked
          }
        }

        onServerStaffSessionChange?.(data.staffProfile);
        setLoginPassword('');
        return;
      }

      setAuthError(
        data.error ||
          (resp.status === 429
            ? 'Muitas tentativas incorretas. Aguarde alguns minutos.'
            : 'E-mail/celular ou senha incorretos. Tente novamente.')
      );
    } catch {
      setAuthError('Servidor indisponível para conferir a senha. Tente entrar com Google abaixo.');
    } finally {
      setPasswordLoginLoading(false);
    }
  };

  const handleBiometricStaffLogin = async () => {
    setBiometricLoginLoading(true);
    setAuthError(null);
    setBiometricLoginNeedsTab(false);
    try {
      const result = await loginWithStaffBiometricPasskey({
        identifier: loginIdentifier.trim(),
        rememberMe: rememberDeviceLogin,
      });
      if (result.authorized && result.staffProfile) {
        if (rememberDeviceLogin) {
          const directEmail = result.primaryEmail || result.staffProfile.email || undefined;
          const updated = rememberDeviceStaffAccount({
            id: result.staffProfile.uid,
            name: result.staffProfile.name,
            jobTitle: result.staffProfile.jobTitle || 'Equipe',
            primaryIdentifier:
              directEmail || result.staffProfile.phone || result.staffProfile.uid,
            emails: directEmail ? [directEmail] : [],
            phones: result.staffProfile.phone ? [result.staffProfile.phone] : [],
            role: result.staffProfile.role,
          });
          setDeviceSavedAccounts(updated);
        }
        onServerStaffSessionChange?.(result.staffProfile);
        setLoginPassword('');
        return;
      }
      setBiometricLoginNeedsTab(Boolean(result.needsStandaloneTab));
      setAuthError(
        result.error ||
          'Não foi possível autenticar com a Senha Digital. Use sua senha ou conta Google.'
      );
    } finally {
      setBiometricLoginLoading(false);
    }
  };

  const [biometricEnv, setBiometricEnv] = useState<BiometricEnvironmentDiagnostic | null>(null);
  const [biometricNeedsTab, setBiometricNeedsTab] = useState(false);
  const [biometricAlreadyRegistered, setBiometricAlreadyRegistered] = useState(false);
  const [biometricLinkCopied, setBiometricLinkCopied] = useState(false);
  const [biometricLoginNeedsTab, setBiometricLoginNeedsTab] = useState(false);

  const inEmbeddedIframe = biometricEnv?.isEmbeddedIframe ?? isRunningInsideIframe();

  const standalonePortalUrl = useMemo(
    () =>
      biometricEnv?.standaloneUrl ||
      getStandaloneBiometricUrl('gestao', { openDigital: true }),
    [biometricEnv?.standaloneUrl]
  );

  useEffect(() => {
    if (!staffProfile || inEmbeddedIframe || typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('digital') === '1') {
        setShowBiometricModal(true);
        url.searchParams.delete('digital');
        const nextSearch = url.searchParams.toString();
        const nextPath = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
        window.history.replaceState({}, '', nextPath);
      }
    } catch {
      // ignore invalid URL parsing
    }
  }, [staffProfile, inEmbeddedIframe]);

  const handleCopyStandalonePortalUrl = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(standalonePortalUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = standalonePortalUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setBiometricLinkCopied(true);
      window.setTimeout(() => setBiometricLinkCopied(false), 3500);
    } catch {
      setBiometricFeedback({
        ok: false,
        text: `Copie manualmente este endereço e abra no Chrome/Safari: ${standalonePortalUrl}`,
      });
    }
  };

  useEffect(() => {
    if (!showBiometricModal) return;
    let cancelled = false;
    void inspectBiometricEnvironment().then((env) => {
      if (!cancelled) setBiometricEnv(env);
    });
    return () => {
      cancelled = true;
    };
  }, [showBiometricModal]);

  const handleRegisterCurrentDeviceBiometric = async (opts?: { allowReplace?: boolean }) => {
    setBiometricActionBusy(true);
    setBiometricFeedback(null);
    setBiometricNeedsTab(false);
    setBiometricAlreadyRegistered(false);
    try {
      const idToken = user ? await user.getIdToken().catch(() => null) : null;
      const result = await registerStaffBiometricPasskey({
        firebaseIdToken: idToken,
        allowReplace: Boolean(opts?.allowReplace),
      });
      if (result.ok && result.credential) {
        setBiometricPasskeys((prev) => [
          result.credential!,
          ...prev.filter((c) => c.credentialId !== result.credential!.credentialId),
        ]);
        setBiometricFeedback({
          ok: true,
          text: 'Senha Digital ativada neste aparelho. Agora você pode entrar com biometria ou continuar usando sua senha/Google.',
        });
      } else {
        setBiometricNeedsTab(Boolean(result.needsStandaloneTab));
        setBiometricAlreadyRegistered(Boolean(result.alreadyRegistered));
        setBiometricFeedback({
          ok: false,
          text: result.error || 'Não foi possível ativar a Senha Digital neste aparelho.',
        });
      }
    } finally {
      setBiometricActionBusy(false);
    }
  };

  const handleRemoveDeviceBiometric = async (credentialId: string) => {
    setBiometricActionBusy(true);
    setBiometricFeedback(null);
    try {
      const idToken = user ? await user.getIdToken().catch(() => null) : null;
      const result = await removeBiometricPasskey({
        credentialId,
        firebaseIdToken: idToken,
      });
      if (result.ok) {
        setBiometricPasskeys((prev) =>
          prev.filter((item) => item.credentialId !== credentialId)
        );
        setBiometricFeedback({
          ok: true,
          text: 'Senha Digital removida deste aparelho.',
        });
      } else {
        setBiometricFeedback({
          ok: false,
          text: result.error || 'Não foi possível remover a Senha Digital.',
        });
      }
    } finally {
      setBiometricActionBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      const emailHint =
        (loginIdentifier.includes('@') ? loginIdentifier.trim().toLowerCase() : null) ||
        staffLoginHint;
      googleProvider.setCustomParameters(
        emailHint ? { login_hint: emailHint } : {}
      );
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Não foi possível autenticar com o Google.'
      );
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'FarofaAuth',
        },
        body: JSON.stringify({ scope: 'admin' }),
      });
    } catch {
      // ignore network errors on cookie clear
    }
    await signOut(auth);
    setFirebaseStaffProfile(null);
    onServerStaffSessionChange?.(null);
    onLogoutAdmin?.();
  };

  const handleSwitchStaffAccount = async () => {
    setAuthError(null);
    setSwitchingAccount(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'FarofaAuth',
        },
        body: JSON.stringify({ scope: 'admin' }),
      }).catch(() => {});
      await signOut(auth);
      setFirebaseStaffProfile(null);
      onServerStaffSessionChange?.(null);
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Não foi possível trocar a conta do operador.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError(message);
      }
    } finally {
      setSwitchingAccount(false);
    }
  };

  return (
    <div
      data-portal-reading={portalReadingScale}
      data-portal-theme={portalTheme}
      className="min-h-dvh w-full max-w-full overflow-x-clip bg-[#FBF7F0] p-2 sm:p-4 font-brand-sans text-[#2D1C15]"
    >
      {privacyCurtainActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[90] bg-[#2D1C15] text-[#FAF6EA] flex flex-col items-center justify-center p-6 text-center select-none"
        >
          <ShieldCheck className="w-10 h-10 text-[#F0B41E] mb-3" />
          <p className="font-brand-impact text-xl tracking-wider uppercase">
            Tela Protegida
          </p>
          <p className="text-xs text-[#F5EDE3]/80 mt-1 max-w-xs">
            Proteção anti-captura ativada neste ambiente.
          </p>
        </div>
      )}

      {captureNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[80] max-w-sm w-[calc(100%-2rem)] bg-[#2D1C15] text-[#FAF6EA] border border-[#F0B41E]/40 rounded-lg px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 shadow-lg"
        >
          <span>{captureNotice}</span>
          <button
            type="button"
            onClick={dismissNotice}
            className="text-[#F0B41E] font-extrabold uppercase text-[11px] shrink-0"
          >
            Ok
          </button>
        </div>
      )}

      <div className="max-w-[1440px] mx-auto space-y-3 sm:space-y-4 min-w-0">
        {/* Top Management Bar (Compact, Symmetrical, Low-Scroll — hidden in Foco Leitura) */}
        {!portalFocusMode && (
          <header
            data-portal-toolbar="true"
            className="w-full max-w-full min-w-0 overflow-hidden bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-3 py-1.5"
          >
            {/* Slim Single-Row Header: Brand Title + Sync Status + Primary Store Return */}
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-brand-impact text-base sm:text-lg tracking-wider text-[#2D1C15] leading-tight break-words">
                  {storeSettings.storeName}{' '}
                  <span className="text-[#3E482A]">· GESTÃO</span>
                </h1>
                <span
                  title={isOnline ? 'Conectado' : 'Sem conexão'}
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${
                    isOnline ? 'text-[#3E482A]' : 'text-[#6B4D3E]'
                  }`}
                >
                  {isOnline ? (
                    <Wifi className="w-3.5 h-3.5" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
                </span>
                {pendingSyncCount > 0 && (
                  <button
                    type="button"
                    onClick={onTriggerSync}
                    disabled={!isOnline}
                    title={`Sincronizar ${pendingSyncCount} pendência(s)`}
                    className="min-h-[32px] px-2 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span className="font-price">{pendingSyncCount}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {staffProfile && !isSubscriptionSuspendedForUser && (
                  <div className="hidden md:flex items-center gap-1.5 px-2 text-right leading-tight border-r border-[#2D1C15]/10 mr-0.5">
                    <UserIcon className="w-3.5 h-3.5 text-[#3E482A] shrink-0" aria-hidden="true" />
                    <span className="text-[11px] font-semibold text-[#2D1C15] truncate max-w-[140px]">
                      {staffProfile.name}
                    </span>
                  </div>
                )}
                {(!staffProfile || isSubscriptionSuspendedForUser) && onOpenHome && (
                  <button
                    type="button"
                    onClick={onOpenHome}
                    title="Voltar ao Início"
                    aria-label="Voltar ao Início"
                    className="min-h-[36px] min-w-[36px] rounded-[4px] text-[#3E482A] hover:bg-[#F6EFE6] inline-flex items-center justify-center transition-colors"
                  >
                    <Home className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onBackToStore}
                  title="Abrir Cardápio"
                  aria-label="Abrir Cardápio"
                  className="min-h-[36px] min-w-[36px] rounded-[4px] text-[#3E482A] hover:bg-[#F6EFE6] inline-flex items-center justify-center transition-colors"
                >
                  <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
                </button>
                {staffProfile && isSubscriptionSuspendedForUser && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title="Sair da conta"
                    aria-label="Sair da conta atual"
                    className="min-h-[34px] min-w-[34px] rounded-[3px] text-[#6B4D3E] hover:text-red-700 hover:bg-red-50 flex items-center justify-center transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </header>
        )}

        {/* Discreet 14h45 Operational Closing Reminder Banner (14:45–15:30 Rio time) */}
        {(() => {
          const isClosingWindow =
            (rioClockParts.hour === 14 && rioClockParts.minute >= 45) ||
            (rioClockParts.hour === 15 && rioClockParts.minute <= 30);
          const canSeeClosing =
            Boolean(staffProfile) &&
            (isAdmin || Boolean(staffProfile?.canOrders) || Boolean(staffProfile?.canFinance));
          if (!isClosingWindow || !canSeeClosing || closingReminderDismissed) return null;
          const openCount = orders.filter(
            (o) =>
              !o.isTestOrder &&
              o.workflowStatus !== 'entregue' &&
              o.workflowStatus !== 'cancelado'
          ).length;
          return (
            <div
              role="status"
              className="bg-[#FFF9E8] border border-[#C99212]/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_2px_10px_rgba(45,28,21,0.05)]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Clock className="w-5 h-5 text-[#9A6700] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#2D1C15]">
                    Lembrete de Fechamento · Turno encerra às 15h00
                  </p>
                  <p className="text-xs text-[#6B4D3E]">
                    {openCount > 0
                      ? `${openCount} pedido(s) em aberto no momento. Confira a cozinha e finalize o resumo do dia.`
                      : 'Nenhum pedido pendente no momento. Você já pode gerar o resumo de fechamento do turno.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowShiftClosingModal(true)}
                  className="min-h-[44px] px-3.5 rounded-[4px] bg-[#3E482A] hover:bg-[#323B22] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                >
                  <ClipboardList className="w-4 h-4 text-[#F0B41E]" />
                  <span>Abrir Fechamento (15h)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClosingReminderDismissed(true);
                    try {
                      window.localStorage.setItem(
                        `farofa_1445_closing_dismissed_${getTodayDateKey()}`,
                        '1'
                      );
                    } catch {
                      // ignore storage
                    }
                  }}
                  aria-label="Dispensar lembrete de fechamento hoje"
                  className="min-h-[44px] min-w-[44px] rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] flex items-center justify-center hover:bg-[#F8F2EA]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })()}

        {/* Live Incoming Pix Arrival Announcement Banner */}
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
                className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Auth States */}
        {authLoading ? (
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-10 text-center space-y-2">
            <RefreshCw className="w-7 h-7 text-[#3E482A] animate-spin mx-auto" />
            <p className="text-sm font-semibold text-[#2D1C15]">
              Validando credenciais e permissões da equipe...
            </p>
          </div>
        ) : !staffProfile && !user ? (
          <div className="max-w-md mx-auto bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-6 space-y-4 shadow-[0_6px_24px_rgba(45,28,21,0.06)]">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-[#EEF3EB] border border-[#3E482A]/20 text-[#3E482A] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-7 h-7" />
              </div>
              {adminUnlocked && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/20 text-[#3E482A] text-[11px] font-bold uppercase tracking-wider">
                  <span>Acesso Validado ✓</span>
                </div>
              )}
              <h2 className="font-brand-impact text-2xl text-[#2D1C15] tracking-wide uppercase">
                ACESSO DA EQUIPE &amp; GESTÃO
              </h2>
              <p className="text-xs text-[#6B4D3E] leading-relaxed">
                Entre com seu e-mail ou celular cadastrado e senha individual, ou conecte com sua conta Google autorizada.
              </p>
            </div>

            {deviceSavedAccounts.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  Contas salvas neste aparelho
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {deviceSavedAccounts.slice(0, 4).map((acc) => {
                    const isSelected =
                      loginIdentifier.trim().toLowerCase() ===
                      acc.primaryIdentifier.trim().toLowerCase();
                    return (
                      <div
                        key={acc.id}
                        className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                          isSelected
                            ? 'bg-[#EEF3EB] border-[#3E482A] text-[#55643A]'
                            : 'bg-[#FAF6EA] border-[#2D1C15]/12 text-[#55643A]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setLoginIdentifier(acc.primaryIdentifier);
                            setAuthError(null);
                            window.requestAnimationFrame(() => {
                              loginPasswordInputRef.current?.focus();
                            });
                          }}
                          className="min-h-[38px] px-2.5 text-left"
                        >
                          <span className="font-bold block leading-tight">
                            {acc.name.split(/\s+/).slice(0, 2).join(' ')}
                          </span>
                          <span className="text-[10px] text-[#6B4D3E] block leading-tight">
                            {acc.jobTitle}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeviceSavedAccounts(forgetDeviceStaffAccount(acc.id))
                          }
                          aria-label={`Remover atalho de ${acc.name}`}
                          className="min-h-[38px] min-w-[32px] flex items-center justify-center text-[#6B4D3E]/70 hover:text-red-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <form
              method="post"
              autoComplete="on"
              onSubmit={(e) => void handlePasswordStaffLogin(e)}
              className="space-y-3"
            >
              <div>
                <label
                  htmlFor="portal-staff-identifier"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E] mb-1"
                >
                  E-mail ou Celular
                </label>
                <div className="relative flex items-center">
                  <UserIcon className="w-4 h-4 text-[#6B4D3E] absolute left-3 pointer-events-none" />
                  <input
                    id="portal-staff-identifier"
                    name="username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={loginIdentifier}
                    onChange={(e) => {
                      setLoginIdentifier(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    placeholder="E-mail ou celular com DDD"
                    className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-sm font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/55"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="portal-staff-password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E] mb-1"
                >
                  Senha Individual
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-[#6B4D3E] absolute left-3 pointer-events-none" />
                  <input
                    ref={loginPasswordInputRef}
                    id="portal-staff-password"
                    name="password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    placeholder="Digite sua senha"
                    className="w-full min-h-[44px] pl-9 pr-11 py-2 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-sm font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/55"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-1 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-[#6B4D3E] font-semibold">
                <input
                  type="checkbox"
                  checked={rememberDeviceLogin}
                  onChange={(e) => setRememberDeviceLogin(e.target.checked)}
                  className="w-4 h-4 accent-[#3E482A] rounded"
                />
                <span>Manter salvo neste aparelho</span>
              </label>

              {authError && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-300 text-red-800 rounded-lg p-2.5 text-xs font-semibold text-center"
                >
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={passwordLoginLoading}
                className="btn-quiet-primary w-full h-[48px] px-5 flex items-center justify-center gap-2 font-brand-sans disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {passwordLoginLoading ? 'Verificando...' : 'Entrar com Senha'}
                </span>
              </button>
            </form>

            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#6B4D3E]">
              <span className="flex-1 h-px bg-[#2D1C15]/12" />
              <span>ou acesse de outra forma</span>
              <span className="flex-1 h-px bg-[#2D1C15]/12" />
            </div>

            <div className="space-y-2">
              {biometricSupported && (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={biometricLoginLoading}
                    onClick={() => void handleBiometricStaffLogin()}
                    className="w-full min-h-[46px] px-5 rounded-lg bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/30 text-[#2D1C15] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    <Fingerprint className="w-4 h-4 text-[#3E482A] shrink-0" />
                    <span>
                      {biometricLoginLoading
                        ? 'Confirmando biometria...'
                        : 'Entrar com Senha Digital (Opcional)'}
                    </span>
                  </button>
                  {biometricLoginNeedsTab && (
                    <a
                      href={standalonePortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[42px] px-4 rounded-lg bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                      <span>Abrir Portal em Aba Direta</span>
                    </a>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full min-h-[46px] px-5 rounded-lg bg-[#FAF6EA] hover:bg-[#F3E9D8] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <LogIn className="w-4 h-4 text-[#3E482A]" />
                <span>Entrar com Google</span>
              </button>
            </div>
          </div>
        ) : !staffProfile ? (
          <div className="max-w-md mx-auto bg-[#FFFFFF] border border-red-300 rounded-xl p-6 text-center space-y-4 shadow-[0_6px_24px_rgba(45,28,21,0.06)]">
            <div className="w-14 h-14 rounded-full bg-red-50 border border-red-300 text-red-700 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <h2 className="font-brand-impact text-2xl text-[#2D1C15] uppercase">
                CONTA NÃO AUTORIZADA
              </h2>
              <p className="text-xs text-[#6B4D3E] mt-1">
                O e-mail <strong className="text-[#2D1C15]">{user?.email || 'informado'}</strong> ainda não foi liberado no
                painel de equipe pelo Administrador.
              </p>
            </div>
            {authError && (
              <p className="text-xs text-red-700 font-semibold">{authError}</p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onBackToStore}
                className="min-h-[44px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-semibold uppercase tracking-wider"
              >
                Voltar à Loja
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[44px] bg-red-600 hover:bg-red-500 text-white text-xs font-semibold uppercase tracking-wider"
              >
                Trocar Conta
              </button>
            </div>
          </div>
        ) : isSubscriptionSuspendedForUser ? (
          <div className="max-w-lg mx-auto bg-[#FFFFFF] border-2 border-[#F0B41E] rounded-xl p-6 text-center space-y-4 shadow-[0_8px_28px_rgba(45,28,21,0.08)]">
            <div className="w-14 h-14 rounded-full bg-[#F8F2EA] border border-[#F0B41E] text-[#2D1C15] flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7 text-[#2D1C15]" />
            </div>
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#6B4D3E]">
                LICENÇA COMERCIAL SAAS · J9 TEK — DESIGN &amp; SOLUÇÕES
              </p>
              <h2 className="font-brand-impact text-2xl text-[#2D1C15] uppercase tracking-wide">
                PAINEL DE GESTÃO TEMPORARIAMENTE PAUSADO
              </h2>
              <p className="text-sm text-[#2D1C15] leading-relaxed bg-[#FBF7F0] border border-[#2D1C15]/10 rounded-lg p-3.5">
                {runtimeConfig?.subscriptionNotice ||
                  'Licença comercial temporariamente pausada. Entre em contato com o suporte técnico J9 tek — Design & Soluções para regularização imediata do painel administrativo.'}
              </p>
              <p className="text-xs text-[#6B4D3E]">
                A vitrine pública continua disponível para consulta dos clientes. Assim que a licença for regularizada, o acesso integral é restaurado automaticamente.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onBackToStore}
                className="min-h-[46px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#F8F2EA] text-[#2D1C15] text-xs font-semibold uppercase tracking-wider rounded-[3px]"
              >
                Voltar à Loja
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-quiet-primary min-h-[46px] text-xs font-semibold uppercase tracking-wider"
              >
                Trocar Conta / Sair
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Always-Visible Sticky Search + Vertical Three-Dots (`⋮`) Accessibility Bar */}
            <PortalGlobalSearchBar
              sticky
              isSectionOpen={activeTab !== null}
              query={portalGlobalQuery}
              onChangeQuery={setPortalGlobalQuery}
              matches={adminAccordionMatches}
              deepEntries={adminDeepSearchEntries}
              onOpenTopMatch={(matchedId) => {
                if (matchedId === 'pix-qrcode-loja') {
                  openPixQrCodeCard();
                } else if (matchedId === 'seguranca') {
                  setSafetyInitialModule('socorros');
                  setSafetyInitialSearchQuery('');
                  setShowSafetyManualModal(true);
                } else if (matchedId === 'gastronomia') {
                  setAcademyInitialModule('higienizacao');
                  setAcademyInitialSearchQuery('');
                  setShowAcademyModal(true);
                } else if (matchedId === 'manuais') {
                  setActiveManualAudience(isAdmin ? 'administrador' : 'funcionarios');
                  setManualInitialSearchQuery('');
                  setShowManualsModal(true);
                } else if (matchedId === 'voz-studio') {
                  setShowVoiceStudioModal(true);
                } else if (matchedId === 'voz-pix') {
                  setShowPixNarratorModal(true);
                } else if (matchedId === 'checkup-erros') {
                  setShowCheckupModal(true);
                } else {
                  openAccordionSection(matchedId as ManagementTabId);
                }
                setPortalGlobalQuery('');
              }}
              onOpenDeepSearch={() => setShowAdminSearchModal(true)}
              placeholder="Buscar tudo no painel ADM (ex: primeiros socorros, pix, voz, manuais, pratos)..."
              variant="admin"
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
                    onClick={() => openNotesModal()}
                    title={
                      unreadTeamNoticesCount > 0
                        ? `Bloco de Notas — ${unreadTeamNoticesCount} recado(s) novo(s) da equipe`
                        : 'Bloco de Notas & Recados da Equipe'
                    }
                    aria-label={
                      unreadTeamNoticesCount > 0
                        ? `Abrir Bloco de Notas (${unreadTeamNoticesCount} recado(s) da equipe)`
                        : 'Abrir Bloco de Notas'
                    }
                    className={`relative w-9 h-9 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                      unreadTeamNoticesCount > 0
                        ? 'border-[#3E482A]/40 bg-[#EEF3EB] hover:bg-[#E2ECDD] text-[#3E482A]'
                        : 'border-[#2D1C15]/12 bg-[#FAF6EA]/85 hover:bg-[#EFE7DC] text-[#2D1C15]'
                    }`}
                  >
                    <NotebookPen className="w-[17px] h-[17px] text-[#3E482A]" />
                    {unreadTeamNoticesCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full font-price tabular-nums text-[9.5px] font-extrabold leading-none flex items-center justify-center bg-[#3E482A] text-[#FAF6EA] ring-1 ring-[#FFFFFF]"
                      >
                        {unreadTeamNoticesCount > 9 ? '9+' : unreadTeamNoticesCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSafetyInitialModule('socorros');
                      setSafetyInitialSearchQuery('');
                      setShowSafetyManualModal(true);
                    }}
                    aria-pressed={showSafetyManualModal}
                    title="Segurança & Vida (Primeiros Socorros, Alergias e Cura Natural)"
                    aria-label="Abrir Segurança & Vida"
                    className={`w-9 h-9 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                      showSafetyManualModal
                        ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                        : 'border-[#2D1C15]/12 bg-[#FAF6EA]/85 hover:bg-[#EFE7DC] text-[#2D1C15]'
                    }`}
                  >
                    <ShieldCheck
                      className={`w-[17px] h-[17px] ${
                        showSafetyManualModal ? 'text-[#FAF6EA]' : 'text-[#3E482A]'
                      }`}
                    />
                  </button>
                  {(isAdmin || staffProfile?.canKitchen || staffProfile?.canFinance) &&
                    (() => {
                      const lowSuppliesShortcutCount = supplyItems.filter((s) =>
                        isSupplyBelowMin(s, supplyMinAlertsEnabled)
                      ).length;
                      const isInsumosOpen = activeTab === 'insumos';
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            isInsumosOpen
                              ? toggleAccordionSection('insumos')
                              : openAccordionSection('insumos')
                          }
                          aria-pressed={isInsumosOpen}
                          title={
                            lowSuppliesShortcutCount > 0
                              ? `Insumos & Estoque — ${lowSuppliesShortcutCount} item(ns) para repor`
                              : 'Insumos & Estoque'
                          }
                          aria-label={
                            lowSuppliesShortcutCount > 0
                              ? `Abrir Insumos (${lowSuppliesShortcutCount} para repor)`
                              : 'Abrir Insumos'
                          }
                          className={`relative w-9 h-9 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                            isInsumosOpen
                              ? 'bg-[#B7791F] border-[#B7791F] text-[#FAF6EA]'
                              : lowSuppliesShortcutCount > 0
                                ? 'border-[#B7791F]/45 bg-[#FDF8E8] hover:bg-[#F9EECA] text-[#8F5D14]'
                                : 'border-[#2D1C15]/12 bg-[#FAF6EA]/85 hover:bg-[#EFE7DC] text-[#2D1C15]'
                          }`}
                        >
                          <Package
                            className={`w-[17px] h-[17px] ${
                              isInsumosOpen
                                ? 'text-[#FAF6EA]'
                                : lowSuppliesShortcutCount > 0
                                  ? 'text-[#B7791F]'
                                  : 'text-[#3E482A]'
                            }`}
                          />
                          {lowSuppliesShortcutCount > 0 && (
                            <span
                              aria-hidden="true"
                              className={`absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full font-price tabular-nums text-[9.5px] font-extrabold leading-none flex items-center justify-center ${
                                isInsumosOpen
                                  ? 'bg-[#FAF6EA] text-[#8A5610]'
                                  : 'bg-[#B7791F] text-[#FAF6EA] ring-1 ring-[#FFFFFF]'
                              }`}
                            >
                              {lowSuppliesShortcutCount > 99 ? '99+' : lowSuppliesShortcutCount}
                            </span>
                          )}
                        </button>
                      );
                    })()}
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
                  variant="admin"
                  menuTitle="Ferramentas & Acessibilidade"
                  triggerAriaLabel="Menu de ferramentas, conta e acessibilidade do painel administrativo"
                  showTriggerLabel={false}
                  extraContent={(closeMenu) => {
                    const pausedCount = menuItems.filter((m) => m.active === false).length;
                    return (
                      <div className="space-y-3">
                        {/* Operação do Turno */}
                        <div className="space-y-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]/80">
                            Operação do Turno
                          </p>
                          <div className="space-y-1">
                            {canTogglePeakMode && (
                              <button
                                type="button"
                                aria-pressed={peakMode}
                                onClick={() => {
                                  togglePeakMode();
                                  closeMenu();
                                }}
                                className={`w-full min-h-[42px] px-2.5 rounded-md text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                                  peakMode
                                    ? 'bg-[#2D1C15] text-[#F0B41E]'
                                    : 'bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-2 truncate">
                                  <Zap className={`w-4 h-4 shrink-0 ${peakMode ? 'text-[#F0B41E]' : 'text-[#3E482A]'}`} />
                                  <span className="truncate">Modo Pico (11h–14h)</span>
                                </span>
                                <span className="text-[10px] font-bold uppercase shrink-0">
                                  {peakMode ? 'On' : 'Off'}
                                </span>
                              </button>
                            )}

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowQuickPauseModal(true);
                                  closeMenu();
                                }}
                                className={`w-full min-h-[42px] px-2.5 rounded-md text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                                  pausedCount > 0
                                    ? 'bg-red-50 hover:bg-red-100 text-[#991B1B]'
                                    : 'bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-2 truncate">
                                  <PauseCircle className={`w-4 h-4 shrink-0 ${pausedCount > 0 ? 'text-[#B91C1C]' : 'text-[#3E482A]'}`} />
                                  <span className="truncate">
                                    {pausedCount > 0 ? `Falta / Pausados (${pausedCount})` : 'Pausar Itens'}
                                  </span>
                                </span>
                              </button>
                            )}

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  openAccordionSection('galeria');
                                  closeMenu();
                                }}
                                className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
                              >
                                <span className="inline-flex items-center gap-2 truncate">
                                  <Images className="w-4 h-4 text-[#3E482A] shrink-0" />
                                  <span className="truncate">Galeria Oficial</span>
                                </span>
                                <span className="text-[10px] font-bold uppercase shrink-0 text-[#6B4D3E]">
                                  Fotos
                                </span>
                              </button>
                            )}

                            {isAdmin && onEnterStorefrontEdit && (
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
                                  ADM
                                </span>
                              </button>
                            )}

                            {(isAdmin || staffProfile.canOrders || staffProfile.canFinance) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowShiftClosingModal(true);
                                  closeMenu();
                                }}
                                className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                              >
                                <ClipboardList className="w-4 h-4 text-[#3E482A] shrink-0" />
                                <span className="truncate">Fechamento do Turno</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setShowPixNarratorModal(true);
                                closeMenu();
                              }}
                              className={`w-full min-h-[42px] px-2.5 rounded-md text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                                pixNarrator.prefs.enabled
                                  ? 'bg-[#3E482A] text-[#FAF6EA]'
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
                                setShowVoiceStudioModal(true);
                                closeMenu();
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <Volume2 className="w-4 h-4 text-[#3E482A] shrink-0" />
                                <span className="truncate">Central de Voz &amp; Áudios</span>
                              </span>
                              <span className="text-[10px] font-bold uppercase shrink-0 text-[#6B4D3E]">
                                Estúdio
                              </span>
                            </button>

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  openPixQrCodeCard();
                                  closeMenu();
                                }}
                                className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center justify-between gap-2 transition-colors"
                              >
                                <span className="inline-flex items-center gap-2 truncate">
                                  <QrCode className="w-4 h-4 text-[#3E482A] shrink-0" />
                                  <span className="truncate">QR Code PIX de Pagamento</span>
                                </span>
                                <span className="text-[10px] font-bold uppercase shrink-0 text-[#3E482A]">
                                  {storeSettings.pixEnabled !== false && storeSettings.pixKey?.trim()
                                    ? 'Ativo'
                                    : 'Off'}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setShowAdminSearchModal(true);
                                closeMenu();
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                            >
                              <Search className="w-4 h-4 text-[#3E482A] shrink-0" />
                              <span className="truncate">Busca Avançada (Ctrl+K)</span>
                            </button>
                          </div>
                        </div>

                        {/* Guias & Suporte */}
                        <div className="space-y-1 pt-2 border-t border-[#2D1C15]/10">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]/80">
                            Guias & Suporte
                          </p>
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                setShowQuickGuideModal(true);
                                closeMenu();
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                            >
                              <Compass className="w-4 h-4 text-[#3E482A] shrink-0" />
                              <span className="truncate">Guia Rápido (1 Página)</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setActiveManualAudience(isAdmin ? 'administrador' : 'funcionarios');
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
                                setAcademyInitialModule('impressora');
                                setAcademyInitialSearchQuery('');
                                setShowAcademyModal(true);
                                closeMenu();
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                            >
                              <Printer className="w-4 h-4 text-[#3E482A] shrink-0" />
                              <span className="truncate">Impressora 80mm</span>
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

                            {(isAdmin || isAuthorizedDeveloperEmail(user?.email)) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowCheckupModal(true);
                                  closeMenu();
                                }}
                                className={`w-full min-h-[42px] px-2.5 rounded-md text-xs font-semibold flex items-center gap-2 transition-colors ${
                                  lastDiagnosticError
                                    ? 'bg-[#FFF9EC] hover:bg-[#FBF0CE] text-[#9A6700]'
                                    : 'bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15]'
                                }`}
                              >
                                <Activity className="w-4 h-4 text-[#3E482A] shrink-0" />
                                <span className="truncate">Check-up do Sistema</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Conta & Navegação */}
                        <div className="space-y-1 pt-2 border-t border-[#2D1C15]/10">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]/80">
                            Conta · {staffProfile.name}
                          </p>
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                setShowMyCredentialModal(true);
                                closeMenu();
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                            >
                              <BadgeCheck className="w-4 h-4 text-[#3E482A] shrink-0" />
                              <span className="truncate">Minha Credencial Oficial</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setShowBiometricModal(true);
                                closeMenu();
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                            >
                              <Fingerprint className="w-4 h-4 text-[#3E482A] shrink-0" />
                              <span className="truncate">Senha Digital (Biometria)</span>
                            </button>

                            <button
                              type="button"
                              disabled={switchingAccount}
                              onClick={() => {
                                closeMenu();
                                void handleSwitchStaffAccount();
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-md bg-[#F8F2EA]/70 hover:bg-[#EFE7DC] disabled:opacity-50 text-[#2D1C15] text-xs font-semibold flex items-center gap-2 transition-colors"
                            >
                              <ArrowLeftRight className="w-4 h-4 text-[#3E482A] shrink-0" />
                              <span className="truncate">
                                {switchingAccount ? 'Trocando operador...' : 'Trocar Operador / Turno'}
                              </span>
                            </button>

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
                                handleSignOut();
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-md bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-2 transition-colors"
                            >
                              <LogOut className="w-4 h-4 shrink-0" />
                              <span className="truncate">Sair da Conta</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                </div>
              }
            />

            {!user && (
              <div className="bg-[#FAF6EA] border border-[#3E482A]/20 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="text-[#6B4D3E]">
                  Sessão individual ativa para{' '}
                  <strong className="text-[#55643A]">{staffProfile.name}</strong>. Conecte sua conta Google para sincronização ao vivo na nuvem.
                </p>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  className="min-h-[40px] px-3 rounded-md bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Conectar Google (nuvem ao vivo)</span>
                </button>
              </div>
            )}

            {/* Instant Plain-Portuguese Diagnostic Banner (shown immediately if a cloud error happens) */}
            {lastDiagnosticError && (
              <div
                role="alert"
                className="bg-[#FFF9EC] border border-[#F0B41E] rounded-xl px-4 py-3 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <AlertTriangle className="w-5 h-5 text-[#9A6700] shrink-0 mt-0.5" />
                  <div className="space-y-0.5 text-xs text-[#2D1C15]">
                    <p className="font-bold uppercase tracking-wide">
                      {lastDiagnosticError.title}
                    </p>
                    <p className="text-[#4F362B] leading-relaxed">
                      {lastDiagnosticError.whatHappened}
                    </p>
                    <p className="text-[#3E482A] font-medium">
                      O que fazer: {lastDiagnosticError.whatToDo}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 max-w-full">
                  {(isAdmin || isAuthorizedDeveloperEmail(user?.email)) && (
                    <button
                      type="button"
                      onClick={() => setShowCheckupModal(true)}
                      className="min-h-[38px] px-3 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-semibold uppercase tracking-wider"
                    >
                      Abrir Check-up
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setLastDiagnosticError(null)}
                    aria-label="Fechar aviso de diagnóstico"
                    className="min-h-[38px] min-w-[38px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Active Peak Mode Banner (11h–14h Operational Focus) */}
            {peakMode && canTogglePeakMode && (
              <div className="bg-[#2D1C15] text-[#FAF6EA] border border-[#F0B41E]/45 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Zap className="w-4 h-4 text-[#F0B41E] shrink-0" />
                  <p className="text-xs font-bold leading-snug">
                    <span className="text-[#F0B41E] uppercase tracking-wider">
                      Modo Pico (11h–14h) Ativo:
                    </span>{' '}
                    exibindo apenas Pedidos, Cozinha e Entregas. Back-office recolhido.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowQuickPauseModal(true)}
                      className="min-h-[38px] px-3 rounded-[3px] bg-[#991B1B] hover:bg-[#B91C1C] text-[#FFFFFF] text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                    >
                      <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {(() => {
                          const totalPaused = countAllPausedItems(menuItems, siteCms);
                          return totalPaused > 0
                            ? `Pausar (${totalPaused})`
                            : 'Pausar Item';
                        })()}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={togglePeakMode}
                    className="min-h-[38px] px-3 rounded-[3px] bg-[#FAF6EA] text-[#2D1C15] text-[11px] font-extrabold uppercase tracking-wider hover:bg-[#F0B41E] transition-colors shrink-0"
                  >
                    Painel Completo
                  </button>
                </div>
              </div>
            )}

            {/* Direct Top-Level Routine Bar (Hierarchical Prato & Vitrine + Live Pagamentos + Galeria + Pausar) */}
            {isAdmin && activeTab === null && !peakMode && (
              <PratoDiaQuickSpotlightBar
                menuItems={menuItems}
                pratoDiaSchedules={pratoDiaSchedules}
                orders={orders}
                pausedItemsCount={countAllPausedItems(menuItems, siteCms)}
                currentActor={{
                  uid: staffProfile.uid,
                  name: staffProfile.name,
                  email: staffProfile.email,
                }}
                onOpenPratoDoDiaPlanner={() => {
                  setCatalogInitialSubView({
                    view: 'prato_dia',
                    nonce: Date.now(),
                  });
                  openAccordionSection('cardapio');
                }}
                onOpenEditDishes={() => {
                  setCatalogInitialSubView({
                    view: 'itens',
                    nonce: Date.now(),
                  });
                  openAccordionSection('cardapio');
                }}
                onOpenNewDish={() => {
                  setCatalogInitialSubView({
                    view: 'novo',
                    nonce: Date.now(),
                  });
                  openAccordionSection('cardapio');
                }}
                onOpenPhotoStudio={() => {
                  setCatalogInitialSubView({
                    view: 'enquadrar',
                    nonce: Date.now(),
                  });
                  openAccordionSection('cardapio');
                }}
                onOpenOrdersTab={() => openAccordionSection('pedidos')}
                onOpenGallery={() => openAccordionSection('galeria')}
                onOpenQuickPause={() => setShowQuickPauseModal(true)}
                onEnterStorefrontEdit={onEnterStorefrontEdit}
              />
            )}

            {/* Quick-Jump Strip for Pinned ADM Modules (appears only when user bookmarks a section) */}
            {activeTab === null && admBookmarkedTabs.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 pb-0.5 text-xs">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                  <Bookmark className="w-3 h-3 text-[#B57B0E]" fill="currentColor" />
                  <span>Fixados:</span>
                </span>
                {admBookmarkedTabs.map((bmId) => {
                  if (bmId === 'gastronomia') {
                    return (
                      <button
                        key="bm-gastronomia"
                        type="button"
                        onClick={() => {
                          setAcademyInitialModule('higienizacao');
                          setShowAcademyModal(true);
                        }}
                        className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#2D1C15] hover:text-[#3E482A] underline-offset-4 hover:underline transition-colors"
                      >
                        <span className="font-price text-[10px] text-[#6B4D3E]">12</span>
                        <span>Gastronomia</span>
                      </button>
                    );
                  }
                  const targetTab = displayedTabs.find((t) => t.id === bmId);
                  if (!targetTab) return null;
                  return (
                    <button
                      key={`bm-${targetTab.id}`}
                      type="button"
                      onClick={() => toggleAccordionSection(targetTab.id)}
                      className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#2D1C15] hover:text-[#3E482A] underline-offset-4 hover:underline transition-colors"
                    >
                      <span>{targetTab.label}</span>
                      {targetTab.badge && targetTab.badge > 0 ? (
                        <span className="font-price tabular-nums text-[10.5px] font-bold text-[#B45309]">
                          ({targetTab.badge})
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Chromatic 4-Group Navigation Bar (Operação open by default) */}
            {(() => {
              const showGastronomiaTile = !peakMode || !canTogglePeakMode;
              const groupDefs: Array<{
                id: 'operacao' | 'fluxo' | 'loja' | 'oficina';
                label: string;
                tone: ChromaticGroupTone;
                icon: React.ReactNode;
              }> = [
                {
                  id: 'operacao',
                  label: 'Operação',
                  tone: 'terracotta',
                  icon: <Flame className="w-4 h-4 shrink-0" />,
                },
                {
                  id: 'fluxo',
                  label: 'Fluxo & Caixa',
                  tone: 'amber',
                  icon: <Wallet className="w-4 h-4 shrink-0" />,
                },
                {
                  id: 'loja',
                  label: 'Loja & Equipe',
                  tone: 'olive',
                  icon: <Settings className="w-4 h-4 shrink-0" />,
                },
                {
                  id: 'oficina',
                  label: 'Oficina & Marca',
                  tone: 'plum',
                  icon: <Megaphone className="w-4 h-4 shrink-0" />,
                },
              ];

              const admGroupOptions: ChromaticGroupOption<
                'operacao' | 'fluxo' | 'loja' | 'oficina'
              >[] = groupDefs
                .map((def) => {
                  const tabsInGroup = displayedTabs.filter(
                    (t) => getAdmGroupForTab(t.id) === def.id
                  );
                  const extraGastro = def.id === 'oficina' && showGastronomiaTile ? 1 : 0;
                  const alertSum = tabsInGroup.reduce((sum, t) => {
                    if (typeof t.badge === 'number' && t.badge > 0) return sum + t.badge;
                    return sum;
                  }, 0);
                  return {
                    ...def,
                    itemCount: tabsInGroup.length + extraGastro,
                    alertCount: alertSum > 0 ? alertSum : undefined,
                  };
                })
                .filter((g) => g.itemCount > 0);

              const resolvedAdmGroup = admGroupOptions.some((g) => g.id === activeAdmGroup)
                ? activeAdmGroup
                : (admGroupOptions[0]?.id ?? 'operacao');

              const visibleGroupTabs =
                activeTab !== null
                  ? displayedTabs.filter((t) => t.id === activeTab)
                  : hasAdminGlobalQuery
                    ? displayedTabs
                    : displayedTabs.filter(
                        (t) => getAdmGroupForTab(t.id) === resolvedAdmGroup
                      );

              const showGastroNow =
                activeTab === null &&
                showGastronomiaTile &&
                (hasAdminGlobalQuery || resolvedAdmGroup === 'oficina');

              const visibleTileCount = visibleGroupTabs.length + (showGastroNow ? 1 : 0);

              const symmetricalGridClass =
                activeTab !== null
                  ? 'grid grid-cols-1 gap-2 min-w-0'
                  : portalLayoutMode === 'list'
                    ? 'grid grid-cols-1 gap-1.5 min-w-0'
                    : visibleTileCount === 2
                      ? 'grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0'
                      : visibleTileCount === 4
                        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 min-w-0'
                        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 min-w-0';

              const ADM_TAB_GROUP_TONES: Record<string, ChromaticGroupTone> = {
                pedidos: 'terracotta',
                cozinha: 'terracotta',
                entregas: 'terracotta',
                insumos: 'amber',
                cardapio: 'amber',
                bairros: 'amber',
                financeiro: 'amber',
                config: 'olive',
                cms: 'olive',
                divulgacao: 'plum',
                carreira: 'plum',
              };

              return (
                <>
                  {activeTab === null && (
                    <PortalChromaticGroupBar
                      groups={admGroupOptions}
                      activeGroupId={resolvedAdmGroup}
                      onSelectGroup={setActiveAdmGroup}
                      ariaLabel="Grupos do painel administrativo"
                    />
                  )}

                  {/* Panoramic Button Grid or Dedicated Open Screen */}
                  <div
                    aria-label="Seções operacionais da gestão"
                    className={symmetricalGridClass}
                  >
                    {visibleGroupTabs.map((tab) => {
                      const isOpen = activeTab === tab.id;
                      const searchMatch = adminAccordionMatches.get(tab.id);
                      const isHighlighted = hasAdminGlobalQuery && Boolean(searchMatch);
                      const isDimmed = hasAdminGlobalQuery && !searchMatch;

                      const historyWindowStrip =
                        tab.id === 'pedidos' || tab.id === 'financeiro' ? (
                          <div className="mb-3 bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-[#6B4D3E]">
                              Histórico:{' '}
                              <strong className="text-[#2D1C15] font-price">{orders.length}</strong>{' '}
                              de até <span className="font-price">{orderHistoryLimit}</span> pedidos
                            </span>
                            <div className="inline-flex items-center gap-0.5 bg-[#F2EAE0]/80 p-0.5 rounded-[4px]">
                              {([250, 750, 2000] as const).map((limitOption) => {
                                const selected = orderHistoryLimit === limitOption;
                                return (
                                  <button
                                    key={limitOption}
                                    type="button"
                                    onClick={() => setOrderHistoryLimit(limitOption)}
                                    className={`min-h-[30px] px-2.5 rounded-[3px] text-[11px] font-semibold transition-colors ${
                                      selected
                                        ? 'bg-[#3E482A] text-[#FAF6EA]'
                                        : 'text-[#2D1C15]/80 hover:bg-[#FFFFFF]/80'
                                    }`}
                                  >
                                    {limitOption === 250
                                      ? 'Dia (250)'
                                      : limitOption === 750
                                        ? 'Semana (750)'
                                        : 'Mês (2000)'}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : null;

                      const FIXED_ADM_TAB_NUMBERS: Record<string, string> = {
                        pedidos: '01',
                        cozinha: '02',
                        entregas: '03',
                        insumos: '04',
                        cardapio: '05',
                        bairros: '06',
                        financeiro: '07',
                        config: '08',
                        cms: '09',
                        divulgacao: '10',
                        carreira: '11',
                      };

                      return (
                        <PortalAccordionSection
                          key={tab.id}
                          id={`admin-section-${tab.id}`}
                          indexLabel={FIXED_ADM_TAB_NUMBERS[tab.id]}
                          title={tab.label}
                          summary={tab.summary}
                          icon={tab.icon}
                          badge={tab.badge}
                          badgeTone={tab.badgeTone}
                          isOpen={isOpen}
                          onToggle={() => toggleAccordionSection(tab.id)}
                          variant="admin"
                          groupTone={ADM_TAB_GROUP_TONES[tab.id] || 'olive'}
                          layoutMode={portalLayoutMode}
                          highlighted={isHighlighted}
                          dimmed={isDimmed}
                          matchHint={searchMatch?.matchedLabel}
                          isBookmarked={admBookmarkedTabs.includes(tab.id)}
                          onToggleBookmark={() => toggleAdmTabBookmark(tab.id)}
                        >
                          {historyWindowStrip}

                    {tab.id === 'pedidos' && (
                      <OrdersAndWhatsappTab
                        orders={orders}
                        isLoading={ordersHydrating}
                        dishesCatalog={dishesCatalog}
                        portionsCatalog={portionsCatalog}
                        menuItems={menuItems}
                        deliveryZones={deliveryZones}
                        deliveryLocations={deliveryLocations}
                        deliveryFeeOverrides={deliveryFeeOverrides}
                        storeSettings={storeSettings}
                        couriers={couriers}
                        currentUser={user}
                        isAdmin={isAdmin}
                        onSyncNeeded={onTriggerSync}
                        onConnectGoogle={handleGoogleLogin}
                        onOrdersRemoved={handleOrdersRemovedLocally}
                        onOpenPrinterGuide={() => {
                          setAcademyInitialModule('impressora');
                          setShowAcademyModal(true);
                        }}
                        onRegisterMissingAddress={(street, neighborhood) => {
                          setPrefillLocation({
                            street,
                            neighborhood,
                            nonce: Date.now(),
                          });
                          openAccordionSection('bairros');
                        }}
                      />
                    )}

                    {tab.id === 'cozinha' && (
                      <KitchenPanelTab
                        orders={orders}
                        menuItems={menuItems}
                        storeName={storeSettings.storeName}
                        directorWhatsappDigits={
                          storeSettings.ownerPhone || storeSettings.whatsappDigits
                        }
                        restockAlerts={kdsRestockAlerts}
                        shiftStockEvents={shiftStockEvents}
                        onDismissRestockAlert={(alertId) =>
                          setKdsRestockAlerts((prev) =>
                            prev.filter((a) => a.id !== alertId)
                          )
                        }
                        onClearRestockAlerts={() => setKdsRestockAlerts([])}
                        onClearShiftStockEvents={() => {
                          clearShiftStockEvents();
                          setShiftStockEvents([]);
                        }}
                        onNotifyItemReactivated={notifyItemReactivated}
                        onOpenCatalog={
                          isAdmin ? () => openAccordionSection('cardapio') : undefined
                        }
                        onSyncNeeded={onTriggerSync}
                      />
                    )}

                    <React.Suspense
                      fallback={
                        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center text-xs text-[#6B4D3E]">
                          Carregando {tab.label}...
                        </div>
                      }
                    >
                      {tab.id === 'entregas' && (
                        <DeliveryDispatchTab
                          orders={orders}
                          couriers={couriers}
                          menuItems={menuItems}
                          storeSettings={storeSettings}
                          currentStaffEmail={staffProfile.email}
                          currentStaffName={staffProfile.name}
                          defaultStreetMode={isCourierOnly}
                          onSyncNeeded={onTriggerSync}
                        />
                      )}

                      {tab.id === 'financeiro' && (
                        <div className="space-y-4">
                          <ManagementVolumeDashboard orders={orders} />
                          <FinancialReportsTab
                            orders={orders}
                            couriers={couriers}
                            financialEntries={financialEntries}
                            supplyItems={supplyItems}
                            menuItems={menuItems}
                            storeSettings={storeSettings}
                            currentUser={user}
                            isAdmin={isAdmin}
                            onSyncNeeded={onTriggerSync}
                            onConnectGoogle={handleGoogleLogin}
                            simulationTopic={profitSimulationTopic}
                            onClearSimulationTopic={() => setProfitSimulationTopic(null)}
                            onOpenFinancialGuide={() => {
                              setAcademyInitialModule('financeiro');
                              setShowAcademyModal(true);
                            }}
                          />
                        </div>
                      )}

                      {tab.id === 'carreira' && isAdmin && (
                        <CareerAndSuppliersTab
                          canViewPresentation={isOwnerOrDeveloperAccount}
                          orders={orders}
                          presentationOpenNonce={careerPresentationNonce}
                        />
                      )}

                      {tab.id === 'insumos' && (
                        <AdminSuppliesTab
                          supplyItems={supplyItems}
                          isLoading={suppliesHydrating}
                          storeSettings={storeSettings}
                          isAdmin={isAdmin}
                          monthlyOrderCount={orders.filter((o) => {
                            if (o.isTestOrder || o.workflowStatus === 'cancelado') return false;
                            const monthPrefix = new Date().toISOString().slice(0, 7);
                            return (o.dateKey || '').startsWith(monthPrefix);
                          }).length}
                        />
                      )}

                      {tab.id === 'cardapio' && isAdmin && (
                        <AdminCatalogTab
                          menuItems={menuItems}
                          pratoDiaSchedules={pratoDiaSchedules}
                          siteCms={siteCms}
                          initialSubView={catalogInitialSubView}
                          onNotifyItemReactivated={notifyItemReactivated}
                          currentActor={{
                            uid: staffProfile.uid,
                            name: staffProfile.name,
                            email: staffProfile.email,
                          }}
                        />
                      )}

                      {tab.id === 'bairros' && isAdmin && (
                        <AdminZonesTab
                          deliveryZones={deliveryZones}
                          deliveryLocations={deliveryLocations}
                          deliveryFeeOverrides={deliveryFeeOverrides}
                          feeAuditLogs={feeAuditLogs}
                          storeSettings={storeSettings}
                          currentUserUid={user?.uid || staffProfile.uid}
                          initialSubView={zonesInitialSubView}
                          prefillLocation={prefillLocation}
                          onConsumePrefillLocation={() => setPrefillLocation(null)}
                          currentActor={{
                            uid: staffProfile.uid,
                            name: staffProfile.name,
                            email: staffProfile.email,
                          }}
                        />
                      )}

                      {tab.id === 'cms' && isAdmin && (
                        <AdminCmsTab
                          siteCms={siteCms}
                          storeSettings={storeSettings}
                          currentUser={user}
                          initialSubTab={cmsInitialSubTab.tab}
                          initialSubTabNonce={cmsInitialSubTab.nonce}
                        />
                      )}

                      {tab.id === 'divulgacao' && isAdmin && (
                        <AdminMarketingKitTab
                          storeSettings={storeSettings}
                          currentUser={user}
                          menuItems={menuItems}
                          dishSuggestions={dishSuggestions}
                          initialSection={marketingInitialSection.section}
                          initialSectionNonce={marketingInitialSection.nonce}
                        />
                      )}

                      {tab.id === 'config' && isAdmin && (
                        <AdminSettingsTab
                          storeSettings={storeSettings}
                          couriers={couriers}
                          staffMembers={staffMembers}
                          staffInvites={staffInvites}
                          currentUser={user}
                          menuItems={menuItems}
                          deliveryZones={deliveryZones}
                          pratoDiaSchedules={pratoDiaSchedules}
                          orders={orders}
                          onNavigateTab={(targetTab) =>
                            openAccordionSection(targetTab)
                          }
                          onOpenQuickGuide={() => setShowQuickGuideModal(true)}
                          onOpenBiometricModal={() => setShowBiometricModal(true)}
                          onTriggerSync={onTriggerSync}
                        />
                      )}
                    </React.Suspense>
                  </PortalAccordionSection>
                );
              })}

              {/* Dedicated Full-Width Galeria Oficial Workspace (Opened from top Galeria button, Tools menu, or Search) */}
              {activeTab === 'galeria' && isAdmin && (
                <PortalAccordionSection
                  id="admin-section-galeria"
                  title="Galeria Oficial"
                  summary="Todas as fotos organizadas em botões: Pratos, Porções, Bebidas, Divulgação, Camisas, Copos e Marca"
                  icon={<Images className="w-4 h-4 shrink-0" />}
                  isOpen={true}
                  onToggle={() => setActiveTab(null)}
                  variant="admin"
                  groupTone="growth"
                  layoutMode={portalLayoutMode}
                >
                  <React.Suspense
                    fallback={
                      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center text-xs text-[#6B4D3E]">
                        Carregando Galeria Oficial...
                      </div>
                    }
                  >
                    <UnifiedMediaGallery
                      menuItems={menuItems}
                      pratoDiaSchedules={pratoDiaSchedules}
                      onOpenMarketingKit={() => openAccordionSection('divulgacao')}
                      onOpenPhotoStudio={() => {
                        setCatalogInitialSubView({
                          view: 'enquadrar',
                          nonce: Date.now(),
                        });
                        openAccordionSection('cardapio');
                      }}
                      onEnterStorefrontEdit={onEnterStorefrontEdit}
                    />
                  </React.Suspense>
                </PortalAccordionSection>
              )}

              {/* 12. Gastronomia — Numbered 12th Tile inside Oficina & Marca (Plum) */}
              {showGastroNow && (() => {
                const gastroMatch = adminAccordionMatches.get('gastronomia');
                const gastroHighlighted = hasAdminGlobalQuery && Boolean(gastroMatch);
                const gastroDimmed = hasAdminGlobalQuery && !gastroMatch;
                const gastroBookmarked = admBookmarkedTabs.includes('gastronomia');
                return (
                  <div
                    className={`group w-full min-w-0 min-h-[44px] rounded-[4px] border flex items-stretch justify-between transition-colors ${
                      gastroHighlighted
                        ? 'bg-[#FFF9E8] border-[#F0B41E] border-l-[3px] border-l-[#D99B16] text-[#2D1C15]'
                        : 'bg-[#F6F1FA] border-[#6B3FA0]/24 border-l-[3px] border-l-[#6B3FA0] hover:bg-[#ECE2F6] hover:border-[#6B3FA0]/45 text-[#2D1C15]'
                    } ${gastroDimmed ? 'opacity-30' : 'opacity-100'}`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setAcademyInitialModule('higienizacao');
                        setShowAcademyModal(true);
                      }}
                      className="flex-1 min-w-0 px-3 py-2 text-left flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          aria-hidden="true"
                          className={`font-price tabular-nums text-[10.5px] w-4 text-left shrink-0 transition-colors ${
                            gastroHighlighted
                              ? 'text-[#9A6700] font-bold'
                              : 'text-[#5A328B] font-bold'
                          }`}
                        >
                          12
                        </span>
                        <GraduationCap
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            gastroHighlighted
                              ? 'text-[#9A6700]'
                              : 'text-[#6B3FA0]'
                          }`}
                        />
                        <span className="text-[12px] font-semibold tracking-[0.015em] leading-snug">
                          Gastronomia
                        </span>
                        {gastroHighlighted &&
                          gastroMatch &&
                          gastroMatch.matchedLabel.toLowerCase() !== 'gastronomia' && (
                            <span className="text-[10.5px] font-medium text-[#3E482A] leading-snug">
                              · {gastroMatch.matchedLabel}
                            </span>
                          )}
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        <ChevronRight
                          className={`w-3.5 h-3.5 transition-colors shrink-0 ${
                            gastroHighlighted
                              ? 'text-[#9A6700]/70'
                              : 'text-[#5A328B]/55 group-hover:text-[#44236C]'
                          }`}
                        />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAdmTabBookmark('gastronomia')}
                      aria-pressed={gastroBookmarked}
                      aria-label={gastroBookmarked ? 'Desafixar Gastronomia' : 'Fixar Gastronomia nos atalhos'}
                      title={gastroBookmarked ? 'Fixado nos atalhos' : 'Fixar nos atalhos rápidos'}
                      className={`w-9 shrink-0 flex items-center justify-center transition-colors ${
                        gastroBookmarked
                          ? 'text-[#B57B0E]'
                          : 'text-[#5A328B]/40 hover:text-[#6B3FA0]'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={gastroBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                );
              })()}
                  </div>
                </>
              );
            })()}
          </>
        )}
      </div>

      {/* 1-Tap Shift Closing Summary Modal (10h–15h) */}
      {showShiftClosingModal && (
        <React.Suspense fallback={null}>
          <ShiftClosingSummaryModal
            isOpen={showShiftClosingModal}
            orders={orders}
            couriers={couriers}
            menuItems={menuItems}
            storeSettings={storeSettings}
            onClose={() => setShowShiftClosingModal(false)}
          />
        </React.Suspense>
      )}

      {/* 1-Page Role Quick Guide Portal Modal */}
      {showQuickGuideModal && (
        <React.Suspense fallback={null}>
          <RoleQuickGuideModal
            isOpen={showQuickGuideModal}
            initialRole={defaultQuickGuideRole}
            onClose={() => setShowQuickGuideModal(false)}
          />
        </React.Suspense>
      )}

      {/* Operational Manuals Portal Modal (Expanded Full-Height Calm Reading Experience) */}
      {showManualsModal && (
        <React.Suspense fallback={null}>
          <OperationalManualsModal
            isOpen={showManualsModal}
            initialAudience={activeManualAudience}
            initialSearchQuery={manualInitialSearchQuery}
            onClose={() => {
              setShowManualsModal(false);
              setManualInitialSearchQuery('');
            }}
            onOpenAcademy={(mod) => {
              setAcademyInitialModule(mod);
              setShowAcademyModal(true);
            }}
            onOpenSafety={() => setShowSafetyManualModal(true)}
          />
        </React.Suspense>
      )}

      {/* Check-up & Destravar Portal Modal (Admin & Developer Plain-Portuguese Diagnostics) */}
      {showCheckupModal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="system-checkup-title"
            className="fixed inset-0 z-[120] bg-[#2D1C15]/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowCheckupModal(false);
            }}
          >
            <div className="w-full max-w-3xl max-h-[90dvh] bg-[#FBF7F0] border border-[#2D1C15]/15 rounded-xl shadow-[0_24px_60px_rgba(45,28,21,0.3)] flex flex-col overflow-hidden font-brand-sans">
              <div className="bg-[#FFFFFF] border-b border-[#2D1C15]/10 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#EEF3EB] border border-[#3E482A]/20 flex items-center justify-center shrink-0">
                    <Activity className="w-5 h-5 text-[#3E482A]" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="system-checkup-title"
                      className="font-brand-impact text-lg sm:text-xl tracking-wide text-[#2D1C15] uppercase truncate"
                    >
                      CHECK-UP & DESTRAVAR · {storeSettings.storeName}
                    </h2>
                    <p className="text-[11px] text-[#6B4D3E]">
                      Diagnóstico em português simples com limpeza segura de travas e testes
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCheckupModal(false)}
                  aria-label="Fechar check-up"
                  className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                <React.Suspense
                  fallback={
                    <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center text-xs text-[#6B4D3E]">
                      Carregando diagnóstico...
                    </div>
                  }
                >
                  <SystemDiagnosticsPanel
                    inModal
                    role={
                      isAuthorizedDeveloperEmail(user?.email)
                        ? 'developer'
                        : 'admin'
                    }
                    storeSettings={storeSettings}
                    orders={orders}
                    loadedOrderLimit={orderHistoryLimit}
                    isOnline={isOnline}
                    lastErrorDiagnostic={lastDiagnosticError}
                    onClearLastError={() => setLastDiagnosticError(null)}
                    onTriggerSync={onTriggerSync}
                    onOpenBiometricModal={() => {
                      setShowCheckupModal(false);
                      setShowBiometricModal(true);
                    }}
                  />
                </React.Suspense>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Quick 1-Tap Out-of-Stock Pause Modal (Admin — Dishes, Garnishes, Portions, Beverages) */}
      {isAdmin && showQuickPauseModal && (
        <React.Suspense fallback={null}>
          <QuickPauseMenuModal
            open={showQuickPauseModal}
            onClose={() => setShowQuickPauseModal(false)}
            menuItems={menuItems}
            siteCms={siteCms}
            currentUserUid={staffProfile?.uid}
            onItemReactivated={notifyItemReactivated}
          />
        </React.Suspense>
      )}

      {/* Interactive Kitchen Academy: Natural Hygiene POP, Kitchen Hacks, Gastronomy & Printer 80mm */}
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
            onOpenProfitSimulator={
              isAdmin || staffProfile?.canFinance
                ? (topicTitle) => {
                    setShowAcademyModal(false);
                    setAcademyInitialSearchQuery('');
                    setProfitSimulationTopic(topicTitle);
                    openAccordionSection('financeiro');
                  }
                : undefined
            }
          />
        </React.Suspense>
      )}

      {/* Safety, First Aid, Allergies & Ancestral Natural Restoration Manual */}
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

      {/* Calm Floating Toast when a new public team notice arrives */}
      {incomingTeamNoticeToast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed top-3 left-1/2 -translate-x-1/2 z-[115] w-[calc(100%-1.5rem)] max-w-md bg-[#2D1C15] text-[#FAF6EA] border border-[#F0B41E]/45 rounded-xl shadow-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5"
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <span className="w-7 h-7 rounded-lg bg-[#3E482A] text-[#F0B41E] flex items-center justify-center shrink-0 mt-0.5">
                <BellRing className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold text-[#F0B41E] truncate">
                  {incomingTeamNoticeToast.isDirect
                    ? `Recado direto · ${incomingTeamNoticeToast.authorName}`
                    : `Novo recado da equipe · ${incomingTeamNoticeToast.authorName}`}
                </p>
                <p className="text-xs text-[#FAF6EA]/90 line-clamp-2 leading-snug">
                  {incomingTeamNoticeToast.text}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => openNotesModal('equipe')}
                className="min-h-[30px] px-2.5 rounded-md bg-[#F0B41E] hover:brightness-105 text-[#2D1C15] text-[11px] font-extrabold"
              >
                Abrir
              </button>
              <button
                type="button"
                onClick={() => setIncomingTeamNoticeToast(null)}
                aria-label="Dispensar aviso"
                className="w-7 h-7 rounded-md hover:bg-[#FAF6EA]/10 text-[#FAF6EA]/75 hover:text-[#FAF6EA] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Instant Cashier Split Calculator & Quick Notepad Modal */}
      {cashierModalTool !== null && (
        <CashierToolsModal
          isOpen
          initialTool={cashierModalTool}
          initialNotesTab={notesInitialTab}
          teamNotices={teamNotices}
          teamStaff={teamStaffContext}
          teamMembers={teamMemberOptions}
          activeDeliveryOrders={activeDeliveryOrdersForNotes}
          activeCustomerOrders={activeCustomerOrdersForNotes}
          storeSettings={storeSettings}
          isOnline={isOnline}
          teamChimeEnabled={teamNoticeChimeEnabled}
          onToggleTeamChime={handleToggleTeamChime}
          onClose={() => setCashierModalTool(null)}
        />
      )}

      {/* Universal Admin Smart Search Modal (RBAC-filtered) */}
      {showAdminSearchModal && staffProfile && (
        <SmartSearchModal
          isOpen={showAdminSearchModal}
          scope="adm"
          initialQuery={portalGlobalQuery}
          title="Pesquisar no Painel ADM"
          subtitle="Entende combinações de várias palavras ligadas à mesma finalidade (100% local)"
          placeholder="Digite 1 ou mais palavras-chave (ex: pix pagamento bradesco walter loja)..."
          emptyHint="Dica: você pode combinar várias palavras ligadas ao mesmo assunto (ex: 'pix pagamento bradesco walter loja', 'qr code panfleto whatsapp' ou 'queimadura cozinha') para abrir o destino exato em 1 toque."
          quickChips={
            [
              ...(isAdmin
                ? [
                    {
                      label: 'QR Code PIX da Loja',
                      onSelect: () => openPixQrCodeCard(),
                    },
                    {
                      label: 'Cartão WhatsApp & Artes',
                      onSelect: () => openAccordionSection('divulgacao'),
                    },
                    {
                      label: 'Prato do Dia (Foto & Semana)',
                      onSelect: () => {
                        setCatalogInitialSubView({
                          view: 'prato_dia',
                          nonce: Date.now(),
                        });
                        openAccordionSection('cardapio');
                      },
                    },
                    {
                      label: 'Pausar / Falta de Estoque',
                      onSelect: () => setShowQuickPauseModal(true),
                    },
                    {
                      label: 'Registrar Domínio (.com.br)',
                      onSelect: () => {
                        setMarketingInitialSection({
                          section: 'mkt-sec-qrcode',
                          nonce: Date.now(),
                        });
                        openAccordionSection('divulgacao');
                      },
                    },
                  ]
                : []),
              {
                label: 'Queimadura / Emergência',
                onSelect: () => {
                  setSafetyInitialModule('socorros');
                  setSafetyInitialSearchQuery('queimadura');
                  setShowSafetyManualModal(true);
                },
              },
              ...(isAdmin || staffProfile.canFinance
                ? [
                    {
                      label: 'Resultados & Custos',
                      onSelect: () => openAccordionSection('financeiro'),
                    },
                  ]
                : []),
              {
                label: 'Jejum & Desjejum',
                onSelect: () => {
                  setSafetyInitialModule('ancestral');
                  setSafetyInitialSearchQuery('jejum');
                  setShowSafetyManualModal(true);
                },
              },
              {
                label: 'Água & 5 Elementos',
                onSelect: () => {
                  setSafetyInitialModule('ancestral');
                  setSafetyInitialSearchQuery('agua');
                  setShowSafetyManualModal(true);
                },
              },
              {
                label: 'Higienização Natural',
                onSelect: () => {
                  setAcademyInitialModule('higienizacao');
                  setAcademyInitialSearchQuery('');
                  setShowAcademyModal(true);
                },
              },
            ] satisfies SmartSearchQuickChip[]
          }
          entries={adminDeepSearchEntries}
          onClose={() => setShowAdminSearchModal(false)}
        />
      )}

      {/* Live Pix Arrival Voice Narrator & Android Notification Bridge */}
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

      {/* Central de Voz & Áudios (Personalização, Gravação, Upload e Canais) */}
      {showVoiceStudioModal && (
        <React.Suspense fallback={null}>
          <VoiceStudioModal
            isOpen={showVoiceStudioModal}
            onClose={() => setShowVoiceStudioModal(false)}
          />
        </React.Suspense>
      )}

      {/* Official ADM / Staff Personal Credential Modal */}
      {showMyCredentialModal &&
        staffProfile &&
        (() => {
          const liveSelf =
            staffMembers.find((m) => m.uid === (user?.uid || staffProfile.uid)) ||
            staffProfile;
          const selfEmails = normalizeEmailList(
            liveSelf.email || user?.email,
            liveSelf.additionalEmails
          );
          const selfPhones = normalizePhoneList(
            liveSelf.phone,
            liveSelf.additionalPhones
          );
          const canonicalSelfName =
            resolveCanonicalHolderName({
              name: liveSelf.name,
              email: selfEmails[0],
              additionalEmails: selfEmails.slice(1),
              tier: isAdmin ? 'admin' : 'funcionario',
            }) || liveSelf.name;
          const orderedSelfTitles = resolveOrderedJobTitlesForHolder({
            name: canonicalSelfName,
            email: selfEmails[0],
            additionalEmails: selfEmails.slice(1),
            jobTitle:
              liveSelf.jobTitle || (isAdmin ? 'Administrador' : 'Funcionário'),
            additionalJobTitles: liveSelf.additionalJobTitles,
            tier: isAdmin ? 'admin' : 'funcionario',
          });
          const workerData: WorkerCredentialData = {
            id: liveSelf.uid,
            name: canonicalSelfName,
            email: selfEmails[0] || user?.email || '',
            additionalEmails: selfEmails.slice(1),
            phone: selfPhones[0],
            additionalPhones: selfPhones.slice(1),
            jobTitle: orderedSelfTitles.primaryTitle,
            additionalJobTitles: orderedSelfTitles.secondaryTitles,
            isCourier: orderedSelfTitles.allTitles.some((t) =>
              /entregador|motoboy|motociclista/i.test(t)
            ),
            credentialTier: isAdmin ? 'admin' : 'funcionario',
            photoUrl: liveSelf.photoUrl,
            rg: liveSelf.rg,
            cpf: liveSelf.cpf,
            cnh: liveSelf.cnh,
            cnhCategory: liveSelf.cnhCategory,
            cnhValidity: liveSelf.cnhValidity,
            cnhFirstLicense: liveSelf.cnhFirstLicense,
            cnhObservations: liveSelf.cnhObservations,
            plate: liveSelf.plate,
            signatureName: liveSelf.signatureName,
            holderSignatureMode: liveSelf.holderSignatureMode || 'caneta_impressa',
            holderSignatureDataUrl: liveSelf.holderSignatureDataUrl,
            credentialIssuedAt: liveSelf.credentialIssuedAt,
            active: liveSelf.active !== false,
          };
          return (
            <WorkerCredentialModal
              isOpen={showMyCredentialModal}
              worker={workerData}
              storeSettings={storeSettings}
              onSaveCredential={async (updated) => {
                const updatedEmails = normalizeEmailList(
                  updated.email,
                  updated.additionalEmails
                );
                const updatedPhones = normalizePhoneList(
                  updated.phone,
                  updated.additionalPhones
                );
                const nextMember: StaffMember = {
                  ...liveSelf,
                  name: updated.name,
                  email: updatedEmails[0] || liveSelf.email,
                  additionalEmails:
                    updatedEmails.length > 1 ? updatedEmails.slice(1) : undefined,
                  phone: updatedPhones[0] || undefined,
                  additionalPhones:
                    updatedPhones.length > 1 ? updatedPhones.slice(1) : undefined,
                  jobTitle: updated.jobTitle,
                  additionalJobTitles:
                    updated.additionalJobTitles && updated.additionalJobTitles.length > 0
                      ? updated.additionalJobTitles
                      : undefined,
                  photoUrl: updated.photoUrl,
                  plate: updated.plate,
                  rg: updated.rg,
                  cpf: updated.cpf,
                  cnh: updated.cnh,
                  cnhCategory: updated.cnhCategory,
                  cnhValidity: updated.cnhValidity,
                  cnhFirstLicense: updated.cnhFirstLicense,
                  cnhObservations: updated.cnhObservations,
                  signatureName: updated.signatureName,
                  holderSignatureMode: updated.holderSignatureMode,
                  holderSignatureDataUrl: updated.holderSignatureDataUrl,
                  credentialIssuedAt: updated.credentialIssuedAt,
                };
                if (user?.emailVerified) {
                  await updateStaffMember(nextMember);
                  setFirebaseStaffProfile(nextMember);
                  // Sincroniza automaticamente com official_credentials para manter ADM e DEV unificados ("o novo prevalece")
                  const canonicalOfficialId = isWalterCredentialHolder({
                    name: nextMember.name,
                    email: updatedEmails[0],
                    additionalEmails: updatedEmails.slice(1),
                  })
                    ? CANONICAL_WALTER_CRED_ID
                    : isJulioCredentialHolder({
                          name: nextMember.name,
                          email: updatedEmails[0],
                          additionalEmails: updatedEmails.slice(1),
                          tier: isAdmin ? 'admin' : 'funcionario',
                        })
                      ? CANONICAL_JULIO_CRED_ID
                      : isAlanCredentialHolder({
                            name: nextMember.name,
                          })
                        ? CANONICAL_ALAN_CRED_ID
                        : null;
                  if (canonicalOfficialId) {
                    const isDevHolder = canonicalOfficialId === CANONICAL_JULIO_CRED_ID;
                    const isCourierHolder =
                      canonicalOfficialId === CANONICAL_ALAN_CRED_ID ||
                      isDevHolder ||
                      /entregador|motoboy|motociclista/i.test(nextMember.jobTitle || '');
                    void saveOfficialCredential({
                      id: canonicalOfficialId,
                      name: nextMember.name,
                      jobTitle: nextMember.jobTitle || (isAdmin ? 'Administrador' : 'Funcionário'),
                      additionalJobTitles: nextMember.additionalJobTitles || [],
                      tier: isDevHolder ? 'desenvolvedor' : isAdmin ? 'admin' : 'funcionario',
                      isCourier: isCourierHolder,
                      hasCnh: Boolean(nextMember.cnh || isCourierHolder),
                      email: updatedEmails[0] || '',
                      additionalEmails: updatedEmails.slice(1),
                      phone: updatedPhones[0] || undefined,
                      additionalPhones: updatedPhones.slice(1),
                      plate: nextMember.plate || '',
                      photoUrl: nextMember.photoUrl,
                      rg: nextMember.rg || '',
                      cpf: nextMember.cpf || '',
                      cnh: nextMember.cnh || '',
                      cnhCategory: nextMember.cnhCategory || '',
                      cnhValidity: nextMember.cnhValidity || '',
                      cnhFirstLicense: nextMember.cnhFirstLicense || '',
                      cnhObservations: nextMember.cnhObservations || '',
                      signatureName: nextMember.signatureName,
                      holderSignatureMode: nextMember.holderSignatureMode || 'caneta_impressa',
                      holderSignatureDataUrl: nextMember.holderSignatureDataUrl,
                      credentialIssuedAt:
                        nextMember.credentialIssuedAt ||
                        new Date().toLocaleDateString('pt-BR'),
                      active: nextMember.active !== false,
                      updatedAtMs: Date.now(),
                    }).catch(() => {});
                  }
                } else {
                  onServerStaffSessionChange?.(nextMember);
                }
              }}
              onClose={() => setShowMyCredentialModal(false)}
            />
          );
        })()}

      {/* Optional Biometric Passkey ("Senha Digital") Management Modal */}
      {showBiometricModal &&
        staffProfile &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="biometric-modal-title"
            className="fixed inset-0 z-[162] bg-[#2D1C15]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget && !biometricActionBusy) {
                setShowBiometricModal(false);
              }
            }}
          >
            <div className="w-full max-w-md max-h-[92dvh] flex flex-col bg-[#FAF6EA] border border-[#2D1C15]/15 rounded-2xl shadow-[0_24px_64px_rgba(45,28,21,0.35)] overflow-hidden font-brand-sans">
              <div className="px-5 py-4 bg-[#2D1C15] text-[#FAF6EA] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Fingerprint className="w-5 h-5 text-[#F0B41E] shrink-0" />
                  <div className="min-w-0">
                    <h2
                      id="biometric-modal-title"
                      className="text-sm font-extrabold uppercase tracking-wider truncate"
                    >
                      Senha Digital (Opcional)
                    </h2>
                    <p className="text-[11px] text-[#E6D8C7] truncate">
                      {staffProfile.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={biometricActionBusy}
                  onClick={() => setShowBiometricModal(false)}
                  aria-label="Fechar janela de Senha Digital"
                  className="min-h-[44px] min-w-[44px] -mr-2 rounded-lg text-[#E6D8C7] hover:text-[#FAF6EA] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto flex-1">
                <p className="text-xs text-[#4F362B] leading-relaxed">
                  A <strong>Senha Digital</strong> usa o leitor de digital, Face ID ou PIN do próprio celular ou computador como <strong>alternativa opcional</strong> para entrar sem digitar a senha. Não existe um botão de leitura dentro da tela: ao ativar abaixo em uma aba normal do navegador, o próprio aparelho abre a janela oficial de biometria para reconhecer você.
                </p>

                {(!biometricSupported || inEmbeddedIframe || biometricNeedsTab) && (
                  <div className="rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 p-4 space-y-3 text-xs text-[#4F362B]">
                    <div className="space-y-1">
                      <p className="font-bold text-[#2D1C15]">
                        {inEmbeddedIframe || biometricNeedsTab
                          ? 'Passo único para liberar sua digital'
                          : 'Biometria indisponível nesta janela'}
                      </p>
                      <p className="leading-relaxed">
                        {inEmbeddedIframe || biometricNeedsTab
                          ? 'Você está vendo o app dentro da janela de prévia do editor. Por regra de segurança do próprio celular e navegador, a leitura de digital só abre quando o portal está em uma aba própria (tela cheia).'
                          : 'Este navegador não liberou biometria nesta janela. Abra o portal em uma aba própria do Chrome ou Safari com HTTPS.'}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <a
                        href={standalonePortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3.5 rounded-[3px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-2 w-full transition-colors"
                      >
                        <ExternalLink className="w-4 h-4 text-[#F0B41E] shrink-0" />
                        <span>Abrir Portal em Aba Direta</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => void handleCopyStandalonePortalUrl()}
                        className="min-h-[42px] px-3.5 rounded-[3px] bg-[#FAF6EA] hover:bg-[#F3ECDC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 w-full transition-colors"
                      >
                        {biometricLinkCopied ? (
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

                    <p className="text-[11px] text-[#6B4D3E] leading-relaxed pt-1 border-t border-[#2D1C15]/10">
                      Ao abrir na aba direta, entre no portal e toque em <strong>Senha Digital</strong> novamente — o leitor de digital do seu aparelho será liberado na hora.
                    </p>
                  </div>
                )}

                {biometricFeedback && (
                  <div
                    role="status"
                    className={`rounded-lg border p-3 text-xs font-semibold ${
                      biometricFeedback.ok
                        ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                        : 'bg-red-50 border-red-300 text-red-800'
                    }`}
                  >
                    {biometricFeedback.text}
                  </div>
                )}

                {biometricSupported && !inEmbeddedIframe && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={biometricActionBusy}
                      onClick={() => void handleRegisterCurrentDeviceBiometric()}
                      className="btn-quiet-primary w-full min-h-[46px] px-4 flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-wider disabled:opacity-60"
                    >
                      <Fingerprint className="w-4 h-4" />
                      <span>
                        {biometricActionBusy
                          ? 'Aguardando biometria...'
                          : 'Ativar Senha Digital neste Aparelho'}
                      </span>
                    </button>

                    {(biometricAlreadyRegistered || biometricPasskeys.length > 0) && (
                      <button
                        type="button"
                        disabled={biometricActionBusy}
                        onClick={() =>
                          void handleRegisterCurrentDeviceBiometric({ allowReplace: true })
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
                      Aparelhos cadastrados ({biometricPasskeys.length})
                    </span>
                    {biometricLoading && (
                      <RefreshCw className="w-3.5 h-3.5 text-[#3E482A] animate-spin" />
                    )}
                  </div>

                  {!biometricLoading && biometricPasskeys.length === 0 ? (
                    <p className="text-xs text-[#6B4D3E] bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-3">
                      Nenhuma Senha Digital cadastrada na sua conta ainda. O uso é opcional.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {biometricPasskeys.map((cred) => (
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
                            disabled={biometricActionBusy}
                            onClick={() =>
                              void handleRemoveDeviceBiometric(cred.credentialId)
                            }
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

      {/* Portal-mounted Visual Toast for Out-of-Stock Item Reactivation */}
      {portalToast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            key={portalToast.id}
            role="status"
            aria-live="polite"
            className="fixed bottom-4 right-4 z-[165] w-[calc(100%-2rem)] max-w-sm bg-[#2D1C15] text-[#FAF6EA] border-2 border-[#F0B41E] rounded-xl px-4 py-3 shadow-[0_16px_42px_rgba(45,28,21,0.38)] flex items-start gap-3 animate-fade-slide-up font-brand-sans"
          >
            <div className="w-8 h-8 rounded-lg bg-[#3E482A] border border-[#F0B41E]/50 flex items-center justify-center shrink-0 mt-0.5">
              <BadgeCheck className="w-4 h-4 text-[#F0B41E]" />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-xs font-extrabold text-[#FAF6EA] leading-snug">
                {portalToast.title}
              </p>
              {portalToast.detail && (
                <p className="text-[11px] text-[#E6D8C7] leading-snug">
                  {portalToast.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPortalToast(null)}
              aria-label="Fechar notificação"
              className="min-h-[36px] min-w-[36px] -mr-1.5 -mt-1 rounded text-[#E6D8C7] hover:text-[#FAF6EA] flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};
