import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  BellRing,
  Bookmark,
  Briefcase,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Copy,
  CreditCard,
  Edit3,
  Home,
  Leaf,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  QrCode,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { MotorcycleIcon } from '../MotorcycleIcon';
import { ComplexUnitSelector } from '../ComplexUnitSelector';
import {
  AssembledDish,
  CardSubType,
  CompletedOrder,
  CustomCheckoutField,
  CutleryChoice,
  DeliveryBenefitToken,
  DeliveryLocation,
  DeliveryZone,
  PaymentMethod,
  PixVerificationStatus,
  SelectedPortion,
  ServiceType,
  SharedDeliveryBatchRecord,
  SharedDeliveryConfig,
  SiteCmsSections,
  StoreSettings,
} from '../../types/order';
import {
  resolveSharedDeliveryFee,
  sanitizeSharedDeliveryConfig,
} from '../../utils/sharedDelivery';
import {
  SharedDeliveryCheckoutBox,
  SharedDeliveryPostOrderCard,
} from '../SharedDeliveryCheckoutBox';
import { formatBRL, normalizeWhatsappDigitsForWaMe } from '../../data/catalog';
import { formatQuickNoticeTime } from '../../utils/quickOrderNotices';
import { DEFAULT_CMS_SECTIONS } from '../../data/siteCms';
import {
  computeEffectiveFee,
  matchDeliveryLocations,
  matchDeliveryZones,
  normalizeTextKey,
  resolveEffectiveServiceMode,
} from '../../data/deliveryCatalog';
import {
  extractCepDigits,
  formatCepDisplay,
  isExactCepQuery,
  lookupBrazilianCep,
} from '../../utils/cepLookup';
import type { SavedFavoriteAddress } from '../../data/favoriteAddresses';
import { ChalkboardBox, StepHeaderBar } from '../WoodUI';
import { QrCodePix } from '../QrCodePix';
import { OliveBranchWatermark } from '../OliveBranchWatermark';
import {
  frameAndHighlightElement,
  frameScreenTop,
} from '../../utils/uiAutomation';
import {
  formatWhatsappDishName,
  formatWhatsappPortionName,
} from '../../utils/whatsappFormatter';
import { PixVerificationResult } from '../../services/pixVerificationService';
import {
  MONDAY_OPENING_SLOTS,
  buildOffHoursScheduleMetadata,
  getStoreOperatingStatus,
} from '../../utils/sundaySchedule';
import { matchesMultiKeywordText } from '../../utils/smartSearchEngine';
import { SundayScheduleBanner } from '../SundayScheduleBanner';
import { PWAInstallButton } from '../PWAInstallButton';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import {
  evaluatePromoCoupon,
  normalizeCouponCode,
} from '../../utils/promoCoupons';
import { applyDeliveryBenefitToPricing } from '../../utils/deliveryBenefits';

export const UNCONFIRMED_ORDER_TTL_MS = 3 * 60 * 60 * 1000;

export function formatRemainingOrderExpiration(createdAtMs?: number): string | null {
  if (!createdAtMs) return null;
  const remainingMs = createdAtMs + UNCONFIRMED_ORDER_TTL_MS - Date.now();
  if (remainingMs <= 0) return 'Expirando em breve';
  const totalMinutes = Math.ceil(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

export type CheckoutStepId = 'talheres' | 'dados' | 'atendimento' | 'pagamento';

export interface CheckoutFormState {
  cutlery: CutleryChoice;
  customerName: string;
  customerPhone: string;
  serviceType: ServiceType;
  zoneId: string;
  locationId: string;
  street: string;
  number: string;
  complement: string;
  reference: string;
  neighborhood: string;
  deliveryNotes: string;
  paymentMethod: PaymentMethod;
  pixPaid: boolean;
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
  cardSubType: CardSubType;
  customFieldValues?: Record<string, string>;
  isScheduledForMonday?: boolean;
  sundaySlotId?: string;
  couponCode?: string;
  isTestOrder?: boolean;
  sharedDeliveryMode?: 'none' | 'create_room' | 'join_batch' | 'partner_company';
  sharedDeliveryBatchId?: string;
  sharedDeliveryPartnerCompanyId?: string;
  sharedDeliveryCompanyName?: string;
  sharedDeliverySector?: string;
}

export function isCheckoutPixVerifiedForTotal(
  form: CheckoutFormState,
  totalDue: number
): boolean {
  if (form.paymentMethod !== 'pix' || !form.pixPaid) return false;
  if (
    form.pixVerificationStatus !== 'confirmado_gateway' &&
    form.pixVerificationStatus !== 'confirmado_comprovante' &&
    form.pixVerificationStatus !== 'confirmado_manual'
  ) {
    return false;
  }
  if (typeof form.pixVerifiedAmount === 'number' && totalDue > 0) {
    return form.pixVerifiedAmount + 0.05 >= totalDue;
  }
  return true;
}

export interface DeliveryFeeResolution {
  status: 'pickup' | 'calculated' | 'initial_zero' | 'unregistered';
  fee: number;
  rule:
    | 'taxa_individual'
    | 'taxa_padrao_bairro'
    | 'cadastro_inicial'
    | 'nao_cadastrado'
    | 'retirada'
    | 'isencao_cliente'
    | 'taxa_personalizada'
    | 'entrega_compartilhada';
  ruleLabel: string;
  snapshotLabel: string;
  freeDeliveryApplied?: boolean;
  freeDeliveryThreshold?: number;
  remainingForFreeDelivery?: number;
  originalFeeBeforeFree?: number;
  neighborhoodName?: string;
  customerBenefitApplied?: boolean;
  customerBenefitLabel?: string;
  customerOrderDiscount?: number;
}

export function formatPhoneBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function parseCurrencyInput(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }
  const num = Number(normalized);
  if (!Number.isFinite(num)) return null;
  return Number(num.toFixed(2));
}

export function calculateCashChange(
  changeForRaw: string,
  totalDue: number
): {
  valid: boolean;
  paidValue: number | null;
  changeAmount: number | null;
  error?: string;
} {
  const paidValue = parseCurrencyInput(changeForRaw);
  if (paidValue === null || paidValue <= 0) {
    return {
      valid: false,
      paidValue: null,
      changeAmount: null,
      error: 'Informe um valor válido em "Troco para R$".',
    };
  }
  if (paidValue < totalDue) {
    return {
      valid: false,
      paidValue,
      changeAmount: null,
      error: `O valor informado (${formatBRL(paidValue)}) não pode ser inferior ao total do pedido (${formatBRL(totalDue)}).`,
    };
  }
  return {
    valid: true,
    paidValue,
    changeAmount: Math.max(0, Number((paidValue - totalDue).toFixed(2))),
  };
}

export function getSuggestedCashBills(totalDue: number): number[] {
  const safeTotal = Math.max(0, totalDue);
  const candidates = new Set<number>();
  const standardBills = [20, 50, 100, 200];

  for (const bill of standardBills) {
    if (bill > safeTotal) {
      candidates.add(bill);
    }
  }

  let stepCandidate = Math.ceil((safeTotal + 0.01) / 50) * 50;
  if (stepCandidate <= safeTotal) stepCandidate += 50;
  while (candidates.size < 3) {
    candidates.add(stepCandidate);
    stepCandidate += 50;
  }

  return Array.from(candidates)
    .sort((a, b) => a - b)
    .slice(0, 3);
}

const LAST_ORDER_STORAGE_KEY = 'farofa_suburbana_orders_v1';

function readLastCompletedOrder(): CompletedOrder | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompletedOrder[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed[0] || null;
  } catch {
    return null;
  }
}

export function resolveDeliveryFeeInfo(
  form: CheckoutFormState,
  deliveryZones: DeliveryZone[],
  deliveryLocations: DeliveryLocation[],
  itemsSubtotal?: number,
  customerBenefit?: DeliveryBenefitToken | null,
  sharedDeliveryContext?: {
    config?: SharedDeliveryConfig;
    activeBatch?: SharedDeliveryBatchRecord | null;
  }
): DeliveryFeeResolution {
  const applyCustomerOrderDiscountOnly = (
    base: DeliveryFeeResolution
  ): DeliveryFeeResolution => {
    if (!customerBenefit || !customerBenefit.active) return base;
    if (customerBenefit.mode !== 'desconto_pedido') return base;
    const applied = applyDeliveryBenefitToPricing({
      baseDeliveryFee: base.fee,
      itemsSubtotal: itemsSubtotal || 0,
      serviceType: form.serviceType,
      benefit: customerBenefit,
    });
    if (!applied.applied) return base;
    return {
      ...base,
      customerBenefitApplied: true,
      customerBenefitLabel: applied.badgeLabel,
      customerOrderDiscount: applied.orderDiscount,
    };
  };

  if (form.serviceType !== 'entregar') {
    return applyCustomerOrderDiscountOnly({
      status: 'pickup',
      fee: 0,
      rule: 'retirada',
      ruleLabel: 'Retirada na loja',
      snapshotLabel: 'Retirada na loja',
    });
  }

  let baseResult: DeliveryFeeResolution = {
    status: 'unregistered',
    fee: 0,
    rule: 'nao_cadastrado',
    ruleLabel:
      'Endereço ainda não cadastrado. A taxa de entrega será informada pela equipe.',
    snapshotLabel: 'Endereço não cadastrado — taxa a informar pela equipe',
  };

  if (
    form.zoneId &&
    form.zoneId !== 'outro' &&
    form.locationId &&
    form.locationId !== 'outro'
  ) {
    const matchedLoc = deliveryLocations.find(
      (l) => l.active && l.id === form.locationId
    );
    if (matchedLoc) {
      const parentZone = deliveryZones.find((z) => z.id === matchedLoc.zoneId);
      const eff = computeEffectiveFee(matchedLoc, parentZone);
      const neighborhoodName = parentZone?.neighborhood || matchedLoc.neighborhood;
      const freeMin =
        typeof parentZone?.freeDeliveryMinSubtotal === 'number' &&
        parentZone.freeDeliveryMinSubtotal > 0
          ? parentZone.freeDeliveryMinSubtotal
          : undefined;

      const hasExplicitZeroFee =
        !matchedLoc.usesZoneDefaultFee &&
        matchedLoc.individualFee !== null &&
        Number(matchedLoc.individualFee) === 0;

      if (eff <= 0 && hasExplicitZeroFee) {
        baseResult = {
          status: 'calculated',
          fee: 0,
          rule: 'taxa_individual',
          ruleLabel: `Entrega local (${matchedLoc.name})`,
          snapshotLabel: `${matchedLoc.neighborhood} • ${matchedLoc.name} — Entrega local R$ 0,00`,
          freeDeliveryApplied: true,
          neighborhoodName,
        };
      } else if (eff <= 0) {
        baseResult = {
          status: 'initial_zero',
          fee: 0,
          rule: 'cadastro_inicial',
          ruleLabel:
            'Taxa aguardando definição pela equipe (cadastro inicial R$ 0,00 — não representa gratuidade).',
          snapshotLabel: `${matchedLoc.neighborhood} • ${matchedLoc.name} — Taxa a confirmar pela equipe`,
          neighborhoodName,
        };
      } else if (freeMin && typeof itemsSubtotal === 'number' && itemsSubtotal >= freeMin) {
        baseResult = {
          status: 'calculated',
          fee: 0,
          rule: !matchedLoc.usesZoneDefaultFee
            ? 'taxa_individual'
            : 'taxa_padrao_bairro',
          ruleLabel: `Frete grátis promocional (${neighborhoodName} ≥ ${formatBRL(freeMin)})`,
          snapshotLabel: `Frete grátis promocional (${neighborhoodName}): R$ 0,00`,
          freeDeliveryApplied: true,
          freeDeliveryThreshold: freeMin,
          remainingForFreeDelivery: 0,
          originalFeeBeforeFree: eff,
          neighborhoodName,
        };
      } else {
        const remainingForFreeDelivery =
          freeMin && typeof itemsSubtotal === 'number'
            ? Math.max(0, Number((freeMin - itemsSubtotal).toFixed(2)))
            : freeMin;

        baseResult = {
          status: 'calculated',
          fee: eff,
          rule: !matchedLoc.usesZoneDefaultFee
            ? 'taxa_individual'
            : 'taxa_padrao_bairro',
          ruleLabel: !matchedLoc.usesZoneDefaultFee
            ? 'Taxa individual do local'
            : 'Taxa padrão do bairro',
          snapshotLabel: !matchedLoc.usesZoneDefaultFee
            ? `Taxa individual (${matchedLoc.name}): ${formatBRL(eff)}`
            : `Taxa padrão (${neighborhoodName}): ${formatBRL(eff)}`,
          freeDeliveryApplied: false,
          freeDeliveryThreshold: freeMin,
          remainingForFreeDelivery,
          originalFeeBeforeFree: eff,
          neighborhoodName,
        };
      }
    }
  }

  if (customerBenefit && customerBenefit.active) {
    const applied = applyDeliveryBenefitToPricing({
      baseDeliveryFee: baseResult.fee,
      itemsSubtotal: itemsSubtotal || 0,
      serviceType: form.serviceType,
      benefit: customerBenefit,
    });

    if (customerBenefit.mode === 'desconto_pedido') {
      return applyCustomerOrderDiscountOnly(baseResult);
    }

    if (customerBenefit.mode === 'isento') {
      return {
        ...baseResult,
        status: 'calculated',
        fee: 0,
        rule: 'isencao_cliente',
        ruleLabel: applied.badgeLabel || 'Taxa desativada · Cliente isento',
        snapshotLabel: 'Taxa desativada · Cliente isento (R$ 0,00)',
        freeDeliveryApplied: true,
        remainingForFreeDelivery: 0,
        customerBenefitApplied: true,
        customerBenefitLabel: applied.badgeLabel || 'Taxa desativada · Cliente isento',
        customerOrderDiscount: 0,
      };
    }

    if (customerBenefit.mode === 'taxa_fixa') {
      return {
        ...baseResult,
        status: 'calculated',
        fee: applied.deliveryFee,
        rule: 'taxa_personalizada',
        ruleLabel: applied.badgeLabel || `Taxa personalizada (${formatBRL(applied.deliveryFee)})`,
        snapshotLabel: `Taxa personalizada do cliente: ${formatBRL(applied.deliveryFee)}`,
        freeDeliveryApplied: applied.deliveryFee === 0,
        customerBenefitApplied: true,
        customerBenefitLabel: applied.badgeLabel,
        customerOrderDiscount: 0,
      };
    }

    if (customerBenefit.mode === 'desconto_taxa' && baseResult.status === 'calculated') {
      return {
        ...baseResult,
        status: 'calculated',
        fee: applied.deliveryFee,
        rule: applied.overrideRule || 'taxa_personalizada',
        ruleLabel: applied.badgeLabel || 'Desconto na taxa de entrega',
        snapshotLabel: `Taxa com desconto do cliente: ${formatBRL(applied.deliveryFee)}`,
        freeDeliveryApplied: applied.deliveryFee === 0,
        customerBenefitApplied: true,
        customerBenefitLabel: applied.badgeLabel,
        customerOrderDiscount: 0,
      };
    }
  }

  if (
    form.serviceType === 'entregar' &&
    form.sharedDeliveryMode &&
    form.sharedDeliveryMode !== 'none'
  ) {
    const cfg = sanitizeSharedDeliveryConfig(sharedDeliveryContext?.config);
    const activeBatch = sharedDeliveryContext?.activeBatch || null;
    const partner = form.sharedDeliveryPartnerCompanyId
      ? cfg.partnerCompanies.find(
          (p) => p.id === form.sharedDeliveryPartnerCompanyId
        ) || null
      : null;

    const matchedZone = deliveryZones.find(
      (z) =>
        z.active &&
        (z.id === (activeBatch?.zoneId || partner?.zoneId || form.zoneId) ||
          normalizeTextKey(z.neighborhood) ===
            normalizeTextKey(
              activeBatch?.neighborhood || partner?.neighborhood || form.neighborhood
            ))
    );
    const baseZoneFee =
      activeBatch?.baseZoneFee ??
      baseResult.originalFeeBeforeFree ??
      (baseResult.status === 'calculated' ? baseResult.fee : undefined) ??
      matchedZone?.fee ??
      0;

    const feeMode =
      activeBatch?.feeMode || partner?.feeMode || cfg.defaultFeeMode;
    const collaborativeFee =
      activeBatch?.collaborativeFee ??
      (typeof partner?.collaborativeFee === 'number'
        ? partner.collaborativeFee
        : undefined) ??
      cfg.defaultCollaborativeFee;
    const freeGoalMinParticipants =
      activeBatch?.freeGoalMinParticipants ?? cfg.defaultFreeGoalMinParticipants;
    const role: 'organizador' | 'participante' =
      form.sharedDeliveryMode === 'join_batch' ||
      (activeBatch && activeBatch.participantsCount >= 1)
        ? 'participante'
        : 'organizador';
    const companyLabel =
      form.sharedDeliveryCompanyName ||
      activeBatch?.companyLabel ||
      partner?.name ||
      'Entrega Compartilhada';

    const sharedRes = resolveSharedDeliveryFee({
      feeMode,
      baseZoneFee,
      collaborativeFee,
      freeGoalMinParticipants,
      role,
      currentParticipantsCount: activeBatch?.participantsCount || 0,
      companyLabel,
    });

    return applyCustomerOrderDiscountOnly({
      status: 'calculated',
      fee: sharedRes.fee,
      rule: 'entrega_compartilhada',
      ruleLabel: sharedRes.explanation,
      snapshotLabel: sharedRes.snapshotLabel,
      freeDeliveryApplied: sharedRes.fee === 0,
      originalFeeBeforeFree: baseZoneFee,
      neighborhoodName:
        activeBatch?.neighborhood ||
        partner?.neighborhood ||
        matchedZone?.neighborhood ||
        baseResult.neighborhoodName,
    });
  }

  return baseResult;
}

export function resolveDeliveryFee(
  form: CheckoutFormState,
  deliveryZones: DeliveryZone[],
  deliveryLocations: DeliveryLocation[],
  _storeSettings?: StoreSettings,
  itemsSubtotal?: number,
  customerBenefit?: DeliveryBenefitToken | null
): number {
  return resolveDeliveryFeeInfo(
    form,
    deliveryZones,
    deliveryLocations,
    itemsSubtotal,
    customerBenefit
  ).fee;
}

export function getCheckoutStepValidationErrors(
  step: CheckoutStepId,
  form: CheckoutFormState,
  totalDue: number,
  customFields: CustomCheckoutField[] = []
): string[] {
  const errors: string[] = [];

  if (step === 'talheres') {
    if (!form.cutlery) {
      errors.push('Selecione se deseja receber talher ("Sim, enviar talher" ou "Não preciso de talher").');
    }
  }

  if (step === 'dados') {
    if (!form.customerName.trim()) {
      errors.push('Informe o seu nome completo.');
    }
    customFields
      .filter((f) => f.active && f.step === 'dados' && f.required)
      .forEach((f) => {
        const val = form.customFieldValues?.[f.id]?.trim();
        if (!val) {
          errors.push(`Preencha o campo obrigatório "${f.label}".`);
        }
      });
  }

  if (step === 'atendimento') {
    if (!form.serviceType) {
      errors.push('Escolha a forma de atendimento ("Entregar" ou "Retirar na loja").');
    } else if (form.serviceType === 'entregar') {
      if (!form.street.trim()) {
        errors.push('Informe o endereço para entrega.');
      }
      if (!form.number.trim()) {
        errors.push('Informe o número do endereço (ou digite S/N).');
      }
    }
    customFields
      .filter((f) => f.active && f.step === 'atendimento' && f.required)
      .forEach((f) => {
        const val = form.customFieldValues?.[f.id]?.trim();
        if (!val) {
          errors.push(`Preencha o campo obrigatório "${f.label}".`);
        }
      });
  }

  if (step === 'pagamento') {
    if (!form.paymentMethod) {
      errors.push('Selecione a forma de pagamento (PIX, Dinheiro ou Cartão).');
    } else if (form.paymentMethod === 'dinheiro') {
      if (form.needsChange === null) {
        errors.push('Informe se precisa de troco (Sim ou Não).');
      } else if (form.needsChange === true) {
        const cashCheck = calculateCashChange(form.changeFor, totalDue);
        if (!cashCheck.valid && cashCheck.error) {
          errors.push(cashCheck.error);
        }
      }
    } else if (form.paymentMethod === 'cartao' && !form.cardSubType) {
      errors.push('Escolha a modalidade do cartão (Crédito, Débito ou Voucher).');
    }
  }

  return errors;
}

export function getOrderValidationErrors(
  dishes: AssembledDish[],
  portions: SelectedPortion[],
  form: CheckoutFormState,
  totalDue = 0,
  customFields: CustomCheckoutField[] = []
): string[] {
  const errors: string[] = [];

  if (dishes.length === 0 && portions.length === 0) {
    errors.push('Selecione ao menos 1 prato, porção ou bebida.');
  }

  errors.push(
    ...getCheckoutStepValidationErrors('talheres', form, totalDue, customFields)
  );
  errors.push(
    ...getCheckoutStepValidationErrors('dados', form, totalDue, customFields)
  );
  errors.push(
    ...getCheckoutStepValidationErrors('atendimento', form, totalDue, customFields)
  );
  errors.push(
    ...getCheckoutStepValidationErrors('pagamento', form, totalDue, customFields)
  );

  return errors;
}

export function getOrderLifecycleState(order: CompletedOrder): {
  stage: 'salvo' | 'enviado' | 'confirmado';
  badgeLabel: string;
  description: string;
} {
  const wf = order.workflowStatus || 'recebido';
  const teamConfirmed =
    Boolean(order.confirmedByTeam) ||
    (wf !== 'recebido' && wf !== 'cancelado');

  if (wf === 'cancelado') {
    return {
      stage: 'confirmado',
      badgeLabel: 'Pedido Cancelado',
      description: 'Este pedido foi cancelado pela equipe.',
    };
  }

  if (teamConfirmed) {
    return {
      stage: 'confirmado',
      badgeLabel: 'Pedido Validado pela Loja',
      description: order.statusLabel || 'Confirmado pela equipe da cozinha/atendimento.',
    };
  }

  if (order.whatsappSent) {
    return {
      stage: 'enviado',
      badgeLabel: 'WhatsApp aberto • Aguardando loja',
      description: 'Pedido só será validado quando a mensagem chegar e for confirmada pela loja.',
    };
  }

  return {
    stage: 'salvo',
    badgeLabel: 'Falta enviar no WhatsApp',
    description: 'Pedido salvo — toque abaixo para abrir o WhatsApp e enviar para a loja.',
  };
}

const WhatsAppLogoIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M16.004 3.2C8.94 3.2 3.2 8.938 3.2 16c0 2.466.706 4.868 2.04 6.94L3.4 28.8l6.04-1.8a12.74 12.74 0 0 0 6.564 1.802C23.064 28.802 28.8 23.064 28.8 16S23.064 3.2 16.004 3.2zm0 23.438a10.6 10.6 0 0 1-5.41-1.484l-.388-.23-3.584 1.068 1.088-3.494-.254-.402A10.6 10.6 0 0 1 5.366 16c0-5.864 4.772-10.636 10.638-10.636 5.864 0 10.636 4.772 10.636 10.636 0 5.864-4.772 10.638-10.636 10.638zm5.834-7.968c-.32-.16-1.892-.934-2.186-1.04-.294-.108-.508-.16-.722.16-.214.32-.828 1.04-1.014 1.254-.186.214-.374.24-.694.08-.32-.16-1.35-.498-2.572-1.588-.95-.848-1.592-1.894-1.778-2.214-.186-.32-.02-.494.14-.654.144-.144.32-.374.48-.56.16-.186.214-.32.32-.534.108-.214.054-.4-.026-.56-.08-.16-.722-1.736-.99-2.376-.26-.624-.524-.54-.722-.55l-.614-.01c-.214 0-.56.08-.854.4-.294.32-1.122 1.096-1.122 2.67 0 1.576 1.148 3.098 1.308 3.312.16.214 2.26 3.45 5.474 4.838.764.33 1.36.526 1.826.674.768.244 1.466.21 2.018.128.616-.092 1.892-.774 2.16-1.522.268-.748.268-1.388.188-1.522-.08-.134-.294-.214-.614-.374z" />
  </svg>
);

function getRiceEmoji(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('brócolis') || n.includes('brocolis')) return '🥦';
  if (n.includes('não') || n.includes('nao') || n.includes('sem')) return '🚫';
  return '🍚';
}

function getGarnishEmoji(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('batata') || n.includes('frita')) return '🍟';
  if (n.includes('legume')) return '🥕';
  if (n.includes('salada')) return '🥗';
  if (n.includes('não') || n.includes('nao') || n.includes('sem')) return '🚫';
  return '🍽️';
}

function getAccompanimentEmoji(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('macarrão') || n.includes('macarrao')) return '🍝';
  if (n.includes('farofa')) return '🥢';
  return '🥄';
}

function getPortionEmoji(item: { name: string; category?: string }): string {
  const n = item.name.toLowerCase();
  if (item.category === 'bebidas') {
    if (n.includes('suco')) return '🧃';
    if (n.includes('água') || n.includes('agua')) return '💧';
    return '🥤';
  }
  if (n.includes('contra') || n.includes('bife') || n.includes('carne')) return '🥩';
  if (n.includes('frango') || n.includes('franguinho')) return '🍗';
  if (n.includes('peixe')) return '🐟';
  if (n.includes('batata')) return '🍟';
  if (n.includes('legume')) return '🥕';
  if (n.includes('salada')) return '🥗';
  if (n.includes('feijão') || n.includes('feijao')) return '🫘';
  if (n.includes('brócolis') || n.includes('brocolis')) return '🥦';
  if (n.includes('arroz')) return '🍚';
  if (n.includes('macarrão') || n.includes('macarrao')) return '🍝';
  if (n.includes('farofa')) return '🥢';
  if (n.includes('ovo')) return '🍳';
  return '🍽️';
}

export function buildWhatsappOrderText(
  order: CompletedOrder,
  storeSettings: StoreSettings
): string {
  const divider = '------------------------------------------';
  const orderCode = order.orderNumber.replace(/^#/, '');

  const lines: string[] = [
    `🍲 *${storeSettings.storeName}*`,
    `📋 *#${orderCode}*     🕒 *${order.createdAt}*`,
    divider,
    `👤 *${order.customerName}*${order.customerPhone ? `  •  📞 ${order.customerPhone}` : ''}`,
  ];

  if (order.schedule?.isScheduled && order.schedule.whatsappLine) {
    lines.push(`📅 ${order.schedule.whatsappLine}`);
  }

  if (order.serviceType === 'entregar') {
    if (order.sharedDeliveryBatchId) {
      const companyPart = order.sharedDeliveryCompanyName
        ? ` · ${order.sharedDeliveryCompanyName}`
        : '';
      const sectorPart = order.sharedDeliverySector
        ? ` · Setor: ${order.sharedDeliverySector}`
        : '';
      lines.push(
        `🏢 *ENTREGA COMPARTILHADA [${order.sharedDeliveryBatchId}]${companyPart}${sectorPart}*`
      );
    }
    const addrMain = `${order.address.street}${order.address.number ? `, ${order.address.number}` : ''}${
      order.address.neighborhood ? ` - ${order.address.neighborhood.toUpperCase()}` : ''
    }`;
    lines.push(`📍 ${addrMain} 📌`);
    if (order.address.complement) {
      lines.push(`_${order.address.complement}_`);
    }
    if (order.address.deliveryNotes) {
      lines.push(`📝 ${order.address.deliveryNotes}`);
    }
  } else {
    lines.push(`🏪 *Retirar no Local*`);
    lines.push(`📍 _${storeSettings.address}_`);
  }

  lines.push(divider);

  if (order.dishes.length > 0) {
    order.dishes.forEach((d, i) => {
      const compactDish = formatWhatsappDishName(d.dish.name);
      const dishPriceCompact = d.dish.price.toFixed(2).replace('.', ',');
      lines.push(
        ``,
        `🍲 *PRATO #${i + 1}: ${compactDish}* | ${dishPriceCompact}`,
        `${getRiceEmoji(d.rice.name)} ${d.rice.name}`,
        `${getGarnishEmoji(d.garnish.name)} ${d.garnish.name}`
      );
      if (d.accompaniments.length > 0) {
        const accompLine = d.accompaniments
          .map((a) => `${getAccompanimentEmoji(a.name)} ${a.name}`)
          .join(', ');
        lines.push(accompLine);
      }
      if (d.notes.trim()) {
        lines.push(`📝 _Obs: ${d.notes.trim()}_`);
      }
    });
  }

  if (order.portions.length > 0) {
    lines.push('');
    order.portions.forEach((p) => {
      const emoji = getPortionEmoji(p.item);
      const compactPortion = formatWhatsappPortionName(p.item.name);
      const itemTotal = (p.item.price * p.quantity).toFixed(2).replace('.', ',');
      lines.push(`${emoji} *${compactPortion}*(x${p.quantity}) | ${itemTotal}`);
    });
    if (order.portionsNotes.trim()) {
      lines.push(`📝 _Obs porções/bebidas: ${order.portionsNotes.trim()}_`);
    }
  }

  if (
    order.birthdayBenefitApplied &&
    (order.birthdayGiftPortionName || order.birthdayGiftBeverageName)
  ) {
    lines.push('', '🎂 *BRINDE ANIVERSARIANTE (R$ 0,00)*');
    if (order.birthdayGiftPortionName) {
      lines.push(`🎁 ${formatWhatsappPortionName(order.birthdayGiftPortionName)} _(Grátis)_`);
    }
    if (order.birthdayGiftBeverageName) {
      lines.push(`🎁 ${formatWhatsappPortionName(order.birthdayGiftBeverageName)} _(Grátis)_`);
    }
  }

  if (order.customerPreferencesNote?.trim()) {
    lines.push(
      '',
      `🌸 *Restrições / Preferências:* _${order.customerPreferencesNote.trim()}_`
    );
  }

  let paymentEmoji = '💳';
  let paymentHeader = '';
  const paymentExtraLines: string[] = [];

  if (order.paymentMethod === 'pix') {
    paymentEmoji = '💠';
    if (order.paymentConfirmed || order.pixPaid) {
      const refId = order.pixEndToEndId || order.pixGatewayPaymentId;
      paymentHeader = `*PIX — PAGO E CONFIRMADO*${refId ? ` (ID: ${refId})` : ''}`;
    } else {
      paymentHeader = `*PIX* (Chave: ${storeSettings.pixKey} • Aguardando confirmação)`;
    }
  } else if (order.paymentMethod === 'dinheiro') {
    paymentEmoji = '💵';
    paymentHeader = `*Dinheiro*`;
    if (order.needsChange) {
      const changeAmt =
        typeof order.changeAmount === 'number'
          ? ` (Troco: ${formatBRL(order.changeAmount)})`
          : '';
      paymentExtraLines.push(`💵 _Troco para R$ ${order.changeFor}${changeAmt}_`);
    } else {
      paymentExtraLines.push(`💵 _Não precisa de troco_`);
    }
  } else {
    paymentEmoji = '💳';
    const subLabel =
      order.cardSubType === 'credito'
        ? 'Crédito'
        : order.cardSubType === 'debito'
          ? 'Débito'
          : order.cardSubType === 'voucher'
            ? 'Voucher'
            : 'Cartão';
    paymentHeader = `*Cartão — ${subLabel}*`;
  }

  const isExplicitFreeOrZeroDelivery =
    order.deliveryFeeRule === 'isencao_cliente' ||
    order.deliveryFeeRule === 'entrega_compartilhada' ||
    (order.deliveryFeeRule === 'taxa_individual' && order.deliveryFee === 0);

  const deliveryLine =
    order.serviceType === 'retirar'
      ? `🏪 _Retirada na loja_`
      : order.deliveryFeeRule === 'entrega_compartilhada'
        ? order.deliveryFee === 0
          ? `🤝 _Entrega Compartilhada: GRÁTIS (R$ 0,00)_`
          : `🤝 _Entrega Compartilhada: ${formatBRL(order.deliveryFee)}_`
        : order.deliveryFeeRule === 'isencao_cliente'
          ? `🛵 _Entrega: Isenta (R$ 0,00)_`
          : isExplicitFreeOrZeroDelivery
            ? `🛵 _Entrega: R$ 0,00_`
            : order.deliveryFee > 0
              ? `🛵 _Entrega: ${formatBRL(order.deliveryFee)}_`
              : `🛵 _A combinar_`;

  const couponLine =
    typeof order.discountAmount === 'number' && order.discountAmount > 0
      ? order.couponCode
        ? `🎟️ _Cupom ${order.couponCode}: -${formatBRL(order.discountAmount)}_`
        : `🎟️ _Desconto: -${formatBRL(order.discountAmount)}_`
      : null;

  lines.push(
    '',
    order.cutlery === 'sim' ? `🍴 *Sim, enviar talher*` : `🌱 *Não preciso de talher*`,
    divider,
    `${paymentEmoji} ${paymentHeader}`,
    ...paymentExtraLines,
    ...(couponLine ? [couponLine] : []),
    deliveryLine,
    `💰 *TOTAL: ${formatBRL(order.total)}*${
      order.serviceType === 'entregar' &&
      order.deliveryFee <= 0 &&
      !isExplicitFreeOrZeroDelivery
        ? ' _(+ taxa a combinar)_'
        : ''
    }`,
    divider,
    `_Preparamos tudo com muito carinho._`,
    `_Aproveite a sua refeição. Agradecemos pela preferência!_`
  );

  return lines.join('\n');
}

const CHECKOUT_STEPS: { id: CheckoutStepId; num: string; label: string }[] = [
  { id: 'talheres', num: '1', label: 'Talheres' },
  { id: 'dados', num: '2', label: 'Dados' },
  { id: 'atendimento', num: '3', label: 'Entrega' },
  { id: 'pagamento', num: '4', label: 'Pagamento' },
];

interface FinalizePedidoScreenProps {
  form: CheckoutFormState;
  checkoutStep: CheckoutStepId;
  itemsSubtotal: number;
  storeSettings: StoreSettings;
  deliveryZones: DeliveryZone[];
  deliveryLocations: DeliveryLocation[];
  customerDeliveryBenefit?: DeliveryBenefitToken | null;
  activeSharedBatch?: SharedDeliveryBatchRecord | null;
  dishesCountInCart?: number;
  onSharedBatchLoaded?: (batch: SharedDeliveryBatchRecord | null) => void;
  savedAddresses?: SavedFavoriteAddress[];
  onSaveFavoriteAddress?: (label: string) => void;
  onRemoveSavedAddress?: (id: string) => void;
  cmsSections?: SiteCmsSections;
  customFields?: CustomCheckoutField[];
  isNextStepBlinking?: boolean;
  focusFieldId?: string | null;
  onConsumeFocusField?: () => void;
  onValidationError?: () => void;
  onChangeStep: (step: CheckoutStepId) => void;
  onUpdateForm: (patch: Partial<CheckoutFormState>) => void;
  onOpenSummary: () => void;
  onBack: () => void;
}

export const FinalizePedidoScreen: React.FC<FinalizePedidoScreenProps> = ({
  form,
  checkoutStep,
  itemsSubtotal,
  storeSettings,
  deliveryZones,
  deliveryLocations,
  customerDeliveryBenefit = null,
  activeSharedBatch = null,
  dishesCountInCart = 1,
  onSharedBatchLoaded,
  savedAddresses = [],
  onSaveFavoriteAddress,
  onRemoveSavedAddress,
  cmsSections,
  customFields = [],
  isNextStepBlinking = false,
  focusFieldId = null,
  onConsumeFocusField,
  onValidationError,
  onChangeStep,
  onUpdateForm,
  onOpenSummary,
  onBack,
}) => {
  const cms = cmsSections || DEFAULT_CMS_SECTIONS;
  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const [neighborhoodDropdownOpen, setNeighborhoodDropdownOpen] = useState(false);
  const [customAddressLabel, setCustomAddressLabel] = useState('');
  const [showCustomLabelInput, setShowCustomLabelInput] = useState(false);
  const [stepErrors, setStepErrors] = useState<string[]>([]);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const lastOrder = useMemo(() => readLastCompletedOrder(), []);

  const cancelAutoAdvance = () => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const scheduleAutoAdvance = (
    target: CheckoutStepId | 'summary',
    delayMs = 240
  ) => {
    cancelAutoAdvance();
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      autoAdvanceTimerRef.current = null;
      if (target === 'summary') {
        onOpenSummary();
      } else {
        onChangeStep(target);
      }
    }, delayMs);
  };

  useEffect(() => {
    return () => {
      cancelAutoAdvance();
    };
  }, []);

  useEffect(() => {
    if (focusFieldId) return;
    frameScreenTop('smooth');
  }, [checkoutStep, focusFieldId]);

  useEffect(() => {
    if (!focusFieldId) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(focusFieldId);
      if (target instanceof HTMLElement) {
        frameAndHighlightElement(target, { preferCenter: true, focus: true });
      }
      onConsumeFocusField?.();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [checkoutStep, focusFieldId, onConsumeFocusField]);

  const activeZones = deliveryZones.filter((z) => z.active);
  const activeLocations = deliveryLocations.filter((loc) => loc.active);
  const selectedZone = activeZones.find((z) => z.id === form.zoneId);
  const neighborhoodMatches = matchDeliveryZones(activeZones, form.neighborhood);
  const addressMatches = matchDeliveryLocations(
    activeLocations,
    form.street,
    form.zoneId && form.zoneId !== 'outro' ? form.zoneId : undefined
  );
  const zoneLocations = activeLocations.filter((loc) => loc.zoneId === form.zoneId);

  const [couponInput, setCouponInput] = useState(form.couponCode || '');
  const [couponOpen, setCouponOpen] = useState(Boolean(form.couponCode));
  const [couponFeedback, setCouponFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [cepLookupStatus, setCepLookupStatus] = useState<
    'idle' | 'loading' | 'found' | 'not_found'
  >('idle');
  const [cepLookupLabel, setCepLookupLabel] = useState('');
  const cepLookupSeqRef = useRef(0);

  const selectedLocationRecord = activeLocations.find(
    (loc) => loc.id === form.locationId
  );
  const effectiveServiceMode = resolveEffectiveServiceMode(
    selectedLocationRecord,
    selectedZone
  );
  const isDeliveryBlockedByArea =
    form.serviceType === 'entregar' && effectiveServiceMode === 'nao_atendida';
  const feeInfo = resolveDeliveryFeeInfo(
    form,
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
    form.couponCode,
    storeSettings.promoCoupons,
    itemsSubtotal,
    form.serviceType
  );
  const couponDiscount = couponEval.valid ? couponEval.discountAmount : 0;
  const customerOrderDiscount = feeInfo.customerOrderDiscount || 0;
  const totalDiscount = Number((couponDiscount + customerOrderDiscount).toFixed(2));
  const totalWithDelivery = Number(
    Math.max(0, itemsSubtotal - totalDiscount + deliveryFee).toFixed(2)
  );
  const activeStoreCoupons = (storeSettings.promoCoupons || []).filter((c) => c.active);
  const isPixAvailable =
    storeSettings.pixEnabled !== false && Boolean(String(storeSettings.pixKey || '').trim());

  useEffect(() => {
    if (!isPixAvailable && form.paymentMethod === 'pix') {
      onUpdateForm({
        paymentMethod: null,
        pixPaid: false,
        pixVerificationStatus: undefined,
      });
    }
  }, [isPixAvailable, form.paymentMethod, onUpdateForm]);

  const handleApplyCouponCode = (raw?: string) => {
    const codeToTry = normalizeCouponCode(raw ?? couponInput);
    if (!codeToTry) {
      onUpdateForm({ couponCode: '' });
      setCouponInput('');
      setCouponFeedback(null);
      return;
    }
    const result = evaluatePromoCoupon(
      codeToTry,
      storeSettings.promoCoupons,
      itemsSubtotal,
      form.serviceType
    );
    setCouponInput(codeToTry);
    if (result.valid && result.coupon) {
      onUpdateForm({ couponCode: result.coupon.code });
      setCouponFeedback({ type: 'ok', text: result.message });
    } else {
      onUpdateForm({ couponCode: '' });
      setCouponFeedback({ type: 'err', text: result.message });
    }
  };
  const canAutoOpenSummary =
    !isDeliveryBlockedByArea &&
    (['talheres', 'dados', 'atendimento'] as CheckoutStepId[]).every(
      (s) =>
        getCheckoutStepValidationErrors(s, form, totalWithDelivery, customFields)
          .length === 0
    );
  const cashChangeCheck =
    form.paymentMethod === 'dinheiro' && form.needsChange === true
      ? calculateCashChange(form.changeFor, totalWithDelivery)
      : null;

  const isUnregisteredNeighborhood =
    Boolean(form.neighborhood.trim()) &&
    form.zoneId === 'outro' &&
    !neighborhoodMatches.exactMatch &&
    !neighborhoodMatches.bestCorrection;

  const isManualUnregistered =
    form.zoneId === 'outro' ||
    form.locationId === 'outro' ||
    (Boolean(form.street.trim()) && !form.locationId) ||
    (Boolean(form.zoneId) && form.zoneId !== 'outro' && zoneLocations.length === 0);

  const extractMatchedOfficialNumber = (
    typedText: string,
    loc: DeliveryLocation
  ): string | undefined => {
    const official = loc.complexStructure?.officialNumbers || [];
    for (const num of official) {
      if (new RegExp(`\\b${num}\\b`).test(typedText)) {
        return num;
      }
    }
    if (!form.number.trim() && loc.defaultNumber) {
      return loc.defaultNumber;
    }
    return undefined;
  };

  const handleSelectAddressSuggestion = (loc: DeliveryLocation) => {
    setStepErrors([]);
    setAddressDropdownOpen(false);
    setCepLookupStatus('idle');
    setCepLookupLabel('');
    const parentZone = activeZones.find((z) => z.id === loc.zoneId);
    const detectedNum = extractMatchedOfficialNumber(form.street, loc);
    onUpdateForm({
      locationId: loc.id,
      street: loc.name,
      ...(detectedNum ? { number: detectedNum } : {}),
      zoneId: parentZone ? parentZone.id : loc.zoneId,
      neighborhood: parentZone ? parentZone.neighborhood : loc.neighborhood,
    });
  };

  const handleAddressInputChange = (rawValue: string) => {
    setStepErrors([]);
    setAddressDropdownOpen(true);
    setCepLookupStatus('idle');
    setCepLookupLabel('');
    const trimmed = rawValue.trim();

    if (!trimmed) {
      cepLookupSeqRef.current += 1;
      onUpdateForm({
        street: '',
        locationId: '',
      });
      return;
    }

    const match = matchDeliveryLocations(
      activeLocations,
      rawValue,
      form.zoneId && form.zoneId !== 'outro' ? form.zoneId : undefined
    );
    if (match.exactMatch) {
      cepLookupSeqRef.current += 1;
      const parentZone = activeZones.find((z) => z.id === match.exactMatch!.zoneId);
      const detectedNum = extractMatchedOfficialNumber(rawValue, match.exactMatch);
      onUpdateForm({
        street: rawValue,
        locationId: match.exactMatch.id,
        ...(detectedNum ? { number: detectedNum } : {}),
        zoneId: parentZone ? parentZone.id : match.exactMatch.zoneId,
        neighborhood: parentZone
          ? parentZone.neighborhood
          : match.exactMatch.neighborhood,
      });
      return;
    }

    onUpdateForm({
      street: rawValue,
      locationId: 'outro',
    });

    if (isExactCepQuery(rawValue)) {
      const cepDigits = extractCepDigits(rawValue);
      const reqSeq = ++cepLookupSeqRef.current;
      setCepLookupStatus('loading');
      setCepLookupLabel(`Buscando CEP ${formatCepDisplay(cepDigits)}...`);
      void lookupBrazilianCep(cepDigits).then((result) => {
        if (cepLookupSeqRef.current !== reqSeq) return;
        if (!result || (!result.street && !result.neighborhood)) {
          setCepLookupStatus('not_found');
          setCepLookupLabel(
            `CEP ${formatCepDisplay(cepDigits)} não localizado — digite a rua e o bairro normalmente.`
          );
          return;
        }

        const matchedLoc = result.street
          ? matchDeliveryLocations(activeLocations, result.street)
          : null;
        const resolvedLoc = matchedLoc?.exactMatch || matchedLoc?.bestCorrection || null;
        const matchedZone = result.neighborhood
          ? matchDeliveryZones(activeZones, result.neighborhood)
          : null;
        const resolvedZone = resolvedLoc
          ? activeZones.find((z) => z.id === resolvedLoc.zoneId) || null
          : matchedZone?.exactMatch || matchedZone?.bestCorrection || null;

        const nextStreet = resolvedLoc
          ? resolvedLoc.name
          : result.street || formatCepDisplay(cepDigits);
        const nextNeighborhood = resolvedZone
          ? resolvedZone.neighborhood
          : result.neighborhood;

        setAddressDropdownOpen(false);
        setCepLookupStatus('found');
        setCepLookupLabel(
          `CEP ${result.cep} localizado${nextNeighborhood ? ` · ${nextNeighborhood}` : ''}`
        );
        onUpdateForm({
          street: nextStreet,
          locationId: resolvedLoc ? resolvedLoc.id : 'outro',
          zoneId: resolvedZone
            ? resolvedZone.id
            : nextNeighborhood
              ? 'outro'
              : form.zoneId,
          neighborhood: nextNeighborhood || form.neighborhood,
        });
      });
    }
  };

  const handleAddressBlurOrConfirm = () => {
    setAddressDropdownOpen(false);
    const trimmed = form.street.trim();
    if (!trimmed) return;
    const match = matchDeliveryLocations(
      activeLocations,
      trimmed,
      form.zoneId && form.zoneId !== 'outro' ? form.zoneId : undefined
    );
    const resolved = match.exactMatch || match.bestCorrection;
    if (resolved) {
      const parentZone = activeZones.find((z) => z.id === resolved.zoneId);
      const detectedNum = extractMatchedOfficialNumber(trimmed, resolved);
      onUpdateForm({
        locationId: resolved.id,
        street: resolved.name,
        ...(detectedNum ? { number: detectedNum } : {}),
        zoneId: parentZone ? parentZone.id : resolved.zoneId,
        neighborhood: parentZone ? parentZone.neighborhood : resolved.neighborhood,
      });
    }
  };

  const handleSelectZoneSuggestion = (zone: DeliveryZone) => {
    setStepErrors([]);
    setNeighborhoodDropdownOpen(false);
    const sameZone = form.zoneId === zone.id;
    onUpdateForm({
      zoneId: zone.id,
      locationId: sameZone ? form.locationId : form.street.trim() ? 'outro' : '',
      neighborhood: zone.neighborhood,
    });
  };

  const handleNeighborhoodInputChange = (rawValue: string) => {
    setStepErrors([]);
    setNeighborhoodDropdownOpen(true);
    const trimmed = rawValue.trim();

    if (!trimmed) {
      onUpdateForm({
        zoneId: '',
        neighborhood: '',
      });
      return;
    }

    const match = matchDeliveryZones(activeZones, rawValue);
    if (match.exactMatch) {
      const sameZone = form.zoneId === match.exactMatch.id;
      onUpdateForm({
        zoneId: match.exactMatch.id,
        locationId: sameZone ? form.locationId : form.street.trim() ? 'outro' : '',
        neighborhood: rawValue,
      });
      return;
    }

    onUpdateForm({
      zoneId: 'outro',
      locationId: 'outro',
      neighborhood: rawValue,
    });
  };

  const handleNeighborhoodBlurOrConfirm = () => {
    setNeighborhoodDropdownOpen(false);
    const trimmed = form.neighborhood.trim();
    if (!trimmed) return;
    const match = matchDeliveryZones(activeZones, trimmed);
    const resolved = match.exactMatch || match.bestCorrection;
    if (resolved) {
      const sameZone = form.zoneId === resolved.id;
      onUpdateForm({
        zoneId: resolved.id,
        locationId: sameZone ? form.locationId : form.street.trim() ? 'outro' : '',
        neighborhood: resolved.neighborhood,
      });
    }
  };

  const currentIdx = CHECKOUT_STEPS.findIndex((s) => s.id === checkoutStep);

  // Single-target calm visual guidance for the current checkout step
  const activeCheckoutGuidance = useMemo((): {
    target:
      | 'cutlery_options'
      | 'customer_name'
      | 'service_options'
      | 'delivery_street'
      | 'delivery_number'
      | 'delivery_neighborhood'
      | 'payment_options'
      | 'cash_change_choice'
      | 'cash_change_value'
      | 'card_subtype'
      | 'pix_panel'
      | 'next_cta';
    hint: string;
    isReadyToAdvance: boolean;
  } => {
    if (checkoutStep === 'talheres') {
      if (!form.cutlery) {
        return {
          target: 'cutlery_options',
          hint: 'Escolha acima se deseja talheres descartáveis.',
          isReadyToAdvance: false,
        };
      }
      return {
        target: 'next_cta',
        hint: 'Tudo certo. Toque em Avançar para informar seu nome.',
        isReadyToAdvance: true,
      };
    }

    if (checkoutStep === 'dados') {
      if (!form.customerName.trim()) {
        return {
          target: 'customer_name',
          hint: 'Digite seu nome acima para seguir com o pedido.',
          isReadyToAdvance: false,
        };
      }
      return {
        target: 'next_cta',
        hint: 'Dados preenchidos. Toque em Avançar para entrega ou retirada.',
        isReadyToAdvance: true,
      };
    }

    if (checkoutStep === 'atendimento') {
      if (!form.serviceType) {
        return {
          target: 'service_options',
          hint: 'Toque em Entrega ou Retirar na loja para continuar.',
          isReadyToAdvance: false,
        };
      }
      if (form.serviceType === 'entregar') {
        if (!form.street.trim()) {
          return {
            target: 'delivery_street',
            hint: 'Informe a rua ou endereço para entrega.',
            isReadyToAdvance: false,
          };
        }
        if (!form.number.trim()) {
          return {
            target: 'delivery_number',
            hint: 'Informe o número da casa ou bloco.',
            isReadyToAdvance: false,
          };
        }
        if (!form.neighborhood.trim()) {
          return {
            target: 'delivery_neighborhood',
            hint: 'Informe o bairro da entrega.',
            isReadyToAdvance: false,
          };
        }
      }
      return {
        target: 'next_cta',
        hint: 'Atendimento definido. Toque em Avançar para escolher o pagamento.',
        isReadyToAdvance: true,
      };
    }

    // pagamento
    if (!form.paymentMethod) {
      return {
        target: 'payment_options',
        hint: 'Escolha como prefere pagar: PIX, Dinheiro ou Cartão.',
        isReadyToAdvance: false,
      };
    }
    if (form.paymentMethod === 'dinheiro') {
      if (form.needsChange === null) {
        return {
          target: 'cash_change_choice',
          hint: 'Informe abaixo se precisa de troco.',
          isReadyToAdvance: false,
        };
      }
      if (form.needsChange === true && !cashChangeCheck?.valid) {
        return {
          target: 'cash_change_value',
          hint: 'Escolha ou digite para quanto precisa de troco.',
          isReadyToAdvance: false,
        };
      }
    }
    if (form.paymentMethod === 'cartao' && !form.cardSubType) {
      return {
        target: 'card_subtype',
        hint: 'Escolha Crédito, Débito ou Voucher abaixo.',
        isReadyToAdvance: false,
      };
    }
    if (
      form.paymentMethod === 'pix' &&
      !isCheckoutPixVerifiedForTotal(form, totalWithDelivery)
    ) {
      return {
        target: 'pix_panel',
        hint: 'Copie o código PIX ou leia o QR Code acima para confirmar.',
        isReadyToAdvance: false,
      };
    }
    return {
      target: 'next_cta',
      hint: 'Tudo preenchido. Toque em Revisão Final para conferir e enviar.',
      isReadyToAdvance: true,
    };
  }, [checkoutStep, form, cashChangeCheck, totalWithDelivery]);

  const focusFirstMissingOnStep = (step: CheckoutStepId) => {
    window.setTimeout(() => {
      let el: HTMLElement | null = null;
      if (step === 'talheres' && !form.cutlery) {
        el = document.querySelector<HTMLElement>('[data-guide-target="cutlery_options"]');
      } else if (step === 'dados') {
        if (!form.customerName.trim()) {
          el = document.getElementById('customer-name');
        } else {
          const digits = form.customerPhone.replace(/\D/g, '').length;
          if (digits > 0 && digits < 10) {
            el = document.getElementById('customer-phone');
          }
        }
      } else if (step === 'atendimento') {
        if (!form.serviceType) {
          el = document.querySelector<HTMLElement>('[data-guide-target="service_options"]');
        } else if (form.serviceType === 'entregar') {
          if (!form.street.trim()) el = document.getElementById('delivery-street');
          else if (!form.number.trim()) el = document.getElementById('delivery-number');
          else if (!form.neighborhood.trim()) el = document.getElementById('delivery-neighborhood');
          else el = document.querySelector<HTMLElement>('[data-guide-target="service_options"]');
        }
      } else if (step === 'pagamento') {
        if (!form.paymentMethod) {
          el = document.querySelector<HTMLElement>('[data-guide-target="payment_options"]');
        } else if (form.paymentMethod === 'dinheiro') {
          if (form.needsChange === null) {
            el = document.querySelector<HTMLElement>('[data-guide-target="cash_change_choice"]');
          } else {
            el = document.getElementById('change-for');
          }
        } else if (form.paymentMethod === 'cartao' && !form.cardSubType) {
          el = document.querySelector<HTMLElement>('[data-guide-target="card_subtype"]');
        } else if (form.paymentMethod === 'pix') {
          el = document.querySelector<HTMLElement>('[data-auto-focus-target="true"]');
        }
      }

      if (!el) {
        const missingCustom = customFields.find(
          (f) =>
            f.active &&
            f.step === step &&
            f.required &&
            !form.customFieldValues?.[f.id]?.trim()
        );
        if (missingCustom) {
          el = document.getElementById(`custom-field-${missingCustom.id}`);
        }
      }

      if (el) {
        frameAndHighlightElement(el, { preferCenter: true, focus: true });
      }
    }, 90);
  };

  const handlePrevStep = () => {
    cancelAutoAdvance();
    setStepErrors([]);
    if (currentIdx <= 0) {
      onBack();
      return;
    }
    onChangeStep(CHECKOUT_STEPS[currentIdx - 1].id);
  };

  const handleNextStep = () => {
    cancelAutoAdvance();
    const errs = getCheckoutStepValidationErrors(
      checkoutStep,
      form,
      totalWithDelivery,
      customFields
    );
    if (checkoutStep === 'atendimento' && isDeliveryBlockedByArea) {
      errs.push(
        'No momento não realizamos entregas neste endereço. Troque para Retirar no balcão ou informe outro endereço.'
      );
    }
    if (errs.length > 0) {
      setStepErrors(errs);
      onValidationError?.();
      focusFirstMissingOnStep(checkoutStep);
      return;
    }
    setStepErrors([]);
    if (currentIdx < CHECKOUT_STEPS.length - 1) {
      onChangeStep(CHECKOUT_STEPS[currentIdx + 1].id);
    } else {
      onOpenSummary();
    }
  };

  const handleJumpToStep = (targetStep: CheckoutStepId) => {
    cancelAutoAdvance();
    const targetIdx = CHECKOUT_STEPS.findIndex((s) => s.id === targetStep);
    if (targetIdx <= currentIdx) {
      setStepErrors([]);
      onChangeStep(targetStep);
      return;
    }
    // Validate sequential steps up to target
    for (let i = 0; i < targetIdx; i++) {
      const errs = getCheckoutStepValidationErrors(
        CHECKOUT_STEPS[i].id,
        form,
        totalWithDelivery,
        customFields
      );
      if (CHECKOUT_STEPS[i].id === 'atendimento' && isDeliveryBlockedByArea) {
        errs.push(
          'No momento não realizamos entregas neste endereço. Troque para Retirar no balcão ou informe outro endereço.'
        );
      }
      if (errs.length > 0) {
        setStepErrors(errs);
        onValidationError?.();
        onChangeStep(CHECKOUT_STEPS[i].id);
        focusFirstMissingOnStep(CHECKOUT_STEPS[i].id);
        return;
      }
    }
    setStepErrors([]);
    onChangeStep(targetStep);
  };

  const renderCustomFieldsForStep = (stepName: 'dados' | 'atendimento') => {
    const stepFields = customFields.filter(
      (f) => f.active && f.step === stepName
    );
    if (stepFields.length === 0) return null;
    return (
      <div className="space-y-2.5 pt-2 border-t border-[#2D1C15]/10">
        {stepFields.map((field) => (
          <div key={field.id}>
            <label
              htmlFor={`custom-field-${field.id}`}
              className="block font-brand-sans font-extrabold text-xs text-[#2D1C15] uppercase tracking-wide mb-1"
            >
              {field.label} {field.required ? '*' : ''}
            </label>
            <input
              id={`custom-field-${field.id}`}
              type="text"
              value={form.customFieldValues?.[field.id] || ''}
              onChange={(e) => {
                setStepErrors([]);
                onUpdateForm({
                  customFieldValues: {
                    ...(form.customFieldValues || {}),
                    [field.id]: e.target.value,
                  },
                });
              }}
              className="w-full min-h-[46px] rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none px-3.5 py-2 font-brand-sans text-sm text-[#2D1C15]"
            />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col pb-2 gap-3.5 md:max-w-2xl md:mx-auto w-full">
      <StepHeaderBar
        backLabel={currentIdx === 0 ? 'Revisão' : CHECKOUT_STEPS[currentIdx - 1].label}
        onBack={handlePrevStep}
        stepProgress={{
          current: currentIdx + 1,
          total: CHECKOUT_STEPS.length,
          label: CHECKOUT_STEPS[currentIdx]?.label,
        }}
        subtotal={totalWithDelivery}
        title={cms.checkoutTitle}
      />

      {/* Interactive 4-Step Progress Bar (80% Scandinavian Precision) */}
      <div className="grid grid-cols-4 gap-1.5">
        {CHECKOUT_STEPS.map((st, idx) => {
          const isCurrent = st.id === checkoutStep;
          const isDone =
            getCheckoutStepValidationErrors(
              st.id,
              form,
              totalWithDelivery,
              customFields
            ).length === 0 && idx < currentIdx;

          return (
            <button
              key={st.id}
              type="button"
              data-narrate={`Etapa ${st.num}: ${st.label}`}
              onClick={() => handleJumpToStep(st.id)}
              className={`min-h-[44px] px-1.5 py-1 font-brand-sans font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors active:scale-95 ${
                isCurrent
                  ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                  : isDone
                    ? 'bg-[#EEF3EB] border border-[#3E482A]/25 text-[#3E482A]'
                    : 'bg-[#FFFFFF] border border-[#2D1C15]/10 text-[#6B4D3E] hover:bg-[#FAF6EA]'
              }`}
            >
              {isDone ? (
                <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              ) : (
                <span className="font-price">{st.num}.</span>
              )}
              <span className="truncate">{st.label}</span>
            </button>
          );
        })}
      </div>

      {/* Inline Step Validation Alert */}
      {stepErrors.length > 0 && (
        <div
          role="alert"
          className="bg-red-50 border border-red-300 rounded-2xl p-3.5 space-y-1 shadow-2xs"
        >
          <div className="flex items-center gap-2 text-red-900 font-brand-sans font-extrabold text-xs uppercase">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
            <span>Verifique os campos obrigatórios</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5 font-brand-sans text-xs text-red-800">
            {stepErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* STEP 1: TALHERES */}
      {checkoutStep === 'talheres' && (
        <ChalkboardBox className="space-y-3.5">
          <div className="flex items-center gap-2">
            <Utensils className="w-4 h-4 text-[#465032]" />
            <h2 className="font-brand-sans font-extrabold text-sm sm:text-base text-[#2D1C15] uppercase tracking-wide">
              {cms.cutleryQuestion}
            </h2>
          </div>

          <div
            data-guide-target="cutlery_options"
            data-guided-primary-target={
              activeCheckoutGuidance.target === 'cutlery_options' ? 'true' : undefined
            }
            className={`grid grid-cols-1 sm:grid-cols-2 gap-1 p-1 rounded-[12px] bg-[#F4ECE1] border border-[#2D1C15]/10 transition-shadow ${
              isNextStepBlinking && activeCheckoutGuidance.target === 'cutlery_options'
                ? 'animate-guided-option-pulse'
                : ''
            }`}
          >
            <button
              type="button"
              data-narrate={cms.cutleryYesLabel}
              onClick={() => {
                setStepErrors([]);
                onUpdateForm({ cutlery: 'sim' });
                scheduleAutoAdvance('dados', 240);
              }}
              className={`min-h-[44px] rounded-[9px] px-4 py-2 font-brand-sans font-bold text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-all active:scale-[0.985] ${
                form.cutlery === 'sim'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/16 shadow-xs'
                  : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              {form.cutlery === 'sim' && <Check className="w-4 h-4 text-[#3E482A] stroke-[2.5]" />}
              <span>{cms.cutleryYesLabel}</span>
            </button>

            <button
              type="button"
              data-narrate={cms.cutleryNoLabel}
              onClick={() => {
                setStepErrors([]);
                onUpdateForm({ cutlery: 'nao' });
                scheduleAutoAdvance('dados', 240);
              }}
              className={`min-h-[44px] rounded-[9px] px-4 py-2 font-brand-sans font-bold text-xs sm:text-[13px] flex items-center justify-center gap-2 transition-all active:scale-[0.985] ${
                form.cutlery === 'nao'
                  ? 'bg-[#3E482A] text-[#FAF6EA] shadow-xs'
                  : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              <Leaf className="w-4 h-4 shrink-0" />
              <span>{cms.cutleryNoLabel}</span>
            </button>
          </div>
        </ChalkboardBox>
      )}

      {/* STEP 2: DADOS DO CLIENTE */}
      {checkoutStep === 'dados' && (
        <ChalkboardBox className="space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="font-brand-sans font-extrabold text-sm sm:text-base text-[#2D1C15] uppercase tracking-wide flex items-center gap-2">
              <User className="w-4 h-4 text-[#465032]" />
              <span>{cms.customerTitle}</span>
            </h2>

            {lastOrder?.customerName && !form.customerName.trim() && (
              <button
                type="button"
                onClick={() => {
                  setStepErrors([]);
                  onUpdateForm({
                    customerName: lastOrder.customerName,
                    customerPhone: lastOrder.customerPhone
                      ? formatPhoneBR(lastOrder.customerPhone)
                      : form.customerPhone,
                  });
                }}
                className="px-2.5 py-1 rounded-full bg-[#EEF3EB] hover:bg-[#E2ECDC] border border-[#3E482A]/20 text-[#3E482A] font-brand-sans font-bold text-[11px] transition-colors active:scale-95"
              >
                Usar dados de {lastOrder.customerName.split(' ')[0]}
              </button>
            )}
          </div>

          <div>
            <label
              htmlFor="customer-name"
              className="flex items-center gap-1.5 font-brand-sans font-extrabold text-xs text-[#2D1C15] uppercase tracking-wide mb-1.5"
            >
              <User className="w-3.5 h-3.5 text-[#465032] shrink-0" aria-hidden="true" />
              <span>{cms.customerNameLabel}</span>
            </label>
            <input
              id="customer-name"
              type="text"
              value={form.customerName}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && form.customerName.trim()) {
                  e.preventDefault();
                  handleNextStep();
                }
              }}
              onChange={(e) => {
                setStepErrors([]);
                onUpdateForm({ customerName: e.target.value });
              }}
              className={`w-full min-h-[48px] rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none px-4 py-2.5 font-brand-sans text-sm sm:text-base text-[#2D1C15] transition-shadow ${
                isNextStepBlinking && activeCheckoutGuidance.target === 'customer_name'
                  ? 'animate-guided-option-pulse'
                  : ''
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="customer-phone"
              className="flex items-center gap-1.5 font-brand-sans font-extrabold text-xs text-[#2D1C15] uppercase tracking-wide mb-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-[#465032]" />
              <span>{cms.customerPhoneLabel.replace(/\s*\*+\s*$/, '')}</span>
            </label>
            <input
              id="customer-phone"
              type="tel"
              inputMode="tel"
              value={form.customerPhone}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && form.customerName.trim()) {
                  e.preventDefault();
                  handleNextStep();
                }
              }}
              onChange={(e) => {
                setStepErrors([]);
                onUpdateForm({ customerPhone: formatPhoneBR(e.target.value) });
              }}
              className="w-full min-h-[48px] rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none px-4 py-2.5 font-brand-sans text-sm sm:text-base text-[#2D1C15] tabular-nums"
            />
            {(() => {
              const digitsCount = form.customerPhone.replace(/\D/g, '').length;
              if (digitsCount > 0 && digitsCount < 10) {
                return (
                  <p className="mt-1 font-brand-sans text-[11px] text-[#6B4D3E]">
                    Dica: informe DDD + número completo (10 ou 11 dígitos) para retorno no WhatsApp.
                  </p>
                );
              }
              return null;
            })()}
          </div>

          {renderCustomFieldsForStep('dados')}
        </ChalkboardBox>
      )}

      {/* STEP 3: FORMA DE ATENDIMENTO & ENDEREÇO */}
      {checkoutStep === 'atendimento' && (
        <ChalkboardBox className="space-y-3.5">
          <div className="flex items-center gap-2">
            <MotorcycleIcon className="w-4 h-4 text-[#465032]" />
            <h2 className="font-brand-sans font-extrabold text-sm sm:text-base text-[#2D1C15] uppercase tracking-wide">
              {cms.serviceTitle}
            </h2>
          </div>

          <div
            data-guide-target="service_options"
            data-guided-primary-target={
              activeCheckoutGuidance.target === 'service_options' ? 'true' : undefined
            }
            className={`grid grid-cols-2 gap-1 p-1 rounded-[12px] bg-[#F4ECE1] border border-[#2D1C15]/10 transition-shadow ${
              isNextStepBlinking && activeCheckoutGuidance.target === 'service_options'
                ? 'animate-guided-option-pulse'
                : ''
            }`}
          >
            <button
              type="button"
              data-narrate={cms.deliveryLabel}
              onClick={() => {
                cancelAutoAdvance();
                setStepErrors([]);
                onUpdateForm({ serviceType: 'entregar' });
              }}
              className={`min-h-[42px] rounded-[9px] px-3 py-2 font-brand-sans font-bold text-xs sm:text-[13px] flex items-center justify-center gap-1.5 transition-all active:scale-[0.985] ${
                form.serviceType === 'entregar'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/16 shadow-xs'
                  : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              <MotorcycleIcon className={`w-4 h-4 shrink-0 ${form.serviceType === 'entregar' ? 'text-[#3E482A]' : ''}`} />
              <span>{cms.deliveryLabel}</span>
            </button>

            <button
              type="button"
              data-narrate={cms.pickupLabel}
              onClick={() => {
                setStepErrors([]);
                onUpdateForm({ serviceType: 'retirar' });
                const hasRequiredCustomFields = customFields.some(
                  (f) =>
                    f.active &&
                    f.step === 'atendimento' &&
                    f.required &&
                    !form.customFieldValues?.[f.id]?.trim()
                );
                if (getStoreOperatingStatus().isOpen && !hasRequiredCustomFields) {
                  scheduleAutoAdvance('pagamento', 360);
                }
              }}
              className={`min-h-[42px] rounded-[9px] px-3 py-2 font-brand-sans font-bold text-xs sm:text-[13px] flex items-center justify-center gap-1.5 transition-all active:scale-[0.985] ${
                form.serviceType === 'retirar'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/16 shadow-xs'
                  : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              <Store className={`w-4 h-4 shrink-0 ${form.serviceType === 'retirar' ? 'text-[#3E482A]' : ''}`} />
              <span>{cms.pickupLabel}</span>
            </button>
          </div>

          {/* Off-hours Pre-Scheduling Banner (confirmed only when full order is submitted) */}
          <SundayScheduleBanner
            isScheduledForMonday={form.isScheduledForMonday !== false}
            selectedSlotId={form.sundaySlotId || MONDAY_OPENING_SLOTS[0].id}
            hasOrderItems={itemsSubtotal > 0}
            onToggleSchedule={(enabled) => onUpdateForm({ isScheduledForMonday: enabled })}
            onSelectSlot={(slotId) =>
              onUpdateForm({ sundaySlotId: slotId, isScheduledForMonday: true })
            }
            confirmCtaLabel={
              form.serviceType === 'retirar'
                ? 'Salvar Horário e Avançar'
                : 'Salvar Horário e Preencher Endereço'
            }
            onConfirmSchedule={() => {
              if (form.serviceType === 'retirar') {
                const hasRequiredCustomFields = customFields.some(
                  (f) =>
                    f.active &&
                    f.step === 'atendimento' &&
                    f.required &&
                    !form.customFieldValues?.[f.id]?.trim()
                );
                if (!hasRequiredCustomFields) {
                  setStepErrors([]);
                  onChangeStep('pagamento');
                  return;
                }
              }
              const targetEl = document.querySelector('[data-auto-focus-target="true"]');
              if (targetEl instanceof HTMLElement) {
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }}
          />

          {/* Retirar na loja details */}
          {form.serviceType === 'retirar' && (
            <div
              data-auto-focus-target="true"
              className="pt-3 border-t border-[#2D1C15]/8 space-y-2"
            >
              <div className="bg-[#EAEFE2] border border-[#465032]/25 rounded-2xl p-3.5 text-xs sm:text-sm font-brand-sans space-y-1.5">
                <div className="flex items-start gap-2.5 text-[#2D1C15]">
                  <MapPin className="w-4 h-4 text-[#465032] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-extrabold text-[#465032] uppercase text-[11px]">
                      Endereço da loja para retirada
                    </p>
                    <p className="font-bold text-[#2D1C15] mt-0.5">{storeSettings.address}</p>
                    <p className="text-[#4F362B] mt-0.5 text-xs">
                      Horário: {storeSettings.hours}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Entregar details: 1. Endereço*, 2. Número* | Complemento, 3. Bairro, Observação | Referência */}
          {form.serviceType === 'entregar' && (
            <div
              data-auto-focus-target="true"
              className="pt-3 border-t border-[#2D1C15]/8 space-y-3"
            >
              <SharedDeliveryCheckoutBox
                storeSettings={storeSettings}
                deliveryZones={deliveryZones}
                mode={form.sharedDeliveryMode || 'none'}
                batchId={form.sharedDeliveryBatchId || ''}
                partnerCompanyId={form.sharedDeliveryPartnerCompanyId || ''}
                companyName={form.sharedDeliveryCompanyName || ''}
                sector={form.sharedDeliverySector || ''}
                activeBatch={activeSharedBatch}
                dishesCountInCart={dishesCountInCart}
                baseZoneFee={
                  feeInfo.originalFeeBeforeFree ??
                  selectedZone?.fee ??
                  storeSettings.defaultDeliveryFee ??
                  0
                }
                onPatchForm={(patch) => {
                  setStepErrors([]);
                  onUpdateForm(patch);
                }}
                onBatchLoaded={onSharedBatchLoaded}
              />

              {!(
                form.sharedDeliveryMode === 'join_batch' ||
                form.sharedDeliveryMode === 'partner_company'
              ) && (
                <>
              {savedAddresses.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-brand-sans text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                    Endereços salvos (1 toque)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {savedAddresses.map((addr) => {
                      const lowerLabel = addr.label.toLowerCase();
                      const LabelIcon =
                        lowerLabel === 'casa'
                          ? Home
                          : lowerLabel === 'trabalho'
                            ? Briefcase
                            : MapPin;
                      const isCurrent =
                        normalizeTextKey(form.street) === normalizeTextKey(addr.street) &&
                        normalizeTextKey(form.number || '') ===
                          normalizeTextKey(addr.number || '');
                      return (
                        <div
                          key={addr.id}
                          className={`flex items-stretch rounded-2xl border overflow-hidden transition-colors ${
                            isCurrent
                              ? 'bg-[#EEF3EB] border-[#3E482A]/35'
                              : 'bg-[#FAF7F2] border-[#2D1C15]/10 hover:bg-[#F3ECE1]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setStepErrors([]);
                              const matchedLoc =
                                activeLocations.find((l) => l.id === addr.locationId) ||
                                matchDeliveryLocations(activeLocations, addr.street)
                                  .exactMatch;
                              const matchedZone = matchedLoc
                                ? activeZones.find((z) => z.id === matchedLoc.zoneId)
                                : activeZones.find((z) => z.id === addr.zoneId) ||
                                  matchDeliveryZones(activeZones, addr.neighborhood)
                                    .exactMatch;
                              onUpdateForm({
                                street: matchedLoc ? matchedLoc.name : addr.street,
                                locationId: matchedLoc
                                  ? matchedLoc.id
                                  : addr.locationId || 'outro',
                                neighborhood: matchedZone
                                  ? matchedZone.neighborhood
                                  : addr.neighborhood,
                                zoneId: matchedZone
                                  ? matchedZone.id
                                  : addr.zoneId || (addr.neighborhood ? 'outro' : ''),
                                number: addr.number || '',
                                complement: addr.complement || '',
                                reference: addr.reference || '',
                                deliveryNotes: addr.deliveryNotes || '',
                              });
                            }}
                            className="flex-1 min-w-0 px-3 py-2 text-left flex items-center gap-2"
                          >
                            <LabelIcon className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                            <div className="min-w-0">
                              <p className="font-brand-sans text-xs font-extrabold text-[#2D1C15] leading-tight">
                                {addr.label}
                              </p>
                              <p className="font-brand-sans text-[11px] text-[#6B4D3E] truncate">
                                {addr.street}
                                {addr.number ? `, ${addr.number}` : ''}
                              </p>
                            </div>
                          </button>
                          {onRemoveSavedAddress && (
                            <button
                              type="button"
                              onClick={() => onRemoveSavedAddress(addr.id)}
                              aria-label={`Remover endereço salvo ${addr.label}`}
                              className="px-2.5 text-[#6B4D3E]/65 hover:text-[#2D1C15] transition-colors flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {lastOrder?.serviceType === 'entregar' &&
                lastOrder.address?.street?.trim() &&
                !form.street.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setStepErrors([]);
                      const prevAddr = lastOrder.address;
                      const locMatch = matchDeliveryLocations(activeLocations, prevAddr.street);
                      const resolvedLoc = locMatch.exactMatch || locMatch.bestCorrection;
                      const zoneMatch = prevAddr.neighborhood
                        ? matchDeliveryZones(activeZones, prevAddr.neighborhood)
                        : null;
                      const resolvedZone = resolvedLoc
                        ? activeZones.find((z) => z.id === resolvedLoc.zoneId) || null
                        : zoneMatch?.exactMatch || zoneMatch?.bestCorrection || null;

                      onUpdateForm({
                        street: resolvedLoc ? resolvedLoc.name : prevAddr.street,
                        locationId: resolvedLoc ? resolvedLoc.id : 'outro',
                        number: prevAddr.number || '',
                        complement: prevAddr.complement || '',
                        neighborhood: resolvedZone
                          ? resolvedZone.neighborhood
                          : prevAddr.neighborhood || '',
                        zoneId: resolvedZone
                          ? resolvedZone.id
                          : prevAddr.neighborhood
                            ? 'outro'
                            : '',
                        deliveryNotes: prevAddr.deliveryNotes || '',
                        reference: '',
                      });
                    }}
                    className="w-full rounded-2xl bg-[#EEF3EB] hover:bg-[#E2ECDC] border border-[#3E482A]/20 px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors active:scale-[0.99]"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                      <span className="font-brand-sans text-xs font-bold text-[#2D1C15] truncate">
                        Usar último endereço: {lastOrder.address.street}
                        {lastOrder.address.number ? `, ${lastOrder.address.number}` : ''}
                      </span>
                    </div>
                    <span className="shrink-0 font-brand-sans text-[11px] font-extrabold text-[#3E482A] uppercase">
                      Preencher
                    </span>
                  </button>
                )}

              {/* 1. Endereço * (Busca Inteligente — preenche o Bairro automaticamente se cadastrado) */}
              <div className="relative">
                <label
                  htmlFor="delivery-street"
                  className="block font-brand-sans font-extrabold text-xs text-[#2D1C15] mb-1.5"
                >
                  1. Endereço ou CEP *
                </label>
                <div className="relative flex items-center">
                  <Search
                    className="w-4 h-4 text-[#6B4D3E]/70 absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="delivery-street"
                    type="text"
                    autoComplete="off"
                    placeholder="Digite rua, conjunto ou CEP (ex: 20973-011)..."
                    role="combobox"
                    aria-expanded={
                      addressDropdownOpen && addressMatches.suggestions.length > 0
                    }
                    aria-controls="delivery-street-listbox"
                    aria-autocomplete="list"
                    value={form.street}
                    onFocus={() => setAddressDropdownOpen(true)}
                    onBlur={() => {
                      window.setTimeout(() => handleAddressBlurOrConfirm(), 150);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddressBlurOrConfirm();
                      } else if (e.key === 'Escape') {
                        setAddressDropdownOpen(false);
                      }
                    }}
                    onChange={(e) => handleAddressInputChange(e.target.value)}
                    className="w-full min-h-[46px] rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none pl-10 pr-9 py-2 font-brand-sans text-sm text-[#2D1C15]"
                  />
                  {form.street && (
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleAddressInputChange('')}
                      aria-label="Limpar endereço"
                      className="absolute right-2.5 w-7 h-7 rounded-full text-[#6B4D3E] hover:bg-[#2D1C15]/8 flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {cepLookupStatus !== 'idle' && cepLookupLabel && (
                  <p
                    role="status"
                    className={`mt-1.5 px-1 font-brand-sans text-[11px] font-medium ${
                      cepLookupStatus === 'found'
                        ? 'text-[#3E482A]'
                        : cepLookupStatus === 'not_found'
                          ? 'text-[#8F6415]'
                          : 'text-[#6B4D3E]'
                    }`}
                  >
                    {cepLookupLabel}
                  </p>
                )}

                {addressDropdownOpen && addressMatches.suggestions.length > 0 && (
                  <ul
                    id="delivery-street-listbox"
                    role="listbox"
                    className="mt-1.5 max-h-56 overflow-y-auto rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/14 shadow-[0_12px_28px_rgba(45,28,21,0.14)] divide-y divide-[#2D1C15]/6 z-20 relative"
                  >
                    {addressMatches.suggestions.map((loc) => {
                      const parentZone = activeZones.find((z) => z.id === loc.zoneId);
                      const eff = computeEffectiveFee(loc, parentZone);
                      const isSelected = form.locationId === loc.id;
                      return (
                        <li key={loc.id} role="option" aria-selected={isSelected}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleSelectAddressSuggestion(loc)}
                            className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                              isSelected
                                ? 'bg-[#EAEFE2] text-[#2D1C15]'
                                : 'hover:bg-[#FAF6EA] text-[#2D1C15]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-brand-sans font-bold text-xs sm:text-sm truncate">
                                {loc.name}
                              </p>
                              <p className="font-brand-sans text-[11px] text-[#6B4D3E] truncate">
                                {parentZone?.neighborhood || loc.neighborhood}
                                {loc.ceps && loc.ceps.length > 0
                                  ? ` · CEP ${loc.ceps.join(' / ')}`
                                  : ''}
                                {loc.reference ? ` · ${loc.reference}` : ''}
                              </p>
                            </div>
                            <span className="shrink-0 font-brand-sans text-[11px] font-semibold text-[#465032] tabular-nums">
                              {eff > 0
                                ? formatBRL(eff)
                                : !loc.usesZoneDefaultFee && loc.individualFee === 0
                                  ? 'R$ 0,00'
                                  : 'A confirmar'}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {selectedLocationRecord?.complexStructure && (
                  <ComplexUnitSelector
                    locationId={selectedLocationRecord.id}
                    locationName={selectedLocationRecord.name}
                    structure={selectedLocationRecord.complexStructure}
                    currentNumber={form.number}
                    onSelectNumber={(num) => {
                      setStepErrors([]);
                      onUpdateForm({ number: num });
                    }}
                    onSelectComplement={(comp) => onUpdateForm({ complement: comp })}
                  />
                )}

                {selectedLocationRecord?.subSectors &&
                  selectedLocationRecord.subSectors.length > 0 && (
                    <div className="mt-2 rounded-2xl bg-[#FAF6EA] border border-[#2D1C15]/10 px-3 py-2.5 space-y-1.5">
                      <p className="font-brand-sans text-[11px] font-extrabold text-[#3E482A] uppercase tracking-wide">
                        {selectedLocationRecord.locationType === 'empresa'
                          ? `Subseção / Pavilhão (${selectedLocationRecord.subClassification || selectedLocationRecord.name})`
                          : 'Subárea / Classificação (opcional)'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedLocationRecord.subSectors.map((sub) => {
                          const activeSub =
                            form.complement.trim().toLowerCase() === sub.toLowerCase();
                          return (
                            <button
                              key={sub}
                              type="button"
                              onClick={() =>
                                onUpdateForm({
                                  complement: activeSub ? '' : sub,
                                })
                              }
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors border ${
                                activeSub
                                  ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                                  : 'bg-[#FFFFFF] text-[#2D1C15] border-[#2D1C15]/15 hover:bg-[#EEF3EB]'
                              }`}
                            >
                              {sub}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
              </div>

              {/* 2. Número * | Complemento */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="delivery-number"
                    className="block font-brand-sans font-extrabold text-xs text-[#2D1C15] mb-1.5"
                  >
                    2. Número *
                  </label>
                  <input
                    id="delivery-number"
                    type="text"
                    value={form.number}
                    onChange={(e) => {
                      setStepErrors([]);
                      onUpdateForm({ number: e.target.value });
                    }}
                    className="w-full min-h-[46px] rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none px-3.5 py-2 font-brand-sans text-sm text-[#2D1C15]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="delivery-complement"
                    className="block font-brand-sans font-extrabold text-xs text-[#2D1C15] mb-1.5"
                  >
                    Complemento
                  </label>
                  <input
                    id="delivery-complement"
                    type="text"
                    value={form.complement}
                    onChange={(e) => onUpdateForm({ complement: e.target.value })}
                    className="w-full min-h-[46px] rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none px-3.5 py-2 font-brand-sans text-sm text-[#2D1C15]"
                  />
                </div>
              </div>

              {/* 3. Bairro (Opcional — auto-preenchido ao escolher endereço cadastrado + Busca Inteligente) */}
              <div className="relative">
                <label
                  htmlFor="delivery-neighborhood"
                  className="block font-brand-sans font-extrabold text-xs text-[#2D1C15] mb-1.5"
                >
                  3. Bairro
                </label>
                <div className="relative flex items-center">
                  <Search
                    className="w-4 h-4 text-[#6B4D3E]/70 absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="delivery-neighborhood"
                    type="text"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={
                      neighborhoodDropdownOpen &&
                      neighborhoodMatches.suggestions.length > 0
                    }
                    aria-controls="delivery-neighborhood-listbox"
                    aria-autocomplete="list"
                    value={form.neighborhood}
                    onFocus={() => setNeighborhoodDropdownOpen(true)}
                    onBlur={() => {
                      window.setTimeout(() => handleNeighborhoodBlurOrConfirm(), 150);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleNeighborhoodBlurOrConfirm();
                      } else if (e.key === 'Escape') {
                        setNeighborhoodDropdownOpen(false);
                      }
                    }}
                    onChange={(e) => handleNeighborhoodInputChange(e.target.value)}
                    className="w-full min-h-[46px] rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none pl-10 pr-9 py-2 font-brand-sans text-sm text-[#2D1C15]"
                  />
                  {form.neighborhood && (
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleNeighborhoodInputChange('')}
                      aria-label="Limpar bairro"
                      className="absolute right-2.5 w-7 h-7 rounded-full text-[#6B4D3E] hover:bg-[#2D1C15]/8 flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {neighborhoodDropdownOpen &&
                  neighborhoodMatches.suggestions.length > 0 && (
                    <ul
                      id="delivery-neighborhood-listbox"
                      role="listbox"
                      className="mt-1.5 max-h-52 overflow-y-auto rounded-2xl bg-[#FFFFFF] border border-[#2D1C15]/14 shadow-[0_12px_28px_rgba(45,28,21,0.14)] divide-y divide-[#2D1C15]/6 z-20 relative"
                    >
                      {neighborhoodMatches.suggestions.map((zone) => {
                        const isSelected = form.zoneId === zone.id;
                        return (
                          <li key={zone.id} role="option" aria-selected={isSelected}>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => handleSelectZoneSuggestion(zone)}
                              className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                                isSelected
                                  ? 'bg-[#EAEFE2] text-[#2D1C15]'
                                  : 'hover:bg-[#FAF6EA] text-[#2D1C15]'
                              }`}
                            >
                              <span className="font-brand-sans font-bold text-xs sm:text-sm truncate">
                                {zone.neighborhood}
                              </span>
                              <span className="shrink-0 font-brand-sans text-[11px] font-semibold text-[#6B4D3E] tabular-nums">
                                {zone.fee > 0
                                  ? formatBRL(zone.fee)
                                  : 'Taxa a confirmar'}{' '}
                                · ~{zone.estimatedMinutes} min
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                {isUnregisteredNeighborhood && (
                  <p
                    role="status"
                    className="mt-1.5 flex items-center gap-1.5 font-brand-sans text-[11px] font-medium text-[#6B4D3E]"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#B45309]" />
                    <span>
                      Bairro fora da lista cadastrada — a taxa de entrega será confirmada pela equipe.
                    </span>
                  </p>
                )}
              </div>

              {/* Aviso educado conforme modo de atendimento (sem expor notas internas) */}
              {effectiveServiceMode === 'nao_atendida' ? (
                <div
                  role="alert"
                  className="bg-[#FDF1F0] border border-[#9E2A2B]/25 rounded-2xl px-3.5 py-3 text-xs text-[#2D1C15] space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#9E2A2B] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      No momento não realizamos entregas neste endereço. Você pode retirar
                      no balcão ou informar outro endereço.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStepErrors([]);
                      onUpdateForm({ serviceType: 'retirar' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2D1C15] hover:bg-[#3E2A20] text-[#FAF6EA] font-brand-sans text-xs font-bold transition-colors"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Trocar para Retirar no balcão</span>
                  </button>
                </div>
              ) : (
                <>
                  {effectiveServiceMode === 'ponto_encontro' && (
                    <div
                      role="status"
                      className="bg-[#FBF0CE]/75 border border-[#C4922E]/35 rounded-2xl px-3.5 py-2.5 text-xs text-[#2D1C15] flex items-start gap-2"
                    >
                      <MapPin className="w-4 h-4 text-[#8F6415] shrink-0 mt-0.5" />
                      <span className="leading-relaxed">
                        Para este endereço, a entrega é combinada na via principal ou
                        portaria. Informe abaixo o ponto de encontro de referência.
                      </span>
                    </div>
                  )}

                  {/* Status da Taxa de Entrega */}
                  {feeInfo.status === 'calculated' ? (
                    <div className="space-y-1.5">
                      <div className="bg-[#EAEFE2] border border-[#465032]/25 rounded-2xl px-3.5 py-2.5 text-xs text-[#2D1C15] flex items-center justify-between gap-2">
                        <span>
                          {feeInfo.customerBenefitApplied
                            ? `${feeInfo.customerBenefitLabel || feeInfo.ruleLabel} ✓`
                            : feeInfo.freeDeliveryApplied
                              ? `Frete Grátis Promocional (${feeInfo.neighborhoodName}) ✓`
                              : `Taxa calculada (${feeInfo.ruleLabel}):`}
                        </span>
                        <strong className="text-[#465032] text-sm tabular-nums shrink-0">
                          {feeInfo.freeDeliveryApplied
                            ? feeInfo.rule === 'isencao_cliente'
                              ? 'ISENTA'
                              : 'GRÁTIS'
                            : formatBRL(deliveryFee)}
                        </strong>
                      </div>
                      {!feeInfo.freeDeliveryApplied &&
                        typeof feeInfo.remainingForFreeDelivery === 'number' &&
                        feeInfo.remainingForFreeDelivery > 0 &&
                        feeInfo.freeDeliveryThreshold && (
                          <p className="px-2 text-[11px] font-semibold text-[#3E482A]">
                            Faltam{' '}
                            <strong className="font-price">
                              {formatBRL(feeInfo.remainingForFreeDelivery)}
                            </strong>{' '}
                            em itens para ganhar <strong>Frete Grátis</strong> em{' '}
                            {feeInfo.neighborhoodName || 'seu bairro'} (pedidos a partir de{' '}
                            <span className="font-price">
                              {formatBRL(feeInfo.freeDeliveryThreshold)}
                            </span>
                            ).
                          </p>
                        )}
                    </div>
                  ) : isManualUnregistered && !isUnregisteredNeighborhood ? (
                    <div
                      role="status"
                      className="bg-[#FBF0CE]/75 border border-[#C4922E]/40 rounded-2xl px-3.5 py-2.5 text-xs text-[#2D1C15] flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      <span className="font-semibold">
                        Endereço ainda não cadastrado. A taxa de entrega será informada pela equipe.
                      </span>
                    </div>
                  ) : feeInfo.status === 'initial_zero' ? (
                    <div className="bg-[#FBF0CE]/70 rounded-2xl px-3.5 py-2.5 text-xs text-[#2D1C15] flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#2D1C15] shrink-0 mt-0.5" />
                      <span>
                        A taxa de entrega para este local ainda não foi definida e será informada pela equipe.
                      </span>
                    </div>
                  ) : null}
                </>
              )}

              {/* Observação | Referência */}
              <div>
                <label
                  htmlFor="delivery-reference-notes"
                  className="flex items-center gap-1.5 font-brand-sans font-extrabold text-xs text-[#2D1C15] mb-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#465032]" aria-hidden="true" />
                  <span>Observação | Referência</span>
                </label>
                <textarea
                  id="delivery-reference-notes"
                  rows={2}
                  value={form.deliveryNotes || form.reference}
                  onChange={(e) =>
                    onUpdateForm({ deliveryNotes: e.target.value, reference: '' })
                  }
                  className="w-full rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none px-3.5 py-2.5 font-brand-sans text-xs sm:text-sm text-[#2D1C15] resize-none"
                />
              </div>

              {onSaveFavoriteAddress && form.street.trim() && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 font-brand-sans text-[11px] font-medium text-[#6B4D3E]">
                      <Bookmark className="w-3.5 h-3.5 text-[#3E482A]" />
                      <span>Salvar endereço como:</span>
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(['Casa', 'Trabalho'] as const).map((preset) => {
                        const alreadySaved = savedAddresses.some(
                          (addr) =>
                            addr.label.toLowerCase() === preset.toLowerCase() &&
                            normalizeTextKey(addr.street) === normalizeTextKey(form.street) &&
                            normalizeTextKey(addr.number || '') ===
                              normalizeTextKey(form.number || '')
                        );
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => onSaveFavoriteAddress(preset)}
                            className={`inline-flex items-center gap-1 px-2.5 min-h-[34px] text-[11px] font-semibold border transition-colors ${
                              alreadySaved
                                ? 'bg-[#EEF3EB] border-[#3E482A]/35 text-[#3E482A]'
                                : 'bg-[#FFFFFF] border-[#2D1C15]/15 text-[#2D1C15] hover:bg-[#FAF7F2]'
                            }`}
                          >
                            {alreadySaved ? (
                              <Check className="w-3 h-3 text-[#3E482A]" />
                            ) : preset === 'Casa' ? (
                              <Home className="w-3 h-3 text-[#6B4D3E]" />
                            ) : (
                              <Briefcase className="w-3 h-3 text-[#6B4D3E]" />
                            )}
                            <span>{preset}</span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setShowCustomLabelInput((prev) => !prev)}
                        className="inline-flex items-center gap-1 px-2.5 min-h-[34px] text-[11px] font-semibold border border-[#2D1C15]/15 bg-[#FFFFFF] text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#FAF7F2] transition-colors"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Outro</span>
                      </button>
                    </div>
                  </div>

                  {showCustomLabelInput && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={18}
                        value={customAddressLabel}
                        onChange={(e) => setCustomAddressLabel(e.target.value)}
                        placeholder="Ex.: Mãe, Igreja, Loja..."
                        aria-label="Apelido personalizado para este endereço"
                        className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#FDF7ED] border border-[#2D1C15]/15 text-xs text-[#2D1C15] focus:outline-none focus:border-[#3E482A]"
                      />
                      <button
                        type="button"
                        disabled={!customAddressLabel.trim()}
                        onClick={() => {
                          if (!customAddressLabel.trim()) return;
                          onSaveFavoriteAddress(customAddressLabel.trim());
                          setCustomAddressLabel('');
                          setShowCustomLabelInput(false);
                        }}
                        className="px-3.5 min-h-[38px] bg-[#3E482A] text-[#FAF6EA] text-xs font-semibold disabled:opacity-45 hover:bg-[#4B5734] transition-colors"
                      >
                        Salvar
                      </button>
                    </div>
                  )}
                </div>
              )}
                </>
              )}
            </div>
          )}

          {renderCustomFieldsForStep('atendimento')}
        </ChalkboardBox>
      )}

      {/* STEP 4: FORMA DE PAGAMENTO */}
      {checkoutStep === 'pagamento' && (
        <ChalkboardBox className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#465032]" />
              <h2 className="font-brand-sans font-extrabold text-sm sm:text-base text-[#2D1C15] uppercase tracking-wide">
                {cms.paymentTitle}
              </h2>
            </div>
            <span className="font-brand-sans font-black text-sm text-[#2D1C15] bg-[#FBF0CE] rounded-full px-3 py-0.5 tabular-nums">
              {formatBRL(totalWithDelivery)}
            </span>
          </div>

          {lastOrder?.paymentMethod &&
            !form.paymentMethod &&
            !(lastOrder.paymentMethod === 'pix' && !isPixAvailable) &&
            (() => {
            const prevMethod = lastOrder.paymentMethod;
            const prevCardLabel =
              lastOrder.cardSubType === 'credito'
                ? 'Cartão Crédito'
                : lastOrder.cardSubType === 'debito'
                  ? 'Cartão Débito'
                  : lastOrder.cardSubType === 'voucher'
                    ? 'Cartão Voucher'
                    : 'Cartão';
            const prevLabel =
              prevMethod === 'pix'
                ? 'PIX'
                : prevMethod === 'cartao'
                  ? prevCardLabel
                  : lastOrder.needsChange === false
                    ? 'Dinheiro (S/ troco)'
                    : 'Dinheiro';

            return (
              <button
                type="button"
                onClick={() => {
                  cancelAutoAdvance();
                  setStepErrors([]);
                  if (prevMethod === 'pix') {
                    onUpdateForm({ paymentMethod: 'pix' });
                    return;
                  }
                  if (prevMethod === 'cartao') {
                    onUpdateForm({
                      paymentMethod: 'cartao',
                      cardSubType: lastOrder.cardSubType || null,
                      pixPaid: false,
                      pixVerificationStatus: undefined,
                      pixGatewayProvider: undefined,
                      pixGatewayPaymentId: undefined,
                      pixEndToEndId: undefined,
                      pixVerifiedAmount: undefined,
                      pixVerifiedAtMs: undefined,
                      pixVerificationMessage: undefined,
                      pixPayerName: undefined,
                    });
                    if (lastOrder.cardSubType && canAutoOpenSummary) {
                      scheduleAutoAdvance('summary', 260);
                    }
                    return;
                  }
                  const parsedPrevChange = lastOrder.changeFor
                    ? parseCurrencyInput(lastOrder.changeFor)
                    : null;
                  const prevChangeValid =
                    parsedPrevChange !== null && parsedPrevChange >= totalWithDelivery;
                  onUpdateForm({
                    paymentMethod: 'dinheiro',
                    needsChange: lastOrder.needsChange ?? null,
                    changeFor:
                      lastOrder.needsChange === true && prevChangeValid
                        ? lastOrder.changeFor
                        : '',
                    pixPaid: false,
                    pixVerificationStatus: undefined,
                    pixGatewayProvider: undefined,
                    pixGatewayPaymentId: undefined,
                    pixEndToEndId: undefined,
                    pixVerifiedAmount: undefined,
                    pixVerifiedAtMs: undefined,
                    pixVerificationMessage: undefined,
                    pixPayerName: undefined,
                  });
                  if (lastOrder.needsChange === false && canAutoOpenSummary) {
                    scheduleAutoAdvance('summary', 260);
                  }
                }}
                className="w-full rounded-2xl bg-[#EEF3EB] hover:bg-[#E2ECDC] border border-[#3E482A]/20 px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors active:scale-[0.99]"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <CreditCard className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
                  <span className="font-brand-sans text-xs font-bold text-[#2D1C15] truncate">
                    Repetir: {prevLabel}
                  </span>
                </div>
                <span className="shrink-0 font-brand-sans text-[11px] font-extrabold text-[#3E482A] uppercase">
                  Usar
                </span>
              </button>
            );
          })()}

          <div
            data-guide-target="payment_options"
            data-guided-primary-target={
              activeCheckoutGuidance.target === 'payment_options' ? 'true' : undefined
            }
            className={`grid ${
              isPixAvailable ? 'grid-cols-3' : 'grid-cols-2'
            } gap-1 p-1 rounded-[12px] bg-[#F4ECE1] border border-[#2D1C15]/10 transition-shadow ${
              isNextStepBlinking && activeCheckoutGuidance.target === 'payment_options'
                ? 'animate-guided-option-pulse'
                : ''
            }`}
          >
            {isPixAvailable && (
              <button
                type="button"
                data-narrate="Pagamento via PIX"
                onClick={() => {
                  cancelAutoAdvance();
                  setStepErrors([]);
                  onUpdateForm({ paymentMethod: 'pix' });
                }}
                className={`min-h-[44px] rounded-[9px] px-2 py-2 font-brand-sans font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.985] ${
                  form.paymentMethod === 'pix'
                    ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/16 shadow-xs'
                    : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/60'
                }`}
              >
                <QrCode className={`w-4 h-4 shrink-0 ${form.paymentMethod === 'pix' ? 'text-[#3E482A]' : ''}`} />
                <span>PIX</span>
              </button>
            )}

            <button
              type="button"
              data-narrate="Pagamento em dinheiro"
              onClick={() => {
                cancelAutoAdvance();
                setStepErrors([]);
                onUpdateForm({
                  paymentMethod: 'dinheiro',
                  pixPaid: false,
                  pixVerificationStatus: undefined,
                  pixGatewayProvider: undefined,
                  pixGatewayPaymentId: undefined,
                  pixEndToEndId: undefined,
                  pixVerifiedAmount: undefined,
                  pixVerifiedAtMs: undefined,
                  pixVerificationMessage: undefined,
                  pixPayerName: undefined,
                });
              }}
              className={`min-h-[44px] rounded-[9px] px-2 py-2 font-brand-sans font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.985] ${
                form.paymentMethod === 'dinheiro'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/16 shadow-xs'
                  : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              <Banknote className={`w-4 h-4 shrink-0 ${form.paymentMethod === 'dinheiro' ? 'text-[#3E482A]' : ''}`} />
              <span>Dinheiro</span>
            </button>

            <button
              type="button"
              data-narrate="Pagamento com cartão"
              onClick={() => {
                cancelAutoAdvance();
                setStepErrors([]);
                onUpdateForm({
                  paymentMethod: 'cartao',
                  pixPaid: false,
                  pixVerificationStatus: undefined,
                  pixGatewayProvider: undefined,
                  pixGatewayPaymentId: undefined,
                  pixEndToEndId: undefined,
                  pixVerifiedAmount: undefined,
                  pixVerifiedAtMs: undefined,
                  pixVerificationMessage: undefined,
                  pixPayerName: undefined,
                });
              }}
              className={`min-h-[44px] rounded-[9px] px-2 py-2 font-brand-sans font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.985] ${
                form.paymentMethod === 'cartao'
                  ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/16 shadow-xs'
                  : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/60'
              }`}
            >
              <CreditCard className={`w-4 h-4 shrink-0 ${form.paymentMethod === 'cartao' ? 'text-[#3E482A]' : ''}`} />
              <span>Cartão</span>
            </button>
          </div>

          {!isPixAvailable && (
            <p className="text-[11px] text-[#6B4D3E] font-brand-sans">
              Pagamento via PIX temporariamente desativado pela loja. Disponível em Dinheiro ou Cartão.
            </p>
          )}

          {/* Discreet Promotional Coupon Box */}
          {(activeStoreCoupons.length > 0 || Boolean(form.couponCode)) && (
            <div className="pt-2 border-t border-[#2D1C15]/8 space-y-2">
              <button
                type="button"
                onClick={() => setCouponOpen((v) => !v)}
                className="w-full min-h-[44px] px-3 rounded-[3px] bg-[#FAF6EA] hover:bg-[#F5EDE3] border border-[#2D1C15]/14 flex items-center justify-between gap-2 text-xs font-brand-sans font-bold text-[#2D1C15] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Tag className="w-4 h-4 text-[#3E482A] shrink-0" />
                  <span className="truncate">
                    {couponEval.valid && couponEval.coupon
                      ? `Cupom ${couponEval.coupon.code} aplicado (-${formatBRL(couponDiscount)})`
                      : 'Tem um cupom de desconto?'}
                  </span>
                </span>
                {couponOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#6B4D3E] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6B4D3E] shrink-0" />
                )}
              </button>

              {couponOpen && (
                <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-lg p-3 space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(normalizeCouponCode(e.target.value));
                        setCouponFeedback(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyCouponCode();
                        }
                      }}
                      placeholder="Ex: PRIMEIROAPP"
                      aria-label="Código do cupom promocional"
                      className="flex-1 min-w-0 min-h-[44px] px-3 rounded-[3px] bg-[#FBF7F0] border border-[#2D1C15]/15 focus:border-[#3E482A] focus:outline-none text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-[#2D1C15]"
                    />
                    {couponEval.valid ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCouponInput('');
                          setCouponFeedback(null);
                          onUpdateForm({ couponCode: '' });
                        }}
                        className="min-h-[44px] px-3.5 rounded-[3px] bg-[#F8F2EA] hover:bg-[#EFE7DC] border border-[#2D1C15]/18 text-[#2D1C15] text-xs font-bold uppercase tracking-wider shrink-0 transition-colors"
                      >
                        Remover
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApplyCouponCode()}
                        className="min-h-[44px] px-4 rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] text-xs font-bold uppercase tracking-wider shrink-0 transition-colors"
                      >
                        Aplicar
                      </button>
                    )}
                  </div>

                  {couponFeedback && (
                    <p
                      role="status"
                      className={`text-xs font-semibold px-2.5 py-2 rounded-[3px] border ${
                        couponFeedback.type === 'ok'
                          ? 'bg-[#EEF3EB] border-[#3E482A]/25 text-[#3E482A]'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {couponFeedback.text}
                    </p>
                  )}

                  {activeStoreCoupons.length > 0 && !couponEval.valid && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
                        Cupons disponíveis hoje:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {activeStoreCoupons.slice(0, 4).map((cp) => (
                          <button
                            key={cp.id}
                            type="button"
                            onClick={() => handleApplyCouponCode(cp.code)}
                            className="w-full min-h-[44px] px-2.5 py-1.5 rounded-[3px] bg-[#FBF7F0] hover:bg-[#EEF3EB] border border-[#2D1C15]/14 text-left transition-colors"
                          >
                            <span className="block font-mono font-bold text-xs text-[#3E482A]">
                              {cp.code} ·{' '}
                              {cp.discountType === 'percent'
                                ? `${cp.discountValue}% OFF`
                                : `-${formatBRL(cp.discountValue)}`}
                            </span>
                            <span className="block text-[11px] text-[#6B4D3E] truncate">
                              {cp.minSubtotal > 0
                                ? `Pedido mín. ${formatBRL(cp.minSubtotal)}`
                                : cp.title}
                              {cp.validUntilHour ? ` · até ${cp.validUntilHour}` : ''}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* PIX Details (Key, Gateway QR/Status Polling + Automatic Receipt Validation) */}
          {form.paymentMethod === 'pix' && (
            <div data-auto-focus-target="true">
              <QrCodePix
                amount={totalWithDelivery}
                storeSettings={storeSettings}
                hasPendingDeliveryFee={
                  feeInfo.status === 'initial_zero' || feeInfo.status === 'unregistered'
                }
                customerName={form.customerName}
                sessionKey={`checkout-${form.customerPhone.replace(/\D/g, '') || 'guest'}`}
                verificationState={{
                  pixPaid: form.pixPaid,
                  pixVerificationStatus: form.pixVerificationStatus,
                  pixGatewayProvider: form.pixGatewayProvider,
                  pixGatewayPaymentId: form.pixGatewayPaymentId,
                  pixEndToEndId: form.pixEndToEndId,
                  pixVerifiedAmount: form.pixVerifiedAmount,
                  pixVerifiedAtMs: form.pixVerifiedAtMs,
                  pixVerificationMessage: form.pixVerificationMessage,
                  pixPayerName: form.pixPayerName,
                }}
                onPixVerified={(result) => {
                  if (result.verified) {
                    onUpdateForm({
                      pixPaid: true,
                      pixVerificationStatus: result.verificationStatus,
                      pixGatewayProvider: result.provider,
                      pixGatewayPaymentId: result.paymentId,
                      pixEndToEndId: result.e2eid,
                      pixVerifiedAmount: result.paidAmount,
                      pixVerifiedAtMs: result.verifiedAtMs || Date.now(),
                      pixVerificationMessage: result.message,
                      pixPayerName: result.payerName,
                    });
                  } else {
                    onUpdateForm({
                      pixPaid: false,
                      pixVerificationStatus: result.verificationStatus,
                      pixVerificationMessage: result.message,
                    });
                  }
                }}
              />
            </div>
          )}

          {/* Dinheiro Details (Ask change, validate >= total, compute change) */}
          {form.paymentMethod === 'dinheiro' && (
            <div
              data-auto-focus-target="true"
              className="mt-2 pt-3 border-t border-[#2D1C15]/8 space-y-2.5"
            >
              <p className="font-brand-sans font-extrabold text-xs sm:text-sm text-[#2D1C15]">
                Precisa de troco? *
              </p>
              <div
                data-guide-target="cash_change_choice"
                data-guided-primary-target={
                  activeCheckoutGuidance.target === 'cash_change_choice' ? 'true' : undefined
                }
                className={`grid grid-cols-2 gap-2.5 rounded-[10px] transition-shadow ${
                  isNextStepBlinking && activeCheckoutGuidance.target === 'cash_change_choice'
                    ? 'animate-guided-option-pulse'
                    : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    cancelAutoAdvance();
                    setStepErrors([]);
                    onUpdateForm({ needsChange: true });
                  }}
                  className={`min-h-[44px] rounded-[8px] font-brand-sans font-bold text-xs uppercase tracking-wide transition-all active:scale-95 ${
                    form.needsChange === true
                      ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                      : 'bg-[#FAF6EA] border border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#F3EBDC]'
                  }`}
                >
                  Sim, preciso de troco
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStepErrors([]);
                    onUpdateForm({ needsChange: false, changeFor: '' });
                    if (canAutoOpenSummary) {
                      scheduleAutoAdvance('summary', 260);
                    }
                  }}
                  className={`min-h-[44px] rounded-[8px] font-brand-sans font-bold text-xs uppercase tracking-wide transition-all active:scale-95 ${
                    form.needsChange === false
                      ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                      : 'bg-[#FAF6EA] border border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#F3EBDC]'
                  }`}
                >
                  Não preciso
                </button>
              </div>

              {form.needsChange === true && (
                <div className="space-y-2">
                  <label
                    htmlFor="change-for"
                    className="block font-brand-sans font-extrabold text-xs text-[#2D1C15]"
                  >
                    Troco para quanto? (R$) * — Mínimo {formatBRL(totalWithDelivery)}
                  </label>
                  <input
                    id="change-for"
                    type="text"
                    inputMode="decimal"
                    value={form.changeFor}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && cashChangeCheck?.valid) {
                        e.preventDefault();
                        handleNextStep();
                      }
                    }}
                    onChange={(e) => {
                      setStepErrors([]);
                      onUpdateForm({ changeFor: e.target.value });
                    }}
                    className={`w-full min-h-[46px] rounded-2xl bg-[#FDF7ED] border border-[#2D1C15]/12 focus:border-[#465032] focus:outline-none px-3.5 py-2 font-brand-sans text-sm text-[#2D1C15] tabular-nums transition-shadow ${
                      isNextStepBlinking && activeCheckoutGuidance.target === 'cash_change_value'
                        ? 'animate-guided-option-pulse'
                        : ''
                    }`}
                  />

                  {/* Quick banknote shortcuts above order total */}
                  <div className="grid grid-cols-3 gap-2">
                    {getSuggestedCashBills(totalWithDelivery).map((bill) => {
                      const billText = `${bill},00`;
                      const parsedCurrent = parseCurrencyInput(form.changeFor);
                      const isBillSelected =
                        parsedCurrent !== null && Math.abs(parsedCurrent - bill) < 0.01;
                      return (
                        <button
                          key={bill}
                          type="button"
                          onClick={() => {
                            setStepErrors([]);
                            onUpdateForm({ changeFor: billText });
                          }}
                          className={`min-h-[40px] rounded-xl font-price font-bold text-xs tabular-nums transition-all active:scale-95 ${
                            isBillSelected
                              ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                              : 'bg-[#FAF6EA] border border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#F3EBDC]'
                          }`}
                        >
                          R$ {bill}
                        </button>
                      );
                    })}
                  </div>

                  {form.changeFor.trim() && cashChangeCheck && !cashChangeCheck.valid && (
                    <div className="bg-red-50 border border-red-300 rounded-2xl px-3.5 py-2.5 text-xs text-red-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                      <span>{cashChangeCheck.error}</span>
                    </div>
                  )}

                  {cashChangeCheck && cashChangeCheck.valid && cashChangeCheck.changeAmount !== null && (
                    <div className="space-y-2">
                      <div className="bg-[#EAEFE2] border border-[#465032]/25 rounded-2xl px-3.5 py-2.5 text-xs text-[#2D1C15] flex items-center justify-between gap-2">
                        <span>
                          Troco calculado a levar:
                          {(feeInfo.status === 'initial_zero' ||
                            feeInfo.status === 'unregistered') && (
                            <span className="block text-[10px] text-[#6B4D3E]">
                              (Baseado no subtotal atual; pode variar após definição da taxa de entrega)
                            </span>
                          )}
                        </span>
                        <strong className="text-[#465032] text-sm tabular-nums shrink-0">
                          {formatBRL(cashChangeCheck.changeAmount)}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={handleNextStep}
                        className="w-full min-h-[44px] rounded-xl bg-[#3E482A] hover:bg-[#333C22] text-[#FAF6EA] font-brand-sans font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 shadow-xs"
                      >
                        <ClipboardCheck className="w-4 h-4" />
                        <span>Confirmar troco e revisar</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

            </div>
          )}

          {/* Cartão Details */}
          {form.paymentMethod === 'cartao' && (
            <div
              data-auto-focus-target="true"
              className="mt-2 pt-3 border-t border-[#2D1C15]/8 space-y-2.5"
            >
              <p className="font-brand-sans font-extrabold text-xs sm:text-sm text-[#2D1C15]">
                Selecione a modalidade do cartão: *
              </p>
              <div
                data-guide-target="card_subtype"
                data-guided-primary-target={
                  activeCheckoutGuidance.target === 'card_subtype' ? 'true' : undefined
                }
                className={`grid grid-cols-3 gap-2 rounded-[10px] transition-shadow ${
                  isNextStepBlinking && activeCheckoutGuidance.target === 'card_subtype'
                    ? 'animate-guided-option-pulse'
                    : ''
                }`}
              >
                {(['credito', 'debito', 'voucher'] as const).map((sub) => {
                  const labels = {
                    credito: 'Crédito',
                    debito: 'Débito',
                    voucher: 'Voucher',
                  };
                  const selected = form.cardSubType === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      data-narrate={`Cartão ${labels[sub]}`}
                      onClick={() => {
                        setStepErrors([]);
                        onUpdateForm({ cardSubType: sub });
                        if (canAutoOpenSummary) {
                          scheduleAutoAdvance('summary', 260);
                        }
                      }}
                      className={`min-h-[44px] rounded-[8px] font-brand-sans font-bold text-xs uppercase tracking-wide transition-all active:scale-95 ${
                        selected
                          ? 'bg-[#3E482A] text-[#FAF6EA] border border-[#3E482A]'
                          : 'bg-[#FAF6EA] border border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#F3EBDC]'
                      }`}
                    >
                      {labels[sub]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </ChalkboardBox>
      )}

      {/* Sticky Guided Navigation Footer — Always reachable without hunting */}
      <div
        data-sticky-bottom-bar="true"
        className="sticky bottom-0 z-30 -mx-1 px-1 pt-2 pb-2.5 mt-auto bg-[#FBF7F0]/95 backdrop-blur-xs border-t border-[#2D1C15]/10 space-y-1.5"
      >
        <p className="font-brand-sans text-[11.5px] font-medium text-[#6B4D3E] px-0.5 truncate">
          Passo {currentIdx + 1} de {CHECKOUT_STEPS.length} · {activeCheckoutGuidance.hint}
        </p>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrevStep}
            className="min-h-[46px] px-2 bg-transparent text-[#4F362B] hover:text-[#2D1C15] font-brand-sans font-semibold text-xs sm:text-[13px] tracking-wide inline-flex items-center justify-center gap-1 shrink-0 active:scale-[0.985] transition-colors"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.2] shrink-0" />
            <span>Voltar</span>
          </button>

          <button
            type="button"
            data-next-step="true"
            data-narrate={
              currentIdx < CHECKOUT_STEPS.length - 1 ? 'Avançar etapa' : 'Ir para revisão final'
            }
            onClick={handleNextStep}
            className={`flex-1 btn-quiet-primary h-[46px] px-5 font-brand-sans flex items-center justify-center gap-1.5 ${
              isNextStepBlinking && activeCheckoutGuidance.target === 'next_cta'
                ? 'animate-next-step-blink'
                : ''
            }`}
          >
            {currentIdx < CHECKOUT_STEPS.length - 1 ? (
              <>
                <span>AVANÇAR</span>
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </>
            ) : (
              <>
                <ClipboardCheck className="w-4 h-4" />
                <span>REVISÃO FINAL</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ResumoPedidoScreenProps {
  dishes: AssembledDish[];
  portions: SelectedPortion[];
  portionsNotes: string;
  form: CheckoutFormState;
  itemsSubtotal: number;
  storeSettings: StoreSettings;
  deliveryZones: DeliveryZone[];
  deliveryLocations: DeliveryLocation[];
  customerDeliveryBenefit?: DeliveryBenefitToken | null;
  activeSharedBatch?: SharedDeliveryBatchRecord | null;
  customFields?: CustomCheckoutField[];
  birthdayGiftSummary?: { portionName: string; beverageName: string } | null;
  customerPreferencesNote?: string;
  isNextStepBlinking?: boolean;
  submitting: boolean;
  canMarkTestOrder?: boolean;
  onToggleTestOrder?: (isTest: boolean) => void;
  onEditItems: () => void;
  onEditDetails: (step?: CheckoutStepId, focusFieldId?: string) => void;
  onRemoveDish?: (uid: string) => void;
  onRemovePortion?: (itemId: string) => void;
  onCancelSchedule?: () => void;
  onClearOrder?: () => void;
  onSubmitOrder: () => void;
}

export const ResumoPedidoScreen: React.FC<ResumoPedidoScreenProps> = ({
  dishes,
  portions,
  portionsNotes,
  form,
  itemsSubtotal,
  storeSettings,
  deliveryZones,
  deliveryLocations,
  customerDeliveryBenefit = null,
  activeSharedBatch = null,
  customFields = [],
  birthdayGiftSummary = null,
  customerPreferencesNote = '',
  isNextStepBlinking = false,
  submitting,
  canMarkTestOrder = false,
  onToggleTestOrder,
  onEditItems,
  onEditDetails,
  onRemoveDish,
  onRemovePortion,
  onCancelSchedule,
  onClearOrder,
  onSubmitOrder,
}) => {
  const [confirmClearOrder, setConfirmClearOrder] = useState(false);
  const isOffHoursScheduled =
    !getStoreOperatingStatus().isOpen && form.isScheduledForMonday !== false;
  const feeInfo = resolveDeliveryFeeInfo(
    form,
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
    form.couponCode,
    storeSettings.promoCoupons,
    itemsSubtotal,
    form.serviceType
  );
  const couponDiscount = couponEval.valid ? couponEval.discountAmount : 0;
  const customerOrderDiscount = feeInfo.customerOrderDiscount || 0;
  const grandTotal = Number(
    Math.max(0, itemsSubtotal - couponDiscount - customerOrderDiscount + deliveryFee).toFixed(2)
  );
  const selectedZoneRecord = deliveryZones.find(
    (z) => z.active && z.id === form.zoneId
  );
  const selectedLocationRecord = deliveryLocations.find(
    (l) => l.active && l.id === form.locationId
  );
  const isDeliveryBlockedByArea =
    form.serviceType === 'entregar' &&
    resolveEffectiveServiceMode(selectedLocationRecord, selectedZoneRecord) === 'nao_atendida';
  const isPixAvailableNow =
    storeSettings.pixEnabled !== false && Boolean(String(storeSettings.pixKey || '').trim());

  const errors = getOrderValidationErrors(
    dishes,
    portions,
    form,
    grandTotal,
    customFields
  );
  if (isDeliveryBlockedByArea) {
    errors.push(
      'A área selecionada não possui entrega disponível. Altere o endereço ou escolha Retirar na loja.'
    );
  }
  if (form.paymentMethod === 'pix' && !isPixAvailableNow) {
    errors.push('Pagamento via PIX indisponível no momento. Escolha Dinheiro ou Cartão.');
  }
  const isValid = errors.length === 0;

  const handleFixPendingData = () => {
    if (dishes.length === 0 && portions.length === 0) {
      onEditItems();
      return;
    }
    const orderedSteps: CheckoutStepId[] = ['talheres', 'dados', 'atendimento', 'pagamento'];
    for (const step of orderedSteps) {
      if (
        (step === 'atendimento' && isDeliveryBlockedByArea) ||
        (step === 'pagamento' && form.paymentMethod === 'pix' && !isPixAvailableNow) ||
        getCheckoutStepValidationErrors(step, form, grandTotal, customFields).length > 0
      ) {
        onEditDetails(step);
        return;
      }
    }
    onEditDetails('talheres');
  };

  const cashCalc =
    form.paymentMethod === 'dinheiro' && form.needsChange === true
      ? calculateCashChange(form.changeFor, grandTotal)
      : null;

  const pixAutoVerified = isCheckoutPixVerifiedForTotal(form, grandTotal);

  const formatPaymentSummary = () => {
    if (!form.paymentMethod) return 'Não informado';
    if (form.paymentMethod === 'pix') {
      if (pixAutoVerified) {
        return `PIX (${storeSettings.pixBank}) • Confirmado Automaticamente ✓`;
      }
      return `PIX (${storeSettings.pixBank} — ${storeSettings.pixHolder}) • Aguardando confirmação`;
    }
    if (form.paymentMethod === 'dinheiro') {
      if (form.needsChange === true) {
        const changeText =
          cashCalc && cashCalc.valid && cashCalc.changeAmount !== null
            ? ` • Troco: ${formatBRL(cashCalc.changeAmount)}`
            : '';
        return `Dinheiro (Troco para R$ ${form.changeFor}${changeText}) • Aguardando confirmação`;
      }
      if (form.needsChange === false) {
        return 'Dinheiro (Não precisa de troco) • Aguardando confirmação';
      }
      return 'Dinheiro (Troco não informado)';
    }
    const cardLabel =
      form.cardSubType === 'credito'
        ? 'Crédito'
        : form.cardSubType === 'debito'
          ? 'Débito'
          : form.cardSubType === 'voucher'
            ? 'Voucher'
            : 'Modalidade não informada';
    return `Cartão — ${cardLabel} • Aguardando confirmação`;
  };

  const compactPaymentLabel = (() => {
    if (!form.paymentMethod) return 'Pagamento pendente';
    if (form.paymentMethod === 'pix') {
      return pixAutoVerified ? 'PIX ✓' : 'PIX';
    }
    if (form.paymentMethod === 'dinheiro') {
      return form.needsChange === true ? 'Dinheiro (c/ troco)' : 'Dinheiro';
    }
    if (form.cardSubType === 'credito') return 'Cartão Crédito';
    if (form.cardSubType === 'debito') return 'Cartão Débito';
    if (form.cardSubType === 'voucher') return 'Cartão Voucher';
    return 'Cartão';
  })();

  const compactServiceLabel =
    form.serviceType === 'entregar'
      ? 'Entrega'
      : form.serviceType === 'retirar'
        ? 'Retirada'
        : 'Atendimento';

  const isCustomerAndServiceReady =
    getCheckoutStepValidationErrors('dados', form, grandTotal, customFields).length === 0 &&
    getCheckoutStepValidationErrors('atendimento', form, grandTotal, customFields).length === 0;
  const isItemsReady = dishes.length > 0 || portions.length > 0;
  const isCutleryAndPaymentReady =
    getCheckoutStepValidationErrors('talheres', form, grandTotal, customFields).length === 0 &&
    getCheckoutStepValidationErrors('pagamento', form, grandTotal, customFields).length === 0;

  return (
    <div className="flex-1 flex flex-col pb-2 gap-3.5 md:max-w-2xl md:mx-auto w-full">
      <StepHeaderBar
        backLabel="Pagamento"
        onBack={() => onEditDetails('pagamento')}
        stepPill="REVISÃO FINAL"
        subtotal={grandTotal}
        title="REVISÃO FINAL DO PEDIDO"
        subtitle="Confira produtos, quantidades, entrega e pagamento antes de salvar"
      />

      {/* Conferência Rápida Fixa no Topo */}
      <div className="sticky top-[56px] lg:top-[64px] z-20 bg-[#FAF6EA]/95 backdrop-blur-xs border border-[#2D1C15]/15 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-[13px] font-brand-sans shadow-[0_6px_16px_rgba(45,28,21,0.08)]">
        <div className="min-w-0 flex items-center gap-1.5 font-bold text-[#2D1C15] truncate">
          <span className="truncate">{compactServiceLabel}</span>
          <span className="text-[#6B4D3E]/60 shrink-0" aria-hidden="true">•</span>
          <span className="truncate text-[#3E482A]">{compactPaymentLabel}</span>
        </div>
        <span className="shrink-0 font-price font-extrabold text-sm text-[#2D1C15] tabular-nums">
          {formatBRL(grandTotal)}
        </span>
      </div>

      {!isValid && (
        <div
          role="alert"
          className="bg-red-50 border border-red-300 rounded-2xl p-3.5 shadow-2xs space-y-2"
        >
          <div className="flex items-center gap-2 text-red-800 font-brand-sans font-extrabold text-xs sm:text-sm uppercase">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <span>Dados obrigatórios pendentes</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 font-brand-sans text-xs text-red-800">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={handleFixPendingData}
            className="w-full min-h-[44px] rounded-[8px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-brand-sans font-bold text-xs uppercase tracking-wider active:scale-95 transition-all"
          >
            Completar dados pendentes
          </button>
        </div>
      )}

      <ChalkboardBox className="space-y-4 font-brand-sans text-xs sm:text-sm">
        {/* Cliente & Atendimento */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 pb-1">
            <span className="font-extrabold text-[#465032] uppercase text-xs tracking-wider inline-flex items-center gap-1.5">
              {isCustomerAndServiceReady && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" aria-hidden="true" />
              )}
              <span>Cliente & Atendimento</span>
            </span>
            <button
              type="button"
              onClick={() => onEditDetails('dados', 'customer-name')}
              className="text-xs font-bold text-[#6B4D3E] hover:text-[#2D1C15] flex items-center gap-1"
            >
              <Pencil className="w-3.5 h-3.5" />
              Alterar
            </button>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-[#6B4D3E]">Nome:</span>
            <span className="font-bold text-[#2D1C15] text-right">
              {form.customerName.trim() || <span className="text-red-700">Não informado</span>}
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-[#6B4D3E]">Telefone:</span>
            <span className="font-bold text-[#2D1C15] text-right tabular-nums">
              {form.customerPhone.trim() || (
                <span className="text-[#6B4D3E] font-medium">Não informado</span>
              )}
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-[#6B4D3E]">Atendimento:</span>
            <span className="font-bold text-[#465032] text-right">
              {form.serviceType === 'entregar'
                ? 'Entregar'
                : form.serviceType === 'retirar'
                  ? 'Retirar na loja'
                  : 'Não selecionado'}
            </span>
          </div>

          {isOffHoursScheduled && (() => {
            const sched = buildOffHoursScheduleMetadata(
              form.sundaySlotId || MONDAY_OPENING_SLOTS[0].id
            );
            return (
              <div className="pt-1 text-[#2D1C15] bg-[#FDF7ED] border border-[#F0B41E]/55 rounded-2xl p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold text-[#465032] uppercase flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                    Pré-agendamento (11h às 14h)
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditDetails('atendimento')}
                      className="text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15] px-1.5 py-1"
                    >
                      Alterar
                    </button>
                    {onCancelSchedule && (
                      <button
                        type="button"
                        onClick={onCancelSchedule}
                        aria-label="Excluir pré-agendamento"
                        title="Excluir pré-agendamento"
                        className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 flex items-center justify-center transition-colors active:scale-90"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="font-bold text-xs text-[#2D1C15]">
                  {sched.scheduledDayLabel} • Janela: {sched.scheduledWindow}
                </p>
                <p className="text-[11px] text-[#5A3E31]">
                  O agendamento será confirmado somente ao enviar o pedido completo abaixo.
                </p>
              </div>
            );
          })()}

          {form.serviceType === 'entregar' && (
            <div className="pt-1 text-[#2D1C15] bg-[#FDF7ED] rounded-2xl p-3">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <p className="text-[11px] font-bold text-[#465032] uppercase">
                  Endereço de Entrega
                </p>
                <button
                  type="button"
                  onClick={() => onEditDetails('atendimento', 'delivery-street')}
                  className="text-[11px] font-bold text-[#6B4D3E] hover:text-[#2D1C15]"
                >
                  Editar
                </button>
              </div>
              <p className="font-semibold text-[#2D1C15]">
                {form.street.trim() ? (
                  <>
                    {form.street}
                    {form.number ? `, nº ${form.number}` : ''}
                    {form.complement ? ` — ${form.complement}` : ''}
                    {form.neighborhood ? ` (${form.neighborhood})` : ''}
                  </>
                ) : (
                  <span className="text-red-700">Endereço obrigatório não informado</span>
                )}
              </p>
              {(form.deliveryNotes.trim() || form.reference.trim()) && (
                <p className="text-xs text-[#4F362B] mt-1">
                  Ponto de Referência / Observação:{' '}
                  <strong className="text-[#2D1C15]">
                    {form.deliveryNotes.trim() || form.reference.trim()}
                  </strong>
                </p>
              )}
              {feeInfo.status === 'unregistered' && (
                <p className="text-xs font-bold text-red-700 mt-1.5">
                  Endereço ainda não cadastrado. A taxa de entrega será informada pela equipe.
                </p>
              )}
            </div>
          )}

          {form.serviceType === 'retirar' && (
            <p className="text-xs text-[#6B4D3E] text-right">{storeSettings.address}</p>
          )}

          {customFields
            .filter((f) => f.active && form.customFieldValues?.[f.id]?.trim())
            .map((f) => (
              <div key={f.id} className="flex justify-between gap-2">
                <span className="text-[#6B4D3E]">{f.label}:</span>
                <span className="font-bold text-[#2D1C15] text-right">
                  {form.customFieldValues?.[f.id]}
                </span>
              </div>
            ))}
        </div>

        {/* Produtos, Quantidades & Personalizações */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-extrabold text-[#465032] uppercase text-xs tracking-wider inline-flex items-center gap-1.5">
              {isItemsReady && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" aria-hidden="true" />
              )}
              <span>Produtos & Personalizações</span>
            </p>
            <button
              type="button"
              onClick={onEditItems}
              className="text-xs font-bold text-[#6B4D3E] hover:text-[#2D1C15] flex items-center gap-1"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Alterar Itens
            </button>
          </div>

          {dishes.map((entry, idx) => (
            <div key={entry.uid} className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-xl p-3 space-y-1">
              <div className="flex items-start justify-between gap-2 font-bold text-[#2D1C15]">
                <span className="pt-0.5">
                  1x Refeição #{idx + 1}: {entry.dish.name}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-price text-[#3E482A]">
                    {formatBRL(entry.dish.price)}
                  </span>
                  {onRemoveDish && (
                    <button
                      type="button"
                      onClick={() => onRemoveDish(entry.uid)}
                      aria-label={`Excluir ${entry.dish.name}`}
                      title={`Excluir ${entry.dish.name}`}
                      className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 flex items-center justify-center transition-colors active:scale-90"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#6B4D3E]">
                <strong className="text-[#2D1C15]">Arroz:</strong> {entry.rice.name}
              </p>
              <p className="text-xs text-[#6B4D3E]">
                <strong className="text-[#2D1C15]">Guarnição:</strong> {entry.garnish.name}
              </p>
              <p className="text-xs text-[#6B4D3E]">
                <strong className="text-[#2D1C15]">Acompanhamentos:</strong>{' '}
                {entry.accompaniments.length > 0
                  ? entry.accompaniments.map((a) => a.name).join(', ')
                  : 'Nenhum'}
              </p>
              {entry.notes.trim() && (
                <p className="text-xs text-[#2D1C15] font-bold bg-[#FBF0CE] border border-[#2D1C15]/15 rounded px-2 py-1 mt-1">
                  OBS: {entry.notes}
                </p>
              )}
            </div>
          ))}

          {portions.length > 0 && (
            <div className="bg-[#F8F2EA] border border-[#2D1C15]/10 rounded-xl p-3 space-y-2">
              {portions.map((entry) => (
                <div key={entry.item.id} className="flex items-center justify-between gap-2 text-[#2D1C15] text-xs sm:text-sm">
                  <span className="min-w-0 truncate">
                    {entry.quantity}x {entry.item.name}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-price font-bold text-[#3E482A]">
                      {formatBRL(entry.item.price * entry.quantity)}
                    </span>
                    {onRemovePortion && (
                      <button
                        type="button"
                        onClick={() => onRemovePortion(entry.item.id)}
                        aria-label={`Excluir ${entry.item.name}`}
                        title={`Excluir ${entry.item.name}`}
                        className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 flex items-center justify-center transition-colors active:scale-90"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {portionsNotes.trim() && (
                <p className="text-xs text-[#2D1C15] font-bold bg-[#FBF0CE] border border-[#2D1C15]/15 rounded px-2 py-1 mt-1">
                  OBS: {portionsNotes}
                </p>
              )}
            </div>
          )}

          {birthdayGiftSummary && (
            <div className="bg-[#EAEFE2] border border-[#465032]/25 rounded-2xl p-3 space-y-1">
              <div className="flex justify-between gap-2 font-extrabold text-[#465032] text-xs uppercase">
                <span>🎂 Presente Aniversariante do Dia</span>
                <span className="tabular-nums">R$ 0,00</span>
              </div>
              <p className="text-xs text-[#2D1C15]">
                • 1x Porção grátis: <strong>{birthdayGiftSummary.portionName}</strong>
              </p>
              <p className="text-xs text-[#2D1C15]">
                • 1x Bebida grátis: <strong>{birthdayGiftSummary.beverageName}</strong>
              </p>
            </div>
          )}

          {customerPreferencesNote.trim() && (
            <div className="bg-[#FDF7ED] border border-[#2D1C15]/10 rounded-2xl p-3 space-y-0.5">
              <p className="text-[11px] font-extrabold text-[#465032] uppercase">
                🌸 Restrições & Preferências Salvas
              </p>
              <p className="text-xs text-[#2D1C15] leading-snug">
                {customerPreferencesNote}
              </p>
            </div>
          )}
        </div>

        {/* Talheres & Pagamento */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 pb-1">
            <span className="font-extrabold text-[#465032] uppercase text-xs tracking-wider inline-flex items-center gap-1.5">
              {isCutleryAndPaymentReady && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0" aria-hidden="true" />
              )}
              <span>Talheres & Pagamento</span>
            </span>
            <button
              type="button"
              onClick={() =>
                onEditDetails(
                  'pagamento',
                  form.paymentMethod === 'dinheiro' && form.needsChange
                    ? 'change-for'
                    : undefined
                )
              }
              className="text-xs font-bold text-[#6B4D3E] hover:text-[#2D1C15] flex items-center gap-1"
            >
              <Pencil className="w-3.5 h-3.5" />
              Alterar
            </button>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-[#6B4D3E]">Talher descartável:</span>
            <span className="font-bold text-[#2D1C15] text-right">
              {form.cutlery === 'sim'
                ? 'Sim, enviar talher'
                : form.cutlery === 'nao'
                  ? 'Não preciso de talher'
                  : 'Não selecionado'}
            </span>
          </div>

          <div className="flex justify-between gap-2 items-center">
            <span className="text-[#6B4D3E] shrink-0">Pagamento:</span>
            <div className="text-right">
              <span
                className={`font-bold block ${
                  pixAutoVerified ? 'text-[#465032]' : 'text-[#2D1C15]'
                }`}
              >
                {formatPaymentSummary()}
              </span>
              {form.paymentMethod === 'pix' && !pixAutoVerified && (
                <button
                  type="button"
                  onClick={() => onEditDetails('pagamento')}
                  className="text-[11px] font-bold text-[#465032] underline hover:text-[#2D1C15] mt-0.5"
                >
                  Já pagou o PIX? Validar comprovante agora
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Subtotal, Cupom, Taxa, Total */}
        <div className="space-y-1">
          <div className="flex justify-between text-[#6B4D3E]">
            <span>Subtotal dos produtos:</span>
            <span className="font-price font-bold text-[#2D1C15]">{formatBRL(itemsSubtotal)}</span>
          </div>
          {couponEval.valid && couponEval.coupon && couponDiscount > 0 && (
            <div className="flex justify-between text-[#3E482A] font-semibold">
              <span className="inline-flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 shrink-0" />
                <span>Cupom {couponEval.coupon.code}:</span>
              </span>
              <span className="font-price font-bold">-{formatBRL(couponDiscount)}</span>
            </div>
          )}
          {customerOrderDiscount > 0 && (
            <div className="flex justify-between text-[#3E482A] font-semibold">
              <span className="inline-flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 shrink-0" />
                <span>Desconto cliente fiel:</span>
              </span>
              <span className="font-price font-bold">
                -{formatBRL(customerOrderDiscount)}
              </span>
            </div>
          )}
          {feeInfo.status !== 'pickup' && (
            <div className="flex justify-between text-[#6B4D3E]">
              <span>Taxa de entrega:</span>
              <span className="font-price font-bold text-[#2D1C15] text-right">
                {feeInfo.status === 'calculated'
                  ? feeInfo.rule === 'isencao_cliente'
                    ? 'Isenta (R$ 0,00)'
                    : formatBRL(deliveryFee)
                  : 'A informar pela equipe'}
              </span>
            </div>
          )}
          <div className="flex justify-between items-center pt-2.5 border-t border-[#2D1C15]/10">
            <span className="font-brand-impact text-lg text-[#2D1C15] tracking-wide">
              {feeInfo.status === 'calculated' || feeInfo.status === 'pickup'
                ? 'TOTAL DO PEDIDO'
                : 'SUBTOTAL (+ taxa a informar)'}
            </span>
            <span className="font-price font-bold text-xl text-[#3E482A]">
              {formatBRL(grandTotal)}
            </span>
          </div>
        </div>
      </ChalkboardBox>

      {/* Edit options before saving */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onEditItems}
          className="min-h-[46px] bg-transparent border border-[#2D1C15]/25 text-[#2D1C15] font-brand-sans font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#F5EDE3] active:scale-95 transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5 text-[#3E482A]" />
          <span>Alterar Produtos</span>
        </button>
        <button
          type="button"
          onClick={() => onEditDetails('talheres')}
          className="min-h-[46px] bg-transparent border border-[#2D1C15]/25 text-[#2D1C15] font-brand-sans font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#F5EDE3] active:scale-95 transition-colors"
        >
          <Pencil className="w-3.5 h-3.5 text-[#3E482A]" />
          <span>Alterar Dados</span>
        </button>
      </div>

      {/* 1-Tap Operator Test Order Mode (Visible ONLY to authenticated Admin / Developer) */}
      {canMarkTestOrder && onToggleTestOrder && (
        <div
          className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
            form.isTestOrder
              ? 'bg-[#FFF9EC] border-[#F0B41E]'
              : 'bg-[#FFFFFF] border-[#2D1C15]/14'
          }`}
        >
          <div className="min-w-0">
            <p className="font-brand-sans text-xs font-extrabold uppercase tracking-wider text-[#2D1C15]">
              Modo Simulação · Pedido de Teste (Equipe)
            </p>
            <p className="font-brand-sans text-[11px] text-[#6B4D3E] leading-snug mt-0.5">
              {form.isTestOrder
                ? 'Ativo: marcado como TESTE — não baixa estoque real, não entra no financeiro e pode ser apagado em 1 clique.'
                : 'Ative se estiver simulando um pedido para não alterar estoque nem faturamento real.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(form.isTestOrder)}
            onClick={() => onToggleTestOrder(!form.isTestOrder)}
            className={`shrink-0 min-h-[44px] px-3.5 rounded-[3px] font-brand-sans text-[11px] font-bold uppercase tracking-wider transition-colors ${
              form.isTestOrder
                ? 'bg-[#2D1C15] text-[#F0B41E]'
                : 'bg-[#FAF6EA] border border-[#2D1C15]/20 text-[#2D1C15] hover:bg-[#EFE7DC]'
            }`}
          >
            {form.isTestOrder ? 'Teste Ativo' : 'Marcar Teste'}
          </button>
        </div>
      )}

      <div
        data-sticky-bottom-bar="true"
        className="sticky bottom-0 z-30 -mx-1 px-1 pt-2 pb-2.5 bg-[#FBF7F0]/95 backdrop-blur-xs border-t border-[#2D1C15]/10 space-y-1.5"
      >
        <p className="font-brand-sans text-[11.5px] font-medium text-[#6B4D3E] px-0.5 truncate">
          {submitting
            ? 'Registrando seu pedido com segurança...'
            : isValid
              ? 'Confira o total e toque abaixo para enviar seu pedido.'
              : 'Revise os dados marcados acima antes de enviar.'}
        </p>
        <button
          type="button"
          data-next-step="true"
          data-narrate={
            form.isTestOrder && canMarkTestOrder
              ? 'Enviar pedido de teste'
              : isOffHoursScheduled
                ? 'Confirmar pedido e agendamento'
                : 'Enviar pedido'
          }
          onClick={onSubmitOrder}
          disabled={!isValid || submitting}
          aria-disabled={!isValid || submitting}
          className={`btn-quiet-primary w-full h-[46px] px-5 flex items-center justify-center gap-2 font-brand-sans ${
            isValid && !submitting && isNextStepBlinking ? 'animate-next-step-blink' : ''
          }`}
        >
          {!submitting && <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
          <span>
            {submitting
              ? 'ENVIANDO PEDIDO...'
              : form.isTestOrder && canMarkTestOrder
                ? 'ENVIAR PEDIDO DE TESTE'
                : isOffHoursScheduled
                  ? 'CONFIRMAR PEDIDO E AGENDAMENTO'
                  : 'ENVIAR PEDIDO'}
          </span>
        </button>
      </div>

      {onClearOrder && (
        confirmClearOrder ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5">
            <span className="font-brand-sans text-xs font-bold text-red-800">
              Excluir todo este pedido?
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClearOrder(false)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#2D1C15]/15 text-[#2D1C15] font-brand-sans font-bold text-xs"
              >
                Manter
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClearOrder(false);
                  onClearOrder();
                }}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-brand-sans font-bold text-xs inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Excluir</span>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClearOrder(true)}
            aria-label="Excluir pedido"
            className="w-full min-h-[40px] rounded-[10px] bg-red-50/80 hover:bg-red-100 border border-red-200 text-red-700 font-brand-sans font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isOffHoursScheduled ? 'Excluir pedido e agendamento' : 'Excluir pedido'}</span>
          </button>
        )
      )}
    </div>
  );
};

interface PedidoConfirmadoScreenProps {
  order: CompletedOrder;
  storeSettings: StoreSettings;
  onConfirmWhatsappSent: (orderNumber: string) => void;
  onOrderPixVerified?: (orderNumber: string, result: PixVerificationResult) => void;
  onViewMyOrders: () => void;
  onStartNewOrder: () => void;
  onBackToHome?: () => void;
  onRemoveOrder?: (orderNumber: string) => void;
}

export const PedidoConfirmadoScreen: React.FC<PedidoConfirmadoScreenProps> = ({
  order,
  storeSettings,
  onConfirmWhatsappSent,
  onOrderPixVerified,
  onViewMyOrders,
  onStartNewOrder,
  onBackToHome,
  onRemoveOrder,
}) => {
  const [whatsappOpened, setWhatsappOpened] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [showMessagePreview, setShowMessagePreview] = useState(false);
  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState(false);
  const { isInstalled: isAppInstalled } = usePWAInstall();

  useEffect(() => {
    setWhatsappOpened(false);
    setCopiedMsg(false);
    setShowMessagePreview(false);
    setConfirmDeleteOrder(false);
  }, [order.orderNumber]);

  const lifecycle = getOrderLifecycleState(order);
  const effectiveStage =
    lifecycle.stage === 'confirmado'
      ? 'confirmado'
      : whatsappOpened || lifecycle.stage === 'enviado'
        ? 'enviado'
        : 'salvo';

  const whatsappText = buildWhatsappOrderText(order, storeSettings);
  const storeWaDigits = normalizeWhatsappDigitsForWaMe(
    storeSettings.whatsappDigits,
    storeSettings.whatsapp
  );
  const whatsappUrl = `https://wa.me/${storeWaDigits}?text=${encodeURIComponent(
    whatsappText
  )}`;

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    } catch {
      const el = document.createElement('textarea');
      el.value = whatsappText;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center gap-3.5 py-2 md:max-w-2xl md:mx-auto w-full">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToHome || onStartNewOrder}
          data-narrate="Voltar ao início"
          className="min-h-[40px] px-1 bg-transparent text-[#2D1C15] hover:text-[#3E482A] font-brand-sans text-xs font-bold uppercase tracking-wide inline-flex items-center gap-1 transition-colors active:scale-95"
        >
          <ChevronLeft className="w-4 h-4 stroke-[2.2] shrink-0" />
          <span>Voltar ao Início</span>
        </button>
        <button
          type="button"
          onClick={onViewMyOrders}
          data-narrate="Ver Meus Pedidos"
          className="min-h-[42px] px-3 rounded-[3px] bg-[#FAF6EA] border border-[#2D1C15]/15 hover:bg-[#F5EDE3] text-[#2D1C15] font-brand-sans text-xs font-bold uppercase tracking-wide inline-flex items-center gap-1.5 transition-colors active:scale-95"
        >
          <span>Meus Pedidos</span>
        </button>
      </div>

      <ChalkboardBox
        className={`relative overflow-hidden p-4 sm:p-5 space-y-4 ${
          effectiveStage === 'confirmado'
            ? 'border-[#465032]/35'
            : effectiveStage === 'enviado'
              ? 'border-[#3E482A]/30'
              : 'border-[#F0B41E]/55'
        }`}
      >
        <OliveBranchWatermark />
        <div className="relative z-10 text-center space-y-2">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto shadow-xs ${
              effectiveStage === 'confirmado'
                ? 'bg-[#3E482A] text-[#FAF6EA]'
                : effectiveStage === 'enviado'
                  ? 'bg-[#EAEFE2] text-[#3E482A]'
                  : 'bg-[#FBF0CE] text-[#2D1C15]'
            }`}
          >
            {effectiveStage === 'confirmado' || effectiveStage === 'enviado' ? (
              <CheckCircle2 className="w-7 h-7" />
            ) : (
              <MessageCircle className="w-7 h-7" />
            )}
          </div>

          <h1 className="font-brand-impact text-xl sm:text-2xl tracking-wide text-[#2D1C15] uppercase leading-tight">
            {effectiveStage === 'confirmado'
              ? 'PEDIDO CONFIRMADO PELA LOJA!'
              : effectiveStage === 'enviado'
                ? 'WHATSAPP ABERTO — AGUARDE A LOJA'
                : 'PEDIDO SALVO — FALTA ENVIAR'}
          </h1>

          <div className="flex items-center justify-center gap-2 flex-wrap text-xs font-brand-sans">
            <span className="bg-[#3E482A]/10 text-[#3E482A] border border-[#3E482A]/20 px-3 py-1 rounded-[6px] font-extrabold tracking-wide tabular-nums">
              PEDIDO {order.orderNumber}
            </span>
          </div>
        </div>

        {/* 3-State Step Indicator: 1. Salvo -> 2. WhatsApp -> 3. Confirmado */}
        <div className="relative z-10 grid grid-cols-3 gap-2 text-center font-brand-sans text-[11px]">
          <div className="rounded-2xl p-2.5 bg-[#EAEFE2] text-[#2D1C15]">
            <Check className="w-4 h-4 mx-auto text-[#3E482A] mb-0.5" />
            <p className="font-extrabold uppercase">1. Salvo</p>
            <p className="text-[10px] text-[#3E482A] font-semibold">Registrado</p>
          </div>

          <div
            className={`rounded-2xl p-2.5 transition-colors ${
              effectiveStage === 'enviado' || effectiveStage === 'confirmado'
                ? 'bg-[#EAEFE2] text-[#2D1C15]'
                : 'bg-[#FBF0CE] border border-[#F0B41E] text-[#2D1C15]'
            }`}
          >
            {effectiveStage === 'enviado' || effectiveStage === 'confirmado' ? (
              <Check className="w-4 h-4 mx-auto mb-0.5 text-[#3E482A]" />
            ) : (
              <MessageCircle className="w-4 h-4 mx-auto mb-0.5 text-[#7A4F10]" />
            )}
            <p className="font-extrabold uppercase">2. WhatsApp</p>
            <p
              className={`text-[10px] font-bold ${
                effectiveStage === 'salvo' ? 'text-[#7A4F10]' : 'text-[#3E482A]'
              }`}
            >
              {effectiveStage === 'salvo'
                ? 'Falta enviar'
                : effectiveStage === 'confirmado'
                  ? 'Enviado ✓'
                  : 'Aberto ✓'}
            </p>
          </div>

          <div
            className={`rounded-2xl p-2.5 ${
              effectiveStage === 'confirmado'
                ? 'bg-[#EAEFE2] text-[#2D1C15]'
                : 'bg-[#F8F1E7] text-[#6B4D3E]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 mx-auto mb-0.5" />
            <p className="font-extrabold uppercase">3. Loja</p>
            <p className="text-[10px]">
              {effectiveStage === 'confirmado' ? 'Confirmado ✓' : 'Aguardando'}
            </p>
          </div>
        </div>

        {/* ACTION FIRST: Elderly-Friendly 2-Step Plain-Portuguese Guidance */}
        {effectiveStage === 'salvo' && (
          <div className="relative z-10 bg-[#FDF7ED] border border-[#E5A928]/55 rounded-xl p-4 space-y-3">
            <div className="space-y-2 text-left">
              <p className="font-brand-sans font-black text-sm text-[#2D1C15] uppercase tracking-wide text-center">
                Só falta 1 toque para avisar a cozinha
              </p>
              <ol className="space-y-1.5 text-xs sm:text-sm text-[#2D1C15] leading-snug">
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#3E482A] text-[#FAF6EA] font-price font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    <strong>Seu pedido {order.orderNumber} já está salvo.</strong>
                    {order.paymentMethod === 'pix'
                      ? ' Se ainda não pagou o Pix, use a chave logo abaixo e envie o comprovante no WhatsApp.'
                      : ' O pagamento será feito na entrega/retirada.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#25D366] text-white font-price font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    <strong>Toque no botão verde abaixo</strong> e aperte <strong>Enviar</strong> no WhatsApp. Depois você acompanha tudo ao vivo em <strong>Meus Pedidos</strong>.
                  </span>
                </li>
              </ol>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setWhatsappOpened(true);
                if (!order.whatsappSent) {
                  onConfirmWhatsappSent(order.orderNumber);
                }
              }}
              className="w-full min-h-[48px] rounded-[10px] bg-[#1F8A4C] hover:bg-[#19743F] text-white font-brand-sans font-semibold text-xs sm:text-[13px] uppercase tracking-[0.08em] flex items-center justify-center gap-2 px-4 shadow-[0_4px_14px_rgba(31,138,76,0.22)] active:scale-[0.985] transition-all"
            >
              <WhatsAppLogoIcon className="w-5 h-5 shrink-0" />
              <span>Abrir WhatsApp e enviar</span>
            </a>
          </div>
        )}

        {effectiveStage === 'enviado' && (
          <div className="relative z-10 bg-[#EAEFE2] border border-[#3E482A]/30 rounded-2xl p-4 space-y-2.5 text-center">
            <div className="inline-flex items-center gap-1.5 text-[#3E482A] font-brand-sans font-black text-sm uppercase">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>WhatsApp aberto com sucesso</span>
            </div>
            <p className="font-brand-sans text-xs sm:text-sm text-[#2D1C15] leading-snug">
              Pronto! Agora aguarde a loja confirmar. Você pode acompanhar preparo e saída do motociclista ao vivo em <strong>Meus Pedidos</strong>.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[42px] rounded-[10px] bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#3E482A]/22 text-[#2D1C15] font-brand-sans font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 px-4 active:scale-[0.985] transition-all"
            >
              <WhatsAppLogoIcon className="w-4 h-4 text-[#1F8A4C] shrink-0" />
              <span>Reenviar no WhatsApp</span>
            </a>
          </div>
        )}

        {effectiveStage === 'confirmado' && (
          <div className="relative z-10 bg-[#EAEFE2] border border-[#3E482A]/35 rounded-2xl p-3.5 text-center space-y-1">
            <p className="font-brand-sans font-black text-xs sm:text-sm text-[#3E482A] uppercase">
              Pedido confirmado pela equipe ✓
            </p>
            <p className="font-brand-sans text-xs text-[#2D1C15] leading-snug">
              {lifecycle.description}
            </p>
          </div>
        )}

        {/* Post-save PIX Verification when PIX is still awaiting confirmation */}
        {order.paymentMethod === 'pix' &&
          !(order.paymentConfirmed || order.pixPaid) &&
          onOrderPixVerified && (
            <div className="relative z-10 bg-[#FDF7ED] rounded-2xl p-3">
              <QrCodePix
                amount={order.total}
                storeSettings={storeSettings}
                hasPendingDeliveryFee={
                  order.deliveryFeeRule === 'cadastro_inicial' ||
                  order.deliveryFeeRule === 'nao_cadastrado'
                }
                customerName={order.customerName}
                sessionKey={`order-${order.orderNumber}`}
                verificationState={{
                  pixPaid: order.pixPaid,
                  pixVerificationStatus: order.pixVerificationStatus,
                  pixGatewayProvider: order.pixGatewayProvider,
                  pixGatewayPaymentId: order.pixGatewayPaymentId,
                  pixEndToEndId: order.pixEndToEndId,
                  pixVerifiedAmount: order.pixVerifiedAmount,
                  pixVerifiedAtMs: order.pixVerifiedAtMs,
                  pixVerificationMessage: order.pixVerificationMessage,
                  pixPayerName: order.pixPayerName,
                }}
                onPixVerified={(res) => {
                  if (res.verified) {
                    onOrderPixVerified(order.orderNumber, res);
                  }
                }}
              />
            </div>
          )}

        {/* Shared Delivery Post-Order Invite Card */}
        {order.sharedDeliveryBatchId && (
          <SharedDeliveryPostOrderCard
            order={order}
            storeSettings={storeSettings}
          />
        )}

        {/* Registered Order Summary (Compact Secondary Details) */}
        <div className="relative z-10 bg-[#FDF7ED] rounded-2xl p-3.5 text-left font-brand-sans text-xs space-y-1.5 text-[#2D1C15]">
          <p>
            <strong>Cliente:</strong> {order.customerName}
            {order.customerPhone ? ` (${order.customerPhone})` : ''}
          </p>
          <p>
            <strong>Atendimento:</strong>{' '}
            {order.serviceType === 'entregar' ? 'Entregar' : 'Retirar na loja'}
          </p>
          {order.sharedDeliveryBatchId && (
            <p className="bg-[#EEF3EB] border border-[#3E482A]/25 text-[#2D1C15] rounded-xl px-2.5 py-1.5 font-semibold text-[11px]">
              🤝 <strong>Entrega Compartilhada:</strong> {order.sharedDeliveryBatchId}
              {order.sharedDeliveryCompanyName
                ? ` · ${order.sharedDeliveryCompanyName}`
                : ''}
              {order.sharedDeliverySector
                ? ` · Setor: ${order.sharedDeliverySector}`
                : ''}
            </p>
          )}
          {order.schedule?.isScheduled && (
            <p className="bg-[#2D1C15] text-[#FDF7ED] rounded-xl px-2.5 py-1.5 font-bold text-[11px]">
              📅 {order.schedule.kdsBadgeText}
            </p>
          )}
          <p>
            <strong>Talher:</strong>{' '}
            {order.cutlery === 'sim' ? 'Sim, enviar talher' : 'Não preciso de talher'}
          </p>
          <p>
            <strong>Pagamento:</strong> {order.paymentMethod.toUpperCase()} (
            {order.paymentConfirmed || order.pixPaid ? (
              <span className="text-[#465032] font-bold">
                {order.pixVerificationStatus === 'confirmado_gateway'
                  ? 'PIX Confirmado via Gateway ✓'
                  : order.pixVerificationStatus === 'confirmado_comprovante'
                    ? 'PIX Validado Automaticamente ✓'
                    : 'Confirmado'}
              </span>
            ) : (
              'Aguardando confirmação'
            )}
            )
          </p>
          {order.pixEndToEndId && (
            <p className="text-[11px] text-[#465032] font-mono">
              Comprovante ID/E2E: {order.pixEndToEndId}
            </p>
          )}
          {order.paymentMethod === 'dinheiro' && order.needsChange && (
            <p>
              <strong>Troco:</strong> Para R$ {order.changeFor}
              {typeof order.changeAmount === 'number'
                ? ` (Troco calculado: ${formatBRL(order.changeAmount)})`
                : ''}
            </p>
          )}
          {order.couponCode && typeof order.discountAmount === 'number' && order.discountAmount > 0 && (
            <p className="text-[#3E482A] font-semibold">
              <strong>Cupom {order.couponCode}:</strong> -{formatBRL(order.discountAmount)}
            </p>
          )}
          <p>
            <strong>Total registrado:</strong>{' '}
            <span className="font-price text-[#3E482A] font-bold">
              {formatBRL(order.total)}
            </span>
          </p>
        </div>

        {/* Post-Order Discreet App Install Invitation (auto-hides if already installed) */}
        {!isAppInstalled && (
          <div className="relative z-10 bg-[#FAF6EA] border border-[#3E482A]/25 rounded-xl p-3.5 space-y-2.5 text-left">
            <div className="flex items-center gap-3">
              <img
                src="/pwa-192x192.png?v=oficial4"
                alt="Ícone Farofa Suburbana"
                className="w-11 h-11 rounded-lg border border-[#2D1C15]/15 bg-[#FFFFFF] shrink-0"
              />
              <div className="min-w-0">
                <p className="font-brand-sans font-bold text-xs sm:text-sm text-[#2D1C15] leading-tight">
                  Instale o App e peça em 1 toque
                </p>
                <p className="font-brand-sans text-[11px] text-[#6B4D3E] leading-snug mt-0.5">
                  Salve nossa logo na tela inicial do celular — grátis, leve e sem ocupar espaço de loja.
                </p>
              </div>
            </div>
            <PWAInstallButton />
          </div>
        )}

        {/* Collapsible WhatsApp Message Preview & Copy */}
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowMessagePreview((v) => !v)}
              className="inline-flex items-center gap-1 font-brand-sans font-bold text-[11px] text-[#6B4D3E] hover:text-[#2D1C15] uppercase"
            >
              <span>{showMessagePreview ? 'Ocultar mensagem' : 'Ver texto da mensagem'}</span>
              {showMessagePreview ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="px-3 py-1 rounded-[3px] bg-[#F8F1E7] hover:bg-[#F5EDE3] text-[#2D1C15] font-brand-sans font-bold text-[11px] flex items-center gap-1"
            >
              {copiedMsg ? <Check className="w-3 h-3 text-[#465032]" /> : <Copy className="w-3 h-3" />}
              <span>{copiedMsg ? 'Copiada!' : 'Copiar texto'}</span>
            </button>
          </div>

          {showMessagePreview && (
            <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-[#FDF7ED] p-3 font-brand-sans text-[11px] text-[#2D1C15] leading-relaxed border border-[#2D1C15]/10">
              {whatsappText}
            </pre>
          )}
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onViewMyOrders}
            className="min-h-[48px] rounded-[3px] bg-[#F8F1E7] border border-[#2D1C15]/15 text-[#2D1C15] font-brand-sans font-bold text-xs uppercase hover:bg-[#F5EDE3] active:scale-95 transition-all"
          >
            Ver Meus Pedidos
          </button>
          <button
            type="button"
            onClick={onStartNewOrder}
            className="min-h-[48px] rounded-[3px] bg-[#3E482A] hover:bg-[#465032] text-[#FAF6EA] font-brand-sans font-bold text-xs uppercase active:scale-95 transition-all"
          >
            Novo Pedido
          </button>
        </div>

        {effectiveStage !== 'confirmado' && onRemoveOrder && (
          <div className="relative z-10 pt-1">
            {confirmDeleteOrder ? (
              <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                <span className="text-[11px] font-brand-sans font-bold text-red-800">
                  {order.schedule?.isScheduled
                    ? 'Excluir este pedido agendado?'
                    : 'Excluir este pedido?'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOrder(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#2D1C15]/15 text-[#2D1C15] font-brand-sans font-bold text-[11px]"
                  >
                    Manter
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteOrder(false);
                      onRemoveOrder(order.orderNumber);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-brand-sans font-bold text-[11px] inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Excluir</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteOrder(true)}
                aria-label={
                  order.schedule?.isScheduled ? 'Excluir pedido agendado' : 'Excluir pedido'
                }
                className="w-full min-h-[40px] rounded-xl bg-red-50/80 hover:bg-red-100 border border-red-200 text-red-700 font-brand-sans font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-1.5 transition-colors active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {order.schedule?.isScheduled ? 'Excluir pedido agendado' : 'Excluir pedido'}
                </span>
              </button>
            )}
          </div>
        )}
      </ChalkboardBox>
    </div>
  );
};

interface MeusPedidosScreenProps {
  orders: CompletedOrder[];
  storeSettings: StoreSettings;
  activeItemsCount: number;
  activeItemsSubtotal: number;
  onConfirmWhatsappSent: (orderNumber: string) => void;
  onRemoveUnconfirmedOrder?: (orderNumber: string) => void;
  onSaveOrderToFavorites?: (order: CompletedOrder) => void;
  onRepeatOrder?: (order: CompletedOrder) => void;
  onOpenFavorites?: () => void;
  savedFavoriteOrderNumbers?: string[];
  onOrderPixVerified?: (orderNumber: string, result: PixVerificationResult) => void;
  onContinueActiveCart: () => void;
  onClearActiveCart?: () => void;
  onBuildDish: () => void;
  onClose: () => void;
}

export const MeusPedidosScreen: React.FC<MeusPedidosScreenProps> = ({
  orders,
  storeSettings,
  activeItemsCount,
  activeItemsSubtotal,
  onConfirmWhatsappSent,
  onRemoveUnconfirmedOrder,
  onSaveOrderToFavorites,
  onRepeatOrder,
  onOpenFavorites,
  savedFavoriteOrderNumbers = [],
  onOrderPixVerified,
  onContinueActiveCart,
  onClearActiveCart,
  onBuildDish,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'todos' | 'finalizados' | 'em_aberto'>('todos');
  const [openPixOrderNum, setOpenPixOrderNum] = useState<string | null>(null);
  const [confirmRemoveOrderNum, setConfirmRemoveOrderNum] = useState<string | null>(null);
  const [confirmClearActiveCart, setConfirmClearActiveCart] = useState(false);
  const [copiedOrderNum, setCopiedOrderNum] = useState<string | null>(null);

  const handleCopyOrderMessage = async (order: CompletedOrder) => {
    const text = buildWhatsappOrderText(order, storeSettings);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = text;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        return;
      }
    }
    setCopiedOrderNum(order.orderNumber);
    window.setTimeout(() => {
      setCopiedOrderNum((prev) => (prev === order.orderNumber ? null : prev));
    }, 2200);
  };

  const isOrderFinalizedOrClosed = (o: CompletedOrder) =>
    o.status === 'finalizado' || o.workflowStatus === 'entregue' || o.workflowStatus === 'cancelado';
  const finalizedCount = orders.filter(isOrderFinalizedOrClosed).length;
  const openCount = orders.filter((o) => !isOrderFinalizedOrClosed(o)).length;

  const filteredOrders = orders.filter((order) => {
    if (filterTab === 'finalizados' && !isOrderFinalizedOrClosed(order)) return false;
    if (filterTab === 'em_aberto' && isOrderFinalizedOrClosed(order)) return false;

    if (!searchQuery.trim()) return true;
    const dishText = order.dishes.map((d) => d.dish.name).join(' ');
    const portionText = order.portions.map((p) => p.item.name).join(' ');
    const statusLabel = order.status === 'finalizado' ? 'finalizado entregue concluido' : 'em aberto pendente andamento';
    return matchesMultiKeywordText(
      searchQuery,
      order.orderNumber,
      order.customerName,
      order.address.street,
      order.address.neighborhood,
      order.address.complement,
      order.address.deliveryNotes,
      order.paymentMethod,
      statusLabel,
      dishText,
      portionText
    );
  });

  return (
    <div className="flex-1 flex flex-col gap-3.5 pb-2 lg:max-w-4xl lg:mx-auto w-full">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShoppingBag className="w-5 h-5 text-[#3E482A] shrink-0" aria-hidden="true" />
          <h1 className="font-brand-impact text-xl sm:text-2xl tracking-[0.06em] text-[#2D1C15] uppercase leading-none">
            MEUS PEDIDOS
          </h1>
          <span className="font-price text-xs font-bold text-[#6B4D3E] tabular-nums">
            ({orders.length})
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar Meus Pedidos"
          className="w-9 h-9 bg-transparent text-[#2D1C15] hover:text-[#3E482A] flex items-center justify-center active:scale-95 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[10px] px-3.5 py-2.5 flex items-center gap-2">
        <Search className="w-4 h-4 text-[#6B4D3E] shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar nos meus pedidos por itens, endereço, comanda..."
          className="w-full bg-transparent text-xs sm:text-sm font-brand-sans text-[#2D1C15] placeholder:text-[#6B4D3E]/60 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Limpar busca de pedidos"
            className="p-1 text-[#6B4D3E] hover:text-[#2D1C15] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-[#F2EAE0]/80 border border-[#2D1C15]/10">
        <button
          type="button"
          onClick={() => setFilterTab('todos')}
          className={`min-h-[38px] rounded-[7px] font-brand-sans font-bold text-xs px-2 transition-colors active:scale-95 ${
            filterTab === 'todos'
              ? 'bg-[#3E482A] text-[#FAF6EA]'
              : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/70'
          }`}
        >
          Todos ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('finalizados')}
          className={`min-h-[38px] rounded-[7px] font-brand-sans font-bold text-xs px-2 transition-colors active:scale-95 ${
            filterTab === 'finalizados'
              ? 'bg-[#3E482A] text-[#FAF6EA]'
              : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/70'
          }`}
        >
          Finalizados ({finalizedCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('em_aberto')}
          className={`min-h-[38px] rounded-[7px] font-brand-sans font-bold text-xs px-2 transition-colors active:scale-95 ${
            filterTab === 'em_aberto'
              ? 'bg-[#3E482A] text-[#FAF6EA]'
              : 'bg-transparent text-[#4F362B] hover:bg-[#FFFFFF]/70'
          }`}
        >
          Em Aberto ({openCount})
        </button>
      </div>

      {activeItemsCount > 0 && (
        <ChalkboardBox className="p-3.5 bg-[#FDF7ED] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-brand-sans font-black text-[#465032] uppercase tracking-wider">
                Sacola salva em andamento
              </span>
              <p className="font-brand-sans font-bold text-xs sm:text-sm text-[#2D1C15]">
                {activeItemsCount} {activeItemsCount === 1 ? 'item selecionado' : 'itens selecionados'} •{' '}
                <span className="text-[#465032] tabular-nums">{formatBRL(activeItemsSubtotal)}</span>
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onClearActiveCart && (
                <button
                  type="button"
                  onClick={() => setConfirmClearActiveCart((v) => !v)}
                  aria-label="Excluir sacola em andamento"
                  title="Excluir sacola em andamento"
                  className="w-9 h-9 rounded-[8px] bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 flex items-center justify-center transition-colors active:scale-90"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onContinueActiveCart}
                className="px-4 py-2 rounded-[8px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-brand-sans font-bold text-xs uppercase tracking-wider active:scale-95 transition-all"
              >
                Continuar
              </button>
            </div>
          </div>

          {confirmClearActiveCart && onClearActiveCart && (
            <div className="flex items-center justify-between gap-2 rounded-[8px] bg-red-50 border border-red-200 px-3 py-2">
              <span className="text-[11px] font-brand-sans font-bold text-red-800">
                Excluir itens da sacola em andamento?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmClearActiveCart(false)}
                  className="px-2.5 py-1.5 rounded-[6px] bg-white border border-[#2D1C15]/15 text-[#2D1C15] font-bold text-[11px]"
                >
                  Manter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClearActiveCart(false);
                    onClearActiveCart();
                  }}
                  className="px-2.5 py-1.5 rounded-[6px] bg-red-600 hover:bg-red-700 text-white font-bold text-[11px]"
                >
                  Excluir
                </button>
              </div>
            </div>
          )}
        </ChalkboardBox>
      )}

      {filteredOrders.length === 0 ? (
        <ChalkboardBox className="py-10 px-4 text-center flex flex-col items-center gap-3">
          <ShoppingBag className="w-12 h-12 text-[#3E482A]/50 stroke-[1.5]" />
          {orders.length > 0 ? (
            <>
              <h2 className="font-brand-sans font-black text-base sm:text-lg text-[#2D1C15] uppercase tracking-wide">
                NENHUM PEDIDO ENCONTRADO
              </h2>
              <p className="font-brand-sans text-xs sm:text-sm text-[#6B4D3E] max-w-[280px]">
                Nenhum pedido corresponde ao filtro ou busca atual.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setFilterTab('todos');
                }}
                className="mt-1 min-h-[44px] px-6 rounded-[8px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-brand-sans font-bold text-xs uppercase tracking-wider active:scale-95 transition-all"
              >
                LIMPAR FILTROS
              </button>
            </>
          ) : (
            <>
              <h2 className="font-brand-sans font-black text-base sm:text-lg text-[#2D1C15] uppercase tracking-wide">
                NENHUM PEDIDO REALIZADO AINDA
              </h2>
              <p className="font-brand-sans text-xs sm:text-sm text-[#6B4D3E] max-w-[280px]">
                Monte seu prato no cardápio e faça seu pedido para acompanhá-lo aqui!
              </p>
              <button
                type="button"
                onClick={onBuildDish}
                className="mt-1 min-h-[46px] px-7 rounded-[8px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-brand-sans font-bold text-xs sm:text-sm uppercase tracking-wider active:scale-95 transition-all"
              >
                MONTAR MEU PRATO
              </button>
            </>
          )}
        </ChalkboardBox>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const lifecycle = getOrderLifecycleState(order);
            const storeWaDigits = normalizeWhatsappDigitsForWaMe(
              storeSettings.whatsappDigits,
              storeSettings.whatsapp
            );
            const whatsappUrl = `https://wa.me/${storeWaDigits}?text=${encodeURIComponent(
              buildWhatsappOrderText(order, storeSettings)
            )}`;

            return (
              <ChalkboardBox key={order.orderNumber} className="p-4 space-y-2.5 font-brand-sans text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-[#2D1C15]/8 pb-2">
                  <div>
                    <span className="font-black text-[#2D1C15] text-sm">{order.orderNumber}</span>
                    <span className="text-[#6B4D3E] ml-2 text-[11px]">{order.createdAt}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-extrabold uppercase ${
                        lifecycle.stage === 'confirmado'
                          ? 'text-[#465032]'
                          : lifecycle.stage === 'enviado'
                            ? 'text-sky-700'
                            : 'text-[#6B4D3E]'
                      }`}
                    >
                      {lifecycle.badgeLabel}
                    </span>
                    {lifecycle.stage !== 'confirmado' && onRemoveUnconfirmedOrder && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmRemoveOrderNum((prev) =>
                            prev === order.orderNumber ? null : order.orderNumber
                          )
                        }
                        aria-label={
                          order.schedule?.isScheduled
                            ? `Excluir pedido agendado ${order.orderNumber}`
                            : `Excluir pedido ${order.orderNumber}`
                        }
                        title={
                          order.schedule?.isScheduled
                            ? 'Excluir pedido agendado'
                            : 'Excluir pedido'
                        }
                        className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 flex items-center justify-center transition-colors active:scale-90"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {lifecycle.stage !== 'confirmado' &&
                  onRemoveUnconfirmedOrder &&
                  confirmRemoveOrderNum === order.orderNumber && (
                    <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                      <span className="text-[11px] font-bold text-red-800">
                        {order.schedule?.isScheduled
                          ? 'Excluir pedido agendado?'
                          : 'Excluir este pedido?'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveOrderNum(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-300 text-[#2D1C15] font-bold text-[11px]"
                        >
                          Manter
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onRemoveUnconfirmedOrder(order.orderNumber);
                            setConfirmRemoveOrderNum(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px]"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  )}

                <div className="space-y-1 text-[#2D1C15]">
                  <p>
                    <strong>Cliente:</strong> {order.customerName} (
                    {order.serviceType === 'entregar' ? 'Entrega' : 'Retirada na loja'})
                  </p>
                  {order.schedule?.isScheduled && (
                    <p className="inline-block bg-[#2D1C15] text-[#FDF7ED] rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase">
                      📅 {order.schedule.kdsBadgeText}
                    </p>
                  )}
                  {order.dishes.map((d) => (
                    <p key={d.uid} className="text-[#4F362B]">
                      • 1x {d.dish.name} ({d.rice.name}, {d.garnish.name})
                    </p>
                  ))}
                  {order.portions.map((p) => (
                    <p key={p.item.id} className="text-[#4F362B]">
                      • {p.quantity}x {p.item.name}
                    </p>
                  ))}
                  <p className="text-[11px] text-[#6B4D3E]">
                    Pagamento: <strong className="text-[#2D1C15]">{order.paymentMethod.toUpperCase()}</strong> •{' '}
                    {order.paymentConfirmed || order.pixPaid ? (
                      <span className="text-[#465032] font-bold">
                        {order.pixVerificationStatus === 'confirmado_gateway'
                          ? 'PIX Confirmado (Gateway) ✓'
                          : order.pixVerificationStatus === 'confirmado_comprovante'
                            ? 'PIX Validado Auto ✓'
                            : 'Confirmado'}
                      </span>
                    ) : (
                      'Aguardando confirmação'
                    )}
                  </p>
                  {order.paymentMethod === 'pix' &&
                    !(order.paymentConfirmed || order.pixPaid) &&
                    onOrderPixVerified && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPixOrderNum((prev) =>
                              prev === order.orderNumber ? null : order.orderNumber
                            )
                          }
                          className="px-3 py-1.5 rounded-full bg-[#F8F1E7] hover:bg-[#F5EDE3] text-[#2D1C15] font-extrabold text-[11px] uppercase"
                        >
                          {openPixOrderNum === order.orderNumber
                            ? 'Fechar validação PIX'
                            : 'Validar comprovante / Status PIX'}
                        </button>
                        {openPixOrderNum === order.orderNumber && (
                          <div className="mt-2 bg-[#FDF7ED] rounded-2xl p-3">
                            <QrCodePix
                              amount={order.total}
                              storeSettings={storeSettings}
                              hasPendingDeliveryFee={
                                order.deliveryFeeRule === 'cadastro_inicial' ||
                                order.deliveryFeeRule === 'nao_cadastrado'
                              }
                              customerName={order.customerName}
                              sessionKey={`order-${order.orderNumber}`}
                              verificationState={{
                                pixPaid: order.pixPaid,
                                pixVerificationStatus: order.pixVerificationStatus,
                                pixGatewayProvider: order.pixGatewayProvider,
                                pixGatewayPaymentId: order.pixGatewayPaymentId,
                                pixEndToEndId: order.pixEndToEndId,
                                pixVerifiedAmount: order.pixVerifiedAmount,
                                pixVerifiedAtMs: order.pixVerifiedAtMs,
                                pixVerificationMessage: order.pixVerificationMessage,
                                pixPayerName: order.pixPayerName,
                              }}
                              onPixVerified={(res) => {
                                if (res.verified) {
                                  onOrderPixVerified(order.orderNumber, res);
                                  setOpenPixOrderNum(null);
                                }
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  {order.serviceType === 'entregar' && (
                    <p className="text-[11px] text-[#6B4D3E]">
                      Taxa entrega registrada:{' '}
                      <strong className="text-[#2D1C15]">
                        {order.deliveryFee > 0
                          ? formatBRL(order.deliveryFee)
                          : order.deliveryFeeRule === 'isencao_cliente' ||
                              order.deliveryFeeRule === 'taxa_personalizada' ||
                              order.deliveryFeeRule === 'taxa_individual' ||
                              order.deliveryFeeRule === 'taxa_padrao_bairro'
                            ? 'Grátis (R$ 0,00)'
                            : 'A informar pela equipe'}
                      </strong>
                      {order.deliveryFeeSnapshotLabel
                        ? ` • ${order.deliveryFeeSnapshotLabel}`
                        : ''}
                    </p>
                  )}
                </div>

                {order.latestTeamNotice && (
                  <div
                    role="status"
                    className="bg-[#FFF9E8] border border-[#F0B41E] rounded-2xl px-3.5 py-2.5 flex items-start gap-2.5"
                  >
                    <BellRing className="w-4 h-4 text-[#2D1C15] shrink-0 mt-0.5" />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6B4D3E]">
                        Recado da Equipe
                        {order.latestTeamNoticeAtMs
                          ? ` · ${formatQuickNoticeTime(order.latestTeamNoticeAtMs)}`
                          : ''}
                      </p>
                      <p className="text-xs font-bold text-[#2D1C15] leading-snug">
                        {order.latestTeamNotice}
                      </p>
                    </div>
                  </div>
                )}

                {lifecycle.stage === 'salvo' && (
                  <div className="bg-[#FFF9E8] border border-[#F0B41E] rounded-2xl p-3 space-y-2">
                    <p className="text-[11px] text-[#2D1C15] font-bold leading-snug">
                      Falta só abrir o WhatsApp e apertar Enviar para a cozinha receber.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onConfirmWhatsappSent(order.orderNumber)}
                        className="flex-1 min-h-[44px] px-3 rounded-full bg-[#25D366] hover:bg-[#22c35e] text-white font-black text-[11px] uppercase tracking-wide flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all"
                      >
                        <WhatsAppLogoIcon className="w-4 h-4 shrink-0" />
                        <span>ABRIR WHATSAPP E ENVIAR</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyOrderMessage(order)}
                        className="min-h-[44px] px-3 rounded-full bg-[#FFFFFF] border border-[#2D1C15]/15 hover:bg-[#F8F2EA] text-[#2D1C15] font-bold text-[11px] uppercase flex items-center justify-center gap-1.5 transition-colors"
                      >
                        {copiedOrderNum === order.orderNumber ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar texto</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {lifecycle.stage === 'enviado' && (
                  <div className="bg-[#EAEFE2]/65 border border-[#3E482A]/25 rounded-2xl p-3 space-y-1.5">
                    <p className="text-[11px] text-[#3E482A] font-extrabold">
                      WhatsApp aberto ✓ • Aguardando confirmação da loja
                    </p>
                    <p className="text-[11px] text-[#4F362B] leading-snug">
                      Se não conseguiu concluir o envio por lá, você pode abrir novamente ou copiar a mensagem.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#3E482A] hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Reenviar no WhatsApp</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyOrderMessage(order)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2D1C15] hover:underline"
                      >
                        {copiedOrderNum === order.orderNumber ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                            <span>Texto copiado ✓</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar texto do pedido</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {lifecycle.stage === 'confirmado' && (
                  <div className="bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-2xl p-3 space-y-2">
                    {order.workflowStatus === 'cancelado' ? (
                      <p className="text-[11px] font-bold text-red-700">
                        Pedido cancelado. Em caso de dúvida, fale com a loja pelo WhatsApp.
                      </p>
                    ) : (
                      (() => {
                        const wf = order.workflowStatus || 'recebido';
                        const stepIdx =
                          wf === 'entregue'
                            ? 3
                            : wf === 'pronto' || wf === 'saiu_entrega'
                              ? 2
                              : wf === 'em_preparo'
                                ? 1
                                : 0;
                        const steps =
                          order.serviceType === 'entregar'
                            ? ['Confirmado', 'No Preparo', wf === 'saiu_entrega' ? 'Em Rota' : 'Pronto', 'Entregue']
                            : ['Confirmado', 'No Preparo', 'Pronto p/ Retirar', 'Retirado'];
                        return (
                          <>
                            <div className="grid grid-cols-4 gap-1 text-center">
                              {steps.map((label, idx) => {
                                const done = idx <= stepIdx;
                                const active = idx === stepIdx;
                                return (
                                  <div key={label} className="space-y-1">
                                    <div
                                      className={`h-1.5 rounded-full transition-colors ${
                                        done ? 'bg-[#3E482A]' : 'bg-[#2D1C15]/12'
                                      }`}
                                    />
                                    <span
                                      className={`block text-[10px] leading-tight ${
                                        active
                                          ? 'font-black text-[#3E482A]'
                                          : done
                                            ? 'font-bold text-[#2D1C15]'
                                            : 'font-medium text-[#6B4D3E]/70'
                                      }`}
                                    >
                                      {label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            {wf === 'saiu_entrega' && order.courierName && (
                              <p className="text-[11px] font-semibold text-[#3E482A] text-center">
                                Saiu para entrega com <strong>{order.courierName}</strong>
                              </p>
                            )}
                          </>
                        );
                      })()
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2D1C15]/8">
                  <span className="font-extrabold text-sm text-[#465032] tabular-nums">
                    Total: {formatBRL(order.total)}
                  </span>
                  <span className="text-[11px] text-[#6B4D3E] text-right">
                    {lifecycle.description}
                  </span>
                </div>

                {lifecycle.stage !== 'confirmado' && (() => {
                  const expiresIn = formatRemainingOrderExpiration(order.createdAtMs);
                  if (!expiresIn) return null;
                  return (
                    <p className="text-[10px] font-semibold text-[#6B4D3E] text-center bg-[#F8F1E7] rounded-xl px-2.5 py-1.5">
                      ⏳ Expira automaticamente em <strong>{expiresIn}</strong> se não for validado pela loja. Salve nos Favoritos se quiser guardar este pedido.
                    </p>
                  );
                })()}

                {/* Repeat Order + Save Order to Favorites + Remove Unvalidated Order actions */}
                <div className="pt-2 border-t border-[#2D1C15]/8 space-y-2">
                  {onRepeatOrder &&
                    ((order.dishes && order.dishes.length > 0) ||
                      (order.portions && order.portions.length > 0)) && (
                      <button
                        type="button"
                        onClick={() => onRepeatOrder(order)}
                        className="w-full min-h-[42px] rounded-xl bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] font-brand-sans font-bold text-[11px] uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all active:scale-95"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Repetir este pedido</span>
                      </button>
                    )}

                  {onSaveOrderToFavorites && (() => {
                    const isAlreadySaved = savedFavoriteOrderNumbers.includes(order.orderNumber);
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          if (isAlreadySaved && onOpenFavorites) {
                            onOpenFavorites();
                          } else {
                            onSaveOrderToFavorites(order);
                          }
                        }}
                        className={`w-full min-h-[40px] rounded-xl border font-brand-sans font-bold text-[11px] uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                          isAlreadySaved
                            ? 'bg-[#EAEFE2] border-[#465032]/30 text-[#465032]'
                            : 'bg-[#FDF7ED] hover:bg-[#F5EDE3] border-[#2D1C15]/15 text-[#2D1C15]'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            isAlreadySaved
                              ? 'text-[#465032] fill-[#465032]'
                              : 'text-[#3E482A]'
                          }`}
                        />
                        <span>
                          {isAlreadySaved
                            ? 'Salvo nos Favoritos ✓ (Ver)'
                            : 'Salvar este pedido nos Favoritos'}
                        </span>
                      </button>
                    );
                  })()}
                </div>
              </ChalkboardBox>
            );
          })}
        </div>
      )}
    </div>
  );
};
