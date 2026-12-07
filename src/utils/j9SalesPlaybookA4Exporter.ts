import { buildJ9TekSvgMarkup } from '../components/J9TekBrandLogo';
import {
  J9_APPROACH_SCRIPTS,
  J9_BEFORE_AFTER_ROWS,
  J9_CLOSING_CHECKLIST,
  J9_COMMERCIAL_TIERS,
  J9_CORE_PILLARS,
  J9_DIAGNOSTIC_QUESTIONS,
  J9_ECOSYSTEM_MODULES,
  J9_JOURNEY_ESSAY,
  J9_OBJECTIONS_MAP,
  J9_POSITIONING_MANIFESTO,
  J9_PRICING_BANDS,
  J9_PROFIT_LEVERS,
  J9_SALES_META,
  J9_SEGMENT_ADAPTATIONS,
  buildJ9SalesPlaybookMarkdown,
} from '../data/j9SalesPlaybookA4';
import { downloadScandinavianWordDoc } from './scandinavianDocExporter';

export type J9SalesPrintScope = 'all' | 'client' | 'training';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildJ9SalesPlaybookA4PrintHtml(
  scope: J9SalesPrintScope = 'all'
): string {
  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const j9Svg = buildJ9TekSvgMarkup('flat-light', 'wordmark', {
    withBackground: false,
    uidPrefix: 'j9-sales-a4',
  });

  const includeClient = scope === 'all' || scope === 'client';
  const includeTraining = scope === 'all' || scope === 'training';
  const totalPages = scope === 'all' ? 7 : scope === 'client' ? 4 : 3;
  const trainingStart = scope === 'all' ? 5 : 1;

  const pillarsHtml = J9_CORE_PILLARS.map(
    (p) => `
      <div class="nordic-card">
        <div class="card-kicker">${escapeHtml(p.code)} · ${escapeHtml(p.metric)}</div>
        <div class="card-title">${escapeHtml(p.title)}</div>
        <p class="card-body">${escapeHtml(p.detail)}</p>
      </div>`
  ).join('');

  const beforeAfterHtml = J9_BEFORE_AFTER_ROWS.map(
    (r) => `
      <tr>
        <td class="col-strong">${escapeHtml(r.dimension)}</td>
        <td class="col-muted">${escapeHtml(r.before)}</td>
        <td class="col-olive">${escapeHtml(r.after)}</td>
        <td class="col-strong">${escapeHtml(r.impact)}</td>
      </tr>`
  ).join('');

  const leversHtml = J9_PROFIT_LEVERS.map(
    (l) => `
      <div class="lever-card">
        <div class="lever-head">
          <span class="lever-title">${escapeHtml(l.title)}</span>
          <span class="lever-metric">${escapeHtml(l.range)}</span>
        </div>
        <p class="card-body">${escapeHtml(l.explanation)}</p>
        <p class="lever-example"><strong>Exemplo prático:</strong> ${escapeHtml(l.example)}</p>
      </div>`
  ).join('');

  const modulesHtml = J9_ECOSYSTEM_MODULES.map(
    (m) => `
      <div class="nordic-card">
        <div class="card-kicker">${escapeHtml(m.code)}</div>
        <div class="card-title">${escapeHtml(m.title)}</div>
        <p class="card-body"><strong>Alimentos:</strong> ${escapeHtml(m.forFood)}</p>
        <p class="card-body" style="margin-top:2.5pt;"><strong>Lojas &amp; Produtos:</strong> ${escapeHtml(m.forRetail)}</p>
      </div>`
  ).join('');

  const segmentsHtml = J9_SEGMENT_ADAPTATIONS.map(
    (s) => `
      <tr>
        <td class="col-strong">${escapeHtml(s.segment)}<br/><span class="sub-hint">${escapeHtml(s.examples)}</span></td>
        <td>${escapeHtml(s.coreGain)}</td>
        <td class="col-olive">${escapeHtml(s.keyModules)}</td>
      </tr>`
  ).join('');

  const tiersHtml = J9_COMMERCIAL_TIERS.map(
    (t) => `
      <div class="tier-row">
        <div class="tier-head">
          <span class="card-kicker">${escapeHtml(t.code)}</span>
          <span class="tier-name">${escapeHtml(t.name)}</span>
        </div>
        <p class="card-body">${escapeHtml(t.profile)} ${escapeHtml(t.structure)}</p>
        <p class="lever-example"><strong>Por que funciona:</strong> ${escapeHtml(t.whyItWorks)}</p>
      </div>`
  ).join('');

  const scriptsHtml = J9_APPROACH_SCRIPTS.map(
    (s) => `
      <div class="script-box">
        <div class="script-head">
          <strong>${escapeHtml(s.channel)}</strong>
          <span>${escapeHtml(s.situation)}</span>
        </div>
        <p class="script-text">${escapeHtml(s.script)}</p>
      </div>`
  ).join('');

  const questionsHtml = J9_DIAGNOSTIC_QUESTIONS.map(
    (q) => `
      <div class="q-row">
        <span class="q-num">${escapeHtml(q.number)}</span>
        <div>
          <div class="q-text">&ldquo;${escapeHtml(q.question)}&rdquo;</div>
          <div class="q-purpose">${escapeHtml(q.purpose)}</div>
        </div>
      </div>`
  ).join('');

  const objectionsHtml = J9_OBJECTIONS_MAP.map(
    (o) => `
      <div class="obj-card">
        <div class="obj-head">${escapeHtml(o.objection)}</div>
        <div class="obj-hidden">Dor oculta: ${escapeHtml(o.hiddenConcern)}</div>
        <p class="card-body">${escapeHtml(o.calmResponse)}</p>
      </div>`
  ).join('');

  const pricingHtml = J9_PRICING_BANDS.map(
    (b) => `
      <tr>
        <td class="col-strong">${escapeHtml(b.tier)}<br/><span class="sub-hint">${escapeHtml(b.clientType)}</span></td>
        <td class="num-cell">${escapeHtml(b.setupRange)}</td>
        <td class="num-cell col-olive">${escapeHtml(b.monthlyRange)}</td>
        <td>${escapeHtml(b.dailyAnchor)}</td>
      </tr>`
  ).join('');

  const checklistHtml = J9_CLOSING_CHECKLIST.map(
    (item) => `<li><span class="chk">☐</span><span>${escapeHtml(item)}</span></li>`
  ).join('');

  const clientSheets = includeClient
    ? `
  <!-- FOLHA 1: CAPA EDITORIAL, JORNADA & 4 PILARES -->
  <section class="sheet">
    <div class="sheet-body">
      <header class="nordic-header">
        <div class="j9-logo">${j9Svg}</div>
        <div class="header-meta">
          <div class="meta-strong">${escapeHtml(J9_SALES_META.author)}</div>
          <div class="meta-light">${escapeHtml(J9_SALES_META.role)}</div>
        </div>
      </header>

      <div class="kicker-line">Apresentação Executiva · Alimentos, Delivery &amp; Lojas de Produtos</div>
      <h1 class="hero-title">${escapeHtml(J9_SALES_META.title)}</h1>
      <p class="hero-sub">${escapeHtml(J9_SALES_META.subtitle)}</p>

      <blockquote class="nordic-quote">${escapeHtml(J9_SALES_META.epigraph)}</blockquote>

      <h2 class="sec-h2">01 · Por que a vivência real de operação muda tudo</h2>
      <p class="body-p">${escapeHtml(J9_JOURNEY_ESSAY.lead)}</p>
      <p class="body-p">${escapeHtml(J9_JOURNEY_ESSAY.story)}</p>
      <p class="body-p">${escapeHtml(J9_JOURNEY_ESSAY.conclusion)}</p>

      <h2 class="sec-h2">02 · Os quatro pilares de resultado no seu negócio</h2>
      <div class="grid-2">${pillarsHtml}</div>
    </div>
    <footer class="sheet-footer">
      <span>${escapeHtml(J9_SALES_META.brand)} · Apresentação Comercial · ${escapeHtml(generatedDate)}</span>
      <span>Página 1 de ${totalPages}</span>
    </footer>
  </section>

  <!-- FOLHA 2: ANTES x DEPOIS & MATEMÁTICA CLARA DO LUCRO -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="running-head">
        <strong>${escapeHtml(J9_SALES_META.brand)}</strong>
        <span>Lucros, Corte de Riscos &amp; Virada Operacional</span>
      </div>

      <h2 class="sec-h2 first">03 · Antes × Depois na rotina da empresa</h2>
      <table class="nordic-table">
        <thead>
          <tr>
            <th style="width:16%;">Frente</th>
            <th style="width:29%;">Antes (Manual / Terceiros)</th>
            <th style="width:31%;">Depois (Plataforma J9 tek)</th>
            <th style="width:24%;">Impacto Real</th>
          </tr>
        </thead>
        <tbody>${beforeAfterHtml}</tbody>
      </table>

      <h2 class="sec-h2">04 · Matemática clara do lucro e proteção contra erros</h2>
      <div class="stack-2">${leversHtml}</div>
    </div>
    <footer class="sheet-footer">
      <span>${escapeHtml(J9_SALES_META.author)} · Design &amp; Soluções Sob Medida</span>
      <span>Página 2 de ${totalPages}</span>
    </footer>
  </section>

  <!-- FOLHA 3: ECOSSISTEMA COMPLETO & SEGMENTOS -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="running-head">
        <strong>${escapeHtml(J9_SALES_META.brand)}</strong>
        <span>Ecossistema Modular · Alimentos &amp; Comércio de Produtos</span>
      </div>

      <h2 class="sec-h2 first">05 · Seis módulos integrados que trabalham pela sua equipe</h2>
      <p class="body-p">
        Cada projeto é moldado à realidade do cliente — seja uma marca de gastronomia com ritmo intenso de almoço/jantar ou uma loja de produtos que precisa vender pelo celular com organização, estoque vivo e identidade profissional.
      </p>
      <div class="grid-2">${modulesHtml}</div>

      <h2 class="sec-h2">06 · Como adaptamos para o seu segmento</h2>
      <table class="nordic-table">
        <thead>
          <tr>
            <th style="width:30%;">Segmento</th>
            <th style="width:40%;">Principal Ganho Imediato</th>
            <th style="width:30%;">Módulos-Chave</th>
          </tr>
        </thead>
        <tbody>${segmentsHtml}</tbody>
      </table>
    </div>
    <footer class="sheet-footer">
      <span>${escapeHtml(J9_SALES_META.brand)} · Soluções para Alimentos &amp; Varejo</span>
      <span>Página 3 de ${totalPages}</span>
    </footer>
  </section>

  <!-- FOLHA 4: FORMATOS DE CONTRATAÇÃO & IMPLANTAÇÃO SERENA -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="running-head">
        <strong>${escapeHtml(J9_SALES_META.brand)}</strong>
        <span>Implantação, Formatos &amp; Próximo Passo</span>
      </div>

      <h2 class="sec-h2 first">07 · Como funciona a implantação em 4 etapas simples</h2>
      <div class="steps-row">
        <div class="step-item">
          <div class="step-num">1</div>
          <div class="step-title">Diagnóstico (15 min)</div>
          <p class="step-desc">Mapeamos produtos, taxas, horários e gargalos reais da sua operação.</p>
        </div>
        <div class="step-item">
          <div class="step-num">2</div>
          <div class="step-title">Protótipo com sua Marca</div>
          <p class="step-desc">Montamos a vitrine com sua paleta, selo e itens reais para validação no celular.</p>
        </div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-title">Treino &amp; Kit QR</div>
          <p class="step-desc">Treinamos a equipe em minutos e entregamos QR Code + artes de divulgação.</p>
        </div>
        <div class="step-item">
          <div class="step-num">4</div>
          <div class="step-title">Evolução Contínua</div>
          <p class="step-desc">Acompanhamento próximo, ajustes rápidos e zero burocracia de loja de apps.</p>
        </div>
      </div>

      <h2 class="sec-h2">08 · Formatos transparentes de parceria</h2>
      ${tiersHtml}

      <div class="cta-box">
        <div class="cta-title">Demonstração prática de 15 minutos — sem compromisso</div>
        <p class="body-p" style="margin-bottom:4pt;">
          Agende uma conversa rápida para testar no seu próprio celular um aplicativo completo em operação real, simular o retorno financeiro do seu negócio e desenhar a melhor solução para a sua marca.
        </p>
        <div class="cta-sign">
          <strong>${escapeHtml(J9_SALES_META.author)}</strong> · ${escapeHtml(J9_SALES_META.brand)}
        </div>
      </div>
    </div>
    <footer class="sheet-footer">
      <div class="footer-logo">${j9Svg}</div>
      <span>Apresentação Comercial A4 · Página 4 de ${totalPages}</span>
    </footer>
  </section>`
    : '';

  const trainingSheets = includeTraining
    ? `
  <!-- FOLHA 5: TREINAMENTO PRIVADO — POSICIONAMENTO, SCRIPTS & DIAGNÓSTICO -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="running-head">
        <strong>Manual Privado de Vendas · ${escapeHtml(J9_SALES_META.brand)}</strong>
        <span>Uso Exclusivo do Desenvolvedor</span>
      </div>

      <h2 class="sec-h2 first">Treinamento 01 · Posicionamento Consultivo &amp; Regra de Ouro</h2>
      <blockquote class="nordic-quote">${escapeHtml(J9_POSITIONING_MANIFESTO.goldenRule)}</blockquote>
      <div class="pitch-box">
        <div class="card-kicker">Pitch de 20 Segundos (Fala Natural)</div>
        <p class="script-text">${escapeHtml(J9_POSITIONING_MANIFESTO.identityPitch)}</p>
      </div>
      <p class="body-p"><strong>Prova viva no bolso:</strong> ${escapeHtml(J9_POSITIONING_MANIFESTO.proofAsset)}</p>

      <h2 class="sec-h2">Treinamento 02 · Roteiros de Abordagem (Presencial, WhatsApp &amp; 15 min)</h2>
      ${scriptsHtml}

      <h2 class="sec-h2">Treinamento 03 · As 6 Perguntas Cirúrgicas de Diagnóstico</h2>
      <div class="q-list">${questionsHtml}</div>
    </div>
    <footer class="sheet-footer">
      <span>Treinamento Pessoal de Vendas · ${escapeHtml(J9_SALES_META.author)}</span>
      <span>Página ${trainingStart} de ${totalPages}</span>
    </footer>
  </section>

  <!-- FOLHA 6: MAPA COMPLETO DE OBJEÇÕES -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="running-head">
        <strong>Manual Privado de Vendas · ${escapeHtml(J9_SALES_META.brand)}</strong>
        <span>Quebra Serena de Objeções</span>
      </div>

      <h2 class="sec-h2 first">Treinamento 04 · Mapa das 8 Objeções Reais &amp; Respostas de Alto Nível</h2>
      <p class="body-p">
        Em vendas consultivas, nunca discuta com a objeção: acolha o ponto do empreendedor com calma, traduza em números simples do dia a dia e mostre a saída de menor risco.
      </p>
      <div class="grid-2">${objectionsHtml}</div>
    </div>
    <footer class="sheet-footer">
      <span>Treinamento Pessoal de Vendas · ${escapeHtml(J9_SALES_META.brand)}</span>
      <span>Página ${trainingStart + 1} de ${totalPages}</span>
    </footer>
  </section>

  <!-- FOLHA 7: PRECIFICAÇÃO ESTRATÉGICA & CHECKLIST DE FECHAMENTO -->
  <section class="sheet">
    <div class="sheet-body">
      <div class="running-head">
        <strong>Manual Privado de Vendas · ${escapeHtml(J9_SALES_META.brand)}</strong>
        <span>Precificação, Fechamento &amp; Máquina de Indicações</span>
      </div>

      <h2 class="sec-h2 first">Treinamento 05 · Faixas de Precificação &amp; Ancoragem Diária</h2>
      <p class="body-p">
        Sempre traduza o valor mensal para custo por dia e compare com o preço de 1 produto vendido ou 1 taxa de aplicativo economizada. Isso remove o medo e mostra retorno imediato.
      </p>
      <table class="nordic-table">
        <thead>
          <tr>
            <th style="width:32%;">Porte &amp; Perfil</th>
            <th style="width:20%;">Implantação</th>
            <th style="width:20%;">Mensalidade</th>
            <th style="width:28%;">Âncora de Valor / Dia</th>
          </tr>
        </thead>
        <tbody>${pricingHtml}</tbody>
      </table>

      <h2 class="sec-h2">Treinamento 06 · Checklist de Reunião, Fechamento &amp; Indicações</h2>
      <ul class="chk-list">${checklistHtml}</ul>

      <div class="cta-box">
        <div class="cta-title">Lembrete de Mentalidade · Serenidade, Verdade e Mérito</div>
        <p class="body-p" style="margin:0;">
          Você não precisa convencer ninguém na força: quando um dono de negócio percebe que você viveu o mesmo esforço que ele, entende as dores reais da operação e entrega uma solução limpa que devolve tempo e lucro, a venda acontece como consequência natural da confiança.
        </p>
      </div>
    </div>
    <footer class="sheet-footer">
      <div class="footer-logo">${j9Svg}</div>
      <span>Manual Privado de Vendas · Página ${trainingStart + 2} de ${totalPages}</span>
    </footer>
  </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Dissertação Comercial &amp; Treinamento de Vendas A4 — ${escapeHtml(J9_SALES_META.brand)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      color: #1C1917;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 8.8pt;
      line-height: 1.52;
    }
    .sheet {
      width: 210mm;
      height: 297mm;
      padding: 15mm 18mm 13.5mm 18mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FFFFFF;
      page-break-after: always;
      break-after: page;
      overflow: hidden;
    }
    .sheet:last-child { page-break-after: auto; break-after: auto; }
    .sheet-body { flex: 1; }
    .nordic-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 10pt;
      border-bottom: 1.25pt solid #1C1917;
      margin-bottom: 12pt;
    }
    .j9-logo { width: 82pt; }
    .j9-logo svg, .footer-logo svg { width: 100%; height: auto; display: block; }
    .header-meta { text-align: right; }
    .meta-strong { font-weight: 700; font-size: 9pt; color: #1C1917; }
    .meta-light { font-size: 7.5pt; color: #57534E; margin-top: 1.5pt; }
    .kicker-line {
      font-size: 7.6pt;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #3E482A;
      margin-bottom: 4pt;
    }
    .hero-title {
      font-family: 'Fraunces', Georgia, serif;
      font-weight: 700;
      font-size: 16pt;
      line-height: 1.22;
      color: #1C1917;
      margin: 0 0 5pt 0;
    }
    .hero-sub {
      font-size: 8.9pt;
      color: #57534E;
      margin: 0 0 10pt 0;
      line-height: 1.48;
    }
    .nordic-quote {
      margin: 0 0 11pt 0;
      padding: 8pt 12pt;
      background: #FAF8F4;
      border-left: 2.5pt solid #3E482A;
      font-size: 8.4pt;
      font-style: italic;
      color: #292524;
      line-height: 1.48;
    }
    .running-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding-bottom: 6pt;
      margin-bottom: 10pt;
      border-bottom: 0.75pt solid #E7E5E4;
      font-size: 7.6pt;
      color: #78716C;
    }
    .running-head strong {
      font-family: 'Fraunces', Georgia, serif;
      color: #1C1917;
      font-size: 8.5pt;
    }
    h2.sec-h2 {
      font-family: 'Fraunces', Georgia, serif;
      font-weight: 600;
      font-size: 10.6pt;
      color: #1C1917;
      margin: 11pt 0 6pt 0;
      padding-bottom: 3pt;
      border-bottom: 0.75pt solid #E7E5E4;
    }
    h2.sec-h2.first { margin-top: 0; }
    p.body-p {
      margin: 0 0 6.5pt 0;
      font-size: 8.4pt;
      color: #292524;
      line-height: 1.5;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7pt;
    }
    .stack-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7pt;
    }
    .nordic-card {
      padding: 7.5pt 9.5pt;
      border: 0.75pt solid #E5E0D5;
      border-top: 1.8pt solid #3E482A;
      border-radius: 4pt;
      background: #FCFBF8;
    }
    .card-kicker {
      font-size: 7.2pt;
      font-weight: 700;
      color: #3E482A;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      margin-bottom: 2pt;
      font-variant-numeric: tabular-nums;
    }
    .card-title {
      font-size: 8.8pt;
      font-weight: 700;
      color: #1C1917;
      margin-bottom: 3pt;
    }
    .card-body {
      margin: 0;
      font-size: 7.7pt;
      line-height: 1.44;
      color: #44403C;
    }
    table.nordic-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.6pt;
      line-height: 1.4;
      margin-top: 3pt;
    }
    table.nordic-table thead th {
      text-align: left;
      background: #FAF8F4;
      color: #1C1917;
      font-weight: 700;
      padding: 5.5pt 6.5pt;
      border-top: 1pt solid #D6D3CD;
      border-bottom: 1pt solid #D6D3CD;
    }
    table.nordic-table tbody td {
      padding: 5pt 6.5pt;
      border-bottom: 0.75pt solid #ECEAE4;
      vertical-align: top;
      color: #292524;
    }
    .col-strong { font-weight: 600; color: #1C1917; }
    .col-muted { color: #57534E; }
    .col-olive { color: #2F3A1E; font-weight: 600; }
    .sub-hint { font-weight: 400; color: #78716C; font-size: 7pt; }
    .num-cell { font-variant-numeric: tabular-nums; white-space: nowrap; }
    .lever-card {
      padding: 7.5pt 9.5pt;
      border: 0.75pt solid #E5E0D5;
      border-radius: 4pt;
      background: #FFFFFF;
    }
    .lever-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 6pt;
      margin-bottom: 3pt;
    }
    .lever-title { font-weight: 700; font-size: 8.1pt; color: #1C1917; }
    .lever-metric { font-weight: 700; font-size: 7.8pt; color: #3E482A; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .lever-example {
      margin: 4pt 0 0 0;
      padding: 4pt 6.5pt;
      background: #FAF8F4;
      border-radius: 3pt;
      font-size: 7.4pt;
      color: #292524;
    }
    .steps-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 7pt;
      margin-bottom: 10pt;
    }
    .step-item {
      padding: 8pt;
      border: 0.75pt solid #E5E0D5;
      border-radius: 4pt;
      background: #FCFBF8;
    }
    .step-num {
      width: 16pt;
      height: 16pt;
      border-radius: 50%;
      background: #3E482A;
      color: #FAF6EA;
      font-size: 7.8pt;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4pt;
    }
    .step-title { font-size: 8.2pt; font-weight: 700; color: #1C1917; margin-bottom: 2.5pt; }
    .step-desc { margin: 0; font-size: 7.3pt; line-height: 1.4; color: #57534E; }
    .tier-row {
      padding: 7.5pt 10pt;
      border: 0.75pt solid #E5E0D5;
      border-left: 2.5pt solid #3E482A;
      border-radius: 4pt;
      background: #FCFBF8;
      margin-bottom: 6.5pt;
    }
    .tier-head { display: flex; align-items: baseline; gap: 6pt; margin-bottom: 2.5pt; }
    .tier-name { font-size: 8.7pt; font-weight: 700; color: #1C1917; }
    .cta-box {
      margin-top: 10pt;
      padding: 10pt 12pt;
      background: #FAF8F4;
      border: 0.75pt solid #DDD6C5;
      border-top: 2pt solid #9A7422;
      border-radius: 5pt;
    }
    .cta-title {
      font-family: 'Fraunces', Georgia, serif;
      font-weight: 700;
      font-size: 9.4pt;
      color: #1C1917;
      margin-bottom: 4pt;
    }
    .cta-sign { font-size: 8pt; color: #3E482A; margin-top: 4pt; }
    .pitch-box {
      padding: 7.5pt 10pt;
      background: #FCFBF8;
      border: 0.75pt solid #E5E0D5;
      border-radius: 4pt;
      margin-bottom: 7pt;
    }
    .script-box {
      padding: 6.5pt 9pt;
      border: 0.75pt solid #E5E0D5;
      border-radius: 4pt;
      background: #FFFFFF;
      margin-bottom: 5.5pt;
    }
    .script-head {
      display: flex;
      justify-content: space-between;
      gap: 8pt;
      font-size: 7.6pt;
      color: #57534E;
      margin-bottom: 2.5pt;
    }
    .script-head strong { color: #1C1917; }
    .script-text { margin: 0; font-size: 7.6pt; line-height: 1.44; color: #292524; font-style: italic; }
    .q-list { display: grid; grid-template-columns: 1fr 1fr; gap: 5.5pt 8pt; }
    .q-row { display: flex; gap: 5.5pt; align-items: flex-start; }
    .q-num {
      font-size: 7.4pt;
      font-weight: 700;
      color: #3E482A;
      font-variant-numeric: tabular-nums;
      min-width: 14pt;
      padding-top: 1pt;
    }
    .q-text { font-size: 7.5pt; font-weight: 600; color: #1C1917; line-height: 1.38; }
    .q-purpose { font-size: 7pt; color: #57534E; margin-top: 1.5pt; }
    .obj-card {
      padding: 7pt 9pt;
      border: 0.75pt solid #E5E0D5;
      border-radius: 4pt;
      background: #FCFBF8;
    }
    .obj-head { font-size: 8pt; font-weight: 700; color: #1C1917; margin-bottom: 2pt; }
    .obj-hidden { font-size: 7pt; font-weight: 600; color: #9A7422; margin-bottom: 3pt; }
    .chk-list {
      list-style: none;
      margin: 4pt 0 10pt 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 5.5pt;
    }
    .chk-list li {
      display: flex;
      gap: 6.5pt;
      align-items: flex-start;
      padding: 6pt 9pt;
      border: 0.75pt solid #ECEAE4;
      border-radius: 4pt;
      background: #FCFBF8;
      font-size: 8pt;
      color: #292524;
      line-height: 1.45;
    }
    .chk { color: #3E482A; font-weight: 700; font-size: 9pt; line-height: 1.2; }
    .sheet-footer {
      margin-top: 8pt;
      padding-top: 6pt;
      border-top: 0.75pt solid #E7E5E4;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 7.4pt;
      color: #78716C;
    }
    .footer-logo { width: 56pt; opacity: 0.85; }
  </style>
</head>
<body>
  ${clientSheets}
  ${trainingSheets}
</body>
</html>`;
}

export function printJ9SalesPlaybookA4Pdf(
  scope: J9SalesPrintScope = 'all'
): void {
  if (typeof document === 'undefined') return;

  const html = buildJ9SalesPlaybookA4PrintHtml(scope);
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

export function downloadJ9SalesPlaybookWordDoc(
  scope: J9SalesPrintScope = 'all'
): void {
  const fileName =
    scope === 'client'
      ? 'APRESENTACAO_COMERCIAL_A4_J9TEK'
      : scope === 'training'
        ? 'TREINAMENTO_VENDAS_A4_J9TEK'
        : 'KIT_COMPLETO_VENDAS_E_APRESENTACAO_A4_J9TEK';

  downloadScandinavianWordDoc({
    fileName,
    title: J9_SALES_META.title,
    subtitle: J9_SALES_META.subtitle,
    authorLine: `${J9_SALES_META.brand} · ${J9_SALES_META.author}`,
    versionLabel: J9_SALES_META.documentCode,
    markdown: buildJ9SalesPlaybookMarkdown(scope),
    fontSize: 'large',
  });
}
