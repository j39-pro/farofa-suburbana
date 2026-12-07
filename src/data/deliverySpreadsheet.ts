import {
  DeliveryFeeAuditLog,
  DeliveryLocation,
  DeliveryLocationType,
  DeliveryZone,
} from '../types/order';
import {
  computeEffectiveFee,
  DeliveryConferenceReport,
  detectLocationType,
  LOCATION_TYPE_LABELS,
  normalizeTextKey,
} from './deliveryCatalog';
import {
  sanitizeSingleLine,
  sanitizeSpreadsheetCell,
} from '../utils/inputValidation';

const MAX_IMPORT_ROWS = 2500;

export interface ImportedDeliveryRow {
  neighborhood: string;
  name: string;
  locationType: DeliveryLocationType;
  reference: string;
  zoneDefaultFee?: number;
  individualFee?: number | null;
  usesZoneDefaultFee: boolean;
  active: boolean;
}

export interface ParsedSpreadsheetResult {
  rows: ImportedDeliveryRow[];
  warnings: string[];
  fileName: string;
}

function parseFeeCell(raw: unknown): number | undefined {
  if (raw === null || raw === undefined) return undefined;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? Number(raw.toFixed(2)) : undefined;
  }
  const str = String(raw).trim();
  if (!str) return undefined;
  const normalized = str
    .replace(/r\$/gi, '')
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(?:,|$))/g, '')
    .replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return undefined;
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? Number(num.toFixed(2)) : undefined;
}

function parseLocationTypeCell(raw: unknown, fallbackName: string): DeliveryLocationType {
  const key = normalizeTextKey(String(raw || ''));
  if (!key) return detectLocationType(fallbackName);
  if (key.includes('rua')) return 'rua';
  if (key.includes('beco')) return 'beco';
  if (key.includes('travessa') || key === 'trav') return 'travessa';
  if (key.includes('avenida') || key === 'av') return 'avenida';
  if (key.includes('praca') || key === 'pca') return 'praca';
  if (key.includes('conjunto') || key.includes('cohab')) return 'conjunto';
  if (key.includes('comunidade') || key.includes('local')) return 'comunidade';
  if (key.includes('outro') || key.includes('cruzamento')) return 'outro';
  return detectLocationType(fallbackName);
}

function parseActiveCell(raw: unknown): boolean {
  const key = normalizeTextKey(String(raw || ''));
  if (!key) return true;
  if (['nao', 'no', 'false', '0', 'inativo', 'inativa', 'desativado'].includes(key)) {
    return false;
  }
  return true;
}

function parseUsesDefaultCell(raw: unknown): boolean | undefined {
  const key = normalizeTextKey(String(raw || ''));
  if (!key) return undefined;
  if (key.includes('individual') || ['nao', 'no', 'false', '0'].includes(key)) {
    return false;
  }
  if (key.includes('padrao') || ['sim', 'yes', 'true', '1'].includes(key)) {
    return true;
  }
  return undefined;
}

const MAX_SPREADSHEET_BYTES = 5 * 1024 * 1024;
const BLOCKED_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function buildNormalizedRowLookup(row: Record<string, unknown>): Map<string, unknown> {
  const map = new Map<string, unknown>();
  if (!row || typeof row !== 'object') return map;
  for (const k of Object.keys(row)) {
    if (BLOCKED_PROTO_KEYS.has(k.toLowerCase())) continue;
    const normalized = normalizeTextKey(k);
    if (!normalized || BLOCKED_PROTO_KEYS.has(normalized)) continue;
    map.set(normalized, row[k]);
  }
  return map;
}

function pickCell(map: Map<string, unknown>, candidates: string[]): unknown {
  for (const cand of candidates) {
    if (map.has(cand)) return map.get(cand);
  }
  for (const [key, val] of map.entries()) {
    if (candidates.some((c) => key.includes(c))) return val;
  }
  return undefined;
}

export function parseOrganizedDeliveryBackupText(
  rawText: string,
  fileName = 'backup_locais_bairros.txt'
): ParsedSpreadsheetResult {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const rows: ImportedDeliveryRow[] = [];
  const warnings: string[] = [];

  const zoneDefaultFeeByNorm = new Map<string, number>();
  const zoneNameByNorm = new Map<string, string>();
  let inZoneListSection = false;
  let inLocationsSection = false;
  let currentNeighborhood = '';
  let currentZoneFee = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('[1]')) {
      inZoneListSection = true;
      inLocationsSection = false;
      continue;
    }
    if (trimmed.startsWith('[2]')) {
      inZoneListSection = false;
      inLocationsSection = true;
      continue;
    }

    if (inZoneListSection) {
      const zMatch = trimmed.match(
        /^\d+\.\s+(.+?)\s+\[(Ativo|Inativo)\]\s*\|\s*Taxa Padr[aã]o:\s*R\$\s*([\d.,]+)/i
      );
      if (zMatch) {
        const zName = zMatch[1].trim();
        const fee = parseFeeCell(zMatch[3]) ?? 0;
        const norm = normalizeTextKey(zName);
        zoneDefaultFeeByNorm.set(norm, fee);
        zoneNameByNorm.set(norm, zName);
      }
      continue;
    }

    if (inLocationsSection || trimmed.startsWith('>> ')) {
      const headerMatch = trimmed.match(
        /^>>\s+(.+?)\s+\(Taxa Padr[aã]o:\s*R\$\s*([\d.,]+)\)/i
      );
      if (headerMatch) {
        const rawNeighborhood = headerMatch[1].trim();
        const norm = normalizeTextKey(rawNeighborhood);
        currentNeighborhood = zoneNameByNorm.get(norm) || rawNeighborhood;
        currentZoneFee =
          parseFeeCell(headerMatch[2]) ?? zoneDefaultFeeByNorm.get(norm) ?? 0;
        continue;
      }

      if (trimmed.startsWith('- ') && currentNeighborhood) {
        const body = trimmed.slice(2).trim();
        const segments = body.split('|').map((s) => s.trim());
        const mainPart = segments[0] || '';

        const mainMatch = mainPart.match(
          /^(.+?)\s+\(([^)]+)\)\s+\[(Ativo|Inativo)\]$/i
        );
        if (!mainMatch) {
          warnings.push(`Linha ${i + 1}: formato de local não reconhecido ("${trimmed}").`);
          continue;
        }

        const name = mainMatch[1].trim();
        const typeLabelRaw = mainMatch[2].trim();
        const active = normalizeTextKey(mainMatch[3]) !== 'inativo';
        const locationType = parseLocationTypeCell(typeLabelRaw, name);

        let usesZoneDefaultFee = true;
        let individualFee: number | null = null;
        let reference = '';

        for (const seg of segments.slice(1)) {
          if (/^Taxa:/i.test(seg)) {
            const feeMatch = seg.match(
              /^Taxa:\s*R\$\s*([\d.,]+)(?:\s+\(([^)]+)\))?/i
            );
            if (feeMatch) {
              const parsedFee = parseFeeCell(feeMatch[1]) ?? currentZoneFee;
              const ruleLabel = normalizeTextKey(feeMatch[2] || '');
              if (ruleLabel.includes('individual')) {
                usesZoneDefaultFee = false;
                individualFee = parsedFee;
              } else {
                usesZoneDefaultFee = true;
                individualFee = null;
              }
            }
          } else if (/^Ref\.?:/i.test(seg)) {
            reference = seg.replace(/^Ref\.?:\s*/i, '').trim();
          }
        }

        rows.push({
          neighborhood: currentNeighborhood,
          name,
          locationType,
          reference,
          zoneDefaultFee: currentZoneFee,
          individualFee,
          usesZoneDefaultFee,
          active,
        });
      }
    }
  }

  return { rows, warnings, fileName };
}

export async function parseDeliveryImportFile(
  file: File
): Promise<ParsedSpreadsheetResult> {
  if (file.size > MAX_SPREADSHEET_BYTES) {
    throw new Error('Arquivo excede o limite máximo permitido de 5 MB.');
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.txt')) {
    const text = await file.text();
    return parseOrganizedDeliveryBackupText(text, file.name);
  }
  return parseDeliverySpreadsheet(file);
}

export async function parseDeliverySpreadsheet(
  file: File
): Promise<ParsedSpreadsheetResult> {
  if (file.size > MAX_SPREADSHEET_BYTES) {
    throw new Error('Planilha excede o limite máximo permitido de 5 MB.');
  }
  const [buffer, XLSX] = await Promise.all([
    file.arrayBuffer(),
    import('xlsx'),
  ]);
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      rows: [],
      warnings: ['Nenhuma planilha encontrada no arquivo enviado.'],
      fileName: file.name,
    };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  const rows: ImportedDeliveryRow[] = [];
  const warnings: string[] = [];

  if (rawObjects.length > MAX_IMPORT_ROWS) {
    warnings.push(
      `Planilha truncada em ${MAX_IMPORT_ROWS} linhas por segurança (arquivo continha ${rawObjects.length}).`
    );
  }

  rawObjects.slice(0, MAX_IMPORT_ROWS).forEach((rawObj, idx) => {
    const map = buildNormalizedRowLookup(rawObj);
    const neighborhood = sanitizeSingleLine(
      String(pickCell(map, ['bairro', 'neighborhood', 'zona']) ?? ''),
      120
    );
    const name = sanitizeSingleLine(
      String(
        pickCell(map, [
          'logradouro local',
          'logradouro',
          'local',
          'rua',
          'endereco',
          'nome',
          'name',
        ]) ?? ''
      ),
      160
    );

    if (!neighborhood && !name) return;

    if (!neighborhood || !name) {
      warnings.push(
        `Linha ${idx + 2}: ignorada por falta de Bairro ou Nome do Logradouro.`
      );
      return;
    }

    const typeRaw = pickCell(map, ['tipo de local', 'tipo', 'locationtype']);
    const locationType = parseLocationTypeCell(typeRaw, name);

    const reference = sanitizeSingleLine(
      String(
        pickCell(map, ['referencia', 'ref', 'observacao', 'reference']) ?? ''
      ),
      200
    );

    const zoneDefaultFee = parseFeeCell(
      pickCell(map, ['taxa padrao do bairro r', 'taxa padrao do bairro', 'taxa padrao', 'taxa bairro', 'zonefee'])
    );

    const individualFeeRaw = parseFeeCell(
      pickCell(map, ['taxa individual r', 'taxa individual', 'taxa especifica', 'individualfee'])
    );

    const genericFeeRaw =
      individualFeeRaw === undefined
        ? parseFeeCell(pickCell(map, ['taxa efetiva r', 'taxa efetiva', 'taxa', 'valor']))
        : undefined;

    const explicitRule = parseUsesDefaultCell(
      pickCell(map, ['regra de taxa', 'usa taxa padrao', 'usar padrao', 'useszonedefaultfee'])
    );

    let usesZoneDefaultFee = true;
    let individualFee: number | null = null;

    if (explicitRule === false) {
      usesZoneDefaultFee = false;
      individualFee = individualFeeRaw ?? genericFeeRaw ?? 0;
    } else if (explicitRule === true) {
      usesZoneDefaultFee = true;
      individualFee = null;
    } else if (individualFeeRaw !== undefined) {
      usesZoneDefaultFee = false;
      individualFee = individualFeeRaw;
    } else if (
      genericFeeRaw !== undefined &&
      zoneDefaultFee !== undefined &&
      genericFeeRaw !== zoneDefaultFee
    ) {
      usesZoneDefaultFee = false;
      individualFee = genericFeeRaw;
    }

    const active = parseActiveCell(
      pickCell(map, ['situacao', 'status', 'ativo', 'active'])
    );

    rows.push({
      neighborhood,
      name,
      locationType,
      reference,
      zoneDefaultFee,
      individualFee,
      usesZoneDefaultFee,
      active,
    });
  });

  return { rows, warnings, fileName: file.name };
}

function buildExportRecords(
  zones: DeliveryZone[],
  locations: DeliveryLocation[]
) {
  const zonesMap = new Map(zones.map((z) => [z.id, z]));
  return locations.map((loc) => {
    const zone = zonesMap.get(loc.zoneId);
    const zoneDefault = Number(zone?.fee ?? 0);
    const effective = computeEffectiveFee(loc, zone);
    return {
      Bairro: sanitizeSpreadsheetCell(loc.neighborhood),
      Tipo: LOCATION_TYPE_LABELS[loc.locationType],
      'Logradouro / Local': sanitizeSpreadsheetCell(loc.name),
      Referência: sanitizeSpreadsheetCell(loc.reference || ''),
      'Regra de Taxa': loc.usesZoneDefaultFee ? 'Padrão do Bairro' : 'Individual',
      'Taxa Padrão do Bairro (R$)': zoneDefault.toFixed(2).replace('.', ','),
      'Taxa Individual (R$)':
        !loc.usesZoneDefaultFee && loc.individualFee !== null
          ? Number(loc.individualFee).toFixed(2).replace('.', ',')
          : '',
      'Taxa Efetiva (R$)': effective.toFixed(2).replace('.', ','),
      Situação: loc.active ? 'Ativo' : 'Inativo',
    };
  });
}

export function exportDeliveryToCSV(
  zones: DeliveryZone[],
  locations: DeliveryLocation[],
  fileName = 'bairros_logradouros_taxas.csv'
): void {
  const records = buildExportRecords(zones, locations);
  const headers = [
    'Bairro',
    'Tipo',
    'Logradouro / Local',
    'Referência',
    'Regra de Taxa',
    'Taxa Padrão do Bairro (R$)',
    'Taxa Individual (R$)',
    'Taxa Efetiva (R$)',
    'Situação',
  ] as const;

  const escapeCsv = (val: string) => {
    const str = sanitizeSpreadsheetCell(val ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(';'),
    ...records.map((rec) =>
      headers.map((h) => escapeCsv(String(rec[h] ?? ''))).join(';')
    ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportDeliveryToExcel(
  zones: DeliveryZone[],
  locations: DeliveryLocation[],
  fileName = 'bairros_logradouros_taxas.xlsx'
): Promise<void> {
  const XLSX = await import('xlsx');
  const locRows = buildExportRecords(zones, locations);
  const zoneRows = zones.map((z) => {
    const zLocs = locations.filter((l) => l.zoneId === z.id);
    const activeLocs = zLocs.filter((l) => l.active).length;
    const individualLocs = zLocs.filter((l) => !l.usesZoneDefaultFee).length;
    return {
      Bairro: z.neighborhood,
      'Qtd. Locais': zLocs.length,
      'Locais Ativos': activeLocs,
      'Com Taxa Individual': individualLocs,
      'Taxa Padrão (R$)': Number(z.fee).toFixed(2).replace('.', ','),
      'Prazo (min)': z.estimatedMinutes,
      Situação: z.active ? 'Ativo' : 'Inativo',
    };
  });

  const wb = XLSX.utils.book_new();
  const wsLocs = XLSX.utils.json_to_sheet(locRows);
  const wsZones = XLSX.utils.json_to_sheet(zoneRows);
  XLSX.utils.book_append_sheet(wb, wsLocs, 'Logradouros e Taxas');
  XLSX.utils.book_append_sheet(wb, wsZones, 'Resumo por Bairro');
  XLSX.writeFile(wb, fileName);
}

export async function exportConferenceReportToExcel(
  report: DeliveryConferenceReport,
  fileName = 'relatorio_conferencia_entregas.xlsx'
): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const totalsRows = [
    { Indicador: 'Bairros Cadastrados', Valor: report.totals.totalNeighborhoods },
    { Indicador: 'Total de Locais Cadastrados', Valor: report.totals.totalLocations },
    {
      Indicador: 'Quantidade Total de Registros Válidos (Únicos)',
      Valor: report.totals.totalValidUniqueLocations,
    },
    { Indicador: 'Locais Ativos', Valor: report.totals.totalActiveLocations },
    {
      Indicador: 'Locais com Valor Inicial R$ 0,00',
      Valor: report.totals.totalInitialZeroFeeLocations,
    },
    { Indicador: 'Duplicidades Encontradas / Consolidadas', Valor: report.totals.totalDuplicatesFound },
    {
      Indicador: 'Registros que Precisam de Confirmação',
      Valor: report.totals.totalNeedingConfirmation,
    },
    {
      Indicador: 'Registros Fora da Lista Oficial',
      Valor: report.totals.totalUnlistedRecords,
    },
  ];

  const zoneRows = report.registeredNeighborhoods.map((z) => ({
    Bairro: z.neighborhood,
    'Locais Cadastrados': z.locationsCount,
    Ativos: z.activeCount,
    Inativos: z.inactiveCount,
    'Precisam Confirmação': z.reviewPendingCount,
    'Taxa Padrão (R$)': z.defaultFee.toFixed(2).replace('.', ','),
    Situação: z.active ? 'Ativo' : 'Inativo',
    Origem: z.inOfficialList ? 'Lista Oficial' : 'Fora da Lista (Autorizado Admin)',
  }));

  const locationsRows = report.locationsByNeighborhood.flatMap((group) =>
    group.locations.map((loc) => ({
      Bairro: group.neighborhood,
      Tipo: LOCATION_TYPE_LABELS[loc.locationType],
      'Logradouro / Local': loc.name,
      Referência: loc.reference || '',
      'Taxa Efetiva (R$)': computeEffectiveFee(loc, { fee: group.defaultFee })
        .toFixed(2)
        .replace('.', ','),
      Situação: loc.active ? 'Ativo' : 'Inativo',
      'Precisa Confirmação': loc.reviewPending ? 'SIM' : 'Não',
      Observação: loc.reviewNote || '',
    }))
  );

  const dupRows = report.duplicatesFound.map((d) => ({
    Bairro: d.neighborhood,
    'Nomes Encontrados': d.names.join(' / '),
    Tipo:
      d.source === 'lista_inicial_consolidada'
        ? 'Consolidada na Lista Inicial'
        : 'Duplicidade no Cadastro',
    Motivo: d.reason,
  }));

  const reviewRows = report.recordsNeedingConfirmation.map((loc) => ({
    Bairro: loc.neighborhood,
    Tipo: LOCATION_TYPE_LABELS[loc.locationType],
    'Logradouro / Local': loc.name,
    Referência: loc.reference || '',
    Motivo: loc.reviewNote || 'Confirmar grafia ou equivalência.',
  }));

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(totalsRows),
    'Resumo Geral'
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(zoneRows),
    'Bairros Cadastrados'
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(locationsRows),
    'Locais por Bairro'
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      dupRows.length > 0 ? dupRows : [{ Mensagem: 'Nenhuma duplicidade encontrada' }]
    ),
    'Duplicidades'
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      reviewRows.length > 0
        ? reviewRows
        : [{ Mensagem: 'Nenhum registro pendente de confirmação' }]
    ),
    'Precisam Confirmação'
  );

  XLSX.writeFile(wb, fileName);
}

export function exportFeeAuditLogsToCSV(
  logs: DeliveryFeeAuditLog[],
  fileName = 'historico_alteracoes_taxas.csv'
): void {
  const headers = [
    'Data/Hora',
    'Responsável',
    'E-mail',
    'Tipo',
    'Ação',
    'Bairro',
    'Alvo',
    'Taxa Anterior (R$)',
    'Nova Taxa (R$)',
    'Qtd. Locais Afetados',
    'Observação',
  ] as const;

  const escapeCsv = (val: string) => {
    const str = String(val ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = logs.map((l) => [
    new Date(l.changedAtMs).toLocaleString('pt-BR'),
    l.changedByName,
    l.changedByEmail,
    l.targetType.toUpperCase(),
    l.action,
    l.neighborhood,
    l.targetName,
    l.previousFee !== null && l.previousFee !== undefined
      ? Number(l.previousFee).toFixed(2).replace('.', ',')
      : '—',
    Number(l.newFee).toFixed(2).replace('.', ','),
    String(l.affectedLocationsCount ?? 0),
    l.note || '',
  ]);

  const lines = [
    headers.join(';'),
    ...rows.map((r) => r.map((cell) => escapeCsv(cell)).join(';')),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportOrganizedDeliveryBackupTxt(
  zones: DeliveryZone[],
  locations: DeliveryLocation[],
  storeName = 'FAROFA SUBURBANA',
  fileName = 'backup_organizado_locais_bairros.txt'
): void {
  const sortedZones = [...zones].sort((a, b) =>
    a.neighborhood.localeCompare(b.neighborhood, 'pt-BR')
  );
  const formatMoney = (v: number) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`;
  const nowStr = new Date().toLocaleString('pt-BR');

  const lines: string[] = [
    '==============================================================',
    `${storeName.toUpperCase()} — BACKUP ORGANIZADO DE LOCAIS, BAIRROS E TAXAS`,
    `Gerado em: ${nowStr}`,
    'Filtros: Bairro=Todos | Situação=todos | Taxa=todos',
    `Resumo filtrado: ${sortedZones.length} bairro(s) | ${locations.length} endereço(s)/local(is)`,
    '==============================================================',
    '',
    `[1] BAIRROS ATENDIDOS (${sortedZones.length})`,
    '--------------------------------------------------------------',
  ];

  sortedZones.forEach((z, idx) => {
    const zLocs = locations.filter((l) => l.zoneId === z.id);
    lines.push(
      `${idx + 1}. ${z.neighborhood} [${z.active ? 'Ativo' : 'Inativo'}] | Taxa Padrão: ${formatMoney(
        z.fee
      )} | ${zLocs.length} local(is)`
    );
  });

  lines.push(
    '',
    `[2] ENDEREÇOS E LOCAIS POR BAIRRO (${locations.length})`,
    '--------------------------------------------------------------'
  );

  for (const z of sortedZones) {
    const zLocs = locations
      .filter((l) => l.zoneId === z.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    lines.push(
      '',
      `>> ${z.neighborhood.toUpperCase()} (Taxa Padrão: ${formatMoney(z.fee)}) — ${zLocs.length} local(is)`
    );
    for (const loc of zLocs) {
      const effFee = computeEffectiveFee(loc, z);
      const feeRule = loc.usesZoneDefaultFee ? 'Padrão' : 'Individual';
      const refPart = loc.reference ? ` | Ref.: ${loc.reference}` : '';
      lines.push(
        `   - ${loc.name} (${LOCATION_TYPE_LABELS[loc.locationType]}) [${
          loc.active ? 'Ativo' : 'Inativo'
        }] | Taxa: ${formatMoney(effFee)} (${feeRule})${refPart}`
      );
    }
  }

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/plain;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

