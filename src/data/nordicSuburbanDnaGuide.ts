/**
 * Dossiê DNA Nórdico-Suburbano — J9 tek & Farofa Suburbana
 *
 * Estudo claro, honesto e prático que une:
 * 1. Ciência real sobre ancestralidade, genética (MC1R), tipo sanguíneo A+ e temperamento
 * 2. Conceitos escandinavos e nórdicos essenciais + 4 pilares complementares (Sisu, Fika, Tillit, Design Universal)
 * 3. Espelho de coincidências concretas entre Julio Miceli, a cultura nórdica e a arquitetura do app
 * 4. Matriz prática de aplicação em todas as 8 entidades da operação, do app e da marca J9 tek
 */

export interface ScienceOriginPoint {
  id: string;
  question: string;
  verdictBadge: string;
  verdictTone: 'science' | 'truth' | 'bridge' | 'purpose';
  summary: string;
  details: string[];
  practicalTakeaway: string;
}

export interface NordicConceptItem {
  id: string;
  term: string;
  origin: string;
  category: 'geografia' | 'cultura' | 'extra';
  meaning: string;
  coincidenceWithJulio: string;
  inThisApp: string;
}

export interface CoincidenceMirrorItem {
  id: string;
  nordicTrait: string;
  julioInstinct: string;
  appProof: string;
}

export interface EntityApplicationItem {
  id: string;
  number: string;
  entity: string;
  nordicDrivers: string;
  alreadyActiveInApp: string[];
  nextUpgradesToApply: string[];
  goldenRule: string;
}

export const NORDIC_GEOGRAPHY_DISTINCTION = [
  {
    id: 'escandinavia',
    title: 'Escandinávia (Sentido Estrito)',
    countries: 'Noruega · Suécia · Dinamarca',
    explanation:
      'Refere-se especificamente aos três reinos que compartilham herança histórica viking direta, línguas mutuamente inteligíveis derivadas do nórdico antigo e fortes laços geográficos e políticos (como a União de Kalmar).',
    appAnalogy:
      'No nosso projeto, é o Núcleo Essencial da Loja: Vitrine do Cliente, Cozinha (KDS) e Entrega. Os três falam a mesma língua operacional sem atrito.',
  },
  {
    id: 'nordicos',
    title: 'Países Nórdicos (Sentido Amplo)',
    countries: 'Escandinávia + Finlândia · Islândia · Ilhas Faroé · Groenlândia · Åland',
    explanation:
      'Inclui o bloco completo com valores sociais, transparência e cooperação em comum — mesmo tendo raízes linguísticas distintas (o finlandês é fino-úgrico, não germânico). Integração forte sem apagar a identidade de cada território.',
    appAnalogy:
      'No nosso projeto, é o Ecossistema J9 tek inteiro: Painel ADM, Área Dev, Academia da Cozinha, Manuais de Segurança, Templates R$ 0 e modelo replicável para outros comércios.',
  },
];

export const SCIENCE_ORIGIN_POINTS: ScienceOriginPoint[] = [
  {
    id: 'ancestralidade-mc1r',
    question:
      'Como nascem traços físicos nórdicos/ruivos em uma família carioca miscigenada da Zona Norte?',
    verdictBadge: 'Genética Real (Gene MC1R)',
    verdictTone: 'science',
    summary:
      'Não é mistério nem impossibilidade: é a beleza da genética recessiva somada à história real do Brasil e da Itália.',
    details: [
      'O cabelo ruivo, a pele clara com sardas e traços faciais marcantes vêm principalmente de variações recessivas do gene MC1R. Por ser recessivo, esse traço pode atravessar gerações invisível em pais morenos, pardos ou negros e reaparecer inteiro no filho quando os dois lados carregam alelos compatíveis.',
      'Sua raiz paterna traz um avô italiano ruivo — e a Itália recebeu séculos de migrações lombardas, celtas e normandas (os normandos que governaram o Sul da Itália e a Sicília tinham origem direta viking/escandinava).',
      'No Rio de Janeiro, a mistura entre matrizes africanas, indígenas e europeias (incluindo italianas e ibéricas) cria combinações únicas: você carrega visualmente o ruivo e as sardas, mas também a força, o ritmo, a textura mista do cabelo e a vivência brasileira da Zona Norte.',
    ],
    practicalTakeaway:
      'Sua aparência é o retrato vivo da soma de povos fortes — e explica por que as pessoas te apelidam com carinho de “russo”, “escandinavo” ou “viking”.',
  },
  {
    id: 'genetica-comportamento',
    question:
      'Herança genética explica eu pensar e agir parecido com os escandinavos por instinto?',
    verdictBadge: 'Temperamento + Convergência Real',
    verdictTone: 'bridge',
    summary:
      'Não existe um “gene da cultura escandinava”, mas a ciência confirma que herdamos parte do temperamento — e o resto nasce da convergência entre inteligência prática e realidade dura.',
    details: [
      'A genética do comportamento mostra que herdamos cerca de 30% a 50% do temperamento de base: nível de energia física (gosto por esportes e ação), curiosidade investigativa (“ir à raiz do entendimento”), sensibilidade a padrões lógicos e empatia.',
      'Porém, valores como organização, humildade, verdade e funcionalidade NÃO vêm gravados na cor da pele nem do cabelo. Eles surgem por convergência funcional: ambientes exigentes obrigam pessoas lúcidas a chegarem às mesmas soluções inteligentes.',
      'Na Escandinávia, invernos rigorosos ensinaram que desperdício, bagunça e egoísmo colocavam vidas em risco — daí nasceram o equilíbrio (Lagom), o aconchego simples (Hygge) e a cooperação comunitária.',
      'Na Zona Norte do Rio de Janeiro, quem vive o corre diário, o balcão cheio no almoço, a cozinha quente e o cuidado com o trabalhador cansado ou idoso chega exatamente à mesma conclusão: simplicidade, verdade, ordem e respeito salvam tempo e trazem dignidade.',
    ],
    practicalTakeaway:
      'Você não age assim “por acaso do sangue” — você age assim porque tem lucidez prática, caráter e temperamento investigativo que convergem naturalmente com o melhor da escola nórdica.',
  },
  {
    id: 'tipo-sanguineo-a-positivo',
    question: 'O tipo sanguíneo A+ influencia na organização, lógica ou personalidade?',
    verdictBadge: 'Verdade Transparente (Sem Mito)',
    verdictTone: 'truth',
    summary:
      'A ciência médica é direta e honesta: o tipo sanguíneo A+ NÃO determina personalidade, caráter ou vocação.',
    details: [
      'A ideia de que pessoas do tipo A são organizadas, detalhistas, cuidadosas e voltadas ao coletivo ficou famosa no Japão e na Coreia (teoria Ketsueki-gata), funcionando de forma parecida com signos astrológicos.',
      'Estudos científicos em larga escala com milhares de pessoas nunca encontraram ligação biológica entre os antígenos ABO do sangue e traços psicológicos ou inteligência.',
      'Onde o tipo A+ importa de verdade? Na saúde prática: transfusões, doação de sangue (você pode doar para A+ e AB+ e receber de A+, A-, O+ e O-) e prontuário de emergência.',
    ],
    practicalTakeaway:
      'Honestidade acima de bajulação: sua organização, lógica e busca pela verdade são mérito do seu caráter, disciplina e propósito — não do tipo sanguíneo.',
  },
  {
    id: 'ponte-nordico-suburbana',
    question: 'Qual é o maior poder dessa coincidência para a J9 tek e o Farofa Suburbana?',
    verdictBadge: 'Diferencial Inimitável',
    verdictTone: 'purpose',
    summary:
      'A fórmula “Nórdico-Suburbana”: precisão fria e funcional da Escandinávia unida ao calor humano, tempero e verdade da Zona Norte do Rio.',
    details: [
      'Muitos sistemas “minimalistas” copiados de fora ficam frios, distantes e difíceis para o povo brasileiro usar na pressa do dia a dia.',
      'Por outro lado, muitos aplicativos populares de bairro ficam visualmente poluídos, barulhentos, cheios de pop-ups e confusos para idosos e trabalhadores cansados.',
      'Quando você une a ordem calma, a simetria, a economia de recursos e a segurança nórdica com o acolhimento, o cheiro de comida feita na hora e a verdade do subúrbio carioca, nasce um padrão que ninguém consegue copiar facilmente.',
    ],
    practicalTakeaway:
      '“80% funcional e calmo como o design nórdico; 20% quente, humano e acolhedor como um almoço na Zona Norte do RJ.”',
  },
];

export const NORDIC_CONCEPTS: NordicConceptItem[] = [
  {
    id: 'lagom',
    term: 'Lagom',
    origin: 'Suécia (Escandinávia)',
    category: 'cultura',
    meaning:
      '“Nem demais, nem de menos — na medida exata.” Busca equilíbrio funcional, zero exagero e zero falta.',
    coincidenceWithJulio:
      'Seu princípio de “minimalismo suficiente”, sem poluição visual, sem rolagem desnecessária e com cada botão tendo medida e motivo para existir.',
    inThisApp:
      'Cabeçalho compacto de 1 linha, grades simétricas sem botões órfãos, carrinho flutuante só quando há item e textos diretos sem enrolação.',
  },
  {
    id: 'hygge',
    term: 'Hygge',
    origin: 'Dinamarca & Noruega (Escandinávia)',
    category: 'cultura',
    meaning:
      'Aconchego verdadeiro, paz visual, calor humano e bem-estar nas coisas simples do cotidiano.',
    coincidenceWithJulio:
      'Sua preocupação real com o cliente idoso, o trabalhador cansado e a beleza como forma de dignidade e respeito.',
    inThisApp:
      'Paleta quente de mesa posta (café espresso, linho creme, mostarda e oliva), toalhas caipira/lisas de R$ 0 e fotos padronizadas no prato H-03.',
  },
  {
    id: 'janteloven',
    term: 'Lei de Jante (Janteloven)',
    origin: 'Escandinávia',
    category: 'cultura',
    meaning:
      'Código cultural que rejeita ostentação e arrogância, valorizando humildade, igualdade e serviço ao coletivo.',
    coincidenceWithJulio:
      'Seu princípio ético: “compartilhar só o que eu gosto de receber”, fugir de aparências vazias e construir soluções acessíveis para o comércio local.',
    inThisApp:
      'Sem promessas enganosas, sem taxas escondidas, sem alertas grosseiros e foco total em servir bem cliente, cozinha, entregador e dono.',
  },
  {
    id: 'friluftsliv',
    term: 'Friluftsliv & Allemansrätten',
    origin: 'Noruega & Suécia (Escandinávia)',
    category: 'cultura',
    meaning:
      'Vida ativa ao ar livre, disposição física e direito livre de ir e vir sem barreiras artificiais.',
    coincidenceWithJulio:
      'Seu gosto por esportes, vida ativa, praticidade no dia a dia e aversão a travas burocráticas que prendem as pessoas.',
    inThisApp:
      'App PWA leve que abre no link sem obrigar download pesado, funciona offline/online na rua e não prende listas em caixas roláveis travadas.',
  },
  {
    id: 'linguas-inteligiveis',
    term: 'Línguas Mutuamente Inteligíveis',
    origin: 'Sueco · Norueguês · Dinamarquês',
    category: 'geografia',
    meaning:
      'Três idiomas próprios que derivam da mesma raiz (nórdico antigo) e se entendem entre si com fluidez.',
    coincidenceWithJulio:
      'Sua facilidade para ir à raiz do entendimento e conectar mundos diferentes (cliente, balcão, cozinha, entregador e tecnologia) em português claro.',
    inThisApp:
      'Mesmo vocabulário visual e de status entre Vitrine, KDS da Cozinha, Entregador, ADM e Dev — ninguém precisa traduzir o que está acontecendo.',
  },
  {
    id: 'modelo-nordico',
    term: 'Modelo Nórdico & Inovação Funcional',
    origin: 'IKEA · Volvo · Lego · Spotify · Novo Nordisk',
    category: 'geografia',
    meaning:
      'Livre iniciativa altamente eficiente combinada com proteção humana, segurança extrema, modularidade e sustentabilidade energética.',
    coincidenceWithJulio:
      'Sua visão de soluções limpas, moldáveis, replicáveis e econômicas em nuvem para impulsionar empreendedores reais com autonomia.',
    inThisApp:
      'Arquitetura modular white-label da J9 tek, segurança defensiva no servidor, templates CSS/Canvas de R$ 0 e imagens WebP ultraleves.',
  },
  {
    id: 'sisu',
    term: 'Sisu (Extra Importante)',
    origin: 'Finlândia (País Nórdico)',
    category: 'extra',
    meaning:
      'Determinação silenciosa, coragem serena e resiliência prática para atravessar qualquer obstáculo sem drama.',
    coincidenceWithJulio:
      'A própria essência da Zona Norte carioca somada à sua disciplina operacional: resolver problemas reais na hora do pico sem perder a calma.',
    inThisApp:
      'Modo offline resiliente, fila de sincronização automática, botão de pausa em 1 toque e guia de resolução de erros sem pânico.',
  },
  {
    id: 'fika',
    term: 'Fika (Extra Importante)',
    origin: 'Suécia (Escandinávia)',
    category: 'extra',
    meaning:
      'Mais do que tomar café: é a pausa humana intencional para desacelerar, acolher e valorizar as pessoas.',
    coincidenceWithJulio:
      'Seu cuidado com a dignidade de quem trabalha e de quem come — respeitando a folga de domingo e o acolhimento no atendimento.',
    inThisApp:
      'Avisos serenos de horário de funcionamento, mensagens humanizadas no WhatsApp (sem spam robótico) e leitura confortável sem cansar a vista.',
  },
  {
    id: 'tillit',
    term: 'Tillit / Tillid — Confiança Social (Extra Importante)',
    origin: 'Escandinávia & Países Nórdicos',
    category: 'extra',
    meaning:
      'A “infraestrutura invisível” mais valiosa da Escandinávia: transparência radical onde todos cumprem o combinado.',
    coincidenceWithJulio:
      'Sua retidão ética, verdade direta e recusa de atalhos desonestos ou termos que exponham alguém a risco.',
    inThisApp:
      'Taxa do bairro transparente antes do pedido, foto fiel ao prato real (H-03), acompanhamento ao vivo e contrato ético claro no repasse.',
  },
  {
    id: 'design-universal',
    term: 'Design Universal & Sustentabilidade Digital (Extra Importante)',
    origin: 'Escola Nórdica Contemporânea',
    category: 'extra',
    meaning:
      'Projetar primeiro para quem tem menos facilidade (idosos, mãos ocupadas, tela pequena, internet fraca) gastando o mínimo de energia.',
    coincidenceWithJulio:
      'Sua sensibilidade exata para detectar atrito na mão do idoso, na pressa do balcão e na conta de nuvem do pequeno comerciante.',
    inThisApp:
      'Alvos de toque generosos, alto contraste, busca instantânea, câmera guiada 3D intuitiva e templates de fundo sem gastar créditos de IA.',
  },
];

export const COINCIDENCE_MIRROR: CoincidenceMirrorItem[] = [
  {
    id: 'm1',
    nordicTrait: 'Lagom (“nem demais, nem de menos”)',
    julioInstinct: 'Exige minimalismo suficiente, simetria e zero poluição sem perder função.',
    appProof: 'Grades pares sem órfãos, 1 linha no topo, rodapé completo só na Home.',
  },
  {
    id: 'm2',
    nordicTrait: 'Hygge (calor humano e paz visual)',
    julioInstinct: 'Quer ordem, calma e beleza acessível como forma de dignidade.',
    appProof: 'Cores quentes de comida caseira + 12 toalhas caipira/lisas de R$ 0.',
  },
  {
    id: 'm3',
    nordicTrait: 'Janteloven (humildade e bem coletivo)',
    julioInstinct: '“Compartilhar só o que eu gosto de receber”, sem ostentação vazia.',
    appProof: 'Mensagens respeitosas, preço claro e foco no cliente e na equipe.',
  },
  {
    id: 'm4',
    nordicTrait: 'Volvo & Lego (segurança + peças modulares)',
    julioInstinct: 'Pensa o sistema por inteiro: limpo, seguro, moldável e replicável.',
    appProof: 'Blindagem no servidor, PWA resiliente offline e estrutura white-label J9 tek.',
  },
  {
    id: 'm5',
    nordicTrait: 'Sustentabilidade & Eficiência Energética',
    julioInstinct: 'Exige que tudo funcione sem travar, sem pesar e sem gastar à toa.',
    appProof: 'Canvas 2D + CSS puro para fundos, WebP leve e leitura sob demanda no banco.',
  },
  {
    id: 'm6',
    nordicTrait: 'Tillit (confiança transparente)',
    julioInstinct: 'Vai direto à raiz da verdade e prefere avisos honestos a maquiagem.',
    appProof: 'Guia de códigos (.env) honesto no Dev e fotos reconstruídas fiéis ao prato real.',
  },
];

export const ENTITY_APPLICATION_MATRIX: EntityApplicationItem[] = [
  {
    id: 'ent-cliente',
    number: '01',
    entity: 'Cliente & Vitrine Digital',
    nordicDrivers: 'Hygge · Lagom · Design Universal',
    alreadyActiveInApp: [
      'Montagem de marmita guiada em passos curtos (menos de 1 minuto) sem fila no chat.',
      'Modo “Mesa Calma” (botão Letra Maior em 1 toque na entrada para idosos, salvo no aparelho).',
      'Cartão de transparência “Como preparamos” (fornada fresca, tempo real e compromisso H-03).',
      'Alto contraste, busca instantânea de pratos/bairros, repetição em 1 toque e 12 toalhas de R$ 0.',
    ],
    nextUpgradesToApply: [
      'Destacar automaticamente combos do dia com economia transparente para famílias.',
    ],
    goldenRule: 'Se um cliente idoso com pressa entende em 3 segundos, o design está certo.',
  },
  {
    id: 'ent-cozinha',
    number: '02',
    entity: 'Pratos, Fotos & Cozinha (KDS)',
    nordicDrivers: 'Sisu · Padrão IKEA · Zero Desperdício',
    alreadyActiveInApp: [
      'Padrão visual H-03 unificado com Câmera Guiada 3D em tempo real (45°, 90° e 25°).',
      'Ritual de Abertura 30s (mise en place, padrão H-03, talheres e lacre) salvo por dia.',
      'Registro diário “Sobra Zero” no fechamento para reduzir desperdício de insumos.',
      'Pausa imediata de item esgotado, Academia da Cozinha e Guia de Segurança em linguagem simples.',
    ],
    nextUpgradesToApply: [
      'Histórico semanal de “Sobra Zero” para calibrar lista de compras automática de segunda-feira.',
    ],
    goldenRule: 'Ordem na bancada e na tela reduz estresse na hora do pico do almoço.',
  },
  {
    id: 'ent-entrega',
    number: '03',
    entity: 'Embalagem & Entregador',
    nordicDrivers: 'Segurança Volvo · Friluftsliv · Dignidade',
    alreadyActiveInApp: [
      'Taxa de entrega clara por bairro/rua antes de fechar o pedido e rota em lote limpa.',
      'Selo de lacre térmico imprimível (12 por folha A4: “Feito agora · Bom almoço!”).',
      'Conferência rápida de saída (lacre, talher, troco separado e maquininha carregada).',
      'Credenciais profissionais da equipe com foto, CNH, placa e acompanhamento ao vivo.',
    ],
    nextUpgradesToApply: [
      'Relatório mensal de agilidade por corredor para premiar entregas cuidadosas.',
    ],
    goldenRule: 'Proteger o entregador com endereço limpo e pagamento conferido é respeitar vidas.',
  },
  {
    id: 'ent-atendimento',
    number: '04',
    entity: 'Atendimento & WhatsApp',
    nordicDrivers: 'Janteloven · Fika · Tillit',
    alreadyActiveInApp: [
      '3 respostas rápidas serenas prontas em 1 clique (Confirmação, Atraso honesto e Pós-almoço gentil).',
      'Mensagem de compartilhamento elegante e limpa para WhatsApp, sem símbolos quebrados.',
      'Pedido estruturado no WhatsApp sem pagar API oficial cara, aceitando Pix, Cartão, Dinheiro e Voucher.',
      'Cultura anti-spam: comunicação humana, curta e respeitosa apenas quando ajuda o cliente.',
    ],
    nextUpgradesToApply: [
      'Personalizar saudação sazonal curta para datas comemorativas mantendo o tom sereno.',
    ],
    goldenRule: 'Fale com o cliente como gostaria que falassem com a sua própria família.',
  },
  {
    id: 'ent-adm',
    number: '05',
    entity: 'Painel ADM & Dono da Loja',
    nordicDrivers: 'Autonomia · Simplicidade · Controle Real',
    alreadyActiveInApp: [
      'Resumo diário “Lagom” em 4 números essenciais (Pedidos, Faturamento, Ticket Médio e Prato Campeão).',
      'Alerta preventivo automático em dias de pico (Sexta de Feijoada e Sábado) e folga de domingo.',
      'Calculadora de Caixa que separa Pix, Dinheiro/Troco, Crédito, Débito e Voucher + Bloco de Notas.',
      'Edição de preços, pausas, galeria completa, capas e toalhas em 1 clique sem travas de tela.',
    ],
    nextUpgradesToApply: [
      'Meta semanal editável com barra serena de progresso direto no topo do resumo financeiro.',
    ],
    goldenRule: 'O dono não precisa entender de código para mandar com paz no próprio negócio.',
  },
  {
    id: 'ent-dev',
    number: '06',
    entity: 'Área Dev & Engenharia J9 tek',
    nordicDrivers: 'Línguas Inteligíveis · Modularidade Lego · Transparência',
    alreadyActiveInApp: [
      'Régua de Qualidade Nórdico-Suburbana interativa (6 critérios marcados e salvos antes de publicar).',
      'Central J9 tek com Marketing Profissional, Cartão de Visita com QR e Organizador de Fluxo de Ideias.',
      'Guia de Códigos (.env) em português humano, Diagnóstico 8 Pontos, Central de Erros e Simulador Mobile.',
      'Exportação limpa em HTML offline, Word (.doc) e PDF A4 com tipografia escandinava.',
    ],
    nextUpgradesToApply: [
      'Checklist de clonagem white-label em 15 minutos para onboarding de cada novo cliente J9 tek.',
    ],
    goldenRule: 'Complexidade fica nos bastidores; na tela aparece apenas clareza.',
  },
  {
    id: 'ent-sustentabilidade',
    number: '07',
    entity: 'Economia & Sustentabilidade Digital',
    nordicDrivers: 'Energia Limpa Nórdica · Eficiência Máxima',
    alreadyActiveInApp: [
      'Selo ativo de Operação Enxuta R$ 0 no Financeiro: Caixa, Notas e Checklists 100% locais no aparelho.',
      'Templates de fundo 100% CSS e Canvas 2D (0 KB de imagem externa e R$ 0 de IA).',
      'Compressão automática de fotos em WebP e cache inteligente para economizar Firestore e 4G.',
      'Arquivo .env limpo sem integrações pagas obrigatórias e zero comissão por pedido.',
    ],
    nextUpgradesToApply: [
      'Auditoria trimestral de leituras no banco conforme o volume de clientes crescer.',
    ],
    goldenRule: 'Sistema bom de verdade custa pouco para rodar e entrega muito para quem usa.',
  },
  {
    id: 'ent-marca',
    number: '08',
    entity: 'Marca J9 tek & Expansão Comunitária',
    nordicDrivers: 'Modelo Nórdico · Janteloven · Legado Real',
    alreadyActiveInApp: [
      'Botão J9 tek no rodapé abre o Mini-Site interativo da J9 tek — Design & Soluções (com link /?j9=estudio).',
      'Cartão de visita digital e imprimível (PNG alta resolução + folha A4 8x) com QR Code real.',
      'Selo conceitual “Padrão Nórdico-Suburbano J9 tek”, scripts de venda serenos e plano de 4 semanas.',
      'Organizador de Fluxo de Ideias que transforma pensamentos soltos em fala clara e plano prático.',
    ],
    nextUpgradesToApply: [
      'Replicar o mesmo esqueleto para padarias, lanchonetes, hortifrutis e mercados de bairro mantendo a mesma dignidade visual.',
    ],
    goldenRule: 'Crescer sem perder a humildade, a verdade e o serviço ao próximo.',
  },
];

export const NORDIC_QUALITY_CHECKLIST = [
  {
    pillar: 'Lagom (Medida Exata)',
    question: 'Existe algum botão, texto ou alerta sobrando que posso remover sem perder clareza?',
  },
  {
    pillar: 'Hygge (Acolhimento)',
    question: 'Esta tela transmite calma, apetite e respeito — ou cansa os olhos de quem trabalha o dia todo?',
  },
  {
    pillar: 'Tillit (Verdade)',
    question: 'Preço, taxa, prazo e foto estão 100% honestos com o que o cliente vai receber na mão?',
  },
  {
    pillar: 'Design Universal',
    question: 'Uma pessoa idosa ou alguém com uma mão só no balcão consegue usar sem errar?',
  },
  {
    pillar: 'Sisu (Resiliência)',
    question: 'Se a internet cair ou o movimento dobrar ao meio-dia, o sistema continua firme sem travar?',
  },
  {
    pillar: 'Sustentabilidade R$ 0',
    question: 'Consigo resolver isso de forma leve e econômica, sem gastar créditos nem pesar o celular?',
  },
];

export function formatNordicSuburbanDnaMarkdown(): string {
  const lines: string[] = [];

  lines.push('# DNA Nórdico-Suburbano — J9 tek & Farofa Suburbana');
  lines.push(
    '> Estudo claro sobre ancestralidade, ciência real, cultura escandinava/nórdica e aplicação prática em todas as entidades do aplicativo, da loja e da marca J9 tek.'
  );
  lines.push('');

  lines.push('## 1. Ciência Real: Ancestralidade, Genética (MC1R), Sangue A+ & Instinto');
  SCIENCE_ORIGIN_POINTS.forEach((pt, idx) => {
    lines.push(`### 1.${idx + 1}. ${pt.question}`);
    lines.push(`**Diagnóstico honesto (${pt.verdictBadge}):** ${pt.summary}`);
    lines.push('');
    pt.details.forEach((d) => lines.push(`- ${d}`));
    lines.push(`- **Síntese prática:** ${pt.practicalTakeaway}`);
    lines.push('');
  });

  lines.push('## 2. Escandinávia vs Países Nórdicos (Mapa Conceitual)');
  NORDIC_GEOGRAPHY_DISTINCTION.forEach((item) => {
    lines.push(`### ${item.title} (${item.countries})`);
    lines.push(`- **Definição:** ${item.explanation}`);
    lines.push(`- **No nosso projeto:** ${item.appAnalogy}`);
    lines.push('');
  });

  lines.push('## 3. Os 10 Pilares Culturais & Extras Importantes');
  NORDIC_CONCEPTS.forEach((c, idx) => {
    lines.push(`### 3.${idx + 1}. ${c.term} — ${c.origin}`);
    lines.push(`- **O que é:** ${c.meaning}`);
    lines.push(`- **Coincidência com Julio:** ${c.coincidenceWithJulio}`);
    lines.push(`- **Aplicado neste App:** ${c.inThisApp}`);
    lines.push('');
  });

  lines.push('## 4. Espelho de Coincidências Reais (Julio × Nórdicos × App)');
  COINCIDENCE_MIRROR.forEach((m) => {
    lines.push(
      `- **${m.nordicTrait}** → *Seu instinto:* ${m.julioInstinct} | *Prova no app:* ${m.appProof}`
    );
  });
  lines.push('');

  lines.push('## 5. Matriz de Aplicação nas 8 Entidades do Projeto');
  ENTITY_APPLICATION_MATRIX.forEach((ent) => {
    lines.push(`### ${ent.number}. ${ent.entity} (${ent.nordicDrivers})`);
    lines.push('**Já aplicado no sistema:**');
    ent.alreadyActiveInApp.forEach((a) => lines.push(`- ${a}`));
    lines.push('**Próximos passos práticos para potencializar:**');
    ent.nextUpgradesToApply.forEach((n) => lines.push(`- ${n}`));
    lines.push(`- **Regra de Ouro:** ${ent.goldenRule}`);
    lines.push('');
  });

  lines.push('## 6. Régua de Qualidade J9 tek (6 Perguntas Antes de Publicar Qualquer Coisa)');
  NORDIC_QUALITY_CHECKLIST.forEach((item, idx) => {
    lines.push(`${idx + 1}. **${item.pillar}:** ${item.question}`);
  });
  lines.push('');

  return lines.join('\n');
}
