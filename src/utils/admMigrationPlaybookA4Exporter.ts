import { StoreSettings } from '../types/order';
import {
  ADM_BUSINESS_ADVANTAGES,
  ADM_DAILY_CONVERSION_HABITS,
  ADM_EXECUTION_CHECKLIST,
  ADM_MANUAL_VS_APP,
  ADM_MIGRATION_ROADMAP,
  ADM_PLAYBOOK_META,
  ADM_PROFIT_PROJECTIONS,
  AdmMigrationPrintScope,
  buildAdmConversionScripts,
  buildAdmMigrationPlaybookMarkdown,
} from '../data/admMigrationPlaybookA4';
import { downloadScandinavianWordDoc } from './scandinavianDocExporter';

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildAdmMigrationPlaybookA4PrintHtml(
  scope: AdmMigrationPrintScope = 'all',
  storeSettings?: StoreSettings
): string {
  const storeName = storeSettings?.storeName || 'Farofa Suburbana';
  const scripts = buildAdmConversionScripts(storeSettings);
  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const showBusiness = scope === 'all' || scope === 'business';
  const showMarketing = scope === 'all' || scope === 'marketing';
  const totalPages = scope === 'all' ? 4 : 2;
  let pageCursor = 0;

  const nextPage = () => {
    pageCursor += 1;
    return `${pageCursor} / ${totalPages}`;
  };

  const sheetFooter = (sectionLabel: string, pageText: string) => `
    <footer class="sheet-footer">
      <span>${escapeHtml(storeName)} · ${escapeHtml(sectionLabel)}</span>
      <span>${escapeHtml(generatedDate)} · Página ${pageText}</span>
    </footer>
  `;

  const businessSheets = showBusiness
    ? `
      <section class="a4-sheet">
        <header class="sheet-header">
          <div>
            <div class="eyebrow">${escapeHtml(ADM_PLAYBOOK_META.eyebrow)}</div>
            <h1>${escapeHtml(ADM_PLAYBOOK_META.title)}</h1>
            <p class="subtitle">${escapeHtml(ADM_PLAYBOOK_META.subtitle)}</p>
          </div>
          <div class="meta-box">
            <strong>${escapeHtml(storeName)}</strong><br/>
            ${escapeHtml(ADM_PLAYBOOK_META.documentCode)}
          </div>
        </header>

        <blockquote class="epigraph">${escapeHtml(ADM_PLAYBOOK_META.epigraph)}</blockquote>

        <h2>01. Por que o App Próprio Transforma o Lucro e a Rotina da Loja</h2>
        <div class="grid-2">
          ${ADM_BUSINESS_ADVANTAGES.map(
            (card) => `
            <div class="card">
              <div class="card-top">
                <span class="code">${escapeHtml(card.code)}</span>
                <span class="metric">${escapeHtml(card.metric)}</span>
              </div>
              <h3>${escapeHtml(card.title)}</h3>
              <p>${escapeHtml(card.description)}</p>
            </div>
          `
          ).join('')}
        </div>

        ${sheetFooter('Vantagens do Negócio', nextPage())}
      </section>

      <section class="a4-sheet">
        <header class="sheet-header compact">
          <div class="eyebrow">Comparativo Operacional &amp; Impacto no Caixa</div>
          <div class="meta-box">${escapeHtml(storeName)}</div>
        </header>

        <h2>02. Pedido Manual (Chat/Papel) × App Próprio na Prática</h2>
        <table>
          <thead>
            <tr>
              <th>Dimensão</th>
              <th>Pedido Manual</th>
              <th>Com o App Próprio</th>
              <th>Ganho para a Loja</th>
            </tr>
          </thead>
          <tbody>
            ${ADM_MANUAL_VS_APP.map(
              (row) => `
              <tr>
                <td><strong>${escapeHtml(row.topic)}</strong></td>
                <td>${escapeHtml(row.manual)}</td>
                <td>${escapeHtml(row.withApp)}</td>
                <td class="accent-cell">${escapeHtml(row.businessGain)}</td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>

        <h2>03. Quanto Dinheiro Fica no Caixa ao Migrar Clientes</h2>
        <p class="lead">
          Simulação conservadora comparando vendas no canal próprio (0% de comissão) frente a plataformas com comissão média entre 15% e 23% (base de 26 dias úteis/mês):
        </p>
        <table>
          <thead>
            <tr>
              <th>Volume Migrado</th>
              <th>Pedidos / Mês</th>
              <th>Ticket Médio</th>
              <th>Economia Mensal</th>
              <th>Retido em 12 Meses</th>
            </tr>
          </thead>
          <tbody>
            ${ADM_PROFIT_PROJECTIONS.map(
              (p) => `
              <tr>
                <td><strong>${escapeHtml(p.migratedPerDay)}</strong></td>
                <td>${escapeHtml(p.monthlyOrders)}</td>
                <td>${escapeHtml(p.avgTicket)}</td>
                <td class="accent-cell"><strong>${escapeHtml(p.savedVsMarketplace)}</strong></td>
                <td><strong>${escapeHtml(p.annualRetained)}</strong></td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>

        ${sheetFooter('Comparativo & Retorno no Caixa', nextPage())}
      </section>
    `
    : '';

  const marketingSheets = showMarketing
    ? `
      <section class="a4-sheet">
        <header class="sheet-header compact">
          <div class="eyebrow">Plano de Marketing &amp; Conversão para o App</div>
          <div class="meta-box">${escapeHtml(storeName)}</div>
        </header>

        <h2>04. Plano de Migração de Clientes em 30 Dias</h2>
        <div class="grid-2">
          ${ADM_MIGRATION_ROADMAP.map(
            (week) => `
            <div class="card">
              <div class="card-top">
                <span class="code">${escapeHtml(week.week)}</span>
              </div>
              <h3>${escapeHtml(week.focus)}</h3>
              <p class="goal"><strong>Meta:</strong> ${escapeHtml(week.goal)}</p>
              <ul>
                ${week.actions.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}
              </ul>
            </div>
          `
          ).join('')}
        </div>

        <h2>05. Rotina Diária de 5 Minutos para Vender Mais pelo App</h2>
        <table>
          <thead>
            <tr>
              <th>Horário</th>
              <th>Ação Simples da Loja</th>
              <th>Por que Converte</th>
            </tr>
          </thead>
          <tbody>
            ${ADM_DAILY_CONVERSION_HABITS.map(
              (h) => `
              <tr>
                <td><strong>${escapeHtml(h.time)}</strong></td>
                <td>${escapeHtml(h.action)}</td>
                <td>${escapeHtml(h.whyItConverts)}</td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>

        ${sheetFooter('Plano 30 Dias & Rotina', nextPage())}
      </section>

      <section class="a4-sheet">
        <header class="sheet-header compact">
          <div class="eyebrow">Textos Prontos &amp; Checklist de Conversão</div>
          <div class="meta-box">${escapeHtml(storeName)}</div>
        </header>

        <h2>06. Roteiros Prontos de Marketing (WhatsApp, Bio, Status e Sacola)</h2>
        <div class="scripts-grid">
          ${scripts
            .map(
              (s) => `
            <div class="script-box">
              <div class="script-meta">${escapeHtml(s.channel)}</div>
              <h3>${escapeHtml(s.title)}</h3>
              <p class="script-note">${escapeHtml(s.whenToUse)}</p>
              <pre>${escapeHtml(s.text)}</pre>
            </div>
          `
            )
            .join('')}
        </div>

        <h2>07. Checklist Semanal da Gestão</h2>
        <ul class="checklist">
          ${ADM_EXECUTION_CHECKLIST.map((c) => `<li>☐ ${escapeHtml(c)}</li>`).join('')}
        </ul>

        ${sheetFooter('Roteiros & Checklist ADM', nextPage())}
      </section>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(ADM_PLAYBOOK_META.title)} — ${escapeHtml(storeName)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif;
      color: #1C1917;
      background: #FFFFFF;
      line-height: 1.5;
      font-size: 11px;
    }
    .a4-sheet {
      page-break-after: always;
      min-height: 266mm;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .a4-sheet:last-child { page-break-after: auto; }
    .sheet-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 1.5px solid #2D1C15;
      padding-bottom: 10px;
    }
    .sheet-header.compact {
      align-items: center;
      border-bottom: 1px solid #DDD6C7;
      padding-bottom: 6px;
    }
    .eyebrow {
      font-size: 9.5px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #3E482A;
      font-weight: 700;
    }
    h1 {
      font-size: 19px;
      margin: 4px 0 6px;
      line-height: 1.2;
      color: #1C1917;
    }
    h2 {
      font-size: 13px;
      margin: 6px 0 4px;
      color: #2D1C15;
      border-left: 3px solid #3E482A;
      padding-left: 8px;
    }
    h3 {
      font-size: 11px;
      margin: 0 0 3px;
      color: #1C1917;
    }
    .subtitle, .lead {
      margin: 0;
      color: #57534E;
      font-size: 10.5px;
    }
    .meta-box {
      text-align: right;
      font-size: 9.5px;
      color: #57534E;
      white-space: nowrap;
    }
    .epigraph {
      margin: 0;
      padding: 8px 12px;
      background: #FAF8F4;
      border-left: 2.5px solid #3E482A;
      font-style: italic;
      color: #44403C;
      font-size: 10.5px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px;
    }
    .card {
      border: 1px solid #E5DFD3;
      border-radius: 6px;
      padding: 9px 10px;
      background: #FDFCF9;
    }
    .card p { margin: 0; font-size: 10px; color: #44403C; }
    .card .goal { margin-bottom: 5px; color: #3E482A; }
    .card ul { margin: 0; padding-left: 14px; font-size: 9.8px; color: #292524; }
    .card li { margin-bottom: 3px; }
    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .code {
      font-size: 9px;
      font-weight: 700;
      color: #3E482A;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .metric {
      font-size: 9.5px;
      font-weight: 700;
      color: #2D1C15;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.8px;
    }
    th, td {
      border: 1px solid #E5DFD3;
      padding: 6px 7px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #FAF8F4;
      font-weight: 700;
      color: #2D1C15;
    }
    .accent-cell { color: #3E482A; }
    .scripts-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .script-box {
      border: 1px solid #E5DFD3;
      border-radius: 6px;
      padding: 7px 9px;
      background: #FFFFFF;
    }
    .script-meta {
      font-size: 8.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: #3E482A;
      margin-bottom: 2px;
    }
    .script-note {
      margin: 0 0 5px;
      font-size: 9px;
      color: #6B6258;
    }
    pre {
      margin: 0;
      white-space: pre-wrap;
      font-family: inherit;
      font-size: 9px;
      background: #FAF8F4;
      padding: 6px;
      border-radius: 4px;
      color: #1C1917;
      line-height: 1.42;
    }
    .checklist {
      margin: 0;
      padding: 0;
      list-style: none;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 12px;
      font-size: 9.5px;
    }
    .sheet-footer {
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid #E5DFD3;
      display: flex;
      justify-content: space-between;
      font-size: 9px;
      color: #78716C;
    }
  </style>
</head>
<body>
  ${businessSheets}
  ${marketingSheets}
</body>
</html>`;
}

export function printAdmMigrationPlaybookA4Pdf(
  scope: AdmMigrationPrintScope = 'all',
  storeSettings?: StoreSettings
): void {
  if (typeof document === 'undefined') return;

  const html = buildAdmMigrationPlaybookA4PrintHtml(scope, storeSettings);
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';

  document.body.appendChild(iframe);

  const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!frameDoc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }

  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 600);
  };

  iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      cleanup();
    }
  }, 450);

  window.setTimeout(cleanup, 60_000);
}

export function downloadAdmMigrationPlaybookWordDoc(
  scope: AdmMigrationPrintScope = 'all',
  storeSettings?: StoreSettings
): void {
  const storeName = storeSettings?.storeName || 'Farofa Suburbana';
  const fileName =
    scope === 'business'
      ? 'GUIA_ADM_VANTAGENS_NEGOCIO_A4'
      : scope === 'marketing'
        ? 'GUIA_ADM_MARKETING_MIGRACAO_APP_A4'
        : 'GUIA_COMPLETO_ADM_VENDAS_E_MIGRACAO_APP_A4';

  downloadScandinavianWordDoc({
    fileName,
    title: ADM_PLAYBOOK_META.title,
    subtitle: ADM_PLAYBOOK_META.subtitle,
    authorLine: `${storeName} · Gestão & Marketing do Canal Próprio`,
    versionLabel: ADM_PLAYBOOK_META.documentCode,
    markdown: buildAdmMigrationPlaybookMarkdown(scope, storeSettings),
    fontSize: 'large',
  });
}
