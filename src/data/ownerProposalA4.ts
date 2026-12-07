import {
  OFFICIAL_DIRECTOR_NAME,
  OFFICIAL_JULIO_NAME,
} from '../utils/credentialCnhDefaults';

export interface CollectivePillar {
  symbol: string;
  role: string;
  title: string;
  detail: string;
}

export interface ProposalTimelineStep {
  phase: string;
  title: string;
  detail: string;
}

export interface ProposalEcosystemItem {
  symbol: string;
  title: string;
  summary: string;
}

export interface ProposalComparisonRow {
  area: string;
  before: string;
  after: string;
}

export interface ProposalImpactPillar {
  symbol: string;
  label: string;
  metric: string;
  detail: string;
}

export interface ProposalValuationRow {
  item: string;
  marketRange: string;
  note: string;
}

export interface ProposalOption {
  code: string;
  title: string;
  tag?: string;
  summary: string;
  values: string;
  benefit: string;
}

export interface SeasonalEngineeringRow {
  period: string;
  drivers: string;
  estimatedProfitPct: string;
  horizon: string;
  operationalNote: string;
}

export const OWNER_PROPOSAL_META = {
  documentCode: 'J9-FS-2025 · Apresentação, Boas-Vindas & Parceria',
  consecrationEpigraph:
    'Compromisso firmado na verdade, na boa-fé e na clareza — mãos limpas, medida justa e paz no coração.',
  recipientName: OFFICIAL_DIRECTOR_NAME,
  recipientRole: 'Diretor · Farofa Suburbana',
  motherName: 'Almeirinda Monteiro Lopes',
  senderName: OFFICIAL_JULIO_NAME,
  senderRole: 'Equipe de Entregas · Criador da J9 tek — Design & Soluções',
  brandName: 'Farofa Suburbana',
  developerBrand: 'J9 tek — Design & Soluções',
  editorialKicker: 'Apresentação e Boas Vindas · Mais de 4 anos de história coletiva',
  title: 'Apresentação, Boas-Vindas e o Próximo Passo do Farofa Suburbana',
  subtitle:
    'Um olhar sincero sobre quem faz a casa acontecer todos os dias — em pé de igualdade — e como a tecnologia criada sob medida devolve tempo, leveza e prosperidade para todos.',
  sealLogoPath: '/assets/cropped/seal_logo_olive_v6.webp',
  currentWeeklyPay: 'R$ 350/semana',
  currentMonthlyApprox: '≈ R$ 1.450/mês',
} as const;

export const PROPOSAL_COLLECTIVE_INTRO = {
  lead:
    'Com pouco mais de 4 anos de estrada, o Farofa Suburbana se firmou oferecendo comida de verdade, saudável, saborosa e a preço justo para pessoas que valorizam comer bem todos os dias. Nenhum negócio chega a esse patamar por acaso: ele se sustenta porque cada pessoa cumpre um papel insubstituível no equilíbrio da casa.',
  equalityNote:
    'Reconhecer o valor individual de cada um — sem hierarquia de importância humana, com igualdade e respeito — é o que transforma uma rotina corrida em um time sólido pronto para crescer com leveza.',
} as const;

export const PROPOSAL_COLLECTIVE_PILLARS: CollectivePillar[] = [
  {
    symbol: '◈',
    role: 'Raiz Gastronômica · +20 anos de cozinha',
    title: 'Almeirinda Monteiro Lopes',
    detail:
      'Mãe mineira e cozinheira experiente que já liderou diversas cozinhas ao longo de mais de duas décadas. Sua sensibilidade, mão firme e inteligência gastronômica são a alma do sabor e do cuidado que conquistam cada cliente.',
  },
  {
    symbol: '◈',
    role: 'Direção, Visão & Equilíbrio',
    title: 'Walter Lopes Viana Junior',
    detail:
      'Líder de mente pensante, disciplina natural e olhar crítico que enxergou no talento da mãe uma solução real para o bairro. Busca constantemente ideias novas, estabilidade, praticidade e progresso — e merece tempo livre para criar, descansar, estar com a família e expandir seus projetos pessoais e musicais.',
  },
  {
    symbol: '◈',
    role: 'Força Empreendedora & Gestão',
    title: 'Esposa do Diretor · Parceira de Progresso',
    detail:
      'Sua mentalidade empreendedora e presença ativa têm sido um dos pilares mais fortes da evolução do Farofa Suburbana, somando energia, organização e apoio direto tanto na cozinha quanto na administração da casa.',
  },
  {
    symbol: '◈',
    role: 'Versatilidade & Equilíbrio Diário',
    title: 'O Primo · Apoio Multifuncional',
    detail:
      'Trabalhador versátil e confiável que ajuda a manter o compasso da operação, desempenhando funções complementares essenciais exatamente nos pontos em que a rotina mais exige agilidade.',
  },
  {
    symbol: '◈',
    role: 'Ponta Final & Confiança na Rua',
    title: 'Equipe de Entregadores',
    detail:
      'Profissionais que trabalham em conjunto com sintonia e eficiência, conhecem profundamente cada rota do bairro e proximidades e entregam a refeição quentinha, com tranquilidade e respeito, no conforto da casa ou do trabalho de cada cliente.',
  },
  {
    symbol: '◈',
    role: 'Olhar Sistêmico, Tecnologia & Identidade',
    title: 'Julio Cesar Araujo Miceli · J9 tek',
    detail:
      'Somando anos de vivência prática por dentro de restaurantes (da cozinha ao bar, salão, atendimento, WhatsApp e entregas) a um olhar clínico e orgânico para criar uma plataforma completa que organiza e potencializa o trabalho de toda a equipe.',
  },
];

export const PROPOSAL_CREATOR_STORY = {
  intro:
    'Antes mesmo das entregas, construí uma base de 7 anos atuando por dentro de diversos restaurantes da Zona Sul e regiões do Rio (Urca, Ipanema, orla do Leblon, Botafogo, Jardim Botânico, Copacabana, Jockey Club na Gávea, além de NorteShopping, Taquara, Freguesia e Barra da Tijuca). Comecei como ajudante de cozinha e passei a maior parte do tempo como barman e garçom — vivenciando a integração real entre cozinha, bar, salão, cliente e caixa.',
  bridge:
    'Depois, nas entregas por plataformas, no atendimento de balcão e WhatsApp de uma casa de massas à noite e, há quase 3 anos, aqui no Farofa Suburbana, entendi na prática onde moram os gargalos invisíveis. Foi desse olhar clínico e orgânico — sempre movido por solucionar desafios reais — que nasceu a plataforma do Farofa.',
} as const;

export const PROPOSAL_ECOSYSTEM_ITEMS: ProposalEcosystemItem[] = [
  {
    symbol: '◈',
    title: 'Cardápio Digital & Pedido Inteligente',
    summary:
      'Vitrine com fotos reais, linha de marmitas H-03 e linha FAROFA SUB, escolha rápida de bebidas e porções, cálculo automático de entrega, troco e PIX — sem sobrecarregar o WhatsApp.',
  },
  {
    symbol: '◈',
    title: 'Comanda Digital & Impressão Térmica 80mm',
    summary:
      'Fila organizada em tempo real com avisos sonoros de novos pedidos e pagamentos, imprimindo comandas nítidas direto na cozinha.',
  },
  {
    symbol: '◈',
    title: 'Despacho de Entregas & Acerto de Turno',
    summary:
      'Saídas organizadas por entregador, taxas claras e fechamento transparente sem conta de cabeça no fim do expediente.',
  },
  {
    symbol: '◈',
    title: 'Insumos, Estoque & Conversor de Unidades',
    summary:
      'Contagem limpa com edição concentrada, conversão automática entre kg, g, L, ml e embalagens, gerando lista de compras pronta no WhatsApp ou 80mm.',
  },
  {
    symbol: '◈',
    title: 'Painel Financeiro, Gráficos & Margem',
    summary:
      'Visão objetiva de faturamento, custos, rentabilidade por prato e simulador visual de ganho por volume de pedidos e tempo salvo.',
  },
  {
    symbol: '◈',
    title: 'Equipe, Plano de Carreira & Credenciais QR',
    summary:
      'Cadastro organizado da equipe com linha do tempo de evolução profissional, emissão de crachás HD verificáveis por QR Code e impressão em lote A4.',
  },
  {
    symbol: '◈',
    title: 'Kit de Divulgação, Uniformes & Copos Oficiais',
    summary:
      'Galeria pronta de artes, gerador de cartazes diários, uniformes polo nas 4 cores da marca, linha de copos de suco e guia de fornecedores MEI/CNPJ.',
  },
  {
    symbol: '◈',
    title: 'Identidade Visual & Leitura Confortável',
    summary:
      'Selo circular oficial, tipografia autoral e paleta acolhedora pensada para transmitir simplicidade, qualidade e confiança ao cliente.',
  },
];

export const PROPOSAL_COMPARISON_ROWS: ProposalComparisonRow[] = [
  {
    area: 'Atendimento no WhatsApp',
    before: 'Responder um por um no horário de pico, somar valores e confirmar endereço manualmente.',
    after: 'Cliente monta o pedido pelo link visual e tudo chega pronto, conferido e padronizado.',
  },
  {
    area: 'Erros e esquecimentos',
    before: 'Risco frequente de item esquecido, observação perdida ou atraso na resposta.',
    after: 'Comanda digital clara e impressão térmica 80mm organizada direto para a cozinha.',
  },
  {
    area: 'Compras e insumos',
    before: 'Anotações soltas no papel, falta inesperada de ingrediente ou compra duplicada.',
    after: 'Contagem simples com alerta de mínimo e lista de compras pronta em um toque.',
  },
  {
    area: 'Margem e independência',
    before: 'Comissões altas de plataformas externas reduzindo o ganho de cada marmita.',
    after: 'Canal próprio da casa com 0% de comissão, fortalecendo a relação direta com o cliente.',
  },
  {
    area: 'Tempo e qualidade de vida',
    before: 'Mente ocupada apagando incêndios manuais, sobrando pouco espaço para criar e descansar.',
    after: 'Operação fluida e previsível — devolvendo tempo para família, ideias, música e novos projetos.',
  },
];

export const PROPOSAL_AWARENESS_PILLARS: ProposalImpactPillar[] = [
  {
    symbol: '◷',
    label: 'Tempo devolvido',
    metric: '45 a 90 h / mês',
    detail:
      'Horas preciosas liberadas todos os meses sem digitar cardápio, somar troco no WhatsApp ou refazer listas de compras manualmente.',
  },
  {
    symbol: '✓',
    label: 'Assertividade & calma',
    metric: 'Erro quase zero',
    detail:
      'Fim dos esquecimentos no horário de pico, menos desgaste na cozinha e mais tranquilidade para quem administra e para quem entrega.',
  },
  {
    symbol: '↗',
    label: 'Conversão & crescimento',
    metric: 'Canal próprio · 0% taxa',
    detail:
      'Vitrine bonita com fotos reais estimula bebidas, sucos naturais e porções em um toque, aumentando o pedido médio sem dividir margem com terceiros.',
  },
  {
    symbol: '✦',
    label: 'Liberdade & evolução',
    metric: 'Espaço para viver e criar',
    detail:
      'Devolve fôlego mental para pensar o futuro do Farofa Suburbana, curtir a família, tocar novos projetos pessoais e desfrutar as coisas boas da vida.',
  },
];

export const PROPOSAL_LIGHT_MERIT_NOTE = {
  title: 'Uma pausa leve e sincera sobre mérito e frutos',
  body:
    'Quando a cozinha acerta o tempero, o cliente volta; quando a entrega chega quentinha no horário, a confiança cresce; e quando um sistema inteiro é desenhado sob medida para organizar a casa, economizar horas do dia e ampliar o faturamento, ele trabalha em silêncio por todos — sem tirar folga e sem cobrar comissão de aplicativo.',
  humorousClosing:
    'Brincadeiras à parte, um aplicativo que atende, soma, imprime na cozinha, organiza o estoque e ainda deixa o dono com tempo livre quase merece um prato feito todo dia — mas, falando com transparência e amizade, o mais justo é que quem construiu essa ponte também participe de forma leve e proporcional dos frutos que ela gerar. Por isso, deixei os frutos estimados e caminhos de parceria em uma folha separada, para conversarmos com total calma no momento certo.',
} as const;

export const PROPOSAL_SEASONAL_ENGINEERING_SUMMARY = {
  locality: 'Jacarezinho · Av. Dom Hélder Câmara, 1501 (corredor comercial e residencial da Zona Norte/RJ)',
  baselineVolume: '35 a 45 pedidos/dia (~910 a 1.170 pedidos/mês) · ticket médio R$ 34 a R$ 38',
  projectedNetProfitRange: '26% a 34% de margem líquida estimada (frente a 18%–22% sem canal próprio)',
  paybackWindow: '30 a 60 dias para retorno pleno do app; 90 a 180 dias para financiar uniformes, copos e linha FAROFA SUB sem dívida',
  note: 'Cálculo construído com engenharia sazonal cruzando nosso cardápio (marmitas H-03 + linha FAROFA SUB + sucos naturais), plano de carreira da equipe, calendário de feriados do Rio de Janeiro e a curva real de pedidos do bairro.',
} as const;

export const PROPOSAL_SEASONAL_ENGINEERING_ROWS: SeasonalEngineeringRow[] = [
  {
    period: 'Ciclo 1 · Dias Úteis & Virada de Mês (5º ao 20º dia)',
    drivers: 'Folha paga, comércio ativo na Dom Hélder Câmara, obras e escolas próximas',
    estimatedProfitPct: '27% a 31% lucro líq.',
    horizon: 'Meses 1 a 2 (30–60 dias)',
    operationalNote:
      'Migração de pedidos repetidos do WhatsApp e apps externos para o canal próprio (0% taxa) gera reserva imediata para caixa e início dos uniformes.',
  },
  {
    period: 'Ciclo 2 · Verão Carioca, Calor Forte & Carnaval (Dez–Mar)',
    drivers: 'Alta procura por sucos naturais gelados (margem ~60%) e lanches leves FAROFA SUB',
    estimatedProfitPct: '30% a 35% lucro líq.',
    horizon: 'Meses 3 a 5 (90–150 dias)',
    operationalNote:
      'Combos SUB URBANO + Suco Natural no copo oficial elevam o ticket médio em +22% a +30%, custeando copos personalizados, selos e sacolas kraft.',
  },
  {
    period: 'Ciclo 3 · Feriados Prolongados, Chuvas & Meio de Ano (Abr–Ago)',
    drivers: 'Dias das Mães, Tiradentes, São Jorge (RJ), Corpus Christi e dias chuvosos',
    estimatedProfitPct: '24% a 28% lucro líq.',
    horizon: 'Meses 6 a 9 (180–270 dias)',
    operationalNote:
      'Queda pontual no balcão é compensada por delivery direto sem comissão + combos família e cupons de horário calmo, mantendo margem saudável e metas de carreira.',
  },
  {
    period: 'Ciclo 4 · 13º Salário, Comércio Aquecido & Fim de Ano (Set–Dez)',
    drivers: 'Semana da Pátria, Consciência Negra (RJ), 13º salário e confraternizações locais',
    estimatedProfitPct: '31% a 36% lucro líq.',
    horizon: 'Meses 10 a 12 (270–365 dias)',
    operationalNote:
      'Pico anual (+28% a +40% de volume) consolidando o plano de carreira da equipe, faixas de fachada e reserva estratégica para expansão da casa.',
  },
];

export const PROPOSAL_VALUATION_ROWS: ProposalValuationRow[] = [
  {
    item: 'Sistema sob medida completo (cardápio + comanda 80mm + entregas + estoque + financeiro)',
    marketRange: 'R$ 8.000 a R$ 18.000',
    note: 'Valor único de mercado em agência ou desenvolvedor autônomo',
  },
  {
    item: 'Identidade visual integrada (selo, crachás QR, kit de divulgação, copos e linha de uniformes)',
    marketRange: 'R$ 1.500 a R$ 3.500',
    note: 'Pacote de design e direção visual sob medida',
  },
  {
    item: 'Assinaturas separadas de mercado (cardápio + PDV + estoque + artes)',
    marketRange: 'R$ 250 a R$ 550 / mês',
    note: 'Custo recorrente fixo, sem personalização exclusiva da casa',
  },
  {
    item: 'Suporte técnico contínuo, atualizações de cardápio e evolução do sistema',
    marketRange: 'R$ 300 a R$ 600 / mês',
    note: 'Acompanhamento mensal dedicado de tecnologia',
  },
];

export const PROPOSAL_RECOGNITION_OPTIONS: ProposalOption[] = [
  {
    code: 'Opção A',
    title: 'Participação nos Resultados ("Royalties" da Plataforma)',
    tag: 'Justo e proporcional ao crescimento',
    summary:
      'A remuneração acompanha diretamente o resultado real gerado pelo aplicativo: quando o Farofa vende mais pelo canal próprio, o reconhecimento cresce junto — sem pesar nos meses mais calmos.',
    values: 'Base leve de manutenção (R$ 150 a R$ 250/mês) + 2% a 3% sobre pedidos concluídos no app (ou R$ 0,60 a R$ 1,00 por pedido)',
    benefit:
      'Risco mínimo para o caixa e alinhamento total: o sistema se paga sozinho com a economia de comissões e aumento de ticket.',
  },
  {
    code: 'Opção B',
    title: 'Evolução de Papel na Casa (Adicional Fixo)',
    tag: 'Simples e previsível',
    summary:
      'Mantenho minha atuação atual nas entregas (R$ 350/semana) somada a um adicional fixo pela gestão contínua do aplicativo, atualizações de cardápio, artes e melhorias.',
    values: 'R$ 350/sem (entregas) + R$ 150 a R$ 250/sem (tecnologia & gestão) · Total R$ 500 a R$ 600/sem',
    benefit:
      'Valor fixo previsível sem desembolso alto de entrada, mantendo um parceiro interno dedicado ao sistema.',
  },
  {
    code: 'Opção C',
    title: 'Implantação Parcelada + Manutenção de Parceiro',
    summary:
      'Reconhecimento pelo projeto completo em condição especial de casa-parceira (muito abaixo do mercado) somado a uma mensalidade fixa simples de suporte.',
    values: 'Implantação R$ 2.000 a R$ 3.500 (ex.: 4x a 6x) + R$ 250 a R$ 400/mês de manutenção',
    benefit:
      'Separa com total clareza a criação tecnológica da rotina de entregas.',
  },
  {
    code: 'Opção D',
    title: 'Teste Assistido de 30 Dias (Risco Zero)',
    summary:
      'Rodamos a plataforma ao vivo durante 30 dias medindo juntos pedidos recebidos, tempo economizado no WhatsApp e retorno real — escolhendo depois, com números na mão, a Opção A, B ou C.',
    values: '30 dias de acompanhamento real · Decisão tranquila após resultados comprovados',
    benefit:
      'Zero pressão: os próprios resultados da casa mostram o caminho mais justo para ambos.',
  },
];

export const PROPOSAL_COVENANT_BLESSING = {
  title: 'Fundamento deste Acordo — Verdade, Medida Justa & Clareza',
  body:
    'Este compromisso nasce da boa-fé, da gratidão e do trabalho honesto. É guiado pela pureza de propósito — transparência nas palavras, medida justa para quem cria e para quem empreende, integridade no serviço diário e prosperidade serena sobre o fruto do trabalho do Farofa Suburbana e da J9 tek.',
  footerDedication: 'Verdade, medida justa e clareza · Farofa Suburbana & J9 tek',
} as const;

export const PROPOSAL_IP_NOTE =
  'Com total transparência: o Farofa Suburbana conta com condição especial de casa-parceira, personalização dedicada e prioridade nas melhorias. A tecnologia-base, o código-fonte e a assinatura J9 tek — Design & Soluções permanecem como criação autoral de Julio Cesar Araujo Miceli, permitindo que o sistema siga evoluindo com segurança.';

export const PROPOSAL_CLOSING_INVITE =
  'Sem pressa e sem cobrança: o convite é reservar 15 minutos tranquilos para abrirmos o aplicativo lado a lado, fazermos um pedido de demonstração ao vivo e escolhermos juntos o formato mais leve, justo e próspero para o Farofa Suburbana.';

export function buildOwnerProposalMarkdown(includeFinancialSheet = true): string {
  const collectiveMd = PROPOSAL_COLLECTIVE_PILLARS.map(
    (p) => `- **${p.symbol} ${p.title} (${p.role}):** ${p.detail}`
  ).join('\n');

  const ecosystemMd = PROPOSAL_ECOSYSTEM_ITEMS.map(
    (item) => `- **${item.symbol} ${item.title}:** ${item.summary}`
  ).join('\n');

  const comparisonMd = [
    '| Frente da operação | Como era antes | Como fica com a plataforma |',
    '| :--- | :--- | :--- |',
    ...PROPOSAL_COMPARISON_ROWS.map(
      (row) => `| **${row.area}** | ${row.before} | ${row.after} |`
    ),
  ].join('\n');

  const awarenessMd = PROPOSAL_AWARENESS_PILLARS.map(
    (p) => `- **${p.symbol} ${p.label} (${p.metric}):** ${p.detail}`
  ).join('\n');

  const part1 = `# ${OWNER_PROPOSAL_META.title}

> *✦ ${OWNER_PROPOSAL_META.consecrationEpigraph}*

**Para:** ${OWNER_PROPOSAL_META.recipientName} (${OWNER_PROPOSAL_META.recipientRole})  
**De:** ${OWNER_PROPOSAL_META.senderName} (${OWNER_PROPOSAL_META.senderRole})  
**Referência:** ${OWNER_PROPOSAL_META.documentCode}

---

## Parte I — Apresentação e Boas Vindas (Reconhecimento Coletivo)

### 1. O Valor Individual e Coletivo no Farofa Suburbana

${PROPOSAL_COLLECTIVE_INTRO.lead}

> *${PROPOSAL_COLLECTIVE_INTRO.equalityNote}*

${collectiveMd}

---

### 2. O Olhar Clínico de Quem Viveu a Operação por Dentro

${PROPOSAL_CREATOR_STORY.intro}

${PROPOSAL_CREATOR_STORY.bridge}

### 3. Ecossistema Entregue (Sistema + Arte + Identidade)

${ecosystemMd}

### 4. A Virada no Dia a Dia (Antes × Depois)

${comparisonMd}

---

### 5. O Que a Plataforma Devolve para a Casa e para Quem Lidera

${awarenessMd}

### 6. ${PROPOSAL_LIGHT_MERIT_NOTE.title}

${PROPOSAL_LIGHT_MERIT_NOTE.body}

> *${PROPOSAL_LIGHT_MERIT_NOTE.humorousClosing}*
`;

  if (!includeFinancialSheet) {
    return part1;
  }

  const seasonalMd = [
    '| Época / Feriados (RJ) | Motores de Demanda | Lucro Líq. Estimado | Prazo / Janela | Reflexo no Caixa & Carreira |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...PROPOSAL_SEASONAL_ENGINEERING_ROWS.map(
      (row) =>
        `| **${row.period}** | ${row.drivers} | **${row.estimatedProfitPct}** | ${row.horizon} | ${row.operationalNote} |`
    ),
  ].join('\n');

  const valuationMd = [
    '| Referência de entrega | Faixa de mercado | Observação |',
    '| :--- | :--- | :--- |',
    ...PROPOSAL_VALUATION_ROWS.map(
      (row) => `| **${row.item}** | ${row.marketRange} | ${row.note} |`
    ),
  ].join('\n');

  const optionsMd = PROPOSAL_RECOGNITION_OPTIONS.map(
    (opt) =>
      `#### ${opt.code} — ${opt.title}${opt.tag ? ` (${opt.tag})` : ''}\n${opt.summary}\n\n- **Referência sugerida:** ${opt.values}\n- **Por que funciona:** ${opt.benefit}`
  ).join('\n\n');

  return `${part1}

---

## Parte II — Frutos e Importância: Engenharia Sazonal, Mérito & Participação

### Engenharia Sazonal: Estimativa de Lucro (%) & Prazo Real

- **Localidade:** ${PROPOSAL_SEASONAL_ENGINEERING_SUMMARY.locality}
- **Base atual:** ${PROPOSAL_SEASONAL_ENGINEERING_SUMMARY.baselineVolume}
- **Lucro líquido estimado:** ${PROPOSAL_SEASONAL_ENGINEERING_SUMMARY.projectedNetProfitRange}
- **Horizonte de retorno:** ${PROPOSAL_SEASONAL_ENGINEERING_SUMMARY.paybackWindow}

${seasonalMd}

### Referência de Mercado × Realidade Atual da Casa

${valuationMd}

> **Transparência sobre minha realidade atual:** hoje recebo **${OWNER_PROPOSAL_META.currentWeeklyPay}** (${OWNER_PROPOSAL_META.currentMonthlyApprox}) atuando nas entregas. Todo este sistema, a identidade visual, os crachás, os uniformes, a linha de copos e as ferramentas de gestão foram criados por iniciativa própria, pensando no progresso coletivo do Farofa Suburbana.

### Caminhos Justos de Reconhecimento (Incluindo Participação / "Royalties")

${optionsMd}

### Clareza sobre Autoria & Parceria

${PROPOSAL_IP_NOTE}

### ${PROPOSAL_COVENANT_BLESSING.title}

${PROPOSAL_COVENANT_BLESSING.body}

### Próximo Passo

${PROPOSAL_CLOSING_INVITE}

---

**${OWNER_PROPOSAL_META.senderName}** — ${OWNER_PROPOSAL_META.developerBrand}  
**${OWNER_PROPOSAL_META.recipientName}** — ${OWNER_PROPOSAL_META.recipientRole}  
*${PROPOSAL_COVENANT_BLESSING.footerDedication}*
`;
}
