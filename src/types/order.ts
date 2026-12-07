import type { OrderScheduleMetadata } from '../utils/sundaySchedule';

export type { OrderScheduleMetadata };
export type DishProteinGroup = 'prato-do-dia' | 'bovino' | 'frango' | 'peixe' | 'outro';

export const PROMO_BADGE_MAX_LENGTH = 24;

export const PROMO_BADGE_PRESETS = [
  'PROMOÇÃO',
  'OFERTA DE HOJE',
  'MAIS PEDIDO',
  'NOVIDADE',
  'SÓ HOJE',
  'ESPECIAL',
] as const;

export interface DishOption {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  promoBadge?: string;
  subCategory?: string;
  isSpecial?: boolean;
  active?: boolean;
  quantity?: number;
  sundayQuantity?: number | null;
  lunchDailyLimit?: number;
  sundayDailyLimit?: number;
  sortOrder?: number;
}

export interface RiceOption {
  id: string;
  name: string;
  description?: string;
  emoji: string;
  image?: string;
  active?: boolean;
}

export interface GarnishOption {
  id: string;
  name: string;
  description?: string;
  emoji: string;
  image?: string;
  active?: boolean;
}

export interface AccompanimentOption {
  id: string;
  name: string;
  description?: string;
  emoji: string;
  image: string;
  active?: boolean;
}

export type PortionCategory = 'proteinas' | 'fritas' | 'adicionais' | 'bebidas';

export interface PortionItem {
  id: string;
  name: string;
  description?: string;
  category: PortionCategory;
  subCategory?: string;
  price: number;
  image: string;
  promoBadge?: string;
  emoji: string;
  active?: boolean;
  quantity?: number;
  sundayQuantity?: number | null;
  lunchDailyLimit?: number;
  sundayDailyLimit?: number;
  sortOrder?: number;
}

export interface MenuItemRecord {
  id: string;
  name: string;
  description: string;
  category: 'prato' | 'porcao' | 'bebida';
  subCategory: string;
  price: number;
  image: string;
  promoBadge?: string;
  isSpecial: boolean;
  active: boolean;
  quantity?: number;
  sundayQuantity?: number | null;
  lunchDailyLimit?: number;
  sundayDailyLimit?: number;
  sortOrder: number;
  imageUpdatedAt?: unknown;
  imageUpdatedByUid?: string;
  imageUpdatedByName?: string;
  imageUpdatedByEmail?: string;
  updatedAt?: unknown;
}

export interface AssembledDish {
  uid: string;
  dish: DishOption;
  rice: RiceOption;
  garnish: GarnishOption;
  accompaniments: AccompanimentOption[];
  notes: string;
}

export interface SelectedPortion {
  item: PortionItem;
  quantity: number;
}

export type CutleryChoice = 'sim' | 'nao' | null;
export type ServiceType = 'entregar' | 'retirar' | null;
export type PaymentMethod = 'pix' | 'dinheiro' | 'cartao' | null;
export type CardSubType = 'credito' | 'debito' | 'voucher' | null;

export type OrderStatus = 'em_aberto' | 'finalizado';

export type OrderWorkflowStatus =
  | 'recebido'
  | 'em_preparo'
  | 'pronto'
  | 'saiu_entrega'
  | 'entregue'
  | 'cancelado';

export type OrderSource = 'online' | 'whatsapp' | 'balcao';

export type PixVerificationStatus =
  | 'aguardando_confirmacao'
  | 'confirmado_gateway'
  | 'confirmado_comprovante'
  | 'confirmado_manual'
  | 'divergente';

export interface CompletedOrder {
  id?: string;
  orderNumber: string;
  createdAt: string;
  createdAtMs?: number;
  updatedAt?: unknown;
  dateKey?: string;
  status: OrderStatus;
  workflowStatus?: OrderWorkflowStatus;
  statusLabel: string;
  source?: OrderSource;
  customerUid?: string;
  customerName: string;
  customerPhone?: string;
  serviceType: 'entregar' | 'retirar';
  zoneId?: string;
  locationId?: string;
  address: {
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    deliveryNotes: string;
  };
  dishes: AssembledDish[];
  portions: SelectedPortion[];
  beverages?: SelectedPortion[];
  portionsNotes: string;
  cutlery: 'sim' | 'nao';
  paymentMethod: 'pix' | 'dinheiro' | 'cartao';
  pixPaid: boolean;
  paymentConfirmed?: boolean;
  pixVerificationStatus?: PixVerificationStatus;
  pixGatewayProvider?: string;
  pixGatewayPaymentId?: string;
  pixEndToEndId?: string;
  pixVerifiedAmount?: number;
  pixVerifiedAtMs?: number;
  pixVerificationMessage?: string;
  pixPayerName?: string;
  needsChange: boolean | null;
  changeFor: string;
  changeAmount?: number | null;
  cardSubType: CardSubType;
  itemsTotal: number;
  deliveryFee: number;
  deliveryFeeRule?:
    | 'taxa_individual'
    | 'taxa_padrao_bairro'
    | 'cadastro_inicial'
    | 'nao_cadastrado'
    | 'retirada'
    | 'isencao_cliente'
    | 'taxa_personalizada'
    | 'entrega_compartilhada';
  deliveryFeeSnapshotLabel?: string;
  deliveryFeeLocked?: boolean;
  sharedDeliveryBatchId?: string;
  sharedDeliveryCompanyName?: string;
  sharedDeliverySector?: string;
  sharedDeliveryRole?: 'organizador' | 'participante';
  couponCode?: string;
  discountAmount?: number;
  total: number;
  whatsappSent?: boolean;
  whatsappSentAtMs?: number;
  confirmedByTeam?: boolean;
  stockDeducted?: boolean;
  stockRestored?: boolean;
  courierId?: string;
  courierName?: string;
  outForDeliveryAtMs?: number;
  deliveredAtMs?: number;
  deliveryDurationMinutes?: number;
  latestTeamNotice?: string;
  latestTeamNoticeAtMs?: number;
  birthdayBenefitApplied?: boolean;
  birthdayGiftPortionName?: string;
  birthdayGiftBeverageName?: string;
  customerPreferencesNote?: string;
  schedule?: OrderScheduleMetadata;
  isTestOrder?: boolean;
}

export interface CustomerProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  birthDay: number;
  birthMonth: number;
  restrictions: string;
  preferences: string;
  otherNotes: string;
  favoriteItemIds: string[];
  includeInOrders: boolean;
  birthdayGiftClaimedYear: number;
}

export interface SavedFavoriteOrder {
  id: string;
  label: string;
  savedAtMs: number;
  dishes: AssembledDish[];
  portions: SelectedPortion[];
  portionsNotes: string;
  total: number;
}

export type DishSuggestionStatus =
  | 'pendente'
  | 'destaque'
  | 'vencedora'
  | 'premio_entregue'
  | 'arquivada';

export interface DishSuggestion {
  id: string;
  cycleKey: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  neighborhood?: string;
  dishName: string;
  reason: string;
  status: DishSuggestionStatus;
  adminNote?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface PromoCoupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  minSubtotal: number;
  serviceRestriction: 'all' | 'entregar' | 'retirar';
  validUntilHour?: string;
  active: boolean;
}

export interface StoreSettings {
  storeName: string;
  subtitle: string;
  logoUrl: string;
  address: string;
  whatsapp: string;
  whatsappDigits: string;
  instagram: string;
  hours: string;
  pixKey: string;
  pixHolder: string;
  pixBank: string;
  pixEnabled?: boolean;
  defaultDeliveryFee: number;
  dailyCapacityTarget: number;
  ownerPhone?: string;
  ownerEmails?: string[];
  staffJobTitles?: string[];
  blockScreenCapture?: boolean;
  publicAppUrl?: string;
  promoCoupons?: PromoCoupon[];
  sharedDeliveryConfig?: SharedDeliveryConfig;
}

export type SharedDeliveryFeeMode =
  | 'taxa_colaborativa_fixa'
  | 'organizador_paga_colegas_gratis'
  | 'gratis_por_meta';

export type SharedDeliveryBatchStatus =
  | 'aberto'
  | 'fechado'
  | 'em_rota'
  | 'concluido'
  | 'cancelado';

export interface SharedDeliveryPartnerCompany {
  id: string;
  name: string;
  zoneId: string;
  locationId?: string;
  neighborhood: string;
  street: string;
  number: string;
  reference?: string;
  feeMode?: SharedDeliveryFeeMode;
  collaborativeFee?: number | null;
  freeGoalMinParticipants?: number | null;
  cutoffHour: string;
  deliverySlotLabel: string;
  maxDishesPerBatch: number;
  active: boolean;
}

export interface SharedDeliveryConfig {
  enabled: boolean;
  allowOnDemandRooms: boolean;
  allowPartnerCompanies: boolean;
  defaultFeeMode: SharedDeliveryFeeMode;
  defaultCollaborativeFee: number;
  defaultFreeGoalMinParticipants: number;
  defaultWindowMinutes: number;
  defaultMaxDishesPerBatch: number;
  partnerCompanies: SharedDeliveryPartnerCompany[];
}

export interface SharedDeliveryBatchRecord {
  id: string;
  mode: 'on_demand' | 'partner_company';
  partnerCompanyId?: string;
  companyLabel: string;
  zoneId: string;
  locationId?: string;
  neighborhood: string;
  street: string;
  number: string;
  reference?: string;
  organizerFirstName: string;
  organizerUid: string;
  feeMode: SharedDeliveryFeeMode;
  baseZoneFee: number;
  collaborativeFee: number;
  freeGoalMinParticipants: number;
  maxDishes: number;
  participantsCount: number;
  dishesCount: number;
  closesAtMs: number;
  cutoffLabel: string;
  status: SharedDeliveryBatchStatus;
  dateKey: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type DeliveryServiceMode = 'normal' | 'ponto_encontro' | 'nao_atendida';

export interface DeliveryZone {
  id: string;
  neighborhood: string;
  streets: string;
  fee: number;
  freeDeliveryMinSubtotal?: number;
  estimatedMinutes: number;
  serviceMode?: DeliveryServiceMode;
  courierGuidance?: string;
  active: boolean;
  updatedAtMs?: number;
  updatedByUid?: string;
  updatedByName?: string;
  updatedByEmail?: string;
}

export type DeliveryLocationType =
  | 'rua'
  | 'beco'
  | 'travessa'
  | 'avenida'
  | 'praca'
  | 'comunidade'
  | 'conjunto'
  | 'empresa'
  | 'outro';

export interface ComplexSectionConfig {
  label: string;
  blocks: number[];
}

export interface ComplexStaircaseConfig {
  label: string;
  floors: number;
  unitSuffixes: number[];
}

export interface ComplexStructureConfig {
  officialNumbers?: string[];
  sections?: ComplexSectionConfig[];
  staircases?: ComplexStaircaseConfig[];
  floors?: number;
  structureNote?: string;
}

export interface DeliveryLocation {
  id: string;
  zoneId: string;
  neighborhood: string;
  name: string;
  reference: string;
  ceps?: string[];
  aliases?: string[];
  defaultNumber?: string;
  complexStructure?: ComplexStructureConfig;
  locationType: DeliveryLocationType;
  classification?: string;
  subClassification?: string;
  subSectors?: string[];
  serviceMode?: DeliveryServiceMode;
  courierGuidance?: string;
  usesZoneDefaultFee: boolean;
  individualFee: number | null;
  effectiveFee: number;
  active: boolean;
  reviewPending?: boolean;
  reviewNote?: string;
  updatedAt?: unknown;
  updatedAtMs?: number;
  updatedByUid?: string;
  updatedByName?: string;
  updatedByEmail?: string;
}

export type CustomerDeliveryBenefitMode =
  | 'isento'
  | 'taxa_fixa'
  | 'desconto_taxa'
  | 'desconto_pedido';

export interface DeliveryFeeOverride {
  id: string;
  customerName: string;
  customerPhone: string;
  phoneDigits: string;
  tokenHash: string;
  mode: CustomerDeliveryBenefitMode;
  value: number;
  reason?: string;
  active: boolean;
  updatedAtMs?: number;
  updatedByUid?: string;
  updatedByName?: string;
  updatedByEmail?: string;
}

export interface DeliveryBenefitToken {
  id: string;
  mode: CustomerDeliveryBenefitMode;
  value: number;
  label?: string;
  active: boolean;
}

export type FeeAuditAction =
  | 'criacao_bairro'
  | 'edicao_bairro'
  | 'taxa_padrao_bairro'
  | 'criacao_local'
  | 'edicao_local'
  | 'taxa_individual'
  | 'retorno_padrao'
  | 'lote_padrao'
  | 'importacao_planilha';

export interface DeliveryFeeAuditLog {
  id: string;
  targetType: 'bairro' | 'local' | 'lote';
  targetId: string;
  targetName: string;
  neighborhood: string;
  action: FeeAuditAction;
  previousFee: number | null;
  newFee: number;
  previousRule?: 'padrao' | 'individual' | 'nenhuma';
  newRule?: 'padrao' | 'individual';
  affectedLocationsCount?: number;
  note?: string;
  changedByUid: string;
  changedByName: string;
  changedByEmail: string;
  changedAtMs: number;
}

export type StaffRole = 'admin' | 'funcionario';
export type HolderSignatureMode = 'caneta_impressa' | 'desenhada';

export interface StaffMember {
  uid: string;
  email: string;
  additionalEmails?: string[];
  phone?: string;
  additionalPhones?: string[];
  loginPasswordEnabled?: boolean;
  name: string;
  role: StaffRole;
  jobTitle: string;
  additionalJobTitles?: string[];
  canOrders: boolean;
  canKitchen: boolean;
  canDelivery: boolean;
  canFinance: boolean;
  active: boolean;
  hasCnh?: boolean;
  photoUrl?: string;
  plate?: string;
  rg?: string;
  cpf?: string;
  cnh?: string;
  cnhCategory?: string;
  cnhValidity?: string;
  cnhFirstLicense?: string;
  cnhObservations?: string;
  signatureName?: string;
  holderSignatureMode?: HolderSignatureMode;
  holderSignatureDataUrl?: string;
  credentialIssuedAt?: string;
  credentialLastPrintedAt?: string;
  credentialRevoked?: boolean;
  credentialRevokedAt?: string;
}

export interface StaffInvite {
  email: string;
  additionalEmails?: string[];
  phone?: string;
  additionalPhones?: string[];
  name: string;
  role: StaffRole;
  jobTitle: string;
  additionalJobTitles?: string[];
  canOrders: boolean;
  canKitchen: boolean;
  canDelivery: boolean;
  canFinance: boolean;
  active: boolean;
}

export type CourierStatus = 'disponivel' | 'em_rota' | 'folga';

export interface Courier {
  id: string;
  name: string;
  email?: string;
  additionalEmails?: string[];
  phone: string;
  additionalPhones?: string[];
  loginPasswordEnabled?: boolean;
  plate: string;
  status: CourierStatus;
  active: boolean;
  hasCnh?: boolean;
  jobTitle?: string;
  additionalJobTitles?: string[];
  photoUrl?: string;
  rg?: string;
  cpf?: string;
  cnh?: string;
  cnhCategory?: string;
  cnhValidity?: string;
  cnhFirstLicense?: string;
  cnhObservations?: string;
  signatureName?: string;
  holderSignatureMode?: HolderSignatureMode;
  holderSignatureDataUrl?: string;
  credentialIssuedAt?: string;
  credentialLastPrintedAt?: string;
  credentialRevoked?: boolean;
  credentialRevokedAt?: string;
}

export interface DeveloperCredentialRecord {
  id: string;
  name: string;
  jobTitle: string;
  additionalJobTitles?: string[];
  email?: string;
  additionalEmails?: string[];
  phone?: string;
  additionalPhones?: string[];
  plate?: string;
  hasCnh?: boolean;
  photoUrl?: string;
  rg?: string;
  cpf?: string;
  cnh?: string;
  cnhCategory?: string;
  cnhValidity?: string;
  cnhFirstLicense?: string;
  cnhObservations?: string;
  signatureName?: string;
  holderSignatureMode?: HolderSignatureMode;
  holderSignatureDataUrl?: string;
  credentialIssuedAt?: string;
  credentialLastPrintedAt?: string;
  credentialRevoked?: boolean;
  credentialRevokedAt?: string;
  active: boolean;
  updatedAtMs?: number;
}

export type OfficialCredentialTier =
  | 'entregador'
  | 'funcionario'
  | 'admin'
  | 'desenvolvedor';

export interface OfficialCredentialRecord {
  id: string;
  name: string;
  jobTitle: string;
  additionalJobTitles?: string[];
  tier: OfficialCredentialTier;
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
  holderSignatureMode?: HolderSignatureMode;
  holderSignatureDataUrl?: string;
  credentialIssuedAt?: string;
  credentialLastPrintedAt?: string;
  credentialRevoked?: boolean;
  credentialRevokedAt?: string;
  active: boolean;
  updatedAtMs?: number;
}

export type PaymentScheduleStatus = 'pago' | 'pendente' | 'agendado';
export type PaymentRecurrence = 'unico' | 'semanal' | 'quinzenal' | 'mensal';

export interface FinancialEntry {
  id: string;
  type: 'entrada' | 'saida';
  category: string;
  description: string;
  amount: number;
  paymentMethod: 'pix' | 'dinheiro' | 'cartao' | 'outro';
  orderNumber?: string;
  dateKey: string;
  paymentStatus?: PaymentScheduleStatus;
  dueDate?: string;
  paidDateKey?: string;
  payeeName?: string;
  recurrence?: PaymentRecurrence;
  notes?: string;
  createdByUid: string;
  createdAtMs?: number;
}

export type ScheduleFrequency = 'semanal' | 'quinzenal' | 'mensal';

export interface PratoDiaSchedule {
  id: string;
  title: string;
  description: string;
  price: number;
  image: string;
  promoBadge?: string;
  frequency: ScheduleFrequency;
  startDate: string;
  endDate: string;
  daysOfWeek: number[];
  active: boolean;
  sortOrder: number;
  libraryDishId?: string;
  updatedAtMs?: number;
}

export interface PratoDiaLibraryItem {
  id: string;
  title: string;
  description: string;
  price: number;
  image: string;
  promoBadge?: string;
  preferredWeekday?: number | null;
  timesUsed: number;
  lastUsedDateKey?: string;
  publishedDates?: string[];
  updatedAtMs?: number;
}

export interface CustomCheckoutField {
  id: string;
  step: 'dados' | 'atendimento';
  label: string;
  placeholder: string;
  required: boolean;
  active: boolean;
}

export interface MarqueeScheduleConfig {
  enabled: boolean;
  daysOfWeek: number[]; // 0=Dom, 1=Seg, ..., 5=Sex, 6=Sáb
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  promoPhrase?: string;
}

export type PresentationCoverId =
  | 'parmegiana'
  | 'feijoada'
  | 'peixe'
  | 'duas'
  | 'bife';

export interface SiteCmsSections {
  presentationCoverId?: PresentationCoverId;
  storefrontBackdropId?: string;
  presentationSlogan: string;
  presentationCtaLabel: string;
  showMarquees?: boolean;
  marqueeSchedule?: MarqueeScheduleConfig;
  topMarqueePhrases: string[];
  bottomMarqueePhrases: string[];
  menuTitle: string;
  menuSubtitle: string;
  menuAlmocoEyebrow: string;
  menuAlmocoTitle: string;
  menuAlmocoSubtitle: string;
  menuPorcoesEyebrow: string;
  menuPorcoesTitle: string;
  menuPorcoesSubtitle: string;
  menuBebidasTitle: string;
  menuBebidasSubtitle: string;
  pratosTitle: string;
  pratosSubtitle: string;
  pratoDoDiaBadge: string;
  bovinoCarouselTitle: string;
  frangoCarouselTitle: string;
  peixeCarouselTitle: string;
  outrosCarouselTitle: string;
  arrozTitle: string;
  arrozSubtitle: string;
  guarnicaoTitle: string;
  guarnicaoSubtitle: string;
  acompanhamentosTitle: string;
  acompanhamentosSubtitle: string;
  acompanhamentosNotesLabel: string;
  acompanhamentosNotesPlaceholder: string;
  acompanhamentosConfirmLabel: string;
  porcoesTitle: string;
  bebidasTitle: string;
  porcoesSubtitle: string;
  porcoesNotesLabel: string;
  porcoesNotesPlaceholder: string;
  reviewTitle: string;
  reviewSubtitle: string;
  checkoutTitle: string;
  checkoutSubtitle: string;
  cutleryQuestion: string;
  cutleryHelper: string;
  cutleryYesLabel: string;
  cutleryNoLabel: string;
  customerTitle: string;
  customerSubtitle: string;
  customerNameLabel: string;
  customerNamePlaceholder: string;
  customerPhoneLabel: string;
  customerPhonePlaceholder: string;
  serviceTitle: string;
  deliveryLabel: string;
  pickupLabel: string;
  paymentTitle: string;
}

export interface SiteCmsConfig {
  sections: SiteCmsSections;
  riceOptions: RiceOption[];
  garnishOptions: GarnishOption[];
  accompanimentOptions: AccompanimentOption[];
  customFields: CustomCheckoutField[];
  updatedAtMs?: number;
}

export interface StoreNotification {
  id: string;
  type: 'order_success' | 'stock_warning';
  title: string;
  message: string;
  orderNumber?: string;
  items?: string[];
  createdAtMs: number;
}

export type DeveloperVaultCategory =
  | 'nota_tecnica'
  | 'changelog'
  | 'seguranca'
  | 'runbook';

export interface DeveloperVaultEntry {
  id: string;
  title: string;
  category: DeveloperVaultCategory;
  content: string;
  versionTag?: string;
  pinned: boolean;
  updatedByUid?: string;
  updatedByEmail: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface DeveloperRuntimeConfig {
  maintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  subscriptionSuspended?: boolean;
  subscriptionNotice?: string;
  enableVoiceAssistant: boolean;
  enablePixReceiptValidation: boolean;
  enableBirthdayBenefit: boolean;
  enableConfetti: boolean;
  enableOrderSoundFx: boolean;
  blockScreenCapture?: boolean;
  appVersion: string;
  updatedByEmail: string;
  updatedAtMs?: number;
}

export type SupplyCategory =
  | 'armazem'
  | 'horta'
  | 'proteinas'
  | 'descartaveis'
  | 'limpeza'
  | 'outros';

export interface SupplyItem {
  id: string;
  name: string;
  category: SupplyCategory;
  subGroup?: string;
  unit: string;
  currentStock: number;
  minStock: number;
  supplier?: string;
  lastPrice?: number;
  notes?: string;
  active: boolean;
  sortOrder?: number;
  updatedAtMs?: number;
}

export interface CommunityWinnerShowcase {
  active: boolean;
  dishName: string;
  firstName: string;
  neighborhood?: string;
  cycleKey: string;
  suggestionId?: string;
  updatedAtMs?: number;
}

export type TeamNoticeCategory =
  | 'conferencia'
  | 'operacao'
  | 'caixa'
  | 'entrega'
  | 'aviso';

export interface TeamNotice {
  id: string;
  category: TeamNoticeCategory;
  text: string;
  authorUid: string;
  authorName: string;
  authorRole: 'admin' | 'funcionario';
  pinned: boolean;
  ackedByUids: string[];
  ackedByNames: string[];
  targetMode?: 'all' | 'direct';
  targetUids?: string[];
  targetNames?: string[];
  dateKey: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type ScreenId =
  | 'presentation'
  | 'menu_main'
  | 'almoco_pratos'
  | 'almoco_arroz'
  | 'almoco_guarnicao'
  | 'almoco_acompanhamentos'
  | 'porcoes'
  | 'bebidas'
  | 'pos_selecao'
  | 'finalize_pedido'
  | 'resumo_pedido'
  | 'pedido_confirmado'
  | 'meus_pedidos'
  | 'gestao'
  | 'desenvolvedor'
  | 'verificar_credencial';
