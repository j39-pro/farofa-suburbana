import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  CupSoda,
  Download,
  FileDown,
  Flame,
  MapPin,
  Package,
  Printer,
  Receipt,
  Shirt,
  ShoppingBag,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react';
import { formatBRL } from '../../data/catalog';
import type { CompletedOrder } from '../../types/order';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';
import { JuiceCupsCollectionPanel } from './JuiceCupsCollectionPanel';
import { CnpjPurchasingGuideCard } from './CnpjPurchasingGuideCard';

const AppValueRoiDashboard = React.lazy(() =>
  import('./AppValueRoiDashboard').then((m) => ({
    default: m.AppValueRoiDashboard,
  }))
);

interface CareerStage {
  step: number;
  code: string;
  title: string;
  timeframe: string;
  summary: string;
  criteria: string[];
  recognition: string;
}

interface ExpansionPhase {
  phase: number;
  title: string;
  triggerGoal: string;
  estimatedBudgetMin: number;
  estimatedBudgetMax: number;
  fundingRule: string;
  deliverables: string[];
  whyThisOrder: string;
}

interface SupplierCategory {
  id: string;
  group: 'operacao' | 'marca';
  title: string;
  phaseRef: string;
  icon: 'shirt' | 'cup' | 'bag' | 'print' | 'roll' | 'gas' | 'supplies' | 'disposables';
  summary: string;
  localRioOptions: string[];
  onlineOptions: string[];
  meiCnpjAdvantages: string[];
  specTip: string;
}

const COLLABORATOR_CAREER_STAGES: CareerStage[] = [
  {
    step: 1,
    code: 'Estágio 1',
    title: 'Integração & Base Operacional',
    timeframe: '0 a 3 meses',
    summary:
      'Domínio da rotina diária, higiene, padrão de embalagem H-03, pontualidade e uso tranquilo do aplicativo.',
    criteria: [
      'Pontualidade e cuidado com a apresentação e higiene.',
      'Conferência correta das comandas 80mm sem esquecer itens.',
      'Comunicação respeitosa com cozinha, colegas e clientes.',
    ],
    recognition: 'Remuneração base combinada + credencial oficial com QR Code + uniforme titular.',
  },
  {
    step: 2,
    code: 'Estágio 2',
    title: 'Domínio de Posto & Qualidade',
    timeframe: '3 a 9 meses',
    summary:
      'Autonomia completa no posto (cozinha, balcão, estoque ou rotas de entrega), mantendo constância mesmo no horário de pico.',
    criteria: [
      'Agilidade com zero retrabalho nos horários de 11h30 às 14h.',
      'Apoio ativo na contagem de insumos e organização da praça.',
      'Avaliações positivas recorrentes dos clientes do bairro.',
    ],
    recognition: 'Evolução de faixa salarial + bonificação por metas de qualidade e redução de perdas.',
  },
  {
    step: 3,
    code: 'Estágio 3',
    title: 'Liderança de Turno & Confiança',
    timeframe: '9 a 18 meses',
    summary:
      'Referência técnica dentro da equipe: ajuda a treinar novos colegas, acompanha fechamento de turno e propõe melhorias.',
    criteria: [
      'Capacidade de conduzir o turno com serenidade na ausência do diretor.',
      'Olhar atento para custos, desperdício e satisfação dos clientes.',
      'Protagonismo na operação de novas linhas (como FAROFA SUB e sucos).',
    ],
    recognition: 'Adicional de responsabilidade / liderança + participação em bônus trimestral de resultado.',
  },
  {
    step: 4,
    code: 'Estágio 4',
    title: 'Parceiro Estratégico & Expansão',
    timeframe: '18+ meses',
    summary:
      'Crescimento alinhado à visão de futuro do Farofa Suburbana: participação em resultados, gestão de nova frente ou unidade parceira.',
    criteria: [
      'Histórico comprovado de integridade, constância e visão de dono.',
      'Resultados mensuráveis em faturamento, fidelização ou tecnologia.',
      'Alinhamento transparente de metas e responsabilidades com a direção.',
    ],
    recognition: 'Participação nos lucros/royalties ou sociedade operacional em novas frentes de expansão.',
  },
];

const BRAND_EXPANSION_PHASES: ExpansionPhase[] = [
  {
    phase: 1,
    title: 'Caixa do App & Reserva de Marca',
    triggerGoal: 'Meses 1–2 · Meta: 35+ pedidos/dia no canal próprio',
    estimatedBudgetMin: 0,
    estimatedBudgetMax: 180,
    fundingRule: 'Separar 8% a 10% do lucro mensal gerado pelo app (dinheiro que antes virava taxa de aplicativo).',
    deliverables: [
      'Migrar clientes recorrentes do iFood/WhatsApp manual para o link oficial do app.',
      'Criar um envelope ou conta digital separada (ex.: caixinha MEI) só para o "Fundo de Marca".',
      'Registrar o domínio próprio farofasuburbana.com.br no Registro.br (~R$ 40/ano).',
    ],
    whyThisOrder:
      'Zero risco para o capital de giro: primeiro o app gera economia e caixa novo, depois a própria economia paga as melhorias físicas.',
  },
  {
    phase: 2,
    title: 'Uniformes Oficiais (Camisas Polo)',
    triggerGoal: 'Mês 2–3 · Primeira grande conquista visual',
    estimatedBudgetMin: 480,
    estimatedBudgetMax: 950,
    fundingRule: 'Financiado pelo saldo acumulado dos primeiros 45 a 60 dias do Fundo de Marca.',
    deliverables: [
      'Lote inicial de 6 a 10 camisas polo (Creme Marfim titular + Marrom Café cozinha/entregas).',
      'Aplicação da arte oficial em sublimação total ou piquet dry com DTF/bordado.',
      'Padronização imediata da equipe no balcão, nas entregas e nas fotos do Instagram.',
    ],
    whyThisOrder:
      'A camisa gera autoridade imediata na rua e nos stories — o cliente vê a equipe uniformizada e percebe que o Farofa subiu de patamar.',
  },
  {
    phase: 3,
    title: 'Selos de Lacre, Carimbo & Sacolas Kraft',
    triggerGoal: 'Mês 3–4 · Experiência de entrega memorável com baixo custo',
    estimatedBudgetMin: 260,
    estimatedBudgetMax: 520,
    fundingRule: 'Custo baixo por pedido (R$ 0,45 a R$ 0,75/entrega) — paga-se com o aumento de recompra.',
    deliverables: [
      '1 carimbo grande de madeira (10×10 cm ou 12×8 cm) com a logo + almofada de tinta preta/marrom.',
      'Sacolas de papel kraft lisas no atacado (carimbadas na hora — sai 60% mais barato que sacola impressa).',
      '1.000 adesivos/selos de lacre de segurança com QR Code do app na tampa da marmita H-03.',
    ],
    whyThisOrder:
      'Transforma cada entrega num outdoor ambulante pelo bairro com investimento mínimo antes de partir para embalagens de lote maior.',
  },
  {
    phase: 4,
    title: 'Copos Estilo McDonald’s (4 Cores) + Linha FAROFA SUB',
    triggerGoal: 'Mês 5–6 · Salto de ticket médio e abertura de novo turno',
    estimatedBudgetMin: 780,
    estimatedBudgetMax: 1650,
    fundingRule: 'Combos de marmita + suco nutritivo e lançamentos FAROFA SUB elevam a margem em 25% a 35%.',
    deliverables: [
      'Primeiro lote de copos de papel 400/500 ml com tampa transparente (iniciando com 1 cor titular ou cinta adesiva + evolução para as 4 cores).',
      'Papel acoplado antigordura (com estampa ou carimbo) para embrulhar o SUB URBANO e os sanduíches.',
      'Lançamento oficial da linha FAROFA SUB com combos de harmonização de sucos naturais.',
    ],
    whyThisOrder:
      'Bebidas naturais e sanduíches têm altíssima margem e abrem o turno da tarde/noite sem precisar alugar outro ponto.',
  },
  {
    phase: 5,
    title: 'Kit Completo de Rua & Expansão Local',
    triggerGoal: 'Mês 7+ · Consolidação territorial na Zona Norte',
    estimatedBudgetMin: 550,
    estimatedBudgetMax: 1200,
    fundingRule: 'Reinvestimento contínuo de 5% do faturamento do canal próprio.',
    deliverables: [
      'Banner/faixa de calçada em lona fosca 440g com QR Code grande na Av. Dom Hélder Câmara.',
      '2.500 a 5.000 panfletos 10×15 cm (Couchê 115g) + cartões fidelidade em Supremo 300g.',
      'Parcerias com comércios, oficinas, salões e empresas do entorno para almoço corporativo.',
    ],
    whyThisOrder:
      'Quando o cliente da rua escaneia o banner, encontra o app pronto, equipe uniformizada, copos autorais e cardápio completo.',
  },
];

const SUPPLIER_CATEGORIES: SupplierCategory[] = [
  {
    id: 'bobina-termica-80mm',
    group: 'operacao',
    title: 'Bobina Térmica 80mm (Comandas & Caixa · Caixa Fechada)',
    phaseRef: 'Operação Diária',
    icon: 'roll',
    summary:
      'O melhor fornecimento para impressora térmica 80mm é sempre em caixa fechada com 30 unidades (80×40m ou 80×80m), cortando o custo por rolo em até 45% comparado à compra avulsa em papelaria.',
    localRioOptions: [
      'KR Soluções (Niterói / entrega rápida no Rio de Janeiro): fabricante e distribuidora PJ de bobinas térmicas 80mm, etiquetas de balança e lacres para delivery.',
      'Benfica / CADEG e Centro RJ (Rua da Alfândega / Saara): lojas de suprimentos de automação comercial vendem caixa fechada c/ 30 para retirada de emergência.',
    ],
    onlineOptions: [
      'Mercado Livre & Shopee (direto de fábrica — buscar "caixa 30 bobinas térmicas 80x40 papel 48g KPR/Oji"): melhor preço unitário do Brasil, entrega rápida e frete grátis em caixa fechada.',
      'Fábricas nacionais (Regispel, Bobina Direta, Sul Bobinas): vendem caixas de 30 ou 60 rolos com NF-e direto para CNPJ.',
    ],
    meiCnpjAdvantages: [
      'Caixa fechada c/ 30 rolos de 80×40m rende cerca de 3.900 comandas (~130 por rolo) — garante meses de operação sem correr risco de ficar sem papel no pico do almoço.',
      'Peça NF-e no CNPJ e evite papel térmico fino sem marca (desbota rápido e solta pó que desgasta a cabeça térmica da impressora).',
    ],
    specTip:
      'Especificação ideal: Bobina Térmica 80mm × 40m (ou 80mm × 80m se couber na impressora), papel térmico 48g ou 55g (KPR / Oji), cor amarela ou branca, caixa fechada com 30 rolos.',
  },
  {
    id: 'gas-comercial-p45-p13',
    group: 'operacao',
    title: 'Gás Comercial & Industrial (P45 e P13 · Entrega CNPJ)',
    phaseRef: 'Operação Diária',
    icon: 'gas',
    summary:
      'Para cozinha com fogão industrial e preparo contínuo, o cilindro P45 (45 kg) entrega chama estável sem congelar e reduz trocas constantes. Para fogão auxiliar ou menor volume, o P13 com cadastro PJ garante nota fiscal e preço negociado.',
    localRioOptions: [
      'Ultragaz Empresas & Supergasbras (revendas autorizadas na Zona Norte RJ — Méier, Tijuca, Madureira, Vaz Lobo, Guadalupe): entrega rápida de P45 e P13 com selo ANP.',
      'Liquigás / Copagaz & Nacional Gás (canal comercial RJ): opções de fornecimento programado e suporte técnico para central de cilindros P45.',
    ],
    onlineOptions: [
      'Apps oficiais Ultragaz e Supergasbras + plataforma Preço do Gás: permitem cotar rapidamente revendas credenciadas que entregam na Zona Norte com emissão de NF-e para CNPJ.',
    ],
    meiCnpjAdvantages: [
      'Cadastro PJ libera emissão de Nota Fiscal Eletrônica (fundamental para apurar o custo real do prato), pagamento via PIX corporativo ou boleto após histórico de compras.',
      'Revendas oficiais PJ oferecem verificação de mangueira industrial, registro de pressão adequado ao P45 e orientações de segurança do Corpo de Bombeiros.',
    ],
    specTip:
      'Mantenha sempre 1 botijão/cilindro reserva cheio e agende a reposição na troca — nunca deixe para pedir no meio do almoço. Se houver restrição de caminhão em rua interna, combine recebimento na entrada principal.',
  },
  {
    id: 'descartaveis-limpeza-5l',
    group: 'operacao',
    title: 'Descartáveis, Marmitas & Limpeza Profissional (Galões 5L)',
    phaseRef: 'Operação Diária',
    icon: 'disposables',
    summary:
      'Juntar marmitas térmicas (H-03 isopor/alumínio), potes de molho/farofa, talheres, filme PVC, papel alumínio, sacolas e produtos de limpeza 5L no mesmo distribuidor reduz frete e elimina compras picadas no mercado.',
    localRioOptions: [
      'FC Limpeza Profissional (Rua Paula Brito, 775 – Andaraí, bem perto do Jacarezinho): descartáveis completos, marmitex, PVC/alumínio e linha profissional de limpeza em galões 5L.',
      'Giovanelli Embalagens (CADEG – Benfica): fardos fechados de marmitas, potes, talheres, sacolas e descartáveis a minutos do Jacarezinho.',
      'EmbalaShow (Pavilhão 42) & Embalatudo (Pavilhão 64) no CEASA Irajá + Embalagem Carioca (Ramos): ótimos preços em fardo fechado com atendimento via WhatsApp.',
    ],
    onlineOptions: [
      'HM Rio Distribuidora & DMIC Distribuidora (entrega rápida em todo o RJ): especializadas em food service — entregam marmitas, bobina picotada, sacos de lixo reforçados, pano multiuso e desengordurantes 5L juntos.',
    ],
    meiCnpjAdvantages: [
      'Comprar galões concentrados de 5L (detergente neutro, desengordurante alcalino clorado e desinfetante) no CNPJ economiza até 50% frente a frascos de varejo e atende às normas da Vigilância Sanitária.',
      'Feche reposição quinzenal em fardos de 100 a 500 unidades para liberar desconto de atacado e frete grátis.',
    ],
    specTip:
      'Peça sempre desengordurante alcalino clorado 5L para chapas/bancadas, filme PVC de alta gramatura (estica sem rasgar) e marmitex térmica com tampa bem vedada (ex.: H-03 / EPS ou alumínio n° 8/9).',
  },
  {
    id: 'insumos-alimentos-bebidas-pj',
    group: 'operacao',
    title: 'Insumos de Cozinha (Secos, Proteínas, Hortifrúti & Bebidas PJ)',
    phaseRef: 'Operação Diária',
    icon: 'supplies',
    summary:
      'Abastecimento completo da cozinha com preço de atacado PJ e entrega programada para parar de gastar gasolina e tempo em idas diárias de carro ao mercado.',
    localRioOptions: [
      'Polo Benfica / CADEG (muito perto): proteínas, frios, queijos, temperos a granel, molhos, azeite/óleo e secos em uma única parada curta.',
      'Maria da Graça / Del Castilho (Av. Dom Hélder Câmara — Assaí & Atacadão): fardos de arroz, feijão, óleo, farinha, carnes e bebidas com cadastro Clube PJ.',
      'CEASA Irajá (Pavilhão 73 — secos/bebidas + pavilhões de hortifrúti): ideal para compra semanal cheia ou rachada com outro comerciante da área.',
    ],
    onlineOptions: [
      'Juntos+ (Coca-Cola Andina RJ) & BEES (Ambev): apps oficiais de fábrica para CNPJ (bebidas latas 350ml, 2L e sucos) com pontos que viram caixas grátis e entrega agendada.',
      'Compra Agora (B2B): Unilever, Nestlé, Seara, Sadia e secos com preço de distribuidor e entrega na Zona Norte.',
      'Frubana: hortifrúti, carnes e mercearia para restaurantes CNPJ no RJ com entrega no dia seguinte (D+1) na porta da cozinha.',
    ],
    meiCnpjAdvantages: [
      'Cadastre CNPJ + Inscrição Estadual no canal Food Service / Televendas do Assaí, Atacadão, BEES, Juntos+ e Compra Agora para liberar tabela PJ e prazo de boleto (7 a 28 dias).',
      'Use a "Lista Padrão de Cotação PJ" acima toda segunda-feira no WhatsApp com 3 distribuidores e feche em 5 minutos.',
    ],
    specTip:
      'Trabalhe com dias fixos: Segunda e Quinta para hortifrúti/proteínas frescas; 1× por semana/quinzena para secos, óleo e bebidas por entrega. Se precisar, use um ponto de recebimento parceiro na via principal.',
  },
  {
    id: 'estamparia-costura',
    group: 'marca',
    title: 'Estamparia, Bordado & Costura (Camisas Polo e Aventais)',
    phaseRef: 'Fase 2',
    icon: 'shirt',
    summary:
      'Para uniformes duráveis no calor do Rio de Janeiro, o ideal é malha Piquet Dry ou Dry Fit esportivo (sublimação total não desbota e não racha) ou Piquet algodão/poliéster com DTF ou bordado no peito.',
    localRioOptions: [
      'Saara (Centro RJ — Ruas da Alfândega, Senhor dos Passos e Buenos Aires): lojas de malhas prontas no atacado + bordadeiras e estamparias rápidas no próprio entorno.',
      'São Cristóvão & Benfica (pertinho da Dom Hélder Câmara): oficinas de confecção e estamparia DTF/sublimação que fecham lotes a partir de 6 a 10 peças sem frete.',
      'Polo Têxtil de Duque de Caxias / Petrópolis (Rua Teresa): ótimo para pedidos maiores (20+ peças) direto de fábrica com preço de atacado.',
    ],
    onlineOptions: [
      'Shopee & Mercado Livre (buscar "camisa polo personalizada sublimação total" ou "polo piquet bordada kit 10"): ótimo para comparar avaliações reais e frete grátis.',
      'Dimona (RJ — loja física no Centro/Saara e site): referência confiável no Rio para uniformes corporativos, DTF e bordado com emissão de NF para MEI/CNPJ.',
      'Zatara / Elo7 / fornecedores de DTF por metro: você pode comprar a polo lisa no atacado e aplicar transfer DTF (custa de R$ 6 a R$ 12 por estampa).',
    ],
    meiCnpjAdvantages: [
      'Lojas como Dimona e atacadistas de malha oferecem tabela PJ/MEI com 10% a 20% de desconto e parcelamento no boleto/cartão.',
      'Sempre peça Nota Fiscal no CNPJ MEI — serve para controle financeiro e comprovação de custo real da empresa.',
    ],
    specTip:
      'Para as 4 versões coloridas com faixas e ondas nas costas, peça Sublimação Total em Piquet Dry (a arte sai exatamente como no mockup, leve e seca rápido).',
  },
  {
    id: 'copos-mcdonalds',
    group: 'marca',
    title: 'Copos Estilo McDonald’s com Tampa (Sucos Nutritivos)',
    phaseRef: 'Fase 4',
    icon: 'cup',
    summary:
      'Copos de papel biodegradável ou polipapel com barreira térmica (400 ml e 500 ml) + tampa reta transparente com recorte "X" para canudo, exatamente no padrão das grandes redes.',
    localRioOptions: [
      'Distribuidores de descartáveis em Bonsucesso, Ramos, Ceasa (Irajá) e Mercadão de Madureira: copos lisos (kraft ou branco) + tampas com preço de atacado à vista.',
      'Caçula / Atacadão das Embalagens (Centro RJ e Zona Norte): ideal para testar tamanhos (400 ml vs. 500 ml) antes de fechar lote personalizado.',
    ],
    onlineOptions: [
      'Caminho Econômico (Lote Inicial — 100 a 300 un.): compre copos de papel liso com tampa no Mercado Livre/Shopee + aplique adesivo vinil à prova d’água (suporta gelo/suor sem soltar).',
      'Caminho Profissional (Lote Personalizado — 1.000+ un.): fabricantes especializados como Copobras, Embalagem Fácil, Klabin/ForYou, Copos Personalizados Papel (SP/PR com entrega para o RJ) imprimem direto no papel nas 4 cores.',
      'Printi / FuturaIM: também oferecem copos de papel personalizados em tiragens menores (a partir de 250–500 unidades) para teste de mercado.',
    ],
    meiCnpjAdvantages: [
      'Fabricantes de copo de papel exigem CNPJ (MEI é aceito!) para liberar tabela direta de fábrica — reduzindo o custo unitário em até 35%.',
      'Dica de ouro: comece personalizando 1 cor principal (Creme Marfim ou Verde Oliva) no primeiro milheiro e adicione as outras 3 cores conforme o volume de sucos crescer.',
    ],
    specTip:
      'Peça "Copo de papel para bebidas geladas (dupla laminação interna/externa) 400ml ou 500ml + tampa cristal reta com furo X" — a laminação externa impede que o copo amoleça com o suor do suco gelado.',
  },
  {
    id: 'sacolas-selos-carimbos',
    group: 'marca',
    title: 'Sacolas Kraft, Carimbos & Selos/Adesivos de Lacre',
    phaseRef: 'Fase 3',
    icon: 'bag',
    summary:
      'O melhor custo-benefício de marketing físico em gastronomia: deixa toda entrega com cara de marca consolidada gastando centavos por pedido.',
    localRioOptions: [
      'Saara & Mercadão de Madureira: fardos de 100 ou 250 sacolas kraft com alça torcida + papel acoplado antigordura (para a linha FAROFA SUB).',
      'Chaveiros e carimbarias no Méier, Del Castilho e Centro RJ: fazem carimbo grande de madeira (10×10 cm) na hora levando o arquivo da logo.',
    ],
    onlineOptions: [
      'Shopee & Mercado Livre: carimbo personalizado grande para delivery (R$ 45 a R$ 85 já com almofada) + sacolas kraft no atacado.',
      'Shopee / Gráficas Online (Atual Card, Printi): 1.000 etiquetas adesivas lacre de segurança ("Lacre Farofa Suburbana + QR Code do App") custam em média R$ 65 a R$ 110.',
    ],
    meiCnpjAdvantages: [
      'Cadastro MEI em distribuidoras de embalagens libera compra de fardo fechado (250 a 500 unidades) com desconto progressivo.',
      'Com o carimbo único, você personaliza sacola kraft, caixa de sanduíche e até papel de embrulho sem depender de gráfica toda semana.',
    ],
    specTip:
      'No adesivo lacre da marmita H-03 e do copo, peça vinil ou couchê com cola acrílica forte — e imprima o QR Code do app (gerado na aba Divulgação) para estimular a recompra direta.',
  },
  {
    id: 'grafica-banners-panfletos',
    group: 'marca',
    title: 'Banners, Faixas, Panfletos & Cartões Fidelidade',
    phaseRef: 'Fase 5',
    icon: 'print',
    summary:
      'Material de rua pronto para captar clientes que passam diariamente pela Av. Dom Hélder Câmara, comércios vizinhos e condomínios da região.',
    localRioOptions: [
      'Gráficas rápidas no Méier, Cachambi, Del Castilho e Centro RJ: ótimas para banners em lona fosca 440g com entrega no mesmo dia e sem frete caro.',
    ],
    onlineOptions: [
      'Atual Card & FuturaIM: campeãs em custo-benefício para panfletos (2.500 ou 5.000 unidades em Couchê 115g) e cartões fidelidade (Supremo 300g fosco) com pontos de retirada gratuitos no Rio de Janeiro (Centro, Méier, Tijuca, Madureira).',
      'Printi: excelente acabamento para cardápios de balcão, placas QR em PVC e adesivos especiais em pequenas tiragens.',
    ],
    meiCnpjAdvantages: [
      'Gráficas online oferecem cupons de primeira compra PJ/MEI e pontos de retirada gratuita no RJ, zerando o frete.',
      'Use as artes em alta resolução e o QR Code permanente (1024px) já prontos na aba "Divulgação" — você economiza 100% do custo de criação gráfica.',
    ],
    specTip:
      'Peça sempre lona FOSCA para banner de calçada (não dá reflexo no sol do meio-dia) e cartão fidelidade com verso SEM verniz para a tinta do carimbo secar na hora.',
  },
];

interface BudgetKitItem {
  id: string;
  phase: number;
  name: string;
  unitLabel: string;
  defaultQty: number;
  unitCostMei: number;
}

const BUDGET_KIT_ITEMS: BudgetKitItem[] = [
  { id: 'dominio', phase: 1, name: 'Domínio farofasuburbana.com.br (Registro.br · anual)', unitLabel: 'ano', defaultQty: 1, unitCostMei: 40 },
  { id: 'camisas', phase: 2, name: 'Camisas Polo Oficiais (Sublimação Piquet Dry)', unitLabel: 'un', defaultQty: 6, unitCostMei: 78 },
  { id: 'carimbo', phase: 3, name: 'Carimbo Grande de Madeira + Almofada/Tinta', unitLabel: 'kit', defaultQty: 1, unitCostMei: 85 },
  { id: 'sacolas', phase: 3, name: 'Sacolas Kraft com Alça (Fardo 100 un)', unitLabel: 'fardo', defaultQty: 2, unitCostMei: 72 },
  { id: 'selos', phase: 3, name: 'Selos / Adesivos Lacre com QR Code (Milheiro)', unitLabel: 'mil', defaultQty: 1, unitCostMei: 95 },
  { id: 'copos', phase: 4, name: 'Copos Papel 500ml c/ Tampa + Adesivo Vinil (Lote 250 un)', unitLabel: 'lote', defaultQty: 2, unitCostMei: 295 },
  { id: 'papel-sub', phase: 4, name: 'Papel Acoplado Antigordura p/ FAROFA SUB (500 fls)', unitLabel: 'pct', defaultQty: 1, unitCostMei: 88 },
  { id: 'banner', phase: 5, name: 'Banner/Faixa Calçada Lona Fosca 440g (1,20×0,80m)', unitLabel: 'un', defaultQty: 1, unitCostMei: 130 },
  { id: 'panfletos', phase: 5, name: 'Panfletos 10×15cm Couchê 115g (2.500 un)', unitLabel: 'lote', defaultQty: 1, unitCostMei: 165 },
  { id: 'fidelidade', phase: 5, name: 'Cartões Fidelidade Supremo 300g (1.000 un)', unitLabel: 'mil', defaultQty: 1, unitCostMei: 120 },
];

interface CareerAndSuppliersTabProps {
  monthlyAppOrdersEstimate?: number;
  canViewPresentation?: boolean;
  orders?: CompletedOrder[];
  presentationOpenNonce?: number;
}

export const CareerAndSuppliersTab: React.FC<CareerAndSuppliersTabProps> = ({
  monthlyAppOrdersEstimate = 900,
  canViewPresentation = false,
  orders = [],
  presentationOpenNonce = 0,
}) => {
  const [subTab, setSubTab] = useState<'carreira' | 'fornecedores' | 'copos'>('carreira');
  const [showPresentationModule, setShowPresentationModule] = useState(false);
  const presentationRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (canViewPresentation && presentationOpenNonce > 0) {
      setShowPresentationModule(true);
      window.setTimeout(() => {
        presentationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
  }, [canViewPresentation, presentationOpenNonce]);
  const [supplierGroupFilter, setSupplierGroupFilter] = useState<'todos' | 'operacao' | 'marca'>('todos');
  const [activeCareerStage, setActiveCareerStage] = useState<number>(1);
  const [activeExpansionPhase, setActiveExpansionPhase] = useState<number>(1);
  const [selectedKitIds, setSelectedKitIds] = useState<Record<string, boolean>>({
    dominio: true,
    camisas: true,
    carimbo: true,
    sacolas: true,
    selos: true,
    copos: false,
    'papel-sub': false,
    banner: false,
    panfletos: false,
    fidelidade: false,
  });
  const [reservePerOrder, setReservePerOrder] = useState<number>(1.5);

  const selectedCareer =
    COLLABORATOR_CAREER_STAGES.find((s) => s.step === activeCareerStage) ??
    COLLABORATOR_CAREER_STAGES[0];
  const selectedExpansion =
    BRAND_EXPANSION_PHASES.find((p) => p.phase === activeExpansionPhase) ??
    BRAND_EXPANSION_PHASES[0];

  const careerProgressPct = ((activeCareerStage - 1) / (COLLABORATOR_CAREER_STAGES.length - 1)) * 100;
  const expansionProgressPct = ((activeExpansionPhase - 1) / (BRAND_EXPANSION_PHASES.length - 1)) * 100;

  const budgetSummary = useMemo(() => {
    const selectedItems = BUDGET_KIT_ITEMS.filter((item) => selectedKitIds[item.id]);
    const total = selectedItems.reduce(
      (sum, item) => sum + item.defaultQty * item.unitCostMei,
      0
    );
    const monthlyReserve = Math.max(150, monthlyAppOrdersEstimate * reservePerOrder);
    const monthsToFund = total > 0 ? Math.max(0.5, Number((total / monthlyReserve).toFixed(1))) : 0;
    const ordersToFund = total > 0 ? Math.ceil(total / Math.max(0.5, reservePerOrder)) : 0;
    return {
      count: selectedItems.length,
      total,
      monthlyReserve,
      monthsToFund,
      ordersToFund,
    };
  }, [selectedKitIds, monthlyAppOrdersEstimate, reservePerOrder]);

  const toggleKitItem = (id: string) => {
    setSelectedKitIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectPhasePreset = (maxPhase: number) => {
    const next: Record<string, boolean> = {};
    BUDGET_KIT_ITEMS.forEach((item) => {
      next[item.id] = item.phase <= maxPhase;
    });
    setSelectedKitIds(next);
  };

  const formatCareerAndSuppliersMarkdown = (): string => {
    const lines: string[] = [
      '# Plano de Carreira, Expansão & Fornecedores PJ — Farofa Suburbana',
      '',
      '> Material completo para leitura tranquila fora do app: progressão de equipe, fases de investimento da marca, diretório de fornecedores CNPJ/MEI e tabela de custos.',
      '',
      '## 01. Plano de Carreira de Colaboradores & Parceiros',
      '',
    ];

    COLLABORATOR_CAREER_STAGES.forEach((stage) => {
      lines.push(`### ${stage.code} · ${stage.title} (${stage.timeframe})`);
      lines.push(stage.summary);
      lines.push('');
      stage.criteria.forEach((c) => lines.push(`- ${c}`));
      lines.push(`> **Reconhecimento:** ${stage.recognition}`);
      lines.push('');
    });

    lines.push('## 02. Jornada de Aquisição & Expansão da Marca (5 Fases)');
    lines.push('');
    BRAND_EXPANSION_PHASES.forEach((phase) => {
      const budget =
        phase.estimatedBudgetMin === 0
          ? `R$ 0 a ${formatBRL(phase.estimatedBudgetMax)}`
          : `${formatBRL(phase.estimatedBudgetMin)} a ${formatBRL(phase.estimatedBudgetMax)}`;
      lines.push(`### Fase ${phase.phase} — ${phase.title}`);
      lines.push(`**Meta:** ${phase.triggerGoal} · **Investimento estimado:** ${budget}`);
      lines.push('');
      phase.deliverables.forEach((d) => lines.push(`- ${d}`));
      lines.push(`- **Como financiar:** ${phase.fundingRule}`);
      lines.push(`> **Por que nesta ordem:** ${phase.whyThisOrder}`);
      lines.push('');
    });

    lines.push('## 03. Diretório de Fornecedores PJ / MEI (Operação Diária & Marca)');
    lines.push('');
    SUPPLIER_CATEGORIES.forEach((cat) => {
      lines.push(`### ${cat.title} (${cat.phaseRef})`);
      lines.push(cat.summary);
      lines.push('');
      lines.push('**Opções no Rio de Janeiro:**');
      cat.localRioOptions.forEach((opt) => lines.push(`- ${opt}`));
      lines.push('**Opções Online / Atacado PJ:**');
      cat.onlineOptions.forEach((opt) => lines.push(`- ${opt}`));
      lines.push('**Vantagens CNPJ / MEI:**');
      cat.meiCnpjAdvantages.forEach((adv) => lines.push(`- ${adv}`));
      lines.push(`> **Especificação recomendada:** ${cat.specTip}`);
      lines.push('');
    });

    lines.push('## 04. Referência de Orçamento do Kit de Marca (MEI / CNPJ)');
    lines.push('');
    lines.push('| Fase | Item | Qtd. Base | Custo Unit. | Subtotal |');
    lines.push('| :--- | :--- | :---: | :---: | :---: |');
    BUDGET_KIT_ITEMS.forEach((item) => {
      lines.push(
        `| Fase ${item.phase} | ${item.name} | ${item.defaultQty} ${item.unitLabel} | ${formatBRL(item.unitCostMei)} | ${formatBRL(item.defaultQty * item.unitCostMei)} |`
      );
    });
    lines.push('');

    return lines.join('\n');
  };

  const handleDownloadCareerHtml = () => {
    downloadScandinavianOfflineHtml({
      fileName: 'plano_carreira_expansao_fornecedores_farofa',
      title: 'Plano de Carreira, Expansão & Fornecedores PJ',
      subtitle: 'Progressão da equipe, 5 fases de crescimento da marca e diretório completo CNPJ/MEI.',
      markdown: formatCareerAndSuppliersMarkdown(),
      footerNote: 'Guia estratégico offline · Farofa Suburbana',
    });
  };

  const handleDownloadCareerWord = () => {
    downloadScandinavianWordDoc({
      fileName: 'plano_carreira_expansao_fornecedores_farofa',
      title: 'Plano de Carreira, Expansão & Fornecedores PJ',
      subtitle: 'Progressão da equipe, 5 fases de crescimento da marca e diretório completo CNPJ/MEI.',
      markdown: formatCareerAndSuppliersMarkdown(),
      footerNote: 'Guia estratégico offline · Farofa Suburbana',
    });
  };

  const handlePrintCareerPdf = () => {
    printScandinavianPdf({
      title: 'Plano de Carreira, Expansão & Fornecedores PJ',
      subtitle: 'Progressão da equipe, 5 fases de crescimento da marca e diretório completo CNPJ/MEI.',
      markdown: formatCareerAndSuppliersMarkdown(),
      footerNote: 'Guia estratégico offline · Farofa Suburbana',
    });
  };

  return (
    <div className="font-calm-ui space-y-5 text-[#2D1C15]">
      {/* Symmetrical Top Switcher */}
      <div className="rounded-xl border border-[#2D1C15]/10 bg-[#FFFFFF] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#6B4D3E]">
              <Compass className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span>Visão de Crescimento · Pessoas, Marca &amp; Compras Planejadas (MEI / CNPJ)</span>
            </div>
            <h2 className="font-brand-logo text-lg sm:text-xl font-bold text-[#2D1C15] leading-snug">
              Plano de Carreira, Expansão &amp; Fornecedores
            </h2>
            <p className="text-xs sm:text-sm text-[#5C473C] leading-relaxed">
              Organize a evolução da equipe e planeje financeiramente cada aquisição da marca (camisas, selos, sacolas, copos e banners) no ritmo dos resultados do aplicativo — sem aperto de caixa.
            </p>
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCareerHtml}
              className="min-h-[38px] px-3 rounded-[7px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Leitura (.html)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCareerWord}
              className="min-h-[38px] px-3 rounded-[7px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Word (.doc)</span>
            </button>
            <button
              type="button"
              onClick={handlePrintCareerPdf}
              className="min-h-[38px] px-3 rounded-[7px] bg-[#FBF7F0] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>PDF</span>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Seções de Carreira e Fornecedores"
          className="grid grid-cols-1 sm:grid-cols-3 gap-1 p-1 rounded-[10px] bg-[#EFE6D8] border border-[#2D1C15]/10"
        >
          {(
            [
              { id: 'carreira', label: 'Plano de Carreira & Fases', Icon: TrendingUp },
              { id: 'fornecedores', label: 'Fornecedores & Compras CNPJ', Icon: Building2 },
              { id: 'copos', label: 'Copos de Suco (4 Cores)', Icon: CupSoda },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(id)}
                className={`min-h-[38px] px-3 rounded-[7px] text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
                    : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: PLANO DE CARREIRA (COLABORADORES + FASES DE AQUISIÇÃO/EXPANSÃO) */}
      {subTab === 'carreira' && (
        <div className="space-y-5">
          {/* PART A: COLLABORATOR & PARTNER CAREER TIMELINE */}
          <section className="rounded-xl border border-[#2D1C15]/10 bg-[#FFFFFF] p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#2D1C15]/8 pb-3.5">
              <div>
                <div className="text-xs font-medium text-[#3E482A]">
                  01. Progressão de Colaboradores &amp; Parceiros
                </div>
                <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15] mt-0.5">
                  Linha do Tempo de Carreira no Farofa Suburbana
                </h3>
                <p className="text-xs text-[#6B4D3E] mt-0.5">
                  Toque em cada estágio para visualizar critérios claros, responsabilidade e forma de reconhecimento.
                </p>
              </div>
              <span className="text-xs font-price tabular-nums text-[#5C473C]">
                Estágio {activeCareerStage} de {COLLABORATOR_CAREER_STAGES.length}
              </span>
            </div>

            {/* Symmetrical Visual Progress Bar + Stepper Nodes */}
            <div className="space-y-3">
              <div className="relative pt-1">
                <div className="hidden sm:block absolute top-[21px] left-[12.5%] right-[12.5%] h-[3px] bg-[#EAE4D7] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#3E482A] transition-all duration-300"
                    style={{ width: `${careerProgressPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 relative z-10">
                  {COLLABORATOR_CAREER_STAGES.map((stage) => {
                    const isActive = stage.step === activeCareerStage;
                    const isCompleted = stage.step < activeCareerStage;
                    return (
                      <button
                        key={stage.step}
                        type="button"
                        onClick={() => setActiveCareerStage(stage.step)}
                        className={`rounded-xl border p-3 text-left sm:text-center transition-colors flex flex-col sm:items-center gap-1.5 ${
                          isActive
                            ? 'border-[#3E482A] bg-[#FAF6EA]'
                            : 'border-[#E6E0D3] bg-[#FFFFFF] hover:bg-[#FDFCF9]'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-full text-xs font-semibold font-price tabular-nums flex items-center justify-center border transition-colors ${
                            isActive
                              ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                              : isCompleted
                                ? 'bg-[#EEF3EB] border-[#3E482A]/40 text-[#3E482A]'
                                : 'bg-[#F5F2EA] border-[#2D1C15]/15 text-[#5C473C]'
                          }`}
                        >
                          {isCompleted ? <Check className="w-4 h-4" /> : stage.step}
                        </span>
                        <div className="min-w-0 w-full">
                          <div className="text-[11px] text-[#6B4D3E]">{stage.timeframe}</div>
                          <div className="text-xs sm:text-[13px] font-semibold text-[#2D1C15] leading-snug mt-0.5">
                            {stage.title}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Stage Detail Card */}
              <div className="rounded-xl border border-[#E5DFD3] bg-[#FDFCF9] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-[#3E482A] font-semibold">
                    <Award className="w-4 h-4 shrink-0" />
                    <span>
                      {selectedCareer.code} · {selectedCareer.timeframe}
                    </span>
                  </div>
                  <h4 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15]">
                    {selectedCareer.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-[#4A382E] leading-relaxed">
                    {selectedCareer.summary}
                  </p>
                  <ul className="space-y-1.5 pt-1 text-xs sm:text-[13px] text-[#3A2A22]">
                    {selectedCareer.criteria.map((c) => (
                      <li key={c} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-5 rounded-xl border border-[#DFD3B4] bg-[#FAF6EA] p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#3E482A]">
                      Reconhecimento &amp; contrapartida
                    </div>
                    <p className="text-xs sm:text-sm text-[#2D1C15] font-medium leading-relaxed">
                      {selectedCareer.recognition}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2D1C15]/10">
                    <button
                      type="button"
                      disabled={activeCareerStage === 1}
                      onClick={() => setActiveCareerStage((s) => Math.max(1, s - 1))}
                      className="min-h-[38px] px-3 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/14 text-xs font-medium text-[#2D1C15] disabled:opacity-40"
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      disabled={activeCareerStage === COLLABORATOR_CAREER_STAGES.length}
                      onClick={() =>
                        setActiveCareerStage((s) =>
                          Math.min(COLLABORATOR_CAREER_STAGES.length, s + 1)
                        )
                      }
                      className="min-h-[38px] px-3 rounded-lg bg-[#3E482A] text-[#FAF6EA] text-xs font-medium disabled:opacity-40"
                    >
                      Próximo estágio
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* PART B: FINANCIAL BRAND ACQUISITION & EXPANSION TIMELINE (POST-APP RESULTS) */}
          <section className="rounded-xl border border-[#2D1C15]/10 bg-[#FFFFFF] p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#2D1C15]/8 pb-3.5">
              <div>
                <div className="text-xs font-medium text-[#3E482A]">
                  02. Jornada de Aquisição &amp; Expansão da Marca (Pós-Resultados do App)
                </div>
                <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15] mt-0.5">
                  Ordem Inteligente de Investimento — Do Caixa do App ao Alto Nível
                </h3>
                <p className="text-xs text-[#6B4D3E] mt-0.5">
                  Cada etapa financia a seguinte usando a economia das taxas do aplicativo — sem descapitalizar o dono.
                </p>
              </div>
              <span className="text-xs font-price tabular-nums text-[#5C473C]">
                Fase {activeExpansionPhase} de {BRAND_EXPANSION_PHASES.length}
              </span>
            </div>

            {/* 5-Phase Symmetrical Progress Timeline */}
            <div className="relative pt-1">
              <div className="hidden lg:block absolute top-[21px] left-[10%] right-[10%] h-[3px] bg-[#EAE4D7] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B8871B] transition-all duration-300"
                  style={{ width: `${expansionProgressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 relative z-10">
                {BRAND_EXPANSION_PHASES.map((phase) => {
                  const isActive = phase.phase === activeExpansionPhase;
                  const isDone = phase.phase < activeExpansionPhase;
                  return (
                    <button
                      key={phase.phase}
                      type="button"
                      onClick={() => setActiveExpansionPhase(phase.phase)}
                      className={`rounded-xl border p-3 text-left lg:text-center transition-colors flex lg:flex-col items-center gap-2.5 lg:gap-1.5 ${
                        isActive
                          ? 'border-[#2D1C15] bg-[#FAF6EA]'
                          : 'border-[#E6E0D3] bg-[#FFFFFF] hover:bg-[#FDFCF9]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full text-xs font-semibold font-price tabular-nums flex items-center justify-center border shrink-0 ${
                          isActive
                            ? 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]'
                            : isDone
                              ? 'bg-[#EEF3EB] border-[#3E482A]/40 text-[#3E482A]'
                              : 'bg-[#F5F2EA] border-[#2D1C15]/15 text-[#5C473C]'
                        }`}
                      >
                        {isDone ? <Check className="w-4 h-4" /> : phase.phase}
                      </span>
                      <div className="min-w-0 flex-1 lg:w-full">
                        <div className="text-[11px] font-price tabular-nums text-[#6B4D3E]">
                          {phase.estimatedBudgetMin === 0
                            ? `Até ${formatBRL(phase.estimatedBudgetMax)}`
                            : `${formatBRL(phase.estimatedBudgetMin)} – ${formatBRL(phase.estimatedBudgetMax)}`}
                        </div>
                        <div className="text-xs font-semibold text-[#2D1C15] leading-snug mt-0.5">
                          {phase.title}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Phase Detail */}
            <div className="rounded-xl border border-[#E5DFD3] bg-[#FDFCF9] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="text-xs font-semibold text-[#3E482A]">
                  Fase {selectedExpansion.phase} · {selectedExpansion.triggerGoal}
                </div>
                <h4 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15]">
                  {selectedExpansion.title}
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#3A2A22]">
                  {selectedExpansion.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-[#E5DAC0] bg-[#FAF6EA] p-4 space-y-3">
                <div>
                  <div className="text-xs text-[#6B4D3E]">Investimento estimado (MEI/CNPJ)</div>
                  <div className="font-brand-logo text-lg font-bold text-[#2D1C15] font-price tabular-nums mt-0.5">
                    {selectedExpansion.estimatedBudgetMin === 0
                      ? `R$ 0 a ${formatBRL(selectedExpansion.estimatedBudgetMax)}`
                      : `${formatBRL(selectedExpansion.estimatedBudgetMin)} a ${formatBRL(selectedExpansion.estimatedBudgetMax)}`}
                  </div>
                </div>
                <p className="text-xs text-[#3A2A22] leading-relaxed">
                  <strong className="text-[#2D1C15]">Como financiar:</strong>{' '}
                  {selectedExpansion.fundingRule}
                </p>
                <p className="text-xs text-[#5C473C] leading-relaxed">
                  <strong className="text-[#2D1C15]">Por que nesta ordem:</strong>{' '}
                  {selectedExpansion.whyThisOrder}
                </p>
                <button
                  type="button"
                  onClick={() => setSubTab('fornecedores')}
                  className="w-full min-h-[40px] rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-medium transition-colors"
                >
                  Ver fornecedores &amp; simular orçamento
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: FORNECEDORES & ORÇAMENTO MEI / CNPJ */}
      {subTab === 'fornecedores' && (
        <div className="space-y-5">
          {/* Quick CNPJ Purchasing Guide (Jacarezinho & Zona Norte RJ) */}
          <CnpjPurchasingGuideCard />

          {/* Clean Segmented Filter for Supplier Directory */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15]">
                  Diretório Completo de Fornecedores PJ / MEI
                </h3>
                <p className="text-xs text-[#6B4D3E]">
                  Operação diária (bobina 80mm, gás P45/P13, descartáveis, limpeza 5L e todos os insumos) + expansão da marca.
                </p>
              </div>
              <div
                role="tablist"
                aria-label="Filtrar categoria de fornecedores"
                className="inline-flex items-center gap-1 p-1 rounded-[9px] bg-[#EFE6D8] border border-[#2D1C15]/10"
              >
                {(
                  [
                    { id: 'todos', label: 'Todos (8)' },
                    { id: 'operacao', label: 'Operação Diária (4)' },
                    { id: 'marca', label: 'Marca & Expansão (4)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={supplierGroupFilter === opt.id}
                    onClick={() => setSupplierGroupFilter(opt.id)}
                    className={`min-h-[32px] px-2.5 rounded-[6px] text-[11.5px] font-semibold transition-all whitespace-nowrap ${
                      supplierGroupFilter === opt.id
                        ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
                        : 'text-[#6B4D3E] hover:text-[#2D1C15]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Local RJ + Online Suppliers Directory */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SUPPLIER_CATEGORIES.filter(
                (cat) => supplierGroupFilter === 'todos' || cat.group === supplierGroupFilter
              ).map((cat) => {
                const Icon =
                  cat.icon === 'roll'
                    ? Receipt
                    : cat.icon === 'gas'
                      ? Flame
                      : cat.icon === 'disposables'
                        ? Package
                        : cat.icon === 'supplies'
                          ? UtensilsCrossed
                          : cat.icon === 'shirt'
                            ? Shirt
                            : cat.icon === 'cup'
                              ? CupSoda
                              : cat.icon === 'bag'
                                ? ShoppingBag
                                : Printer;

                return (
                  <article
                    key={cat.id}
                    className="rounded-xl border border-[#2D1C15]/10 bg-[#FFFFFF] p-4 sm:p-5 space-y-3 flex flex-col justify-between"
                  >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="text-xs font-medium text-[#3E482A] inline-flex items-center gap-1.5">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{cat.phaseRef} · Fornecedores Recomendados</span>
                        </div>
                        <h4 className="font-brand-logo text-base font-bold text-[#2D1C15] leading-snug">
                          {cat.title}
                        </h4>
                      </div>
                    </div>

                    <p className="text-xs text-[#5C473C] leading-relaxed">{cat.summary}</p>

                    <div className="space-y-2 text-xs text-[#3A2A22]">
                      <div>
                        <div className="font-semibold text-[#2D1C15] inline-flex items-center gap-1 mb-1">
                          <MapPin className="w-3.5 h-3.5 text-[#3E482A]" />
                          <span>Rio de Janeiro (Perto da Zona Norte / Centro)</span>
                        </div>
                        <ul className="space-y-1 pl-1">
                          {cat.localRioOptions.map((opt) => (
                            <li key={opt} className="leading-relaxed">
                              · {opt}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <div className="font-semibold text-[#2D1C15] inline-flex items-center gap-1 mb-1">
                          <Package className="w-3.5 h-3.5 text-[#3E482A]" />
                          <span>
                            {cat.group === 'operacao'
                              ? 'Internet & Entrega PJ (Apps B2B, Fábricas & Distribuidoras)'
                              : 'Internet (Shopee, Mercado Livre & Gráficas Online)'}
                          </span>
                        </div>
                        <ul className="space-y-1 pl-1">
                          {cat.onlineOptions.map((opt) => (
                            <li key={opt} className="leading-relaxed">
                              · {opt}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-lg bg-[#EEF3EB]/70 px-3 py-2 space-y-1">
                        <div className="font-semibold text-[#3E482A]">
                          Vantagens para MEI / CNPJ
                        </div>
                        {cat.meiCnpjAdvantages.map((adv) => (
                          <p key={adv} className="leading-relaxed text-[#2D1C15]">
                            · {adv}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#2D1C15]/8 text-[11.5px] text-[#5C473C] leading-relaxed">
                    <strong className="text-[#2D1C15]">Especificação técnica:</strong>{' '}
                    {cat.specTip}
                  </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Interactive Phase Budget Organizer (Brand Expansion) */}
          <section className="rounded-xl border border-[#2D1C15]/10 bg-[#FFFFFF] p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2D1C15]/8 pb-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#3E482A]">
                  <Calculator className="w-4 h-4 shrink-0" />
                  <span>Planejador Financeiro por Etapas · Fundo de Marca do App</span>
                </div>
                <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15] mt-0.5">
                  Organize o Orçamento de Aquisição Sem Comprometer o Caixa
                </h3>
                <p className="text-xs text-[#6B4D3E] mt-0.5">
                  Marque os itens da fase desejada para ver o valor estimado (tabela MEI/atacado) e em quantos pedidos no app o próprio canal paga a compra.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: 'Só Camisas (Fases 1–2)', phase: 2 },
                  { label: 'Camisas + Embalagem (1–3)', phase: 3 },
                  { label: 'Kit Completo (1–5)', phase: 5 },
                ].map((preset) => (
                  <button
                    key={preset.phase}
                    type="button"
                    onClick={() => selectPhasePreset(preset.phase)}
                    className="min-h-[34px] px-3 rounded-[7px] bg-[#FAF6EA] border border-[#2D1C15]/14 hover:bg-[#EFEAE0] text-xs font-medium text-[#2D1C15] whitespace-nowrap transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 divide-y divide-[#2D1C15]/6 border border-[#2D1C15]/10 rounded-xl overflow-hidden bg-[#FDFCF9]">
                {BUDGET_KIT_ITEMS.map((item) => {
                  const checked = Boolean(selectedKitIds[item.id]);
                  const subtotal = item.defaultQty * item.unitCostMei;
                  return (
                    <label
                      key={item.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                        checked ? 'bg-[#FAF6EA]/80' : 'hover:bg-[#FAF6EA]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleKitItem(item.id)}
                          className="w-4 h-4 rounded border-[#2D1C15]/30 accent-[#3E482A] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-[13px] font-medium text-[#2D1C15] leading-snug">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[#6B4D3E]">
                            Fase {item.phase} · {item.defaultQty} {item.unitLabel} ×{' '}
                            <span className="font-price tabular-nums">
                              {formatBRL(item.unitCostMei)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="text-xs sm:text-[13px] font-semibold font-price tabular-nums text-[#2D1C15] shrink-0">
                        {formatBRL(subtotal)}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="lg:col-span-4 rounded-xl border border-[#DFD3B4] bg-[#FAF6EA] p-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-[#6B4D3E]">
                      Investimento selecionado ({budgetSummary.count} itens)
                    </div>
                    <div className="font-brand-logo text-2xl font-bold text-[#3E482A] font-price tabular-nums mt-0.5">
                      {formatBRL(budgetSummary.total)}
                    </div>
                  </div>

                  <label className="block space-y-1.5 pt-2 border-t border-[#2D1C15]/10">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#4A382E] font-medium">
                        Reserva por pedido no app
                      </span>
                      <span className="font-price tabular-nums font-semibold text-[#2D1C15]">
                        {formatBRL(reservePerOrder)} / pedido
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={4}
                      step={0.5}
                      value={reservePerOrder}
                      onChange={(e) => setReservePerOrder(Number(e.target.value))}
                      className="w-full accent-[#3E482A] cursor-pointer"
                    />
                  </label>

                  <div className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/10 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#6B4D3E]">Pedidos que quitam o lote:</span>
                      <strong className="font-price tabular-nums text-[#2D1C15]">
                        {budgetSummary.ordersToFund.toLocaleString('pt-BR')} pedidos
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#6B4D3E]">Prazo estimado (caixa próprio):</span>
                      <strong className="font-price tabular-nums text-[#3E482A]">
                        ~{budgetSummary.monthsToFund.toFixed(1).replace('.', ',')} meses
                      </strong>
                    </div>
                  </div>
                </div>

                <p className="text-[11.5px] text-[#5C473C] leading-relaxed">
                  Regra de ouro: separe a reserva toda segunda-feira na conta PJ/MEI. Ao bater o valor da fase, compre à vista com desconto de CNPJ (5% a 15%).
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: 4 OFFICIAL JUICE CUPS SHOWCASE */}
      {subTab === 'copos' && <JuiceCupsCollectionPanel />}

      {/* DISCREET MODULAR INSTITUTIONAL MODULE: APRESENTAÇÃO & FRUTOS (OWNER / DEV ONLY) */}
      {canViewPresentation && (
        <section
          ref={presentationRef}
          aria-label="Módulo institucional Apresentação e Frutos"
          className="rounded-xl border border-[#2D1C15]/10 bg-[#FAF8F4] overflow-hidden transition-colors"
        >
          <button
            type="button"
            aria-expanded={showPresentationModule}
            onClick={() => setShowPresentationModule((prev) => !prev)}
            className="w-full px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F4EFE4]/75 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/10 text-[#3E482A] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#6B4D3E]">
                  Módulo Institucional · Direção
                </p>
                <h3 className="text-[13.5px] sm:text-sm font-bold text-[#2D1C15] leading-snug truncate">
                  Apresentação &amp; Frutos do Aplicativo
                </h3>
                <p className="text-[11.5px] text-[#5C473C] truncate">
                  Boas-vindas, engenharia sazonal de lucro (%) e caderno A4 da parceria.
                </p>
              </div>
            </div>

            <span className="min-h-[34px] px-1 text-[#3E482A] text-xs font-semibold inline-flex items-center gap-1 shrink-0">
              <span>{showPresentationModule ? 'Recolher' : 'Abrir'}</span>
              {showPresentationModule ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </button>

          {showPresentationModule && (
            <div className="border-t border-[#2D1C15]/10 bg-[#FFFFFF] p-3.5 sm:p-5 space-y-3">
              <React.Suspense
                fallback={
                  <div className="rounded-lg border border-[#2D1C15]/10 bg-[#FAF8F4] p-5 text-center text-xs text-[#6B4D3E]">
                    Carregando Apresentação &amp; Frutos...
                  </div>
                }
              >
                <AppValueRoiDashboard orders={orders} />
              </React.Suspense>

              <div className="pt-2 border-t border-[#2D1C15]/8 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowPresentationModule(false)}
                  className="min-h-[34px] px-1 bg-transparent text-[#5C473C] hover:text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Recolher Apresentação &amp; Frutos</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
