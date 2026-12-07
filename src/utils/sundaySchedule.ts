export interface SundayScheduleSlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
}

export interface OrderScheduleMetadata {
  isScheduled: boolean;
  scheduledDayLabel: string;
  scheduledDateISO: string;
  scheduledDateBR: string;
  scheduledWindow: string;
  kdsBadgeText: string;
  whatsappLine: string;
  thermal80mmBlock: string;
}

export const MONDAY_OPENING_SLOTS: readonly SundayScheduleSlot[] = [
  { id: '11-12', label: '11:00 às 12:00', startTime: '11:00', endTime: '12:00' },
  { id: '12-13', label: '12:00 às 13:00 (Almoço)', startTime: '12:00', endTime: '13:00' },
  { id: '13-14', label: '13:00 às 14:00', startTime: '13:00', endTime: '14:00' },
] as const;

const RIO_TIMEZONE = 'America/Sao_Paulo';

export function getRioNowParts(referenceDate: Date = new Date()): {
  weekdayIndex: number;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: RIO_TIMEZONE,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(referenceDate);
  const map: Record<string, string> = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const parsedYear = Number(map.year);
  const parsedMonth = Number(map.month);
  const parsedDay = Number(map.day);
  const parsedHour = Number(map.hour === '24' ? '0' : map.hour);
  const parsedMinute = Number(map.minute);

  return {
    weekdayIndex: weekdayMap[map.weekday] ?? referenceDate.getDay(),
    year: Number.isFinite(parsedYear) && parsedYear >= 2000 ? parsedYear : referenceDate.getFullYear(),
    month: Number.isFinite(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12 ? parsedMonth : referenceDate.getMonth() + 1,
    day: Number.isFinite(parsedDay) && parsedDay >= 1 && parsedDay <= 31 ? parsedDay : referenceDate.getDate(),
    hour: Number.isFinite(parsedHour) && parsedHour >= 0 && parsedHour <= 23 ? parsedHour : referenceDate.getHours(),
    minute: Number.isFinite(parsedMinute) && parsedMinute >= 0 && parsedMinute <= 59 ? parsedMinute : referenceDate.getMinutes(),
  };
}

export function isSundayInRio(referenceDate: Date = new Date()): boolean {
  return getRioNowParts(referenceDate).weekdayIndex === 0;
}

export interface StoreOperatingStatus {
  isOpen: boolean;
  closingSoon?: boolean;
  label: string;
}

export function getStoreOperatingStatus(
  referenceDate: Date = new Date()
): StoreOperatingStatus {
  const { weekdayIndex, hour, minute } = getRioNowParts(referenceDate);

  // Sunday (0): closed all day
  if (weekdayIndex === 0) {
    return {
      isOpen: false,
      label: 'Abre segunda às 10h · 10h às 15h',
    };
  }

  // Monday–Saturday, last 30 minutes before closing (14:30 to 14:59)
  if (hour === 14 && minute >= 30) {
    return {
      isOpen: true,
      closingSoon: true,
      label: 'Últimos minutos para pedidos de hoje · até 15h',
    };
  }

  // Monday–Saturday, 10:00 to 14:29
  if (hour >= 10 && hour < 15) {
    return {
      isOpen: true,
      label: 'Aberto agora · 10h às 15h',
    };
  }

  // Before opening on Mon–Sat
  if (hour < 10) {
    return {
      isOpen: false,
      label: 'Abre hoje às 10h · 10h às 15h',
    };
  }

  // After 15:00 on Saturday -> next opening is Monday
  if (weekdayIndex === 6) {
    return {
      isOpen: false,
      label: 'Abre segunda às 10h · 10h às 15h',
    };
  }

  // After 15:00 on Mon–Fri -> next opening is tomorrow
  return {
    isOpen: false,
    label: 'Abre amanhã às 10h · 10h às 15h',
  };
}

const WEEKDAY_NAMES_PT: readonly string[] = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

const WEEKDAY_SHORT_PT: readonly string[] = [
  'DOM',
  'SEG',
  'TER',
  'QUA',
  'QUI',
  'SEX',
  'SAB',
] as const;

export interface NextOpeningDayInfo {
  isoDate: string;
  brDate: string;
  dayName: string;
  shortDay: string;
  fullLabel: string;
  relativePrefix: 'Hoje' | 'Amanhã' | 'Segunda-feira';
  isSundayNow: boolean;
}

/**
 * Resolves the next open shift (Mon–Sat, 10:00–15:00) so customers can freely
 * schedule orders at any time outside live operating hours.
 */
export function getNextOpeningDayInfo(
  referenceDate: Date = new Date()
): NextOpeningDayInfo {
  const { year, month, day, weekdayIndex, hour } = getRioNowParts(referenceDate);

  let daysAhead = 0;
  let relativePrefix: 'Hoje' | 'Amanhã' | 'Segunda-feira' = 'Hoje';

  if (weekdayIndex === 0) {
    // Sunday -> Monday
    daysAhead = 1;
    relativePrefix = 'Segunda-feira';
  } else if (hour < 10) {
    // Mon–Sat before 10h -> Today
    daysAhead = 0;
    relativePrefix = 'Hoje';
  } else if (weekdayIndex === 6 && hour >= 15) {
    // Saturday after 15h -> Monday
    daysAhead = 2;
    relativePrefix = 'Segunda-feira';
  } else if (hour >= 15) {
    // Mon–Fri after 15h -> Tomorrow
    daysAhead = 1;
    relativePrefix = 'Amanhã';
  } else {
    // Currently open -> Today
    daysAhead = 0;
    relativePrefix = 'Hoje';
  }

  const targetUtc = new Date(Date.UTC(year, month - 1, day + daysAhead));
  const targetYear = targetUtc.getUTCFullYear();
  const targetMonth = String(targetUtc.getUTCMonth() + 1).padStart(2, '0');
  const targetDay = String(targetUtc.getUTCDate()).padStart(2, '0');
  const targetWeekday = targetUtc.getUTCDay();

  const isoDate = `${targetYear}-${targetMonth}-${targetDay}`;
  const brDate = `${targetDay}/${targetMonth}/${targetYear}`;
  const dayName = WEEKDAY_NAMES_PT[targetWeekday] || 'Segunda-feira';
  const shortDay = WEEKDAY_SHORT_PT[targetWeekday] || 'SEG';

  const fullLabel =
    relativePrefix === 'Hoje'
      ? `Hoje, ${dayName} (${brDate})`
      : relativePrefix === 'Amanhã'
        ? `Amanhã, ${dayName} (${brDate})`
        : `${dayName} (${brDate})`;

  return {
    isoDate,
    brDate,
    dayName,
    shortDay,
    fullLabel,
    relativePrefix,
    isSundayNow: weekdayIndex === 0,
  };
}

export function getNextMondayInfo(referenceDate: Date = new Date()): {
  isoDate: string;
  brDate: string;
  fullLabel: string;
} {
  const { year, month, day, weekdayIndex } = getRioNowParts(referenceDate);
  const daysUntilMonday = weekdayIndex === 0 ? 1 : (8 - weekdayIndex) % 7 || 7;
  const targetUtc = new Date(Date.UTC(year, month - 1, day + daysUntilMonday));

  const targetYear = targetUtc.getUTCFullYear();
  const targetMonth = String(targetUtc.getUTCMonth() + 1).padStart(2, '0');
  const targetDay = String(targetUtc.getUTCDate()).padStart(2, '0');

  const isoDate = `${targetYear}-${targetMonth}-${targetDay}`;
  const brDate = `${targetDay}/${targetMonth}/${targetYear}`;

  return {
    isoDate,
    brDate,
    fullLabel: `Segunda-feira (${brDate})`,
  };
}

export function buildOffHoursScheduleMetadata(
  slotId: string,
  referenceDate: Date = new Date()
): OrderScheduleMetadata {
  const slot =
    MONDAY_OPENING_SLOTS.find((item) => item.id === slotId) ?? MONDAY_OPENING_SLOTS[0];
  const nextOpening = getNextOpeningDayInfo(referenceDate);
  const originTag = nextOpening.isSundayNow ? 'DOMINGO' : 'FORA DE HORARIO';

  return {
    isScheduled: true,
    scheduledDayLabel: nextOpening.fullLabel,
    scheduledDateISO: nextOpening.isoDate,
    scheduledDateBR: nextOpening.brDate,
    scheduledWindow: `${slot.startTime} às ${slot.endTime}`,
    kdsBadgeText: `AGENDADO • ${nextOpening.shortDay} ${nextOpening.brDate} (${slot.startTime}–${slot.endTime})`,
    whatsappLine: `*PEDIDO AGENDADO:* Produção para ${nextOpening.fullLabel} • Janela: *${slot.startTime} às ${slot.endTime}*`,
    thermal80mmBlock: [
      '================================',
      `*** PEDIDO AGENDADO (${originTag}) ***`,
      `PRODUCAO: ${nextOpening.shortDay} ${nextOpening.brDate}`,
      `JANELA:   ${slot.startTime} AS ${slot.endTime}`,
      '================================',
    ].join('\n'),
  };
}

export function buildMondayScheduleMetadata(
  slotId: string,
  referenceDate: Date = new Date()
): OrderScheduleMetadata {
  return buildOffHoursScheduleMetadata(slotId, referenceDate);
}
