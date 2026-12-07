import { buildJ9TekSvgMarkup } from '../components/J9TekBrandLogo';
import {
  OWNER_PROPOSAL_META,
  PROPOSAL_AWARENESS_PILLARS,
  PROPOSAL_CLOSING_INVITE,
  PROPOSAL_COLLECTIVE_INTRO,
  PROPOSAL_COLLECTIVE_PILLARS,
  PROPOSAL_COMPARISON_ROWS,
  PROPOSAL_COVENANT_BLESSING,
  PROPOSAL_CREATOR_STORY,
  PROPOSAL_ECOSYSTEM_ITEMS,
  PROPOSAL_IP_NOTE,
  PROPOSAL_LIGHT_MERIT_NOTE,
  PROPOSAL_RECOGNITION_OPTIONS,
  PROPOSAL_SEASONAL_ENGINEERING_ROWS,
  PROPOSAL_SEASONAL_ENGINEERING_SUMMARY,
  PROPOSAL_VALUATION_ROWS,
  buildOwnerProposalMarkdown,
} from '../data/ownerProposalA4';
import { downloadScandinavianWordDoc } from './scandinavianDocExporter';

export type ProposalPrintScope = 'all' | 'awareness' | 'values';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getAbsoluteAssetUrl(path: string): string {
  if (typeof window === 'undefined') return path;
  try {
    return new URL(path, window.location.origin).href;
  } catch {
    return path;
  }
}

export function buildOwnerProposalA4PrintHtml(
  scope: ProposalPrintScope = 'all'
): string {
  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const sealUrl = getAbsoluteAssetUrl(OWNER_PROPOSAL_META.sealLogoPath);
  const j9Svg = buildJ9TekSvgMarkup('flat-light', 'wordmark', {
    withBackground: false,
    uidPrefix: 'a4-j9-print',
  });

  const includeAwareness = scope === 'all' || scope === 'awareness';
  const includeValues = scope === 'all' || scope === 'values';

  const totalAwarenessPages = 3;
  const totalPages =
    scope === 'all' ? 5 : scope === 'awareness' ? totalAwarenessPages : 2;

  const collectiveHtml = PROPOSAL_COLLECTIVE_PILLARS.map(
    (p) => `
      <div class="pillar-card">
        <div class="pillar-role">${escapeHtml(p.role)}</div>
        <div class="pillar-title"><span class="sym">${escapeHtml(p.symbol)}</span> ${escapeHtml(p.title)}</div>
        <p class="pillar-detail">${escapeHtml(p.detail)}</p>
      </div>`
  ).join('');

  const ecosystemHtml = PROPOSAL_ECOSYSTEM_ITEMS.map(
    (item) => `
      <div class="eco-card">
        <div class="eco-title"><span class="sym">${escapeHtml(item.symbol)}</span> ${escapeHtml(item.title)}</div>
        <p class="eco-summary">${escapeHtml(item.summary)}</p>
      </div>`
  ).join('');

  const comparisonHtml = PROPOSAL_COMPARISON_ROWS.map(
    (row) => `
      <tr>
        <td class="col-area">${escapeHtml(row.area)}</td>
        <td class="col-before">${escapeHtml(row.before)}</td>
        <td class="col-after">${escapeHtml(row.after)}</td>
      </tr>`
  ).join('');

  const awarenessHtml = PROPOSAL_AWARENESS_PILLARS.map(
    (pillar) => `
      <div class="impact-card">
        <div class="impact-head">
          <span class="impact-sym">${escapeHtml(pillar.symbol)}</span>
          <span class="impact-label">${escapeHtml(pillar.label)}</span>
        </div>
        <div class="impact-metric">${escapeHtml(pillar.metric)}</div>
        <p class="impact-detail">${escapeHtml(pillar.detail)}</p>
      </div>`
  ).join('');

  const valuationHtml = PROPOSAL_VALUATION_ROWS.map(
    (row) => `
      <tr>
        <td class="val-item">${escapeHtml(row.item)}</td>
        <td class="val-range">${escapeHtml(row.marketRange)}</td>
        <td class="val-note">${escapeHtml(row.note)}</td>
      </tr>`
  ).join('');

  const seasonalHtml = PROPOSAL_SEASONAL_ENGINEERING_ROWS.map(
    (row) => `
      <tr>
        <td class="val-item">${escapeHtml(row.period)}<br/><span style="font-weight:400;color:#6B574B;font-size:7pt;">${escapeHtml(row.drivers)}</span></td>
        <td class="val-range">${escapeHtml(row.estimatedProfitPct)}</td>
        <td class="val-note" style="white-space:nowrap;">${escapeHtml(row.horizon)}</td>
        <td class="val-note">${escapeHtml(row.operationalNote)}</td>
      </tr>`
  ).join('');

  const optionsHtml = PROPOSAL_RECOGNITION_OPTIONS.map(
    (opt) => `
      <div class="option-card">
        <div class="option-header">
          <span class="option-code">${escapeHtml(opt.code)}</span>
          <span class="option-title">${escapeHtml(opt.title)}</span>
          ${opt.tag ? `<span class="option-tag">· ${escapeHtml(opt.tag)}</span>` : ''}
        </div>
        <p class="option-summary">${escapeHtml(opt.summary)}</p>
        <div class="option-values">${escapeHtml(opt.values)}</div>
        <p class="option-benefit"><strong>Por que funciona:</strong> ${escapeHtml(opt.benefit)}</p>
      </div>`
  ).join('');

  const awarenessSheets = includeAwareness
    ? `
  <!-- PÁGINA 1: RECONHECIMENTO INDIVIDUAL & COLETIVO (SEM VALORES) -->
  <section class="sheet">
    <div class="sheet-body">
      <header class="cover-header">
        <div class="cover-brand">
          <img src="${escapeHtml(sealUrl)}" alt="Farofa Suburbana" class="seal-img" />
          <div>
            <h1 class="brand-serif">Farofa Suburbana</h1>
            <p class="brand-sub">Apresentação e Boas Vindas · Reconhecimento Coletivo</p>
          </div>
        </div>
        <div class="j9-mini">${j9Svg}</div>
      </header>

      <div class="consecration-bar">
        <svg class="harmony-emblem" viewBox="0 0 24 24" fill="none" stroke="#B8871B" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1L12 3z" />
        </svg>
        <span>${escapeHtml(OWNER_PROPOSAL_META.consecrationEpigraph)}</span>
      </div>

      <p class="editorial-kicker">${escapeHtml(OWNER_PROPOSAL_META.editorialKicker)}</p>
      <h1 class="doc-title">${escapeHtml(OWNER_PROPOSAL_META.title)}</h1>
      <p class="doc-lead">${escapeHtml(OWNER_PROPOSAL_META.subtitle)}</p>

      <p class="body-p">${escapeHtml(PROPOSAL_COLLECTIVE_INTRO.lead)}</p>
      <div class="calm-quote">${escapeHtml(PROPOSAL_COLLECTIVE_INTRO.equalityNote)}</div>

      <h2 class="sec-title"><span class="sym">◈</span> Quem faz o Farofa Suburbana acontecer — em pé de igualdade</h2>
      <div class="pillars-grid">${collectiveHtml}</div>
    </div>

    <footer class="sheet-footer">
      <span>${escapeHtml(OWNER_PROPOSAL_META.brandName)} · Apresentação e Boas Vindas · ${escapeHtml(generatedDate)}</span>
      <span>Página 1 de ${totalPages}</span>
    </footer>
  </section>

  <!-- PÁGINA 2: OLHAR CLÍNICO, ECOSSISTEMA & VIRADA NO DIA A DIA -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="page-kicker">
        <strong>Farofa Suburbana</strong>
        <span>Vivência Prática, Ecossistema &amp; Fluidez Operacional</span>
      </div>

      <h2 class="sec-title first"><span class="sym">◈</span> O olhar clínico e orgânico de quem viveu a rotina por dentro</h2>
      <p class="body-p">${escapeHtml(PROPOSAL_CREATOR_STORY.intro)}</p>
      <p class="body-p">${escapeHtml(PROPOSAL_CREATOR_STORY.bridge)}</p>

      <h2 class="sec-title"><span class="sym">◈</span> O que foi construído sob medida para potencializar a equipe</h2>
      <div class="eco-grid">${ecosystemHtml}</div>

      <h2 class="sec-title"><span class="sym">◈</span> Antes × Depois na rotina da casa</h2>
      <table class="clean-table">
        <thead>
          <tr>
            <th style="width: 24%;">Frente da rotina</th>
            <th style="width: 38%;">Antes (manual)</th>
            <th style="width: 38%;">Com a plataforma</th>
          </tr>
        </thead>
        <tbody>${comparisonHtml}</tbody>
      </table>
    </div>

    <footer class="sheet-footer">
      <span>${escapeHtml(OWNER_PROPOSAL_META.developerBrand)} · ${escapeHtml(OWNER_PROPOSAL_META.senderName)}</span>
      <span>Página 2 de ${totalPages}</span>
    </footer>
  </section>

  <!-- PÁGINA 3: CONSCIÊNCIA DO VALOR & MÉRITO LEVE (SEM PREÇOS) -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="page-kicker">
        <strong>Farofa Suburbana</strong>
        <span>Tempo Devolvido, Harmonia &amp; Mérito Coletivo</span>
      </div>

      <h2 class="sec-title first"><span class="sym">◈</span> O que a plataforma devolve para a casa e para quem lidera</h2>
      <p class="body-p">
        Quando o trabalho repetitivo sai das costas da liderança e passa a rodar com fluidez, toda a casa ganha: a cozinha trabalha com calma, as entregas seguem sincronizadas, o cliente recebe um atendimento impecável e sobra fôlego para viver, criar e expandir novos horizontes.
      </p>

      <div class="impact-grid">${awarenessHtml}</div>

      <div class="merit-card">
        <div class="merit-title">
          <svg class="harmony-emblem" viewBox="0 0 24 24" fill="none" stroke="#B8871B" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1L12 3z" />
          </svg>
          <span>${escapeHtml(PROPOSAL_LIGHT_MERIT_NOTE.title)}</span>
        </div>
        <p class="merit-body">${escapeHtml(PROPOSAL_LIGHT_MERIT_NOTE.body)}</p>
        <p class="merit-humor">${escapeHtml(PROPOSAL_LIGHT_MERIT_NOTE.humorousClosing)}</p>
      </div>

      <div class="invite-box">
        <strong>✦ Convite sereno:</strong> ${escapeHtml(PROPOSAL_CLOSING_INVITE)}
      </div>
    </div>

    <footer class="sheet-footer">
      <div class="footer-j9">${j9Svg}</div>
      <span>Apresentação e Boas Vindas · Página 3 de ${totalPages}</span>
    </footer>
  </section>`
    : '';

  const valuesStartPage = scope === 'all' ? 4 : 1;

  const valuesSheets = includeValues
    ? `
  <!-- FOLHA SEPARADA 1: REFERÊNCIA DE MERCADO & OPÇÕES DE RECONHECIMENTO / ROYALTIES -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="page-kicker">
        <strong>Parte II · Frutos e Importância (Engenharia Sazonal &amp; Participação)</strong>
        <span>Farofa Suburbana · ${escapeHtml(OWNER_PROPOSAL_META.developerBrand)}</span>
      </div>

      <div class="meta-strip">
        <div>
          <div class="meta-label">Para</div>
          <div class="meta-value">${escapeHtml(OWNER_PROPOSAL_META.recipientName)}</div>
          <div class="meta-role">${escapeHtml(OWNER_PROPOSAL_META.recipientRole)}</div>
        </div>
        <div>
          <div class="meta-label">De</div>
          <div class="meta-value">${escapeHtml(OWNER_PROPOSAL_META.senderName)}</div>
          <div class="meta-role">${escapeHtml(OWNER_PROPOSAL_META.senderRole)}</div>
        </div>
      </div>

      <h2 class="sec-title first"><span class="sym">◈</span> Engenharia Sazonal — Lucro Estimado (%) &amp; Prazos (${escapeHtml(PROPOSAL_SEASONAL_ENGINEERING_SUMMARY.projectedNetProfitRange)})</h2>
      <table class="clean-table">
        <thead>
          <tr>
            <th style="width: 34%;">Época &amp; Feriados (RJ)</th>
            <th style="width: 17%;">Lucro Est.</th>
            <th style="width: 17%;">Prazo</th>
            <th style="width: 32%;">Reflexo no Caixa &amp; Carreira</th>
          </tr>
        </thead>
        <tbody>${seasonalHtml}</tbody>
      </table>

      <h2 class="sec-title"><span class="sym">◈</span> Importância do Ecossistema × Realidade da Casa</h2>
      <table class="clean-table">
        <thead>
          <tr>
            <th style="width: 47%;">Entrega equivalente de mercado</th>
            <th style="width: 23%;">Faixa de referência</th>
            <th style="width: 30%;">Referência</th>
          </tr>
        </thead>
        <tbody>${valuationHtml}</tbody>
      </table>

      <div class="reality-box">
        <strong>Transparência sobre minha realidade atual:</strong> hoje recebo <strong>${escapeHtml(OWNER_PROPOSAL_META.currentWeeklyPay)}</strong> (${escapeHtml(OWNER_PROPOSAL_META.currentMonthlyApprox)}) atuando nas entregas. Todo este sistema, a identidade visual, os crachás verificáveis, os uniformes, os copos e as ferramentas de gestão foram criados por iniciativa própria, pensando no crescimento coletivo do Farofa Suburbana.
      </div>
    </div>

    <footer class="sheet-footer">
      <span>Parte II · Frutos e Importância · ${escapeHtml(generatedDate)}</span>
      <span>Página ${valuesStartPage} de ${totalPages}</span>
    </footer>
  </section>

  <!-- FOLHA SEPARADA 2: AUTORIA, FUNDAMENTO DO ACORDO & ASSINATURAS -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="page-kicker">
        <strong>Parte II · Caminhos de Participação &amp; Registro de Acordo</strong>
        <span>${escapeHtml(OWNER_PROPOSAL_META.brandName)} &amp; ${escapeHtml(OWNER_PROPOSAL_META.developerBrand)}</span>
      </div>

      <h2 class="sec-title first"><span class="sym">◈</span> Quatro caminhos justos — incluindo participação por resultados ("royalties")</h2>
      ${optionsHtml}

      <h2 class="sec-title"><span class="sym">◈</span> Clareza sobre autoria e condição de casa-parceira</h2>
      <div class="note-box">${escapeHtml(PROPOSAL_IP_NOTE)}</div>

      <div class="covenant-box">
        <div class="covenant-head">
          <svg class="harmony-emblem" viewBox="0 0 24 24" fill="none" stroke="#B8871B" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1L12 3z" />
          </svg>
          <span>${escapeHtml(PROPOSAL_COVENANT_BLESSING.title)}</span>
        </div>
        <p class="covenant-body">${escapeHtml(PROPOSAL_COVENANT_BLESSING.body)}</p>
      </div>

      <div class="invite-box">
        <strong>✦ Próximo passo sugerido:</strong> ${escapeHtml(PROPOSAL_CLOSING_INVITE)}
      </div>

      <div class="agreement-box">
        <div class="agreement-title">Registro simples da escolha combinada</div>
        <div class="choice-strip">
          <span>Opção escolhida: &nbsp;☐ A (Royalties) &nbsp;&nbsp;☐ B (Fixo) &nbsp;&nbsp;☐ C (Implantação) &nbsp;&nbsp;☐ D (Teste 30 dias)</span>
        </div>
        <div class="obs-line">Observações combinadas: ______________________________________________________________</div>
        <div class="obs-line">____________________________________________________________________________________</div>
        <div class="obs-line">Data de início: ____ / ____ / ________</div>
      </div>

      <div class="sign-grid">
        <div class="sign-line">
          <div class="sign-name">${escapeHtml(OWNER_PROPOSAL_META.senderName)}</div>
          <div class="sign-role">${escapeHtml(OWNER_PROPOSAL_META.developerBrand)}</div>
        </div>
        <div class="sign-line">
          <div class="sign-name">${escapeHtml(OWNER_PROPOSAL_META.recipientName)}</div>
          <div class="sign-role">${escapeHtml(OWNER_PROPOSAL_META.recipientRole)}</div>
        </div>
      </div>
    </div>

    <footer class="sheet-footer">
      <div class="footer-j9">${j9Svg}</div>
      <span>${escapeHtml(PROPOSAL_COVENANT_BLESSING.footerDedication)} · Página ${valuesStartPage + 1} de ${totalPages}</span>
    </footer>
  </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Apresentação, Boas-Vindas &amp; Frutos (A4) — Farofa Suburbana &amp; J9 tek</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Merriweather:wght@700;900&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      color: #2D1C15;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 9.2pt;
      line-height: 1.5;
    }
    .sheet {
      width: 210mm;
      height: 297mm;
      padding: 14mm 16.5mm 13mm 16.5mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FFFFFF;
      page-break-after: always;
      break-after: page;
      overflow: hidden;
    }
    .sheet:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .sheet-body {
      flex: 1;
    }
    .cover-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14pt;
      padding-bottom: 8.5pt;
      border-bottom: 1.5px solid #3E482A;
      margin-bottom: 8pt;
    }
    .consecration-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 7pt;
      padding: 4pt 10pt;
      margin-bottom: 9pt;
      background: #FFFFFF;
      border-top: 0.75px solid #DFD5BC;
      border-bottom: 0.75px solid #DFD5BC;
      font-size: 7.8pt;
      color: #4A382E;
      text-align: center;
    }
    .harmony-emblem {
      width: 11pt;
      height: 11pt;
      flex-shrink: 0;
    }
    .cover-brand {
      display: flex;
      align-items: center;
      gap: 10pt;
    }
    .seal-img {
      width: 48pt;
      height: 48pt;
      object-fit: contain;
      border-radius: 50%;
    }
    .brand-serif {
      font-family: 'Merriweather', Georgia, serif;
      font-weight: 900;
      font-size: 15.5pt;
      color: #2D1C15;
      line-height: 1.15;
      margin: 0;
    }
    .brand-sub {
      font-size: 8pt;
      color: #5C473C;
      margin: 2pt 0 0 0;
    }
    .j9-mini {
      width: 72pt;
      opacity: 0.9;
    }
    .j9-mini svg {
      width: 100%;
      height: auto;
      display: block;
    }
    .editorial-kicker {
      font-size: 7.8pt;
      font-weight: 700;
      color: #3E482A;
      margin: 0 0 3pt 0;
    }
    h1.doc-title {
      font-family: 'Merriweather', Georgia, serif;
      font-weight: 900;
      font-size: 13.8pt;
      color: #2D1C15;
      margin: 0 0 3.5pt 0;
      line-height: 1.24;
    }
    .doc-lead {
      font-size: 8.6pt;
      color: #5C473C;
      margin: 0 0 7pt 0;
      line-height: 1.44;
    }
    h2.sec-title {
      font-family: 'Merriweather', Georgia, serif;
      font-weight: 700;
      font-size: 10.3pt;
      color: #2D1C15;
      margin: 9pt 0 6pt 0;
      padding-bottom: 3pt;
      border-bottom: 1px solid #EAE4D7;
    }
    h2.sec-title.first {
      margin-top: 0;
    }
    .sym {
      color: #3E482A;
      font-weight: 700;
      margin-right: 2.5pt;
    }
    p.body-p {
      margin: 0 0 6pt 0;
      color: #3A2A22;
      font-size: 8.6pt;
      line-height: 1.48;
    }
    .calm-quote {
      margin: 6pt 0 8pt 0;
      padding: 6.5pt 10pt;
      background: #FAF6EA;
      border-left: 2.5pt solid #3E482A;
      border-radius: 0 5pt 5pt 0;
      font-size: 8.2pt;
      color: #2D1C15;
      font-style: italic;
      line-height: 1.44;
    }
    .pillars-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7pt;
    }
    .pillar-card {
      padding: 7pt 9pt;
      border: 1px solid #E7E1D5;
      border-top: 2pt solid #3E482A;
      border-radius: 5pt;
      background: #FDFCF9;
    }
    .pillar-role {
      font-size: 7.3pt;
      font-weight: 700;
      color: #3E482A;
      margin-bottom: 1.5pt;
    }
    .pillar-title {
      font-size: 8.8pt;
      font-weight: 700;
      color: #2D1C15;
      margin-bottom: 2.5pt;
    }
    .pillar-detail {
      margin: 0;
      font-size: 7.75pt;
      line-height: 1.42;
      color: #4A382E;
    }
    .page-kicker {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 6.5pt;
      margin-bottom: 10pt;
      border-bottom: 1px solid #E5DFD3;
      font-size: 7.9pt;
      color: #6B574B;
    }
    .page-kicker strong {
      font-family: 'Merriweather', Georgia, serif;
      font-weight: 700;
      color: #2D1C15;
      font-size: 8.5pt;
    }
    .eco-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6.5pt;
      margin-bottom: 9pt;
    }
    .eco-card {
      padding: 6.5pt 8.5pt;
      border: 1px solid #E7E1D5;
      border-radius: 5pt;
      background: #FDFCF9;
    }
    .eco-title {
      font-size: 8.4pt;
      font-weight: 700;
      color: #2D1C15;
      margin-bottom: 2pt;
    }
    .eco-summary {
      margin: 0;
      font-size: 7.75pt;
      line-height: 1.4;
      color: #4F3D33;
    }
    table.clean-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.95pt;
      line-height: 1.4;
      margin-top: 4pt;
    }
    table.clean-table thead th {
      text-align: left;
      background: #FAF6EA;
      color: #2D1C15;
      font-weight: 700;
      padding: 5.5pt 7.5pt;
      border-top: 1px solid #D6CEBE;
      border-bottom: 1px solid #D6CEBE;
    }
    table.clean-table tbody td {
      padding: 5.5pt 7.5pt;
      border-bottom: 1px solid #ECE7DC;
      vertical-align: top;
      color: #3A2A22;
    }
    .col-area, .val-item {
      font-weight: 600;
      color: #2D1C15;
    }
    .col-before {
      color: #6B574B;
    }
    .col-after {
      color: #2A351B;
      font-weight: 500;
    }
    .val-range {
      font-weight: 700;
      color: #3E482A;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .val-note {
      color: #5C473C;
    }
    .impact-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9pt;
      margin: 10pt 0 13pt 0;
    }
    .impact-card {
      padding: 10pt 11pt;
      border: 1px solid #E5DFD3;
      border-radius: 6pt;
      background: #FDFCF9;
    }
    .impact-head {
      display: flex;
      align-items: center;
      gap: 5pt;
      margin-bottom: 3pt;
    }
    .impact-sym {
      font-size: 11pt;
      color: #3E482A;
      font-weight: 700;
    }
    .impact-label {
      font-size: 8.8pt;
      font-weight: 700;
      color: #2D1C15;
    }
    .impact-metric {
      font-family: 'Merriweather', Georgia, serif;
      font-size: 11.2pt;
      font-weight: 900;
      color: #3E482A;
      font-variant-numeric: tabular-nums;
      margin-bottom: 4pt;
    }
    .impact-detail {
      margin: 0;
      font-size: 8.2pt;
      line-height: 1.46;
      color: #4A382E;
    }
    .merit-card {
      padding: 11pt 13pt;
      border: 1px solid #DFD3B4;
      border-top: 2pt solid #B8871B;
      border-radius: 6pt;
      background: #FFFFFF;
      margin-bottom: 12pt;
    }
    .merit-title {
      display: flex;
      align-items: center;
      gap: 6pt;
      font-family: 'Merriweather', Georgia, serif;
      font-weight: 700;
      font-size: 9.6pt;
      color: #2D1C15;
      margin-bottom: 5pt;
    }
    .merit-body {
      margin: 0 0 6pt 0;
      font-size: 8.6pt;
      line-height: 1.52;
      color: #3A2A22;
    }
    .merit-humor {
      margin: 0;
      padding: 7.5pt 10pt;
      background: #FAF6EA;
      border-radius: 4pt;
      font-size: 8.4pt;
      line-height: 1.5;
      color: #2D1C15;
      font-style: italic;
    }
    .meta-strip {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10pt;
      background: #FAF6EA;
      border: 1px solid #E8DFC8;
      border-radius: 6pt;
      padding: 7.5pt 11pt;
      margin-bottom: 10pt;
      font-size: 8.3pt;
    }
    .meta-label {
      color: #6B574B;
      font-weight: 600;
      font-size: 7.5pt;
    }
    .meta-value {
      color: #2D1C15;
      font-weight: 700;
    }
    .meta-role {
      color: #5C473C;
      font-size: 7.7pt;
    }
    .reality-box {
      margin: 8pt 0 9pt 0;
      padding: 7.5pt 10pt;
      background: #FAF6EA;
      border: 1px solid #E5DAC0;
      border-radius: 5pt;
      font-size: 8pt;
      color: #3A2A22;
      line-height: 1.45;
    }
    .option-card {
      padding: 6.5pt 9.5pt;
      border: 1px solid #E4DDD0;
      border-left: 3pt solid #3E482A;
      border-radius: 5pt;
      background: #FDFCF9;
      margin-bottom: 6pt;
    }
    .option-header {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 5pt;
      margin-bottom: 2pt;
    }
    .option-code {
      font-size: 7.6pt;
      font-weight: 700;
      color: #3E482A;
    }
    .option-title {
      font-size: 8.8pt;
      font-weight: 700;
      color: #2D1C15;
    }
    .option-tag {
      font-size: 7.5pt;
      color: #6B574B;
    }
    .option-summary {
      margin: 0 0 3pt 0;
      font-size: 7.75pt;
      line-height: 1.4;
      color: #4A382E;
    }
    .option-values {
      font-size: 7.9pt;
      font-weight: 700;
      color: #2D1C15;
      background: #FAF6EA;
      padding: 3pt 6.5pt;
      border-radius: 3.5pt;
      margin-bottom: 2.5pt;
      font-variant-numeric: tabular-nums;
    }
    .option-benefit {
      margin: 0;
      font-size: 7.6pt;
      color: #4F3D33;
    }
    .note-box {
      padding: 9pt 11pt;
      border: 1px solid #E7E1D5;
      border-radius: 5pt;
      background: #FFFFFF;
      font-size: 8.6pt;
      line-height: 1.52;
      color: #4A382E;
      margin-bottom: 11pt;
    }
    .covenant-box {
      padding: 10pt 12pt;
      background: #FFFFFF;
      border: 1px solid #DFD3B4;
      border-top: 2pt solid #B8871B;
      border-radius: 5pt;
      margin-bottom: 11pt;
    }
    .covenant-head {
      display: flex;
      align-items: center;
      gap: 6pt;
      font-family: 'Merriweather', Georgia, serif;
      font-weight: 700;
      font-size: 9.2pt;
      color: #2D1C15;
      margin-bottom: 4pt;
    }
    .covenant-body {
      margin: 0;
      font-size: 8.5pt;
      line-height: 1.52;
      color: #4A382E;
    }
    .invite-box {
      padding: 9pt 11.5pt;
      background: #FAF6EA;
      border-left: 2.5pt solid #3E482A;
      border-radius: 0 5pt 5pt 0;
      font-size: 8.5pt;
      line-height: 1.5;
      color: #2D1C15;
      margin-bottom: 14pt;
    }
    .agreement-box {
      padding: 11pt 13pt;
      border: 1px solid #E4DDD0;
      border-radius: 6pt;
      background: #FDFCF9;
      margin-bottom: 22pt;
    }
    .agreement-title {
      font-size: 8.6pt;
      font-weight: 700;
      color: #2D1C15;
      margin-bottom: 7pt;
    }
    .choice-strip {
      font-size: 8.2pt;
      color: #3A2A22;
      margin-bottom: 8pt;
    }
    .obs-line {
      font-size: 8pt;
      color: #6B574B;
      margin-top: 6pt;
    }
    .sign-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20pt;
      margin-top: 12pt;
    }
    .sign-line {
      border-top: 1px solid #A89C90;
      padding-top: 5pt;
      font-size: 8.3pt;
    }
    .sign-name {
      font-weight: 700;
      color: #2D1C15;
    }
    .sign-role {
      color: #6B574B;
      font-size: 7.7pt;
    }
    .sheet-footer {
      margin-top: 8pt;
      padding-top: 6pt;
      border-top: 1px solid #EAE4D7;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 7.5pt;
      color: #7A695E;
    }
    .footer-j9 {
      width: 56pt;
      opacity: 0.8;
    }
    .footer-j9 svg {
      width: 100%;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>
  ${awarenessSheets}
  ${valuesSheets}
</body>
</html>`;
}

/**
 * Opens the native Print / Save as PDF dialog using an isolated hidden iframe
 * (never uses window.open), supporting printing the full kit, only Part I (Awareness),
 * or only Part II (Separate Values & Royalties Sheet).
 */
export function printOwnerProposalA4Pdf(scope: ProposalPrintScope = 'all'): void {
  if (typeof document === 'undefined') return;

  const html = buildOwnerProposalA4PrintHtml(scope);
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
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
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

/**
 * Downloads an editable Microsoft Word (.doc) copy of the complete document
 * or only the Awareness booklet.
 */
export function downloadOwnerProposalWordDoc(includeFinancialSheet = true): void {
  downloadScandinavianWordDoc({
    fileName: includeFinancialSheet
      ? 'APRESENTACAO_E_FRUTOS_A4_FAROFA_SUBURBANA_J9TEK'
      : 'APRESENTACAO_BOAS_VINDAS_A4_FAROFA_SUBURBANA_J9TEK',
    title: OWNER_PROPOSAL_META.title,
    subtitle: OWNER_PROPOSAL_META.subtitle,
    authorLine: `${OWNER_PROPOSAL_META.developerBrand} · ${OWNER_PROPOSAL_META.senderName}`,
    versionLabel: OWNER_PROPOSAL_META.documentCode,
    markdown: buildOwnerProposalMarkdown(includeFinancialSheet),
    fontSize: 'large',
  });
}
