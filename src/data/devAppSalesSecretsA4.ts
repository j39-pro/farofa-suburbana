import { DEVELOPER_BRAND_FULL, DEVELOPER_NAME, DEVELOPER_WHATSAPP_DISPLAY } from './developer';

export type DevSecretsPrintScope = 'all' | 'strategy' | 'field';

export interface DevCoreSecretItem {
  number: string;
  title: string;
  principle: string;
  streetAction: string;
}

export interface DevOwnerArchetype {
  code: string;
  profile: string;
  hiddenFear: string;
  triggerPhrase: string;
  winningAngle: string;
}

export interface DevDemoStep {
  windowLabel: string;
  stage: string;
  whatYouDo: string;
  exactLine: string;
}

export interface DevPricingTier {
  tier: string;
  role: string;
  setupRange: string;
  monthlyRange: string;
  includes: string;
  anchorPurpose: string;
}

export interface DevMrrProjectionRow {
  clients: string;
  avgMonthly: string;
  mrrGross: string;
  annualRecurring: string;
  note: string;
}

export interface DevUpsellItem {
  offer: string;
  whenToPitch: string;
  priceAnchor: string;
}

export interface DevObjectionBlackBoxItem {
  id: string;
  objection: string;
  hiddenFear: string;
  calmResponse: string;
}

export interface DevProspectingChannel {
  id: string;
  channel: string;
  bestWindow: string;
  strategy: string;
  readyScript: string;
}

export interface DevFollowUpStep {
  id: string;
  dayLabel: string;
  objective: string;
  script: string;
}

export interface DevArmorRule {
  code: string;
  clause: string;
  whyItSavesYou: string;
  exactRule: string;
}

export interface DevOnboardingDay {
  day: string;
  milestone: string;
  deliverable: string;
}

export const DEV_SECRETS_META = {
  eyebrow: `MANUAL CONFIDENCIAL DO DESENVOLVEDOR · USO EXCLUSIVO ${DEVELOPER_BRAND_FULL.toUpperCase()}`,
  title: 'Os Segredos da Venda do App',
  subtitle:
    'Manual completo de bastidores: psicologia do comprador, demonstração ao vivo de 7 minutos, arquitetura de preço e recorrência, caixa-preta de objeções, máquina de prospecção, blindagem contratual e ritual de ativação.',
  documentCode: 'J9-DEV-SECRETS · REV 2026',
  authorLine: `${DEVELOPER_NAME} · ${DEVELOPER_BRAND_FULL} · ${DEVELOPER_WHATSAPP_DISPLAY}`,
  epigraph:
    '“Quem tenta vender código compete com o preço mais baixo do mercado. Quem vende margem protegida, paz operacional e vitrine própria no celular do cliente dita o próprio valor.”',
};

export const DEV_CORE_SECRETS: DevCoreSecretItem[] = [
  {
    number: '01',
    title: 'Venda Tempo, Margem e Paz — Nunca Código',
    principle:
      'O dono da loja não acorda querendo React, TypeScript ou PWA. Ele acorda cansado de errar pedido no áudio do WhatsApp, perder 25% em taxas e trabalhar 14 horas sem enxergar o lucro limpo.',
    streetAction:
      'Proíba-se de falar siglas técnicas na reunião. Traduza cada recurso em dinheiro salvo, minutos ganhos ou dor eliminada no horário de pico.',
  },
  {
    number: '02',
    title: 'Prospecte Quem Já Tem Movimento (Não Quem Está Quebrando)',
    principle:
      'App próprio acelera e organiza demanda existente; ele não faz milagre em produto ruim sem clientes. Quem já vende 25+ pedidos por dia sente a dor do caos hoje e tem caixa para pagar hoje.',
    streetAction:
      'Priorize negócios com fila no balcão, WhatsApp lotado ou avaliações ativas no iFood/Instagram. Se já existe fluxo, o app se paga na primeira quinzena.',
  },
  {
    number: '03',
    title: 'Coloque o App Funcionando na Mão do Dono nos Primeiros 3 Minutos',
    principle:
      'Apresentação em slide gera desconfiança; tocar num app real no próprio celular gera posse imediata. Quando o dono escolhe um prato e vê o pedido nascer organizado, o cérebro já comprou.',
    streetAction:
      'Envie o link da vitrine modelo para o WhatsApp dele na hora e peça: “Faz um pedido teste aí no seu celular como se você fosse cliente.”',
  },
  {
    number: '04',
    title: 'Quantifique a Sangria Invisível Antes de Falar Preço',
    principle:
      'R$ 1.800 parece caro no vazio. Perto de R$ 2.400/mês drenados em comissões + 3 pedidos errados por semana + clientes que desistem na fila do chat, R$ 1.800 parece uma barganha óbvia.',
    streetAction:
      'Faça a conta junto com ele no papel ou guardanapo usando os números reais da loja dele. Nunca apresente preço antes de a dor ter um valor em reais.',
  },
  {
    number: '05',
    title: 'Nunca Dê Desconto Seco — Sempre Troque por Escopo ou Contrapartida',
    principle:
      'Baixar o preço sem retirar nada destrói sua autoridade e avisa ao cliente que seu valor inicial era inflado.',
    streetAction:
      'Se pedirem desconto: ou reduza o plano (tira kit gráfico/módulos extras), ou exija contrapartida real (pagamento à vista no Pix, autorização de case-vitrine ou 2 indicações quentes).',
  },
  {
    number: '06',
    title: 'Silêncio Pós-Preço É a Arma Mais Subestimada da Negociação',
    principle:
      'A maioria dos desenvolvedores fala o preço, fica nervosa e imediatamente oferece desconto ou justifica demais. Quem fala primeiro depois do preço perde poder.',
    streetAction:
      'Diga o investimento em voz calma, olhe nos olhos e fique em silêncio absoluto por 5 a 10 segundos. Deixe o dono processar e fazer a próxima pergunta.',
  },
  {
    number: '07',
    title: 'Transforme Cada Loja Entregue em Um Vendedor 24 Horas',
    principle:
      'O melhor anúncio da J9 tek não é tráfego pago: é um app lindo rodando no bairro com o selo discreto no rodapé e um dono satisfeito que mostra o painel para outros comerciantes.',
    streetAction:
      'Mantenha o selo institucional no rodapé com link direto para seu WhatsApp e entregue o Guia do ADM (migração de clientes) para garantir que a loja realmente venda no app.',
  },
];

export const DEV_OWNER_ARCHETYPES: DevOwnerArchetype[] = [
  {
    code: 'ARQ-01',
    profile: 'O Dono Afogado no WhatsApp',
    hiddenFear: 'Errar pedido na correria, perder cliente por demora e não conseguir largar o celular nem na folga.',
    triggerPhrase: '“Quando dá 12h o WhatsApp trava e a gente acaba anotando errado.”',
    winningAngle:
      'Mostre o fluxo de pedido sem áudio + impressão automática em 80mm + resposta pronta com link. Venda alívio imediato e fim do retrabalho.',
  },
  {
    code: 'ARQ-02',
    profile: 'O Refém da Taxa de Marketplace',
    hiddenFear: 'Trabalhar dobrado só para pagar comissão e ficar sem o contato dos próprios clientes se a plataforma mudar a regra.',
    triggerPhrase: '“Eu vendo bem no aplicativo grande, mas no fim do mês quase não sobra.”',
    winningAngle:
      'Não mande sair do marketplace. Mostre o plano de migração gradual: usar o app grande para captar cliente novo e converter a recompra para o app próprio com taxa zero.',
  },
  {
    code: 'ARQ-03',
    profile: 'O Perfeccionista de Marca',
    hiddenFear: 'Parecer amador perto de redes grandes ou entregar um visual genérico igual ao do concorrente.',
    triggerPhrase: '“Eu cuido de cada detalhe da minha comida/loja, não quero nada feio.”',
    winningAngle:
      'Mostre identidade exclusiva, paleta sob medida, fotos com acabamento editorial, criador de oferta no app e uniformes/copos alinhados. Venda prestígio de marca grande.',
  },
  {
    code: 'ARQ-04',
    profile: 'O Cético de Tecnologia',
    hiddenFear: 'Pagar por algo complexo que nem ele nem os funcionários vão conseguir usar, ou depender de sistema que cai na sexta à noite.',
    triggerPhrase: '“Eu não entendo nada de computador, já comprei sistema e ficou parado.”',
    winningAngle:
      'Mostre que funciona no celular sem instalar nada, abre até com sinal fraco (offline/Workbox), tem botões grandes em português claro e você entrega tudo cadastrado no dia 1.',
  },
];

export const DEV_SEVEN_MIN_DEMO: DevDemoStep[] = [
  {
    windowLabel: '00:00 — 01:00',
    stage: 'Diagnóstico em 3 Perguntas (Sem Abrir Tela Ainda)',
    whatYouDo:
      'Mantenha o celular virado para baixo. Faça 3 perguntas curtas para descobrir volume diário, canal atual e maior dor no pico.',
    exactLine:
      '“Antes de te mostrar qualquer coisa: hoje vocês tiram mais ou menos quantos pedidos por dia? A maioria vem pelo WhatsApp ou por aplicativo de entrega? E na hora do pico, o que mais toma tempo ou dá erro aí?”',
  },
  {
    windowLabel: '01:00 — 03:00',
    stage: 'Experiência do Cliente na Mão Dele',
    whatYouDo:
      'Mande o link no WhatsApp dele agora. Deixe ele tocar nas fotos, montar o pedido, ver o valor total claro e finalizar sem baixar app na loja.',
    exactLine:
      '“Clica nesse link. Imagina que você é seu cliente às 12h15 com fome. Em menos de 25 segundos ele escolhe tudo sem mandar um áudio e sem perguntar preço.”',
  },
  {
    windowLabel: '03:00 — 05:00',
    stage: 'Bastidores do ADM (O Momento UAU)',
    whatYouDo:
      'Mostre o pedido caindo organizado no painel ADM, o cupom 80mm pronto para a cozinha, o estoque/insumos e o Criador de Oferta editável para Status/Instagram.',
    exactLine:
      '“Olha como chega para a sua cozinha: item, observação, endereço e pagamento conferido. E quando quiser fazer promoção no dia parado, você cria a arte pronta em 30 segundos aqui dentro.”',
  },
  {
    windowLabel: '05:00 — 07:00',
    stage: 'Conta de Guardanapo + Fechamento Calmo',
    whatYouDo:
      'Use o volume que ELE respondeu no minuto 1. Calcule quanto 10 pedidos/dia migrados poupam no mês. Apresente as 3 opções, destaque a do meio e fique em silêncio.',
    exactLine:
      '“Com 10 pedidos por dia passando direto pelo seu app, você retém cerca de R$ 1.800 por mês que hoje vazam em taxa e erro. O investimento mensal é uma fração disso. Entre o plano Essencial e o Operação Completa, qual faz mais sentido para a fase atual da loja?”',
  },
];

export const DEV_PRICING_ARCHITECTURE: DevPricingTier[] = [
  {
    tier: 'Plano 01 · Vitrine Essencial',
    role: 'Porta de entrada sem atrito',
    setupRange: 'R$ 950 a R$ 1.400',
    monthlyRange: 'R$ 120 a R$ 180 / mês',
    includes:
      'Cardápio/catálogo interativo personalizado com a identidade da marca, carrinho inteligente, envio estruturado ao WhatsApp e link oficial instalável (PWA).',
    anchorPurpose: 'Elimina o “não tenho caixa agora” e serve de degrau para upgrade em 60 dias.',
  },
  {
    tier: 'Plano 02 · Operação Completa (ÂNCORA)',
    role: 'Melhor custo-benefício (alvo de 70% das vendas)',
    setupRange: 'R$ 1.800 a R$ 2.800',
    monthlyRange: 'R$ 220 a R$ 350 / mês',
    includes:
      'Tudo do Essencial + Portal ADM completo, gestão de pedidos em tempo real, cupom térmico 80mm, cupons promocionais, estoque/insumos, Modo Offline e Kit de Divulgação.',
    anchorPurpose: 'O plano desenhado para ser escolhido: entrega operação de rede grande por uma fração do custo.',
  },
  {
    tier: 'Plano 03 · Marca & Escala VIP',
    role: 'Ancoragem alta e projetos sob medida',
    setupRange: 'R$ 3.500 a R$ 5.500',
    monthlyRange: 'R$ 420 a R$ 650 / mês',
    includes:
      'Tudo do Operação Completa + criação/refino de identidade visual, artes impressas (QR de balcão, sacola, uniformes), treinamento presencial da equipe e evolução mensal prioritária.',
    anchorPurpose: 'Faz o Plano 02 parecer extremamente acessível e captura marcas maduras que querem tudo pronto.',
  },
];

export const DEV_MRR_PROJECTION: DevMrrProjectionRow[] = [
  {
    clients: '5 lojas ativas',
    avgMonthly: 'R$ 250 / loja',
    mrrGross: 'R$ 1.250 / mês',
    annualRecurring: 'R$ 15.000 / ano',
    note: 'Cobre ferramentas, nuvem e dá tração inicial com 5 vitrines no bairro.',
  },
  {
    clients: '10 lojas ativas',
    avgMonthly: 'R$ 280 / loja',
    mrrGross: 'R$ 2.800 / mês',
    annualRecurring: 'R$ 33.600 / ano',
    note: 'Base previsível mesmo em meses sem novas vendas de implantação.',
  },
  {
    clients: '15 lojas ativas',
    avgMonthly: 'R$ 300 / loja',
    mrrGross: 'R$ 4.500 / mês',
    annualRecurring: 'R$ 54.000 / ano',
    note: 'Liberdade financeira operacional + receita extra de setups e upsells.',
  },
  {
    clients: '25 lojas ativas',
    avgMonthly: 'R$ 320 / loja',
    mrrGross: 'R$ 8.000 / mês',
    annualRecurring: 'R$ 96.000 / ano',
    note: 'Negócio sólido de software recorrente com indicações orgânicas constantes.',
  },
];

export const DEV_UPSELL_MENU: DevUpsellItem[] = [
  {
    offer: 'Kit Gráfico & QR de Conversão (Tag de Sacola + Display de Balcão)',
    whenToPitch: 'No fechamento ou na entrega do Dia 7',
    priceAnchor: '+ R$ 250 a R$ 450 (avulso)',
  },
  {
    offer: 'Sessão de Fotos / Tratamento Editorial do Cardápio (15 itens)',
    whenToPitch: 'Quando a loja só tem fotos escuras de celular',
    priceAnchor: '+ R$ 350 a R$ 600 (avulso)',
  },
  {
    offer: 'Domínio Próprio (.com.br) + E-mail Profissional Configurado',
    whenToPitch: 'Na ativação para dar autoridade máxima ao link',
    priceAnchor: '+ R$ 180 setup + repasse anual',
  },
  {
    offer: 'Módulos Extras Sob Demanda (Fidelidade, Multi-Unidade, Catálogo B2B)',
    whenToPitch: 'Após 60 dias de uso ativo com faturamento comprovado',
    priceAnchor: '+ R$ 450 a R$ 1.200 por módulo',
  },
];

export const DEV_RED_FLAGS: string[] = [
  'Cliente que pede “faz aí de graça primeiro e se eu gostar eu pago” — quem não investe 50% de sinal não valoriza a implantação nem vai divulgar o app.',
  'Negócio que ainda não abriu, não tem cardápio definido e quer que você invente o preço e o modelo de operação dele.',
  'Comerciante que desrespeita prazos ou exige alterações às 23h sem contrato — esse perfil consome o tempo de 5 bons clientes.',
  'Quem quer “clonar o iFood inteiro” pagando valor de cardápio simples — alinhe o escopo por escrito antes de abrir o editor.',
  'Loja sem comprometimento mínimo do dono para mandar o link no WhatsApp — sem adoção do dono, ele culpará o app na renovação.',
];

export const DEV_OBJECTIONS_BLACK_BOX: DevObjectionBlackBoxItem[] = [
  {
    id: 'obj-1',
    objection: '“Achei caro / agora estou sem dinheiro.”',
    hiddenFear: 'Medo de gastar e não ver o retorno voltar para o caixa rápido.',
    calmResponse:
      '“Eu entendo perfeitamente, ninguém deve jogar dinheiro fora. Por isso vamos olhar o número real: se hoje saem 8 pedidos por dia pagando taxa ou dando retrabalho, você já está pagando esse valor todo mês sem ficar com nada. Se começar pelo plano Essencial, com 1 pedido a mais por dia o sistema já se paga e sobra lucro.”',
  },
  {
    id: 'obj-2',
    objection: '“Meus clientes são simples e só sabem pedir no WhatsApp.”',
    hiddenFear: 'Achar que o público do bairro vai rejeitar tecnologia complicada.',
    calmResponse:
      '“Exatamente por isso o nosso app foi desenhado para o cliente comum: não precisa baixar nada na loja de aplicativos, não pede cadastro longo e abre num toque direto do link que você manda no WhatsApp. Até quem nunca usou app de entrega consegue montar o pedido olhando as fotos em 20 segundos.”',
  },
  {
    id: 'obj-3',
    objection: '“Eu já estou no iFood / 99Food, não preciso de outro app.”',
    hiddenFear: 'Confundir app próprio com substituir o marketplace da noite para o dia.',
    calmResponse:
      '“Você não precisa sair do marketplace — ele é ótimo para trazer cliente novo pela primeira vez. O erro caro é pagar 25% de comissão na 2ª, 3ª e 10ª compra do mesmo cliente que já te conhece. O seu app próprio serve para transformar cliente do marketplace em cliente fiel da sua casa, com taxa zero.”',
  },
  {
    id: 'obj-4',
    objection: '“Não tenho tempo para ficar cadastrando produto e foto.”',
    hiddenFear: 'Achar que vai ganhar mais uma tarefa chata no meio da correria.',
    calmResponse:
      '“Você não cadastra nada sozinho. Você só me manda as fotos ou o cardápio atual pelo WhatsApp e eu entrego a loja 100% montada, testada e pronta para vender em até 7 dias. Depois disso, trocar um preço ou pausar um item leva 10 segundos no celular.”',
  },
  {
    id: 'obj-5',
    objection: '“E se a internet oscilar ou o app cair na hora do pico?”',
    hiddenFear: 'Trauma de sistema travar na sexta à noite com a cozinha cheia.',
    calmResponse:
      '“A estrutura roda em nuvem moderna com tecnologia de cache inteligente (PWA/Workbox): o cardápio e os pedidos carregam rápido mesmo em 4G fraco e o painel continua operando sem travar sua fila. Além disso, você tem suporte direto comigo, sem fila de robô.”',
  },
  {
    id: 'obj-6',
    objection: '“Gostei muito, vou pensar com calma / falar com meu sócio.”',
    hiddenFear: 'Falta de clareza em 1 detalhe específico ou inércia natural de decisão.',
    calmResponse:
      '“Claro, decisão boa se toma com calma. Para eu te ajudar a conversar com seu sócio com dados na mão: o que ficou com mais dúvida — o retorno financeiro, o prazo de entrega ou como os clientes vão migrar? Se quiser, já deixo o link da vitrine de demonstração aqui para você mostrar para ele hoje à noite e falamos amanhã às 15h.”',
  },
  {
    id: 'obj-7',
    objection: '“O filho de um amigo / um site pronto faz por R$ 49 por mês.”',
    hiddenFear: 'Comparar sistema genérico engessado com solução personalizada + acompanhamento.',
    calmResponse:
      '“Existem opções de R$ 49 mesmo, e para quem só quer um PDF online às vezes serve. A diferença aqui é que eu entrego identidade exclusiva da sua marca, painel ADM sob medida, modo offline, kit de artes para divulgação e suporte direto com quem construiu o código — sem deixar sua loja com cara de catálogo genérico igual ao do concorrente.”',
  },
  {
    id: 'obj-8',
    objection: '“Posso testar grátis por 30 dias antes de pagar?”',
    hiddenFear: 'Querer transferir 100% do risco para você sem se comprometer.',
    calmResponse:
      '“A demonstração completa já está aberta no seu celular para você testar cada botão hoje mesmo sem custo. Como a implantação envolve personalizar sua marca, cadastrar todo o catálogo e configurar sua operação real, trabalhamos com sinal de 50% para iniciar e os outros 50% só quando o seu app estiver no ar e aprovado por você.”',
  },
];

export const DEV_PROSPECTING_CHANNELS: DevProspectingChannel[] = [
  {
    id: 'prosp-presencial',
    channel: '01. Visita Presencial Cirúrgica no Bairro',
    bestWindow: 'Terça a Quinta, das 15h00 às 17h00 (fora do pico de almoço e jantar)',
    strategy:
      'Compre algo simples antes (gera reciprocidade instantânea), elogie o produto com sinceridade e mostre o app modelo rodando no seu celular em 90 segundos. Nunca aborde no horário de fila.',
    readyScript:
      '“Parabéns pelo tempero/atendimento, está excelente! Eu sou desenvolvedor aqui da região (J9 tek) e criei um aplicativo próprio para comércios como o seu receberem pedidos direto sem pagar taxa de plataforma e sem bagunça no WhatsApp. Posso te mandar um link modelo no seu WhatsApp para você testar em 30 segundos quando der uma folga?”',
  },
  {
    id: 'prosp-instagram',
    channel: '02. Abordagem Cirúrgica no Instagram (DM)',
    bestWindow: 'Segunda a Quinta, entre 10h00 e 11h00 ou 15h30 e 17h00',
    strategy:
      'Escolha negócios que já postam fotos boas e têm link de WhatsApp simples na bio. Comente algo real sobre um produto específico deles antes de oferecer a demonstração.',
    readyScript:
      '“Oi, pessoal da [Nome da Loja]! Vi a foto do [Produto X] de vocês, apresentação impecável. Notei que hoje o pedido vai direto pro WhatsApp manual. Eu desenvolvo aplicativos próprios sob medida para marcas locais (com cardápio interativo, painel de pedidos e zero comissão). Posso te enviar um link de uma loja funcionando para você conhecer sem compromisso?”',
  },
  {
    id: 'prosp-whatsapp',
    channel: '03. WhatsApp Anti-Spam (Curto, Educado e Visual)',
    bestWindow: 'Fora do horário de almoço (15h às 17h) — máximo 3 linhas + 1 pergunta',
    strategy:
      'Nunca mande textão, áudio de 3 minutos nem PDF pesado na primeira mensagem. Peça permissão para enviar o link interativo.',
    readyScript:
      '“Olá, [Nome]! Tudo bem? Sou o Julio, da J9 tek — Design & Soluções. Ajudo restaurantes e lojas da região a terem seu próprio aplicativo de pedidos (sem taxa por venda e com painel completo). Posso te mandar um exemplo real funcionando no celular para você ver em 1 minuto?”',
  },
];

export const DEV_FOLLOWUP_CADENCE: DevFollowUpStep[] = [
  {
    id: 'fu-d1',
    dayLabel: 'Dia 1 · 24h após a demo',
    objective: 'Reforçar valor sem parecer desesperado e abrir espaço para dúvida.',
    script:
      '“Oi, [Nome]! Passando só para saber se conseguiu testar o link com calma ou mostrar para a equipe. Se surgiu qualquer dúvida sobre o funcionamento ou a migração dos clientes, estou por aqui!”',
  },
  {
    id: 'fu-d3',
    dayLabel: 'Dia 3 · Prova de Valor Prática',
    objective: 'Enviar um micro-insight útil (não cobrar resposta).',
    script:
      '“Oi, [Nome]! Estava preparando uma arte de divulgação para um cliente e lembrei da [Nome da Loja]. Só para você visualizar: no seu app já vai incluso o criador de oferta para postar no Status e puxar pedido direto no fim de semana. Quando quiser ver como ficaria com a sua logo, me avisa!”',
  },
  {
    id: 'fu-d7',
    dayLabel: 'Dia 7 · Conta de Retorno Curta',
    objective: 'Reacender urgência pelo dinheiro que continua vazando toda semana.',
    script:
      '“Tudo certo, [Nome]? Pensei naquela conta que fizemos: mais uma semana de pico no atendimento manual ou pagando taxa já empata com o valor mensal do app. Tenho 1 vaga de implantação abrindo esta semana para entregar tudo pronto em 7 dias. Quer que eu reserve para a [Nome da Loja]?”',
  },
  {
    id: 'fu-d14',
    dayLabel: 'Dia 14 · Encerramento Elegante (Gatilho de Escassez)',
    objective: 'Fechar o ciclo com postura profissional — costuma gerar a maior taxa de resposta.',
    script:
      '“Oi, [Nome]! Como imagino que a correria esteja grande por aí, não quero te incomodar. Vou encerrar a proposta por enquanto para não lotar seu WhatsApp, mas minha porta segue aberta se quiser retomar no mês que vem. Sucesso nas vendas por aí!”',
  },
];

export const DEV_VIRAL_FOOTER_LOOP: string[] = [
  'Selo de Autoria no Rodapé: todo app entregue leva discretamente “Tecnologia J9 tek — Design & Soluções” com link pré-preenchido para o seu WhatsApp comercial. Donos de outros comércios que compram na loja clicam ali toda semana.',
  'Estratégia Cliente-Vitrine: ofereça 1 mês de isenção da manutenção mensal para o lojista que indicar outro comerciante que feche implantação. Custo zero de anúncio e lead 100% quente.',
  'Estudo de Caso Local: após 30 dias de operação, peça um depoimento curto em áudio/texto do dono (“antes eu perdia X horas / agora sai tudo organizado”). Um depoimento real do bairro vale mais que 100 anúncios.',
];

export const DEV_COMMERCIAL_ARMOR: DevArmorRule[] = [
  {
    code: 'BLIND-01',
    clause: 'Sinal de 50% Antes da Primeira Linha de Personalização',
    whyItSavesYou: 'Filtra curiosos imediatamente e garante remuneração do seu tempo de setup.',
    exactRule: '50% na assinatura/aprovação da proposta + 50% na publicação oficial da loja em produção.',
  },
  {
    code: 'BLIND-02',
    clause: 'Propriedade Intelectual do Motor J9 vs. Licença de Uso',
    whyItSavesYou: 'Impede que um cliente tente revender seu código-fonte ou levar o sistema para outro dev.',
    exactRule:
      'A marca, fotos, cardápio e base de clientes pertencem 100% à loja. A arquitetura, código-fonte e motor do software permanecem propriedade exclusiva da J9 tek sob licença comercial ativa.',
  },
  {
    code: 'BLIND-03',
    clause: 'Fronteira Escrita de Escopo (Antídoto contra “Só Mais Uma Coisinha”)',
    whyItSavesYou: 'Evita que um projeto de R$ 2.000 vire 3 meses de alterações infinitas sem receita.',
    exactRule:
      'Liste no contrato exatamente o que está incluso + limite de 2 rodadas de ajuste visual na implantação. Pedidos fora do escopo entram como orçamento de módulo extra.',
  },
  {
    code: 'BLIND-04',
    clause: 'Governança da Mensalidade & Suspensão Elegante',
    whyItSavesYou: 'Garante adimplência sem briga e sem prejudicar a imagem pública de forma agressiva.',
    exactRule:
      'A mensalidade cobre hospedagem, manutenção, atualizações e suporte. Em atraso superior a 10 dias após aviso amigável, o Portal ADM entra em pausa de licença (preservando dados e vitrine até regularização).',
  },
  {
    code: 'BLIND-05',
    clause: 'Comunicação e SLA em Horário Comercial',
    whyItSavesYou: 'Protege sua saúde mental e evita virar funcionário 24h do cliente.',
    exactRule:
      'Suporte operacional de rotina em horário comercial; canal emergencial reservado exclusivamente para indisponibilidade crítica de pedidos.',
  },
  {
    code: 'BLIND-06',
    clause: 'Termo de Entrega + Guia do ADM no Dia da Virada',
    whyItSavesYou: 'Elimina o “não sabia como usar” e faz o cliente realmente migrar vendas para o app.',
    exactRule:
      'Entregue o app acompanhado do Documento Exclusivo do ADM (Vantagens & Marketing de Migração) para que o dono saiba exatamente como converter seus clientes nos primeiros 30 dias.',
  },
];

export const DEV_ONBOARDING_7_DAYS: DevOnboardingDay[] = [
  {
    day: 'Dia 1',
    milestone: 'Kickoff & Coleta Rápida',
    deliverable: 'Recebimento do sinal de 50%, logo, cardápio/preços, horários, chave Pix e WhatsApp oficial.',
  },
  {
    day: 'Dia 2–3',
    milestone: 'Identidade & Catálogo Vivo',
    deliverable: 'Aplicação das cores da marca, cadastro dos itens, fotos otimizadas e criação do primeiro cupom de boas-vindas.',
  },
  {
    day: 'Dia 4–5',
    milestone: 'Revisão Guiada & Ajustes',
    deliverable: 'Envio do link de homologação para o dono testar no celular e rodada única de ajustes finos.',
  },
  {
    day: 'Dia 6',
    milestone: 'Treinamento Relâmpago (20 min)',
    deliverable: 'Simulação de 3 pedidos reais, impressão 80mm, troca de preço e uso do Criador de Oferta com o dono/equipe.',
  },
  {
    day: 'Dia 7',
    milestone: 'Virada Oficial + Entrega do Guia do ADM',
    deliverable: 'Quitação dos 50% finais, link na bio/WhatsApp, QR Code no balcão e entrega do Plano de Migração de 30 Dias do ADM.',
  },
];

export const DEV_CLOSING_CHECKLIST = {
  preMeeting: [
    'Celular carregado (> 70%), internet 4G/5G ativa e link da loja-vitrine aberto e testado 5 minutos antes.',
    'Notificações do celular no silencioso (Não Perturbe) para nada interromper a demonstração.',
    'Tabela dos 3 planos e Conta de Guardanapo frescas na mente (sem parecer que está inventando preço na hora).',
    'Conhecer o nome do dono, o carro-chefe da loja e o canal onde ele vende hoje (Instagram/WhatsApp/iFood).',
  ],
  postClosing: [
    'Enviar proposta resumida + contrato claro de licença e escopo no mesmo dia (enquanto o entusiasmo está quente).',
    'Confirmar pagamento do sinal de 50% antes de iniciar personalizações.',
    'Criar pasta do cliente com logo, cardápio, paleta e cronograma dos 7 dias.',
    'Agendar lembrete de acompanhamento no Dia 15 e Dia 30 para colher depoimento e pedir 2 indicações.',
  ],
};

export function buildDevAppSalesSecretsMarkdown(scope: DevSecretsPrintScope = 'all'): string {
  const showStrategy = scope === 'all' || scope === 'strategy';
  const showField = scope === 'all' || scope === 'field';
  const lines: string[] = [];

  lines.push(`# ${DEV_SECRETS_META.title}`);
  lines.push(DEV_SECRETS_META.subtitle);
  lines.push('');
  lines.push(`> ${DEV_SECRETS_META.epigraph}`);
  lines.push('');

  if (showStrategy) {
    lines.push('## Parte I — Psicologia, Demonstração & Arquitetura de Preço');
    lines.push('');
    lines.push('### 01. Os 7 Segredos Ocultos da Venda de Apps');
    DEV_CORE_SECRETS.forEach((s) => {
      lines.push(`- **${s.number}. ${s.title}**: ${s.principle} *Na prática:* ${s.streetAction}`);
    });
    lines.push('');

    lines.push('### 02. Os 4 Arquétipos de Donos de Loja');
    DEV_OWNER_ARCHETYPES.forEach((a) => {
      lines.push(`- **${a.profile}** (${a.code})`);
      lines.push(`  - Medo oculto: ${a.hiddenFear}`);
      lines.push(`  - Frase-gatilho: ${a.triggerPhrase}`);
      lines.push(`  - Ângulo vencedor: ${a.winningAngle}`);
    });
    lines.push('');

    lines.push('### 03. Roteiro de Demonstração ao Vivo em 7 Minutos');
    DEV_SEVEN_MIN_DEMO.forEach((d) => {
      lines.push(`- **${d.windowLabel} · ${d.stage}**: ${d.whatYouDo}`);
      lines.push(`  - Fala sugerida: ${d.exactLine}`);
    });
    lines.push('');

    lines.push('### 04. Arquitetura de Preço, Recorrência (MRR) & Sinais Vermelhos');
    DEV_PRICING_ARCHITECTURE.forEach((t) => {
      lines.push(`- **${t.tier}** (${t.role}): Implantação ${t.setupRange} | Mensal ${t.monthlyRange}`);
      lines.push(`  - Inclui: ${t.includes}`);
      lines.push(`  - Função de ancoragem: ${t.anchorPurpose}`);
    });
    lines.push('');
    lines.push('#### Efeito Composto da Recorrência (MRR)');
    DEV_MRR_PROJECTION.forEach((m) => {
      lines.push(`- ${m.clients} (${m.avgMonthly}) -> **${m.mrrGross}** (${m.annualRecurring}) — ${m.note}`);
    });
    lines.push('');
    lines.push('#### Catálogo de Upsells');
    DEV_UPSELL_MENU.forEach((u) => {
      lines.push(`- **${u.offer}** (${u.priceAnchor}) — Quando ofertar: ${u.whenToPitch}`);
    });
    lines.push('');
    lines.push('#### Quando Dizer NÃO (Sinais Vermelhos)');
    DEV_RED_FLAGS.forEach((r) => lines.push(`- ${r}`));
    lines.push('');
  }

  if (showField) {
    lines.push('## Parte II — Objeções de Rua, Prospecção & Blindagem Comercial');
    lines.push('');
    lines.push('### 05. Caixa-Preta das 8 Objeções Difíceis');
    DEV_OBJECTIONS_BLACK_BOX.forEach((o) => {
      lines.push(`- **${o.objection}**`);
      lines.push(`  - Medo oculto: ${o.hiddenFear}`);
      lines.push(`  - Resposta calma: ${o.calmResponse}`);
    });
    lines.push('');

    lines.push('### 06. Máquina de Prospecção Local, Follow-up & Loop Viral');
    DEV_PROSPECTING_CHANNELS.forEach((p) => {
      lines.push(`- **${p.channel}** (${p.bestWindow})`);
      lines.push(`  - Estratégia: ${p.strategy}`);
      lines.push(`  - Script pronto: ${p.readyScript}`);
    });
    lines.push('');
    lines.push('#### Cadência de Follow-up em 4 Toques');
    DEV_FOLLOWUP_CADENCE.forEach((f) => {
      lines.push(`- **${f.dayLabel}** (${f.objective}): ${f.script}`);
    });
    lines.push('');
    lines.push('#### Motor Viral do Rodapé & Cliente-Vitrine');
    DEV_VIRAL_FOOTER_LOOP.forEach((v) => lines.push(`- ${v}`));
    lines.push('');

    lines.push('### 07. Blindagem Comercial, Onboarding de 7 Dias & Checklists');
    DEV_COMMERCIAL_ARMOR.forEach((c) => {
      lines.push(`- **${c.code} · ${c.clause}**: ${c.exactRule} (*Por que protege:* ${c.whyItSavesYou})`);
    });
    lines.push('');
    lines.push('#### Ritual de Onboarding VIP em 7 Dias');
    DEV_ONBOARDING_7_DAYS.forEach((o) => {
      lines.push(`- **${o.day} · ${o.milestone}**: ${o.deliverable}`);
    });
    lines.push('');
    lines.push('#### Checklist Pré-Reunião');
    DEV_CLOSING_CHECKLIST.preMeeting.forEach((i) => lines.push(`- [ ] ${i}`));
    lines.push('');
    lines.push('#### Checklist Pós-Fechamento');
    DEV_CLOSING_CHECKLIST.postClosing.forEach((i) => lines.push(`- [ ] ${i}`));
  }

  return lines.join('\n');
}
