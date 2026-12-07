import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../utils/bodyScrollLock';
import {
  Award,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Fingerprint,
  Gift,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  User as UserIcon,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CustomerProfile,
  DishOption,
  DishSuggestion,
  DishSuggestionStatus,
  PortionItem,
  SavedFavoriteOrder,
} from '../types/order';
import {
  formatSuggestionCycleLabel,
  getCurrentSuggestionCycleKey,
  submitDishSuggestion,
  subscribeMyDishSuggestions,
} from '../services/firestoreService';
import { formatBRL } from '../data/catalog';
import { isBeverageCutout, resolveBeverageImage } from '../data/beverageImages';
import { AlmondBlossomIcon } from './AlmondBlossomIcon';
import { OliveBranchWatermark } from './OliveBranchWatermark';
import { formatPhoneBR } from './screens/CheckoutAndOrders';
import {
  getActiveStorefrontShift,
  isItemOutOfStockForShift,
} from '../utils/shiftStock';
import {
  BiometricPasskeySummary,
  isBiometricPasskeySupported,
  isRunningInsideIframe,
} from '../utils/biometricPasskey';
import {
  BiometricCustomerSession,
  fetchCustomerBiometricStatus,
  getStandaloneCustomerBiometricUrl,
  loginCustomerWithBiometricPasskey,
  registerCustomerBiometricPasskey,
  removeCustomerBiometricPasskey,
} from '../utils/customerBiometricPasskey';

interface FavoritesModalProps {
  isOpen: boolean;
  user: User | null;
  biometricCustomer?: BiometricCustomerSession | null;
  authLoading: boolean;
  profile: CustomerProfile | null;
  profileExistsInCloud: boolean;
  dishesCatalog: DishOption[];
  portionsCatalog: PortionItem[];
  beveragesCatalog: PortionItem[];
  dishesInCartCount: number;
  selectedBirthdayPortionId: string;
  selectedBirthdayBeverageId: string;
  onClose: () => void;
  onLoginWithEmail: () => Promise<void>;
  onBiometricLoginSuccess?: (
    session: BiometricCustomerSession,
    profile: CustomerProfile
  ) => void;
  onLogout: () => Promise<void>;
  onSaveProfile: (next: CustomerProfile) => Promise<void>;
  onSelectBirthdayGift: (portionId: string, beverageId: string) => void;
  onOrderFavoriteDish: (dish: DishOption) => void;
  onAddFavoritePortion: (item: PortionItem) => void;
  onGoBuildDish: () => void;
  savedFavoriteOrders?: SavedFavoriteOrder[];
  localFavoriteItemIds?: string[];
  onToggleFavoriteItem?: (itemId: string, itemName?: string) => void;
  onRepeatFavoriteOrder?: (fav: SavedFavoriteOrder) => void;
  onRemoveFavoriteOrder?: (favId: string) => void;
}

const MONTHS_PT: { value: number; label: string }[] = [
  { value: 1, label: 'Janeiro' },
  { value: 2, label: 'Fevereiro' },
  { value: 3, label: 'Março' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Maio' },
  { value: 6, label: 'Junho' },
  { value: 7, label: 'Julho' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Setembro' },
  { value: 10, label: 'Outubro' },
  { value: 11, label: 'Novembro' },
  { value: 12, label: 'Dezembro' },
];

export function isProfileBirthdayToday(profile: CustomerProfile | null): boolean {
  if (!profile || profile.birthDay <= 0 || profile.birthMonth <= 0) return false;
  const now = new Date();
  return profile.birthDay === now.getDate() && profile.birthMonth === now.getMonth() + 1;
}

export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  isOpen,
  user,
  biometricCustomer = null,
  authLoading,
  profile,
  profileExistsInCloud,
  dishesCatalog,
  portionsCatalog,
  beveragesCatalog,
  dishesInCartCount,
  selectedBirthdayPortionId,
  selectedBirthdayBeverageId,
  onClose,
  onLoginWithEmail,
  onBiometricLoginSuccess,
  onLogout,
  onSaveProfile,
  onSelectBirthdayGift,
  onOrderFavoriteDish,
  onAddFavoritePortion,
  onGoBuildDish,
  savedFavoriteOrders = [],
  localFavoriteItemIds = [],
  onToggleFavoriteItem,
  onRepeatFavoriteOrder,
  onRemoveFavoriteOrder,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDay, setBirthDay] = useState(0);
  const [birthMonth, setBirthMonth] = useState(0);
  const [restrictions, setRestrictions] = useState('');
  const [preferences, setPreferences] = useState('');
  const [otherNotes, setOtherNotes] = useState('');
  const [favoriteItemIds, setFavoriteItemIds] = useState<string[]>([]);
  const [includeInOrders, setIncludeInOrders] = useState(true);
  const [baselineSnapshot, setBaselineSnapshot] = useState('');

  const [saving, setSaving] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showCatalogPicker, setShowCatalogPicker] = useState(false);
  const [activeTab, setActiveTab] = useState<'favoritos' | 'perfil' | 'sugestao'>('favoritos');

  // Customer Phone Biometrics ("Biometria do Celular") state
  const [showFirstTimeBioForm, setShowFirstTimeBioForm] = useState(false);
  const [bioQuickName, setBioQuickName] = useState('');
  const [bioQuickEmail, setBioQuickEmail] = useState('');
  const [bioBusy, setBioBusy] = useState(false);
  const [bioNeedsTab, setBioNeedsTab] = useState(false);
  const [bioPasskeys, setBioPasskeys] = useState<BiometricPasskeySummary[]>([]);
  const [bioLoadingList, setBioLoadingList] = useState(false);
  const [bioSectionMsg, setBioSectionMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const isSignedIn = Boolean(user || biometricCustomer);
  const activeAccountUid = user?.uid || biometricCustomer?.uid || '';
  const activeAccountEmail = user?.email || biometricCustomer?.email || profile?.email || '';
  const biometricSupported = isBiometricPasskeySupported();
  const inEmbeddedIframe = isRunningInsideIframe();
  const standaloneCustomerBioUrl = useMemo(() => getStandaloneCustomerBiometricUrl(), []);

  // Monthly "Sugira um Prato" state (1 per customer per month)
  const [mySuggestions, setMySuggestions] = useState<DishSuggestion[]>([]);
  const [sugDishName, setSugDishName] = useState('');
  const [sugReason, setSugReason] = useState('');
  const [sugNeighborhood, setSugNeighborhood] = useState('');
  const [submittingSuggestion, setSubmittingSuggestion] = useState(false);
  const [sugFeedback, setSugFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const currentCycleKey = getCurrentSuggestionCycleKey();
  const currentMonthSuggestion = useMemo(
    () => mySuggestions.find((s) => s.cycleKey === currentCycleKey) || null,
    [mySuggestions, currentCycleKey]
  );

  useEffect(() => {
    if (!isOpen || !user || !user.emailVerified) {
      setMySuggestions([]);
      return;
    }
    const unsub = subscribeMyDishSuggestions(user.uid, setMySuggestions);
    return () => unsub();
  }, [isOpen, user]);

  const handleSubmitDishSuggestion = async () => {
    if (!user) return;
    setSugFeedback(null);
    if (sugDishName.trim().length < 2) {
      setSugFeedback({
        type: 'err',
        text: 'Escreva o nome do prato que você gostaria de ver no cardápio.',
      });
      return;
    }
    if (sugReason.trim().length < 5) {
      setSugFeedback({
        type: 'err',
        text: 'Conte brevemente por que esse prato combina com a Farofa Suburbana.',
      });
      return;
    }
    setSubmittingSuggestion(true);
    try {
      await submitDishSuggestion(user, {
        customerName: displayName || user.displayName || 'Cliente',
        customerPhone: phone,
        neighborhood: sugNeighborhood,
        dishName: sugDishName,
        reason: sugReason,
      });
      setSugDishName('');
      setSugReason('');
      setSugNeighborhood('');
      setSugFeedback({
        type: 'ok',
        text: 'Sugestão enviada para a curadoria da cozinha! Se for a escolhida do mês, na compra de 1 prato (refeição) você ganha 1 Porção Padrão + 1 Bebida Lata 350ml.',
      });
    } catch (err) {
      setSugFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível enviar sua sugestão agora. Tente novamente.',
      });
    } finally {
      setSubmittingSuggestion(false);
    }
  };

  const buildFormSnapshot = (data: {
    displayName: string;
    phone: string;
    birthDay: number;
    birthMonth: number;
    restrictions: string;
    preferences: string;
    otherNotes: string;
    favoriteItemIds: string[];
    includeInOrders: boolean;
  }) =>
    JSON.stringify({
      displayName: data.displayName.trim(),
      phone: data.phone.trim(),
      birthDay: data.birthDay,
      birthMonth: data.birthMonth,
      restrictions: data.restrictions.trim(),
      preferences: data.preferences.trim(),
      otherNotes: data.otherNotes.trim(),
      favoriteItemIds: [...data.favoriteItemIds].sort(),
      includeInOrders: data.includeInOrders,
    });

  useEffect(() => {
    if (!isOpen) return;
    setFeedback(null);
    setBioSectionMsg(null);
    setBioNeedsTab(false);
    if (profile) {
      const nextDisplayName = profile.displayName || user?.displayName || biometricCustomer?.displayName || '';
      const nextPhone = profile.phone || '';
      const nextBirthDay = profile.birthDay || 0;
      const nextBirthMonth = profile.birthMonth || 0;
      const nextRestrictions = profile.restrictions || '';
      const nextPreferences = profile.preferences || '';
      const nextOtherNotes = profile.otherNotes || '';
      const nextFavoriteItemIds = profile.favoriteItemIds || [];
      const nextIncludeInOrders = profile.includeInOrders !== false;

      setDisplayName(nextDisplayName);
      setPhone(nextPhone);
      setBirthDay(nextBirthDay);
      setBirthMonth(nextBirthMonth);
      setRestrictions(nextRestrictions);
      setPreferences(nextPreferences);
      setOtherNotes(nextOtherNotes);
      setFavoriteItemIds(nextFavoriteItemIds);
      setIncludeInOrders(nextIncludeInOrders);
      setBaselineSnapshot(
        buildFormSnapshot({
          displayName: nextDisplayName,
          phone: nextPhone,
          birthDay: nextBirthDay,
          birthMonth: nextBirthMonth,
          restrictions: nextRestrictions,
          preferences: nextPreferences,
          otherNotes: nextOtherNotes,
          favoriteItemIds: nextFavoriteItemIds,
          includeInOrders: nextIncludeInOrders,
        })
      );
    } else if (user || biometricCustomer) {
      const nextDisplayName =
        user?.displayName ||
        biometricCustomer?.displayName ||
        activeAccountEmail.split('@')[0] ||
        'Cliente';
      setDisplayName(nextDisplayName);
      setPhone('');
      setBirthDay(0);
      setBirthMonth(0);
      setRestrictions('');
      setPreferences('');
      setOtherNotes('');
      setFavoriteItemIds([]);
      setIncludeInOrders(true);
      setBaselineSnapshot(
        buildFormSnapshot({
          displayName: nextDisplayName,
          phone: '',
          birthDay: 0,
          birthMonth: 0,
          restrictions: '',
          preferences: '',
          otherNotes: '',
          favoriteItemIds: [],
          includeInOrders: true,
        })
      );
    }
  }, [isOpen, profile, user, biometricCustomer, activeAccountEmail]);

  const currentFormSnapshot = useMemo(
    () =>
      buildFormSnapshot({
        displayName,
        phone,
        birthDay,
        birthMonth,
        restrictions,
        preferences,
        otherNotes,
        favoriteItemIds,
        includeInOrders,
      }),
    [
      displayName,
      phone,
      birthDay,
      birthMonth,
      restrictions,
      preferences,
      otherNotes,
      favoriteItemIds,
      includeInOrders,
    ]
  );

  const hasUnsavedChanges = Boolean(baselineSnapshot) && currentFormSnapshot !== baselineSnapshot;

  useEffect(() => {
    if (!isOpen || !isSignedIn) {
      setBioPasskeys([]);
      return;
    }
    let cancelled = false;
    setBioLoadingList(true);
    const loadBio = async () => {
      const idToken = user ? await user.getIdToken().catch(() => null) : null;
      const res = await fetchCustomerBiometricStatus(idToken);
      if (!cancelled) {
        setBioPasskeys(res.credentials);
        setBioLoadingList(false);
      }
    };
    void loadBio();
    return () => {
      cancelled = true;
    };
  }, [isOpen, isSignedIn, user]);

  const activeDishes = useMemo(
    () => dishesCatalog.filter((d) => d.active !== false),
    [dishesCatalog]
  );
  const activePortions = useMemo(
    () =>
      portionsCatalog.filter(
        (p) => p.active !== false && p.category !== 'bebidas'
      ),
    [portionsCatalog]
  );
  const activeBeverages = useMemo(
    () =>
      beveragesCatalog.filter(
        (b) => b.active !== false && b.category === 'bebidas'
      ),
    [beveragesCatalog]
  );

  const currentYear = new Date().getFullYear();
  const now = new Date();
  const isDraftBirthdayToday =
    birthDay > 0 &&
    birthMonth > 0 &&
    birthDay === now.getDate() &&
    birthMonth === now.getMonth() + 1;
  const alreadyClaimedThisYear =
    (profile?.birthdayGiftClaimedYear ?? 0) === currentYear;
  const birthdayLocked =
    profileExistsInCloud && (profile?.birthdayGiftClaimedYear ?? 0) > 0;

  useEffect(() => {
    if (!isOpen) return;
    const releaseScrollLock = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const toggleFavoriteId = (itemId: string) => {
    setFavoriteItemIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [itemId, ...prev].slice(0, 40)
    );
  };

  const handleLogin = async () => {
    setFeedback(null);
    setLoggingIn(true);
    try {
      await onLoginWithEmail();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setFeedback({
          type: 'err',
          text: 'Não foi possível concluir o login agora. Tente novamente.',
        });
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleBiometricLogin = async () => {
    setFeedback(null);
    setBioNeedsTab(false);
    setBioBusy(true);
    try {
      const res = await loginCustomerWithBiometricPasskey({
        email: bioQuickEmail.trim() || undefined,
      });
      if (res.authorized && res.customerSession && res.profile) {
        onBiometricLoginSuccess?.(res.customerSession, res.profile);
        return;
      }
      if (res.needsStandaloneTab) {
        setBioNeedsTab(true);
      }
      if (res.notRegisteredYet) {
        setShowFirstTimeBioForm(true);
      }
      setFeedback({
        type: 'err',
        text:
          res.error ||
          'Nenhuma biometria encontrada neste celular ainda. Cadastre em 1 toque abaixo ou entre com seu e-mail.',
      });
    } finally {
      setBioBusy(false);
    }
  };

  const handleBiometricFirstTimeRegister = async () => {
    setFeedback(null);
    setBioNeedsTab(false);
    setBioBusy(true);
    try {
      const res = await registerCustomerBiometricPasskey({
        displayName: bioQuickName.trim() || 'Cliente',
        email: bioQuickEmail.trim() || undefined,
      });
      if (res.ok && res.customerSession && res.profile) {
        onBiometricLoginSuccess?.(res.customerSession, res.profile);
        setShowFirstTimeBioForm(false);
        return;
      }
      if (res.needsStandaloneTab) {
        setBioNeedsTab(true);
      }
      setFeedback({
        type: 'err',
        text:
          res.error ||
          'Não foi possível ativar a biometria agora. Tente abrir em aba direta ou entrar com e-mail.',
      });
    } finally {
      setBioBusy(false);
    }
  };

  const handleRegisterSignedInBiometric = async (opts?: { allowReplace?: boolean }) => {
    setBioBusy(true);
    setBioSectionMsg(null);
    setBioNeedsTab(false);
    try {
      const idToken = user ? await user.getIdToken().catch(() => null) : null;
      const res = await registerCustomerBiometricPasskey({
        firebaseIdToken: idToken,
        displayName: displayName.trim() || user?.displayName || biometricCustomer?.displayName || 'Cliente',
        email: activeAccountEmail || undefined,
        allowReplace: Boolean(opts?.allowReplace),
      });
      if (res.ok && res.credential) {
        setBioPasskeys((prev) => [
          res.credential!,
          ...prev.filter((item) => item.credentialId !== res.credential!.credentialId),
        ]);
        setBioSectionMsg({
          ok: true,
          text: 'Biometria do celular ativada! Nas próximas visitas você pode entrar com 1 toque na digital ou Face ID.',
        });
      } else {
        if (res.needsStandaloneTab) setBioNeedsTab(true);
        setBioSectionMsg({
          ok: false,
          text:
            res.error || 'Não foi possível ativar a biometria neste aparelho.',
        });
      }
    } finally {
      setBioBusy(false);
    }
  };

  const handleRemoveSignedInBiometric = async (credentialId: string) => {
    setBioBusy(true);
    setBioSectionMsg(null);
    try {
      const idToken = user ? await user.getIdToken().catch(() => null) : null;
      const res = await removeCustomerBiometricPasskey({
        credentialId,
        firebaseIdToken: idToken,
      });
      if (res.ok) {
        setBioPasskeys((prev) => prev.filter((item) => item.credentialId !== credentialId));
        setBioSectionMsg({
          ok: true,
          text: 'Biometria removida deste aparelho.',
        });
      } else {
        setBioSectionMsg({
          ok: false,
          text: res.error || 'Não foi possível remover a biometria.',
        });
      }
    } finally {
      setBioBusy(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeAccountUid) return;

    if ((birthDay > 0 && birthMonth === 0) || (birthMonth > 0 && birthDay === 0)) {
      setFeedback({
        type: 'err',
        text: 'Informe tanto o dia quanto o mês do seu aniversário.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const nextProfile: CustomerProfile = {
        uid: activeAccountUid,
        email: activeAccountEmail,
        displayName:
          displayName.trim() ||
          user?.displayName ||
          biometricCustomer?.displayName ||
          'Cliente',
        phone: phone.trim(),
        birthDay: birthdayLocked ? profile?.birthDay ?? birthDay : birthDay,
        birthMonth: birthdayLocked ? profile?.birthMonth ?? birthMonth : birthMonth,
        restrictions: restrictions.trim(),
        preferences: preferences.trim(),
        otherNotes: otherNotes.trim(),
        favoriteItemIds,
        includeInOrders,
        birthdayGiftClaimedYear: profile?.birthdayGiftClaimedYear ?? 0,
      };
      await onSaveProfile(nextProfile);
      setBaselineSnapshot(
        buildFormSnapshot({
          displayName: nextProfile.displayName,
          phone: nextProfile.phone,
          birthDay: nextProfile.birthDay,
          birthMonth: nextProfile.birthMonth,
          restrictions: nextProfile.restrictions,
          preferences: nextProfile.preferences,
          otherNotes: nextProfile.otherNotes,
          favoriteItemIds: nextProfile.favoriteItemIds,
          includeInOrders: nextProfile.includeInOrders,
        })
      );
      setFeedback({
        type: 'ok',
        text: 'Favoritos, preferências e aniversário salvos com sucesso!',
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Não foi possível salvar agora. Verifique sua conexão e tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  };

  const favoriteDishes = activeDishes.filter((d) => favoriteItemIds.includes(d.id));
  const favoritePortions = [...activePortions, ...activeBeverages].filter((p) =>
    favoriteItemIds.includes(p.id)
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[110] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="favorites-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-t-[26px] sm:rounded-[26px] shadow-[0_24px_60px_rgba(45,28,21,0.28)] overflow-hidden h-[92dvh] sm:h-auto max-h-[92dvh] sm:max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Quiet Luxury Espresso Header (Always pinned with high-contrast Close button) */}
        <div className="bg-[#2D1C15] text-[#FDF7ED] px-4 py-3.5 flex items-center justify-between gap-2 shrink-0 border-b border-[#F0B41E]/20">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#F0B41E]/18 border border-[#F0B41E]/40 text-[#F0B41E] flex items-center justify-center shrink-0">
              <AlmondBlossomIcon className="w-5 h-5" filled />
            </div>
            <div className="min-w-0">
              <h2
                id="favorites-modal-title"
                className="font-brand-impact text-base sm:text-lg tracking-wider text-[#FDF7ED] uppercase leading-tight truncate"
              >
                FAVORITOS &amp; PREFERÊNCIAS
              </h2>
              <p className="font-brand-sans text-[11px] text-[#F5EDE3]/80 truncate">
                Seus sabores, restrições e presente de aniversário
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar favoritos"
            className="min-h-[44px] min-w-[44px] bg-transparent text-[#FDF7ED]/85 hover:text-[#F0B41E] flex items-center justify-center active:scale-95 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y [-webkit-overflow-scrolling:touch] p-4 pb-8 space-y-4 font-brand-sans">
          {!isSignedIn && localFavoriteItemIds.length > 0 && (() => {
            const guestDishes = activeDishes.filter((d) =>
              localFavoriteItemIds.includes(d.id)
            );
            const guestPortions = [...activePortions, ...activeBeverages].filter((p) =>
              localFavoriteItemIds.includes(p.id)
            );
            if (guestDishes.length === 0 && guestPortions.length === 0) return null;
            return (
              <section
                id="fav-sec-guest-items"
                className="rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/10 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bookmark className="w-4 h-4 text-[#3E482A] fill-[#3E482A]" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#2D1C15]">
                      Itens Marcados ({guestDishes.length + guestPortions.length})
                    </h3>
                  </div>
                  <span className="text-[10px] font-semibold text-[#6B4D3E]">
                    Salvos neste aparelho
                  </span>
                </div>
                <div className="space-y-2">
                  {guestDishes.map((dish) => {
                    const isDishUnavailable = isItemOutOfStockForShift(
                      dish,
                      getActiveStorefrontShift()
                    );
                    return (
                      <div
                        key={dish.id}
                        className="bg-[#FFFFFF] border border-[#2D1C15]/8 rounded-xl p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={dish.image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="w-10 h-10 rounded-none object-cover shrink-0 bg-[#F8F1E7]"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#2D1C15] truncate">
                              {dish.name}
                            </p>
                            <p className="text-[11px] font-bold text-[#3E482A] font-price">
                              {formatBRL(dish.price)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isDishUnavailable}
                            onClick={() => {
                              if (isDishUnavailable) return;
                              onClose();
                              onOrderFavoriteDish(dish);
                            }}
                            className="min-h-[34px] px-3 rounded-[6px] bg-[#F0B41E] text-[#2D1C15] text-[11px] font-bold uppercase hover:brightness-105 disabled:opacity-45 transition-all"
                          >
                            {isDishUnavailable ? 'Esgotado' : 'Montar'}
                          </button>
                          {onToggleFavoriteItem && (
                            <button
                              type="button"
                              onClick={() => onToggleFavoriteItem(dish.id, dish.name)}
                              aria-label={`Remover ${dish.name} dos favoritos`}
                              className="w-8 h-8 text-[#3E482A] hover:text-[#2D1C15] flex items-center justify-center"
                            >
                              <Bookmark className="w-4 h-4 fill-[#3E482A]" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {guestPortions.map((item) => {
                    const isItemUnavailable = isItemOutOfStockForShift(
                      item,
                      getActiveStorefrontShift()
                    );
                    return (
                      <div
                        key={item.id}
                        className="bg-[#FFFFFF] border border-[#2D1C15]/8 rounded-xl p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#2D1C15] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] font-bold text-[#3E482A] font-price">
                            {formatBRL(item.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isItemUnavailable}
                            onClick={() => {
                              if (!isItemUnavailable) onAddFavoritePortion(item);
                            }}
                            className="min-h-[34px] px-3 rounded-[6px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold uppercase inline-flex items-center gap-1 hover:brightness-110 disabled:opacity-45 transition-all"
                          >
                            {!isItemUnavailable && <Plus className="w-3 h-3" />}
                            <span>{isItemUnavailable ? 'Esgotado' : 'Pedir'}</span>
                          </button>
                          {onToggleFavoriteItem && (
                            <button
                              type="button"
                              onClick={() => onToggleFavoriteItem(item.id, item.name)}
                              aria-label={`Remover ${item.name} dos favoritos`}
                              className="w-8 h-8 text-[#3E482A] hover:text-[#2D1C15] flex items-center justify-center"
                            >
                              <Bookmark className="w-4 h-4 fill-[#3E482A]" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          {!isSignedIn && savedFavoriteOrders.length > 0 && (
            <section
              id="fav-sec-orders"
              className="rounded-2xl bg-[#FDF7ED] border border-[#F0B41E]/45 p-3.5 space-y-2.5 scroll-mt-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#465032] fill-[#465032]" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#2D1C15]">
                    Pedidos Salvos ({savedFavoriteOrders.length})
                  </h3>
                </div>
                <span className="text-[10px] font-bold text-[#6B4D3E]">
                  Repetir em 1 toque
                </span>
              </div>

              <div className="space-y-2">
                {savedFavoriteOrders.map((fav) => (
                  <div
                    key={fav.id}
                    className="rounded-xl bg-white border border-[#2D1C15]/10 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#2D1C15] truncate">
                          {fav.label}
                        </p>
                        <p className="text-[11px] text-[#6B4D3E]">
                          {fav.dishes.length > 0
                            ? `${fav.dishes.length} prato${fav.dishes.length > 1 ? 's' : ''}`
                            : ''}
                          {fav.dishes.length > 0 && fav.portions.length > 0 ? ' • ' : ''}
                          {fav.portions.length > 0
                            ? `${fav.portions.reduce((s, p) => s + p.quantity, 0)} porção/bebida`
                            : ''}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-[#465032] tabular-nums shrink-0">
                        {formatBRL(fav.total)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {onRepeatFavoriteOrder && (
                        <button
                          type="button"
                          onClick={() => onRepeatFavoriteOrder(fav)}
                          className="flex-1 min-h-[36px] rounded-[9px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-bold text-[11px] uppercase flex items-center justify-center gap-1.5 transition-all active:scale-95"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Repetir Pedido</span>
                        </button>
                      )}
                      {onRemoveFavoriteOrder && (
                        <button
                          type="button"
                          onClick={() => onRemoveFavoriteOrder(fav.id)}
                          aria-label={`Remover pedido ${fav.label} dos favoritos`}
                          className="w-9 h-9 rounded-[9px] bg-red-50 hover:bg-red-100 text-red-700 flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {authLoading ? (
            <div className="py-10 text-center space-y-2">
              <Loader2 className="w-7 h-7 text-[#3E482A] animate-spin mx-auto" />
              <p className="text-sm font-semibold text-[#4F362B]">
                Carregando sua conta...
              </p>
            </div>
          ) : !isSignedIn ? (
            /* Sign-in Card: Phone Biometrics OR E-mail */
            <div className="bg-[#FDF7ED] border border-[#2D1C15]/10 rounded-[22px] p-5 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#FFFFFF] border border-[#F0B41E]/50 text-[#465032] flex items-center justify-center mx-auto shadow-2xs">
                <AlmondBlossomIcon className="w-8 h-8" filled />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-brand-impact text-xl text-[#2D1C15] tracking-wide uppercase">
                  SEU ESPAÇO EXCLUSIVO
                </h3>
                <p className="text-xs sm:text-sm text-[#4F362B] leading-relaxed">
                  Entre usando a <strong>biometria do celular</strong> (digital ou Face ID) ou o seu <strong>e-mail</strong> para salvar pratos favoritos, restrições e ganhar o presente de aniversariante!
                </p>
              </div>

              <div className="bg-[#FFFFFF] border border-[#465032]/15 rounded-2xl p-3.5 text-left space-y-2">
                <div className="flex items-start gap-2.5">
                  <Gift className="w-5 h-5 text-[#F0B41E] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#2D1C15] leading-snug">
                    <strong className="text-[#465032]">Aniversariante do dia:</strong> na compra de 1 prato, você ganha <strong>1 Porção + 1 Bebida</strong> de presente!
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <UtensilsCrossed className="w-5 h-5 text-[#465032] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#2D1C15] leading-snug">
                    Suas restrições (como pouco sal ou alergias) vão direto no pedido para a cozinha.
                  </p>
                </div>
              </div>

              {feedback?.type === 'err' && (
                <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 space-y-2">
                  <p>{feedback.text}</p>
                  {(bioNeedsTab || inEmbeddedIframe) && (
                    <a
                      href={standaloneCustomerBioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#3E482A] text-[#FAF6EA] text-[11px] font-extrabold uppercase tracking-wider hover:brightness-110"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                      <span>Abrir em Aba Direta</span>
                    </a>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                {biometricSupported && (
                  <button
                    type="button"
                    onClick={() => void handleBiometricLogin()}
                    disabled={loggingIn || bioBusy}
                    className="btn-quiet-primary w-full h-[46px] px-5 disabled:opacity-60 font-brand-sans flex items-center justify-center gap-2"
                  >
                    <Fingerprint className="w-4 h-4 text-[#F0B41E]" />
                    <span>
                      {bioBusy
                        ? 'Aguardando biometria...'
                        : 'Entrar com Biometria do Celular'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={loggingIn || bioBusy}
                  className="w-full h-[46px] px-5 rounded-[10px] bg-[#FFFFFF] hover:bg-[#F5EDE3] border border-[#2D1C15]/16 text-[#2D1C15] font-extrabold text-xs sm:text-sm uppercase tracking-wide disabled:opacity-60 font-brand-sans flex items-center justify-center gap-2 transition-colors"
                >
                  <LogIn className="w-4 h-4 text-[#465032]" />
                  <span>{loggingIn ? 'Conectando...' : 'Entrar com meu E-mail'}</span>
                </button>

                {biometricSupported && (
                  <div className="pt-1">
                    {!showFirstTimeBioForm ? (
                      <button
                        type="button"
                        onClick={() => setShowFirstTimeBioForm(true)}
                        className="text-xs font-bold text-[#3E482A] hover:underline py-1"
                      >
                        Primeira vez com biometria? Criar acesso rápido neste celular
                      </button>
                    ) : (
                      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-3.5 text-left space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2D1C15]">
                            Criar Acesso com Biometria
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowFirstTimeBioForm(false)}
                            className="text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15]"
                          >
                            Fechar
                          </button>
                        </div>
                        <input
                          type="text"
                          maxLength={80}
                          value={bioQuickName}
                          onChange={(e) => setBioQuickName(e.target.value)}
                          placeholder="Seu nome (ex: Maria Silva)"
                          className="w-full min-h-[42px] rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/15 px-3 text-xs sm:text-sm text-[#2D1C15]"
                        />
                        <input
                          type="email"
                          maxLength={120}
                          value={bioQuickEmail}
                          onChange={(e) => setBioQuickEmail(e.target.value)}
                          placeholder="Seu e-mail (opcional)"
                          className="w-full min-h-[42px] rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/15 px-3 text-xs sm:text-sm text-[#2D1C15]"
                        />
                        {inEmbeddedIframe ? (
                          <a
                            href={standaloneCustomerBioUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full min-h-[44px] px-4 rounded-xl bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2"
                          >
                            <ExternalLink className="w-4 h-4 text-[#F0B41E]" />
                            <span>Abrir em Aba Direta para Ativar Digital</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled={bioBusy}
                            onClick={() => void handleBiometricFirstTimeRegister()}
                            className="w-full min-h-[44px] px-4 rounded-xl bg-[#2D1C15] hover:bg-[#3B261D] disabled:opacity-60 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2"
                          >
                            <Fingerprint className="w-4 h-4 text-[#F0B41E]" />
                            <span>
                              {bioBusy
                                ? 'Aguardando biometria...'
                                : 'Ativar com Digital / Face ID'}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <p className="text-[11px] text-[#6B4D3E] leading-snug">
                Seu acesso fica salvo automaticamente neste aparelho — você continua conectado mesmo ao atualizar a página.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              {/* Signed-in Account Strip */}
              <div className="bg-[#FDF7ED] border border-[#2D1C15]/10 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-full bg-[#3E482A]/12 border border-[#3E482A]/20 text-[#3E482A] flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#2D1C15] truncate">
                      {displayName || user?.displayName || biometricCustomer?.displayName || 'Cliente'}
                    </p>
                    <p className="text-[11px] text-[#6B4D3E] truncate">
                      {activeAccountEmail ? `${activeAccountEmail} · ` : ''}
                      {user ? 'Conectado por E-mail' : 'Conectado por Biometria'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  className="min-h-[34px] px-3 rounded-[8px] bg-[#FFFFFF] border border-[#2D1C15]/14 text-[#4F362B] hover:text-red-700 hover:border-red-300 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair</span>
                </button>
              </div>

              {/* Clean 3-Tab Warm Segmented Bar */}
              <div
                role="tablist"
                aria-label="Seções do espaço do cliente"
                className="grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-[#F4ECE1] border border-[#2D1C15]/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'favoritos'}
                  onClick={() => setActiveTab('favoritos')}
                  className={`min-h-[38px] px-2 rounded-[9px] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-all min-w-0 ${
                    activeTab === 'favoritos'
                      ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
                      : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 shrink-0 ${
                      activeTab === 'favoritos' ? 'text-[#3E482A] fill-[#3E482A]/15' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    Favoritos ({favoriteItemIds.length + savedFavoriteOrders.length})
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'perfil'}
                  onClick={() => setActiveTab('perfil')}
                  className={`min-h-[38px] px-2 rounded-[9px] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-all min-w-0 ${
                    activeTab === 'perfil'
                      ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
                      : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                  }`}
                >
                  <UserIcon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      activeTab === 'perfil' ? 'text-[#3E482A]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">Perfil &amp; Niver</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'sugestao'}
                  onClick={() => setActiveTab('sugestao')}
                  className={`min-h-[38px] px-2 rounded-[9px] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-all min-w-0 ${
                    activeTab === 'sugestao'
                      ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
                      : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                  }`}
                >
                  <UtensilsCrossed
                    className={`w-3.5 h-3.5 shrink-0 ${
                      activeTab === 'sugestao' ? 'text-[#3E482A]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">Sugestão</span>
                </button>
              </div>

              {/* TAB 1: Saved Favorite Orders (when signed in) */}
              {activeTab === 'favoritos' && savedFavoriteOrders.length > 0 && (
                <section
                  id="fav-sec-orders"
                  className="rounded-2xl bg-[#FDF7ED] border border-[#F0B41E]/45 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bookmark className="w-4 h-4 text-[#465032] fill-[#465032]" />
                      <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#2D1C15]">
                        Pedidos Salvos ({savedFavoriteOrders.length})
                      </h3>
                    </div>
                    <span className="text-[10px] font-bold text-[#6B4D3E]">
                      Repetir em 1 toque
                    </span>
                  </div>

                  <div className="space-y-2">
                    {savedFavoriteOrders.map((fav) => (
                      <div
                        key={fav.id}
                        className="rounded-xl bg-white border border-[#2D1C15]/10 p-2.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#2D1C15] truncate">
                              {fav.label}
                            </p>
                            <p className="text-[11px] text-[#6B4D3E]">
                              {fav.dishes.length > 0
                                ? `${fav.dishes.length} prato${fav.dishes.length > 1 ? 's' : ''}`
                                : ''}
                              {fav.dishes.length > 0 && fav.portions.length > 0 ? ' • ' : ''}
                              {fav.portions.length > 0
                                ? `${fav.portions.reduce((s, p) => s + p.quantity, 0)} porção/bebida`
                                : ''}
                            </p>
                          </div>
                          <span className="text-xs font-extrabold text-[#465032] tabular-nums shrink-0">
                            {formatBRL(fav.total)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          {onRepeatFavoriteOrder && (
                            <button
                              type="button"
                              onClick={() => onRepeatFavoriteOrder(fav)}
                              className="flex-1 min-h-[36px] rounded-[9px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-bold text-[11px] uppercase flex items-center justify-center gap-1.5 transition-all active:scale-95"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Repetir Pedido</span>
                            </button>
                          )}
                          {onRemoveFavoriteOrder && (
                            <button
                              type="button"
                              onClick={() => onRemoveFavoriteOrder(fav.id)}
                              aria-label={`Remover pedido ${fav.label} dos favoritos`}
                              className="w-9 h-9 rounded-[9px] bg-red-50 hover:bg-red-100 text-red-700 flex items-center justify-center shrink-0 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* TAB 2: Birthday Benefit Card */}
              {activeTab === 'perfil' && (
              <section
                id="fav-sec-birthday"
                className="rounded-[20px] border border-[#F0B41E]/45 bg-[#FFFDF7] p-3.5 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#F0B41E] text-[#2D1C15] flex items-center justify-center shrink-0">
                    <Gift className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-brand-impact text-sm sm:text-base tracking-wide text-[#2D1C15] uppercase">
                      PRESENTE DE ANIVERSÁRIO
                    </h3>
                    <p className="text-xs text-[#6B4D3E] leading-snug">
                      No dia do seu aniversário, na compra de um prato você ganha <strong>1 Porção + 1 Bebida</strong> grátis!
                    </p>
                  </div>
                </div>

                {/* Day & Month Accessible Selectors */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="fav-birth-day"
                      className="block text-[11px] font-bold text-[#4F362B] uppercase mb-1"
                    >
                      Dia do nascimento
                    </label>
                    <select
                      id="fav-birth-day"
                      value={birthDay}
                      disabled={birthdayLocked}
                      onChange={(e) => setBirthDay(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 px-3 text-sm font-semibold text-[#2D1C15] disabled:bg-[#F5EDE3] disabled:text-[#6B4D3E]"
                    >
                      <option value={0}>Selecione o dia</option>
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          Dia {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="fav-birth-month"
                      className="block text-[11px] font-bold text-[#4F362B] uppercase mb-1"
                    >
                      Mês
                    </label>
                    <select
                      id="fav-birth-month"
                      value={birthMonth}
                      disabled={birthdayLocked}
                      onChange={(e) => setBirthMonth(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 px-3 text-sm font-semibold text-[#2D1C15] disabled:bg-[#F5EDE3] disabled:text-[#6B4D3E]"
                    >
                      <option value={0}>Selecione o mês</option>
                      {MONTHS_PT.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {birthdayLocked && (
                  <p className="text-[11px] text-[#6B4D3E] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#465032] shrink-0" />
                    <span>Data de aniversário confirmada na sua conta.</span>
                  </p>
                )}

                {isDraftBirthdayToday && (
                  <div className="relative overflow-hidden rounded-[14px] bg-[#EAEFE2] border border-[#3E482A]/25 p-3 space-y-2.5">
                    <OliveBranchWatermark />
                    <div className="relative z-10 space-y-2.5">
                    {alreadyClaimedThisYear ? (
                      <p className="text-xs font-bold text-[#465032]">
                        Feliz Aniversário! Seu presente de {currentYear} já foi resgatado com sucesso.
                      </p>
                    ) : dishesInCartCount === 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-[#2D1C15] leading-snug">
                          Feliz Aniversário! Hoje é o seu dia especial. Monte pelo menos <strong>1 prato</strong> para liberar gratuitamente sua porção e sua bebida!
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onGoBuildDish();
                          }}
                          className="btn-quiet-primary w-full h-[46px] px-5 font-brand-sans flex items-center justify-center"
                        >
                          Montar meu prato agora
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <p className="text-xs font-extrabold text-[#465032] uppercase">
                          ✓ Benefício de Aniversariante Liberado (R$ 0,00)
                        </p>
                        <div>
                          <label
                            htmlFor="bday-portion-select"
                            className="block text-[11px] font-bold text-[#2D1C15] mb-1"
                          >
                            1. Escolha sua Porção grátis:
                          </label>
                          <select
                            id="bday-portion-select"
                            value={selectedBirthdayPortionId}
                            onChange={(e) =>
                              onSelectBirthdayGift(e.target.value, selectedBirthdayBeverageId)
                            }
                            className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] border border-[#465032]/30 px-3 text-xs sm:text-sm font-semibold text-[#2D1C15]"
                          >
                            <option value="">Selecione uma porção de presente...</option>
                            {activePortions.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} (Grátis — valor normal {formatBRL(p.price)})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="bday-beverage-select"
                            className="block text-[11px] font-bold text-[#2D1C15] mb-1"
                          >
                            2. Escolha sua Bebida grátis:
                          </label>
                          <select
                            id="bday-beverage-select"
                            value={selectedBirthdayBeverageId}
                            onChange={(e) =>
                              onSelectBirthdayGift(selectedBirthdayPortionId, e.target.value)
                            }
                            className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] border border-[#465032]/30 px-3 text-xs sm:text-sm font-semibold text-[#2D1C15]"
                          >
                            <option value="">Selecione uma bebida de presente...</option>
                            {activeBeverages.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name} (Grátis — valor normal {formatBRL(b.price)})
                              </option>
                            ))}
                          </select>
                        </div>

                        {selectedBirthdayPortionId && selectedBirthdayBeverageId && (
                          <p className="text-[11px] font-bold text-[#465032] flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Brindes aplicados ao seu pedido atual sem custo adicional!</span>
                          </p>
                        )}
                      </div>
                    )}
                    </div>
                  </div>
                )}
              </section>
              )}

              {/* TAB 2: Profile: Name, Phone, Restrictions, Preferences & Notes */}
              {activeTab === 'perfil' && (
              <section
                id="fav-sec-prefs"
                className="space-y-3 bg-[#FDF7ED] border border-[#2D1C15]/8 rounded-[20px] p-3.5"
              >
                <h3 className="font-brand-impact text-sm sm:text-base tracking-wide text-[#2D1C15] uppercase">
                  RESTRIÇÕES, PREFERÊNCIAS & OBSERVAÇÕES
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="fav-name"
                      className="block text-[11px] font-bold text-[#4F362B] uppercase mb-1"
                    >
                      Seu nome
                    </label>
                    <input
                      id="fav-name"
                      type="text"
                      maxLength={120}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Como prefere ser chamado"
                      className="w-full min-h-[42px] rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 px-3 text-sm text-[#2D1C15]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="fav-phone"
                      className="block text-[11px] font-bold text-[#4F362B] uppercase mb-1"
                    >
                      WhatsApp (opcional)
                    </label>
                    <input
                      id="fav-phone"
                      type="tel"
                      inputMode="tel"
                      maxLength={20}
                      value={phone}
                      onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                      placeholder="(21) 99999-9999"
                      className="w-full min-h-[42px] rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 px-3 text-sm text-[#2D1C15] tabular-nums"
                    />
                  </div>
                </div>

                {/* Dietary Restrictions */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="fav-restrictions"
                    className="block text-[11px] font-bold text-[#4F362B] uppercase"
                  >
                    Restrições alimentares ou alergias
                  </label>
                  <textarea
                    id="fav-restrictions"
                    rows={2}
                    maxLength={400}
                    value={restrictions}
                    onChange={(e) => setRestrictions(e.target.value)}
                    placeholder="Ex: Hipertensão (pouco sal), alergia a camarão, intolerância à lactose..."
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 p-2.5 text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                  />
                </div>

                {/* Culinary Preferences */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="fav-preferences"
                    className="block text-[11px] font-bold text-[#4F362B] uppercase"
                  >
                    Preferências de preparo
                  </label>
                  <textarea
                    id="fav-preferences"
                    rows={2}
                    maxLength={400}
                    value={preferences}
                    onChange={(e) => setPreferences(e.target.value)}
                    placeholder="Ex: Carne bem passada, feijão separado, bastante farofa..."
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 p-2.5 text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                  />
                </div>

                {/* Other Relevant Notes */}
                <div className="space-y-1">
                  <label
                    htmlFor="fav-other-notes"
                    className="block text-[11px] font-bold text-[#4F362B] uppercase"
                  >
                    Outras observações relevantes
                  </label>
                  <textarea
                    id="fav-other-notes"
                    rows={2}
                    maxLength={400}
                    value={otherNotes}
                    onChange={(e) => setOtherNotes(e.target.value)}
                    placeholder="Ex: Portão branco, tocar interfone 102, ligar ao chegar..."
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/12 p-2.5 text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                  />
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={includeInOrders}
                    onChange={(e) => setIncludeInOrders(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#465032] rounded"
                  />
                  <span className="text-xs text-[#2D1C15] font-medium leading-snug">
                    Enviar automaticamente minhas restrições e preferências junto com cada pedido.
                  </span>
                </label>
              </section>
              )}

              {/* TAB 2: Phone Biometrics Management Strip for Signed-In Customers */}
              {activeTab === 'perfil' && biometricSupported && (
                <section className="rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/12 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Fingerprint className="w-4 h-4 text-[#3E482A] shrink-0" />
                      <div className="min-w-0">
                        <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#2D1C15] truncate">
                          Biometria do Celular ({bioPasskeys.length})
                        </h3>
                        <p className="text-[11px] text-[#6B4D3E] leading-snug">
                          Entre com digital ou Face ID nas próximas visitas sem digitar nada.
                        </p>
                      </div>
                    </div>
                    {bioLoadingList && (
                      <RefreshCw className="w-3.5 h-3.5 text-[#3E482A] animate-spin shrink-0" />
                    )}
                  </div>

                  {bioSectionMsg && (
                    <div
                      role="status"
                      className={`rounded-xl px-3 py-2 text-[11px] font-bold ${
                        bioSectionMsg.ok
                          ? 'bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A]'
                          : 'bg-red-50 border border-red-200 text-red-800'
                      }`}
                    >
                      {bioSectionMsg.text}
                    </div>
                  )}

                  {inEmbeddedIframe || bioNeedsTab ? (
                    <a
                      href={standaloneCustomerBioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[40px] px-3 rounded-[9px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#F0B41E]" />
                      <span>Abrir em Aba Direta para Ativar Digital</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={bioBusy}
                      onClick={() =>
                        void handleRegisterSignedInBiometric({
                          allowReplace: bioPasskeys.length > 0,
                        })
                      }
                      className="w-full min-h-[40px] px-3 rounded-[9px] bg-[#FAF6EA] hover:bg-[#F3ECDC] border border-[#3E482A]/30 text-[#2D1C15] text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors"
                    >
                      <Fingerprint className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>
                        {bioBusy
                          ? 'Aguardando biometria...'
                          : bioPasskeys.length > 0
                            ? 'Adicionar / Atualizar Biometria neste Celular'
                            : 'Ativar Biometria neste Celular'}
                      </span>
                    </button>
                  )}

                  {bioPasskeys.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-[#2D1C15]/10">
                      {bioPasskeys.map((cred) => (
                        <div
                          key={cred.credentialId}
                          className="flex items-center justify-between gap-2 text-[11px] bg-[#FAF6EA] rounded-lg px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#2D1C15] truncate">
                              {cred.deviceLabel}
                            </p>
                            <p className="text-[10px] text-[#6B4D3E]">
                              Ativada em{' '}
                              {new Date(cred.createdAtMs).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={bioBusy}
                            onClick={() => void handleRemoveSignedInBiometric(cred.credentialId)}
                            aria-label={`Remover biometria de ${cred.deviceLabel}`}
                            className="w-8 h-8 rounded-[8px] text-[#6B4D3E] hover:text-red-700 hover:bg-red-50 flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* TAB 1: Favorites Section (Almond Blossom) */}
              {activeTab === 'favoritos' && (
              <section
                id="fav-sec-items"
                className="space-y-2.5 bg-[#FDF7ED] border border-[#2D1C15]/8 rounded-[20px] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bookmark className="w-4 h-4 text-[#465032] fill-[#465032]" />
                    <h3 className="font-brand-impact text-sm sm:text-base tracking-wide text-[#2D1C15] uppercase">
                      MEUS FAVORITOS ({favoriteItemIds.length})
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCatalogPicker((v) => !v)}
                    className="min-h-[34px] px-3 rounded-[8px] bg-[#FFFFFF] border border-[#2D1C15]/14 text-[#2D1C15] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#F5EDE3] transition-colors"
                  >
                    <span>{showCatalogPicker ? 'Ocultar lista' : 'Escolher do cardápio'}</span>
                    {showCatalogPicker ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {favoriteDishes.length === 0 && favoritePortions.length === 0 ? (
                  <p className="text-xs text-[#6B4D3E]">
                    Você ainda não marcou nenhum item com a bandeirinha. Toque no marcador nos cards do cardápio ou em "Escolher do cardápio" para salvar seus preferidos!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {favoriteDishes.map((dish) => {
                      const isDishUnavailable = isItemOutOfStockForShift(
                        dish,
                        getActiveStorefrontShift()
                      );
                      return (
                        <div
                          key={dish.id}
                          className="bg-[#FFFFFF] border border-[#2D1C15]/8 rounded-2xl p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={dish.image}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="w-11 h-11 rounded-none object-cover shrink-0 bg-[#F8F1E7]"
                            />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-extrabold text-[#2D1C15] truncate">
                                {dish.name}
                              </p>
                              <p className="text-[11px] font-bold text-[#465032] font-price">
                                {formatBRL(dish.price)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isDishUnavailable}
                              onClick={() => {
                                if (isDishUnavailable) return;
                                onClose();
                                onOrderFavoriteDish(dish);
                              }}
                              className="min-h-[34px] px-3 rounded-[8px] bg-[#F0B41E] text-[#2D1C15] text-[11px] font-black uppercase hover:brightness-105 disabled:opacity-45 transition-all"
                            >
                              {isDishUnavailable ? 'Esgotado' : 'Montar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavoriteId(dish.id)}
                              aria-label={`Remover ${dish.name} dos favoritos`}
                              className="w-8 h-8 text-[#465032] flex items-center justify-center hover:text-[#2D1C15] transition-colors"
                            >
                              <Bookmark className="w-4 h-4 fill-[#465032]" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {favoritePortions.map((item) => {
                      const isItemUnavailable = isItemOutOfStockForShift(
                        item,
                        getActiveStorefrontShift()
                      );
                      return (
                        <div
                          key={item.id}
                          className="bg-[#FFFFFF] border border-[#2D1C15]/8 rounded-2xl p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {(() => {
                              const isDrink = item.category === 'bebidas';
                              const isDrinkCutout =
                                isDrink &&
                                isBeverageCutout(item.id, item.subCategory, item.name);
                              const imgSrc = isDrink
                                ? resolveBeverageImage(
                                    item.id,
                                    item.subCategory,
                                    item.image,
                                    item.name
                                  )
                                : item.image;
                              return (
                                <div
                                  className={`w-11 h-11 rounded-none overflow-hidden flex items-center justify-center shrink-0 ${
                                    isDrinkCutout
                                      ? 'bg-[#FFFFFF] border border-[#2D1C15]/8 p-0.5'
                                      : 'bg-[#F8F1E7]'
                                  }`}
                                >
                                  <img
                                    src={imgSrc}
                                    alt={item.name}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    className={`w-full h-full ${
                                      isDrinkCutout ? 'object-contain' : 'object-cover'
                                    }`}
                                  />
                                </div>
                              );
                            })()}
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-extrabold text-[#2D1C15] truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] font-bold text-[#465032] font-price">
                                {formatBRL(item.price)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isItemUnavailable}
                              onClick={() => {
                                if (!isItemUnavailable) onAddFavoritePortion(item);
                              }}
                              className="min-h-[34px] px-3 rounded-[8px] bg-[#3E482A] text-[#FAF6EA] text-[11px] font-black uppercase inline-flex items-center gap-1 hover:brightness-110 disabled:opacity-45 transition-all"
                            >
                              {!isItemUnavailable && <Plus className="w-3 h-3" />}
                              <span>{isItemUnavailable ? 'Esgotado' : 'Pedir'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavoriteId(item.id)}
                              aria-label={`Remover ${item.name} dos favoritos`}
                              className="w-8 h-8 text-[#465032] flex items-center justify-center hover:text-[#2D1C15] transition-colors"
                            >
                              <Bookmark className="w-4 h-4 fill-[#465032]" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {showCatalogPicker && (
                  <div className="pt-2 border-t border-[#2D1C15]/10 space-y-2 max-h-52 overflow-y-auto pr-1">
                    <p className="text-[11px] font-bold text-[#6B4D3E] uppercase">
                      Toque na bandeirinha para salvar nos favoritos:
                    </p>
                    {[...activeDishes, ...activePortions, ...activeBeverages].map(
                      (item) => {
                        const isFav = favoriteItemIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleFavoriteId(item.id)}
                            className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                              isFav
                                ? 'bg-[#EAEFE2] border-[#465032]/30 text-[#2D1C15]'
                                : 'bg-[#FFFFFF] border-[#2D1C15]/10 text-[#4F362B] hover:bg-[#F8F1E7]'
                            }`}
                          >
                            <span className="text-xs font-bold truncate">
                              {item.name}
                            </span>
                            <span className="inline-flex items-center gap-1.5 shrink-0">
                              <span className="text-[11px] font-semibold text-[#6B4D3E] tabular-nums">
                                {formatBRL(item.price)}
                              </span>
                              <Bookmark
                                className={`w-4 h-4 ${
                                  isFav
                                    ? 'text-[#465032] fill-[#465032]'
                                    : 'text-[#6B4D3E]/55'
                                }`}
                              />
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                )}
              </section>
              )}

              {activeTab !== 'sugestao' && feedback && (
                <div
                  role="status"
                  className={`rounded-2xl px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 ${
                    feedback.type === 'ok'
                      ? 'bg-[#EAEFE2] border border-[#465032]/25 text-[#465032]'
                      : 'bg-red-50 border border-red-300 text-red-800'
                  }`}
                >
                  {feedback.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
                  <span>{feedback.text}</span>
                </div>
              )}

              {activeTab !== 'sugestao' && (hasUnsavedChanges || saving) && (
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-quiet-primary w-full h-[46px] px-5 disabled:opacity-60 font-brand-sans flex items-center justify-center gap-2"
                >
                  <Bookmark className="w-4 h-4 text-[#F0B41E] fill-[#F0B41E]" />
                  <span>
                    {saving ? 'Salvando...' : 'Salvar Favoritos e Preferências'}
                  </span>
                </button>
              )}

              {/* TAB 3: Monthly Community Dish Suggestion Space (Shielded: 1 per verified customer/month) */}
              {activeTab === 'sugestao' && (
              <section
                id="fav-sec-suggest"
                className="space-y-3 rounded-[20px] border border-[#3E482A]/30 bg-[#FBF7F0] p-4"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#3E482A] text-[#F0B41E] flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-brand-impact text-sm sm:text-base tracking-wide text-[#2D1C15] uppercase">
                      SUGIRA UM PRATO · PRÊMIO DO MÊS
                    </h3>
                    <p className="text-xs text-[#4F362B] leading-snug">
                      Qual prato você gostaria de ver no cardápio da Farofa? A sugestão escolhida pela nossa cozinha em{' '}
                      <strong>{formatSuggestionCycleLabel(currentCycleKey)}</strong> ganha{' '}
                      <strong>1 Porção Padrão + 1 Bebida Lata 350ml</strong> de presente{' '}
                      <strong>na compra de 1 prato (refeição)</strong>!
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-[#6B4D3E] bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-xl px-3 py-2 leading-snug">
                  Regras simples: <strong>1 sugestão por cliente por mês</strong> · Curadoria feita pela cozinha pensando no padrão e sabor da casa · <strong>Condição do prêmio (igual ao presente de aniversariante):</strong> válido na compra de 1 prato (refeição), em até 7 dias após o aviso no WhatsApp.
                </p>

                {!user ? (
                  <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-3.5 space-y-2.5 text-center">
                    <p className="text-xs text-[#4F362B] leading-relaxed">
                      Para enviar sua sugestão mensal e concorrer ao prêmio (1 por cliente), confirme também o seu <strong>e-mail</strong> em 1 toque.
                    </p>
                    <button
                      type="button"
                      disabled={loggingIn}
                      onClick={() => void handleLogin()}
                      className="w-full min-h-[44px] px-4 rounded-xl bg-[#3E482A] hover:brightness-110 disabled:opacity-60 text-[#FAF6EA] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                    >
                      <LogIn className="w-4 h-4 text-[#F0B41E]" />
                      <span>
                        {loggingIn
                          ? 'Conectando...'
                          : 'Conectar meu E-mail para Participar'}
                      </span>
                    </button>
                  </div>
                ) : currentMonthSuggestion ? (
                  <div className="bg-[#FFFFFF] border border-[#3E482A]/25 rounded-2xl p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                        Sua sugestão de {formatSuggestionCycleLabel(currentMonthSuggestion.cycleKey)}
                      </span>
                      {(() => {
                        const statusMap: Record<
                          DishSuggestionStatus,
                          { label: string; cls: string }
                        > = {
                          pendente: {
                            label: 'Em avaliação pela cozinha',
                            cls: 'bg-[#F8F2EA] text-[#2D1C15] border-[#2D1C15]/15',
                          },
                          destaque: {
                            label: 'Finalista do Mês!',
                            cls: 'bg-[#EEF3EB] text-[#3E482A] border-[#3E482A]/30',
                          },
                          vencedora: {
                            label: 'VENCEDORA · Prêmio Liberado!',
                            cls: 'bg-[#F0B41E] text-[#2D1C15] border-[#2D1C15]/25',
                          },
                          premio_entregue: {
                            label: 'Prêmio Entregue ✓',
                            cls: 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]',
                          },
                          arquivada: {
                            label: 'Recebida no ciclo',
                            cls: 'bg-[#F8F2EA] text-[#6B4D3E] border-[#2D1C15]/10',
                          },
                        };
                        const st = statusMap[currentMonthSuggestion.status];
                        return (
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded border ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        );
                      })()}
                    </div>

                    <p className="text-sm font-extrabold text-[#2D1C15]">
                      {currentMonthSuggestion.dishName}
                    </p>
                    <p className="text-xs text-[#4F362B] leading-relaxed">
                      &ldquo;{currentMonthSuggestion.reason}&rdquo;
                    </p>

                    {currentMonthSuggestion.status === 'vencedora' && (
                      <div className="rounded-xl bg-[#FBF0CE] border border-[#F0B41E] px-3 py-2 text-xs text-[#2D1C15] font-semibold">
                        Parabéns! Na compra de <strong>1 prato (refeição)</strong>, você ganha{' '}
                        <strong>1 Porção Padrão + 1 Bebida Lata 350ml</strong> de presente (mesma regra do aniversariante, válido por 7 dias).
                      </div>
                    )}

                    {currentMonthSuggestion.adminNote && (
                      <div className="rounded-xl bg-[#EEF3EB] border border-[#3E482A]/25 px-3 py-2 text-xs text-[#2D1C15]">
                        <strong className="text-[#3E482A]">Recado da Cozinha:</strong>{' '}
                        {currentMonthSuggestion.adminNote}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="fav-sug-dish"
                          className="block text-[11px] font-bold text-[#4F362B] uppercase mb-1"
                        >
                          Nome do prato sugerido *
                        </label>
                        <input
                          id="fav-sug-dish"
                          type="text"
                          maxLength={100}
                          value={sugDishName}
                          onChange={(e) => setSugDishName(e.target.value)}
                          placeholder="Ex: Baião de Dois com Carne Seca"
                          className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 px-3 text-sm text-[#2D1C15]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="fav-sug-neighborhood"
                          className="block text-[11px] font-bold text-[#4F362B] uppercase mb-1"
                        >
                          Seu bairro (opcional)
                        </label>
                        <input
                          id="fav-sug-neighborhood"
                          type="text"
                          maxLength={100}
                          value={sugNeighborhood}
                          onChange={(e) => setSugNeighborhood(e.target.value)}
                          placeholder="Ex: Madureira, Irajá..."
                          className="w-full min-h-[44px] rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 px-3 text-sm text-[#2D1C15]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="fav-sug-reason"
                        className="block text-[11px] font-bold text-[#4F362B] uppercase mb-1"
                      >
                        Por que esse prato tem a cara da Farofa? *
                      </label>
                      <textarea
                        id="fav-sug-reason"
                        rows={3}
                        maxLength={400}
                        value={sugReason}
                        onChange={(e) => setSugReason(e.target.value)}
                        placeholder="Conte a história, o sabor ou por que você pediria esse prato no almoço..."
                        className="w-full rounded-xl bg-[#FFFFFF] border border-[#2D1C15]/15 p-3 text-xs sm:text-sm text-[#2D1C15] placeholder:text-[#6B4D3E]/60"
                      />
                    </div>

                    {sugFeedback && (
                      <div
                        role="status"
                        className={`rounded-xl px-3 py-2 text-xs font-bold ${
                          sugFeedback.type === 'ok'
                            ? 'bg-[#EEF3EB] border border-[#3E482A]/30 text-[#3E482A]'
                            : 'bg-red-50 border border-red-300 text-red-800'
                        }`}
                      >
                        {sugFeedback.text}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={submittingSuggestion}
                      onClick={() => void handleSubmitDishSuggestion()}
                      className="w-full min-h-[46px] px-4 rounded-[10px] bg-[#2D1C15] hover:bg-[#3B261D] disabled:opacity-55 text-[#FAF6EA] text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                    >
                      <Send className="w-4 h-4 text-[#F0B41E]" />
                      <span>
                        {submittingSuggestion
                          ? 'Enviando sugestão...'
                          : 'Enviar Minha Sugestão do Mês'}
                      </span>
                    </button>
                  </div>
                )}
              </section>
              )}
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
