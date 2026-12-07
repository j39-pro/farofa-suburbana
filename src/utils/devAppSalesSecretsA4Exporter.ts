import {
  DEV_CLOSING_CHECKLIST,
  DEV_COMMERCIAL_ARMOR,
  DEV_CORE_SECRETS,
  DEV_FOLLOWUP_CADENCE,
  DEV_MRR_PROJECTION,
  DEV_OBJECTIONS_BLACK_BOX,
  DEV_ONBOARDING_7_DAYS,
  DEV_OWNER_ARCHETYPES,
  DEV_PRICING_ARCHITECTURE,
  DEV_PROSPECTING_CHANNELS,
  DEV_RED_FLAGS,
  DEV_SECRETS_META,
  DEV_SEVEN_MIN_DEMO,
  DEV_UPSELL_MENU,
  DEV_VIRAL_FOOTER_LOOP,
  DevSecretsPrintScope,
  buildDevAppSalesSecretsMarkdown,
} from '../data/devAppSalesSecretsA4';
import { DEVELOPER_BRAND_FULL } from '../data/developer';
import { downloadScandinavianWordDoc } from './scandinavianDocExporter';

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildDevAppSalesSecretsA4PrintHtml(
  scope: DevSecretsPrintScope = 'all'
): string {
  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const showStrategy = scope === 'all' || scope === 'strategy';
  const showField = scope === 'all' || scope === 'field';
  const totalPages = scope === 'all' ? 6 : 3;
  let pageCursor = 0;

  const nextPage = () => {
    pageCursor += 1;
    return `${pageCursor} / ${totalPages}`;
  };

  const sheetFooter = (sectionLabel: string, pageText: string) => `
    <footer class="sheet-footer">
      <span>${escapeHtml(DEVELOPER_BRAND_FULL)} · Confidencial DEV · ${escapeHtml(sectionLabel)}</span>
      <span>${escapeHtml(generatedDate)} · Página ${pageText}</span>
    </footer>
  `;

  const strategySheets = showStrategy
    ? `
      <section class="a4-sheet">
        <header class="sheet-header">
          <div>
            <div class="eyebrow">${escapeHtml(DEV_SECRETS_META.eyebrow)}</div>
            <h1>${escapeHtml(DEV_SECRETS_META.title)}</h1>
            <p class="subtitle">${escapeHtml(DEV_SECRETS_META.subtitle)}</p>
          </div>
          <div class="meta-box">
            <strong>${escapeHtml(DEVELOPER_BRAND_FULL)}</strong><br/>
            ${escapeHtml(DEV_SECRETS_META.documentCode)}
          </div>
        </header>

        <blockquote class="epigraph">${escapeHtml(DEV_SECRETS_META.epigraph)}</blockquote>

        <h2>01. Os 7 Segredos Ocultos da Venda de Apps</h2>
        <div class="secrets-list">
          ${DEV_CORE_SECRETS.map(
            (item) => `
            <div class="secret-row">
              <div class="secret-num">${escapeHtml(item.number)}</div>
              <div class="secret-body">
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.principle)}</p>
                <p class="action-line"><strong>Na rua:</strong> ${escapeHtml(item.streetAction)}</p>
              </div>
            </div>
          `
          ).join('')}
        </div>

        ${sheetFooter('Parte I · Segredos Fundamentais', nextPage())}
      </section>

      <section class="a4-sheet">
        <header class="sheet-header compact">
          <div class="eyebrow">Parte I · Psicologia do Comprador &amp; Demo ao Vivo</div>
          <div class="meta-box">${escapeHtml(DEV_SECRETS_META.documentCode)}</div>
        </header>

        <h2>02. Os 4 Arquétipos de Donos de Loja</h2>
        <div class="grid-2">
          ${DEV_OWNER_ARCHETYPES.map(
            (arq) => `
            <div class="card">
              <div class="card-top">
                <span class="code">${escapeHtml(arq.code)}</span>
              </div>
              <h3>${escapeHtml(arq.profile)}</h3>
              <p><strong>Medo oculto:</strong> ${escapeHtml(arq.hiddenFear)}</p>
              <p class="quote-line">${escapeHtml(arq.triggerPhrase)}</p>
              <p class="action-line"><strong>Ângulo vencedor:</strong> ${escapeHtml(arq.winningAngle)}</p>
            </div>
          `
          ).join('')}
        </div>

        <h2>03. Roteiro de Demonstração ao Vivo em 7 Minutos (No Celular do Dono)</h2>
        <div class="stack">
          ${DEV_SEVEN_MIN_DEMO.map(
            (step) => `
            <div class="demo-row">
              <div class="demo-head">
                <span class="time-tag">${escapeHtml(step.windowLabel)}</span>
                <strong>${escapeHtml(step.stage)}</strong>
              </div>
              <p>${escapeHtml(step.whatYouDo)}</p>
              <p class="script-inline">${escapeHtml(step.exactLine)}</p>
            </div>
          `
          ).join('')}
        </div>

        ${sheetFooter('Parte I · Arquétipos & Demo de 7 Minutos', nextPage())}
      </section>

      <section class="a4-sheet">
        <header class="sheet-header compact">
          <div class="eyebrow">Parte I · Arquitetura de Preço, Recorrência &amp; Sinais Vermelhos</div>
          <div class="meta-box">${escapeHtml(DEV_SECRETS_META.documentCode)}</div>
        </header>

        <h2>04. Ancoragem de Preço em 3 Níveis</h2>
        <table>
          <thead>
            <tr>
              <th>Plano</th>
              <th>Implantação</th>
              <th>Mensalidade</th>
              <th>Escopo &amp; Papel de Ancoragem</th>
            </tr>
          </thead>
          <tbody>
            ${DEV_PRICING_ARCHITECTURE.map(
              (tier) => `
              <tr>
                <td><strong>${escapeHtml(tier.tier)}</strong><br/><span class="muted">${escapeHtml(tier.role)}</span></td>
                <td>${escapeHtml(tier.setupRange)}</td>
                <td class="accent-cell">${escapeHtml(tier.monthlyRange)}</td>
                <td>${escapeHtml(tier.includes)}<br/><span class="muted"><em>${escapeHtml(tier.anchorPurpose)}</em></span></td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>

        <h2>Efeito Composto da Recorrência (MRR)</h2>
        <table>
          <thead>
            <tr>
              <th>Carteira</th>
              <th>Ticket Médio</th>
              <th>Receita Mensal (MRR)</th>
              <th>Anual Recorrente</th>
              <th>Impacto</th>
            </tr>
          </thead>
          <tbody>
            ${DEV_MRR_PROJECTION.map(
              (row) => `
              <tr>
                <td><strong>${escapeHtml(row.clients)}</strong></td>
                <td>${escapeHtml(row.avgMonthly)}</td>
                <td class="accent-cell">${escapeHtml(row.mrrGross)}</td>
                <td>${escapeHtml(row.annualRecurring)}</td>
                <td>${escapeHtml(row.note)}</td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>

        <div class="grid-2 compact-gap">
          <div class="card">
            <h3>Catálogo de Upsells (Margem Extra)</h3>
            <ul class="tight-list">
              ${DEV_UPSELL_MENU.map(
                (u) => `<li><strong>${escapeHtml(u.offer)}</strong> (${escapeHtml(u.priceAnchor)}) — ${escapeHtml(u.whenToPitch)}</li>`
              ).join('')}
            </ul>
          </div>
          <div class="card alert-card">
            <h3>Sinais Vermelhos · Quando Dizer NÃO</h3>
            <ul class="tight-list">
              ${DEV_RED_FLAGS.map((flag) => `<li>${escapeHtml(flag)}</li>`).join('')}
            </ul>
          </div>
        </div>

        ${sheetFooter('Parte I · Preço, MRR & Upsells', nextPage())}
      </section>
    `
    : '';

  const fieldSheets = showField
    ? `
      <section class="a4-sheet">
        <header class="sheet-header compact">
          <div class="eyebrow">Parte II · Caixa-Preta das Objeções de Rua</div>
          <div class="meta-box">${escapeHtml(DEV_SECRETS_META.documentCode)}</div>
        </header>

        <h2>05. As 8 Objeções Mais Difíceis &amp; Respostas Calmas Palavra por Palavra</h2>
        <div class="grid-2">
          ${DEV_OBJECTIONS_BLACK_BOX.map(
            (obj, idx) => `
            <div class="card">
              <div class="card-top">
                <span class="code">OBJ-0${idx + 1}</span>
              </div>
              <h3>${escapeHtml(obj.objection)}</h3>
              <p class="muted"><strong>Medo real:</strong> ${escapeHtml(obj.hiddenFear)}</p>
              <p class="script-inline">${escapeHtml(obj.calmResponse)}</p>
            </div>
          `
          ).join('')}
        </div>

        ${sheetFooter('Parte II · Caixa-Preta de Objeções', nextPage())}
      </section>

      <section class="a4-sheet">
        <header class="sheet-header compact">
          <div class="eyebrow">Parte II · Prospecção Local, Follow-up &amp; Motor Viral</div>
          <div class="meta-box">${escapeHtml(DEV_SECRETS_META.documentCode)}</div>
        </header>

        <h2>06. Máquina de Prospecção Local (3 Canais com Script)</h2>
        <div class="stack">
          ${DEV_PROSPECTING_CHANNELS.map(
            (ch) => `
            <div class="card">
              <div class="card-top">
                <strong>${escapeHtml(ch.channel)}</strong>
                <span class="muted">${escapeHtml(ch.bestWindow)}</span>
              </div>
              <p>${escapeHtml(ch.strategy)}</p>
              <p class="script-inline">${escapeHtml(ch.readyScript)}</p>
            </div>
          `
          ).join('')}
        </div>

        <h2>Cadência de Follow-up em 4 Toques</h2>
        <div class="grid-2">
          ${DEV_FOLLOWUP_CADENCE.map(
            (step) => `
            <div class="card">
              <div class="card-top">
                <span class="code">${escapeHtml(step.dayLabel)}</span>
              </div>
              <p class="muted">${escapeHtml(step.objective)}</p>
              <p class="script-inline">${escapeHtml(step.script)}</p>
            </div>
          `
          ).join('')}
        </div>

        <div class="note-box">
          <strong>Motor Viral do Rodapé &amp; Cliente-Vitrine:</strong>
          <ul class="tight-list">
            ${DEV_VIRAL_FOOTER_LOOP.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>

        ${sheetFooter('Parte II · Prospecção & Follow-up', nextPage())}
      </section>

      <section class="a4-sheet">
        <header class="sheet-header compact">
          <div class="eyebrow">Parte II · Blindagem Comercial, Onboarding &amp; Checklists</div>
          <div class="meta-box">${escapeHtml(DEV_SECRETS_META.documentCode)}</div>
        </header>

        <h2>07. Blindagem Comercial &amp; Cláusulas Anti-Calote</h2>
        <div class="grid-2">
          ${DEV_COMMERCIAL_ARMOR.map(
            (rule) => `
            <div class="card">
              <div class="card-top">
                <span class="code">${escapeHtml(rule.code)}</span>
              </div>
              <h3>${escapeHtml(rule.clause)}</h3>
              <p>${escapeHtml(rule.exactRule)}</p>
              <p class="muted"><strong>Proteção:</strong> ${escapeHtml(rule.whyItSavesYou)}</p>
            </div>
          `
          ).join('')}
        </div>

        <h2>Ritual de Onboarding VIP em 7 Dias</h2>
        <table>
          <thead>
            <tr>
              <th>Etapa</th>
              <th>Marco</th>
              <th>Entregável Prático</th>
            </tr>
          </thead>
          <tbody>
            ${DEV_ONBOARDING_7_DAYS.map(
              (d) => `
              <tr>
                <td><strong>${escapeHtml(d.day)}</strong></td>
                <td>${escapeHtml(d.milestone)}</td>
                <td>${escapeHtml(d.deliverable)}</td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>

        <div class="grid-2 compact-gap">
          <div class="card">
            <h3>Checklist Pré-Reunião</h3>
            <ul class="check-list">
              ${DEV_CLOSING_CHECKLIST.preMeeting.map((c) => `<li>☐ ${escapeHtml(c)}</li>`).join('')}
            </ul>
          </div>
          <div class="card">
            <h3>Checklist Pós-Fechamento</h3>
            <ul class="check-list">
              ${DEV_CLOSING_CHECKLIST.postClosing.map((c) => `<li>☐ ${escapeHtml(c)}</li>`).join('')}
            </ul>
          </div>
        </div>

        ${sheetFooter('Parte II · Blindagem & Execução', nextPage())}
      </section>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(DEV_SECRETS_META.title)} — ${escapeHtml(DEVELOPER_BRAND_FULL)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: #F4F1EA;
      color: #1C1917;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .a4-sheet {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto 10mm;
      background: #FCFBF8;
      padding: 14mm 15mm 18mm;
      position: relative;
      page-break-after: always;
      break-after: page;
    }
    .a4-sheet:last-child { page-break-after: auto; break-after: auto; }
    @media print {
      body { background: #FCFBF8; }
      .a4-sheet { width: auto; min-height: 271mm; margin: 0; padding: 2mm 1mm 12mm; }
    }
    .sheet-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      border-bottom: 1px solid #DDD6C7;
      padding-bottom: 9px;
      margin-bottom: 12px;
    }
    .sheet-header.compact { padding-bottom: 6px; margin-bottom: 10px; align-items: center; }
    .eyebrow {
      font-size: 8.5px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #57534E;
      font-weight: 700;
      margin-bottom: 4px;
    }
    h1 {
      margin: 0 0 4px;
      font-size: 21px;
      line-height: 1.15;
      letter-spacing: -0.02em;
      color: #1C1917;
    }
    .subtitle {
      margin: 0;
      font-size: 10.5px;
      line-height: 1.48;
      color: #57534E;
      max-width: 500px;
    }
    .meta-box {
      font-size: 9px;
      line-height: 1.45;
      color: #57534E;
      text-align: right;
      white-space: nowrap;
    }
    .epigraph {
      margin: 0 0 12px;
      padding: 9px 12px;
      border-left: 2.5px solid #3E482A;
      background: #F4F1EA;
      font-size: 10.5px;
      line-height: 1.5;
      color: #292524;
      font-style: italic;
    }
    h2 {
      margin: 12px 0 7px;
      font-size: 12.5px;
      letter-spacing: -0.01em;
      color: #1C1917;
      border-bottom: 1px solid #EAE4D8;
      padding-bottom: 3px;
    }
    h3 {
      margin: 0 0 3px;
      font-size: 10.5px;
      color: #1C1917;
      line-height: 1.3;
    }
    p { margin: 0 0 4px; font-size: 9.5px; line-height: 1.46; color: #3F3B36; }
    .muted { color: #6B655E; font-size: 8.8px; }
    .action-line { color: #2D371F; }
    .quote-line { font-style: italic; color: #57534E; }
    .script-inline {
      margin-top: 4px;
      padding: 5px 7px;
      background: #F5F2EB;
      border-left: 2px solid #9A7B4F;
      font-size: 8.9px;
      line-height: 1.44;
      color: #292524;
    }
    .secrets-list { display: flex; flex-direction: column; gap: 7px; }
    .secret-row {
      display: grid;
      grid-template-columns: 26px 1fr;
      gap: 9px;
      padding: 7px 9px;
      background: #FFFFFF;
      border: 1px solid #E6E0D3;
      border-radius: 6px;
    }
    .secret-num {
      font-size: 11px;
      font-weight: 700;
      color: #3E482A;
      padding-top: 1px;
    }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .compact-gap { margin-top: 9px; }
    .stack { display: flex; flex-direction: column; gap: 7px; }
    .card {
      background: #FFFFFF;
      border: 1px solid #E6E0D3;
      border-radius: 6px;
      padding: 8px 9px;
    }
    .alert-card { background: #FAF6F2; border-color: #DFC8B8; }
    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      margin-bottom: 3px;
    }
    .code {
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #3E482A;
      text-transform: uppercase;
    }
    .demo-row {
      background: #FFFFFF;
      border: 1px solid #E6E0D3;
      border-radius: 6px;
      padding: 7px 9px;
    }
    .demo-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 3px;
      font-size: 10px;
    }
    .time-tag {
      font-size: 8.5px;
      font-weight: 700;
      color: #3E482A;
      background: #EEF2E9;
      padding: 2px 6px;
      border-radius: 4px;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 9px; }
    th, td {
      text-align: left;
      padding: 5.5px 6.5px;
      border-bottom: 1px solid #E6E0D3;
      vertical-align: top;
      line-height: 1.38;
    }
    th {
      background: #F4F1EA;
      color: #44403C;
      font-size: 8.3px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .accent-cell { font-weight: 700; color: #3E482A; white-space: nowrap; }
    .tight-list, .check-list {
      margin: 4px 0 0;
      padding-left: 14px;
      font-size: 8.9px;
      line-height: 1.45;
      color: #3F3B36;
    }
    .check-list { list-style: none; padding-left: 0; }
    .tight-list li, .check-list li { margin-bottom: 3px; }
    .note-box {
      margin-top: 9px;
      padding: 8px 10px;
      background: #F4F1EA;
      border: 1px solid #DDD6C7;
      border-radius: 6px;
      font-size: 9px;
    }
    .sheet-footer {
      position: absolute;
      left: 15mm;
      right: 15mm;
      bottom: 8mm;
      display: flex;
      justify-content: space-between;
      font-size: 8px;
      color: #78716C;
      border-top: 1px solid #EAE4D8;
      padding-top: 5px;
    }
    @media print {
      .sheet-footer { left: 1mm; right: 1mm; bottom: 0; }
    }
  </style>
</head>
<body>
  ${strategySheets}
  ${fieldSheets}
</body>
</html>`;
}

export function printDevAppSalesSecretsA4Pdf(scope: DevSecretsPrintScope = 'all'): void {
  const html = buildDevAppSalesSecretsA4PrintHtml(scope);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }
  };

  window.setTimeout(triggerPrint, 320);
}

export function downloadDevAppSalesSecretsWordDoc(scope: DevSecretsPrintScope = 'all'): void {
  const scopeLabel =
    scope === 'strategy'
      ? 'Parte I — Psicologia, Demo & Preço'
      : scope === 'field'
        ? 'Parte II — Objeções, Prospecção & Blindagem'
        : 'Manual Completo (Partes I e II)';

  downloadScandinavianWordDoc({
    fileName: `J9tek_Segredos_Venda_App_${scope}.doc`,
    title: DEV_SECRETS_META.title,
    subtitle: `${scopeLabel} · ${DEV_SECRETS_META.subtitle}`,
    authorLine: DEV_SECRETS_META.authorLine,
    versionLabel: DEV_SECRETS_META.documentCode,
    markdown: buildDevAppSalesSecretsMarkdown(scope),
    fontSize: 'large',
  });
}
