export type SafetyModuleId = 'socorros' | 'alergias' | 'ancestral' | 'farmacia';

export interface SafetyBiblicalRef {
  verse: string;
  quote: string;
  application: string;
}

export interface SafetyUniversalPrinciple {
  tradition: string;
  insight: string;
  practice: string;
}

export interface SafetyLesson {
  id: string;
  title: string;
  summary: string;
  immediateProtocol?: string[];
  naturalWisdom?: string;
  ancestralRoots?: string;
  steps?: string[];
  neverDo?: string[];
  caution?: string;
  biblicalRef?: SafetyBiblicalRef;
  universalPrinciple?: SafetyUniversalPrinciple;
}

export interface SafetyChapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  lessons: SafetyLesson[];
}

export interface SafetyModule {
  id: SafetyModuleId;
  shortLabel: string;
  title: string;
  subtitle: string;
  foundationNote: string;
  chapters: SafetyChapter[];
}

export interface EmergencyNumber {
  code: string;
  service: string;
  whenToCall: string;
}

export const BRAZIL_EMERGENCY_NUMBERS: EmergencyNumber[] = [
  {
    code: '192',
    service: 'SAMU',
    whenToCall: 'Engasgo grave, anafilaxia, corte profundo, desmaio, dor no peito ou queda.',
  },
  {
    code: '193',
    service: 'Bombeiros',
    whenToCall: 'Incêndio com óleo, vazamento de gás GLP, choque elétrico ou acidente de moto.',
  },
  {
    code: '0800 722 6001',
    service: 'CIATox (Anvisa)',
    whenToCall: 'Intoxicação alimentar grave, inalação química ou ingestão acidental.',
  },
];

export const SAFETY_MANUAL_MODULES: SafetyModule[] = [
  /* ==========================================================================
   * MÓDULO 1 — PRIMEIROS SOCORROS (COZINHA, BALCÃO & MOTO)
   * ========================================================================== */
  {
    id: 'socorros',
    shortLabel: 'Primeiros Socorros',
    title: 'Primeiros Socorros na Cozinha & na Rua',
    subtitle: 'Protocolo claro e sem pânico para preservar vidas no pico do trabalho e nas entregas.',
    foundationNote:
      'Preservar a vida vem acima de qualquer pedido. Em qualquer sinal de gravidade (falta de ar, sangramento que não cessa, queimadura extensa, perda de consciência), acione 192 ou 193 imediatamente enquanto aplica os primeiros cuidados.',
    chapters: [
      {
        id: 'soc-cap-1',
        number: 'Capítulo 01',
        title: 'Queimaduras, Cortes & Hemorragias na Cozinha',
        subtitle: 'Ações exatas nos primeiros 60 segundos para evitar sequelas e infecções.',
        lessons: [
          {
            id: 'soc-queimaduras',
            title: 'Queimaduras de Óleo, Vapor, Chapa e Panela de Pressão',
            summary:
              'Ação correta de resfriamento contínuo que interrompe o avanço do calor nas camadas profundas da pele.',
            immediateProtocol: [
              'Afaste imediatamente a vítima da fonte de calor e retire anéis, pulseiras ou relógio antes que o local inche.',
              'Deixe água corrente em temperatura ambiente/fresca (nunca gelada nem gelo) escorrer suavemente sobre a área por 15 a 20 minutos contínuos.',
              'Se houver tecido colado à pele queimada, NÃO arranque — corte ao redor e mantenha úmido até avaliação médica.',
              'Cubra frouxamente com gaze estéril umedecida ou filme plástico limpo sem apertar.',
              'Procure atendimento imediato (192/UPA) se atingir rosto, mãos, pés, articulações, região íntima, se formar bolhas grandes ou for queimadura de 3º grau (pele esbranquiçada/carbonizada).',
            ],
            naturalWisdom:
              'Após avaliação e SOMENTE em queimadura leve de 1º grau (vermelhidão intacta, sem bolhas rompidas e já resfriada por 20 min em água corrente), o gel transparente interno da folha fresca de babosa (Aloe vera, completamente livre da seiva amarela/aloína) ajuda a acalmar a ardência. Nunca aplicar sobre ferida aberta ou bolha estourada.',
            ancestralRoots:
              'A tradição hebraica e do Oriente Antigo (Lucas 10:34) combinava limpeza e proteção da pele ferida com óleos puros, enquanto povos indígenas das Américas e povos africanos já conheciam o gel mucilaginoso da babosa e folhas frescas para acalmar pele íntegra aquecida pelo sol e fogo.',
            neverDo: [
              'NUNCA passe manteiga, margarina, óleo de cozinha, pasta de dente, pó de café, clara de ovo ou farinha (retêm calor e causam infecção grave).',
              'NUNCA coloque gelo direto na queimadura (provoca queimadura térmica pelo frio e necrose tecidual).',
              'NUNCA estoure bolhas — a bolha íntegra é o curativo biológico estéril que protege a pele nova.',
            ],
            biblicalRef: {
              verse: 'Lucas 10:33-34',
              quote:
                'Mas um samaritano, que ia de viagem, chegou ao pé dele e, vendo-o, moveu-se de íntima compaixão; e, aproximando-se, atou-lhe as feridas, aplicando-lhes azeite e vinho.',
              application:
                'A compaixão aprovada pelo Salvador é prática e técnica: parar o que se está fazendo, limpar com critério, proteger a ferida e garantir socorro completo.',
            },
          },
          {
            id: 'soc-cortes',
            title: 'Cortes com Facas, Raladores e Controle de Sangramento',
            summary:
              'Como estancar hemorragia com firmeza e preservar a limpeza sanitária da cozinha.',
            immediateProtocol: [
              'Lave rapidamente o corte leve com água limpa e sabão neutro ao redor da ferida.',
              'Em corte profundo com sangramento vivo, pressione diretamente o local com gaze estéril ou pano limpo dobrado por 10 minutos ininterruptos (sem ficar levantando para "espiar").',
              'Eleve o braço ou mão acima da altura do coração enquanto mantém a compressão firme.',
              'Se o sangue encharcar a gaze, NÃO remova a primeira camada — coloque outra gaze limpa por cima e continue pressionando.',
              'Se o corte for profundo, abrir as bordas, atingir tendão ou não parar de sangrar em 10 min, encaminhe para sutura médica.',
              'Descarte qualquer alimento, tábua ou bancada que tenha tido contato com sangue e sanitize com solução própria antes de retomar a produção.',
            ],
            neverDo: [
              'NUNCA use torniquete em cortes comuns de mão/dedo (risco de perda do membro; torniquete é recurso extremo apenas em hemorragia arterial incontrolável com orientação do 192).',
              'NUNCA coloque pó de café, açúcar ou fumo dentro de corte aberto.',
            ],
            biblicalRef: {
              verse: 'Provérbios 27:12',
              quote:
                'O avisado vê o mal e esconde-se; mas os simples passam e sofrem a pena.',
              application:
                'Faca bem afiada corta com menos força e menos deslize do que faca cega; tábua firme sobre pano úmido e postura consciente previnem 90% dos acidentes.',
            },
          },
        ],
      },
      {
        id: 'soc-cap-2',
        number: 'Capítulo 02',
        title: 'Engasgo, Choque Anafilático, Gás GLP & Acidente de Moto',
        subtitle: 'Procedimentos de salvamento imediato para equipe, clientes e entregadores.',
        lessons: [
          {
            id: 'soc-engasgo',
            title: 'Engasgo Grave (Manobra de Heimlich) & Choque Anafilático',
            summary:
              'Diferenciar tosse eficaz de obstrução total e agir antes que falte oxigênio.',
            immediateProtocol: [
              'Se a pessoa consegue tossir com força e falar: NÃO bata nas costas — incentive-a a continuar tossindo forte.',
              'Se NÃO consegue falar, tossir ou respirar (mãos no pescoço, rosto arroxeado): acione 192 e aplique a Manobra de Heimlich imediatamente.',
              'Heimlich em adultos: posicione-se atrás, abrace a cintura, feche uma mão com o polegar para dentro logo acima do umbigo (abaixo do osso do peito), segure com a outra mão e faça compressões firmes para dentro e para cima (em "J") até expelir o objeto.',
              'Em gestantes ou pessoas muito obesas: faça as compressões no centro do osso do peito (esterno), nunca sobre a barriga.',
              'Em bebês (menores de 1 ano): apoie de bruços no antebraço com a cabeça mais baixa que o corpo e dê 5 tapas firmes entre as escápulas; vire de barriga para cima e faça 5 compressões com 2 dedos no centro do peito. Alterne até desobstruir.',
              'Anafilaxia (inchaço súbito de lábios/língua, falta de ar, chiado, placas vermelhas, tontura após comer): ligue 192 na hora, deite a pessoa com pernas elevadas (ou sentada se tiver falta de ar) e verifique se porta caneta de adrenalina (EpiPen).',
            ],
            biblicalRef: {
              verse: 'Provérbios 24:11',
              quote:
                'Livra os que estão destinados à morte, e salva os que são levados para a matança, se os puderes retirar.',
              application:
                'Saber executar uma manobra simples com calma transforma qualquer pessoa da cozinha em instrumento de preservação da vida.',
            },
          },
          {
            id: 'soc-gas-eletrico-moto',
            title: 'Choque Elétrico, Fogo em Óleo, Vazamento de Gás & Moto na Rua',
            summary:
              'Regras de ouro para evitar que quem socorre se torne a segunda vítima.',
            immediateProtocol: [
              'Fogo em panela de óleo: NUNCA jogue água (a água explode o óleo em chamas). Desligue o fogo/registro de gás e abafe a panela com tampa metálica ou pano bem úmido (torcido, sem pingar).',
              'Vazamento de gás GLP: NÃO acenda nem apague interruptores de luz, não use celular no ambiente, abra portas e janelas, feche o registro do botijão se seguro, evacue o local e ligue 193 de fora.',
              'Choque elétrico: NUNCA toque na vítima ainda energizada. Desligue o disjuntor geral ou afaste o fio com material totalmente seco e isolante (cabo de madeira seca) antes de socorrer.',
              'Acidente com entregador de moto: sinalize a via para evitar atropelamento, ligue 192/193, mantenha o motoboy calmo e imóvel, e NUNCA retire o capacete (risco de lesão na coluna cervical) nem ofereça água/alimentos até chegada do resgate.',
            ],
            caution:
              'Em toda cozinha comercial, mantenha o extintor adequado (classe K/BC) revisado, registro de gás de fácil acesso e caixa básica de primeiros socorros (gaze estéril, soro fisiológico 0,9%, esparadrapo, luvas descartáveis e tesoura limpa).',
            biblicalRef: {
              verse: 'Deuteronômio 22:8',
              quote:
                'Quando edificares uma casa nova, farás um parapeito no teu telhado, para que não ponhas culpa de sangue na tua casa, se alguém de alguma maneira cair dela.',
              application:
                'A Lei dada aos hebreus já ensinava segurança estrutural preventiva: proteger o ambiente de trabalho é dever moral diante de Deus e do próximo.',
            },
          },
        ],
      },
    ],
  },

  /* ==========================================================================
   * MÓDULO 2 — RESTRIÇÕES ALIMENTARES, ALERGIAS & CONTAMINAÇÃO CRUZADA
   * ========================================================================== */
  {
    id: 'alergias',
    shortLabel: 'Alergias & Restrições',
    title: 'Restrições Alimentares, Alergias & Contaminação Cruzada',
    subtitle: 'Rigor absoluto para nunca colocar em risco um cliente sensível, celíaco ou alérgico.',
    foundationNote:
      'Na dúvida sobre um ingrediente ou traço de alérgeno, diga a verdade ao cliente. Transparência protege a vida e constrói confiança inabalável.',
    chapters: [
      {
        id: 'ale-cap-1',
        number: 'Capítulo 01',
        title: 'Alergia, Doença Celíaca e Intolerância: Entenda a Diferença',
        subtitle: 'Cada reação exige um nível diferente de cuidado na linha de montagem.',
        lessons: [
          {
            id: 'ale-diferenca',
            title: 'Os 3 Níveis de Sensibilidade Alimentar',
            summary:
              'Por que um "pouquinho" pode causar desconforto num intolerante, mas pode ser fatal num alérgico grave.',
            steps: [
              'Alergia Alimentar (mediada por IgE): reação do sistema imune. Mesmo traços invisíveis (óleo usado antes para peixe, colher usada em creme de leite, poeira de amendoim/trigo) podem desencadear urticária, inchaço de glote e choque anafilático em minutos.',
              'Doença Celíaca (autoimune ao glúten — trigo, cevada, centeio): não é "frescura" nem simples intolerância. Pequenas migalhas de farinha de rosca ou macarrão inflamam as vilosidades intestinais e causam danos reais mesmo sem sintoma imediato.',
              'Intolerância Alimentar (ex.: lactose, excesso de alho/cebola/feijão — FODMAPs): dificuldade enzimática/digestiva que gera gases, dor abdominal, refluxo ou diarreia. Requer respeito rigoroso à observação do cliente (ex.: "sem feijão", "sem queijo", "sem cebola").',
            ],
            ancestralRoots:
              'Na culinária tradicional indígena e afro-brasileira de raiz, a base do prato é naturalmente livre de trigo e laticínios industriais: arroz, feijão, mandioca, farinha de mandioca pura, milho crioulo, inhame, carnes limpas e folhas — comida verdadeira que alimenta quase todos os públicos com segurança.',
            biblicalRef: {
              verse: 'Levítico 11:47',
              quote:
                'Para fazer diferença entre o imundo e o limpo; e entre os animais que se podem comer e os animais que se não podem comer.',
              application:
                'O povo hebreu foi instruído ao discernimento alimentar rigoroso. Separar ingredientes com consciência e respeito às restrições de cada cliente honra esse mesmo princípio de cuidado.',
            },
          },
          {
            id: 'ale-mapa-cardapio',
            title: 'Mapa dos Principais Alérgenos na Nossa Cozinha',
            summary:
              'Onde cada alérgeno costuma estar escondido nos preparos do dia a dia.',
            steps: [
              'Glúten (trigo): farinha de trigo e farinha de rosca (empanados, milanesa, parmegiana), macarrão comum, molho shoyu tradicional e alguns caldos/temperos prontos.',
              'Leite e derivados (caseína/lactose): queijo muçarela da parmegiana, creme de leite e manteiga do strogonoff, purê de batata com leite/manteiga.',
              'Ovo: bife à cavalo, omeletes, maionese e empanamento (banho de ovo antes da farinha).',
              'Peixe e frutos do mar: filé de peixe empanado/frito e o ÓLEO DE FRITURA compartilhado (jamais fritar batata ou frango no óleo de peixe se houver cliente alérgico a peixe!).',
              'Soja, amendoim e castanhas: óleo de soja refinado, molho shoyu, paçocas, farofas prontas industrializadas e amendoim em sobremesas.',
            ],
            caution:
              'Sempre leia o rótulo completo de temperos, molhos e farofas comprados prontos. O ideal na Farofa Suburbana é produzir temperos frescos e naturais na própria cozinha, eliminando aditivos ocultos (glutamato, corantes, conservantes e traços desconhecidos).',
          },
        ],
      },
      {
        id: 'ale-cap-2',
        number: 'Capítulo 02',
        title: 'Protocolo de Contaminação Cruzada Zero na Linha de Montagem',
        subtitle: 'Passos práticos para atender pedidos com restrição sem erro no pico.',
        lessons: [
          {
            id: 'ale-protocolo',
            title: 'Checklist de Preparo Seguro para Pedidos com Restrição',
            summary:
              'Da leitura da comanda até o fechamento da embalagem retangular com identificação clara.',
            steps: [
              'Destaque na comanda 80mm e em voz alta para a cozinha: "ATENÇÃO ALERGIA / RESTRIÇÃO".',
              'Lave as mãos com água e sabão (álcool gel sozinho NÃO remove proteínas alergênicas!).',
              'Use frigideira/panela, tábua, faca e pegador recém-lavados com água quente e sabão.',
              'Prepare o prato com restrição em área limpa e em óleo novo/separado — nunca apenas "tire o queijo ou o macarrão de cima".',
              'Feche imediatamente a embalagem e marque por fora o nome do cliente e a observação (ex.: "SEM GLÚTEN / SEM LACTOSE — PREPARO SEPARADO").',
              'Se a cozinha compartilhar ambiente com farinha de trigo voando no ar ou chapa única, avise honestamente o cliente celíaco/anafilático sobre possível traço ambiental.',
            ],
            neverDo: [
              'NUNCA retire o ingrediente alérgeno com garfo depois de pronto achando que "já resolveu" — os traços permanecem no alimento.',
              'NUNCA chute ou diga "acho que não tem" diante de uma pergunta sobre alergia. Confira sempre.',
            ],
            biblicalRef: {
              verse: 'Romanos 14:15',
              quote:
                'Não destruas por causa da tua comida aquele por quem Cristo morreu.',
              application:
                'Servir alimento é ato sagrado de responsabilidade. Nunca negligenciar a restrição de quem confia sua saúde às nossas mãos.',
            },
          },
        ],
      },
    ],
  },

  /* ==========================================================================
   * MÓDULO 3 — CURA NATURAL, ALIMENTOS VIVOS & SABEDORIA ANCESTRAL
   * ========================================================================== */
  {
    id: 'ancestral',
    shortLabel: 'Cura & Raízes',
    title: 'Restauração Natural & Sabedoria Ancestral dos Povos',
    subtitle: 'O alimento vivo como instrumento de desinflamação, vitalidade e verdade acima da indústria ultraprocessada.',
    foundationNote:
      'Compromisso com a verdade plena: a alimentação viva, limpa e ancestral transforma o terreno biológico e apoia profundamente a prevenção e a reversão metabólica de quadros crônicos (como resistência à insulina, inflamação crônica, sobrepeso e hipertensão leve). Em doenças diagnosticadas, una sempre essa sabedoria ao acompanhamento médico e exames — nunca suspenda remédios prescritos por conta própria.',
    chapters: [
      {
        id: 'anc-cap-0',
        number: 'Capítulo 00',
        title: 'A Pedra Fundamental: Palavras que Dão Luz ao Entendimento do Salvador',
        subtitle:
          'O alicerce eterno que sustenta toda sabedoria verdadeira, toda obra justa e a partilha do pão físico e do Pão da Palavra.',
        lessons: [
          {
            id: 'anc-pedra-fundamental-salvador',
            title: 'As 7 Palavras-Chave que Iluminam a Pedra Fundamental (Do Hebraico e Grego às Escrituras)',
            summary:
              'Na arquitetura antiga, a Pedra Fundamental (ou Pedra Angular) era o primeiro bloco — perfeitamente esquadrejado, provado e inabalável — que determinava o prumo, o nível e a firmeza de todo o edifício. Nas Escrituras, essas palavras apontam diretamente para o Salvador.',
            naturalWisdom:
              '1. Even Pinnah / Rosh Pinnah (Hebraico) · Akrogōniaios (Grego) — "Pedra Angular / Cabeça de Esquina":\nÉ a pedra principal que une duas paredes e define o alinhamento exato de toda a construção (Salmos 118:22; Efésios 2:20). Tudo o que está fora do alinhamento com o Salvador entorta; o que se apoia n’Ele permanece de pé.\n\n2. Even Bochan (Hebraico) — "Pedra Provada, Preciosa e Firme":\nEm Isaías 28:16, Deus declara: "Eis que assentei em Sião uma pedra, uma pedra já provada, pedra preciosa de esquina, que está bem firme e fundada; aquele que crer não se apresse (não fugirá em pânico)". Quem edifica na pressa sem base desaba; quem se firma na Pedra Provada anda em paz.\n\n3. Tzur (Hebraico) · Petra (Grego) — "A Rocha Eterna / Rocha Maciça":\nDiferente de pedrinhas soltas (petros), Petra é o maciço rochoso profundo debaixo da terra (Mateus 7:24-27; 1 Coríntios 10:4). Quando vêm a chuva, os rios e os ventos — crises, provações, apertos financeiros — a casa sobre a Rocha não cai.\n\n4. Yesod (Hebraico) · Themelios (Grego) — "Fundamento / Alicerce Único":\n"Porque ninguém pode pôr outro fundamento além do que já está posto, o qual é Jesus Cristo" (1 Coríntios 3:11). O fundamento não aparece para exibir vaidade, mas sustenta todo o peso da vida e do trabalho.\n\n5. Lithos Zōn (Grego) — "Pedra Viva":\nEm 1 Pedro 2:4-6, o Salvador não é pedra morta de monumento, mas Pedra Viva — rejeitada pelos homens que buscam aparência, porém eleita e preciosa diante de Deus, transformando também os que se achegam a Ele em pedras vivas.\n\n6. Davar (Hebraico) · Logos (Grego) — "A Palavra / O Verbo":\nEm hebraico, Davar significa ao mesmo tempo "palavra" e "fato real". O Salvador é o Logos vivo (João 1:1,14) — a Verdade que dá sentido, ordem e luz à criação.\n\n7. Emet (Hebraico) · Alētheia (Grego) — "Verdade Firme / O que Não se Esconde":\nEmet vem da mesma raiz de "Amém" (firmeza, fidelidade, sustentação). Alētheia significa literalmente "desvelamento" — tirar o véu da ilusão. Conhecer a Verdade liberta porque remove o engano e firma os pés sobre o real.',
            ancestralRoots:
              'Desde os construtores de Israel até os apóstolos, ninguém erguia uma casa, um templo ou um negócio duradouro sem primeiro escolher, testar e assentar a Pedra Fundamental. A palavra "fundamento" em português preserva essa mesma raiz: só tem fundamento aquilo que se sustenta quando a tempestade chega.',
            steps: [
              'Antes de erguer qualquer projeto, acordo ou rotina de trabalho, verifique o prumo pela Pedra Fundamental: há verdade, justiça, amor ao próximo e ausência de engano?',
              'Medite diariamente em 1 das 7 palavras-chave e nos versículos correspondentes (Is 28:16; Sl 118:22; Mt 7:24-27; Ef 2:20; 1Co 3:11; 1Pe 2:4-8) para firmar decisões sob pressão.',
              'Compartilhe esta mensagem de luz com quem está construindo sua casa, sua família ou seu sustento — uma palavra verdadeira pode reerguer alguém hoje.',
            ],
            biblicalRef: {
              verse: 'Isaías 28:16 · Salmos 118:22 · 1 Coríntios 3:11 · 1 Pedro 2:4-6',
              quote:
                'Eis que assentei em Sião uma pedra, uma pedra já provada, pedra preciosa de esquina, que está bem firme e fundada; aquele que crer não se apresse.',
              application:
                'O Salvador é a Pedra Fundamental viva: alicerce imutável para a alma, prumo ético para o trabalho e refúgio inabalável nas tempestades.',
            },
          },
          {
            id: 'anc-nem-so-de-pao-luz-conhecimento',
            title: 'Nem Só de Pão: A Palavra que Liberta, o Conhecimento que Salva & o Pão Compartilhado',
            summary:
              'Unindo o alimento honesto da mesa com o Pão Vivo da Palavra: por que examinar as Escrituras, buscar conhecimento verdadeiro e repartir luz transformam vidas.',
            naturalWisdom:
              'Quatro declarações eternas das Escrituras formam um caminho completo para quem serve o pão diário e deseja levar luz ao mundo:\n\n1. "Nem só de pão viverá o homem, mas de toda palavra que sai da boca de Deus" (Deuteronômio 8:3 · Mateus 4:4):\nO pão físico sustenta o corpo por algumas horas; a Palavra viva sustenta a consciência, a dignidade, o caráter e a eternidade. Um bom alimento honra o corpo; a Palavra honra a alma.\n\n2. "Examinais as Escrituras, porque vós cuidais ter nelas a vida eterna, e são elas que de mim testificam" (João 5:39):\nA fé verdadeira não pede cegueira nem preguiça mental — o próprio Salvador convida a examinar, investigar, perguntar e conferir na fonte original com sinceridade.\n\n3. "O meu povo foi destruído, porque lhe faltou o conhecimento" (Oséias 4:6):\nA falta de conhecimento aprisiona na saúde (comer veneno achando que é comida), nas finanças (dívidas e enganos) e no espírito (crendices e medo). Compartilhar conhecimento verdadeiro é ato concreto de amor e proteção.\n\n4. "E conhecereis a verdade, e a verdade vos libertará" (João 8:32) · "Eu sou o Pão da Vida" (João 6:35):\nQuando a verdade entra, o medo sai, a mentira perde força e o pão repartido deixa de ser apenas comércio: torna-se serviço de luz para a comunidade.',
            steps: [
              'Use o botão "Compartilhar" ao lado de qualquer texto de sabedoria neste app para enviar uma mensagem de luz no WhatsApp de amigos, família ou clientes.',
              'Una sempre dois cuidados no dia a dia: oferecer o melhor pão físico (comida limpa, fresca e honesta) e manter a mente alimentada pela Palavra e pelo estudo contínuo.',
              'Examine tudo com espírito sereno e crítico (1 Tessalonicenses 5:21): retenha o que é bom, verdadeiro e comprovado, e reparta sem egoísmo.',
            ],
            biblicalRef: {
              verse: 'Mateus 4:4 · João 5:39 · João 8:32 · Oséias 4:6',
              quote:
                'Nem só de pão viverá o homem, mas de toda a palavra que sai da boca de Deus... E conhecereis a verdade, e a verdade vos libertará.',
              application:
                'Repartir comida honesta nutre o corpo; repartir luz e conhecimento verdadeiro liberta mentes e abençoa gerações.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-1',
        number: 'Capítulo 01',
        title: 'Os 6 Pilares Ancestrais da Alimentação que Restaura',
        subtitle:
          'Convergência real entre as Escrituras, Hebreus, Povos Indígenas, África/Quilombos, Tradição Etíope, Tradição Japonesa e Sabedoria Oriental.',
        lessons: [
          {
            id: 'anc-biblico-hebraico',
            title: 'Sabedoria Bíblica & Tradição Hebraica (O Plano Original)',
            summary:
              'O alimento criado por Deus — sementes, folhas, frutos, raízes, azeite puro e descanso digestivo — restaurando corpo, mente e espírito.',
            naturalWisdom:
              'Desde Gênesis 1:29 até Ezequiel 47:12, a Escritura revela uma lei biológica simples e profunda: o fruto nutre e a folha/erva restaura. A tradição dos hebreus integrava alimentos densos em polifenóis e minerais (azeite extravirgem prensado a frio, alho, cebola, romã, figo, lentilha, cevada, amêndoas, mel puro cru, cominho, coentro, endro e canela) com ritmos de descanso (Shabat e jejum consciente), permitindo que o corpo ative limpeza celular (autofagia) em vez de viver em inflamação contínua.',
            ancestralRoots:
              'Referências bíblicas diretas de cura e vitalidade: em Daniel 1:12-15, legumes, sementes e água produziram mais vigor e lucidez do que os banquetes pesados da Babilônia; em Isaías 38:21, a pasta de figos foi usada na restauração de Ezequias; em Provérbios 17:22, o estado emocional elevado ("coração alegre") age como remédio biológico real sobre o sistema imunológico e hormonal.',
            steps: [
              'Troque óleos refinados inflamatórios (soja/milho/canola ultra-aquecidos) por azeite extravirgem, banha pura artesanal ou óleo de coco sem refino.',
              'Pratique janelas de descanso digestivo noturno (jantar leve cedo, dando 12h a 14h de repouso ao estômago e fígado durante a noite).',
              'Abençoe e coma em paz, mastigando devagar — comer sob raiva ou pressa bloqueia a digestão vagal e eleva o cortisol.',
            ],
            biblicalRef: {
              verse: 'Ezequiel 47:12',
              quote:
                'E o seu fruto servirá de alimento, e a sua folha, de remédio.',
              application:
                'A criação de Deus não é acidental: frutas, hortaliças, raízes, ervas e temperos naturais carregam compostos bioativos desenhados para sustentar e restaurar o organismo humano.',
            },
          },
          {
            id: 'anc-indigena',
            title: 'Sabedoria Indígena (Pindorama & Floresta Viva)',
            summary:
              'Raízes, sementes, folhas nativas e fermentação natural que sustentam imunidade e energia limpa.',
            naturalWisdom:
              'Os povos originários do Brasil construíram uma farmácia viva completa a partir da biodiversidade local: mandioca e sua fermentação natural (puba/tucupi), urucum rico em bixina (antioxidante protetor celular no lugar de corantes artificiais), açaí puro sem xarope de glicose (antocianinas anti-inflamatórias), erva-baleeira (Cordia verbenacea, referência brasileira contra dores musculares e articulares), folha de goiabeira (adstringente intestinal), caju e acerola (vitamina C viva), ora-pro-nóbis, taioba e caruru (proteína vegetal, ferro e cálcio de altíssima biodisponibilidade).',
            steps: [
              'Substitua colorau adulterado com fubá e corante por urucum puro em semente ou pó verdadeiro refogado no azeite/gordura boa.',
              'Inclua folhas nativas e rústicas (taioba bem cozida, ora-pro-nóbis, couve, beldroega) no refogado diário para elevar ferro, magnésio e fibras prebióticas.',
              'Valorize a raiz da mandioca cozida ou farinha de mandioca artesanal (sem excesso de fritura) como energia limpa e livre de glúten.',
            ],
            biblicalRef: {
              verse: 'Salmos 104:14',
              quote:
                'Fazes crescer a erva para o gado, e a verdura para o serviço do homem, para fazer sair da terra o pão.',
              application:
                'Honrar o que brota da nossa própria terra (raízes, folhas e frutos nativos) entrega alimento mais fresco, mais barato e com energia vital muito superior aos pacotes industriais.',
            },
          },
          {
            id: 'anc-africana-negro',
            title: 'Sabedoria Africana, Quilombola & do Povo Negro',
            summary:
              'Alimentos de resistência, proteção estomacal, força sanguínea e inteligência culinária ancestral.',
            naturalWisdom:
              'A matriz africana e a sabedoria preservada pelo povo negro escravizado e pelos quilombos no Brasil transformaram ingredientes simples em verdadeiros escudos de saúde: o quiabo (cuja mucilagem protege a mucosa gástrica e desacelera a absorção de açúcar no sangue), o inhame e o cará (fortalecedores da imunidade e do equilíbrio sanguíneo), o hibisco/vinagreira (auxílio real na regulação da pressão arterial e diurese suave), o gengibre, a pimenta-da-costa/malagueta (termogênese e circulação), folhas verde-escuras refogadas (couve, bertalha, espinafre), o feijão-fradinho, o gergelim (cálcio natural) e os caldos longos de ossos com tutano e ervas (colágeno, glicina e minerais para articulações e intestino).',
            steps: [
              'Prepare o quiabo cortado em fogo seco com gotas de limão ou em ensopados vivos — a mucilagem é ouro puro para quem sofre com gastrite e picos de glicemia.',
              'Use inhame cozido em purês, caldos ou acompanhamentos para energia estável sem pico inflamatório.',
              'Resgate os caldos de ossos cozidos lentamente com louro, alho, cebola, salsão e gotas de vinagre de maçã (extrai minerais do osso) como base nutritiva real.',
            ],
            biblicalRef: {
              verse: 'Provérbios 31:15-17',
              quote:
                'E ainda de noite se levanta, e dá mantimento à sua casa... Cinge os seus lombos de força, e fortalece os seus braços.',
              application:
                'A culinária de resistência do povo negro prova que comida simples, de panela real e tempero vivo constrói corpos fortes, mentes firmes e dignidade.',
            },
          },
          {
            id: 'anc-japonesa',
            title: 'Sabedoria Japonesa (Okinawa, Fermentados & Hara Hachi Bu)',
            summary:
              'O segredo da longevidade lúcida: moderação, fermentação viva e harmonia digestiva.',
            naturalWisdom:
              'A cultura alimentar tradicional japonesa (Washoku e longevidade de Okinawa) combina três leis que previnem doenças crônicas na raiz: (1) Hara Hachi Bu — comer até 80% da capacidade do estômago, evitando sobrecarga pancreática e inflamação pós-prandial; (2) Fermentados vivos diários (missô não fervido, conservas probióticas naturais, natto) que mantêm a microbiota intestinal forte e silenciam a inflamação sistêmica; (3) Equilíbrio de sabores e enzimas digestivas — gengibre fresco, nabo daikon ralado (rico em enzimas que facilitam a digestão de gorduras e proteínas), chá verde puro (catequinas antioxidantes), gergelim preto e batata-doce roxa.',
            steps: [
              'Respeite a saciedade consciente (80%): o cérebro leva cerca de 15 a 20 minutos para registrar que o corpo já foi nutrido.',
              'Adicione um toque ácido/fermentado natural à refeição (vinagrete natural, chucrute caseiro, conservas lactofermentadas ou gotas de limão) para facilitar a digestão das carnes.',
              'Se usar chá verde ou ervas ricas em polifenóis, faça infusão em água quente (75°C–80°C), nunca fervendo as folhas por minutos, preservando os antioxidantes.',
            ],
            biblicalRef: {
              verse: 'Provérbios 25:16',
              quote:
                'Achaste mel? Come só o que te basta; para que porventura não te fartes dele, e o venhas a vomitar.',
              application:
                'Tanto a Escritura quanto o princípio japonês Hara Hachi Bu ensinam a mesma verdade superior: a medida certa nutre e ilumina; o excesso adoece até o que é bom.',
            },
          },
          {
            id: 'anc-etiope',
            title: 'Sabedoria Etíope (Tradição Tewahedo, Teff/Injera & Cerimônia Buna)',
            summary:
              'Uma das raízes espirituais e alimentares mais antigas do mundo: fermentação viva de 72 horas, especiarias sagradas, jejum consciente e hospitalidade de aliança.',
            naturalWisdom:
              'A Etiópia (Cuxe nas Escrituras) preservou por milênios uma síntese rara entre espiritualidade elevada e comida viva: (1) Teff e Injera — grão minúsculo naturalmente sem glúten, riquíssimo em ferro, cálcio e amido resistente, fermentado naturalmente por 48h a 72h com leveduras vivas, eliminando fitatos e fortalecendo a microbiota intestinal; (2) Especiarias funcionais inteiras (Berbere, cardamomo etíope korarima, feno-grego, nigella/cominho-preto, gengibre, alho e cúrcuma) que aquecem a circulação e combatem inflamação silenciosa; (3) Disciplina do Jejum (Tsom) — ciclos periódicos de alimentação simples à base de grãos, lentilhas, raízes e folhas (sem excessos pesados) que limpam o organismo e afinam a clareza espiritual.',
            ancestralRoots:
              'Na tradição etíope Tewahedo, o ato de repartir o alimento no mesmo prato (Gursha — oferecer o primeiro bocado com a própria mão em sinal de honra) e a Cerimônia do Café (Buna — torrar o grão na hora, respirar o aroma em gratidão e servir com paz) ensinam que comer nunca é ato mecânico: é comunhão, presença e respeito à vida dada por Deus.',
            steps: [
              'Resgate a fermentação natural de grãos e massas (ou demolho longo com gotas de limão) para transformar carboidratos em alimento leve, mineralizado e amigo do intestino.',
              'Use feno-grego, gengibre, cardamomo, cominho e páprica/urucum frescos em caldos e ensopados de lentilha, feijão e carnes de panela para elevar termogênese e sabor sem químicos industriais.',
              'Pratique o espírito da Cerimônia Buna no cotidiano: sente-se em paz, agradeça ao Criador antes de comer e transforme a mesa em lugar de alta vibração e verdade.',
            ],
            biblicalRef: {
              verse: '1 Reis 10:1-9 · Atos 8:27-38',
              quote:
                'Ouvindo a rainha de Sabá a fama de Salomão... veio prová-lo com questões difíceis... Bendito seja o Senhor teu Deus!',
              application:
                'Da busca da Rainha de Sabá pela sabedoria até a fé pronta do etíope em Atos 8 (e Salmo 68:31), a tradição etíope ensina sede genuína pela verdade, disciplina do corpo e reverência viva ao Salvador.',
            },
          },
          {
            id: 'anc-oriental',
            title: 'Sabedoria Oriental (Equilíbrio Térmico Yang Sheng, Fogo Digestivo & Silêncio)',
            summary:
              'Harmonia térmica dos alimentos, proteção do fogo digestivo, respiração calma e discernimento espiritual aprovado pela Palavra.',
            naturalWisdom:
              'As antigas escolas orientais de cuidado com a vida — como o Yang Sheng (cultivo da vitalidade na tradição chinesa) e os princípios clássicos de digestão viva (Agni / fogo digestivo) — convergem em leis fisiológicas reais que a ciência moderna confirma: (1) Natureza térmica do alimento: priorizar alimentos mornos, cozidos, caldos nutritivos, raízes e especiarias suaves (gengibre, canela verdadeira, erva-doce, cardamomo) protege a mucosa gástrica e as enzimas, enquanto excesso de gelo, bebidas geladas durante o almoço e ultraprocessados enfraquece a digestão e gera fadiga; (2) Harmonia dos 5 sabores naturais (doce natural das raízes, ácido cítrico, amargo das folhas, picante suave das especiarias e salgado mineral) para nutrir sem vícios; (3) Respiração lenta, postura ereta e silêncio interior reduzindo inflamação nervosa e elevando a lucidez.',
            ancestralRoots:
              'Do ritual contemplativo do chá (Chanoyu — presença plena em cada gesto simples) ao cultivo do domínio próprio e da serenidade antes de agir, a sabedoria oriental valoriza constância, simplicidade e ausência de ansiedade — sempre filtrados pelo discernimento em Cristo.',
            steps: [
              'Evite líquidos gelados junto da refeição principal: prefira água em temperatura ambiente ou um chá morno digestivo (gengibre suave, hortelã ou erva-doce) 30 minutos depois de comer.',
              'Inclua todos os dias ao menos uma folha amarga (rúcula, chicória, almeirão, couve ou dente-de-leão) para apoiar fígado, bile e limpeza metabólica natural.',
              'Antes de começar o turno ou tomar decisões importantes, faça 6 respirações nasais lentas em silêncio e oração — corpo calmo digere melhor, trabalha com precisão e não erra por impulso.',
            ],
            biblicalRef: {
              verse: '1 Tessalonicenses 5:21 · Salmos 46:10',
              quote:
                'Examinai tudo. Retende o bem. / Aquietai-vos, e sabei que eu sou Deus.',
              application:
                'O discernimento espiritual aprovado pelo Salvador não teme o conhecimento verdadeiro: examina toda sabedoria dos povos à luz da Verdade, retém o que honra o corpo criado por Deus e descarta qualquer ilusão.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-2',
        number: 'Capítulo 02',
        title: 'Apoio Nutricional Natural em Condições Crônicas Comuns',
        subtitle: 'Como desinflamar o terreno biológico através de comida de verdade, ervas e hábitos limpos.',
        lessons: [
          {
            id: 'anc-pressao-glicemia',
            title: 'Pressão Alta, Resistência à Insulina & Saúde Cardiovascular',
            summary:
              'Reduzir a sobrecarga inflamatória de açúcar refinado, excesso de sódio industrial e óleos degradados.',
            naturalWisdom:
              'A maioria dos quadros metabólicos crônicos é alimentada diariamente por 3 gatilhos industriais: excesso de farinha/açúcar refinado, óleos vegetais refinados reutilizados e sal refinado sem minerais somado a aditivos químicos. A resposta restauradora da natureza atua em frentes complementares:',
            steps: [
              'Pressão e circulação: alho cru/levemente aquecido (alicina vasodilatadora), beterraba (nitratos naturais que geram óxido nítrico), chá de hibisco (vinagreira africana), folhas verdes ricas em potássio/magnésio, azeite extravirgem e redução de embutidos/temperos prontos.',
              'Glicemia e pâncreas: começar a refeição pelas fibras/salada verde + 1 colher de chá de vinagre de maçã orgânico diluído em água antes de refeições ricas em carboidrato (reduz o pico glicêmico), quiabo, canela-do-ceilão verdadeira, folhas amargas (jiló, chicória, almeirão) e feijão bem demolhado.',
              'Troca inteligente do sal: usar menos sal, preferindo sal marinho integral não refinado somado a ervas frescas (orégano, alecrim, manjericão, tomilho, limão, alho e cebola) que dão sabor real sem reter líquidos.',
            ],
            caution:
              'Quem usa remédio para pressão ou diabetes deve monitorar aferições e glicemia junto ao médico ao melhorar a alimentação, pois a necessidade de dose pode mudar e causar queda brusca (hipotensão/hipoglicemia) se não for acompanhada.',
            biblicalRef: {
              verse: '3 João 1:2',
              quote:
                'Amado, desejo que te vá bem em todas as coisas, e que tenhas saúde, assim como bem vai a tua alma.',
              application:
                'Saúde integral une espírito em paz, mente lúcida e corpo cuidado com disciplina diária — nada de atalhos ilusórios, mas constância na verdade.',
            },
          },
          {
            id: 'anc-estomago-articulacoes-mente',
            title: 'Estômago, Intestino, Fígado, Articulações & Mente Serena',
            summary:
              'Combinações naturais para reconstruir mucosa digestiva, aliviar inflamações e elevar clareza mental.',
            steps: [
              'Estômago & Gastrite: suco fresco de couve crua com água (vitamina U cicatrizante da mucosa), chá morno de espinheira-santa (planta nativa brasileira), quiabo cozido, caldo de ossos morno e evitar líquidos gelados/refrigerantes durante as refeições.',
              'Fígado & Digestão pesada: água morna com limão ao acordar, folhas amargas (dente-de-leão, rúcula, jiló, chicória), cúrcuma com pimenta-do-reino, alcachofra e corte total de frituras velhas e excesso de frutose industrial.',
              'Articulações & Dores inflamatórias: cúrcuma/açafrão-da-terra + pimenta-do-reino + gordura boa, gengibre fresco ralado, erva-baleeira (uso tópico ou chá orientado), peixes ricos em ômega-3 (sardinha fresca) e semente de linhaça/chia triturada na hora.',
              'Mente, Sono & Alta Vibração: reduzir telas e cafeína após 15h, chá de erva-cidreira verdadeira (Melissa officinalis), camomila ou folha de maracujá à noite, sementes de abóbora e folhas escuras (magnésio), exposição ao sol da manhã (vitamina D e ritmo circadiano) e respiração profunda com oração/gratidão.',
            ],
            biblicalRef: {
              verse: 'Provérbios 17:22',
              quote:
                'O coração alegre serve de bom remédio, mas o espírito abatido virá a secar os ossos.',
              application:
                'O estado interior governa a bioquímica do corpo. Cultivar perdão, gratidão, verdade e alta vibração espiritual potencializa cada alimento vivo colocado na mesa.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-3',
        number: 'Capítulo 03',
        title: 'Vírus, Infecções, Inflamações & Cicatrização Natural de Cortes e Feridas',
        subtitle:
          'Fortalecimento imunológico, resposta natural a agentes infecciosos e cuidado consciente de ferimentos sob a luz das Escrituras e das tradições universais.',
        lessons: [
          {
            id: 'anc-virus-infeccoes',
            title: 'Vírus, Infecções Respiratórias, Garganta, Urinárias & Imunidade Viva',
            summary:
              'Como apoiar as defesas naturais do organismo contra vírus, bactérias e fungos sem negligenciar sinais que exigem avaliação médica.',
            naturalWisdom:
              'Na visão biológica e ancestral, o terreno do corpo importa tanto quanto o micróbio: excesso de açúcar derruba a resposta dos glóbulos brancos por horas, enquanto sono profundo, hidratação morna e compostos vegetais antimicrobianos fortalecem a linha de frente. Alho cru descansado 10 minutos (alicina), própolis verde/marrom, gengibre fresco, mel cru puro (para maiores de 1 ano), limão, açafrão-da-terra, tomilho, orégano, guaco, poejo, folha de pitanga, equinácea e sabugueiro (tradição nórdica e europeia) atuam em sinergia reduzindo carga inflamatória, fluidificando secreções e apoiando a recuperação.',
            ancestralRoots:
              'A medicina hebraica e árabe (Unani) unia mel puro, cominho-preto (Nigella sativa), alho, cebola e repouso; os povos indígenas brasileiros usavam óleo-resina de copaíba, aroeira, guaco e ipê-roxo; a tradição nórdica preservava infusões de sabugueiro (Sambucus), tomilho e pinheiro para os invernos rigorosos; e a tradição chinesa/indiana combinava gengibre, canela, alcaçuz suave e caldos quentes para expulsar o frio e restaurar o vigor.',
            steps: [
              'Gripes, resfriados e viroses leves: hidratação abundante morna (água, caldo de legumes/ossos com alho, cebola e gengibre), chá de guaco ou tomilho com limão e própolis, repouso real e corte imediato de açúcar, frituras e bebidas geladas.',
              'Dor de garganta e amígdalas: gargarejo 3x ao dia com água morna + 1/2 colher de chá de sal marinho ou infusão morna de sálvia, romã (casca em decocção) ou tanchagem; mel puro com 3 a 5 gotas de própolis fora das refeições.',
              'Infecções fúngicas e equilíbrio microbiano: reduzir açúcares e farinhas refinadas (que alimentam fungos), fortalecer flora com fermentados naturais e usar alho, orégano, óleo de coco puro (ácido láurico/caprílico) e higiene seca rigorosa na pele.',
              'Apoio nas vias urinárias (desconforto inicial leve): dobrar a ingestão de água pura, chá de quebra-pedra, cabelo de milho ou folha de abacateiro e hibisco/cranberry sem açúcar — se houver febre, dor lombar ou ardor persistente por mais de 24h, fazer exame de urina e buscar médico imediatamente.',
            ],
            neverDo: [
              'NUNCA tente tratar pneumonia, febre alta persistente (> 38,5°C por mais de 48h), falta de ar, infecção renal (dor nas costas com febre), infecção com pus espalhando-se ou rigidez na nuca apenas com chás — procure pronto atendimento imediatamente.',
              'NUNCA suspenda antibiótico prescrito pelo médico antes do prazo (gera bactérias resistentes).',
            ],
            biblicalRef: {
              verse: 'Salmos 103:2-3 · Êxodo 15:26',
              quote:
                'Bendize, ó minha alma, ao Senhor... É Ele que perdoa todas as tuas iniquidades e sara todas as tuas enfermidades.',
              application:
                'A fé verdadeira une confiança em Deus com sabedoria prática: alimentar a imunidade com os elementos da criação e usar o discernimento médico quando a gravidade exige.',
            },
          },
          {
            id: 'anc-inflamacoes-sistemicas',
            title: 'Inflamações Agudas e Crônicas: Desinflamar na Raiz',
            summary:
              'Diferenciar a inflamação boa (que cicatriza) da inflamação crônica silenciosa que desgasta vasos, nervos, intestino e articulações.',
            naturalWisdom:
              'A inflamação aguda é o exército de reparo do corpo; já a inflamação crônica silenciosa nasce da repetição diária de açúcar refinado, óleos vegetais refinados oxidados, sono picado, estresse contínuo e intestino permeável. Para desligar o fogo inflamatório na raiz, a natureza oferece moduladores reais: cúrcuma com pimenta-do-reino e azeite, gengibre fresco, ômega-3 (sardinha, linhaça e chia moídas na hora), erva-baleeira (Cordia verbenacea), folha de louro, alecrim, chá verde, frutas roxas/vermelhas (açaí puro, amora, jabuticaba, romã) e janelas de descanso digestivo noturno.',
            ancestralRoots:
              'A Ayurveda (Índia) chama a cúrcuma de "ouro da terra" contra inflamações; Hipócrates (Grécia) prescrevia casca de salgueiro, azeite puro e jejum leve; povos indígenas do Brasil dominavam o uso da erva-baleeira, copaíba e sucupira para dores inflamatórias; e a tradição etíope usa feno-grego, gengibre e especiarias quentes para manter o sangue fluido e desinflamado.',
            steps: [
              'Elimine os 3 combustíveis da inflamação por 21 dias e observe o corpo: açúcar refinado, frituras em óleo de soja/milho reutilizado e ultraprocessados em pacote.',
              'Use diariamente o trio anti-inflamatório na comida: cúrcuma + pimenta-do-reino moída + azeite extravirgem ou gordura limpa.',
              'Em dores musculares/articulares localizadas sem ferida aberta: compressa morna de infusão concentrada de erva-baleeira, alecrim ou arnica (USO SOMENTE EXTERNO, nunca ingerir arnica!) ou cataplasma de argila verde fria em inchaço agudo quente.',
            ],
            biblicalRef: {
              verse: 'Provérbios 3:7-8',
              quote:
                'Teme ao Senhor e aparta-te do mal. Isto será saúde para o teu âmago, e medula para os teus ossos.',
              application:
                'Afastar-se dos excessos e cultivar equilíbrio diário preserva a medula, as articulações e a energia vital por décadas.',
            },
          },
          {
            id: 'anc-cortes-feridas-cicatrizacao',
            title: 'Cortes, Arranhões, Feridas Superficiais & Cicatrização Natural',
            summary:
              'Da limpeza estéril inicial aos recursos naturais históricos que apoiam a regeneração da pele íntegra e das bordas da ferida.',
            naturalWisdom:
              'Nenhuma substância cura uma ferida suja: o passo nº 1 de toda cicatrização é a limpeza abundante com água limpa corrente ou soro fisiológico 0,9% estéril. Para escoriações leves e cortes superficiais já limpos e sem sinais de infecção profunda, diversas tradições validaram aliados naturais: infusão fria e limpa de calêndula ou camomila (lavagem calmante externa), mel puro de altíssima pureza (propriedade osmótica e antimicrobiana usada historicamente em curativos controlados), óleo-resina de copaíba puro em gotas nas bordas (tradição amazônica), decocção limpa de barbatimão ou aroeira para lavagem externa adstringente e gel transparente puro da babosa (sem a seiva amarela) na fase de fechamento da pele.',
            ancestralRoots:
              'Em Lucas 10:34, o Bom Samaritano aplicou vinho (antisséptico alcoólico/polifenólico) e azeite (proteção lipídica e suavização) antes de atar as feridas; em Isaías 38:21, a pasta de figos maduros serviu como cataplasma emoliente sobre a úlcera do rei Ezequias; povos indígenas brasileiros consagraram a copaíba, o barbatimão e a tanchagem como "cicatrizantes da mata"; e médicos gregos e árabes usavam mel puro e mirra na proteção de ferimentos.',
            steps: [
              '1. Limpeza obrigatória: lave com soro fisiológico 0,9% ou água corrente potável e sabão neutro ao redor, removendo toda terra ou resíduo.',
              '2. Proteção limpa: cubra com gaze estéril seca ou umedecida com soro, trocando diariamente com mãos higienizadas.',
              '3. Apoio interno à cicatrização: o corpo precisa de proteína limpa, vitamina C (acerola, caju, limão, goiaba), zinco (semente de abóbora, carnes, feijão demolhado) e água pura para fabricar colágeno novo.',
              '4. Fase de pele já fechada (marca/cicatriz recente): óleo puro de rosa-mosqueta, copaíba ou gel puro de babosa + proteção contra sol direto evitam escurecimento da cicatriz.',
            ],
            neverDo: [
              'NUNCA aplique barro comum, pó de café, açúcar comum, folha macerada sem higiene ou pomadas caseiras em corte profundo, ferida com pus, mordida de animal ou queimadura de 2º/3º grau.',
              'Diabéticos com qualquer ferida nos pés ou pernas DEVEM passar por avaliação médica/enfermagem imediata (risco de infecção silenciosa grave).',
              'Em ferimentos com metal enferrujado, terra ou prego, verifique sempre a vacina antitetânica no posto de saúde.',
            ],
            biblicalRef: {
              verse: 'Isaías 38:21 · Lucas 10:34',
              quote:
                'Tomem uma pasta de figos, e a ponham como emplastro sobre a úlcera; e sarará.',
              application:
                'A Escritura registra o uso prático de recursos naturais da terra aliados à oração e ao cuidado diligente até a completa restauração.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-4',
        number: 'Capítulo 04',
        title: 'Guia Natural de Cada Órgão do Corpo Humano',
        subtitle:
          'Ervas, chás, alimentos vivos, hábitos e princípios espirituais voltados para o cuidado específico de cada órgão vital.',
        lessons: [
          {
            id: 'anc-org-coracao-pulmoes',
            title: 'Coração, Circulação Sanguínea, Pulmões & Vias Respiratórias',
            summary:
              'Os dois órgãos que nunca param de trabalhar: sangue limpo e fluido somado a respiração profunda e desobstruída.',
            naturalWisdom:
              'Coração & Vasos: nutre-se de nitratos naturais (beterraba, rúcula, espinafre), polifenóis protetores (romã, azeite extravirgem, cacau 100%, açaí puro), alicina do alho cru, potássio/magnésio das folhas verdes, hibisco (vinagreira africana) e espinheiro-alvar (Crataegus, tradicional na fitoterapia europeia). Pulmões & Brônquios: respondem muito bem ao calor úmido (vaporização com eucalipto, tomilho ou hortelã), chá de guaco (broncodilatador natural brasileiro), gengibre, alho, mel puro com própolis, poejo, assa-peixe e respiração nasal lenta (o nariz filtra, aquece e gera óxido nítrico que dilata os alvéolos).',
            ancestralRoots:
              'Na medicina chinesa, o coração guarda a serenidade da mente (Shen) e o pulmão rege o ritmo do sopro vital (Qi); na Bíblia, o fôlego de vida (Ruach/Neshamah em Gênesis 2:7) sustenta o ser e o coração guardado em paz preserva toda a existência.',
            steps: [
              'Coração diário: caminhada firme ao sol da manhã, 1 colher de azeite extravirgem cru no prato, alho bem preparado, redução de sódio industrial e perdão genuíno (rancor eleva adrenalina e pressão arterial).',
              'Pulmões limpos: inalação de vapor em tigela com água quente e 3 folhas de eucalipto ou 1 colher de tomilho (olhos fechados, 5 a 8 minutos) em quadros de congestão leve; evitar fumaça de óleo queimado na cozinha usando exaustão limpa.',
            ],
            caution:
              'Dor ou aperto no peito irradiando para braço/mandíbula, falta de ar súbita, suor frio ou lábios arroxeados são emergências absolutas — ligue 192 imediatamente.',
            biblicalRef: {
              verse: 'Provérbios 4:23 · Gênesis 2:7',
              quote:
                'Sobre tudo o que se deve guardar, guarda o teu coração, porque dele procedem as fontes da vida.',
              application:
                'Cuidar do coração físico e do coração espiritual anda junto: sangue limpo, fôlego sereno e consciência tranquila.',
            },
          },
          {
            id: 'anc-org-figado-vesicula-rins',
            title: 'Fígado, Vesícula Biliar, Rins & Bexiga (Os Grandes Filtros)',
            summary:
              'Como aliviar a sobrecarga tóxica dos órgãos filtradores usando o sabor amargo natural, água viva e descanso metabólico.',
            naturalWisdom:
              'Fígado & Vesícula: são o laboratório químico do corpo (mais de 500 funções). O sabor amargo das plantas desperta o fluxo biliar e protege os hepatócitos: dente-de-leão, alcachofra, cardo-mariano (silimarina), carqueja, chicória, almeirão, jiló, rúcula, cúrcuma, limão morno e boldo em uso pontual (nunca contínuo por semanas). Rins & Bexiga: dependem acima de tudo de água limpa distribuída ao longo do dia (urina amarelo-claro), equilíbrio de minerais e plantas diuréticas suaves como quebra-pedra (Phyllanthus niruri — famosa na fitoterapia brasileira contra cálculos leves), cavalinha, cabelo de milho, salsinha fresca e chá de hibisco.',
            ancestralRoots:
              'Hipócrates (Grécia), a medicina tradicional chinesa e os povos indígenas sul-americanos sempre começaram qualquer processo de restauração "limpando os filtros" (fígado, intestino e rins) com ervas amargas, jejum leve de gorduras pesadas e água pura de fonte.',
            steps: [
              'Fígado leve: 1 copo de água morna com meio limão ao acordar, uma porção de folha amarga no almoço, corte de excesso de álcool/frituras/xarope de milho e jantar leve pelo menos 3 horas antes de dormir.',
              'Rins protegidos: beba água ao acordar e nos intervalos entre refeições (cerca de 30–35 ml por kg de peso, salvo restrição médica renal/cardíaca); evite segurar urina no pico do trabalho e reduza refrigerantes escuros (ácido fosfórico).',
            ],
            caution:
              'Quem possui doença renal crônica, cálculos grandes presos (dor intensa em cólica lombar), pedras na vesícula com crise aguda ou hepatite ativa deve seguir estritamente a orientação do nefrologista/gastroenterologista antes de tomar qualquer chá diurético ou colagogo.',
            biblicalRef: {
              verse: 'Salmos 139:13-14',
              quote:
                'Pois possuíste o meu interior; entreteceste-me no ventre de minha mãe. Eu te louvarei, porque de um modo assombroso, e tão maravilhoso fui feito.',
              application:
                'Cada órgão filtrador foi desenhado com engenharia perfeita — basta parar de intoxicá-lo com excessos artificiais e oferecer água e ervas puras.',
            },
          },
          {
            id: 'anc-org-estomago-intestino-pancreas',
            title: 'Estômago, Intestinos, Pâncreas, Baço & Glândulas (Tireoide & Adrenais)',
            summary:
              'O centro de comando digestivo, metabólico e hormonal: onde os nutrientes viram sangue, energia e equilíbrio emocional.',
            naturalWisdom:
              'Estômago: protegido pela mucilagem do quiabo, suco fresco de couve crua (vitamina U), chá morno de espinheira-santa, camomila e mastigação lenta (a digestão começa na saliva!). Intestinos (o "segundo cérebro", onde nasce ~70% da imunidade): restaurados por fibras solúveis (aveia, linhaça/chia hidratada, feijão demolhado, banana verde/biomassa), caldo de ossos (L-glutamina e glicina), hortelã/erva-doce contra gases, folha de goiabeira em diarreia leve e fermentados vivos (chucrute, kefir, missô, injera). Pâncreas & Baço: preservados com menos picos de açúcar, vinagre de maçã orgânico diluído, canela-do-ceilão, feno-grego e refeições em horários regulares. Tireoide & Adrenais: precisam de selênio natural (1 a 2 castanhas-do-pará por dia), zinco, sono escuro antes das 23h, luz solar matinal e redução de estresse crônico.',
            ancestralRoots:
              'Na medicina chinesa, o par Baço-Estômago é a "raiz da energia adquirida" e odeia excesso de gelo e preocupação excessiva; na Ayurveda, manter o Agni (fogo digestivo) limpo com gengibre e cominho evita o acúmulo de toxinas (Ama); nas Escrituras, comer com sobriedade e gratidão traz saúde ao ventre e vigor aos ossos.',
            steps: [
              'Mastigue cada garfada até virar pasta e evite beber grandes volumes de líquido gelado durante o almoço.',
              'Inclua 1 a 2 castanhas-do-pará inteiras por dia (dose natural de selênio para a tireoide e antioxidante glutationa — não exagere na quantidade).',
              'Para intestino preso: 1 colher de sopa de linhaça ou chia deixada de molho em água por 4h + água abundante + mamão/ameixa e caminhada.',
            ],
            biblicalRef: {
              verse: '1 Timóteo 5:23 · Provérbios 23:1-3',
              quote:
                'Não bebas mais água só, mas usa de um pouco de vinho, por causa do teu estômago e das tuas frequentes enfermidades.',
              application:
                'Paulo orienta Timóteo com sensatez prática sobre o cuidado específico com o estômago e a qualidade da água — cuidar do aparelho digestivo é responsabilidade diária.',
            },
          },
          {
            id: 'anc-org-cerebro-ossos-musculos',
            title: 'Cérebro, Sistema Nervoso, Ossos, Músculos & Articulações',
            summary:
              'Lucidez mental, memória firme, estrutura óssea sólida e articulações lubrificadas para trabalhar e viver com autonomia.',
            naturalWisdom:
              'Cérebro & Nervos: compostos em grande parte por gorduras nobres, exigem ômega-3 (sardinha, cavala, linhaça/chia), colina (gema de ovo caipira), azeite extravirgem, alecrim e sálvia (aroma e infusão associados à clareza cognitiva), cúrcuma, mirtilo/açaí puro, complexo B, sono profundo e silêncio. Ossos, Músculos & Articulações: constroem-se com proteína limpa adequada, caldo de ossos cozido lentamente com vinagre de maçã, cálcio vegetal de alta absorção (gergelim, couve, brócolis, sardinha com espinha), magnésio (sementes de abóbora, cacau puro, folhas escuras), vitamina D do sol da manhã, erva-baleeira, sucupira e treino de força/calistenia regular.',
            ancestralRoots:
              'Os gregos antigos usavam ramos de alecrim como símbolo de memória viva; a tradição nórdica preservava peixes ricos em ômega-3 e vitamina D; a tradição africana e sertaneja fortalecia ossos com mocotó/caldos longos, gergelim e trabalho físico ao sol; e as Escrituras destacam a mente renovada, sóbria e em paz.',
            steps: [
              'Banho de sol seguro (15 a 20 min de manhã cedo ou fim de tarde em braços/pernas sem queimar) para síntese natural de vitamina D e regulação da melatonina noturna.',
              'Chá de alecrim suave pela manhã para foco e circulação cerebral; chá de melissa (erva-cidreira verdadeira), camomila ou passiflora à noite para desligar o sistema nervoso.',
              'Na cozinha e no dia a dia: alongue punhos, ombros e lombar ao início e fim do turno e consuma magnésio natural todos os dias.',
            ],
            biblicalRef: {
              verse: 'Filipenses 4:7 · 2 Timóteo 1:7',
              quote:
                'E a paz de Deus, que excede todo o entendimento, guardará os vossos corações e os vossos sentimentos em Cristo Jesus.',
              application:
                'Um cérebro bem nutrido, descansado e guardado pela paz trabalha com precisão de enxadrista e não sucumbe à ansiedade.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-5',
        number: 'Capítulo 05',
        title: 'Visão, Os 5 Sentidos, Cabelo, Unhas & Pele (Saúde Viva)',
        subtitle:
          'Cuidado natural completo dos órgãos dos sentidos e dos sinais externos da vitalidade interna — dos olhos à ponta das unhas.',
        lessons: [
          {
            id: 'anc-visao-olhos',
            title: 'Visão & Saúde dos Olhos (Nutrição Ocular, Luz Natural & Descanso)',
            summary:
              'Proteger retina, mácula e lubrificação ocular com carotenoides vivos, descanso visual e cuidados externos seguros.',
            naturalWisdom:
              'Os olhos são extensão direta do cérebro e dos vasos sanguíneos mais finos do corpo. Sua proteção natural depende de 4 nutrientes-chave da criação: Luteína e Zeaxantina (couve, espinafre, brócolis, agrião, gema de ovo caipira e milho crioulo — funcionam como "óculos de sol internos" filtrando luz azul na mácula), Vitamina A / Betacaroteno (cenoura, abóbora, manga, mamão, batata-doce e urucum), Antocianinas (açaí puro, amora, mirtilo, uva escura — fortalecem os microvasos da retina) e Ômega-3 + Zinco (protegem contra olho seco e desgaste precoce). Somam-se o controle do açúcar no sangue (glicemia alta lesa os vasos da retina) e a pausa ocular frequente.',
            ancestralRoots:
              'A tradição europeia e nórdica utilizava bagas escuras (bilberry/mirtilo) para nitidez visual noturna; a medicina chinesa ensina que "o fígado se abre nos olhos" (fígado inflamado cansa e turva a vista); e Jesus declarou que os olhos são a lâmpada do corpo (Mateus 6:22).',
            steps: [
              'Regra 20-20-20 para quem usa celular/tela: a cada 20 minutos, olhe para um ponto distante (6 metros ou horizonte) por 20 segundos e pisque conscientemente para lubrificar a córnea.',
              'Olhe para a luz natural indireta do amanhecer (NUNCA direto para o disco solar!) por 5 minutos ao acordar para calibrar o relógio biológico e relaxar o nervo óptico.',
              'Cansaço ou inchaço leve nas pálpebras: compressa EXTERNA sobre os olhos FECHADOS com gaze estéril umedecida em soro fisiológico frio ou infusão bem coada e limpa de camomila (somente sobre a pálpebra fechada).',
            ],
            neverDo: [
              'NUNCA pingue chá caseiro, leite, limão, óleo ou colírio sem prescrição DENTRO do olho (risco real de úlcera de córnea e infecção fúngica/bacteriana grave).',
              'Dor ocular forte, perda súbita de visão, flashes de luz, moscas volantes repentinas ou respingo químico/óleo quente no olho: lave com soro/água abundante e vá imediatamente ao oftalmologista de urgência.',
            ],
            biblicalRef: {
              verse: 'Mateus 6:22 · Provérbios 15:30',
              quote:
                'A candeia do corpo são os olhos; de sorte que, se os teus olhos forem bons, todo o teu corpo terá luz.',
              application:
                'Proteger a visão com alimentos ricos em pigmentos vivos, descanso das telas e higiene absoluta preserva a luz e a clareza de toda a vida.',
            },
          },
          {
            id: 'anc-quatro-sentidos',
            title: 'Audição, Olfato, Paladar & Tato (Os Outros 4 Sentidos em Harmonia)',
            summary:
              'Cuidados naturais, seguros e práticos para ouvidos, seios da face, boca/língua e sensibilidade tátil.',
            naturalWisdom:
              'Cada sentido é uma porta de comunicação entre o corpo e o mundo e responde diretamente à circulação, hidratação e desinflamação:\n• Audição (Ouvidos): as células ciliadas do ouvido interno são microscópicas e dependem de boa microcirculação (gengibre, alho, alecrim, ômega-3, magnésio), glicemia controlada e proteção contra ruído alto contínuo.\n• Olfato & Seios da Face: a mucosa nasal limpa respira e sente nuances reais; lavagem nasal diária com soro fisiológico 0,9% morno e inalação de vapor com eucalipto, hortelã ou camomila desobstruem seios da face naturalmente.\n• Paladar, Boca & Gengivas: o excesso de açúcar e glutamato anestesia as papilas gustativas; retomar temperos naturais reeduca o paladar em 14 dias. Bochechos com chá morno de sálvia, romã, cravo ou tanchagem (sem engolir) e raspagem suave da língua ao acordar mantêm gengivas firmes e hálito limpo.\n• Tato & Nervos Periféricos: vitamina B12, magnésio, controle da glicemia, banho de sol matinal, escalda-pés morno com sal grosso e alecrim, e andar descalço em terra ou grama limpa renovam o tônus nervoso sensorial.',
            ancestralRoots:
              'Na tradição indiana (Ayurveda), a limpeza matinal da língua (Jihwa Prakshalana), a lavagem nasal (Jala Neti) e o bochecho com óleo de coco/gergelim (Gandusha) são pilares de saúde há milênios; na tradição hebraica e indígena, o perfume das ervas puras, o toque na terra e o canto em paz despertam todos os sentidos.',
            steps: [
              'Ouvidos: limpe somente a parte externa com toalha macia após o banho. Para desconforto leve por vento/frio (sem secreção), aplique compressa SECA morna por fora — NUNCA introduza hastes flexíveis, grampos ou líquidos caseiros dentro do canal auditivo.',
              'Olfato e sinusite leve: lavagem nasal gentil com seringa limpa e soro fisiológico 0,9% morno (10–20 ml por narina, inclinando a cabeça) + vaporização de camomila/eucalipto.',
              'Boca e dente dolorido temporariamente: bochecho morno com água e sal marinho ou infusão de cravo-da-índia/tanchagem (eugenol natural alivia suavemente até a consulta com o dentista).',
              'Tato e fadiga dos pés (cozinha e moto): 15 minutos de escalda-pés em água morna com 2 colheres de sal grosso, ramo de alecrim e camomila antes de dormir.',
            ],
            neverDo: [
              'NUNCA pingue azeite quente, alho, álcool ou ervas dentro do ouvido — se o tímpano estiver inflamado ou perfurado, pode causar infecção séria e perda auditiva.',
            ],
            biblicalRef: {
              verse: 'Provérbios 20:12 · Salmos 34:8',
              quote:
                'O ouvido que ouve, e o olho que vê, o Senhor os fez a ambos. / Provai e vede que o Senhor é bom.',
              application:
                'Os cinco sentidos são dádivas do Criador para perceber o sabor real, a beleza, a música e o cuidado com o próximo.',
            },
          },
          {
            id: 'anc-cabelo-unhas-pele',
            title: 'Cabelo, Unhas & Pele: Vitalidade que Nasce de Dentro e Brilha Por Fora',
            summary:
              'Como nutrir a raiz dos fios, fortalecer unhas quebradiças e manter pele limpa e luminosa com ervas, óleos puros e nutrição real.',
            naturalWisdom:
              'Cabelo, unhas e pele são o espelho imediato da saúde do intestino, do ferro/ferritina, das proteínas, do zinco, do silício e do equilíbrio hormonal — o corpo só envia nutrientes de sobra para eles quando os órgãos vitais estão bem nutridos!\n• Cabelo & Couro Cabeludo: infusão fria de alecrim (estimula a microcirculação folicular), gel puro de babosa (hidratação e calma do couro cabeludo), água de feno-grego demolhado (tradição etíope e indiana que dá brilho e força), óleo vegetal puro de rícino ou coco em umectação moderada, folha de goiabeira em enxágue e chá de cavalinha/urtiga internamente.\n• Unhas Fortes & Saudáveis: proteína completa (ovos, carnes, feijão + arroz), biotina (gema de ovo, amendoim/sementes), zinco (semente de abóbora), silício natural (chá de cavalinha, aveia) e hidratação das cutículas com gota de azeite extravirgem ou óleo de coco. Contra micoses leves de unha: higiene rigorosa, pés bem secos e uso tópico paciente de óleo essencial de melaleuca (tea tree) diluído em óleo carreador ou cravo em azeite.\n• Pele Viva (Acne, Manchas, Ressecamento & Irritações): água pura, intestino limpo, corte de excesso de açúcar/laticínios inflamatórios, lavagem calmante com chá frio de camomila ou calêndula, máscara suave de argila branca (peles sensíveis) ou argila verde (peles oleosas, removendo ANTES de rachar seca!), banho de aveia coloidal para irritações e proteção solar inteligente.',
            ancestralRoots:
              'Mulheres etíopes, africanas e indianas preservam há séculos o cuidado dos fios e da pele com manteiga de karité, óleo de gergelim, feno-grego, amla, babosa e alecrim; os povos indígenas brasileiros usavam óleo de copaíba, andiroba, buriti e babaçu; e as Escrituras citam óleos puros, mirra e ervas aromáticas como sinais de honra, limpeza e cuidado com o corpo.',
            steps: [
              'Tônico Capilar Natural de Alecrim: faça infusão concentrada de 2 colheres de alecrim em 250 ml de água filtrada, deixe esfriar, coe bem, guarde na geladeira (por até 5 dias) e borrife no couro cabeludo limpo massageando com as pontas dos dedos (nunca com as unhas) por 3 minutos.',
              'Fortalecimento das Unhas: massageie as unhas e cutículas à noite com 2 gotas de azeite extravirgem puro + 1 gota de óleo de coco; mantenha ferro, zinco e proteína em dia na alimentação.',
              'Máscara Equilibrante de Argila na Pele: misture 1 colher de sopa de argila branca ou verde esterilizada com água filtrada ou chá frio de camomila até virar creme; aplique por 10 a 15 minutos mantendo úmida (borrifando água) e enxágue antes que resseque completamente.',
            ],
            caution:
              'Queda súbita intensa de cabelo, unhas muito pálidas/arroxeadas ou feridas/pintas na pele que mudam de cor, formato ou sangram exigem investigação médica (exames de ferritina, tireoide, vitamina B12/D e avaliação dermatológica).',
            biblicalRef: {
              verse: '1 Coríntios 6:19-20 · Eclesiastes 9:8',
              quote:
                'Ou não sabeis que o vosso corpo é o templo do Espírito Santo, que habita em vós... Glorificai, pois, a Deus no vosso corpo.',
              application:
                'Cuidar da pele, dos cabelos e das unhas com pureza natural não é vaidade vazia — é zelo respeitoso pela morada da vida que Deus nos confiou.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-6',
        number: 'Capítulo 06',
        title: 'Mente, Equilíbrio Emocional & Alimentos de Clareza Espiritual',
        subtitle:
          'Saúde mental, estabilidade emocional e alimentos íntegros que apoiam a sobriedade do espírito — espiritualidade viva, livre de religiosidade mecânica e sempre submetida à luz e aprovação do Salvador.',
        lessons: [
          {
            id: 'anc-mente-emocional',
            title: 'Mente Clara, Ansiedade, Tristeza, Raiva & Esgotamento Emocional',
            summary:
              'Como o eixo intestino–cérebro, os elementos naturais da Criação e as plantas calmantes restauram serenidade, domínio próprio e estabilidade emocional sob a paz do Salvador.',
            naturalWisdom:
              'Mente, corpo e espírito não são separados: mais de 85% da serotonina do organismo é fabricada no intestino, e cada estado emocional altera diretamente hormônios, digestão, imunidade e batimentos cardíacos.\n• Ansiedade, Mente Acelerada & Pressa Crônica: melissa (erva-cidreira verdadeira), camomila, passiflora (folha de maracujá), mulungu (árvore nativa brasileira para tensão aguda), magnésio natural (semente de abóbora, folhas verde-escuras, cacau 100%, aveia), redução de cafeína após 14h e respiração nasal longa (expiração maior que a inspiração).\n• Tristeza, Apatia & Peso Interior: luz solar natural da manhã (desperta serotonina), alimentos ricos em triptofano + vitamina B6 (banana madura, grão-de-bico, aveia, gergelim, ovos caipiras), açafrão-verdadeiro (Crocus sativus) ou cúrcuma com pimenta-do-reino, chá de alecrim ou manjericão, água fria no rosto, movimento físico cadenciado e oração honesta.\n• Raiva, Irritabilidade & Calor Interno (Pressão de Turno): resfriar o fígado e o sangue com folhas amargas (rúcula, chicória, dente-de-leão), hortelã fresca, água pura em temperatura ambiente, 3 minutos de silêncio longe de telas e escalda-pés morno à noite.\n• Insônia & Cansaço Mental Profundo: jantar leve 3 horas antes de dormir, apagar luzes brancas/telas 1 hora antes, chá morno de camomila + erva-cidreira + toque de anis-estrelado e quarto totalmente escuro e ventilado.',
            ancestralRoots:
              'Diferentes povos observaram na natureza leis reais criadas por Deus — examinadas sempre à luz das Escrituras ("Examinai tudo. Retende o bem."): a medicina tradicional observou a ligação direta entre emoções e órgãos (raiva tensiona o fígado, excesso de preocupação pesa no estômago, tristeza aperta o peito e agitação cansa o coração); os antigos mediterrâneos valorizavam a mente sóbria (temperança); e povos da mata silenciavam o pensamento ouvindo água corrente e respirando fundo.',
            steps: [
              'Protocolo de 90 segundos contra pico de ansiedade ou raiva: pare o que está fazendo, beba um copo de água pura devagar, solte os ombros, entregue a inquietação em oração silenciosa ao Salvador e faça 6 ciclos respirando pelo nariz (4s puxando, 2s pausa suave, 6s soltando).',
              'Nutra o cérebro todos os dias com gorduras vivas (azeite extravirgem, sardinha, linhaça/chia moída na hora, abacate) e magnésio natural — cérebro desnutrido fabrica ansiedade e névoa mental.',
              'Higiene emocional diária: 10 minutos de silêncio sem celular ao acordar ou antes de dormir para orar, agradecer e ordenar os pensamentos em paz.',
            ],
            caution:
              'Tristeza profunda persistente por mais de duas semanas, crises de pânico recorrentes, insônia severa ou pensamentos de desistência da vida exigem acolhimento humano imediato e acompanhamento psicológico/médico (no Brasil, o CVV atende gratuitamente 24h pelo número 188).',
            biblicalRef: {
              verse: 'Filipenses 4:6-7 · 2 Timóteo 1:7',
              quote:
                'Não estejais inquietos por coisa alguma... e a paz de Deus, que excede todo o entendimento, guardará os vossos corações e os vossos sentimentos em Cristo Jesus.',
              application:
                'As ervas e a respiração acalmam o sistema nervoso; a paz verdadeira do Salvador guarda o coração, devolve domínio próprio e sustenta a mente mesmo nos dias mais intensos.',
            },
            universalPrinciple: {
              tradition: 'Observação Natural Universal (À Luz das Escrituras)',
              insight:
                'Água agitada não reflete o céu; quando o coração descansa na paz de Deus e o corpo respira com serenidade, a clareza retorna sem esforço.',
              practice:
                'Antes de reagir sob pressão, aquiete a respiração, peça discernimento e escolha a resposta com mansidão e firmeza.',
            },
          },
          {
            id: 'anc-alimentos-espiritual',
            title: 'Alimentos que Apoiam a Sobriedade, a Clareza & a Vida Espiritual',
            summary:
              'Livre de religiosidade vazia e sempre sob a aprovação do Salvador: como alimentos puros, frescos e preparados em gratidão preservam o corpo-templo e favorecem mente lúcida e espírito desperto.',
            naturalWisdom:
              'As Escrituras ensinam que tudo o que Deus criou é bom e deve ser recebido com ações de graças (1 Timóteo 4:4-5). Quando comemos alimentos íntegros — criados pelo Sol, pela água limpa e pela terra viva — servimos ao Criador com mente sóbria e corpo disposto:\n• Alimentos de Pureza & Clareza Mental: frutas colhidas maduras (romã, figo, tâmara, uva escura, manga, açaí puro, cacau 100% artesanal), folhas verde-escuras frescas (clorofila rica em minerais), sementes germinadas e brotos, azeite extravirgem prensado a frio e mel cru puro.\n• Raízes de Firmeza & Sustento (Terra): inhame, mandioca, cará, batata-doce, beterraba, cúrcuma fresca e gengibre — sustentam quem trabalha pesado ou está disperso, trazendo estabilidade física sem picos de açúcar.\n• Plantas & Especiarias de Alerta Tranquilo (Ar & Calor Suave): chá verde puro (L-teanina promove foco sereno sem agitação), alecrim, sálvia, manjericão, cardamomo, canela verdadeira e água pura limpa.\n• O que entorpece a sobriedade interior: excesso de açúcar refinado, embriaguez/álcool frequente, frituras oxidadas, ultraprocessados químicos, glutonaria e comer com raiva ou pressa — o peso tóxico turva a clareza mental e enfraquece a vigilância espiritual.',
            ancestralRoots:
              'Filtrando com discernimento bíblico o que há de bom nas observações naturais dos povos (1 Tessalonicenses 5:21), vemos a mesma lei da Criação confirmada em toda parte:\n• Herança Hebraica & Bíblica: alimentos integrais da terra (azeite puro, romã, figo, cevada, ervas amargas, água corrente) e períodos conscientes de sobriedade e jejum para manter o espírito vigilante diante de Deus.\n• Observação dos Povos Nativos & Quilombolas: gratidão pela colheita, respeito ao solo vivo e preparo feito em paz — porque o cuidado e a honestidade das mãos de quem cozinha honram quem senta à mesa.\n• Sabedoria Oriental, Africana & Mediterrânea (Aspecto Natural): priorizar alimentos frescos da estação, evitar desperdício, mastigar devagar, temperar com ervas reais e partilhar a refeição em comunhão e paz (como a hospitalidade etíope e grega). Rejeitamos qualquer superstição ou culto fora do Salvador; retemos apenas a pureza natural da Criação.',
            steps: [
              'Inclua em todas as refeições pelo menos um elemento cru e vivo (folha fresca, erva recém-colhida, broto, fruta pura ou gotas de limão) para entregar enzimas e vitalidade real ao prato.',
              'Faça o "Teste da Sobriedade": observe como sua mente, seu humor e sua disposição para orar e trabalhar ficam 2 horas após um prato natural fresco comparado a um ultraprocessado pesado.',
              'Antes de cozinhar ou sentar à mesa, respire com calma e dê graças a Deus pelo alimento: comer e servir com coração limpo glorifica ao Salvador.',
            ],
            biblicalRef: {
              verse: '1 Timóteo 4:4-5 · 1 Coríntios 10:31 · 1 Tessalonicenses 5:21',
              quote:
                'Porque toda a criatura de Deus é boa, e não há nada que rejeitar, sendo recebido com ações de graças... Examinai tudo. Retende o bem.',
              application:
                'A verdadeira espiritualidade à mesa não nasce de misticismo nem de rituais vazios, mas de discernimento, temperança, pureza no alimento e gratidão sincera sob a aprovação de Cristo.',
            },
            universalPrinciple: {
              tradition: 'Observação Natural dos Povos (Peneirada pelo Discernimento em Cristo)',
              insight:
                'Alimento íntegro, simples e recebido com gratidão sustenta a lucidez do corpo-templo e mantém a mente desperta para fazer o bem.',
              practice:
                'Escolha comida de verdade, rejeite excessos e transforme cada refeição em ato simples de agradecimento e cuidado com o próximo.',
            },
          },
          {
            id: 'anc-sincronia-elementos-espiritualidade',
            title: 'Sincronia Diária com os 5 Elementos da Criação & Propósito na Cozinha',
            summary:
              'Um roteiro prático de vida diária sob a aprovação do Salvador: alinhar Água, Fogo/Sol, Ar, Terra e Silêncio no ritmo real do trabalho e da família.',
            naturalWisdom:
              'A espiritualidade autêntica não se resume a aparências — ela se prova no cotidiano quando cuidamos com reverência dos 5 elementos que Deus colocou em nossa rotina e no nosso próprio corpo:\n1. Elemento Água (Pureza & Renovação): nosso corpo é ~70% água. Beber água limpa ao acordar, perdoar para não reter amargura e tomar um banho consciente no fim do turno renovam o corpo e a disposição.\n2. Elemento Fogo & Sol (Vitalidade, Foco & Temperança): receber luz solar matinal com gratidão, respeitar o fogo digestivo com comida morna e fresca e canalizar a energia do dia em trabalho diligente — nunca em ira destrutiva.\n3. Elemento Ar (Respiração, Oração & Atmosfera Limpa): ambientes arejados, respiração nasal profunda e aromas naturais puros (alecrim para foco, capim-limão/lavanda para calma, casca de laranja para ânimo) limpam o ambiente de trabalho.\n4. Elemento Terra (Presença, Raiz & Constância): pisar na terra/grama sempre que possível, tocar alimentos frescos da horta, comer raízes íntegras e manter disciplina firme de sono e trabalho.\n5. Elemento Éter / Silêncio (Espaço Interior & Escuta de Deus): guardar alguns minutos diários de silêncio — sem ruído, sem tela, sem pressa — para orar, ouvir a consciência limpa e tomar decisões sábias.',
            ancestralRoots:
              'Desde a Antiguidade, observadores da natureza reconheceram os 5 elementos (Terra, Água, Fogo, Ar e Espaço/Silêncio) como pilares do equilíbrio físico; nas Escrituras, esses mesmos elementos proclamam a glória do Criador e servem como sinais práticos de ordem, limpeza e sustento sob o senhorio do Salvador.',
            steps: [
              'Manhã (Ar + Água + Sol): abra a janela, beba 1 copo de água pura, respire fundo e agradeça ao Salvador pela luz do novo dia antes de abrir mensagens.',
              'Na Cozinha (Terra + Fogo): mantenha a bancada limpa, temperos naturais frescos e ambiente pacífico — ordem externa gera ordem interna, honestidade no prato e zero erro operacional.',
              'Noite (Água + Silêncio): banho morno ou escalda-pés, luz baixa, chá calmo e revisão serena de 3 motivos reais de gratidão ao Senhor pelo dia vencido.',
            ],
            biblicalRef: {
              verse: 'Salmos 19:1 · Colossenses 3:17 · Salmos 46:10',
              quote:
                'Os céus declaram a glória de Deus e o firmamento anuncia a obra das suas mãos... E, quanto fizerdes por palavras ou por obras, fazei tudo em nome do Senhor Jesus.',
              application:
                'Quando água, sol, ar, terra e silêncio são vividos com ordem e sob a bênção do Salvador, o trabalho deixa de ser peso vazio e se torna serviço cheio de paz.',
            },
            universalPrinciple: {
              tradition: 'Ordem dos 5 Elementos da Criação (Sob a Aprovação do Salvador)',
              insight:
                'Quando os elementos naturais da rotina estão em ordem e o coração está firmado em Cristo, o corpo se recupera, a mente clareia e o serviço prospera.',
              practice:
                'Honre ao menos um elemento com consciência e gratidão em cada período do dia (manhã, cozinha e noite).',
            },
          },
        ],
      },
      {
        id: 'anc-cap-7',
        number: 'Capítulo 07',
        title: 'Os Cinco Elementos da Criação: Água, Fogo, Ar, Terra & Éter',
        subtitle:
          'Consumo, preparo na cozinha, higienização natural, respiração, oxigenação, solo vivo e ordem espiritual — sempre sob a luz e aprovação do Salvador.',
        lessons: [
          {
            id: 'anc-elemento-agua',
            title: 'Água — Consumo, Preparo de Alimentos, Higienização & Espiritualidade da Água Viva',
            summary:
              'A água constitui cerca de 70% do corpo humano e é a base invisível de cada panela, chá, caldo e higienização. Tratá-la com pureza física e reverência espiritual eleva a saúde e o sabor.',
            naturalWisdom:
              '1. No Consumo Diário (Hidratação Viva):\n• Qualidade: prefira filtro de barro com vela de cerâmica + carvão ativado/prata coloidal ou filtragem de boa procedência; a argila do filtro mantém a água naturalmente fresca, filtrada por gravidade e equilibrada.\n• Horário e Temperatura: 1 a 2 copos de água em temperatura ambiente ou morna ao acordar despertam os rins, o intestino e a circulação sem choque térmico. Evite beber grandes volumes de água gelada durante a refeição para não diluir o suco gástrico nem solidificar gorduras no estômago (prefira hidratar até 20–30 min antes ou 45–60 min após comer).\n• Sinais de Sede Real: cansaço súbito, dor de cabeça leve, urina escura e boca seca indicam desidratação antes mesmo de o corpo pedir água.\n2. No Preparo dos Alimentos:\n• Cozinhe arroz, feijão, caldos, café e chás sempre com água filtrada — o excesso de cloro altera o aroma natural, endurece grãos delicados, destrói fermentos vivos e degrada polifenóis das ervas.\n• Remolho & Troca de Água: feijão, grão-de-bico e lentilha devem descansar em água limpa (com gotas de limão) e ter a água trocada antes do cozimento para eliminar antinutrientes (fitatos) e reduzir gases.\n• Controle de Fervura: para folhas e flores (infusão), desligue o fogo no primeiro chiado antes da ebulição turbulenta; para raízes e cascas (decocção), use fogo baixo tampado para não perder minerais e óleos essenciais.\n3. Na Higienização Natural da Cozinha & Alimentos:\n• Ação Mecânica Primeiro: água corrente limpa + escova dedicada ou fricção firme remove terra, ovos e sujeira grossa antes de qualquer solução sanitizante.\n• Água Quente (60°C+) como Aliada: desengordura panelas, tábuas e utensílios reduzindo drasticamente a necessidade de detergentes pesados e resíduos químicos.\n• Secagem Completa: água parada em esponjas, panos e cantos gera biofilme e mofo; higiene verdadeira termina sempre com enxágue limpo e secagem ao ar.\n4. Espiritualidade sob a Aprovação do Salvador:\n• Nas Escrituras, a água representa purificação, vida, paz e renovação do coração. Beber, lavar e cozinhar em gratidão e silêncio — sem murmuração nem ira — transforma a rotina da pia e do fogão em serviço limpo diante do Criador.',
            ancestralRoots:
              'Os filtros de barro brasileiros e africanos, as fontes vivas e banhos rituais de limpeza da tradição hebraica (Mayim Chaim — "águas vivas"), a valorização da pureza da água nas casas de chá japonesas e a hospitalidade árabe e etíope que oferece água limpa antes de qualquer conversa confirmam que a água é sagrada porque sustenta toda vida física.',
            steps: [
              'Mantenha o filtro de barro ou elemento filtrante rigorosamente limpo e com vela trocada no prazo certo; nunca use água estagnada de um dia para o outro em chaleiras abertas.',
              'Na cozinha comercial e em casa: separe água filtrada para cozinhar/chás e água corrente limpa + água quente para pré-limpeza de utensílios.',
              'Antes de beber o primeiro copo do dia ou iniciar os preparos na pia, renda graças ao Salvador pedindo pureza, saúde e discernimento para tudo o que suas mãos vão tocar.',
            ],
            neverDo: [
              'NUNCA reaproveite a água do remolho do feijão para cozinhá-lo.',
              'NUNCA confie apenas em molho de vinagre sem lavagem prévia em água corrente — vinagre reduz carga superficial e solta sujeiras, mas não substitui lavagem mecânica nem hipoclorito próprio quando exigido para folhas cruas comerciais.',
              'NUNCA deixe panos de prato ou esponjas encharcados em água parada durante a noite.',
            ],
            caution:
              'Em casos de água de procedência duvidosa (enchente, caixa d’água sem manutenção ou falta de abastecimento), ferva a água por pelo menos 5 minutos em ebulição contínua ou utilize hipoclorito próprio para consumo humano na dosagem do Ministério da Saúde.',
            biblicalRef: {
              verse: 'João 4:14 · João 7:38',
              quote:
                'Aquele que beber da água que eu lhe der nunca terá sede; pelo contrário, a água que eu lhe der se fará nele uma fonte de água que jorre para a vida eterna.',
              application:
                'A água limpa restaura o corpo, a comida e a cozinha; mas é a aprovação e a presença do Salvador — a verdadeira Água Viva — que purifica o interior e dá sentido eterno ao trabalho diário.',
            },
          },
          {
            id: 'anc-elemento-fogo',
            title: 'Fogo — Cocção Viva, Controle de Chama, Calor Metabólico & Fogo Purificador',
            summary:
              'O fogo pode nutrir e transformar com maestria ou queimar e gerar toxinas. Dominar a chama no fogão e o calor interno no corpo é ciência, arte e domínio próprio.',
            naturalWisdom:
              '1. Domínio do Fogo na Cozinha:\n• Leitura da Chama: chama azul firme indica combustão limpa e eficiente; chama amarela ou alaranjada indica bico sujo, desperdício de gás e fuligem tóxica (monóxido de carbono) — limpe os queimadores regularmente.\n• Ponto Certo sem Carbonizar: dourar carnes e cebolas ativa a Reação de Maillard (sabor profundo), mas queimar até ficar preto forma compostos inflamatórios (acrilamida e aminas heterocíclicas). Nunca sirva alimento carbonizado ou óleo queimado.\n• Respeito ao Ponto de Fumaça: azeite extravirgem suporta refogados médios com qualidade; banha pura ou óleo estável seguram melhor frituras pontuais; óleo que já soltou fumaça espessa ou escureceu deve ser descartado com responsabilidade.\n• Fogo Alto vs. Fogo Baixo: use fogo alto breve para selar carnes e preservar sucos; use fogo brando e panela tampada para cozidos, feijões, caldos e molhos que preservam minerais e maciez.\n2. O Fogo Interno (Metabolismo & Luz Solar):\n• Calor Digestivo: refeições frescas, mornas e bem temperadas (gengibre, cúrcuma, cominho, louro, canela em dose equilibrada) sustentam a digestão eficiente sem pesar.\n• Fogo Celeste (Sol da Manhã): 15 minutos de luz solar natural calibram hormônios, imunidade e energia vital.\n3. Espiritualidade sob a Aprovação do Salvador:\n• O fogo verdadeiro aquece, ilumina, cozinha e refina o ouro removendo impurezas — jamais é o fogo descontrolado da raiva, da pressa cega ou da palavra que fere a equipe no pico do almoço.',
            ancestralRoots:
              'Na sabedoria hebraica e bíblica, o fogo no altar jamais se apagava por descuido e simbolizava presença, purificação e zelo contínuo; na medicina indiana é o Agni (fogo digestivo que transforma alimento em vida); nas cozinhas de lenha brasileiras, indígenas e africanas, a mestria da cozinheira está em governar a brasa sem pressa para que o prato chegue macio e aromático.',
            steps: [
              'Verifique a cor da chama do fogão na abertura do turno e mantenha os queimadores desobstruídos.',
              'Pre-aqueça a panela antes de colocar a proteína (evita grudar e cozinhar no próprio líquido) e abaixe o fogo assim que selar.',
              'Quando sentir o "fogo" do estresse ou impaciência subir no horário de pico, pause 5 segundos, entregue o ritmo ao Salvador e responda com firmeza calma.',
            ],
            neverDo: [
              'NUNCA reutilize óleo escuro, espumante ou com cheiro de queimado.',
              'NUNCA jogue água em fogo de óleo ou gordura quente — abafe imediatamente com tampa metálica ou pano grosso úmido bem torcido e desligue o gás.',
            ],
            biblicalRef: {
              verse: 'Malaquias 3:3 · 2 Timóteo 1:7',
              quote:
                'Porque Deus não nos deu o espírito de temor, mas de fortaleza, e de amor, e de moderação.',
              application:
                'Assim como o fogo sob controle transforma ingredientes simples em alimento excelente, o zelo aprovado pelo Salvador une vigor, amor e domínio próprio.',
            },
          },
          {
            id: 'anc-elemento-ar',
            title: 'Ar — Respiração Profunda, Oxigenação Celular, Ventilação & O Sopro da Vida',
            summary:
              'Você pode ficar dias sem comer e horas sem beber, mas apenas poucos minutos sem respirar. A qualidade do ar e o ritmo da respiração governam o cérebro, o sangue e o sistema nervoso.',
            naturalWisdom:
              '1. Fisiologia do Oxigênio & Respiração Nasal:\n• Respire sempre pelo nariz no dia a dia: o nariz filtra poeira, aquece e umidifica o ar e libera óxido nítrico natural, que dilata os vasos sanguíneos e melhora a entrega de oxigênio às células e ao cérebro.\n• Respiração Diafragmática (Abdominal): respirar curto no peito mantém o corpo em modo de alerta/ansiedade; expandir suavemente a barriga ao inspirar e soltar o ar mais devagar do que inspirou (ex.: 4s entrando, 2s pausa suave, 6s a 8s saindo) aciona o nervo vago, baixa a pressão arterial, reduz o cortisol e devolve clareza imediata.\n• Postura & Oxigenação: ombros caídos comprimem o diafragma e roubam até 30% da capacidade pulmonar; alinhar a coluna na bancada ou na moto melhora foco, resistência e humor.\n2. Ar Limpo na Cozinha & nos Alimentos:\n• Renovação de Ar: fogões a gás consomem oxigênio e liberam vapor/gordura suspensa. Mantenha ventilação cruzada, janela aberta ou exaustão limpa para evitar fadiga, dor de cabeça e acúmulo de gases.\n• Aeração na Gastronomia: peneirar farinhas, soltar o arroz com garfo após o descanso e armazenar ervas secas longe de umidade dependem do controle fino do ar.\n3. Espiritualidade sob a Aprovação do Salvador:\n• Nas Escrituras, o mesmo termo designa vento, fôlego e Espírito (Ruach no hebraico, Pneuma no grego). Cada respiração é um empréstimo direto da misericórdia de Deus — lembrar disso acalma a mente e guarda a língua antes de falar.',
            ancestralRoots:
              'Da respiração consciente nas tradições orientais (Pranayama / Qi Gong) e na tradição nórdica do ar fresco matinal até o sopro de vida em Gênesis e o sopro de paz de Cristo sobre os discípulos, todas as culturas sábias reconheceram que quem governa a respiração governa a própria mente.',
            steps: [
              'Regra 4-2-6 no pico do almoço ou no trânsito: inspire pelo nariz contando até 4, faça pausa suave de 2 segundos e solte bem devagar contando até 6 — repita 5 ciclos para zerar a tensão.',
              'Ao acordar e ao fechar a cozinha, abra portas e janelas por pelo menos 10 minutos para renovação total do ar ambiente.',
              'Antes de responder a uma situação difícil (cliente, equipe ou família), faça uma expiração longa silenciosa pedindo sabedoria ao Salvador.',
            ],
            neverDo: [
              'NUNCA trabalhe com vários queimadores acesos em cozinha completamente fechada sem renovação de ar.',
              'NUNCA ignore cheiro de gás — não acenda interruptores nem chamas; feche o registro, abra todas as portas/janelas e evacue até dissipar.',
            ],
            biblicalRef: {
              verse: 'Gênesis 2:7 · Salmos 150:6 · João 20:22',
              quote:
                'Tudo quanto tem fôlego louve ao Senhor.',
              application:
                'Respirar com profundidade, postura digna e gratidão honra o próprio Sopro da Vida que o Criador nos confia a cada segundo.',
            },
          },
          {
            id: 'anc-elemento-terra',
            title: 'Terra — Solo Vivo, Minerais, Alimento Íntegro, Aterramento & A Boa Terra',
            summary:
              'Tudo o que nutre o corpo físico nasce da terra. Honrar os minerais, as raízes, o aproveitamento integral e a humildade constrói saúde estrutural e prosperidade duradoura.',
            naturalWisdom:
              '1. Nutrição Mineral que Vem da Terra:\n• Raízes e Tubérculos Reais (mandioca, inhame, batata-doce, cará, beterraba, cenoura, cúrcuma, gengibre) concentram minerais profundos (potássio, magnésio, ferro, manganês, silício) e energia limpa de liberação gradual — base da força física de quem trabalha pesado.\n• Sementes, Grãos e Folhas Escuras: gergelim, abóbora, feijões, couve e ora-pro-nóbis constroem ossos, músculos, sangue forte e imunidade.\n• Geoterapia (Argila Medicinal): uso externo de argila estéril (verde/branca) em compressas sobre pele íntegra ajuda a drenar calor inflamatório e aliviar fadiga muscular.\n2. Contato com a Terra & Zero Desperdício:\n• Aterramento (Pés na Terra/Grama): caminhar alguns minutos descalço na terra limpa, areia ou grama ao ar livre ajuda a descarregar tensão nervosa acumulada e restaurar a sensação de presença e estabilidade.\n• Aproveitamento Integral na Cozinha: cascas bem higienizadas, talos de salsinha/coentro/couve e aparas limpas de legumes viram caldos nutritivos, farofas ricas e composto orgânico — nada do que a terra deu com esforço deve ir para o lixo sem respeito.\n3. Espiritualidade sob a Aprovação do Salvador:\n• A terra ensina a lei da semeadura e da paciência: ninguém colhe na mesma hora em que planta, mas a boa terra — humilde, limpa de espinhos e regada com constância — multiplica o fruto no tempo certo.',
            ancestralRoots:
              'Os povos indígenas do Brasil, os agricultores africanos e quilombolas, os camponeses do Mediterrâneo e os agricultores bíblicos tratavam o solo como herança viva a ser cuidada, descansada (ano sabático da terra) e jamais esgotada por ganância.',
            steps: [
              'Inclua raízes e folhas verde-escuras semanalmente na mesa da família e valorize ingredientes frescos de feiras e produtores locais.',
              'Transforme talos limpos (coentro, salsinha, couve) e aparas de cebola/alho/cenoura em caldo-base caseiro em vez de usar temperos industriais.',
              'Sempre que possível, toque a terra viva (horta de temperos em vasos ou quintal) e pise descalço na grama/terra por 10 minutos para desacelerar o sistema nervoso.',
            ],
            biblicalRef: {
              verse: 'Salmos 104:14 · Mateus 13:8',
              quote:
                'Fazes crescer a erva para o gado, e a verdura para o serviço do homem, para fazer sair da terra o pão.',
              application:
                'Trabalhar com honestidade, cuidar do alimento sem desperdício e cultivar um coração humilde como "boa terra" traz frutos duradouros sob a bênção do Salvador.',
            },
          },
          {
            id: 'anc-elemento-eter',
            title: 'Éter — Espaço Limpo, Silêncio, Ordem, Vibração Saudável & Presença do Salvador',
            summary:
              'O quinto elemento — o espaço invisível onde Água, Fogo, Ar e Terra se organizam. Sem espaço, silêncio e ordem sob a luz do Salvador, até os melhores recursos geram ruído e cansaço.',
            naturalWisdom:
              '1. O que é o Éter na Prática Real (Sem Misticismo Obscuro):\n• Na filosofia natural clássica (Quintessência) e nas tradições antigas (Akasha / Espaço), o quinto elemento representa o **campo livre, o silêncio, a luz, o som e a ordem invisível** que permite aos outros quatro elementos fluírem sem caos.\n• Espaço Físico na Cozinha (Mise en Place): uma bancada entulhada gera estresse visual, troca de ingredientes e atraso. Deixar espaço livre e limpo entre cada estação é aplicar o elemento Éter na linha de produção.\n• Espaço no Corpo (Pausas Digestivas & Sono): comer sem parar o dia inteiro sobrecarrega o organismo. Criar espaços limpos entre refeições e proteger 7h–8h de sono profundo noturno permite limpeza neural e reparo celular.\n• Espaço Sonoro & Mental (Som, Palavra & Silêncio): o som viaja pelo espaço e altera diretamente o batimento cardíaco e o sistema nervoso. Ruído constante, gritaria, fofoca e excesso de telas intoxicam o ambiente; silêncio consciente, palavras edificantes e música serena organizam o coração e a cozinha.\n2. Discernimento Espiritual sob a Aprovação do Salvador:\n• Toda busca por harmonia, paz e energia limpa só é verdadeiramente segura quando submetida à luz, verdade e aprovação de Jesus Cristo — o Salvador que sustenta toda a criação. Rejeite práticas obscuras, superstições ou rituais vazios; abrace a simplicidade luminosa da oração sincera, da consciência limpa, do amor ao próximo e da ordem prática.',
            ancestralRoots:
              'Pitágoras estudou a harmonia matemática das ondas sonoras e do espaço; as tradições orientais nomearam o espaço/silêncio como a matriz da clareza mental; e as Escrituras revelam a fonte pessoal dessa ordem cósmica: a Palavra Viva (Logos) por meio de quem todas as coisas foram feitas e em quem tudo subsiste.',
            steps: [
              'Crie 10 minutos diários de silêncio real (sem celular, sem TV, sem cobranças) para ouvir sua própria consciência, orar ao Salvador e alinhar as prioridades do dia.',
              'Mantenha a cozinha com "espaço que respira": guarde imediatamente o que já foi usado, elimine objetos quebrados ou sem uso e mantenha comunicação calma e respeitosa no turno.',
              'Proteja a atmosfera da casa e do trabalho: escolha bem o que entra pelos ouvidos e olhos (música, conversas, notícias) — paz interior se constrói com filtros saudáveis.',
            ],
            neverDo: [
              'NUNCA misture espiritualidade saudável com superstições, medo ou práticas contrárias à luz da Palavra e ao discernimento sereno.',
              'NUNCA encha todas as horas do dia de ruído, tela e correria sem pausas — mente sem espaço perde a visão estratégica.',
            ],
            biblicalRef: {
              verse: 'Colossenses 1:17 · Hebreus 1:3 · 1 Coríntios 14:40',
              quote:
                'Ele é antes de todas as coisas, e todas as coisas subsistem por ele.',
              application:
                'Quando submetemos nossos planos, nossa cozinha, nossas palavras e nossa saúde à aprovação do Salvador, água, fogo, ar, terra e espaço entram em ordem viva — gerando paz real para quem serve e para quem se alimenta.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-8',
        number: 'Capítulo 08',
        title: 'Jejum & Desjejum: Tipos, Fundamentos, Horários, Benefícios & Estratégia',
        subtitle:
          'A ciência do descanso digestivo, a arte segura de quebrar o jejum sem pico glicêmico e o fundamento espiritual aprovado pelo Salvador — incluindo aplicação prática no almoço da casa.',
        lessons: [
          {
            id: 'anc-jejum-fundamentos-tipos',
            title: 'Jejum: Fundamentos Biológicos & Espirituais, Tipos, Horários e Funções',
            summary:
              'Como o jejum ativa limpeza celular (autofagia), restaura a sensibilidade à insulina e afina o discernimento espiritual quando vivido com sobriedade e sob a aprovação do Salvador.',
            naturalWisdom:
              '1. O que acontece no corpo hora a hora durante o jejum:\n• 0h a 4h (Fase Digestiva): o corpo absorve a refeição, a insulina sobe e a energia vem da glicose recém-ingerida.\n• 4h a 12h (Queda da Insulina & Descanso Gástrico): o estômago esvazia, o pâncreas descansa e o organismo passa a usar o glicogênio estocado no fígado.\n• 12h a 16h (Virada Metabólica / Cetose Leve): a insulina atinge níveis baixos estáveis, o corpo mobiliza gordura estocada como combustível limpo e o cérebro ganha nitidez sem sonolência.\n• 16h a 24h+ (Autofagia & Renovação Celular): o organismo aciona a "faxina biológica" (autofagia — premiada com o Nobel de Medicina), reciclando proteínas defeituosas, reduzindo inflamação silenciosa e estimulando o hormônio do crescimento natural (GH) que preserva massa muscular.\n\n2. Principais Tipos de Jejum & Horários Práticos:\n• Jejum Fisiológico Circadiano (12/12): o mais seguro e natural para começar — jantar até 19h30/20h e tomar café da manhã às 7h30/8h. Respeita o relógio biológico (comer com luz do sol, descansar à noite).\n• Jejum Intermitente 14/10 ou 16/8: janela de alimentação de 8h a 10h (ex.: última refeição às 19h30 e primeira refeição — o desjejum — entre 11h30 e 12h30, exatamente no horário do almoço!). Durante as horas de jejum entram apenas água pura, água com pitada de sal integral ou chá/café puro sem açúcar, sem adoçante e sem leite.\n• Jejum de Daniel (Jejum Parcial de Pureza): período de 7 a 21 dias abstendo-se de carnes pesadas, doces, álcool e ultraprocessados, alimentando-se apenas de legumes, frutas, grãos integrais, sementes e água (Daniel 1:12; 10:2-3) — excelente para desinflamar o corpo e disciplinar o paladar.\n• Jejum de 24 horas (Ex.: jantar a jantar) & Jejum Espiritual de Oração: praticado pontualmente com saúde estável, água limpa e propósito claro diante de Deus — nunca para exibição, mas para humildade, domínio próprio, libertação de ansiedades e escuta espiritual (Mateus 6:16-18; Isaías 58:6-9).',
            ancestralRoots:
              'Nas Escrituras, o próprio Salvador jejuou, ensinou sobre a postura secreta e sincera no jejum (Mateus 6:16-18) e mostrou que o verdadeiro jejum que agrada a Deus vem acompanhado de justiça, paz e partilha do pão com quem tem fome (Isaías 58:6-7). Hipócrates (Grécia), a tradição etíope (Tsom) e os antigos povos do Mediterrâneo também reconheciam que comer sem parar sobrecarrega a digestão e impede o corpo de se auto-reparar.',
            steps: [
              'Comece pelo básico antes de avançar: consolide 2 semanas de jejum noturno 12/12 (jantando 3 horas antes de dormir) antes de testar 14/10 ou 16/8.',
              'Hidratação obrigatória durante o jejum: beba água pura regularmente; em jejuns de 16h+ ou dias muito quentes na cozinha/moto, uma pitada mínima de sal marinho/integral na água repõe sódio e evita dor de cabeça ou tontura.',
              'Alinhe jejum com propósito espiritual: troque a pressa e o celular por 5 minutos de oração silenciosa ao Salvador — jejum sem paz vira apenas fome irritada.',
            ],
            neverDo: [
              'NUNCA faça jejum prolongado sendo gestante, lactante, criança/adolescente em crescimento, pessoa com histórico de transtorno alimentar, baixo peso extremo ou diabético usando insulina/hipoglicemiantes sem acompanhamento médico.',
              'NUNCA encare jejum como punição ou pretexto para exagerar em frituras e doces quando abrir a janela alimentar.',
            ],
            biblicalRef: {
              verse: 'Mateus 6:16-18 · Isaías 58:6-8 · 1 Coríntios 9:27',
              quote:
                'Tu, porém, quando jejuares, unge a tua cabeça, e lava o teu rosto... e teu Pai, que vê em secreto, te recompensará.',
              application:
                'Sob a aprovação do Salvador, o jejum nunca é teatro religioso nem extremo destrutivo — é disciplina silenciosa de domínio próprio que limpa o corpo, acalma a alma e alinha o coração à vontade de Deus.',
            },
          },
          {
            id: 'anc-desjejum-estrategia-negocio',
            title: 'A Arte do Desjejum Seguro & Como Incluir na Estratégia da Farofa Suburbana',
            summary:
              'Como quebrar o jejum protege o estômago e evita picos de glicose — e por que o almoço caseiro de 11h–14h é a maior oportunidade comercial para quem pratica jejum.',
            naturalWisdom:
              '1. A Regra de Ouro do Desjejum (Quebra de Jejum):\nQuebrar um jejum de 14h a 24h com açúcar refinado, pão branco puro, refrigerante ou fritura pesada gera um choque violento de insulina, queda de energia (sono súbito) e irritação no estômago vazio.\n• Ordem inteligente de entrada no organismo:\n  1º) Líquido & Minerais: 1 copo de água pura (ou água morna com gotas de limão / caldo leve natural) 10 a 15 minutos antes de comer.\n  2º) Fibras & Proteína Limpa primeiro: folhas verdes, legumes cozidos, ovos ou proteína grelhada/assada forram o intestino e criam uma "malha" que amortece a absorção de carboidratos.\n  3º) Carboidratos Reais & Gordura Boa: feijão bem cozido, raízes (aipim, batata-doce), arroz em medida equilibrada, azeite extravirgem ou abacate — energia constante por horas, sem peso.\n\n2. Como Incluir na Estratégia do Negócio (Farofa Suburbana):\n• O Horário Perfeito (11h30–13h00): a enorme maioria das pessoas que praticam jejum intermitente (16/8) faz a ÚLTIMA refeição às 19h30/20h e QUEBRA O JEJUM exatamente no almoço! O nosso horário de pico é literalmente o horário do desjejum delas.\n• Posicionamento "Almoço de Comida de Verdade para Desjejum Limpo": nossa comida já tem os pilares ideais (proteína fresca na chapa/forno, feijão de remolho sem química, legumes/salada viva, zero tempero artificial) — basta comunicar isso claramente!\n• Ações Práticas de Cardápio & Vendas (Sem Complicar a Cozinha):\n  – Opção inteligente já pronta no fluxo atual: destacar na descrição e nos Stories que o cliente pode montar o almoço "Desjejum Limpo" (ex.: escolher proteína grelhada/peixe + opção "Sem Arroz" ou porção leve + salada fresca + água/suco natural sem açúcar).\n  – Porção Proteica + Salada / Legumes: divulgar a aba de Porções (filé grelhado, ovos, salada fresca, caldo) como opção leve para quem está voltando de jejum de 24h.\n  – Conteúdo educativo curto no Status/Instagram às 10h30: "Fazendo jejum até o almoço? Quebre seu jejum com comida de verdade, tempero natural e proteína feita na hora — peça pelo app."',
            steps: [
              'Na sua rotina pessoal, mastigue devagar os primeiros 5 garfos do desjejum — o estômago vazio precisa de 10 minutos para enviar o sinal de saciedade ao cérebro.',
              'Na operação da loja, use a observação do pedido e a opção de escolher/dispensar acompanhamentos para atender com excelência clientes em dieta limpa ou quebra de jejum sem criar ingredientes novos nem aumentar estoque.',
              'Teste 1 vez por semana um Prato do Dia focado em alta saciedade limpa (ex.: Peixe Assado ou Frango Grelhado com legumes na manteiga/azeite e feijão leve) e acompanhe a margem na Calculadora.',
            ],
            biblicalRef: {
              verse: 'Eclesiastes 10:17 · 1 Timóteo 4:4-5',
              quote:
                'Bem-aventurada tu, ó terra... cujos príncipes comem a tempo, para refazerem as forças, e não para bebedice.',
              application:
                'Comer no tempo certo, com comida honesta e propósito de restaurar forças, une saúde pessoal com um diferencial comercial autêntico que fideliza clientes conscientes.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-9',
        number: 'Capítulo 09',
        title: 'Paciência, Poder da Palavra, do Som, da Vibração & do Verbo',
        subtitle:
          'Domínio próprio no tempo certo e a força real da comunicação, da acústica e da Palavra — sempre firmados na verdade e sob a aprovação do Salvador.',
        lessons: [
          {
            id: 'anc-ciencia-espiritualidade-paciencia',
            title: 'Paciência Ativa (Longanimidade): Neurociência, Cozinha, Trânsito & Negócios',
            summary:
              'Paciência não é passividade nem lentidão — é força sob controle, clareza estratégica de enxadrista e maturidade espiritual que impede decisões precipitadas.',
            naturalWisdom:
              '1. O que é Paciência de Verdade:\nNa origem das palavras e nas Escrituras, "longanimidade" (paciência) significa "ânimo longo" — a capacidade de manter a mente fria, o coração firme e a ação precisa enquanto atravessa pressão, demora ou provocação.\n2. Neurociência da Paciência:\n• Quando surge um imprevisto (atraso na chapa, cliente impaciente, fechada no trânsito de moto), a amígdala cerebral dispara adrenalina em menos de 0,2 segundos pedindo reação impulsiva.\n• O córtex pré-frontal (centro do cálculo, estratégia e empatia) precisa de 4 a 6 segundos de pausa respiratória para assumir o comando. Quem domina esses 6 segundos evita 90% dos prejuízos financeiros, acidentes de moto e brigas inúteis.\n3. As 4 Arenas da Paciência na Nossa Operação:\n• Na Panela: dourar cebola, selar carne sem mexer antes da hora, deixar o caldo reduzir — a pressa queima por fora e deixa cru por dentro; a paciência constrói sabor impossível de imitar.\n• No Pico (11h–14h): pressa desordenada gera erro de comanda e retrabalho (que custa 3x mais tempo); ritmo firme com calma entrega mais marmitas por hora com zero erro.\n• Na Moto: 1 minuto ganho furando sinal ou discutindo no trânsito pode custar a vida ou o sustento da família; paciência na rua é proteção.\n• No Crescimento do Negócio: assim como na horta e no xadrez, construir reputação sólida no bairro exige constância diária sem atalhos desonestos.',
            ancestralRoots:
              'Nas Escrituras, a paciência (longanimidade) é fruto direto do Espírito de Deus (Gálatas 5:22) e marca dos sábios (Provérbios 14:29; 16:32). Todas as escolas sérias de ofício — da agricultura familiar ao xadrez e à gastronomia clássica — confirmam que quem respeita o tempo de maturação colhe resultados permanentes.',
            steps: [
              'Regra dos 6 Segundos sob Provocação: antes de responder uma mensagem ríspida ou reagir a um atraso, inspire fundo pelo nariz, solte devagar e pergunte: "Qual resposta resolve o problema sem ferir nem gerar prejuízo?"',
              'Transforme espera em preparo: enquanto aguarda um pagamento, um semáforo ou um cozimento, use o tempo para conferir o próximo passo, ajustar a postura ou fazer uma oração breve de agradecimento.',
              'Separe urgência real de ansiedade: urgência se resolve com foco silencioso e sequência lógica; ansiedade apenas faz barulho e aumenta a chance de erro.',
            ],
            biblicalRef: {
              verse: 'Provérbios 16:32 · Tiago 1:4 · Gálatas 5:22',
              quote:
                'Melhor é o que tarda em irar-se do que o poderoso, e o que controla o seu ânimo do que aquele que toma uma cidade.',
              application:
                'A paciência aprovada pelo Salvador é poder dominado pelo amor e pela sabedoria — protege a saúde, blinda a equipe no pico e sustenta a prosperidade de longo prazo.',
            },
          },
          {
            id: 'anc-poder-palavra-som-vibracao-verbo',
            title: 'Poder da Palavra, do Som, da Vibração & do Verbo (À Luz do Salvador)',
            summary:
              'Da física das ondas sonoras à autoridade espiritual do Verbo: como o que falamos, ouvimos e entoamos molda o cérebro, o ambiente da cozinha e a paz das relações.',
            naturalWisdom:
              '1. O Fundamento Supremo — O Verbo:\nNas Escrituras, o universo foi trazido à existência pela Palavra falada de Deus, e o próprio Salvador é revelado como o Verbo Vivo (João 1:1,14). Falar não é apenas emitir ruído — é dar forma a decisões, vínculos, direção e atmosfera espiritual.\n2. Física Real do Som & da Vibração (Espectro Acústico e Biologia):\n• Todo som é uma onda mecânica de vibração que viaja pelo ar e pelos líquidos do corpo (composto de ~70% água), sendo traduzida pelo ouvido interno diretamente em impulsos elétricos no sistema nervoso autônomo.\n• Ruído agressivo, gritaria constante, reclamação e música caótica mantêm cortisol e adrenalina elevados, estreitam o foco visual, aceleram o batimento cardíaco e aumentam erros operacionais.\n• Voz firme e calma, música instrumental harmoniosa ou louvor sereno em volume moderado, além da própria entonação respiratória (cantar baixo, ler em voz pausada, orar em paz) estimulam o nervo vago, reduzem a pressão arterial e melhoram a digestão e a clareza mental.\n3. O Poder Prático da Palavra na Vida e na Cozinha:\n• Palavras constroem ou destroem em segundos: uma instrução clara, objetiva e respeitosa ("Confere o talher e o troco da #42, por favor") cria ordem; ironia, grito ou murmuração contamina toda a equipe e gera esquecimentos em cadeia.\n• Autodiálogo: o modo como você fala consigo mesmo na dificuldade define se você entra em modo derrota ou em modo solução. Fale verdade com firmeza e fé, nunca maldição ou derrotismo sobre sua casa e seu trabalho.',
            ancestralRoots:
              'A Bíblia declara que "a morte e a vida estão no poder da língua" (Provérbios 18:21) e mostra Davi acalmando a perturbação interior de Saul com música harmoniosa na harpa (1 Samuel 16:23). Ao longo da história, músicos, físicos (como os estudos de acústica e ressonância em placas de Chladni) e educadores confirmaram que som organizado traz ordem e atenção, enquanto ruído caótico gera fadiga. Rejeitamos superstições ou "mantras" fora de Cristo; honramos a física real da Criação e a autoridade da Palavra sob a aprovação do Salvador.',
            steps: [
              'Auditoria Sonora da Cozinha: troque gritaria e rádio/noticiário alarmista durante o preparo por comunicação clara em tom firme e música instrumental calma ou louvor sereno em volume confortável.',
              'Protocolo da Palavra Limpa no Turno: zero xingamento, zero fofoca e zero reclamação derrotista enquanto manipula alimento — substitua reclamação por diagnóstico prático ("Faltou cebola → anotar na lista de compras agora").',
              'Atendimento que Acolhe pelo Som da Voz: ao gravar áudio ou atender no balcão/WhatsApp, sorria levemente antes de falar — a musculatura facial muda a ressonância da voz e o cliente sente respeito e confiança instantâneos.',
            ],
            neverDo: [
              'NUNCA use palavras de humilhação ou gritos no pico do almoço — além de ferir pessoas, o choque de adrenalina trava a memória de trabalho da equipe e multiplica os erros nas marmitas.',
              'NUNCA confunda o poder real da palavra e da fé em Cristo com crendices mágicas ou fórmulas místicas alheias às Escrituras.',
            ],
            biblicalRef: {
              verse: 'João 1:1 · Provérbios 18:21 · Efésios 4:29 · 1 Samuel 16:23',
              quote:
                'No princípio era o Verbo, e o Verbo estava com Deus... A morte e a vida estão no poder da língua... Não saia da vossa boca nenhuma palavra torpe, mas só a que for boa para promover a edificação.',
              application:
                'Falar com verdade, mansidão e clareza, cuidar do ambiente sonoro da casa e abençoar o trabalho em nome do Salvador traz ordem física, equilíbrio emocional e paz duradoura.',
            },
          },
        ],
      },
      {
        id: 'anc-cap-10',
        number: 'Capítulo 10',
        title: 'Linguagem do Corpo: Sinais dos Órgãos, Alertas de Saúde & Sinais de Bem-Estar',
        subtitle:
          'O corpo nunca adoece em silêncio absoluto — ele sussurra antes de gritar. Aprenda a ler os sinais de alerta precoce e também a reconhecer os marcadores reais de saúde plena.',
        lessons: [
          {
            id: 'anc-sinais-corpo-orgaos',
            title: 'Como o Corpo Comunica: Sinais Precoces por Órgão, Ocorrências & Estados de Saúde',
            summary:
              'Um mapa objetivo dos recados diários que pele, olhos, língua, urina, digestão, sono e músculos enviam antes de um problema se agravar.',
            naturalWisdom:
              'O corpo humano é uma engenharia extraordinária criada por Deus com sensores contínuos. Ler seus sinais precoces permite corrigir hábitos (água, sono, comida, descanso) a tempo — e saber exatamente quando procurar um médico:\n\n• Hidratação & Rins (Urina e Sede): urina amarelo-escura, com cheiro forte ou ardência sinaliza desidratação ou início de infecção urinária; sede extrema com urina muito frequente pede exame de glicemia; inchaço persistente em tornozelos e pálpebras pede avaliação renal/cardíaca.\n• Fígado, Vesícula & Metabolismo: boca amarga ao acordar, náusea após gordura, cansaço pesado sem motivo, coceira difusa ou olhos/pele amarelados (icterícia = avaliação médica imediata!).\n• Estômago & Intestino (O Segundo Cérebro): estufamento logo após comer, azia frequente, gases fétidos, fezes ressecadas em bolinhas (falta de água/fibras) ou diarreia recorrente indicam inflamação digestiva, pressa ao mastigar ou intolerância alimentar.\n• Coração & Circulação: falta de ar em esforços pequenos, palpitações em repouso, pés/mãos constantemente gelados ou formigando, dor/aperto no peito irradiando para braço/mandíbula/costas (EMERGÊNCIA — SAMU 192!).\n• Pulmões & Oxigenação: respiração curta pela boca, suspiros frequentes, tosse persistente por mais de 3 semanas ou chiado no peito pedem investigação respiratória.\n• Cérebro, Sistema Nervoso & Estresse: mandíbula travada (bruxismo), ombros sempre rígidos, irritabilidade por coisa pequena, névoa mental após almoço (excesso de açúcar/carboidrato refinado), tontura ao levantar rápido (hidratação/pressão/ferro) ou dor de cabeça recorrente.\n• Pele, Unhas, Cabelos & Língua: lábios rachados e língua esbranquiçada/ressecada (desidratação ou sobrecarga digestiva); unhas quebradiças com sulcos profundos e queda acentuada de cabelo (déficit de ferro, zinco, proteína, B12 ou estresse prolongado); olheiras fundas e acne inflamatória recorrente (sono pobre + açúcar/inflamação intestinal).',
            steps: [
              'Faça um "Check-up de 60 Segundos" toda manhã ao acordar: observe cor da urina, umidade da boca/língua, disposição ao levantar e leveza do abdômen.',
              'Quando surgir um sinal recorrente (ex.: sonolência forte após o almoço ou dor de cabeça às 16h), anote por 3 dias o que bebeu, comeu e quantas horas dormiu — o padrão quase sempre revela a causa real.',
              'Sinais Vermelhos (NUNCA espere passar sozinho): dor no peito, falta de ar súbita, febre alta persistente (>38,5 °C), sangue nas fezes/urina/tosse, perda de peso rápida inexplicada, desmaio, visão dupla ou fraqueza súbita de um lado do corpo → procure atendimento médico ou SAMU 192 imediatamente.',
            ],
            caution:
              'Observar os sinais do corpo é prevenção inteligente e autoconhecimento — nunca substitui exames laboratoriais nem diagnóstico médico profissional quando sintomas persistem.',
            biblicalRef: {
              verse: 'Salmos 139:14 · Provérbios 27:12',
              quote:
                'Eu te louvarei, porque de um modo assombroso, e tão maravilhoso fui feito... O avisado vê o mal e esconde-se.',
              application:
                'Escutar os avisos sutis do corpo com prudência e humildade é zelar pelo templo que o Criador projetou com perfeição.',
            },
          },
          {
            id: 'anc-sinais-bem-estar-saude-plena',
            title: 'Os 10 Sinais Reais de Bem-Estar & Saúde Equilibrada (Como Saber que Está no Caminho Certo)',
            summary:
              'Saúde não é apenas "não estar no hospital" — conheça os indicadores positivos que confirmam que corpo, mente e espírito estão operando em harmonia.',
            naturalWisdom:
              'Assim como o corpo avisa quando algo está errado, ele também dá sinais claros e mensuráveis quando água, alimentação, sono, movimento e paz espiritual estão alinhados:\n1. Acordar Restaurado: despertar com clareza mental em poucos minutos, sem depender de litros de café ou açúcar para "ligar o motor".\n2. Digestão Silenciosa e Regular: comer e sentir energia limpa — sem azia, sem gases dolorosos, sem estufamento e com evacuação diária macia e sem esforço.\n3. Urina Clara (Amarelo-Palha): sinal simples e fiel de boa hidratação celular e rins trabalhando leves.\n4. Fome Verdadeira vs. Compulsão: sentir fome gradual e estável nos horários das refeições, sem tremedeira, irritação súbita ou desespero por doce.\n5. Respiração Nasal Calma & Ritmo Cardíaco Estável: respirar pelo nariz naturalmente no repouso, com ombros relaxados e boa resistência para subir escadas ou cumprir o turno em pé.\n6. Pele Viçosa, Unhas Firmes & Boa Cicatrização: pequenos arranhões fecham rápido e limpos; cabelo com brilho natural e boa hidratação labial.\n7. Mente Lúcida & Estabilidade Emocional: capacidade de resolver imprevistos no trabalho sem explodir nem travar, recuperando a calma rapidamente após momentos tensos.\n8. Sono Profundo & Contínuo: adormecer sem lutar por horas contra pensamentos acelerados e acordar sem sensação de "ressaca".\n9. Ausência de Dores Crônicas de Rotina: levantar, agachar e trabalhar com mobilidade firme (sinal de coluna preservada, músculo ativo e baixa inflamação).\n10. Alegria Serena & Gratidão Espontânea: sentir paz no peito ao iniciar e encerrar o dia, com disposição genuína para servir bem a família e os clientes sob a bênção do Salvador.',
            steps: [
              'Use os 10 sinais acima como painel mensal de saúde: se 2 ou 3 deles caírem numa semana, ajuste imediatamente sono, água pura, luz do sol e alimentação antes que vire doença.',
              'Celebre os sinais de bem-estar com gratidão — reconhecer o corpo funcionando bem fortalece constância nos bons hábitos.',
            ],
            biblicalRef: {
              verse: '3 João 1:2 · Provérbios 17:22',
              quote:
                'Amado, desejo que te vá bem em todas as coisas, e que tenhas saúde, assim como bem vai a tua alma.',
              application:
                'Saúde integral une corpo bem cuidado, mente sóbria e alma em paz com o Salvador — o alicerce silencioso para uma vida longa e um negócio próspero.',
            },
          },
        ],
      },
    ],
  },

  /* ==========================================================================
   * MÓDULO 4 — FARMÁCIA VIVA DA COZINHA (SINERGIAS, PREPAROS & CAUTELAS)
   * ========================================================================== */
  {
    id: 'farmacia',
    shortLabel: 'Farmácia Viva',
    title: 'Farmácia Viva da Cozinha: Sinergias, Temperos & Preparos',
    subtitle: 'A química natural real que multiplica o poder nutritivo de cada prato servido.',
    foundationNote:
      'O modo como você corta, deixa de molho, combina e aquece um alimento pode multiplicar ou destruir seus compostos bioativos. Técnica simples = nutrição elevada.',
    chapters: [
      {
        id: 'far-cap-1',
        number: 'Capítulo 01',
        title: 'As 6 Sinergias de Ouro nos Preparos Diários',
        subtitle: 'Combinações cientificamente comprovadas e validadas por séculos de tradição.',
        lessons: [
          {
            id: 'far-sinergias',
            title: 'Como Ativar o Poder Máximo de Cada Ingrediente na Panela',
            summary:
              'Pequenos gestos na cozinha que multiplicam absorção de nutrientes e reduzem substâncias inflamatórias.',
            steps: [
              '1. Cúrcuma + Pimenta-do-Reino + Azeite/Gordura boa: a piperina da pimenta-do-reino moída na hora aumenta em até 20 vezes a biodisponibilidade da curcumina (potente anti-inflamatório natural), e a gordura boa permite sua absorção intestinal.',
              '2. Regra dos 10 Minutos do Alho: amasse ou pique o alho e deixe descansar 10 minutos antes de ir ao fogo. O contato com o ar ativa a enzima alinase, formando alicina (protetor cardiovascular e antimicrobiano natural) que sobrevive melhor ao cozimento breve.',
              '3. Remolho Inteligente do Feijão (12h + gotas de limão + louro): trocar a água do remolho remove fitatos e oligossacarídeos que bloqueiam ferro/zinco e causam gases; cozinhar com folha de louro melhora drasticamente a digestibilidade.',
              '4. Vitamina C + Ferro Vegetal: servir feijão, couve ou lentilha junto com limão espremido, tomate ou laranja natural multiplica a absorção de ferro não-heme (combate real à anemia e fadiga).',
              '5. Amido Resistente no Arroz e Raízes: resfriar e reaquecer levemente arroz, batata ou mandioca transforma parte do amido em amido resistente — alimento prebiótico para bactérias boas do intestino e menor pico de açúcar no sangue.',
              '6. Ervas Delicadas Sempre no Final: salsinha, cebolinha, coentro, manjericão e hortelã entram com o fogo DESLIGADO para preservar óleos essenciais, clorofila e vitamina C.',
            ],
            ancestralRoots:
              'Cozinheiras ancestrais africanas, indígenas, hebraicas e orientais já praticavam o remolho de grãos, o louro no feijão, o limão sobre folhas e o uso de especiarias inteiras moídas na hora muito antes de os laboratórios modernos batizarem a "biodisponibilidade".',
            biblicalRef: {
              verse: '1 Coríntios 10:31',
              quote:
                'Portanto, quer comais, quer bebais ou façais outra qualquer coisa, fazei tudo para a glória de Deus.',
              application:
                'Excelência no preparo do feijão, do tempero vivo e da higiene não é detalhe técnico — é honra prática a quem come e ao Criador.',
            },
          },
          {
            id: 'far-chas-infusoes',
            title: 'Chás, Infusões, Decocções e Contraindicações Reais',
            summary:
              'Como extrair os princípios ativos sem queimar a planta — e quando ter cautela.',
            steps: [
              'Infusão (folhas, flores e ervas tenras — camomila, cidreira, hortelã, hibisco, espinheira-santa, chá verde): desligue o fogo ao iniciar fervura, coloque a erva, tampe por 5 a 10 minutos e coe. Tampar impede que os óleos essenciais evaporem.',
              'Decocção (raízes, cascas e sementes duras — gengibre, cúrcuma fresca, canela em pau, erva-doce, cravo): ferva em fogo baixo por 5 a 10 minutos com panela tampada para extrair os compostos internos.',
              'Uso de água limpa e panela inerte: prefira água filtrada e chaleira de vidro, esmalte ou inox (evite ferver ervas ácidas como hibisco em panela de alumínio riscado).',
            ],
            neverDo: [
              'NUNCA assuma que "por ser natural não tem contraindicação" — plantas têm química real e potente.',
              'Gestantes e lactantes: evitar hibisco, canela em doses concentradas, boldo, carqueja, sene e óleos essenciais ingeridos sem liberação obstétrica.',
              'Quem usa anticoagulantes (varfarina/AAS): cuidado com excesso concentrado de gengibre, cúrcuma em cápsula, alho em cápsula ou chá verde em altas doses — converse sempre com o médico.',
              'Hipertensos descompensados: evitar plantas estimulantes (guaraná em pó concentrado, gengibre em excesso, alcaçuz, erva-mate em exagero).',
              'Crianças pequenas: chás apenas suaves e sob orientação pediátrica; mel puro NUNCA para bebês menores de 1 ano (risco de botulismo infantil).',
            ],
            biblicalRef: {
              verse: 'Oséias 4:6',
              quote: 'O meu povo foi destruído, porque lhe faltou o conhecimento.',
              application:
                'Conhecimento verdadeiro traz luz e responsabilidade: unir a potência das plantas da criação com discernimento claro sobre doses e limites protege toda a família.',
            },
          },
          {
            id: 'far-alquimia-etiope-oriental',
            title: 'Alquimia de Especiarias Etíopes & Orientais (Berbere, Caldos Quentes & Tônicos)',
            summary:
              'Como preparar misturas aromáticas vivas em casa ou na cozinha comercial, substituindo temperos químicos por proteção celular real.',
            naturalWisdom:
              'Na tradição etíope (mistura Berbere) e na tradição oriental (especiarias tostadas a seco), aquecer sementes inteiras por 60 a 90 segundos em frigideira seca antes de moer libera óleos essenciais profundos, multiplica o perfume e potencializa compostos anti-inflamatórios e digestivos sem precisar abusar do sal.',
            ancestralRoots:
              'Feno-grego, cardamomo, coentro em grão, cominho, cravo, canela-do-ceilão, cúrcuma, gengibre e pimenta-do-reino atravessaram rotas antigas entre a Etiópia, Jerusalém e o Oriente justamente porque preservavam alimentos, aqueciam o sangue e fortaleciam viajantes e trabalhadores.',
            steps: [
              'Tempero Vivo Inspiração Berbere (sem químicos): toste levemente em frigideira seca sementes de coentro, cominho, feno-grego e 2 cravos; triture e misture com páprica doce/defumada, cúrcuma, gengibre em pó, alho desidratado e pitada de pimenta-do-reino — extraordinário em carnes de panela, frango e lentilha.',
              'Tônico Morno Matinal Oriental & Ancestral: água morna (nunca fervente) com 2 fatias finas de gengibre fresco, 1 pitada de cúrcuma, 1 pitada de canela verdadeira e gotas de limão fresco — desperta o fogo digestivo com suavidade.',
              'Caldo Restaurador de Fogo Lento: cebola com casca limpa, alho amassado, talos de salsinha/coentro, gengibre fresco, louro e cúrcuma cozidos em fogo baixo por 40 minutos — base limpa para arroz, feijão e carnes.',
            ],
            caution:
              'Especiarias termogênicas (pimenta forte, gengibre concentrado e canela em excesso) devem ser usadas em dose equilibrada para clientes com gastrite ativa, refluxo intenso ou hipertensão descompensada.',
            biblicalRef: {
              verse: 'Provérbios 4:7 · Êxodo 30:23-25',
              quote:
                'A sabedoria é a coisa principal; adquire, pois, a sabedoria; emprega tudo o que possuis na aquisição de entendimento.',
              application:
                'Desde as fórmulas de especiarias puras descritas nas Escrituras até a cozinha do dia a dia, o cuidado na escolha e na combinação de cada planta honra a criação e eleva o alimento servido.',
            },
          },
        ],
      },
      {
        id: 'far-cap-2',
        number: 'Capítulo 02',
        title: 'Os 8 Elementos, Meios e Métodos Naturais de Restauração',
        subtitle:
          'Água, Sol, Terra/Argila, Ar, Ervas, Abelhas, Jejum e Descanso — os remédios gratuitos e universais da Criação aplicados com técnica.',
        lessons: [
          {
            id: 'far-elementos-agua-sol-terra-ar',
            title: 'Hidroterapia (Água), Helioterapia (Sol), Geoterapia (Argila) & Respiração (Ar)',
            summary:
              'Os 4 elementos primordiais da natureza aplicados com método seguro para desinflamar, energizar e restaurar o equilíbrio físico.',
            naturalWisdom:
              '1. Água (Hidroterapia): além de hidratar cada célula, atua pela física térmica — compressa fria reduz inchaço agudo e dor pulsátil; compressa morna relaxa espasmos musculares e ativa circulação; escalda-pés morno drena congestão da cabeça e acalma o sistema nervoso; banho de contraste (morno → fresco breve) estimula retorno venoso e imunidade.\n2. Sol (Helioterapia): 15 a 20 minutos de luz solar da manhã (até 9h30) sintetizam vitamina D, calibram serotonina/melatonina e fortalecem ossos e humor.\n3. Terra / Argila Medicinal (Geoterapia): argila verde, branca ou dolomita estéril usada em cataplasmas externos troca minerais, absorve calor inflamatório de articulações cansadas e acalma a pele (sempre sobre pele íntegra, removendo antes de secar demais).\n4. Ar Puro & Respiração Nasal: inspirar pelo nariz em 4 segundos, segurar suave 2 segundos e soltar longo em 6 segundos ativa o nervo vago, desacelera batimentos e desliga o estado de alerta constante.',
            ancestralRoots:
              'As águas correntes e fontes de purificação nas Escrituras (2 Reis 5:10; João 9:6-7, onde Cristo uniu terra e água viva), os banhos termais gregos e romanos, as saunas e banhos frios nórdicos, e os banhos de ervas indígenas e africanos testemunham a força terapêutica dos elementos puros.',
            steps: [
              'Comece o dia abrindo janelas (ar novo), tomando 1 copo grande de água pura e recebendo luz solar natural antes de mergulhar no celular.',
              'Após um turno exaustivo em pé na cozinha ou na moto: 15 min de escalda-pés morno com sal grosso e alecrim + pernas elevadas por 10 minutos contra a parede.',
              'Cataplasma de argila em tensão muscular/joelho cansado (pele sem ferida): pasta de argila verde com água filtrada fria ou morna por 20 minutos coberta com gaze úmida, depois lavar bem.',
            ],
            biblicalRef: {
              verse: 'João 9:6-7 · Salmos 23:2',
              quote:
                'Guia-me mansamente a águas tranquilas. Refrigera a minha alma.',
              application:
                'Os recursos mais poderosos de restauração — água limpa, luz do sol, ar puro, terra e paz — são dádivas diretas do Criador acessíveis a todos.',
            },
          },
          {
            id: 'far-metodos-ervas-abelhas-jejum',
            title: 'Métodos de Extração das Ervas, Apiterapia (Mel & Própolis) & Descanso Metabólico',
            summary:
              'Como escolher o método exato (infusão, decocção, maceração, cataplasma, banho de assento, vaporização) e unir aos tesouros das abelhas e ao jejum consciente.',
            naturalWisdom:
              'Cada parte da planta e cada objetivo pede um método específico:\n• Infusão: folhas e flores delicadas em água recém-desligada, tampada 5–10 min.\n• Decocção: raízes, sementes duras e cascas fervidas em fogo brando 5–10 min tampadas.\n• Maceração a Frio: ervas ricas em mucilagens ou sensíveis ao calor (como linhaça, chia, hibisco suave ou babosa) deixadas em água filtrada fria por horas.\n• Cataplasma & Compressa: aplicação externa de ervas ou argila sobre gaze limpa na pele íntegra.\n• Vaporização / Inalação: água quente + folhas aromáticas (eucalipto, tomilho, hortelã, camomila) para vias respiratórias.\n• Banho de Assento / Escalda-pés: infusão coada e morna em bacia limpa (camomila, barbatimão, calêndula ou alecrim).\n• Apiterapia (Mel puro cru, Própolis e Pólen): verdadeiros concentrados enzimáticos e antimicrobianos das abelhas (mel proibido para menores de 1 ano; atenção a alérgicos a produtos apícolas).\n• Jejum Fisiológico Noturno & Descanso Semanal: dar 12h a 14h sem comida sólida entre o jantar cedo e o café da manhã permite limpeza digestiva, reparo celular e clareza espiritual.',
            ancestralRoots:
              'Mel silvestre, azeite puro, ervas aromáticas e jejum disciplinado atravessam toda a narrativa bíblica (Provérbios 24:13; Isaías 58), a medicina etíope Tewahedo, a tradição árabe, a Grécia antiga e os povos nativos de todos os continentes.',
            steps: [
              'Regra de ouro das ervas: prefira plantas de origem limpa, bem identificadas pelo nome popular e científico, secas à sombra e guardadas em vidro escuro longe da umidade.',
              'Faça rodízio de chás: não tome a mesma erva medicinal concentrada todos os dias sem pausa por meses — alterne ou faça ciclos de 7 a 15 dias com pausas.',
              'Pratique 1 dia de descanso verdadeiro na semana, desligando cobranças e renovando o corpo, a família e a comunhão com Deus.',
            ],
            caution:
              'Jejuns prolongados são contraindicados para gestantes, lactantes, crianças, pessoas com baixo peso ou diabéticos que usam insulina/hipoglicemiantes sem supervisão médica.',
            biblicalRef: {
              verse: 'Provérbios 24:13 · Êxodo 20:8-10',
              quote:
                'Come mel, filho meu, porque é bom; o favo de mel é doce ao teu paladar.',
              application:
                'A criação trabalha em ciclos de atividade e repouso. Respeitar o método certo de cada planta e o descanso do corpo mantém a saúde firme por toda a vida.',
            },
          },
        ],
      },
    ],
  },
];

export function formatSafetyManualMarkdown(onlyModuleId?: SafetyModuleId): string {
  const modules = onlyModuleId
    ? SAFETY_MANUAL_MODULES.filter((m) => m.id === onlyModuleId)
    : SAFETY_MANUAL_MODULES;

  const lines: string[] = [
    '# MANUAL DE SEGURANÇA, PRIMEIROS SOCORROS & SABEDORIA NATURAL',
    'FAROFA SUBURBANA — GASTRONOMIA PERIFÉRICA',
    '',
    '## TELEFONES DE EMERGÊNCIA (BRASIL)',
    ...BRAZIL_EMERGENCY_NUMBERS.map(
      (e) => `- **${e.service} (${e.code}):** ${e.whenToCall}`
    ),
    '',
  ];

  modules.forEach((mod) => {
    lines.push(`# ${mod.title.toUpperCase()}`);
    lines.push(`_${mod.subtitle}_`);
    lines.push('');
    lines.push(`> **Fundamento:** ${mod.foundationNote}`);
    lines.push('');

    mod.chapters.forEach((chap) => {
      lines.push(`## ${chap.number} — ${chap.title}`);
      lines.push(chap.subtitle);
      lines.push('');

      chap.lessons.forEach((lesson) => {
        lines.push(`### ${lesson.title}`);
        lines.push(lesson.summary);
        lines.push('');

        if (lesson.immediateProtocol?.length) {
          lines.push('**Protocolo Imediato:**');
          lesson.immediateProtocol.forEach((s) => lines.push(`- ${s}`));
          lines.push('');
        }
        if (lesson.naturalWisdom) {
          lines.push(`**Sabedoria Natural & Viva:** ${lesson.naturalWisdom}`);
          lines.push('');
        }
        if (lesson.ancestralRoots) {
          lines.push(`**Raízes Ancestrais:** ${lesson.ancestralRoots}`);
          lines.push('');
        }
        if (lesson.steps?.length) {
          lines.push('**Aplicação Prática:**');
          lesson.steps.forEach((s) => lines.push(`- ${s}`));
          lines.push('');
        }
        if (lesson.neverDo?.length) {
          lines.push('**O que NUNCA fazer / Cautelas:**');
          lesson.neverDo.forEach((s) => lines.push(`- ${s}`));
          lines.push('');
        }
        if (lesson.caution) {
          lines.push(`**Atenção:** ${lesson.caution}`);
          lines.push('');
        }
        if (lesson.biblicalRef) {
          lines.push(
            `**Palavra & Princípio (${lesson.biblicalRef.verse}):** "${lesson.biblicalRef.quote}" — ${lesson.biblicalRef.application}`
          );
          lines.push('');
        }
        if (lesson.universalPrinciple) {
          lines.push(
            `**Sabedoria Espiritual Universal (${lesson.universalPrinciple.tradition}):** "${lesson.universalPrinciple.insight}" — ${lesson.universalPrinciple.practice}`
          );
          lines.push('');
        }
      });
    });
  });

  return lines.join('\n');
}
