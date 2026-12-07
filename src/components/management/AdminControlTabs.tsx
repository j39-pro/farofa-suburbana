import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { VirtualScrollList } from './VirtualScrollList';
import {
  AlertTriangle,
  BadgeCheck,
  Briefcase,
  Camera,
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crop,
  Download,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  KeyRound,
  Link2,
  MapPin,
  Minus,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Power,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  UtensilsCrossed,
  X,
  ZoomIn,
} from 'lucide-react';
import QRCode from 'qrcode';
import { buildPixBrCode } from '../../utils/pixBrCode';
import { MotorcycleIcon } from '../MotorcycleIcon';
import { User } from 'firebase/auth';
import { auth } from '../../firebase';
import {
  CompletedOrder,
  Courier,
  CourierStatus,
  DeliveryZone,
  MenuItemRecord,
  OfficialCredentialRecord,
  PratoDiaSchedule,
  SiteCmsConfig,
  StaffInvite,
  StaffMember,
  StaffRole,
  StoreSettings,
} from '../../types/order';
import {
  DEFAULT_STAFF_JOB_TITLES,
  DEFAULT_STORE_SETTINGS,
  formatBRL,
  resolveBrandLogoUrl,
} from '../../data/catalog';
import { isBeverageCutout, resolveBeverageImage } from '../../data/beverageImages';
import {
  deleteCourier,
  deleteMenuItem,
  deleteOfficialCredential,
  deleteStaffInvite,
  deleteStaffMember,
  resetShiftStockToQuotas,
  saveCourier,
  saveMenuItem,
  saveOfficialCredential,
  saveStaffInvite,
  saveStoreSettings,
  subscribeOfficialCredentials,
  updateMenuItemShiftStock,
  updateStaffMember,
} from '../../services/firestoreService';
import {
  StockShift,
  getActiveStorefrontShift,
  getShiftShortLabel,
  isItemLowStockForShift,
  resolveEffectiveItemStock,
} from '../../utils/shiftStock';
import {
  BRAND_ROUTE_SLUG,
  OFFICIAL_CUSTOM_DOMAIN,
  buildShareableStoreUrl,
  ensureFarofaInAppLink,
  validateOfficialAppLink,
} from '../../utils/appRoutes';
import { compressAdminImage } from '../../services/imageCompressionService';

const MobileImageCropperModal = lazy(() => import('./MobileImageCropperModal'));
const AdminDishImageCropper = lazy(() => import('./AdminDishImageCropper'));
const BatchImageProcessor = lazy(() => import('./BatchImageProcessor'));
const GuidedDishCameraModal = lazy(() =>
  import('./GuidedDishCameraModal').then((m) => ({
    default: m.GuidedDishCameraModal,
  }))
);
const ShiftOpeningChecklistPanel = lazy(() =>
  import('./ShiftOpeningChecklistPanel').then((m) => ({
    default: m.ShiftOpeningChecklistPanel,
  }))
);
const PreLaunchChecklistPanel = lazy(() =>
  import('./PreLaunchChecklistPanel').then((m) => ({
    default: m.PreLaunchChecklistPanel,
  }))
);
const FarofaSubCatalogPanel = lazy(() =>
  import('./FarofaSubCatalogPanel').then((m) => ({
    default: m.FarofaSubCatalogPanel,
  }))
);
const UnifiedMediaGallery = lazy(() =>
  import('./UnifiedMediaGallery').then((m) => ({
    default: m.UnifiedMediaGallery,
  }))
);
import type { PreLaunchNavTarget } from './PreLaunchChecklistPanel';
import {
  compressCredentialDataUrlIfNeeded,
  prepareSafeCredentialPhotoFromFile,
} from '../../utils/credentialPhotoSafe';
import {
  formatBrazilPhoneInput,
  formatBrazilPlateInput,
  isValidOptionalEmail,
  parseBoundedCurrency,
  sanitizeSingleLine,
} from '../../utils/inputValidation';
import { AdminPratoDiaSchedule } from './AdminPratoDiaSchedule';
import {
  PratoDiaPreviewModal,
  PratoDiaPreviewTarget,
} from './PratoDiaPreviewModal';
import { PromoBadgeField } from './PromoBadgeField';
import { SubsectionJumpBar } from './SubsectionJumpBar';
import {
  QuickPauseMenuPanel,
  countAllPausedItems,
} from './QuickPauseMenuModal';
import {
  WorkerCredentialData,
  WorkerCredentialModal,
  WorkerCredentialSiblingOption,
} from './WorkerCredentialModal';
import {
  BatchCredentialPrintModal,
  BatchPrintableCredential,
} from './BatchCredentialPrintModal';
import {
  CANONICAL_ALAN_CRED_ID,
  CANONICAL_JULIO_CRED_ID,
  CANONICAL_WALTER_CRED_ID,
  GerenciadorCredenciais,
  OFFICIAL_CREDENTIALS_CACHE_KEY,
  mergeOfficialCredentialsWithDefaults,
  readCachedOfficialCredentials,
} from './GerenciadorCredenciais';
import {
  CollaboratorDigitalStatus,
  CredentialEditorSectionKey,
  CredentialFieldsDraft,
  CredentialFieldsEditor,
  StaffRolePermissionsDraft,
} from './CredentialFieldsEditor';
import {
  BiometricPasskeySummary,
  fetchAdminBiometricSummary,
  registerStaffBiometricPasskey,
  removeBiometricPasskey,
} from '../../utils/biometricPasskey';
import { StaffFunctionsField } from './StaffFunctionsField';
import { OriginalVsOptimizedPreview } from './OriginalVsOptimizedPreview';
import { AdminSecurityAndTroubleshootingHub } from './AdminSecurityAndTroubleshootingHub';
import {
  isAlanCredentialHolder,
  isJulioCredentialHolder,
  isWalterCredentialHolder,
  normalizeJobTitleList,
  resolveCanonicalHolderName,
  resolveDefaultJobTitleForHolder,
  resolveDirectorFullName,
  resolveHydratedCnhFields,
  resolveOrderedJobTitlesForHolder,
  resolvePersonHierarchyRank,
} from '../../utils/credentialCnhDefaults';
import {
  MAX_ADDITIONAL_CONTACTS,
  TeamDirectoryProfile,
  buildTeamDirectoryProfiles,
  findTeamProfileSuggestions,
  normalizeEmailList,
  normalizePhoneDigitsKey,
  normalizePhoneList,
  resolveCanonicalPersonKey,
} from '../../utils/staffDirectoryMatch';
import {
  evaluateCnhValidity,
  resolvePrimaryIdDocument,
} from '../../utils/credentialAlertsAndVerify';
import {
  MANAGER_UPLOAD_MAX_WIDTH_PX,
  PreprocessedUploadResult,
  formatImageAuditTimestamp,
  preprocessManagerUploadImage,
} from '../../utils/imageUploadPreprocessor';

/* ============================================================================
 * 1. ADMIN CATALOG TAB (Cardápio, Prato do Dia com Câmera/Upload & Silhueta)
 * ============================================================================ */
interface AdminCatalogTabProps {
  menuItems: MenuItemRecord[];
  pratoDiaSchedules?: PratoDiaSchedule[];
  siteCms?: SiteCmsConfig;
  initialSubView?: {
    view: 'itens' | 'farofa_sub' | 'pausar' | 'prato_dia' | 'novo' | 'enquadrar' | 'galeria' | 'todos';
    nonce: number;
  };
  onNotifyItemReactivated?: (itemName: string, detail?: string) => void;
  currentActor?: {
    uid: string;
    name: string;
    email?: string;
  };
}

function resolveAuditTimestampMs(value: unknown): number {
  if (!value) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object' && value !== null) {
    const rec = value as { toDate?: () => Date; seconds?: number };
    if (typeof rec.toDate === 'function') return rec.toDate().getTime();
    if (typeof rec.seconds === 'number') return rec.seconds * 1000;
  }
  return 0;
}

function computeStockMeter(
  item: MenuItemRecord,
  shift: StockShift
): { currentQty: number; quota: number; percent: number; below20: boolean } {
  const currentQty = resolveEffectiveItemStock(item, shift) ?? 50;
  const rawQuota =
    shift === 'domingo'
      ? item.sundayDailyLimit ?? item.lunchDailyLimit ?? 30
      : item.lunchDailyLimit ?? 30;
  const quota = Math.max(1, rawQuota);
  const percent = Math.min(100, Math.max(0, Math.round((currentQty / quota) * 100)));
  const below20 = item.active !== false && percent < 20;
  return { currentQty, quota, percent, below20 };
}

export const AdminCatalogTab: React.FC<AdminCatalogTabProps> = ({
  menuItems,
  pratoDiaSchedules = [],
  siteCms,
  initialSubView,
  onNotifyItemReactivated,
  currentActor,
}) => {
  const [catalogSubView, setCatalogSubView] = useState<
    'itens' | 'farofa_sub' | 'pausar' | 'prato_dia' | 'novo' | 'enquadrar' | 'galeria' | 'todos' | ''
  >(() => (initialSubView && initialSubView.nonce > 0 ? initialSubView.view : 'itens'));

  useEffect(() => {
    if (!initialSubView || initialSubView.nonce <= 0) return;
    setCatalogSubView(initialSubView.view);
    if (initialSubView.view === 'prato_dia') {
      window.setTimeout(() => {
        const el = document.getElementById('admin-prato-dia-hub');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 90);
    }
  }, [initialSubView]);
  const [cropStudioEngine, setCropStudioEngine] = useState<
    'recorte_pratos' | 'lote'
  >('recorte_pratos');
  const [filterCat, setFilterCat] = useState<
    'todos' | 'ativos' | 'prato' | 'porcao' | 'bebida' | 'baixo' | 'pausados' | 'sem_foto'
  >('todos');
  const [catalogSearchQuery, setCatalogSearchQuery] = useState('');
  const [sortByRecentPhoto, setSortByRecentPhoto] = useState(false);
  const [manageShift, setManageShift] = useState<StockShift>(() =>
    getActiveStorefrontShift()
  );
  const [confirmResetShift, setConfirmResetShift] = useState<StockShift | null>(null);
  const [resettingShift, setResettingShift] = useState(false);
  const [confirmSaveAspectWarning, setConfirmSaveAspectWarning] = useState(false);

  const pausedCount = countAllPausedItems(menuItems, siteCms);
  const activeItemsCount = menuItems.filter((m) => m.active !== false).length;
  const lowStockCount = menuItems.filter((m) => {
    const meter = computeStockMeter(m, manageShift);
    return (
      isItemLowStockForShift(m, manageShift) ||
      meter.below20 ||
      (m.active !== false && meter.currentQty === 0)
    );
  }).length;
  const noUpdatedPhotoCount = menuItems.filter(
    (m) =>
      !m.imageUpdatedAt ||
      !m.image ||
      m.image.includes('silhueta') ||
      m.image.includes('card_almoco.webp')
  ).length;
  const [editingItem, setEditingItem] = useState<MenuItemRecord | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'prato' | 'porcao' | 'bebida'>('prato');
  const [subCategory, setSubCategory] = useState('bovino');
  const [priceStr, setPriceStr] = useState('25');
  const [quantityStr, setQuantityStr] = useState('50');
  const [lunchDailyLimitStr, setLunchDailyLimitStr] = useState('30');
  const [sundayQuantityStr, setSundayQuantityStr] = useState('');
  const [sundayDailyLimitStr, setSundayDailyLimitStr] = useState('');
  const [imageUrl, setImageUrl] = useState('/assets/cropped/card_almoco.webp');
  const [promoBadge, setPromoBadge] = useState('');
  const [isSpecial, setIsSpecial] = useState(false);
  const [active, setActive] = useState(true);
  const [sortOrderStr, setSortOrderStr] = useState('10');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);
  const [cameraTargetItem, setCameraTargetItem] = useState<MenuItemRecord | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const pratoDoDia =
    menuItems.find((m) => m.id === 'prato-do-dia') ||
    menuItems.find((m) => m.isSpecial && m.category === 'prato');

  const startEdit = (item: MenuItemRecord) => {
    setEditingItem(item);
    setName(item.name);
    setDescription(item.description);
    setCategory(item.category);
    setSubCategory(item.subCategory);
    setPriceStr(String(item.price));
    setQuantityStr(String(item.quantity ?? 50));
    setLunchDailyLimitStr(
      typeof item.lunchDailyLimit === 'number' ? String(item.lunchDailyLimit) : ''
    );
    setSundayQuantityStr(
      typeof item.sundayQuantity === 'number' ? String(item.sundayQuantity) : ''
    );
    setSundayDailyLimitStr(
      typeof item.sundayDailyLimit === 'number' ? String(item.sundayDailyLimit) : ''
    );
    setImageUrl(item.image);
    setPromoBadge(item.promoBadge || '');
    setImageDirty(false);
    setUploadPreprocessInfo(null);
    clearOriginalUploadPreview();
    setConfirmSaveAspectWarning(false);
    setIsSpecial(item.isSpecial);
    setActive(item.active);
    setSortOrderStr(String(item.sortOrder));
    setMsg(null);
    if (catalogSubView !== 'todos' && catalogSubView !== 'novo') {
      setCatalogSubView('novo');
    }
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const resetForm = () => {
    setEditingItem(null);
    setName('');
    setDescription('');
    setCategory('prato');
    setSubCategory('bovino');
    setPriceStr('25');
    setQuantityStr('50');
    setLunchDailyLimitStr('30');
    setSundayQuantityStr('');
    setSundayDailyLimitStr('');
    setImageUrl('/assets/cropped/card_almoco.webp');
    setPromoBadge('');
    setImageDirty(false);
    setUploadPreprocessInfo(null);
    clearOriginalUploadPreview();
    setConfirmSaveAspectWarning(false);
    setIsSpecial(false);
    setActive(true);
    setSortOrderStr(String(menuItems.length + 1));
    setMsg(null);
  };

  const [catalogCropModalSrc, setCatalogCropModalSrc] = useState<string | null>(null);
  const [catalogCropTarget, setCatalogCropTarget] = useState<'form' | 'prato-dia'>('form');
  const [catalogPreviewTarget, setCatalogPreviewTarget] =
    useState<PratoDiaPreviewTarget | null>(null);
  const [studioTargetItemId, setStudioTargetItemId] = useState<string>('');
  const [processingUpload, setProcessingUpload] = useState(false);
  const [imageDirty, setImageDirty] = useState(false);
  const [uploadPreprocessInfo, setUploadPreprocessInfo] =
    useState<PreprocessedUploadResult | null>(null);
  const [originalUploadPreviewUrl, setOriginalUploadPreviewUrl] = useState<string | null>(null);
  const originalUploadUrlRef = useRef<string | null>(null);

  const clearOriginalUploadPreview = () => {
    if (originalUploadUrlRef.current) {
      URL.revokeObjectURL(originalUploadUrlRef.current);
      originalUploadUrlRef.current = null;
    }
    setOriginalUploadPreviewUrl(null);
  };

  useEffect(() => {
    return () => {
      if (originalUploadUrlRef.current) {
        URL.revokeObjectURL(originalUploadUrlRef.current);
        originalUploadUrlRef.current = null;
      }
    };
  }, []);

  const buildImageAudit = (changed: boolean) => ({
    changed,
    uid: currentActor?.uid,
    name: currentActor?.name,
    email: currentActor?.email,
  });

  const handlePhotoUpload = async (
    file: File | undefined,
    target: 'form' | 'prato-dia'
  ) => {
    if (!file) return;
    setProcessingUpload(true);
    setMsg(null);
    try {
      clearOriginalUploadPreview();
      const rawObjectUrl = URL.createObjectURL(file);
      originalUploadUrlRef.current = rawObjectUrl;
      setOriginalUploadPreviewUrl(rawObjectUrl);

      const processed = await preprocessManagerUploadImage(file, {
        maxWidthPx: MANAGER_UPLOAD_MAX_WIDTH_PX,
        expectedAspect: '4:3',
      });
      setUploadPreprocessInfo(processed);

      const processedKb = Math.max(1, Math.round(processed.processedBytes / 1024));

      if (target === 'prato-dia') {
        setCatalogCropTarget('prato-dia');
        setCatalogCropModalSrc(processed.dataUrl);
        setMsg(
          processed.aspectValidation.severity === 'warning'
            ? `Foto otimizada (${processed.processedWidth}×${processed.processedHeight}px · ${processedKb} KB). ${processed.aspectValidation.message}`
            : `Foto otimizada via Canvas (${processed.processedWidth}×${processed.processedHeight}px · ${processedKb} KB). Confirme o enquadramento para publicar.`
        );
        return;
      }

      setImageUrl(processed.dataUrl);
      setImageDirty(true);
      setConfirmSaveAspectWarning(false);
      setMsg(
        processed.aspectValidation.severity === 'warning'
          ? `Imagem pré-processada (${processed.processedWidth}×${processed.processedHeight}px · ${processedKb} KB). Proporção fora do ideal (${processed.aspectValidation.actualRatioLabel}) — recomendamos abrir o Recortador (Cropper) antes de salvar.`
          : `Imagem otimizada (${processed.processedWidth}×${processed.processedHeight}px · ${processedKb} KB${processed.savingsPercent > 0 ? ` · -${processed.savingsPercent}%` : ''}) pronta para salvar.`
      );
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível pré-processar a imagem selecionada.'
      );
    } finally {
      setProcessingUpload(false);
    }
  };

  const handleRestoreSilhouette = async () => {
    if (!pratoDoDia) return;
    await saveMenuItem(
      {
        ...pratoDoDia,
        image: '/assets/cropped/prato_dia_silhueta.webp',
      },
      buildImageAudit(true)
    );
    setMsg('Imagem inicial de silhueta restaurada no Prato do Dia.');
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeSingleLine(name, 120);
    const cleanDescription = sanitizeSingleLine(description, 300);
    const parsedPrice = parseBoundedCurrency(priceStr, 0, 5000);
    const parsedQuantity = Math.min(
      100000,
      Math.max(0, Math.floor(Number(quantityStr) || 0))
    );
    const parsedLunchQuota = lunchDailyLimitStr.trim()
      ? Math.min(100000, Math.max(0, Math.floor(Number(lunchDailyLimitStr) || 0)))
      : undefined;
    const parsedSundayQty = sundayQuantityStr.trim()
      ? Math.min(100000, Math.max(0, Math.floor(Number(sundayQuantityStr) || 0)))
      : null;
    const parsedSundayQuota = sundayDailyLimitStr.trim()
      ? Math.min(100000, Math.max(0, Math.floor(Number(sundayDailyLimitStr) || 0)))
      : undefined;

    if (!cleanName || parsedPrice === null) {
      setMsg('Informe um nome (até 120 caracteres) e um preço válido entre R$ 0,00 e R$ 5.000,00.');
      return;
    }

    // 2-click inline guard when saving an uncropped photo with aspect-ratio warning
    if (
      uploadPreprocessInfo?.aspectValidation.severity === 'warning' &&
      !confirmSaveAspectWarning
    ) {
      setConfirmSaveAspectWarning(true);
      return;
    }

    const wasPreviouslyUnavailable = Boolean(
      editingItem &&
        (editingItem.active === false ||
          (resolveEffectiveItemStock(editingItem, manageShift) ?? 1) === 0)
    );
    const isNowAvailable = active && parsedQuantity > 0;

    setSaving(true);
    setMsg(null);
    try {
      const record: MenuItemRecord = {
        id: editingItem?.id || `item-${Date.now()}`,
        name: cleanName,
        description: cleanDescription,
        category,
        subCategory:
          category === 'prato'
            ? subCategory || 'bovino'
            : category === 'bebida'
              ? subCategory || 'outras-bebidas'
              : subCategory || 'adicionais',
        price: parsedPrice,
        image:
          imageUrl.trim() ||
          (category === 'prato'
            ? '/assets/cropped/card_almoco.webp'
            : category === 'bebida'
              ? resolveBeverageImage(
                  editingItem?.id || cleanName,
                  subCategory,
                  undefined,
                  cleanName
                )
              : '/assets/cropped/card_porcoes.webp'),
        promoBadge: promoBadge.trim().slice(0, 24),
        isSpecial,
        active,
        quantity: parsedQuantity,
        ...(typeof parsedLunchQuota === 'number'
          ? { lunchDailyLimit: parsedLunchQuota }
          : {}),
        sundayQuantity: parsedSundayQty,
        ...(typeof parsedSundayQuota === 'number'
          ? { sundayDailyLimit: parsedSundayQuota }
          : {}),
        sortOrder: Math.min(9999, Math.max(0, Math.floor(Number(sortOrderStr) || 10))),
        imageUpdatedAt: editingItem?.imageUpdatedAt,
        imageUpdatedByUid: editingItem?.imageUpdatedByUid,
        imageUpdatedByName: editingItem?.imageUpdatedByName,
        imageUpdatedByEmail: editingItem?.imageUpdatedByEmail,
      };
      const hasImageChanged =
        imageDirty || !editingItem || editingItem.image !== record.image;
      await saveMenuItem(record, buildImageAudit(hasImageChanged));
      if (wasPreviouslyUnavailable && isNowAvailable) {
        onNotifyItemReactivated?.(
          record.name,
          `Estoque sincronizado em ${parsedQuantity} un — item disponível na vitrine.`
        );
      }
      resetForm();
      setMsg(`Item "${record.name}" salvo com sucesso!`);
    } finally {
      setSaving(false);
    }
  };

  const handleResetShiftStock = async (shift: StockShift) => {
    setResettingShift(true);
    setMsg(null);
    try {
      const updated = await resetShiftStockToQuotas(menuItems, shift);
      setConfirmResetShift(null);
      setMsg(
        `Estoque do turno ${getShiftShortLabel(shift)} reiniciado para as cotas diárias (${updated} itens).`
      );
    } catch {
      setMsg('Não foi possível reiniciar o estoque do turno.');
    } finally {
      setResettingShift(false);
    }
  };

  const filteredItems = useMemo(() => {
    const q = catalogSearchQuery.trim().toLowerCase();
    const list = menuItems.filter((m) => {
      if (q) {
        const hay = `${m.name} ${m.description || ''} ${m.category} ${m.subCategory || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterCat === 'todos') return true;
      if (filterCat === 'ativos') return m.active !== false;
      if (filterCat === 'pausados') return m.active === false;
      if (filterCat === 'baixo') {
        const meter = computeStockMeter(m, manageShift);
        return (
          m.active !== false &&
          (isItemLowStockForShift(m, manageShift) ||
            meter.below20 ||
            meter.currentQty === 0)
        );
      }
      if (filterCat === 'sem_foto') {
        return (
          !m.imageUpdatedAt ||
          !m.image ||
          m.image.includes('silhueta') ||
          m.image.includes('card_almoco.webp')
        );
      }
      return m.category === filterCat;
    });

    if (!sortByRecentPhoto) return list;
    return [...list].sort(
      (a, b) =>
        resolveAuditTimestampMs(b.imageUpdatedAt) -
        resolveAuditTimestampMs(a.imageUpdatedAt)
    );
  }, [menuItems, filterCat, catalogSearchQuery, manageShift, sortByRecentPhoto]);

  const showPratoDia = catalogSubView === 'todos' || catalogSubView === 'prato_dia';
  const showForm = catalogSubView === 'todos' || catalogSubView === 'novo';
  const showList = catalogSubView === 'todos' || catalogSubView === 'itens';

  return (
    <div className="space-y-4 font-brand-sans min-w-0 max-w-full">
      {/* Panoramic Subsection Switcher (Cardápio — 8 Symmetrical Buttons: 2x4 Mobile · 4x2 Desktop) */}
      <SubsectionJumpBar
        title="Cardápio"
        activeId={catalogSubView}
        allowCollapseActive
        onSelect={(id) =>
          setCatalogSubView(
            id as 'itens' | 'farofa_sub' | 'pausar' | 'prato_dia' | 'novo' | 'enquadrar' | 'galeria' | 'todos' | ''
          )
        }
        items={[
          {
            id: 'prato_dia',
            label: 'Prato do Dia',
            count: pratoDiaSchedules.filter((s) => s.active).length,
          },
          { id: 'itens', label: 'Lista & Estoque', count: menuItems.length },
          { id: 'farofa_sub', label: 'Linha FAROFA SUB', count: 12 },
          {
            id: 'pausar',
            label: 'Pausar em Falta',
            count: pausedCount,
            tone: 'alert',
          },
          {
            id: 'novo',
            label: editingItem ? 'Editando Item' : 'Novo Item',
          },
          { id: 'enquadrar', label: 'Fotos & Lote WebP' },
          { id: 'galeria', label: 'Galeria' },
          { id: 'todos', label: 'Ver Tudo' },
        ]}
      />

      {catalogSubView === 'galeria' && (
        <Suspense
          fallback={
            <div className="rounded-xl border border-[#2D1C15]/12 bg-[#FFFFFF] p-6 text-center text-xs text-[#6B4D3E]">
              Carregando Galeria Oficial...
            </div>
          }
        >
          <UnifiedMediaGallery
            menuItems={menuItems}
            pratoDiaSchedules={pratoDiaSchedules}
            onOpenPhotoStudio={() => setCatalogSubView('enquadrar')}
          />
        </Suspense>
      )}

      {catalogSubView === 'farofa_sub' && (
        <Suspense
          fallback={
            <div className="rounded-xl border border-[#2D1C15]/12 bg-[#FFFFFF] p-6 text-center text-xs text-[#6B4D3E]">
              Carregando catálogo FAROFA SUB...
            </div>
          }
        >
          <FarofaSubCatalogPanel
            menuItems={menuItems}
            onAddedToMenu={(itemName) =>
              setMsg(
                `${itemName} salvo no catálogo (pausado até incluir foto real e ativar).`
              )
            }
          />
        </Suspense>
      )}

      {/* Streamlined 2-Tab Admin Photo Studio: Recorte Pratos (1:1 · 4:3 · 9:16) & Lote WebP 1200px + ZIP */}
      {catalogSubView === 'enquadrar' && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D1C15]/10 pb-2.5">
            <div>
              <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide uppercase flex items-center gap-1.5">
                <Crop className="w-4 h-4 text-[#3E482A]" />
                <span>Estúdio de Fotos do Cardápio</span>
              </h3>
              <p className="text-xs text-[#6B4D3E]">
                Recorte 1 prato por vez com visualização Original × Otimizada ou otimize várias fotos em lote (WebP 1200px + ZIP).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Modo do estúdio de fotos"
                className="inline-flex flex-wrap gap-1 p-1 rounded-[8px] bg-[#EFE6D8] border border-[#2D1C15]/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={cropStudioEngine === 'recorte_pratos'}
                  onClick={() => setCropStudioEngine('recorte_pratos')}
                  className={`min-h-[34px] px-3 rounded-[6px] text-[11px] font-bold uppercase tracking-wider transition-all ${
                    cropStudioEngine === 'recorte_pratos'
                      ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
                      : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                  }`}
                >
                  Recorte Pratos (1:1 · 4:3 · 9:16)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={cropStudioEngine === 'lote'}
                  onClick={() => setCropStudioEngine('lote')}
                  className={`min-h-[34px] px-3 rounded-[6px] text-[11px] font-bold uppercase tracking-wider transition-all ${
                    cropStudioEngine === 'lote'
                      ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
                      : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                  }`}
                >
                  Lote WebP 1200px + ZIP
                </button>
              </div>
              {cropStudioEngine === 'recorte_pratos' && (
                <select
                  value={studioTargetItemId || pratoDoDia?.id || menuItems[0]?.id || ''}
                  onChange={(e) => setStudioTargetItemId(e.target.value)}
                  aria-label="Selecionar prato para receber a foto enquadrada"
                  className="min-h-[36px] px-3 rounded-[6px] bg-[#FAF6EA] border border-[#2D1C15]/16 text-xs font-bold text-[#2D1C15]"
                >
                  {menuItems.map((m) => (
                    <option key={m.id} value={m.id}>
                      Aplicar em: {m.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          {(() => {
            const targetDish =
              menuItems.find((m) => m.id === (studioTargetItemId || pratoDoDia?.id)) ||
              menuItems[0];
            const studioPresets = menuItems.slice(0, 6).map((m) => ({
              id: m.id,
              label: m.name,
              src: m.image,
              priceLabel: formatBRL(m.price),
            }));
            return (
              <Suspense
                fallback={
                  <p className="text-xs text-[#6B4D3E] py-4">
                    Carregando estúdio de fotos...
                  </p>
                }
              >
                {cropStudioEngine === 'recorte_pratos' ? (
                  <AdminDishImageCropper
                    initialImageSrc={targetDish?.image || '/assets/cropped/card_almoco.webp'}
                    dishName={targetDish?.name || 'Prato do Cardápio'}
                    dishPresets={studioPresets}
                    saveLabel={
                      targetDish
                        ? `Salvar Foto em "${targetDish.name}" (Firestore)`
                        : 'Salvar no Firestore'
                    }
                    onSaveToFirestore={async (dataUrl, meta) => {
                      if (!targetDish) return;
                      await saveMenuItem(
                        { ...targetDish, image: dataUrl },
                        buildImageAudit(true)
                      );
                      setMsg(
                        `Foto de "${targetDish.name}" recortada (${meta.preset.shortLabel} · ${meta.width}×${meta.height}px · WebP · ~${meta.approxKb} KB) e salva no Firestore!`
                      );
                    }}
                  />
                ) : (
                  <BatchImageProcessor
                    presetImages={menuItems.map((m) => ({
                      id: m.id,
                      label: m.name,
                      src: m.image,
                    }))}
                    defaultPrefix="farofa-cardapio"
                    onApplyBatchToMenu={async (entries) => {
                      let saved = 0;
                      for (const entry of entries) {
                        const dish = menuItems.find((m) => m.id === entry.dishId);
                        if (!dish) continue;
                        await saveMenuItem(
                          { ...dish, image: entry.dataUrl },
                          buildImageAudit(true)
                        );
                        saved += 1;
                      }
                      if (saved > 0) {
                        setMsg(
                          `${saved} ${saved === 1 ? 'foto salva' : 'fotos salvas'} em lote no Firestore (WebP · máx. ${MANAGER_UPLOAD_MAX_WIDTH_PX}px)!`
                        );
                      }
                      return saved;
                    }}
                  />
                )}
              </Suspense>
            );
          })()}
        </div>
      )}

      {/* Dedicated 1-Tap Out-of-Stock Quick Pause View */}
      {catalogSubView === 'pausar' && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div>
            <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide uppercase">
              Pausar ou Reativar Itens em Falta
            </h3>
            <p className="text-xs text-[#6B4D3E]">
              Toque em qualquer prato, guarnição, arroz, porção ou bebida para esconder da vitrine imediatamente quando zerar na cozinha.
            </p>
          </div>
          <QuickPauseMenuPanel
            menuItems={menuItems}
            siteCms={siteCms}
            currentUserUid={currentActor?.uid}
            onItemReactivated={onNotifyItemReactivated}
          />
        </div>
      )}

      {/* Prato do Dia Dedicated Spotlight Editor */}
      {showPratoDia && pratoDoDia && (
        <div
          id="admin-prato-dia-hub"
          className="scroll-mt-24 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 flex flex-col sm:flex-row items-center gap-4 shadow-[0_2px_8px_rgba(45,28,21,0.03)]"
        >
          <button
            type="button"
            onClick={() =>
              setCatalogPreviewTarget({
                title: pratoDoDia.name,
                description: pratoDoDia.description,
                price: pratoDoDia.price,
                image: pratoDoDia.image,
                promoBadge: pratoDoDia.promoBadge,
                contextLabel: 'Prato do Dia · Padrão / Avulso',
                onChangePhoto: () => {
                  setCatalogCropTarget('prato-dia');
                  setCatalogCropModalSrc(pratoDoDia.image);
                },
              })
            }
            title="Toque para pré-visualizar a foto em tamanho maior"
            aria-label={`Pré-visualizar foto de ${pratoDoDia.name}`}
            className="group relative w-28 h-28 rounded-lg overflow-hidden border border-[#2D1C15]/15 bg-[#F8F2EA] shrink-0 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3E482A]"
          >
            <img
              src={pratoDoDia.image}
              alt={pratoDoDia.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            />
            <span
              aria-hidden="true"
              className="absolute right-1.5 bottom-1.5 w-6 h-6 rounded-[4px] bg-[#2D1C15]/75 text-[#FAF6EA] flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </span>
          </button>
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 text-[#3E482A] text-[10px] font-bold uppercase tracking-wider">
              <ChefHat className="w-3 h-3" />
              <span>Gestão Especial · Prato do Dia (Padrão / Avulso)</span>
            </div>
            <h3 className="font-brand-impact text-xl text-[#2D1C15] tracking-wide">
              {pratoDoDia.name} — <span className="font-price">{formatBRL(pratoDoDia.price)}</span>
            </h3>
            <p className="text-xs text-[#6B4D3E]">{pratoDoDia.description}</p>
            {pratoDoDia.imageUpdatedAt !== undefined && pratoDoDia.imageUpdatedAt !== null && (
              <p className="text-[11px] text-[#6B4D3E] inline-flex items-center gap-1 justify-center sm:justify-start">
                <Clock className="w-3 h-3 text-[#3E482A] shrink-0" />
                <span>
                  Último ajuste da foto:{' '}
                  <strong className="text-[#2D1C15]">
                    {formatImageAuditTimestamp(pratoDoDia.imageUpdatedAt)}
                  </strong>
                  {pratoDoDia.imageUpdatedByName ? ` · ${pratoDoDia.imageUpdatedByName}` : ''}
                  {pratoDoDia.imageUpdatedByUid
                    ? ` (ID ${pratoDoDia.imageUpdatedByUid.slice(0, 8)})`
                    : ''}
                </span>
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <label className="px-3 py-1.5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-semibold text-xs uppercase tracking-wider cursor-pointer inline-flex items-center gap-1.5 hover:brightness-110">
                <Camera className="w-3.5 h-3.5" />
                <span>Tirar Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0], 'prato-dia')}
                />
              </label>

              <label className="px-3 py-1.5 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#2D1C15] font-semibold text-xs uppercase tracking-wider cursor-pointer inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Carregar Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0], 'prato-dia')}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setCatalogCropTarget('prato-dia');
                  setCatalogCropModalSrc(pratoDoDia.image);
                }}
                className="px-3 py-1.5 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] font-semibold text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Enquadrar (1:1 · 4:3 · 9:16)</span>
              </button>

              <button
                type="button"
                onClick={handleRestoreSilhouette}
                className="px-3 py-1.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#6B4D3E] hover:text-[#2D1C15] font-semibold text-xs uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar Silhueta</span>
              </button>

              <button
                type="button"
                onClick={() => startEdit(pratoDoDia)}
                className="px-3 py-1.5 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] font-semibold text-xs uppercase tracking-wider"
              >
                Editar Texto / Preço
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prato do Dia Scheduler (Semana Inteira Seg-Dom + Período Avançado) */}
      {showPratoDia && (
        <AdminPratoDiaSchedule
          schedules={pratoDiaSchedules}
          menuItems={menuItems}
        />
      )}

      {msg && (
        <div className="bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] rounded-xl px-3.5 py-2 text-xs font-bold">
          {msg}
        </div>
      )}

      {(showForm || showList) && (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 min-w-0 max-w-full">
        {/* Item Form */}
        {showForm && (
        <form
          ref={formRef}
          onSubmit={handleSaveItem}
          className={`${showList ? 'xl:col-span-5' : 'xl:col-span-12 max-w-3xl'} min-w-0 w-full bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3 sm:p-4 space-y-3 h-fit shadow-[0_2px_8px_rgba(45,28,21,0.03)]`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-brand-impact text-base text-[#2D1C15] tracking-wide uppercase">
              {editingItem ? `Editando: ${editingItem.name}` : 'Novo Item do Cardápio'}
            </h3>
            {editingItem && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                Cancelar Edição
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const val = e.target.value as 'prato' | 'porcao' | 'bebida';
                  setCategory(val);
                  if (val === 'porcao') setSubCategory('proteinas');
                  if (val === 'bebida') setSubCategory('latas-350ml');
                  if (val === 'prato') setSubCategory('bovino');
                }}
                className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
              >
                <option value="prato">Prato Feito</option>
                <option value="porcao">Porção / Adicional</option>
                <option value="bebida">Bebida</option>
              </select>
            </div>

            {category === 'porcao' ? (
              <div>
                <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                  Subcategoria
                </label>
                <select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
                >
                  <option value="proteinas">Proteínas</option>
                  <option value="fritas">Fritas e vegetais</option>
                  <option value="adicionais">Adicionais</option>
                </select>
              </div>
            ) : category === 'bebida' ? (
              <div>
                <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                  Grupo de Bebida
                </label>
                <select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
                >
                  <option value="latas-350ml">Latas de 350 ml</option>
                  <option value="garrafas-2l">Garrafas de 2 litros</option>
                  <option value="sucos-500ml">Sucos 500 ml</option>
                  <option value="outras-bebidas">Outras bebidas</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                  Carrossel / Proteína
                </label>
                <select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
                >
                  <option value="bovino">Carnes Bovinas</option>
                  <option value="frango">Carnes de Frango</option>
                  <option value="peixe">Peixe</option>
                  <option value="prato-do-dia">Prato do Dia (Topo)</option>
                  <option value="outro">Outras Opções</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Nome do Item *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: FEIJOADA COMPLETA"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Descrição / Detalhes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva prato, arroz, feijão e guarnição"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] resize-none"
            />
          </div>

          <PromoBadgeField
            value={promoBadge}
            onChange={setPromoBadge}
            compact
          />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Preço (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] font-price"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Qtd Atual · Almoço (Seg–Sáb)
              </label>
              <input
                type="number"
                min={0}
                value={quantityStr}
                onChange={(e) => setQuantityStr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] font-price"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-[#6B4D3E] mb-1">
                Cota Diária Almoço
              </label>
              <input
                type="number"
                min={0}
                placeholder="30"
                value={lunchDailyLimitStr}
                onChange={(e) => setLunchDailyLimitStr(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] font-price"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[#6B4D3E] mb-1">
                Qtd Domingo (Agend.)
              </label>
              <input
                type="number"
                min={0}
                placeholder="Igual Almoço"
                value={sundayQuantityStr}
                onChange={(e) => setSundayQuantityStr(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] font-price"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[#6B4D3E] mb-1">
                Cota Domingo
              </label>
              <input
                type="number"
                min={0}
                placeholder="20"
                value={sundayDailyLimitStr}
                onChange={(e) => setSundayDailyLimitStr(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15] font-price"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-0.5">
            <label className="flex items-center gap-2 text-xs text-[#2D1C15] cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-[#3E482A] w-4 h-4"
              />
              <span>Disponível para clientes</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-[#2D1C15] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isSpecial}
                onChange={(e) => setIsSpecial(e.target.checked)}
                className="accent-[#3E482A] w-4 h-4"
              />
              <span>Destaque (Prato do Dia)</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-[#6B4D3E]">
              Imagem (Pré-processamento máx. {MANAGER_UPLOAD_MAX_WIDTH_PX}px · Câmera ou URL)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCatalogPreviewTarget({
                    title: name.trim() || 'Item do Cardápio',
                    description: description.trim(),
                    price: parseBoundedCurrency(priceStr, 0, 5000) ?? 0,
                    image: imageUrl || '/assets/cropped/card_almoco.webp',
                    promoBadge: promoBadge.trim(),
                    contextLabel: editingItem ? 'Editando item' : 'Novo item',
                  })
                }
                title="Toque para pré-visualizar em tamanho maior"
                aria-label="Pré-visualizar imagem selecionada"
                className="group relative w-12 h-12 rounded-none overflow-hidden border border-[#2D1C15]/15 bg-[#F8F2EA] shrink-0 cursor-zoom-in"
              >
                <img
                  src={imageUrl || '/assets/cropped/card_almoco.webp'}
                  alt="Preview"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-0.5 bottom-0.5 w-4 h-4 rounded-[2px] bg-[#2D1C15]/75 text-[#FAF6EA] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ZoomIn className="w-2.5 h-2.5" />
                </span>
              </button>
              <label className="min-h-[44px] px-2.5 py-2 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" />
                <span>{processingUpload ? 'Otimizando...' : 'Arquivo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={processingUpload}
                  className="hidden"
                  onChange={(e) => {
                    void handlePhotoUpload(e.target.files?.[0], 'form');
                    e.target.value = '';
                  }}
                />
              </label>
              <label className="min-h-[44px] px-2.5 py-2 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" />
                <span>Câmera</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={processingUpload}
                  className="hidden"
                  onChange={(e) => {
                    void handlePhotoUpload(e.target.files?.[0], 'form');
                    e.target.value = '';
                  }}
                />
              </label>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setCatalogCropTarget('form');
                    setCatalogCropModalSrc(imageUrl);
                  }}
                  className="min-h-[44px] px-2.5 py-2 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/25 hover:bg-[#E2ECDD] text-[#3E482A] text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Recortar &amp; Prévia</span>
                </button>
              )}
            </div>

            {uploadPreprocessInfo && (
              <div
                role={
                  uploadPreprocessInfo.aspectValidation.severity === 'warning'
                    ? 'alert'
                    : 'status'
                }
                className={`rounded-lg p-2.5 text-[11px] space-y-2 border ${
                  uploadPreprocessInfo.aspectValidation.severity === 'warning'
                    ? 'bg-[#FFF8E6] border-[#F0B41E] text-[#2D1C15]'
                    : 'bg-[#EEF3EB] border-[#3E482A]/25 text-[#3E482A]'
                }`}
              >
                <div className="flex items-start gap-2">
                  {uploadPreprocessInfo.aspectValidation.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-[#9A6E00] shrink-0 mt-0.5" />
                  ) : (
                    <Check className="w-4 h-4 text-[#3E482A] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-bold leading-snug">
                      {uploadPreprocessInfo.aspectValidation.severity === 'warning'
                        ? `Proporção fora do padrão mobile (${uploadPreprocessInfo.aspectValidation.actualRatioLabel} · ideal ${uploadPreprocessInfo.aspectValidation.expectedLabel})`
                        : `Imagem otimizada e compatível (${uploadPreprocessInfo.aspectValidation.actualRatioLabel})`}
                    </p>
                    <p className="text-[10.5px] leading-snug text-[#6B4D3E]">
                      {uploadPreprocessInfo.aspectValidation.message}
                    </p>
                    <p className="text-[10px] font-mono text-[#6B4D3E]/90 pt-0.5">
                      Canvas: {uploadPreprocessInfo.processedWidth}×{uploadPreprocessInfo.processedHeight}px
                      {' · '}
                      {Math.max(1, Math.round(uploadPreprocessInfo.processedBytes / 1024))} KB
                      {uploadPreprocessInfo.wasResized
                        ? ` (reduzido de ${uploadPreprocessInfo.originalWidth}×${uploadPreprocessInfo.originalHeight}px)`
                        : ''}
                      {uploadPreprocessInfo.savingsPercent > 0
                        ? ` · -${uploadPreprocessInfo.savingsPercent}% banda`
                        : ''}
                    </p>
                  </div>
                </div>
                {uploadPreprocessInfo.aspectValidation.suggestCropper && (
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogCropTarget('form');
                      setCatalogCropModalSrc(imageUrl || uploadPreprocessInfo.dataUrl);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#2D1C15] hover:bg-[#3E2A20] text-[#F0B41E] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Crop className="w-3.5 h-3.5 shrink-0" />
                    <span>Abrir Recortador (Cropper) antes de salvar</span>
                  </button>
                )}
              </div>
            )}

            {originalUploadPreviewUrl && uploadPreprocessInfo && (
              <OriginalVsOptimizedPreview
                originalSrc={originalUploadPreviewUrl}
                optimizedSrc={imageUrl || uploadPreprocessInfo.dataUrl}
                originalMeta={{
                  width: uploadPreprocessInfo.originalWidth,
                  height: uploadPreprocessInfo.originalHeight,
                  bytesOrKbLabel: `${Math.max(1, Math.round(uploadPreprocessInfo.originalBytes / 1024))} KB`,
                }}
                optimizedMeta={{
                  width: uploadPreprocessInfo.processedWidth,
                  height: uploadPreprocessInfo.processedHeight,
                  bytesOrKbLabel: `${Math.max(1, Math.round(uploadPreprocessInfo.processedBytes / 1024))} KB`,
                  formatLabel: uploadPreprocessInfo.mimeType.includes('webp') ? 'WebP' : 'JPEG',
                }}
                savingsPercent={uploadPreprocessInfo.savingsPercent}
                aspectValidation={uploadPreprocessInfo.aspectValidation}
                title="Qualidade Visual · Original vs. Otimizada (antes do Firestore)"
                onOpenCropper={() => {
                  setCatalogCropTarget('form');
                  setCatalogCropModalSrc(originalUploadPreviewUrl || imageUrl);
                }}
              />
            )}

            {editingItem?.imageUpdatedAt !== undefined && editingItem?.imageUpdatedAt !== null && (
              <p className="text-[10.5px] text-[#6B4D3E] inline-flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#3E482A] shrink-0" />
                <span>
                  Histórico da foto: {formatImageAuditTimestamp(editingItem.imageUpdatedAt)}
                  {editingItem.imageUpdatedByName ? ` · ${editingItem.imageUpdatedByName}` : ''}
                  {editingItem.imageUpdatedByUid
                    ? ` (ID ${editingItem.imageUpdatedByUid.slice(0, 8)})`
                    : ''}
                </span>
              </p>
            )}

            <input
              type="text"
              value={imageUrl}
              onChange={(e) => {
                setImageUrl(e.target.value);
                setImageDirty(true);
              }}
              placeholder="/assets/..."
              className="w-full px-3 py-1.5 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[11px] text-[#6B4D3E]"
            />
          </div>

          {confirmSaveAspectWarning &&
            uploadPreprocessInfo?.aspectValidation.severity === 'warning' && (
              <div
                role="alert"
                className="rounded-lg bg-[#FFF8E6] border border-[#F0B41E] p-3 space-y-2 text-xs text-[#2D1C15]"
              >
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-[#9A6E00] shrink-0" />
                  <span>Confirmar envio sem recortar a foto?</span>
                </p>
                <p className="text-[11px] text-[#6B4D3E]">
                  A proporção atual ({uploadPreprocessInfo.aspectValidation.actualRatioLabel}) foge do padrão mobile ({uploadPreprocessInfo.aspectValidation.expectedLabel}). Recomendamos abrir o Recortador antes de publicar.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmSaveAspectWarning(false);
                      setCatalogCropTarget('form');
                      setCatalogCropModalSrc(imageUrl || uploadPreprocessInfo.dataUrl);
                    }}
                    className="min-h-[44px] px-2.5 rounded-[3px] bg-[#2D1C15] text-[#F0B41E] text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1"
                  >
                    <Crop className="w-3.5 h-3.5 shrink-0" />
                    <span>Recortar Agora</span>
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-2.5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider"
                  >
                    {saving ? 'Salvando...' : 'Salvar Mesmo Assim'}
                  </button>
                </div>
              </div>
            )}

          {!confirmSaveAspectWarning && (
            <button
              type="submit"
              disabled={saving}
              className="btn-quiet-primary w-full min-h-[44px] py-2.5 text-xs flex items-center justify-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving ? 'Salvando...' : editingItem ? 'Salvar Alterações' : 'Adicionar ao Cardápio'}
              </span>
            </button>
          )}
        </form>
        )}

        {/* Catalog List (Full-Width Responsive, Zero Horizontal Overflow, Natural Page Flow) */}
        {showList && (
        <div className={`${showForm ? 'xl:col-span-7' : 'xl:col-span-12'} min-w-0 w-full max-w-full overflow-hidden bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-2.5 sm:p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]`}>
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-brand-impact text-base text-[#2D1C15] tracking-wide uppercase flex items-center gap-1.5 min-w-0">
                <UtensilsCrossed className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span className="truncate">
                  Pratos & Itens Cadastrados (
                  <span className="font-price tabular-nums">{filteredItems.length}</span>)
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setSortByRecentPhoto((prev) => !prev)}
                aria-pressed={sortByRecentPhoto}
                className={`min-h-[36px] px-2.5 rounded-[6px] border text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                  sortByRecentPhoto
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#F8F2EA] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFE7DC]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{sortByRecentPhoto ? 'Foto mais recente' : 'Ordenar por foto'}</span>
              </button>
            </div>

            {/* Instant Search Bar */}
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-[#6B4D3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={catalogSearchQuery}
                onChange={(e) => setCatalogSearchQuery(e.target.value)}
                placeholder="Buscar prato, porção ou bebida..."
                aria-label="Buscar nos itens cadastrados do cardápio"
                className="w-full min-h-[38px] pl-8 pr-3 rounded-[6px] border border-[#2D1C15]/15 bg-[#FAF6EA]/70 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/70 focus:outline-none focus:border-[#3E482A] focus:bg-[#FFFFFF]"
              />
            </div>

            {/* 8 Mathematically Symmetrical Filter Buttons (2x4 mobile · 4x2 tablet/desktop · zero orphans) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                ['todos', 'prato', 'porcao', 'bebida', 'ativos', 'pausados', 'baixo', 'sem_foto'] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCat(cat)}
                  className={`w-full min-w-0 min-h-[36px] px-2 py-1 rounded-[6px] text-[10.5px] font-semibold uppercase tracking-wider flex items-center justify-center text-center transition-colors ${
                    filterCat === cat
                      ? cat === 'baixo'
                        ? 'bg-[#C4922E] text-[#FFFFFF] border border-[#C4922E]'
                        : cat === 'pausados'
                          ? 'bg-[#B91C1C] text-[#FFFFFF] border border-[#B91C1C]'
                          : 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                      : cat === 'pausados' && pausedCount > 0
                        ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FCA5A5] hover:bg-[#FEE2E2]'
                        : cat === 'sem_foto' && noUpdatedPhotoCount > 0
                          ? 'bg-[#FAF6EA] text-[#7A5404] border border-[#F0B41E]/65 hover:bg-[#FBF0CE]'
                          : 'bg-[#F8F2EA] text-[#2D1C15] border border-[#2D1C15]/12 hover:bg-[#EFE7DC]'
                  }`}
                >
                  <span className="truncate font-price tabular-nums">
                    {cat === 'todos'
                      ? `Todos (${menuItems.length})`
                      : cat === 'ativos'
                        ? `Ativos (${activeItemsCount})`
                        : cat === 'pausados'
                          ? `Em Falta (${pausedCount})`
                          : cat === 'prato'
                            ? 'Pratos'
                            : cat === 'porcao'
                              ? 'Porções'
                              : cat === 'bebida'
                                ? 'Bebidas'
                                : cat === 'sem_foto'
                                  ? `Sem Foto (${noUpdatedPhotoCount})`
                                  : `Baixo (${lowStockCount})`}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Shift Selector & 1-Click Daily Quota Reset (Compact Symmetrical Grid) */}
          <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-lg p-2.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
              Estoque por Turno
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {(['almoco', 'domingo'] as const).map((shift) => (
                <button
                  key={shift}
                  type="button"
                  onClick={() => setManageShift(shift)}
                  className={`w-full min-w-0 min-h-[36px] px-2.5 py-1 rounded-[6px] text-[11px] font-semibold uppercase tracking-wider flex items-center justify-center transition-colors ${
                    manageShift === shift
                      ? 'bg-[#2D1C15] text-[#FAF6EA] border border-[#2D1C15]'
                      : 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/14 hover:bg-[#EFE7DC]'
                  }`}
                >
                  <span className="truncate">
                    {shift === 'almoco' ? 'Almoço (Seg–Sáb)' : 'Domingo (Agend.)'}
                  </span>
                </button>
              ))}

              {confirmResetShift === manageShift ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={resettingShift}
                    onClick={() => setConfirmResetShift(null)}
                    className="w-full min-h-[36px] px-2 py-1 rounded-[6px] bg-[#FFFFFF] border border-[#2D1C15]/20 text-[10px] font-bold uppercase text-[#2D1C15] flex items-center justify-center"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={resettingShift}
                    onClick={() => handleResetShiftStock(manageShift)}
                    className="w-full min-h-[36px] px-2 py-1 rounded-[6px] bg-[#3E482A] text-[#FAF6EA] text-[10px] font-bold uppercase flex items-center justify-center truncate"
                  >
                    {resettingShift
                      ? 'Zerando...'
                      : `Reset ${getShiftShortLabel(manageShift)}`}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetShift(manageShift)}
                  className="w-full min-w-0 min-h-[36px] px-2.5 py-1 rounded-[6px] bg-[#FFFFFF] border border-[#3E482A]/35 text-[#3E482A] hover:bg-[#EEF3EB] text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Reiniciar {getShiftShortLabel(manageShift)}</span>
                </button>
              )}
            </div>
          </div>

          {/* Natural-Flow Catalog List (No Trapped Scroll Box · Overflow-Proof Rows) */}
          {filteredItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#2D1C15]/18 bg-[#FAF6EA]/60 px-4 py-6 text-center space-y-1">
              <p className="text-xs font-bold text-[#2D1C15]">
                Nenhum item encontrado neste filtro.
              </p>
              <p className="text-[11px] text-[#6B4D3E]">
                Limpe a busca ou toque em &quot;Todos&quot; para ver todo o cardápio.
              </p>
            </div>
          ) : (
          <div className="space-y-2 min-w-0">
            {filteredItems.map((item) => {
              const stockMeter = computeStockMeter(item, manageShift);
              const currentQty = stockMeter.currentQty;
              const isLow = isItemLowStockForShift(item, manageShift);
              const filledSegments = Math.min(
                10,
                Math.max(0, Math.round(stockMeter.percent / 10))
              );
              const barColorClass =
                !item.active || stockMeter.percent < 20
                  ? 'bg-red-600'
                  : stockMeter.percent < 50
                    ? 'bg-[#D99B16]'
                    : 'bg-[#3E482A]';

              const updateShiftQty = (nextValue: number) => {
                const wasOutOfStock = currentQty === 0;
                if (manageShift === 'domingo') {
                  void updateMenuItemShiftStock(item.id, { sundayQuantity: nextValue }, item);
                } else {
                  void updateMenuItemShiftStock(item.id, { quantity: nextValue }, item);
                }
                if (wasOutOfStock && nextValue > 0 && item.active !== false) {
                  onNotifyItemReactivated?.(
                    item.name,
                    `Estoque reposto para ${nextValue} un (${getShiftShortLabel(manageShift)}).`
                  );
                }
              };

              const resolvedItemImage =
                item.category === 'bebida'
                  ? resolveBeverageImage(
                      item.id,
                      item.subCategory,
                      item.image,
                      item.name
                    )
                  : item.image;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 bg-[#F8F2EA] border rounded-lg p-2.5 sm:p-3 min-w-0 max-w-full ${
                    !item.active
                      ? 'border-red-300 opacity-85'
                      : stockMeter.below20
                        ? 'border-red-400/80'
                        : 'border-[#2D1C15]/12'
                  }`}
                >
                  {/* Zone 1: Clickable Photo + Name, Price & Live Stock Meter */}
                  <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() =>
                        setCatalogPreviewTarget({
                          title: item.name,
                          description: item.description,
                          price: item.price,
                          image: resolvedItemImage,
                          promoBadge: item.promoBadge,
                          contextLabel:
                            item.id === 'prato-do-dia' || item.isSpecial
                              ? 'Prato do Dia · Cardápio'
                              : 'Cardápio Oficial',
                          onChangePhoto: () => startEdit(item),
                        })
                      }
                      title={`Pré-visualizar foto de ${item.name}`}
                      aria-label={`Pré-visualizar foto de ${item.name}`}
                      className="group relative w-12 h-12 sm:w-14 sm:h-14 rounded-[4px] overflow-hidden border border-[#2D1C15]/12 bg-[#FFFFFF] shrink-0 cursor-zoom-in"
                    >
                      <img
                        src={resolvedItemImage}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full ${
                          item.category === 'bebida' &&
                          isBeverageCutout(item.id, item.subCategory, item.name)
                            ? 'object-contain p-0.5'
                            : 'object-cover'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute right-0.5 bottom-0.5 w-4 h-4 rounded-[2px] bg-[#2D1C15]/75 text-[#FAF6EA] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ZoomIn className="w-2.5 h-2.5" />
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-[#2D1C15] leading-snug line-clamp-2 sm:truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#2D1C15] font-price tabular-nums font-bold mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>{formatBRL(item.price)}</span>
                        <span className="text-[#6B4D3E] font-normal">
                          · {getShiftShortLabel(manageShift)}: {currentQty}/{stockMeter.quota} un
                        </span>
                        {!item.active && (
                          <span className="font-brand-sans text-red-700 font-bold">
                            · Pausado
                          </span>
                        )}
                        {item.active && currentQty === 0 && (
                          <span className="font-brand-sans text-[#9A3412] font-bold">
                            · Esgotado
                          </span>
                        )}
                        {item.active && isLow && currentQty > 0 && (
                          <span className="font-brand-sans text-[#8A5A00] font-bold">
                            · Estoque baixo
                          </span>
                        )}
                      </p>

                      {/* Real-Time Colored Stock Level Bar */}
                      <div className="mt-1.5 flex items-center gap-2 max-w-[260px]">
                        <div
                          role="meter"
                          aria-label={`Nível de estoque de ${item.name}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={stockMeter.percent}
                          className="grid grid-cols-10 gap-0.5 flex-1 h-1.5"
                        >
                          {Array.from({ length: 10 }, (_, segIdx) => (
                            <span
                              key={segIdx}
                              className={`h-full rounded-[1px] transition-colors ${
                                segIdx < filledSegments
                                  ? barColorClass
                                  : 'bg-[#2D1C15]/12'
                              }`}
                            />
                          ))}
                        </div>
                        <span
                          className={`text-[10px] font-price font-extrabold tabular-nums shrink-0 ${
                            stockMeter.below20 || !item.active
                              ? 'text-red-700'
                              : stockMeter.percent < 50
                                ? 'text-[#9A6E00]'
                                : 'text-[#3E482A]'
                          }`}
                        >
                          {stockMeter.percent}%
                          {stockMeter.below20 && currentQty > 0 ? ' · <20%' : ''}
                        </span>
                      </div>

                      {item.imageUpdatedAt !== undefined && item.imageUpdatedAt !== null && (
                        <p className="text-[10px] text-[#6B4D3E]/80 truncate mt-1">
                          Foto ajustada em {formatImageAuditTimestamp(item.imageUpdatedAt)}
                          {item.imageUpdatedByName ? ` · ${item.imageUpdatedByName}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Zone 2: Cleanly Contained Stock & Item Controls (Trash Always Inside Card!) */}
                  <div className="w-full lg:w-auto min-w-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#2D1C15]/10 flex flex-col sm:flex-row sm:items-center sm:justify-between lg:justify-end gap-2">
                    {/* Stock Quick Stepper Group */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <div className="inline-flex items-center bg-[#FFFFFF] border border-[#2D1C15]/16 rounded-[4px] overflow-hidden shrink-0">
                        <button
                          type="button"
                          disabled={currentQty <= 0}
                          onClick={() => updateShiftQty(Math.max(0, currentQty - 1))}
                          aria-label={`Diminuir estoque de ${item.name}`}
                          className="w-9 h-9 flex items-center justify-center text-[#2D1C15] hover:bg-[#F8F2EA] disabled:opacity-35"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[30px] px-1 text-center font-price tabular-nums text-xs font-bold text-[#2D1C15]">
                          {currentQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateShiftQty(currentQty + 1)}
                          aria-label={`Aumentar estoque de ${item.name}`}
                          className="w-9 h-9 flex items-center justify-center bg-[#3E482A] text-[#FAF6EA] hover:brightness-110"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {item.category === 'bebida' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateShiftQty(currentQty + 12)}
                            aria-label={`Repor fardo com 12 unidades de ${item.name}`}
                            className="min-h-[36px] px-2.5 rounded-[4px] bg-[#EEF3EB] border border-[#3E482A]/30 hover:bg-[#E1EAD9] text-[11px] font-price tabular-nums font-bold text-[#3E482A]"
                          >
                            +12
                          </button>
                          <button
                            type="button"
                            onClick={() => updateShiftQty(currentQty + 24)}
                            aria-label={`Repor fardo com 24 unidades de ${item.name}`}
                            className="min-h-[36px] px-2.5 rounded-[4px] bg-[#EEF3EB] border border-[#3E482A]/30 hover:bg-[#E1EAD9] text-[11px] font-price tabular-nums font-bold text-[#3E482A]"
                          >
                            +24
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => updateShiftQty(currentQty === 0 ? 10 : 0)}
                        className="min-h-[36px] px-2.5 rounded-[4px] bg-[#FFFFFF] border border-[#2D1C15]/16 hover:bg-[#EFE7DC] text-[11px] font-semibold text-[#2D1C15] whitespace-nowrap"
                      >
                        {currentQty === 0 ? 'Repor +10' : 'Zerar'}
                      </button>
                    </div>

                    {/* Compact Icon-Only Item Actions: Câmera Avançada + Pausar/Ativar + Editar + Excluir */}
                    {confirmDeleteItemId === item.id ? (
                      <div className="flex items-center justify-end gap-1.5 shrink-0">
                        <span className="text-[11px] font-bold text-red-700 mr-0.5">
                          Excluir?
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItemId(null)}
                          aria-label={`Cancelar exclusão de ${item.name}`}
                          title="Cancelar"
                          className="w-9 h-9 rounded-[5px] bg-[#FFFFFF] border border-[#2D1C15]/20 hover:bg-[#EFE7DC] text-[#2D1C15] flex items-center justify-center shrink-0 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteMenuItem(item.id);
                            setConfirmDeleteItemId(null);
                          }}
                          aria-label={`Confirmar exclusão de ${item.name}`}
                          title="Confirmar exclusão"
                          className="w-9 h-9 rounded-[5px] bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setCameraTargetItem(item)}
                          aria-label={`Editar foto de ${item.name} com câmera avançada`}
                          title="Foto / Câmera avançada (orientação, ângulo 40° e luz)"
                          className="w-9 h-9 rounded-[5px] bg-[#FFFFFF] border border-[#3E482A]/35 text-[#3E482A] hover:bg-[#EEF3EB] flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Camera className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            const nextActive = !item.active;
                            await updateMenuItemShiftStock(
                              item.id,
                              { active: nextActive },
                              item
                            );
                            if (nextActive) {
                              onNotifyItemReactivated?.(
                                item.name,
                                `Reativado para venda (${currentQty} un em ${getShiftShortLabel(manageShift)}).`
                              );
                            }
                          }}
                          aria-label={
                            item.active
                              ? `Pausar ${item.name}`
                              : `Reativar ${item.name}`
                          }
                          title={item.active ? 'Pausar item' : 'Reativar item'}
                          className={`w-9 h-9 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                            item.active
                              ? 'bg-[#FFFFFF] border-[#DC2626]/35 hover:bg-[#FEF2F2] text-[#991B1B]'
                              : 'bg-[#3E482A] border-[#3E482A] hover:bg-[#313A20] text-[#FAF6EA]'
                          }`}
                        >
                          {item.active ? (
                            <PauseCircle className="w-4 h-4" />
                          ) : (
                            <PlayCircle className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label={`Editar dados de ${item.name}`}
                          title="Editar prato / item"
                          className="w-9 h-9 rounded-[5px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItemId(item.id)}
                          aria-label={`Excluir ${item.name}`}
                          title="Excluir item"
                          className="w-9 h-9 rounded-[5px] bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
        )}
      </div>
      )}

      {cameraTargetItem && (
        <Suspense fallback={null}>
          <GuidedDishCameraModal
            isOpen={Boolean(cameraTargetItem)}
            title={`Foto Avançada · ${cameraTargetItem.name}`}
            subtitle="Ajuste orientação, horizonte, zoom ou tire uma nova foto a 40° direto no padrão da vitrine."
            initialImageSrc={cameraTargetItem.image}
            onClose={() => setCameraTargetItem(null)}
            onConfirm={async (dataUrl, meta) => {
              const target = cameraTargetItem;
              await saveMenuItem(
                { ...target, image: dataUrl },
                buildImageAudit(true)
              );
              setMsg(
                `Foto de "${target.name}" atualizada (${meta.sizeLabel}) e publicada na vitrine!`
              );
              setCameraTargetItem(null);
            }}
          />
        </Suspense>
      )}

      {catalogCropModalSrc && (
        <Suspense fallback={null}>
          <MobileImageCropperModal
            isOpen={Boolean(catalogCropModalSrc)}
            title={
              catalogCropTarget === 'prato-dia'
                ? 'Enquadrar Foto do Prato do Dia (1:1 · 4:3 · 9:16)'
                : 'Enquadrar Foto do Cardápio (1:1 · 4:3 · 9:16)'
            }
            imageSrc={catalogCropModalSrc}
            initialAspectRatio="4:3"
            allowedRatios={['1:1', '4:3', '9:16']}
            captionTitle={
              catalogCropTarget === 'prato-dia'
                ? pratoDoDia?.name || 'Prato do Dia'
                : name.trim() || 'Item do Cardápio'
            }
            captionSubtitle="Prévia real no celular do cliente"
            confirmLabel={
              catalogCropTarget === 'prato-dia'
                ? 'Publicar Foto no Prato do Dia'
                : 'Aplicar Foto ao Item'
            }
            onConfirm={async (dataUrl, preset) => {
              if (catalogCropTarget === 'prato-dia' && pratoDoDia) {
                await saveMenuItem(
                  { ...pratoDoDia, image: dataUrl },
                  buildImageAudit(true)
                );
                setUploadPreprocessInfo(null);
                setMsg(
                  `Foto do Prato do Dia enquadrada em ${preset.shortLabel} (${preset.targetWidth}×${preset.targetHeight}px) e publicada!`
                );
                return;
              }
              setImageUrl(dataUrl);
              setImageDirty(true);
              setUploadPreprocessInfo(null);
              setConfirmSaveAspectWarning(false);
              setMsg(
                `Foto recortada em ${preset.shortLabel} (${preset.targetWidth}×${preset.targetHeight}px)! Clique em Salvar para publicar.`
              );
            }}
            onClose={() => setCatalogCropModalSrc(null)}
          />
        </Suspense>
      )}

      <PratoDiaPreviewModal
        target={catalogPreviewTarget}
        onClose={() => setCatalogPreviewTarget(null)}
      />
    </div>
  );
};

export { AdminZonesTab } from './AdminDeliveryZonesTab';

/* ============================================================================
 * 3. ADMIN SETTINGS, LOGO, COURIERS & RBAC STAFF TAB
 * ============================================================================ */
interface AdminSettingsTabProps {
  storeSettings: StoreSettings;
  couriers: Courier[];
  staffMembers: StaffMember[];
  staffInvites: StaffInvite[];
  currentUser: User | null;
  menuItems?: MenuItemRecord[];
  deliveryZones?: DeliveryZone[];
  pratoDiaSchedules?: PratoDiaSchedule[];
  orders?: CompletedOrder[];
  onNavigateTab?: (tabId: PreLaunchNavTarget) => void;
  onOpenQuickGuide?: () => void;
  onOpenBiometricModal?: () => void;
  onTriggerSync?: () => Promise<void>;
}

export interface StoreProfileAndPixFormProps {
  storeSettings: StoreSettings;
  currentUser: User | null;
}

export const StoreProfileAndPixForm: React.FC<StoreProfileAndPixFormProps> = ({
  storeSettings,
  currentUser,
}) => {
  const [form, setForm] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [pixTestAmountStr, setPixTestAmountStr] = useState('');
  const [pixQrDataUrl, setPixQrDataUrl] = useState('');
  const [copiedPixBrCode, setCopiedPixBrCode] = useState(false);
  const [pixEditingInline, setPixEditingInline] = useState(false);
  const [confirmDeletePix, setConfirmDeletePix] = useState(false);
  const [pixActionBusy, setPixActionBusy] = useState(false);

  useEffect(() => {
    setForm(storeSettings);
  }, [storeSettings]);

  const parsedPixTestAmount = useMemo(() => {
    const clean = pixTestAmountStr.replace(',', '.').replace(/[^0-9.]/g, '');
    const n = Number(clean);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  }, [pixTestAmountStr]);

  const hasPixKeyConfigured = Boolean((form.pixKey || '').trim());
  const isPixActive = form.pixEnabled !== false && hasPixKeyConfigured;

  const pixBrCodePreview = useMemo(
    () =>
      hasPixKeyConfigured
        ? buildPixBrCode({
            pixKey: form.pixKey,
            merchantName: form.pixHolder || form.storeName || DEFAULT_STORE_SETTINGS.storeName,
            merchantCity: 'RIO DE JANEIRO',
            amount: parsedPixTestAmount,
            txid: 'FAROFASUBURBANA',
            preferPhoneKey: true,
          })
        : {
            payload: '',
            normalizedKey: '',
            merchantName: '',
            merchantCity: '',
            amountFormatted: null,
          },
    [hasPixKeyConfigured, form.pixKey, form.pixHolder, form.storeName, parsedPixTestAmount]
  );

  useEffect(() => {
    if (!hasPixKeyConfigured || !pixBrCodePreview.normalizedKey || !pixBrCodePreview.payload) {
      setPixQrDataUrl('');
      return;
    }
    let active = true;
    void QRCode.toDataURL(pixBrCodePreview.payload, {
      width: 600,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#2D1C15', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setPixQrDataUrl(url);
      })
      .catch(() => {
        if (active) setPixQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [hasPixKeyConfigured, pixBrCodePreview.normalizedKey, pixBrCodePreview.payload]);

  const persistPixPatch = async (patch: Partial<StoreSettings>, successText: string) => {
    if (!currentUser) {
      setSettingsError('Sessão administrativa necessária para alterar o PIX.');
      return;
    }
    setSettingsMsg(null);
    setSettingsError(null);
    setPixActionBusy(true);
    try {
      const linkCheck = validateOfficialAppLink(form.publicAppUrl);
      const nextForm: StoreSettings = {
        ...form,
        ...patch,
        publicAppUrl: linkCheck.valid ? linkCheck.normalizedUrl : form.publicAppUrl,
      };
      await saveStoreSettings(nextForm, currentUser.uid);
      setForm(nextForm);
      setSettingsMsg(successText);
    } catch (err) {
      setSettingsError(
        err instanceof Error ? err.message : 'Não foi possível atualizar o PIX agora.'
      );
    } finally {
      setPixActionBusy(false);
    }
  };

  const handleTogglePixEnabled = async () => {
    if (!hasPixKeyConfigured) {
      setPixEditingInline(true);
      setSettingsError('Informe uma Chave PIX antes de ativar o pagamento via PIX.');
      return;
    }
    const nextEnabled = form.pixEnabled === false;
    setConfirmDeletePix(false);
    await persistPixPatch(
      { pixEnabled: nextEnabled },
      nextEnabled
        ? 'PIX reativado! O QR Code voltou a aparecer para os clientes no checkout.'
        : 'PIX desativado temporariamente! Os clientes verão apenas Dinheiro e Cartão.'
    );
  };

  const handleSaveInlinePix = async () => {
    const cleanKey = (form.pixKey || '').trim();
    const cleanHolder = (form.pixHolder || '').trim();
    const cleanBank = (form.pixBank || '').trim();
    if (!cleanKey) {
      setSettingsError('Digite a Chave PIX antes de salvar (ou use Excluir Chave PIX).');
      return;
    }
    await persistPixPatch(
      {
        pixKey: cleanKey,
        pixHolder: cleanHolder,
        pixBank: cleanBank,
        pixEnabled: form.pixEnabled !== false,
      },
      'Dados e QR Code do PIX salvos e atualizados ao vivo!'
    );
    setPixEditingInline(false);
  };

  const handleConfirmDeletePix = async () => {
    await persistPixPatch(
      {
        pixKey: '',
        pixHolder: '',
        pixBank: '',
        pixEnabled: false,
      },
      'Chave PIX excluída e opção PIX removida do checkout.'
    );
    setConfirmDeletePix(false);
    setPixEditingInline(false);
  };

  const handleRestoreDefaultPix = async () => {
    await persistPixPatch(
      {
        pixKey: DEFAULT_STORE_SETTINGS.pixKey,
        pixHolder: DEFAULT_STORE_SETTINGS.pixHolder,
        pixBank: DEFAULT_STORE_SETTINGS.pixBank,
        pixEnabled: true,
      },
      'Chave PIX padrão restaurada e reativada no checkout!'
    );
    setConfirmDeletePix(false);
    setPixEditingInline(false);
  };

  const handleCopyPixBrCode = async () => {
    if (!pixBrCodePreview.payload) return;
    try {
      await navigator.clipboard.writeText(pixBrCodePreview.payload);
    } catch {
      const el = document.createElement('textarea');
      el.value = pixBrCodePreview.payload;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedPixBrCode(true);
    window.setTimeout(() => setCopiedPixBrCode(false), 2400);
  };

  const handleDownloadPixQrPng = () => {
    if (!pixQrDataUrl) return;
    const link = document.createElement('a');
    link.href = pixQrDataUrl;
    link.download = 'qrcode-pix-pagamento-farofa-suburbana.png';
    link.click();
  };

  const publicAppUrlValidation = validateOfficialAppLink(form.publicAppUrl);
  const effectivePublicAppUrl = buildShareableStoreUrl('presentation', form.publicAppUrl);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSettingsMsg(null);
    setSettingsError(null);
    const linkCheck = validateOfficialAppLink(form.publicAppUrl);
    if (!linkCheck.valid) {
      setSettingsError(
        linkCheck.error || `O link do app precisa conter "${BRAND_ROUTE_SLUG}".`
      );
      return;
    }
    setSavingSettings(true);
    try {
      const normalizedForm: StoreSettings = {
        ...form,
        publicAppUrl: linkCheck.normalizedUrl,
      };
      await saveStoreSettings(normalizedForm, currentUser.uid);
      setForm(normalizedForm);
      setSettingsMsg('Dados cadastrais, link oficial e configurações salvos!');
    } catch (err) {
      setSettingsError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as configurações.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogoFile = async (file: File | undefined) => {
    if (!file) return;
    setSettingsMsg('Otimizando logo...');
    try {
      const result = await compressAdminImage(file, { preset: 'logo' });
      setForm((prev) => ({ ...prev, logoUrl: result.dataUrl }));
      setSettingsMsg(
        `Logo otimizada (${result.summaryLabel})! Clique em Salvar Dados Cadastrais.`
      );
    } catch (e) {
      setSettingsMsg(e instanceof Error ? e.message : 'Erro ao processar logo.');
    }
  };

  return (
      <form
        onSubmit={handleSaveSettings}
        className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)] font-brand-sans"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-brand-impact text-lg text-[#2D1C15] tracking-wide uppercase">
            Dados Cadastrais da Loja & PIX
          </h3>
          {settingsMsg && (
            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
              <Check className="w-4 h-4" /> {settingsMsg}
            </span>
          )}
          {settingsError && (
            <span className="text-xs font-bold text-red-700 flex items-center gap-1">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {settingsError}
            </span>
          )}
        </div>

        {/* Logo Editor */}
        <div className="flex flex-wrap items-center gap-3 bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3">
          <img
            src={resolveBrandLogoUrl(form.logoUrl)}
            alt="Logo atual"
            loading="lazy"
            decoding="async"
            className="w-16 h-16 rounded-full object-cover border border-[#2D1C15]/20 bg-[#FFFFFF]"
          />
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[#2D1C15]">Logo Oficial da Loja</p>
            <div className="flex flex-wrap gap-2">
              <label className="px-2.5 py-1.5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-semibold text-[11px] uppercase tracking-wider cursor-pointer inline-flex items-center gap-1 hover:brightness-110">
                <Upload className="w-3.5 h-3.5" />
                <span>Enviar Nova Logo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleLogoFile(e.target.files?.[0])}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setForm((p) => ({
                    ...p,
                    logoUrl: DEFAULT_STORE_SETTINGS.logoUrl,
                  }));
                  setSettingsMsg(
                    'Logo Oficial de Oliveira restaurada! Clique em Salvar Configurações para confirmar.'
                  );
                }}
                className="px-2.5 py-1.5 rounded-[3px] bg-[#FFFFFF] border border-[#3E482A]/35 text-[#3E482A] font-bold text-[11px] uppercase tracking-wider hover:bg-[#3E482A]/5 transition-colors"
              >
                Restaurar Logo Oficial
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Nome do Estabelecimento
            </label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Subtítulo
            </label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Horário de Funcionamento
            </label>
            <input
              type="text"
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Endereço Completo
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Instagram
            </label>
            <input
              type="text"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              WhatsApp (Exibição)
            </label>
            <input
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] font-price"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              WhatsApp (Link DDI+DDD+Num)
            </label>
            <input
              type="text"
              value={form.whatsappDigits}
              onChange={(e) => setForm({ ...form, whatsappDigits: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] font-price"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Chave PIX
            </label>
            <input
              type="text"
              value={form.pixKey}
              onChange={(e) => setForm({ ...form, pixKey: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Titular PIX
            </label>
            <input
              type="text"
              value={form.pixHolder}
              onChange={(e) => setForm({ ...form, pixHolder: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
              Banco PIX
            </label>
            <input
              type="text"
              value={form.pixBank}
              onChange={(e) => setForm({ ...form, pixBank: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Taxa Padrão (R$)
              </label>
              <input
                type="number"
                step="0.5"
                value={form.defaultDeliveryFee}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultDeliveryFee: Number(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] font-price"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Meta/Dia
              </label>
              <input
                type="number"
                value={form.dailyCapacityTarget}
                onChange={(e) =>
                  setForm({
                    ...form,
                    dailyCapacityTarget: Number(e.target.value) || 180,
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#F8F2EA] border border-[#2D1C15]/15 text-[#2D1C15] font-price"
              />
            </div>
          </div>
        </div>

        {/* Conferência, Edição, Desativação e Exclusão do QR Code PIX de Pagamento */}
        <div
          id="admin-pix-qrcode-card"
          className={`scroll-mt-24 rounded-xl p-4 space-y-3.5 border transition-colors ${
            isPixActive
              ? 'bg-[#FDF7ED] border-[#3E482A]/30'
              : 'bg-[#F8F2EA] border-[#2D1C15]/20'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  isPixActive
                    ? 'bg-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#2D1C15]/15 text-[#4F362B]'
                }`}
              >
                <QrCode className={`w-4.5 h-4.5 ${isPixActive ? 'text-[#F0B41E]' : 'text-[#4F362B]'}`} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-[#2D1C15] uppercase tracking-wide">
                  QR Code do PIX de Pagamento · Gestão Completa
                </p>
                <p className="text-[11px] text-[#6B4D3E]">
                  Confira pela câmera do banco, edite a chave, desative temporariamente ou exclua a qualquer hora.
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] text-[11px] font-bold uppercase tracking-wider border ${
                isPixActive
                  ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
                  : hasPixKeyConfigured
                    ? 'bg-[#FBF3DC] border-[#9A6B10]/30 text-[#7A5308]'
                    : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isPixActive
                  ? 'PIX Ativo no Checkout'
                  : hasPixKeyConfigured
                    ? 'PIX Desativado'
                    : 'Chave PIX Excluída'}
              </span>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div className="bg-[#FFFFFF] border border-[#2D1C15]/16 rounded-xl p-2.5 shadow-2xs shrink-0 relative">
              {pixQrDataUrl ? (
                <img
                  src={pixQrDataUrl}
                  alt={`QR Code PIX de pagamento — ${form.pixHolder || 'Loja'} (${form.pixBank || 'Banco'})`}
                  className={`w-40 h-40 object-contain block transition-opacity ${
                    isPixActive ? 'opacity-100' : 'opacity-45 grayscale'
                  }`}
                />
              ) : (
                <div className="w-40 h-40 flex flex-col items-center justify-center gap-1.5 text-xs text-[#6B4D3E] text-center px-3">
                  <QrCode className="w-7 h-7 text-[#6B4D3E]/50" />
                  <span className="font-semibold">
                    Nenhuma chave PIX ativa cadastrada.
                  </span>
                </div>
              )}
              {hasPixKeyConfigured && !isPixActive && (
                <div className="mt-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-[#7A5308]">
                  Oculto para clientes
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 w-full space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-3">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Titular Recebedor
                  </span>
                  <span className="font-extrabold text-[#2D1C15]">
                    {form.pixHolder?.trim() || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Banco / Instituição
                  </span>
                  <span className="font-extrabold text-[#3E482A]">
                    {form.pixBank?.trim() || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Chave PIX (EMVCo BACEN)
                  </span>
                  <span className="font-mono font-bold text-[#2D1C15] tabular-nums break-all">
                    {pixBrCodePreview.normalizedKey || 'Sem chave cadastrada'}
                  </span>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B4D3E] mb-0.5">
                    Valor de teste (opcional R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={pixTestAmountStr}
                    onChange={(e) => setPixTestAmountStr(e.target.value)}
                    disabled={!hasPixKeyConfigured}
                    placeholder="Livre (ex: 24,99)"
                    className="w-full min-h-[34px] px-2.5 py-1 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs font-mono text-[#2D1C15] disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Edição rápida inline dos dados PIX */}
              {pixEditingInline && (
                <div className="bg-[#FFFFFF] border border-[#3E482A]/30 rounded-lg p-3 space-y-2.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                    Editar Dados do PIX de Pagamento
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B4D3E] mb-1">
                        Chave PIX
                      </label>
                      <input
                        type="text"
                        value={form.pixKey}
                        onChange={(e) => setForm((p) => ({ ...p, pixKey: e.target.value }))}
                        placeholder="Celular, CPF, CNPJ ou e-mail"
                        className="w-full min-h-[38px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B4D3E] mb-1">
                        Titular da Conta
                      </label>
                      <input
                        type="text"
                        value={form.pixHolder}
                        onChange={(e) => setForm((p) => ({ ...p, pixHolder: e.target.value }))}
                        placeholder="Nome do titular"
                        className="w-full min-h-[38px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B4D3E] mb-1">
                        Banco
                      </label>
                      <input
                        type="text"
                        value={form.pixBank}
                        onChange={(e) => setForm((p) => ({ ...p, pixBank: e.target.value }))}
                        placeholder="Ex: Bradesco"
                        className="w-full min-h-[38px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/15 text-xs text-[#2D1C15]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={pixActionBusy}
                      onClick={() => void handleSaveInlinePix()}
                      className="min-h-[40px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{pixActionBusy ? 'Salvando...' : 'Salvar PIX Agora'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={pixActionBusy}
                      onClick={() => {
                        setForm(storeSettings);
                        setPixEditingInline(false);
                      }}
                      className="min-h-[40px] px-3 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Confirmação calma de exclusão */}
              {confirmDeletePix && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-2">
                  <p className="text-xs font-bold text-red-900">
                    Confirmar exclusão da Chave PIX?
                  </p>
                  <p className="text-[11px] text-red-800 leading-snug">
                    A chave, o titular e o QR Code serão removidos imediatamente e a opção PIX deixará de aparecer no checkout dos clientes até você cadastrar uma nova chave.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={pixActionBusy}
                      onClick={() => void handleConfirmDeletePix()}
                      className="min-h-[40px] px-3 rounded-[3px] bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{pixActionBusy ? 'Excluindo...' : 'Sim, Excluir PIX'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={pixActionBusy}
                      onClick={() => setConfirmDeletePix(false)}
                      className="min-h-[40px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#F8F2EA] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                    >
                      <span>Manter Chave</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Grade simétrica de ações do PIX */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={pixActionBusy}
                  onClick={() => {
                    setConfirmDeletePix(false);
                    setPixEditingInline((v) => !v);
                  }}
                  className="min-h-[42px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>{hasPixKeyConfigured ? 'Editar Dados PIX' : 'Cadastrar Chave PIX'}</span>
                </button>

                {hasPixKeyConfigured ? (
                  <button
                    type="button"
                    disabled={pixActionBusy}
                    onClick={() => void handleTogglePixEnabled()}
                    className={`min-h-[42px] px-3 rounded-[3px] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 border transition-colors ${
                      isPixActive
                        ? 'bg-[#FBF3DC] hover:bg-[#F5E6BC] border-[#9A6B10]/30 text-[#7A5308]'
                        : 'bg-[#3E482A] hover:brightness-110 border-[#3E482A] text-[#FAF6EA]'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{isPixActive ? 'Desativar PIX' : 'Reativar PIX'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={pixActionBusy}
                    onClick={() => void handleRestoreDefaultPix()}
                    className="min-h-[42px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restaurar PIX Padrão</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyPixBrCode()}
                  disabled={!pixBrCodePreview.normalizedKey}
                  className={`min-h-[42px] px-3 rounded-[3px] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 ${
                    copiedPixBrCode
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E]'
                  }`}
                >
                  {copiedPixBrCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copiedPixBrCode ? 'Copia e Cola Copiado' : 'Copiar Copia e Cola'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPixQrPng}
                  disabled={!pixQrDataUrl}
                  className="min-h-[42px] px-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EFE7DC] disabled:opacity-45 border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>Baixar QR PIX (PNG)</span>
                </button>
              </div>

              {hasPixKeyConfigured && !confirmDeletePix && (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    disabled={pixActionBusy}
                    onClick={() => {
                      setPixEditingInline(false);
                      setConfirmDeletePix(true);
                    }}
                    className="min-h-[36px] px-3 rounded-[3px] bg-transparent hover:bg-red-50 border border-red-200/80 text-red-700 text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir Chave PIX</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Link Oficial do App (Obrigatório conter farofasuburbana) */}
        <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-[#2D1C15] uppercase inline-flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Link Oficial do App (deve conter &ldquo;{BRAND_ROUTE_SLUG}&rdquo;)</span>
              </p>
              <p className="text-[11px] text-[#4F362B]">
                Este endereço é usado automaticamente em <strong>Compartilhar (WhatsApp e outras plataformas)</strong>, nos QR Codes do Kit de Divulgação e no Painel do Desenvolvedor.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({
                    ...prev,
                    publicAppUrl: buildShareableStoreUrl('presentation'),
                  }));
                  setSettingsError(null);
                }}
                className="min-h-[34px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/18 hover:bg-[#EFE7DC] text-[#2D1C15] text-[10px] font-bold uppercase tracking-wider"
              >
                Link Gratuito Atual
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({
                    ...prev,
                    publicAppUrl: `https://${OFFICIAL_CUSTOM_DOMAIN}`,
                  }));
                  setSettingsError(null);
                }}
                className="min-h-[34px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#3E482A]/35 hover:bg-[#3E482A]/10 text-[#3E482A] text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1"
              >
                <Globe className="w-3 h-3" />
                <span>{OFFICIAL_CUSTOM_DOMAIN}</span>
              </button>
              {form.publicAppUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({ ...prev, publicAppUrl: '' }));
                    setSettingsError(null);
                  }}
                  className="min-h-[34px] px-2.5 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#6B4D3E] text-[10px] font-bold uppercase tracking-wider"
                >
                  Automático
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="url"
              value={form.publicAppUrl || ''}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, publicAppUrl: e.target.value }));
                setSettingsError(null);
              }}
              placeholder={buildShareableStoreUrl('presentation')}
              className="flex-1 min-w-[220px] min-h-[42px] px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/18 text-xs font-mono text-[#2D1C15]"
            />
            {!publicAppUrlValidation.valid && (form.publicAppUrl || '').trim() && (
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({
                    ...prev,
                    publicAppUrl: ensureFarofaInAppLink(prev.publicAppUrl || ''),
                  }));
                  setSettingsError(null);
                }}
                className="min-h-[42px] px-3 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider hover:brightness-110"
              >
                Incluir /{BRAND_ROUTE_SLUG}
              </button>
            )}
          </div>

          {!publicAppUrlValidation.valid ? (
            <p className="text-[11px] font-bold text-red-700 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{publicAppUrlValidation.error}</span>
            </p>
          ) : (
            <p className="text-[11px] text-[#3E482A] font-semibold break-all">
              Link ativo em todo o app:{' '}
              <span className="font-mono font-bold text-[#2D1C15]">
                {effectivePublicAppUrl}
              </span>
            </p>
          )}
        </div>

        {/* Acesso do Dono da Loja (Número Único da Loja/PIX & E-mails Vinculados ao ADM) */}
        <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-[#2D1C15] uppercase">
                Número Único da Loja, PIX e Dono (Acesso ADM por E-mails Associados)
              </p>
              <p className="text-[11px] text-[#6B4D3E]">
                O número da loja é o mesmo do PIX e do dono. Todas as contas de e-mail associadas a este número abaixo recebem acesso completo ao painel de Administrador (ADM) pelo login Google.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const rawDigits = (
                  form.ownerPhone ||
                  form.whatsappDigits ||
                  form.pixKey ||
                  '21991719686'
                ).replace(/\D/g, '');
                const local11 =
                  rawDigits.startsWith('55') && rawDigits.length >= 12
                    ? rawDigits.slice(2)
                    : rawDigits || '21991719686';
                const withDdi = local11.startsWith('55') ? local11 : `55${local11}`;
                const formatted =
                  local11.length === 11
                    ? `(${local11.slice(0, 2)}) ${local11.slice(2, 7)}-${local11.slice(7)}`
                    : form.whatsapp;
                setForm({
                  ...form,
                  ownerPhone: local11,
                  whatsappDigits: withDdi,
                  whatsapp: formatted,
                  pixKey: local11,
                });
                setSettingsMsg(
                  `Número ${local11} sincronizado como WhatsApp da Loja, Chave PIX e Telefone do Dono! Clique em Salvar Configurações.`
                );
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-[3px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#3E482A]/35 text-[#3E482A] text-[11px] font-bold uppercase tracking-wide shrink-0"
            >
              Sincronizar Loja = PIX = Dono
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Telefone do Dono / Loja / PIX (somente dígitos)
              </label>
              <input
                type="text"
                value={form.ownerPhone || '21991719686'}
                onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                placeholder="21991719686"
                className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15] font-price"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6B4D3E] mb-1">
                Associar Novo E-mail a este Número (Ganha Acesso ADM)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="email"
                  value={newOwnerEmail}
                  onChange={(e) => setNewOwnerEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const clean = newOwnerEmail.trim().toLowerCase();
                      if (!clean || !clean.includes('@')) return;
                      const current = Array.isArray(form.ownerEmails) ? form.ownerEmails : [];
                      if (!current.includes(clean)) {
                        setForm({ ...form, ownerEmails: [...current, clean] });
                      }
                      setNewOwnerEmail('');
                    }
                  }}
                  placeholder="dono@gmail.com"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newOwnerEmail.trim().toLowerCase();
                    if (!clean || !clean.includes('@')) return;
                    const current = Array.isArray(form.ownerEmails) ? form.ownerEmails : [];
                    if (!current.includes(clean)) {
                      setForm({ ...form, ownerEmails: [...current, clean] });
                    }
                    setNewOwnerEmail('');
                  }}
                  className="px-3 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-semibold text-[11px] uppercase"
                >
                  Adicionar
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(
              new Set([
                'walterjr.viana10@gmail.com',
                ...(form.ownerEmails || []),
                'j39.pro@gmail.com',
              ])
            ).map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/15 text-[11px] font-semibold text-[#2D1C15]"
              >
                <span>{email}</span>
                {email.toLowerCase() !== 'j39.pro@gmail.com' &&
                  email.toLowerCase() !== 'walterjr.viana10@gmail.com' && (
                    <button
                      type="button"
                      aria-label={`Remover ${email}`}
                      onClick={() =>
                        setForm({
                          ...form,
                          ownerEmails: (form.ownerEmails || []).filter((e) => e !== email),
                        })
                      }
                      className="text-red-700 hover:text-red-900 font-black"
                    >
                      ×
                    </button>
                  )}
              </span>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={savingSettings}
          className="btn-quiet-primary px-5 min-h-[44px] py-2.5 text-xs inline-flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          <span>{savingSettings ? 'Salvando...' : 'Salvar Dados Cadastrais'}</span>
        </button>
      </form>
  );
};

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  storeSettings,
  couriers,
  staffMembers,
  staffInvites,
  currentUser,
  menuItems = [],
  deliveryZones = [],
  pratoDiaSchedules = [],
  orders = [],
  onNavigateTab,
  onOpenQuickGuide,
  onOpenBiometricModal,
  onTriggerSync,
}) => {
  // Couriers form (oculto por padrão — abre apenas ao clicar no botão "+")
  const [showAddCourierPanel, setShowAddCourierPanel] = useState(false);
  const [courierName, setCourierName] = useState('');
  const [courierPhone, setCourierPhone] = useState('');
  const [courierPlate, setCourierPlate] = useState('');

  // Staff job titles (customizable roles / funções — normaliza rótulo legado "Entregador Motociclista" para "Motociclista")
  const jobTitles: string[] = useMemo(() => {
    const raw =
      Array.isArray(storeSettings.staffJobTitles) && storeSettings.staffJobTitles.length > 0
        ? storeSettings.staffJobTitles
        : DEFAULT_STAFF_JOB_TITLES;
    const seen = new Set<string>();
    const out: string[] = [];
    raw.forEach((t) => {
      const normalized = /^entregador\s+motociclista$/i.test(t.trim()) ? 'Motociclista' : t.trim();
      if (!normalized) return;
      const key = normalized.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(normalized);
      }
    });
    return out.length > 0 ? out : DEFAULT_STAFF_JOB_TITLES;
  }, [storeSettings.staffJobTitles]);

  const [newJobTitleInput, setNewJobTitleInput] = useState('');
  const [editingJobTitle, setEditingJobTitle] = useState<string | null>(null);
  const [editingJobTitleDraft, setEditingJobTitleDraft] = useState('');
  const [confirmDeleteJobTitle, setConfirmDeleteJobTitle] = useState<string | null>(null);
  const [savingJobTitles, setSavingJobTitles] = useState(false);

  // Staff Add / Invite form (múltiplas funções, múltiplos celulares, múltiplos e-mails e senha individual)
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteAdditionalEmails, setInviteAdditionalEmails] = useState<string[]>([]);
  const [newInviteExtraEmail, setNewInviteExtraEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteAdditionalPhones, setInviteAdditionalPhones] = useState<string[]>([]);
  const [newInviteExtraPhone, setNewInviteExtraPhone] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>('funcionario');
  const [inviteJobTitle, setInviteJobTitle] = useState(jobTitles[0] || 'Cozinheira');
  const [inviteAdditionalJobTitles, setInviteAdditionalJobTitles] = useState<string[]>([]);
  const [newInviteExtraTitle, setNewInviteExtraTitle] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
  const [showInvitePassword, setShowInvitePassword] = useState(false);
  const [inviteHasCnh, setInviteHasCnh] = useState(false);
  const [invitePrimaryDocKind, setInvitePrimaryDocKind] = useState<
    'cnh' | 'cpf' | 'rg'
  >('cpf');
  const [invitePrimaryDocValue, setInvitePrimaryDocValue] = useState('');
  const [permOrders, setPermOrders] = useState(false);
  const [permKitchen, setPermKitchen] = useState(true);
  const [permDelivery, setPermDelivery] = useState(false);
  const [permFinance, setPermFinance] = useState(false);
  const [savingStaff, setSavingStaff] = useState(false);
  const [staffFeedback, setStaffFeedback] = useState<string | null>(null);
  const [showTeamBatchPrint, setShowTeamBatchPrint] = useState(false);

  // Cofre de senhas individuais e digitais no servidor (apenas metadados — nunca senhas nem chaves privadas)
  const [uidsWithPassword, setUidsWithPassword] = useState<Set<string>>(() => new Set());
  const [biometricByUid, setBiometricByUid] = useState<Record<string, BiometricPasskeySummary[]>>(
    {}
  );

  const callStaffCredentialsApi = async <T,>(
    path: string,
    options?: { method?: 'GET' | 'POST'; body?: Record<string, unknown> }
  ): Promise<{ ok: boolean; status: number; data: T }> => {
    const headers: Record<string, string> = {
      'X-Requested-With': 'FarofaAuth',
    };
    if (options?.body) {
      headers['Content-Type'] = 'application/json';
    }
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (idToken) {
        headers['x-firebase-id-token'] = idToken;
      }
    } catch {
      // fallback to admin session cookie
    }
    const resp = await fetch(path, {
      method: options?.method || (options?.body ? 'POST' : 'GET'),
      credentials: 'include',
      headers,
      body: options?.body ? JSON.stringify(options.body) : undefined,
    });
    const data = (await resp.json().catch(() => ({}))) as T;
    return { ok: resp.ok, status: resp.status, data };
  };

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const idToken = await auth.currentUser?.getIdToken().catch(() => null);
        const [pwdRes, bioRes] = await Promise.all([
          callStaffCredentialsApi<{ configuredUids?: string[] }>(
            '/api/staff/credentials/status',
            { method: 'GET' }
          ),
          fetchAdminBiometricSummary(idToken),
        ]);
        if (active && pwdRes.ok && Array.isArray(pwdRes.data.configuredUids)) {
          setUidsWithPassword(new Set(pwdRes.data.configuredUids));
        }
        if (active && bioRes.ok) {
          setBiometricByUid(bioRes.byUid);
        }
      } catch {
        // ignore if server vault offline
      }
    })();
    return () => {
      active = false;
    };
  }, [currentUser?.uid]);

  // Official credential holders synced with Firestore & local cache (so ALL involved appear in Equipe Cadastrada)
  const [officialCredentials, setOfficialCredentials] = useState<OfficialCredentialRecord[]>(() =>
    readCachedOfficialCredentials()
  );

  useEffect(() => {
    if (!currentUser?.emailVerified) return;
    const unsub = subscribeOfficialCredentials((cloudList) => {
      const merged = mergeOfficialCredentialsWithDefaults(cloudList);
      setOfficialCredentials(merged);
      try {
        localStorage.setItem(OFFICIAL_CREDENTIALS_CACHE_KEY, JSON.stringify(merged));
      } catch {
        // ignore quota errors
      }
    });
    return () => unsub();
  }, [currentUser?.emailVerified]);

  // Unified Inline Edit state for Equipe Cadastrada (Staff, Couriers & Official Credential Holders)
  const [editingTeamKey, setEditingTeamKey] = useState<string | null>(null);
  const [editingTeamInitialSection, setEditingTeamInitialSection] =
    useState<CredentialEditorSectionKey | null>(null);
  const [expandedTeamKey, setExpandedTeamKey] = useState<string | null>(null);
  const [showInvitesSubsection, setShowInvitesSubsection] = useState(false);
  const [teamDraft, setTeamDraft] = useState<CredentialFieldsDraft | null>(null);
  const [teamStaffPerms, setTeamStaffPerms] = useState<StaffRolePermissionsDraft | null>(null);
  const [teamSearch, setTeamSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState<
    'todos' | 'cnh' | 'digital_ativa' | 'digital_pendente' | 'digital_ausente'
  >('todos');

  // Inline Edit state for Courier inside the Motoboys card (complete fields including email & CNH)
  const [editingCourierId, setEditingCourierId] = useState<string | null>(null);
  const [editingCourierInitialSection, setEditingCourierInitialSection] =
    useState<CredentialEditorSectionKey | null>(null);
  const [courierDraft, setCourierDraft] = useState<CredentialFieldsDraft | null>(null);
  const [savingCourier, setSavingCourier] = useState(false);

  // Active Worker Photo ID Credential modal preview (editable directly inside modal)
  const [credentialModalTarget, setCredentialModalTarget] = useState<{
    source: 'courier' | 'staff' | 'official';
    data: WorkerCredentialData;
  } | null>(null);

  // Inline Edit state for StaffInvite
  const [editingInviteEmailKey, setEditingInviteEmailKey] = useState<string | null>(null);
  const [editInviteName, setEditInviteName] = useState('');
  const [editInviteRole, setEditInviteRole] = useState<StaffRole>('funcionario');
  const [editInviteJobTitle, setEditInviteJobTitle] = useState('');
  const [editInvitePerms, setEditInvitePerms] = useState({
    canOrders: true,
    canKitchen: false,
    canDelivery: false,
    canFinance: false,
    active: true,
  });

  const [confirmDeleteCourierId, setConfirmDeleteCourierId] = useState<string | null>(null);
  const [confirmDeleteInviteEmail, setConfirmDeleteInviteEmail] = useState<string | null>(null);
  const [confirmDeleteTeamKey, setConfirmDeleteTeamKey] = useState<string | null>(null);

  const isInternalStaffEmail = (email: string) =>
    email.trim().toLowerCase().endsWith('@equipe.farofasuburbana.local');

  const buildInternalStaffEmail = (name: string) => {
    const slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    return `${slug || 'colaborador'}-${Date.now().toString(36)}@equipe.farofasuburbana.local`;
  };

  useEffect(() => {
    if (jobTitles.length > 0 && !jobTitles.includes(inviteJobTitle)) {
      setInviteJobTitle(jobTitles[0]);
    }
  }, [jobTitles, inviteJobTitle]);

  const defaultResponsibleName = resolveDirectorFullName(
    undefined,
    storeSettings.pixHolder,
    storeSettings.storeName
  );

  const teamDirectoryProfiles = useMemo<TeamDirectoryProfile[]>(
    () =>
      buildTeamDirectoryProfiles({
        staffMembers,
        staffInvites,
        couriers,
        officialCredentials,
      }),
    [staffMembers, staffInvites, couriers, officialCredentials]
  );

  const applyRecognizedProfileToDraft = (
    current: CredentialFieldsDraft,
    profile: TeamDirectoryProfile
  ): CredentialFieldsDraft => {
    const mergedEmails = normalizeEmailList(current.email || profile.primaryEmail, [
      ...(current.additionalEmails || []),
      ...profile.allEmails,
    ]);
    const mergedPhones = normalizePhoneList(current.phone || profile.primaryPhone, [
      ...(current.additionalPhones || []),
      ...profile.allPhones,
    ]);
    const mergedTitles = normalizeJobTitleList(current.jobTitle || profile.jobTitle, [
      ...(current.additionalJobTitles || []),
      ...profile.allJobTitles,
    ]);
    return {
      ...current,
      name: current.name.trim() ? current.name : profile.name,
      jobTitle: mergedTitles[0] || current.jobTitle || profile.jobTitle,
      additionalJobTitles: mergedTitles.slice(1),
      email: mergedEmails[0] || '',
      additionalEmails: mergedEmails.slice(1),
      phone: mergedPhones[0] || '',
      additionalPhones: mergedPhones.slice(1),
      cpf: current.cpf || profile.cpf,
      rg: current.rg || profile.rg,
      cnh: current.cnh || profile.cnh,
      plate: current.plate || profile.plate,
      hasCnh: current.hasCnh || profile.hasCnh,
    };
  };

  const buildDraftFromCourier = (c: Courier): CredentialFieldsDraft => {
    const canonicalName = resolveCanonicalHolderName({
      name: c.name,
      email: c.email,
      additionalEmails: c.additionalEmails,
      tier: 'entregador',
    });
    const ordered = resolveOrderedJobTitlesForHolder({
      name: canonicalName || c.name,
      email: c.email,
      additionalEmails: c.additionalEmails,
      jobTitle: c.jobTitle || 'Motociclista',
      additionalJobTitles: c.additionalJobTitles,
      tier: 'entregador',
    });
    const allEmails = normalizeEmailList(c.email, c.additionalEmails);
    const allPhones = normalizePhoneList(c.phone, c.additionalPhones);
    const hydrated = resolveHydratedCnhFields({
      name: canonicalName || c.name,
      email: allEmails[0],
      credentialTier: 'entregador',
      cnh: c.cnh,
      cnhCategory: c.cnhCategory,
      cnhValidity: c.cnhValidity,
      cnhFirstLicense: c.cnhFirstLicense,
      cnhObservations: c.cnhObservations,
    });
    return {
      name: canonicalName || c.name,
      jobTitle: ordered.primaryTitle,
      additionalJobTitles: ordered.secondaryTitles,
      email: allEmails[0] || '',
      additionalEmails: allEmails.slice(1),
      phone: allPhones[0] || '',
      additionalPhones: allPhones.slice(1),
      loginPasswordEnabled: Boolean(c.loginPasswordEnabled || uidsWithPassword.has(c.id)),
      plate: c.plate || '',
      photoUrl: c.photoUrl || '',
      rg: c.rg || '',
      cpf: c.cpf || '',
      hasCnh: c.hasCnh !== false,
      cnh: hydrated.cnh,
      cnhCategory: hydrated.cnhCategory,
      cnhValidity: hydrated.cnhValidity,
      cnhFirstLicense: hydrated.cnhFirstLicense,
      cnhObservations: hydrated.cnhObservations,
      signatureName: resolveDirectorFullName(
        c.signatureName,
        defaultResponsibleName,
        storeSettings.storeName
      ),
      holderSignatureMode: c.holderSignatureMode || 'caneta_impressa',
      holderSignatureDataUrl: c.holderSignatureDataUrl || '',
      credentialIssuedAt: c.credentialIssuedAt || '',
      credentialLastPrintedAt: c.credentialLastPrintedAt || '',
      credentialRevoked: Boolean(c.credentialRevoked),
      credentialRevokedAt: c.credentialRevokedAt || '',
      active: c.active !== false,
    };
  };

  const buildDraftFromStaff = (member: StaffMember): CredentialFieldsDraft => {
    const cleanEmail = isInternalStaffEmail(member.email) ? '' : member.email;
    const allEmails = normalizeEmailList(cleanEmail, member.additionalEmails);
    const allPhones = normalizePhoneList(member.phone, member.additionalPhones);
    const canonicalName = resolveCanonicalHolderName({
      name: member.name,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
      tier: member.role === 'admin' ? 'admin' : 'funcionario',
    });
    const ordered = resolveOrderedJobTitlesForHolder({
      name: canonicalName || member.name,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
      jobTitle: member.jobTitle || (member.role === 'admin' ? 'Administrador' : jobTitles[0] || 'Funcionário'),
      additionalJobTitles: member.additionalJobTitles,
      tier: member.role === 'admin' ? 'admin' : 'funcionario',
    });
    const hydrated = resolveHydratedCnhFields({
      name: canonicalName || member.name,
      email: allEmails[0],
      credentialTier: member.role === 'admin' ? 'admin' : 'funcionario',
      cnh: member.cnh,
      cnhCategory: member.cnhCategory,
      cnhValidity: member.cnhValidity,
      cnhFirstLicense: member.cnhFirstLicense,
      cnhObservations: member.cnhObservations,
    });
    const inferredHasCnh =
      member.hasCnh !== undefined
        ? member.hasCnh
        : Boolean(
            ordered.allTitles.some((t) => /entregador|motoboy|motociclista/i.test(t)) ||
              hydrated.cnh.trim() ||
              member.plate?.trim()
          );
    return {
      name: canonicalName || member.name,
      jobTitle: ordered.primaryTitle,
      additionalJobTitles: ordered.secondaryTitles,
      email: allEmails[0] || '',
      additionalEmails: allEmails.slice(1),
      phone: allPhones[0] || '',
      additionalPhones: allPhones.slice(1),
      loginPasswordEnabled: Boolean(
        member.loginPasswordEnabled || uidsWithPassword.has(member.uid)
      ),
      plate: member.plate || '',
      photoUrl: member.photoUrl || '',
      rg: member.rg || '',
      cpf: member.cpf || '',
      hasCnh: inferredHasCnh,
      cnh: hydrated.cnh,
      cnhCategory: hydrated.cnhCategory,
      cnhValidity: hydrated.cnhValidity,
      cnhFirstLicense: hydrated.cnhFirstLicense,
      cnhObservations: hydrated.cnhObservations,
      signatureName: resolveDirectorFullName(
        member.signatureName,
        defaultResponsibleName,
        storeSettings.storeName
      ),
      holderSignatureMode: member.holderSignatureMode || 'caneta_impressa',
      holderSignatureDataUrl: member.holderSignatureDataUrl || '',
      credentialIssuedAt: member.credentialIssuedAt || '',
      credentialLastPrintedAt: member.credentialLastPrintedAt || '',
      credentialRevoked: Boolean(member.credentialRevoked),
      credentialRevokedAt: member.credentialRevokedAt || '',
      active: member.active !== false,
    };
  };

  const buildDraftFromOfficial = (rec: OfficialCredentialRecord): CredentialFieldsDraft => {
    const allEmails = normalizeEmailList(rec.email, rec.additionalEmails);
    const allPhones = normalizePhoneList(rec.phone, rec.additionalPhones);
    const canonicalName = resolveCanonicalHolderName({
      name: rec.name,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
      tier: rec.tier,
    });
    const ordered = resolveOrderedJobTitlesForHolder({
      name: canonicalName || rec.name,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
      jobTitle: rec.jobTitle,
      additionalJobTitles: rec.additionalJobTitles,
      tier: rec.tier,
    });
    const hydrated = resolveHydratedCnhFields({
      name: canonicalName || rec.name,
      email: allEmails[0],
      credentialTier: rec.tier,
      cnh: rec.cnh,
      cnhCategory: rec.cnhCategory,
      cnhValidity: rec.cnhValidity,
      cnhFirstLicense: rec.cnhFirstLicense,
      cnhObservations: rec.cnhObservations,
    });
    const inferredHasCnh =
      rec.hasCnh !== undefined
        ? rec.hasCnh
        : Boolean(rec.isCourier || hydrated.cnh.trim() || rec.plate?.trim());
    return {
      name: canonicalName || rec.name,
      jobTitle: ordered.primaryTitle,
      additionalJobTitles: ordered.secondaryTitles,
      email: allEmails[0] || '',
      additionalEmails: allEmails.slice(1),
      phone: allPhones[0] || '',
      additionalPhones: allPhones.slice(1),
      loginPasswordEnabled: uidsWithPassword.has(rec.id),
      plate: rec.plate || '',
      photoUrl: rec.photoUrl || '',
      rg: rec.rg || '',
      cpf: rec.cpf || '',
      hasCnh: inferredHasCnh,
      cnh: hydrated.cnh,
      cnhCategory: hydrated.cnhCategory,
      cnhValidity: hydrated.cnhValidity,
      cnhFirstLicense: hydrated.cnhFirstLicense,
      cnhObservations: hydrated.cnhObservations,
      signatureName: resolveDirectorFullName(
        rec.signatureName,
        defaultResponsibleName,
        storeSettings.storeName
      ),
      holderSignatureMode: rec.holderSignatureMode || 'caneta_impressa',
      holderSignatureDataUrl: rec.holderSignatureDataUrl || '',
      credentialIssuedAt: rec.credentialIssuedAt || '',
      credentialLastPrintedAt: rec.credentialLastPrintedAt || '',
      credentialRevoked: Boolean(rec.credentialRevoked),
      credentialRevokedAt: rec.credentialRevokedAt || '',
      active: rec.active !== false,
    };
  };

  const handleAddCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawName = sanitizeSingleLine(courierName, 120);
    if (!rawName) return;
    const cleanPhone = formatBrazilPhoneInput(courierPhone).trim();
    const cleanPhoneDigits = normalizePhoneDigitsKey(cleanPhone);
    const canonicalName = resolveCanonicalHolderName({ name: rawName, tier: 'entregador' }) || rawName;
    const canonicalKey = resolveCanonicalPersonKey({ name: canonicalName });

    const duplicateCourier = couriers.find((existing) => {
      const existingKey = resolveCanonicalPersonKey({
        name: existing.name,
        email: existing.email,
        additionalEmails: existing.additionalEmails,
      });
      if (canonicalKey !== 'name::' && existingKey === canonicalKey) return true;
      if (cleanPhoneDigits.length >= 8) {
        const existingPhones = normalizePhoneList(existing.phone, existing.additionalPhones);
        if (existingPhones.some((p) => normalizePhoneDigitsKey(p) === cleanPhoneDigits)) {
          return true;
        }
      }
      return false;
    });

    if (duplicateCourier) {
      setStaffFeedback(
        `${duplicateCourier.name} já está cadastrado como motociclista. Abra o cadastro existente para adicionar outro celular ou função.`
      );
      startEditCourier(duplicateCourier);
      setShowAddCourierPanel(false);
      return;
    }

    const ordered = resolveOrderedJobTitlesForHolder({
      name: canonicalName,
      jobTitle: 'Motociclista',
      tier: 'entregador',
    });

    await saveCourier({
      id: `motoboy-${Date.now()}`,
      name: canonicalName,
      jobTitle: ordered.primaryTitle,
      additionalJobTitles: ordered.secondaryTitles.length > 0 ? ordered.secondaryTitles : undefined,
      phone: cleanPhone,
      plate: formatBrazilPlateInput(courierPlate),
      status: 'disponivel' as CourierStatus,
      active: true,
      hasCnh: true,
      credentialIssuedAt: new Date().toLocaleDateString('pt-BR'),
    });
    setCourierName('');
    setCourierPhone('');
    setCourierPlate('');
    setShowAddCourierPanel(false);
    setStaffFeedback(`${canonicalName} cadastrado como Motociclista.`);
  };

  const startEditCourier = (
    c: Courier,
    initialSection: CredentialEditorSectionKey | null = null
  ) => {
    setEditingCourierId(c.id);
    setEditingCourierInitialSection(initialSection);
    setCourierDraft(buildDraftFromCourier(c));
  };

  const [workerPhotoCropJob, setWorkerPhotoCropJob] = useState<{
    imageSrc: string;
    workerName: string;
    onDone: (dataUrl: string) => void;
  } | null>(null);

  const handleUploadWorkerPhoto = (
    file: File,
    onDone: (dataUrl: string) => void,
    workerName = 'Colaborador'
  ) => {
    void prepareSafeCredentialPhotoFromFile(file)
      .then((safeDataUrl) => {
        setWorkerPhotoCropJob({
          imageSrc: safeDataUrl,
          workerName,
          onDone: (croppedUrl) => {
            void compressCredentialDataUrlIfNeeded(croppedUrl).then(onDone);
          },
        });
      })
      .catch(() => {
        setStaffFeedback(
          'Não foi possível abrir a foto selecionada. Tente usar o botão "Tirar foto" (modo leve).'
        );
      });
  };

  const syncPasswordVaultContacts = async (params: {
    uid: string;
    name: string;
    jobTitle: string;
    role: StaffRole;
    emails: string[];
    phones: string[];
    canOrders: boolean;
    canKitchen: boolean;
    canDelivery: boolean;
    canFinance: boolean;
    active: boolean;
  }) => {
    try {
      await callStaffCredentialsApi('/api/staff/credentials/sync-contacts', {
        method: 'POST',
        body: params,
      });
    } catch {
      // non-blocking vault sync
    }
  };

  const saveIndividualPasswordForTarget = async (params: {
    uid: string;
    draft: CredentialFieldsDraft;
    role: StaffRole;
    canOrders: boolean;
    canKitchen: boolean;
    canDelivery: boolean;
    canFinance: boolean;
    password: string;
  }): Promise<{ ok: boolean; message: string }> => {
    const allEmails = normalizeEmailList(params.draft.email, params.draft.additionalEmails);
    const allPhones = normalizePhoneList(params.draft.phone, params.draft.additionalPhones);
    if (allEmails.length === 0 && allPhones.length === 0) {
      return {
        ok: false,
        message: 'Informe ao menos um e-mail ou celular para ativar o login com senha.',
      };
    }
    const res = await callStaffCredentialsApi<{ ok?: boolean; error?: string }>(
      '/api/staff/credentials/set',
      {
        method: 'POST',
        body: {
          uid: params.uid,
          name: params.draft.name.trim() || 'Colaborador',
          jobTitle: params.draft.jobTitle.trim() || 'Funcionário',
          role: params.role,
          emails: allEmails,
          phones: allPhones,
          password: params.password,
          canOrders: params.canOrders,
          canKitchen: params.canKitchen,
          canDelivery: params.canDelivery,
          canFinance: params.canFinance,
          active: params.draft.active !== false,
        },
      }
    );
    if (res.ok && res.data.ok) {
      setUidsWithPassword((prev) => {
        const next = new Set(prev);
        next.add(params.uid);
        return next;
      });
      return {
        ok: true,
        message: 'Senha individual salva com segurança! O colaborador já pode entrar usando e-mail ou celular.',
      };
    }
    return {
      ok: false,
      message: res.data.error || 'Não foi possível salvar a senha individual.',
    };
  };

  const removeIndividualPasswordForTarget = async (
    uid: string
  ): Promise<{ ok: boolean; message: string }> => {
    const res = await callStaffCredentialsApi<{ ok?: boolean; error?: string }>(
      '/api/staff/credentials/remove',
      {
        method: 'POST',
        body: { uid },
      }
    );
    if (res.ok && res.data.ok) {
      setUidsWithPassword((prev) => {
        const next = new Set(prev);
        next.delete(uid);
        return next;
      });
      return { ok: true, message: 'Senha individual removida deste cadastro.' };
    }
    return {
      ok: false,
      message: res.data.error || 'Não foi possível remover a senha.',
    };
  };

  const registerBiometricForTarget = async (params: {
    uid: string;
    draft: CredentialFieldsDraft;
    role: StaffRole;
    canOrders: boolean;
    canKitchen: boolean;
    canDelivery: boolean;
    canFinance: boolean;
    allowReplace?: boolean;
    deviceLabel?: string;
  }) => {
    const idToken = await auth.currentUser?.getIdToken().catch(() => null);
    const allEmails = normalizeEmailList(params.draft.email, params.draft.additionalEmails);
    const allPhones = normalizePhoneList(params.draft.phone, params.draft.additionalPhones);
    const workerFirstName = (params.draft.name.trim().split(/\s+/)[0] || 'Colaborador').slice(0, 32);
    const result = await registerStaffBiometricPasskey({
      firebaseIdToken: idToken,
      allowReplace: Boolean(params.allowReplace),
      deviceLabel: params.deviceLabel || `Aparelho de ${workerFirstName}`,
      targetUid: params.uid,
      targetProfile: {
        name: params.draft.name.trim() || 'Colaborador',
        email: allEmails[0] || undefined,
        phone: allPhones[0] || undefined,
        jobTitle: params.draft.jobTitle.trim() || 'Colaborador',
        role: params.role,
        canOrders: params.canOrders,
        canKitchen: params.canKitchen,
        canDelivery: params.canDelivery,
        canFinance: params.canFinance,
        active: params.draft.active !== false,
      },
    });
    if (result.ok && result.credential) {
      setBiometricByUid((prev) => {
        const current = prev[params.uid] || [];
        return {
          ...prev,
          [params.uid]: [
            result.credential!,
            ...current.filter((item) => item.credentialId !== result.credential!.credentialId),
          ],
        };
      });
    }
    return result;
  };

  const removeBiometricForTarget = async (uid: string, credentialId: string) => {
    const idToken = await auth.currentUser?.getIdToken().catch(() => null);
    const result = await removeBiometricPasskey({
      credentialId,
      firebaseIdToken: idToken,
    });
    if (result.ok) {
      setBiometricByUid((prev) => ({
        ...prev,
        [uid]: (prev[uid] || []).filter((item) => item.credentialId !== credentialId),
      }));
    }
    return result;
  };

  const persistCourierDraft = async (
    original: Courier,
    draftData: CredentialFieldsDraft
  ) => {
    const rawName = draftData.name.trim();
    if (!rawName) return;
    const allEmails = normalizeEmailList(draftData.email, draftData.additionalEmails);
    const allPhones = normalizePhoneList(draftData.phone, draftData.additionalPhones);
    const canonicalName =
      resolveCanonicalHolderName({
        name: rawName,
        email: allEmails[0],
        additionalEmails: allEmails.slice(1),
        tier: 'entregador',
      }) || rawName;
    const orderedTitles = resolveOrderedJobTitlesForHolder({
      name: canonicalName,
      email: allEmails[0],
      additionalEmails: allEmails.slice(1),
      jobTitle: draftData.jobTitle.trim() || 'Motociclista',
      additionalJobTitles: draftData.additionalJobTitles,
      tier: 'entregador',
    });

    const updatedCourier: Courier = {
      ...original,
      name: canonicalName,
      jobTitle: orderedTitles.primaryTitle,
      additionalJobTitles:
        orderedTitles.secondaryTitles.length > 0 ? orderedTitles.secondaryTitles : undefined,
      email: allEmails[0] || undefined,
      additionalEmails: allEmails.length > 1 ? allEmails.slice(1) : undefined,
      phone: allPhones[0] || '',
      additionalPhones: allPhones.length > 1 ? allPhones.slice(1) : undefined,
      loginPasswordEnabled: Boolean(
        draftData.loginPasswordEnabled || uidsWithPassword.has(original.id)
      ),
      plate: draftData.hasCnh ? draftData.plate.trim().toUpperCase() : '',
      photoUrl: draftData.photoUrl.trim() || undefined,
      rg: draftData.rg.trim() || undefined,
      cpf: draftData.cpf.trim() || undefined,
      hasCnh: draftData.hasCnh,
      cnh: draftData.hasCnh ? draftData.cnh.trim() || undefined : undefined,
      cnhCategory: draftData.hasCnh
        ? draftData.cnhCategory.trim().toUpperCase() || undefined
        : undefined,
      cnhValidity: draftData.hasCnh
        ? draftData.cnhValidity.trim() || undefined
        : undefined,
      cnhFirstLicense: draftData.hasCnh
        ? draftData.cnhFirstLicense.trim() || undefined
        : undefined,
      cnhObservations: draftData.hasCnh
        ? draftData.cnhObservations.trim() || undefined
        : undefined,
      signatureName: draftData.signatureName.trim() || undefined,
      holderSignatureMode: draftData.holderSignatureMode,
      holderSignatureDataUrl:
        draftData.holderSignatureMode === 'desenhada' &&
        draftData.holderSignatureDataUrl.trim()
          ? draftData.holderSignatureDataUrl.trim()
          : undefined,
      credentialIssuedAt:
        original.credentialIssuedAt || new Date().toLocaleDateString('pt-BR'),
      credentialLastPrintedAt:
        draftData.credentialLastPrintedAt || original.credentialLastPrintedAt,
      credentialRevoked: Boolean(draftData.credentialRevoked),
      credentialRevokedAt: draftData.credentialRevoked
        ? draftData.credentialRevokedAt || new Date().toLocaleDateString('pt-BR')
        : undefined,
    };
    await saveCourier(updatedCourier);
    await syncOfficialCredentialFromPerson({
      name: updatedCourier.name,
      jobTitle: updatedCourier.jobTitle || 'Motociclista',
      additionalJobTitles: updatedCourier.additionalJobTitles,
      tier: 'entregador',
      isCourier: true,
      hasCnh: updatedCourier.hasCnh !== false,
      email: updatedCourier.email,
      additionalEmails: updatedCourier.additionalEmails,
      phone: updatedCourier.phone,
      additionalPhones: updatedCourier.additionalPhones,
      plate: updatedCourier.plate,
      photoUrl: updatedCourier.photoUrl,
      rg: updatedCourier.rg,
      cpf: updatedCourier.cpf,
      cnh: updatedCourier.cnh,
      cnhCategory: updatedCourier.cnhCategory,
      cnhValidity: updatedCourier.cnhValidity,
      cnhFirstLicense: updatedCourier.cnhFirstLicense,
      cnhObservations: updatedCourier.cnhObservations,
      signatureName: updatedCourier.signatureName,
      holderSignatureMode: updatedCourier.holderSignatureMode,
      holderSignatureDataUrl: updatedCourier.holderSignatureDataUrl,
      credentialIssuedAt: updatedCourier.credentialIssuedAt,
      credentialLastPrintedAt: updatedCourier.credentialLastPrintedAt,
      credentialRevoked: updatedCourier.credentialRevoked,
      credentialRevokedAt: updatedCourier.credentialRevokedAt,
      active: updatedCourier.active !== false,
    });

    if (uidsWithPassword.has(original.id)) {
      await syncPasswordVaultContacts({
        uid: original.id,
        name: canonicalName,
        jobTitle: orderedTitles.primaryTitle,
        role: 'funcionario',
        emails: allEmails,
        phones: allPhones,
        canOrders: false,
        canKitchen: false,
        canDelivery: true,
        canFinance: false,
        active: draftData.active !== false,
      });
    }
  };

  const handleSaveEditedCourier = async (original: Courier) => {
    if (!courierDraft || !courierDraft.name.trim()) return;
    setSavingCourier(true);
    setStaffFeedback(null);
    try {
      await persistCourierDraft(original, courierDraft);
      setEditingCourierId(null);
      setCourierDraft(null);
      setStaffFeedback(`Cadastro e credencial de ${courierDraft.name.trim()} atualizados.`);
    } catch (err) {
      setStaffFeedback(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar os dados do entregador.'
      );
    } finally {
      setSavingCourier(false);
    }
  };

  const persistJobTitles = async (nextTitles: string[], feedbackText: string) => {
    if (!currentUser) return;
    setSavingJobTitles(true);
    setStaffFeedback(null);
    try {
      await saveStoreSettings(
        {
          ...storeSettings,
          staffJobTitles: nextTitles,
        },
        currentUser.uid
      );
      setStaffFeedback(feedbackText);
    } catch (err) {
      setStaffFeedback(
        err instanceof Error ? err.message : 'Não foi possível salvar as funções.'
      );
    } finally {
      setSavingJobTitles(false);
    }
  };

  const handleAddJobTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newJobTitleInput.trim().slice(0, 80);
    if (!clean) return;
    if (jobTitles.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setStaffFeedback(`A função "${clean}" já está cadastrada.`);
      return;
    }
    const nextTitles = [...jobTitles, clean].slice(0, 40);
    setNewJobTitleInput('');
    setInviteJobTitle(clean);
    await persistJobTitles(nextTitles, `Função "${clean}" adicionada com sucesso.`);
  };

  const handleSaveEditedJobTitle = async (oldTitle: string) => {
    const clean = editingJobTitleDraft.trim().slice(0, 80);
    if (!clean) return;
    if (
      clean.toLowerCase() !== oldTitle.toLowerCase() &&
      jobTitles.some((t) => t.toLowerCase() === clean.toLowerCase())
    ) {
      setStaffFeedback(`Já existe uma função chamada "${clean}".`);
      return;
    }
    const nextTitles = jobTitles.map((t) => (t === oldTitle ? clean : t));
    setEditingJobTitle(null);
    setEditingJobTitleDraft('');
    await persistJobTitles(nextTitles, `Função renomeada para "${clean}".`);

    // Propagate renamed title to matching staff members & invites
    const matchingMembers = staffMembers.filter((m) => m.jobTitle === oldTitle);
    const matchingInvites = staffInvites.filter((inv) => inv.jobTitle === oldTitle);
    await Promise.all([
      ...matchingMembers.map((m) => updateStaffMember({ ...m, jobTitle: clean })),
      ...matchingInvites.map((inv) => saveStaffInvite({ ...inv, jobTitle: clean })),
    ]);
  };

  const handleRemoveJobTitle = async (titleToRemove: string) => {
    const nextTitles = jobTitles.filter((t) => t !== titleToRemove);
    setConfirmDeleteJobTitle(null);
    if (nextTitles.length === 0) {
      setStaffFeedback('Mantenha pelo menos uma função cadastrada.');
      return;
    }
    await persistJobTitles(nextTitles, `Função "${titleToRemove}" removida.`);
  };

  const handleAddStaffMemberOrInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawName = sanitizeSingleLine(inviteName, 120);
    const allEmails = normalizeEmailList(inviteEmail, inviteAdditionalEmails);
    const allPhones = normalizePhoneList(invitePhone, inviteAdditionalPhones);
    const cleanEmail = allEmails[0] || '';
    const extraEmails = allEmails.slice(1);
    const cleanPhone = allPhones[0] || '';
    const extraPhones = allPhones.slice(1);

    if (!rawName && !cleanEmail && !cleanPhone) {
      setStaffFeedback('Informe o nome do colaborador (ou um e-mail / celular).');
      return;
    }
    if (inviteEmail.trim() && !isValidOptionalEmail(inviteEmail.trim().toLowerCase())) {
      setStaffFeedback('E-mail principal inválido. Corrija ou deixe em branco.');
      return;
    }
    const cleanPassword = invitePassword.trim();
    if (cleanPassword && cleanPassword.length < 6) {
      setStaffFeedback('A senha individual deve ter pelo menos 6 caracteres.');
      return;
    }
    if (cleanPassword && allEmails.length === 0 && allPhones.length === 0) {
      setStaffFeedback(
        'Para criar login com senha, informe ao menos um e-mail ou número de celular.'
      );
      return;
    }

    const canonicalName =
      resolveCanonicalHolderName({
        name: rawName || cleanEmail || cleanPhone,
        email: cleanEmail,
        additionalEmails: extraEmails,
        tier: inviteRole === 'admin' ? 'admin' : 'funcionario',
      }) ||
      rawName ||
      cleanEmail ||
      cleanPhone;

    // Duplicate prevention against existing canonical person / emails / phones
    const exactMatch = findTeamProfileSuggestions(
      {
        name: canonicalName,
        email: cleanEmail,
        phone: cleanPhone,
        docValue: invitePrimaryDocValue,
      },
      teamDirectoryProfiles
    ).find((m) => m.isExactDuplicate);

    if (exactMatch) {
      setStaffFeedback(
        `${exactMatch.profile.name} já possui cadastro (${exactMatch.reason}). Abra o cadastro existente para adicionar novos celulares, e-mails ou funções sem duplicar.`
      );
      const existingItem = unifiedTeamList.find((u) => u.key === exactMatch.profile.key);
      if (existingItem) {
        startEditUnifiedItem(existingItem);
        setShowAddStaffPanel(false);
      }
      return;
    }

    setSavingStaff(true);
    setStaffFeedback(null);
    try {
      const orderedTitles = resolveOrderedJobTitlesForHolder({
        name: canonicalName,
        email: cleanEmail,
        additionalEmails: extraEmails,
        jobTitle: inviteJobTitle.trim() || jobTitles[0] || 'Funcionário',
        additionalJobTitles: inviteAdditionalJobTitles,
        tier: inviteRole === 'admin' ? 'admin' : 'funcionario',
      });
      const resolvedJob = orderedTitles.primaryTitle;
      const resolvedExtraJobs = orderedTitles.secondaryTitles;
      const resolvedPerms = {
        canOrders: inviteRole === 'admin' ? true : permOrders,
        canKitchen: inviteRole === 'admin' ? true : permKitchen,
        canDelivery: inviteRole === 'admin' ? true : permDelivery,
        canFinance: inviteRole === 'admin' ? true : permFinance,
      };

      const slug = canonicalName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 28);
      const newUid = `equipe-${slug || 'membro'}-${Date.now().toString(36)}`;
      const cleanDocVal = invitePrimaryDocValue.trim();

      await updateStaffMember({
        uid: newUid,
        email: cleanEmail || buildInternalStaffEmail(canonicalName),
        additionalEmails: extraEmails.length > 0 ? extraEmails : undefined,
        phone: cleanPhone || undefined,
        additionalPhones: extraPhones.length > 0 ? extraPhones : undefined,
        loginPasswordEnabled: Boolean(cleanPassword),
        name: canonicalName,
        role: inviteRole,
        jobTitle: resolvedJob,
        additionalJobTitles: resolvedExtraJobs.length > 0 ? resolvedExtraJobs : undefined,
        hasCnh: inviteHasCnh,
        cnh:
          inviteHasCnh && invitePrimaryDocKind === 'cnh' && cleanDocVal
            ? cleanDocVal
            : undefined,
        cpf:
          invitePrimaryDocKind === 'cpf' && cleanDocVal ? cleanDocVal : undefined,
        rg:
          invitePrimaryDocKind === 'rg' && cleanDocVal ? cleanDocVal : undefined,
        ...resolvedPerms,
        active: true,
      });

      // Autoriza convite Google para TODOS os e-mails cadastrados (evitando duplicata)
      if (allEmails.length > 0) {
        await Promise.all(
          allEmails.map((em) =>
            saveStaffInvite({
              email: em,
              additionalEmails: allEmails.filter((other) => other !== em),
              phone: cleanPhone || undefined,
              additionalPhones: extraPhones.length > 0 ? extraPhones : undefined,
              name: canonicalName,
              role: inviteRole,
              jobTitle: resolvedJob,
              additionalJobTitles: resolvedExtraJobs.length > 0 ? resolvedExtraJobs : undefined,
              ...resolvedPerms,
              active: true,
            })
          )
        );
      }

      let passwordMsg = '';
      if (cleanPassword) {
        const passRes = await callStaffCredentialsApi<{ ok?: boolean; error?: string }>(
          '/api/staff/credentials/set',
          {
            method: 'POST',
            body: {
              uid: newUid,
              name: canonicalName,
              jobTitle: resolvedJob,
              role: inviteRole,
              emails: allEmails,
              phones: allPhones,
              password: cleanPassword,
              ...resolvedPerms,
              active: true,
            },
          }
        );
        if (passRes.ok && passRes.data.ok) {
          setUidsWithPassword((prev) => {
            const next = new Set(prev);
            next.add(newUid);
            return next;
          });
          passwordMsg = ' + senha individual ativa';
        } else {
          passwordMsg = ` (aviso senha: ${passRes.data.error || 'erro ao salvar no cofre'})`;
        }
      }

      setStaffFeedback(
        `${canonicalName} (${resolvedJob}${
          resolvedExtraJobs.length > 0 ? ` · ${resolvedExtraJobs.join(' · ')}` : ''
        }) cadastrado${passwordMsg}.`
      );

      setInviteEmail('');
      setInviteAdditionalEmails([]);
      setNewInviteExtraEmail('');
      setInvitePhone('');
      setInviteAdditionalPhones([]);
      setNewInviteExtraPhone('');
      setInviteName('');
      setInviteAdditionalJobTitles([]);
      setNewInviteExtraTitle('');
      setInvitePassword('');
      setShowInvitePassword(false);
      setInvitePrimaryDocValue('');
      setInvitePrimaryDocKind('cpf');
      setInviteHasCnh(false);
      setShowAddStaffPanel(false);
    } catch (err) {
      setStaffFeedback(
        err instanceof Error ? err.message : 'Não foi possível cadastrar o funcionário.'
      );
    } finally {
      setSavingStaff(false);
    }
  };

  type UnifiedTeamItem =
    | { key: string; source: 'staff'; member: StaffMember }
    | { key: string; source: 'courier'; courier: Courier }
    | { key: string; source: 'official'; official: OfficialCredentialRecord };

  const unifiedTeamList = useMemo<UnifiedTeamItem[]>(() => {
    const list: UnifiedTeamItem[] = [];
    const indexByCanonical = new Map<string, number>();
    const indexByEmail = new Map<string, number>();
    const indexByPhone = new Map<string, number>();

    const registerKeys = (
      idx: number,
      canonicalKey: string,
      emails: string[],
      phones: string[]
    ) => {
      if (canonicalKey && canonicalKey !== 'name::') indexByCanonical.set(canonicalKey, idx);
      emails.forEach((em) => indexByEmail.set(em, idx));
      phones.forEach((ph) => {
        const d = normalizePhoneDigitsKey(ph);
        if (d.length >= 8) indexByPhone.set(d, idx);
      });
    };

    const findExistingIndex = (
      canonicalKey: string,
      emails: string[],
      phones: string[]
    ): number => {
      if (canonicalKey && canonicalKey !== 'name::' && indexByCanonical.has(canonicalKey)) {
        return indexByCanonical.get(canonicalKey)!;
      }
      for (const em of emails) {
        if (indexByEmail.has(em)) return indexByEmail.get(em)!;
      }
      for (const ph of phones) {
        const d = normalizePhoneDigitsKey(ph);
        if (d.length >= 8 && indexByPhone.has(d)) return indexByPhone.get(d)!;
      }
      return -1;
    };

    const pickByFreshness = (
      baseVal: string | undefined,
      sibVal: string | undefined,
      siblingIsNewer: boolean
    ): string | undefined => {
      const a = baseVal?.trim() || '';
      const b = sibVal?.trim() || '';
      if (siblingIsNewer) return b || a || undefined;
      return a || b || undefined;
    };

    const enrichExistingWithOfficial = (
      existing: UnifiedTeamItem,
      rec: OfficialCredentialRecord
    ): UnifiedTeamItem => {
      const recTs = Number(rec.updatedAtMs || 0);
      if (existing.source === 'staff') {
        const m = existing.member;
        const staffTs = Number((m as { updatedAtMs?: number }).updatedAtMs || 0);
        const officialNewer = recTs > staffTs && recTs > 0;
        const mergedEmails = normalizeEmailList(
          officialNewer ? rec.email || m.email : m.email || rec.email,
          [
            ...(officialNewer ? rec.additionalEmails || [] : m.additionalEmails || []),
            ...(officialNewer ? [m.email, ...(m.additionalEmails || [])] : [rec.email, ...(rec.additionalEmails || [])]),
          ].filter((v): v is string => Boolean(v && !isInternalStaffEmail(v)))
        );
        const mergedPhones = normalizePhoneList(
          officialNewer ? rec.phone || m.phone : m.phone || rec.phone,
          [
            ...(m.additionalPhones || []),
            rec.phone || '',
            ...(rec.additionalPhones || []),
          ]
        );
        return {
          ...existing,
          member: {
            ...m,
            name: pickByFreshness(m.name, rec.name, officialNewer) || m.name,
            email: mergedEmails[0] || m.email,
            additionalEmails: mergedEmails.length > 1 ? mergedEmails.slice(1) : undefined,
            phone: mergedPhones[0] || m.phone,
            additionalPhones: mergedPhones.length > 1 ? mergedPhones.slice(1) : undefined,
            photoUrl: pickByFreshness(m.photoUrl, rec.photoUrl, officialNewer),
            plate: pickByFreshness(m.plate, rec.plate, officialNewer),
            rg: pickByFreshness(m.rg, rec.rg, officialNewer),
            cpf: pickByFreshness(m.cpf, rec.cpf, officialNewer),
            cnh: pickByFreshness(m.cnh, rec.cnh, officialNewer),
            cnhCategory: pickByFreshness(m.cnhCategory, rec.cnhCategory, officialNewer),
            cnhValidity: pickByFreshness(m.cnhValidity, rec.cnhValidity, officialNewer),
            cnhFirstLicense: pickByFreshness(m.cnhFirstLicense, rec.cnhFirstLicense, officialNewer),
            cnhObservations: pickByFreshness(m.cnhObservations, rec.cnhObservations, officialNewer),
            signatureName: pickByFreshness(m.signatureName, rec.signatureName, officialNewer),
            holderSignatureMode: officialNewer
              ? rec.holderSignatureMode || m.holderSignatureMode
              : m.holderSignatureMode || rec.holderSignatureMode,
            holderSignatureDataUrl: pickByFreshness(
              m.holderSignatureDataUrl,
              rec.holderSignatureDataUrl,
              officialNewer
            ),
            credentialIssuedAt: m.credentialIssuedAt || rec.credentialIssuedAt,
          },
        };
      }
      if (existing.source === 'courier') {
        const c = existing.courier;
        const courierTs = Number((c as { updatedAtMs?: number }).updatedAtMs || 0);
        const officialNewer = recTs > courierTs && recTs > 0;
        const mergedEmails = normalizeEmailList(
          officialNewer ? rec.email || c.email : c.email || rec.email,
          [...(c.additionalEmails || []), rec.email || '', ...(rec.additionalEmails || [])]
        );
        const mergedPhones = normalizePhoneList(
          officialNewer ? rec.phone || c.phone : c.phone || rec.phone,
          [...(c.additionalPhones || []), rec.phone || '', ...(rec.additionalPhones || [])]
        );
        return {
          ...existing,
          courier: {
            ...c,
            name: pickByFreshness(c.name, rec.name, officialNewer) || c.name,
            email: mergedEmails[0] || c.email,
            additionalEmails: mergedEmails.length > 1 ? mergedEmails.slice(1) : undefined,
            phone: mergedPhones[0] || c.phone,
            additionalPhones: mergedPhones.length > 1 ? mergedPhones.slice(1) : undefined,
            photoUrl: pickByFreshness(c.photoUrl, rec.photoUrl, officialNewer),
            plate: pickByFreshness(c.plate, rec.plate, officialNewer) || '',
            rg: pickByFreshness(c.rg, rec.rg, officialNewer),
            cpf: pickByFreshness(c.cpf, rec.cpf, officialNewer),
            cnh: pickByFreshness(c.cnh, rec.cnh, officialNewer),
            cnhCategory: pickByFreshness(c.cnhCategory, rec.cnhCategory, officialNewer),
            cnhValidity: pickByFreshness(c.cnhValidity, rec.cnhValidity, officialNewer),
            cnhFirstLicense: pickByFreshness(c.cnhFirstLicense, rec.cnhFirstLicense, officialNewer),
            cnhObservations: pickByFreshness(c.cnhObservations, rec.cnhObservations, officialNewer),
            signatureName: pickByFreshness(c.signatureName, rec.signatureName, officialNewer),
            holderSignatureMode: officialNewer
              ? rec.holderSignatureMode || c.holderSignatureMode
              : c.holderSignatureMode || rec.holderSignatureMode,
            holderSignatureDataUrl: pickByFreshness(
              c.holderSignatureDataUrl,
              rec.holderSignatureDataUrl,
              officialNewer
            ),
            credentialIssuedAt: c.credentialIssuedAt || rec.credentialIssuedAt,
          },
        };
      }
      return existing;
    };

    staffMembers.forEach((m) => {
      const emails = normalizeEmailList(m.email, m.additionalEmails);
      const phones = normalizePhoneList(m.phone, m.additionalPhones);
      const cKey = resolveCanonicalPersonKey({
        name: m.name,
        email: emails[0],
        additionalEmails: emails.slice(1),
      });
      if (findExistingIndex(cKey, emails, phones) >= 0) return;
      const idx = list.length;
      list.push({ key: `staff::${m.uid}`, source: 'staff', member: m });
      registerKeys(idx, cKey, emails, phones);
    });

    couriers.forEach((c) => {
      const emails = normalizeEmailList(c.email, c.additionalEmails);
      const phones = normalizePhoneList(c.phone, c.additionalPhones);
      const cKey = resolveCanonicalPersonKey({
        name: c.name,
        email: emails[0],
        additionalEmails: emails.slice(1),
      });
      if (findExistingIndex(cKey, emails, phones) >= 0) return;
      const idx = list.length;
      list.push({ key: `courier::${c.id}`, source: 'courier', courier: c });
      registerKeys(idx, cKey, emails, phones);
    });

    officialCredentials.forEach((rec) => {
      const emails = normalizeEmailList(rec.email, rec.additionalEmails);
      const phones = normalizePhoneList(rec.phone, rec.additionalPhones);
      const cKey = resolveCanonicalPersonKey({
        name: rec.name,
        email: emails[0],
        additionalEmails: emails.slice(1),
      });
      const existingIdx = findExistingIndex(cKey, emails, phones);
      if (existingIdx >= 0) {
        list[existingIdx] = enrichExistingWithOfficial(list[existingIdx], rec);
        registerKeys(existingIdx, cKey, emails, phones);
        return;
      }
      const idx = list.length;
      list.push({ key: `official::${rec.id}`, source: 'official', official: rec });
      registerKeys(idx, cKey, emails, phones);
    });

    // Ordenação hierárquica institucional uniforme: Diretor (Walter) -> Arquiteto (Julio) -> ADM -> Equipe -> Motociclistas (Alan, demais)
    return list.sort((a, b) => {
      const rankOf = (item: UnifiedTeamItem): number => {
        if (item.source === 'staff') {
          return resolvePersonHierarchyRank({
            name: item.member.name,
            email: item.member.email,
            additionalEmails: item.member.additionalEmails,
            jobTitle: item.member.jobTitle,
            tier: item.member.role === 'admin' ? 'admin' : 'funcionario',
            isCourier: /entregador|motoboy|motociclista/i.test(item.member.jobTitle || ''),
          });
        }
        if (item.source === 'courier') {
          return resolvePersonHierarchyRank({
            name: item.courier.name,
            email: item.courier.email,
            additionalEmails: item.courier.additionalEmails,
            jobTitle: item.courier.jobTitle || 'Motociclista',
            tier: 'entregador',
            isCourier: true,
          });
        }
        return resolvePersonHierarchyRank({
          name: item.official.name,
          email: item.official.email,
          additionalEmails: item.official.additionalEmails,
          jobTitle: item.official.jobTitle,
          tier: item.official.tier,
          isCourier: item.official.isCourier,
        });
      };
      const diff = rankOf(a) - rankOf(b);
      if (diff !== 0) return diff;
      const nameA =
        a.source === 'staff' ? a.member.name : a.source === 'courier' ? a.courier.name : a.official.name;
      const nameB =
        b.source === 'staff' ? b.member.name : b.source === 'courier' ? b.courier.name : b.official.name;
      return nameA.localeCompare(nameB, 'pt-BR', { sensitivity: 'base' });
    });
  }, [staffMembers, couriers, officialCredentials]);

  const [syncedCredentialsCount, setSyncedCredentialsCount] = useState<number | null>(null);

  const startEditUnifiedItem = (item: UnifiedTeamItem) => {
    setEditingTeamKey(item.key);
    if (item.source === 'staff') {
      setTeamDraft(buildDraftFromStaff(item.member));
      setTeamStaffPerms({
        role: item.member.role,
        canOrders: item.member.canOrders,
        canKitchen: item.member.canKitchen,
        canDelivery: item.member.canDelivery,
        canFinance: item.member.canFinance,
        active: item.member.active,
        disableRoleSelect: item.member.uid === currentUser?.uid,
      });
    } else if (item.source === 'courier') {
      setTeamDraft(buildDraftFromCourier(item.courier));
      setTeamStaffPerms(null);
    } else {
      setTeamDraft(buildDraftFromOfficial(item.official));
      setTeamStaffPerms(null);
    }
  };

  const persistOfficialRecord = async (nextRec: OfficialCredentialRecord) => {
    const exists = officialCredentials.some((item) => item.id === nextRec.id);
    const updatedList = exists
      ? officialCredentials.map((item) => (item.id === nextRec.id ? nextRec : item))
      : [...officialCredentials, nextRec];
    setOfficialCredentials(updatedList);
    try {
      localStorage.setItem(OFFICIAL_CREDENTIALS_CACHE_KEY, JSON.stringify(updatedList));
    } catch {
      // ignore storage quota
    }
    if (currentUser?.emailVerified) {
      await saveOfficialCredential(nextRec);
    }
  };

  const syncOfficialCredentialFromPerson = async (person: {
    name: string;
    jobTitle: string;
    additionalJobTitles?: string[];
    tier: 'admin' | 'funcionario' | 'entregador' | 'desenvolvedor';
    isCourier: boolean;
    hasCnh?: boolean;
    email?: string;
    additionalEmails?: string[];
    phone?: string;
    additionalPhones?: string[];
    plate?: string;
    photoUrl?: string;
    rg?: string;
    cpf?: string;
    cnh?: string;
    cnhCategory?: string;
    cnhValidity?: string;
    cnhFirstLicense?: string;
    cnhObservations?: string;
    signatureName?: string;
    holderSignatureMode?: 'caneta_impressa' | 'desenhada';
    holderSignatureDataUrl?: string;
    credentialIssuedAt?: string;
    credentialLastPrintedAt?: string;
    credentialRevoked?: boolean;
    credentialRevokedAt?: string;
    active?: boolean;
  }) => {
    const emails = normalizeEmailList(person.email, person.additionalEmails);
    const phones = normalizePhoneList(person.phone, person.additionalPhones);
    const cKey = resolveCanonicalPersonKey({
      name: person.name,
      email: emails[0],
      additionalEmails: emails.slice(1),
    });

    let matchedOfficial = officialCredentials.find((rec) => {
      const rEmails = normalizeEmailList(rec.email, rec.additionalEmails);
      const rKey = resolveCanonicalPersonKey({
        name: rec.name,
        email: rEmails[0],
        additionalEmails: rEmails.slice(1),
      });
      return rKey === cKey || (emails[0] && rEmails.includes(emails[0]));
    });

    if (!matchedOfficial) {
      const canonicalId = isWalterCredentialHolder({
        name: person.name,
        email: emails[0],
        additionalEmails: emails.slice(1),
      })
        ? CANONICAL_WALTER_CRED_ID
        : isJulioCredentialHolder({
              name: person.name,
              email: emails[0],
              additionalEmails: emails.slice(1),
              tier: person.tier,
            })
          ? CANONICAL_JULIO_CRED_ID
          : isAlanCredentialHolder({
                name: person.name,
              })
            ? CANONICAL_ALAN_CRED_ID
            : null;
      if (canonicalId) {
        matchedOfficial =
          officialCredentials.find((rec) => rec.id === canonicalId) || {
            id: canonicalId,
            name: person.name,
            jobTitle: person.jobTitle,
            tier: canonicalId === CANONICAL_JULIO_CRED_ID ? 'desenvolvedor' : person.tier,
            isCourier: person.isCourier,
            active: person.active !== false,
            updatedAtMs: 0,
          };
      }
    }

    if (!matchedOfficial) return;

    await persistOfficialRecord({
      ...matchedOfficial,
      name: person.name,
      jobTitle: person.jobTitle,
      additionalJobTitles: person.additionalJobTitles,
      tier:
        matchedOfficial.id === CANONICAL_JULIO_CRED_ID
          ? 'desenvolvedor'
          : person.tier,
      isCourier: person.isCourier,
      hasCnh: person.hasCnh,
      email: emails[0] || matchedOfficial.email,
      additionalEmails: emails.length > 1 ? emails.slice(1) : undefined,
      phone: phones[0] || undefined,
      additionalPhones: phones.length > 1 ? phones.slice(1) : undefined,
      plate: person.plate,
      photoUrl: person.photoUrl,
      rg: person.rg,
      cpf: person.cpf,
      cnh: person.cnh,
      cnhCategory: person.cnhCategory,
      cnhValidity: person.cnhValidity,
      cnhFirstLicense: person.cnhFirstLicense,
      cnhObservations: person.cnhObservations,
      signatureName: person.signatureName,
      holderSignatureMode: person.holderSignatureMode || matchedOfficial.holderSignatureMode,
      holderSignatureDataUrl: person.holderSignatureDataUrl,
      credentialIssuedAt:
        person.credentialIssuedAt ||
        matchedOfficial.credentialIssuedAt ||
        new Date().toLocaleDateString('pt-BR'),
      credentialLastPrintedAt:
        person.credentialLastPrintedAt || matchedOfficial.credentialLastPrintedAt,
      credentialRevoked: Boolean(person.credentialRevoked),
      credentialRevokedAt: person.credentialRevokedAt,
      active: person.active !== false,
      updatedAtMs: Date.now(),
    });
  };

  const handleSaveUnifiedItem = async (item: UnifiedTeamItem) => {
    if (!teamDraft || !teamDraft.name.trim()) return;
    const rawName = teamDraft.name.trim();
    const allEmails = normalizeEmailList(teamDraft.email, teamDraft.additionalEmails);
    const allPhones = normalizePhoneList(teamDraft.phone, teamDraft.additionalPhones);
    setSavingStaff(true);
    setStaffFeedback(null);

    try {
      if (item.source === 'staff') {
        const original = item.member;
        const perms = teamStaffPerms || {
          role: original.role,
          canOrders: original.canOrders,
          canKitchen: original.canKitchen,
          canDelivery: original.canDelivery,
          canFinance: original.canFinance,
          active: original.active,
        };
        const cleanName =
          resolveCanonicalHolderName({
            name: rawName,
            email: allEmails[0],
            additionalEmails: allEmails.slice(1),
            tier: perms.role === 'admin' ? 'admin' : 'funcionario',
          }) || rawName;
        const resolvedEmail = allEmails[0]
          ? allEmails[0]
          : isInternalStaffEmail(original.email)
            ? original.email
            : buildInternalStaffEmail(cleanName);
        const orderedTitles = resolveOrderedJobTitlesForHolder({
          name: cleanName,
          email: allEmails[0],
          additionalEmails: allEmails.slice(1),
          jobTitle: teamDraft.jobTitle.trim() || jobTitles[0] || 'Funcionário',
          additionalJobTitles: teamDraft.additionalJobTitles,
          tier: perms.role === 'admin' ? 'admin' : 'funcionario',
        });

        const nextMember: StaffMember = {
          ...original,
          uid: original.uid,
          email: resolvedEmail,
          additionalEmails: allEmails.length > 1 ? allEmails.slice(1) : undefined,
          phone: allPhones[0] || undefined,
          additionalPhones: allPhones.length > 1 ? allPhones.slice(1) : undefined,
          loginPasswordEnabled: Boolean(
            teamDraft.loginPasswordEnabled || uidsWithPassword.has(original.uid)
          ),
          name: cleanName,
          role: perms.role,
          jobTitle: orderedTitles.primaryTitle,
          additionalJobTitles:
            orderedTitles.secondaryTitles.length > 0
              ? orderedTitles.secondaryTitles
              : undefined,
          canOrders: perms.role === 'admin' ? true : perms.canOrders,
          canKitchen: perms.role === 'admin' ? true : perms.canKitchen,
          canDelivery: perms.role === 'admin' ? true : perms.canDelivery,
          canFinance: perms.role === 'admin' ? true : perms.canFinance,
          active: perms.active,
          photoUrl: teamDraft.photoUrl.trim() || undefined,
          plate: teamDraft.hasCnh
            ? teamDraft.plate.trim().toUpperCase() || undefined
            : undefined,
          rg: teamDraft.rg.trim() || undefined,
          cpf: teamDraft.cpf.trim() || undefined,
          hasCnh: teamDraft.hasCnh,
          cnh: teamDraft.hasCnh ? teamDraft.cnh.trim() || undefined : undefined,
          cnhCategory: teamDraft.hasCnh
            ? teamDraft.cnhCategory.trim().toUpperCase() || undefined
            : undefined,
          cnhValidity: teamDraft.hasCnh
            ? teamDraft.cnhValidity.trim() || undefined
            : undefined,
          cnhFirstLicense: teamDraft.hasCnh
            ? teamDraft.cnhFirstLicense.trim() || undefined
            : undefined,
          cnhObservations: teamDraft.hasCnh
            ? teamDraft.cnhObservations.trim() || undefined
            : undefined,
          signatureName: teamDraft.signatureName.trim() || undefined,
          holderSignatureMode: teamDraft.holderSignatureMode,
          holderSignatureDataUrl:
            teamDraft.holderSignatureMode === 'desenhada' &&
            teamDraft.holderSignatureDataUrl.trim()
              ? teamDraft.holderSignatureDataUrl.trim()
              : undefined,
          credentialIssuedAt:
            original.credentialIssuedAt || new Date().toLocaleDateString('pt-BR'),
          credentialLastPrintedAt:
            teamDraft.credentialLastPrintedAt || original.credentialLastPrintedAt,
          credentialRevoked: Boolean(teamDraft.credentialRevoked),
          credentialRevokedAt: teamDraft.credentialRevoked
            ? teamDraft.credentialRevokedAt || new Date().toLocaleDateString('pt-BR')
            : undefined,
        };

        await updateStaffMember(nextMember);
        await syncOfficialCredentialFromPerson({
          name: nextMember.name,
          jobTitle: nextMember.jobTitle || 'Funcionário',
          additionalJobTitles: nextMember.additionalJobTitles,
          tier: nextMember.role === 'admin' ? 'admin' : 'funcionario',
          isCourier: /entregador|motoboy|motociclista/i.test(nextMember.jobTitle || ''),
          hasCnh: nextMember.hasCnh,
          email: allEmails[0] || undefined,
          additionalEmails: allEmails.length > 1 ? allEmails.slice(1) : undefined,
          phone: nextMember.phone,
          additionalPhones: nextMember.additionalPhones,
          plate: nextMember.plate,
          photoUrl: nextMember.photoUrl,
          rg: nextMember.rg,
          cpf: nextMember.cpf,
          cnh: nextMember.cnh,
          cnhCategory: nextMember.cnhCategory,
          cnhValidity: nextMember.cnhValidity,
          cnhFirstLicense: nextMember.cnhFirstLicense,
          cnhObservations: nextMember.cnhObservations,
          signatureName: nextMember.signatureName,
          holderSignatureMode: nextMember.holderSignatureMode,
          holderSignatureDataUrl: nextMember.holderSignatureDataUrl,
          credentialIssuedAt: nextMember.credentialIssuedAt,
          credentialLastPrintedAt: nextMember.credentialLastPrintedAt,
          credentialRevoked: nextMember.credentialRevoked,
          credentialRevokedAt: nextMember.credentialRevokedAt,
          active: nextMember.active,
        });
        if (allEmails.length > 0) {
          await Promise.all(
            allEmails.map((em) =>
              saveStaffInvite({
                email: em,
                additionalEmails: allEmails.filter((other) => other !== em),
                phone: allPhones[0] || undefined,
                additionalPhones: allPhones.length > 1 ? allPhones.slice(1) : undefined,
                name: nextMember.name,
                role: nextMember.role,
                jobTitle: nextMember.jobTitle,
                additionalJobTitles: nextMember.additionalJobTitles,
                canOrders: nextMember.canOrders,
                canKitchen: nextMember.canKitchen,
                canDelivery: nextMember.canDelivery,
                canFinance: nextMember.canFinance,
                active: nextMember.active,
              })
            )
          );
        }
        if (uidsWithPassword.has(original.uid)) {
          await syncPasswordVaultContacts({
            uid: original.uid,
            name: nextMember.name,
            jobTitle: nextMember.jobTitle || 'Funcionário',
            role: nextMember.role,
            emails: allEmails,
            phones: allPhones,
            canOrders: nextMember.canOrders,
            canKitchen: nextMember.canKitchen,
            canDelivery: nextMember.canDelivery,
            canFinance: nextMember.canFinance,
            active: nextMember.active,
          });
        }
        setStaffFeedback(`Cadastro de ${cleanName} (${orderedTitles.primaryTitle}) atualizado.`);
      } else if (item.source === 'courier') {
        await persistCourierDraft(item.courier, teamDraft);
        setStaffFeedback(`Cadastro e credencial de ${rawName} atualizados.`);
      } else {
        const orig = item.official;
        const cleanName =
          resolveCanonicalHolderName({
            name: rawName,
            email: allEmails[0],
            additionalEmails: allEmails.slice(1),
            tier: orig.tier,
          }) || rawName;
        const orderedTitles = resolveOrderedJobTitlesForHolder({
          name: cleanName,
          email: allEmails[0],
          additionalEmails: allEmails.slice(1),
          jobTitle: teamDraft.jobTitle.trim() || orig.jobTitle,
          additionalJobTitles: teamDraft.additionalJobTitles,
          tier: orig.tier,
        });
        const nextRec: OfficialCredentialRecord = {
          ...orig,
          name: cleanName,
          jobTitle: orderedTitles.primaryTitle,
          additionalJobTitles:
            orderedTitles.secondaryTitles.length > 0
              ? orderedTitles.secondaryTitles
              : undefined,
          email: allEmails[0] || undefined,
          additionalEmails: allEmails.length > 1 ? allEmails.slice(1) : undefined,
          phone: allPhones[0] || undefined,
          additionalPhones: allPhones.length > 1 ? allPhones.slice(1) : undefined,
          plate: teamDraft.hasCnh
            ? teamDraft.plate.trim().toUpperCase() || undefined
            : undefined,
          photoUrl: teamDraft.photoUrl.trim() || undefined,
          rg: teamDraft.rg.trim() || undefined,
          cpf: teamDraft.cpf.trim() || undefined,
          hasCnh: teamDraft.hasCnh,
          cnh: teamDraft.hasCnh ? teamDraft.cnh.trim() || undefined : undefined,
          cnhCategory: teamDraft.hasCnh
            ? teamDraft.cnhCategory.trim().toUpperCase() || undefined
            : undefined,
          cnhValidity: teamDraft.hasCnh
            ? teamDraft.cnhValidity.trim() || undefined
            : undefined,
          cnhFirstLicense: teamDraft.hasCnh
            ? teamDraft.cnhFirstLicense.trim() || undefined
            : undefined,
          cnhObservations: teamDraft.hasCnh
            ? teamDraft.cnhObservations.trim() || undefined
            : undefined,
          signatureName: teamDraft.signatureName.trim() || undefined,
          holderSignatureMode: teamDraft.holderSignatureMode,
          holderSignatureDataUrl:
            teamDraft.holderSignatureMode === 'desenhada' &&
            teamDraft.holderSignatureDataUrl.trim()
              ? teamDraft.holderSignatureDataUrl.trim()
              : undefined,
          credentialIssuedAt:
            orig.credentialIssuedAt || new Date().toLocaleDateString('pt-BR'),
          credentialLastPrintedAt:
            teamDraft.credentialLastPrintedAt || orig.credentialLastPrintedAt,
          credentialRevoked: Boolean(teamDraft.credentialRevoked),
          credentialRevokedAt: teamDraft.credentialRevoked
            ? teamDraft.credentialRevokedAt || new Date().toLocaleDateString('pt-BR')
            : undefined,
          active: teamDraft.active !== false,
          updatedAtMs: Date.now(),
        };
        await persistOfficialRecord(nextRec);
        if (uidsWithPassword.has(orig.id)) {
          await syncPasswordVaultContacts({
            uid: orig.id,
            name: cleanName,
            jobTitle: orderedTitles.primaryTitle,
            role: orig.tier === 'admin' || orig.tier === 'desenvolvedor' ? 'admin' : 'funcionario',
            emails: allEmails,
            phones: allPhones,
            canOrders: orig.tier === 'admin' || orig.tier === 'desenvolvedor',
            canKitchen: orig.tier === 'admin' || orig.tier === 'desenvolvedor',
            canDelivery: orig.isCourier || orig.tier === 'admin' || orig.tier === 'desenvolvedor',
            canFinance: orig.tier === 'admin' || orig.tier === 'desenvolvedor',
            active: teamDraft.active !== false,
          });
        }
        setStaffFeedback(`Dados e credencial de ${cleanName} atualizados.`);
      }

      setEditingTeamKey(null);
      setTeamDraft(null);
      setTeamStaffPerms(null);
    } catch (err) {
      setStaffFeedback(
        err instanceof Error ? err.message : 'Não foi possível salvar a edição.'
      );
    } finally {
      setSavingStaff(false);
    }
  };

  const startEditInvite = (inv: StaffInvite) => {
    setEditingInviteEmailKey(inv.email);
    setEditInviteName(inv.name);
    setEditInviteRole(inv.role);
    setEditInviteJobTitle(inv.jobTitle || jobTitles[0] || 'Funcionário');
    setEditInvitePerms({
      canOrders: inv.canOrders,
      canKitchen: inv.canKitchen,
      canDelivery: inv.canDelivery,
      canFinance: inv.canFinance,
      active: inv.active,
    });
  };

  const handleSaveEditedInvite = async (originalEmail: string) => {
    const cleanName = editInviteName.trim() || originalEmail;
    const resolvedJob = editInviteJobTitle.trim() || jobTitles[0] || 'Funcionário';
    setSavingStaff(true);
    setStaffFeedback(null);
    try {
      await saveStaffInvite({
        email: originalEmail,
        name: cleanName,
        role: editInviteRole,
        jobTitle: resolvedJob,
        canOrders: editInviteRole === 'admin' ? true : editInvitePerms.canOrders,
        canKitchen: editInviteRole === 'admin' ? true : editInvitePerms.canKitchen,
        canDelivery: editInviteRole === 'admin' ? true : editInvitePerms.canDelivery,
        canFinance: editInviteRole === 'admin' ? true : editInvitePerms.canFinance,
        active: editInvitePerms.active,
      });
      setEditingInviteEmailKey(null);
      setStaffFeedback(`Convite de ${cleanName} (${resolvedJob}) atualizado.`);
    } catch (err) {
      setStaffFeedback(
        err instanceof Error ? err.message : 'Não foi possível atualizar o convite.'
      );
    } finally {
      setSavingStaff(false);
    }
  };

  const [settingsSubView, setSettingsSubView] = useState<
    'equipe' | 'motoboys' | 'credenciais' | 'abertura' | 'checklist' | 'seguranca' | 'todos' | ''
  >('equipe');
  const [showJobTitlesPanel, setShowJobTitlesPanel] = useState(false);
  const [showAddStaffPanel, setShowAddStaffPanel] = useState(false);

  const showCouriers = settingsSubView === 'todos' || settingsSubView === 'motoboys';
  const showStaff = settingsSubView === 'todos' || settingsSubView === 'equipe';
  const showCredentialsManager =
    settingsSubView === 'todos' || settingsSubView === 'credenciais';
  const showShiftOpening =
    settingsSubView === 'todos' || settingsSubView === 'abertura';
  const showPreLaunchChecklist =
    settingsSubView === 'todos' || settingsSubView === 'checklist';
  const showSecurityHub =
    settingsSubView === 'todos' || settingsSubView === 'seguranca';

  return (
    <div className="space-y-4 font-brand-sans">
      {/* Panoramic Subsection Switcher (Equipe primeiro — Checklists organizados em abas dedicadas sem tomar a tela) */}
      <SubsectionJumpBar
        title="Equipe & Operação"
        activeId={settingsSubView}
        allowCollapseActive
        onSelect={(id) =>
          setSettingsSubView(
            id as
              | 'equipe'
              | 'motoboys'
              | 'credenciais'
              | 'abertura'
              | 'checklist'
              | 'seguranca'
              | 'todos'
              | ''
          )
        }
        items={[
          {
            id: 'equipe',
            label: 'Equipe Cadastrada',
            count: unifiedTeamList.length,
          },
          { id: 'motoboys', label: 'Motoboys', count: couriers.length },
          {
            id: 'credenciais',
            label: 'Credenciais Oficiais',
            count: syncedCredentialsCount ?? unifiedTeamList.length,
          },
          { id: 'seguranca', label: 'Erros & Segurança' },
          { id: 'abertura', label: 'Abertura 10h30' },
          { id: 'checklist', label: 'Pré-Abertura Go-Live' },
          { id: 'todos', label: 'Ver Tudo' },
        ]}
      />

      {showSecurityHub && (
        <AdminSecurityAndTroubleshootingHub
          storeSettings={storeSettings}
          currentUserUid={currentUser?.uid}
          onTriggerSync={onTriggerSync}
          onOpenBiometricModal={onOpenBiometricModal}
        />
      )}

      {/* Motoboys & Staff RBAC */}
      {(showCouriers || showStaff) && (
      <div className={`grid grid-cols-1 ${showCouriers && showStaff ? 'lg:grid-cols-2' : ''} gap-4`}>
        {/* Couriers CRUD — Somente já cadastrados por padrão; botão (+) sem texto no canto direito */}
        {showCouriers && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 space-y-3 shadow-[0_2px_8px_rgba(45,28,21,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-brand-impact text-base text-[#2D1C15] tracking-wide uppercase flex items-center gap-1.5 min-w-0">
              <MotorcycleIcon className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span className="truncate">
                ENTREGADORES MOTOCICLETA (<span className="font-price">{couriers.length}</span>)
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAddCourierPanel((prev) => !prev)}
              aria-label={
                showAddCourierPanel
                  ? 'Fechar cadastro de motociclista'
                  : 'Cadastrar novo motociclista'
              }
              title={
                showAddCourierPanel
                  ? 'Fechar cadastro'
                  : 'Cadastrar novo motociclista'
              }
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-[#3E482A] hover:text-[#2D1C15] transition-colors shrink-0"
            >
              {showAddCourierPanel ? (
                <X className="w-5 h-5" />
              ) : (
                <Plus className="w-5 h-5" />
              )}
            </button>
          </div>

          {showAddCourierPanel && (() => {
            const courierSuggestions = findTeamProfileSuggestions(
              {
                name: courierName,
                phone: courierPhone,
              },
              teamDirectoryProfiles
            );
            return (
              <form
                onSubmit={(e) => void handleAddCourier(e)}
                className="bg-[#FAF6EA]/80 rounded-lg p-3 space-y-2.5 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-3 gap-y-2">
                  <label className="flex flex-col text-left">
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E]">
                      Nome do motociclista
                    </span>
                    <input
                      type="text"
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      maxLength={120}
                      placeholder="Nome completo"
                      className="min-h-[40px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[13.5px] font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/45"
                    />
                  </label>
                  <label className="flex flex-col text-left">
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E]">
                      Celular
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={courierPhone}
                      onChange={(e) => setCourierPhone(formatBrazilPhoneInput(e.target.value))}
                      maxLength={20}
                      placeholder="(21) 99999-9999"
                      className="min-h-[40px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[13.5px] font-semibold font-price text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/45"
                    />
                  </label>
                  <label className="flex flex-col text-left">
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E]">
                      Placa da moto
                    </span>
                    <input
                      type="text"
                      value={courierPlate}
                      onChange={(e) => setCourierPlate(formatBrazilPlateInput(e.target.value))}
                      maxLength={8}
                      placeholder="ABC1D23"
                      className="min-h-[40px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[13.5px] font-semibold uppercase font-mono text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/45"
                    />
                  </label>
                </div>

                {courierSuggestions.length > 0 && (
                  <div className="rounded-lg bg-[#FFFFFF] border border-[#3E482A]/25 p-2 space-y-1.5">
                    <p className="text-[10.5px] font-bold text-[#6B4D3E] flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Cadastro reconhecido — evite duplicata:</span>
                    </p>
                    {courierSuggestions.slice(0, 2).map((s) => (
                      <div
                        key={s.profile.key}
                        className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="text-[#55643A] font-semibold">
                          {s.profile.name} · {s.profile.jobTitle} ({s.reason})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCourierName(s.profile.name);
                            if (s.profile.primaryPhone) setCourierPhone(s.profile.primaryPhone);
                            if (s.profile.plate) setCourierPlate(s.profile.plate);
                          }}
                          className="min-h-[36px] px-2 text-[11px] font-bold text-[#3E482A] underline underline-offset-4"
                        >
                          Resgatar dados
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowAddCourierPanel(false)}
                    className="min-h-[44px] px-2.5 text-xs font-medium text-[#6B4D3E] hover:text-[#2D1C15]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={!courierName.trim()}
                    className="min-h-[44px] px-4 rounded-md bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] font-bold text-xs disabled:opacity-45 transition-colors"
                  >
                    Salvar Motociclista
                  </button>
                </div>
              </form>
            );
          })()}

          <div className="divide-y divide-[#2D1C15]/10 bg-[#F8F2EA]/75 border border-[#2D1C15]/10 rounded-lg">
            {couriers.length === 0 && (
              <p className="px-3 py-4 text-xs text-[#6B4D3E] text-center">
                Nenhum motociclista cadastrado ainda. Toque no botão + acima para cadastrar.
              </p>
            )}
            {couriers.map((c) => {
              const isEditingCourier = editingCourierId === c.id && courierDraft !== null;
              const canonicalCourierName =
                resolveCanonicalHolderName({
                  name: c.name,
                  email: c.email,
                  additionalEmails: c.additionalEmails,
                  tier: 'entregador',
                }) || c.name;
              const orderedCourierTitles = resolveOrderedJobTitlesForHolder({
                name: canonicalCourierName,
                email: c.email,
                additionalEmails: c.additionalEmails,
                jobTitle: c.jobTitle || 'Motociclista',
                additionalJobTitles: c.additionalJobTitles,
                tier: 'entregador',
              });
              const allCourierPhones = normalizePhoneList(c.phone, c.additionalPhones);
              const allCourierEmails = normalizeEmailList(c.email, c.additionalEmails);
              const courierBiometrics = biometricByUid[c.id] || [];
              const courierDigitalStatus: CollaboratorDigitalStatus =
                courierBiometrics.length > 0
                  ? 'ativa'
                  : uidsWithPassword.has(c.id) || allCourierEmails.length > 0
                    ? 'pendente'
                    : 'ausente';

              return (
                <div key={c.id} className="px-3 py-2 text-xs">
                  {isEditingCourier && courierDraft ? (
                    <CredentialFieldsEditor
                      title="Dados & Documentos para Credencial Funcional"
                      draft={courierDraft}
                      onChange={setCourierDraft}
                      onPickPhoto={(file) =>
                        handleUploadWorkerPhoto(
                          file,
                          (url) =>
                            setCourierDraft((prev) =>
                              prev ? { ...prev, photoUrl: url } : prev
                            ),
                          courierDraft.name || canonicalCourierName
                        )
                      }
                      defaultResponsiblePlaceholder={defaultResponsibleName}
                      jobTitleOptions={jobTitles}
                      knownProfiles={teamDirectoryProfiles}
                      excludeProfileKey={`courier::${c.id}`}
                      onApplyRecognizedProfile={(profile) =>
                        setCourierDraft((prev) =>
                          prev ? applyRecognizedProfileToDraft(prev, profile) : prev
                        )
                      }
                      passwordConfigured={uidsWithPassword.has(c.id)}
                      onSaveIndividualPassword={(pw) =>
                        saveIndividualPasswordForTarget({
                          uid: c.id,
                          draft: courierDraft,
                          role: 'funcionario',
                          canOrders: false,
                          canKitchen: false,
                          canDelivery: true,
                          canFinance: false,
                          password: pw,
                        })
                      }
                      onRemoveIndividualPassword={() =>
                        removeIndividualPasswordForTarget(c.id)
                      }
                      biometricPasskeys={courierBiometrics}
                      digitalStatus={courierDigitalStatus}
                      initialOpenSection={editingCourierInitialSection}
                      onRegisterBiometric={(opts) =>
                        registerBiometricForTarget({
                          uid: c.id,
                          draft: courierDraft,
                          role: 'funcionario',
                          canOrders: false,
                          canKitchen: false,
                          canDelivery: true,
                          canFinance: false,
                          allowReplace: opts?.allowReplace,
                          deviceLabel: opts?.deviceLabel,
                        })
                      }
                      onRemoveBiometric={(credId) => removeBiometricForTarget(c.id, credId)}
                      saving={savingCourier}
                      saveLabel="Salvar Dados"
                      onSave={() => void handleSaveEditedCourier(c)}
                      onCancel={() => {
                        setEditingCourierId(null);
                        setCourierDraft(null);
                      }}
                    />
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-[13px] leading-tight text-[#2D1C15] truncate">
                          {canonicalCourierName}
                          {!c.active && (
                            <span className="font-semibold text-[11px] text-red-700">
                              {' '}· Inativo
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] leading-tight text-[#3E482A] font-medium truncate">
                          {orderedCourierTitles.primaryTitle}
                          {orderedCourierTitles.secondaryTitles.length > 0 && (
                            <span className="text-[#55643A] font-normal">
                              {' '}· {orderedCourierTitles.secondaryTitles.join(' · ')}
                            </span>
                          )}
                          {(c.plate || allCourierPhones.length > 0 || allCourierEmails.length > 0) && (
                            <span className="text-[#6B4D3E] font-normal">
                              {c.plate ? ` · ${c.plate}` : ''}
                              {allCourierPhones[0] ? ` · ${allCourierPhones[0]}` : ''}
                              {allCourierPhones.length > 1 ? ` (+${allCourierPhones.length - 1})` : ''}
                              {allCourierEmails[0] ? ` · ${allCourierEmails[0]}` : ''}
                            </span>
                          )}
                          <span
                            className={
                              courierDigitalStatus === 'ativa'
                                ? ' text-[#3E482A] font-semibold'
                                : courierDigitalStatus === 'pendente'
                                  ? ' text-[#9A6E00] font-semibold'
                                  : ' text-[#B91C1C] font-semibold'
                            }
                          >
                            {courierDigitalStatus === 'ativa'
                              ? ` · Digital ativa (${courierBiometrics.length})`
                              : courierDigitalStatus === 'pendente'
                                ? ' · Digital pendente'
                                : ' · Sem digital'}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-0 shrink-0 -mr-1.5">
                        <button
                          type="button"
                          onClick={() => saveCourier({ ...c, active: !c.active })}
                          className={`min-h-[44px] px-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                            c.active
                              ? 'text-[#3E482A] hover:text-[#2D1C15]'
                              : 'text-[#6B4D3E]/70 hover:text-[#2D1C15]'
                          }`}
                          title={c.active ? 'Marcar como inativo' : 'Marcar como ativo'}
                        >
                          {c.active ? 'Ativo' : 'Off'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCredentialModalTarget({
                              source: 'courier',
                              data: {
                                id: c.id,
                                name: canonicalCourierName,
                                email: allCourierEmails[0],
                                additionalEmails: allCourierEmails.slice(1),
                                jobTitle: orderedCourierTitles.primaryTitle,
                                additionalJobTitles: orderedCourierTitles.secondaryTitles,
                                isCourier: true,
                                credentialTier: 'entregador',
                                photoUrl: c.photoUrl,
                                rg: c.rg,
                                cpf: c.cpf,
                                cnh: c.cnh,
                                cnhCategory: c.cnhCategory,
                                cnhValidity: c.cnhValidity,
                                cnhFirstLicense: c.cnhFirstLicense,
                                cnhObservations: c.cnhObservations,
                                plate: c.plate,
                                phone: allCourierPhones[0],
                                additionalPhones: allCourierPhones.slice(1),
                                signatureName: c.signatureName,
                                holderSignatureMode: c.holderSignatureMode,
                                holderSignatureDataUrl: c.holderSignatureDataUrl,
                                credentialIssuedAt: c.credentialIssuedAt,
                                active: c.active,
                              },
                            })
                          }
                          title={`Credencial de ${canonicalCourierName}`}
                          aria-label={`Abrir credencial de ${canonicalCourierName}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#3E482A] hover:text-[#2D1C15] transition-colors"
                        >
                          <BadgeCheck className="w-[18px] h-[18px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditCourier(c, 'digital')}
                          title={
                            courierDigitalStatus === 'ativa'
                              ? `Digital ativa (${courierBiometrics.length}) · Gerenciar de ${canonicalCourierName}`
                              : courierDigitalStatus === 'pendente'
                                ? `Digital pendente · Cadastrar de ${canonicalCourierName}`
                                : `Sem digital · Lacuna de cadastro de ${canonicalCourierName}`
                          }
                          aria-label={`Credencial digital (${courierDigitalStatus}) de ${canonicalCourierName}`}
                          className={`min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors ${
                            courierDigitalStatus === 'ativa'
                              ? 'text-[#3E482A] hover:text-[#2D1C15]'
                              : courierDigitalStatus === 'pendente'
                                ? 'text-[#9A6E00] hover:text-[#2D1C15]'
                                : 'text-[#B91C1C]/80 hover:text-[#B91C1C]'
                          }`}
                        >
                          <Fingerprint className="w-[17px] h-[17px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditCourier(c, null)}
                          title={`Editar ${canonicalCourierName}`}
                          aria-label={`Editar motociclista ${canonicalCourierName}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                        >
                          <Pencil className="w-[16px] h-[16px]" />
                        </button>
                        {confirmDeleteCourierId === c.id ? (
                          <div className="flex items-center gap-1 pl-1">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCourierId(null)}
                              className="min-h-[44px] px-1.5 text-[11px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15]"
                            >
                              Não
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteCourier(c.id);
                                setConfirmDeleteCourierId(null);
                              }}
                              className="min-h-[44px] px-1.5 text-[11px] font-bold text-red-700 hover:text-red-900"
                            >
                              Apagar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCourierId(c.id)}
                            title={`Remover ${c.name}`}
                            aria-label={`Remover entregador ${c.name}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6B4D3E]/70 hover:text-red-700 transition-colors"
                          >
                            <Trash2 className="w-[16px] h-[16px]" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        )}

        {/* Staff & Roles Full CRUD Management */}
        {showStaff && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl p-3.5 sm:p-4 space-y-3">
          {/* Compact Top Header — Minimal Unboxed Actions */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-brand-impact text-base sm:text-lg text-[#2D1C15] tracking-wide uppercase flex items-center gap-1.5 min-w-0">
              <Shield className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span className="truncate">
                Equipe (<span className="font-price">{unifiedTeamList.length}</span>)
              </span>
            </h3>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowAddStaffPanel((prev) => !prev);
                  setShowJobTitlesPanel(false);
                }}
                className={`min-h-[44px] inline-flex items-center gap-1 text-xs font-bold transition-colors whitespace-nowrap ${
                  showAddStaffPanel
                    ? 'text-[#6B4D3E] hover:text-[#2D1C15]'
                    : 'text-[#3E482A] hover:text-[#2D1C15]'
                }`}
              >
                {showAddStaffPanel ? (
                  <>
                    <X className="w-4 h-4 shrink-0" />
                    <span>Fechar</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>Novo</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowJobTitlesPanel((prev) => !prev);
                  setShowAddStaffPanel(false);
                }}
                className={`min-h-[44px] inline-flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  showJobTitlesPanel
                    ? 'text-[#2D1C15] underline underline-offset-4 decoration-2'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span>{showJobTitlesPanel ? 'Fechar' : 'Funções'}</span>
              </button>
            </div>
          </div>

          {/* Quick Search Bar — Always anchored at the very top of Equipe Cadastrada */}
          <div className="flex items-center gap-2 border-b border-[#2D1C15]/12 pb-1">
            <Search className="w-4 h-4 text-[#6B4D3E]/65 shrink-0" />
            <input
              type="text"
              value={teamSearch}
              onChange={(e) => setTeamSearch(e.target.value)}
              placeholder="Buscar por nome, cargo ou documento..."
              aria-label="Buscar funcionário por nome ou cargo"
              className="w-full min-h-[40px] bg-transparent border-0 text-[13px] font-medium text-[#2D1C15] placeholder:text-[#6B4D3E]/50 placeholder:font-normal focus:outline-none"
            />
            {teamSearch && (
              <button
                type="button"
                onClick={() => setTeamSearch('')}
                aria-label="Limpar busca"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {staffFeedback && (
            <div
              role="status"
              className="rounded-lg bg-[#EEF3EB] px-3 py-2 text-xs text-[#2D1C15] font-medium flex items-center justify-between gap-2"
            >
              <span>{staffFeedback}</span>
              <button
                type="button"
                onClick={() => setStaffFeedback(null)}
                aria-label="Fechar aviso"
                className="min-h-[36px] min-w-[36px] -mr-1.5 flex items-center justify-center text-[#4F362B] hover:text-[#2D1C15] shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 1. Custom Job Titles (Funções) CRUD — Collapsed by default */}
          {showJobTitlesPanel && (
          <div className="bg-[#FAF6EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2 text-xs">
            <p className="text-[11px] font-bold text-[#2D1C15] uppercase flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>Gerenciar Funções / Cargos ({jobTitles.length})</span>
            </p>

            <form onSubmit={(e) => void handleAddJobTitle(e)} className="flex gap-1.5">
              <input
                type="text"
                value={newJobTitleInput}
                onChange={(e) => setNewJobTitleInput(e.target.value)}
                maxLength={80}
                placeholder="Nova função (ex.: Cozinheira, Ajudante, Caixa...)"
                className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#2D1C15]"
              />
              <button
                type="submit"
                disabled={savingJobTitles || !newJobTitleInput.trim()}
                className="px-3 min-h-[38px] rounded-[3px] bg-[#3E482A] hover:brightness-110 disabled:opacity-50 text-[#FAF6EA] font-bold text-[11px] uppercase tracking-wider shrink-0 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Função</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {jobTitles.map((title) => (
                <div
                  key={title}
                  className="inline-flex items-center gap-1 bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-md px-2 py-1 text-[11px] text-[#2D1C15]"
                >
                  {editingJobTitle === title ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={editingJobTitleDraft}
                        onChange={(e) => setEditingJobTitleDraft(e.target.value)}
                        maxLength={80}
                        aria-label="Editar nome da função"
                        className="w-32 px-1.5 py-0.5 rounded bg-[#FAF6EA] border border-[#3E482A]/40 text-[11px] text-[#2D1C15]"
                      />
                      <button
                        type="button"
                        disabled={savingJobTitles}
                        onClick={() => void handleSaveEditedJobTitle(title)}
                        aria-label="Salvar função"
                        className="p-1 rounded bg-[#3E482A] text-[#FAF6EA]"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingJobTitle(null);
                          setEditingJobTitleDraft('');
                        }}
                        aria-label="Cancelar edição da função"
                        className="p-1 rounded bg-[#F8F2EA] text-[#4F362B]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : confirmDeleteJobTitle === title ? (
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-red-800">{title}?</span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteJobTitle(null)}
                        className="px-1.5 py-0.5 rounded bg-[#F8F2EA] text-[#2D1C15] font-bold text-[10px]"
                      >
                        Não
                      </button>
                      <button
                        type="button"
                        disabled={savingJobTitles}
                        onClick={() => void handleRemoveJobTitle(title)}
                        className="px-1.5 py-0.5 rounded bg-red-600 text-white font-bold text-[10px]"
                      >
                        Apagar
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="font-semibold">{title}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingJobTitle(title);
                          setEditingJobTitleDraft(title);
                          setConfirmDeleteJobTitle(null);
                        }}
                        aria-label={`Editar função ${title}`}
                        className="p-0.5 text-[#6B4D3E] hover:text-[#3E482A]"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      {jobTitles.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteJobTitle(title);
                            setEditingJobTitle(null);
                          }}
                          aria-label={`Remover função ${title}`}
                          className="p-0.5 text-[#6B4D3E] hover:text-red-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
          )}

          {/* 2. Add New Employee (Collapsed by default — Títulos marrom, dados verde musgo claro, múltiplos contatos/funções e senha individual) */}
          {showAddStaffPanel && (() => {
            const staffSuggestions = findTeamProfileSuggestions(
              {
                name: inviteName,
                email: inviteEmail,
                phone: invitePhone,
                jobTitle: inviteJobTitle,
                docValue: invitePrimaryDocValue,
              },
              teamDirectoryProfiles
            );

            const applySuggestionToAddForm = (profile: TeamDirectoryProfile) => {
              setInviteName(profile.name);
              setInviteJobTitle(profile.jobTitle);
              setInviteAdditionalJobTitles(profile.additionalJobTitles);
              setInviteEmail(profile.primaryEmail);
              setInviteAdditionalEmails(profile.additionalEmails);
              setInvitePhone(profile.primaryPhone);
              setInviteAdditionalPhones(profile.additionalPhones);
              setInviteRole(profile.role);
              setInviteHasCnh(profile.hasCnh);
              if (profile.cnh) {
                setInvitePrimaryDocKind('cnh');
                setInvitePrimaryDocValue(profile.cnh);
              } else if (profile.cpf) {
                setInvitePrimaryDocKind('cpf');
                setInvitePrimaryDocValue(profile.cpf);
              } else if (profile.rg) {
                setInvitePrimaryDocKind('rg');
                setInvitePrimaryDocValue(profile.rg);
              }
              setPermOrders(profile.canOrders);
              setPermKitchen(profile.canKitchen);
              setPermDelivery(profile.canDelivery);
              setPermFinance(profile.canFinance);
            };

            const handleAddInviteExtraTitle = () => {
              const clean = newInviteExtraTitle.trim().slice(0, 80);
              if (!clean) return;
              const merged = normalizeJobTitleList(inviteJobTitle, [
                ...inviteAdditionalJobTitles,
                clean,
              ]);
              setInviteJobTitle(merged[0] || inviteJobTitle);
              setInviteAdditionalJobTitles(merged.slice(1));
              setNewInviteExtraTitle('');
            };

            const handleAddInviteExtraPhone = () => {
              const clean = formatBrazilPhoneInput(newInviteExtraPhone).trim();
              if (normalizePhoneDigitsKey(clean).length < 8) return;
              const merged = normalizePhoneList(invitePhone || clean, [
                ...inviteAdditionalPhones,
                clean,
              ]);
              setInvitePhone(merged[0] || '');
              setInviteAdditionalPhones(merged.slice(1));
              setNewInviteExtraPhone('');
            };

            const handleAddInviteExtraEmail = () => {
              const clean = newInviteExtraEmail.trim().toLowerCase();
              if (!clean || !isValidOptionalEmail(clean)) return;
              const merged = normalizeEmailList(inviteEmail || clean, [
                ...inviteAdditionalEmails,
                clean,
              ]);
              setInviteEmail(merged[0] || '');
              setInviteAdditionalEmails(merged.slice(1));
              setNewInviteExtraEmail('');
            };

            return (
              <form
                onSubmit={(e) => void handleAddStaffMemberOrInvite(e)}
                className="bg-[#FAF6EA]/85 rounded-lg p-3 space-y-3 text-xs"
              >
                {/* Reconhecimento inteligente de dados (evita duplicatas) */}
                {staffSuggestions.length > 0 && (
                  <div className="rounded-lg bg-[#FFFFFF] border border-[#3E482A]/25 p-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-[#6B4D3E] flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Colaborador já reconhecido na base (evite duplicata):</span>
                    </p>
                    {staffSuggestions.slice(0, 3).map((s) => {
                      const existingUnified = unifiedTeamList.find(
                        (u) => u.key === s.profile.key
                      );
                      return (
                        <div
                          key={s.profile.key}
                          className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#2D1C15]/8"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#55643A] truncate">
                              {s.profile.name}{' '}
                              <span className="font-normal text-[#6B4D3E]">
                                · {s.profile.allJobTitles.join(' · ')} ({s.reason})
                              </span>
                            </p>
                            {(s.profile.allPhones.length > 0 || s.profile.allEmails.length > 0) && (
                              <p className="text-[10.5px] text-[#6B4D3E] truncate">
                                {[...s.profile.allPhones, ...s.profile.allEmails].join(' · ')}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => applySuggestionToAddForm(s.profile)}
                              className="min-h-[36px] px-2 text-[11px] font-semibold text-[#55643A] hover:text-[#2D1C15] underline underline-offset-4"
                            >
                              Resgatar dados
                            </button>
                            {existingUnified && (
                              <button
                                type="button"
                                onClick={() => {
                                  startEditUnifiedItem(existingUnified);
                                  setShowAddStaffPanel(false);
                                }}
                                className="min-h-[36px] px-2.5 rounded bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold"
                              >
                                Abrir existente
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5">
                  <label className="flex flex-col text-left">
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E]">Nome</span>
                    <input
                      type="text"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      maxLength={120}
                      placeholder="Nome completo"
                      className="min-h-[38px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[14px] font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/40"
                    />
                  </label>

                  <div className="sm:col-span-2">
                    <StaffFunctionsField
                      primaryTitle={inviteJobTitle}
                      secondaryTitles={inviteAdditionalJobTitles}
                      primaryOptions={jobTitles}
                      suggestionOptions={jobTitles}
                      datalistId="add-staff-job-titles-datalist"
                      onChangePrimary={(nextTitle) => {
                        const needsCnh =
                          /entregador|motoboy|motociclista/i.test(nextTitle) ||
                          inviteAdditionalJobTitles.some((t) =>
                            /entregador|motoboy|motociclista/i.test(t)
                          );
                        setInviteJobTitle(nextTitle);
                        setInviteAdditionalJobTitles((prev) =>
                          prev.filter(
                            (t) => t.trim().toLowerCase() !== nextTitle.trim().toLowerCase()
                          )
                        );
                        setInviteHasCnh(needsCnh);
                        setInvitePrimaryDocKind(needsCnh ? 'cnh' : 'cpf');
                      }}
                      onChangeSecondary={(nextExtras) => {
                        setInviteAdditionalJobTitles(nextExtras);
                        const needsCnh =
                          /entregador|motoboy|motociclista/i.test(inviteJobTitle) ||
                          nextExtras.some((t) =>
                            /entregador|motoboy|motociclista/i.test(t)
                          );
                        setInviteHasCnh(needsCnh);
                        setInvitePrimaryDocKind(needsCnh ? 'cnh' : 'cpf');
                      }}
                    />
                  </div>

                  {/* Celular principal + celulares adicionais */}
                  <div className="space-y-1.5">
                    <label className="flex flex-col text-left">
                      <span className="text-[10.5px] font-semibold text-[#6B4D3E]">
                        Celular principal (serve para login)
                      </span>
                      <input
                        type="tel"
                        inputMode="tel"
                        value={invitePhone}
                        onChange={(e) => setInvitePhone(formatBrazilPhoneInput(e.target.value))}
                        maxLength={20}
                        placeholder="(21) 99999-9999"
                        className="min-h-[38px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[14px] font-semibold font-price text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/40"
                      />
                    </label>
                    {inviteAdditionalPhones.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {inviteAdditionalPhones.map((ph) => (
                          <span
                            key={ph}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#2D1C15]/12 text-[11px] font-semibold font-price text-[#55643A]"
                          >
                            <span>{ph}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setInviteAdditionalPhones((prev) =>
                                  prev.filter((item) => item !== ph)
                                )
                              }
                              aria-label={`Remover celular ${ph}`}
                              className="text-[#6B4D3E] hover:text-red-700"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    {inviteAdditionalPhones.length < MAX_ADDITIONAL_CONTACTS && (
                      <div className="flex items-center gap-1">
                        <input
                          type="tel"
                          inputMode="tel"
                          value={newInviteExtraPhone}
                          onChange={(e) =>
                            setNewInviteExtraPhone(formatBrazilPhoneInput(e.target.value))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddInviteExtraPhone();
                            }
                          }}
                          placeholder="+ Outro celular"
                          className="flex-1 min-h-[34px] bg-transparent border-0 border-b border-[#2D1C15]/10 focus:border-[#55643A] focus:outline-none text-[12.5px] font-semibold font-price text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/45"
                        />
                        <button
                          type="button"
                          onClick={handleAddInviteExtraPhone}
                          aria-label="Adicionar outro celular"
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center text-[#3E482A] hover:text-[#2D1C15]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* E-mail principal + e-mails adicionais */}
                  <div className="space-y-1.5">
                    <label className="flex flex-col text-left">
                      <span className="text-[10.5px] font-semibold text-[#6B4D3E]">
                        E-mail principal (Google / Login)
                      </span>
                      <input
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        maxLength={160}
                        placeholder="email@exemplo.com"
                        className="min-h-[38px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[14px] font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/40"
                      />
                    </label>
                    {inviteAdditionalEmails.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {inviteAdditionalEmails.map((em) => (
                          <span
                            key={em}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#2D1C15]/12 text-[11px] font-semibold text-[#55643A]"
                          >
                            <span>{em}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setInviteAdditionalEmails((prev) =>
                                  prev.filter((item) => item !== em)
                                )
                              }
                              aria-label={`Remover e-mail ${em}`}
                              className="text-[#6B4D3E] hover:text-red-700"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    {inviteAdditionalEmails.length < MAX_ADDITIONAL_CONTACTS && (
                      <div className="flex items-center gap-1">
                        <input
                          type="email"
                          value={newInviteExtraEmail}
                          onChange={(e) => setNewInviteExtraEmail(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddInviteExtraEmail();
                            }
                          }}
                          placeholder="+ Outro e-mail"
                          className="flex-1 min-h-[34px] bg-transparent border-0 border-b border-[#2D1C15]/10 focus:border-[#55643A] focus:outline-none text-[12.5px] font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/45"
                        />
                        <button
                          type="button"
                          onClick={handleAddInviteExtraEmail}
                          aria-label="Adicionar outro e-mail"
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center text-[#3E482A] hover:text-[#2D1C15]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Toggle Possui CNH? */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E]">Possui CNH?</span>
                    <div className="inline-flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setInviteHasCnh(false);
                          if (invitePrimaryDocKind === 'cnh') {
                            setInvitePrimaryDocKind('cpf');
                          }
                        }}
                        className={`min-h-[40px] px-1.5 text-xs transition-colors ${
                          !inviteHasCnh
                            ? 'font-bold text-[#55643A] underline underline-offset-4 decoration-2'
                            : 'text-[#6B4D3E]/60 hover:text-[#2D1C15]'
                        }`}
                      >
                        Não
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInviteHasCnh(true);
                          setInvitePrimaryDocKind('cnh');
                        }}
                        className={`min-h-[40px] px-1.5 text-xs transition-colors ${
                          inviteHasCnh
                            ? 'font-bold text-[#55643A] underline underline-offset-4 decoration-2'
                            : 'text-[#6B4D3E]/60 hover:text-[#2D1C15]'
                        }`}
                      >
                        Sim
                      </button>
                    </div>
                  </div>

                  {/* Documento Principal */}
                  <div className="flex flex-col text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-semibold text-[#6B4D3E]">
                        Documento ({invitePrimaryDocKind.toUpperCase()})
                      </span>
                      <div className="inline-flex items-center gap-2 text-[10.5px]">
                        {(inviteHasCnh
                          ? (['cnh', 'cpf', 'rg'] as const)
                          : (['cpf', 'rg'] as const)
                        ).map((docOpt) => (
                          <button
                            key={docOpt}
                            type="button"
                            onClick={() => setInvitePrimaryDocKind(docOpt)}
                            className={`min-h-[28px] px-0.5 uppercase transition-colors ${
                              invitePrimaryDocKind === docOpt
                                ? 'font-bold text-[#55643A] underline underline-offset-4 decoration-2'
                                : 'text-[#6B4D3E]/55 hover:text-[#2D1C15]'
                            }`}
                          >
                            {docOpt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={invitePrimaryDocValue}
                      onChange={(e) => setInvitePrimaryDocValue(e.target.value)}
                      maxLength={25}
                      placeholder={
                        invitePrimaryDocKind === 'cnh'
                          ? 'Nº da CNH'
                          : invitePrimaryDocKind === 'cpf'
                            ? '000.000.000-00'
                            : '00.000.000-0'
                      }
                      className="min-h-[38px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[14px] font-semibold font-mono text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/40"
                    />
                  </div>

                  {/* Senha individual de acesso */}
                  <div className="flex flex-col text-left">
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E] flex items-center gap-1">
                      <KeyRound className="w-3 h-3 text-[#6B4D3E]" />
                      <span>Senha individual (opcional, mín. 6 dígitos)</span>
                    </span>
                    <div className="relative flex items-center">
                      <input
                        type={showInvitePassword ? 'text' : 'password'}
                        value={invitePassword}
                        onChange={(e) => setInvitePassword(e.target.value)}
                        autoComplete="new-password"
                        minLength={6}
                        maxLength={64}
                        placeholder="Para login com e-mail ou celular"
                        className="w-full min-h-[38px] pr-9 bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[14px] font-semibold text-[#55643A] placeholder:font-normal placeholder:text-[#6B4D3E]/40"
                      />
                      <button
                        type="button"
                        onClick={() => setShowInvitePassword((prev) => !prev)}
                        aria-label={showInvitePassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-0 min-h-[38px] min-w-[38px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                      >
                        {showInvitePassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <label className="flex flex-col text-left">
                    <span className="text-[10.5px] font-semibold text-[#6B4D3E]">Nível de acesso</span>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as StaffRole)}
                      aria-label="Perfil de acesso"
                      className="min-h-[38px] bg-transparent border-0 border-b border-[#2D1C15]/15 focus:border-[#55643A] focus:outline-none text-[14px] font-semibold text-[#55643A]"
                    >
                      <option value="funcionario">Funcionário</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </label>
                </div>

                {inviteRole === 'funcionario' && (
                  <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-[#55643A] font-semibold">
                    <label className="min-h-[36px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={permOrders}
                        onChange={(e) => setPermOrders(e.target.checked)}
                        className="accent-[#3E482A] shrink-0"
                      />
                      <span>Pedidos</span>
                    </label>
                    <label className="min-h-[36px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={permKitchen}
                        onChange={(e) => setPermKitchen(e.target.checked)}
                        className="accent-[#3E482A] shrink-0"
                      />
                      <span>Cozinha</span>
                    </label>
                    <label className="min-h-[36px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={permDelivery}
                        onChange={(e) => setPermDelivery(e.target.checked)}
                        className="accent-[#3E482A] shrink-0"
                      />
                      <span>Entregas</span>
                    </label>
                    <label className="min-h-[36px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={permFinance}
                        onChange={(e) => setPermFinance(e.target.checked)}
                        className="accent-[#3E482A] shrink-0"
                      />
                      <span>Financeiro</span>
                    </label>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddStaffPanel(false)}
                    className="min-h-[44px] px-2 text-xs font-medium text-[#6B4D3E] hover:text-[#2D1C15]"
                  >
                    Fechar
                  </button>
                  <button
                    type="submit"
                    disabled={savingStaff}
                    className="min-h-[44px] px-5 rounded-md bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold disabled:opacity-55 transition-colors"
                  >
                    {savingStaff ? 'Salvando...' : 'Salvar'}
                  </button>
                </div>
              </form>
            );
          })()}

          {/* 3. Pending/Authorized Google Invites (Collapsed Minimalist Expandable Subsection) */}
          {staffInvites.length > 0 && (
            <div className="border-t border-[#2D1C15]/10 pt-1">
              <button
                type="button"
                onClick={() => setShowInvitesSubsection((prev) => !prev)}
                aria-expanded={showInvitesSubsection}
                className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
              >
                <span>
                  Convites Google pendentes (<span className="font-price">{staffInvites.length}</span>)
                </span>
                {showInvitesSubsection ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>

              {showInvitesSubsection && (
                <div className="divide-y divide-[#2D1C15]/8 pb-1">
                  {staffInvites.map((inv) => {
                    const isEditingInv = editingInviteEmailKey === inv.email;
                    const inviteJobOptions = jobTitles.includes(editInviteJobTitle)
                      ? jobTitles
                      : editInviteJobTitle
                        ? [editInviteJobTitle, ...jobTitles]
                        : jobTitles;

                    return (
                      <div key={inv.email} className="py-2 text-xs space-y-2">
                        {isEditingInv ? (
                          <div className="space-y-2 py-1">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                value={editInviteName}
                                onChange={(e) => setEditInviteName(e.target.value)}
                                maxLength={120}
                                placeholder="Nome"
                                className="px-2 py-1.5 rounded bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#55643A] font-medium"
                              />
                              <select
                                value={editInviteJobTitle}
                                onChange={(e) => setEditInviteJobTitle(e.target.value)}
                                className="px-2 py-1.5 rounded bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#55643A] font-medium"
                              >
                                {inviteJobOptions.map((t) => (
                                  <option key={t} value={t}>
                                    {t}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={editInviteRole}
                                onChange={(e) => setEditInviteRole(e.target.value as StaffRole)}
                                className="px-2 py-1.5 rounded bg-[#FFFFFF] border border-[#2D1C15]/15 text-[#55643A] font-medium"
                              >
                                <option value="funcionario">Perfil: FUNCIONÁRIO</option>
                                <option value="admin">Perfil: ADMINISTRADOR</option>
                              </select>
                              <div className="px-2 py-1.5 rounded bg-[#F8F2EA] text-[11px] text-[#55643A] truncate">
                                {inv.email}
                              </div>
                            </div>

                            {editInviteRole === 'funcionario' && (
                              <div className="flex flex-wrap gap-2.5 text-[11px]">
                                {(
                                  [
                                    ['canOrders', 'Pedidos'],
                                    ['canKitchen', 'Cozinha'],
                                    ['canDelivery', 'Entregas'],
                                    ['canFinance', 'Financeiro'],
                                    ['active', 'Ativo'],
                                  ] as const
                                ).map(([k, lbl]) => (
                                  <label key={k} className="flex items-center gap-1 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={editInvitePerms[k]}
                                      onChange={(e) =>
                                        setEditInvitePerms((p) => ({ ...p, [k]: e.target.checked }))
                                      }
                                      className="accent-[#3E482A]"
                                    />
                                    {lbl}
                                  </label>
                                ))}
                              </div>
                            )}

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={savingStaff}
                                onClick={() => void handleSaveEditedInvite(inv.email)}
                                className="min-h-[40px] px-3.5 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold uppercase"
                              >
                                Salvar
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingInviteEmailKey(null)}
                                className="min-h-[40px] px-3 text-[11px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15]"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-[12.5px] leading-tight text-[#2D1C15] truncate">
                                {inv.name}
                              </p>
                              <p className="text-[11px] leading-tight font-medium text-[#55643A] truncate mt-0.5">
                                {inv.jobTitle || (inv.role === 'admin' ? 'Administrador' : 'Funcionário')}
                                <span className="text-[#6B4D3E] font-normal"> · {inv.email}</span>
                              </p>
                            </div>
                            <div className="flex items-center gap-0 shrink-0 -mr-2">
                              <button
                                type="button"
                                onClick={() => startEditInvite(inv)}
                                title={`Editar convite de ${inv.name}`}
                                aria-label={`Editar convite de ${inv.name}`}
                                className="min-h-[44px] min-w-[44px] border-0 bg-transparent flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                              >
                                <Pencil className="w-[16px] h-[16px]" />
                              </button>
                              {confirmDeleteInviteEmail === inv.email ? (
                                <div className="flex items-center gap-1 pl-1">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteInviteEmail(null)}
                                    className="min-h-[44px] px-1.5 text-[11px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15]"
                                  >
                                    Não
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deleteStaffInvite(inv.email);
                                      setConfirmDeleteInviteEmail(null);
                                    }}
                                    className="min-h-[44px] px-1.5 text-[11px] font-bold text-red-700 hover:text-red-900"
                                  >
                                    Apagar
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteInviteEmail(inv.email)}
                                  title={`Remover convite de ${inv.email}`}
                                  aria-label={`Remover convite de ${inv.email}`}
                                  className="min-h-[44px] min-w-[44px] border-0 bg-transparent flex items-center justify-center text-[#6B4D3E]/70 hover:text-red-700 transition-colors"
                                >
                                  <Trash2 className="w-[16px] h-[16px]" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. Todos os Envolvidos (Equipe Cadastrada Unificada — Minimalista, Zero Rolagem Excessiva) */}
          {(() => {
            const enrichedTeam = unifiedTeamList.map((item) => {
              let displayName = '';
              let displayJob = '';
              let displaySecondaryJobs: string[] = [];
              let displayEmail = '';
              let displayAllEmails: string[] = [];
              let displayAllPhones: string[] = [];
              let displayPlate = '';
              let displayActive = true;
              let canDelete = false;
              let photoUrl = '';
              let cpf = '';
              let rg = '';
              let cnh = '';
              let cnhValidity = '';
              let isCourier = false;
              let hasCnh = false;
              let credentialRevoked = false;

              if (item.source === 'staff') {
                const m = item.member;
                displayAllEmails = normalizeEmailList(
                  isInternalStaffEmail(m.email) ? '' : m.email,
                  m.additionalEmails
                );
                displayAllPhones = normalizePhoneList(m.phone, m.additionalPhones);
                displayEmail = displayAllEmails[0] || '';
                displayName =
                  resolveCanonicalHolderName({
                    name: m.name,
                    email: displayEmail,
                    additionalEmails: displayAllEmails.slice(1),
                    tier: m.role === 'admin' ? 'admin' : 'funcionario',
                  }) || m.name;
                const ordered = resolveOrderedJobTitlesForHolder({
                  name: displayName,
                  email: displayEmail,
                  additionalEmails: displayAllEmails.slice(1),
                  jobTitle:
                    m.jobTitle || (m.role === 'admin' ? 'Administrador' : 'Funcionário'),
                  additionalJobTitles: m.additionalJobTitles,
                  tier: m.role === 'admin' ? 'admin' : 'funcionario',
                });
                displayJob = ordered.primaryTitle;
                displaySecondaryJobs = ordered.secondaryTitles;
                displayPlate = m.plate || '';
                displayActive = m.active !== false;
                canDelete = m.uid !== currentUser?.uid;
                photoUrl = m.photoUrl || '';
                cpf = m.cpf || '';
                rg = m.rg || '';
                const hydrated = resolveHydratedCnhFields({
                  name: displayName,
                  email: displayEmail,
                  credentialTier: m.role === 'admin' ? 'admin' : 'funcionario',
                  cnh: m.cnh,
                  cnhValidity: m.cnhValidity,
                });
                cnh = hydrated.cnh;
                cnhValidity = hydrated.cnhValidity;
                isCourier = ordered.allTitles.some((t) =>
                  /entregador|motoboy|motociclista/i.test(t)
                );
                hasCnh =
                  m.hasCnh !== undefined
                    ? m.hasCnh
                    : Boolean(isCourier || cnh.trim() || displayPlate.trim());
                credentialRevoked = Boolean(m.credentialRevoked);
              } else if (item.source === 'courier') {
                const c = item.courier;
                displayAllEmails = normalizeEmailList(c.email, c.additionalEmails);
                displayAllPhones = normalizePhoneList(c.phone, c.additionalPhones);
                displayEmail = displayAllEmails[0] || '';
                displayName =
                  resolveCanonicalHolderName({
                    name: c.name,
                    email: displayEmail,
                    additionalEmails: displayAllEmails.slice(1),
                    tier: 'entregador',
                  }) || c.name;
                const ordered = resolveOrderedJobTitlesForHolder({
                  name: displayName,
                  email: displayEmail,
                  additionalEmails: displayAllEmails.slice(1),
                  jobTitle: c.jobTitle || 'Motociclista',
                  additionalJobTitles: c.additionalJobTitles,
                  tier: 'entregador',
                });
                displayJob = ordered.primaryTitle;
                displaySecondaryJobs = ordered.secondaryTitles;
                displayPlate = c.plate || '';
                displayActive = c.active !== false;
                canDelete = true;
                photoUrl = c.photoUrl || '';
                cpf = c.cpf || '';
                rg = c.rg || '';
                const hydrated = resolveHydratedCnhFields({
                  name: displayName,
                  email: displayEmail,
                  credentialTier: 'entregador',
                  cnh: c.cnh,
                  cnhValidity: c.cnhValidity,
                });
                cnh = hydrated.cnh;
                cnhValidity = hydrated.cnhValidity;
                isCourier = true;
                hasCnh = c.hasCnh !== false;
                credentialRevoked = Boolean(c.credentialRevoked);
              } else {
                const o = item.official;
                displayAllEmails = normalizeEmailList(o.email, o.additionalEmails);
                displayAllPhones = normalizePhoneList(o.phone, o.additionalPhones);
                displayEmail = displayAllEmails[0] || '';
                displayName =
                  resolveCanonicalHolderName({
                    name: o.name,
                    email: displayEmail,
                    additionalEmails: displayAllEmails.slice(1),
                    tier: o.tier,
                  }) || o.name;
                const ordered = resolveOrderedJobTitlesForHolder({
                  name: displayName,
                  email: displayEmail,
                  additionalEmails: displayAllEmails.slice(1),
                  jobTitle: o.jobTitle,
                  additionalJobTitles: o.additionalJobTitles,
                  tier: o.tier,
                });
                displayJob = ordered.primaryTitle;
                displaySecondaryJobs = ordered.secondaryTitles;
                displayPlate = o.plate || '';
                displayActive = o.active !== false;
                canDelete =
                  o.id !== CANONICAL_WALTER_CRED_ID &&
                  o.id !== CANONICAL_JULIO_CRED_ID &&
                  o.id !== CANONICAL_ALAN_CRED_ID;
                photoUrl = o.photoUrl || '';
                cpf = o.cpf || '';
                rg = o.rg || '';
                const hydrated = resolveHydratedCnhFields({
                  name: displayName,
                  email: displayEmail,
                  credentialTier: o.tier,
                  cnh: o.cnh,
                  cnhValidity: o.cnhValidity,
                });
                cnh = hydrated.cnh;
                cnhValidity = hydrated.cnhValidity;
                isCourier =
                  o.isCourier ||
                  ordered.allTitles.some((t) => /entregador|motoboy|motociclista/i.test(t));
                hasCnh =
                  o.hasCnh !== undefined
                    ? o.hasCnh
                    : Boolean(isCourier || cnh.trim() || displayPlate.trim());
                credentialRevoked = Boolean(o.credentialRevoked);
              }

              const primaryDoc = resolvePrimaryIdDocument({
                hasCnh,
                cnh,
                cpf,
                rg,
              });
              const cnhEval = hasCnh
                ? evaluateCnhValidity(cnhValidity)
                : { status: 'missing' as const, daysRemaining: null, label: '' };

              const targetUid =
                item.source === 'staff'
                  ? item.member.uid
                  : item.source === 'courier'
                    ? item.courier.id
                    : item.official.id;
              const biometricPasskeys = biometricByUid[targetUid] || [];
              const hasPassword = uidsWithPassword.has(targetUid);
              const digitalStatus: CollaboratorDigitalStatus =
                biometricPasskeys.length > 0
                  ? 'ativa'
                  : hasPassword || item.source === 'staff' || displayAllEmails.length > 0
                    ? 'pendente'
                    : 'ausente';

              return {
                item,
                targetUid,
                displayName,
                displayJob,
                displaySecondaryJobs,
                displayEmail,
                displayAllEmails,
                displayAllPhones,
                displayPlate: hasCnh ? displayPlate : '',
                displayActive,
                canDelete,
                hasCnh,
                primaryDoc,
                docSearchText: `${cnh} ${cpf} ${rg} ${displaySecondaryJobs.join(' ')} ${displayAllEmails.join(' ')} ${displayAllPhones.join(' ')}`,
                credentialRevoked,
                cnhEval,
                biometricPasskeys,
                digitalStatus,
              };
            });

            const cnhExpiringAlerts = enrichedTeam.filter(
              (entry) =>
                entry.hasCnh &&
                (entry.cnhEval.status === 'expired' ||
                  entry.cnhEval.status === 'expiring_soon')
            );
            const digitalAtivaCount = enrichedTeam.filter(
              (entry) => entry.digitalStatus === 'ativa'
            ).length;
            const digitalPendenteCount = enrichedTeam.filter(
              (entry) => entry.digitalStatus === 'pendente'
            ).length;
            const digitalAusenteCount = enrichedTeam.filter(
              (entry) => entry.digitalStatus === 'ausente'
            ).length;

            const qNorm = teamSearch
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase()
              .trim();

            const filteredTeam = enrichedTeam.filter((entry) => {
              if (
                teamFilter === 'cnh' &&
                entry.cnhEval.status !== 'expired' &&
                entry.cnhEval.status !== 'expiring_soon'
              ) {
                return false;
              }
              if (teamFilter === 'digital_ativa' && entry.digitalStatus !== 'ativa') {
                return false;
              }
              if (teamFilter === 'digital_pendente' && entry.digitalStatus !== 'pendente') {
                return false;
              }
              if (teamFilter === 'digital_ausente' && entry.digitalStatus !== 'ausente') {
                return false;
              }
              if (!qNorm) return true;
              const haystack = `${entry.displayName} ${entry.displayJob} ${entry.displayEmail} ${entry.displayPlate} ${entry.docSearchText}`
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase();
              return haystack.includes(qNorm);
            });

            return (
              <div className="space-y-2">
                {/* Automatic 60-day CNH Expiry Alert (clean surface, zero left stripe) */}
                {cnhExpiringAlerts.length > 0 && (
                  <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-[#FAF6EA] text-[11px] text-[#2D1C15]">
                    <AlertTriangle className="w-4 h-4 text-[#9A6E00] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-bold text-[#9A6E00]">CNH:</span>{' '}
                      {cnhExpiringAlerts
                        .map((e) => `${e.displayName} (${e.cnhEval.label})`)
                        .join(' · ')}
                    </div>
                  </div>
                )}

                {/* Minimalist Inline Filters (Digital Status Gap Visibility) + Batch Print */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <button
                      type="button"
                      onClick={() => setTeamFilter('todos')}
                      className={`min-h-[36px] transition-colors ${
                        teamFilter === 'todos'
                          ? 'font-bold text-[#3E482A] underline underline-offset-4 decoration-2'
                          : 'font-normal text-[#6B4D3E]/75 hover:text-[#2D1C15]'
                      }`}
                    >
                      Todos ({enrichedTeam.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeamFilter('digital_ativa')}
                      className={`min-h-[36px] transition-colors ${
                        teamFilter === 'digital_ativa'
                          ? 'font-bold text-[#3E482A] underline underline-offset-4 decoration-2'
                          : 'font-medium text-[#3E482A]/80 hover:text-[#3E482A]'
                      }`}
                    >
                      Digital ativa ({digitalAtivaCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeamFilter('digital_pendente')}
                      className={`min-h-[36px] transition-colors ${
                        teamFilter === 'digital_pendente'
                          ? 'font-bold text-[#9A6E00] underline underline-offset-4 decoration-2'
                          : 'font-medium text-[#9A6E00]/85 hover:text-[#9A6E00]'
                      }`}
                    >
                      Pendente ({digitalPendenteCount})
                    </button>
                    {digitalAusenteCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setTeamFilter('digital_ausente')}
                        className={`min-h-[36px] transition-colors ${
                          teamFilter === 'digital_ausente'
                            ? 'font-bold text-[#B91C1C] underline underline-offset-4 decoration-2'
                            : 'font-medium text-[#B91C1C]/85 hover:text-[#B91C1C]'
                        }`}
                      >
                        Sem digital ({digitalAusenteCount})
                      </button>
                    )}
                    {cnhExpiringAlerts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setTeamFilter('cnh')}
                        className={`min-h-[36px] transition-colors ${
                          teamFilter === 'cnh'
                            ? 'font-bold text-red-700 underline underline-offset-4 decoration-2'
                            : 'font-medium text-[#9A6E00] hover:text-red-700'
                        }`}
                      >
                        CNH ({cnhExpiringAlerts.length})
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTeamBatchPrint(true)}
                    title="Imprimir crachás em folha A4"
                    className="min-h-[36px] inline-flex items-center gap-1 font-semibold text-[#3E482A] hover:text-[#2D1C15] transition-colors shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>Lote A4</span>
                  </button>
                </div>

                {/* Virtualized Collaborators Grid — Dynamic Height, Zero DOM Bottleneck */}
                <div className="space-y-0.5">
                  {filteredTeam.length === 0 ? (
                    <div className="py-5 text-center space-y-1.5">
                      <p className="text-xs text-[#6B4D3E]">
                        Nenhum colaborador encontrado.
                      </p>
                      {(teamSearch || teamFilter !== 'todos') && (
                        <button
                          type="button"
                          onClick={() => {
                            setTeamSearch('');
                            setTeamFilter('todos');
                          }}
                          className="min-h-[36px] px-2 text-xs font-semibold text-[#3E482A] underline underline-offset-4"
                        >
                          Limpar filtro
                        </button>
                      )}
                    </div>
                  ) : (
                    <VirtualScrollList
                      items={filteredTeam}
                      getItemKey={(entry) => entry.item.key}
                      estimateSize={74}
                      gap={4}
                      overscan={6}
                      maxHeightClassName="max-h-[68dvh]"
                      ariaLabel="Grade virtualizada de colaboradores"
                      renderItem={({
                        item,
                        targetUid,
                        displayName,
                        displayJob,
                        displaySecondaryJobs,
                        displayEmail,
                        displayAllEmails,
                        displayAllPhones,
                        displayPlate,
                        displayActive,
                        canDelete,
                        hasCnh,
                        primaryDoc,
                        credentialRevoked,
                        cnhEval,
                        biometricPasskeys: memberBiometrics,
                        digitalStatus,
                      }) => {
                        const isEditingThis =
                          editingTeamKey === item.key && teamDraft !== null;

                      const openCredentialForUnifiedItem = () => {
                        if (item.source === 'staff') {
                          const m = item.member;
                          const isCourierRole = [displayJob, ...displaySecondaryJobs].some((t) =>
                            /entregador|motoboy|motociclista/i.test(t)
                          );
                          setCredentialModalTarget({
                            source: 'staff',
                            data: {
                              id: m.uid,
                              name: displayName,
                              email: displayEmail,
                              additionalEmails: displayAllEmails.slice(1),
                              phone: displayAllPhones[0],
                              additionalPhones: displayAllPhones.slice(1),
                              jobTitle: displayJob,
                              additionalJobTitles: displaySecondaryJobs,
                              isCourier: isCourierRole,
                              credentialTier:
                                m.role === 'admin'
                                  ? 'admin'
                                  : isCourierRole
                                    ? 'entregador'
                                    : 'funcionario',
                              photoUrl: m.photoUrl,
                              plate: m.plate,
                              rg: m.rg,
                              cpf: m.cpf,
                              hasCnh,
                              cnh: m.cnh,
                              cnhCategory: m.cnhCategory,
                              cnhValidity: m.cnhValidity,
                              cnhFirstLicense: m.cnhFirstLicense,
                              cnhObservations: m.cnhObservations,
                              signatureName: m.signatureName,
                              holderSignatureMode: m.holderSignatureMode,
                              holderSignatureDataUrl: m.holderSignatureDataUrl,
                              credentialIssuedAt: m.credentialIssuedAt,
                              credentialLastPrintedAt: m.credentialLastPrintedAt,
                              credentialRevoked: m.credentialRevoked,
                              credentialRevokedAt: m.credentialRevokedAt,
                              active: m.active,
                            },
                          });
                        } else if (item.source === 'courier') {
                          const c = item.courier;
                          setCredentialModalTarget({
                            source: 'courier',
                            data: {
                              id: c.id,
                              name: displayName,
                              email: displayEmail,
                              additionalEmails: displayAllEmails.slice(1),
                              phone: displayAllPhones[0],
                              additionalPhones: displayAllPhones.slice(1),
                              jobTitle: displayJob,
                              additionalJobTitles: displaySecondaryJobs,
                              isCourier: true,
                              credentialTier: 'entregador',
                              photoUrl: c.photoUrl,
                              plate: c.plate,
                              rg: c.rg,
                              cpf: c.cpf,
                              hasCnh,
                              cnh: c.cnh,
                              cnhCategory: c.cnhCategory,
                              cnhValidity: c.cnhValidity,
                              cnhFirstLicense: c.cnhFirstLicense,
                              cnhObservations: c.cnhObservations,
                              signatureName: c.signatureName,
                              holderSignatureMode: c.holderSignatureMode,
                              holderSignatureDataUrl: c.holderSignatureDataUrl,
                              credentialIssuedAt: c.credentialIssuedAt,
                              credentialLastPrintedAt: c.credentialLastPrintedAt,
                              credentialRevoked: c.credentialRevoked,
                              credentialRevokedAt: c.credentialRevokedAt,
                              active: c.active,
                            },
                          });
                        } else {
                          const o = item.official;
                          setCredentialModalTarget({
                            source: 'official',
                            data: {
                              id: o.id,
                              name: displayName,
                              email: displayEmail,
                              additionalEmails: displayAllEmails.slice(1),
                              phone: displayAllPhones[0],
                              additionalPhones: displayAllPhones.slice(1),
                              jobTitle: displayJob,
                              additionalJobTitles: displaySecondaryJobs,
                              isCourier: o.isCourier,
                              credentialTier: o.tier,
                              photoUrl: o.photoUrl,
                              plate: o.plate,
                              rg: o.rg,
                              cpf: o.cpf,
                              hasCnh,
                              cnh: o.cnh,
                              cnhCategory: o.cnhCategory,
                              cnhValidity: o.cnhValidity,
                              cnhFirstLicense: o.cnhFirstLicense,
                              cnhObservations: o.cnhObservations,
                              signatureName: o.signatureName,
                              holderSignatureMode: o.holderSignatureMode,
                              holderSignatureDataUrl: o.holderSignatureDataUrl,
                              credentialIssuedAt: o.credentialIssuedAt,
                              credentialLastPrintedAt: o.credentialLastPrintedAt,
                              credentialRevoked: o.credentialRevoked,
                              credentialRevokedAt: o.credentialRevokedAt,
                              active: o.active,
                            },
                          });
                        }
                      };

                      return (
                        <div
                          key={item.key}
                          className={`py-1 text-xs rounded-lg transition-colors ${
                            isEditingThis ? 'bg-[#FAF6EA]/60 px-2.5 my-1' : 'px-0.5 hover:bg-[#FAF6EA]/40'
                          }`}
                        >
                          {isEditingThis && teamDraft ? (
                            <div className="py-1">
                              <CredentialFieldsEditor
                                title="Dados do colaborador"
                                draft={teamDraft}
                                onChange={setTeamDraft}
                                onPickPhoto={(file) =>
                                  handleUploadWorkerPhoto(
                                    file,
                                    (url) =>
                                      setTeamDraft((prev) =>
                                        prev ? { ...prev, photoUrl: url } : prev
                                      ),
                                    teamDraft.name || displayName
                                  )
                                }
                                defaultResponsiblePlaceholder={defaultResponsibleName}
                                jobTitleOptions={jobTitles}
                                knownProfiles={teamDirectoryProfiles}
                                excludeProfileKey={item.key}
                                onApplyRecognizedProfile={(profile) =>
                                  setTeamDraft((prev) =>
                                    prev ? applyRecognizedProfileToDraft(prev, profile) : prev
                                  )
                                }
                                passwordConfigured={uidsWithPassword.has(targetUid)}
                                onSaveIndividualPassword={(pw) => {
                                  const resolvedRole: StaffRole =
                                    item.source === 'staff'
                                      ? teamStaffPerms?.role || item.member.role
                                      : item.source === 'official' &&
                                          (item.official.tier === 'admin' ||
                                            item.official.tier === 'desenvolvedor')
                                        ? 'admin'
                                        : 'funcionario';
                                  return saveIndividualPasswordForTarget({
                                    uid: targetUid,
                                    draft: teamDraft,
                                    role: resolvedRole,
                                    canOrders:
                                      resolvedRole === 'admin' ||
                                      Boolean(teamStaffPerms?.canOrders),
                                    canKitchen:
                                      resolvedRole === 'admin' ||
                                      Boolean(teamStaffPerms?.canKitchen),
                                    canDelivery:
                                      resolvedRole === 'admin' ||
                                      item.source === 'courier' ||
                                      Boolean(teamStaffPerms?.canDelivery),
                                    canFinance:
                                      resolvedRole === 'admin' ||
                                      Boolean(teamStaffPerms?.canFinance),
                                    password: pw,
                                  });
                                }}
                                onRemoveIndividualPassword={() =>
                                  removeIndividualPasswordForTarget(targetUid)
                                }
                                biometricPasskeys={memberBiometrics}
                                digitalStatus={digitalStatus}
                                initialOpenSection={editingTeamInitialSection}
                                onRegisterBiometric={(opts) => {
                                  const resolvedRole: StaffRole =
                                    item.source === 'staff'
                                      ? teamStaffPerms?.role || item.member.role
                                      : item.source === 'official' &&
                                          (item.official.tier === 'admin' ||
                                            item.official.tier === 'desenvolvedor')
                                        ? 'admin'
                                        : 'funcionario';
                                  return registerBiometricForTarget({
                                    uid: targetUid,
                                    draft: teamDraft,
                                    role: resolvedRole,
                                    canOrders:
                                      resolvedRole === 'admin' ||
                                      Boolean(teamStaffPerms?.canOrders),
                                    canKitchen:
                                      resolvedRole === 'admin' ||
                                      Boolean(teamStaffPerms?.canKitchen),
                                    canDelivery:
                                      resolvedRole === 'admin' ||
                                      item.source === 'courier' ||
                                      Boolean(teamStaffPerms?.canDelivery),
                                    canFinance:
                                      resolvedRole === 'admin' ||
                                      Boolean(teamStaffPerms?.canFinance),
                                    allowReplace: opts?.allowReplace,
                                    deviceLabel: opts?.deviceLabel,
                                  });
                                }}
                                onRemoveBiometric={(credId) =>
                                  removeBiometricForTarget(targetUid, credId)
                                }
                                staffPerms={
                                  item.source === 'staff'
                                    ? teamStaffPerms || undefined
                                    : undefined
                                }
                                onChangeStaffPerms={
                                  item.source === 'staff'
                                    ? (next) => setTeamStaffPerms(next)
                                    : undefined
                                }
                                saving={savingStaff}
                                saveLabel="Salvar"
                                onSave={() => void handleSaveUnifiedItem(item)}
                                onCancel={() => {
                                  setEditingTeamKey(null);
                                  setEditingTeamInitialSection(null);
                                  setTeamDraft(null);
                                  setTeamStaffPerms(null);
                                }}
                              />
                            </div>
                          ) : (() => {
                            const isExpanded = expandedTeamKey === item.key;
                            const hasSecondaryInfo =
                              displaySecondaryJobs.length > 0 ||
                              displayAllPhones.length > 0 ||
                              displayAllEmails.length > 0 ||
                              Boolean(displayPlate) ||
                              hasCnh ||
                              uidsWithPassword.has(targetUid) ||
                              memberBiometrics.length > 0;
                            const digitalIndicatorLabel =
                              digitalStatus === 'ativa'
                                ? `Digital ativa (${memberBiometrics.length})`
                                : digitalStatus === 'pendente'
                                  ? 'Digital pendente'
                                  : 'Sem digital';
                            const digitalIndicatorClass =
                              digitalStatus === 'ativa'
                                ? 'text-[#3E482A] font-semibold'
                                : digitalStatus === 'pendente'
                                  ? 'text-[#9A6E00] font-semibold'
                                  : 'text-[#B91C1C] font-semibold';
                            return (
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  {/* Essential Data Only: Nome + Cargo + Documento + Status Digital (Zero-Pill) */}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedTeamKey((prev) =>
                                        prev === item.key ? null : item.key
                                      )
                                    }
                                    aria-expanded={isExpanded}
                                    className="min-w-0 flex-1 text-left py-1.5 focus:outline-none group flex items-center gap-2"
                                    title={`Ver detalhes secundários de ${displayName}`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className="font-bold text-[13px] leading-tight text-[#2D1C15] group-hover:text-[#3E482A] truncate flex items-center gap-1.5">
                                        <span className="truncate">{displayName}</span>
                                        {credentialRevoked && (
                                          <span className="font-bold text-[10px] uppercase text-red-700 shrink-0">
                                            · Revogada
                                          </span>
                                        )}
                                        {!displayActive && !credentialRevoked && (
                                          <span className="font-semibold text-[10px] text-red-700 shrink-0">
                                            · Inativo
                                          </span>
                                        )}
                                      </p>
                                      <p className="text-[11px] leading-tight font-medium text-[#3E482A] truncate mt-0.5">
                                        <span>{displayJob}</span>
                                        <span className="text-[#6B4D3E] font-normal font-price tabular-nums">
                                          {' '}· {primaryDoc ? primaryDoc.label : 'Doc. não informado'}
                                        </span>
                                        <span className={digitalIndicatorClass}>
                                          {' '}· {digitalIndicatorLabel}
                                        </span>
                                      </p>
                                    </div>
                                    {hasSecondaryInfo && (
                                      <span
                                        aria-hidden="true"
                                        className="text-[#6B4D3E]/60 group-hover:text-[#2D1C15] shrink-0"
                                      >
                                        {isExpanded ? (
                                          <ChevronUp className="w-3.5 h-3.5" />
                                        ) : (
                                          <ChevronDown className="w-3.5 h-3.5" />
                                        )}
                                      </span>
                                    )}
                                  </button>

                                  {/* Strictly Borderless Action Icons (Digital / Credencial / Editar / Lixeira) */}
                                  <div className="flex items-center gap-0 shrink-0 -mr-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExpandedTeamKey(null);
                                        setEditingTeamInitialSection('digital');
                                        startEditUnifiedItem(item);
                                      }}
                                      title={
                                        digitalStatus === 'ativa'
                                          ? `Digital ativa (${memberBiometrics.length}) · Gerenciar de ${displayName}`
                                          : digitalStatus === 'pendente'
                                            ? `Digital pendente · Cadastrar de ${displayName}`
                                            : `Sem digital · Lacuna de cadastro de ${displayName}`
                                      }
                                      aria-label={`Credencial digital (${digitalIndicatorLabel}) de ${displayName}`}
                                      className={`min-h-[44px] min-w-[44px] border-0 bg-transparent flex items-center justify-center transition-colors ${
                                        digitalStatus === 'ativa'
                                          ? 'text-[#3E482A] hover:text-[#2D1C15]'
                                          : digitalStatus === 'pendente'
                                            ? 'text-[#9A6E00] hover:text-[#2D1C15]'
                                            : 'text-[#B91C1C]/80 hover:text-[#B91C1C]'
                                      }`}
                                    >
                                      <Fingerprint className="w-[17px] h-[17px]" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={openCredentialForUnifiedItem}
                                      title={`Credencial de ${displayName}`}
                                      aria-label={`Abrir credencial de ${displayName}`}
                                      className="min-h-[44px] min-w-[44px] border-0 bg-transparent flex items-center justify-center text-[#3E482A] hover:text-[#2D1C15] transition-colors"
                                    >
                                      <BadgeCheck className="w-[18px] h-[18px]" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExpandedTeamKey(null);
                                        setEditingTeamInitialSection(null);
                                        startEditUnifiedItem(item);
                                      }}
                                      title={`Editar ${displayName}`}
                                      aria-label={`Editar ${displayName}`}
                                      className="min-h-[44px] min-w-[44px] border-0 bg-transparent flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                                    >
                                      <Pencil className="w-[16px] h-[16px]" />
                                    </button>
                                    {canDelete &&
                                      (confirmDeleteTeamKey === item.key ? (
                                        <div className="flex items-center gap-1 pl-1">
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteTeamKey(null)}
                                            className="min-h-[44px] px-1.5 border-0 bg-transparent text-[11px] font-semibold text-[#6B4D3E] hover:text-[#2D1C15]"
                                          >
                                            Não
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (item.source === 'staff') {
                                                deleteStaffMember(item.member.uid);
                                              } else if (item.source === 'courier') {
                                                deleteCourier(item.courier.id);
                                              } else if (item.source === 'official') {
                                                const remaining = officialCredentials.filter(
                                                  (rec) => rec.id !== item.official.id
                                                );
                                                setOfficialCredentials(remaining);
                                                try {
                                                  localStorage.setItem(
                                                    OFFICIAL_CREDENTIALS_CACHE_KEY,
                                                    JSON.stringify(remaining)
                                                  );
                                                } catch {
                                                  // ignore storage quota
                                                }
                                                if (currentUser?.emailVerified) {
                                                  void deleteOfficialCredential(item.official.id).catch(
                                                    () => {}
                                                  );
                                                }
                                              }
                                              setConfirmDeleteTeamKey(null);
                                              setExpandedTeamKey(null);
                                            }}
                                            className="min-h-[44px] px-1.5 border-0 bg-transparent text-[11px] font-bold text-red-700 hover:text-red-900"
                                          >
                                            Apagar
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteTeamKey(item.key)}
                                          title={`Remover ${displayName}`}
                                          aria-label={`Remover ${displayName}`}
                                          className="min-h-[44px] min-w-[44px] border-0 bg-transparent flex items-center justify-center text-[#6B4D3E]/70 hover:text-red-700 transition-colors"
                                        >
                                          <Trash2 className="w-[16px] h-[16px]" />
                                        </button>
                                      ))}
                                  </div>
                                </div>

                                {/* Expandable Minimalist Secondary Fields Subsection */}
                                {isExpanded && (
                                  <div className="pl-2 pr-1 pb-2.5 pt-1 border-t border-[#2D1C15]/8 space-y-1.5 text-[11px]">
                                    {displaySecondaryJobs.length > 0 && (
                                      <div className="flex flex-wrap items-baseline gap-x-1.5">
                                        <span className="font-semibold text-[#6B4D3E]">
                                          Outras funções:
                                        </span>
                                        <span className="font-medium text-[#55643A]">
                                          {displaySecondaryJobs.join(' · ')}
                                        </span>
                                      </div>
                                    )}

                                    {displayAllPhones.length > 0 && (
                                      <div className="flex flex-wrap items-baseline gap-x-1.5">
                                        <span className="font-semibold text-[#6B4D3E]">
                                          Celular:
                                        </span>
                                        <span className="font-price font-medium text-[#55643A] tabular-nums">
                                          {displayAllPhones.join(' · ')}
                                        </span>
                                      </div>
                                    )}

                                    {displayAllEmails.length > 0 && (
                                      <div className="flex flex-wrap items-baseline gap-x-1.5">
                                        <span className="font-semibold text-[#6B4D3E]">
                                          E-mail:
                                        </span>
                                        <span className="font-medium text-[#55643A] break-all">
                                          {displayAllEmails.join(' · ')}
                                        </span>
                                      </div>
                                    )}

                                    {(hasCnh || displayPlate) && (
                                      <div className="flex flex-wrap items-baseline gap-x-1.5">
                                        <span className="font-semibold text-[#6B4D3E]">
                                          Habilitação / Veículo:
                                        </span>
                                        <span className="font-price font-medium text-[#55643A]">
                                          {displayPlate ? `Placa ${displayPlate}` : 'CNH registrada'}
                                          {cnhEval.label ? (
                                            <span
                                              className={
                                                cnhEval.status === 'expired'
                                                  ? ' text-red-700 font-bold'
                                                  : cnhEval.status === 'expiring_soon'
                                                    ? ' text-[#9A6E00] font-bold'
                                                    : ' text-[#55643A]'
                                              }
                                            >
                                              {' '}· {cnhEval.label}
                                            </span>
                                          ) : null}
                                        </span>
                                      </div>
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[#6B4D3E]">
                                        <span>
                                          Login:{' '}
                                          <strong className="text-[#55643A]">
                                            {uidsWithPassword.has(targetUid)
                                              ? 'Senha ativa'
                                              : 'Sem senha'}
                                          </strong>
                                        </span>
                                        <span>
                                          Digital:{' '}
                                          <strong className={digitalIndicatorClass}>
                                            {digitalStatus === 'ativa'
                                              ? `Ativa (${memberBiometrics.length} aparelho${memberBiometrics.length > 1 ? 's' : ''})`
                                              : digitalStatus === 'pendente'
                                                ? 'Pendente (falta cadastrar)'
                                                : 'Sem digital (lacuna de cadastro)'}
                                          </strong>
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-3">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setExpandedTeamKey(null);
                                            setEditingTeamInitialSection('digital');
                                            startEditUnifiedItem(item);
                                          }}
                                          className="min-h-[36px] px-1 border-0 bg-transparent text-[11px] font-bold text-[#3E482A] hover:text-[#2D1C15] inline-flex items-center gap-1 underline underline-offset-2"
                                        >
                                          <Fingerprint className="w-3.5 h-3.5 shrink-0" />
                                          <span>
                                            {memberBiometrics.length > 0
                                              ? 'Gerenciar digital'
                                              : 'Cadastrar digital'}
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setExpandedTeamKey(null);
                                            setEditingTeamInitialSection(null);
                                            startEditUnifiedItem(item);
                                          }}
                                          className="min-h-[36px] px-1 border-0 bg-transparent text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15] underline underline-offset-2"
                                        >
                                          Editar campos
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      );
                    }}
                    />
                  )}
                </div>
              </div>
            );
          })()}
        </div>
        )}
      </div>
      )}

      {showCredentialsManager && (
        <GerenciadorCredenciais
          storeSettings={storeSettings}
          canSyncCloud={Boolean(currentUser?.emailVerified)}
          staffMembers={staffMembers}
          couriers={couriers}
          onCountChange={setSyncedCredentialsCount}
        />
      )}

      {showShiftOpening && (
        <Suspense
          fallback={
            <p className="text-xs text-[#6B4D3E] py-4">
              Carregando checklist de abertura do turno (10h30)...
            </p>
          }
        >
          <ShiftOpeningChecklistPanel
            storeSettings={storeSettings}
            menuItems={menuItems}
            deliveryZones={deliveryZones}
            pratoDiaSchedules={pratoDiaSchedules}
            couriers={couriers}
            onNavigateTab={onNavigateTab}
          />
        </Suspense>
      )}

      {showPreLaunchChecklist && (
        <Suspense
          fallback={
            <p className="text-xs text-[#6B4D3E] py-4">
              Carregando checklist de pré-abertura...
            </p>
          }
        >
          <PreLaunchChecklistPanel
            storeSettings={storeSettings}
            menuItems={menuItems}
            deliveryZones={deliveryZones}
            pratoDiaSchedules={pratoDiaSchedules}
            orders={orders}
            couriers={couriers}
            currentUser={currentUser}
            onNavigateTab={onNavigateTab}
            onOpenQuickGuide={onOpenQuickGuide}
          />
        </Suspense>
      )}

      {(() => {
        const normalizeHolder = (raw?: string) =>
          (raw || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();

        const buildTargetFromUnified = (
          u: (typeof unifiedTeamList)[number]
        ): { source: 'courier' | 'staff' | 'official'; data: WorkerCredentialData } => {
          if (u.source === 'staff') {
            const m = u.member;
            const emails = normalizeEmailList(
              isInternalStaffEmail(m.email) ? '' : m.email,
              m.additionalEmails
            );
            const phones = normalizePhoneList(m.phone, m.additionalPhones);
            const canonicalName =
              resolveCanonicalHolderName({
                name: m.name,
                email: emails[0],
                additionalEmails: emails.slice(1),
                tier: m.role === 'admin' ? 'admin' : 'funcionario',
              }) || m.name;
            const ordered = resolveOrderedJobTitlesForHolder({
              name: canonicalName,
              email: emails[0],
              additionalEmails: emails.slice(1),
              jobTitle:
                m.jobTitle ||
                (m.role === 'admin' ? 'Administrador' : 'Funcionário'),
              additionalJobTitles: m.additionalJobTitles,
              tier: m.role === 'admin' ? 'admin' : 'funcionario',
            });
            const isCourierRole = ordered.allTitles.some((t) =>
              /entregador|motoboy|motociclista/i.test(t)
            );
            const hasCnhVal =
              m.hasCnh !== undefined
                ? m.hasCnh
                : Boolean(isCourierRole || m.cnh?.trim() || m.plate?.trim());
            return {
              source: 'staff',
              data: {
                id: m.uid,
                name: canonicalName,
                email: emails[0] || '',
                additionalEmails: emails.slice(1),
                phone: phones[0],
                additionalPhones: phones.slice(1),
                jobTitle: ordered.primaryTitle,
                additionalJobTitles: ordered.secondaryTitles,
                isCourier: isCourierRole,
                credentialTier:
                  m.role === 'admin'
                    ? 'admin'
                    : isCourierRole
                      ? 'entregador'
                      : 'funcionario',
                photoUrl: m.photoUrl,
                plate: m.plate,
                rg: m.rg,
                cpf: m.cpf,
                hasCnh: hasCnhVal,
                cnh: m.cnh,
                cnhCategory: m.cnhCategory,
                cnhValidity: m.cnhValidity,
                cnhFirstLicense: m.cnhFirstLicense,
                cnhObservations: m.cnhObservations,
                signatureName: m.signatureName,
                holderSignatureMode: m.holderSignatureMode,
                holderSignatureDataUrl: m.holderSignatureDataUrl,
                credentialIssuedAt: m.credentialIssuedAt,
                credentialLastPrintedAt: m.credentialLastPrintedAt,
                credentialRevoked: m.credentialRevoked,
                credentialRevokedAt: m.credentialRevokedAt,
                active: m.active,
              },
            };
          }
          if (u.source === 'courier') {
            const c = u.courier;
            const emails = normalizeEmailList(c.email, c.additionalEmails);
            const phones = normalizePhoneList(c.phone, c.additionalPhones);
            const canonicalName =
              resolveCanonicalHolderName({
                name: c.name,
                email: emails[0],
                additionalEmails: emails.slice(1),
                tier: 'entregador',
              }) || c.name;
            const ordered = resolveOrderedJobTitlesForHolder({
              name: canonicalName,
              email: emails[0],
              additionalEmails: emails.slice(1),
              jobTitle: c.jobTitle || 'Motociclista',
              additionalJobTitles: c.additionalJobTitles,
              tier: 'entregador',
            });
            return {
              source: 'courier',
              data: {
                id: c.id,
                name: canonicalName,
                email: emails[0],
                additionalEmails: emails.slice(1),
                phone: phones[0],
                additionalPhones: phones.slice(1),
                jobTitle: ordered.primaryTitle,
                additionalJobTitles: ordered.secondaryTitles,
                isCourier: true,
                credentialTier: 'entregador',
                photoUrl: c.photoUrl,
                plate: c.plate,
                rg: c.rg,
                cpf: c.cpf,
                hasCnh: c.hasCnh !== false,
                cnh: c.cnh,
                cnhCategory: c.cnhCategory,
                cnhValidity: c.cnhValidity,
                cnhFirstLicense: c.cnhFirstLicense,
                cnhObservations: c.cnhObservations,
                signatureName: c.signatureName,
                holderSignatureMode: c.holderSignatureMode,
                holderSignatureDataUrl: c.holderSignatureDataUrl,
                credentialIssuedAt: c.credentialIssuedAt,
                credentialLastPrintedAt: c.credentialLastPrintedAt,
                credentialRevoked: c.credentialRevoked,
                credentialRevokedAt: c.credentialRevokedAt,
                active: c.active,
              },
            };
          }
          const o = u.official;
          const emails = normalizeEmailList(o.email, o.additionalEmails);
          const phones = normalizePhoneList(o.phone, o.additionalPhones);
          const canonicalName =
            resolveCanonicalHolderName({
              name: o.name,
              email: emails[0],
              additionalEmails: emails.slice(1),
              tier: o.tier,
            }) || o.name;
          const ordered = resolveOrderedJobTitlesForHolder({
            name: canonicalName,
            email: emails[0],
            additionalEmails: emails.slice(1),
            jobTitle: o.jobTitle,
            additionalJobTitles: o.additionalJobTitles,
            tier: o.tier,
          });
          const hasCnhVal =
            o.hasCnh !== undefined
              ? o.hasCnh
              : Boolean(o.isCourier || o.cnh?.trim() || o.plate?.trim());
          return {
            source: 'official',
            data: {
              id: o.id,
              name: canonicalName,
              email: emails[0],
              additionalEmails: emails.slice(1),
              phone: phones[0],
              additionalPhones: phones.slice(1),
              jobTitle: ordered.primaryTitle,
              additionalJobTitles: ordered.secondaryTitles,
              isCourier: o.isCourier,
              credentialTier: o.tier,
              photoUrl: o.photoUrl,
              plate: o.plate,
              rg: o.rg,
              cpf: o.cpf,
              hasCnh: hasCnhVal,
              cnh: o.cnh,
              cnhCategory: o.cnhCategory,
              cnhValidity: o.cnhValidity,
              cnhFirstLicense: o.cnhFirstLicense,
              cnhObservations: o.cnhObservations,
              signatureName: o.signatureName,
              holderSignatureMode: o.holderSignatureMode,
              holderSignatureDataUrl: o.holderSignatureDataUrl,
              credentialIssuedAt: o.credentialIssuedAt,
              credentialLastPrintedAt: o.credentialLastPrintedAt,
              credentialRevoked: o.credentialRevoked,
              credentialRevokedAt: o.credentialRevokedAt,
              active: o.active,
            },
          };
        };

        const activeHolderNorm = normalizeHolder(credentialModalTarget?.data.name);
        const siblingEntries =
          credentialModalTarget && activeHolderNorm
            ? unifiedTeamList
                .map((u) => ({ key: u.key, target: buildTargetFromUnified(u) }))
                .filter(
                  ({ target }) =>
                    normalizeHolder(target.data.name) === activeHolderNorm
                )
            : [];

        const siblingOptions: WorkerCredentialSiblingOption[] =
          siblingEntries.length > 1
            ? siblingEntries.map(({ key, target }) => ({
                key,
                label: target.data.jobTitle,
                active:
                  target.source === credentialModalTarget?.source &&
                  target.data.id === credentialModalTarget?.data.id,
              }))
            : [];

        return (
      <WorkerCredentialModal
        isOpen={Boolean(credentialModalTarget)}
        worker={credentialModalTarget?.data || null}
        storeSettings={storeSettings}
        siblingCredentials={siblingOptions}
        onSwitchSibling={(key) => {
          const found = siblingEntries.find((e) => e.key === key);
          if (found) setCredentialModalTarget(found.target);
        }}
        onSaveCredential={async (updated) => {
          if (!credentialModalTarget) return;
          const allEmails = normalizeEmailList(updated.email, updated.additionalEmails);
          const allPhones = normalizePhoneList(updated.phone, updated.additionalPhones);
          if (credentialModalTarget.source === 'courier') {
            const existing = couriers.find((item) => item.id === updated.id);
            if (!existing) return;
            const nextCourier: Courier = {
              ...existing,
              name: updated.name,
              email: allEmails[0] || undefined,
              additionalEmails: allEmails.length > 1 ? allEmails.slice(1) : undefined,
              phone: allPhones[0] || existing.phone,
              additionalPhones: allPhones.length > 1 ? allPhones.slice(1) : undefined,
              jobTitle: updated.jobTitle,
              additionalJobTitles:
                updated.additionalJobTitles && updated.additionalJobTitles.length > 0
                  ? updated.additionalJobTitles
                  : undefined,
              plate: updated.plate || '',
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
            };
            await saveCourier(nextCourier);
            await syncOfficialCredentialFromPerson({
              name: nextCourier.name,
              jobTitle: nextCourier.jobTitle || 'Motociclista',
              additionalJobTitles: nextCourier.additionalJobTitles,
              tier: 'entregador',
              isCourier: true,
              hasCnh: nextCourier.hasCnh !== false,
              email: nextCourier.email,
              additionalEmails: nextCourier.additionalEmails,
              phone: nextCourier.phone,
              additionalPhones: nextCourier.additionalPhones,
              plate: nextCourier.plate,
              photoUrl: nextCourier.photoUrl,
              rg: nextCourier.rg,
              cpf: nextCourier.cpf,
              cnh: nextCourier.cnh,
              cnhCategory: nextCourier.cnhCategory,
              cnhValidity: nextCourier.cnhValidity,
              cnhFirstLicense: nextCourier.cnhFirstLicense,
              cnhObservations: nextCourier.cnhObservations,
              signatureName: nextCourier.signatureName,
              holderSignatureMode: nextCourier.holderSignatureMode,
              holderSignatureDataUrl: nextCourier.holderSignatureDataUrl,
              credentialIssuedAt: nextCourier.credentialIssuedAt,
              credentialLastPrintedAt: nextCourier.credentialLastPrintedAt,
              credentialRevoked: nextCourier.credentialRevoked,
              credentialRevokedAt: nextCourier.credentialRevokedAt,
              active: nextCourier.active !== false,
            });
          } else if (credentialModalTarget.source === 'staff') {
            const existing = staffMembers.find((item) => item.uid === updated.id);
            if (!existing) return;
            const nextStaff: StaffMember = {
              ...existing,
              name: updated.name,
              email: allEmails[0] || existing.email,
              additionalEmails: allEmails.length > 1 ? allEmails.slice(1) : undefined,
              phone: allPhones[0] || undefined,
              additionalPhones: allPhones.length > 1 ? allPhones.slice(1) : undefined,
              jobTitle: updated.jobTitle,
              additionalJobTitles:
                updated.additionalJobTitles && updated.additionalJobTitles.length > 0
                  ? updated.additionalJobTitles
                  : undefined,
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
            };
            await updateStaffMember(nextStaff);
            await syncOfficialCredentialFromPerson({
              name: nextStaff.name,
              jobTitle: nextStaff.jobTitle || 'Funcionário',
              additionalJobTitles: nextStaff.additionalJobTitles,
              tier: nextStaff.role === 'admin' ? 'admin' : 'funcionario',
              isCourier: Boolean(updated.isCourier),
              hasCnh: nextStaff.hasCnh,
              email: allEmails[0] || undefined,
              additionalEmails: allEmails.length > 1 ? allEmails.slice(1) : undefined,
              phone: nextStaff.phone,
              additionalPhones: nextStaff.additionalPhones,
              plate: nextStaff.plate,
              photoUrl: nextStaff.photoUrl,
              rg: nextStaff.rg,
              cpf: nextStaff.cpf,
              cnh: nextStaff.cnh,
              cnhCategory: nextStaff.cnhCategory,
              cnhValidity: nextStaff.cnhValidity,
              cnhFirstLicense: nextStaff.cnhFirstLicense,
              cnhObservations: nextStaff.cnhObservations,
              signatureName: nextStaff.signatureName,
              holderSignatureMode: nextStaff.holderSignatureMode,
              holderSignatureDataUrl: nextStaff.holderSignatureDataUrl,
              credentialIssuedAt: nextStaff.credentialIssuedAt,
              credentialLastPrintedAt: nextStaff.credentialLastPrintedAt,
              credentialRevoked: nextStaff.credentialRevoked,
              credentialRevokedAt: nextStaff.credentialRevokedAt,
              active: nextStaff.active,
            });
          } else {
            const existing = officialCredentials.find((item) => item.id === updated.id);
            if (!existing) return;
            await persistOfficialRecord({
              ...existing,
              name: updated.name,
              email: allEmails[0] || undefined,
              additionalEmails: allEmails.length > 1 ? allEmails.slice(1) : undefined,
              phone: allPhones[0] || undefined,
              additionalPhones: allPhones.length > 1 ? allPhones.slice(1) : undefined,
              jobTitle: updated.jobTitle,
              additionalJobTitles:
                updated.additionalJobTitles && updated.additionalJobTitles.length > 0
                  ? updated.additionalJobTitles
                  : undefined,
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
              updatedAtMs: Date.now(),
            });
          }
          setCredentialModalTarget({
            ...credentialModalTarget,
            data: updated,
          });
        }}
        onClose={() => setCredentialModalTarget(null)}
      />
        );
      })()}

      {/* Batch A4 2x2 Print Modal for Equipe Cadastrada */}
      {showTeamBatchPrint && (
        <BatchCredentialPrintModal
          isOpen={showTeamBatchPrint}
          items={unifiedTeamList.map((u): BatchPrintableCredential => {
            if (u.source === 'staff') {
              const m = u.member;
              const canonicalName =
                resolveCanonicalHolderName({
                  name: m.name,
                  email: m.email,
                  additionalEmails: m.additionalEmails,
                  tier: m.role === 'admin' ? 'admin' : 'funcionario',
                }) || m.name;
              const ordered = resolveOrderedJobTitlesForHolder({
                name: canonicalName,
                email: m.email,
                additionalEmails: m.additionalEmails,
                jobTitle: m.jobTitle || (m.role === 'admin' ? 'Administrador' : 'Funcionário'),
                additionalJobTitles: m.additionalJobTitles,
                tier: m.role === 'admin' ? 'admin' : 'funcionario',
              });
              const isCourierRole = ordered.allTitles.some((t) =>
                /entregador|motoboy|motociclista/i.test(t)
              );
              return {
                id: u.key,
                name: canonicalName,
                jobTitle: ordered.primaryTitle,
                additionalJobTitles: ordered.secondaryTitles,
                tier: m.role === 'admin' ? 'admin' : isCourierRole ? 'entregador' : 'funcionario',
                active: m.active !== false,
                email: m.email,
                photoUrl: m.photoUrl,
                cpf: m.cpf,
                rg: m.rg,
                hasCnh: m.hasCnh !== undefined ? m.hasCnh : Boolean(isCourierRole || m.cnh || m.plate),
                plate: m.plate,
                cnh: m.cnh,
                cnhCategory: m.cnhCategory,
                cnhValidity: m.cnhValidity,
                cnhFirstLicense: m.cnhFirstLicense,
                cnhObservations: m.cnhObservations,
                signatureName: m.signatureName,
                holderSignatureMode: m.holderSignatureMode,
                holderSignatureDataUrl: m.holderSignatureDataUrl,
                credentialIssuedAt: m.credentialIssuedAt,
                credentialRevoked: m.credentialRevoked,
                credentialRevokedAt: m.credentialRevokedAt,
              };
            }
            if (u.source === 'courier') {
              const c = u.courier;
              const canonicalName =
                resolveCanonicalHolderName({
                  name: c.name,
                  email: c.email,
                  additionalEmails: c.additionalEmails,
                  tier: 'entregador',
                }) || c.name;
              const ordered = resolveOrderedJobTitlesForHolder({
                name: canonicalName,
                email: c.email,
                additionalEmails: c.additionalEmails,
                jobTitle: c.jobTitle || 'Motociclista',
                additionalJobTitles: c.additionalJobTitles,
                tier: 'entregador',
              });
              return {
                id: u.key,
                name: canonicalName,
                email: c.email,
                jobTitle: ordered.primaryTitle,
                additionalJobTitles: ordered.secondaryTitles,
                tier: 'entregador',
                active: c.active !== false,
                photoUrl: c.photoUrl,
                cpf: c.cpf,
                rg: c.rg,
                hasCnh: c.hasCnh !== false,
                plate: c.plate,
                cnh: c.cnh,
                cnhCategory: c.cnhCategory,
                cnhValidity: c.cnhValidity,
                cnhFirstLicense: c.cnhFirstLicense,
                cnhObservations: c.cnhObservations,
                signatureName: c.signatureName,
                holderSignatureMode: c.holderSignatureMode,
                holderSignatureDataUrl: c.holderSignatureDataUrl,
                credentialIssuedAt: c.credentialIssuedAt,
                credentialRevoked: c.credentialRevoked,
                credentialRevokedAt: c.credentialRevokedAt,
              };
            }
            const o = u.official;
            const canonicalName =
              resolveCanonicalHolderName({
                name: o.name,
                email: o.email,
                additionalEmails: o.additionalEmails,
                tier: o.tier,
              }) || o.name;
            const ordered = resolveOrderedJobTitlesForHolder({
              name: canonicalName,
              email: o.email,
              additionalEmails: o.additionalEmails,
              jobTitle: o.jobTitle,
              additionalJobTitles: o.additionalJobTitles,
              tier: o.tier,
            });
            return {
              id: u.key,
              name: canonicalName,
              email: o.email,
              jobTitle: ordered.primaryTitle,
              additionalJobTitles: ordered.secondaryTitles,
              tier: o.tier,
              active: o.active !== false,
              photoUrl: o.photoUrl,
              cpf: o.cpf,
              rg: o.rg,
              hasCnh: o.hasCnh !== undefined ? o.hasCnh : Boolean(o.isCourier || o.cnh || o.plate),
              plate: o.plate,
              cnh: o.cnh,
              cnhCategory: o.cnhCategory,
              cnhValidity: o.cnhValidity,
              cnhFirstLicense: o.cnhFirstLicense,
              cnhObservations: o.cnhObservations,
              signatureName: o.signatureName,
              holderSignatureMode: o.holderSignatureMode,
              holderSignatureDataUrl: o.holderSignatureDataUrl,
              credentialIssuedAt: o.credentialIssuedAt,
              credentialRevoked: o.credentialRevoked,
              credentialRevokedAt: o.credentialRevokedAt,
            };
          })}
          storeSettings={storeSettings}
          onMarkPrinted={async (keys, stamp) => {
            await Promise.all(
              unifiedTeamList
                .filter((u) => keys.includes(u.key))
                .map(async (u) => {
                  if (u.source === 'staff') {
                    await updateStaffMember({ ...u.member, credentialLastPrintedAt: stamp });
                  } else if (u.source === 'courier') {
                    await saveCourier({ ...u.courier, credentialLastPrintedAt: stamp });
                  } else {
                    await persistOfficialRecord({
                      ...u.official,
                      credentialLastPrintedAt: stamp,
                      updatedAtMs: Date.now(),
                    });
                  }
                })
            );
          }}
          onClose={() => setShowTeamBatchPrint(false)}
        />
      )}

      {workerPhotoCropJob && (
        <Suspense fallback={null}>
          <MobileImageCropperModal
            isOpen={Boolean(workerPhotoCropJob)}
            title={`Enquadrar Foto 3×4 · ${workerPhotoCropJob.workerName}`}
            imageSrc={workerPhotoCropJob.imageSrc}
            initialAspectRatio="3:4"
            allowedRatios={['3:4', '1:1']}
            captionTitle={workerPhotoCropJob.workerName}
            captionSubtitle="Foto oficial da Credencial Funcional (3×4)"
            confirmLabel="Usar Foto na Credencial"
            onConfirm={(dataUrl) => {
              workerPhotoCropJob.onDone(dataUrl);
              setStaffFeedback('Foto 3×4 enquadrada com sucesso! Clique em Salvar para atualizar a credencial.');
            }}
            onClose={() => setWorkerPhotoCropJob(null)}
          />
        </Suspense>
      )}
    </div>
  );
};
