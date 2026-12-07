import { DEVELOPER_BRAND_FULL, DEVELOPER_NAME } from './developer';

export interface SalesPillar {
  code: string;
  title: string;
  metric: string;
  detail: string;
}

export interface SalesBeforeAfterRow {
  dimension: string;
  before: string;
  after: string;
  impact: string;
}

export interface SalesProfitLever {
  title: string;
  range: string;
  explanation: string;
  example: string;
}

export interface SalesSegmentRow {
  segment: string;
  examples: string;
  coreGain: string;
  keyModules: string;
}

export interface SalesEcosystemModule {
  code: string;
  title: string;
  forFood: string;
  forRetail: string;
}

export interface SalesCommercialTier {
  code: string;
  name: string;
  profile: string;
  structure: string;
  whyItWorks: string;
}

export interface SalesDiagnosticQuestion {
  number: string;
  question: string;
  purpose: string;
}

export interface SalesObjectionItem {
  objection: string;
  hiddenConcern: string;
  calmResponse: string;
}

export interface SalesApproachScript {
  channel: string;
  situation: string;
  script: string;
}

export interface SalesPricingBand {
  tier: string;
  clientType: string;
  setupRange: string;
  monthlyRange: string;
  dailyAnchor: string;
}

export const J9_SALES_META = {
  brand: DEVELOPER_BRAND_FULL,
  author: DEVELOPER_NAME,
  role: 'Arquiteto de Produtos, Design & Soluções Digitais Sob Medida',
  documentCode: 'J9-COMERCIAL-A4 · Edição Escandinava',
  epigraph:
    'Tecnologia desenhada por quem conhece a pressa do balcão, o peso da cozinha e o valor de cada cliente que entra pela porta.',
  title: 'Tecnologia Sob Medida que Devolve Tempo, Protege o Lucro e Eleva a Sua Marca',
  subtitle:
    'Dissertação executiva sobre como aplicativos próprios, design de marca e organização inteligente transformam negócios de alimentação e lojas de produtos em operações mais lucrativas, serenas e independentes.',
} as const;

export const J9_JOURNEY_ESSAY = {
  lead:
    'A maioria dos softwares vendidos para restaurantes e comércios nasce em escritórios fechados, criados por pessoas que nunca enfrentaram um salão lotado ao meio-dia, nunca fecharam um caixa com fila no balcão e nunca perderam uma venda porque o WhatsApp travou de mensagens.',
  story:
    'A J9 tek — Design & Soluções nasceu exatamente do caminho oposto. São mais de 7 anos de vivência real por dentro de restaurantes exigentes da Zona Sul e diversas regiões do Rio de Janeiro — Urca, Ipanema, orla do Leblon, Botafogo, Jardim Botânico, Copacabana, Jockey Club na Gávea, NorteShopping, Taquara, Freguesia e Barra da Tijuca — começando como ajudante de cozinha e atuando longos anos como barman e garçom. Somam-se a isso a rotina intensa de atendimento noturno de balcão e WhatsApp em casa de massas e quase 3 anos na linha de frente de entregas e operação completa no Farofa Suburbana.',
  conclusion:
    'Esse olhar clínico e orgânico permite enxergar os gargalos invisíveis onde o dinheiro vaza e onde o dono perde saúde e tempo. O resultado não é um "site genérico" nem um sistema engessado: é um ecossistema vivo, bonito, leve no celular e moldado exatamente para o ritmo real da sua loja.',
} as const;

export const J9_CORE_PILLARS: SalesPillar[] = [
  {
    code: '01',
    title: 'Tempo Devolvido & Paz Mental',
    metric: '45 a 90 h / mês livres',
    detail:
      'Fim do trabalho repetitivo de enviar foto por foto, digitar preço, somar troco e conferir endereço no WhatsApp. O pedido chega estruturado, pronto para separar ou produzir.',
  },
  {
    code: '02',
    title: 'Lucro Protegido (0% de Comissão)',
    metric: '+12% a +27% preservados',
    detail:
      'Enquanto marketplaces e apps terceiros retêm até 27% de cada venda e escondem o contato do cliente, o seu aplicativo próprio mantém 100% da margem e da base de clientes nas suas mãos.',
  },
  {
    code: '03',
    title: 'Corte Real de Erros & Desperdícios',
    metric: '3% a 6% de receita salva',
    detail:
      'Pedidos padronizados, alertas de estoque mínimo, conferência clara de pagamento/PIX e comandas nítidas eliminam esquecimentos, troco errado, compras duplicadas e devoluções.',
  },
  {
    code: '04',
    title: 'Marca Forte & Experiência Memorável',
    metric: '+14% a +24% no ticket médio',
    detail:
      'Vitrine fotográfica de alto nível, identidade visual coesa (selo, artes, QR Code, uniformes e embalagens) despertam desejo imediato e incentivam combos e itens adicionais em um toque.',
  },
];

export const J9_BEFORE_AFTER_ROWS: SalesBeforeAfterRow[] = [
  {
    dimension: 'Atendimento & Vendas',
    before:
      'Responder cliente por cliente no WhatsApp no horário de pico, perder vendas por demora e digitar totais na calculadora.',
    after:
      'Cliente escolhe no catálogo/cardápio visual em segundos, já calcula taxa de entrega, escolhe PIX ou troco e envia o pedido pronto.',
    impact: 'Até 5× mais pedidos atendidos sem contratar atendente extra',
  },
  {
    dimension: 'Comissões & Margem',
    before:
      'Dependência de plataformas externas cobrando de 12% a 27% por venda, esmagando o lucro líquido no fim do mês.',
    after:
      'Canal próprio instalado na tela inicial do cliente (PWA gratuito) com 0% de comissão por pedido e cupons diretos de recompra.',
    impact: 'Aumento direto de 8 a 12 pontos percentuais na margem líquida',
  },
  {
    dimension: 'Erros, Troco & Retrabalho',
    before:
      'Item esquecido, tamanho ou sabor trocado, observação perdida no áudio do WhatsApp e prejuízo com reenvio de entrega.',
    after:
      'Pedido chega discriminado em tela organizada e imprime em térmica 80mm com destaque de observações e conferência de pagamento.',
    impact: 'Queda drástica de reclamações, estornos e desperdício',
  },
  {
    dimension: 'Estoque & Compras',
    before:
      'Descobrir no meio do expediente que acabou embalagem, produto campeão ou ingrediente — ou comprar em excesso e perder validade.',
    after:
      'Controle simples por unidade, pausa em 1 toque de itens esgotados e lista de compras automática pronta para o WhatsApp.',
    impact: 'Menos dinheiro parado em prateleira e zero ruptura inesperada',
  },
  {
    dimension: 'Controle Financeiro',
    before:
      'Misturar faturamento bruto com lucro real, sem enxergar quais produtos dão margem e quais só dão trabalho.',
    after:
      'Painel limpo de vendas diárias, despesas, margem por item e visão sazonal para planejar compras, feriados e expansão.',
    impact: 'Decisões baseadas em números reais, sem planilhas complexas',
  },
  {
    dimension: 'Vida do Empreendedor',
    before:
      'Dono preso apagando incêndio 12 horas por dia, sem fôlego para criar novidades, cuidar da família ou descansar.',
    after:
      'Processos claros que rodam com a equipe, credenciais organizadas e liberdade real para liderar e expandir o negócio.',
    impact: 'Negócio sustentável que cresce sem esgotar quem criou',
  },
];

export const J9_PROFIT_LEVERS: SalesProfitLever[] = [
  {
    title: '1. Economia de Comissões (Canal Próprio 0%)',
    range: 'R$ 1.200 a R$ 4.500 / mês',
    explanation:
      'Migrar apenas 35% a 50% dos clientes recorrentes de apps intermediários (18% a 27% de taxa) para o seu link próprio com QR Code na sacola devolve margem pura direto ao caixa.',
    example:
      'Em uma operação de R$ 35.000/mês migrando 40% das vendas de taxa 20%: R$ 2.800/mês salvos (R$ 33.600/ano).',
  },
  {
    title: '2. Elevação do Ticket Médio (Vitrine Visual + Combos)',
    range: '+14% a +24% por pedido',
    explanation:
      'No texto frio do WhatsApp o cliente compra só o básico. Na vitrine fotográfica com bebidas, complementos, kits e adicionais em um toque, o cérebro decide pelo apetite visual.',
    example:
      'Subir o ticket médio de R$ 38 para R$ 44 em 35 vendas/dia gera +R$ 5.460/mês extras de faturamento com a mesma estrutura.',
  },
  {
    title: '3. Corte de Vazamentos & Riscos Operacionais',
    range: '3% a 6% de receita recuperada',
    explanation:
      'Cada pedido errado custa duas vezes: o produto perdido, a nova entrega e a confiança do cliente. Padronizar endereço, taxa por bairro, estoque e pagamento seca esse vazamento silencioso.',
    example:
      'Evitar apenas 2 erros por dia de R$ 40 economiza R$ 2.080/mês em perdas diretas de mercadoria e frete.',
  },
  {
    title: '4. Velocidade de Retorno (Payback) & Engenharia Sazonal',
    range: 'Retorno em 30 a 60 dias',
    explanation:
      'Com cupons estratégicos para horários calmos, combos de verão/datas comemorativas e campanhas prontas de WhatsApp, o sistema se paga ainda nos primeiros meses e financia melhorias da marca.',
    example:
      '1 a 2 vendas extras por dia ou 3 vendas migradas de app terceiro já cobrem integralmente a mensalidade da plataforma.',
  },
];

export const J9_ECOSYSTEM_MODULES: SalesEcosystemModule[] = [
  {
    code: 'M1',
    title: 'Vitrine Digital & App Instalável (PWA)',
    forFood: 'Cardápio fotográfico, combos, prato do dia, bebidas e adicionais em 1 toque.',
    forRetail: 'Catálogo por categoria, variações (tamanho/cor), kits promocionais e destaque de lançamentos.',
  },
  {
    code: 'M2',
    title: 'Pedidos Inteligentes & Impressão 80mm',
    forFood: 'Comanda clara para cozinha/chapa, tempo real, alerta sonoro e impressão térmica sem erro.',
    forRetail: 'Separação rápida no balcão/estoque, etiqueta de pedido, conferência de itens e comprovante.',
  },
  {
    code: 'M3',
    title: 'Entregas, Taxas por Bairro & Motoboys',
    forFood: 'Cálculo automático por bairro/rua, fila de despacho e fechamento transparente de turno.',
    forRetail: 'Entrega local expressa no bairro ou retirada na loja com aviso automático no WhatsApp.',
  },
  {
    code: 'M4',
    title: 'Estoque, Insumos & Pausa Rápida',
    forFood: 'Controle de ingredientes/embalagens com conversor (kg/g/L/un) e pausa instantânea de prato esgotado.',
    forRetail: 'Saldo por produto, alerta de mínimo crítico para reposição e ocultação automática do que acabou.',
  },
  {
    code: 'M5',
    title: 'Financeiro, Margem & Visão Sazonal',
    forFood: 'Faturamento diário, ficha técnica, CMV, lucro por prato e leitura de horários de pico.',
    forRetail: 'Fluxo de caixa simples, margem por produto, curva ABC dos campeões de venda e metas mensais.',
  },
  {
    code: 'M6',
    title: 'Design, Kit de Divulgação & Identidade',
    forFood: 'Selo da marca, artes de Status/Feed, QR Code para sacola, uniformes e linha de copos/embalagens.',
    forRetail: 'Identidade visual limpa, cartões digitais, QR Code de vitrine/balcão, cupons e campanhas sazonais.',
  },
];

export const J9_SEGMENT_ADAPTATIONS: SalesSegmentRow[] = [
  {
    segment: 'Gastronomia Popular & Delivery',
    examples: 'Marmitarias, restaurantes, hamburguerias, pizzarias, açaí, churrasquinhos, padarias e cafés',
    coreGain: 'Fim do caos no WhatsApp às 12h/20h, 0% comissão sobre clientes fiéis e upsell automático de bebidas.',
    keyModules: 'Cardápio H-03/Combos · Comanda 80mm · Taxas por bairro · Estoque de insumos',
  },
  {
    segment: 'Lojas de Produtos & Comércio Local',
    examples: 'Roupas, calçados, cosméticos, mercadinhos, hortifrútis, pet shops, papelarias e distribuidoras',
    coreGain: 'Catálogo vivo 24h sem precisar responder "quanto custa?" o dia todo, controle de estoque e retirada rápida.',
    keyModules: 'Catálogo com fotos · Carrinho PIX/Cartão · Lista de reposição · Cupons VIP',
  },
  {
    segment: 'Marcas Autorais & Negócios em Expansão',
    examples: 'Docerias artesanais, empórios, marcas próprias, kits presenteáveis e lojas de bairro com ambição de rede',
    coreGain: 'Posicionamento visual de marca grande (app próprio + identidade + embalagens) com custo de pequeno porte.',
    keyModules: 'Design completo · Identidade + Uniformes · Plano de carreira · Métricas de recompra',
  },
];

export const J9_COMMERCIAL_TIERS: SalesCommercialTier[] = [
  {
    code: 'Formato 01',
    name: 'Licença Mensal Acessível (SaaS Sob Medida)',
    profile: 'Ideal para quem quer começar rápido sem desembolso alto de entrada.',
    structure: 'Personalização inicial reduzida + mensalidade fixa com hospedagem, suporte e atualizações.',
    whyItWorks: 'Fluxo de caixa leve: o próprio app se paga nas primeiras semanas com economia de taxas e aumento de vendas.',
  },
  {
    code: 'Formato 02',
    name: 'Projeto Completo + Manutenção Dedicada',
    profile: 'Ideal para marcas estruturadas que desejam pacote completo (App + Identidade + Kit de Divulgação).',
    structure: 'Implantação parcelada (ex.: 3x a 6x) + plano mensal leve de acompanhamento e melhorias.',
    whyItWorks: 'Entrega presença digital e visual de nível profissional por uma fração do preço de agências tradicionais.',
  },
  {
    code: 'Formato 03',
    name: 'Parceria Híbrida / Teste Assistido (Risco Zero)',
    profile: 'Ideal para operações com alto potencial que preferem validar resultados na prática.',
    structure: 'Base mensal reduzida + pequena participação por pedido concluído no app (ou piloto assistido de 15–30 dias).',
    whyItWorks: 'Alinhamento total: a J9 tek cresce junto quando a loja vende mais pelo canal próprio.',
  },
];

// ============================================================================
// PARTE II — TREINAMENTO PESSOAL DE VENDAS J9 TEK (PRIVADO DO DESENVOLVEDOR)
// ============================================================================

export const J9_POSITIONING_MANIFESTO = {
  goldenRule:
    'Nunca comece vendendo "código", "React", "Firebase" ou "aplicativo". O dono de restaurante ou loja não acorda querendo tecnologia — ele acorda querendo vender mais, errar menos, pagar menos taxa e ter paz na cabeça.',
  identityPitch:
    '"Eu sou o Julio, da J9 tek. Antes de criar sistemas e design, eu trabalhei mais de 7 anos dentro de restaurantes e quase 3 anos na linha de frente de entregas e balcão. Por isso eu não vendo sistema engessado: eu monto o canal próprio da sua loja — bonito, leve e sob medida — pra você parar de perder venda no WhatsApp, parar de dar até 27% pra aplicativo terceiro e fechar o dia com tudo organizado."',
  proofAsset:
    'Sua maior arma de venda já está pronta no seu bolso: o app completo do Farofa Suburbana funcionando ao vivo no celular. Em 2 minutos mostrando um pedido real caindo com som, impressão 80mm, estoque e artes prontas, o cliente enxerga na hora que você entrega algo real e de alto nível.',
} as const;

export const J9_APPROACH_SCRIPTS: SalesApproachScript[] = [
  {
    channel: 'Presencial (Balcão / Visita Local)',
    situation: 'Horário calmo (antes das 11h ou entre 15h e 17h30 — NUNCA no pico!).',
    script:
      '"Boa tarde! Sou daqui da região e acompanho o trabalho de vocês — parabéns pelo movimento. Eu desenvolvo aplicativos próprios e identidade visual sob medida para restaurantes e lojas daqui, exatamente pra tirar o peso do WhatsApp no horário de pico e zerar comissão de app terceiro. Posso te mostrar em 2 minutos no meu celular um sistema real que eu criei e já roda em operação? Sem compromisso nenhum."',
  },
  {
    channel: 'WhatsApp / Direct (Primeiro Contato)',
    situation: 'Após observar o Instagram ou testar pedir pelo WhatsApp da loja.',
    script:
      '"Olá [Nome], tudo bem? Vi o trabalho da [Nome da Loja] e achei excelente a qualidade dos produtos. Notei que hoje o cliente ainda precisa aguardar resposta manual no WhatsApp (ou paga mais caro nos apps). Eu sou o Julio, da J9 tek — vivi 10 anos por dentro de operação de atendimento e entregas, e hoje crio o aplicativo próprio + kit visual de lojas e marcas de alimentos (com 0% de comissão por venda). Posso te mandar um vídeo curto de 1 minuto ou um link de demonstração pra você testar como ficaria na sua marca?"',
  },
  {
    channel: 'Reunião de 15 Minutos (Estrutura Vencedora)',
    situation: 'Apresentação calma com o dono/sócio (mesa ou chamada de vídeo).',
    script:
      'Min 1–4: Ouvir a rotina dele usando as 6 perguntas diagnósticas (deixe ele falar 70% do tempo). Min 5–9: Fazer 1 pedido ao vivo no celular mostrando a facilidade para o cliente e o painel organizado para o dono. Min 10–13: Calcular juntos no papel quanto ele economiza em taxas/erros por mês. Min 14–15: Apresentar 2 opções claras (Mensal ou Implantação + Suporte) e oferecer o próximo passo leve (piloto/personalização inicial).',
  },
];

export const J9_DIAGNOSTIC_QUESTIONS: SalesDiagnosticQuestion[] = [
  {
    number: '01',
    question: 'Hoje, no seu horário de maior movimento, quantas mensagens ficam sem resposta ou demoram mais de 5 minutos no WhatsApp?',
    purpose: 'Revela vendas perdidas silenciosamente por lentidão no atendimento manual.',
  },
  {
    number: '02',
    question: 'Quanto por mês você estima que deixa em taxas de aplicativos terceiros ou maquininhas sem fidelizar o cliente no seu próprio canal?',
    purpose: 'Cria a âncora financeira: se ele paga R$ 2.500/mês de taxa, um app de R$ 290/mês parece minúsculo.',
  },
  {
    number: '03',
    question: 'Quantas vezes na semana acontece algum erro de pedido, item esquecido, troco errado ou falta de produto sem avisar o cliente?',
    purpose: 'Traz à tona o estresse emocional e o custo oculto de retrabalho e reclamações.',
  },
  {
    number: '04',
    question: 'Se hoje você precisar sair da loja por 3 dias para descansar ou resolver algo da família, a operação continua organizada do mesmo jeito?',
    purpose: 'Toca no maior desejo do dono: liberdade, previsibilidade e qualidade de vida.',
  },
  {
    number: '05',
    question: 'Você sabe exatamente hoje qual produto traz mais lucro líquido no bolso e quantas horas por mês gasta organizando lista de compras e fechamento?',
    purpose: 'Abre espaço natural para mostrar o painel financeiro e o estoque inteligente.',
  },
  {
    number: '06',
    question: 'Se eu te entregasse o aplicativo com a cara da sua marca, sem taxa por venda e pronto para seus clientes pedirem em 3 cliques, quanto isso valeria para a sua paz no mês?',
    purpose: 'Faz o próprio cliente verbalizar o valor antes de você apresentar os formatos.',
  },
];

export const J9_OBJECTIONS_MAP: SalesObjectionItem[] = [
  {
    objection: '"Já vendo bem pelo WhatsApp, não preciso de app agora."',
    hiddenConcern: 'Medo de mudar uma rotina que já conhece e dar trabalho extra.',
    calmResponse:
      '"Perfeito — o aplicativo não substitui o seu WhatsApp, ele turbina o WhatsApp. Em vez de responder 40 perguntas iguais de preço e foto, você envia um único link bonito. O cliente escolhe tudo com foto, já calcula o frete e o pedido chega pronto no seu painel e no WhatsApp. Você atende o dobro com metade do cansaço."',
  },
  {
    objection: '"Já estou no iFood / Mercado Livre / Instagram."',
    hiddenConcern: 'Acha que canal próprio compete com marketplace.',
    calmResponse:
      '"Estar lá é ótimo para atrair cliente novo — mas pagar até 27% toda vez que o MESMO cliente compra de novo é rasgar dinheiro. A estratégia dos grandes é usar o marketplace como vitrine de entrada e mandar um QR Code na sacola trazendo esse cliente para o seu app próprio com 0% de comissão. Na segunda compra, o lucro inteiro fica com você."',
  },
  {
    objection: '"Meus clientes são simples / mais velhos e não vão saber baixar aplicativo."',
    hiddenConcern: 'Receio de atrito ou de o cliente desistir por falta de memória no celular.',
    calmResponse:
      '"Justamente por isso eu desenvolvi em tecnologia web instalável (PWA): o cliente NÃO precisa ir na Play Store, não precisa criar senha difícil e não ocupa memória. Ele clica no link no WhatsApp, já vê as fotos grandes com letra confortável e pede em 30 segundos. Se quiser, instala o ícone na tela em 1 toque."',
  },
  {
    objection: '"Está caro / este mês o caixa está apertado."',
    hiddenConcern: 'Não enxergou ainda que o sistema gera dinheiro em vez de ser despesa.',
    calmResponse:
      '"Eu entendo perfeitamente — vivi a realidade do comércio por dentro e respeito cada real do caixa. Olha a conta simples: no plano mensal, o investimento dá cerca de R$ 10 a R$ 13 por dia. Basta 1 pedido salvo da fila do WhatsApp ou 2 pedidos que deixam de pagar taxa de app terceiro por dia e a plataforma já se pagou com sobra. Ainda podemos começar no formato leve ou piloto assistido."',
  },
  {
    objection: '"E se eu precisar mudar preço, foto ou pausar um produto que acabou?"',
    hiddenConcern: 'Medo de ficar refém de programador para tarefas simples do dia a dia.',
    calmResponse:
      '"Você tem autonomia total pelo próprio celular em 1 toque: pausa item esgotado, muda preço, sobe foto tirada da câmera com ajuste automático e gera cartaz pronto pro Status. E quando quiser evoluir ou criar algo novo, tem suporte direto comigo — sem robô e sem fila de chamado."',
  },
  {
    objection: '"Vou pensar e depois te falo."',
    hiddenConcern: 'Indecisão educada ou falta de clareza sobre o próximo passo concreto.',
    calmResponse:
      '"Claro, decisão boa se toma com calma. Para você não decidir no escuro, o que acha de eu montar uma prévia real com a sua logo e 5 produtos seus até quinta-feira? Você testa no seu celular em 2 minutos e só avançamos se você olhar e disser: isso realmente vai facilitar minha vida."',
  },
  {
    objection: '"Já paguei sistema antes e era complicado, ninguém da equipe usou."',
    hiddenConcern: 'Trauma com ERP feio, cheio de telas confusas e sem suporte.',
    calmResponse:
      '"Esse é o defeito número 1 de sistemas genéricos: quem fez nunca trabalhou no balcão. O meu painel foi desenhado para leitura calma, botões claros, modo pico só com o essencial e treinamento passo a passo com a sua equipe. Se um entregador ou cozinheiro não entende em 2 minutos, eu simplifico até ficar óbvio."',
  },
  {
    objection: '"Por que não lançar direto na Play Store?"',
    hiddenConcern: 'Dúvida técnica sobre lojas de aplicativo.',
    calmResponse:
      '"No começo, a Play Store exige conta paga, aprovações burocráticas e faz o cliente gastar memória baixando 60 MB só para comprar um produto. O app web instalável (PWA) abre instantâneo pelo link do WhatsApp/Instagram, atualiza na hora sem aprovação e funciona em Android e iPhone. E quando sua marca escalar para várias unidades, a mesma base já está pronta para empacotar na loja."',
  },
];

export const J9_PRICING_BANDS: SalesPricingBand[] = [
  {
    tier: 'Porte 1 · Negócio Local / MEI',
    clientType: 'Marmitaria, lanchonete, doceria, loja de bairro iniciando digitalização',
    setupRange: 'R$ 600 a R$ 1.200 (ou 2x–3x)',
    monthlyRange: 'R$ 190 a R$ 290 / mês',
    dailyAnchor: '≈ R$ 7 a R$ 10 / dia (menos que 1 taxa de app)',
  },
  {
    tier: 'Porte 2 · Operação Ativa / Expansão',
    clientType: 'Restaurante/delivery consolidado ou loja com entrega e equipe',
    setupRange: 'R$ 1.500 a R$ 3.500 (ou 4x–6x)',
    monthlyRange: 'R$ 320 a R$ 490 / mês',
    dailyAnchor: '≈ R$ 11 a R$ 16 / dia (1 venda/dia já paga)',
  },
  {
    tier: 'Porte 3 · Ecossistema Completo + Marca',
    clientType: 'Operação estruturada + identidade visual, artes, uniformes e consultoria contínua',
    setupRange: 'R$ 3.800 a R$ 7.500 (parcelado)',
    monthlyRange: 'R$ 550 a R$ 950 / mês',
    dailyAnchor: '≈ R$ 18 a R$ 31 / dia (substitui 3 a 4 ferramentas)',
  },
];

export const J9_CLOSING_CHECKLIST: string[] = [
  'Bateria do celular carregada + link de demonstração aberto na tela inicial (instalado como ícone real para impressionar na hora).',
  'Ouvir antes de falar: anotar o nome do dono, o produto campeão, o maior gargalo atual e quanto ele paga em taxas hoje.',
  'Fazer o cliente tocar na tela: coloque o celular na mão dele para montar um pedido de teste — quem experimenta, deseja.',
  'Apresentar sempre a conta em "valor por dia" comparada ao preço de 1 produto ou 1 comissão economizada.',
  'Oferecer próximo passo concreto com data marcada (ex.: "Posso voltar quinta às 15h com a prévia da sua logo?").',
  'Após 20 dias de uso feliz do cliente, pedir 1 depoimento curto em áudio/texto e 2 indicações de comerciantes amigos (bônus de 1 mês de desconto por indicação fechada).',
];

export function buildJ9SalesPlaybookMarkdown(
  scope: 'all' | 'client' | 'training' = 'all'
): string {
  const includeClient = scope === 'all' || scope === 'client';
  const includeTraining = scope === 'all' || scope === 'training';

  const pillarsMd = J9_CORE_PILLARS.map(
    (p) => `- **${p.code}. ${p.title} (${p.metric}):** ${p.detail}`
  ).join('\n');

  const beforeAfterMd = [
    '| Frente do Negócio | Antes (Manual / Apps Terceiros) | Depois (Plataforma J9 tek) | Ganho Direto |',
    '| :--- | :--- | :--- | :--- |',
    ...J9_BEFORE_AFTER_ROWS.map(
      (r) => `| **${r.dimension}** | ${r.before} | ${r.after} | ${r.impact} |`
    ),
  ].join('\n');

  const leversMd = J9_PROFIT_LEVERS.map(
    (l) =>
      `### ${l.title} — *${l.range}*\n${l.explanation}\n- **Exemplo prático:** ${l.example}`
  ).join('\n\n');

  const modulesMd = J9_ECOSYSTEM_MODULES.map(
    (m) =>
      `- **${m.code} · ${m.title}**\n  - *Alimentação:* ${m.forFood}\n  - *Lojas & Produtos:* ${m.forRetail}`
  ).join('\n');

  const segmentsMd = [
    '| Segmento | Exemplos | Principal Ganho | Módulos-Chave |',
    '| :--- | :--- | :--- | :--- |',
    ...J9_SEGMENT_ADAPTATIONS.map(
      (s) => `| **${s.segment}** | ${s.examples} | ${s.coreGain} | ${s.keyModules} |`
    ),
  ].join('\n');

  const tiersMd = J9_COMMERCIAL_TIERS.map(
    (t) =>
      `### ${t.code} — ${t.name}\n- **Perfil:** ${t.profile}\n- **Formato:** ${t.structure}\n- **Por que funciona:** ${t.whyItWorks}`
  ).join('\n\n');

  const clientMd = `# ${J9_SALES_META.title}

> *${J9_SALES_META.epigraph}*

**Marca:** ${J9_SALES_META.brand}  
**Autor:** ${J9_SALES_META.author} — ${J9_SALES_META.role}

---

## Parte I — Apresentação Comercial (Alimentos, Delivery & Lojas de Produtos)

### 1. Vivência Real de Operação Transformada em Tecnologia
${J9_JOURNEY_ESSAY.lead}

${J9_JOURNEY_ESSAY.story}

${J9_JOURNEY_ESSAY.conclusion}

### 2. Os 4 Pilares da Transformação
${pillarsMd}

### 3. Antes × Depois na Rotina da Loja
${beforeAfterMd}

### 4. Matemática Clara do Lucro e Corte de Riscos
${leversMd}

### 5. Ecossistema Completo (Alimentos & Varejo)
${modulesMd}

### 6. Adaptação por Tipo de Negócio
${segmentsMd}

### 7. Formatos Transparentes de Contratação
${tiersMd}
`;

  const scriptsMd = J9_APPROACH_SCRIPTS.map(
    (s) => `### ${s.channel}\n- **Quando usar:** ${s.situation}\n> ${s.script}`
  ).join('\n\n');

  const questionsMd = J9_DIAGNOSTIC_QUESTIONS.map(
    (q) => `${q.number}. **"${q.question}"**  \n   *Objetivo:* ${q.purpose}`
  ).join('\n');

  const objectionsMd = J9_OBJECTIONS_MAP.map(
    (o) =>
      `### Objeção: ${o.objection}\n- **Medo real por trás:** ${o.hiddenConcern}\n- **Resposta serena:** ${o.calmResponse}`
  ).join('\n\n');

  const pricingMd = [
    '| Porte | Perfil do Cliente | Implantação | Mensalidade | Âncora Diária |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...J9_PRICING_BANDS.map(
      (b) =>
        `| **${b.tier}** | ${b.clientType} | ${b.setupRange} | ${b.monthlyRange} | ${b.dailyAnchor} |`
    ),
  ].join('\n');

  const checklistMd = J9_CLOSING_CHECKLIST.map((item) => `- [ ] ${item}`).join('\n');

  const trainingMd = `## Parte II — Treinamento Pessoal de Vendas (${J9_SALES_META.brand})

> **Regra de Ouro:** ${J9_POSITIONING_MANIFESTO.goldenRule}

### Pitch de Posicionamento em 20 Segundos
> ${J9_POSITIONING_MANIFESTO.identityPitch}

**Prova Viva no Bolso:** ${J9_POSITIONING_MANIFESTO.proofAsset}

### Roteiros de Abordagem (Presencial, WhatsApp & Reunião 15 min)
${scriptsMd}

### As 6 Perguntas Cirúrgicas de Diagnóstico
${questionsMd}

### Mapa de Objeções & Respostas de Alto Nível
${objectionsMd}

### Tabela de Precificação Estratégica & Ancoragem Diária
${pricingMd}

### Checklist de Reunião, Fechamento & Indicações
${checklistMd}
`;

  if (includeClient && includeTraining) {
    return `${clientMd}\n\n---\n\n${trainingMd}`;
  }
  return includeClient ? clientMd : trainingMd;
}
