import { CompletedOrder, Courier } from '../types/order';
import { normalizeTextKey } from '../data/deliveryCatalog';

export const STORE_HUB_ADDRESS =
  'Av. Dom Hélder Câmara, 1501 - Jacarezinho, Rio de Janeiro - RJ';

export interface RouteCorridorInfo {
  corridorId: number;
  corridorLabel: string;
  neighborhoodPriority: number;
}

const CORRIDOR_LOOKUP: Record<string, RouteCorridorInfo> = {
  ape: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 9 },
  cohab: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 9 },
  'cohab conjunto habitacional': { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 9 },
  jacarezinho: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 10 },
  jacare: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 11 },
  'ex combatentes': { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 12 },
  pac: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 12 },
  ccpl: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 12 },
  'conjunto ccpl': { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 12 },
  triagem: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 13 },
  manguinhos: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 14 },
  mandela: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 15 },
  fiocruz: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 16 },
  bonsucesso: { corridorId: 1, corridorLabel: 'Eixo Jacarezinho / Dom Hélder', neighborhoodPriority: 17 },

  'maria da graca': { corridorId: 2, corridorLabel: 'Corredor Norte (Maria da Graça → Pilares)', neighborhoodPriority: 20 },
  'del castilho': { corridorId: 2, corridorLabel: 'Corredor Norte (Maria da Graça → Pilares)', neighborhoodPriority: 21 },
  higienopolis: { corridorId: 2, corridorLabel: 'Corredor Norte (Maria da Graça → Pilares)', neighborhoodPriority: 22 },
  cachambi: { corridorId: 2, corridorLabel: 'Corredor Norte (Maria da Graça → Pilares)', neighborhoodPriority: 23 },
  pilares: { corridorId: 2, corridorLabel: 'Corredor Norte (Maria da Graça → Pilares)', neighborhoodPriority: 24 },
  piedade: { corridorId: 2, corridorLabel: 'Corredor Norte (Maria da Graça → Pilares)', neighborhoodPriority: 25 },
  meier: { corridorId: 2, corridorLabel: 'Corredor Norte (Maria da Graça → Pilares)', neighborhoodPriority: 26 },

  rocha: { corridorId: 3, corridorLabel: 'Corredor Férreo (Rocha → Engenho Novo)', neighborhoodPriority: 30 },
  riachuelo: { corridorId: 3, corridorLabel: 'Corredor Férreo (Rocha → Engenho Novo)', neighborhoodPriority: 31 },
  sampaio: { corridorId: 3, corridorLabel: 'Corredor Férreo (Rocha → Engenho Novo)', neighborhoodPriority: 32 },
  'engenho novo': { corridorId: 3, corridorLabel: 'Corredor Férreo (Rocha → Engenho Novo)', neighborhoodPriority: 33 },

  benfica: { corridorId: 4, corridorLabel: 'Corredor Benfica / São Cristóvão / Tijuca', neighborhoodPriority: 40 },
  'barreira do vasco': { corridorId: 4, corridorLabel: 'Corredor Benfica / São Cristóvão / Tijuca', neighborhoodPriority: 41 },
  'vasco da gama': { corridorId: 4, corridorLabel: 'Corredor Benfica / São Cristóvão / Tijuca', neighborhoodPriority: 41 },
  'sao cristovao': { corridorId: 4, corridorLabel: 'Corredor Benfica / São Cristóvão / Tijuca', neighborhoodPriority: 42 },
  mangueira: { corridorId: 4, corridorLabel: 'Corredor Benfica / São Cristóvão / Tijuca', neighborhoodPriority: 43 },
  maracana: { corridorId: 4, corridorLabel: 'Corredor Benfica / São Cristóvão / Tijuca', neighborhoodPriority: 44 },
  tijuca: { corridorId: 4, corridorLabel: 'Corredor Benfica / São Cristóvão / Tijuca', neighborhoodPriority: 45 },
};

export function resolveNeighborhoodCorridor(neighborhood: string): RouteCorridorInfo {
  const key = normalizeTextKey(neighborhood || '');
  if (key && CORRIDOR_LOOKUP[key]) {
    return CORRIDOR_LOOKUP[key];
  }
  for (const [k, info] of Object.entries(CORRIDOR_LOOKUP)) {
    if (key.includes(k)) return info;
  }
  return {
    corridorId: 5,
    corridorLabel: 'Demais Bairros / Rota Complementar',
    neighborhoodPriority: 99,
  };
}

export interface GroupedDeliveryStop {
  stopIndex: number;
  order: CompletedOrder;
  corridor: RouteCorridorInfo;
  neighborhoodDisplay: string;
  addressDisplay: string;
  fullGeoAddress: string;
  paymentAlert: string;
  needsChangeAlert: boolean;
}

export interface NeighborhoodGroupSummary {
  neighborhood: string;
  corridorLabel: string;
  stopIndices: number[];
  orderNumbers: string[];
  count: number;
}

export interface GroupedDeliveryRoutePlan {
  stops: GroupedDeliveryStop[];
  neighborhoodGroups: NeighborhoodGroupSummary[];
  totalDeliveryFees: number;
  totalCashToCollect: number;
  changeAlerts: Array<{
    stopIndex: number;
    orderNumber: string;
    changeFor: string;
    changeAmount: number | null | undefined;
  }>;
  multiStopMapsUrl: string;
  whatsappCourierText: string;
}

function buildOrderAddressDisplay(order: CompletedOrder): string {
  const street = (order.address.street || '').trim();
  const number = (order.address.number || '').trim();
  const complement = (order.address.complement || '').trim();
  const base = [street, number ? `nº ${number}` : ''].filter(Boolean).join(', ');
  const addr = [base, complement].filter(Boolean).join(' • ') || 'Endereço não informado';
  if (order.sharedDeliveryBatchId) {
    const company = order.sharedDeliveryCompanyName || order.sharedDeliveryBatchId;
    const sector = order.sharedDeliverySector ? ` · Setor: ${order.sharedDeliverySector}` : '';
    return `[LOTE ${order.sharedDeliveryBatchId} · ${company}${sector}] ${addr}`;
  }
  return addr;
}

function buildFullGeoAddress(order: CompletedOrder): string {
  const street = (order.address.street || '').trim();
  const number = (order.address.number || '').trim();
  const neighborhood = (order.address.neighborhood || '').trim();
  return [
    [street, number].filter(Boolean).join(', '),
    neighborhood,
    'Rio de Janeiro - RJ',
  ]
    .filter(Boolean)
    .join(', ');
}

function formatPaymentAlert(order: CompletedOrder): {
  label: string;
  needsChangeAlert: boolean;
} {
  if (order.paymentMethod === 'pix') {
    const confirmed = order.paymentConfirmed || order.pixPaid;
    return {
      label: confirmed ? 'PIX PAGO (Confirmado)' : 'PIX (Confirmar pagamento)',
      needsChangeAlert: false,
    };
  }
  if (order.paymentMethod === 'cartao') {
    const sub = order.cardSubType ? ` (${order.cardSubType.toUpperCase()})` : '';
    return {
      label: `LEVAR MAQUININHA${sub}: R$ ${order.total.toFixed(2).replace('.', ',')}`,
      needsChangeAlert: false,
    };
  }
  if (order.needsChange && order.changeFor) {
    const trocoStr =
      typeof order.changeAmount === 'number'
        ? ` • Troco: R$ ${order.changeAmount.toFixed(2).replace('.', ',')}`
        : '';
    return {
      label: `DINHEIRO: Cobrar R$ ${order.total.toFixed(2).replace('.', ',')} (Troco p/ R$ ${order.changeFor}${trocoStr})`,
      needsChangeAlert: true,
    };
  }
  return {
    label: `DINHEIRO: Cobrar R$ ${order.total.toFixed(2).replace('.', ',')} (Sem troco)`,
    needsChangeAlert: false,
  };
}

export function buildMultiStopGoogleMapsUrl(
  stops: GroupedDeliveryStop[],
  originAddress: string = STORE_HUB_ADDRESS
): string {
  if (stops.length === 0) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(originAddress)}`;
  }

  const destination = stops[stops.length - 1].fullGeoAddress;
  const intermediateWaypoints = stops
    .slice(0, -1)
    .map((s) => s.fullGeoAddress)
    .filter(Boolean);

  const params = new URLSearchParams({
    api: '1',
    origin: originAddress,
    destination,
    travelmode: 'two_wheeler',
  });

  if (intermediateWaypoints.length > 0) {
    params.set('waypoints', intermediateWaypoints.join('|'));
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildCourierWhatsappUrl(
  courier: Courier | null,
  message: string
): string {
  const digits = (courier?.phone || '').replace(/\D/g, '');
  const encoded = encodeURIComponent(message);
  if (digits.length >= 10) {
    const withCountry = digits.startsWith('55') ? digits : `55${digits}`;
    return `https://wa.me/${withCountry}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function buildGroupedDeliveryRoute(
  rawOrders: CompletedOrder[],
  courier?: Courier | null,
  storeOriginAddress: string = STORE_HUB_ADDRESS
): GroupedDeliveryRoutePlan {
  const deliveryOrders = rawOrders.filter((o) => o.serviceType === 'entregar');

  const enriched = deliveryOrders.map((order) => {
    const neighborhoodDisplay = (order.address.neighborhood || 'Bairro não informado').trim();
    const corridor = resolveNeighborhoodCorridor(neighborhoodDisplay);
    return { order, corridor, neighborhoodDisplay };
  });

  enriched.sort((a, b) => {
    if (a.corridor.corridorId !== b.corridor.corridorId) {
      return a.corridor.corridorId - b.corridor.corridorId;
    }
    if (a.corridor.neighborhoodPriority !== b.corridor.neighborhoodPriority) {
      return a.corridor.neighborhoodPriority - b.corridor.neighborhoodPriority;
    }
    const byBairro = a.neighborhoodDisplay.localeCompare(b.neighborhoodDisplay, 'pt-BR');
    if (byBairro !== 0) return byBairro;

    const batchA = (a.order.sharedDeliveryBatchId || '').trim();
    const batchB = (b.order.sharedDeliveryBatchId || '').trim();
    if (batchA !== batchB) {
      if (batchA && batchB) return batchA.localeCompare(batchB, 'pt-BR');
      return batchA ? -1 : 1;
    }

    const streetA = (a.order.address.street || '').trim();
    const streetB = (b.order.address.street || '').trim();
    const byStreet = streetA.localeCompare(streetB, 'pt-BR');
    if (byStreet !== 0) return byStreet;

    return (a.order.createdAtMs || 0) - (b.order.createdAtMs || 0);
  });

  const stops: GroupedDeliveryStop[] = enriched.map((entry, idx) => {
    const pay = formatPaymentAlert(entry.order);
    return {
      stopIndex: idx + 1,
      order: entry.order,
      corridor: entry.corridor,
      neighborhoodDisplay: entry.neighborhoodDisplay,
      addressDisplay: buildOrderAddressDisplay(entry.order),
      fullGeoAddress: buildFullGeoAddress(entry.order),
      paymentAlert: pay.label,
      needsChangeAlert: pay.needsChangeAlert,
    };
  });

  const groupMap = new Map<string, NeighborhoodGroupSummary>();
  for (const stop of stops) {
    const key = normalizeTextKey(stop.neighborhoodDisplay) || stop.neighborhoodDisplay;
    const existing = groupMap.get(key);
    if (existing) {
      existing.stopIndices.push(stop.stopIndex);
      existing.orderNumbers.push(stop.order.orderNumber);
      existing.count += 1;
    } else {
      groupMap.set(key, {
        neighborhood: stop.neighborhoodDisplay,
        corridorLabel: stop.corridor.corridorLabel,
        stopIndices: [stop.stopIndex],
        orderNumbers: [stop.order.orderNumber],
        count: 1,
      });
    }
  }

  const neighborhoodGroups = Array.from(groupMap.values());
  const totalDeliveryFees = stops.reduce((acc, s) => acc + (s.order.deliveryFee || 0), 0);
  const totalCashToCollect = stops
    .filter((s) => s.order.paymentMethod === 'dinheiro')
    .reduce((acc, s) => acc + (s.order.total || 0), 0);

  const changeAlerts = stops
    .filter((s) => s.needsChangeAlert)
    .map((s) => ({
      stopIndex: s.stopIndex,
      orderNumber: s.order.orderNumber,
      changeFor: s.order.changeFor,
      changeAmount: s.order.changeAmount,
    }));

  const multiStopMapsUrl = buildMultiStopGoogleMapsUrl(stops, storeOriginAddress);

  const lines: string[] = [
    `*ROTA AGRUPADA • FAROFA SUBURBANA*`,
    courier ? `*Motoboy:* ${courier.name}${courier.plate ? ` (${courier.plate})` : ''}` : `*Paradas ordenadas por proximidade:* ${stops.length}`,
    `*Saída:* ${storeOriginAddress}`,
    `--------------------------------`,
  ];

  for (const stop of stops) {
    lines.push(
      `*PARADA ${stop.stopIndex} • ${stop.order.orderNumber}* (${stop.neighborhoodDisplay})`,
      stop.order.sharedDeliveryBatchId
        ? `*Lote Compartilhado:* ${stop.order.sharedDeliveryCompanyName || stop.order.sharedDeliveryBatchId} [${stop.order.sharedDeliveryBatchId}]${stop.order.sharedDeliverySector ? ` • Setor: ${stop.order.sharedDeliverySector}` : ''}`
        : '',
      `Cliente: ${stop.order.customerName}${stop.order.customerPhone ? ` • ${stop.order.customerPhone}` : ''}`,
      `Endereço: ${stop.addressDisplay}`,
      stop.order.address.deliveryNotes
        ? `Ref/Obs: ${stop.order.address.deliveryNotes}`
        : '',
      `Cobrança: ${stop.paymentAlert}`,
      stop.order.cutlery === 'sim' ? 'Atenção: Enviar talher' : '',
      `--------------------------------`
    );
  }

  if (stops.length > 0) {
    lines.push(`*Rota completa no Maps (multi-paradas):*`, multiStopMapsUrl);
  }

  const whatsappCourierText = lines.filter(Boolean).join('\n');

  return {
    stops,
    neighborhoodGroups,
    totalDeliveryFees,
    totalCashToCollect,
    changeAlerts,
    multiStopMapsUrl,
    whatsappCourierText,
  };
}
