export type AcademyModuleId =
  | 'higienizacao'
  | 'cozinha'
  | 'gastronomia'
  | 'impressora'
  | 'financeiro'
  | 'plantacao';

export interface AcademyBiblicalReference {
  reference: string;
  verse: string;
  context: string;
}

export interface AcademyLesson {
  id: string;
  title: string;
  summary: string;
  naturalMethod?: string;
  standardProtocol?: string;
  proTip?: string;
  safetyNote?: string;
  steps?: string[];
  biblicalRef?: AcademyBiblicalReference;
}

export interface AcademyChapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  lessons: AcademyLesson[];
}

export interface AcademyChecklistStep {
  id: string;
  phase: 'abertura' | 'producao' | 'fechamento';
  label: string;
  methodTag: string;
}

export interface AcademyModule {
  id: AcademyModuleId;
  tabLabel: string;
  badge: string;
  title: string;
  subtitle: string;
  chapters: AcademyChapter[];
}

export const NATURAL_HYGIENE_POP_CHECKLIST: AcademyChecklistStep[] = [
  {
    id: 'pop-ab-1',
    phase: 'abertura',
    label: 'Higienizar mãos, antebraços e unhas por 40 segundos com sabão neutro de coco e escovinha limpa',
    methodTag: 'Natural + POP',
  },
  {
    id: 'pop-ab-2',
    phase: 'abertura',
    label: 'Limpar bancadas de inox com borrifador de vinagre de álcool 6% + água morna e finalizar com álcool 70% neutro',
    methodTag: 'Natural + POP',
  },
  {
    id: 'pop-ab-3',
    phase: 'abertura',
    label: 'Conferir temperatura da geladeira (até 4 °C) e freezer (-12 °C ou menor) e checar etiquetas PEPS do dia',
    methodTag: 'Protocolo Padrão',
  },
  {
    id: 'pop-ab-4',
    phase: 'abertura',
    label: 'Selecionar e pré-lavar folhas e legumes em água corrente + banho de bicarbonato (resíduos) antes do protocolo final',
    methodTag: 'Natural Prioritário',
  },
  {
    id: 'pop-pr-1',
    phase: 'producao',
    label: 'Separar rigorosamente tábuas e facas: proteína crua nunca encosta na estação de salada, fruta ou pronto',
    methodTag: 'Zero Contaminação',
  },
  {
    id: 'pop-pr-2',
    phase: 'producao',
    label: 'Trocar panos de bancada a cada 2 horas de pico ou higienizar em água fervente com bicarbonato e limão',
    methodTag: 'Térmico Natural',
  },
  {
    id: 'pop-pr-3',
    phase: 'producao',
    label: 'Manter alimentos quentes acima de 60 °C na cuba/fogão e saladas/molhos frios abaixo de 5 °C',
    methodTag: 'Protocolo Padrão',
  },
  {
    id: 'pop-fe-1',
    phase: 'fechamento',
    label: 'Desengordurar fogão, chapas e azulejos ainda mornos com pasta natural de bicarbonato, limão e sabão de coco',
    methodTag: 'Natural Prioritário',
  },
  {
    id: 'pop-fe-2',
    phase: 'fechamento',
    label: 'Ferver esponjas e escovas por 5 minutos em água com vinagre e secar totalmente ao ar (nunca úmidas)',
    methodTag: 'Térmico Natural',
  },
  {
    id: 'pop-fe-3',
    phase: 'fechamento',
    label: 'Higienizar ralos e lixeiras com água fervente + bicarbonato + vinagre, fechar sacos e conferir pragas/vedação',
    methodTag: 'Natural + POP',
  },
];

export const KITCHEN_ACADEMY_MODULES: AcademyModule[] = [
  {
    id: 'higienizacao',
    tabLabel: '1. Higienização Natural',
    badge: 'POP + Natural',
    title: 'Curso de Higienização Natural & Protocolo Padrão',
    subtitle:
      'Prioridade absoluta a elementos naturais (vinagre, bicarbonato, limão, sal, calor/vapor e sabão de coco), sempre integrados a um Protocolo Operacional Padrão (POP) seguro para cozinha profissional.',
    chapters: [
      {
        id: 'hig-principios',
        number: '01',
        title: 'Base Científica da Limpeza Natural vs. Protocolo Sanitário',
        subtitle:
          'Entenda a química simples de pH, calor e ação mecânica para limpar melhor usando menos químicos agressivos.',
        lessons: [
          {
            id: 'hig-arsenal-natural',
            title: 'O Kit Natural Essencial da Cozinha (6 Elementos)',
            summary:
              'Com seis itens baratos, atóxicos e biodegradáveis você resolve mais de 85% da limpeza pesada sem intoxicar a equipe nem contaminar alimentos.',
            naturalMethod:
              '1) Vinagre de álcool 4% a 6% (ácido acético: dissolve minerais, neutraliza odores alcalinos e reduz carga microbiana de superfícies). 2) Bicarbonato de sódio (álcali suave e abrasivo fino que não risca inox: saponifica gordura e neutraliza odores ácidos). 3) Limão fresco ou cascas (ácido cítrico + óleos essenciais: desengordurante e aromático). 4) Sal grosso/fino (abrasivo natural p/ ferro fundido e tábuas). 5) Sabão de coco neutro em barra ou líquido biodegradável (tensão superficial sem fragrância sintética). 6) Calor / Água fervente a 100 °C e vapor (desinfecção física sem qualquer resíduo químico).',
            standardProtocol:
              'Mantenha os frascos naturais sempre identificados com etiqueta legível (nome, proporção e data de preparo). Soluções diluídas com água devem ser renovadas a cada 7 dias.',
            proTip:
              'Guarde cascas de limão e laranja num pote com vinagre de álcool por 10 dias na sombra e coe: você ganha um desengordurante cítrico natural fortíssimo de custo quase zero.',
            safetyNote:
              'NUNCA misture água sanitária (cloro) com vinagre, limão ou amônia: a reação libera gás cloro altamente tóxico. Também não misture bicarbonato e vinagre dentro de garrafas fechadas (o gás CO₂ pode estourar o frasco).',
            biblicalRef: {
              reference: 'Levítico 11:32-33 · Deuteronômio 23:14',
              verse:
                '"Qualquer coisa sobre a qual cair algum deles... será lavada em água... Portanto, o teu arraial será santo."',
              context:
                'Milênios antes da descoberta dos microrganismos, as leis sanitárias dadas a Israel já ensinavam a lavar utensílios contaminados em água corrente, descartar recipientes porosos comprometidos e manter o ambiente limpo. Na cozinha profissional, higiene não é luxo nem burocracia — é reverência pela vida de quem vai comer.',
            },
          },
          {
            id: 'hig-diferenca-limpar-sanitizar',
            title: 'Os 4 Passos do Protocolo Padrão (Limpar ≠ Sanitizar)',
            summary:
              'Nenhum produto — natural ou industrial — funciona em cima de sujeira visível. A ordem correta economiza tempo e garante segurança alimentar.',
            naturalMethod:
              'Priorize a remoção mecânica com água morna, escova dedicada e sabão de coco neutro, seguida de desinfecção térmica (água fervente/vapor) sempre que o material suportar.',
            standardProtocol:
              '1) Pré-lavagem (retirar restos sólidos sem jogar gordura no ralo). 2) Lavagem com detergente/sabão neutro + esfregação mecânica. 3) Enxágue completo em água corrente. 4) Sanitização (calor ≥ 80 °C por 1 min, álcool 70% neutro em bancadas secas, ou solução sanitária oficial nos casos exigidos por norma).',
            proTip:
              'Água morna (45 °C a 55 °C) reduz pela metade a necessidade de sabão na remoção de gordura animal.',
          },
        ],
      },
      {
        id: 'hig-alimentos',
        number: '02',
        title: 'Higienização de Hortifrúti, Folhas, Grãos e Proteínas',
        subtitle:
          'Como remover agrotóxicos superficiais, terra e microrganismos mantendo crocância e sabor.',
        lessons: [
          {
            id: 'hig-folhas-legumes',
            title: 'Folhas Verdes, Saladas e Legumes Consumidos Crus',
            summary:
              'Combinando banho natural alcalino (para remover resíduos superficiais e sujidades) com o protocolo padrão de segurança.',
            naturalMethod:
              'Etapa 1 (Limpeza & Resíduos): lave folha por folha em água corrente fria. Deixe de molho por 10 minutos em 1 litro de água filtrada com 1 colher de sopa rasa de bicarbonato de sódio (ajuda a degradar parte dos resíduos superficiais de defensivos e soltar terra/insetos). Enxágue muito bem.',
            standardProtocol:
              'Etapa 2 (Sanitização para consumo cru em serviço de alimentação): quando servido cru a clientes (alface, tomate, cheiro-verde, vinagrete), a norma sanitária exige imersão por 10 a 15 minutos em solução de hipoclorito de sódio próprio para alimentos (1 colher de sopa de água sanitária 2–2,5% sem perfume/alvejante para cada 1 litro de água = 100 a 200 ppm) OU água ozonizada, seguida de enxágue final em água filtrada e secagem em centrífuga limpa.',
            proTip:
              'Para legumes que serão cozidos, assados ou refogados acima de 74 °C (batata, cenoura, abóbora, brócolis), a lavagem com escovinha própria + banho de bicarbonato + vinagre já dispensa totalmente o cloro.',
            safetyNote:
              'Vinagre sozinho NÃO elimina todos os parasitas (como cistos de giárdia) nem bactérias patogênicas em folhas servidas cruas — use-o na limpeza e no tempero, mas mantenha o Protocolo Padrão completo para saladas cruas comerciais.',
            biblicalRef: {
              reference: 'Daniel 1:8, 12-15',
              verse:
                '"Daniel assentou no seu coração não se contaminar... Dá-nos legumes a comer e água a beber... Ao fim dos dez dias, pareceram os seus semblantes melhores."',
              context:
                'Na Babilônia, Daniel escolheu preservar a pureza do alimento em vez de aceitar qualquer coisa servida sem critério. O cuidado rigoroso com legumes, folhas e água pura protege a saúde de quem confia sua refeição diária à nossa cozinha.',
            },
          },
          {
            id: 'hig-carnes-ovos',
            title: 'Carnes, Frango, Peixes e Ovos (Erros Clássicos)',
            summary:
              'Mitos comuns que aumentam a contaminação cruzada na pia e como substituí-los.',
            naturalMethod:
              'Para retirar odor forte de peixes ou vísceras sem químicos, use uma rápida imersão em água gelada com suco de limão ou leite frio por 5 minutos, escorrendo imediatamente dentro de uma bacia dedicada (nunca respingando na pia).',
            standardProtocol:
              'NUNCA lave frango ou carne crua embaixo da torneira aberta: o respingo espalha Salmonella e Campylobacter até 80 cm ao redor da pia. Seque a peça com papel-toalha descartável e garanta cocção interna segura (≥ 74 °C no centro do frango e carnes moídas). Ovos só devem ser lavados imediatamente antes do uso (nunca antes de guardar, para não remover a película protetora da casca).',
            proTip:
              'Mantenha uma bacia/caixa exclusiva de cor fixa para descongelamento sempre na prateleira inferior da geladeira (nunca sobre a bancada em temperatura ambiente).',
          },
        ],
      },
      {
        id: 'hig-superficies',
        number: '03',
        title: 'Bancadas, Tábuas, Facas, Panelas e Gordura Pesada',
        subtitle:
          'Desengorduramento pesado sem soda cáustica e conservação natural de madeira, ferro e inox.',
        lessons: [
          {
            id: 'hig-desengordurante-natural',
            title: 'Desengorduramento de Fogão, Coifa, Chapa e Panelas',
            summary:
              'Pasta natural que dissolve gordura carbonizada sem queimar pele nem pulmão.',
            naturalMethod:
              'Misture 3 colheres de sopa de bicarbonato de sódio + 2 colheres de sabão de coco líquido neutro + água morna até virar uma pasta cremosa. Espalhe na superfície ainda morna (desligada!), aguarde 15 minutos, esfregue com bucha vegetal ou escova de cerdas firmes e finalize borrifando vinagre de álcool 6% para dar brilho e neutralizar o resíduo alcalino.',
            standardProtocol:
              'Filtros de coifa devem ser mergulhados 1x por semana em água fervente com 4 colheres de bicarbonato por 20 minutos, escovados e secos totalmente antes de reinstalar.',
            proTip:
              'Em fundo de panela queimada, cubra o fundo com 2 dedos de água + 2 colheres de vinagre + 1 colher de bicarbonato, leve ao fogo baixo por 5 minutos e raspe suavemente com espátula de madeira: solta sem arranhar.',
          },
          {
            id: 'hig-tabuas-utensilios',
            title: 'Tábuas de Corte (Polietileno & Madeira) e Panelas de Ferro',
            summary:
              'Como evitar sulcos contaminados e manter tábuas e ferro fundido eternos.',
            naturalMethod:
              'Tábua de madeira (uso em pães/secos ou preparo doméstico): esfregue meio limão com sal grosso, deixe 5 minutos, enxágue com água quente, seque em pé ao ar e hidrate 1x/semana com óleo mineral alimentício ou óleo de coco fracionado. Panela de ferro: limpe com sal grosso e papel/escova, enxágue com água quente, seque no fogo baixo e passe uma película microscópica de óleo.',
            standardProtocol:
              'Na produção comercial (vigilância sanitária), use tábuas de polietileno (PEAD) sem rachaduras e separadas por cor: Vermelha (carne crua), Amarela (aves cruas), Verde (hortifrúti/saladas), Branca (prontos/laticínios). Lave com água quente + sabão neutro e sanitização térmica ou álcool 70% após secagem.',
            proTip:
              'Para clarear tábua de polietileno manchada de beterraba ou açafrão naturalmente, faça pasta de bicarbonato + limão, deixe 15 minutos no sol ou luz clara e lave com água quente.',
          },
          {
            id: 'hig-esponjas-panos-ralos',
            title: 'Esponjas, Panos, Geladeira e Ralos sem Químicos Tóxicos',
            summary:
              'Os 4 maiores esconderijos de bactérias e mau cheiro na cozinha, resolvidos com calor e minerais naturais.',
            naturalMethod:
              'Esponjas e panos: ferva em uma panela dedicada (exclusiva de limpeza) por 5 minutos em água com 2 colheres de vinagre de álcool e 1 de bicarbonato, depois torça e seque abertos. Geladeira: limpe internamente com pano úmido em 500 ml de água morna + 2 colheres de bicarbonato (remove odores sem deixar cheiro de produto na comida); deixe um potinho aberto com bicarbonato ou carvão ativado no fundo para absorver odores. Ralos: jogue 3 colheres de bicarbonato + 1 xícara de vinagre de álcool, aguarde 10 minutos espumando e despeje 1 litro de água fervente.',
            standardProtocol:
              'Substitua esponjas semanalmente em cozinha comercial. Nunca deixe esponja mergulhada em potinho com água e sabão parado (vira criadouro de bactérias em 4 horas).',
            safetyNote:
              'Use panela de limpeza exclusivamente marcada (ex: fita ou risco no cabo) — nunca ferva panos na mesma panela usada para cozinhar alimentos.',
          },
        ],
      },
      {
        id: 'hig-pragas-protocolo',
        number: '04',
        title: 'Controle Preventivo Natural de Pragas & Rotina POP',
        subtitle:
          'Bloqueio físico e repelentes botânicos aliados à rotina de abertura e fechamento.',
        lessons: [
          {
            id: 'hig-repelentes-naturais',
            title: 'Barreira Física + Repelentes Botânicos na Despensa',
            summary:
              'Formigas, carunchos e moscas somem quando você tira alimento, água e acesso — e reforça com aromas naturais.',
            naturalMethod:
              '1) Carunchos em arroz, feijão e farinhas: coloque 2 a 3 folhas de louro secas inteiras dentro dos potes herméticos. 2) Formigas em rodapés: borrife solução de vinagre de álcool puro com cravo-da-índia macerado (10 cravos em 200 ml por 48h) nos cantos e batentes. 3) Moscas na área externa: vasos de manjericão, alecrim e hortelã próximos a janelas teladas + armadilha simples fora da cozinha (vinagre de maçã com 1 gota de sabão neutro).',
            standardProtocol:
              'A regra nº 1 do POP contra pragas é estrutural: telas milimétricas em janelas, borrachas de vedação sob portas, ralos escamoteáveis (abre-fecha), lixo com pedal e tampa sempre fechado, e zero papelão de fornecedor guardado dentro da cozinha (baratas depositam ovos nas ondas do papelão).',
            proTip:
              'Transfira insumos recebidos em caixas de papelão para caixas plásticas laváveis ainda na área de recebimento.',
            biblicalRef: {
              reference: '1 Coríntios 14:40',
              verse: '"Mas faça-se tudo decentemente e com ordem."',
              context:
                'Paulo escreve sobre organização para evitar confusão coletiva. Em uma cozinha comercial, ordem preventiva (telas, vedações, descarte de papelão e rotina POP) elimina o improviso, protege o estoque e garante tranquilidade no pico.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'cozinha',
    tabLabel: '2. Cozinha & Dicas de Ouro',
    badge: 'Agilidade + Economia',
    title: 'Dicas de Cozinha Profissional, Aproveitamento & Germinação',
    subtitle:
      'Dicas de ouro de linha de fogo, cortes precisos, utensílios certos, aproveitamento integral de subprodutos, estoque inteligente, germinação de sementes e ergonomia para o pico de 11h às 14h.',
    chapters: [
      {
        id: 'coz-macetes',
        number: '01',
        title: 'Mise en Place, Dicas de Ouro, Segredos e Atalhos de Linha',
        subtitle:
          'Organização prévia de praça ("tudo no seu lugar") e técnicas reais que economizam minutos no pico e elevam o sabor.',
        lessons: [
          {
            id: 'coz-mise-en-place',
            title: 'Mise en Place Profissional ("Tudo no Seu Lugar")',
            summary:
              'Do francês "posto no lugar": o método universal de cozinha profissional onde 20 minutos de organização antes do serviço evitam 2 horas de correria e erro de comanda no pico (11h–14h).',
            standardProtocol:
              'Nenhum fogo acende e nenhuma comanda entra em montagem sem a praça montada: 1) Leia o cardápio e o Prato do Dia; 2) Separe, higienize, corte e pese todos os ingredientes em potes/GNs transparentes tampados; 3) Posicione utensílios calibrados (concha, escumadeira, pegador, espátula, pano limpo e potinho de descarte) no raio de alcance das mãos; 4) Confira embalagens retangulares, talheres, etiquetas e sacolas antes das 10h45.',
            steps: [
              'Bloco Frio (07h30–08h45): hortifrúti higienizado, vinagrete picado, temperos batidos, saladas centrifugadas e porcionadas sob refrigeração.',
              'Bloco de Proteínas (08h45–09h30): carnes limpas, porcionadas no peso padrão da casa e marinadas em caixas identificadas na prateleira fria.',
              'Bloco de Fogo & Guarnições (09h30–10h40): arroz, feijão, molhos-base, farofa e guarnições cozidos, provados e estabilizados acima de 60 °C.',
              'Checklist dos 15 Minutos (10h45): conferir sal/acidez, testar a balança, checar o estoque real no aplicativo e deixar a linha de montagem pronta para a primeira comanda das 11h.',
            ],
            proTip:
              'Regra do "zero surpresa": nunca procure faca, sal, óleo ou embalagem no meio de um pedido quente. Se você precisou dar mais de 2 passos para pegar um item usado toda hora, o mise en place precisa ser reposicionado.',
            biblicalRef: {
              reference: 'Provérbios 24:27',
              verse:
                '"Prepara fora a tua obra, e apronta-a no campo, e então edifica a tua casa."',
              context:
                'Na antiguidade, quem erguia uma casa sem antes preparar o terreno e os materiais travava a obra no meio. Na cozinha, o mise en place é exatamente preparar o campo antes da primeira comanda: quando o almoço começa, tudo flui sem correria.',
            },
          },
          {
            id: 'coz-selado-seco',
            title: 'Regra do Selado Seco e Deglaçagem (Sabor de Restaurante)',
            summary:
              'O segredo para carne dourada e suculenta que não vira carne cozida na própria água.',
            proTip:
              '1) Seque a carne antes de ir para a chapa/panela e não lote a frigideira (deixe espaço entre os pedaços para o vapor escapar). 2) Só mexa quando soltar naturalmente do fundo — aquela crostinha marrom (reação de Maillard) é ouro puro. 3) Jogue um fio de água quente, caldo natural ou vinho/limão no fundo quente e raspe com espátula de madeira (deglaçagem): você cria um molho intenso em 20 segundos e ainda facilita lavar a panela.',
            steps: [
              'Aqueça a panela vazia por 1 a 2 minutos antes de colocar o óleo.',
              'Coloque a gordura, aguarde ondular levemente e entre com a proteína seca.',
              'Deixe formar crosta dourada sem ficar virando a cada 10 segundos.',
              'Deglaceie o fundo com caldo natural quente ou gotas de limão.',
            ],
          },
          {
            id: 'coz-atalhos-preparo',
            title: 'Hacklifes & Atalhos Inteligentes para Pré-Preparo',
            summary:
              'Pequenos truques físicos que cortam pela metade o tempo de descascar, temperar e resfriar.',
            proTip:
              'Alho em lote: separe os dentes, cubra com água morna por 10 minutos (ou chacoalhe dentro de duas tigelas de inox tampadas) — a casca solta inteira sem machucar a ponta dos dedos. Gengibre: raspe com a borda de uma colher de chá (zero desperdício de polpa). Cebola sem chorar: gele a cebola por 20 minutos antes de cortar e use faca bem afiada (lâmina cega esmaga células e libera muito mais gás lacrimejante). Ervas frescas (salsinha/coentro/cebolinha): lave, seque 100% na centrífuga e guarde em pote fechado forrado com papel-toalha seco embaixo e em cima — dura até 10 dias verdinha.',
            naturalMethod:
              'Base de tempero natural da semana: bata alho, cebola, talos de salsinha e azeite/óleo (sem sal, ou com apenas 2% de sal p/ conservar) em pote de vidro higienizado coberto por uma fina camada de óleo — evita escurecimento e acelera todo refogado.',
          },
          {
            id: 'coz-choque-termico',
            title: 'Branqueamento & Banho-Maria Invertido (Cor Viva e Segurança)',
            summary:
              'Como manter legumes verde-vibrantes e resfriar caldos/feijão com segurança sem azedar.',
            standardProtocol:
              'Alimentos cozidos em grande volume nunca devem ir tampados quentes direto para a geladeira (elevam a temperatura interna da geladeira e azedam no centro). Divida em recipientes rasos (até 5 cm de altura) e faça banho-maria invertido (bacia com água fria e gelo) mexendo até cair abaixo de 21 °C antes de refrigerar.',
            proTip:
              'Para brócolis, vagem e couve ficarem verde-esmeralda e al dente: cozinhe em água fervente com sal por 90 segundos a 2 minutos e mergulhe imediatamente em água gelada (branqueamento). Escorra bem e finalize salteando no alho na hora de servir.',
          },
        ],
      },
      {
        id: 'coz-cortes-utensilios',
        number: '02',
        title: 'Cortes Precisos, Facas e Utensílios de Alta Performance',
        subtitle:
          'Padronização de corte = cocção uniforme, apresentação limpa e zero acidente.',
        lessons: [
          {
            id: 'coz-postura-cortes',
            title: 'Postura de Garra e Geometria de Cortes na Prática',
            summary:
              'Cortar rápido não é fazer força: é firmar a tábua, alinhar os dedos e deixar o fio deslizar.',
            steps: [
              'Estabilize a tábua colocando um pano úmido ou tapete antiderrapante por baixo (tábua sambando é a causa nº 1 de corte no dedo).',
              'Use a "mão em garra" (dedos curvados para dentro, polegar atrás): a lateral plana da lâmina desliza encostada nas falanges, nunca sobre as pontas.',
              'Corte uma base plana em legumes redondos (cebola, batata, cenoura) logo no primeiro golpe para o legume não rolar.',
              'Padronize o tamanho: cubos do mesmo tamanho (ex: 1,5 cm p/ ensopado ou 0,5 cm p/ vinagrete) cozinham exatamente no mesmo minuto.',
            ],
            proTip:
              'Empunhadura em pinça: segure a faca beliscando a base da lâmina entre o polegar e o indicador (em vez de segurar lá atrás no cabo). Você ganha o dobro de controle e cansa metade do pulso.',
          },
          {
            id: 'coz-facas-porcionadores',
            title: 'Afiação na Chaira e Utensílios que Salvam Lucro na Marmita',
            summary:
              'Uma faca cega é mais perigosa que uma afiada — e uma concha sem padrão come sua margem.',
            proTip:
              'Faca: passe na chaira lisa (ângulo de ~15° a 20°, 4 a 6 passadas leves de cada lado) no início de cada turno para realinhar o fio; use pedra de amolar dupla face (400/1000) uma vez por semana. Nunca raspe o alimento da tábua usando o fio da faca — vire a faca e use o dorso (costas da lâmina).',
            standardProtocol:
              'Padronize o porcionamento da marmita com utensílios fixos calibrados (ex: 1 concha de feijão = 120 g, 1 escumadeira rasa de arroz = 180 g, pegador de carne pesado na balança digital na abertura do turno). Diferença de 30 g por marmita em 200 refeições/dia = 6 kg de comida desperdiçada por dia.',
            biblicalRef: {
              reference: 'Eclesiastes 10:10',
              verse:
                '"Se estiver embotado o ferro, e não se afiar o corte, então se deve pôr mais forças; mas a sabedoria é excelente para dirigir."',
              context:
                'Salomão observa o trabalhador que insiste em cortar com ferramenta cega e se esgota sem rendimento. Reservar 3 minutos para afiar a faca na chaira e calibrar conchas e balança poupa energia física, previne acidentes e protege o lucro.',
            },
          },
        ],
      },
      {
        id: 'coz-economia-subprodutos',
        number: '03',
        title: 'Economia Real & Aproveitamento Integral de Subprodutos',
        subtitle:
          'Transformar aparas limpas em sabor de luxo e reduzir o CMV (Custo de Mercadoria Vendida).',
        lessons: [
          {
            id: 'coz-caldos-talos',
            title: 'Banco de Caldos Naturais, Talos Nobres e Pós Aromáticos',
            summary:
              'Nada limpo vai para o lixo: o que muitos jogam fora é justamente onde se concentra mais fibra, aroma e sabor umami.',
            naturalMethod:
              '1) Saco de Aparas no Freezer: guarde aparas higienizadas de cebola (inclusive casca externa limpa), cenoura, alho-poró, talos de salsinha/coentro e ossos/carcaças de frango. Ao encher, ferva em fogo brando por 45 min (legumes) ou 2h30 (ossos com 1 colher de vinagre de maçã p/ extrair minerais) e coe — você substitui 100% dos tabletes artificiais cheios de sódio. 2) Talos de couve, brócolis e couve-flor: pique bem fininho e refogue com alho para enriquecer a farofa da casa ou arroz colorido. 3) Cascas de alho e cebola limpas e secas no forno desligado (calor residual): bata no liquidificador com sal marinho e ervas secas para criar um sal temperado artesanal incrível.',
            proTip:
              'Calor residual é energia grátis: quando desligar o forno após assar carnes, aproveite os 20 minutos de forno quente apagado para torrar farinha da farofa, desidratar ervas ou fazer croutons de pão amanhecido.',
            safetyNote:
              'Aproveitamento integral só vale para partes frescas, íntegras e previamente higienizadas — nunca reaproveite alimentos com mofo, odor alterado ou que passaram mais de 2 horas em temperatura ambiente na zona de perigo (5 °C a 60 °C).',
            biblicalRef: {
              reference: 'João 6:12',
              verse:
                '"E, quando estavam saciados, disse aos seus discípulos: Recolhei os pedaços que sobejaram, para que nada se perca."',
              context:
                'Mesmo após realizar um milagre de abundância alimentando milhares, Jesus deu uma ordem operacional clara contra o desperdício. Aproveitar integralmente talos, aparas limpas, caldos e calor residual é sinal de gratidão, inteligência e respeito ao alimento.',
            },
          },
          {
            id: 'coz-oleo-gas-desperdicio',
            title: 'Economia de Gás, Óleo e Controle de Quebra',
            summary:
              'Pequenos ajustes térmicos reduzem até 25% do consumo de gás e prolongam a vida do óleo.',
            steps: [
              'Cozinhe sempre com tampa nas etapas de fervura e cozimento (ferve até 35% mais rápido e gasta menos gás).',
              'Use a boca do fogão proporcional ao fundo da panela: chama lambendo a lateral da panela desperdiça gás e queima o cabo.',
              'Na fritura, mantenha entre 170 °C e 180 °C, nunca salgue o alimento em cima da fritadeira (o sal acelera a degradação do óleo) e coe o óleo morno ao fim do turno em filtro de papel/pano limpo para remover farelos carbonizados.',
              'Reaproveite óleo saturado (que já escureceu ou espumou) entregando em pontos de reciclagem ou sabão ecológico — jamais descarte na pia (1 litro contamina até 25 mil litros de água e entope a caixa de gordura).',
            ],
          },
        ],
      },
      {
        id: 'coz-estoque-germinacao',
        number: '04',
        title: 'Estoque (PEPS), Validade, Temperaturas, Temperos & Germinação',
        subtitle:
          'Controle rigoroso de validade, conservação, cadeia de frio/calor, temperos sempre potentes e cultivo vivo de brotos.',
        lessons: [
          {
            id: 'coz-peps-armazenamento',
            title: 'Sistema PEPS (PVPS) e Zonamento Correto da Geladeira',
            summary:
              'Onde cada alimento fica na geladeira define quanto tempo ele dura e evita contaminação.',
            standardProtocol:
              'PEPS = Primeiro que Entra, Primeiro que Sai (ou PVPS = Primeiro que Vence). Na geladeira: Prateleira Superior = alimentos prontos, molhos cozidos e sobremesas (sempre tampados); Prateleira do Meio = pré-preparos, queijos e ovos em pote fechado; Prateleira Inferior = proteínas cruas em bacia com borda alta (para nunca pingar em nada); Gaveta = legumes e folhas secos em sacos/potes respiráveis.',
            proTip:
              'Etiqueta mínima obrigatória de 3 linhas em todo pote aberto ou pré-preparo: [Nome do Item] · [Data/Hora de Abertura ou Manipulação] · [Validade]. Use fita crepe de fácil remoção e caneta permanente.',
            biblicalRef: {
              reference: 'Gênesis 41:34-36',
              verse:
                '"Recolham todo o mantimento destes bons anos que vêm... e fique o mantimento em reserva para a terra."',
              context:
                'José transformou o Egito em referência de gestão de alimentos ao criar método de armazenagem, controle e rotatividade antes da crise chegar. PEPS, etiquetas de validade e estoque organizado protegem a operação de faltas inesperadas e perdas.',
            },
          },
          {
            id: 'coz-validade-temperatura',
            title: 'Tabela Prática de Validade, Conservação & Temperaturas Seguras',
            summary:
              'Bactérias se multiplicam em velocidade explosiva na Zona de Perigo (5 °C a 60 °C). Dominar temperatura e prazo de validade zera perdas e protege o cliente.',
            standardProtocol:
              'Temperaturas Oficiais: • Geladeira: 0 °C a 4 °C (nunca acima de 5 °C; evite abrir a porta sem necessidade e não lote impedindo a circulação de ar frio). • Freezer/Congelador: -12 °C a -18 °C. • Cocção segura: ≥ 74 °C no centro do alimento (especialmente aves e carne moída). • Manutenção quente (cuba/balcão): ≥ 60 °C por no máximo 6 horas. • Descongelamento seguro: sempre dentro da geladeira (até 4 °C) por 12h a 24h em bacia fechada — nunca em cima da pia nem em água parada.',
            steps: [
              'Carnes bovinas e suínas cruas (0 °C a 4 °C): até 3 dias | Carne moída e peixes frescos: até 24h (máx. 48h super gelados a 0–2 °C) | Aves cruas: até 2 dias.',
              'Proteínas cozidas, carnes de panela, molhos cozidos e feijão resfriado corretamente (até 4 °C): até 3 dias (72h) em pote fechado e etiquetado.',
              'Arroz cozido refrigerado (até 4 °C): até 48h (máximo 3 dias se resfriado rapidamente em bandeja rasa; nunca deixe arroz cozido fora da geladeira por mais de 2h por risco de Bacillus cereus).',
              'Folhas higienizadas e secas / legumes picados crus (até 4 °C): 2 a 3 dias (folhas bem centrifugadas com papel-toalha seco duram até 4 dias) | Vinagrete já temperado: consumir no mesmo turno (máx. 24h).',
              'Congelados (-18 °C) em porções achatadas sem ar: carnes cruas limpas 60 a 90 dias; caldos naturais e molho de tomate caseiro até 90 dias; feijão cozido sem tempero até 60 dias. Regra de ouro: descongelou, nunca recongele cru!',
              'Estoque seco (arroz, feijão, farinhas, macarrão, óleos): local seco, ventilado, sem sol, sobre estrados/prateleiras (mín. 10 cm afastado do chão e da parede) e transferidos para potes herméticos após abertos.',
            ],
            proTip:
              'Congele caldos, feijão e molhos em sacos próprios achatados na horizontal (tipo "tijolinho fino"): ocupa metade do espaço no freezer e descongela 3x mais rápido com segurança.',
            safetyNote:
              'Alimento que ficou na Zona de Perigo (entre 5 °C e 60 °C) por mais de 2 horas — ou 1 hora em dias de calor acima de 32 °C — deve ser descartado. Na dúvida, nunca sirva.',
          },
          {
            id: 'coz-conservacao-temperos',
            title: 'Conservação de Temperos Secos, Ervas Frescas, Alho, Cebola & Especiarias',
            summary:
              'Os 3 inimigos do tempero são Luz, Calor e Umidade. Guardando do jeito certo você mantém perfume vivo e evita mofo e desperdício.',
            naturalMethod:
              '1) Temperos secos e especiarias (orégano, páprica, cominho, cúrcuma, louro, pimenta-do-reino): guarde em vidros escuros ou dentro de armário fechado LONGE do fogão (calor e vapor oxidam os óleos essenciais em semanas). Prefira comprar pimenta-do-reino, cominho e noz-moscada inteiros e moer na hora: mantêm potência por até 2 anos, enquanto o pó perde aroma em 3 a 6 meses. 2) Ervas frescas macias (salsinha, coentro, cebolinha, hortelã): higienize, seque 100% na centrífuga e guarde em pote fechado entre folhas de papel-toalha seco na geladeira — ou congele já picadas em forminhas de gelo cobertas com azeite extravirgem (pronto para jogar direto na panela!). 3) Ervas lenhosas (alecrim, tomilho, sálvia): envolva em papel-toalha levemente umedecido dentro de pote fechado na geladeira (duram até 15 dias).',
            steps: [
              'NUNCA chacoalhe o pote de tempero seco diretamente em cima de uma panela fervendo: o vapor entra no frasco, empedra o tempero e cria fungos invisíveis. Despeje antes numa colher seca ou na palma limpa.',
              'Alho e cebola inteiros: guarde fora da geladeira, em cestos vazados (ventilados) e à sombra. NUNCA guarde cebola encostada em batata ou alho — a umidade e os gases liberados fazem brotar e apodrecer muito mais rápido.',
              'Gengibre e cúrcuma frescos: higienize, seque bem e guarde inteiros num saquinho fechado no FREEZER. Na hora de usar, rale congelado mesmo (não precisa nem descascar se bem escovado) — zero mofo e zero desperdício.',
              'Pimentas frescas (dedo-de-moça, de-cheiro, malagueta): lave, seque totalmente e congele inteiras (ou faça conserva natural em vinagre de álcool 6% ou azeite previamente esterilizado e refrigerado).',
              'Teste rápido de potência: esfregue uma pitada do tempero seco entre os dedos — se quase não soltar cheiro ou cor viva (como páprica desbotada), ele já oxidou e precisa ser renovado.',
            ],
            proTip:
              'Azeite extravirgem e óleos bons também odeiam luz e calor: mantenha longe da boca do fogão, sempre bem tampado (oxigênio gera ranço) e prefira garrafa de vidro escuro ou lata.',
          },
          {
            id: 'coz-germinacao-sementes',
            title: 'Guia Completo de Germinação de Sementes e Brotos na Cozinha',
            summary:
              'Brotos e grãos germinados multiplicam vitaminas, enzimas e digestibilidade com custo baixíssimo e frescor máximo.',
            naturalMethod:
              'Use sementes próprias para consumo humano/germinação (feijão moyashi, lentilha, grão-de-bico, gergelim integral, semente de girassol sem casca, alfafa, feno-grego ou trigo). Nunca use sementes vendidas para plantio agrícola (podem conter fungicidas químicos).',
            steps: [
              '1. Seleção & Lavagem: escolha os grãos inteiros (descarte quebrados) e lave 3 vezes em água filtrada.',
              '2. Demolho (Ativação): cubra com 3x o volume de água filtrada em pote de vidro limpo. Tempo médio: sementes pequenas (alfafa, gergelim) = 4 a 6h; grãos médios (lentilha, moyashi) = 8 a 10h; grãos grandes (grão-de-bico) = 10 a 12h.',
              '3. Escorrimento & Inclinação: cubra a boca do vidro com tecido filó/voil limpo preso por elástico, escorra toda a água do demolho e deixe o vidro apoiado inclinado a 45° (boca para baixo) em local arejado e sem sol direto.',
              '4. Enxágue 2x ao Dia: manhã e noite, encha o vidro com água filtrada fresca, gire suavemente, escorra 100% e volte para a posição inclinada (a drenagem total evita mofo e fermentação azeda).',
              '5. Ponto de Colheita: em 2 a 3 dias (lentilha/grão-de-bico p/ saladas e cozidos) já aparece a radícula branca super nutritiva; em 4 a 5 dias (moyashi/alfafa) os brotos atingem 2 a 4 cm. No último dia, deixe 2h em luz indireta para desenvolver clorofila verde.',
              '6. Conservação Natural: lave em água filtrada gelada, retire casquinhas soltas, seque delicadamente em centrífuga/pano limpo e guarde em pote com papel-toalha na geladeira (dura 3 a 5 dias).',
            ],
            proTip:
              'Grãos germinados (como lentilha ou grão-de-bico brotado 24h–48h) cozinham na metade do tempo, reduzem drasticamente antinutrientes (fitatos) e viram um diferencial gourmet riquíssimo em saladas e pratos especiais.',
            safetyNote:
              'Cheire sempre antes de servir: broto saudável tem cheiro fresco de planta/mato úmido. Se houver cheiro azedo, viscosidade ou mofo, descarte imediatamente. Para público idoso, gestantes ou imunossuprimidos, dê preferência a brotos levemente refogados/salteados no alho.',
            biblicalRef: {
              reference: 'Gênesis 1:29 · Marcos 4:26-28',
              verse:
                '"Eis que vos tenho dado toda erva que dá semente... para o vosso mantimento." / "A terra por si mesma frutifica: primeiro a erva, depois a espiga."',
              context:
                'A criação depositou na semente uma reserva viva de nutrientes que desperta apenas com água limpa, tempo e constância. Germinar grãos na cozinha respeita esse ciclo natural e entrega alimento vivo com custo mínimo.',
            },
          },
        ],
      },
      {
        id: 'coz-ergonomia-rotina',
        number: '05',
        title: 'Ergonomia, Rotina de Turno e Agilidade Sem Estresse',
        subtitle:
          'Proteger coluna, ombros e mente para entregar 200+ almoços com ritmo constante.',
        lessons: [
          {
            id: 'coz-ergonomia-corpo',
            title: 'Ergonomia na Bancada, Postura e Prevenção de Fadiga',
            summary:
              'Quem trabalha em pé 6 a 8 horas precisa de geometria corporal certa para não travar lombar nem tendões.',
            steps: [
              'Altura da bancada: o ideal é ficar ~10 a 15 cm abaixo do cotovelo dobrado. Se a bancada for baixa para você, eleve a tábua colocando uma assadeira invertida firme com pano antiderrapante por baixo.',
              'Pés e joelhos: use calçado fechado antiderrapante com palmilha firme, tapete antifadiga na área de corte/montagem e alterne levemente o peso entre os pés (nunca trave os joelhos hiperestendidos).',
              'Carga pesada (panelões e sacos): agache dobrando os joelhos, trave o abdômen, traga o peso colado ao umbigo e suba com a força das pernas — nunca girando a lombar.',
              'Micro-pausas de 60 segundos: a cada 90 minutos fora do pico, solte os punhos, abra o peito puxando os ombros para trás e hidrate-se (desidratação derruba a atenção e aumenta erros de comanda).',
            ],
          },
          {
            id: 'coz-rotina-agilidade',
            title: 'Fluxo de Linha (Regra dos 2 Passos + Clean As You Go)',
            summary:
              'Agilidade de verdade não é correr na cozinha — é eliminar movimentos inúteis.',
            proTip:
              '1) Regra dos 2 Passos: na montagem das marmitas (11h–14h), tudo o que entra na embalagem fica em arco ao alcance das mãos na ordem exata de montagem (Embalagem → Arroz → Feijão → Guarnição → Proteína → Farofa/Salada → Tampa → Etiqueta/Comanda). 2) Clean As You Go (Limpa Enquanto Trabalha): tenha um potinho de descarte ("lixo de bancada") ao lado da tábua e um pano limpo dobrado em 4 — entre um preparo e outro, em 15 segundos a praça volta ao zero. 3) Blocos Fixos do Dia: 07h30–09h00 pré-preparo e cortes; 09h00–10h30 cocção principal; 10h30–10h55 prova de tempero, calibração de pegadores e conferência de estoque no app; 11h00–14h30 foco total em montagem e KDS; 14h30–15h30 fechamento natural e lista de compras.',
            biblicalRef: {
              reference: 'Êxodo 18:17-18 · Provérbios 31:17',
              verse:
                '"Não é bom o que fazes. Totalmente desfalecerás, assim tu como este povo... pois este negócio é mui pesado para ti; tu só não o podes fazer."',
              context:
                'Jetro aconselhou Moisés a organizar processos e dividir funções para não quebrar física e mentalmente. Fluxo limpo, postura ergonômica e divisão inteligente de tarefas permitem crescer o volume sem destruir a saúde da equipe.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'gastronomia',
    tabLabel: '3. Pratos, Brasil & Mundo',
    badge: 'Brasil + Culinárias do Mundo',
    title: 'Pratos, Molhos, Nutrição, Brasil Regional & Culinárias do Mundo',
    subtitle:
      'Técnica culinária aplicada à marmita perfeita, pratos tradicionais dos principais estados do Brasil e saberes das culinárias árabe, indiana, japonesa, italiana, hebraica, judaica, etíope, indígena/nativa, africana, grega, nórdica e sulista — com base na naturalidade e na espiritualidade.',
    chapters: [
      {
        id: 'gas-preparos',
        number: '01',
        title: 'Segredos dos Preparos Clássicos da Marmita Perfeita',
        subtitle:
          'Arroz solto, feijão digestivo, carnes suculentas e farofa crocante até a casa do cliente.',
        lessons: [
          {
            id: 'gas-arroz-feijao',
            title: 'Arroz Soltinho de Volume & Feijão Encorpado Sem Desconforto',
            summary:
              'A dupla que define a reputação de qualquer restaurante brasileiro.',
            naturalMethod:
              'Feijão (Remolho Digestivo): deixe o feijão de molho por 12 horas em água filtrada com 1 colher de sopa de suco de limão ou vinagre de maçã para cada 500 g de grão (troque a água 1 vez no meio se possível). Descarte totalmente a água do demolho e cozinhe em água nova com 2 folhas de louro e 1 pedacinho de alga kombu ou cominho em grão. Isso quebra fitatos e rafinose, deixando o feijão muito mais leve, nutritivo e sem causar gases nos clientes.',
            proTip:
              'Arroz de alta rotatividade: refogue bem o grão seco no óleo com alho até ficar perolado (selagem do amido externo), use água já fervente na proporção exata (1 parte de arroz : 1,8 a 2 partes de água, conforme a safra), abaixe o fogo no mínimo com tampa entreaberta até secar e deixe DESCANSAR tampado por 10 minutos fora do fogo antes de soltar delicadamente com um garfo grande — nunca mexa com colher durante a cocção.',
            steps: [
              'No feijão, faça o refogado de alho dourado + cebola + um fio de banha/azeite separado e incorpore 2 conchas de grãos amassados de volta à panela para engrossar o caldo naturalmente (sem farinha!).',
              'Ajuste o sal do feijão apenas nos últimos 10 minutos de fervura (salgar antes endurece a casca do grão).',
            ],
            biblicalRef: {
              reference: 'Salmos 104:14-15 · Provérbios 15:17',
              verse:
                '"Fazes crescer a erva... para que tire da terra o alimento... e o pão que fortalece o coração do homem."',
              context:
                'Na escritura, a comida cotidiana bem preparada é instrumento de força, dignidade e alegria. Arroz soltinho e feijão digestivo bem temperado são o alicerce que sustenta o trabalhador do bairro.',
            },
          },
          {
            id: 'gas-carnes-farofa',
            title: 'Proteínas Suculentas & Farofa Crocante na Embalagem Fechada',
            summary:
              'Como vencer o maior inimigo do delivery: o vapor dentro da tampa articulada.',
            proTip:
              '1) Descanso de Carnes: após tirar bife, sobrecoxa ou contra-filé da chapa/forno, deixe descansar 3 a 5 minutos sobre grade antes de fatiar — os sucos se redistribuem dentro da fibra em vez de vazar e encharcar o arroz. 2) Marinada Inteligente (30 min a 4h): combine Ácido suave (limão/laranja/vinagre) + Aromáticos (alho, páprica, louro, ervas) + Gordura (azeite/óleo), que carrega os aromas lipossolúveis. 3) Farofa Suburbana Crocante: toste a farinha de mandioca lentamente em fogo baixo na manteiga/óleo aromático com cebola bem dourada (quase seca, sem excesso de água) e só posicione a farofa no último segundo da montagem, em cima de uma área seca (nunca sobre o caldo do feijão), ou em saquinho/copinho à parte em entregas longas.',
          },
        ],
      },
      {
        id: 'gas-molhos',
        number: '02',
        title: 'Molhos Naturais, Emulsões e Temperos Vivos',
        subtitle:
          'Molhos de alto impacto sem conservantes, corantes nem excesso de sódio.',
        lessons: [
          {
            id: 'gas-vinagrete-emulsao',
            title: 'Regra 3:1 dos Molhos Frios & Vinagrete que Não Fica Aguado',
            summary:
              'A proporção clássica que transforma qualquer salada ou carne grelhada.',
            naturalMethod:
              'Base de Emulsão Natural: 3 partes de azeite extravirgem (ou óleo prensado a frio) para 1 parte de ácido (limão fresco ou vinagre de maçã) + 1 pitada de mostarda em grão/amarela natural ou mel como emulsificante natural + sal marinho + pimenta-do-reino moída na hora. Bata em pote fechado até ficar cremoso.',
            proTip:
              'Vinagrete profissional: retire as sementes do tomate (onde fica o excesso de água), corte tomate, cebola e pimentão no mesmo cubo pequeno (5 mm), passe a cebola picada rapidamente em água gelada por 2 minutos para tirar a ardência agressiva e tempere com azeite antes do sal (o óleo cria uma película que impede o sal de desidratar o tomate rápido demais).',
          },
          {
            id: 'gas-molhos-quentes',
            title: 'Molho de Tomate Assado, Molho Verde e Jus Natural de Carne',
            summary:
              'Três molhos-coringa para elevar pratos do dia e porções com ingredientes simples.',
            steps: [
              'Molho de Tomate Natural Sem Acidez: asse tomates italianos maduros cortados ao meio com cebola, dentes de alho com casca, cenoura em rodelas (adoça naturalmente, dispensando açúcar refinado!), azeite e manjericão a 200 °C por 35 min, depois bata e reduza.',
              'Molho Verde de Ervas (Chimichurri / Ervas Frescas): salsinha, coentro ou hortelã + cebolinha + alho assado (suave!) + raspas e suco de limão + azeite + toque de sal — perfeito para frango, peixe e batata.',
              'Jus / Molho Madeira Caseiro: doure aparas de carne e cebola, deglaceie com caldo natural de carne + 1 colher de extrato puro de tomate + tomilho/louro, reduza em fogo baixo até brilhar e finalize fora do fogo com 1 cubinho de manteiga gelada (técnica monté au beurre, dá brilho aveludado sem amido).',
            ],
          },
        ],
      },
      {
        id: 'gas-harmonias',
        number: '03',
        title: 'Arquitetura de Harmonias (Os 5 Pilares do Sabor)',
        subtitle:
          'Como combinar ingredientes para o cliente sentir "tempero de mão cheia" sem pesar no sal.',
        lessons: [
          {
            id: 'gas-cinco-pilares',
            title: 'Sal, Ácido, Gordura, Doçura Natural e Umami + Textura',
            summary:
              'Quando um prato parece "sem graça", 80% das vezes não falta sal — falta acidez ou umami.',
            proTip:
              'Teste de ouro antes de liberar a panela: prove e pergunte: 1) Está plano/pesado? Adicione algumas gotas de limão, laranja ou vinagre de maçã (a acidez "acorda" o sabor e corta a gordura). 2) Falta profundidade? Entre com umami natural (cebola bem caramelizada, tomate maduro concentrado, alho assado, cogumelo, queijo curado ou caldo de legumes reduzido). 3) Falta contraste? Todo prato macio (purê, carne de panela, feijão) pede um contraponto crocante (farofa torrada, cebola crispy, castanha, couve fininha ou broto fresco).',
            steps: [
              'Carne bovina rica/gordurosa (cupim, costela, bife) → harmoniza com ácido vibrante (vinagrete, limão, chimichurri) + terroso/defumado (páprica defumada, alecrim, farofa).',
              'Frango grelhado/ensopado → harmoniza com cítricos (laranja, limão-siciliano/tahiti), cúrcuma/açafrão-da-terra, gengibre, sálvia, tomilho e páprica doce.',
              'Peixe → harmoniza com acidez delicada (limão, maracujá, leite de coco), coentro/salsinha, pimenta-de-cheiro sem ardor excessivo e pirão ou purê leve.',
              'Porco (lombo, pernil, bisteca) → harmoniza com doçura natural (abacaxi grelhado, banana-da-terra, cebola caramelizada, maçã) + ervas frescas (alecrim, louro, sálvia).',
            ],
            biblicalRef: {
              reference: 'Mateus 5:13 · Colossenses 4:6',
              verse:
                '"Vós sois o sal da terra..." / "A vossa palavra seja sempre agradável, temperada com sal."',
              context:
                'No mundo bíblico, o sal tinha duas funções nobres: preservar o alimento e despertar o sabor verdadeiro sem mascarar os ingredientes. Na gastronomia, harmonizar sal, ácido, gordura, doçura e textura é servir com medida certa e excelência.',
            },
          },
        ],
      },
      {
        id: 'gas-nutricao-saude',
        number: '04',
        title: 'Saúde, Nutricionismo Aplicado & Combinações Inteligentes',
        subtitle:
          'Comida afetiva que nutre de verdade: biodisponibilidade, gorduras seguras e cuidado com o cliente.',
        lessons: [
          {
            id: 'gas-sinergias-nutricionais',
            title: 'Sinergias Nutricionais do Prato Brasileiro',
            summary:
              'A forma como você combina os ingredientes multiplica o quanto o corpo realmente absorve de nutrientes.',
            naturalMethod:
              '1) Arroz + Feijão (Proporção clássica ~2:1 ou 1:1): o arroz é rico em metionina e pobre em lisina; o feijão é o inverso — juntos formam uma proteína completa equivalente à proteína animal. 2) Ferro + Vitamina C: o ferro vegetal do feijão, lentilha e couve (ferro não-heme) tem absorção multiplicada em até 3x quando acompanhado de vitamina C fresca (limão espremido na salada, vinagrete com tomate/pimentão ou laranja no prato). 3) Cúrcuma (Açafrão-da-terra) + Pimenta-do-reino + Gordura: a piperina da pimenta-do-reino eleva drasticamente a absorção da curcumina anti-inflamatória. 4) Betacaroteno & Licopeno (cenoura, abóbora, tomate) + Azeite: são vitaminas lipossolúveis — um fio de azeite ou preparo refogado libera muito mais antioxidantes do que comer cru seco.',
            proTip:
              'Evite oferecer chá preto ou café imediatamente junto de refeições ricas em ferro para quem busca máxima absorção (os taninos competem com o ferro); prefira água com limão ou suco natural cítrico.',
          },
          {
            id: 'gas-reducao-sodio-oleos',
            title: 'Menos Sódio Sem Perder Sabor & Escolha Segura de Óleos',
            summary:
              'Proteger o coração dos clientes (especialmente idosos e hipertensos) e evitar óleos oxidados.',
            standardProtocol:
              'Substitua temperos prontos ultraprocessados (que chegam a ter 80% de sal + glutamato sintético) por "Sal de Ervas" (1 parte de sal marinho : 1 parte de orégano + alecrim + manjericão + alho desidratado batidos) — reduz até 50% do sódio mantendo o sabor intenso.',
            naturalMethod:
              'Ponto de Fumaça e Escolha da Gordura: • Para refogados rápidos e finalização fria: azeite extravirgem (rico em polifenóis, estável até ~190 °C). • Para grelhados/frituras mais quentes: óleo de abacate, óleo de girassol alto-oleico, banha artesanal pura ou manteiga clarificada (ghee). • Nunca reutilize óleo que soltou fumaça azulada (formação de acroleína tóxica e radicais livres).',
            proTip:
              'Equilíbrio Glicêmico da Marmita: incluir fibras reais (feijão, salada crua, couve, abóbora, brotos germinados) junto da proteína e do arroz desacelera o pico de glicose pós-almoço — o cliente termina satisfeito e com energia, sem aquele "sono pesado" da tarde.',
            biblicalRef: {
              reference: '1 Coríntios 10:31 · Provérbios 25:16',
              verse:
                '"Portanto, quer comais, quer bebais ou façais outra qualquer coisa, fazei tudo para a glória de Deus."',
              context:
                'Cozinhar com excelência nutricional — reduzindo excesso de sódio, evitando óleos oxidados e combinando nutrientes reais — é cuidar do próximo como quem serve ao próprio Criador.',
            },
          },
          {
            id: 'gas-sabedoria-etiope-oriental',
            title: 'Sabedoria Gastronômica Etíope & Oriental (Fermentação, Especiarias & Hospitalidade)',
            summary:
              'Técnicas milenares da Etiópia e do Oriente aplicadas à cozinha brasileira de verdade: especiarias tostadas, equilíbrio térmico e servir com presença.',
            naturalMethod:
              '1) Tostagem Seca de Especiarias (Técnica Etíope & Oriental): aquecer grãos inteiros (cominho, coentro, pimenta-do-reino, feno-grego, cardamomo) por 60 segundos na panela seca antes de moer desperta aromas profundos que eliminam a dependência de temperos prontos artificiais. 2) Fermentação & Demolho Vivo (Lição da Injera Etíope e dos Fermentados Orientais): respeitar o tempo natural do grão (remolho ácido de feijão/lentilha e conservas naturais) entrega comida que nutre sem pesar no estômago. 3) Equilíbrio Térmico Oriental na Marmita: combinar a base quente e reconfortante (arroz, feijão, proteína, caldo natural) com um elemento fresco/ácido equilibrado (vinagrete natural, folhas frescas) harmoniza digestão e energia após o almoço.',
            proTip:
              'Hospitalidade Sagrada (Cerimônia Buna Etíope + Omotenashi Oriental): servir uma marmita bem montada, limpa, quente e com atenção sincera aos detalhes do cliente ("sem feijão", talher confirmado, farofa crocante) transforma uma entrega comum em gesto de honra que fideliza para a vida inteira.',
            steps: [
              'Toste cominho, coentro em grão ou pimenta-do-reino em fogo baixo por 1 minuto antes de macerar para carnes de panela e feijão — o perfume muda completamente a assinatura da casa.',
              'Mantenha o estado interior calmo e atento ao montar cada prato: na cozinha tradicional oriental e etíope, pressa desordenada e irritação se refletem no corte, no ponto do sal e na apresentação.',
              'Valorize ingredientes vivos e simples (grãos inteiros, raízes, folhas verdes, ervas frescas e gorduras puras) — sofisticação real é pureza, nunca excesso artificial.',
            ],
            biblicalRef: {
              reference: 'Hebreus 13:2 · 1 Reis 10:4-5',
              verse:
                '"Não vos esqueçais da hospitalidade, porque por ela alguns, não o sabendo, hospedaram anjos."',
              context:
                'Quando a Rainha de Sabá (Etiópia) visitou Salomão, ficou admirada não apenas com suas palavras, mas com a ordem da sua mesa e o serviço dos seus auxiliares. Na cozinha, hospitalidade, ordem e sabor vivo comunicam sabedoria antes mesmo de uma palavra ser dita.',
            },
          },
        ],
      },
      {
        id: 'gas-brasil-regional',
        number: '05',
        title: 'Gastronomia Tradicional & Regional do Brasil (Principais Estados)',
        subtitle:
          'Técnicas autênticas, temperos e segredos de execução dos pratos icônicos do Sudeste, Nordeste, Norte, Sul e Centro-Oeste — adaptáveis para Prato do Dia de alta saída.',
        lessons: [
          {
            id: 'gas-br-sudeste',
            title: 'Sudeste: Rio de Janeiro, Minas Gerais, São Paulo & Espírito Santo',
            summary:
              'A espinha dorsal da comida afetiva urbana e caipira: feijoada carioca, panela de ferro mineira, clássicos paulistas e a moqueca capixaba autêntica.',
            naturalMethod:
              '• RIO DE JANEIRO: (1) Feijoada Completa Carioca — dessalgue carnes salgadas (carne-seca, costelinha, lombo, pé/orelha) por 24h na geladeira trocando a água 4 vezes; cozinhe primeiro as carnes mais duras e só entre com paio/linguiça calabresa nos últimos 25 min para não ressecar; sirva com couve fininha no alho, farofa crocante e laranja-bahia (vitamina C que multiplica absorção do ferro e corta a gordura). (2) Filé à Oswaldo Aranha — contrafilé ou filé alto selado na manteiga com montanha de alho laminado crocante (frito em fogo baixo até dourar claro, nunca amargo!), arroz branco, farofa de ovos e batata portuguesa fininha. (3) Picadinho Carioca — carne cortada na ponta da faca (patinho/alcatra/coxão mole) selada em lotes pequenos para não soltar água, molho encorpado no próprio fundo de panela, banana à milanesa e ovo pochê/frito.\n• MINAS GERAIS: (1) Frango com Quiabo & Angu — doure sobrecoxas/coxas até criar crosta escura na panela ("pinga e frita" com pingos de água quente); sele o quiabo inteiro ou em rodelas em frigideira BEM quente com fio mínimo de óleo e gotas de limão (elimina 100% a baba antes de juntar ao caldo!). (2) Feijão Tropeiro — cozinhe feijão carioca ou roxinho al dente (grão íntegro, sem virar papa), escorra totalmente e incorpore bacon, linguiça, cebola, alho, couve rasgada, ovos mexidos e farinha de mandioca grossa fora do fogo. (3) Tutu à Mineira & Costelinha com Ora-pro-nóbis — sabor de roça com alta rentabilidade.\n• SÃO PAULO: Virado à Paulista (tutu cremoso com alho, bisteca suína selada suculenta, couve, arroz, ovo mole, torresmo e banana à milanesa) e Cuscuz Paulista (refogado aromático de tomate, ervilha, sardinha ou frango desfiado, milho e farinha de milho flocada umedecida no caldo quente).\n• ESPÍRITO SANTO: Moqueca Capixaba — preparada em panela de barro, colorida naturalmente com óleo de urucum, tomate, cebola, coentro e limão, SEM leite de coco e SEM azeite de dendê: resultado leve, aromático e cítrico.',
            standardProtocol:
              'Regra de Ouro para Prato do Dia Regional na Embalagem H-03: pratos com caldo rico (feijoada, frango com quiabo, picadinho, moqueca) exigem arroz soltinho de barreira e itens crocantes (farofa, torresmo, couve, banana) posicionados secos no topo ou separados para chegar impecáveis.',
            proTip:
              'Na panela do Frango com Quiabo, o segredo da cor âmbar profunda sem usar corante nem açúcar queimado é dourar a pele do frango com paciência e ir soltando o fundo da panela ("deglacear") com 2 colheres de água quente por vez — técnica mineira clássica do "pinga e frita".',
          },
          {
            id: 'gas-br-nordeste',
            title: 'Nordeste: Bahia, Pernambuco, Ceará & Maranhão',
            summary:
              'Intensidade aromática, frutos do mar, manteiga de garrafa, carne de sol, feijão-de-corda e raízes ancestrais.',
            naturalMethod:
              '• BAHIA: (1) Moqueca Baiana — peixe firme (robalo, namorado, cação ou dourado) marinado rápido (20 min) em limão, alho e coentro; monte em camadas de cebola, tomate e pimentão, cozinhe com leite de coco puro e adicione o azeite de dendê apenas nos últimos 5 minutos (ferver dendê tempo demais pesa no estômago e escurece o sabor). (2) Bobó de Camarão — creme aveludado de aipim cozido batido com leite de coco e caldo das cascas de camarão; sele o camarão por apenas 90 segundos separado e junte na hora de servir para nunca ficar borrachudo! (3) Vatapá, Caruru e Acarajé (massa de feijão-fradinho descascado e batida vigorosamente até dobrar de volume com ar antes de fritar no dendê).\n• PERNAMBUCO: Carne de Sol acebolada na manteiga de garrafa com macaxeira (aipim) cozida desmanchando e queijo coalho tostado na chapa; Escondidinho de Charque (purê sedoso de macaxeira gratinado sobre charque dessalgado desfiado com cebola roxa e coentro).\n• CEARÁ: Baião de Dois Autêntico — cozinhe o feijão-de-corda (macassar) com louro e reserve o caldo escuro; refogue arroz no alho/cebola/bacon e cozinhe o arroz DENTRO do caldo do feijão, finalizando com os grãos, nata ou manteiga de garrafa, cheiro-verde e cubos de queijo coalho dourados no último instante. Peixada Cearense (peixe em postas com legumes, ovos cozidos, leite de coco leve e pirão).\n• MARANHÃO: Arroz de Cuxá — ícone único feito com folhas de vinagreira (hibisco azedo cozido e batido), gergelim torrado e pilado, camarão seco dessalgado e farinha d\'água seca — explosão natural de acidez e umami.',
            proTip:
              'Nunca jogue fora cabeças e cascas de camarão limpas: refogue-as com cebola, alho, tomate e água por 15 minutos, coe espremendo bem e use esse caldo (fumet) para cozinhar o aipim do bobó ou fazer pirão — triplica o sabor sem aumentar o custo.',
            safetyNote:
              'Na moqueca e no bobó, não deixe o peixe ou camarão marinando no limão por horas antes do cozimento: o ácido "cozinha" a superfície da proteína e deixa o centro ressecado. 15 a 20 minutos são o limite ideal.',
          },
          {
            id: 'gas-br-norte',
            title: 'Norte (Amazônia): Pará & Amazonas',
            summary:
              'A cozinha mais original do Brasil: tucupi, jambu, farinha d\'água, farinha uarini e peixes de rio de sabor inigualável.',
            naturalMethod:
              '• PARÁ: (1) Pato (ou Frango) no Tucupi — ave assada até dourar a pele, depois cozida lentamente no tucupi amarelo previamente fervido e temperado com alho, chicória-do-pará (coentro-da-folha-larga) e alfavaca; servido com folhas de jambu branqueadas (dão leve sensação vibrante na boca) e arroz branco com farinha d\'água. (2) Tacacá — caldo quente de tucupi servido com goma fina de tapioca cozida, camarão seco salgado e jambu. (3) Maniçoba ("feijoada paraense") — feita com folhas moídas da mandioca (maniva) e carnes defumadas/salgadas.\n• AMAZONAS: (1) Pirarucu de Casaca — camadas de pirarucu seco dessalgado e desfiado refogado, farofa crocante de farinha uarini (ovinha), banana-da-terra madura frita, batata palha/ovos e cheiro-verde. (2) Tambaqui Assado na Brasa (costela de tambaqui suculenta com vinagrete de pimenta-de-cheiro e limão) e Caldeirada Amazônica com tucupi ou tomate e coentro.',
            standardProtocol:
              'Versão Acessível para Cardápio de Bairro: o "Frango no Tucupi" ou "Peixe de Casaca" (com peixe branco firme ou tilápia/merluza + farofa crocante + banana-da-terra) entrega experiência amazônica inesquecível com custo controlado.',
            safetyNote:
              'SEGURANÇA ALIMENTAR OBRIGATÓRIA DA MANDIOCA BRAVA: o tucupi cru contém ácido cianídrico natural e JAMAIS pode ser consumido cru — exige fermentação correta e fervura prolongada (mínimo 45 min a 1h aberta após compra artesanal, ou uso de tucupi já industrializado/fervido de procedência confiável). A folha da maniçoba (maniva) exige cozimento rigoroso por 7 dias contínuos antes de consumir.',
          },
          {
            id: 'gas-br-sul-centro',
            title: 'Sul (RS, PR, SC) & Centro-Oeste (GO, MT, MS / Pantanal)',
            summary:
              'Fogo lento, cozidos de panela de barro, arroz carreteiro, barreado paranaense, peixes de água doce e sabores do Cerrado.',
            naturalMethod:
              '• RIO GRANDE DO SUL: (1) Arroz Carreteiro — charque ou carne-seca dessalgada (ou sobras nobres de churrasco) picada em cubos pequenos, bem dourada com cebola e alho antes de entrar o arroz, finalizado com bastante salsinha e cebolinha fresca. (2) Churrasco & Costela 12h — fogo de brasa firme (sem labareda que queima por fora), sal grosso sacudido antes de fatiar e descanso obrigatório de 5 a 10 min na tábua.\n• PARANÁ: Barreado do Litoral — cortes bovinos ricos em colágeno (acém, músculo, paleta) cozidos em panela de barro vedada com "barro" de farinha de mandioca e água por 10 a 12 horas em fogo baixíssimo com cominho, louro, cebola e alho até virar fios macios; servido sobre farinha de mandioca fina (forma um pirão na hora) acompanhado de banana-da-terra madura.\n• SANTA CATARINA: Tainha Assada recheada com farofa de ovas/camarão, Escabeche de Peixe (conserva ácida-aromática que dura dias e melhora de sabor no dia seguinte!) e Marreco Recheado com repolho roxo agridoce (influência alemã do Vale do Itajaí).\n• GOIÁS: Galinhada Goiana com açafrão-da-terra (cúrcuma), pequi e guariroba; Empadão Goiano (massa quebradiça com banha, recheio farto de frango, linguiça, queijo minas, palmito e azeitona); Arroz com Pequi.\n• MATO GROSSO & PANTANAL (MT/MS): Mojica de Pintado (cubos de pintado ou peixe de couro firme cozidos com mandioca cortada em pedaços que soltam amido e criam caldo espesso aveludado, com tomate, cebola e coentro) e Pacu Assado Recheado com farofa de couve e banana.',
            proTip:
              'O Arroz Carreteiro e o Barreado (adaptado na panela de pressão industrial em 1h30 com acém/músculo + cominho + louro + cebola caramelizada) têm rendimento absurdo, usam cortes econômicos e viram pratos campeões de margem no almoço!',
            safetyNote:
              'Atenção ao servir Pequi para clientes que não conhecem: avise sempre de forma visível para ROER apenas a polpa amarela externa com os dentes e NUNCA morder o caroço, pois o miolo possui centenas de espinhos finíssimos.',
          },
        ],
      },
      {
        id: 'gas-culinarias-mundo',
        number: '06',
        title: 'Conhecimentos Essenciais: Culinária Árabe, Indiana, Japonesa & Italiana',
        subtitle:
          'Técnicas universais de temperagem, fermentação, umami e emulsão das quatro grandes escolas gastronômicas que elevam qualquer cozinha brasileira.',
        lessons: [
          {
            id: 'gas-mundo-arabe',
            title: 'Culinária Árabe (Levante & Oriente Médio): Especiarias Quentes, Grão-de-Bico & Brasa',
            summary:
              'Aroma profundo de pimenta síria, frescor cítrico do sumagre e da hortelã, proteínas econômicas com grão-de-bico e lentilha.',
            naturalMethod:
              '• TEMPEROS-CHAVE: (1) Pimenta Síria (Baharat) — mistura aromática e adocicada de pimenta-da-jamaica, pimenta-do-reino, canela, cravo, noz-moscada e cardamomo (perfuma carne moída e aves sem precisar arder). (2) Za\'atar — tomilho selvagem seco, gergelim tostado e sumagre (incrível com azeite em pães, frango assado e legumes). (3) Sumagre — frutinha seca moída de cor vinho que entrega acidez cítrica SECA (tempera saladas e cebola sem soltar água!). (4) Tahine — pasta pura de gergelim torrado, rica em cálcio e gordura boa.\n• PRATOS & TÉCNICAS MESTRES:\n  1) Homus Ultra-Sedoso: deixe o grão-de-bico de molho 12h e cozinhe com 1/2 colher de chá de bicarbonato (solta as cascas e deixa macio como manteiga); bata ainda morno com tahine, limão, alho e 2 pedras de GELO (o choque térmico emulsiona e deixa branco e fofo!).\n  2) Quibe Perfeito: hidrate trigo fino para quibe por 20 min e ESPREMA num pano limpo até sair toda a água (água sobrando faz o quibe abrir/rachar ao fritar); use carne bovina magra moída 2 vezes, cebola ralada espremida, hortelã fresca e pimenta síria.\n  3) Mjadra (Arroz com Lentilha & Cebola Queimada): cozinhe lentilha marrom al dente, junte ao arroz com cominho/pimenta síria e cubra com montanha de cebola fatiada frita devagar até ficar marrom-escura crocante e adocicada.\n  4) Esfiha de Carne & Kafta: no recheio da esfiha aberta, tempere a carne crua com limão, cebola e tomate picados e deixe drenar na peneira por 30 min antes de montar (impede a massa de encharcar). Na kafta, misture bem até dar liga firme de proteína antes de moldar.\n  5) Tabule Verdadeiro & Babaganoush: Tabule autêntico leva 70% salsinha + hortelã fresca e apenas 15% trigo fino! No Babaganoush, queime a casca da berinjela direto na boca do fogão até murchar para criar sabor defumado real sem fumaça líquida.',
            proTip:
              'A cebola caramelizada-crocante da Mjadra e o tempero de Pimenta Síria + Hortelã na carne moída/kafta são de baixíssimo custo e trazem um diferencial gourmet que fideliza clientes imediatamente no Prato do Dia.',
          },
          {
            id: 'gas-mundo-indiana',
            title: 'Culinária Indiana: Ciência do Tadka, Masala, Bhuna, Ghee & Leguminosas',
            summary:
              'A maior escola de especiarias do planeta: como extrair 100% do aroma no óleo certo e transformar grãos simples em banquete.',
            naturalMethod:
              '• AS 3 TÉCNICAS FUNDAMENTAIS DA COZINHA INDIANA:\n  1) TADKA / CHHAUNK (Temperagem em Óleo Quente / Blooming): muitas moléculas aromáticas de especiarias só se dissolvem em gordura, não em água. Aqueça Ghee ou óleo em fogo médio e frite sementes INTEIRAS (cominho, mostarda preta, cardamomo esmagado, cravo, folha de louro/curry) por 20–30 segundos até estalarem e perfumarem toda a cozinha — só depois entra a cebola!\n  2) BHUNA (Concentração da Base): refogue cebola picada, pasta de gengibre+alho fresco e tomate maduro em fogo médio-baixo mexendo sempre até toda água evaporar e a gordura começar a se separar nas bordas da massa. Só nesse ponto a base perdeu o gosto cru e está pronta para receber caldo ou proteína.\n  3) GARAM MASALA NO FINAL: diferente da cúrcuma e do coentro em pó (que cozinham cedo), o Garam Masala (especiarias quentes já tostadas: canela, cardamomo, cravo, pimenta-do-reino, cominho) entra apenas nos últimos 3 minutos ou ao desligar o fogo para não perder seus óleos voláteis.\n• PRATOS & BASES CLÁSSICAS: Dal Tadka (lentilha vermelha/amarela cozida com cúrcuma e finalizada com óleo aromatizado de alho dourado e cominho); Frango Tikka Masala / Curry (marinado no iogurte natural + limão + gengibre + alho + páprica — o ácido lático do iogurte amacia o peito de frango sem jamais deixá-lo fibroso!); Biryani (arroz basmati longo cozido em camadas aromáticas sob tampa selada — método "dum"); Ghee (manteiga clarificada pura que suporta até ~250 °C sem queimar); Raita (molho frio de iogurte, pepino ralado, cominho tostado e hortelã para refrescar o paladar).',
            proTip:
              'Lição imediata para nossa cozinha: marinar peito de frango em iogurte natural sem açúcar + limão + cúrcuma + alho + páprica por 1 hora transforma até o corte mais seco em cubos extremamente macios e suculentos!',
            safetyNote:
              'Nunca jogue especiarias EM PÓ (cúrcuma, páprica, curry) em óleo fumegante seco: queimam em 5 segundos e deixam toda a panela amarga. Abaixe o fogo ou misture o pó com 2 colheres de água/tomate antes de colocar na panela.',
          },
          {
            id: 'gas-mundo-japonesa',
            title: 'Culinária Japonesa: Umami (Dashi), Sashisuseso, Faca Afiada & Fermentação',
            summary:
              'Precisão, respeito absoluto ao ingrediente, equilíbrio dos 5 sabores e técnicas de crocância seca que brilham até no delivery.',
            naturalMethod:
              '• CONCEITOS QUE MUDAM QUALQUER COZINHA:\n  1) UMAMI & DASHI: o Japão sistematizou o 5º gosto (Umami). Quando você combina Glutamato (alga kombu, tomate maduro, shoyu natural, cebola dourada) + Inosinato/Guanilato (peixe, frango, cogumelo shiitake seco), o cérebro percebe sabor até 7 vezes mais intenso usando MENOS sal! No caldo Dashi de alga kombu, aqueça até 80 °C (antes de ferver) e retire a alga — ferver o kombu libera baba amarga.\n  2) REGRA SASHISUSESO (Ordem Exata dos Temperos na Panela): (Sa)tô = Açúcar → (Shi)o = Sal → (Su) = Vinagre → (Se)uyu = Shoyu → (So) = Missô. Explicação científica: as moléculas grandes do açúcar precisam entrar antes do sal (se salgar primeiro, a fibra fecha e o doce não penetra); vinagre, shoyu e missô entram por último para o calor não evaporar seus aromas fermentados!\n  3) WASHOKU (Equilíbrio dos 5): toda refeição harmônica busca 5 cores (branco, preto/escuro, vermelho, verde, amarelo), 5 sabores e contraste de texturas.\n• PRATOS & TÉCNICAS APLICÁVEIS: Gohan (arroz curto lavado 3x até água quase limpa, descansado 30 min na água antes de ir ao fogo, cozido tampado sem abrir); Karaage (sobrecoxa em cubos marinada em shoyu, gengibre ralado e alho, empanada em fécula de batata/amido de milho — fica 2x mais seca e crocante que farinha de trigo!); Tonkatsu / Frango Katsu (empanado em farinha Panko aerada em óleo a 175 °C); Molho Teriyaki autêntico (shoyu + mirin/açúcar mascavo + gengibre reduzidos até dar brilho espelhado); Missoshiru (dissolver a pasta de missô sempre com o fogo DESLIGADO para preservar aroma e probióticos vivos).',
            proTip:
              'Fritura Seca de Mestre (Técnica Karaage/Tempura): fritar em 2 etapas (1ª a 165 °C para cozinhar por dentro; descansar 2 min na grade; 2ª rápida de 45 segundos a 185 °C) expulsa a umidade interna e mantém o empanado crocante por muito mais tempo na entrega!',
          },
          {
            id: 'gas-mundo-italiana',
            title: 'Culinária Italiana: Soffritto, Ponto Al Dente, Mantecatura & Poucos Ingredientes',
            summary:
              'Menos ingredientes, máxima técnica: como criar molhos brilhantes, massas perfeitas, parmegiana autêntica e risotos sem truques artificiais.',
            naturalMethod:
              '• OS 4 SEGREDOS TÉCNICOS DA ITÁLIA:\n  1) SOFFRITTO (Tríade Aromática): 2 partes de cebola + 1 parte de cenoura + 1 parte de salsão cortados bem miúdos e suados lentamente em azeite/manteiga com pitada de sal em fogo baixo até ficarem translúcidos e adocicados — base invisível de todo ragù, sopa e carne de panela.\n  2) COZIMENTO DE MASSAS (Regras Inegociáveis): use bastante água (1 litro para cada 100 g de massa), salgue a água somente quando ferver (~10 g de sal por litro — "salgada como o mar"), NUNCA coloque óleo na água (o óleo cria película escorregadia e o molho escorrega da massa!) e retire a massa 2 minutos ANTES do tempo da embalagem para terminar o cozimento DENTRO da panela do molho.\n  3) MANTECATURA & ÁGUA DO COZIMENTO ("Ouro Líquido"): sempre guarde 1 concha da água esbranquiçada do cozimento da massa antes de escorrer! O amido natural dessa água, emulsionado fora do fogo com azeite ou manteiga gelada e queijo ralado, cria um molho aveludado e grudado na massa sem precisar usar creme de leite nem amido artificial.\n  4) TOMATE PURO & ERVAS NO TEMPO CERTO: manjericão fresco se rasga com as mãos (faca cega oxida e escurece) e entra no final; orégano e alecrim suportam calor médio.\n• PRATOS CLÁSSICOS: Pomodoro e Basilico (tomate maduro/pelado, alho dourado leve, azeite extravirgem e manjericão); Ragù à Bolonhesa real (carne bovina/suína bem dourada, soffritto, extrato, caldo e cozimento lento de 2h+ finalizado com toque de leite que equilibra a acidez do tomate); Parmegiana Clássica (bife/frango/berinjela empanado crocante, molho quente por cima apenas na finalização e queijo gratinado em forno/salamandra quente para não amolecer a casquinha); Risoto (arroz arbóreo/carnaroli SEM lavar para manter o amido externo, tostagem rápida, caldo fervente aos poucos e mantecatura fora do fogo).',
            proTip:
              'Na Parmegiana do delivery, nunca afogue o empanado em molho frio meia hora antes de fechar a tampa: mantenha o bife empanado crocante sobre grade e cubra com molho reduzido bem espesso + queijo derretido no último minuto antes de embalar.',
          },
        ],
      },
      {
        id: 'gas-raizes-sagradas',
        number: '07',
        title: 'Raízes Sagradas: Culinária Hebraica, Judaica & Etíope',
        subtitle:
          'Herança bíblica dos 7 frutos da terra, disciplina sanitária da Kashrut, tradições Ashkenazi/Sefardita/Mizrahi e o domínio etíope de especiarias e fermentação.',
        lessons: [
          {
            id: 'gas-mundo-hebraica',
            title: 'Culinária Hebraica Antiga (Bíblica): As 7 Espécies, Azeite, Grãos & Pureza',
            summary:
              'A alimentação raiz do antigo Israel: ingredientes puros da terra, preparo simples que preserva vitalidade e leis sanitárias milenares.',
            naturalMethod:
              '• AS 7 ESPÉCIES DA TERRA DE ISRAEL (Deuteronômio 8:8): Trigo, Cevada, Uva, Figo, Romã, Azeitona (azeite extravirgem prensado a frio) e Mel de Tâmara (Silan). Somam-se lentilhas vermelhas e marrons, grão-de-bico, favas, pepino, alho, cebola, alho-poró, sementes de coentro, cominho, hissopo (za\'atar silvestre), cordeiro, cabrito, aves limpas, peixes com escamas e barbatanas e leite fermentado (coalhada/leben).\n• PREPAROS BÍBLICOS CLÁSSICOS:\n  1) Ensopado de Lentilhas Vermelhas (Adashim): lentilhas cozidas lentamente com cebola dourada no azeite, alho, cominho em grão, coentro e sal — refeição altamente nutritiva, rápida e de digestão leve (o guisado histórico de Gênesis 25).\n  2) Pães Ázimos (Matzá) & Pão de Cevada: farinha integral, água pura, pitada de sal e azeite, assados rapidamente em chapa ou pedra bem quente.\n  3) Carnes na Brasa & Cozidos de Panela de Barro: carnes cuidadosamente drenadas do sangue, salgadas com sal grosso natural (técnica de purificação que também preserva e tempera por osmose), assadas sobre brasas ou cozidas com ervas amargas e aromáticas (alecrim, hortelã, alho, romã).\n  4) Bebidas & Conservas Naturais: azeite puro, vinagre de vinho, uvas passas, figos secos prensados e mel puro como fonte de energia limpa sem açúcar refinado.',
            standardProtocol:
              'Princípio Dietético e Sanitário Hebraico (Levítico 11 & 17): seleção criteriosa das carnes (animais ruminantes de casco fendido; peixes exclusivamente com barbatanas e escamas, evitando animais filtradores de fundo que acumulam metais/toxinas), proibição absoluta do consumo de sangue e respeito à limpeza rigorosa de utensílios e água corrente.',
            proTip:
              'O uso de sal grosso na superfície de carnes antes do preparo (seguido de enxágue/secagem ou selagem) — além do fundamento histórico — retira excesso de líquidos superficiais e garante crosta dourada superior na chapa.',
            biblicalRef: {
              reference: 'Deuteronômio 8:7-9 · Levítico 11:9',
              verse:
                '"Terra de trigo e cevada, e de vides, e figueiras, e romeiras; terra de oliveiras, de azeite e mel; terra em que comerás o pão sem escassez."',
              context:
                'A dieta hebraica original celebrava alimentos integrais, sazonais e puros — a própria base daquilo que a ciência moderna reconhece hoje como uma das dietas mais longevas e protetoras do mundo.',
            },
          },
          {
            id: 'gas-mundo-judaica',
            title: 'Culinária Judaica (Ashkenazi, Sefardita & Mizrahi): Kashrut, Shabat & Memória',
            summary:
              'Três grandes vertentes históricas unidas pela disciplina da Kashrut, pelo cozimento lento de Shabat e pela comida que abraça a família.',
            naturalMethod:
              '• AS 3 GRANDES TRADIÇÕES JUDAICAS:\n  1) ASHKENAZI (Europa Central e do Leste): (a) Sopa de Galinha Tradicional ("Penicilina Judaica") — galinha com osso cozida lentamente por 3 a 4 horas em fogo baixíssimo (sem ferver forte, para caldo cristalino!) com cenoura, salsão, cebola com casca bem lavada (dá cor dourada natural), alho e endro (dill) fresco; (b) Challah — pão trançado levemente adocicado com mel e ovos para o Shabat; (c) Latkes — panquecas crocantes de batata ralada espremida 100% num pano limpo com cebola e ovo; (d) Cholent — cozido monumental de feijão, cevada, batata, cebola e peito bovino que cozinha por 12–16 horas em calor brando para ser servido quente no sábado sem acender fogo novo.\n  2) SEFARDITA (Península Ibérica & Mediterrâneo — raiz ligada diretamente à formação histórica do Brasil e do Nordeste!): Shakshuka (ovos pochê cozidos direto em molho encorpado de tomate, pimentão vermelho, alho, páprica e cominho — maravilhoso para café reforçado ou prato vegetariano!); Hamin (versão mediterrânea do cozido de Shabat com grão-de-bico, batata e ovos cozidos inteiros com casca que ficam cremosos); peixes assados com limão, azeitona, alho e açafrão; Borekas folhadas.\n  3) MIZRAHI (Oriente Médio & Norte da África): Sabich (pão pita com berinjela frita macia, ovo cozido, homus, salada israelense bem miudinha de tomate e pepino, tahine e molho ácido de manga "amba"); Kubbeh em caldo vibrante de beterraba ou limão; especiarias quentes (cominho, cúrcuma, cardamomo, coentro).',
            standardProtocol:
              'Disciplina da Kashrut (Cozinha Kosher) como Escola de Controle Sanitário:\n• Separação Estrita de 3 Categorias: Carne (Basar), Laticínios (Chalav) e Neutros (Parve — vegetais, frutas, grãos, ovos e peixes com escamas). Nunca se cozinha nem se serve carne junto com leite/queijo, utilizando tábuas, panelas e esponjas separadas — excelente disciplina mental para evitar contaminação cruzada e alergênicos em qualquer cozinha profissional!\n• Inspeção Minuciosa de Folhas e Grãos: verificação folha por folha contra insetos e lavagem criteriosa antes do corte.',
            proTip:
              'O segredo do caldo de galinha dourado e curativo sem cubinho industrializado é manter a cebola COM a casca externa bem lavada dentro da panela e jamais deixar o caldo borbulhar violentamente (fogo mínimo libera o colágeno limpo e transparente).',
          },
          {
            id: 'gas-mundo-etiope',
            title: 'Culinária Etíope (Aprofundamento): Berbere, Niter Kibbeh, Injera, Wat & Aliança',
            summary:
              'Uma das cozinhas mais antigas, sofisticadas e saudáveis da humanidade: técnica sem óleo na caramelização, manteiga de especiarias e pão vivo fermentado.',
            naturalMethod:
              '• AS 4 BASES-MESTRAS DA COZINHA ETÍOPE:\n  1) BERBERE (A Alma Aromática): mistura complexa e perfumada de pimentas vermelhas secas tostadas com sementes de feno-grego, coentro, cardamomo preto (korarima), cominho, cravo, gengibre, cúrcuma, alho, cebola roxa e manjericão etíope (besobela). Traz calor aromático profundo em camadas — nunca é ardência vazia.\n  2) MITMITA: blend mais picante e vibrante de pimenta olho-de-pássaro, cardamomo, cravo e sal, usado em pequenas pitadas na finalização.\n  3) NITER KIBBEH (Manteiga Clarificada Aromatizada): manteiga pura derretida em fogo mínimo para evaporar água e separar sólidos do leite, infusionada lentamente por 40 min com alho, gengibre fresco, cúrcuma, cardamomo, canela em pau, feno-grego e orégano/manjericão, depois coada em pano limpo. Fica dourada, ultra-perfumada, sem lactose e dura meses!\n  4) INJERA & GRÃO TEFF: pão-panqueca esponjoso feito de farinha de teff (cereal ancestral etíope naturalmente sem glúten, riquíssimo em ferro, cálcio e fibras) fermentado por 2 a 4 dias com fermento natural vivo (ersho). Serve ao mesmo tempo de prato e talher, absorvendo os caldos dos ensopados.\n• PRATOS ICÔNICOS & TÉCNICA DA CEBOLA SEM ÓLEO:\n  • Doro Wat (O Prato Rei da Etiópia): o grande segredo técnico é cozinhar uma montanha de cebola roxa finamente picada EM PANELA SECA SEM ÓLEO por 30 a 45 minutos (mexendo e pingando 1 colher de água se pegar) até virar uma geleia escura ultraconcentrada; só depois entram o Niter Kibbeh, o alho, o gengibre, o Berbere, o frango marinado no limão e ovos cozidos inteiros furadinhos para absorver o molho!\n  • Misir Wat & Shiro Wat: Misir Wat é o ensopado cremoso de lentilhas vermelhas no Berbere; Shiro Wat é um creme aveludado de farinha de grão-de-bico torrado e temperado — proteína vegetal baratíssima, nutritiva e reconfortante.\n  • Tibs: cubos de carne bovina ou cordeiro selados em fogo muito alto com Niter Kibbeh, cebola fatiada, alho, pimenta verde e ramos frescos de alecrim — rápido, perfumado e perfeito para chapa!\n  • Cerimônia do Café (Buna) & Gursha: na terra onde o café nasceu, o grão verde é lavado, torrado na brasa na frente dos convidados, pilado e servido em 3 rodadas de honra (Abol, Tona e Baraka). Já o Gursha — colocar o primeiro bocado de comida na boca do convidado ou familiar — simboliza aliança, paz e que ninguém come sozinho.',
            proTip:
              'Aplique hoje na nossa cozinha a técnica etíope da "cebola cozida primeiro sem óleo" e o Niter Kibbeh (manteiga clarificada com alho, cúrcuma, gengibre e ervas): transforma carnes de panela, frango ensopado e arroz com um perfume autoral impossível de copiar com tempero pronto.',
            biblicalRef: {
              reference: 'Salmos 68:31 · Atos 8:27-39 · 1 Reis 10:1-10',
              verse:
                '"A Etiópia cedo estenderá para Deus as suas mãos."',
              context:
                'A Etiópia preserva uma das mais antigas memórias contínuas de fé, hospitalidade e culinária de aliança do mundo. Cozinhar com calma, especiarias puras, fermentação natural e espírito de serviço (Gursha) honra quem senta à mesa.',
            },
          },
        ],
      },
      {
        id: 'gas-terra-fogo-mar',
        number: '08',
        title: 'Culturas da Terra, do Fogo & do Mar: Indígena, Nativa, Africana, Grega, Nórdica & Sulista',
        subtitle:
          'Sabedoria culinária centrada na naturalidade (ingredientes vivos, fermentação, conservação sem químicos e desperdício zero) e na espiritualidade de gratidão, medida certa e comunhão à mesa — sempre examinada e vivida sob a luz e aprovação do Salvador.',
        lessons: [
          {
            id: 'gas-mundo-indigena-nativas',
            title: 'Culinária Indígena Brasileira & Nativas das Américas: Mandioca, Moquém, Milho & Terra Viva',
            summary:
              'A matriz original do Brasil: o império da mandioca (raiz do próprio Farofa Suburbana), o assamento no moquém, folhas como panela natural e gratidão integral pela terra.',
            naturalMethod:
              '• O IMPÉRIO DA MANDIOCA & DAS "TRÊS IRMÃS": os povos originários domesticaram a mandioca/aipim (gerando farinha d\'água, farinha de mesa, beiju, tapioca e tucupi) e criaram o consórcio agrícola das "Três Irmãs" (Milho + Feijão + Abóbora — que juntos formam proteína completa, fibras e minerais).\n• TÉCNICAS NATIVAS DE NATURALIDADE PURA:\n  1) MOQUÉM (Brasa & Fumaça Limpa): peixes e carnes assados lentamente sobre grelha de varas verdes acima da brasa baixa — desidrata suavemente a casca, fixa sabor defumado natural e conserva o alimento sem qualquer aditivo químico.\n  2) COZIMENTO EM FOLHA DE BANANEIRA OU TAIOBA: embrulhar peixe, legumes ou massa de milho/mandioca na folha levemente aquecida na chama (para ficar maleável) e assar na chapa/brasa — cozinha no próprio vapor, dispensa óleo e impregna perfume herbal único!\n  3) NIXTAMALIZAÇÃO NATIVA DO MILHO: cozimento tradicional do grão de milho em água com cinza de madeira limpa (ou cal virgem culinária) — libera vitamina B3 (niacina), cálcio biodisponível e transforma o aroma da massa (origem das tortilhas e massas nativas).\n  4) TESOUROS NATURAIS: urucum (corante antioxidante vivo), pimenta-de-cheiro, castanha-do-pará, cupuaçu, cacau puro, açaí verdadeiro (sem xarope artificial), mel de abelhas nativas sem ferrão e ervas do mato.',
            standardProtocol:
              'Espiritualidade da Terra & Desperdício Zero: na sabedoria indígena e nativa, a floresta e a roça não são mercadoria fria — são criação viva. Colhe-se apenas o necessário no tempo certo, aproveita-se a planta inteira (raiz, folha, casca e semente) e agradece-se antes de repartir.',
            proTip:
              'Peixe assado na folha de bananeira (com limão, alho, tomate, coentro e fio de azeite) mantém 100% da suculência na embalagem H-03 e cria um impacto visual e aromático inesquecível quando o cliente abre a marmita!',
            biblicalRef: {
              reference: 'Gênesis 2:15 · Salmos 24:1',
              verse:
                '"E tomou o Senhor Deus o homem, e o pôs no jardim do Éden para o lavrar e o guardar." / "Do Senhor é a terra e a sua plenitude."',
              context:
                'A vocação humana original é cultivar e guardar a terra com respeito, nunca destruí-la. A cozinha nativa lembra que alimento verdadeiro nasce de solo vivo, fogo paciente e mãos gratas.',
            },
          },
          {
            id: 'gas-mundo-africana',
            title: 'Culinária Africana (Oeste, Centro & Leste): Dendê, Quiabo, Amendoim, Jollof & Ubuntu',
            summary:
              'A raiz materna da cozinha brasileira: caldos encorpados de quiabo e amendoim, raízes piladas, arroz Jollof e a espiritualidade comunitária de Ubuntu.',
            naturalMethod:
              '• INGREDIENTES & TÉCNICAS ANCESTRAIS AFRICANAS:\n  1) ARROZ JOLLOF (África Ocidental — Nigéria, Gana, Senegal): o arroz é cozido dentro de um molho hiper-concentrado de tomate maduro assado, pimentão vermelho, cebola, gengibre, alho, tomilho e louro até absorver todo o caldo vermelho aromático — sabor profundo, baixo custo e excelente conservação!\n  2) MAFE / ENSOPADO DE AMENDOIM (Senegal, Mali, Gâmbia): carne bovina ou frango cozidos em molho aveludado de pasta pura de amendoim torrado (sem açúcar!), tomate, cebola, alho e batata-doce — energia limpa, cremosidade natural sem creme de leite e alta saciedade.\n  3) QUIABO & FOLHAS ESCURAS (Egusi, Kizaca, Calulu): o quiabo atua como espessante natural rico em mucilagem que protege a mucosa gástrica; folhas escuras (folha de mandioca bem cozida, espinafre, amaranto, couve) entram com ferro e clorofila viva.\n  4) RAÍZES PILADAS (Fufu, Funje, Ugali) & AZEITE DE DENDÊ PURO: inhame, mandioca ou banana-da-terra cozidos e batidos em massa lisa para acompanhar ensopados; azeite de palma/dendê virgem prensado a frio (alaranjado vivo, fonte natural de betacaroteno e vitamina E) usado sempre com moderação e no final do cozimento.',
            standardProtocol:
              'Espiritualidade de Comunhão & Honra ao Próximo (Princípio de Ubuntu à Luz do Evangelho): na mesa africana tradicional, a comida une a comunidade — honram-se os mais velhos, serve-se com generosidade sincera e entende-se que cozinhar para o próximo com amor é servir com a aprovação do Salvador ("Amarás o teu próximo como a ti mesmo").',
            proTip:
              'Experimente criar um Prato do Dia "Frango ao Molho de Amendoim & Batata-Doce" ou "Arroz Jollof com Sobrecoxa Assada": usa 100% ingredientes acessíveis do nosso mercado, entrega sabor autêntico afro-brasileiro e tem ótima margem!',
          },
          {
            id: 'gas-mundo-grega',
            title: 'Culinária Grega (Mediterrâneo Raiz): Azeite, Limão, Orégano, Iogurte & Filoxenia',
            summary:
              'A escola da simplicidade luminosa e da longevidade: poucos ingredientes frescos, azeite extravirgem puro, ervas silvestres e hospitalidade sagrada.',
            naturalMethod:
              '• A TRÍADE IMBATÍVEL DA GRÉCIA: Azeite Extravirgem puro + Limão fresco + Orégano selvagem seco. Com essa base natural você tempera peixes, frangos, legumes assados e grãos sem nenhum molho industrial.\n• PREPAROS ESSENCIAIS:\n  1) LADOLEMONO (Emulsão Grega Universal): bata 3 partes de azeite extravirgem + 1 parte de suco de limão fresco + orégano esfregado nas mãos + 1 dente de alho ralado bem fino + sal marinho. Regue sobre peixe grelhado, frango assado ou batata rústica ainda quente.\n  2) TZATZIKI AUTÊNTICO: rale pepino com casca (sem sementes), salgue levemente e ESPREMA num pano limpo até sair toda a água; misture com iogurte natural integral drenado, alho suave, endro/hortelã fresca, limão e azeite. Molho frio probiótico que refresca carnes grelhadas!\n  3) SALADA HORIATIKI & HORTA: a salada grega real não usa alface (que murcha rápido no delivery!) — leva apenas tomate maduro em gomos grandes, pepino em meia-lua, cebola roxa fina, pimentão verde, azeitona preta, queijo fresco/feta, orégano e azeite. Já a "Horta" são verduras silvestres/escarola/almeirão rapidamente cozidas e regadas com azeite e limão.\n  4) SOUVLAKI & MOUSSAKA: espetinhos marinados no ladolemono grelhados em calor alto; camadas de berinjela assada (não encharcada de óleo!) com carne moída perfumada com pitada de canela e tomate.',
            standardProtocol:
              'Espiritualidade da Filoxenia (Hospitalidade Cristã — Hebreus 13:2): acolher quem chega com pão honesto, água fresca e mesa limpa é ato de reverência que agrada ao Salvador. A longevidade mediterrânea nasce dessa soma: comida natural não processada, azeite vivo, descanso diário e comunhão.',
            proTip:
              'A salada grega (tomate firme, pepino, cebola roxa, azeitona e orégano + ladolemono separado) resiste 3x melhor ao transporte de moto do que saladas frágeis de folhas murchas!',
          },
          {
            id: 'gas-mundo-nordica',
            title: 'Culinária Nórdica (Escandinávia): Sazonalidade, Fermentação Viva, Cura Natural & Lagom',
            summary:
              'Pureza extrema, conservação ancestral sem aditivos químicos, respeito rigoroso às estações e a espiritualidade do equilíbrio ("a medida certa").',
            naturalMethod:
              '• TÉCNICAS NÓRDICAS DE PUREZA & CONSERVAÇÃO NATURAL:\n  1) CURA A SECO DE PEIXES (Gravlax / Salga Aromática): cobrir filé de peixe fresquíssimo (de procedência garantida/congelamento sanitário prévio) com mistura de sal marinho grosso, açúcar mascavo/mel, pimenta-do-reino quebrada e endro fresco sob peso na geladeira por 24–36h — retira umidade, firma a textura e perfuma naturalmente sem fumaça artificial.\n  2) PICLES RÁPIDOS & LACTOFERMENTAÇÃO (Acidez Viva): pepino fatiado bem fino, cebola roxa, cenoura ou repolho fermentados em salmoura natural (2% de sal sem iodo) ou marinados na proporção nórdica 1-2-3 (1 parte vinagre de maçã : 2 partes mel/açúcar : 3 partes água + sementes de mostarda/endro). Cortam gordura de carnes e preservam vegetais por semanas sem desperdício!\n  3) RAÍZES CARAMELIZADAS & GRÃOS INTEGRAIS: beterraba, cenoura, nabo, cebola e batata assadas inteiras ou em cubos grandes em fogo alto com ervas frescas e toque de mel/manteiga — extraem doçura natural da própria terra; pães densos de centeio/aveia de fermentação longa (digestão leve e energia estável).\n  4) APROVEITAMENTO INTEGRAL: caldos claros feitos com espinhas de peixe, talos e cascas bem lavadas — nada de valor vai para o lixo.',
            standardProtocol:
              'Sobriedade & Medida Certa ("Lagom" à Luz da Temperança Cristã): o clima rigoroso do norte forjou uma ética prática de gratidão, silêncio interior, domínio próprio e zelo por cada recurso da Criação. Cozinhar dentro da estação (usando o legume abundante e mais fresco do mês) barateia o CMV, eleva o sabor e honra a mordomia aprovada pelo Salvador.',
            proTip:
              'Mantenha sempre um pote de "Picles Nórdico Rápido de Cebola Roxa e Pepino" (fórmula 1-2-3 com vinagre de maçã, mel/açúcar e grãos de pimenta) pronto na geladeira: 1 colher ao lado de carne bovina, porco ou peixe eleva instantaneamente a percepção de prato autoral!',
            biblicalRef: {
              reference: 'Provérbios 30:8-9 · Eclesiastes 3:1',
              verse:
                '"Não me dês nem a pobreza nem a riqueza; mantém-me do pão da minha porção de costume." / "Tudo tem o seu tempo determinado."',
              context:
                'Viver na medida justa — honrando a estação, evitando o desperdício e agradecendo pelo pão de cada dia — traz clareza mental, saúde física e prosperidade duradoura.',
            },
          },
          {
            id: 'gas-mundo-sulista',
            title: 'Culinária Sulista (Soul Food & Raiz Rural): Fogo Lento, Milho, Folhas & Alimento da Alma',
            summary:
              'O encontro histórico entre sabedoria africana, milho nativo e cozinha rural: cortes simples transformados em banquetes de domingo pela paciência do fogo e pela fé.',
            naturalMethod:
              '• PILARES DA COZINHA SULISTA & SOUL FOOD:\n  1) LOW & SLOW (Fogo Baixo, Tempo Longo & Dry Rub Natural): cortes econômicos cheios de colágeno (costela, peito bovino, copa-lombo, sobrecoxa) massageados com mistura seca de especiarias (páprica defumada, alho em pó, cebola, pimenta-do-reino, cominho, orégano, mascavo e sal marinho) e assados lentamente cobertos até desmanchar — zero tempero pronto, 100% sabor profundo!\n  2) FOLHAS REFOGADAS COM ÁCIDO (Collard Greens / Couve & Mostarda): cozinhar folhas rústicas bem lavadas lentamente em caldo aromático com cebola, alho e toque defumado natural, finalizando com vinagre de maçã — a acidez desperta o sabor e aumenta a absorção do ferro.\n  3) PÃO/BOLO DE MILHO NA FRIGIDEIRA DE FERRO (Cornbread): fubá grosso natural (sem ultraprocessados), ovo caipira, leite coalhado/iogurte natural e manteiga derretida na assadeira já pré-aquecida (cria crosta dourada irresistível!).\n  4) HOLY TRINITY, GUMBO & BUTTERMILK: na tradição da Louisiana/Sul, a "Trindade" de cebola + salsão + pimentão verde com quiabo e roux tostado cria ensopados encorpados incríveis (Gumbo/Jambalaya). Para frango empanado suculento, marinar em leitelho natural (leite + gotas de limão + alho + páprica) por 2h amacia a carne por dentro e segura a casquinha crocante por fora!',
            standardProtocol:
              'Espiritualidade da "Comida da Alma" (Soul Food): nasceu da fé inabalável e da criatividade de comunidades que, mesmo com recursos simples, transformavam o almoço de domingo em celebração de dignidade, gratidão, música e mesa farta para toda a vizinhança — a mesma essência afetiva da Gastronomia Periférica do Farofa Suburbana!',
            proTip:
              'O Dry Rub caseiro (páprica defumada + alho + pimenta-do-reino + cominho + orégano + toque de mascavo + sal) guardado em pote escuro padroniza o tempero de carnes assadas e grelhadas na cozinha com velocidade de 5 segundos por peça!',
            biblicalRef: {
              reference: 'Atos 2:46 · Salmos 133:1',
              verse:
                '"E, partindo o pão em casa, comiam juntos com alegria e singeleza de coração."',
              context:
                'Quando comida simples é feita com técnica, coração limpo e intenção de servir bem, ela alimenta não apenas o estômago — restaura o ânimo e une pessoas.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'impressora',
    tabLabel: 'Guia Impressora 80mm',
    badge: 'Equipamento & Blindagem',
    title: 'Guia da Impressora Térmica 80mm: Modelos, Blindagem & Instalação',
    subtitle:
      'Escolha de melhor custo-benefício, proteção física contra gordura e calor da cozinha, instalação no celular ou notebook e diagnóstico relâmpago no pico.',
    chapters: [
      {
        id: 'imp-modelos',
        number: '01',
        title: 'Modelos de Baixo Custo & Melhor Custo-Benefício',
        subtitle:
          'Impressora térmica não usa tinta nem cartucho — só bobina de papel térmico. Veja qual faixa atende a operação sem gastar à toa.',
        lessons: [
          {
            id: 'imp-comparativo-modelos',
            title: '3 Faixas de Compra: Entrada (58mm), Ideal (80mm) e Alto Volume',
            summary:
              'Entenda a diferença real entre 58mm e 80mm antes de comprar para não travar a expedição no pico de 11h–14h.',
            naturalMethod:
              '1) Faixa Econômica — Mini 58mm Bluetooth (R$ 90 a R$ 180 · Ex.: GOOJPRT PT-210, Knup KP-1025, Mini Térmica 58mm): funciona no celular via Bluetooth e quebra o galho no início com poucos pedidos. Porém o papel é estreito (quebra muito as linhas de endereço/observações), não tem corte automático e a bateria precisa ficar na tomada. 2) Melhor Custo-Benefício — Térmica 80mm com Guilhotina (R$ 280 a R$ 580 · Ex.: Knup KP-IM609 / KP-IM607, Tomate MDK-005 / MDK-007, Elgin i7 / i8): o padrão ouro para marmitaria. Largura exata das comandas do app, corte automático (guilhotina), impressão rápida e bobina barata (80mm x 40m). 3) Linha Pesada / Alto Volume (R$ 650 a R$ 950 · Ex.: Elgin i9, Bematech MP-4200 HS, Epson TM-T20X): indicada quando passar de 120+ pedidos por turno todo dia, com durabilidade industrial e garantia estendida.',
            standardProtocol:
              'Checklist obrigatório antes de fechar a compra: (a) Largura do papel 80mm (compatível nativamente com o modo 80mm do app); (b) Guilhotina automática (economiza tempo e evita rasgar comanda errada com mão úmida); (c) Conexão USB + Bluetooth (se for usar no celular) ou USB + Rede/LAN (se for usar em notebook/PC fixo); (d) Fonte bivolt 110/220V.',
            proTip:
              'Compre caixas fechadas de bobina térmica 80mm x 40m (ou 80mm x 80m se couber na tampa) — o custo cai para cerca de R$ 0,02 por comanda, sem nunca comprar cartucho ou toner.',
            biblicalRef: {
              reference: 'Provérbios 21:5',
              verse:
                '"Os pensamentos do diligente tendem só para a abundância, porém os de todo apressado tão-somente para a pobreza."',
              context:
                'A pressa faz comprar equipamento errado duas vezes. Avaliar custo-benefício, blindar a máquina e planejar a bobina com calma economiza dinheiro e evita travar o expediente no pico.',
            },
          },
        ],
      },
      {
        id: 'imp-blindagem',
        number: '02',
        title: 'Blindagem Física & Conservação na Cozinha',
        subtitle:
          'A cozinha gera vapor, gordura suspensa e respingos. Blindar a máquina dobra a vida útil da cabeça térmica e evita paradas no meio do almoço.',
        lessons: [
          {
            id: 'imp-protecao-fisica',
            title: 'Onde Instalar e Como Blindar Contra Gordura, Calor e Respingos',
            summary:
              'Regra de ouro: a impressora fica na zona seca de expedição/balcão, nunca ao lado da boca do fogão ou da pia.',
            standardProtocol:
              '1) Distância de segurança: mantenha no mínimo 1,5 metro longe de fogão, fritadeira, chapa e pia. O vapor quente escurece o papel térmico e oxida os contatos internos. 2) Suporte elevado: fixe em prateleira alta firme ou suporte de parede com leve inclinação frontal — evita acidentes com líquidos derramados na bancada. 3) Proteção física contra gordura: use uma cobertura acrílica/plástica aberta só na saída do papel (ou mantenha sob aba protetora) e cubra com capa respirável no fechamento. 4) Blindagem elétrica: ligue sempre em filtro de linha com fusível/disjuntor (nunca em benjamim frouxo junto com geladeira ou freezer).',
            naturalMethod:
              'Limpeza preventiva quinzenal da cabeça térmica: desligue da tomada, abra a tampa e passe suavemente um cotonete umedecido em álcool isopropílico 99,8% sobre a régua térmica e o rolete de borracha. Aguarde 2 minutos secar completamente antes de ligar. Nunca use água, detergente, álcool comum hidratado ou objetos metálicos (faca/espátula) para desatolar papel.',
            safetyNote:
              'Armazene as bobinas reservas dentro de saco fechado, em armário seco, fresco e escuro. Papel térmico exposto ao calor do sol ou acima do fogão fica cinza/preto e perde a leitura.',
          },
        ],
      },
      {
        id: 'imp-meios',
        number: '03',
        title: 'Meios de Instalação: Celular, Notebook/PC ou Sem Aparelho?',
        subtitle:
          'Compare prós, contras e custos reais de cada formato para escolher o que melhor encaixa na sua rotina hoje.',
        lessons: [
          {
            id: 'imp-pros-contras',
            title: 'Comparativo Prático: Celular Android vs. iPhone vs. Notebook/PC',
            summary:
              'Você pode começar 100% pelo celular Android e evoluir para um notebook dedicado depois, usando a mesma impressora 80mm USB+Bluetooth.',
            naturalMethod:
              '• CELULAR ANDROID (Mais acessível hoje — Bluetooth): Prós: custo zero de computador, você já tem o aparelho na mão, instalação simples com app gratuito/barato (RawBT ou serviço do fabricante) e mobilidade no balcão. Contras: Bluetooth exige distância curta (até 5m sem paredes grossas), o celular precisa ficar com carga/tela ativa na hora de imprimir e se receber ligação pode atrapalhar quem atende no WhatsApp.\n• NOTEBOOK OU PC (Mais estável no pico — Cabo USB): Prós: conexão cabeada quase infalível (zero queda de Bluetooth), tela grande para ver Fila + Cozinha + Entregas ao mesmo tempo, impressão em lote mais rápida com 1 clique. Contras: exige o investimento no computador e espaço seco no balcão.\n• IPHONE / iOS (Atenção redobrada!): O iPhone NÃO imprime via Bluetooth comum do navegador. Para usar iPhone direto, a impressora precisa ser Wi-Fi / Cabo de Rede com suporte AirPrint ou app próprio — o que encarece bastante. Se sua equipe usa Android, prefira Android + Bluetooth ou Notebook + USB.',
            standardProtocol:
              'DÁ PARA INSTALAR SEM COMPUTADOR E SEM CELULAR? Resposta direta e transparente: uma impressora térmica comum NÃO tem tela nem internet própria — ela depende de algum aparelho (celular, tablet ou PC) rodando o painel do app para mandar o comando de imprimir. As únicas duas alternativas para não usar seu celular pessoal são: (1) Deixar um celular Android antigo/simples (mesmo usado, ~R$ 250–350) fixo no balcão no carregador, conectado no Wi-Fi e pareado no Bluetooth da impressora só para imprimir comandas; ou (2) Usar maquininha Smart POS com Android + bobina 58mm integrada (porém costuma ter mensalidade/taxa de operadora e papel estreito de 58mm). Na prática, a opção mais econômica e livre de mensalidade é: Impressora 80mm USB+Bluetooth + Celular Android dedicado (ou seu celular Android no começo).',
            proTip:
              'Dica de estratégia: compre uma impressora 80mm que tenha USB + Bluetooth juntos (ex.: versões dual da Knup, Tomate ou Elgin). Assim você começa hoje no celular Android sem gastar com PC e, quando tiver um notebook no balcão, aproveita a mesma máquina no cabo USB!',
          },
        ],
      },
      {
        id: 'imp-passo-a-passo',
        number: '04',
        title: 'Passo a Passo de Instalação & Diagnóstico Relâmpago',
        subtitle:
          'Configure em menos de 10 minutos e resolva qualquer imprevisto no horário do almoço sem entrar em pânico.',
        lessons: [
          {
            id: 'imp-setup-android',
            title: 'Instalação Passo a Passo no Celular Android (Via Bluetooth)',
            summary:
              'Roteiro simples do zero até sair a primeira comanda 80mm testada.',
            steps: [
              'Coloque a bobina térmica 80mm com o lado brilhoso/sensível voltado para a cabeça térmica (faça o teste da unha: passe a unha firme no papel — o lado que riscar escuro é o lado da impressão).',
              'Ligue a impressora na tomada (filtro de linha). No celular Android, abra Configurações > Bluetooth > Parear novo dispositivo e escolha o nome da impressora (PIN padrão costuma ser 0000 ou 1234).',
              'Instale na Play Store o aplicativo "RawBT Print Service" (ou o app oficial da marca Elgin/Bematech). Abra o app, escolha conexão Bluetooth, selecione a impressora pareada e defina largura 80mm.',
              'Ative o RawBT como "Serviço de Impressão" nas configurações do Android (Configurações > Dispositivos Conectados > Impressão > ativar RawBT).',
              'Abra o Painel de Gestão > aba Pedidos > toque em "Imprimir Teste 80mm" > clique em Imprimir > selecione a impressora 80mm (RawBT) e confirme se a régua de teste saiu nítida e sem cortes laterais.',
            ],
            proTip:
              'Se o navegador Chrome perguntar o tamanho do papel, selecione "80mm" ou "Personalizado", Margens: "Nenhuma" e desmarque "Cabeçalhos e rodapés" (evita imprimir o link do site em cima da comanda).',
          },
          {
            id: 'imp-setup-pc',
            title: 'Instalação Passo a Passo no Notebook / PC (Via Cabo USB)',
            summary:
              'Conexão direta e estável para imprimir comandas individuais ou o lote inteiro do dia com 1 clique.',
            steps: [
              'Conecte o cabo USB da impressora no notebook e ligue a máquina na energia com a bobina 80mm carregada corretamente.',
              'Instale o driver oficial do fabricante (vem no link do manual ou site da Elgin/Knup/Tomate — escolha driver "POS-80" para Windows).',
              'No Windows, abra Impressoras e Scanners > clique na impressora 80mm > Definir como Padrão > clique em "Imprimir página de teste" para confirmar comunicação.',
              'No Google Chrome, abra o Painel de Gestão > aba Pedidos > clique em "Imprimir Teste 80mm" > clique em Imprimir.',
              'Na janela do Chrome: Destino = sua impressora POS-80; Mais definições > Margens = Nenhuma; Escala = Padrão; desmarque "Cabeçalhos e rodapés". O Chrome salva esse ajuste automaticamente para os próximos pedidos!',
            ],
          },
          {
            id: 'imp-sos-pico',
            title: 'Solução Relâmpago no Pico (4 Problemas Mais Comuns)',
            summary:
              'Respostas diretas para não parar a cozinha entre 11h e 14h.',
            standardProtocol:
              '1) PAPEL SAI TOTALMENTE EM BRANCO: 99% das vezes a bobina foi colocada ao contrário. Abra a tampa, vire o rolo de papel (o papel desenrola por baixo/frente conforme desenho interno da tampa) e teste novamente.\n2) COMANDA CORTA O LADO DIREITO DO TEXTO: O perfil de impressão está em 58mm ou com margem padrão do navegador. Ajuste Margens para "Nenhuma" e papel para 80mm.\n3) BLUETOOTH NÃO RESPONDE NO CELULAR: Desligue e religue a impressora por 5 segundos, feche e abra o RawBT e confira se outro celular não roubou a conexão Bluetooth.\n4) IMPRESSÃO CLARINHA / FALHADA: A bobina pode estar velha/úmida ou a cabeça térmica engordurada. Teste uma bobina nova e faça a limpeza rápida com álcool isopropílico.',
          },
        ],
      },
    ],
  },
  {
    id: 'financeiro',
    tabLabel: '4. Finanças & Sabedoria',
    badge: 'Gestão + Princípios Bíblicos',
    title: 'Sabedoria Financeira do Administrador: Economia, Multiplicação & Harmonização',
    subtitle:
      'Fundamentos práticos de caixa, economia real, multiplicação de recursos, rendimento, potencialização de margem, mentalidade de longo prazo, inovação pé no chão e harmonização — ancorados em princípios bíblicos com versículo e contexto.',
    chapters: [
      {
        id: 'fin-economia',
        number: '01',
        title: 'Economia Inteligente, Cálculo de Custos & Estancamento de Vazamentos',
        subtitle:
          'Antes de faturar mais, blinde o caixa para que o fruto do seu suor não escorra pelo ralo.',
        lessons: [
          {
            id: 'fin-separacao-calculo',
            title: 'Caixa da Loja ≠ Bolso Pessoal & A Regra do Cálculo Antes do Gasto',
            summary:
              'O erro nº 1 que quebra marmitarias que vendem bem é misturar dinheiro do caixa com contas pessoais e confundir faturamento com lucro.',
            naturalMethod:
              'Separe rigidamente duas contas (ou dois envelopes/contas digitais gratuitas): 1) Conta Operacional da Loja (recebe 100% de PIX/Cartão/Dinheiro, paga fornecedores, gás, embalagens, motoboys e reserva de reposição); 2) Seu Pró-Labore Fixo (um valor combinado semanal ou mensal que você transfere para si mesmo como salário de gestor). O que sobra depois de pagar tudo e separar a reserva é Lucro Líquido — só ele pode ser reinvestido ou distribuído.',
            standardProtocol:
              'Regra prática de divisão do faturamento bruto em alimentação (referência saudável para ajustar mês a mês): • 32% a 38% CMV (carnes, hortifrúti, arroz, feijão, embalagens e temperos); • 15% a 22% Custos Fixos & Operacionais (gás, luz, água, aluguel, bobinas, manutenção); • 15% a 20% Equipe & Entregas; • 10% Reserva de Segurança & Reinvestimento (equipamentos/caixa fechada); • 15% a 20% Margem Líquida do Negócio.',
            proTip:
              'Nunca compre equipamento caro ou amplie despesa fixa contando com o "melhor sábado do mês". Calcule a viabilidade sempre pela média dos dias fracos (segunda e terça-feira).',
            biblicalRef: {
              reference: 'Lucas 14:28-30',
              verse:
                '"Pois qual de vós, querendo edificar uma torre, não se assenta primeiro a fazer as contas dos gastos, para ver se tem com que a acabar?"',
              context:
                'Jesus usa o exemplo cotidiano de um construtor que calcula orçamento antes de assentar a primeira pedra para não parar a obra no meio e passar vergonha. Na gestão da loja, "sentar e fazer contas" é fechar o caixa todo dia, conhecer seu custo real por marmita e só assumir compromissos que o fluxo sustenta.',
            },
          },
          {
            id: 'fin-pequenas-raposas',
            title: 'Estancando Vazamentos Invisíveis (CMV, Compras Fracionadas & Desperdício)',
            summary:
              'Raramente uma grande tragédia quebra uma cozinha — quase sempre são 10 pequenos vazamentos diários que somam milhares de reais no ano.',
            steps: [
              'Compra inteligente: sair do varejo picado de última hora e comprar itens de giro alto (óleo, arroz, feijão, embalagem H-03, bobina 80mm, bebidas) em fardo/caixa fechada no atacado reduz o custo entre 12% e 22% imediatamente.',
              'Padronização na balança: 25 g a mais de proteína sem controle em 100 marmitas/dia = 2,5 kg/dia = ~65 kg/mês de carne sumindo silenciosamente do lucro.',
              'Controle de taxa de entrega e troco: conferir cada taxa por bairro no app e manter o fundo de troco separado impede prejuízos ocultos na rua.',
              'Auditoria semanal de sobras: anote toda sexta-feira o que sobrou na cuba ou estragou na geladeira — em 3 semanas você calibra a produção exata de cada dia da semana.',
            ],
            proTip:
              'Economizar R$ 35 por dia em gás, compras no atacado e desperdício zero equivale a R$ 910/mês de LUCRO LÍQUIDO puro — o mesmo lucro de vender cerca de 180 marmitas extras sem trabalhar um minuto a mais!',
            biblicalRef: {
              reference: 'Cantares 2:15',
              verse:
                '"Apanhai-nos as raposas, as raposinhas, que fazem mal às vinhas, porque as nossas vinhas estão em flor."',
              context:
                'Nas vinhas de Israel, raposas grandes eram fáceis de ver e espantar, mas os filhotes entravam por frestas pequenas e roíam os brotos novos antes da colheita. No financeiro, as "raposinhas" são taxas despercebidas, sobras na panela, compras emergenciais caras e retiradas pequenas sem anotação.',
            },
          },
        ],
      },
      {
        id: 'fin-multiplicacao',
        number: '02',
        title: 'Multiplicação, Rendimento & Potencialização da Operação',
        subtitle:
          'Como fazer cada real trabalhar para você: reinvestimento estratégico, aumento de ticket médio e reservas que rendem.',
        lessons: [
          {
            id: 'fin-multiplicacao-talentos',
            title: 'O Princípio da Multiplicação e do Reinvestimento Composto',
            summary:
              'Dinheiro guardado sem estratégia perde poder de compra para a inflação; dinheiro reinvestido em gargalos produtivos multiplica retorno todo mês.',
            naturalMethod:
              'Hierarquia Inteligente de Reinvestimento (da maior alavanca para a menor): 1º) Eliminar gargalos que travam venda ou geram erro (ex.: impressora térmica 80mm, balança precisa, estoque estratégico em caixa fechada com desconto à vista); 2º) Aumentar velocidade e conservação (ex.: freezer auxiliar para aproveitar preço baixo de proteína, panela de alto rendimento, embalagens que mantêm temperatura); 3º) Divulgação local de baixo custo com retorno mensurável (filipeta com QR Code do app próprio grampeada na sacola).',
            standardProtocol:
              'Antes de qualquer investimento, aplique o Teste de Retorno (Payback): "Em quantas semanas ou meses esse gasto se paga sozinho por economia de custo ou aumento de venda?" Priorize sempre o que se paga em menos de 90 dias.',
            proTip:
              'Desconto à vista em atacado de 5% a 8% numa compra que gira a cada 15 dias equivale a um rendimento altíssimo sobre o seu capital de giro — muito acima de qualquer aplicação bancária comum!',
            biblicalRef: {
              reference: 'Mateus 25:14-29 (Parábola dos Talentos)',
              verse:
                '"Bem está, servo bom e fiel. Sobre o pouco foste fiel, sobre muito te colocarei... Porque a qualquer que tiver será dado, e terá em abundância."',
              context:
                'No contexto judaico, um "talento" era uma grande medida de valor confiada a administradores. Os servos que negociaram com diligência dobraram o capital; o que enterrou por medo perdeu até a oportunidade. Prosperidade exige coragem calculada, administração ativa e disciplina de multiplicar o que já está em suas mãos.',
            },
          },
          {
            id: 'fin-potencializacao-vasilhas',
            title: 'Potencialização de Margem: Ticket Médio, Bebidas, Porções & Canal Próprio',
            summary:
              'Vender mais para o mesmo cliente (que já está pagando a entrega) é a forma mais rápida e barata de dobrar o lucro líquido.',
            naturalMethod:
              '1) Poder da Bebida + Porção no Mesmo Pedido: o custo de motoboy, embalagem principal e atendimento já está pago pelo prato. Quando o cliente adiciona 1 bebida ou 1 porção extra, a margem líquida desse adicional é altíssima e eleva o lucro do pedido sem aumentar trabalho pesado na chapa. 2) Migração para o App Próprio: cada cliente que compra por intermediários perde 12% a 27% em comissão. Colocar a Filipeta + QR Code oficial na sacola e oferecer benefícios exclusivos no app (Favoritos, Aniversariante, Sugestão do Mês na compra de 1 prato) transfere essa comissão direto para o seu caixa!',
            steps: [
              'Ofereça sempre a bebida gelada no momento certo (como o app já sugere no carrinho e na finalização).',
              'Use regras inteligentes em toda promoção: tanto no presente de Aniversariante quanto na Sugestão Vencedora do Mês, o brinde (1 Porção + 1 Bebida) é liberado na compra de 1 prato (refeição) — fideliza o cliente e mantém o pedido lucrativo.',
              'Crie combos simples para dias mais calmos (segunda/terça) ou marmita dupla para casais e escritórios próximos.',
            ],
            biblicalRef: {
              reference: '2 Reis 4:1-7 (O Azeite da Viúva e as Vasilhas)',
              verse:
                '"Que tens em casa?... Vai, pede para ti vasos emprestados... não poucos... E sucedeu que, cheios que foram os vasos, o azeite parou."',
              context:
                'Eliseu não pediu algo que a viúva não tinha: começou pelo pouco azeite que já estava em casa, mas a multiplicação só cresceu até o limite das vasilhas preparadas. Na empresa, "preparar vasilhas" significa estruturar seu cardápio digital, ficha técnica, QR Code, estoque e atendimento antes do crescimento — o rendimento sempre acompanha o tamanho da sua estrutura.',
            },
          },
          {
            id: 'fin-rendimento-diversificacao',
            title: 'Reserva de Segurança, Rendimento Diário & Diversificação (7 e 8 Porções)',
            summary:
              'Quem tem reserva negocia melhor, dorme em paz em semanas chuvosas e nunca cai em juros abusivos de cheque especial ou cartão.',
            standardProtocol:
              'Construa sua Escada de Proteção em 3 degraus: • Degrau 1 (Caixa de Giro Imediato): dinheiro suficiente para cobrir 15 dias de compras à vista no atacado sem depender de prazo caro. • Degrau 2 (Reserva de Emergência da Loja): meta de 3 a 6 meses de custos fixos aplicada em liquidez diária segura (Tesouro Selic ou CDB 100% CDI de banco sólido com liquidez imediata — rende todos os dias úteis e pode sacar no mesmo dia em emergência). • Degrau 3 (Diversificação de Entradas): além do almoço diário, cultivar encomendas de empresas/obras da região, marmitas semanais programadas e porções.',
            safetyNote:
              'Jamais coloque reserva de giro da loja em apostas, pirâmides, promessas de lucro rápido ou investimentos travados sem liquidez. Juros compostos a favor enriquecem devagar e com segurança; juros contra (rotativo/empréstimo caro) destroem a margem da cozinha.',
            biblicalRef: {
              reference: 'Eclesiastes 11:1-6',
              verse:
                '"Lança o teu pão sobre as águas, porque depois de muitos dias o acharás. Reparte com sete, e ainda até com oito, porque não sabes que mal haverá sobre a terra."',
              context:
                'Salomão fala usando a metáfora do comércio marítimo antigo: nenhum mercador sábio colocava toda sua carga em um único navio. Diversificar canais de venda, manter reserva líquida e semear com constância ("pela manhã e à tarde") protege o negócio contra imprevistos climáticos ou econômicos.',
            },
          },
        ],
      },
      {
        id: 'fin-mentalidade',
        number: '03',
        title: 'Mentalidade do Administrador, Fidelidade no Pouco & Reputação',
        subtitle:
          'O caixa externo sempre reflete a clareza, a disciplina e os valores de quem lidera por dentro.',
        lessons: [
          {
            id: 'fin-mentalidade-xadrez',
            title: 'Mentalidade de Xadrez: Fidelidade no Pouco, Constância & Longo Prazo',
            summary:
              'Enxergar 3 jogadas à frente muda completamente a forma como você compra, precifica e reage a um dia fraco.',
            naturalMethod:
              'Troque a ansiedade do dia isolado pela visão de ciclo (semana e mês): 1) Feche o caixa todos os dias (5 minutos no modal "Fechar Caixa do Dia" já resolve); 2) Anote saídas pequenas na hora (não confie na memória depois do almoço); 3) Não baixe preço por desespero em dia parado — em vez disso, reforce a qualidade, poste uma foto real clara no Status às 10h30 e ative clientes antigos pelo WhatsApp; 4) Valorize o crescimento sólido: 10% melhor todo mês dobra o negócio em menos de um ano.',
            proTip:
              'Mentalidade de dono maduro: nunca gaste o dinheiro antes de ele cair de verdade na conta. Só conte como caixa confirmado o PIX validado, o dinheiro na gaveta e o cartão aprovado.',
            biblicalRef: {
              reference: 'Lucas 16:10 · Provérbios 13:11',
              verse:
                '"Quem é fiel no mínimo, também é fiel no muito." / "A fazenda que procede da vaidade diminuirá, mas quem a ajunta pelo trabalho terá aumento."',
              context:
                'No ensino de Jesus sobre mordomia, a capacidade de gerir grandes recursos é provada na disciplina com os pequenos valores do cotidiano. Quem cuida bem de 20 pedidos por dia com rigor de caixa e ficha técnica está pronto para multiplicar com solidez quando chegar a 200.',
            },
          },
          {
            id: 'fin-balanca-justa',
            title: 'Peso Justo, Palavra Cumprida & Reputação como Ativo Financeiro',
            summary:
              'No comércio de bairro, confiança vale mais do que qualquer anúncio pago — um cliente fiel compra 15 a 20 vezes por mês e traz a família inteira.',
            standardProtocol:
              '3 compromissos inegociáveis de reputação: 1) Foto real = entrega real (embalagem H-03 honesta, peso padrão mantido mesmo quando o insumo oscila); 2) Erro assumido rápido vira fidelidade (se algo atrasar ou falhar, avise antes, resolva sem discussão e surpreenda na solução); 3) Cumprimento rigoroso de combinados com motoboys, equipe e fornecedores (quem paga em dia consegue prioridade e preço melhor na compra).',
            biblicalRef: {
              reference: 'Provérbios 11:1 · Provérbios 22:1',
              verse:
                '"Balança enganosa é abominação para o Senhor, mas o peso justo é o seu prazer." / "Mais digno de ser escolhido é o bom nome do que as muitas riquezas."',
              context:
                'Nos mercados antigos de Israel, alguns comerciantes adulteravam os pesos de pedra para lucrar alguns gramas a mais por venda — e perdiam a credibilidade para sempre. Um "bom nome" na vizinhança gera indicação espontânea (custo de aquisição zero) e atravessa qualquer crise.',
            },
          },
        ],
      },
      {
        id: 'fin-inovacao-harmonizacao',
        number: '04',
        title: 'Inovação Pé no Chão & Harmonização (Lucro, Equipe, Saúde & Propósito)',
        subtitle:
          'Crescer com criatividade responsável sem sacrificar a paz, a família nem a essência da casa.',
        lessons: [
          {
            id: 'fin-inovacao-prudente',
            title: 'Inovação Inteligente: Testar Pequeno, Medir Lucro e Escalar o Que Vence',
            summary:
              'Inovar em gastronomia não é complicar o cardápio nem gastar fortuna — é testar melhorias reais com risco controlado.',
            steps: [
              'Regra 80/20 do Cardápio: mantenha 80% do foco nos pratos campeões de venda e giro rápido (arroz, feijão, carnes de alta saída) e use 20% para inovação controlada (Prato do Dia rotativo e Sugestão Vencedora do Bairro).',
              'Teste em lote pequeno antes de fixar no cardápio: faça 15 a 20 unidades de um prato novo num dia específico, calcule o custo exato de ingredientes, observe o tempo de montagem e pergunte o feedback dos clientes.',
              'Inovação silenciosa que encanta: temperatura impecável, farofa sempre crocante, QR Code na sacola, confirmação rápida e atendimento humano sem robô frio.',
            ],
            proTip:
              'Cada vez que você elimina 1 clique difícil para o cliente ou 1 passo inútil na cozinha, você inovou com custo zero e ganhou velocidade no pico.',
            biblicalRef: {
              reference: 'Provérbios 8:12 · Isaías 43:19',
              verse:
                '"Eu, a sabedoria, habito com a prudência, e acho o conhecimento dos conselhos." / "Eis que faço uma coisa nova; agora sairá à luz."',
              context:
                'Na tradição bíblica, sabedoria criativa ("coisa nova") caminha sempre de mãos dadas com prudência e conselho. Inovar com teste pequeno, cálculo de margem e escuta ativa dos clientes une criatividade com segurança.',
            },
          },
          {
            id: 'fin-harmonizacao-integral',
            title: 'Harmonização: Equilíbrio Entre Resultado Financeiro, Paz, Descanso e Generosidade',
            summary:
              'Dinheiro é um excelente servo, mas um péssimo senhor. Negócio forte de verdade sustenta a vida — não devora a saúde nem a família.',
            naturalMethod:
              'Os 4 Pilares da Harmonização Sustentável: 1) Ritmo com Descanso (honrar a folga semanal de domingo recarrega corpo, criatividade e relacionamentos — quem não descansa erra mais e decide mal na segunda); 2) Clima Limpo na Equipe (comunicação respeitosa, combinado claro e pagamento justo em dia criam uma cozinha unida que cuida do negócio como se fosse dela); 3) Saúde do Líder (alimentação, água, exercício/calistenia e sono são ativos diretos da empresa); 4) Generosidade Consciente e Gratidão (separar com propósito uma parte dos frutos para abençoar pessoas ou causas mantém o coração livre da ganância e da ansiedade).',
            proTip:
              'Uma vez por mês, pare 30 minutos fora da cozinha com papel e caneta (ou no modo Foco Leitura): celebre o que evoluiu, ajuste 1 ponto financeiro e agradeça — gratidão dá clareza mental para as melhores decisões.',
            biblicalRef: {
              reference: 'Provérbios 10:22 · Provérbios 11:24-25',
              verse:
                '"A bênção do Senhor é que enriquece; e não traz consigo dores." / "A alma generosa prosperará, e o que regar também será regado."',
              context:
                'Provérbios contrasta o enriquecimento ansioso, desonesto ou destrutivo (que cobra o preço em doenças, brigas e perda de paz) com a prosperidade harmoniosa construída com trabalho íntegro, descanso saudável e coração generoso.',
            },
          },
          {
            id: 'fin-sabedoria-etiope-oriental',
            title: 'Sabedoria Etíope & Oriental na Liderança: Aliança, Presença, Kaizen & Domínio Próprio',
            summary:
              'Unindo a espiritualidade de aliança etíope e a disciplina serena oriental à Verdade das Escrituras para liderar com alta clareza e zero afobação.',
            naturalMethod:
              '1) Aliança e Comunhão (Raiz Etíope): na tradição etíope, riqueza verdadeira se mede pela firmeza da palavra, pela hospitalidade sincera e pela comunidade fortalecida ao redor (o espírito de repartir com honra — Gursha — e receber em paz na Cerimônia Buna). Um negócio que abençoa clientes, motoboys e fornecedores constrói blindagem moral e fidelidade natural. 2) Kaizen — Melhoria Contínua de 1% (Disciplina Oriental): em vez de esperar grandes revoluções cansativas, aperfeiçoe 1 detalhe por dia (1 segundo ganho na montagem, 1 insumo melhor armazenado, 1 conferência de caixa limpa) — em 12 meses o salto é gigantesco. 3) Ação Fluida Sem Ansiedade (Wu Wei & Serenidade): no pico de 11h–14h, velocidade de mestre nasce de foco calmo e respiração estável, nunca de gritaria ou correria cega.',
            standardProtocol:
              'Regra do Silêncio Antes da Decisão: diante de qualquer imprevisto no caixa, fornecedor ou entrega, pare por 30 segundos, respire fundo, examine os fatos com frieza de enxadrista e só então responda. Decisões tomadas em calma economizam dinheiro, preservam alianças e mantêm o ambiente em alta vibração.',
            proTip:
              'Aplique o filtro soberano de 1 Tessalonicenses 5:21 em todo estudo: retenha toda técnica, disciplina e sabedoria verdadeira dos povos (hebraica, etíope, africana, indígena e oriental) sempre alinhada ao caráter e à aprovação do Salvador.',
            biblicalRef: {
              reference: 'Isaías 30:15 · Provérbios 16:32 · 1 Tessalonicenses 5:21',
              verse:
                '"Na tranquilidade e na confiança estará a vossa força." / "Melhor é o que tarda em irar-se do que o poderoso, e o que controla o seu ânimo do que aquele que toma uma cidade."',
              context:
                'A verdadeira grandeza administrativa e espiritual não está na agitação barulhenta, mas no domínio próprio, na constância silenciosa, na verdade inegociável e na confiança firme em Deus.',
            },
          },
          {
            id: 'fin-desjejum-cupons-app',
            title: 'Estratégia Comercial: Posicionamento de Desjejum Limpo & Cupons Inteligentes no App',
            summary:
              'Como atrair clientes do jejum intermitente no almoço e usar cupons de divulgação do app sem jamais corroer o lucro líquido da marmita.',
            naturalMethod:
              '1) Estratégia do "Desjejum no Almoço" (11h30–13h00):\n• Quem faz jejum 16/8 termina o jejum exatamente no horário do nosso almoço e busca proteína de verdade, comida fresca sem química e opção leve (com ou sem arroz).\n• Sem aumentar 1 real de estoque, destaque nos Stories das 10h30: "Quebrando o jejum no almoço? Proteína feita na hora, feijão de remolho natural e opção sem arroz/leve direto no app."\n\n2) Regra Matemática de Ouro para Cupons no App (Zero Prejuízo):\n• Nunca dê desconto percentual solto sem trava de pedido mínimo e sem limite de uso. Compare sempre o custo do cupom com a comissão que você ECONOMIZA ao trazer o cliente para o seu app próprio (apps terceiros cobram 12% a 27% por pedido — no app próprio a comissão é 0%!).\n• Os 5 Modelos Mais Lucrativos para Divulgar o App:\n  1. PRIMEIROAPP (Boas-vindas / 1º Pedido no App): R$ 3,00 ou R$ 4,00 OFF (ou 10% limitado a R$ 5,00) em pedidos acima de R$ 25,00 — uso único por telefone/cliente. Custa menos que 1 anúncio pago e ensina o cliente do WhatsApp a pedir sozinho no app!\n  2. HORACEDO / ALMOCO11H (Diluição de Pico — 11h00 às 11h45): R$ 2,00 OFF ou bebida/porção bonificada para quem fecha o pedido cedo — alivia o gargalo de 12h15–13h15 e garante fluxo imediato na cozinha.\n  3. BALCAO5 (Retirada no Balcão): 5% ou R$ 2,00 OFF para retirada — economiza tempo de motoboy no pico e fideliza vizinhos da rua.\n  4. VIZINHO / INDIQUE (Indicação Boca a Boca): quem indica um novo cliente que finaliza pedido no app ganha R$ 3,00 de crédito no próximo almoço.\n  5. VOLTEI / FIDELIDADE (Recompra após 7–10 dias sem pedir): cupom relâmpago válido só na terça ou quarta-feira (dias mais calmos) com pedido mínimo de R$ 28,00.',
            standardProtocol:
              'Blindagem Obrigatória de Todo Cupom:\n• Valide sempre na Calculadora de Lucros se (Preço - Desconto - Custo Total) continua deixando margem líquida positiva (mínimo >= 15%).\n• Defina sempre: (a) Pedido mínimo em reais, (b) Teto máximo de desconto, (c) Limite de 1 uso por cliente/telefone e (d) Data de validade clara.',
            proTip:
              'Muitas vezes um "brinde de alto valor percebido e baixo custo real" (ex.: 1 guarnição extra, farofa especial ou suco/água que custa R$ 1,20 para a loja mas vale R$ 5,00 para o cliente) converte mais que R$ 3,00 de desconto direto e protege o preço cheio do seu prato!',
            biblicalRef: {
              reference: 'Lucas 14:28 · Provérbios 21:5',
              verse:
                '"Pois qual de vós, querendo edificar uma torre, não se assenta primeiro a fazer as contas dos gastos?"',
              context:
                'Promoção inteligente é investimento calculado na ponta do lápis: atrai clientes novos para o app próprio, reduz trabalho manual no WhatsApp e multiplica o lucro recorrente.',
            },
          },
        ],
      },
      {
        id: 'fin-equipe-ergonomia-chines',
        number: '05',
        title: 'Plano Salarial, Incentivo à Equipe, Ergonomia, Agilidade & Provérbios Chineses',
        subtitle:
          'Como remunerar com justiça, incentivar alta performance, proteger o corpo na cozinha, ganhar agilidade no pico e aplicar sabedoria oriental filtrada à luz da Verdade.',
        lessons: [
          {
            id: 'fin-plano-aumento-incentivo',
            title: 'Plano Progressivo de Aumento Salarial & Incentivo ao Funcionário',
            summary:
              'Salário justo e bônus transparente atrelado ao resultado transformam funcionário em parceiro de qualidade e zeram a rotatividade cara.',
            naturalMethod:
              'Regra do Crescimento Autofinanciado: aumentos e bônus nunca saem do desespero nem quebram o caixa — eles nascem de metas mensuráveis de faturamento, zero retrabalho e economia de insumos. Estruture 3 degraus claros de evolução:\n• Nível 1 (Base / 0–3 meses): domínio da ficha técnica, pontualidade, higiene natural (POP) e postura respeitosa.\n• Nível 2 (Sênior de Praça / 3–9 meses): autonomia no pico 11h–14h, taxa de erro abaixo de 1%, controle ativo de sobras e ajuda no treinamento de novatos (+10% a +15% no fixo).\n• Nível 3 (Líder de Turno / 9+ meses): fecha estoque, confere lote 80mm, garante padrão de sabor e temperatura sem supervisão direta (+20% a +30% ou participação por meta batida).',
            standardProtocol:
              'Programa de Incentivo Mensal Transparente (3 Pilares — pagos somente se o caixa fechar positivo):\n1) Bônus Zero-Erro: prêmio fixo mensal quando o turno fecha com menos de 1% de reclamações por item trocado, falta de talher ou atraso evitável.\n2) Meta de Volume Saudável: ao bater a faixa combinada de marmitas no mês (ex.: 2.200+ marmitas), separa-se um percentual pequeno da receita extra (ex.: 2% a 3% do excedente) para dividir igualmente entre a equipe presente.\n3) Benefícios de Alto Valor Percebido e Baixo Custo Real: refeição farta e digna na casa, folga premiada no aniversário, dia do descanso respeitado e reconhecimento verbal sincero diante do time.',
            steps: [
              'Defina por escrito os critérios objetivos de cada faixa salarial antes de prometer qualquer reajuste.',
              'Faça uma conversa rápida de 10 minutos todo fim de mês mostrando números reais: pedidos entregues, erros evitados e o que falta para subir de degrau.',
              'Nunca atrase pagamento nem corte benefício sem conversa franca; confiança paga juros compostos na dedicação da equipe.',
              'Compartilhe metas de economia de insumos (ex.: redução de desperdício de proteína ou embalagens) convertendo parte da economia em prêmio.',
            ],
            proTip:
              'Quem erra menos e desperdiça menos gera o dinheiro do próprio aumento. Recompense consistência diária, não apenas "apagar incêndio" de vez em quando.',
            safetyNote:
              'Jamais conceda aumento fixo permanente baseado em apenas 1 semana boa de vendas. Valide 3 meses consecutivos de margem líquida estável antes de elevar o custo fixo da folha.',
            biblicalRef: {
              reference: 'Lucas 10:7 · Colossenses 4:1 · Provérbios 27:18',
              verse:
                '"Digno é o trabalhador do seu salário." / "Senhores, tratai os vossos servos com justiça e equidade, sabendo que também vós tendes um Senhor nos céus."',
              context:
                'Honrar quem trabalha ao seu lado com salário em dia, critério justo e oportunidade real de crescimento atrai bênção, fidelidade e paz para dentro da cozinha.',
            },
          },
          {
            id: 'fin-ergonomia-agilidade-estrategias',
            title: 'Ergonomia, Agilidade na Linha & Estratégias Práticas de Alta Performance',
            summary:
              'Corpo preservado trabalha mais rápido, erra menos e dura anos. Ergonomia e fluxo inteligente vencem a correria cansativa.',
            naturalMethod:
              '1) Ergonomia Real de Cozinha e Entrega:\n• Altura da bancada: ideal entre 88 cm e 95 cm (na linha do quadril/cotovelo dobrado menos 10 cm), evitando curvar a coluna durante 4 horas de montagem.\n• Piso e calçados: use tapete antifadiga de borracha vazada na frente do fogão/montagem e calçado fechado antiderrapante com palmilha macia — reduz dor lombar e risco de escorregão.\n• Peso seguro: panelões, sacos de arroz/feijão e caixas pesadas ficam na altura da cintura ou sobre estrados com rodízios (nunca levantar 20 kg dobrando a lombar; flexione os joelhos).\n• Micro-pausas de 60 segundos: a cada 90 minutos no pré-preparo, solte ombros, alongue punhos e beba água fresca (hidratação mantém reflexo afiado).\n2) Agilidade Sem Afobação (Linha de Montagem Enxuta):\n• Regra do Alcance de 1 Braço: os 8 itens mais usados no pico (embalagem aberta, concha padrão, pegador, arroz, feijão, farofa, guarnição, selo/sacola) devem estar num arco de 50 cm sem cruzar os braços nem dar passos extras.\n• Fluxo Unidirecional (Esquerda → Direita): Base quente → Proteína → Acompanhamento → Conferência da comanda 80mm → Lacre e Sacola de Expedição. Ninguém volta para trás trombando no colega.',
            standardProtocol:
              '3 Estratégias de Operação Inteligente:\n1) Pré-Pesagem e Porcionamento Antes das 10h30: proteínas porcionadas, molhos em bisnagas e farofa seca já na cuba reduzem em até 40% o tempo de montagem no pico.\n2) Regra do Lote por Sabor: ao receber 5 pedidos de Frango com Quiabo ou Bife Acebolado, monte os 5 em linha antes de trocar de pegador — ganha minutos preciosos e padroniza o peso.\n3) Caderno de Gargalos da Semana: anote toda sexta-feira qual etapa travou no almoço (ex.: falta de troco, embalagem longe, demora na fritura) e corrija 1 gargalo por semana.',
            proTip:
              'Economizar 12 segundos por marmita parece pouco, mas em 100 marmitas são 20 minutos inteiros devolvidos no meio do pico — comida mais quente na casa do cliente e menos desgaste físico para quem monta.',
            biblicalRef: {
              reference: '1 Coríntios 6:19-20 · Eclesiastes 10:10',
              verse:
                '"Se estiver embotado o ferro, e não se afiar o corte, então se deve pôr mais forças; mas a sabedoria é proveitosa para dar prosperidade."',
              context:
                'Afiar a faca, ajustar a bancada, cuidar da coluna e organizar o fluxo é exatamente "afiar o machado": produz muito mais resultado com metade do desgaste físico.',
            },
          },
          {
            id: 'fin-ditados-chineses-filtrados',
            title: 'Sabedoria Oriental & Ditados Chineses Filtrados para Gestão & Vida',
            summary:
              'Provérbios milenares sobre constância, cálculo estratégico, humildade e preparo — criteriosamente filtrados para caminhar em plena harmonia com a Verdade.',
            naturalMethod:
              'Curadoria filtrada (apenas princípios práticos de disciplina, caráter e estratégia, sem superstições ou misticismos contrários às Escrituras):\n1) "Cava o poço antes de sentir sede." → Monte caixa reserva, mantenha estoque mínimo de bobinas/embalagens e treine substitutos nos dias calmos, nunca no meio da crise.\n2) "Não tema crescer devagar; tema apenas ficar parado." → Melhor consolidar 5 clientes fiéis por semana com qualidade impecável do que explodir vendas um dia e queimar a reputação por atraso.\n3) "Água mole em pedra dura, ou a constância diária, vence a força bruta." → Um pequeno padrão cumprido todo dia (peso certo, sabor vivo, cordialidade) constrói uma marca imbatível no bairro.\n4) "Quem persegue dois coelhos ao mesmo tempo acaba sem nenhum." → No pico do almoço, foco absoluto no cardápio principal e na entrega limpa; não invente 10 novidades complexas de uma vez.\n5) "O melhor momento para plantar uma árvore foi há vinte anos; o segundo melhor momento é hoje." → Comece agora o controle diário de custos, a planilha de lucro e o cuidado com a saúde da equipe.\n6) "Uma corrente só é tão forte quanto o seu elo mais fraco." → Não adianta a comida ser nota 10 se a embalagem vaza, o talher falta ou o motoboy chega sem troco.',
            standardProtocol:
              'Como transformar provérbio em prática semanal na reunião de 5 minutos com a equipe:\n• Escolha 1 único princípio por semana e escreva num quadro visível na cozinha.\n• Conecte o ditado a uma ação concreta do turno (ex.: "Cavar o poço antes da sede" = conferir troco, gás, bobina 80mm e estoque às 10h00).\n• Avalie no sábado o que melhorou de verdade no bolso, na calma e na satisfação dos clientes.',
            proTip:
              'Sabedoria prática não tem fronteira quando passa pelo filtro da Verdade: observe, teste na prática do balcão e retenha somente o que produz fruto bom, paz e justiça.',
            biblicalRef: {
              reference: '1 Tessalonicenses 5:21 · Provérbios 4:7 · Provérbios 14:15',
              verse:
                '"Examinai tudo. Retende o bem." / "A sabedoria é a coisa principal; adquire, pois, a sabedoria, e com tudo o que possuis adquire o entendimento."',
              context:
                'O filtro bíblico dá liberdade com segurança: aproveitamos a clareza estratégica e a disciplina da sabedoria milenar mantendo sempre o coração firme em Deus e na verdade.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'plantacao',
    tabLabel: '5. Horta & Plantação',
    badge: 'Da Semente à Colheita',
    title: 'Guia Geral de Plantação — Todos os Vegetais do Farofa Suburbana',
    subtitle:
      'Da seleção das sementes ao solo vivo e à colheita no ponto exato: como plantar cada erva, folha, legume e raiz do nosso cardápio, com dicas, segredos, espiritualidade, energia e vibração.',
    chapters: [
      {
        id: 'plt-fundamentos',
        number: '01',
        title: 'Seleção de Sementes, Solo Vivo, Rega & Calendário Natural',
        subtitle:
          'Tudo começa antes de cavar a terra: a genética da semente, a vida microbiana do solo e o ritmo da água determinam 80% da colheita.',
        lessons: [
          {
            id: 'plt-sementes-germinacao',
            title: 'Seleção de Sementes, Teste de Vitalidade & Sementeira Blindada',
            summary:
              'Semente forte gera planta resistente a pragas e com sabor concentrado. Aprenda a escolher, testar e despertar cada semente.',
            naturalMethod:
              '1) Escolha Inteligente: dê preferência a sementes crioulas, orgânicas ou livres de agrotóxicos/transgênicos (guardam memória genética de resistência e permitem colher novas sementes depois). Observe a data de validade e a taxa de germinação no envelope (acima de 80%).\n2) Teste de Vitalidade (Antes de Perder Tempo): em sementes médias/grandes (abóbora, pepino, quiabo, vagem, feijão), coloque-as num copo com água limpa por 15 minutos — as cheias e pesadas afundam (vivas); as ocas que boiam têm baixa germinação.\n3) Quebra de Dormência Natural: sementes de casca dura (quiabo, coentro, salsa, abóbora) acordam muito mais rápido se ficarem de molho por 8 a 12 horas em água limpa (sem cloro) ou chá bem clarinho de camomila (antifúngico natural).\n4) Profundidade de Ouro: a regra universal da natureza é enterrar a semente na profundidade de 2 vezes o próprio tamanho dela. Semente minúscula (alface, couve, cenoura) recebe apenas uma peneirada fininha de substrato por cima.',
            standardProtocol:
              'Substrato Ideal de Sementeira (leve e aerado): 50% terra vegetal peneirada + 30% húmus de minhoca ou composto bem curtido + 20% areia lavada ou fibra de coco/casca de arroz carbonizada. Mantenha sempre úmido (como esponja torcida, nunca encharcado) em local bem iluminado sem sol escaldante direto até surgirem 4 a 6 folhas definitivas.',
            steps: [
              'Guarde sementes excedentes em potes de vidro bem fechados com um saquinho de papel contendo arroz cru ou cinza seca (absorve umidade), em local fresco e escuro.',
              'No coentro, esmague suavemente a bolinha seca entre os dedos ou com um rolo leve para partir ao meio — cada "bolinha" tem 2 sementes e germina o dobro mais rápido.',
              'Transplante as mudas sempre no final da tarde (após 16h30) ou em dia nublado, regando logo em seguida para zero choque térmico.',
            ],
            proTip:
              'Regar a sementeira com borrifador fino (em vez de jato forte) impede que a água desenterre sementes pequenas ou derrube brotos recém-nascidos.',
            biblicalRef: {
              reference: 'Marcos 4:26-28 · Gênesis 1:11-12',
              verse:
                '"Produza a terra erva verde, erva que dê semente... segundo a sua espécie." / "A terra por si mesma frutifica: primeiro a erva, depois a espiga, por último o grão cheio na espiga."',
              context:
                'A semente carrega um projeto completo escrito pelo Criador. Nosso papel é preparar boa terra, respeitar o tempo da germinação e não apressar artificialmente o que precisa de raiz firme.',
            },
          },
          {
            id: 'plt-solo-vivo-adubacao-pragas',
            title: 'Solo Vivo, Compostagem da Cozinha, Cobertura Morta & Defensivos Naturais',
            summary:
              'Terra saudável não é pó inerte — é um organismo vivo cheio de fungos benéficos, minhocas e minerais que alimentam a planta sem veneno.',
            naturalMethod:
              '1) Receita de Canteiro Vivo (Fofo e Fértil): revolva 25–30 cm de profundidade, misture 3 partes de terra local + 2 partes de composto orgânico/esterco bem curtido (nunca fresco, pois queima raízes!) + 1 parte de areia grossa se a terra for muito argilosa.\n2) Reciclagem Inteligente da Cozinha (Compostagem): cascas de legumes, talos, borra de café, cascas de ovo lavadas e trituradas (cálcio puro!) e folhas secas viram adubo de primeira qualidade em 45–60 dias.\n3) Segredo da Cobertura Morta (Mulching): cubra o solo ao redor das plantas com 3 a 5 cm de palha seca, folhas secas ou grama seca (nunca encostando no caule). Mantém a umidade por 3x mais tempo, protege os microrganismos do sol forte, evita ervas daninhas e alimenta o solo aos poucos.\n4) Rega com Discernimento: regue cedo (6h–8h) ou no fim da tarde (16h30–18h), sempre na base da terra (evite molhar folhas à noite para não atrair fungos). Enfie o dedo 3 cm no solo: saiu seco, regue; saiu úmido, aguarde.',
            standardProtocol:
              'Farmácia Natural Anti-Pragas (Sem Agrotóxicos):\n• Pulgões e Cochonilhas: 1 colher de sopa de sabão neutro/de coco ralado dissolvido em 1 litro de água morna — borrifar frio no fim da tarde nas folhas atacadas.\n• Lagartas e Insetos Mastigadores: calda de alho (5 dentes batidos em 1L de água, coado após 24h) ou óleo de neem diluído conforme rótulo, sempre ao entardecer (nunca sob sol forte nem sobre abelhas).\n• Fungos e Oídio (pó branco): 100 ml de leite cru/integral em 900 ml de água limpa borrifado pela manhã (1x por semana).\n• Lesmas e Caramujos: cinza de madeira seca em volta do canteiro ou casca de ovo picada.',
            proTip:
              'Plante cravo-de-defunto (Tagetes), manjericão e hortelã (em vaso) nas bordas dos canteiros: o perfume natural dessas flores e ervas confunde pragas e atrai joaninhas e abelhas polinizadoras.',
            safetyNote:
              'Nunca use restos de carnes, óleos de fritura, comida temperada com muito sal ou fezes de cães/gatos na composteira de hortaliças — além de atrair pragas, contaminam o solo.',
          },
        ],
      },
      {
        id: 'plt-ervas-aromaticas',
        number: '02',
        title: 'Ervas & Base Aromática do Farofa Suburbana',
        subtitle:
          'Alho, Cebola, Coentro, Salsa, Cebolinha, Orégano e Tomate — a assinatura de aroma e sabor vivo de cada marmita.',
        lessons: [
          {
            id: 'plt-alho-cebola',
            title: 'Alho & Cebola: Do Dente/Muda à Cura Perfeita',
            summary:
              'A base diária de todo refogado da casa exige sol pleno, solo bem drenado e paciência no ponto de tombamento das folhas.',
            naturalMethod:
              '• ALHO: selecione os dentes maiores e mais firmes da borda externa da cabeça (de preferência alho roxo ou orgânico sem inibidor de brotação). Plante o dente em pé com a ponta para cima a 2–3 cm de profundidade, espaçamento de 10 cm entre dentes. Sol pleno (6h+/dia), rega moderada.\n• CEBOLA: cultive por sementes (transplante quando a muda tiver espessura de um lápis fino) ou por bulbinhos/base com raiz. Espaçamento de 12–15 cm, solo fofo rico em fósforo e potássio (cinza de madeira ajuda muito a engrossar o bulbo).',
            standardProtocol:
              'Colheita & Cura (O Segredo para Durar Meses):\n• Ciclo: Alho 5 a 6 meses; Cebola 4 a 5 meses.\n• Ponto exato de colher: quando 70% das folhas começarem a amarelar e tombar naturalmente para o lado. Suspenda a rega 10 dias antes da colheita.\n• Cura pós-colheita: deixe secar à sombra, em local ventilado e seco, por 10 a 15 dias com as folhas presas — a casca seca veda o bulbo e concentra o sabor.',
            proTip:
              'Nunca adube alho e cebola com excesso de nitrogênio na fase final — isso faz crescer muita folha verde e deixa a cabeça pequena e aguada.',
          },
          {
            id: 'plt-cheiro-verde-oregano',
            title: 'Coentro, Salsa, Cebolinha & Orégano: Produção Contínua Sem Faltar',
            summary:
              'As ervas que dão frescor final às carnes, peixes, feijão e molhos — fáceis de cultivar até em canteiros pequenos ou jardineiras fundas.',
            naturalMethod:
              '• COENTRO: semeie direto no local definitivo (ele não gosta de transplante!). Sol pleno ou meia-sombra quente, solo sempre úmido. Ciclo rapidíssimo: colheita em 35 a 45 dias. Segredo: semeie um novo canteirinho a cada 15 dias para ter coentro novo sem interrupção.\n• SALSA (Salsinha): germina devagar (15 a 25 dias — deixe de molho 12h antes!). Prefere meia-sombra ou sol da manhã. Colha sempre os talos de fora, deixando o miolo intacto para rebrotar por até 1 ano.\n• CEBOLINHA: pode começar por semente ou dividindo touceiras já formadas (ou replantando a base branca comprada com raiz!). Sol pleno (4h+), solo rico em composto. Nunca corte pela metade da folha — destaque a folha inteira bem rente à base ou corte a 2 cm do solo para engrossar os talos.\n• ORÉGANO: planta perene que ama sol pleno e solo mais seco/drenado (detesta encharcamento!). Propaga-se facilmente por galhinhos (estaquia). Colha podando as pontas antes da floração para manter o aroma intenso.',
            standardProtocol:
              'Colheita de Ouro das Ervas: colha sempre bem cedo (entre 6h e 8h30 da manhã), logo após o orvalho secar. É o horário em que a concentração de óleos essenciais nas folhas está no ponto máximo antes do calor do meio-dia evaporar o perfume.',
            proTip:
              'Cebolinha e salsa crescem incrivelmente bem juntas no mesmo canteiro; já o coentro rende mais quando tem espaço próprio e água regular para não "pendoar" (dar flor cedo demais no calor).',
          },
          {
            id: 'plt-tomate',
            title: 'Tomate (Saladas, Vinagrete & Molhos): Doce, Firme e Sem Fungo',
            summary:
              'O tomate retribui cada detalhe de cuidado: sol forte, estaca firme, retirada dos brotos ladrões e água na raiz sem molhar as folhas.',
            naturalMethod:
              '• Plantio: faça mudas em copinhos/bandeja e transplante quando tiverem 15 cm, enterrando parte do caule (o caule do tomate solta raízes novas e deixa a planta muito mais forte!). Sol pleno (6h+ por dia), espaçamento de 50 cm.\n• Tutoramento & Desbrota: amarre a haste principal em estaca de bambu/madeira com barbante frouxo (em formato de "8" para não enforcar). Retire com os dedos os brotinhos ("ladrões") que nascem na axila entre o tronco e os galhos — isso canaliza a energia para frutos grandes e doces.\n• Adubação: rico em potássio e cálcio (casca de ovo triturada + cinza de madeira evitam a podridão apical / "fundo preto").',
            standardProtocol:
              'Ciclo: 80 a 100 dias até os primeiros frutos maduros. Regue somente na base da terra, de forma regular (alternar seca extrema com excesso de água faz o tomate rachar a casca).',
            proTip:
              'Retire as folhas mais baixas que encostam na terra assim que o pé crescer: melhora a ventilação e corta pela raiz quase todos os problemas de fungo no tomateiro.',
          },
        ],
      },
      {
        id: 'plt-folhas-verduras',
        number: '03',
        title: 'Folhas & Verduras do Cardápio: Alface, Couve & Repolho',
        subtitle:
          'Frescor crocante nas saladas e couve à mineira impecável: como colher folhas macias, doces e cheias de clorofila viva.',
        lessons: [
          {
            id: 'plt-alface',
            title: 'Alface: Folhas Crocantes, Doces e Sem Amargar',
            summary:
              'Ciclo curto (45–60 dias) e alta produtividade — o segredo está na água constante, solo rico em nitrogênio natural e proteção contra sol escaldante.',
            naturalMethod:
              '• Plantio: faça mudas em bandeja e transplante com 4 folhas definitivas, respeitando espaçamento de 25 a 30 cm (se ficar apertada, não forma cabeça bonita).\n• Luz & Clima: 4 a 5 horas de sol suave (preferencialmente o sol da manhã). Em dias muito quentes de verão, uma tela sombrite 30%–50% evita que a alface fique amarga ou espigue (dê flor).\n• Nutrição: exige terra leve e rica em húmus/composto orgânico.',
            standardProtocol:
              'Colheita: entre 45 e 60 dias após o plantio. Colha ao amanhecer, cortando rente à base ou retirando apenas as folhas externas maiores (sistema "colha e deixe crescer"). Imediatamente mergulhe em água limpa bem fresca para preservar crocância.',
            proTip:
              'Plante cebolinha ou alho entre as linhas de alface: o cheiro natural afasta pulgões e aproveita o mesmo espaço com perfeição.',
          },
          {
            id: 'plt-couve-repolho',
            title: 'Couve-Manteiga & Repolho: Abundância o Ano Inteiro',
            summary:
              'A couve-manteiga é a rainha da horta brasileira: um único pé bem cuidado produz maços frescos semana após semana por mais de um ano.',
            naturalMethod:
              '• COUVE-MANTEIGA: pode plantar por semente ou (muito mais rápido!) por mudinhas/brotos laterais destacados de um pé já adulto. Espaçamento de 50 cm, sol pleno (4–6h), solo rico em matéria orgânica e úmido. Limpe sempre as folhas velhas amareladas de baixo e retire excesso de brotos laterais para a planta dar folhas largas e macias.\n• REPOLHO: plante por mudas em solo bem adubado e firme, espaçamento de 45–50 cm, sol pleno e rega constante. Ciclo de 85 a 110 dias. Colha quando a cabeça estiver bem compacta e firme ao apertar suavemente.',
            standardProtocol:
              'Vigilância Diária das Brássicas (Couve e Repolho): vire a parte de baixo das folhas 2 vezes por semana para detectar cedo ovos amarelinhos da borboleta-da-couve ou colônias de pulgão cinza. Remova manualmente logo no início ou aplique calda suave de sabão neutro ao entardecer.',
            proTip:
              'Na couve, nunca colha todas as folhas de uma vez — deixe sempre pelo menos 4 a 5 folhas jovens no topo ("coroa") para manter a fotossíntese forte e acelerar a próxima colheita.',
          },
        ],
      },
      {
        id: 'plt-legumes-frutos',
        number: '04',
        title: 'Legumes & Frutos: Abóbora, Chuchu, Pepino, Quiabo & Vagem',
        subtitle:
          'Os legumes que dão cor, textura e alma mineira-carioca aos refogados, saladas e ao clássico frango com quiabo.',
        lessons: [
          {
            id: 'plt-quiabo-vagem',
            title: 'Quiabo & Vagem: Colheita Jovem Que Multiplica a Produção',
            summary:
              'Duas culturas apaixonadas por sol e calor que, quanto mais você colhe no ponto macio, mais flores e frutos novos produzem.',
            naturalMethod:
              '• QUIABO: ama calor e sol pleno! Deixe as sementes de molho por 12h antes de semear direto na cova definitiva (espaçamento de 50–60 cm). Começa a produzir entre 55 e 70 dias.\n• VAGEM (Feijão-de-Vagem): existe a versão anã (baixa, sem precisar de estaca, colhe em 50–60 dias) e a trepadeira (precisa de cerca/vara de 1,8 m, produz muito mais por vários meses). Semeie direto no solo fofo, 2 a 3 sementes por cova. Bônus natural: como leguminosa, a vagem fixa nitrogênio nas raízes e melhora a terra para a próxima plantação!',
            standardProtocol:
              'Regra de Ouro da Colheita (A Cada 2 Dias):\n• Quiabo: colha com 8 a 11 cm — teste dobrando a pontinha com o dedo; se quebrar seca e fácil ("estalo"), está perfeito e macio. Se apenas dobrar fibroso, passou do ponto (deixe esse no pé só se quiser colher sementes!). Use luva ou camisa de manga comprida para evitar coceira dos pelinhos.\n• Vagem: colha ainda verde, tenra e antes dos grãos internos incharem demais.',
            proTip:
              'Se deixar frutos maduros e duros demais no pé de quiabo ou vagem, a planta entende que "já cumpriu sua missão de gerar sementes" e para de florir. Colher jovem mantém a safra ativa por meses!',
          },
          {
            id: 'plt-abobora-chuchu-pepino',
            title: 'Abóbora, Chuchu & Pepino: Segredos das Trepadeiras & Polinização',
            summary:
              'Três membros da mesma família botânica (cucurbitáceas) com alto rendimento por pé quando recebem solo rico, espaço e polinização ativa.',
            naturalMethod:
              '• ABÓBORA: precisa de espaço para ramar no chão (ou variedades menores em treliça forte). Covas fundas (30x30 cm) muito bem adubadas com composto orgânico, 2–3 sementes por cova, sol pleno. Ciclo de 90 a 120 dias — colha quando a casca estiver bem dura (unha não entra fácil) e o cabinho começar a secar.\n• CHUCHU: não se planta semente solta — usa-se o próprio fruto inteiro já começando a brotar! Escolha um chuchu maduro com broto verde firme, deite-o inclinado em cova adubada deixando a ponta do broto para fora (nunca enterre fundo demais senão apodrece). Precisa de caramanchão/pérgola firme porque uma única planta pode dar mais de 100 frutos por ciclo!\n• PEPINO: excelente em treliça/tela vertical (economiza espaço e dá frutos retos, limpos e sem manchas de terra). Sol pleno, muita água regular (falta d\'água deixa o pepino amargo!). Colheita rápida em 50 a 65 dias.',
            standardProtocol:
              'Segredo da Polinização Natural: abóbora, chuchu e pepino dão flores "macho" (haste fina) e flores "fêmea" (já nascem com um mini-frutinho na base). Se houver poucas abelhas no local e os frutinhos estiverem amarelando e caindo, pegue uma flor macho aberta de manhã cedo, retire as pétalas e toque delicadamente o pólen no centro da flor fêmea — o fruto vinga na hora!',
            proTip:
              'Deixe sempre um pedacinho de 3 a 5 cm do talo (cabinho) ao colher abóbora: sem o talo, entram fungos pelo corte e ela estraga rápido; com o talo seco, dura meses fora da geladeira.',
          },
        ],
      },
      {
        id: 'plt-raizes-tuberculos',
        number: '05',
        title: 'Raízes & Tubérculos da Casa: Aipim, Batata, Batata-Doce, Cenoura & Inhame',
        subtitle:
          'A força escondida debaixo da terra — incluindo o Aipim (raiz da própria farinha do Farofa Suburbana) e todas as raízes de purês, fritas e cozidos.',
        lessons: [
          {
            id: 'plt-aipim-inhame',
            title: 'Aipim (Mandioca) & Inhame: Força Ancestral da Terra Brasileira',
            summary:
              'O aipim é o coração da nossa identidade e da farinha de mesa; o inhame traz energia limpa e imunidade. Ambos recompensam solo bem fofo e drenado.',
            naturalMethod:
              '• AIPIM / MANDIOCA DE MESA: não se planta por semente, mas por "manivas" (pedaços de 15 a 20 cm do caule/rama madura com 5 a 7 gemas/olhos sadios, de variedade mansa/de mesa). Plante em solo solto, sol pleno, deitando ou inclinando a maniva a 5–8 cm de profundidade com as gemas viradas para cima. Resiste bem à seca após pegar! Colheita entre 8 e 12 meses (quanto mais jovem dentro da faixa, mais macio e rápido cozinha).\n• INHAME: planta-se com pequenos inhames-semente ou pedaços da cabeça contendo brotos/gemas, em solo profundo, bem fofo, rico em matéria orgânica e com umidade constante (sem encharcar). Gosta de calor e sol pleno ou meia-sombra leve. Colheita em 7 a 9 meses, quando as folhas secam e amarelam.',
            standardProtocol:
              'Colheita & Conservação do Aipim: colha em dia de solo levemente úmido para puxar as raízes sem quebrar. Atenção — o aipim fresco começa a escurecer/oxidar em 48 horas fora da terra! Se não for cozinhar no dia, descasque, lave, porcione e congele cru imediatamente ou mantenha submerso em água na geladeira (trocando a água todo dia).',
            proTip:
              'Na colheita do aipim, já separe e guarde as ramas mais grossas e sadias à sombra em pé por alguns dias para replantar a próxima safra — autonomia total da roça à cozinha.',
          },
          {
            id: 'plt-batata-batatadoce-cenoura',
            title: 'Batata Inglesa, Batata-Doce & Cenoura: Solo Solto & Técnica da Amontoa',
            summary:
              'O segredo de raízes retas, doces e abundantes é terra profundamente fofa, livre de pedras e proteção contra luz direta nos tubérculos.',
            naturalMethod:
              '• CENOURA: semeie SEMPRE direto no canteiro definitivo (jamais transplante, senão a raiz bifurca e entorta!). Prepare 30 cm de terra peneirada sem pedras nem torrões e sem esterco fresco. Quando as mudinhas tiverem 5 cm, faça o "desbaste" deixando 6 a 8 cm entre cada pé para a cenoura engrossar bem. Colheita em 80 a 100 dias.\n• BATATA INGLESA: use batata-semente orgânica já com olhinhos brotando (2–3 cm). Plante a 10 cm de fundo em solo solto e adubado. Segredo da AMONTOA: conforme o pé cresce, chegue terra fofa ou palha em volta do caule até cobrir metade dele — isso multiplica os tubérculos e impede que a batata tome sol e fique verde (solanina tóxica!). Colheita em 90–110 dias, quando a rama seca.\n• BATATA-DOCE: uma das culturas mais generosas e econômicas! Plante ramas (trechos de 30 cm de rama sadia com 4–5 nós, enterrando 3 nós em leiras/camalhões altos de terra fofa). Sol pleno, pouca exigência de água depois de enraizada. Colheita em 4 a 5 meses.',
            standardProtocol:
              'Cura da Batata-Doce (Segredo do Sabor Doce): depois de colher, deixe as batatas-doces descansarem em local quente, seco e ventilado à sombra por 5 a 7 dias antes de cozinhar — durante esse repouso, enzimas naturais convertem parte do amido em açúcares, deixando-a muito mais saborosa e cremosa!',
            proTip:
              'As folhas jovens da batata-doce e da cenoura também são 100% comestíveis e riquíssimas em nutrientes (ótimas refogadas ou em pestos/farofas nutritivas — aproveitamento integral!).',
            safetyNote:
              'Nunca consuma batata inglesa com casca ou polpa esverdeada: a luz solar ativa a solanina, substância amarga e tóxica. A técnica da amontoa + armazenamento no escuro elimina esse risco.',
          },
        ],
      },
      {
        id: 'plt-espiritualidade-energia',
        number: '06',
        title: 'Espiritualidade, Luz, Vitalidade & Segredos da Colheita Viva',
        subtitle:
          'A ciência do espectro de luz na fotossíntese, o ritmo dos ciclos naturais da Criação e o propósito espiritual de cultivar e servir alimento cheio de vida sob a aprovação do Salvador.',
        lessons: [
          {
            id: 'plt-energia-espectro-ritmo',
            title: 'Luz Solar, Espectro Eletromagnético, Água Viva & Ritmo Natural da Seiva',
            summary:
              'Comer um vegetal colhido com cuidado é literalmente absorver luz solar convertida em matéria orgânica organizada.',
            naturalMethod:
              '1) Fotossíntese como Luz Condensada: a clorofila absorve frequências específicas do espectro eletromagnético do Sol (especialmente faixas do azul ~430–450 nm e vermelho ~640–680 nm) e transforma fótons, água e gás carbônico em glicose, vitaminas, pigmentos e vida celular. Quanto mais sol natural (sem estufa artificial pobre) e solo mineralizado a planta recebe, maior sua densidade nutricional (Brix / teor de açúcares e minerais) e mais vibrante é seu sabor no prato.\n2) Ritmo Natural da Seiva (Ciclo Lunar & Circadiano):\n• Ciclo Diário (Circadiano): ao amanhecer, os estômatos das folhas estão abertos, a pressão de água (turgidez) está no auge e os açúcares e óleos essenciais estão concentrados — é o horário dourado para colher folhas e ervas.\n• Ritmo Lunar Tradicional dos Agricultores (observação prática da atração gravitacional sobre líquidos):\n  – Lua Nova / Crescente: seiva subindo — excelente para plantar e podar folhas, ervas e hortaliças aéreas (alface, couve, coentro, salsa).\n  – Lua Cheia: pico de vigor e seiva na copa — bom para colher frutos suculentos (tomate, pepino, quiabo).\n  – Lua Minguante: seiva descendo para as raízes — momento clássico para plantar raízes/tubérculos (aipim, cenoura, batata, inhame, alho, cebola) e fazer adubações de solo.',
            standardProtocol:
              'Sinais de Planta em Alta Vitalidade (Leitura Visual Diária):\n• Folhas eretas ao amanhecer, cor verde profunda e uniforme (sem amarelecimento precoce).\n• Aroma marcante só de encostar de leve a mão nas ervas.\n• Presença de vida benéfica ao redor: minhocas na terra, abelhas nas flores, joaninhas patrulhando as folhas — um ecossistema equilibrado quase não adoece.',
            proTip:
              'Se usar água da torneira tratada com cloro para regar vasos e hortas pequenas, deixe-a descansar num balde aberto por 12 a 24 horas antes de regar: o cloro evapora e não agride os microrganismos benéficos do solo vivo.',
          },
          {
            id: 'plt-espiritualidade-semeadura-presenca',
            title: 'Espiritualidade do Cultivo: Presença, Gratidão & Lei da Semeadura',
            summary:
              'Plantar educa a alma: ensina paciência, ordem, humildade e confiança em Quem faz a semente germinar debaixo da terra.',
            naturalMethod:
              '1) O Cuidado Muda o Ambiente: quem caminha pela horta com calma, observação atenta e coração grato a Deus percebe em segundos uma folha murcha, um solo seco demais ou um broto precisando de apoio. Essa disposição interior não é misticismo — é presença real, atenção amorosa, silêncio interior e responsabilidade prática que se refletem diretamente na saúde da planta e na qualidade do alimento servido ao cliente.\n2) Da Terra à Marmita Sem Pressa Destrutiva: a cozinha que respeita a obra da Criação (limpa com água limpa e métodos naturais, aproveita talos e cascas, tempera com ervas vivas e evita desperdício) transmite paz, honestidade e sustento verdadeiro em cada refeição.\n3) Harmonia Entre Ciência e Fé no Salvador: o lavrador prepara o solo, escolhe a semente, rega e protege — mas o milagre invisível da vida que rompe a casca da semente vem do Criador. Trabalhamos com excelência técnica máxima e coração descansado sob a aprovação do Salvador.',
            standardProtocol:
              'Rotina Simples de Abertura da Horta & da Cozinha (2 Minutos):\n1) Observe em silêncio a luz do dia, o cheiro da terra e o estado de cada canteiro antes de tocar no celular.\n2) Ore e agradeça ao Salvador pelo alimento, pelas mãos que cultivam, pelas mãos que cozinham e pelas famílias que serão alimentadas.\n3) Colha com delicadeza (usando tesoura limpa ou corte preciso, sem rasgar o caule) e leve imediatamente à sombra para preservar toda a vitalidade até o preparo.',
            steps: [
              'Comece pequeno e consistente: 4 vasos ou 1 canteiro de 2 metros com cebolinha, salsa, coentro, orégano e couve já trazem frescor vivo para o dia a dia.',
              'Anote num caderno simples a data de cada plantio e colheita — em 2 ciclos você domina o microclima exato do seu quintal.',
              'Compartilhe mudas e sementes excedentes com vizinhos, família e equipe: na lei de Deus e na natureza, repartir sementes multiplica a colheita.',
            ],
            proTip:
              'A mesma lei que governa o canteiro governa o negócio: semente boa + terra limpa + cuidado constante + paciência no tempo certo = colheita abundante e duradoura.',
            biblicalRef: {
              reference: 'Gênesis 2:15 · 1 Coríntios 3:6-7 · Gálatas 6:7-9',
              verse:
                '"E tomou o Senhor Deus o homem, e o pôs no jardim do Éden para o lavrar e o guardar." / "Eu plantei, Apolo regou; mas Deus deu o crescimento." / "Não nos cansemos de fazer o bem, porque a seu tempo ceifaremos, se não houvermos desfalecido."',
              context:
                'Cultivar e guardar a terra foi a primeira vocação entregue à humanidade. Cada semente plantada com verdade, técnica, gratidão e sob a aprovação do Salvador honra o Criador e alimenta o próximo com vida real.',
            },
          },
        ],
      },
    ],
  },
];

export function formatKitchenAcademyMarkdown(moduleId?: AcademyModuleId): string {
  const modules = moduleId
    ? KITCHEN_ACADEMY_MODULES.filter((m) => m.id === moduleId)
    : KITCHEN_ACADEMY_MODULES;

  const lines: string[] = [
    '# Academia da Cozinha, Plantação & Sabedoria Financeira — Farofa Suburbana',
    '',
    '> Guia prático de Higienização Natural (POP), Aproveitamento, Germinação, Preparos, Molhos, Nutrição, Sabedoria Financeira e Guia Geral de Plantação (Da Semente à Colheita) com Referências Bíblicas.',
    `> Atualizado em: ${new Date().toLocaleDateString('pt-BR')}`,
    '',
  ];

  modules.forEach((mod) => {
    lines.push(`## ${mod.title}`);
    lines.push(mod.subtitle);
    lines.push('');

    mod.chapters.forEach((chap) => {
      lines.push(`### ${chap.number}. ${chap.title}`);
      lines.push(chap.subtitle);
      lines.push('');

      chap.lessons.forEach((lesson) => {
        lines.push(`**${lesson.title}**`);
        lines.push(lesson.summary);
        if (lesson.naturalMethod) {
          const label =
            mod.id === 'financeiro'
              ? 'Fundamento & Estratégia'
              : mod.id === 'impressora'
                ? 'Análise Prática & Comparativo'
                : mod.id === 'plantacao'
                  ? 'Energia, Solo Vivo & Cultivo Natural'
                  : 'Método Natural Prioritário';
          lines.push(`- **${label}:** ${lesson.naturalMethod}`);
        }
        if (lesson.standardProtocol) {
          const label =
            mod.id === 'financeiro'
              ? 'Protocolo Financeiro & Controle'
              : mod.id === 'impressora'
                ? 'Protocolo Técnico & Blindagem'
                : mod.id === 'plantacao'
                  ? 'Protocolo da Semente à Colheita'
                  : 'Protocolo Padrão (POP)';
          lines.push(`- **${label}:** ${lesson.standardProtocol}`);
        }
        if (lesson.proTip) {
          lines.push(`- **Dica de Ouro:** ${lesson.proTip}`);
        }
        if (lesson.steps && lesson.steps.length > 0) {
          lesson.steps.forEach((st, idx) => {
            lines.push(`  ${idx + 1}. ${st}`);
          });
        }
        if (lesson.safetyNote) {
          lines.push(`- **Atenção / Segurança:** ${lesson.safetyNote}`);
        }
        if (lesson.biblicalRef) {
          lines.push(
            `- **Princípio Bíblico (${lesson.biblicalRef.reference}):** ${lesson.biblicalRef.verse} — *Contexto:* ${lesson.biblicalRef.context}`
          );
        }
        lines.push('');
      });
    });

    if (mod.id === 'higienizacao') {
      lines.push('### Checklist Diário — Protocolo Padrão de Higienização Natural');
      NATURAL_HYGIENE_POP_CHECKLIST.forEach((item) => {
        lines.push(`- [ ] [${item.phase.toUpperCase()} · ${item.methodTag}] ${item.label}`);
      });
      lines.push('');
    }
  });

  return lines.join('\n');
}
