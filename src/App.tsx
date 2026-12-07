import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Check } from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  AccompanimentOption,
  AssembledDish,
  CommunityWinnerShowcase,
  CompletedOrder,
  CustomerProfile,
  DeliveryBenefitToken,
  DeliveryLocation,
  DeliveryZone,
  DeveloperRuntimeConfig,
  DishOption,
  GarnishOption,
  MenuItemRecord,
  PortionCategory,
  PortionItem,
  PratoDiaSchedule,
  RiceOption,
  SavedFavoriteOrder,
  ScreenId,
  SelectedPortion,
  SharedDeliveryBatchRecord,
  SiteCmsConfig,
  StaffMember,
  StoreSettings,
} from './types/order';
import {
  DEFAULT_DEVELOPER_RUNTIME_CONFIG,
  isAuthorizedDeveloperEmail,
} from './data/developer';
import {
  DEFAULT_DELIVERY_ZONES,
  DEFAULT_STORE_SETTINGS,
  buildSeedMenuItems,
  classifyDishProteinGroup,
  formatBRL,
  getTodayDateKey,
} from './data/catalog';
import {
  SmartSearchModal,
  SmartSearchPredictiveSuggestion,
} from './components/SmartSearchModal';
import {
  SmartSearchEntry,
  SmartSearchQuickChip,
} from './utils/smartSearchEngine';
import { forceUnlockBodyScroll } from './utils/bodyScrollLock';
import {
  resolveBeverageImage,
  resolveGenericBeverageName,
} from './data/beverageImages';
import {
  loadSavedAddresses,
  removeSavedAddressById,
  SavedFavoriteAddress,
  upsertSavedAddress,
} from './data/favoriteAddresses';
import {
  DEFAULT_SITE_CMS,
  computeMinDishPrice,
  isMarqueeActiveNow,
  mergeSiteCms,
  resolveScheduledPratoDoDia,
} from './data/siteCms';
import {
  buildSeedDeliveryLocations,
  resolveEffectiveServiceMode,
} from './data/deliveryCatalog';
import {
  BiometricCustomerSession,
  logoutServerCustomerSession,
  saveServerCustomerProfile,
} from './utils/customerBiometricPasskey';
import {
  MONDAY_OPENING_SLOTS,
  buildOffHoursScheduleMetadata,
  getStoreOperatingStatus,
} from './utils/sundaySchedule';
import {
  getActiveStorefrontShift,
  isItemOutOfStockForShift,
  resolveEffectiveItemStock,
} from './utils/shiftStock';
import { useEconomyMode } from './hooks/useEconomyMode';
import { useScreenCaptureGuard } from './hooks/useScreenCaptureGuard';
import { markStorefrontRendered } from './utils/performanceMetrics';
import { evaluatePromoCoupon } from './utils/promoCoupons';
import {
  resolveScreenFromPathname,
  syncBrowserUrlForScreen,
} from './utils/appRoutes';
import { auth, googleProvider, testFirestoreConnection } from './firebase';
import {
  claimCustomerBirthdayGift,
  createOrJoinSharedDeliveryBatch,
  fetchDeliveryLocationsCached,
  fetchDeliveryZonesCached,
  fetchMenuItemsCached,
  fetchPratoDiaSchedulesCached,
  fetchSiteCmsCached,
  flushPendingOperations,
  getSharedDeliveryBatch,
  loadCustomerProfile,
  lookupDeliveryBenefitByPhone,
  normalizeLoadedMenuItemsList,
  saveCustomerProfile,
  submitOrderToCloud,
  subscribeCommunityWinner,
  subscribeCustomerOrders,
  subscribeDeliveryLocations,
  subscribeDeliveryZones,
  subscribeDeveloperRuntimeConfig,
  subscribeMenuItems,
  subscribePratoDiaSchedules,
  subscribeSharedDeliveryBatch,
  subscribeSiteCms,
  subscribeStoreSettings,
  updateOrderWorkflow,
} from './services/firestoreService';
import {
  buildPartnerDailyBatchCode,
  computePartnerCutoffMs,
  evaluateBatchJoinEligibility,
  generateOnDemandBatchCode,
  getRemainingMinutesLabel,
  normalizeSharedBatchCode,
  sanitizeSharedDeliveryConfig,
} from './utils/sharedDelivery';
import { getPendingOps, loadLocalSnapshot } from './services/offlineDb';
import {
  prewarmCatalogStaticImages,
  readWorkboxCatalogCache,
  writeWorkboxCatalogCache,
} from './utils/workboxDataCache';
import {
  setFunnelMetricsSuppressed,
  trackFunnelEvent,
} from './utils/funnelMetrics';
import { ActiveNavTab, AppShell } from './components/AppShell';
import { ScreenErrorBoundary } from './components/ScreenErrorBoundary';
import type { DeveloperSessionState } from './components/DeveloperAccessModal';
import {
  FavoritesModal,
  isProfileBirthdayToday,
} from './components/FavoritesModal';
import { MineiraAssistant } from './components/MineiraAssistant';
import { FloatingAudioPlayer } from './components/FloatingAudioPlayer';
import {
  FontScaleMode,
  SettingsModal,
  applyFontScale,
  readSavedFontScale,
} from './components/SettingsModal';
import { useAppTheme } from './utils/appTheme';
import {
  formatItemNarration,
  speakMineira,
} from './services/voiceService';

const LocaisModal = lazy(() =>
  import('./components/LocaisModal').then((m) => ({ default: m.LocaisModal }))
);
const ShareModal = lazy(() =>
  import('./components/ShareModal').then((m) => ({ default: m.ShareModal }))
);
const SharedDeliveryGuideModal = lazy(() =>
  import('./components/SharedDeliveryGuideModal').then((m) => ({
    default: m.SharedDeliveryGuideModal,
  }))
);
const AdminAccessModal = lazy(() =>
  import('./components/AdminAccessModal').then((m) => ({
    default: m.AdminAccessModal,
  }))
);
const DeveloperAccessModal = lazy(() =>
  import('./components/DeveloperAccessModal').then((m) => ({
    default: m.DeveloperAccessModal,
  }))
);
const CredentialVerifyScreen = lazy(() =>
  import('./components/CredentialVerifyScreen').then((m) => ({
    default: m.CredentialVerifyScreen,
  }))
);
const J9TekStudioShowcaseModal = lazy(() =>
  import('./components/J9TekStudioShowcaseModal').then((m) => ({
    default: m.J9TekStudioShowcaseModal,
  }))
);
import {
  getCheckoutSubStepSpeech,
  getFriendlyStepGuidance,
} from './data/assistantGuidance';
import { playUiSound } from './services/soundService';
import {
  ensureElementFramed,
  frameScreenTop,
  scheduleAutoFrameNextTarget,
  useStepBlinkAutomation,
} from './utils/uiAutomation';
import {
  MenuMainScreen,
  PresentationScreen,
} from './components/screens/PresentationAndMenu';
import {
  AlmocoAcompanhamentosScreen,
  AlmocoArrozScreen,
  AlmocoGuarnicaoScreen,
  AlmocoPratosScreen,
} from './components/screens/LunchWizard';
import {
  PorcoesScreen,
  PosSelecaoScreen,
} from './components/screens/PortionsAndCart';
import {
  CheckoutFormState,
  CheckoutStepId,
  FinalizePedidoScreen,
  MeusPedidosScreen,
  PedidoConfirmadoScreen,
  ResumoPedidoScreen,
  UNCONFIRMED_ORDER_TTL_MS,
  calculateCashChange,
  formatPhoneBR,
  getOrderValidationErrors,
  isCheckoutPixVerifiedForTotal,
  resolveDeliveryFeeInfo,
} from './components/screens/CheckoutAndOrders';
import {
  PixVerificationResult,
  fetchWebhookPixUpdates,
  registerPendingPixOrderForWebhook,
} from './services/pixVerificationService';
import {
  StorefrontEditContext,
  StorefrontEditRole,
  StorefrontEditScope,
  StorefrontEditTarget,
} from './context/StorefrontEditContext';
import { StorefrontEditModeBar } from './components/StorefrontEditModeBar';
import { StorefrontQuickEditModal } from './components/StorefrontQuickEditModal';

const ManagementPortal = lazy(() =>
  import('./components/management/ManagementPortal').then((m) => ({
    default: m.ManagementPortal,
  }))
);

const DeveloperPortal = lazy(() =>
  import('./components/management/DeveloperPortal').then((m) => ({
    default: m.DeveloperPortal,
  }))
);

const StorefrontLiveMovementBar = lazy(() =>
  import('./components/management/StorefrontLiveMovementBar').then((m) => ({
    default: m.StorefrontLiveMovementBar,
  }))
);

const PortalLoadingFallback: React.FC = () => (
  <div className="min-h-dvh w-full bg-[#FBF7F0] flex items-center justify-center p-6">
    <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[20px] px-6 py-5 text-center shadow-[0_10px_28px_rgba(45,28,21,0.08)]">
      <p className="font-brand-sans font-extrabold text-sm text-[#2D1C15] uppercase tracking-wider">
        Carregando painel...
      </p>
    </div>
  </div>
);

const ORDERS_STORAGE_KEY = 'farofa_suburbana_orders_v1';
const STORAGE_KEY_FAVORITE_ORDERS = 'farofa_suburbana_favorite_orders_v1';
const CART_DRAFT_STORAGE_KEY = 'farofa_suburbana_cart_draft_v1';

function buildMenuFingerprint(items: MenuItemRecord[]): string {
  return items
    .map(
      (m) =>
        `${m.id}:${m.price}:${m.active ? 1 : 0}:${m.quantity ?? ''}:${m.sundayQuantity ?? ''}:${m.name}`
    )
    .sort()
    .join('|');
}

const INITIAL_CHECKOUT_FORM: CheckoutFormState = {
  cutlery: null,
  customerName: '',
  customerPhone: '',
  serviceType: null,
  zoneId: '',
  locationId: '',
  street: '',
  number: '',
  complement: '',
  reference: '',
  neighborhood: '',
  deliveryNotes: '',
  paymentMethod: null,
  pixPaid: false,
  needsChange: null,
  changeFor: '',
  cardSubType: null,
  customFieldValues: {},
};

interface CartDraftStorage {
  dishes: AssembledDish[];
  portions: SelectedPortion[];
  portionsNotes: string;
  checkoutForm: CheckoutFormState;
  checkoutStep?: CheckoutStepId;
  editingDishUid?: string | null;
  draftDish?: DishOption | null;
  draftRice?: RiceOption | null;
  draftGarnish?: GarnishOption | null;
  draftAccompaniments?: AccompanimentOption[];
  draftNotes?: string;
}

function loadCartDraft(): CartDraftStorage {
  try {
    const raw = localStorage.getItem(CART_DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CartDraftStorage>;
      const validStep: CheckoutStepId =
        parsed.checkoutStep === 'dados' ||
        parsed.checkoutStep === 'atendimento' ||
        parsed.checkoutStep === 'pagamento'
          ? parsed.checkoutStep
          : 'talheres';
      return {
        dishes: Array.isArray(parsed.dishes) ? parsed.dishes : [],
        portions: Array.isArray(parsed.portions) ? parsed.portions : [],
        portionsNotes: typeof parsed.portionsNotes === 'string' ? parsed.portionsNotes : '',
        checkoutForm: { ...INITIAL_CHECKOUT_FORM, ...(parsed.checkoutForm || {}) },
        checkoutStep: validStep,
        editingDishUid: parsed.editingDishUid ?? null,
        draftDish: parsed.draftDish ?? null,
        draftRice: parsed.draftRice ?? null,
        draftGarnish: parsed.draftGarnish ?? null,
        draftAccompaniments: Array.isArray(parsed.draftAccompaniments)
          ? parsed.draftAccompaniments
          : [],
        draftNotes: typeof parsed.draftNotes === 'string' ? parsed.draftNotes : '',
      };
    }
  } catch {
    // ignore corrupted draft
  }
  return {
    dishes: [],
    portions: [],
    portionsNotes: '',
    checkoutForm: INITIAL_CHECKOUT_FORM,
    checkoutStep: 'talheres',
    editingDishUid: null,
    draftDish: null,
    draftRice: null,
    draftGarnish: null,
    draftAccompaniments: [],
    draftNotes: '',
  };
}

const ACTIVE_PORTAL_KEY = 'farofa_active_portal_v1';

function readSavedPortal(): 'gestao' | 'desenvolvedor' | null {
  try {
    const val = localStorage.getItem(ACTIVE_PORTAL_KEY);
    if (val === 'gestao' || val === 'desenvolvedor') return val;
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveActivePortal(next: ScreenId): void {
  try {
    if (next === 'gestao' || next === 'desenvolvedor') {
      localStorage.setItem(ACTIVE_PORTAL_KEY, next);
    } else {
      localStorage.removeItem(ACTIVE_PORTAL_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function App() {
  const initialDraft = useMemo(() => loadCartDraft(), []);
  const initialSavedPortal = useMemo(() => readSavedPortal(), []);
  const initialRouteScreen = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const hasCartItems =
      initialDraft.dishes.length > 0 || initialDraft.portions.length > 0;
    return resolveScreenFromPathname(window.location.pathname, {
      hasDraftDish: Boolean(initialDraft.draftDish),
      hasCartItems,
    });
  }, [initialDraft]);

  const [screen, setScreen] = useState<ScreenId>(
    initialRouteScreen ?? initialSavedPortal ?? 'presentation'
  );
  const hasSyncedInitialRouteRef = useRef(false);
  const skipNextUrlPushRef = useRef(false);
  const [previousScreenBeforeOrders, setPreviousScreenBeforeOrders] =
    useState<ScreenId>('menu_main');

  // Safety guarantee: never leave body scroll frozen across top-level screen changes
  useEffect(() => {
    forceUnlockBodyScroll();
  }, [screen]);

  // Dynamic Storefront Data (Firestore + IndexedDB Offline Cache)
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS
  );
  const [menuItems, setMenuItems] = useState<MenuItemRecord[]>(() =>
    buildSeedMenuItems()
  );
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>(
    DEFAULT_DELIVERY_ZONES
  );
  const [deliveryLocations, setDeliveryLocations] = useState<DeliveryLocation[]>(() =>
    buildSeedDeliveryLocations()
  );
  const [pratoDiaSchedules, setPratoDiaSchedules] = useState<PratoDiaSchedule[]>([]);
  const [siteCms, setSiteCms] = useState<SiteCmsConfig>(DEFAULT_SITE_CMS);

  // Assistant Voice, Web Audio SFX, & Reading Scale (starts OFF for new visitors, remembers explicit opt-in)
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('farofa_voice_enabled_v1') === 'true';
    } catch {
      return false;
    }
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('farofa_sound_enabled_v1') === 'true';
    } catch {
      return false;
    }
  });
  const [fontScale, setFontScale] = useState<FontScaleMode>(readSavedFontScale);
  const [appTheme, setAppTheme] = useAppTheme();

  useEffect(() => {
    applyFontScale(fontScale);
  }, [fontScale]);

  const setVoiceEnabledPersisted = useCallback((next: boolean) => {
    setVoiceEnabled(next);
    try {
      localStorage.setItem('farofa_voice_enabled_v1', String(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const setSoundEnabledPersisted = useCallback((next: boolean) => {
    setSoundEnabled(next);
    try {
      localStorage.setItem('farofa_sound_enabled_v1', String(next));
    } catch {
      // ignore storage errors
    }
  }, []);
  const [recentOrderSuccess, setRecentOrderSuccess] = useState<{
    orderNumber: string;
    customerName: string;
    createdAtMs: number;
  } | null>(null);

  // Network & IndexedDB Sync Queue state
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [reconnectedNotice, setReconnectedNotice] = useState<boolean>(false);
  const wasOfflineRef = useRef<boolean>(false);
  const lastVisibilitySyncRef = useRef<number>(0);
  const reconnectNoticeTimerRef = useRef<number | null>(null);

  // Active order cart state (persisted in LocalStorage)
  const [dishes, setDishes] = useState<AssembledDish[]>(initialDraft.dishes);
  const [portions, setPortions] = useState<SelectedPortion[]>(initialDraft.portions);
  const [portionsNotes, setPortionsNotes] = useState(initialDraft.portionsNotes);

  // Lunch 4-step wizard draft (supports both adding & editing)
  const [editingDishUid, setEditingDishUid] = useState<string | null>(
    initialDraft.editingDishUid ?? null
  );
  const [draftDish, setDraftDish] = useState<DishOption | null>(
    initialDraft.draftDish ?? null
  );
  const [draftRice, setDraftRice] = useState<RiceOption | null>(
    initialDraft.draftRice ?? null
  );
  const [draftGarnish, setDraftGarnish] = useState<GarnishOption | null>(
    initialDraft.draftGarnish ?? null
  );
  const [draftAccompaniments, setDraftAccompaniments] = useState<
    AccompanimentOption[]
  >(initialDraft.draftAccompaniments ?? []);
  const [draftNotes, setDraftNotes] = useState(initialDraft.draftNotes ?? '');

  // Checkout form & guided step state (never cleared on validation error)
  const economy = useEconomyMode();
  const [checkoutForm, setCheckoutForm] = useState<CheckoutFormState>(
    initialDraft.checkoutForm
  );
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStepId>(
    initialDraft.checkoutStep ?? 'talheres'
  );
  const [checkoutFocusFieldId, setCheckoutFocusFieldId] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [customerDeliveryBenefit, setCustomerDeliveryBenefit] =
    useState<DeliveryBenefitToken | null>(null);
  const [activeSharedBatch, setActiveSharedBatch] =
    useState<SharedDeliveryBatchRecord | null>(null);
  const sharedUrlProcessedRef = useRef(false);

  // Live subscription to active shared delivery batch
  useEffect(() => {
    const batchId = checkoutForm.sharedDeliveryBatchId?.trim() || '';
    if (
      !batchId ||
      !checkoutForm.sharedDeliveryMode ||
      checkoutForm.sharedDeliveryMode === 'none' ||
      checkoutForm.sharedDeliveryMode === 'create_room'
    ) {
      setActiveSharedBatch(null);
      return;
    }
    const unsub = subscribeSharedDeliveryBatch(batchId, (batch) => {
      setActiveSharedBatch(batch);
    });
    return () => unsub();
  }, [checkoutForm.sharedDeliveryBatchId, checkoutForm.sharedDeliveryMode]);

  // Auto-join shared delivery from URL query (?lote=CODE or ?empresa=ID)
  useEffect(() => {
    if (sharedUrlProcessedRef.current) return;
    let params: URLSearchParams;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      sharedUrlProcessedRef.current = true;
      return;
    }
    const rawLote = params.get('lote')?.trim() || '';
    const rawEmpresa = params.get('empresa')?.trim() || '';
    if (!rawLote && !rawEmpresa) {
      sharedUrlProcessedRef.current = true;
      return;
    }

    const cfg = sanitizeSharedDeliveryConfig(storeSettings.sharedDeliveryConfig);

    if (rawLote) {
      sharedUrlProcessedRef.current = true;
      const code = normalizeSharedBatchCode(rawLote);
      if (!code) return;
      void getSharedDeliveryBatch(code).then((batch) => {
        if (!batch) {
          showOliveToast(`Lote ${code} não encontrado.`);
          return;
        }
        const check = evaluateBatchJoinEligibility(batch, 1);
        if (!check.eligible) {
          showOliveToast(check.reason || 'Este lote não está mais aberto.');
          return;
        }
        setActiveSharedBatch(batch);
        setCheckoutForm((prev) => ({
          ...prev,
          serviceType: 'entregar',
          zoneId: batch.zoneId || 'outro',
          locationId: batch.locationId || 'outro',
          neighborhood: batch.neighborhood,
          street: batch.street,
          number: batch.number || '',
          reference: batch.reference || '',
          sharedDeliveryMode: 'join_batch',
          sharedDeliveryBatchId: batch.id,
          sharedDeliveryPartnerCompanyId: batch.partnerCompanyId || '',
          sharedDeliveryCompanyName: batch.companyLabel,
        }));
        setScreen((prev) => (prev === 'presentation' ? 'menu_main' : prev));
        showOliveToast(
          `Entrega Compartilhada ativa: ${batch.companyLabel} (${batch.id})`
        );
      });
      return;
    }

    if (rawEmpresa && cfg.partnerCompanies.length > 0) {
      const partner = cfg.partnerCompanies.find(
        (p) => p.active && p.id.toLowerCase() === rawEmpresa.toLowerCase()
      );
      if (!partner) return;
      sharedUrlProcessedRef.current = true;
      const cutoffMs = computePartnerCutoffMs(partner.cutoffHour);
      if (Date.now() > cutoffMs) {
        showOliveToast(
          `O corte de hoje para ${partner.name} (${partner.cutoffHour}) já encerrou.`
        );
        return;
      }
      const dailyCode = buildPartnerDailyBatchCode(partner.id, getTodayDateKey());
      setCheckoutForm((prev) => ({
        ...prev,
        serviceType: 'entregar',
        zoneId: partner.zoneId || 'outro',
        locationId: partner.locationId || 'outro',
        neighborhood: partner.neighborhood,
        street: partner.street,
        number: partner.number || '',
        reference: partner.reference || '',
        sharedDeliveryMode: 'partner_company',
        sharedDeliveryBatchId: dailyCode,
        sharedDeliveryPartnerCompanyId: partner.id,
        sharedDeliveryCompanyName: partner.name,
      }));
      setScreen((prev) => (prev === 'presentation' ? 'menu_main' : prev));
      showOliveToast(
        `Entrega Compartilhada · ${partner.name} (corte às ${partner.cutoffHour})`
      );
    }
  }, [storeSettings.sharedDeliveryConfig]);

  useEffect(() => {
    const digits = (checkoutForm.customerPhone || '').replace(/\D/g, '');
    if (digits.length < 10) {
      setCustomerDeliveryBenefit(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void lookupDeliveryBenefitByPhone(checkoutForm.customerPhone).then((token) => {
        if (!cancelled) {
          setCustomerDeliveryBenefit(token);
        }
      });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [checkoutForm.customerPhone]);

  // Submitted customer orders history (localStorage)
  const [orders, setOrders] = useState<CompletedOrder[]>(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CompletedOrder[]) : [];
    } catch {
      return [];
    }
  });
  const [lastConfirmedOrder, setLastConfirmedOrder] =
    useState<CompletedOrder | null>(null);
  const [savedFavoriteOrders, setSavedFavoriteOrders] = useState<SavedFavoriteOrder[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_FAVORITE_ORDERS);
      return raw ? (JSON.parse(raw) as SavedFavoriteOrder[]) : [];
    } catch {
      return [];
    }
  });
  const [savedFavoriteAddresses, setSavedFavoriteAddresses] = useState<
    SavedFavoriteAddress[]
  >(() => loadSavedAddresses());

  // Modals for top-bar Locais, Compartilhar, Favoritos, Busca & hidden Admin access box
  const [showLocaisModal, setShowLocaisModal] = useState(false);
  const [locaisInitialQuery, setLocaisInitialQuery] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [showSharedDeliveryModal, setShowSharedDeliveryModal] = useState(false);
  const [showJ9ShowcaseModal, setShowJ9ShowcaseModal] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('j9') === 'estudio';
    } catch {
      return false;
    }
  });
  const handleCloseJ9Showcase = useCallback(() => {
    setShowJ9ShowcaseModal(false);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('j9') === 'estudio') {
        url.searchParams.delete('j9');
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      // ignore history errors
    }
  }, []);
  useEffect(() => {
    try {
      const enabled = window.localStorage.getItem('fs_mesa_calma_v1') === '1';
      document.documentElement.classList.toggle('mesa-calma', enabled);
    } catch {
      // ignore storage errors
    }
  }, []);
  const [showFavoritesModal, setShowFavoritesModal] = useState(false);
  const [showCustomerSearchModal, setShowCustomerSearchModal] = useState(false);
  const [communityWinner, setCommunityWinner] =
    useState<CommunityWinnerShowcase | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAdminAccessModal, setShowAdminAccessModal] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [staffLoginHint, setStaffLoginHint] = useState<string | null>(null);
  const [serverStaffSession, setServerStaffSession] = useState<StaffMember | null>(null);
  const [showDeveloperAccessModal, setShowDeveloperAccessModal] = useState(false);
  const [developerSession, setDeveloperSession] = useState<DeveloperSessionState>({
    unlocked: false,
    method: 'passcode',
    email: null,
    token: null,
    expiresAtMs: 0,
  });
  const [storefrontEditRole, setStorefrontEditRole] =
    useState<StorefrontEditRole | null>(null);
  const [storefrontEditTarget, setStorefrontEditTarget] =
    useState<StorefrontEditTarget | null>(null);
  const [sessionRestoring, setSessionRestoring] = useState<boolean>(
    initialSavedPortal === 'desenvolvedor' || initialRouteScreen === 'desenvolvedor'
  );
  const [hideStorefrontOperatorBar, setHideStorefrontOperatorBar] = useState(false);
  const [developerRuntimeConfig, setDeveloperRuntimeConfig] =
    useState<DeveloperRuntimeConfig>(DEFAULT_DEVELOPER_RUNTIME_CONFIG);

  const openLocaisModal = useCallback((initialQuery = '') => {
    setLocaisInitialQuery(initialQuery);
    setShowLocaisModal(true);
  }, []);
  const handleCloseLocaisModal = useCallback(() => {
    setShowLocaisModal(false);
    setLocaisInitialQuery('');
  }, []);
  const handleCloseShareModal = useCallback(() => setShowShareModal(false), []);
  const handleCloseSharedDeliveryModal = useCallback(
    () => setShowSharedDeliveryModal(false),
    []
  );
  const handleOpenSharedDeliveryHub = useCallback(
    () => setShowSharedDeliveryModal(true),
    []
  );

  const sharedDeliveryConfig = useMemo(
    () => sanitizeSharedDeliveryConfig(storeSettings.sharedDeliveryConfig),
    [storeSettings.sharedDeliveryConfig]
  );
  const isSharedDeliveryActive = Boolean(
    checkoutForm.sharedDeliveryMode && checkoutForm.sharedDeliveryMode !== 'none'
  );
  const sharedDeliveryMenuSummary = useMemo(() => {
    if (!sharedDeliveryConfig.enabled) return '';
    if (sharedDeliveryConfig.defaultFeeMode === 'organizador_paga_colegas_gratis') {
      return `Organizador paga a taxa · amigos entram GRÁTIS (janela ${sharedDeliveryConfig.defaultWindowMinutes} min)`;
    }
    if (sharedDeliveryConfig.defaultFeeMode === 'gratis_por_meta') {
      return `Taxa ${formatBRL(sharedDeliveryConfig.defaultCollaborativeFee)} · GRÁTIS a partir de ${sharedDeliveryConfig.defaultFreeGoalMinParticipants} pessoas`;
    }
    return sharedDeliveryConfig.defaultCollaborativeFee === 0
      ? `Taxa colaborativa GRÁTIS por pessoa · janela ${sharedDeliveryConfig.defaultWindowMinutes} min`
      : `Taxa colaborativa ${formatBRL(sharedDeliveryConfig.defaultCollaborativeFee)} por pessoa · janela ${sharedDeliveryConfig.defaultWindowMinutes} min`;
  }, [sharedDeliveryConfig]);
  const handleCloseFavoritesModal = useCallback(() => setShowFavoritesModal(false), []);
  const handleCloseAdminModal = useCallback(() => setShowAdminAccessModal(false), []);
  const handleCloseDeveloperModal = useCallback(() => setShowDeveloperAccessModal(false), []);
  const checkoutStartTrackedRef = useRef(false);
  const prevShowFavoritesRef = useRef(false);

  // Restore signed HttpOnly Admin & Developer sessions across page/device reloads
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session-status', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    })
      .then((resp) => (resp.ok ? resp.json() : null))
      .then(
        (
          data: {
            developer?: DeveloperSessionState | null;
            admin?: {
              unlocked: boolean;
              hintEmail?: string | null;
              staffProfile?: StaffMember | null;
            } | null;
            customer?: {
              uid: string;
              email: string;
              displayName: string;
              profile?: CustomerProfile | null;
            } | null;
          } | null
        ) => {
          if (cancelled || !data) return;
          if (data.developer?.unlocked) {
            setDeveloperSession({
              unlocked: true,
              method: data.developer.method === 'google' ? 'google' : 'passcode',
              email: data.developer.email || null,
              token: data.developer.token || null,
              expiresAtMs: data.developer.expiresAtMs || 0,
            });
          }
          if (data.admin?.unlocked) {
            setAdminUnlocked(true);
            if (data.admin.hintEmail) {
              setStaffLoginHint(data.admin.hintEmail);
            }
            if (data.admin.staffProfile) {
              setServerStaffSession(data.admin.staffProfile);
            }
          }
          if (data.customer?.uid) {
            const custSess: BiometricCustomerSession = {
              uid: data.customer.uid,
              email: data.customer.email || '',
              displayName: data.customer.displayName || 'Cliente',
            };
            biometricCustomerRef.current = custSess;
            setBiometricCustomerSession(custSess);
            if (data.customer.profile) {
              setCustomerProfile((prev) => prev || data.customer!.profile || null);
              setCustomerProfileExistsInCloud(true);
            }
          }
        }
      )
      .catch(() => {
        // Offline or server unavailable; Firebase Auth fallback handles restoration
      })
      .finally(() => {
        if (!cancelled) {
          setSessionRestoring(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-open Customer Account Modal when launched in standalone browser tab via ?conta_digital=1
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('conta_digital') === '1') {
        setShowFavoritesModal(true);
        url.searchParams.delete('conta_digital');
        const nextSearch = url.searchParams.toString();
        const nextPath = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
        window.history.replaceState({}, '', nextPath);
      }
    } catch {
      // ignore invalid URL
    }
  }, []);

  // Customer Favorites, Preferences & Birthday Auth State (Google E-mail OR Phone Biometrics)
  const [customerUser, setCustomerUser] = useState<User | null>(null);
  const [biometricCustomerSession, setBiometricCustomerSession] =
    useState<BiometricCustomerSession | null>(null);
  const biometricCustomerRef = useRef<BiometricCustomerSession | null>(null);
  const [customerAuthLoading, setCustomerAuthLoading] = useState(true);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [customerProfileExistsInCloud, setCustomerProfileExistsInCloud] = useState(false);
  const [selectedBirthdayPortionId, setSelectedBirthdayPortionId] = useState('');
  const [selectedBirthdayBeverageId, setSelectedBirthdayBeverageId] = useState('');
  const [localFavoriteItemIds, setLocalFavoriteItemIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('farofa_favorite_item_ids_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        : [];
    } catch {
      return [];
    }
  });

  const effectiveFavoriteItemIds = useMemo(() => {
    const cloudIds = customerProfile?.favoriteItemIds ?? [];
    if (cloudIds.length === 0) return localFavoriteItemIds;
    if (localFavoriteItemIds.length === 0) return cloudIds;
    return Array.from(new Set([...cloudIds, ...localFavoriteItemIds]));
  }, [customerProfile?.favoriteItemIds, localFavoriteItemIds]);

  // Refresh pending sync queue count & flush when online
  const refreshPendingSyncCount = useCallback(async () => {
    const ops = await getPendingOps();
    setPendingSyncCount(ops.length);
  }, []);

  const handleTriggerSync = useCallback(async () => {
    await flushPendingOperations();
    await refreshPendingSyncCount();
  }, [refreshPendingSyncCount]);

  // Hydrate snapshots from IndexedDB + subscribe to Firestore public collections
  useEffect(() => {
    loadLocalSnapshot<StoreSettings>('store_settings').then((cached) => {
      if (cached) setStoreSettings({ ...DEFAULT_STORE_SETTINGS, ...cached });
    });
    readWorkboxCatalogCache().then((cached) => {
      if (cached && cached.length > 0) {
        setMenuItems(normalizeLoadedMenuItemsList(cached));
      }
    });
    loadLocalSnapshot<DeliveryZone[]>('delivery_zones').then((cached) => {
      if (cached && cached.length > 0) setDeliveryZones(cached);
    });
    loadLocalSnapshot<DeliveryLocation[]>('delivery_locations').then((cached) => {
      if (cached && cached.length > 0) setDeliveryLocations(cached);
    });
    loadLocalSnapshot<PratoDiaSchedule[]>('prato_dia_schedules').then((cached) => {
      if (cached) setPratoDiaSchedules(cached);
    });
    loadLocalSnapshot<SiteCmsConfig>('site_cms').then((cached) => {
      if (cached) setSiteCms(mergeSiteCms(cached));
    });
    loadLocalSnapshot<DeveloperRuntimeConfig>('developer_runtime').then((cached) => {
      if (cached) setDeveloperRuntimeConfig({ ...DEFAULT_DEVELOPER_RUNTIME_CONFIG, ...cached });
    });

    markStorefrontRendered();

    // Always-live lightweight listeners (only 3 tiny documents: store_settings, developer_runtime, community_winner)
    const unsubSettings = subscribeStoreSettings(setStoreSettings);
    const unsubDevRuntime = subscribeDeveloperRuntimeConfig(setDeveloperRuntimeConfig);
    const unsubCommunityWinner = subscribeCommunityWinner(setCommunityWinner);

    // Storefront public catalog uses TTL Memory + Workbox SWR Cache + IndexedDB cache
    // ensuring instant offline loading and minimal Firestore reads on high-traffic days.
    let cancelled = false;
    void fetchMenuItemsCached().then((items) => {
      if (!cancelled && items.length > 0) {
        setMenuItems(items);
        void writeWorkboxCatalogCache(items);
        void prewarmCatalogStaticImages(items);
      }
    });
    void fetchPratoDiaSchedulesCached().then((schedules) => {
      if (!cancelled) setPratoDiaSchedules(schedules);
    });
    void fetchSiteCmsCached().then((cms) => {
      if (!cancelled) setSiteCms(mergeSiteCms(cms));
    });

    return () => {
      cancelled = true;
      unsubSettings();
      unsubDevRuntime();
      unsubCommunityWinner();
    };
  }, []);

  // Management Portal: live real-time listeners ONLY for staff/admin screens (2-4 devices max)
  useEffect(() => {
    if (screen !== 'gestao') return;
    const unsubMenu = subscribeMenuItems((items) => {
      setMenuItems(items);
      void writeWorkboxCatalogCache(items);
    });
    const unsubZones = subscribeDeliveryZones(setDeliveryZones);
    const unsubLocations = subscribeDeliveryLocations(setDeliveryLocations);
    const unsubSchedules = subscribePratoDiaSchedules(setPratoDiaSchedules);
    const unsubCms = subscribeSiteCms((cms) => setSiteCms(mergeSiteCms(cms)));
    return () => {
      unsubMenu();
      unsubZones();
      unsubLocations();
      unsubSchedules();
      unsubCms();
    };
  }, [screen]);

  // Lazy on-demand delivery catalog (11 zones + 163 streets, 60-min TTL cache):
  // Zero Firestore reads for customers who only browse the menu or choose Counter Pickup.
  useEffect(() => {
    const needsDeliveryCatalog =
      showLocaisModal ||
      screen === 'finalize_pedido' ||
      screen === 'resumo_pedido' ||
      screen === 'desenvolvedor';
    if (!needsDeliveryCatalog || screen === 'gestao') return;

    let cancelled = false;
    void fetchDeliveryZonesCached().then((zones) => {
      if (!cancelled && zones.length > 0) setDeliveryZones(zones);
    });
    void fetchDeliveryLocationsCached().then((locations) => {
      if (!cancelled && locations.length > 0) setDeliveryLocations(locations);
    });
    return () => {
      cancelled = true;
    };
  }, [showLocaisModal, screen]);

  // Customer Auth + Profile hydration (Favoritos, Preferências & Aniversário)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setCustomerUser(u);
      if (!u || !u.emailVerified) {
        if (!biometricCustomerRef.current) {
          setCustomerProfile(null);
          setCustomerProfileExistsInCloud(false);
        }
        setCustomerAuthLoading(false);
        return;
      }
      try {
        // Auto-restore J9 Developer session when an authorized Google account reloads the app
        if (isAuthorizedDeveloperEmail(u.email) && readSavedPortal() === 'desenvolvedor') {
          try {
            const idToken = await u.getIdToken();
            const verifyResp = await fetch('/api/developer/verify', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ firebaseIdToken: idToken, rememberMe: true }),
            });
            const verifyData = (await verifyResp.json().catch(() => ({}))) as {
              authorized?: boolean;
              token?: string;
              expiresAtMs?: number;
            };
            if (verifyResp.ok && verifyData.authorized) {
              setDeveloperSession({
                unlocked: true,
                method: 'google',
                email: u.email?.toLowerCase() || null,
                token: verifyData.token || null,
                expiresAtMs: verifyData.expiresAtMs || Date.now() + 7 * 24 * 60 * 60 * 1000,
              });
            }
          } catch {
            // Keep offline developer unlock for verified J9 account
            setDeveloperSession((prev) =>
              prev.unlocked
                ? prev
                : {
                    unlocked: true,
                    method: 'google',
                    email: u.email?.toLowerCase() || null,
                    token: null,
                    expiresAtMs: Date.now() + 4 * 60 * 60 * 1000,
                  }
            );
          }
        }

        const loaded = await loadCustomerProfile(u.uid);
        if (loaded) {
          setCustomerProfile(loaded);
          setCustomerProfileExistsInCloud(true);
          setCheckoutForm((prev) => ({
            ...prev,
            customerName: prev.customerName.trim() ? prev.customerName : loaded.displayName,
            customerPhone: prev.customerPhone.trim() ? prev.customerPhone : loaded.phone,
          }));
        } else {
          setCustomerProfile({
            uid: u.uid,
            email: u.email || '',
            displayName: u.displayName || u.email?.split('@')[0] || 'Cliente',
            phone: '',
            birthDay: 0,
            birthMonth: 0,
            restrictions: '',
            preferences: '',
            otherNotes: '',
            favoriteItemIds: [],
            includeInOrders: true,
            birthdayGiftClaimedYear: 0,
          });
          setCustomerProfileExistsInCloud(false);
        }
      } catch {
        setCustomerProfile(null);
      } finally {
        setCustomerAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Auto-prefill Checkout customer name/phone from saved CustomerProfile when empty
  useEffect(() => {
    if (screen !== 'finalize_pedido' || !customerProfile) return;
    const savedName = customerProfile.displayName?.trim() || '';
    const savedPhone = customerProfile.phone?.trim()
      ? formatPhoneBR(customerProfile.phone)
      : '';
    if (!savedName && !savedPhone) return;

    setCheckoutForm((prev) => {
      const nextName = prev.customerName.trim() ? prev.customerName : savedName;
      const nextPhone = prev.customerPhone.trim() ? prev.customerPhone : savedPhone;
      if (nextName === prev.customerName && nextPhone === prev.customerPhone) {
        return prev;
      }
      return {
        ...prev,
        customerName: nextName,
        customerPhone: nextPhone,
      };
    });
  }, [screen, customerProfile]);

  // Network status, reconnect notice, & visibilitychange auto-sync listeners
  useEffect(() => {
    refreshPendingSyncCount();

    const showReconnectedBanner = () => {
      if (reconnectNoticeTimerRef.current !== null) {
        window.clearTimeout(reconnectNoticeTimerRef.current);
      }
      setReconnectedNotice(true);
      reconnectNoticeTimerRef.current = window.setTimeout(() => {
        setReconnectedNotice(false);
        reconnectNoticeTimerRef.current = null;
      }, 3500);
    };

    const handleOnline = async () => {
      setIsOnline(true);
      const hadDropped = wasOfflineRef.current;
      wasOfflineRef.current = false;
      await handleTriggerSync();
      if (hadDropped) {
        showReconnectedBanner();
      }
    };

    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
      setReconnectedNotice(false);
    };

    const revalidateOnReturn = async () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastVisibilitySyncRef.current < 15000) return;
      lastVisibilitySyncRef.current = now;

      if (!navigator.onLine) {
        handleOffline();
        return;
      }

      const firestoreAlive = await testFirestoreConnection();
      if (firestoreAlive) {
        const hadDropped = wasOfflineRef.current;
        wasOfflineRef.current = false;
        setIsOnline(true);
        await handleTriggerSync();
        if (hadDropped) {
          showReconnectedBanner();
        }
      } else {
        await refreshPendingSyncCount();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', revalidateOnReturn);
    window.addEventListener('focus', revalidateOnReturn);

    if (navigator.onLine) {
      handleTriggerSync();
    } else {
      wasOfflineRef.current = true;
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', revalidateOnReturn);
      window.removeEventListener('focus', revalidateOnReturn);
      if (reconnectNoticeTimerRef.current !== null) {
        window.clearTimeout(reconnectNoticeTimerRef.current);
      }
    };
  }, [handleTriggerSync, refreshPendingSyncCount]);

  // Sync customer orders history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    const handleOrdersReset = () => {
      setOrders([]);
      setLastConfirmedOrder(null);
    };
    window.addEventListener('farofa:orders-reset', handleOrdersReset);
    return () => window.removeEventListener('farofa:orders-reset', handleOrdersReset);
  }, []);

  // Live Firestore subscription for signed-in verified customer orders (status timeline + Recados Rápidos)
  useEffect(() => {
    if (!customerUser?.emailVerified || !customerUser.uid) return;
    const unsub = subscribeCustomerOrders(customerUser.uid, (cloudOrders) => {
      if (cloudOrders.length === 0) return;
      const cloudById = new Map<string, CompletedOrder>();
      const cloudByNum = new Map<string, CompletedOrder>();
      for (const co of cloudOrders) {
        if (co.id) cloudById.set(co.id, co);
        if (co.orderNumber) cloudByNum.set(co.orderNumber, co);
      }

      setOrders((prev) => {
        const matchedCloudIds = new Set<string>();
        const merged = prev.map((localOrder) => {
          const match =
            (localOrder.id ? cloudById.get(localOrder.id) : undefined) ||
            cloudByNum.get(localOrder.orderNumber);
          if (!match) return localOrder;
          if (match.id) matchedCloudIds.add(match.id);
          return {
            ...localOrder,
            id: match.id || localOrder.id,
            status: match.status,
            workflowStatus: match.workflowStatus,
            statusLabel: match.statusLabel,
            confirmedByTeam: match.confirmedByTeam,
            courierId: match.courierId,
            courierName: match.courierName,
            latestTeamNotice: match.latestTeamNotice,
            latestTeamNoticeAtMs: match.latestTeamNoticeAtMs,
            pixPaid: match.pixPaid || localOrder.pixPaid,
            paymentConfirmed: match.paymentConfirmed || localOrder.paymentConfirmed,
          };
        });
        const extras = cloudOrders.filter((co) => co.id && !matchedCloudIds.has(co.id));
        if (extras.length === 0) return merged;
        return [...extras, ...merged].sort(
          (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
        );
      });

      setLastConfirmedOrder((prev) => {
        if (!prev) return prev;
        const match =
          (prev.id ? cloudById.get(prev.id) : undefined) ||
          cloudByNum.get(prev.orderNumber);
        if (!match) return prev;
        return {
          ...prev,
          status: match.status,
          workflowStatus: match.workflowStatus,
          statusLabel: match.statusLabel,
          confirmedByTeam: match.confirmedByTeam,
          courierId: match.courierId,
          courierName: match.courierName,
          latestTeamNotice: match.latestTeamNotice,
          latestTeamNoticeAtMs: match.latestTeamNoticeAtMs,
        };
      });
    });
    return () => unsub();
  }, [customerUser?.uid, customerUser?.emailVerified]);

  // Sync saved favorite orders to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_FAVORITE_ORDERS,
        JSON.stringify(savedFavoriteOrders.slice(0, 20))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedFavoriteOrders]);

  // Auto-expire unvalidated orders after 3 hours without store confirmation
  useEffect(() => {
    const pruneExpiredUnconfirmed = () => {
      const nowMs = Date.now();
      const expiredToCancel: CompletedOrder[] = [];
      setOrders((prev) => {
        const next = prev.filter((o) => {
          const wf = o.workflowStatus || 'recebido';
          const isValidated =
            Boolean(o.confirmedByTeam) || (wf !== 'recebido' && wf !== 'cancelado');
          if (isValidated || !o.createdAtMs) return true;
          const expired = nowMs - o.createdAtMs >= UNCONFIRMED_ORDER_TTL_MS;
          if (expired) expiredToCancel.push(o);
          return !expired;
        });
        return next.length === prev.length ? prev : next;
      });

      if (expiredToCancel.length > 0 && auth.currentUser?.emailVerified) {
        for (const o of expiredToCancel) {
          if (o.id) {
            void updateOrderWorkflow(o.id, { status: 'cancelado' }, { silentOnError: true });
          }
        }
      }
    };

    pruneExpiredUnconfirmed();
    const interval = window.setInterval(pruneExpiredUnconfirmed, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Poll official Meta WhatsApp Business Cloud API webhook receipt endpoint when configured
  useEffect(() => {
    if (screen !== 'meus_pedidos' && screen !== 'pedido_confirmado') return;
    const pendingWhatsappOrders = orders.filter(
      (o) => o.whatsappSent && !o.confirmedByTeam && (o.workflowStatus || 'recebido') === 'recebido'
    );
    if (pendingWhatsappOrders.length === 0) return;

    let cancelled = false;
    const checkReceipts = async () => {
      for (const ord of pendingWhatsappOrders.slice(0, 5)) {
        if (cancelled) return;
        try {
          const cleanCode = ord.orderNumber.replace(/^#/, '');
          const resp = await fetch(`/api/whatsapp/receipt/${encodeURIComponent(cleanCode)}`);
          if (!resp.ok) continue;
          const data = (await resp.json()) as {
            webhookConfigured?: boolean;
            verified?: boolean;
          };
          if (!data.webhookConfigured) return;
          if (data.verified && !cancelled) {
            setOrders((prev) =>
              prev.map((item) =>
                item.orderNumber === ord.orderNumber
                  ? {
                      ...item,
                      confirmedByTeam: true,
                      statusLabel: 'Pedido Validado Automaticamente via WhatsApp da Loja',
                    }
                  : item
              )
            );
            setLastConfirmedOrder((prev) =>
              prev && prev.orderNumber === ord.orderNumber
                ? {
                    ...prev,
                    confirmedByTeam: true,
                    statusLabel: 'Pedido Validado Automaticamente via WhatsApp da Loja',
                  }
                : prev
            );
          }
        } catch {
          // Silent offline/network no-op
        }
      }
    };

    const runIfVisible = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void checkReceipts();
    };
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void checkReceipts();
      }
    };

    runIfVisible();
    const timer = window.setInterval(runIfVisible, 15_000);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [screen, orders]);

  // Sync active cart, lunch wizard draft & checkout draft to localStorage
  useEffect(() => {
    try {
      const payload: CartDraftStorage = {
        dishes,
        portions,
        portionsNotes,
        checkoutForm,
        checkoutStep,
        editingDishUid,
        draftDish,
        draftRice,
        draftGarnish,
        draftAccompaniments,
        draftNotes,
      };
      localStorage.setItem(CART_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    dishes,
    portions,
    portionsNotes,
    checkoutForm,
    checkoutStep,
    editingDishUid,
    draftDish,
    draftRice,
    draftGarnish,
    draftAccompaniments,
    draftNotes,
  ]);

  const activeShift = getActiveStorefrontShift();

  // Derive Dishes & Portions/Beverages from Firestore Menu Items
  const dishesCatalog: DishOption[] = useMemo(
    () =>
      menuItems
        .filter((m) => m.category === 'prato')
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((m) => ({
          id: m.id,
          name: m.name,
          description: m.description,
          price: m.price,
          image: m.image,
          promoBadge: m.promoBadge?.trim() || undefined,
          subCategory: m.subCategory,
          isSpecial: m.isSpecial,
          active: m.active,
          quantity: m.quantity,
          sundayQuantity: m.sundayQuantity,
          lunchDailyLimit: m.lunchDailyLimit,
          sundayDailyLimit: m.sundayDailyLimit,
          sortOrder: m.sortOrder,
        })),
    [menuItems]
  );

  const portionsCatalog: PortionItem[] = useMemo(
    () =>
      menuItems
        .filter((m) => m.category === 'porcao' || m.category === 'bebida')
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((m) => {
          const itemName =
            m.category === 'bebida'
              ? resolveGenericBeverageName(m.id, m.name)
              : m.name;
          return {
            id: m.id,
            name: itemName,
            category: (m.category === 'bebida'
              ? 'bebidas'
              : m.subCategory || 'adicionais') as PortionCategory,
            subCategory: m.subCategory,
            price: m.price,
            image:
              m.category === 'bebida'
                ? resolveBeverageImage(m.id, m.subCategory, m.image, itemName)
                : m.image,
            promoBadge: m.promoBadge?.trim() || undefined,
            emoji: m.category === 'bebida' ? '🥤' : '🍽️',
            active: m.active,
            quantity: m.quantity,
            sundayQuantity: m.sundayQuantity,
            lunchDailyLimit: m.lunchDailyLimit,
            sundayDailyLimit: m.sundayDailyLimit,
            sortOrder: m.sortOrder,
          };
        }),
    [menuItems]
  );

  const minDishPrice = useMemo(
    () => computeMinDishPrice(dishesCatalog, pratoDiaSchedules, activeShift),
    [dishesCatalog, pratoDiaSchedules, activeShift]
  );

  const minPortionPrice = useMemo(() => {
    const active = portionsCatalog.filter(
      (p) => !isItemOutOfStockForShift(p, activeShift) && p.category !== 'bebidas'
    );
    return active.length > 0 ? Math.min(...active.map((p) => p.price)) : 3;
  }, [portionsCatalog, activeShift]);

  const minBeveragePrice = useMemo(() => {
    const active = portionsCatalog.filter(
      (p) => !isItemOutOfStockForShift(p, activeShift) && p.category === 'bebidas'
    );
    return active.length > 0 ? Math.min(...active.map((p) => p.price)) : 2.5;
  }, [portionsCatalog, activeShift]);

  // Top 2 most ordered dishes from real order history (for minimalist "Mais Pedido" badge)
  const topOrderedDishIds = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ord of orders) {
      for (const d of ord.dishes || []) {
        const id = d.dish?.id;
        if (!id || id === 'prato-do-dia') continue;
        counts.set(id, (counts.get(id) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([id]) => id);
  }, [orders]);

  // Always open ShareModal so WhatsApp (app) is suggested first alongside other platforms
  const handleSmartShare = useCallback(() => {
    setShowShareModal(true);
    trackFunnelEvent('shareClicks');
  }, []);

  const effectiveShowMarquees = isMarqueeActiveNow(siteCms.sections);
  const effectiveTopMarqueePhrases = useMemo(() => {
    const base = siteCms.sections.topMarqueePhrases || [];
    const promo = siteCms.sections.marqueeSchedule?.promoPhrase?.trim();
    if (siteCms.sections.marqueeSchedule?.enabled && promo && !siteCms.sections.showMarquees) {
      return [promo, ...base];
    }
    return base;
  }, [siteCms.sections]);

  const blinkKey =
    screen === 'finalize_pedido'
      ? `${screen}:${checkoutStep}:${checkoutForm.cutlery || ''}:${Boolean(checkoutForm.customerName.trim())}:${checkoutForm.serviceType || ''}:${checkoutForm.paymentMethod || ''}:${String(checkoutForm.needsChange)}:${checkoutForm.cardSubType || ''}`
      : screen;
  const effectiveSoundEnabled =
    soundEnabled && developerRuntimeConfig.enableOrderSoundFx;
  const effectiveVoiceEnabled =
    voiceEnabled && developerRuntimeConfig.enableVoiceAssistant;

  const {
    isBlinking: isNextStepBlinking,
    resetBlinkCycle,
  } = useStepBlinkAutomation(
    blinkKey,
    screen !== 'gestao' && screen !== 'desenvolvedor'
  );

  const navigateTo = (next: ScreenId) => {
    playUiSound('tab', effectiveSoundEnabled);
    saveActivePortal(next);
    if (next === 'gestao' || next === 'desenvolvedor') {
      setHideStorefrontOperatorBar(false);
    }
    setScreen(next);
    frameScreenTop('auto');
  };

  // Universal initial framing: every screen transition starts cleanly at the top after DOM commit
  useEffect(() => {
    frameScreenTop('auto');
  }, [screen]);

  // Sync browser address bar with clean /farofasuburbana/... routes
  useEffect(() => {
    if (skipNextUrlPushRef.current) {
      skipNextUrlPushRef.current = false;
      return;
    }
    const isInitialSync = !hasSyncedInitialRouteRef.current;
    hasSyncedInitialRouteRef.current = true;
    syncBrowserUrlForScreen(screen, { replace: isInitialSync });
  }, [screen]);

  // Support browser Back / Forward buttons cleanly across routes
  useEffect(() => {
    const handlePopState = () => {
      const resolved = resolveScreenFromPathname(window.location.pathname, {
        hasDraftDish: Boolean(draftDish),
        hasCartItems: dishes.length > 0 || portions.length > 0,
      });
      if (resolved) {
        skipNextUrlPushRef.current = true;
        saveActivePortal(resolved);
        setScreen(resolved);
        frameScreenTop('auto');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [draftDish, dishes.length, portions.length]);

  // Smooth auto-framing ONLY when an inline checkout sub-panel expands (Entrega/Retirada, PIX/Dinheiro/Cartão, Troco)
  useEffect(() => {
    if (screen !== 'finalize_pedido') {
      return;
    }
    if (
      (checkoutStep === 'atendimento' && checkoutForm.serviceType) ||
      (checkoutStep === 'pagamento' && checkoutForm.paymentMethod)
    ) {
      scheduleAutoFrameNextTarget({ includeNextStepCta: false, delayMs: 120 });
    }
  }, [
    screen,
    checkoutStep,
    checkoutForm.serviceType,
    checkoutForm.paymentMethod,
    checkoutForm.needsChange,
  ]);

  // Plan B Accessibility Voice Coordinator (100% Free Native Web Speech API):
  // Combines tapped food/action name + brief next step or sub-step without overlapping speech.
  const pendingTapNarrationRef = useRef<{ text: string; timerId: number | null }>({
    text: '',
    timerId: null,
  });
  const lastAnnouncedStepKeyRef = useRef<string>('');
  const lastAnnouncedSubStepKeyRef = useRef<string>('');

  const consumePendingTapText = useCallback((): string => {
    const pending = pendingTapNarrationRef.current;
    if (pending.timerId !== null) {
      window.clearTimeout(pending.timerId);
      pending.timerId = null;
    }
    const text = pending.text;
    pending.text = '';
    return text;
  }, []);

  // Announce current step + next step briefly whenever screen or checkout step changes (when voice is ON)
  useEffect(() => {
    if (
      !effectiveVoiceEnabled ||
      screen === 'gestao' ||
      screen === 'desenvolvedor' ||
      screen === 'verificar_credencial'
    ) {
      lastAnnouncedStepKeyRef.current = `${screen}:${checkoutStep}`;
      return;
    }
    const stepKey = `${screen}:${checkoutStep}`;
    if (lastAnnouncedStepKeyRef.current === stepKey) return;
    lastAnnouncedStepKeyRef.current = stepKey;

    const tappedText = consumePendingTapText();
    const guidance = getFriendlyStepGuidance(screen, checkoutStep, '');
    const spoken =
      tappedText &&
      !guidance.speech.toLowerCase().includes(tappedText.toLowerCase())
        ? `${tappedText}. ${guidance.speech}`
        : guidance.speech;

    void speakMineira(spoken, { enabled: true });
  }, [screen, checkoutStep, effectiveVoiceEnabled, consumePendingTapText]);

  // Announce brief checkout sub-steps (Entrega vs Retirada, Pagamento, Troco) for elderly accessibility
  useEffect(() => {
    if (!effectiveVoiceEnabled || screen !== 'finalize_pedido') {
      lastAnnouncedSubStepKeyRef.current = '';
      return;
    }
    const subKey = `${checkoutStep}:${checkoutForm.serviceType}:${checkoutForm.paymentMethod}:${checkoutForm.needsChange}`;
    if (lastAnnouncedSubStepKeyRef.current === subKey) return;
    lastAnnouncedSubStepKeyRef.current = subKey;

    const subStepSpeech = getCheckoutSubStepSpeech(checkoutStep, {
      serviceType: checkoutForm.serviceType,
      paymentMethod: checkoutForm.paymentMethod,
      needsChange: checkoutForm.needsChange,
    });
    if (!subStepSpeech) return;

    consumePendingTapText();
    void speakMineira(subStepSpeech, { enabled: true });
  }, [
    effectiveVoiceEnabled,
    screen,
    checkoutStep,
    checkoutForm.serviceType,
    checkoutForm.paymentMethod,
    checkoutForm.needsChange,
    consumePendingTapText,
  ]);

  useEffect(() => {
    return () => {
      if (pendingTapNarrationRef.current.timerId !== null) {
        window.clearTimeout(pendingTapNarrationRef.current.timerId);
      }
    };
  }, []);

  const handleStorefrontClickCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const narrateHost = target.closest<HTMLElement>('[data-narrate]');
      const buttonHost = target.closest<HTMLElement>('button, a, [role="button"]');

      if (buttonHost) {
        playUiSound('click', effectiveSoundEnabled);
        resetBlinkCycle();
        ensureElementFramed(buttonHost, {
          preferCenter: false,
          onlyIfOutOfView: true,
        });
      }

      if (effectiveVoiceEnabled && narrateHost) {
        const text = formatItemNarration(narrateHost.getAttribute('data-narrate') || '');
        if (text) {
          consumePendingTapText();
          pendingTapNarrationRef.current.text = text;
          // Brief 140ms window lets a screen/sub-step transition combine "Item + Próximo passo" seamlessly
          pendingTapNarrationRef.current.timerId = window.setTimeout(() => {
            const spoken = consumePendingTapText();
            if (spoken) {
              void speakMineira(spoken, { enabled: true });
            }
          }, 140);
        }
      }
    },
    [effectiveSoundEnabled, effectiveVoiceEnabled, resetBlinkCycle, consumePendingTapText]
  );

  const pratoDoDiaSummary = useMemo(() => {
    const fallback =
      dishesCatalog.find((d) => d.id === 'prato-do-dia') ||
      dishesCatalog.find((d) => classifyDishProteinGroup(d) === 'prato-do-dia');
    const resolved = resolveScheduledPratoDoDia(pratoDiaSchedules, fallback);
    return resolved ? resolved.dish.name : 'Prato do Dia da Casa';
  }, [dishesCatalog, pratoDiaSchedules]);

  // Calculations
  const itemsSubtotal = useMemo(() => {
    const dishesSum = dishes.reduce((sum, entry) => sum + entry.dish.price, 0);
    const portionsSum = portions.reduce(
      (sum, entry) => sum + entry.item.price * entry.quantity,
      0
    );
    return dishesSum + portionsSum;
  }, [dishes, portions]);

  const activeItemsCount = useMemo(() => {
    const portionUnits = portions.reduce((sum, entry) => sum + entry.quantity, 0);
    return dishes.length + portionUnits;
  }, [dishes, portions]);

  // Top nav active tab indicator
  const activeNavTab: ActiveNavTab = useMemo(() => {
    if (showLocaisModal) return 'locais';
    if (showShareModal) return 'compartilhar';
    if (screen === 'meus_pedidos' || screen === 'resumo_pedido') return 'pedido';
    return 'cardapio';
  }, [screen, showLocaisModal, showShareModal]);

  const badgeCount = activeItemsCount > 0 ? activeItemsCount : orders.length;

  // Customer Birthday Benefit & Preferences Computation
  const currentYear = new Date().getFullYear();
  const isCustomerBirthdayToday = useMemo(
    () => isProfileBirthdayToday(customerProfile),
    [customerProfile]
  );
  const alreadyClaimedBirthdayThisYear =
    (customerProfile?.birthdayGiftClaimedYear ?? 0) === currentYear;

  const activeBirthdayGift = useMemo(() => {
    if (
      !developerRuntimeConfig.enableBirthdayBenefit ||
      (!customerUser && !biometricCustomerSession) ||
      !isCustomerBirthdayToday ||
      alreadyClaimedBirthdayThisYear ||
      dishes.length === 0
    ) {
      return null;
    }
    const giftPortion = portionsCatalog.find(
      (p) =>
        p.id === selectedBirthdayPortionId &&
        p.active !== false &&
        p.category !== 'bebidas'
    );
    const giftBeverage = portionsCatalog.find(
      (p) =>
        p.id === selectedBirthdayBeverageId &&
        p.active !== false &&
        p.category === 'bebidas'
    );
    if (!giftPortion || !giftBeverage) return null;
    return {
      portionName: giftPortion.name,
      beverageName: giftBeverage.name,
    };
  }, [
    customerUser,
    biometricCustomerSession,
    isCustomerBirthdayToday,
    alreadyClaimedBirthdayThisYear,
    dishes.length,
    portionsCatalog,
    selectedBirthdayPortionId,
    selectedBirthdayBeverageId,
  ]);

  const customerPreferencesNote = useMemo(() => {
    if (!customerProfile || !customerProfile.includeInOrders) return '';
    const segments: string[] = [];
    if (customerProfile.restrictions.trim()) {
      segments.push(`Restrições: ${customerProfile.restrictions.trim()}`);
    }
    if (customerProfile.preferences.trim()) {
      segments.push(`Preferências: ${customerProfile.preferences.trim()}`);
    }
    if (customerProfile.otherNotes.trim()) {
      segments.push(`Obs: ${customerProfile.otherNotes.trim()}`);
    }
    return segments.join(' | ').slice(0, 600);
  }, [customerProfile]);

  const handleLoginCustomerWithEmail = async () => {
    googleProvider.setCustomParameters({});
    await signInWithPopup(auth, googleProvider);
  };

  const handleCustomerBiometricLoginSuccess = (
    session: BiometricCustomerSession,
    profile: CustomerProfile
  ) => {
    biometricCustomerRef.current = session;
    setBiometricCustomerSession(session);
    setCustomerProfile(profile);
    setCustomerProfileExistsInCloud(true);
    setCheckoutForm((prev) => ({
      ...prev,
      customerName: prev.customerName.trim() ? prev.customerName : profile.displayName,
      customerPhone: prev.customerPhone.trim() ? prev.customerPhone : profile.phone,
    }));
  };

  const handleLogoutCustomer = async () => {
    biometricCustomerRef.current = null;
    setBiometricCustomerSession(null);
    setCustomerProfile(null);
    setCustomerProfileExistsInCloud(false);
    await Promise.allSettled([signOut(auth), logoutServerCustomerSession()]);
    setSelectedBirthdayPortionId('');
    setSelectedBirthdayBeverageId('');
  };

  const handleSaveCustomerProfile = async (next: CustomerProfile) => {
    if (customerUser?.emailVerified) {
      await saveCustomerProfile(next, customerProfileExistsInCloud);
      const idToken = await customerUser.getIdToken().catch(() => null);
      void saveServerCustomerProfile(next, idToken);
    } else if (biometricCustomerSession) {
      const serverRes = await saveServerCustomerProfile(next, null);
      if (!serverRes.ok) {
        throw new Error('Não foi possível salvar seu perfil no servidor agora.');
      }
      const nextSess: BiometricCustomerSession = {
        uid: next.uid,
        email: next.email || biometricCustomerSession.email,
        displayName: next.displayName || biometricCustomerSession.displayName,
      };
      biometricCustomerRef.current = nextSess;
      setBiometricCustomerSession(nextSess);
    }
    setCustomerProfile(next);
    setCustomerProfileExistsInCloud(true);
    setLocalFavoriteItemIds(next.favoriteItemIds);
    try {
      window.localStorage.setItem(
        'farofa_favorite_item_ids_v1',
        JSON.stringify(next.favoriteItemIds)
      );
    } catch {
      // ignore storage quota
    }
    setCheckoutForm((prev) => ({
      ...prev,
      customerName: prev.customerName.trim() ? prev.customerName : next.displayName,
      customerPhone: prev.customerPhone.trim() ? prev.customerPhone : next.phone,
    }));
  };

  const handleToggleFavoriteItem = (itemId: string, itemName?: string) => {
    const cleanId = itemId.trim();
    if (!cleanId) return;
    const isCurrentlySaved = effectiveFavoriteItemIds.includes(cleanId);
    const nextIds = isCurrentlySaved
      ? effectiveFavoriteItemIds.filter((id) => id !== cleanId)
      : [...effectiveFavoriteItemIds, cleanId];

    setLocalFavoriteItemIds(nextIds);
    try {
      window.localStorage.setItem('farofa_favorite_item_ids_v1', JSON.stringify(nextIds));
    } catch {
      // ignore storage quota
    }

    if (customerProfile) {
      const updatedProfile: CustomerProfile = {
        ...customerProfile,
        favoriteItemIds: nextIds,
      };
      setCustomerProfile(updatedProfile);
      void handleSaveCustomerProfile(updatedProfile).catch(() => {
        // local state stays preserved even if offline
      });
    }

    showOliveToast(
      isCurrentlySaved
        ? itemName
          ? `Removido dos Favoritos · ${itemName}`
          : 'Removido dos Favoritos'
        : itemName
          ? `Salvo nos Favoritos · ${itemName}`
          : 'Salvo nos Favoritos'
    );
  };

  const handleOrderFavoriteDish = (dish: DishOption) => {
    setEditingDishUid(null);
    setDraftDish(dish);
    setDraftRice(null);
    setDraftGarnish(null);
    setDraftAccompaniments([]);
    setDraftNotes('');
    navigateTo('almoco_arroz');
  };

  const [oliveToast, setOliveToast] = useState<string | null>(null);
  const oliveToastTimerRef = useRef<number | null>(null);

  const showOliveToast = useCallback((message: string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(18);
    }
    setOliveToast(message);
    if (oliveToastTimerRef.current !== null) {
      window.clearTimeout(oliveToastTimerRef.current);
    }
    oliveToastTimerRef.current = window.setTimeout(() => {
      setOliveToast(null);
      oliveToastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (oliveToastTimerRef.current !== null) {
        window.clearTimeout(oliveToastTimerRef.current);
      }
    };
  }, []);

  // Keep lightweight menu fingerprint in sync so background TTL refreshes only toast when prices/stock/items actually changed
  const menuFingerprintRef = useRef<string>('');
  useEffect(() => {
    menuFingerprintRef.current = buildMenuFingerprint(menuItems);
  }, [menuItems]);

  // Background menu freshness check (5-min TTL) on tab return or checkout entry — notifies discreetly only on real change
  useEffect(() => {
    if (screen === 'gestao') return;
    let cancelled = false;

    const checkForMenuUpdates = () => {
      void fetchMenuItemsCached().then((items) => {
        if (cancelled || items.length === 0) return;
        const nextFp = buildMenuFingerprint(items);
        const prevFp = menuFingerprintRef.current;
        if (prevFp && nextFp !== prevFp) {
          menuFingerprintRef.current = nextFp;
          setMenuItems(items);
          showOliveToast('Cardápio atualizado com os itens e preços mais recentes.');
        }
      });
    };

    if (screen === 'finalize_pedido' || screen === 'resumo_pedido') {
      checkForMenuUpdates();
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkForMenuUpdates();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [screen, showOliveToast]);

  const handleAddFavoritePortion = (item: PortionItem) => {
    const effectiveStock = resolveEffectiveItemStock(item, activeShift);
    if (isItemOutOfStockForShift(item, activeShift)) {
      playUiSound('erro', effectiveSoundEnabled);
      showOliveToast(`${item.name} está esgotado no momento.`);
      return;
    }
    const existingQty = portions.find((p) => p.item.id === item.id)?.quantity || 0;
    if (typeof effectiveStock === 'number' && existingQty >= effectiveStock) {
      playUiSound('erro', effectiveSoundEnabled);
      showOliveToast(`Limite disponível (${effectiveStock}) de ${item.name} já está no pedido.`);
      return;
    }
    handleUpdatePortionQty(item, 1);
    playUiSound('sucesso', effectiveSoundEnabled);
    showOliveToast(`${item.name} adicionado ao seu pedido!`);
  };

  // Lunch Wizard handlers
  const startNewLunchWizard = () => {
    setEditingDishUid(null);
    setDraftDish(null);
    setDraftRice(null);
    setDraftGarnish(null);
    setDraftAccompaniments([]);
    setDraftNotes('');
    navigateTo('almoco_pratos');
  };

  const handleStartEditDish = (uid: string) => {
    const target = dishes.find((d) => d.uid === uid);
    if (!target) return;
    setEditingDishUid(target.uid);
    setDraftDish(target.dish);
    setDraftRice(target.rice);
    setDraftGarnish(target.garnish);
    setDraftAccompaniments(target.accompaniments);
    setDraftNotes(target.notes);
    navigateTo('almoco_pratos');
  };

  const handleSelectDish = (dish: DishOption) => {
    setDraftDish(dish);
    navigateTo('almoco_arroz');
  };

  const handleSelectRice = (rice: RiceOption) => {
    setDraftRice(rice);
    navigateTo('almoco_guarnicao');
  };

  const handleSelectGarnish = (garnish: GarnishOption) => {
    setDraftGarnish(garnish);
    navigateTo('almoco_acompanhamentos');
  };

  const handleToggleAccompaniment = (acc: AccompanimentOption) => {
    setDraftAccompaniments((prev) =>
      prev.some((item) => item.id === acc.id)
        ? prev.filter((item) => item.id !== acc.id)
        : [...prev, acc]
    );
  };

  const handleConfirmDish = () => {
    if (!draftDish || !draftRice || !draftGarnish) return;
    if (editingDishUid) {
      setDishes((prev) =>
        prev.map((d) =>
          d.uid === editingDishUid
            ? {
                ...d,
                dish: draftDish,
                rice: draftRice,
                garnish: draftGarnish,
                accompaniments: draftAccompaniments,
                notes: draftNotes.trim(),
              }
            : d
        )
      );
    } else {
      const newDish: AssembledDish = {
        uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dish: draftDish,
        rice: draftRice,
        garnish: draftGarnish,
        accompaniments: draftAccompaniments,
        notes: draftNotes.trim(),
      };
      setDishes((prev) => [...prev, newDish]);
      trackFunnelEvent('dishAdds');
    }
    setEditingDishUid(null);
    setDraftDish(null);
    setDraftRice(null);
    setDraftGarnish(null);
    setDraftAccompaniments([]);
    setDraftNotes('');
    navigateTo('pos_selecao');
  };

  const handleDuplicateDish = (uid: string) => {
    const target = dishes.find((d) => d.uid === uid);
    if (!target) return;
    const liveDish = dishesCatalog.find((d) => d.id === target.dish.id) || target.dish;
    const currentCount = dishes.filter((d) => d.dish.id === target.dish.id).length;
    const effectiveStock = resolveEffectiveItemStock(liveDish, activeShift);
    if (
      liveDish.active === false ||
      (typeof effectiveStock === 'number' && currentCount >= effectiveStock)
    ) {
      playUiSound('erro', effectiveSoundEnabled);
      showOliveToast(`Quantidade máxima disponível de ${liveDish.name} já selecionada.`);
      return;
    }
    const duplicated: AssembledDish = {
      ...target,
      dish: liveDish,
      uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setDishes((prev) => [...prev, duplicated]);
    trackFunnelEvent('dishAdds');
    playUiSound('sucesso', effectiveSoundEnabled);
    showOliveToast(`Mais 1x ${liveDish.name} adicionado ao pedido!`);
  };

  const handleRemoveDish = (uid: string) => {
    const target = dishes.find((d) => d.uid === uid);
    setDishes((prev) => prev.filter((d) => d.uid !== uid));
    if (target) {
      showOliveToast(`${target.dish.name} removido do pedido.`);
    }
  };

  // Portions & Beverages handlers
  const handleUpdatePortionQty = (item: PortionItem, delta: number) => {
    const existing = portions.find((p) => p.item.id === item.id);
    const currentQty = existing?.quantity || 0;
    const effectiveStock = resolveEffectiveItemStock(item, activeShift);
    const stockCap = typeof effectiveStock === 'number' ? Math.max(0, effectiveStock) : null;

    if (delta > 0 && stockCap !== null && currentQty + delta > stockCap) {
      playUiSound('erro', effectiveSoundEnabled);
      showOliveToast(
        stockCap === 0
          ? `${item.name} está esgotado no momento.`
          : `Limite disponível (${stockCap}) de ${item.name} atingido.`
      );
      return;
    }

    setPortions((prev) => {
      const found = prev.find((p) => p.item.id === item.id);
      if (!found) {
        if (delta <= 0) return prev;
        return [...prev, { item, quantity: delta }];
      }
      const nextQty = found.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((p) => p.item.id !== item.id);
      }
      return prev.map((p) => (p.item.id === item.id ? { ...p, quantity: nextQty } : p));
    });

    if (delta > 0) {
      trackFunnelEvent(
        item.category === 'bebidas' ? 'beverageAdds' : 'portionAdds',
        delta
      );
    }
  };

  const handleRemovePortion = (itemId: string) => {
    const target = portions.find((p) => p.item.id === itemId);
    setPortions((prev) => prev.filter((p) => p.item.id !== itemId));
    if (target) {
      showOliveToast(`${target.item.name} removido do pedido.`);
    }
  };

  const handleClearActiveCart = (returnToMenu = false) => {
    setDishes([]);
    setPortions([]);
    setPortionsNotes('');
    setEditingDishUid(null);
    setDraftDish(null);
    setDraftRice(null);
    setDraftGarnish(null);
    setDraftAccompaniments([]);
    setDraftNotes('');
    setSelectedBirthdayPortionId('');
    setSelectedBirthdayBeverageId('');
    setCheckoutStep('talheres');
    setCheckoutForm((prev) => ({
      ...prev,
      isScheduledForMonday: false,
      couponCode: '',
      pixPaid: false,
      pixVerificationStatus: undefined,
      pixGatewayProvider: undefined,
      pixGatewayPaymentId: undefined,
      pixEndToEndId: undefined,
      pixVerifiedAmount: undefined,
      pixVerifiedAtMs: undefined,
      pixVerificationMessage: undefined,
      pixPayerName: undefined,
    }));
    showOliveToast('Pedido excluído.');
    if (returnToMenu) {
      navigateTo('menu_main');
    }
  };

  // Checkout handlers
  const handleUpdateCheckoutForm = (patch: Partial<CheckoutFormState>) => {
    setCheckoutForm((prev) => ({ ...prev, ...patch }));
  };

  const generateUniqueOrderNumber = (): string => {
    const existingSet = new Set(orders.map((o) => o.orderNumber));
    const now = new Date();
    const secPart = String(now.getMinutes()).padStart(2, '0') + String(now.getSeconds()).padStart(2, '0');
    for (let i = 0; i < 10; i++) {
      const rand = Math.floor(10 + Math.random() * 90);
      const candidate = `#FS-${secPart}${rand}`;
      if (!existingSet.has(candidate)) return candidate;
    }
    return `#FS-${Date.now().toString().slice(-6)}`;
  };

  const handleSubmitOrder = async () => {
    if (submittingOrder) return;
    const feeInfo = resolveDeliveryFeeInfo(
      checkoutForm,
      deliveryZones,
      deliveryLocations,
      itemsSubtotal,
      customerDeliveryBenefit,
      {
        config: storeSettings.sharedDeliveryConfig,
        activeBatch: activeSharedBatch,
      }
    );
    const deliveryFee = feeInfo.fee;
    const couponEval = evaluatePromoCoupon(
      checkoutForm.couponCode,
      storeSettings.promoCoupons,
      itemsSubtotal,
      checkoutForm.serviceType
    );
    const couponDiscount = couponEval.valid ? couponEval.discountAmount : 0;
    const customerOrderDiscount = feeInfo.customerOrderDiscount || 0;
    const discountAmount = Number((couponDiscount + customerOrderDiscount).toFixed(2));
    const total = Number(Math.max(0, itemsSubtotal - discountAmount + deliveryFee).toFixed(2));

    const selectedZoneRec = deliveryZones.find(
      (z) => z.active && z.id === checkoutForm.zoneId
    );
    const selectedLocRec = deliveryLocations.find(
      (l) => l.active && l.id === checkoutForm.locationId
    );
    const isDeliveryBlockedByArea =
      checkoutForm.serviceType === 'entregar' &&
      resolveEffectiveServiceMode(selectedLocRec, selectedZoneRec) === 'nao_atendida';
    const isPixCurrentlyAvailable =
      storeSettings.pixEnabled !== false && Boolean(String(storeSettings.pixKey || '').trim());

    const errors = getOrderValidationErrors(
      dishes,
      portions,
      checkoutForm,
      total,
      siteCms.customFields
    );
    if (isDeliveryBlockedByArea) {
      errors.push(
        'A área selecionada não possui entrega disponível no momento. Altere o endereço ou escolha Retirar na loja.'
      );
    }
    if (checkoutForm.paymentMethod === 'pix' && !isPixCurrentlyAvailable) {
      errors.push('Pagamento via PIX indisponível no momento. Escolha Dinheiro ou Cartão.');
    }
    if (errors.length > 0) {
      playUiSound('erro', effectiveSoundEnabled);
      showOliveToast(errors[0]);
      return;
    }

    setSubmittingOrder(true);
    try {
      const cashCalc =
        checkoutForm.paymentMethod === 'dinheiro' && checkoutForm.needsChange === true
          ? calculateCashChange(checkoutForm.changeFor, total)
          : null;

      const orderNumber = generateUniqueOrderNumber();
      const now = new Date();
      const formattedTime = now.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const beveragesList = portions.filter((p) => p.item.category === 'bebidas');
      const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const pixVerified = isCheckoutPixVerifiedForTotal(checkoutForm, total);
      const isPix = checkoutForm.paymentMethod === 'pix';

      const customFieldNotes = siteCms.customFields
        .filter((f) => f.active && checkoutForm.customFieldValues?.[f.id]?.trim())
        .map((f) => `${f.label}: ${checkoutForm.customFieldValues?.[f.id]?.trim()}`);

      // Process Shared Delivery Batch atomically when active
      let resolvedSharedBatchId: string | undefined;
      let resolvedSharedCompanyName: string | undefined;
      let resolvedSharedSector: string | undefined;
      let resolvedSharedRole: 'organizador' | 'participante' | undefined;

      if (
        checkoutForm.serviceType === 'entregar' &&
        checkoutForm.sharedDeliveryMode &&
        checkoutForm.sharedDeliveryMode !== 'none'
      ) {
        const sharedCfg = sanitizeSharedDeliveryConfig(
          storeSettings.sharedDeliveryConfig
        );
        const partner = checkoutForm.sharedDeliveryPartnerCompanyId
          ? sharedCfg.partnerCompanies.find(
              (p) => p.id === checkoutForm.sharedDeliveryPartnerCompanyId
            ) || null
          : null;

        const targetCode =
          checkoutForm.sharedDeliveryMode === 'create_room'
            ? generateOnDemandBatchCode()
            : checkoutForm.sharedDeliveryMode === 'partner_company' && partner
              ? buildPartnerDailyBatchCode(partner.id, getTodayDateKey())
              : normalizeSharedBatchCode(checkoutForm.sharedDeliveryBatchId || '');

        if (!targetCode) {
          playUiSound('erro', effectiveSoundEnabled);
          showOliveToast('Código do lote compartilhado inválido.');
          setSubmittingOrder(false);
          return;
        }

        const targetClosesAtMs =
          checkoutForm.sharedDeliveryMode === 'partner_company' && partner
            ? computePartnerCutoffMs(partner.cutoffHour)
            : activeSharedBatch?.closesAtMs ||
              Date.now() + sharedCfg.defaultWindowMinutes * 60_000;

        const targetCompanyLabel =
          (checkoutForm.sharedDeliveryCompanyName || '').trim() ||
          partner?.name ||
          activeSharedBatch?.companyLabel ||
          checkoutForm.street.trim() ||
          'Entrega Compartilhada';

        const baseZoneFeeForBatch =
          feeInfo.originalFeeBeforeFree ??
          selectedZoneRec?.fee ??
          storeSettings.defaultDeliveryFee ??
          0;

        try {
          const batchResult = await createOrJoinSharedDeliveryBatch({
            batchCode: targetCode,
            mode:
              checkoutForm.sharedDeliveryMode === 'partner_company'
                ? 'partner_company'
                : 'on_demand',
            partnerCompanyId: partner?.id,
            companyLabel: targetCompanyLabel,
            zoneId: checkoutForm.zoneId,
            locationId: checkoutForm.locationId,
            neighborhood: checkoutForm.neighborhood.trim() || partner?.neighborhood || 'Bairro',
            street: checkoutForm.street.trim() || partner?.street || 'Endereço',
            number: checkoutForm.number.trim() || partner?.number || '',
            reference: checkoutForm.reference.trim() || partner?.reference || '',
            organizerFirstName:
              checkoutForm.customerName.trim().split(/\s+/)[0] || 'Cliente',
            organizerUid:
              auth.currentUser?.emailVerified && auth.currentUser?.uid
                ? auth.currentUser.uid
                : 'guest',
            feeMode:
              activeSharedBatch?.feeMode ||
              partner?.feeMode ||
              sharedCfg.defaultFeeMode,
            baseZoneFee: baseZoneFeeForBatch,
            collaborativeFee:
              activeSharedBatch?.collaborativeFee ??
              (typeof partner?.collaborativeFee === 'number'
                ? partner.collaborativeFee
                : undefined) ??
              sharedCfg.defaultCollaborativeFee,
            freeGoalMinParticipants:
              activeSharedBatch?.freeGoalMinParticipants ??
              sharedCfg.defaultFreeGoalMinParticipants,
            maxDishes:
              activeSharedBatch?.maxDishes ??
              partner?.maxDishesPerBatch ??
              sharedCfg.defaultMaxDishesPerBatch,
            dishesToAdd: Math.max(1, dishes.length),
            closesAtMs: targetClosesAtMs,
            cutoffLabel: partner
              ? `Corte ${partner.cutoffHour} · Entrega ${partner.deliverySlotLabel}`
              : `Janela ${sharedCfg.defaultWindowMinutes} min`,
            dateKey: getTodayDateKey(),
          });
          resolvedSharedBatchId = batchResult.batch.id;
          resolvedSharedCompanyName = batchResult.batch.companyLabel;
          resolvedSharedSector = (checkoutForm.sharedDeliverySector || '').trim() || undefined;
          resolvedSharedRole = batchResult.role;
        } catch (batchErr) {
          playUiSound('erro', effectiveSoundEnabled);
          showOliveToast(
            batchErr instanceof Error
              ? batchErr.message
              : 'Não foi possível vincular à entrega compartilhada.'
          );
          setSubmittingOrder(false);
          return;
        }
      }

      const newOrder: CompletedOrder = {
        id: orderId,
        orderNumber,
        createdAt: formattedTime,
        createdAtMs: Date.now(),
        dateKey: getTodayDateKey(),
        status: 'em_aberto',
        workflowStatus: 'recebido',
        statusLabel: 'Pedido Salvo • Aguardando envio no WhatsApp',
        source: 'online',
        customerName: checkoutForm.customerName.trim(),
        customerPhone: checkoutForm.customerPhone.trim(),
        serviceType: checkoutForm.serviceType!,
        zoneId: checkoutForm.zoneId,
        locationId: checkoutForm.locationId,
        address: {
          street: checkoutForm.street.trim(),
          number: checkoutForm.number.trim(),
          complement: checkoutForm.complement.trim(),
          neighborhood: checkoutForm.neighborhood.trim(),
          deliveryNotes: [
            resolvedSharedSector ? `Setor: ${resolvedSharedSector}` : '',
            checkoutForm.reference.trim()
              ? `Ref: ${checkoutForm.reference.trim()}`
              : '',
            checkoutForm.deliveryNotes.trim(),
            ...customFieldNotes,
          ]
            .filter(Boolean)
            .join(' | '),
        },
        ...(resolvedSharedBatchId
          ? {
              sharedDeliveryBatchId: resolvedSharedBatchId,
              sharedDeliveryCompanyName: resolvedSharedCompanyName,
              ...(resolvedSharedSector
                ? { sharedDeliverySector: resolvedSharedSector }
                : {}),
              sharedDeliveryRole: resolvedSharedRole,
            }
          : {}),
        dishes: [...dishes],
        portions: [...portions],
        beverages: beveragesList,
        portionsNotes: portionsNotes.trim(),
        cutlery: checkoutForm.cutlery!,
        paymentMethod: checkoutForm.paymentMethod!,
        pixPaid: pixVerified,
        paymentConfirmed: pixVerified,
        ...(isPix
          ? {
              pixVerificationStatus: pixVerified
                ? checkoutForm.pixVerificationStatus || 'confirmado_comprovante'
                : 'aguardando_confirmacao',
              pixGatewayProvider: checkoutForm.pixGatewayProvider,
              pixGatewayPaymentId: checkoutForm.pixGatewayPaymentId,
              pixEndToEndId: checkoutForm.pixEndToEndId,
              pixVerifiedAmount: checkoutForm.pixVerifiedAmount,
              pixVerifiedAtMs: pixVerified ? checkoutForm.pixVerifiedAtMs || Date.now() : undefined,
              pixVerificationMessage: checkoutForm.pixVerificationMessage,
              pixPayerName: checkoutForm.pixPayerName,
            }
          : {}),
        needsChange: checkoutForm.needsChange,
        changeFor: checkoutForm.changeFor.trim(),
        changeAmount:
          cashCalc && cashCalc.valid ? cashCalc.changeAmount : null,
        cardSubType: checkoutForm.cardSubType,
        itemsTotal: itemsSubtotal,
        deliveryFee,
        deliveryFeeRule: feeInfo.rule,
        deliveryFeeSnapshotLabel: feeInfo.snapshotLabel,
        deliveryFeeLocked: true,
        ...(discountAmount > 0
          ? {
              ...(couponEval.valid && couponEval.coupon
                ? { couponCode: couponEval.coupon.code }
                : {}),
              discountAmount,
            }
          : {}),
        total,
        whatsappSent: false,
        confirmedByTeam: false,
        ...(activeBirthdayGift
          ? {
              birthdayBenefitApplied: true,
              birthdayGiftPortionName: activeBirthdayGift.portionName,
              birthdayGiftBeverageName: activeBirthdayGift.beverageName,
            }
          : {}),
        ...(customerPreferencesNote ? { customerPreferencesNote } : {}),
        ...(!getStoreOperatingStatus(now).isOpen && checkoutForm.isScheduledForMonday !== false
          ? {
              schedule: buildOffHoursScheduleMetadata(
                checkoutForm.sundaySlotId || MONDAY_OPENING_SLOTS[0].id,
                now
              ),
            }
          : {}),
        ...(isStorefrontOperator &&
        Boolean(customerUser?.emailVerified) &&
        checkoutForm.isTestOrder === true
          ? { isTestOrder: true }
          : {}),
      };

      let cloudResult: { synced: boolean; orderId: string } = {
        synced: false,
        orderId,
      };
      try {
        cloudResult = await submitOrderToCloud(newOrder, auth.currentUser);
      } catch (cloudErr) {
        console.error('Falha ao salvar pedido na nuvem; mantendo fluxo local para envio no WhatsApp:', cloudErr);
        cloudResult = { synced: false, orderId };
      }
      if (!cloudResult.synced) {
        newOrder.statusLabel =
          'Pedido salvo neste aparelho • Clique abaixo para enviar no WhatsApp da loja';
        await refreshPendingSyncCount();
      }

      if (isPix && !pixVerified && total > 0) {
        void registerPendingPixOrderForWebhook({
          orderId: cloudResult.orderId || newOrder.id,
          orderNumber: newOrder.orderNumber,
          expectedAmount: total,
          customerPhone: newOrder.customerPhone,
          pixKey: storeSettings.pixKey,
          pixHolder: storeSettings.pixHolder,
          pixBank: storeSettings.pixBank,
        });
      }

      if (activeBirthdayGift && (customerUser?.uid || biometricCustomerSession?.uid)) {
        if (customerUser?.uid) {
          await claimCustomerBirthdayGift(customerUser.uid, currentYear);
        } else if (biometricCustomerSession && customerProfile) {
          void saveServerCustomerProfile(
            { ...customerProfile, birthdayGiftClaimedYear: currentYear },
            null
          );
        }
        setCustomerProfile((prev) =>
          prev ? { ...prev, birthdayGiftClaimedYear: currentYear } : prev
        );
      }

      setOrders((prev) => [newOrder, ...prev]);
      setLastConfirmedOrder(newOrder);
      if (!newOrder.isTestOrder) {
        trackFunnelEvent('orderCompletions');
      }
      checkoutStartTrackedRef.current = false;
      setRecentOrderSuccess({
        orderNumber: newOrder.orderNumber,
        customerName: newOrder.customerName,
        createdAtMs: Date.now(),
      });
      playUiSound('sucesso', effectiveSoundEnabled);

      // Clear active cart & checkout form after confirmed save
      setDishes([]);
      setPortions([]);
      setPortionsNotes('');
      setEditingDishUid(null);
      setSelectedBirthdayPortionId('');
      setSelectedBirthdayBeverageId('');
      setCheckoutForm(INITIAL_CHECKOUT_FORM);
      setCheckoutStep('talheres');

      if (developerRuntimeConfig.enableConfetti && !economy.shouldReduceMotionEffects) {
        void import('canvas-confetti')
          .then(({ default: confetti }) => {
            confetti({
              particleCount: 60,
              spread: 60,
              origin: { y: 0.65 },
              colors: ['#fbbf24', '#f59e0b', '#10b981', '#ffffff'],
            });
          })
          .catch(() => {
            // Safe no-op if canvas unavailable
          });
      }

      navigateTo('pedido_confirmado');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleConfirmWhatsappSent = async (orderNumber: string) => {
    const sentAtMs = Date.now();
    const target = orders.find((o) => o.orderNumber === orderNumber);

    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? {
              ...o,
              whatsappSent: true,
              whatsappSentAtMs: sentAtMs,
              statusLabel: o.confirmedByTeam
                ? o.statusLabel
                : 'Pedido Enviado via WhatsApp • Aguardando confirmação da equipe',
            }
          : o
      )
    );

    setLastConfirmedOrder((prev) =>
      prev && prev.orderNumber === orderNumber
        ? {
            ...prev,
            whatsappSent: true,
            whatsappSentAtMs: sentAtMs,
            statusLabel: prev.confirmedByTeam
              ? prev.statusLabel
              : 'Pedido Enviado via WhatsApp • Aguardando confirmação da equipe',
          }
        : prev
    );

    if (target?.id && auth.currentUser?.emailVerified) {
      try {
        await updateOrderWorkflow(
          target.id,
          {
            whatsappSent: true,
            whatsappSentAtMs: sentAtMs,
          },
          { silentOnError: true }
        );
      } catch {
        // Guest or local-only orders preserve dispatch state in localStorage
      }
    }
  };

  const handleRemoveUnconfirmedOrder = async (orderNumber: string) => {
    const target = orders.find((o) => o.orderNumber === orderNumber);
    if (target?.confirmedByTeam) return;

    setOrders((prev) => prev.filter((o) => o.orderNumber !== orderNumber));
    setLastConfirmedOrder((prev) =>
      prev && prev.orderNumber === orderNumber ? null : prev
    );

    if (target?.id && auth.currentUser?.emailVerified) {
      try {
        await updateOrderWorkflow(
          target.id,
          { status: 'cancelado' },
          { silentOnError: true }
        );
      } catch {
        // Local-only or guest orders are already removed from device history
      }
    }
  };

  const handleSaveOrderToFavorites = (order: CompletedOrder) => {
    const safeDishes = Array.isArray(order.dishes)
      ? order.dishes.filter((d) => Boolean(d?.dish?.id && d?.dish?.name))
      : [];
    const safePortions = Array.isArray(order.portions)
      ? order.portions.filter((p) => Boolean(p?.item?.id && p?.item?.name && Number(p.quantity) > 0))
      : [];
    const firstDish = safeDishes[0]?.dish?.name;
    const firstPortion = safePortions[0]?.item?.name;
    const label =
      firstDish && safeDishes.length > 1
        ? `${firstDish} + ${safeDishes.length - 1} prato(s)`
        : firstDish || firstPortion || `Pedido ${order.orderNumber}`;

    setSavedFavoriteOrders((prev) => {
      if (prev.some((f) => f.id === order.orderNumber)) return prev;
      const entry: SavedFavoriteOrder = {
        id: order.orderNumber,
        label,
        savedAtMs: Date.now(),
        dishes: safeDishes.map((d) => ({ ...d })),
        portions: safePortions.map((p) => ({ ...p })),
        portionsNotes: order.portionsNotes || '',
        total: order.itemsTotal || order.total,
      };
      return [entry, ...prev].slice(0, 20);
    });
    showOliveToast('Pedido salvo nos seus Favoritos!');
  };

  const handleRemoveFavoriteOrder = (favId: string) => {
    setSavedFavoriteOrders((prev) => prev.filter((f) => f.id !== favId));
  };

  const handleRepeatFavoriteOrder = (fav: SavedFavoriteOrder) => {
    setShowFavoritesModal(false);
    loadOrderSelectionIntoCart(
      fav.dishes || [],
      fav.portions || [],
      fav.portionsNotes || '',
      'Pedido favorito carregado! Confira seus itens.'
    );
  };

  const latestRepeatableOrder = useMemo(() => {
    for (const o of orders) {
      if (!o || o.workflowStatus === 'cancelado') continue;
      const safeDishes = Array.isArray(o.dishes)
        ? o.dishes.filter((d) => Boolean(d?.dish?.id && d?.dish?.name))
        : [];
      const safePortions = Array.isArray(o.portions)
        ? o.portions.filter((p) => Boolean(p?.item?.id && p?.item?.name && Number(p.quantity) > 0))
        : [];
      if (safeDishes.length === 0 && safePortions.length === 0) continue;

      const parts: string[] = [];
      if (safeDishes.length > 0) {
        parts.push(safeDishes.map((d) => d.dish.name).join(', '));
      }
      const portionsCount = safePortions.reduce(
        (sum, p) => sum + Number(p.quantity || 0),
        0
      );
      if (portionsCount > 0) {
        parts.push(
          `${portionsCount} ${portionsCount === 1 ? 'extra/bebida' : 'extras/bebidas'}`
        );
      }
      return {
        orderNumber: o.orderNumber,
        itemsSummary: parts.join(' + '),
        total: o.itemsTotal || o.total,
        dishes: safeDishes,
        portions: safePortions,
        portionsNotes: o.portionsNotes || '',
      };
    }

    const latestFav = savedFavoriteOrders[0];
    if (latestFav) {
      const safeFavDishes = Array.isArray(latestFav.dishes)
        ? latestFav.dishes.filter((d) => Boolean(d?.dish?.id && d?.dish?.name))
        : [];
      const safeFavPortions = Array.isArray(latestFav.portions)
        ? latestFav.portions.filter((p) => Boolean(p?.item?.id && p?.item?.name && Number(p.quantity) > 0))
        : [];
      if (safeFavDishes.length > 0 || safeFavPortions.length > 0) {
        const parts: string[] = [];
        if (safeFavDishes.length > 0) {
          parts.push(safeFavDishes.map((d) => d.dish.name).join(', '));
        }
        const portionsCount = safeFavPortions.reduce(
          (sum, p) => sum + Number(p.quantity || 0),
          0
        );
        if (portionsCount > 0) {
          parts.push(
            `${portionsCount} ${portionsCount === 1 ? 'extra/bebida' : 'extras/bebidas'}`
          );
        }
        return {
          orderNumber: 'FAV',
          itemsSummary: parts.join(' + '),
          total: latestFav.total,
          dishes: safeFavDishes,
          portions: safeFavPortions,
          portionsNotes: latestFav.portionsNotes || '',
        };
      }
    }

    return null;
  }, [orders, savedFavoriteOrders]);

  const loadOrderSelectionIntoCart = (
    targetDishes: AssembledDish[],
    targetPortions: SelectedPortion[],
    targetNotes: string,
    successToast: string
  ) => {
    const dishCounts = new Map<string, number>();
    const clonedDishes: AssembledDish[] = [];
    let skippedUnavailable = false;

    (Array.isArray(targetDishes) ? targetDishes : []).forEach((d, idx) => {
      if (!d?.dish?.id || !d?.dish?.name) return;
      const liveDish = dishesCatalog.find((c) => c.id === d.dish.id);
      const resolvedDish = liveDish || d.dish;
      if (liveDish && liveDish.active === false) {
        skippedUnavailable = true;
        return;
      }
      const effectiveDishStock = resolveEffectiveItemStock(resolvedDish, activeShift);
      const usedCount = dishCounts.get(resolvedDish.id) || 0;
      if (typeof effectiveDishStock === 'number' && usedCount >= effectiveDishStock) {
        skippedUnavailable = true;
        return;
      }
      dishCounts.set(resolvedDish.id, usedCount + 1);
      clonedDishes.push({
        ...d,
        dish: resolvedDish,
        uid: `dish-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      });
    });

    const clonedPortions: SelectedPortion[] = [];
    (Array.isArray(targetPortions) ? targetPortions : []).forEach((p) => {
      if (!p?.item?.id || !p?.item?.name) return;
      const liveItem = portionsCatalog.find((c) => c.id === p.item.id);
      const resolvedItem = liveItem || p.item;
      if (liveItem && liveItem.active === false) {
        skippedUnavailable = true;
        return;
      }
      const effectiveItemStock = resolveEffectiveItemStock(resolvedItem, activeShift);
      const maxStock = typeof effectiveItemStock === 'number' ? effectiveItemStock : Infinity;
      const safeQty = Math.min(Number(p.quantity || 0), maxStock);
      if (safeQty <= 0) {
        skippedUnavailable = true;
        return;
      }
      if (safeQty < p.quantity) skippedUnavailable = true;
      clonedPortions.push({ item: resolvedItem, quantity: safeQty });
    });

    if (clonedDishes.length === 0 && clonedPortions.length === 0) {
      playUiSound('erro', effectiveSoundEnabled);
      showOliveToast('Os itens deste pedido estão indisponíveis no momento.');
      return;
    }

    setDishes(clonedDishes);
    setPortions(clonedPortions);
    setPortionsNotes(targetNotes || '');
    playUiSound('sucesso', effectiveSoundEnabled);
    navigateTo('pos_selecao');
    showOliveToast(
      skippedUnavailable
        ? `${successToast} Alguns itens sem estoque foram ajustados.`
        : successToast
    );
  };

  const handleRepeatLastOrder = () => {
    if (!latestRepeatableOrder) return;
    loadOrderSelectionIntoCart(
      latestRepeatableOrder.dishes,
      latestRepeatableOrder.portions,
      latestRepeatableOrder.portionsNotes || '',
      'Último pedido carregado! Confira seus itens.'
    );
  };

  const handleRepeatOrderFromHistory = (order: CompletedOrder) => {
    loadOrderSelectionIntoCart(
      order.dishes || [],
      order.portions || [],
      order.portionsNotes || '',
      `Pedido ${order.orderNumber} carregado no carrinho!`
    );
  };

  const ordersRef = useRef<CompletedOrder[]>(orders);
  ordersRef.current = orders;
  const registeredCustomerPendingPixRef = useRef<Set<string>>(new Set());

  const handleOrderPixVerified = useCallback(
    async (orderNumber: string, result: PixVerificationResult) => {
      if (!result.verified) return;
      const verifiedAtMs = result.verifiedAtMs || Date.now();
      const target = ordersRef.current.find((o) => o.orderNumber === orderNumber);

      const applyPatch = (o: CompletedOrder): CompletedOrder => ({
        ...o,
        pixPaid: true,
        paymentConfirmed: true,
        pixVerificationStatus: result.verificationStatus,
        pixGatewayProvider: result.provider || o.pixGatewayProvider,
        pixGatewayPaymentId: result.paymentId || o.pixGatewayPaymentId,
        pixEndToEndId: result.e2eid || o.pixEndToEndId,
        pixVerifiedAmount: result.paidAmount ?? o.pixVerifiedAmount,
        pixVerifiedAtMs: verifiedAtMs,
        pixVerificationMessage: result.message,
        pixPayerName: result.payerName || o.pixPayerName,
      });

      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? applyPatch(o) : o))
      );

      setLastConfirmedOrder((prev) =>
        prev && prev.orderNumber === orderNumber ? applyPatch(prev) : prev
      );

      if (target?.id && auth.currentUser?.emailVerified) {
        try {
          await updateOrderWorkflow(
            target.id,
            {
              pixPaid: true,
              paymentConfirmed: true,
              pixVerificationStatus: result.verificationStatus,
              ...(result.provider ? { pixGatewayProvider: result.provider } : {}),
              ...(result.paymentId ? { pixGatewayPaymentId: result.paymentId } : {}),
              ...(result.e2eid ? { pixEndToEndId: result.e2eid } : {}),
              ...(typeof result.paidAmount === 'number'
                ? { pixVerifiedAmount: result.paidAmount }
                : {}),
              pixVerifiedAtMs: verifiedAtMs,
              pixVerificationMessage: result.message,
              ...(result.payerName ? { pixPayerName: result.payerName } : {}),
            },
            { silentOnError: true }
          );
        } catch {
          // Guest or local-only orders retain verified status locally
        }
      }
    },
    []
  );

  // Register customer's active unpaid PIX orders & auto-confirm when webhook OCR matches
  useEffect(() => {
    if (!isOnline) return;

    const openPixOrders = orders.filter(
      (o) =>
        o.paymentMethod === 'pix' &&
        o.workflowStatus !== 'cancelado' &&
        (!o.pixPaid || !o.paymentConfirmed) &&
        o.total > 0
    );

    openPixOrders.forEach((o) => {
      const regKey = `${o.orderNumber}:${o.total.toFixed(2)}`;
      if (!registeredCustomerPendingPixRef.current.has(regKey)) {
        registeredCustomerPendingPixRef.current.add(regKey);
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
    const syncWebhookPixPayments = async () => {
      const updates = await fetchWebhookPixUpdates();
      if (cancelled || updates.length === 0) return;

      const byCode = new Map(updates.map((u) => [u.normalizedCode, u]));
      for (const order of openPixOrders) {
        if (cancelled) return;
        const normalized = order.orderNumber.replace(/^#/, '').trim().toUpperCase();
        const match = byCode.get(normalized);
        if (!match) continue;

        await handleOrderPixVerified(order.orderNumber, {
          verified: true,
          verificationStatus: 'confirmado_comprovante',
          e2eid: match.pixEndToEndId,
          paidAmount: match.pixVerifiedAmount,
          verifiedAtMs: match.pixVerifiedAtMs,
          message: match.pixVerificationMessage,
          payerName: match.pixPayerName,
        });
      }
    };

    const runIfVisible = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void syncWebhookPixPayments();
    };
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void syncWebhookPixPayments();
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
    orders,
    isOnline,
    storeSettings.pixKey,
    storeSettings.pixHolder,
    storeSettings.pixBank,
    handleOrderPixVerified,
  ]);

  // Top Bar & Floating Dock Handlers
  const handleTopCardapio = () => {
    setShowLocaisModal(false);
    setShowShareModal(false);
    navigateTo('menu_main');
  };

  const handleTopVerPedido = () => {
    setShowLocaisModal(false);
    setShowShareModal(false);
    if (activeItemsCount > 0) {
      navigateTo('pos_selecao');
      return;
    }
    if (screen !== 'meus_pedidos') {
      setPreviousScreenBeforeOrders(screen);
    }
    navigateTo('meus_pedidos');
  };

  // Strict separation: Customer storefront NEVER auto-elevates a customer Google login
  // into Admin/Dev controls. Operator tools appear ONLY when a real Admin or Dev session is unlocked.
  const isDeveloperBypassActive = Boolean(developerSession.unlocked);

  const isAuthorizedAdminOperator = Boolean(
    adminUnlocked ||
      (serverStaffSession &&
        serverStaffSession.active !== false &&
        serverStaffSession.role === 'admin')
  );

  const isStorefrontOperator = isDeveloperBypassActive || isAuthorizedAdminOperator;
  const showOperatorChromeOnStorefront =
    isStorefrontOperator && !hideStorefrontOperatorBar;

  // Keep daily funnel metrics strictly customer-only and zero-impact on UI thread
  useEffect(() => {
    const suppressMetrics =
      isStorefrontOperator ||
      screen === 'gestao' ||
      screen === 'desenvolvedor' ||
      screen === 'verificar_credencial';
    setFunnelMetricsSuppressed(suppressMetrics);
    if (!suppressMetrics && !sessionRestoring) {
      trackFunnelEvent('menuViews');
    }
  }, [isStorefrontOperator, screen, sessionRestoring]);

  useEffect(() => {
    if (screen === 'finalize_pedido' && !checkoutStartTrackedRef.current) {
      checkoutStartTrackedRef.current = true;
      trackFunnelEvent('checkoutStarts');
    }
  }, [screen]);

  useEffect(() => {
    if (showFavoritesModal && !prevShowFavoritesRef.current) {
      trackFunnelEvent('favoritesOpens');
    }
    prevShowFavoritesRef.current = showFavoritesModal;
  }, [showFavoritesModal]);

  // Redirect unauthorized visitors away from restricted /dev route cleanly via effect
  useEffect(() => {
    if (
      screen === 'desenvolvedor' &&
      !developerSession.unlocked &&
      !sessionRestoring &&
      !customerAuthLoading
    ) {
      saveActivePortal('menu_main');
      setScreen('menu_main');
    }
  }, [screen, developerSession.unlocked, sessionRestoring, customerAuthLoading]);

  const storefrontCaptureShieldEnabled =
    screen !== 'desenvolvedor' &&
    screen !== 'gestao' &&
    screen !== 'verificar_credencial' &&
    developerRuntimeConfig.blockScreenCapture === true &&
    !isStorefrontOperator;

  const { privacyCurtainActive, captureNotice, dismissNotice } =
    useScreenCaptureGuard({
      enabled: storefrontCaptureShieldEnabled,
    });

  // Public zero-PII QR Code Credential Verification View
  if (screen === 'verificar_credencial') {
    return (
      <Suspense fallback={<PortalLoadingFallback />}>
        <CredentialVerifyScreen
          storeSettings={storeSettings}
          onGoToStore={() => navigateTo('menu_main')}
        />
      </Suspense>
    );
  }

  // Full-width Developer Portal view (J9 Soluções — strictly restricted to unlocked Dev session)
  if (screen === 'desenvolvedor') {
    if (!developerSession.unlocked) {
      return <PortalLoadingFallback />;
    }
    return (
      <>
        <Suspense fallback={<PortalLoadingFallback />}>
          <DeveloperPortal
            session={developerSession}
            currentUser={customerUser}
            storeSettings={storeSettings}
            runtimeConfig={developerRuntimeConfig}
            menuItems={menuItems}
            pratoDiaSchedules={pratoDiaSchedules}
            isOnline={isOnline}
            pendingSyncCount={pendingSyncCount}
            onUpdateSession={setDeveloperSession}
            onTriggerSync={handleTriggerSync}
            onOpenManagement={() => {
              setAdminUnlocked(true);
              navigateTo('gestao');
            }}
            onOpenHome={() => navigateTo('presentation')}
            onOpenStudioShowcase={() => setShowJ9ShowcaseModal(true)}
            onBackToStore={() => navigateTo('menu_main')}
            onEnterStorefrontEdit={() => {
              setStorefrontEditRole('dev');
              setStorefrontEditTarget(null);
              navigateTo('menu_main');
            }}
            onLogoutDeveloper={() => {
              void fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'include',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Requested-With': 'FarofaAuth',
                },
                body: JSON.stringify({ scope: 'developer' }),
              }).catch(() => {});
              setDeveloperSession({
                unlocked: false,
                method: 'passcode',
                email: null,
                token: null,
                expiresAtMs: 0,
              });
              setStorefrontEditRole(null);
              setStorefrontEditTarget(null);
              setHideStorefrontOperatorBar(false);
              navigateTo('menu_main');
            }}
          />
        </Suspense>
        {showJ9ShowcaseModal && (
          <Suspense fallback={null}>
            <J9TekStudioShowcaseModal
              isOpen={showJ9ShowcaseModal}
              sourceAppName={storeSettings.storeName}
              onClose={handleCloseJ9Showcase}
            />
          </Suspense>
        )}
        <FloatingAudioPlayer />
      </>
    );
  }

  // Full-width Management Portal view (strictly gated inside ManagementPortal by Staff/Admin auth)
  if (screen === 'gestao') {
    return (
      <>
        <Suspense fallback={<PortalLoadingFallback />}>
          <ManagementPortal
            storeSettings={storeSettings}
            runtimeConfig={developerRuntimeConfig}
            menuItems={menuItems}
            pratoDiaSchedules={pratoDiaSchedules}
            siteCms={siteCms}
            dishesCatalog={dishesCatalog}
            portionsCatalog={portionsCatalog}
            deliveryZones={deliveryZones}
            deliveryLocations={deliveryLocations}
            isOnline={isOnline}
            pendingSyncCount={pendingSyncCount}
            adminUnlocked={adminUnlocked}
            staffLoginHint={staffLoginHint}
            serverStaffSession={serverStaffSession}
            onServerStaffSessionChange={setServerStaffSession}
            onTriggerSync={handleTriggerSync}
            onOpenHome={() => navigateTo('presentation')}
            onBackToStore={() => navigateTo('menu_main')}
            onEnterStorefrontEdit={() => {
              setStorefrontEditRole(developerSession.unlocked ? 'dev' : 'admin');
              setStorefrontEditTarget(null);
              navigateTo('menu_main');
            }}
            onLogoutAdmin={() => {
              void fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'include',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Requested-With': 'FarofaAuth',
                },
                body: JSON.stringify({ scope: 'admin' }),
              }).catch(() => {});
              setAdminUnlocked(false);
              setStaffLoginHint(null);
              setServerStaffSession(null);
              setStorefrontEditRole(null);
              setStorefrontEditTarget(null);
              setHideStorefrontOperatorBar(false);
              navigateTo('menu_main');
            }}
          />
        </Suspense>
        <FloatingAudioPlayer />
      </>
    );
  }

  // Render active storefront screen (with maintenance mode guard if active)
  const renderScreen = () => {
    if (developerRuntimeConfig.maintenanceMode && !isStorefrontOperator) {
      return (
        <div className="flex-1 flex items-center justify-center py-8 px-2">
          <div className="w-full bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-[26px] p-6 text-center space-y-3 shadow-[0_12px_32px_rgba(45,28,21,0.08)]">
            <div className="w-14 h-14 rounded-full bg-[#FDF7ED] border border-[#F0B41E]/40 text-[#2D1C15] flex items-center justify-center mx-auto font-brand-sans font-black text-xl">
              ✦
            </div>
            <h2 className="font-brand-sans font-extrabold text-lg text-[#2D1C15]">
              {developerRuntimeConfig.maintenanceTitle || 'Atualização rápida no cardápio'}
            </h2>
            <p className="font-brand-sans text-sm text-[#4F362B] leading-relaxed">
              {developerRuntimeConfig.maintenanceMessage}
            </p>
            <p className="text-xs font-semibold text-[#6B4D3E]">
              Atendimento direto: {storeSettings.whatsapp}
            </p>
          </div>
        </div>
      );
    }

    switch (screen) {
      case 'presentation':
        return (
          <PresentationScreen
            storeSettings={storeSettings}
            cmsSections={{ ...siteCms.sections, showMarquees: effectiveShowMarquees }}
            menuItems={menuItems}
            dishesCatalog={dishesCatalog}
            minDishPrice={minDishPrice}
            onQuickSelectDish={handleOrderFavoriteDish}
            recentOrderSuccess={recentOrderSuccess}
            onDismissOrderSuccess={() => setRecentOrderSuccess(null)}
            onViewMyOrders={() => navigateTo('meus_pedidos')}
            isNextStepBlinking={isNextStepBlinking}
            onStartOrder={() => navigateTo('menu_main')}
            lastOrderSummary={
              latestRepeatableOrder
                ? {
                    orderNumber: latestRepeatableOrder.orderNumber,
                    itemsSummary: latestRepeatableOrder.itemsSummary,
                    total: latestRepeatableOrder.total,
                  }
                : null
            }
            onRepeatLastOrder={handleRepeatLastOrder}
          />
        );

      case 'menu_main':
        return (
          <MenuMainScreen
            storeSettings={storeSettings}
            cmsSections={siteCms.sections}
            menuItems={menuItems}
            dishesCatalog={dishesCatalog}
            portionsCatalog={portionsCatalog}
            deliveryZones={deliveryZones}
            deliveryLocations={deliveryLocations}
            onOpenLocais={openLocaisModal}
            onQuickSelectDish={handleOrderFavoriteDish}
            onQuickAddPortion={handleAddFavoritePortion}
            recentOrderSuccess={recentOrderSuccess}
            onDismissOrderSuccess={() => setRecentOrderSuccess(null)}
            onViewMyOrders={() => navigateTo('meus_pedidos')}
            isNextStepBlinking={isNextStepBlinking}
            minDishPrice={minDishPrice}
            minPortionPrice={minPortionPrice}
            minBeveragePrice={minBeveragePrice}
            activeItemsCount={activeItemsCount}
            activeItemsSubtotal={itemsSubtotal}
            onSelectAlmoco={startNewLunchWizard}
            onSelectPorcoes={() => navigateTo('porcoes')}
            onSelectBebidas={() => navigateTo('bebidas')}
            onGoToCartSummary={() => navigateTo('pos_selecao')}
            onGoToFinalize={() => navigateTo('finalize_pedido')}
            onBackToPresentation={() => navigateTo('presentation')}
            isScheduledForMonday={checkoutForm.isScheduledForMonday !== false}
            selectedSundaySlotId={checkoutForm.sundaySlotId || MONDAY_OPENING_SLOTS[0].id}
            onToggleSundaySchedule={(enabled) =>
              setCheckoutForm((prev) => ({ ...prev, isScheduledForMonday: enabled }))
            }
            onSelectSundaySlot={(slotId) =>
              setCheckoutForm((prev) => ({
                ...prev,
                sundaySlotId: slotId,
                isScheduledForMonday: true,
              }))
            }
            lastOrderSummary={
              latestRepeatableOrder
                ? {
                    orderNumber: latestRepeatableOrder.orderNumber,
                    itemsSummary: latestRepeatableOrder.itemsSummary,
                    total: latestRepeatableOrder.total,
                  }
                : null
            }
            onRepeatLastOrder={handleRepeatLastOrder}
            communityWinner={communityWinner}
            favoriteItemIds={effectiveFavoriteItemIds}
            onToggleFavoriteItem={handleToggleFavoriteItem}
            onOpenFavorites={() => setShowFavoritesModal(true)}
            sharedDeliveryEnabled={sharedDeliveryConfig.enabled}
            sharedDeliverySummary={sharedDeliveryMenuSummary}
            isSharedDeliveryActive={isSharedDeliveryActive}
            onOpenSharedDeliveryHub={handleOpenSharedDeliveryHub}
          />
        );

      case 'almoco_pratos':
        return (
          <ScreenErrorBoundary
            sectionName="a montagem do almoço"
            onGoBack={() => navigateTo('menu_main')}
          >
            <AlmocoPratosScreen
              dishOptions={dishesCatalog}
              selectedDish={draftDish}
              subtotal={itemsSubtotal + (editingDishUid ? 0 : draftDish?.price ?? 0)}
              isEditing={Boolean(editingDishUid)}
              cmsSections={siteCms.sections}
              pratoDiaSchedules={pratoDiaSchedules}
              topDishIds={topOrderedDishIds}
              favoriteItemIds={effectiveFavoriteItemIds}
              onToggleFavoriteItem={handleToggleFavoriteItem}
              isNextStepBlinking={isNextStepBlinking}
              onSelectDish={handleSelectDish}
              onBack={() => {
                if (editingDishUid) {
                  setEditingDishUid(null);
                  setDraftDish(null);
                  setDraftRice(null);
                  setDraftGarnish(null);
                  setDraftAccompaniments([]);
                  setDraftNotes('');
                  navigateTo('pos_selecao');
                } else {
                  navigateTo('menu_main');
                }
              }}
            />
          </ScreenErrorBoundary>
        );

      case 'almoco_arroz':
        if (!draftDish) {
          return (
            <ScreenErrorBoundary
              sectionName="a montagem do almoço"
              onGoBack={() => navigateTo('menu_main')}
            >
              <AlmocoPratosScreen
                dishOptions={dishesCatalog}
                selectedDish={null}
                subtotal={itemsSubtotal}
                isEditing={Boolean(editingDishUid)}
                topDishIds={topOrderedDishIds}
                favoriteItemIds={effectiveFavoriteItemIds}
                onToggleFavoriteItem={handleToggleFavoriteItem}
                cmsSections={siteCms.sections}
                pratoDiaSchedules={pratoDiaSchedules}
                isNextStepBlinking={isNextStepBlinking}
                onSelectDish={handleSelectDish}
                onBack={() => {
                  setEditingDishUid(null);
                  navigateTo('menu_main');
                }}
              />
            </ScreenErrorBoundary>
          );
        }
        return (
          <ScreenErrorBoundary
            sectionName="a montagem do almoço"
            onGoBack={() => navigateTo('menu_main')}
          >
            <AlmocoArrozScreen
              dish={draftDish}
              selectedRice={draftRice}
              riceOptions={siteCms.riceOptions}
              cmsSections={siteCms.sections}
              subtotal={itemsSubtotal + (editingDishUid ? 0 : draftDish.price)}
              onSelectRice={handleSelectRice}
              onBack={() => navigateTo('almoco_pratos')}
            />
          </ScreenErrorBoundary>
        );

      case 'almoco_guarnicao':
        if (!draftDish || !draftRice) {
          return (
            <ScreenErrorBoundary
              sectionName="a montagem do almoço"
              onGoBack={() => navigateTo('menu_main')}
            >
              <AlmocoPratosScreen
                dishOptions={dishesCatalog}
                selectedDish={draftDish}
                subtotal={itemsSubtotal}
                isEditing={Boolean(editingDishUid)}
                cmsSections={siteCms.sections}
                pratoDiaSchedules={pratoDiaSchedules}
                favoriteItemIds={effectiveFavoriteItemIds}
                onToggleFavoriteItem={handleToggleFavoriteItem}
                isNextStepBlinking={isNextStepBlinking}
                onSelectDish={handleSelectDish}
                onBack={() => {
                  setEditingDishUid(null);
                  navigateTo('menu_main');
                }}
              />
            </ScreenErrorBoundary>
          );
        }
        return (
          <ScreenErrorBoundary
            sectionName="a montagem do almoço"
            onGoBack={() => navigateTo('menu_main')}
          >
            <AlmocoGuarnicaoScreen
              dish={draftDish}
              rice={draftRice}
              selectedGarnish={draftGarnish}
              garnishOptions={siteCms.garnishOptions}
              cmsSections={siteCms.sections}
              subtotal={itemsSubtotal + (editingDishUid ? 0 : draftDish.price)}
              onSelectGarnish={handleSelectGarnish}
              onBack={() => navigateTo('almoco_arroz')}
            />
          </ScreenErrorBoundary>
        );

      case 'almoco_acompanhamentos':
        if (!draftDish || !draftRice || !draftGarnish) {
          return (
            <ScreenErrorBoundary
              sectionName="a montagem do almoço"
              onGoBack={() => navigateTo('menu_main')}
            >
              <AlmocoPratosScreen
                dishOptions={dishesCatalog}
                selectedDish={draftDish}
                subtotal={itemsSubtotal}
                isEditing={Boolean(editingDishUid)}
                cmsSections={siteCms.sections}
                pratoDiaSchedules={pratoDiaSchedules}
                favoriteItemIds={effectiveFavoriteItemIds}
                onToggleFavoriteItem={handleToggleFavoriteItem}
                isNextStepBlinking={isNextStepBlinking}
                onSelectDish={handleSelectDish}
                onBack={() => {
                  setEditingDishUid(null);
                  navigateTo('menu_main');
                }}
              />
            </ScreenErrorBoundary>
          );
        }
        return (
          <ScreenErrorBoundary
            sectionName="a montagem do almoço"
            onGoBack={() => navigateTo('menu_main')}
          >
            <AlmocoAcompanhamentosScreen
              dish={draftDish}
              rice={draftRice}
              garnish={draftGarnish}
              selectedAccompaniments={draftAccompaniments}
              accompanimentOptions={siteCms.accompanimentOptions}
              cmsSections={siteCms.sections}
              isNextStepBlinking={isNextStepBlinking}
              notes={draftNotes}
              subtotal={itemsSubtotal + (editingDishUid ? 0 : draftDish.price)}
              isEditing={Boolean(editingDishUid)}
              onToggleAccompaniment={handleToggleAccompaniment}
              onChangeNotes={setDraftNotes}
              onConfirmDish={handleConfirmDish}
              onBack={() => navigateTo('almoco_guarnicao')}
            />
          </ScreenErrorBoundary>
        );

      case 'porcoes':
      case 'bebidas':
        return (
          <ScreenErrorBoundary
            sectionName={screen === 'bebidas' ? 'as bebidas' : 'as porções'}
            onGoBack={() => navigateTo('menu_main')}
          >
            <PorcoesScreen
              portionItems={portionsCatalog}
              mode={screen === 'bebidas' ? 'bebidas' : 'porcoes'}
              initialCategory={screen === 'bebidas' ? 'bebidas' : 'proteinas'}
              selectedPortions={portions}
              portionsNotes={portionsNotes}
              subtotal={itemsSubtotal}
              hasCartItems={activeItemsCount > 0}
              cmsSections={siteCms.sections}
              favoriteItemIds={effectiveFavoriteItemIds}
              onToggleFavoriteItem={handleToggleFavoriteItem}
              isNextStepBlinking={isNextStepBlinking}
              onUpdatePortionQty={handleUpdatePortionQty}
              onChangePortionsNotes={setPortionsNotes}
              onConfirmPortions={() => navigateTo('pos_selecao')}
              onGoToBeverages={() => navigateTo('bebidas')}
              onGoToPortions={() => navigateTo('porcoes')}
              onBack={() => navigateTo('menu_main')}
            />
          </ScreenErrorBoundary>
        );

      case 'pos_selecao':
        return (
          <ScreenErrorBoundary
            sectionName="a conferência do pedido"
            onGoBack={() => navigateTo('menu_main')}
          >
            <PosSelecaoScreen
              dishes={dishes}
              portions={portions}
              portionsNotes={portionsNotes}
              subtotal={itemsSubtotal}
              availableBeverages={portionsCatalog.filter((p) => p.category === 'bebidas')}
              cmsSections={siteCms.sections}
              isNextStepBlinking={isNextStepBlinking}
              onEditDish={handleStartEditDish}
              onDuplicateDish={handleDuplicateDish}
              onRemoveDish={handleRemoveDish}
              onUpdatePortionQty={handleUpdatePortionQty}
              onRemovePortion={handleRemovePortion}
              onChangePortionsNotes={setPortionsNotes}
              onAddMoreDish={startNewLunchWizard}
              onAddMorePortion={() => navigateTo('porcoes')}
              onAddMoreBeverage={() => navigateTo('bebidas')}
              onFinalizeOrder={() => {
                setCheckoutStep('talheres');
                navigateTo('finalize_pedido');
              }}
              onClearOrder={() => handleClearActiveCart(true)}
              onBackToMenu={() => navigateTo('menu_main')}
            />
          </ScreenErrorBoundary>
        );

      case 'finalize_pedido':
        return (
          <ScreenErrorBoundary
            sectionName="a finalização do pedido"
            onGoBack={() => navigateTo('menu_main')}
          >
            <FinalizePedidoScreen
              form={checkoutForm}
              checkoutStep={checkoutStep}
              itemsSubtotal={itemsSubtotal}
              storeSettings={storeSettings}
              deliveryZones={deliveryZones}
              deliveryLocations={deliveryLocations}
              customerDeliveryBenefit={customerDeliveryBenefit}
              activeSharedBatch={activeSharedBatch}
              dishesCountInCart={Math.max(1, dishes.length)}
              onSharedBatchLoaded={setActiveSharedBatch}
              savedAddresses={savedFavoriteAddresses}
              onSaveFavoriteAddress={(label) => {
                const next = upsertSavedAddress({
                  label,
                  zoneId: checkoutForm.zoneId,
                  locationId: checkoutForm.locationId,
                  neighborhood: checkoutForm.neighborhood,
                  street: checkoutForm.street,
                  number: checkoutForm.number,
                  complement: checkoutForm.complement,
                  reference: checkoutForm.reference,
                  deliveryNotes: checkoutForm.deliveryNotes,
                });
                setSavedFavoriteAddresses(next);
                playUiSound('sucesso', effectiveSoundEnabled);
                showOliveToast(`Endereço salvo como ${label}`);
              }}
              onRemoveSavedAddress={(id) => {
                setSavedFavoriteAddresses(removeSavedAddressById(id));
              }}
              cmsSections={siteCms.sections}
              customFields={siteCms.customFields}
              isNextStepBlinking={isNextStepBlinking}
              focusFieldId={checkoutFocusFieldId}
              onConsumeFocusField={() => setCheckoutFocusFieldId(null)}
              onValidationError={() => playUiSound('erro', effectiveSoundEnabled)}
              onChangeStep={setCheckoutStep}
              onUpdateForm={handleUpdateCheckoutForm}
              onOpenSummary={() => navigateTo('resumo_pedido')}
              onBack={() => navigateTo('pos_selecao')}
            />
          </ScreenErrorBoundary>
        );

      case 'resumo_pedido':
        return (
          <ScreenErrorBoundary
            sectionName="o resumo do pedido"
            onGoBack={() => navigateTo('menu_main')}
          >
            <ResumoPedidoScreen
              dishes={dishes}
              portions={portions}
              portionsNotes={portionsNotes}
              form={checkoutForm}
              itemsSubtotal={itemsSubtotal}
              storeSettings={storeSettings}
              deliveryZones={deliveryZones}
              deliveryLocations={deliveryLocations}
              customerDeliveryBenefit={customerDeliveryBenefit}
              activeSharedBatch={activeSharedBatch}
              customFields={siteCms.customFields}
              birthdayGiftSummary={activeBirthdayGift}
              customerPreferencesNote={customerPreferencesNote}
              isNextStepBlinking={isNextStepBlinking}
              submitting={submittingOrder}
              canMarkTestOrder={
                showOperatorChromeOnStorefront && Boolean(customerUser?.emailVerified)
              }
              onToggleTestOrder={(next) =>
                handleUpdateCheckoutForm({ isTestOrder: next })
              }
              onEditItems={() => navigateTo('pos_selecao')}
              onEditDetails={(step, focusFieldId) => {
                if (step) setCheckoutStep(step);
                setCheckoutFocusFieldId(focusFieldId || null);
                navigateTo('finalize_pedido');
              }}
              onRemoveDish={handleRemoveDish}
              onRemovePortion={handleRemovePortion}
              onCancelSchedule={() => {
                handleUpdateCheckoutForm({ isScheduledForMonday: false });
                showOliveToast('Pré-agendamento removido.');
              }}
              onClearOrder={() => handleClearActiveCart(true)}
              onSubmitOrder={handleSubmitOrder}
            />
          </ScreenErrorBoundary>
        );

      case 'pedido_confirmado':
        if (!lastConfirmedOrder) {
          return (
            <MenuMainScreen
              storeSettings={storeSettings}
              cmsSections={siteCms.sections}
              menuItems={menuItems}
              dishesCatalog={dishesCatalog}
              portionsCatalog={portionsCatalog}
              deliveryZones={deliveryZones}
              deliveryLocations={deliveryLocations}
              onOpenLocais={openLocaisModal}
              onQuickSelectDish={handleOrderFavoriteDish}
              onQuickAddPortion={handleAddFavoritePortion}
              recentOrderSuccess={recentOrderSuccess}
              onDismissOrderSuccess={() => setRecentOrderSuccess(null)}
              onViewMyOrders={() => navigateTo('meus_pedidos')}
              isNextStepBlinking={isNextStepBlinking}
              minDishPrice={minDishPrice}
              minPortionPrice={minPortionPrice}
              minBeveragePrice={minBeveragePrice}
              activeItemsCount={activeItemsCount}
              activeItemsSubtotal={itemsSubtotal}
              onSelectAlmoco={startNewLunchWizard}
              onSelectPorcoes={() => navigateTo('porcoes')}
              onSelectBebidas={() => navigateTo('bebidas')}
              onGoToCartSummary={() => navigateTo('pos_selecao')}
              onGoToFinalize={() => navigateTo('finalize_pedido')}
              onBackToPresentation={() => navigateTo('presentation')}
              isScheduledForMonday={checkoutForm.isScheduledForMonday !== false}
              selectedSundaySlotId={checkoutForm.sundaySlotId || MONDAY_OPENING_SLOTS[0].id}
              onToggleSundaySchedule={(enabled) =>
                setCheckoutForm((prev) => ({ ...prev, isScheduledForMonday: enabled }))
              }
              onSelectSundaySlot={(slotId) =>
                setCheckoutForm((prev) => ({
                  ...prev,
                  sundaySlotId: slotId,
                  isScheduledForMonday: true,
                }))
              }
              lastOrderSummary={
                latestRepeatableOrder
                  ? {
                      orderNumber: latestRepeatableOrder.orderNumber,
                      itemsSummary: latestRepeatableOrder.itemsSummary,
                      total: latestRepeatableOrder.total,
                    }
                  : null
              }
              onRepeatLastOrder={handleRepeatLastOrder}
              communityWinner={communityWinner}
              favoriteItemIds={effectiveFavoriteItemIds}
              onToggleFavoriteItem={handleToggleFavoriteItem}
              onOpenFavorites={() => setShowFavoritesModal(true)}
              sharedDeliveryEnabled={sharedDeliveryConfig.enabled}
              sharedDeliverySummary={sharedDeliveryMenuSummary}
              isSharedDeliveryActive={isSharedDeliveryActive}
              onOpenSharedDeliveryHub={handleOpenSharedDeliveryHub}
            />
          );
        }
        return (
          <ScreenErrorBoundary
            sectionName="a confirmação do pedido"
            onGoBack={() => navigateTo('presentation')}
          >
            <PedidoConfirmadoScreen
              order={lastConfirmedOrder}
              storeSettings={storeSettings}
              onConfirmWhatsappSent={handleConfirmWhatsappSent}
              onOrderPixVerified={handleOrderPixVerified}
              onViewMyOrders={() => navigateTo('meus_pedidos')}
              onStartNewOrder={() => navigateTo('menu_main')}
              onBackToHome={() => navigateTo('presentation')}
              onRemoveOrder={async (orderNumber) => {
                await handleRemoveUnconfirmedOrder(orderNumber);
                showOliveToast('Pedido excluído.');
                navigateTo('menu_main');
              }}
            />
          </ScreenErrorBoundary>
        );

      case 'meus_pedidos':
        return (
          <ScreenErrorBoundary
            sectionName="os seus pedidos"
            onGoBack={() => navigateTo('menu_main')}
          >
            <MeusPedidosScreen
              orders={orders}
              storeSettings={storeSettings}
              activeItemsCount={activeItemsCount}
              activeItemsSubtotal={itemsSubtotal}
              onConfirmWhatsappSent={handleConfirmWhatsappSent}
              onRemoveUnconfirmedOrder={handleRemoveUnconfirmedOrder}
              onSaveOrderToFavorites={handleSaveOrderToFavorites}
              onRepeatOrder={handleRepeatOrderFromHistory}
              onOpenFavorites={() => setShowFavoritesModal(true)}
              savedFavoriteOrderNumbers={savedFavoriteOrders.map((f) => f.id)}
              onOrderPixVerified={handleOrderPixVerified}
              onContinueActiveCart={() => navigateTo('pos_selecao')}
              onClearActiveCart={() => handleClearActiveCart(false)}
              onBuildDish={() => navigateTo('menu_main')}
              onClose={() => {
                const isCartDependent =
                  previousScreenBeforeOrders === 'pos_selecao' ||
                  previousScreenBeforeOrders === 'finalize_pedido' ||
                  previousScreenBeforeOrders === 'resumo_pedido';
                const targetScreen =
                  previousScreenBeforeOrders === 'meus_pedidos' ||
                  (isCartDependent && activeItemsCount === 0) ||
                  (previousScreenBeforeOrders === 'pedido_confirmado' && !lastConfirmedOrder)
                    ? 'menu_main'
                    : previousScreenBeforeOrders;
                navigateTo(targetScreen);
              }}
            />
          </ScreenErrorBoundary>
        );
    }
  };

  const effectiveStorefrontEditRole: StorefrontEditRole | null =
    storefrontEditRole === 'dev' && developerSession.unlocked
      ? 'dev'
      : storefrontEditRole &&
          (isAuthorizedAdminOperator ||
            adminUnlocked ||
            developerSession.unlocked)
        ? storefrontEditRole === 'dev'
          ? 'dev'
          : 'admin'
        : null;

  const storefrontEditContextValue = {
    enabled: Boolean(effectiveStorefrontEditRole),
    role: effectiveStorefrontEditRole,
    activeScreen: screen,
    menuItems,
    siteCms,
    activeTarget: storefrontEditTarget,
    canEditScope: (scope: StorefrontEditScope) => {
      if (!effectiveStorefrontEditRole) return false;
      if (effectiveStorefrontEditRole === 'dev') return true;
      return scope === 'adm';
    },
    openItemEditorById: (itemId: string) => {
      const found = menuItems.find((m) => m.id === itemId);
      if (found) {
        setStorefrontEditTarget({ kind: 'item', item: found });
      }
    },
    openCmsOptionEditor: (
      listKey: 'riceOptions' | 'garnishOptions' | 'accompanimentOptions',
      optionId: string
    ) => {
      setStorefrontEditTarget({ kind: 'cms_option', listKey, optionId });
    },
    openTextEditor: (
      fieldKey: keyof typeof siteCms.sections,
      label: string,
      scope: StorefrontEditScope,
      multiline?: boolean
    ) => {
      if (scope === 'dev' && effectiveStorefrontEditRole !== 'dev') return;
      setStorefrontEditTarget({
        kind: 'text',
        fieldKey,
        label,
        scope,
        multiline,
      });
    },
    openCoverEditor: () => {
      if (!effectiveStorefrontEditRole) return;
      setStorefrontEditTarget({ kind: 'cover' });
    },
    openCurrentScreenTextsEditor: () => {
      if (!effectiveStorefrontEditRole) return;
      setStorefrontEditTarget({ kind: 'screen_texts', screen });
    },
    closeEditor: () => setStorefrontEditTarget(null),
    disableEditMode: () => {
      setStorefrontEditTarget(null);
      setStorefrontEditRole(null);
    },
    returnToPanel: () => {
      setStorefrontEditTarget(null);
      navigateTo(
        effectiveStorefrontEditRole === 'dev' ? 'desenvolvedor' : 'gestao'
      );
    },
  };

  return (
    <StorefrontEditContext.Provider value={storefrontEditContextValue}>
      <div onClickCapture={handleStorefrontClickCapture}>
        <StorefrontEditModeBar />
      {privacyCurtainActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[90] bg-[#2D1C15] text-[#FAF6EA] flex flex-col items-center justify-center p-6 text-center select-none"
        >
          <p className="font-brand-impact text-xl tracking-wider uppercase text-[#F0B41E]">
            Conteúdo Protegido
          </p>
          <p className="text-xs text-[#F5EDE3]/85 mt-1 max-w-xs font-brand-sans">
            A proteção de tela está ativada pelo Administrador da loja.
          </p>
        </div>
      )}

      {captureNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[80] w-[calc(100%-2rem)] max-w-[420px] bg-[#2D1C15] text-[#FAF6EA] border border-[#F0B41E]/40 rounded-[10px] px-3.5 py-2.5 text-xs font-brand-sans font-semibold flex items-center justify-between gap-2 shadow-lg"
        >
          <span>{captureNotice}</span>
          <button
            type="button"
            onClick={dismissNotice}
            className="text-[#F0B41E] font-extrabold uppercase text-[11px] shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {showOperatorChromeOnStorefront && (
        <Suspense fallback={null}>
          <StorefrontLiveMovementBar
            isAdmin={isAuthorizedAdminOperator}
            isDeveloper={isDeveloperBypassActive}
            currentScreen={screen}
            currentUser={customerUser}
            devToken={developerSession.token}
            storeSettings={storeSettings}
            menuItems={menuItems}
            onNavigateHome={() => {
              setShowLocaisModal(false);
              setShowShareModal(false);
              navigateTo('presentation');
            }}
            onNavigateMenu={() => {
              setShowLocaisModal(false);
              setShowShareModal(false);
              navigateTo('menu_main');
            }}
            onOpenAdmin={() => {
              navigateTo('gestao');
            }}
            onOpenDeveloper={() => {
              if (developerSession.unlocked) {
                navigateTo('desenvolvedor');
              }
            }}
            onPreviewAsCustomer={() => setHideStorefrontOperatorBar(true)}
          />
        </Suspense>
      )}

      <AppShell
        activeTab={activeNavTab}
        badgeCount={badgeCount}
        cartCount={activeItemsCount}
        cartSubtotal={itemsSubtotal}
        showSubBanner={screen === 'presentation'}
        showMarquees={effectiveShowMarquees}
        surfaceMode={
          screen === 'pos_selecao' ||
          screen === 'finalize_pedido' ||
          screen === 'resumo_pedido' ||
          screen === 'pedido_confirmado' ||
          screen === 'meus_pedidos'
            ? 'operacional'
            : 'vitrine'
        }
        backdropTemplateId={siteCms.sections.storefrontBackdropId}
        topMarqueePhrases={effectiveTopMarqueePhrases}
        storeSettings={storeSettings}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        reconnectedNotice={reconnectedNotice}
        hideMobileBottomNav={
          screen === 'presentation' ||
          screen === 'pos_selecao' ||
          screen === 'finalize_pedido' ||
          screen === 'resumo_pedido' ||
          screen === 'pedido_confirmado' ||
          screen === 'meus_pedidos'
        }
        onSelectHome={() => {
          setShowLocaisModal(false);
          setShowShareModal(false);
          navigateTo('presentation');
        }}
        onSelectCardapio={handleTopCardapio}
        onSelectVerPedido={handleTopVerPedido}
        onSelectLocais={() => setShowLocaisModal(true)}
        onOpenAdminSequence={() => setShowAdminAccessModal(true)}
        onOpenDeveloperSequence={() => setShowDeveloperAccessModal(true)}
        onOpenJ9Showcase={() => setShowJ9ShowcaseModal(true)}
        onTriggerSync={handleTriggerSync}
        onOpenSearch={() => setShowCustomerSearchModal(true)}
      >
        <MineiraAssistant
          screen={screen}
          checkoutStep={checkoutStep}
          voiceEnabled={effectiveVoiceEnabled}
          soundEnabled={effectiveSoundEnabled}
          showVoiceControls={developerRuntimeConfig.enableVoiceAssistant}
          onToggleVoice={() => {
            const next = !voiceEnabled;
            setVoiceEnabledPersisted(next);
            setSoundEnabledPersisted(next);
          }}
          onToggleSound={() => setSoundEnabledPersisted(!soundEnabled)}
          pratoDoDiaSummary={pratoDoDiaSummary}
          onOpenSettings={() => setShowSettingsModal(true)}
          settingsActive={showSettingsModal}
          onOpenLocais={() => setShowLocaisModal(true)}
          locaisActive={showLocaisModal}
          economyMode={economy.mode}
          isOnline={economy.isOnline}
          storeName={storeSettings.storeName}
          whatsappDigits={storeSettings.whatsappDigits}
          instagramHandle={storeSettings.instagram}
          onOpenFavorites={() => setShowFavoritesModal(true)}
          favoritesActive={showFavoritesModal}
          hasBirthdayHighlight={
            developerRuntimeConfig.enableBirthdayBenefit &&
            isCustomerBirthdayToday &&
            !alreadyClaimedBirthdayThisYear
          }
          onOpenShare={handleSmartShare}
          shareActive={showShareModal}
          fontScale={fontScale}
          onToggleFontScale={() =>
            setFontScale(fontScale === 'large' ? 'normal' : 'large')
          }
          appTheme={appTheme}
          onChangeAppTheme={setAppTheme}
          cartSubtotal={itemsSubtotal}
        />
        {oliveToast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed top-4 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-[440px] flex items-center gap-2 rounded-[10px] bg-[#3E482A] text-[#FAF6EA] border border-[#F0B41E]/35 px-3.5 py-2.5 text-xs font-brand-sans font-bold shadow-[0_10px_28px_rgba(45,28,21,0.28)] animate-fade-slide-up"
          >
            <Check className="w-4 h-4 text-[#F0B41E] shrink-0 stroke-[2.8]" />
            <span>{oliveToast}</span>
          </div>
        )}
        {isSharedDeliveryActive && screen !== 'pedido_confirmado' && (
          <div className="mb-2.5 rounded-xl bg-[#EEF3EB] border border-[#3E482A]/28 px-3 py-2 flex items-center justify-between gap-2 text-xs font-brand-sans text-[#2D1C15]">
            <button
              type="button"
              onClick={handleOpenSharedDeliveryHub}
              className="min-w-0 text-left flex-1"
            >
              <span className="font-extrabold text-[#3E482A]">
                Entrega Compartilhada ·{' '}
              </span>
              <span className="font-bold">
                {checkoutForm.sharedDeliveryMode === 'create_room'
                  ? checkoutForm.sharedDeliveryCompanyName ||
                    'Abrindo nova sala para amigos ou colegas'
                  : checkoutForm.sharedDeliveryCompanyName ||
                    activeSharedBatch?.companyLabel ||
                    checkoutForm.sharedDeliveryBatchId}
              </span>
              {activeSharedBatch?.closesAtMs && (
                <span className="text-[11px] text-[#6B4D3E] ml-1.5">
                  ({getRemainingMinutesLabel(activeSharedBatch.closesAtMs)})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSharedBatch(null);
                setCheckoutForm((prev) => ({
                  ...prev,
                  sharedDeliveryMode: 'none',
                  sharedDeliveryBatchId: '',
                  sharedDeliveryPartnerCompanyId: '',
                  sharedDeliveryCompanyName: '',
                  sharedDeliverySector: '',
                }));
              }}
              className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15] shrink-0"
            >
              Sair
            </button>
          </div>
        )}
        <div key={screen} className="flex-1 flex flex-col animate-fade-slide-up">
          {renderScreen()}
        </div>
      </AppShell>

      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        economyMode={economy.mode}
        onChangeEconomyMode={economy.setMode}
        isOnline={economy.isOnline}
        isStandalone={economy.isStandalone}
        canPromptInstall={economy.canPromptInstall}
        onInstallPwaClick={economy.promptInstallPwa}
        voiceEnabled={effectiveVoiceEnabled}
        soundEnabled={effectiveSoundEnabled}
        onToggleVoice={() => setVoiceEnabledPersisted(!voiceEnabled)}
        onToggleSound={() => setSoundEnabledPersisted(!soundEnabled)}
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
        appTheme={appTheme}
        onChangeAppTheme={setAppTheme}
      />

      <FavoritesModal
        isOpen={showFavoritesModal}
        user={customerUser}
        biometricCustomer={biometricCustomerSession}
        authLoading={customerAuthLoading}
        profile={customerProfile}
        profileExistsInCloud={customerProfileExistsInCloud}
        dishesCatalog={dishesCatalog}
        portionsCatalog={portionsCatalog}
        beveragesCatalog={portionsCatalog}
        dishesInCartCount={dishes.length}
        selectedBirthdayPortionId={selectedBirthdayPortionId}
        selectedBirthdayBeverageId={selectedBirthdayBeverageId}
        onClose={handleCloseFavoritesModal}
        onLoginWithEmail={handleLoginCustomerWithEmail}
        onBiometricLoginSuccess={handleCustomerBiometricLoginSuccess}
        onLogout={handleLogoutCustomer}
        onSaveProfile={handleSaveCustomerProfile}
        onSelectBirthdayGift={(portionId, beverageId) => {
          setSelectedBirthdayPortionId(portionId);
          setSelectedBirthdayBeverageId(beverageId);
        }}
        onOrderFavoriteDish={handleOrderFavoriteDish}
        onAddFavoritePortion={handleAddFavoritePortion}
        onGoBuildDish={startNewLunchWizard}
        savedFavoriteOrders={savedFavoriteOrders}
        localFavoriteItemIds={effectiveFavoriteItemIds}
        onToggleFavoriteItem={handleToggleFavoriteItem}
        onRepeatFavoriteOrder={handleRepeatFavoriteOrder}
        onRemoveFavoriteOrder={handleRemoveFavoriteOrder}
      />

      {showLocaisModal && (
        <Suspense fallback={null}>
          <LocaisModal
            isOpen={showLocaisModal}
            initialQuery={locaisInitialQuery}
            storeSettings={storeSettings}
            deliveryZones={deliveryZones}
            deliveryLocations={deliveryLocations}
            savedAddresses={savedFavoriteAddresses}
            onSelectSavedAddress={(addr) => {
              setCheckoutForm((prev) => ({
                ...prev,
                serviceType: 'entregar',
                zoneId: addr.zoneId,
                locationId: addr.locationId,
                neighborhood: addr.neighborhood,
                street: addr.street,
                number: addr.number || '',
                complement: addr.complement || '',
                reference: addr.reference || '',
                deliveryNotes: addr.deliveryNotes || '',
              }));
              setShowLocaisModal(false);
              playUiSound('sucesso', effectiveSoundEnabled);
              showOliveToast(
                `Endereço ${addr.label} selecionado: ${addr.street}${addr.number ? `, ${addr.number}` : ''}`
              );
            }}
            onSaveFavoriteLocation={(zone, loc, label, details) => {
              const next = upsertSavedAddress({
                label,
                zoneId: zone.id,
                locationId: loc.id,
                neighborhood: zone.neighborhood,
                street: loc.name,
                number: details?.number?.trim() || '',
                complement: details?.complement?.trim() || '',
                reference: loc.reference || '',
                deliveryNotes: '',
              });
              setSavedFavoriteAddresses(next);
              playUiSound('sucesso', effectiveSoundEnabled);
              showOliveToast(
                `${loc.name}${details?.number?.trim() ? `, ${details.number.trim()}` : ''} salvo como ${label}`
              );
            }}
            onRemoveSavedAddress={(id) => {
              setSavedFavoriteAddresses(removeSavedAddressById(id));
            }}
            onSelectLocation={(zone, loc) => {
              setCheckoutForm((prev) => ({
                ...prev,
                serviceType: 'entregar',
                zoneId: zone.id,
                locationId: loc.id,
                neighborhood: zone.neighborhood,
                street: loc.name,
                reference: loc.reference || '',
                number: prev.locationId === loc.id ? prev.number : '',
                complement: prev.locationId === loc.id ? prev.complement : '',
              }));
              setShowLocaisModal(false);
              playUiSound('sucesso', effectiveSoundEnabled);
              showOliveToast(`Entrega pré-selecionada: ${loc.name} (${zone.neighborhood})`);
            }}
            onClose={handleCloseLocaisModal}
          />
        </Suspense>
      )}
      {showShareModal && (
        <Suspense fallback={null}>
          <ShareModal
            isOpen={showShareModal}
            onClose={handleCloseShareModal}
            publicAppUrl={storeSettings.publicAppUrl}
            storeName={storeSettings.storeName}
            storeHours={storeSettings.hours}
            instagram={storeSettings.instagram}
            sharedDeliveryEnabled={sharedDeliveryConfig.enabled}
            onOpenSharedDeliveryHub={handleOpenSharedDeliveryHub}
          />
        </Suspense>
      )}
      {showSharedDeliveryModal && (
        <Suspense fallback={null}>
          <SharedDeliveryGuideModal
            isOpen={showSharedDeliveryModal}
            onClose={handleCloseSharedDeliveryModal}
            storeSettings={storeSettings}
            deliveryZones={deliveryZones}
            mode={checkoutForm.sharedDeliveryMode || 'none'}
            batchId={checkoutForm.sharedDeliveryBatchId || ''}
            companyName={checkoutForm.sharedDeliveryCompanyName || ''}
            activeBatch={activeSharedBatch}
            dishesCountInCart={dishes.length}
            activeItemsCount={activeItemsCount}
            onPatchForm={(patch) =>
              setCheckoutForm((prev) => ({ ...prev, ...patch }))
            }
            onBatchLoaded={setActiveSharedBatch}
            onProceedAfterActivate={(toastMessage) => {
              playUiSound('sucesso', effectiveSoundEnabled);
              showOliveToast(toastMessage);
              if (activeItemsCount > 0) {
                navigateTo('finalize_pedido');
              } else {
                startNewLunchWizard();
              }
            }}
          />
        </Suspense>
      )}
      {showJ9ShowcaseModal && (
        <Suspense fallback={null}>
          <J9TekStudioShowcaseModal
            isOpen={showJ9ShowcaseModal}
            sourceAppName={storeSettings.storeName}
            onClose={handleCloseJ9Showcase}
          />
        </Suspense>
      )}
      {showCustomerSearchModal && (
        <SmartSearchModal
          isOpen={showCustomerSearchModal}
          scope="cliente"
          title="Pesquisa Inteligente"
          subtitle="Pratos, bebidas, endereços, taxas, horários, pagamento e pedidos"
          placeholder="Ex: frango parmegiana, rua barcelona cachambi, horário, pagamento..."
          emptyHint="Digite uma ou várias palavras-chave juntas (ex: “rua barcelona cachambi”, “frango parmegiana”, “horário loja” ou “formas pagamento”) para ir direto ao ponto."
          predictiveSuggestions={(() => {
            const suggestions: SmartSearchPredictiveSuggestion[] = [];
            if (latestRepeatableOrder) {
              suggestions.push({
                id: `pred-repeat-${latestRepeatableOrder.orderNumber}`,
                term: `Repetir último pedido (${latestRepeatableOrder.orderNumber})`,
                sublabel: latestRepeatableOrder.itemsSummary,
                kind: 'reorder',
                onSelect: handleRepeatLastOrder,
              });
            }

            const dishFreq = new Map<string, { dish: DishOption; count: number }>();
            const portionFreq = new Map<string, { item: PortionItem; count: number }>();

            orders.forEach((ord) => {
              (ord.dishes || []).forEach((d) => {
                const liveDish = dishesCatalog.find(
                  (c) =>
                    c.id === d.dish.id &&
                    c.active !== false &&
                    !isItemOutOfStockForShift(c, activeShift)
                );
                if (!liveDish) return;
                const prev = dishFreq.get(liveDish.id);
                dishFreq.set(liveDish.id, {
                  dish: liveDish,
                  count: (prev?.count || 0) + 1,
                });
              });

              (ord.portions || []).forEach((p) => {
                const liveItem = portionsCatalog.find(
                  (c) =>
                    c.id === p.item.id &&
                    c.active !== false &&
                    !isItemOutOfStockForShift(c, activeShift)
                );
                if (!liveItem) return;
                const prev = portionFreq.get(liveItem.id);
                portionFreq.set(liveItem.id, {
                  item: liveItem,
                  count: (prev?.count || 0) + Math.max(1, p.quantity || 1),
                });
              });
            });

            Array.from(dishFreq.values())
              .sort((a, b) => b.count - a.count)
              .slice(0, 4)
              .forEach(({ dish, count }) => {
                suggestions.push({
                  id: `pred-dish-${dish.id}`,
                  term: dish.name,
                  sublabel: `Almoço · ${dish.price > 0 ? formatBRL(dish.price) : 'Montar agora'}`,
                  count,
                  kind: 'dish',
                  query: dish.name,
                  onSelect: () => handleOrderFavoriteDish(dish),
                });
              });

            Array.from(portionFreq.values())
              .sort((a, b) => b.count - a.count)
              .slice(0, 3)
              .forEach(({ item, count }) => {
                suggestions.push({
                  id: `pred-portion-${item.id}`,
                  term: item.name,
                  sublabel: `${item.category === 'bebidas' ? 'Bebida' : 'Porção'} · ${formatBRL(item.price)}`,
                  count,
                  kind: 'portion',
                  query: item.name,
                  onSelect: () => handleAddFavoritePortion(item),
                });
              });

            return suggestions.slice(0, 6);
          })()}
          quickChips={
            [
              { label: 'Prato do Dia', query: 'prato do dia' },
              { label: 'Bovinas', query: 'carne' },
              { label: 'Frango', query: 'frango' },
              { label: 'Peixe', query: 'peixe' },
              { label: 'Bebidas', onSelect: () => navigateTo('bebidas') },
              { label: 'Porções', onSelect: () => navigateTo('porcoes') },
              {
                label: 'Bairros & Taxas',
                onSelect: () => setShowLocaisModal(true),
              },
              ...(sharedDeliveryConfig.enabled
                ? [
                    {
                      label: 'Entrega Compartilhada',
                      onSelect: handleOpenSharedDeliveryHub,
                    },
                  ]
                : []),
              {
                label: 'Meus Pedidos',
                onSelect: () => navigateTo('meus_pedidos'),
              },
            ] satisfies SmartSearchQuickChip[]
          }
          entries={(() => {
            const entries: SmartSearchEntry[] = [];

            if (sharedDeliveryConfig.enabled) {
              entries.push({
                id: 'cli-shared-delivery-hub',
                title: 'Entrega Compartilhada · Amigos, Vizinhos ou Trabalho',
                subtitle:
                  sharedDeliveryMenuSummary ||
                  'Peça junto na mesma viagem — cada pessoa monta e paga a própria marmita',
                category: 'Entrega Compartilhada',
                pathLabel: 'Como Funciona / Ativar',
                intentId: 'customer-delivery-address',
                keywords: [
                  'entrega compartilhada',
                  'compartilhar entrega',
                  'amigo',
                  'amigos',
                  'colega',
                  'colegas',
                  'vizinho',
                  'familia',
                  'dividir frete',
                  'rachar entrega',
                  'lote',
                  'empresa',
                  'grupo',
                  'pedir junto',
                ],
                badgeText: isSharedDeliveryActive ? 'Ativa' : 'Abrir',
                badgeTone: 'olive',
                priority: 7,
                onSelect: handleOpenSharedDeliveryHub,
              });
            }

            // 1. Active Dishes (shift-aware stock)
            dishesCatalog
              .filter(
                (dish) =>
                  dish.active !== false && !isItemOutOfStockForShift(dish, activeShift)
              )
              .forEach((dish) => {
                const proteinGroup = classifyDishProteinGroup(dish);
                entries.push({
                  id: `cli-dish-${dish.id}`,
                  title: dish.name,
                  subtitle:
                    dish.description ||
                    'Almoço caseiro feito na hora — toque para escolher arroz e guarnição',
                  category: dish.isSpecial ? 'Prato do Dia' : 'Almoço · Prato',
                  pathLabel:
                    proteinGroup === 'bovino'
                      ? 'Bovinas'
                      : proteinGroup === 'frango'
                        ? 'Frango'
                        : proteinGroup === 'peixe'
                          ? 'Peixe'
                          : proteinGroup === 'prato-do-dia'
                            ? 'Prato do Dia'
                            : 'Especial',
                  intentId: 'menu-catalog',
                  keywords: [
                    proteinGroup,
                    proteinGroup === 'bovino' ? 'bovinas carne bife' : '',
                    dish.isSpecial ? 'prato do dia especial' : '',
                    'almoco marmita prato',
                    dish.description || '',
                  ],
                  thumbnailUrl: dish.image || undefined,
                  badgeText: dish.price > 0 ? formatBRL(dish.price) : 'Ver',
                  badgeTone: dish.isSpecial ? 'gold' : 'olive',
                  priority: dish.isSpecial ? 6 : 5,
                  onSelect: () => handleOrderFavoriteDish(dish),
                });
              });

            // 2. Active Portions & Beverages (shift-aware stock)
            portionsCatalog
              .filter(
                (item) =>
                  item.active !== false && !isItemOutOfStockForShift(item, activeShift)
              )
              .forEach((item) => {
                const isDrink = item.category === 'bebidas';
                entries.push({
                  id: `cli-item-${item.id}`,
                  title: item.name,
                  subtitle: isDrink
                    ? 'Bebida gelada — toque para adicionar ao pedido'
                    : 'Porção / adicional — toque para adicionar ao pedido',
                  category: isDrink ? 'Bebida' : 'Porção & Adicional',
                  pathLabel: isDrink ? 'Bebidas' : 'Porções',
                  intentId: 'menu-catalog',
                  keywords: [
                    isDrink ? 'bebida refri suco agua gelada' : 'porcao adicional acompanhamento',
                    item.subCategory || '',
                  ],
                  thumbnailUrl: item.image || undefined,
                  badgeText: formatBRL(item.price),
                  badgeTone: 'neutral',
                  priority: 4,
                  onSelect: () => handleAddFavoritePortion(item),
                });
              });

            // 2.5 Saved Customer Favorite Addresses
            savedFavoriteAddresses.forEach((addr) => {
              entries.push({
                id: `cli-saved-addr-${addr.id}`,
                title: `${addr.label}: ${addr.street}${addr.number ? `, ${addr.number}` : ''}`,
                subtitle: `${addr.neighborhood}${addr.complement ? ` · ${addr.complement}` : ''} — selecionar para entrega`,
                category: 'Endereço Salvo',
                pathLabel: 'Seus Endereços',
                intentId: 'customer-delivery-address',
                keywords: [
                  addr.label,
                  addr.street,
                  addr.neighborhood,
                  addr.reference || '',
                  'endereco salvo casa trabalho entrega',
                ],
                badgeText: 'Salvo',
                badgeTone: 'olive',
                priority: 6,
                onSelect: () => {
                  setCheckoutForm((prev) => ({
                    ...prev,
                    serviceType: 'entregar',
                    zoneId: addr.zoneId,
                    locationId: addr.locationId,
                    neighborhood: addr.neighborhood,
                    street: addr.street,
                    number: addr.number || '',
                    complement: addr.complement || '',
                    reference: addr.reference || '',
                    deliveryNotes: addr.deliveryNotes || '',
                  }));
                  playUiSound('sucesso', effectiveSoundEnabled);
                  showOliveToast(
                    `Endereço ${addr.label} selecionado: ${addr.street}${addr.number ? `, ${addr.number}` : ''}`
                  );
                },
              });
            });

            // 3. Delivery Neighborhoods & Fees
            deliveryZones
              .filter((z) => z.active !== false)
              .forEach((zone) => {
                entries.push({
                  id: `cli-zone-${zone.id}`,
                  title: `Entrega em ${zone.neighborhood}`,
                  subtitle: zone.streets
                    ? `Ruas atendidas: ${zone.streets}`
                    : `Tempo estimado ~${zone.estimatedMinutes} min — toque para conferir ruas`,
                  category: 'Taxa de Entrega',
                  pathLabel: 'Locais Atendidos',
                  intentId: 'customer-delivery-address',
                  keywords: [
                    zone.neighborhood,
                    zone.streets || '',
                    'entrega frete taxa bairro local endereco',
                  ],
                  badgeText: zone.fee > 0 ? formatBRL(zone.fee) : 'A confirmar',
                  badgeTone: 'neutral',
                  priority: 3,
                  onSelect: () => openLocaisModal(zone.neighborhood),
                });
              });

            // 4. Specific Delivery Streets / Locations (with aliases, CEPs, references & sub-sectors)
            deliveryLocations
              .filter((loc) => loc.active !== false)
              .forEach((loc) => {
                entries.push({
                  id: `cli-loc-${loc.id}`,
                  title: loc.name,
                  subtitle: `${loc.neighborhood}${loc.reference ? ` · Ref.: ${loc.reference}` : ''} — toque para selecionar entrega`,
                  category: 'Endereço & Taxa',
                  pathLabel: loc.neighborhood,
                  intentId: 'customer-delivery-address',
                  keywords: [
                    loc.name,
                    loc.neighborhood,
                    loc.reference || '',
                    ...(loc.aliases || []),
                    ...(loc.ceps || []),
                    ...(loc.subSectors || []),
                    loc.classification || '',
                    'rua beco travessa avenida endereco entrega taxa frete cep',
                  ],
                  badgeText: loc.effectiveFee > 0 ? formatBRL(loc.effectiveFee) : 'A confirmar',
                  badgeTone: 'neutral',
                  priority: 3,
                  onSelect: () => openLocaisModal(loc.name),
                });
              });

            // 5. General Customer Info: Hours, Store Address/Pickup, Payment & Active Coupons
            const pixCurrentlyAvailable =
              storeSettings.pixEnabled !== false && Boolean(storeSettings.pixKey?.trim());

            entries.push(
              {
                id: 'cli-info-horario',
                title: `Horário de Funcionamento (${storeSettings.hours})`,
                subtitle: 'Atendimento presencial, entrega e agendamento livre das 11:00 às 14:00',
                category: 'Informações da Loja',
                pathLabel: 'Horário & Local',
                intentId: 'customer-store-info',
                keywords: ['horario', 'abre', 'fecha', 'funcionamento', 'aberto', 'fechado', 'domingo', 'sabado', 'loja'],
                priority: 4,
                onSelect: () => openLocaisModal(),
              },
              {
                id: 'cli-info-retirada',
                title: 'Endereço da Loja & Retirada no Balcão',
                subtitle: `${storeSettings.address} · Retirada sem taxa de entrega`,
                category: 'Informações da Loja',
                pathLabel: 'Mapa & Retirada',
                intentId: 'customer-store-info',
                keywords: ['endereco', 'loja', 'retirar', 'retirada', 'balcao', 'onde fica', 'mapa', 'localizacao', 'buscar'],
                badgeText: 'Sem Taxa',
                badgeTone: 'olive',
                priority: 4,
                onSelect: () => openLocaisModal(),
              },
              {
                id: 'cli-info-pagamento',
                title: pixCurrentlyAvailable
                  ? 'Formas de Pagamento: PIX, Dinheiro e Cartão'
                  : 'Formas de Pagamento: Dinheiro e Cartão',
                subtitle: pixCurrentlyAvailable
                  ? 'PIX com QR Code oficial, dinheiro com troco e cartões crédito, débito e voucher'
                  : 'Dinheiro com troco e cartões crédito, débito e voucher',
                category: 'Pagamento',
                pathLabel: 'Checkout',
                intentId: 'customer-payment-info',
                keywords: [
                  'pagamento',
                  'pagar',
                  'forma pagamento',
                  'cartao',
                  'credito',
                  'debito',
                  'voucher',
                  'dinheiro',
                  'troco',
                  ...(pixCurrentlyAvailable ? ['pix', 'qrcode'] : []),
                ],
                priority: 4,
                onSelect: () => {
                  if (activeItemsCount > 0) {
                    setCheckoutStep('pagamento');
                    navigateTo('finalize_pedido');
                  } else {
                    navigateTo('menu_main');
                    showOliveToast('Escolha seus itens primeiro para definir o pagamento.');
                  }
                },
              }
            );

            (storeSettings.promoCoupons || [])
              .filter((cp) => cp.active)
              .slice(0, 4)
              .forEach((cp) => {
                entries.push({
                  id: `cli-coupon-${cp.id}`,
                  title: `Cupom ${cp.code} · ${
                    cp.discountType === 'percent'
                      ? `${cp.discountValue}% OFF`
                      : `-${formatBRL(cp.discountValue)}`
                  }`,
                  subtitle: cp.title || 'Aplicar no fechamento do pedido',
                  category: 'Cupom Promocional',
                  pathLabel: 'Desconto',
                  intentId: 'customer-payment-info',
                  keywords: [cp.code, cp.title || '', 'cupom', 'desconto', 'promocao', 'oferta'],
                  badgeText: 'Cupom',
                  badgeTone: 'gold',
                  priority: 4,
                  onSelect: () => {
                    handleUpdateCheckoutForm({ couponCode: cp.code });
                    if (activeItemsCount > 0) {
                      setCheckoutStep('pagamento');
                      navigateTo('finalize_pedido');
                      showOliveToast(`Cupom ${cp.code} selecionado para o pagamento!`);
                    } else {
                      navigateTo('menu_main');
                      showOliveToast(`Cupom ${cp.code} salvo! Monte seu pedido para aplicar.`);
                    }
                  },
                });
              });

            // 6. Useful Customer Shortcuts
            entries.push(
              {
                id: 'cli-shortcut-almoco',
                title: 'Montar Almoço Completo (4 Etapas)',
                subtitle: 'Escolher prato, arroz, guarnição e acompanhamentos do seu jeito',
                category: 'Atalho',
                pathLabel: 'Cardápio',
                intentId: 'menu-catalog',
                keywords: ['almoco', 'marmita', 'montar', 'cardapio', 'prato'],
                priority: 4,
                onSelect: startNewLunchWizard,
              },
              {
                id: 'cli-shortcut-pedidos',
                title: 'Meus Pedidos (Acompanhar ao Vivo)',
                subtitle: 'Ver status do preparo, confirmação, entregador e histórico',
                category: 'Atalho',
                pathLabel: 'Acompanhamento',
                intentId: 'customer-orders',
                keywords: ['meus pedidos', 'acompanhar', 'status', 'rastrear', 'pedido', 'historico'],
                priority: 4,
                onSelect: () => navigateTo('meus_pedidos'),
              },
              {
                id: 'cli-shortcut-favoritos',
                title: 'Favoritos, Aniversário & Sugerir Prato',
                subtitle: 'Repetir pedidos salvos, conferir brinde de aniversário e sugerir novos pratos',
                category: 'Atalho',
                pathLabel: 'Conta',
                intentId: 'customer-orders',
                keywords: ['favorito', 'favoritos', 'aniversario', 'brinde', 'sugestao', 'repetir'],
                priority: 3,
                onSelect: () => setShowFavoritesModal(true),
              },
              {
                id: 'cli-shortcut-carrinho',
                title: 'Ver Meu Pedido / Finalizar Compra',
                subtitle:
                  badgeCount > 0
                    ? `${badgeCount} item(ns) no pedido — ir para revisão e pagamento`
                    : 'Revisar itens adicionados, talheres, entrega e pagamento',
                category: 'Atalho',
                pathLabel: 'Carrinho',
                intentId: 'customer-payment-info',
                keywords: ['carrinho', 'finalizar', 'checkout', 'pagar', 'talher'],
                badgeText: badgeCount > 0 ? `${badgeCount} item(ns)` : undefined,
                badgeTone: 'olive',
                priority: 4,
                onSelect: () => {
                  if (activeItemsCount > 0) {
                    navigateTo('pos_selecao');
                  } else if (orders.length > 0) {
                    navigateTo('meus_pedidos');
                  } else {
                    navigateTo('menu_main');
                  }
                },
              }
            );

            return entries;
          })()}
          onClose={() => setShowCustomerSearchModal(false)}
        />
      )}
      {showAdminAccessModal && (
        <Suspense fallback={null}>
          <AdminAccessModal
            isOpen={showAdminAccessModal}
            storeSettings={storeSettings}
            onClose={handleCloseAdminModal}
            onUnlockAdmin={(hintEmail, staffProfile) => {
              setAdminUnlocked(true);
              setStaffLoginHint(hintEmail || null);
              if (staffProfile) {
                setServerStaffSession(staffProfile);
              }
              setShowAdminAccessModal(false);
              navigateTo('gestao');
            }}
            onAccessStaff={(hintEmail) => {
              setAdminUnlocked(false);
              setStaffLoginHint(hintEmail || null);
              setShowAdminAccessModal(false);
              navigateTo('gestao');
            }}
          />
        </Suspense>
      )}
      {showDeveloperAccessModal && (
        <Suspense fallback={null}>
          <DeveloperAccessModal
            isOpen={showDeveloperAccessModal}
            currentUser={customerUser}
            onClose={handleCloseDeveloperModal}
            onUnlockDeveloper={(session) => {
              setDeveloperSession(session);
              setShowDeveloperAccessModal(false);
              navigateTo('desenvolvedor');
            }}
          />
        </Suspense>
      )}
      <StorefrontQuickEditModal
        actorUid={
          customerUser?.uid ||
          serverStaffSession?.uid ||
          (effectiveStorefrontEditRole === 'dev' ? 'developer' : 'admin')
        }
        actorName={
          customerUser?.displayName ||
          serverStaffSession?.name ||
          (effectiveStorefrontEditRole === 'dev' ? 'Desenvolvedor' : 'Administrador')
        }
        actorEmail={
          customerUser?.email ||
          serverStaffSession?.email ||
          developerSession.email ||
          undefined
        }
        onSavedToast={(msg) => showOliveToast(msg)}
      />
      <FloatingAudioPlayer
        liftAboveMobileNav={
          screen !== 'presentation' &&
          screen !== 'pos_selecao' &&
          screen !== 'finalize_pedido' &&
          screen !== 'resumo_pedido' &&
          screen !== 'pedido_confirmado' &&
          screen !== 'meus_pedidos'
        }
      />
      </div>
    </StorefrontEditContext.Provider>
  );
}

export default App;
