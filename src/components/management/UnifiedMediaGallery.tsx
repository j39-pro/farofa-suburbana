import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crop,
  Download,
  ExternalLink,
  FileDown,
  Grid2x2,
  Images,
  LayoutGrid,
  Megaphone,
  Pencil,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { MenuItemRecord, PratoDiaSchedule } from '../../types/order';
import { buildSeedMenuItems, formatBRL } from '../../data/catalog';
import {
  isBeverageCutout,
  resolveBeverageImage,
  resolveGenericBeverageName,
} from '../../data/beverageImages';
import { PRESENTATION_COVERS } from '../../data/presentationCovers';
import {
  BRAND_VISUAL_ASSETS,
  EDITORIAL_DISH_ASSETS,
  MARKETING_ASSETS,
} from '../../data/brandGalleryAssets';
import { REAL_KITCHEN_DISH_PHOTOS } from '../../data/realKitchenGallery';
import { J9_DEV_COLORWAYS, UNIFORM_COLORWAYS } from './UniformsCollectionPanel';
import { BRAND_JUICE_CUPS } from './JuiceCupsCollectionPanel';
import {
  DEFAULT_FRIDAY_FEIJOADA_SCHEDULE,
  deleteMenuItem,
  saveMenuItem,
  savePratoDiaSchedule,
} from '../../services/firestoreService';
import { lockBodyScroll } from '../../utils/bodyScrollLock';
import {
  PortableListExportModal,
  PortableListExportPayload,
} from './PortableListExportModal';

const GuidedDishCameraModal = lazy(() =>
  import('./GuidedDishCameraModal').then((m) => ({
    default: m.GuidedDishCameraModal,
  }))
);

export type GalleryCategoryId =
  | 'todas'
  | 'pratos'
  | 'porcoes'
  | 'bebidas'
  | 'divulgacao'
  | 'camisas'
  | 'copos'
  | 'marca';

interface GalleryAssetItem {
  id: string;
  category: Exclude<GalleryCategoryId, 'todas'>;
  subGroup: string;
  subLabel: string;
  title: string;
  description: string;
  metaRight?: string;
  promoBadge?: string;
  imageSrc: string;
  fileName: string;
  fit: 'cover' | 'contain';
  searchTags: string;
  menuItemRef?: MenuItemRecord;
  scheduleRef?: PratoDiaSchedule;
}

export interface UnifiedMediaGalleryProps {
  menuItems?: MenuItemRecord[];
  pratoDiaSchedules?: PratoDiaSchedule[];
  initialCategory?: GalleryCategoryId;
  onOpenMarketingKit?: () => void;
  onOpenPhotoStudio?: () => void;
  onEnterStorefrontEdit?: () => void;
  onOpenManagement?: () => void;
}

const HIDDEN_ASSETS_STORAGE_KEY = 'farofa_gallery_hidden_ids_v1';
const OVERRIDE_IMAGES_STORAGE_KEY = 'farofa_gallery_image_overrides_v1';

const CATEGORY_META: {
  id: GalleryCategoryId;
  label: string;
}[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'pratos', label: 'Pratos' },
  { id: 'porcoes', label: 'Porções' },
  { id: 'bebidas', label: 'Bebidas' },
  { id: 'divulgacao', label: 'Divulgação' },
  { id: 'camisas', label: 'Camisas' },
  { id: 'copos', label: 'Copos' },
  { id: 'marca', label: 'Marca & Capas' },
];

const BEVERAGE_GROUP_LABELS: Record<string, string> = {
  'latas-350ml': 'Latas 350 ml',
  'garrafas-2l': 'Garrafas 2 L',
  'sucos-500ml': 'Sucos 500 ml',
  'outras-bebidas': 'Outras Bebidas',
};

const PORTION_GROUP_LABELS: Record<string, string> = {
  proteinas: 'Proteínas Avulsas',
  fritas: 'Fritas & Saladas',
  adicionais: 'Adicionais',
};

const DISH_GROUP_LABELS: Record<string, string> = {
  'prato-do-dia': 'Prato do Dia',
  bovino: 'Bovinos',
  frango: 'Frango',
  peixe: 'Peixe',
  outro: 'Outros Pratos',
};

function normalizeSearch(value: string): string {
  return value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function readHiddenIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HIDDEN_ASSETS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readImageOverrides(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(OVERRIDE_IMAGES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function triggerAssetDownload(src: string, fileName: string) {
  const cleanSrc = src.trim();
  if (!cleanSrc) return;
  const a = document.createElement('a');
  a.href = cleanSrc;
  a.download = fileName;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

const GalleryImageThumb: React.FC<{
  src: string;
  alt: string;
  fit: 'cover' | 'contain';
  compact?: boolean;
}> = ({ src, alt, fit, compact = false }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-[#F5EFE5] text-[#6B4D3E] p-3 text-center">
        <Images className="w-5 h-5 opacity-60" />
        <span className="text-[11px] font-semibold line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full transition-transform duration-200 group-hover:scale-[1.02] ${
        fit === 'contain'
          ? compact
            ? 'object-contain p-2'
            : 'object-contain p-3'
          : 'object-cover'
      }`}
    />
  );
};

export const UnifiedMediaGallery: React.FC<UnifiedMediaGalleryProps> = ({
  menuItems,
  pratoDiaSchedules,
  initialCategory = 'todas',
  onOpenMarketingKit,
  onOpenPhotoStudio,
  onEnterStorefrontEdit,
  onOpenManagement,
}) => {
  const [activeCategory, setActiveCategory] =
    useState<GalleryCategoryId>(initialCategory);
  const [subFilter, setSubFilter] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [density, setDensity] = useState<'padrao' | 'compacto'>('padrao');
  const [toolsOpen, setToolsOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeLightboxId, setActiveLightboxId] = useState<string | null>(null);
  const [hiddenAssetIds, setHiddenAssetIds] = useState<string[]>(() => readHiddenIds());
  const [imageOverrides, setImageOverrides] = useState<Record<string, string>>(() =>
    readImageOverrides()
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingAsset, setEditingAsset] = useState<GalleryAssetItem | null>(null);
  const [galleryNotice, setGalleryNotice] = useState<string | null>(null);
  const [photoSelectMode, setPhotoSelectMode] = useState(false);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [exportPayload, setExportPayload] = useState<PortableListExportPayload | null>(null);
  const toolsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSubFilter('todos');
    setConfirmDeleteId(null);
  }, [activeCategory]);

  useEffect(() => {
    if (!toolsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [toolsOpen]);

  const hiddenSet = useMemo(() => new Set(hiddenAssetIds), [hiddenAssetIds]);

  const persistHiddenIds = (nextIds: string[]) => {
    setHiddenAssetIds(nextIds);
    try {
      window.localStorage.setItem(HIDDEN_ASSETS_STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      // ignore storage quota errors
    }
  };

  const persistImageOverride = (assetId: string, dataUrl: string) => {
    setImageOverrides((prev) => {
      const next = { ...prev, [assetId]: dataUrl };
      try {
        window.localStorage.setItem(OVERRIDE_IMAGES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  // Build complete unified media archive (zero extra Firestore reads)
  const allAssets = useMemo<GalleryAssetItem[]>(() => {
    const list: GalleryAssetItem[] = [];
    const seenUrls = new Set<string>();

    const seed = buildSeedMenuItems();
    const live = Array.isArray(menuItems) && menuItems.length > 0 ? menuItems : [];
    const mergedMap = new Map<string, MenuItemRecord>();
    for (const item of seed) mergedMap.set(item.id, item);
    for (const item of live) mergedMap.set(item.id, item);
    const mergedItems = Array.from(mergedMap.values()).sort(
      (a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)
    );

    const fridayFeijoada =
      (pratoDiaSchedules || []).find(
        (s) =>
          s.id === DEFAULT_FRIDAY_FEIJOADA_SCHEDULE.id ||
          (s.title.toLowerCase().includes('feijoada') && s.daysOfWeek.includes(5))
      ) || DEFAULT_FRIDAY_FEIJOADA_SCHEDULE;

    const pushItem = (item: GalleryAssetItem, dedupeByUrl = false) => {
      if (hiddenSet.has(item.id)) return;
      const overriddenSrc = imageOverrides[item.id] || item.imageSrc;
      const urlKey = overriddenSrc.trim();
      if (!urlKey) return;
      if (dedupeByUrl && seenUrls.has(urlKey)) return;
      seenUrls.add(urlKey);
      list.push({ ...item, imageSrc: overriddenSrc });
    };

    // 1. Pratos (Fotos Reais da Cozinha H-03 + Cardápio + Feijoada + Agenda + Editorial)
    for (const realPhoto of REAL_KITCHEN_DISH_PHOTOS) {
      pushItem({
        id: realPhoto.id,
        category: 'pratos',
        subGroup: 'reais',
        subLabel: `${realPhoto.subLabel} · ${realPhoto.dishGroup}`,
        title: realPhoto.title,
        description: realPhoto.description,
        metaRight: 'Foto Real',
        imageSrc: realPhoto.imageSrc,
        fileName: realPhoto.fileName,
        fit: 'cover',
        searchTags: realPhoto.searchTags,
      });
    }

    pushItem({
      id: `prato-feijoada-sexta`,
      category: 'pratos',
      subGroup: 'cardapio',
      subLabel: 'Prato do Dia · Sextas',
      title: fridayFeijoada.title,
      description: fridayFeijoada.description,
      metaRight: formatBRL(fridayFeijoada.price),
      promoBadge: fridayFeijoada.promoBadge,
      imageSrc: fridayFeijoada.image,
      fileName: 'farofa-prato-dia-feijoada-sexta.webp',
      fit: 'cover',
      searchTags: 'feijoada sexta prato do dia torresmo couve farofa laranja',
      scheduleRef: fridayFeijoada,
    });

    for (const sc of pratoDiaSchedules || []) {
      if (!sc.image || sc.image.includes('silhueta')) continue;
      if (sc.id === fridayFeijoada.id) continue;
      pushItem(
        {
          id: `prato-schedule-${sc.id}`,
          category: 'pratos',
          subGroup: 'cardapio',
          subLabel: 'Prato do Dia · Agenda',
          title: sc.title,
          description: sc.description || 'Prato programado na agenda semanal.',
          metaRight: formatBRL(sc.price),
          promoBadge: sc.promoBadge,
          imageSrc: sc.image,
          fileName: `farofa-prato-dia-${sc.id}.webp`,
          fit: 'cover',
          searchTags: `prato do dia agenda ${sc.title} ${sc.description || ''}`,
          scheduleRef: sc,
        },
        true
      );
    }

    for (const item of mergedItems) {
      if (item.category === 'prato') {
        const sub =
          DISH_GROUP_LABELS[(item.subCategory || '').toLowerCase()] || 'Prato';
        pushItem(
          {
            id: `menu-prato-${item.id}`,
            category: 'pratos',
            subGroup: 'cardapio',
            subLabel: sub,
            title: item.name,
            description: item.description || 'Prato principal do cardápio oficial.',
            metaRight: formatBRL(item.price),
            promoBadge: item.promoBadge,
            imageSrc: item.image,
            fileName: `farofa-${item.id}.webp`,
            fit: 'cover',
            searchTags: `prato almoco marmita ${sub} ${item.name} ${item.description || ''}`,
            menuItemRef: item,
          },
          true
        );
      }
    }

    for (const ed of EDITORIAL_DISH_ASSETS) {
      if (ed.id === 'editorial-cartao-whatsapp') continue;
      pushItem({
        id: ed.id,
        category: 'pratos',
        subGroup: 'editorial',
        subLabel: ed.subLabel,
        title: ed.title,
        description: ed.description,
        metaRight: ed.formatLabel,
        imageSrc: ed.imageSrc,
        fileName: ed.fileName,
        fit: ed.fit,
        searchTags: `editorial h03 prato foto limpa ${ed.title} ${ed.description}`,
      });
    }

    // 2. Porções
    for (const item of mergedItems) {
      if (item.category !== 'porcao') continue;
      const sub =
        PORTION_GROUP_LABELS[(item.subCategory || '').toLowerCase()] || 'Porção';
      pushItem({
        id: `menu-porcao-${item.id}`,
        category: 'porcoes',
        subGroup: (item.subCategory || 'adicionais').toLowerCase(),
        subLabel: sub,
        title: item.name,
        description: item.description || 'Porção ou adicional do cardápio.',
        metaRight: formatBRL(item.price),
        promoBadge: item.promoBadge,
        imageSrc: item.image,
        fileName: `farofa-${item.id}.webp`,
        fit: 'cover',
        searchTags: `porcao adicional acompanhamento ${sub} ${item.name} ${item.description || ''}`,
        menuItemRef: item,
      });
    }

    // 3. Bebidas
    for (const item of mergedItems) {
      if (item.category !== 'bebida') continue;
      const displayName =
        resolveGenericBeverageName(item.id, item.name) || item.name;
      const imageSrc = resolveBeverageImage(
        item.id,
        item.subCategory,
        item.image,
        item.name
      );
      const cutout = isBeverageCutout(item.id, item.subCategory, item.name);
      const groupKey = (item.subCategory || 'outras-bebidas').toLowerCase();
      const sub = BEVERAGE_GROUP_LABELS[groupKey] || 'Bebidas';
      pushItem({
        id: `menu-bebida-${item.id}`,
        category: 'bebidas',
        subGroup: groupKey,
        subLabel: sub,
        title: displayName,
        description: item.description || `${sub} · Cardápio oficial de bebidas.`,
        metaRight: formatBRL(item.price),
        promoBadge: item.promoBadge,
        imageSrc,
        fileName: `farofa-${item.id}.webp`,
        fit: cutout ? 'contain' : 'cover',
        searchTags: `bebida refrigerante suco lata garrafa ${sub} ${displayName} ${item.name}`,
        menuItemRef: item,
      });
    }

    // 4. Divulgação
    for (const ad of MARKETING_ASSETS) {
      pushItem({
        id: `ad-${ad.id}`,
        category: 'divulgacao',
        subGroup: ad.category,
        subLabel: ad.category === 'digital' ? 'Digital' : 'Impresso',
        title: ad.title,
        description: `${ad.description} ${ad.dimensionsHint}.`,
        metaRight: ad.aspectLabel,
        imageSrc: ad.imageSrc,
        fileName: ad.fileName,
        fit: 'contain',
        searchTags: `divulgacao arte marketing ${ad.category} ${ad.aspectLabel} ${ad.paletteLabel || ''} ${ad.title} ${ad.description}`,
      });
    }
    const whatsappBase = EDITORIAL_DISH_ASSETS.find(
      (a) => a.id === 'editorial-cartao-whatsapp'
    );
    if (whatsappBase) {
      pushItem({
        id: whatsappBase.id,
        category: 'divulgacao',
        subGroup: 'digital',
        subLabel: 'Digital · WhatsApp',
        title: whatsappBase.title,
        description: whatsappBase.description,
        metaRight: whatsappBase.formatLabel,
        imageSrc: whatsappBase.imageSrc,
        fileName: whatsappBase.fileName,
        fit: 'cover',
        searchTags: 'divulgacao cartao whatsapp marmita',
      });
    }

    // 5. Camisas & Uniformes
    for (const u of UNIFORM_COLORWAYS) {
      pushItem({
        id: `camisa-farofa-${u.id}-frente`,
        category: 'camisas',
        subGroup: 'farofa',
        subLabel: 'Farofa · Frente',
        title: `Polo ${u.name} (Frente)`,
        description: `${u.roleLabel}. ${u.fabricNote}.`,
        metaRight: 'Frente',
        imageSrc: u.frontImage,
        fileName: u.frontFileName,
        fit: 'contain',
        searchTags: `camisa camisa polo uniforme farofa frente ${u.name} ${u.roleLabel}`,
      });
      pushItem({
        id: `camisa-farofa-${u.id}-costas`,
        category: 'camisas',
        subGroup: 'farofa',
        subLabel: 'Farofa · Costas',
        title: `Polo ${u.name} (Costas)`,
        description: `${u.roleLabel}. ${u.fabricNote}.`,
        metaRight: 'Costas',
        imageSrc: u.backImage,
        fileName: u.backFileName,
        fit: 'contain',
        searchTags: `camisa camisa polo uniforme farofa costas ${u.name} ${u.roleLabel}`,
      });
    }
    for (const u of J9_DEV_COLORWAYS) {
      pushItem({
        id: `camisa-j9-${u.id}-frente`,
        category: 'camisas',
        subGroup: 'j9',
        subLabel: 'J9 tek · Frente',
        title: `Polo J9 tek ${u.name} (Frente)`,
        description: `${u.roleLabel}. ${u.fabricNote}.`,
        metaRight: 'Frente',
        imageSrc: u.frontImage,
        fileName: u.frontFileName,
        fit: 'contain',
        searchTags: `camisa polo uniforme j9 tek dev frente ${u.name} ${u.roleLabel}`,
      });
      pushItem({
        id: `camisa-j9-${u.id}-costas`,
        category: 'camisas',
        subGroup: 'j9',
        subLabel: 'J9 tek · Costas',
        title: `Polo J9 tek ${u.name} (Costas)`,
        description: `${u.roleLabel}. ${u.fabricNote}.`,
        metaRight: 'Costas',
        imageSrc: u.backImage,
        fileName: u.backFileName,
        fit: 'contain',
        searchTags: `camisa polo uniforme j9 tek dev costas ${u.name} ${u.roleLabel}`,
      });
    }

    // 6. Copos & Embalagens
    for (const cup of BRAND_JUICE_CUPS) {
      pushItem({
        id: `copo-${cup.id}`,
        category: 'copos',
        subGroup: cup.line,
        subLabel: cup.line === 'ondas' ? 'Linha Ondas' : 'Linha Botânica',
        title: cup.name,
        description: `${cup.specNote} Ideal para: ${cup.idealFor}`,
        metaRight: cup.roleLabel.split('·')[1]?.trim() || '500 ml',
        imageSrc: cup.imageSrc,
        fileName: cup.fileName,
        fit: cup.isWideShowcase ? 'cover' : 'contain',
        searchTags: `copo suco embalagem sacola ${cup.line} ${cup.name} ${cup.roleLabel}`,
      });
    }

    // 7. Marca & Capas (sem figuras do guia ADM nem etiqueta J9)
    for (const cover of PRESENTATION_COVERS) {
      pushItem({
        id: `capa-${cover.id}`,
        category: 'marca',
        subGroup: 'capas',
        subLabel: 'Capa de Apresentação',
        title: cover.title,
        description: cover.description,
        metaRight: cover.shortLabel,
        imageSrc: cover.src,
        fileName: `farofa-capa-${cover.id}.jpg`,
        fit: 'cover',
        searchTags: `capa apresentacao marca vitrine ${cover.title} ${cover.shortLabel}`,
      });
    }
    for (const asset of BRAND_VISUAL_ASSETS) {
      pushItem({
        id: asset.id,
        category: 'marca',
        subGroup: 'identidade',
        subLabel: asset.subLabel,
        title: asset.title,
        description: asset.description,
        metaRight: asset.formatLabel,
        imageSrc: asset.imageSrc,
        fileName: asset.fileName,
        fit: asset.fit,
        searchTags: `marca logo selo identidade ${asset.title} ${asset.subLabel}`,
      });
    }

    return list;
  }, [menuItems, pratoDiaSchedules, hiddenSet, imageOverrides]);

  const categoryCounts = useMemo<Record<GalleryCategoryId, number>>(() => {
    const counts: Record<GalleryCategoryId, number> = {
      todas: allAssets.length,
      pratos: 0,
      porcoes: 0,
      bebidas: 0,
      divulgacao: 0,
      camisas: 0,
      copos: 0,
      marca: 0,
    };
    for (const item of allAssets) {
      counts[item.category] += 1;
    }
    return counts;
  }, [allAssets]);

  const subFilterOptions = useMemo<{ id: string; label: string }[]>(() => {
    if (activeCategory === 'divulgacao') {
      return [
        { id: 'todos', label: 'Todas as Artes' },
        { id: 'digital', label: 'Digital (Status & Feed)' },
        { id: 'impresso', label: 'Impresso (Panfleto & Faixa)' },
      ];
    }
    if (activeCategory === 'camisas') {
      return [
        { id: 'todos', label: 'Todas as Camisas' },
        { id: 'farofa', label: 'Farofa Suburbana' },
        { id: 'j9', label: 'J9 tek' },
      ];
    }
    if (activeCategory === 'copos') {
      return [
        { id: 'todos', label: 'Todos os Copos' },
        { id: 'ondas', label: 'Linha Ondas' },
        { id: 'botanica', label: 'Linha Botânica' },
      ];
    }
    if (activeCategory === 'pratos') {
      return [
        { id: 'todos', label: 'Todos' },
        { id: 'reais', label: 'Fotos Reais' },
        { id: 'cardapio', label: 'Cardápio & Dia' },
        { id: 'editorial', label: 'Editorial H-03' },
      ];
    }
    if (activeCategory === 'bebidas') {
      return [
        { id: 'todos', label: 'Todas' },
        { id: 'latas-350ml', label: 'Latas 350 ml' },
        { id: 'garrafas-2l', label: 'Garrafas 2 L' },
        { id: 'sucos-500ml', label: 'Sucos 500 ml' },
      ];
    }
    return [];
  }, [activeCategory]);

  const filteredAssets = useMemo(() => {
    const q = normalizeSearch(searchQuery);
    return allAssets.filter((item) => {
      if (activeCategory !== 'todas' && item.category !== activeCategory) {
        return false;
      }
      if (subFilter !== 'todos') {
        if (activeCategory === 'bebidas' && subFilter === 'sucos-500ml') {
          if (item.subGroup !== 'sucos-500ml' && item.subGroup !== 'outras-bebidas') {
            return false;
          }
        } else if (item.subGroup !== subFilter) {
          return false;
        }
      }
      if (!q) return true;
      const haystack = normalizeSearch(
        `${item.title} ${item.subLabel} ${item.description} ${item.metaRight || ''} ${item.searchTags}`
      );
      return haystack.includes(q);
    });
  }, [allAssets, activeCategory, subFilter, searchQuery]);

  const overviewGroups = useMemo(() => {
    if (activeCategory !== 'todas' || searchQuery.trim().length > 0) return null;
    const orderedCats: Exclude<GalleryCategoryId, 'todas'>[] = [
      'pratos',
      'divulgacao',
      'camisas',
      'copos',
      'bebidas',
      'porcoes',
      'marca',
    ];
    return orderedCats
      .map((catId) => {
        const items = allAssets.filter((a) => a.category === catId);
        const label = CATEGORY_META.find((c) => c.id === catId)?.label || catId;
        return { id: catId, label, items };
      })
      .filter((g) => g.items.length > 0);
  }, [activeCategory, searchQuery, allAssets]);

  const lightboxList = filteredAssets;
  const activeLightboxIndex = useMemo(() => {
    if (!activeLightboxId) return -1;
    return lightboxList.findIndex((item) => item.id === activeLightboxId);
  }, [activeLightboxId, lightboxList]);

  const activeLightboxItem =
    activeLightboxIndex >= 0 ? lightboxList[activeLightboxIndex] : null;
  const isLightboxOpen = Boolean(activeLightboxItem);

  // Safe reference-counted scroll lock (only toggles on boolean open/close — never freezes!)
  useEffect(() => {
    if (!isLightboxOpen) return;
    return lockBodyScroll();
  }, [isLightboxOpen]);

  // Separate keyboard listener so arrow navigation never re-locks body scroll
  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveLightboxId(null);
      } else if (e.key === 'ArrowRight' && lightboxList.length > 1) {
        const nextIdx = (activeLightboxIndex + 1) % lightboxList.length;
        setActiveLightboxId(lightboxList[nextIdx]?.id ?? null);
      } else if (e.key === 'ArrowLeft' && lightboxList.length > 1) {
        const prevIdx =
          (activeLightboxIndex - 1 + lightboxList.length) % lightboxList.length;
        setActiveLightboxId(lightboxList[prevIdx]?.id ?? null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLightboxOpen, activeLightboxIndex, lightboxList]);

  const openLightboxForItem = (item: GalleryAssetItem) => {
    setConfirmDeleteId(null);
    setActiveLightboxId(item.id);
  };

  const handleDeleteAsset = async (item: GalleryAssetItem) => {
    setConfirmDeleteId(null);
    try {
      if (item.menuItemRef && item.menuItemRef.id !== 'prato-do-dia') {
        await deleteMenuItem(item.menuItemRef.id);
        setGalleryNotice(`"${item.title}" excluído do cardápio.`);
      } else {
        const nextHidden = Array.from(new Set([...hiddenAssetIds, item.id]));
        persistHiddenIds(nextHidden);
        setGalleryNotice(
          `"${item.title}" removido da galeria (você pode restaurar em Ferramentas).`
        );
      }
      if (activeLightboxId === item.id) {
        setActiveLightboxId(null);
      }
    } catch {
      const nextHidden = Array.from(new Set([...hiddenAssetIds, item.id]));
      persistHiddenIds(nextHidden);
      if (activeLightboxId === item.id) {
        setActiveLightboxId(null);
      }
      setGalleryNotice(`"${item.title}" ocultado da galeria.`);
    }
  };

  const handleSaveEditedPhoto = async (
    item: GalleryAssetItem,
    dataUrl: string,
    sizeLabel: string
  ) => {
    try {
      if (item.menuItemRef) {
        await saveMenuItem({ ...item.menuItemRef, image: dataUrl });
        setGalleryNotice(`Foto de "${item.title}" salva no cardápio (${sizeLabel}).`);
      } else if (item.scheduleRef) {
        await savePratoDiaSchedule({ ...item.scheduleRef, image: dataUrl });
        setGalleryNotice(`Foto de "${item.title}" salva na agenda (${sizeLabel}).`);
      } else {
        persistImageOverride(item.id, dataUrl);
        setGalleryNotice(`Foto de "${item.title}" ajustada na galeria (${sizeLabel}).`);
      }
    } catch {
      persistImageOverride(item.id, dataUrl);
      setGalleryNotice(`Foto de "${item.title}" atualizada localmente (${sizeLabel}).`);
    }
    setEditingAsset(null);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShareOrCopy = async (item: GalleryAssetItem) => {
    const summaryText = `${item.title}${item.metaRight ? ` (${item.metaRight})` : ''} — ${item.subLabel}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: item.title,
          text: summaryText,
        });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    void handleCopy(`share-${item.id}`, `${summaryText}\n${item.description}`);
  };

  const handleCopyFullIndex = () => {
    const lines = [
      `# GALERIA OFICIAL FAROFA SUBURBANA (${allAssets.length} imagens)`,
      '',
      ...CATEGORY_META.filter((c) => c.id !== 'todas').flatMap((cat) => {
        const items = allAssets.filter((a) => a.category === cat.id);
        return [
          `## ${cat.label.toUpperCase()} (${items.length})`,
          ...items.map(
            (i) => `- ${i.title} | ${i.subLabel}${i.metaRight ? ` | ${i.metaRight}` : ''}`
          ),
          '',
        ];
      }),
    ];
    void handleCopy('copy-gallery-index', lines.join('\n'));
    setToolsOpen(false);
  };

  const toggleSelectPhoto = (id: string) => {
    setSelectedPhotoIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openPhotoExportForItems = (items: GalleryAssetItem[], heading: string) => {
    if (items.length === 0) return;
    const dateBr = new Date().toLocaleDateString('pt-BR');
    const waLines: string[] = [`*${heading} (${dateBr})*`, `${items.length} foto(s)`, ''];
    const plainLines: string[] = [`${heading} (${dateBr})`, `${items.length} foto(s)`, ''];

    for (const item of items) {
      const priceSuffix = item.metaRight ? ` — *${item.metaRight}*` : '';
      const plainPriceSuffix = item.metaRight ? ` — ${item.metaRight}` : '';
      waLines.push(`• *${item.title}*${priceSuffix} (${item.subLabel})`);
      if (item.description) {
        waLines.push(`  _${item.description}_`);
      }
      plainLines.push(`- ${item.title}${plainPriceSuffix} (${item.subLabel})`);
      if (item.description) {
        plainLines.push(`  ${item.description}`);
      }
    }

    const csvHeaders = ['Título', 'Categoria', 'Preço / Formato', 'Descrição'];
    const csvRows = items.map((item) => [
      item.title,
      item.subLabel,
      item.metaRight || '',
      item.description || '',
    ]);

    setExportPayload({
      defaultTitle: `${heading} — ${dateBr}`,
      subtitle: `${items.length} foto(s) selecionada(s)`,
      source: 'fotos',
      whatsAppText: waLines.join('\n'),
      plainText: plainLines.join('\n'),
      csvHeaders,
      csvRows,
      itemIds: items.map((i) => i.id),
      photoItems: items.map((item) => ({
        title: item.title,
        subtitle: item.subLabel,
        metaRight: item.metaRight,
        imageSrc: item.imageSrc,
        fileName: item.fileName,
      })),
      quickNotesItems: items.map((item) => ({
        category: 'ideia',
        text: `Foto: ${item.title}${item.metaRight ? ` (${item.metaRight})` : ''} — ${item.subLabel}`,
      })),
    });
  };

  const handleConfirmSelectedPhotos = () => {
    const selectedSet = new Set(selectedPhotoIds);
    const chosen = allAssets.filter((item) => selectedSet.has(item.id));
    if (chosen.length === 0) return;
    openPhotoExportForItems(chosen, 'Seleção de Fotos');
  };

  const gridColsClass =
    density === 'compacto'
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3';

  const renderAssetCard = (item: GalleryAssetItem) => {
    const isCompact = density === 'compacto';
    const confirmingDelete = confirmDeleteId === item.id;
    const isSelectedForList = photoSelectMode && selectedPhotoIds.includes(item.id);

    return (
      <article
        key={item.id}
        className={`group bg-[#FFFFFF] border rounded-lg overflow-hidden flex flex-col justify-between transition-colors ${
          isSelectedForList
            ? 'border-[#3E482A] ring-2 ring-[#3E482A]/30'
            : 'border-[#2D1C15]/14 hover:border-[#3E482A]/45'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (photoSelectMode) {
              toggleSelectPhoto(item.id);
            } else {
              openLightboxForItem(item);
            }
          }}
          className={`relative w-full overflow-hidden border-b border-[#2D1C15]/10 text-left touch-manipulation ${
            photoSelectMode ? 'cursor-pointer' : 'cursor-zoom-in'
          } ${
            isCompact
              ? 'aspect-square'
              : item.category === 'divulgacao'
                ? 'aspect-square'
                : 'aspect-[4/3]'
          } ${
            item.category === 'divulgacao'
              ? 'bg-[#F4EFE6]'
              : item.fit === 'contain'
                ? 'bg-[#FFFFFF]'
                : 'bg-[#FAF6EA]'
          }`}
          title={photoSelectMode ? `Selecionar ${item.title}` : `Ampliar ${item.title}`}
          aria-label={photoSelectMode ? `Selecionar ${item.title}` : `Ampliar ${item.title}`}
        >
          <GalleryImageThumb
            src={item.imageSrc}
            alt={item.title}
            fit={item.fit}
            compact={isCompact}
          />
          {photoSelectMode ? (
            <span
              aria-hidden="true"
              className={`absolute left-2 top-2 w-6 h-6 rounded-md border flex items-center justify-center transition-colors shadow-xs ${
                isSelectedForList
                  ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                  : 'bg-[#FFFFFF]/90 border-[#2D1C15]/30 text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="absolute right-2 bottom-2 w-7 h-7 rounded-[4px] bg-[#2D1C15]/75 text-[#FAF6EA] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </span>
          )}
        </button>

        <div className={isCompact ? 'p-2.5 space-y-1 flex-1' : 'p-3 space-y-1.5 flex-1'}>
          <div className="flex items-center justify-between gap-1.5 text-[10.5px] text-[#6B4D3E]">
            <span className="font-semibold truncate">{item.subLabel}</span>
            {item.metaRight && (
              <span className="font-price tabular-nums font-bold text-[#2D1C15] shrink-0">
                {item.metaRight}
              </span>
            )}
          </div>

          <h4
            className={`${
              isCompact ? 'text-xs' : 'text-[13px]'
            } font-bold text-[#2D1C15] leading-snug line-clamp-2`}
          >
            {item.title}
          </h4>

          {!isCompact && item.description && (
            <p className="text-[11.5px] text-[#4F362B] leading-relaxed line-clamp-2">
              {item.description}
            </p>
          )}
        </div>

        {/* Compact Symmetrical Icon-Only Card Action Bar (Ampliar · Editar · Baixar · Excluir) */}
        {confirmingDelete ? (
          <div className="grid grid-cols-2 border-t border-red-200 bg-red-50">
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              aria-label={`Cancelar exclusão de ${item.title}`}
              title="Cancelar"
              className="min-h-[36px] text-[#2D1C15] hover:bg-red-100/60 border-r border-red-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteAsset(item)}
              aria-label={`Confirmar exclusão de ${item.title}`}
              title="Confirmar exclusão"
              className="min-h-[36px] bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-colors"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-4 border-t border-[#2D1C15]/10 bg-[#FAF6EA]/60">
            <button
              type="button"
              onClick={() => openLightboxForItem(item)}
              aria-label={`Ampliar ${item.title}`}
              title="Ampliar"
              className="min-h-[36px] text-[#3E482A] hover:bg-[#EFE7DC] border-r border-[#2D1C15]/10 flex items-center justify-center transition-colors"
            >
              <ZoomIn className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => setEditingAsset(item)}
              aria-label={`Editar foto de ${item.title}`}
              title="Editar foto (câmera avançada / orientação)"
              className="min-h-[36px] text-[#3E482A] hover:bg-[#EFE7DC] border-r border-[#2D1C15]/10 flex items-center justify-center transition-colors"
            >
              <Camera className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => triggerAssetDownload(item.imageSrc, item.fileName)}
              aria-label={`Baixar ${item.title}`}
              title="Baixar"
              className="min-h-[36px] text-[#2D1C15] hover:bg-[#EFE7DC] border-r border-[#2D1C15]/10 flex items-center justify-center transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(item.id)}
              aria-label={`Excluir ${item.title}`}
              title="Excluir"
              className="min-h-[36px] text-red-700 hover:bg-red-50 flex items-center justify-center transition-colors"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
            </button>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-3.5 font-brand-sans">
      {/* Compact 1-Line Header + Density Toggle + Ferramentas Menu */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-sm sm:text-base font-extrabold text-[#2D1C15] tracking-tight flex items-center gap-2">
              <Images className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span className="truncate">Galeria Oficial</span>
            </h3>
            <p className="text-xs text-[#6B4D3E]">
              <strong className="text-[#2D1C15] font-price tabular-nums">
                {allAssets.length}
              </strong>{' '}
              imagens organizadas · Fotos Reais H-03, Cardápio, Divulgação, Camisas, Copos e Marca
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setDensity((prev) => (prev === 'padrao' ? 'compacto' : 'padrao'))
              }
              aria-label={density === 'padrao' ? 'Modo compacto' : 'Modo detalhado'}
              title={density === 'padrao' ? 'Modo compacto' : 'Modo detalhado'}
              className="w-9 h-9 rounded-[4px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] flex items-center justify-center transition-colors shrink-0"
            >
              {density === 'padrao' ? (
                <Grid2x2 className="w-4 h-4 shrink-0" />
              ) : (
                <LayoutGrid className="w-4 h-4 shrink-0" />
              )}
            </button>

            <div className="relative" ref={toolsRef}>
              <button
                type="button"
                aria-expanded={toolsOpen}
                onClick={() => setToolsOpen((prev) => !prev)}
                className="min-h-[36px] px-2.5 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                <span>Ferramentas</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6B4D3E] shrink-0" />
              </button>

              {toolsOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/16 shadow-lg p-1.5 z-30 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoSelectMode((prev) => {
                        if (prev) setSelectedPhotoIds([]);
                        return !prev;
                      });
                      setToolsOpen(false);
                    }}
                    className="w-full min-h-[36px] px-2.5 rounded-[4px] hover:bg-[#FAF6EA] text-left text-xs font-semibold text-[#2D1C15] flex items-center gap-2 transition-colors"
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>
                      {photoSelectMode
                        ? 'Sair da seleção de fotos'
                        : 'Selecionar fotos (Lista / Catálogo)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const catLabel =
                        CATEGORY_META.find((c) => c.id === activeCategory)?.label || 'Galeria';
                      openPhotoExportForItems(
                        filteredAssets,
                        activeCategory === 'todas'
                          ? 'Galeria de Fotos'
                          : `Fotos — ${catLabel}`
                      );
                      setToolsOpen(false);
                    }}
                    className="w-full min-h-[36px] px-2.5 rounded-[4px] hover:bg-[#FAF6EA] text-left text-xs font-semibold text-[#2D1C15] flex items-center gap-2 transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    <span>Exportar fotos (.png / .txt / .doc)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyFullIndex}
                    className="w-full min-h-[36px] px-2.5 rounded-[4px] hover:bg-[#FAF6EA] text-left text-xs font-semibold text-[#2D1C15] flex items-center gap-2 transition-colors"
                  >
                    {copiedId === 'copy-gallery-index' ? (
                      <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                    )}
                    <span>
                      {copiedId === 'copy-gallery-index'
                        ? 'Lista copiada'
                        : 'Copiar inventário da galeria'}
                    </span>
                  </button>

                  {hiddenAssetIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        persistHiddenIds([]);
                        setToolsOpen(false);
                        setGalleryNotice('Fotos ocultas restauradas na galeria.');
                      }}
                      className="w-full min-h-[36px] px-2.5 rounded-[4px] hover:bg-[#FAF6EA] text-left text-xs font-semibold text-[#3E482A] flex items-center gap-2 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Restaurar ocultas ({hiddenAssetIds.length})</span>
                    </button>
                  )}

                  {onOpenMarketingKit && (
                    <button
                      type="button"
                      onClick={() => {
                        setToolsOpen(false);
                        onOpenMarketingKit();
                      }}
                      className="w-full min-h-[36px] px-2.5 rounded-[4px] hover:bg-[#FAF6EA] text-left text-xs font-semibold text-[#2D1C15] flex items-center gap-2 transition-colors"
                    >
                      <Megaphone className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Abrir Estúdio de Divulgação</span>
                    </button>
                  )}

                  {onOpenPhotoStudio && (
                    <button
                      type="button"
                      onClick={() => {
                        setToolsOpen(false);
                        onOpenPhotoStudio();
                      }}
                      className="w-full min-h-[36px] px-2.5 rounded-[4px] hover:bg-[#FAF6EA] text-left text-xs font-semibold text-[#2D1C15] flex items-center gap-2 transition-colors"
                    >
                      <Crop className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Recortar &amp; Otimizar WebP</span>
                    </button>
                  )}

                  {onEnterStorefrontEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setToolsOpen(false);
                        onEnterStorefrontEdit();
                      }}
                      className="w-full min-h-[36px] px-2.5 rounded-[4px] hover:bg-[#FAF6EA] text-left text-xs font-semibold text-[#2D1C15] flex items-center gap-2 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Editar pela Vitrine</span>
                    </button>
                  )}

                  {onOpenManagement && (
                    <button
                      type="button"
                      onClick={() => {
                        setToolsOpen(false);
                        onOpenManagement();
                      }}
                      className="w-full min-h-[36px] px-2.5 rounded-[4px] hover:bg-[#FAF6EA] text-left text-xs font-semibold text-[#2D1C15] flex items-center gap-2 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span>Abrir Painel ADM</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mathematically Symmetrical 8-Button Category Grid */}
        <div
          role="tablist"
          aria-label="Categorias da galeria"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
        >
          {CATEGORY_META.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[38px] px-2.5 rounded-[4px] border text-xs font-bold flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#2D1C15] border-[#2D1C15] text-[#FAF6EA]'
                    : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFE7DC]'
                }`}
              >
                <span className="truncate">{cat.label}</span>
                <span
                  className={`font-price tabular-nums text-[11px] font-extrabold shrink-0 ${
                    isActive ? 'text-[#F0B41E]' : 'text-[#6B4D3E]'
                  }`}
                >
                  {categoryCounts[cat.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Instant Search + Optional Symmetrical Sub-Filter */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B4D3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar na galeria (ex: tilápia, alcatra, feijoada, baião, parmegiana, copo, capa)..."
              className="w-full min-h-[38px] pl-9 pr-9 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/16 text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/70 focus:outline-none focus:border-[#3E482A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
                title="Limpar busca"
                className="w-8 h-8 flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-[#6B4D3E] hover:text-[#2D1C15]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {subFilterOptions.length > 0 && (
            <div
              className={`grid gap-1 p-1 rounded-[6px] bg-[#F2EAE0]/80 border border-[#2D1C15]/10 ${
                subFilterOptions.length === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-3'
              }`}
            >
              {subFilterOptions.map((opt) => {
                const selected = subFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSubFilter(opt.id)}
                    className={`min-h-[32px] px-2 rounded-[4px] text-[11px] font-bold transition-colors truncate ${
                      selected
                        ? 'bg-[#FFFFFF] text-[#2D1C15] shadow-2xs border border-[#2D1C15]/10'
                        : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {photoSelectMode && (
          <div className="rounded-lg bg-[#FAF6EA] border border-[#3E482A]/35 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#2D1C15]">
              {selectedPhotoIds.length === 0
                ? 'Toque nas fotos abaixo para montar sua seleção:'
                : `${selectedPhotoIds.length} foto(s) selecionada(s)`}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const visibleIds = filteredAssets.map((a) => a.id);
                  const allVisibleSelected =
                    visibleIds.length > 0 &&
                    visibleIds.every((id) => selectedPhotoIds.includes(id));
                  if (allVisibleSelected) {
                    setSelectedPhotoIds((prev) =>
                      prev.filter((id) => !visibleIds.includes(id))
                    );
                  } else {
                    setSelectedPhotoIds((prev) =>
                      Array.from(new Set([...prev, ...visibleIds]))
                    );
                  }
                }}
                className="min-h-[32px] px-2.5 rounded-md bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#2D1C15]"
              >
                Todas visíveis
              </button>
              <button
                type="button"
                disabled={selectedPhotoIds.length === 0}
                onClick={handleConfirmSelectedPhotos}
                className="min-h-[32px] px-3 rounded-md bg-[#3E482A] hover:brightness-110 disabled:opacity-45 text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5 text-[#F0B41E]" />
                <span>Confirmar Seleção ({selectedPhotoIds.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhotoSelectMode(false);
                  setSelectedPhotoIds([]);
                }}
                className="min-h-[32px] px-2.5 rounded-md bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/14 text-[11px] font-bold text-[#6B4D3E]"
              >
                Sair
              </button>
            </div>
          </div>
        )}

        {galleryNotice && (
          <div
            role="status"
            className="rounded-lg bg-[#EEF3EB] border border-[#3E482A]/30 px-3 py-2 text-xs font-semibold text-[#2D1C15] flex items-center justify-between gap-2"
          >
            <span>{galleryNotice}</span>
            <button
              type="button"
              onClick={() => setGalleryNotice(null)}
              aria-label="Fechar aviso"
              title="Fechar"
              className="w-6 h-6 rounded flex items-center justify-center text-[#4F362B] hover:text-[#2D1C15]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Content Area */}
      {overviewGroups ? (
        <div className="space-y-4">
          {overviewGroups.map((group) => {
            const previewLimit = density === 'compacto' ? 4 : 3;
            const visibleItems = group.items.slice(0, previewLimit);
            const hasMore = group.items.length > visibleItems.length;
            return (
              <section
                key={group.id}
                className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <h4 className="text-xs sm:text-[13px] font-extrabold uppercase tracking-wider text-[#2D1C15] truncate">
                      {group.label}
                    </h4>
                    <span className="text-[11px] font-price tabular-nums font-bold text-[#6B4D3E] shrink-0">
                      {group.items.length} fotos
                    </span>
                  </div>
                  {hasMore && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory(group.id)}
                      aria-label={`Ver todas de ${group.label}`}
                      title={`Ver todas (${group.items.length})`}
                      className="min-h-[30px] px-2.5 rounded-[4px] bg-[#FAF6EA] border border-[#2D1C15]/14 hover:bg-[#EFE7DC] text-[11px] font-bold text-[#3E482A] inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Ver todas</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className={`grid ${gridColsClass}`}>
                  {visibleItems.map(renderAssetCard)}
                </div>
              </section>
            );
          })}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-6 text-center space-y-2">
          <p className="text-sm font-bold text-[#2D1C15]">
            Nenhuma imagem encontrada para &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-xs text-[#6B4D3E]">
            Limpe a busca ou troque de categoria nos botões acima.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSubFilter('todos');
              setActiveCategory('todas');
            }}
            className="min-h-[36px] px-4 rounded-[4px] bg-[#3E482A] text-[#FAF6EA] text-xs font-bold"
          >
            Mostrar todas as imagens
          </button>
        </div>
      ) : (
        <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2D1C15]/10">
            <h4 className="text-xs sm:text-[13px] font-extrabold uppercase tracking-wider text-[#2D1C15]">
              {CATEGORY_META.find((c) => c.id === activeCategory)?.label || 'Galeria'}
            </h4>
            <span className="text-[11px] font-price tabular-nums font-bold text-[#6B4D3E]">
              {filteredAssets.length}{' '}
              {filteredAssets.length === 1 ? 'imagem' : 'imagens'}
            </span>
          </div>

          <div className={`grid ${gridColsClass}`}>
            {filteredAssets.map(renderAssetCard)}
          </div>
        </section>
      )}

      {/* Freeze-Proof Full-Screen Lightbox (Zero backdrop-blur GPU stall · Icon-Only Controls) */}
      {activeLightboxItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeLightboxItem.title}
            onClick={() => setActiveLightboxId(null)}
            className="fixed inset-0 z-[140] bg-[#160E0A]/88 flex items-center justify-center p-2.5 sm:p-5 font-brand-sans overscroll-contain"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl bg-[#FAF6EA] border border-[#2D1C15]/20 rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]"
            >
              {/* Lightbox Header */}
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#FFFFFF] border-b border-[#2D1C15]/12 shrink-0">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#6B4D3E] truncate">
                    <span>{activeLightboxItem.subLabel}</span>
                    {activeLightboxItem.metaRight && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <strong className="text-[#2D1C15] font-price tabular-nums">
                          {activeLightboxItem.metaRight}
                        </strong>
                      </>
                    )}
                    <span aria-hidden="true"> · </span>
                    <span className="font-price tabular-nums">
                      {activeLightboxIndex + 1}/{lightboxList.length}
                    </span>
                  </p>
                  <h4 className="text-sm font-extrabold text-[#2D1C15] truncate">
                    {activeLightboxItem.title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveLightboxId(null)}
                  aria-label="Fechar visualização"
                  title="Fechar"
                  className="w-9 h-9 rounded-[5px] bg-[#FAF6EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] flex items-center justify-center text-[#2D1C15] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Photo Stage with Icon-Only Previous / Next Controls */}
              <div
                className={`relative w-full flex-1 min-h-[220px] max-h-[56dvh] flex items-center justify-center overflow-hidden ${
                  activeLightboxItem.fit === 'contain'
                    ? 'bg-[#FFFFFF] p-4 sm:p-6'
                    : 'bg-[#1D120D]'
                }`}
              >
                <img
                  key={activeLightboxItem.id}
                  src={activeLightboxItem.imageSrc}
                  alt={activeLightboxItem.title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[54dvh] w-auto h-auto object-contain"
                />

                {lightboxList.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Foto anterior"
                      title="Anterior"
                      onClick={() => {
                        const prevIdx =
                          (activeLightboxIndex - 1 + lightboxList.length) %
                          lightboxList.length;
                        setActiveLightboxId(lightboxList[prevIdx]?.id ?? null);
                      }}
                      className="w-10 h-10 rounded-full bg-[#2D1C15]/80 hover:bg-[#2D1C15] text-[#FAF6EA] flex items-center justify-center absolute left-2.5 top-1/2 -translate-y-1/2 transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Próxima foto"
                      title="Próxima"
                      onClick={() => {
                        const nextIdx = (activeLightboxIndex + 1) % lightboxList.length;
                        setActiveLightboxId(lightboxList[nextIdx]?.id ?? null);
                      }}
                      className="w-10 h-10 rounded-full bg-[#2D1C15]/80 hover:bg-[#2D1C15] text-[#FAF6EA] flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Lightbox Footer & Icon-Only Symmetrical 4-Action Bar */}
              <div className="p-3.5 bg-[#FFFFFF] border-t border-[#2D1C15]/12 space-y-2.5 shrink-0">
                {activeLightboxItem.description && (
                  <p className="text-xs text-[#4F362B] leading-relaxed">
                    {activeLightboxItem.description}
                  </p>
                )}

                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      triggerAssetDownload(
                        activeLightboxItem.imageSrc,
                        activeLightboxItem.fileName
                      )
                    }
                    aria-label="Baixar foto"
                    title="Baixar foto"
                    className="min-h-[40px] rounded-[5px] bg-[#3E482A] hover:bg-[#4B5733] text-[#FAF6EA] flex items-center justify-center transition-colors"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeLightboxItem;
                      setActiveLightboxId(null);
                      setEditingAsset(target);
                    }}
                    aria-label="Editar foto com câmera avançada"
                    title="Editar foto"
                    className="min-h-[40px] rounded-[5px] bg-[#FAF6EA] border border-[#2D1C15]/16 hover:bg-[#EFE7DC] text-[#3E482A] flex items-center justify-center transition-colors"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareOrCopy(activeLightboxItem)}
                    aria-label="Compartilhar foto"
                    title={
                      copiedId === `share-${activeLightboxItem.id}`
                        ? 'Copiado!'
                        : 'Compartilhar'
                    }
                    className="min-h-[40px] rounded-[5px] bg-[#FAF6EA] border border-[#2D1C15]/16 hover:bg-[#EFE7DC] text-[#3E482A] flex items-center justify-center transition-colors"
                  >
                    {copiedId === `share-${activeLightboxItem.id}` ? (
                      <Check className="w-4 h-4 shrink-0" />
                    ) : (
                      <Share2 className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAsset(activeLightboxItem)}
                    aria-label="Excluir foto"
                    title="Excluir foto"
                    className="min-h-[40px] rounded-[5px] bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Advanced Camera & Orientation Editor for ANY Gallery Section */}
      {editingAsset && (
        <Suspense fallback={null}>
          <GuidedDishCameraModal
            isOpen={Boolean(editingAsset)}
            title={`Editar Foto · ${editingAsset.title}`}
            subtitle="Ajuste orientação, horizonte, recorte ou fotografe novamente no padrão oficial."
            initialImageSrc={editingAsset.imageSrc}
            onClose={() => setEditingAsset(null)}
            onConfirm={async (dataUrl, meta) => {
              await handleSaveEditedPhoto(editingAsset, dataUrl, meta.sizeLabel);
            }}
          />
        </Suspense>
      )}

      <PortableListExportModal
        isOpen={exportPayload !== null}
        payload={exportPayload}
        onClose={() => setExportPayload(null)}
      />
    </div>
  );
};
