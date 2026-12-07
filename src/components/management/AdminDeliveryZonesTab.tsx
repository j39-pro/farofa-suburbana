import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  Download,
  Edit3,
  FileSpreadsheet,
  History,
  Lock,
  MapPin,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DeliveryFeeAuditLog,
  DeliveryFeeOverride,
  DeliveryLocation,
  DeliveryLocationType,
  DeliveryServiceMode,
  DeliveryZone,
  StoreSettings,
} from '../../types/order';
import { formatBRL } from '../../data/catalog';
import {
  buildDeliveryConferenceReport,
  canonicalLocationKey,
  comparePtBrAlpha,
  computeEffectiveFee,
  DELIVERY_SERVICE_MODE_LABELS,
  findDuplicateLocation,
  findDuplicateNeighborhood,
  isCollapsedSubSectorLocation,
  isOfficialLocation,
  isOfficialNeighborhood,
  LOCATION_TYPE_LABELS,
  normalizeTextKey,
  resolveEffectiveServiceMode,
  slugifyAscii,
} from '../../data/deliveryCatalog';
import {
  exportConferenceReportToExcel,
  exportDeliveryToCSV,
  exportDeliveryToExcel,
  exportFeeAuditLogsToCSV,
  exportOrganizedDeliveryBackupTxt,
  ImportedDeliveryRow,
  parseDeliveryImportFile,
} from '../../data/deliverySpreadsheet';
import {
  applyDefaultFeeToSelectedLocations,
  applyNeighborhoodDefaultFee,
  deleteDeliveryLocation,
  deleteZoneWithLocations,
  FeeAuditActor,
  importDeliverySpreadsheetRows,
  saveDeliveryLocation,
  saveDeliveryZone,
  syncOfficialDeliveryCatalog,
} from '../../services/firestoreService';
import { SubsectionJumpBar } from './SubsectionJumpBar';
import {
  CompanySectorsPanel,
  CustomerDeliveryBenefitsPanel,
} from './AdminDeliveryExtrasPanels';
import { AdminSharedDeliveryPanel } from './AdminSharedDeliveryPanel';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

interface AdminZonesTabProps {
  deliveryZones: DeliveryZone[];
  deliveryLocations: DeliveryLocation[];
  deliveryFeeOverrides?: DeliveryFeeOverride[];
  feeAuditLogs?: DeliveryFeeAuditLog[];
  storeSettings?: StoreSettings;
  currentUserUid?: string;
  initialSubView?: {
    view: 'bairros' | 'locais' | 'empresas' | 'compartilhada' | 'beneficios' | 'todos';
    nonce: number;
  };
  currentActor?: FeeAuditActor;
  prefillLocation?: { street: string; neighborhood: string; nonce: number } | null;
  onConsumePrefillLocation?: () => void;
}

type ConfirmDeleteTarget =
  | { kind: 'zone'; zone: DeliveryZone; locCount: number }
  | { kind: 'location'; loc: DeliveryLocation };

type PendingUnlistedAuthTarget =
  | { kind: 'zone'; nextZone: DeliveryZone }
  | { kind: 'location'; record: DeliveryLocation; parentZone: DeliveryZone };

interface ImportPreviewState {
  fileName: string;
  rows: ImportedDeliveryRow[];
  warnings: string[];
  estimatedNewZones: number;
  estimatedNewLocs: number;
  estimatedUpdates: number;
  inSheetDuplicates: string[];
  unlistedNeighborhoods: string[];
  unlistedLocations: Array<{ neighborhood: string; name: string }>;
}

const ACTION_LABELS: Record<string, string> = {
  criacao_bairro: 'Criação de Bairro',
  edicao_bairro: 'Edição de Bairro',
  taxa_padrao_bairro: 'Taxa Padrão do Bairro',
  criacao_local: 'Criação de Local',
  edicao_local: 'Edição de Local',
  taxa_individual: 'Taxa Individual',
  retorno_padrao: 'Retorno ao Padrão',
  lote_padrao: 'Aplicação em Lote',
  importacao_planilha: 'Importação / Carga',
};

export const AdminZonesTab: React.FC<AdminZonesTabProps> = ({
  deliveryZones,
  deliveryLocations,
  deliveryFeeOverrides = [],
  feeAuditLogs = [],
  storeSettings,
  currentUserUid,
  initialSubView,
  currentActor,
  prefillLocation = null,
  onConsumePrefillLocation,
}) => {
  const [zonesSubView, setZonesSubView] = useState<
    'bairros' | 'locais' | 'empresas' | 'compartilhada' | 'beneficios' | 'todos' | ''
  >('bairros');

  useEffect(() => {
    if (initialSubView && initialSubView.nonce > 0) {
      setZonesSubView(initialSubView.view);
    }
  }, [initialSubView]);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const zoneFormRef = useRef<HTMLFormElement | null>(null);
  const zoneNameInputRef = useRef<HTMLInputElement | null>(null);
  const locFormRef = useRef<HTMLFormElement | null>(null);
  const locNameInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);

  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [showZoneModal, setShowZoneModal] = useState(false);
  const [showLocModal, setShowLocModal] = useState(false);
  const [visibleLocationsLimit, setVisibleLocationsLimit] = useState(60);

  // --- Neighborhood Search & Form State ---
  const [zoneSearch, setZoneSearch] = useState('');
  const [editingZone, setEditingZone] = useState<DeliveryZone | null>(null);
  const [zoneName, setZoneName] = useState('');
  const [zoneStreets, setZoneStreets] = useState('');
  const [zoneFeeStr, setZoneFeeStr] = useState('0');
  const [zoneFreeMinStr, setZoneFreeMinStr] = useState('');
  const [zoneEtaStr, setZoneEtaStr] = useState('30');
  const [zoneServiceMode, setZoneServiceMode] = useState<DeliveryServiceMode>('normal');
  const [zoneCourierGuidance, setZoneCourierGuidance] = useState('');
  const [zoneActive, setZoneActive] = useState(true);
  const [savingZone, setSavingZone] = useState(false);

  const [inlineZoneFees, setInlineZoneFees] = useState<Record<string, string>>({});
  const [applyingZoneId, setApplyingZoneId] = useState<string | null>(null);
  const [openRowMenuKey, setOpenRowMenuKey] = useState<string | null>(null);

  // --- Location Form State ---
  const [editingLoc, setEditingLoc] = useState<DeliveryLocation | null>(null);
  const [locZoneId, setLocZoneId] = useState<string>(deliveryZones[0]?.id || 'jacarezinho');
  const [locName, setLocName] = useState('');
  const [locType, setLocType] = useState<DeliveryLocationType>('rua');
  const [locRef, setLocRef] = useState('');
  const [locClassification, setLocClassification] = useState('');
  const [locSubClassification, setLocSubClassification] = useState('');
  const [locSubSectorsText, setLocSubSectorsText] = useState('');
  const [locUsesDefault, setLocUsesDefault] = useState(true);
  const [locIndividualFeeStr, setLocIndividualFeeStr] = useState('');
  const [locServiceMode, setLocServiceMode] = useState<'herdar' | DeliveryServiceMode>('herdar');
  const [locCourierGuidance, setLocCourierGuidance] = useState('');
  const [locActive, setLocActive] = useState(true);
  const [savingLoc, setSavingLoc] = useState(false);

  const [inlineLocFeeId, setInlineLocFeeId] = useState<string | null>(null);
  const [inlineLocFeeVal, setInlineLocFeeVal] = useState('');

  // --- Location Filters (Busca bairro, Busca rua/local, Situação, Taxa) ---
  const [filterZoneId, setFilterZoneId] = useState<string>('todos');
  const [filterType, setFilterType] = useState<'todos' | DeliveryLocationType>('todos');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'ativos' | 'inativos' | 'revisao'>('todos');
  const [filterFee, setFilterFee] = useState<'todos' | 'padrao' | 'individual' | 'zerada' | 'definida'>('todos');
  const [locSearch, setLocSearch] = useState('');
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  // --- Batch Selection for "Aplicar taxa padrão aos locais selecionados" ---
  const [selectedLocIds, setSelectedLocIds] = useState<Set<string>>(() => new Set());
  const [showBatchApplyConfirm, setShowBatchApplyConfirm] = useState(false);
  const [applyingBatchDefault, setApplyingBatchDefault] = useState(false);

  // --- Spreadsheet Import Preview Modal ---
  const [importPreview, setImportPreview] = useState<ImportPreviewState | null>(null);
  const [allowUnlistedImport, setAllowUnlistedImport] = useState(false);
  const [importingRows, setImportingRows] = useState(false);

  // --- Conference Report & Fee Audit History Modals ---
  const [showConferenceReport, setShowConferenceReport] = useState(false);
  const [showAuditLogsModal, setShowAuditLogsModal] = useState(false);
  const [auditSearch, setAuditSearch] = useState('');

  // --- Admin Authorization Gate for Unlisted Manual Creation ---
  const [pendingUnlistedAuth, setPendingUnlistedAuth] =
    useState<PendingUnlistedAuthTarget | null>(null);

  // --- Safe In-App Delete Confirmation Dialog ---
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteTarget | null>(null);
  const [deletingTarget, setDeletingTarget] = useState(false);

  useEffect(() => {
    setVisibleLocationsLimit(60);
  }, [filterZoneId, filterType, filterStatus, filterFee, locSearch, zoneSearch]);

  useEffect(() => {
    if (!toolsMenuOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        toolsMenuRef.current &&
        event.target instanceof Node &&
        !toolsMenuRef.current.contains(event.target)
      ) {
        setToolsMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setToolsMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [toolsMenuOpen]);

  useEffect(() => {
    if (!openRowMenuKey) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-row-menu-root="true"]')) return;
      setOpenRowMenuKey(null);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenRowMenuKey(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openRowMenuKey]);

  useEffect(() => {
    if (!prefillLocation) return;
    const neighborhoodKey = normalizeTextKey(prefillLocation.neighborhood);
    const matchedZone = neighborhoodKey
      ? deliveryZones.find((z) => normalizeTextKey(z.neighborhood) === neighborhoodKey) ||
        deliveryZones.find((z) => normalizeTextKey(z.neighborhood).includes(neighborhoodKey))
      : undefined;

    setEditingLoc(null);
    if (matchedZone) {
      setLocZoneId(matchedZone.id);
    }
    setLocName(prefillLocation.street || '');
    setLocType('rua');
    setLocUsesDefault(true);
    setLocIndividualFeeStr('');
    setLocActive(true);
    setFeedbackMsg({
      type: 'ok',
      text: matchedZone
        ? `Formulário preenchido com "${prefillLocation.street}" no bairro ${matchedZone.neighborhood}. Revise e salve.`
        : `Formulário preenchido com "${prefillLocation.street}" (${prefillLocation.neighborhood || 'selecione o bairro'}). Selecione o bairro e salve.`,
    });
    setZonesSubView('locais');
    setShowLocModal(true);

    window.setTimeout(() => {
      locNameInputRef.current?.focus();
    }, 100);

    onConsumePrefillLocation?.();
  }, [prefillLocation, deliveryZones, onConsumePrefillLocation]);

  const conferenceReport = useMemo(
    () => buildDeliveryConferenceReport(deliveryZones, deliveryLocations),
    [deliveryZones, deliveryLocations]
  );

  const filteredAuditLogs = useMemo(() => {
    const q = normalizeTextKey(auditSearch);
    if (!q) return feeAuditLogs;
    return feeAuditLogs.filter((l) =>
      normalizeTextKey(
        `${l.neighborhood} ${l.targetName} ${l.changedByName} ${l.changedByEmail} ${l.note || ''}`
      ).includes(q)
    );
  }, [feeAuditLogs, auditSearch]);

  const zonesMap = useMemo(
    () => new Map(deliveryZones.map((z) => [z.id, z])),
    [deliveryZones]
  );

  const pendingReviewLocs = useMemo(
    () => deliveryLocations.filter((l) => l.reviewPending),
    [deliveryLocations]
  );

  const individualCount = useMemo(
    () => deliveryLocations.filter((l) => !l.usesZoneDefaultFee).length,
    [deliveryLocations]
  );

  const companyLocationsCount = useMemo(
    () =>
      deliveryLocations.filter(
        (l) => l.locationType === 'empresa' || l.zoneId === 'fiocruz'
      ).length,
    [deliveryLocations]
  );

  const sortedZones = useMemo(
    () =>
      [...deliveryZones].sort((a, b) =>
        comparePtBrAlpha(a.neighborhood, b.neighborhood)
      ),
    [deliveryZones]
  );

  const filteredZones = useMemo(() => {
    const q = normalizeTextKey(zoneSearch);
    if (!q) return sortedZones;
    return sortedZones.filter((z) =>
      normalizeTextKey(`${z.neighborhood} ${z.streets}`).includes(q)
    );
  }, [sortedZones, zoneSearch]);

  const isHidingSubSectorsInAll = useMemo(
    () =>
      filterZoneId === 'todos' &&
      !normalizeTextKey(locSearch) &&
      !normalizeTextKey(zoneSearch) &&
      filterType === 'todos' &&
      filterStatus === 'todos' &&
      filterFee === 'todos',
    [filterZoneId, locSearch, zoneSearch, filterType, filterStatus, filterFee]
  );

  const openMainLocationsCount = useMemo(
    () => deliveryLocations.filter((loc) => !isCollapsedSubSectorLocation(loc)).length,
    [deliveryLocations]
  );

  const collapsedSectorGroupsInAll = useMemo(() => {
    const byZone = new Map<string, { zoneId: string; neighborhood: string; count: number }>();
    for (const loc of deliveryLocations) {
      if (!isCollapsedSubSectorLocation(loc)) continue;
      const parentZone = zonesMap.get(loc.zoneId);
      const neighborhood = parentZone?.neighborhood || loc.neighborhood;
      const existing = byZone.get(loc.zoneId);
      if (existing) {
        existing.count++;
      } else {
        byZone.set(loc.zoneId, { zoneId: loc.zoneId, neighborhood, count: 1 });
      }
    }
    return Array.from(byZone.values()).sort((a, b) =>
      comparePtBrAlpha(a.neighborhood, b.neighborhood)
    );
  }, [deliveryLocations, zonesMap]);

  const filteredLocations = useMemo(() => {
    const qLoc = normalizeTextKey(locSearch);
    const qZone = normalizeTextKey(zoneSearch);
    return deliveryLocations
      .filter((loc) => {
        if (filterZoneId !== 'todos' && loc.zoneId !== filterZoneId) return false;
        if (isHidingSubSectorsInAll && isCollapsedSubSectorLocation(loc)) return false;
        if (filterType !== 'todos' && loc.locationType !== filterType) return false;

        if (filterStatus === 'ativos' && !loc.active) return false;
        if (filterStatus === 'inativos' && loc.active) return false;
        if (filterStatus === 'revisao' && !loc.reviewPending) return false;

        const parentZone = zonesMap.get(loc.zoneId);
        const effFee = computeEffectiveFee(loc, parentZone);

        if (filterFee === 'padrao' && !loc.usesZoneDefaultFee) return false;
        if (filterFee === 'individual' && loc.usesZoneDefaultFee) return false;
        if (filterFee === 'zerada' && effFee !== 0) return false;
        if (filterFee === 'definida' && effFee <= 0) return false;

        if (qZone && !normalizeTextKey(loc.neighborhood).includes(qZone)) return false;

        if (!qLoc) return true;
        const cepTokens = (loc.ceps || [])
          .flatMap((c) => [c, c.replace(/\D/g, '')])
          .join(' ');
        const qDigits = locSearch.replace(/\D/g, '');
        const cepDirectMatch =
          qDigits.length >= 4 &&
          (loc.ceps || []).some((c) => c.replace(/\D/g, '').includes(qDigits));
        return (
          cepDirectMatch ||
          normalizeTextKey(
            `${loc.name} ${loc.reference} ${cepTokens} ${(loc.aliases || []).join(' ')} ${loc.neighborhood} ${loc.classification || ''} ${loc.subClassification || ''} ${(loc.subSectors || []).join(' ')} ${LOCATION_TYPE_LABELS[loc.locationType]}`
          ).includes(qLoc)
        );
      })
      .sort(
        (a, b) =>
          comparePtBrAlpha(a.name, b.name) ||
          comparePtBrAlpha(a.neighborhood, b.neighborhood)
      );
  }, [
    deliveryLocations,
    filterZoneId,
    isHidingSubSectorsInAll,
    filterType,
    filterStatus,
    filterFee,
    locSearch,
    zoneSearch,
    zonesMap,
  ]);

  const selectedLocationsList = useMemo(
    () => deliveryLocations.filter((loc) => selectedLocIds.has(loc.id)),
    [deliveryLocations, selectedLocIds]
  );

  const batchSummary = useMemo(() => {
    let revertedFromIndividual = 0;
    let keptDefault = 0;
    const byZone = new Map<
      string,
      { neighborhood: string; targetFee: number; count: number }
    >();

    selectedLocationsList.forEach((loc) => {
      if (!loc.usesZoneDefaultFee) revertedFromIndividual++;
      else keptDefault++;

      const z = zonesMap.get(loc.zoneId);
      const targetFee = Number(z?.fee ?? 0);
      const existing = byZone.get(loc.zoneId);
      if (existing) {
        existing.count++;
      } else {
        byZone.set(loc.zoneId, {
          neighborhood: z?.neighborhood || loc.neighborhood,
          targetFee,
          count: 1,
        });
      }
    });

    return {
      total: selectedLocationsList.length,
      revertedFromIndividual,
      keptDefault,
      byZone: Array.from(byZone.values()),
    };
  }, [selectedLocationsList, zonesMap]);

  // --- Quick Focus Actions for "Adicionar Bairro" & "Adicionar Local" ---
  const handleFocusAddZone = () => {
    resetZoneForm();
    setShowZoneModal(true);
    setTimeout(() => {
      zoneNameInputRef.current?.focus();
    }, 80);
  };

  const handleFocusAddLocation = (preselectZoneId?: string) => {
    resetLocForm();
    if (preselectZoneId) setLocZoneId(preselectZoneId);
    else if (filterZoneId !== 'todos') setLocZoneId(filterZoneId);
    setShowLocModal(true);
    setTimeout(() => {
      locNameInputRef.current?.focus();
    }, 80);
  };

  // --- Handlers: Catalog Sync ---
  const handleSyncInitialCatalog = async () => {
    setSyncingCatalog(true);
    setFeedbackMsg(null);
    try {
      const res = await syncOfficialDeliveryCatalog(
        deliveryZones,
        deliveryLocations,
        {
          actor: currentActor,
          preserveCustomFees: true,
        }
      );
      if (
        res.addedZones === 0 &&
        res.addedLocations === 0 &&
        res.updatedLocations === 0 &&
        res.removedLegacyLocations === 0
      ) {
        setFeedbackMsg({
          type: 'ok',
          text: 'Cadastro oficial completo já está sincronizado no banco de dados.',
        });
      } else {
        setFeedbackMsg({
          type: 'ok',
          text: `Sincronização concluída: +${res.addedZones} área(s), +${res.addedLocations} novo(s), ${res.updatedLocations} atualizado(s) e ${res.removedLegacyLocations} legado(s) removido(s) preservando taxas personalizadas.`,
        });
      }
    } catch (err) {
      setFeedbackMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao sincronizar lista oficial.',
      });
    } finally {
      setSyncingCatalog(false);
    }
  };

  // --- Handlers: Spreadsheet & Backup Import / Export ---
  const handleSpreadsheetFilePicked = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFeedbackMsg(null);
    try {
      const parsed = await parseDeliveryImportFile(file);
      if (parsed.rows.length === 0) {
        setFeedbackMsg({
          type: 'err',
          text:
            parsed.warnings[0] ||
            'Nenhuma linha válida encontrada. Use planilha (.xlsx/.csv) ou Backup Organizado (.txt).',
        });
        return;
      }

      // Compute preview diff counts + unlisted check + in-sheet duplicate detection
      const tempZones = [...deliveryZones];
      const tempLocs = [...deliveryLocations];
      let estimatedNewZones = 0;
      let estimatedNewLocs = 0;
      let estimatedUpdates = 0;

      const sheetSeenKeys = new Set<string>();
      const inSheetDuplicates: string[] = [];
      const unlistedNeighborhoodsSet = new Set<string>();
      const unlistedLocations: Array<{ neighborhood: string; name: string }> = [];

      for (const row of parsed.rows) {
        const sheetKey = `${normalizeTextKey(row.neighborhood)}::${canonicalLocationKey(
          row.name,
          row.locationType
        )}`;
        if (sheetSeenKeys.has(sheetKey)) {
          inSheetDuplicates.push(`${row.neighborhood} • ${row.name}`);
        } else {
          sheetSeenKeys.add(sheetKey);
        }

        let z = findDuplicateNeighborhood(tempZones, row.neighborhood);
        if (!z) {
          if (!isOfficialNeighborhood(row.neighborhood)) {
            unlistedNeighborhoodsSet.add(row.neighborhood);
          }
          estimatedNewZones++;
          z = {
            id: slugifyAscii(row.neighborhood) || `temp-${estimatedNewZones}`,
            neighborhood: row.neighborhood,
            streets: '',
            fee: row.zoneDefaultFee ?? 0,
            estimatedMinutes: 30,
            active: true,
          };
          tempZones.push(z);
        }
        const dupLoc = findDuplicateLocation(
          tempLocs,
          z.id,
          row.name,
          row.locationType
        );
        if (dupLoc) {
          estimatedUpdates++;
        } else {
          if (!isOfficialLocation(z.neighborhood, row.name, row.locationType)) {
            unlistedLocations.push({ neighborhood: z.neighborhood, name: row.name });
          }
          estimatedNewLocs++;
          tempLocs.push({
            id: `temp-${estimatedNewLocs}`,
            zoneId: z.id,
            neighborhood: z.neighborhood,
            name: row.name,
            reference: row.reference,
            locationType: row.locationType,
            usesZoneDefaultFee: row.usesZoneDefaultFee,
            individualFee: row.individualFee ?? null,
            effectiveFee: 0,
            active: row.active,
          });
        }
      }

      setAllowUnlistedImport(false);
      setImportPreview({
        fileName: parsed.fileName,
        rows: parsed.rows,
        warnings: parsed.warnings,
        estimatedNewZones,
        estimatedNewLocs,
        estimatedUpdates,
        inSheetDuplicates,
        unlistedNeighborhoods: Array.from(unlistedNeighborhoodsSet),
        unlistedLocations,
      });
    } catch (err) {
      setFeedbackMsg({
        type: 'err',
        text:
          err instanceof Error
            ? `Erro ao ler planilha: ${err.message}`
            : 'Não foi possível ler a planilha selecionada.',
      });
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview) return;
    setImportingRows(true);
    try {
      const res = await importDeliverySpreadsheetRows(
        importPreview.rows,
        deliveryZones,
        deliveryLocations,
        {
          allowUnlistedCreation: allowUnlistedImport,
          actor: currentActor,
        }
      );
      const blockedNote =
        res.skippedUnlistedLocations > 0
          ? ` (${res.skippedUnlistedLocations} item(ns) fora da lista oficial não foram criados por falta de autorização).`
          : '';
      setFeedbackMsg({
        type: 'ok',
        text: `Planilha "${importPreview.fileName}" importada: +${res.addedZones} bairro(s), +${res.addedLocations} local(is) novos e ${res.updatedLocations} atualizado(s).${blockedNote}`,
      });
      setImportPreview(null);
    } catch (err) {
      setFeedbackMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao gravar importação.',
      });
    } finally {
      setImportingRows(false);
    }
  };

  // --- Handlers: Batch Apply Default Fee to Selected Locations ---
  const toggleSelectLoc = (id: string) => {
    setSelectedLocIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    setSelectedLocIds((prev) => {
      const next = new Set(prev);
      filteredLocations.forEach((loc) => next.add(loc.id));
      return next;
    });
  };

  const handleClearSelection = () => {
    setSelectedLocIds(new Set());
  };

  const handleConfirmBatchApplyDefault = async () => {
    if (selectedLocationsList.length === 0) return;
    setApplyingBatchDefault(true);
    try {
      const res = await applyDefaultFeeToSelectedLocations(
        selectedLocationsList,
        deliveryZones,
        currentActor
      );
      setFeedbackMsg({
        type: 'ok',
        text: `Taxa padrão aplicada em ${res.updatedCount} local(is) selecionado(s) (${res.revertedFromIndividual} passaram de taxa individual para o padrão do bairro).`,
      });
      setShowBatchApplyConfirm(false);
      setSelectedLocIds(new Set());
    } finally {
      setApplyingBatchDefault(false);
    }
  };

  // --- Handlers: Neighborhood CRUD ---
  const startEditZone = (z: DeliveryZone) => {
    setEditingZone(z);
    setZoneName(z.neighborhood);
    setZoneStreets(z.streets || '');
    setZoneFeeStr(String(z.fee));
    setZoneFreeMinStr(
      typeof z.freeDeliveryMinSubtotal === 'number' && z.freeDeliveryMinSubtotal > 0
        ? String(z.freeDeliveryMinSubtotal)
        : ''
    );
    setZoneEtaStr(String(z.estimatedMinutes || 30));
    setZoneServiceMode(z.serviceMode || 'normal');
    setZoneCourierGuidance(z.courierGuidance || '');
    setZoneActive(z.active);
    setFeedbackMsg(null);
    setShowZoneModal(true);
  };

  const resetZoneForm = () => {
    setEditingZone(null);
    setZoneName('');
    setZoneStreets('');
    setZoneFeeStr('0');
    setZoneFreeMinStr('');
    setZoneEtaStr('30');
    setZoneServiceMode('normal');
    setZoneCourierGuidance('');
    setZoneActive(true);
  };

  const commitSaveZone = async (nextZone: DeliveryZone, prevZone: DeliveryZone | null) => {
    setSavingZone(true);
    try {
      if (prevZone) {
        const res = await applyNeighborhoodDefaultFee(
          nextZone,
          nextZone.fee,
          deliveryLocations,
          { actor: currentActor, previousFee: prevZone.fee }
        );
        setFeedbackMsg({
          type: 'ok',
          text: `Bairro "${nextZone.neighborhood}" atualizado (${formatBRL(nextZone.fee)}). ${res.updatedInheritedCount} local(is) com taxa padrão foram atualizados; taxas individuais preservadas.`,
        });
      } else {
        await saveDeliveryZone(nextZone, {
          actor: currentActor,
          previousZone: null,
        });
        setFeedbackMsg({
          type: 'ok',
          text: `Bairro "${nextZone.neighborhood}" cadastrado com taxa padrão ${formatBRL(nextZone.fee)}.`,
        });
      }
      resetZoneForm();
      setShowZoneModal(false);
    } finally {
      setSavingZone(false);
    }
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);
    const trimmed = zoneName.trim();
    const fee = Number(zoneFeeStr.replace(',', '.'));
    if (!trimmed || Number.isNaN(fee) || fee < 0) {
      setFeedbackMsg({
        type: 'err',
        text: 'Informe um nome de bairro e taxa padrão >= R$ 0,00.',
      });
      return;
    }

    const dup = findDuplicateNeighborhood(deliveryZones, trimmed, editingZone?.id);
    if (dup) {
      setFeedbackMsg({
        type: 'err',
        text: `Já existe um bairro cadastrado com este nome: "${dup.neighborhood}".`,
      });
      return;
    }

    const parsedFreeMin = zoneFreeMinStr.trim()
      ? Number(zoneFreeMinStr.replace(',', '.'))
      : 0;
    if (Number.isNaN(parsedFreeMin) || parsedFreeMin < 0 || parsedFreeMin > 5000) {
      setFeedbackMsg({
        type: 'err',
        text: 'Informe um valor válido para Frete Grátis acima de (R$ 0 a R$ 5.000).',
      });
      return;
    }

    const id = editingZone?.id || slugifyAscii(trimmed) || `zone-${Date.now()}`;
    const trimmedGuidance = zoneCourierGuidance.trim().slice(0, 240);
    const nextZone: DeliveryZone = {
      id,
      neighborhood: trimmed,
      streets: zoneStreets.trim(),
      fee,
      ...(parsedFreeMin > 0 ? { freeDeliveryMinSubtotal: Number(parsedFreeMin.toFixed(2)) } : {}),
      estimatedMinutes: Math.max(1, Number(zoneEtaStr) || 30),
      serviceMode: zoneServiceMode,
      ...(trimmedGuidance ? { courierGuidance: trimmedGuidance } : {}),
      active: zoneActive,
    };

    if (!editingZone && !isOfficialNeighborhood(trimmed)) {
      setPendingUnlistedAuth({ kind: 'zone', nextZone });
      return;
    }

    await commitSaveZone(nextZone, editingZone);
  };

  const handleQuickApplyZoneFee = async (zone: DeliveryZone) => {
    const raw = inlineZoneFees[zone.id] ?? String(zone.fee);
    const parsed = Number(raw.replace(',', '.'));
    if (Number.isNaN(parsed) || parsed < 0) {
      setFeedbackMsg({ type: 'err', text: `Taxa inválida para ${zone.neighborhood}.` });
      return;
    }
    setApplyingZoneId(zone.id);
    setFeedbackMsg(null);
    try {
      const res = await applyNeighborhoodDefaultFee(zone, parsed, deliveryLocations, {
        actor: currentActor,
        previousFee: zone.fee,
      });
      const individualInZone = deliveryLocations.filter(
        (l) => l.zoneId === zone.id && !l.usesZoneDefaultFee
      ).length;
      setFeedbackMsg({
        type: 'ok',
        text: `Taxa padrão de ${zone.neighborhood} atualizada para ${formatBRL(parsed)} (${res.updatedInheritedCount} locais atualizados; ${individualInZone} taxa(s) individual(is) preservada(s)).`,
      });
    } finally {
      setApplyingZoneId(null);
    }
  };

  // --- Handlers: Location CRUD ---
  const startEditLoc = (loc: DeliveryLocation) => {
    setEditingLoc(loc);
    setLocZoneId(loc.zoneId);
    setLocName(loc.name);
    setLocType(loc.locationType);
    setLocRef(loc.reference || '');
    setLocClassification(loc.classification || '');
    setLocSubClassification(loc.subClassification || '');
    setLocSubSectorsText((loc.subSectors || []).join(', '));
    setLocUsesDefault(loc.usesZoneDefaultFee);
    setLocIndividualFeeStr(
      loc.individualFee !== null && loc.individualFee !== undefined
        ? String(loc.individualFee)
        : ''
    );
    setLocServiceMode(loc.serviceMode || 'herdar');
    setLocCourierGuidance(loc.courierGuidance || '');
    setLocActive(loc.active);
    setFeedbackMsg(null);
    setShowLocModal(true);
  };

  const resetLocForm = () => {
    setEditingLoc(null);
    setLocName('');
    setLocType('rua');
    setLocRef('');
    setLocClassification('');
    setLocSubClassification('');
    setLocSubSectorsText('');
    setLocUsesDefault(true);
    setLocIndividualFeeStr('');
    setLocServiceMode('herdar');
    setLocCourierGuidance('');
    setLocActive(true);
  };

  const commitSaveLocation = async (
    record: DeliveryLocation,
    parentZone: DeliveryZone,
    prevLoc: DeliveryLocation | null
  ) => {
    setSavingLoc(true);
    try {
      await saveDeliveryLocation(record, parentZone, {
        actor: currentActor,
        previousLocation: prevLoc,
      });
      setFeedbackMsg({
        type: 'ok',
        text: `Local "${record.name}" (${parentZone.neighborhood}) salvo com taxa efetiva ${formatBRL(record.effectiveFee)}.`,
      });
      resetLocForm();
      setShowLocModal(false);
    } finally {
      setSavingLoc(false);
    }
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);

    const parentZone = zonesMap.get(locZoneId);
    if (!parentZone) {
      setFeedbackMsg({ type: 'err', text: 'Selecione um bairro válido.' });
      return;
    }

    const trimmedName = locName.trim();
    if (!trimmedName) {
      setFeedbackMsg({ type: 'err', text: 'Informe o nome do logradouro ou local.' });
      return;
    }

    const dup = findDuplicateLocation(
      deliveryLocations,
      locZoneId,
      trimmedName,
      locType,
      editingLoc?.id
    );
    if (dup) {
      setFeedbackMsg({
        type: 'err',
        text: `Registro duplicado bloqueado: "${dup.name}" (${LOCATION_TYPE_LABELS[dup.locationType]}) já existe em ${parentZone.neighborhood}.`,
      });
      return;
    }

    let individualFee: number | null = null;
    if (!locUsesDefault) {
      const parsed = Number(locIndividualFeeStr.replace(',', '.'));
      if (Number.isNaN(parsed) || parsed < 0) {
        setFeedbackMsg({
          type: 'err',
          text: 'Informe um valor válido (>= R$ 0,00) para a taxa individual.',
        });
        return;
      }
      individualFee = parsed;
    }

    const parsedSubSectors = locSubSectorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 30);

    const locId =
      editingLoc?.id ||
      `loc-${parentZone.id}-${slugifyAscii(trimmedName) || Date.now()}`;
    const trimmedLocGuidance = locCourierGuidance.trim().slice(0, 240);
    const record: DeliveryLocation = {
      id: locId,
      zoneId: parentZone.id,
      neighborhood: parentZone.neighborhood,
      name: trimmedName,
      reference: locRef.trim(),
      locationType: locType,
      ...(editingLoc?.aliases && editingLoc.aliases.length > 0
        ? { aliases: editingLoc.aliases }
        : {}),
      ...(editingLoc?.ceps && editingLoc.ceps.length > 0 ? { ceps: editingLoc.ceps } : {}),
      ...(editingLoc?.defaultNumber ? { defaultNumber: editingLoc.defaultNumber } : {}),
      ...(editingLoc?.complexStructure ? { complexStructure: editingLoc.complexStructure } : {}),
      ...(locClassification.trim() ? { classification: locClassification.trim() } : {}),
      ...(locSubClassification.trim()
        ? { subClassification: locSubClassification.trim() }
        : {}),
      ...(parsedSubSectors.length > 0 ? { subSectors: parsedSubSectors } : {}),
      ...(locServiceMode !== 'herdar' ? { serviceMode: locServiceMode } : {}),
      ...(trimmedLocGuidance ? { courierGuidance: trimmedLocGuidance } : {}),
      usesZoneDefaultFee: locUsesDefault,
      individualFee,
      effectiveFee: computeEffectiveFee(
        { usesZoneDefaultFee: locUsesDefault, individualFee },
        parentZone
      ),
      active: locActive,
      reviewPending: false,
      reviewNote: editingLoc?.reviewNote || '',
    };

    if (!editingLoc && !isOfficialLocation(parentZone.neighborhood, trimmedName, locType)) {
      setPendingUnlistedAuth({ kind: 'location', record, parentZone });
      return;
    }

    await commitSaveLocation(record, parentZone, editingLoc);
  };

  const handleAuthorizeUnlistedCreation = async () => {
    if (!pendingUnlistedAuth) return;
    if (pendingUnlistedAuth.kind === 'zone') {
      await commitSaveZone(pendingUnlistedAuth.nextZone, null);
    } else {
      await commitSaveLocation(
        pendingUnlistedAuth.record,
        pendingUnlistedAuth.parentZone,
        null
      );
    }
    setPendingUnlistedAuth(null);
  };

  const handleSaveInlineLocFee = async (loc: DeliveryLocation) => {
    const parsed = Number(inlineLocFeeVal.replace(',', '.'));
    if (Number.isNaN(parsed) || parsed < 0) {
      setFeedbackMsg({ type: 'err', text: 'Informe um valor válido para a taxa individual.' });
      return;
    }
    const zone = zonesMap.get(loc.zoneId);
    await saveDeliveryLocation(
      {
        ...loc,
        usesZoneDefaultFee: false,
        individualFee: parsed,
        effectiveFee: parsed,
      },
      zone,
      {
        actor: currentActor,
        previousLocation: loc,
        actionOverride: 'taxa_individual',
      }
    );
    setInlineLocFeeId(null);
    setInlineLocFeeVal('');
    setFeedbackMsg({
      type: 'ok',
      text: `Taxa individual de "${loc.name}" definida em ${formatBRL(parsed)} (prioridade sobre o bairro).`,
    });
  };

  const handleRevertLocToDefault = async (loc: DeliveryLocation) => {
    const zone = zonesMap.get(loc.zoneId);
    const defaultFee = zone?.fee ?? 0;
    await saveDeliveryLocation(
      {
        ...loc,
        usesZoneDefaultFee: true,
        individualFee: null,
        effectiveFee: defaultFee,
      },
      zone,
      {
        actor: currentActor,
        previousLocation: loc,
        actionOverride: 'retorno_padrao',
      }
    );
    setFeedbackMsg({
      type: 'ok',
      text: `"${loc.name}" voltou a herdar a taxa padrão de ${loc.neighborhood} (${formatBRL(defaultFee)}).`,
    });
  };

  const handleConfirmReview = async (loc: DeliveryLocation) => {
    const zone = zonesMap.get(loc.zoneId);
    await saveDeliveryLocation({ ...loc, reviewPending: false }, zone, {
      actor: currentActor,
      previousLocation: loc,
    });
    setFeedbackMsg({
      type: 'ok',
      text: `Grafia de "${loc.name}" confirmada com sucesso.`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeletingTarget(true);
    try {
      if (confirmDelete.kind === 'zone') {
        await deleteZoneWithLocations(confirmDelete.zone.id, deliveryLocations);
        setFeedbackMsg({
          type: 'ok',
          text: `Bairro "${confirmDelete.zone.neighborhood}" e seus ${confirmDelete.locCount} local(is) removidos. Pedidos antigos permanecem intactos.`,
        });
        if (filterZoneId === confirmDelete.zone.id) setFilterZoneId('todos');
      } else {
        await deleteDeliveryLocation(confirmDelete.loc.id);
        setSelectedLocIds((prev) => {
          const next = new Set(prev);
          next.delete(confirmDelete.loc.id);
          return next;
        });
        setFeedbackMsg({
          type: 'ok',
          text: `Local "${confirmDelete.loc.name}" removido sem afetar pedidos antigos.`,
        });
      }
      setConfirmDelete(null);
    } finally {
      setDeletingTarget(false);
    }
  };

  const selectedFormZone = zonesMap.get(locZoneId);
  const previewEffectiveFee = useMemo(() => {
    if (locUsesDefault) return selectedFormZone?.fee ?? 0;
    const parsed = Number(locIndividualFeeStr.replace(',', '.'));
    return !Number.isNaN(parsed) && parsed >= 0 ? parsed : 0;
  }, [locUsesDefault, locIndividualFeeStr, selectedFormZone]);

  const hasOpenZoneModal = Boolean(
    showZoneModal ||
      showLocModal ||
      showBatchApplyConfirm ||
      importPreview ||
      showConferenceReport ||
      showAuditLogsModal ||
      pendingUnlistedAuth ||
      confirmDelete
  );

  useEffect(() => {
    if (!hasOpenZoneModal) return;
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirmDelete) {
        if (!deletingTarget) setConfirmDelete(null);
        return;
      }
      if (pendingUnlistedAuth) {
        setPendingUnlistedAuth(null);
        return;
      }
      if (showAuditLogsModal) {
        setShowAuditLogsModal(false);
        return;
      }
      if (showConferenceReport) {
        setShowConferenceReport(false);
        return;
      }
      if (importPreview) {
        if (!importingRows) setImportPreview(null);
        return;
      }
      if (showBatchApplyConfirm && !applyingBatchDefault) {
        setShowBatchApplyConfirm(false);
        return;
      }
      if (showLocModal && !savingLoc) {
        setShowLocModal(false);
        return;
      }
      if (showZoneModal && !savingZone) {
        setShowZoneModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    hasOpenZoneModal,
    confirmDelete,
    deletingTarget,
    pendingUnlistedAuth,
    showAuditLogsModal,
    showConferenceReport,
    importPreview,
    importingRows,
    showBatchApplyConfirm,
    applyingBatchDefault,
    showLocModal,
    savingLoc,
    showZoneModal,
    savingZone,
  ]);

  const visibleLocations = useMemo(
    () => filteredLocations.slice(0, visibleLocationsLimit),
    [filteredLocations, visibleLocationsLimit]
  );

  return (
    <div className="space-y-3.5 font-brand-sans">
      {/* Clean Single-Row Top Header: Summary + 2 Primary Actions + Compact Ferramentas Menu */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-3.5 py-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Bairros, Logradouros & Taxas</span>
              </h2>
              <span className="text-xs text-[#6B4D3E] font-price">
                {deliveryZones.length} bairros · {deliveryLocations.length} locais
                {individualCount > 0 ? ` · ${individualCount} individuais` : ''}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleFocusAddZone}
              className="adm-btn adm-btn-secondary"
            >
              <Plus className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>Bairro</span>
            </button>

            <button
              type="button"
              onClick={() => handleFocusAddLocation()}
              className="adm-btn adm-btn-primary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Local</span>
            </button>

            {/* Compact Overflow Menu for Import / Export / Reports / Audit / Sync */}
            <div ref={toolsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setToolsMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={toolsMenuOpen}
                className="adm-btn adm-btn-secondary"
              >
                <MoreHorizontal className="w-3.5 h-3.5 text-[#3E482A]" />
                <span className="hidden xs:inline">Ferramentas</span>
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>

              {toolsMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1.5 z-40 w-60 bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-lg shadow-[0_12px_28px_rgba(45,28,21,0.14)] p-1.5 space-y-0.5 text-left"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Importar Planilha / Backup</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      exportDeliveryToCSV(
                        deliveryZones,
                        filteredLocations.length > 0 ? filteredLocations : deliveryLocations
                      );
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Exportar CSV</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      void exportDeliveryToExcel(
                        deliveryZones,
                        filteredLocations.length > 0 ? filteredLocations : deliveryLocations
                      ).catch(() => {
                        setFeedbackMsg({
                          type: 'err',
                          text: 'Não foi possível gerar a planilha Excel agora. Tente novamente.',
                        });
                      });
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Exportar Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      exportOrganizedDeliveryBackupTxt(
                        deliveryZones,
                        filteredLocations.length > 0 ? filteredLocations : deliveryLocations
                      );
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Backup Organizado (.txt)</span>
                  </button>
                  <div className="my-1 border-t border-[#2D1C15]/10" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      setShowConferenceReport(true);
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Relatório de Conferência</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      setShowAuditLogsModal(true);
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <History className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Histórico de Taxas</span>
                    </span>
                    <span className="font-price text-[11px] text-[#6B4D3E]">
                      {feeAuditLogs.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={syncingCatalog}
                    onClick={() => {
                      setToolsMenuOpen(false);
                      void handleSyncInitialCatalog();
                    }}
                    className="w-full min-h-[34px] px-2.5 rounded-[3px] text-xs font-medium text-[#2D1C15] hover:bg-[#F6EFE6] flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#3E482A] shrink-0 ${syncingCatalog ? 'animate-spin' : ''}`}
                    />
                    <span>{syncingCatalog ? 'Sincronizando...' : 'Sincronizar Lista Oficial'}</span>
                  </button>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              className="hidden"
              onChange={handleSpreadsheetFilePicked}
            />
          </div>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold border flex items-center justify-between gap-2 ${
            feedbackMsg.type === 'ok'
              ? 'bg-[#EEF3EB] border-[#3E482A]/30 text-[#3E482A]'
              : 'bg-red-50 border-red-300 text-red-700'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-[#6B4D3E] hover:text-[#2D1C15] p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Pending Review Panel (Triagem / Grafias semelhantes) */}
      {pendingReviewLocs.length > 0 && (
        <div className="bg-[#FFF9E8] border border-[#F0B41E]/45 rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-2 text-[#2D1C15] font-semibold text-xs">
            <ShieldAlert className="w-4 h-4 shrink-0 text-[#B45309]" />
            <span>
              Confirmação de grafia pendente ({pendingReviewLocs.length})
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {pendingReviewLocs.map((loc) => (
              <div
                key={loc.id}
                className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#2D1C15] truncate">
                    {loc.name} · <span className="font-normal text-[#6B4D3E]">{loc.neighborhood}</span>
                  </p>
                  {loc.reviewNote && (
                    <p className="text-[11px] text-[#6B4D3E] truncate">{loc.reviewNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditLoc(loc)}
                    className="min-h-[28px] px-2 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE5D8] text-[#2D1C15] text-[10.5px] font-semibold"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmReview(loc)}
                    className="min-h-[28px] px-2 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[10.5px] font-semibold inline-flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" />
                    <span>OK</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Symmetrical Subsection Switcher */}
      <SubsectionJumpBar
        activeId={zonesSubView}
        allowCollapseActive
        onSelect={(id) =>
          setZonesSubView(
            id as
              | 'bairros'
              | 'locais'
              | 'empresas'
              | 'compartilhada'
              | 'beneficios'
              | 'todos'
              | ''
          )
        }
        items={[
          { id: 'bairros', label: 'Bairros & Taxas', count: deliveryZones.length },
          { id: 'locais', label: 'Ruas & Locais', count: deliveryLocations.length },
          { id: 'empresas', label: 'Empresas & Setores', count: companyLocationsCount },
          {
            id: 'compartilhada',
            label: 'Entrega Compartilhada',
            count: storeSettings?.sharedDeliveryConfig?.partnerCompanies?.length || 0,
          },
          { id: 'beneficios', label: 'Descontos & Isenções', count: deliveryFeeOverrides.length },
          { id: 'todos', label: 'Ver Tudo' },
        ]}
      />

      {/* SECTION 1: BAIRROS — PANORAMIC SINGLE-LINE LEDGER */}
      {(zonesSubView === 'todos' || zonesSubView === 'bairros') && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15]">
                Bairros Cadastrados{' '}
                <span className="font-price text-xs font-semibold text-[#6B4D3E]">
                  · {filteredZones.length} de {deliveryZones.length}
                </span>
              </h3>
              <span className="text-[11px] text-[#6B4D3E]/85 hidden md:inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3 h-3 text-[#3E482A]" /> Aplicar
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#3E482A]" /> Ruas
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <MoreHorizontal className="w-3 h-3 text-[#6B4D3E]" /> Mais
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2 bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-md px-2.5 min-h-[34px] sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
              <input
                type="text"
                value={zoneSearch}
                onChange={(e) => setZoneSearch(e.target.value)}
                placeholder="Filtrar bairro..."
                className="w-full bg-transparent text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
              />
              {zoneSearch && (
                <button
                  type="button"
                  onClick={() => setZoneSearch('')}
                  aria-label="Limpar filtro de bairro"
                  className="text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="border border-[#2D1C15]/10 rounded-lg divide-y divide-[#2D1C15]/8">
            {filteredZones.map((zone, idx) => {
              const zoneLocs = deliveryLocations.filter((l) => l.zoneId === zone.id);
              const customCount = zoneLocs.filter((l) => !l.usesZoneDefaultFee).length;
              const inlineVal = inlineZoneFees[zone.id] ?? String(zone.fee);
              const menuKey = `zone:${zone.id}`;
              const isMenuOpen = openRowMenuKey === menuKey;
              const openUpward = filteredZones.length > 3 && idx >= filteredZones.length - 2;

              return (
                <div
                  key={zone.id}
                  className={`px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 first:rounded-t-lg last:rounded-b-lg transition-colors ${
                    zone.active
                      ? 'bg-[#FFFFFF] hover:bg-[#FBF7F0]/80'
                      : 'bg-red-50/30 opacity-75'
                  }`}
                >
                  {/* Left: Single-line Neighborhood Name + Compact Telemetry */}
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      title={
                        !zone.active
                          ? 'Bairro pausado'
                          : DELIVERY_SERVICE_MODE_LABELS[zone.serviceMode || 'normal']
                      }
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        !zone.active || zone.serviceMode === 'nao_atendida'
                          ? 'bg-red-500/80'
                          : zone.serviceMode === 'ponto_encontro'
                            ? 'bg-[#C4922E]'
                            : 'bg-[#3E482A]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setFilterZoneId(zone.id);
                        setLocZoneId(zone.id);
                        setZonesSubView('locais');
                      }}
                      title={[
                        zone.neighborhood,
                        `${zoneLocs.length} locais`,
                        `~${zone.estimatedMinutes} min`,
                        zone.serviceMode && zone.serviceMode !== 'normal'
                          ? DELIVERY_SERVICE_MODE_LABELS[zone.serviceMode]
                          : null,
                        zone.courierGuidance ? `Entregador: ${zone.courierGuidance}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                      className="font-semibold text-[13px] text-[#2D1C15] hover:text-[#3E482A] text-left truncate"
                    >
                      {zone.neighborhood}
                    </button>
                    <span className="text-[11px] text-[#6B4D3E]/90 font-price tabular-nums shrink-0 hidden sm:inline">
                      · {zoneLocs.length} loc
                      {customCount > 0 ? ` (${customCount})` : ''} · {zone.estimatedMinutes}m
                    </span>
                    {zone.serviceMode === 'ponto_encontro' && (
                      <span className="text-[11px] text-[#8F6415] font-medium shrink-0 hidden lg:inline">
                        · Via principal
                      </span>
                    )}
                    {zone.serviceMode === 'nao_atendida' && (
                      <span className="text-[11px] text-red-700 font-medium shrink-0 hidden lg:inline">
                        · Não atendida
                      </span>
                    )}
                    {typeof zone.freeDeliveryMinSubtotal === 'number' &&
                      zone.freeDeliveryMinSubtotal > 0 && (
                        <span className="text-[11px] text-[#3E482A] font-medium font-price shrink-0 hidden xl:inline">
                          · Grátis ≥ {formatBRL(zone.freeDeliveryMinSubtotal)}
                        </span>
                      )}
                  </div>

                  {/* Right: Single-line Fee Input + Check Symbol + MapPin Symbol + More Menu */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center bg-[#FBF7F0] border border-[#2D1C15]/14 focus-within:border-[#3E482A] rounded-[4px] overflow-hidden">
                      <span className="pl-1.5 pr-0.5 text-[10px] font-semibold text-[#6B4D3E]">
                        R$
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`Taxa padrão de ${zone.neighborhood}`}
                        value={inlineVal}
                        onChange={(e) =>
                          setInlineZoneFees((p) => ({
                            ...p,
                            [zone.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleQuickApplyZoneFee(zone);
                          }
                        }}
                        className="w-11 sm:w-12 px-1 h-[28px] bg-transparent text-xs text-[#2D1C15] font-price tabular-nums focus:outline-none text-right"
                      />
                      <button
                        type="button"
                        disabled={applyingZoneId === zone.id}
                        onClick={() => handleQuickApplyZoneFee(zone)}
                        title={`Aplicar taxa padrão em ${zone.neighborhood}`}
                        aria-label={`Aplicar taxa padrão em ${zone.neighborhood}`}
                        className="w-[28px] h-[28px] bg-[#3E482A] hover:bg-[#4B5734] text-[#FAF6EA] flex items-center justify-center transition-colors disabled:opacity-60"
                      >
                        {applyingZoneId === zone.id ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setFilterZoneId(zone.id);
                        setLocZoneId(zone.id);
                        setZonesSubView('locais');
                      }}
                      title={`Ver ruas de ${zone.neighborhood} (${zoneLocs.length})`}
                      aria-label={`Ver ruas de ${zone.neighborhood}`}
                      className="w-[28px] h-[28px] rounded-[4px] bg-[#EEF3EB] hover:bg-[#E1ECDC] text-[#3E482A] flex items-center justify-center transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                    </button>

                    <div className="relative" data-row-menu-root="true">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenRowMenuKey((prev) => (prev === menuKey ? null : menuKey))
                        }
                        title={`Mais opções para ${zone.neighborhood}`}
                        aria-label={`Mais opções para ${zone.neighborhood}`}
                        aria-expanded={isMenuOpen}
                        className={`w-[28px] h-[28px] rounded-[4px] border flex items-center justify-center transition-colors ${
                          isMenuOpen
                            ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                            : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#F6EFE6] text-[#5A4237]'
                        }`}
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>

                      {isMenuOpen && (
                        <div
                          className={`absolute right-0 z-30 w-44 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 shadow-[0_10px_28px_rgba(45,28,21,0.14)] py-1 text-xs ${
                            openUpward ? 'bottom-full mb-1' : 'top-full mt-1'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenRowMenuKey(null);
                              handleFocusAddLocation(zone.id);
                            }}
                            className="w-full px-3 py-2 text-left text-[#2D1C15] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#3E482A]" />
                            <span>Novo local</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenRowMenuKey(null);
                              startEditZone(zone);
                            }}
                            className="w-full px-3 py-2 text-left text-[#2D1C15] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-[#3E482A]" />
                            <span>Editar bairro</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenRowMenuKey(null);
                              void saveDeliveryZone(
                                { ...zone, active: !zone.active },
                                { actor: currentActor, previousZone: zone, skipAuditLog: true }
                              );
                            }}
                            className="w-full px-3 py-2 text-left text-[#4F362B] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                          >
                            {zone.active ? (
                              <>
                                <Pause className="w-3.5 h-3.5 text-[#6B4D3E]" />
                                <span>Pausar bairro</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 text-[#3E482A]" />
                                <span>Ativar bairro</span>
                              </>
                            )}
                          </button>
                          <div className="my-1 border-t border-[#2D1C15]/8" />
                          <button
                            type="button"
                            onClick={() => {
                              setOpenRowMenuKey(null);
                              setConfirmDelete({
                                kind: 'zone',
                                zone,
                                locCount: zoneLocs.length,
                              });
                            }}
                            className="w-full px-3 py-2 text-left text-red-700 hover:bg-red-50 flex items-center gap-2 font-medium"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Excluir bairro</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredZones.length === 0 && (
            <p className="text-center text-xs text-[#6B4D3E] py-6">
              Nenhum bairro encontrado para "{zoneSearch}".
            </p>
          )}
        </div>
      )}

      {/* SECTION 2: RUAS & LOCAIS — FULL-WIDTH SPACIOUS ADDRESS DIRECTORY */}
      {(zonesSubView === 'todos' || zonesSubView === 'locais') && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15]">
              Ruas, Quadras & Locais{' '}
              <span className="font-price text-xs font-semibold text-[#6B4D3E]">
                · {filteredLocations.length} de {deliveryLocations.length}
              </span>
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                disabled={filteredLocations.length === 0}
                className="min-h-[30px] px-2.5 rounded-[3px] text-[11px] font-semibold text-[#3E482A] hover:bg-[#EEF3EB] disabled:opacity-40 inline-flex items-center gap-1 transition-colors"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Selecionar filtrados</span>
              </button>
              <button
                type="button"
                onClick={() => handleFocusAddLocation()}
                className="adm-btn adm-btn-primary"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Local</span>
              </button>
            </div>
          </div>

          {/* Quick One-Tap Neighborhood Filter Strip (A–Z) */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 border-b border-[#2D1C15]/8">
            <button
              type="button"
              onClick={() => setFilterZoneId('todos')}
              title="Exibe endereços principais em ordem alfabética (setores internos fechados)"
              className={`min-h-[32px] px-2.5 rounded-[3px] text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
                filterZoneId === 'todos'
                  ? 'bg-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#F8F2EA] text-[#2D1C15] hover:bg-[#EFE5D8]'
              }`}
            >
              Todos{' '}
              <span className="font-price opacity-75 ml-1">{openMainLocationsCount}</span>
            </button>
            {sortedZones.map((z) => {
              const count = deliveryLocations.filter((l) => l.zoneId === z.id).length;
              const isSelected = filterZoneId === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setFilterZoneId(z.id)}
                  className={`min-h-[32px] px-2.5 rounded-[3px] text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-[#3E482A] text-[#FAF6EA]'
                      : 'bg-[#F8F2EA] text-[#2D1C15] hover:bg-[#EFE5D8]'
                  }`}
                >
                  {z.neighborhood}{' '}
                  <span className="font-price opacity-75 ml-1">{count}</span>
                </button>
              );
            })}
          </div>

          {isHidingSubSectorsInAll && collapsedSectorGroupsInAll.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#6B4D3E]">
              <span>Setores fechados em Todos:</span>
              {collapsedSectorGroupsInAll.map((grp, idx) => (
                <React.Fragment key={grp.zoneId}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => setFilterZoneId(grp.zoneId)}
                    className="font-semibold text-[#3E482A] hover:underline underline-offset-2"
                  >
                    {grp.neighborhood}{' '}
                    <span className="font-price tabular-nums opacity-80">({grp.count})</span>
                  </button>
                </React.Fragment>
              ))}
              <span className="opacity-75">— clique no bairro para abrir</span>
            </div>
          )}

          {/* Wide Search & Compact Multi-Criteria Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 text-xs">
            <div className="sm:col-span-2 lg:col-span-6 flex items-center gap-2 bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-md px-3 min-h-[38px]">
              <Search className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
              <input
                type="text"
                value={locSearch}
                onChange={(e) => setLocSearch(e.target.value)}
                placeholder="Buscar rua, quadra, beco, Mandela, Fiocruz ou setor..."
                className="w-full bg-transparent text-xs sm:text-[13px] text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
              />
              {locSearch && (
                <button
                  type="button"
                  onClick={() => setLocSearch('')}
                  className="text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label="Filtro por situação"
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(
                  e.target.value as 'todos' | 'ativos' | 'inativos' | 'revisao'
                )
              }
              className="lg:col-span-2 min-h-[38px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15]"
            >
              <option value="todos">Situação: Todas</option>
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
              <option value="revisao">Em Revisão ({pendingReviewLocs.length})</option>
            </select>

            <select
              aria-label="Filtro por taxa"
              value={filterFee}
              onChange={(e) =>
                setFilterFee(
                  e.target.value as
                    | 'todos'
                    | 'padrao'
                    | 'individual'
                    | 'zerada'
                    | 'definida'
                )
              }
              className="lg:col-span-2 min-h-[38px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15]"
            >
              <option value="todos">Taxa: Todas</option>
              <option value="padrao">Taxa Padrão</option>
              <option value="individual">Taxa Individual</option>
              <option value="zerada">Zerada (R$ 0,00)</option>
              <option value="definida">Configurada (&gt; R$ 0)</option>
            </select>

            <select
              aria-label="Filtrar por tipo de logradouro"
              value={filterType}
              onChange={(e) =>
                setFilterType(e.target.value as 'todos' | DeliveryLocationType)
              }
              className="lg:col-span-2 min-h-[38px] px-2.5 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/12 text-[#2D1C15]"
            >
              <option value="todos">Tipo: Todos</option>
              {(Object.keys(LOCATION_TYPE_LABELS) as DeliveryLocationType[]).map(
                (t) => (
                  <option key={t} value={t}>
                    {LOCATION_TYPE_LABELS[t]}
                  </option>
                )
              )}
            </select>
          </div>

          {/* Contextual Batch Selection Strip (only shown when ≥ 1 selected) */}
          {selectedLocIds.size > 0 && (
            <div className="bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#2D1C15]">
                <strong className="font-price text-[#3E482A]">{selectedLocIds.size}</strong>{' '}
                local(is) selecionado(s)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="adm-btn adm-btn-secondary"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Limpar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBatchApplyConfirm(true)}
                  className="adm-btn adm-btn-primary"
                >
                  <span>Aplicar Taxa Padrão ({selectedLocIds.size})</span>
                </button>
              </div>
            </div>
          )}

          {/* Full-Width Spacious Address Directory (Clean Hairline Rows, Zero Peephole) */}
          {filteredLocations.length === 0 ? (
            <div className="bg-[#FAF6EA]/70 border border-[#2D1C15]/10 rounded-lg p-8 text-center space-y-2">
              <p className="text-xs text-[#6B4D3E]">
                Nenhum local encontrado com os filtros aplicados.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilterZoneId('todos');
                  setFilterType('todos');
                  setFilterStatus('todos');
                  setFilterFee('todos');
                  setLocSearch('');
                }}
                className="adm-btn adm-btn-secondary"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="border border-[#2D1C15]/10 rounded-lg divide-y divide-[#2D1C15]/8">
              {visibleLocations.map((loc, idx) => {
                const parentZone = zonesMap.get(loc.zoneId);
                const zoneDefaultFee = Number(parentZone?.fee ?? 0);
                const effFee = computeEffectiveFee(loc, parentZone);
                const isEditingInline = inlineLocFeeId === loc.id;
                const isSelected = selectedLocIds.has(loc.id);
                const hasIndividual =
                  !loc.usesZoneDefaultFee && loc.individualFee !== null;
                const menuKey = `loc:${loc.id}`;
                const isMenuOpen = openRowMenuKey === menuKey;
                const openUpward = visibleLocations.length > 3 && idx >= visibleLocations.length - 2;
                const effectiveMode = resolveEffectiveServiceMode(loc, parentZone);
                const tooltipParts = [
                  loc.name,
                  loc.neighborhood,
                  loc.ceps && loc.ceps.length > 0 ? `CEP ${loc.ceps.join(' / ')}` : null,
                  loc.classification
                    ? `${loc.classification}${loc.subClassification ? ` / ${loc.subClassification}` : ''}`
                    : null,
                  loc.reference || null,
                  effectiveMode !== 'normal'
                    ? DELIVERY_SERVICE_MODE_LABELS[effectiveMode]
                    : null,
                  loc.courierGuidance ? `Entregador: ${loc.courierGuidance}` : null,
                  hasIndividual
                    ? `Taxa individual (padrão ${formatBRL(zoneDefaultFee)})`
                    : 'Padrão do bairro',
                ].filter(Boolean);

                return (
                  <div
                    key={loc.id}
                    className={`px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 first:rounded-t-lg last:rounded-b-lg transition-colors ${
                      isSelected
                        ? 'bg-[#EEF3EB]/55'
                        : !loc.active
                          ? 'bg-red-50/30 opacity-75'
                          : 'bg-[#FFFFFF] hover:bg-[#FBF7F0]/75'
                    }`}
                  >
                    {/* Left: Single-line Checkbox + Status Dot + Street & Neighborhood */}
                    <div
                      className="flex items-center gap-2 min-w-0 flex-1"
                      title={tooltipParts.join(' · ')}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectLoc(loc.id)}
                        aria-label={`Selecionar ${loc.name}`}
                        className="w-3.5 h-3.5 accent-[#3E482A] shrink-0 cursor-pointer"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          !loc.active || effectiveMode === 'nao_atendida'
                            ? 'bg-red-500/80'
                            : effectiveMode === 'ponto_encontro' || loc.reviewPending
                              ? 'bg-[#C4922E]'
                              : 'bg-[#3E482A]/75'
                        }`}
                      />
                      <span className="font-semibold text-[13px] text-[#2D1C15] truncate">
                        {loc.name}
                      </span>
                      <span className="text-[11px] text-[#6B4D3E]/90 truncate hidden sm:inline">
                        · {loc.neighborhood}
                      </span>
                      {loc.ceps && loc.ceps.length > 0 && (
                        <span className="text-[11px] font-price tabular-nums text-[#6B4D3E]/85 shrink-0 hidden md:inline">
                          · {loc.ceps[0]}
                        </span>
                      )}
                      {effectiveMode === 'ponto_encontro' && (
                        <span className="text-[11px] font-medium text-[#8F6415] shrink-0 hidden lg:inline">
                          · Via principal
                        </span>
                      )}
                      {effectiveMode === 'nao_atendida' && (
                        <span className="text-[11px] font-medium text-red-700 shrink-0 hidden lg:inline">
                          · Não atendida
                        </span>
                      )}
                      {loc.classification && (
                        <span className="text-[11px] font-medium text-[#3E482A] truncate hidden xl:inline">
                          · {loc.classification}
                        </span>
                      )}
                    </div>

                    {/* Right: Single-line Clickable Fee (or Inline Input) + More Menu */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isEditingInline ? (
                        <div className="flex items-center bg-[#FFFFFF] border border-[#3E482A] rounded-[4px] overflow-hidden">
                          <span className="pl-1.5 pr-0.5 text-[10px] text-[#3E482A] font-semibold">
                            R$
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`Taxa individual de ${loc.name}`}
                            value={inlineLocFeeVal}
                            onChange={(e) => setInlineLocFeeVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveInlineLocFee(loc);
                              } else if (e.key === 'Escape') {
                                setInlineLocFeeId(null);
                              }
                            }}
                            className="w-12 px-1 h-[28px] bg-transparent text-xs text-[#2D1C15] font-price tabular-nums text-right focus:outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveInlineLocFee(loc)}
                            title="Confirmar taxa"
                            aria-label={`Confirmar taxa de ${loc.name}`}
                            className="w-[28px] h-[28px] bg-[#3E482A] text-[#FAF6EA] flex items-center justify-center"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setInlineLocFeeId(null)}
                            title="Cancelar"
                            aria-label="Cancelar edição de taxa"
                            className="w-[26px] h-[28px] bg-[#F8F2EA] border-l border-[#2D1C15]/12 text-[#6B4D3E] flex items-center justify-center"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setInlineLocFeeId(loc.id);
                            setInlineLocFeeVal(String(effFee));
                          }}
                          title={
                            hasIndividual
                              ? `Taxa individual (padrão ${formatBRL(zoneDefaultFee)}) — clique para alterar`
                              : 'Taxa padrão do bairro — clique para alterar'
                          }
                          className={`h-[28px] px-2 rounded-[4px] font-price text-xs font-bold tabular-nums inline-flex items-center gap-1.5 transition-colors ${
                            hasIndividual
                              ? 'bg-[#EEF3EB] text-[#3E482A] hover:bg-[#E1ECDC]'
                              : 'bg-[#FBF7F0] text-[#2D1C15] hover:bg-[#EFE7DC]'
                          }`}
                        >
                          <span>{formatBRL(effFee)}</span>
                          {hasIndividual && (
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full bg-[#3E482A]"
                            />
                          )}
                        </button>
                      )}

                      <div className="relative" data-row-menu-root="true">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenRowMenuKey((prev) => (prev === menuKey ? null : menuKey))
                          }
                          title={`Opções para ${loc.name}`}
                          aria-label={`Opções para ${loc.name}`}
                          aria-expanded={isMenuOpen}
                          className={`w-[28px] h-[28px] rounded-[4px] border flex items-center justify-center transition-colors ${
                            isMenuOpen
                              ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                              : 'bg-[#FFFFFF] border-[#2D1C15]/12 hover:bg-[#F6EFE6] text-[#5A4237]'
                          }`}
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>

                        {isMenuOpen && (
                          <div
                            className={`absolute right-0 z-30 w-44 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 shadow-[0_10px_28px_rgba(45,28,21,0.14)] py-1 text-xs ${
                              openUpward ? 'bottom-full mb-1' : 'top-full mt-1'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenRowMenuKey(null);
                                setInlineLocFeeId(loc.id);
                                setInlineLocFeeVal(String(effFee));
                              }}
                              className="w-full px-3 py-2 text-left text-[#2D1C15] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-[#3E482A]" />
                              <span>Alterar taxa</span>
                            </button>
                            {!loc.usesZoneDefaultFee && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRowMenuKey(null);
                                  void handleRevertLocToDefault(loc);
                                }}
                                className="w-full px-3 py-2 text-left text-[#2D1C15] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                              >
                                <RotateCcw className="w-3.5 h-3.5 text-[#3E482A]" />
                                <span>Usar padrão</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenRowMenuKey(null);
                                startEditLoc(loc);
                              }}
                              className="w-full px-3 py-2 text-left text-[#2D1C15] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                            >
                              <MapPin className="w-3.5 h-3.5 text-[#3E482A]" />
                              <span>Editar local</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenRowMenuKey(null);
                                void saveDeliveryLocation(
                                  { ...loc, active: !loc.active },
                                  parentZone,
                                  { actor: currentActor, previousLocation: loc }
                                );
                              }}
                              className="w-full px-3 py-2 text-left text-[#4F362B] hover:bg-[#FBF7F0] flex items-center gap-2 font-medium"
                            >
                              {loc.active ? (
                                <>
                                  <Pause className="w-3.5 h-3.5 text-[#6B4D3E]" />
                                  <span>Pausar local</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5 text-[#3E482A]" />
                                  <span>Ativar local</span>
                                </>
                              )}
                            </button>
                            <div className="my-1 border-t border-[#2D1C15]/8" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenRowMenuKey(null);
                                setConfirmDelete({ kind: 'location', loc });
                              }}
                              className="w-full px-3 py-2 text-left text-red-700 hover:bg-red-50 flex items-center gap-2 font-medium"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir local</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filteredLocations.length > visibleLocationsLimit && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleLocationsLimit((prev) => prev + 60)}
                className="adm-btn adm-btn-secondary"
              >
                Mostrar mais ({filteredLocations.length - visibleLocationsLimit} restantes)
              </button>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: EMPRESAS, SETORES & SUBSEÇÕES (aberto sob demanda na aba Empresas & Setores) */}
      {zonesSubView === 'empresas' && (
        <CompanySectorsPanel
          deliveryZones={sortedZones}
          deliveryLocations={deliveryLocations}
          currentActor={currentActor}
          onFeedback={setFeedbackMsg}
        />
      )}

      {/* SECTION 3B: ENTREGA COMPARTILHADA (EMPRESAS PARCEIRAS + SALAS SOB DEMANDA) */}
      {(zonesSubView === 'todos' || zonesSubView === 'compartilhada') &&
        storeSettings && (
          <AdminSharedDeliveryPanel
            storeSettings={storeSettings}
            deliveryZones={sortedZones}
            deliveryLocations={deliveryLocations}
            currentUserUid={currentUserUid || currentActor?.uid || 'admin'}
            onFeedback={setFeedbackMsg}
          />
        )}

      {/* SECTION 4: DESCONTOS & ISENÇÕES POR CLIENTE */}
      {(zonesSubView === 'todos' || zonesSubView === 'beneficios') && (
        <CustomerDeliveryBenefitsPanel
          overrides={deliveryFeeOverrides}
          currentActor={currentActor}
          onFeedback={setFeedbackMsg}
        />
      )}

      {/* Modal Editor: Adicionar / Editar Bairro */}
      {showZoneModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingZone ? `Editar Bairro ${editingZone.neighborhood}` : 'Adicionar Bairro'}
            className="fixed inset-0 z-[115] bg-[#2D1C15]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            onClick={() => {
              if (!savingZone) setShowZoneModal(false);
            }}
          >
            <form
              ref={zoneFormRef}
              onSubmit={handleSaveZone}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-xl p-4 sm:p-5 space-y-3 shadow-2xl text-[#2D1C15] font-brand-sans"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15]">
                  {editingZone ? `Editar Bairro: ${editingZone.neighborhood}` : 'Adicionar Bairro'}
                </h3>
                <button
                  type="button"
                  disabled={savingZone}
                  onClick={() => setShowZoneModal(false)}
                  aria-label="Fechar"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Nome do Bairro *
                </label>
                <input
                  ref={zoneNameInputRef}
                  type="text"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  placeholder="Ex: Benfica, Jacarezinho, Triagem..."
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Taxa Padrão (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={zoneFeeStr}
                    onChange={(e) => setZoneFeeStr(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] font-price"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Prazo (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={zoneEtaStr}
                    onChange={(e) => setZoneEtaStr(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] font-price"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Frete grátis acima de (R$) · opcional
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={zoneFreeMinStr}
                  onChange={(e) => setZoneFreeMinStr(e.target.value)}
                  placeholder="Ex: 60,00 (deixe vazio para desativar)"
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] font-price placeholder:font-sans placeholder:text-[#6B4D3E]/60"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Observação / Cobertura
                </label>
                <input
                  type="text"
                  value={zoneStreets}
                  onChange={(e) => setZoneStreets(e.target.value)}
                  placeholder="Opcional"
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
              </div>

              <div className="bg-[#F8F2EA]/80 border border-[#2D1C15]/10 rounded-lg p-3 space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Modo de Atendimento
                  </label>
                  <select
                    value={zoneServiceMode}
                    onChange={(e) =>
                      setZoneServiceMode(e.target.value as DeliveryServiceMode)
                    }
                    className="w-full px-2.5 py-2 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs text-[#2D1C15]"
                  >
                    <option value="normal">{DELIVERY_SERVICE_MODE_LABELS.normal}</option>
                    <option value="ponto_encontro">
                      {DELIVERY_SERVICE_MODE_LABELS.ponto_encontro}
                    </option>
                    <option value="nao_atendida">
                      {DELIVERY_SERVICE_MODE_LABELS.nao_atendida}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Orientação interna para o entregador (opcional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={240}
                    value={zoneCourierGuidance}
                    onChange={(e) => setZoneCourierGuidance(e.target.value)}
                    placeholder="Ex: Acessar pela Av. Dom Hélder Câmara; combinar entrega na via principal."
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/55 resize-none"
                  />
                  <p className="mt-1 text-[10px] text-[#6B4D3E]">
                    Visível somente para a equipe e entregador — nunca exibida ao cliente.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#2D1C15] cursor-pointer">
                <input
                  type="checkbox"
                  checked={zoneActive}
                  onChange={(e) => setZoneActive(e.target.checked)}
                  className="accent-[#3E482A] w-4 h-4"
                />
                <span>Bairro ativo para entregas</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2D1C15]/10">
                <button
                  type="button"
                  disabled={savingZone}
                  onClick={() => setShowZoneModal(false)}
                  className="adm-btn adm-btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingZone}
                  className="adm-btn adm-btn-primary"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingZone
                      ? 'Aplicando...'
                      : editingZone
                        ? 'Salvar & Propagar'
                        : 'Salvar Bairro'}
                  </span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Modal Editor: Adicionar / Editar Local */}
      {showLocModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingLoc ? 'Editar local de entrega' : 'Adicionar local de entrega'}
            className="fixed inset-0 z-[115] bg-[#2D1C15]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            onClick={() => {
              if (!savingLoc) setShowLocModal(false);
            }}
          >
            <form
              ref={locFormRef}
              onSubmit={handleSaveLocation}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-xl p-4 sm:p-5 space-y-3 shadow-2xl text-[#2D1C15] font-brand-sans"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1C15]">
                  {editingLoc ? 'Editar Local / Taxa' : 'Adicionar Local'}
                </h3>
                <button
                  type="button"
                  disabled={savingLoc}
                  onClick={() => setShowLocModal(false)}
                  aria-label="Fechar"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Bairro Vinculado *
                  </label>
                  <select
                    value={locZoneId}
                    onChange={(e) => setLocZoneId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15]"
                  >
                    {sortedZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.neighborhood} ({formatBRL(z.fee)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Tipo de Local *
                  </label>
                  <select
                    value={locType}
                    onChange={(e) => setLocType(e.target.value as DeliveryLocationType)}
                    className="w-full px-2.5 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15]"
                  >
                    {(Object.keys(LOCATION_TYPE_LABELS) as DeliveryLocationType[]).map(
                      (t) => (
                        <option key={t} value={t}>
                          {LOCATION_TYPE_LABELS[t]}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Nome da Rua ou Local *
                </label>
                <input
                  ref={locNameInputRef}
                  type="text"
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder="Ex: Rua Couto de Magalhães, Quadra 1, Beco da Paz..."
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Referência / Número específico
                </label>
                <input
                  type="text"
                  value={locRef}
                  onChange={(e) => setLocRef(e.target.value)}
                  placeholder="Ex: nº 891, próximo à praça..."
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Classificação (opcional)
                  </label>
                  <input
                    type="text"
                    value={locClassification}
                    onChange={(e) => setLocClassification(e.target.value)}
                    placeholder="Ex: Mandela, Fiocruz..."
                    className="w-full px-2.5 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Subclassificação (opcional)
                  </label>
                  <input
                    type="text"
                    value={locSubClassification}
                    onChange={(e) => setLocSubClassification(e.target.value)}
                    placeholder="Ex: Mandela 1, Embratel..."
                    className="w-full px-2.5 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                  Subseções / Subáreas (separe por vírgula)
                </label>
                <input
                  type="text"
                  value={locSubSectorsText}
                  onChange={(e) => setLocSubSectorsText(e.target.value)}
                  placeholder="Ex: Mandela 1, Mandela 2, Embratel"
                  className="w-full px-3 py-2 rounded-md bg-[#F8F2EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                />
              </div>

              <div className="bg-[#F8F2EA]/80 border border-[#2D1C15]/10 rounded-lg p-3 space-y-2">
                <p className="text-[11px] font-semibold text-[#2D1C15] uppercase tracking-wide">
                  Regra de Taxa (Padrão vs Individual)
                </p>
                <label className="flex items-center gap-2 text-xs text-[#2D1C15] cursor-pointer">
                  <input
                    type="radio"
                    name="fee-mode"
                    checked={locUsesDefault}
                    onChange={() => setLocUsesDefault(true)}
                    className="accent-[#3E482A]"
                  />
                  <span>
                    Taxa padrão de {selectedFormZone?.neighborhood || 'bairro'} (
                    <strong className="font-price">{formatBRL(selectedFormZone?.fee ?? 0)}</strong>)
                  </span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[#3E482A] font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="fee-mode"
                    checked={!locUsesDefault}
                    onChange={() => {
                      setLocUsesDefault(false);
                      if (!locIndividualFeeStr) {
                        setLocIndividualFeeStr(String(selectedFormZone?.fee ?? 0));
                      }
                    }}
                    className="accent-[#3E482A]"
                  />
                  <span>Taxa individual (prioridade sobre o bairro)</span>
                </label>

                {!locUsesDefault && (
                  <div>
                    <label className="block text-[10.5px] font-semibold text-[#6B4D3E] mb-1">
                      Valor da Taxa Individual (R$)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={locIndividualFeeStr}
                      onChange={(e) => setLocIndividualFeeStr(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-md bg-[#FFFFFF] border border-[#3E482A]/40 text-xs text-[#2D1C15] font-price"
                    />
                  </div>
                )}

                <div className="pt-1.5 border-t border-[#2D1C15]/10 flex items-center justify-between text-xs">
                  <span className="text-[#6B4D3E]">Taxa efetiva calculada:</span>
                  <strong className="text-[#2D1C15] font-price">
                    {formatBRL(previewEffectiveFee)}
                  </strong>
                </div>
              </div>

              <div className="bg-[#F8F2EA]/80 border border-[#2D1C15]/10 rounded-lg p-3 space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Modo de Atendimento do Local
                  </label>
                  <select
                    value={locServiceMode}
                    onChange={(e) =>
                      setLocServiceMode(e.target.value as 'herdar' | DeliveryServiceMode)
                    }
                    className="w-full px-2.5 py-2 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs text-[#2D1C15]"
                  >
                    <option value="herdar">
                      Herdar do bairro (
                      {DELIVERY_SERVICE_MODE_LABELS[selectedFormZone?.serviceMode || 'normal']})
                    </option>
                    <option value="normal">{DELIVERY_SERVICE_MODE_LABELS.normal}</option>
                    <option value="ponto_encontro">
                      {DELIVERY_SERVICE_MODE_LABELS.ponto_encontro}
                    </option>
                    <option value="nao_atendida">
                      {DELIVERY_SERVICE_MODE_LABELS.nao_atendida}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6B4D3E] mb-1">
                    Orientação interna para o entregador (opcional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={240}
                    value={locCourierGuidance}
                    onChange={(e) => setLocCourierGuidance(e.target.value)}
                    placeholder="Ex: Entrar pela portaria principal; combinar na esquina da via principal."
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs text-[#2D1C15] placeholder:text-[#6B4D3E]/55 resize-none"
                  />
                  <p className="mt-1 text-[10px] text-[#6B4D3E]">
                    Visível somente para a equipe e entregador — nunca exibida ao cliente.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#2D1C15] cursor-pointer">
                <input
                  type="checkbox"
                  checked={locActive}
                  onChange={(e) => setLocActive(e.target.checked)}
                  className="accent-[#3E482A] w-4 h-4"
                />
                <span>Local ativo para entregas</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2D1C15]/10">
                <button
                  type="button"
                  disabled={savingLoc}
                  onClick={() => setShowLocModal(false)}
                  className="adm-btn adm-btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingLoc}
                  className="adm-btn adm-btn-primary"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingLoc
                      ? 'Salvando...'
                      : editingLoc
                        ? 'Atualizar Local'
                        : 'Salvar Local'}
                  </span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Confirmation Modal: Aplicar Taxa Padrão aos Locais Selecionados */}
      {showBatchApplyConfirm &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#2D1C15]/70 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Aplicar taxa padrão aos locais selecionados"
            onClick={() => {
              if (!applyingBatchDefault) setShowBatchApplyConfirm(false);
            }}
          >
            <div
              className="w-full max-w-lg bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-2xl p-5 space-y-4 shadow-2xl text-[#2D1C15]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-brand-impact text-lg text-[#2D1C15] uppercase tracking-wide">
                  Aplicar Taxa Padrão aos Locais Selecionados
                </h4>
                <button
                  type="button"
                  disabled={applyingBatchDefault}
                  onClick={() => setShowBatchApplyConfirm(false)}
                  aria-label="Fechar confirmação de taxa padrão"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2 text-xs text-[#2D1C15]">
              <p className="font-bold text-[#2D1C15]">
                Resumo dos registros que serão alterados:
              </p>
              <ul className="space-y-1 text-[#6B4D3E] list-disc pl-4">
                <li>
                  <strong className="text-[#2D1C15] font-price">{batchSummary.total}</strong>{' '}
                  local(is) selecionado(s) no total.
                </li>
                <li>
                  <strong className="text-[#3E482A] font-price">
                    {batchSummary.revertedFromIndividual}
                  </strong>{' '}
                  com taxa individual terão a exceção removida e passarão a usar a taxa padrão do bairro.
                </li>
                <li>
                  <strong className="text-[#2D1C15] font-price">{batchSummary.keptDefault}</strong>{' '}
                  já usavam o padrão e terão sua taxa efetiva sincronizada com o valor atual do bairro.
                </li>
              </ul>

              <div className="pt-2 border-t border-[#2D1C15]/10 space-y-1 max-h-36 overflow-y-auto">
                <p className="text-[11px] font-bold text-[#2D1C15] uppercase">
                  Detalhamento por Bairro:
                </p>
                {batchSummary.byZone.map((item) => (
                  <div
                    key={item.neighborhood}
                    className="flex items-center justify-between text-[11px] text-[#2D1C15]"
                  >
                    <span>
                      {item.neighborhood} ({item.count} locais)
                    </span>
                    <strong className="text-[#3E482A] font-price">
                      → {formatBRL(item.targetFee)}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={applyingBatchDefault}
                onClick={() => setShowBatchApplyConfirm(false)}
                className="py-2.5 rounded-lg bg-[#F8F2EA] hover:bg-[#EFE4D3] border border-[#2D1C15]/15 text-[#2D1C15] font-bold text-xs uppercase"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={applyingBatchDefault}
                onClick={handleConfirmBatchApplyDefault}
                className="btn-quiet-primary py-2.5 font-brand-sans text-xs uppercase"
              >
                {applyingBatchDefault
                  ? 'Aplicando...'
                  : `Confirmar (${batchSummary.total})`}
              </button>
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* Spreadsheet Import Preview Modal (Conferência + Autorização para itens fora da lista) */}
      {importPreview &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#2D1C15]/70 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Conferência da importação de planilha"
            onClick={() => {
              if (!importingRows) setImportPreview(null);
            }}
          >
            <div
              className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-[#FFFFFF] border border-sky-300 rounded-2xl p-5 space-y-4 shadow-2xl text-[#2D1C15]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-sky-700" />
                  <h4 className="font-brand-impact text-lg text-[#2D1C15] uppercase tracking-wide">
                    Conferência da Importação de Planilha
                  </h4>
                </div>
                <button
                  type="button"
                  disabled={importingRows}
                  onClick={() => setImportPreview(null)}
                  aria-label="Fechar conferência da importação"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

            <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2 text-xs text-[#2D1C15]">
              <p>
                Arquivo: <strong className="text-sky-700">{importPreview.fileName}</strong>
              </p>
              <ul className="space-y-1 list-disc pl-4 text-[#6B4D3E]">
                <li>
                  Registros válidos lidos:{' '}
                  <strong className="text-[#2D1C15] font-price">{importPreview.rows.length}</strong>
                </li>
                <li>
                  Novos bairros:{' '}
                  <strong className="text-[#2D1C15] font-price">
                    {importPreview.estimatedNewZones}
                  </strong>
                </li>
                <li>
                  Novos locais a adicionar:{' '}
                  <strong className="text-[#3E482A] font-price">
                    {importPreview.estimatedNewLocs}
                  </strong>
                </li>
                <li>
                  Locais existentes a atualizar (sem duplicar):{' '}
                  <strong className="text-sky-700 font-price">
                    {importPreview.estimatedUpdates}
                  </strong>
                </li>
                <li>
                  Duplicidades internas na planilha:{' '}
                  <strong className={`font-price ${importPreview.inSheetDuplicates.length > 0 ? 'text-[#2D1C15]' : 'text-[#6B4D3E]/60'}`}>
                    {importPreview.inSheetDuplicates.length}
                  </strong>
                </li>
              </ul>

              {importPreview.inSheetDuplicates.length > 0 && (
                <div className="pt-2 border-t border-[#2D1C15]/10 text-[11px] text-[#6B4D3E] max-h-20 overflow-y-auto">
                  <p className="font-bold text-[#2D1C15]">Duplicidades encontradas na planilha:</p>
                  {importPreview.inSheetDuplicates.slice(0, 6).map((d, i) => (
                    <p key={i}>• {d}</p>
                  ))}
                </div>
              )}

              {(importPreview.unlistedNeighborhoods.length > 0 ||
                importPreview.unlistedLocations.length > 0) && (
                <div className="pt-2 border-t border-[#2D1C15]/15 bg-[#FAF6EA] rounded-lg p-2.5 space-y-2">
                  <p className="text-[11px] font-bold text-[#2D1C15] flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0 text-[#B45309]" />
                    <span>
                      Fora da Lista Oficial: {importPreview.unlistedNeighborhoods.length} bairro(s) e{' '}
                      {importPreview.unlistedLocations.length} logradouro(s) não constam na lista inicial.
                    </span>
                  </p>
                  <div className="text-[11px] text-[#6B4D3E] max-h-20 overflow-y-auto space-y-0.5">
                    {importPreview.unlistedLocations.slice(0, 6).map((u, i) => (
                      <p key={i}>
                        • {u.neighborhood} — {u.name}
                      </p>
                    ))}
                  </div>
                  <label className="flex items-start gap-2 text-[11px] text-[#2D1C15] cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={allowUnlistedImport}
                      onChange={(e) => setAllowUnlistedImport(e.target.checked)}
                      className="mt-0.5 accent-[#3E482A] w-4 h-4 shrink-0"
                    />
                    <span>
                      <strong>Autorização do Administrador:</strong> autorizo criar bairros e logradouros que não estão na lista inicial. (Se desmarcado, esses itens serão bloqueados).
                    </span>
                  </label>
                </div>
              )}

              {importPreview.warnings.length > 0 && (
                <div className="pt-2 border-t border-[#2D1C15]/10 text-[11px] text-[#6B4D3E] max-h-24 overflow-y-auto">
                  {importPreview.warnings.slice(0, 6).map((w, i) => (
                    <p key={i}>• {w}</p>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={importingRows}
                onClick={() => setImportPreview(null)}
                className="py-2.5 rounded-lg bg-[#F8F2EA] hover:bg-[#EFE4D3] border border-[#2D1C15]/15 text-[#2D1C15] font-bold text-xs uppercase"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={importingRows}
                onClick={handleConfirmImport}
                className="py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs uppercase"
              >
                {importingRows ? 'Importando...' : 'Confirmar Importação'}
              </button>
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* Relatório de Conferência (Seção 9) Modal */}
      {showConferenceReport &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#2D1C15]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label="Relatório de conferência de bairros e logradouros"
            onClick={() => setShowConferenceReport(false)}
          >
            <div
              className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-2xl shadow-2xl overflow-hidden text-[#2D1C15]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-[#2D1C15]/12 flex flex-wrap items-center justify-between gap-2 bg-[#F8F2EA]">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-[#3E482A]" />
                  <div>
                    <h4 className="font-brand-impact text-lg text-[#2D1C15] uppercase tracking-wide leading-tight">
                      Relatório de Conferência de Bairros & Logradouros
                    </h4>
                    <p className="text-[11px] text-[#6B4D3E]">
                      Gerado em {new Date(conferenceReport.generatedAtIso).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void exportConferenceReportToExcel(conferenceReport).catch(() => {
                        setFeedbackMsg({
                          type: 'err',
                          text: 'Não foi possível exportar o relatório Excel agora. Tente novamente.',
                        });
                      });
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#3E482A] hover:bg-[#313A20] text-[#FAF6EA] font-bold text-[11px] uppercase flex items-center gap-1"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Exportar Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConferenceReport(false)}
                    aria-label="Fechar relatório de conferência"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

            <div className="p-4 overflow-y-auto space-y-4 text-xs">
              {/* Totals KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-2.5">
                  <p className="text-[10px] text-[#6B4D3E] uppercase font-bold">
                    Bairros Cadastrados
                  </p>
                  <p className="font-brand-impact font-price text-2xl text-[#2D1C15]">
                    {conferenceReport.totals.totalNeighborhoods}
                  </p>
                </div>
                <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-2.5">
                  <p className="text-[10px] text-[#6B4D3E] uppercase font-bold">
                    Registros Válidos (Únicos)
                  </p>
                  <p className="font-brand-impact font-price text-2xl text-[#3E482A]">
                    {conferenceReport.totals.totalValidUniqueLocations}
                  </p>
                  <p className="text-[10px] text-[#6B4D3E]">
                    {conferenceReport.totals.totalInitialZeroFeeLocations} em R$ 0,00 inicial
                  </p>
                </div>
                <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-2.5">
                  <p className="text-[10px] text-[#6B4D3E] uppercase font-bold">
                    Duplicidades Encontradas
                  </p>
                  <p className="font-brand-impact font-price text-2xl text-sky-700">
                    {conferenceReport.totals.totalDuplicatesFound}
                  </p>
                </div>
                <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-2.5">
                  <p className="text-[10px] text-[#6B4D3E] uppercase font-bold">
                    Precisam Confirmação
                  </p>
                  <p className="font-brand-impact font-price text-2xl text-[#B45309]">
                    {conferenceReport.totals.totalNeedingConfirmation}
                  </p>
                </div>
              </div>

              {/* 1. Bairros Cadastrados + Locais por Bairro */}
              <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2">
                <h5 className="font-bold text-[#2D1C15] uppercase text-[11px]">
                  1. Bairros Cadastrados & Locais por Bairro
                </h5>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-[#2D1C15]/12 text-[#6B4D3E] uppercase">
                        <th className="py-1.5 pr-2">Bairro</th>
                        <th className="py-1.5 px-2">Locais</th>
                        <th className="py-1.5 px-2">Ativos</th>
                        <th className="py-1.5 px-2">Revisão</th>
                        <th className="py-1.5 px-2">Taxa Padrão</th>
                        <th className="py-1.5 pl-2">Origem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {conferenceReport.registeredNeighborhoods.map((z) => (
                        <tr key={z.id} className="border-b border-[#2D1C15]/8 text-[#2D1C15]">
                          <td className="py-1.5 pr-2 font-bold text-[#2D1C15]">{z.neighborhood}</td>
                          <td className="py-1.5 px-2 font-price">{z.locationsCount}</td>
                          <td className="py-1.5 px-2 text-[#3E482A] font-semibold font-price">{z.activeCount}</td>
                          <td className="py-1.5 px-2 text-[#B45309] font-semibold font-price">{z.reviewPendingCount}</td>
                          <td className="py-1.5 px-2 font-price">{formatBRL(z.defaultFee)}</td>
                          <td className="py-1.5 pl-2">
                            {z.inOfficialList ? (
                              <span className="text-[#3E482A] font-semibold">Lista Oficial</span>
                            ) : (
                              <span className="text-[#6B4D3E] font-semibold">Autorizado Admin</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. Duplicidades encontradas */}
              <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2">
                <h5 className="font-bold text-sky-800 uppercase text-[11px]">
                  2. Duplicidades Encontradas / Consolidadas ({conferenceReport.duplicatesFound.length})
                </h5>
                {conferenceReport.duplicatesFound.length === 0 ? (
                  <p className="text-[#6B4D3E]">Nenhuma duplicidade detectada.</p>
                ) : (
                  <div className="space-y-1.5">
                    {conferenceReport.duplicatesFound.map((d, idx) => (
                      <div
                        key={idx}
                        className="bg-[#FFFFFF] border border-sky-300 rounded-lg p-2 text-[11px]"
                      >
                        <p className="font-bold text-[#2D1C15]">
                          {d.neighborhood}: {d.names.join(' / ')}
                        </p>
                        <p className="text-[#6B4D3E]">{d.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Registros que precisam de confirmação */}
              <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 space-y-2">
                <h5 className="font-bold text-[#2D1C15] uppercase text-[11px]">
                  3. Registros que Precisam de Confirmação ({conferenceReport.recordsNeedingConfirmation.length})
                </h5>
                {conferenceReport.recordsNeedingConfirmation.length === 0 ? (
                  <p className="text-[#3E482A] font-semibold">
                    Todos os registros estão confirmados!
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {conferenceReport.recordsNeedingConfirmation.map((loc) => (
                      <div
                        key={loc.id}
                        className="bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-lg p-2 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div>
                          <p className="font-bold text-[#2D1C15]">
                            {loc.neighborhood} • {loc.name}
                          </p>
                          {loc.reviewNote && (
                            <p className="text-[#6B4D3E]">{loc.reviewNote}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleConfirmReview(loc)}
                          className="px-2.5 py-1 rounded bg-[#3E482A] hover:bg-[#313A20] text-[#FAF6EA] font-bold uppercase text-[10px] shrink-0"
                        >
                          Confirmar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {conferenceReport.totals.totalUnlistedRecords > 0 && (
                <div className="bg-[#FAF6EA] border border-[#2D1C15]/15 rounded-xl p-3 space-y-1 text-[11px]">
                  <p className="font-bold text-[#2D1C15]">
                    Registros fora da lista inicial oficial ({conferenceReport.totals.totalUnlistedRecords}):
                  </p>
                  <p className="text-[#6B4D3E]">
                    Bairros: {conferenceReport.unlistedNeighborhoods.map((z) => z.neighborhood).join(', ') || 'Nenhum'} | Locais:{' '}
                    {conferenceReport.unlistedLocations.map((l) => `${l.name} (${l.neighborhood})`).join(', ') || 'Nenhum'}
                  </p>
                </div>
              )}
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* Histórico de Alterações de Taxas (Quem alterou e quando) */}
      {showAuditLogsModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#2D1C15]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label="Histórico de alterações de taxas"
            onClick={() => setShowAuditLogsModal(false)}
          >
            <div
              className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#FFFFFF] border border-violet-300 rounded-2xl shadow-2xl overflow-hidden text-[#2D1C15]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-[#2D1C15]/12 flex flex-wrap items-center justify-between gap-2 bg-[#F8F2EA]">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-violet-700" />
                  <div>
                    <h4 className="font-brand-impact text-lg text-[#2D1C15] uppercase tracking-wide leading-tight">
                      Histórico de Alterações de Taxas ({filteredAuditLogs.length})
                    </h4>
                    <p className="text-[11px] text-[#6B4D3E] flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#3E482A]" />
                      <span>
                        Registro imutável de quem alterou cada taxa e quando • Pedidos antigos permanecem inalterados.
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={filteredAuditLogs.length === 0}
                    onClick={() => exportFeeAuditLogsToCSV(filteredAuditLogs)}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#EFE4D3] disabled:opacity-40 text-[#2D1C15] font-bold text-[11px] uppercase flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exportar CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAuditLogsModal(false)}
                    aria-label="Fechar histórico de taxas"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

            <div className="p-3 border-b border-[#2D1C15]/12 bg-[#FAF6EA]">
              <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-lg px-3 py-2 text-xs">
                <Search className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filtrar histórico por bairro, rua, responsável ou e-mail..."
                  className="w-full bg-transparent text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-2 text-xs">
              {filteredAuditLogs.length === 0 ? (
                <div className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-6 text-center text-[#6B4D3E]">
                  Nenhuma alteração de taxa registrada ainda. Todas as criações, edições e aplicações em lote ficarão registradas aqui automaticamente.
                </div>
              ) : (
                filteredAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-[#F8F2EA] border border-[#2D1C15]/12 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-violet-50 border border-violet-300 text-violet-800 text-[10px] font-bold uppercase">
                          {ACTION_LABELS[log.action] || log.action}
                        </span>
                        <span className="font-bold text-[#2D1C15]">
                          {log.neighborhood} • {log.targetName}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6B4D3E]">
                        {log.note ||
                          `Taxa alterada de ${
                            log.previousFee !== null && log.previousFee !== undefined
                              ? formatBRL(log.previousFee)
                              : '—'
                          } para ${formatBRL(log.newFee)}`}
                      </p>
                      <p className="text-[10px] text-[#6B4D3E]">
                        Responsável: <strong className="text-[#2D1C15]">{log.changedByName}</strong> (
                        {log.changedByEmail}) • Em{' '}
                        <strong className="text-[#2D1C15]">
                          {new Date(log.changedAtMs).toLocaleString('pt-BR')}
                        </strong>
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <p className="text-[10px] text-[#6B4D3E]">
                        Antes:{' '}
                        <span className="line-through font-price">
                          {log.previousFee !== null && log.previousFee !== undefined
                            ? formatBRL(log.previousFee)
                            : '—'}
                        </span>
                      </p>
                      <p className="font-bold font-price text-sm text-[#3E482A]">
                        {formatBRL(log.newFee)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* Admin Authorization Gate Modal for Manual Creation Outside Official List */}
      {pendingUnlistedAuth &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] bg-[#2D1C15]/70 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Autorização do administrador"
            onClick={() => setPendingUnlistedAuth(null)}
          >
            <div
              className="w-full max-w-md bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-2xl p-5 space-y-4 shadow-2xl text-[#2D1C15]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-brand-impact text-lg text-[#2D1C15] uppercase tracking-wide">
                    Autorização do Administrador
                  </h4>
                  <p className="text-xs text-[#2D1C15]">
                    {pendingUnlistedAuth.kind === 'zone' ? (
                      <>
                        O bairro{' '}
                        <strong className="text-[#3E482A]">
                          {pendingUnlistedAuth.nextZone.neighborhood}
                        </strong>{' '}
                        não consta na lista oficial inicial.
                      </>
                    ) : (
                      <>
                        O logradouro{' '}
                        <strong className="text-[#3E482A]">
                          {pendingUnlistedAuth.record.name}
                        </strong>{' '}
                        ({pendingUnlistedAuth.parentZone.neighborhood}) não consta na lista oficial inicial.
                      </>
                    )}
                  </p>
                  <p className="text-[11px] text-[#6B4D3E]">
                    Deseja autorizar expressamente como Administrador a criação deste novo registro no banco de dados?
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingUnlistedAuth(null)}
                  className="min-h-[44px] py-2.5 rounded-lg bg-[#F8F2EA] hover:bg-[#EFE4D3] border border-[#2D1C15]/15 text-[#2D1C15] font-bold text-xs uppercase"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAuthorizeUnlistedCreation}
                  className="btn-quiet-primary min-h-[44px] py-2.5 font-brand-sans text-xs uppercase"
                >
                  Autorizar Criação
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Safe In-App Delete Confirmation Dialog */}
      {confirmDelete &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#2D1C15]/70 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar exclusão"
            onClick={() => {
              if (!deletingTarget) setConfirmDelete(null);
            }}
          >
            <div
              className="w-full max-w-md bg-[#FFFFFF] border border-red-300 rounded-2xl p-5 space-y-4 shadow-2xl text-[#2D1C15]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 border border-red-300 text-red-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-brand-impact text-lg text-red-700 uppercase tracking-wide">
                    {confirmDelete.kind === 'zone'
                      ? 'Confirmar Exclusão de Bairro'
                      : 'Confirmar Exclusão de Local'}
                  </h4>
                  <p className="text-xs text-[#6B4D3E]">
                    {confirmDelete.kind === 'zone' ? (
                      <>
                        Deseja excluir o bairro{' '}
                        <strong className="text-[#2D1C15]">
                          {confirmDelete.zone.neighborhood}
                        </strong>{' '}
                        e seus{' '}
                        <strong className="text-[#2D1C15]">
                          {confirmDelete.locCount} local(is) vinculado(s)
                        </strong>
                        ?
                      </>
                    ) : (
                      <>
                        Deseja excluir{' '}
                        <strong className="text-[#2D1C15]">{confirmDelete.loc.name}</strong> (
                        {confirmDelete.loc.neighborhood})?
                      </>
                    )}
                  </p>
                  <p className="text-[11px] text-[#3E482A] font-semibold flex items-center gap-1 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Pedidos antigos preservam seus dados originais e não serão comprometidos.
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={deletingTarget}
                  onClick={() => setConfirmDelete(null)}
                  className="min-h-[44px] py-2.5 rounded-lg bg-[#F8F2EA] hover:bg-[#EFE4D3] border border-[#2D1C15]/15 text-[#2D1C15] font-bold text-xs uppercase"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={deletingTarget}
                  onClick={handleConfirmDelete}
                  className="min-h-[44px] py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase"
                >
                  {deletingTarget ? 'Excluindo...' : 'Confirmar Exclusão'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
