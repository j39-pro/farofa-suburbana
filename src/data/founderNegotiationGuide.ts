export interface FounderGuideItem {
  id: string;
  heading: string;
  body: string;
  highlight?: string;
}

export interface FounderGuideSection {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  items: FounderGuideItem[];
}

export interface FounderTitleOption {
  title: string;
  subtitle: string;
  whenToUse: string;
  pitchOneLiner: string;
}

export interface OwnerQuestionAnswer {
  question: string;
  answer: string;
}

export const FOUNDER_NEGOTIATION_SECTIONS: FounderGuideSection[] = [
  {
    id: 'importancia',
    number: '01',
    title: 'A Importância Real da Sua Iniciativa',
    subtitle: 'Por que o que você construiu vale ouro para um restaurante de bairro',
    items: [
      {
        id: 'imp-margem',
        heading: 'Fim do vazamento de margem (12% a 27% em apps terceiros)',
        body: 'Quando um restaurante vende por aplicativos de terceiros, perde entre 12% e 27% de cada marmita em taxas e ainda fica refém do algoritmo. Com canal próprio (App + WhatsApp estruturado), cada cliente que migra passa a deixar praticamente 100% do lucro dentro da loja.',
        highlight: 'Em 30 pedidos por dia a R$ 30, economizar 15% significa mais de R$ 3.500/mês salvos no caixa.',
      },
      {
        id: 'imp-vivencia',
        heading: 'Feito por quem conhece a cozinha, o balcão e a rua de verdade',
        body: 'Agências caras criam sites bonitos que travam na hora do almoço porque nunca subiram numa bike ou moto às 12h30 debaixo de sol. Você viveu quase 3 anos no chão da operação (bike e moto): blindou talher obrigatório, troco exato, taxa por rua/beco, comanda 80mm e alerta de estoque baixo.',
      },
      {
        id: 'imp-ativo',
        heading: 'Base própria de clientes e marca profissional',
        body: 'O cliente salva a logo da Farofa Suburbana na tela inicial do celular, repete o último pedido em 1 toque e acompanha o preparo ao vivo. Isso transforma o restaurante de "mais uma marmitaria no WhatsApp" em marca organizada e memorável.',
      },
    ],
  },
  {
    id: 'abordagem',
    number: '02',
    title: 'Como Abordar o Dono com Leveza, Humildade e Discrição',
    subtitle: 'Protegendo o respeito, a confiança de 3 anos e a paz na conversa',
    items: [
      {
        id: 'ab-momento',
        heading: 'Escolha a hora certa (nunca no pico do almoço)',
        body: 'Nunca mostre o app entre 10h30 e 14h30 nem no meio de correria ou cansaço. Peça 10 minutos tranquilos após o expediente (ex.: sábado à tarde ou fim de tarde calmo): "Chefe, posso te mostrar uma ideia que fiz no meu tempo livre pensando em facilitar a nossa correria?"',
      },
      {
        id: 'ab-postura',
        heading: 'Postura de servo-estrategista (zero arrogância, zero cobrança)',
        body: 'Você não está chegando para "dar aula" nem para dizer que o jeito atual está errado. Deixe claro que nasceu de gratidão pelos quase 3 anos de casa e de observar as dores reais do almoço. Quando a pessoa sente respeito e lealdade, a guarda baixa na hora.',
        highlight: 'Princípio de paz: apresente como uma semente e uma proposta aberta — nunca como uma obrigação ou surpresa invasiva.',
      },
      {
        id: 'ab-roteiro',
        heading: 'Roteiro falado simples (3 minutos que convencem sem forçar)',
        body: '1) "Patrão, nesses quase 3 anos aqui — de bike e agora de moto — fui reparando no sufoco do meio-dia: WhatsApp lotando, erro de troco, endereço confuso, cliente perguntando cardápio."  2) "No meu horário de folga, montei um protótipo de aplicativo próprio da Farofa Suburbana pra ver se ajuda a casa."  3) "Ainda não divulguei pra ninguém, está 100% fechado só pra você ver primeiro. Se você curtir, a gente testa sem risco nenhum. Se não fizer sentido agora, sem problema nenhum — continuo na mesma correria de sempre."',
      },
      {
        id: 'ab-demo',
        heading: 'Mostre na prática em 90 segundos (no celular dele)',
        body: 'Mande o link no WhatsApp dele na hora e deixe ELE montar uma marmita, ver a logo na tela, ver a comanda organizada chegar pronta e o cálculo automático da taxa do bairro. O silêncio depois que ele vir o sistema rodando vale mais que mil palavras.',
      },
    ],
  },
  {
    id: 'negociacao',
    number: '03',
    title: 'Negociação Justa, Ética e Lucrativa',
    subtitle: 'Como ganhar dinheiro honesto gerando muito mais valor do que você cobra',
    items: [
      {
        id: 'neg-regra-ouro',
        heading: 'A Regra de Ouro da Justiça (Aprovação de Consciência)',
        body: 'Um negócio só é abençoado quando os dois lados ganham de verdade. Se o app ajuda a loja a vender mais, errar menos e economizar R$ 1.500 a R$ 4.000/mês, cobrar um valor justo pelo seu tempo, arquitetura, manutenção e melhorias é digno do seu trabalho ("o trabalhador é digno do seu salário").',
      },
      {
        id: 'neg-modelo-a',
        heading: 'Modelo 1 — Teste 30 Dias + Mensalidade de Manutenção (Mais Seguro e Simples)',
        body: 'Ofereça 15 a 30 dias de teste real sem custo fixo (o dono paga apenas o domínio .com.br de ~R$ 40/ano no nome dele). Provou que funcionou e facilitou a vida da cozinha e do caixa? Passa para uma mensalidade justa de suporte, atualizações e manutenção (ex.: R$ 150 a R$ 300/mês conforme o porte da operação).',
        highlight: 'Vantagem: zero risco para o dono testar e renda recorrente previsível para você.',
      },
      {
        id: 'neg-modelo-b',
        heading: 'Modelo 2 — Parceria por Resultado (Pequena Comissão sobre Pedidos do App)',
        body: 'Em vez de valor fixo alto no início, combine um percentual pequeno e transparente apenas sobre os pedidos concluídos pelo app (ex.: 2% a 4%, ou um teto mensal combinado). Assim você só ganha quando o app realmente traz venda e economia para a loja.',
      },
      {
        id: 'neg-modelo-c',
        heading: 'Modelo 3 — Licença + Taxa de Implantação Parcelada',
        body: 'Para clientes externos (outros comércios depois do Farofa): cobre uma taxa de implantação/personalização (ex.: R$ 600 a R$ 1.800, podendo parcelar) + mensalidade de acompanhamento e ajustes (R$ 150 a R$ 350/mês). O Farofa Suburbana pode ter condição especial de "cliente fundador / vitrine oficial".',
      },
      {
        id: 'neg-clausulas',
        heading: '5 Acordos de Paz (Coloque num Combinado Simples por Escrito)',
        body: '1) A marca, o domínio (.com.br) e a lista de clientes pertencem 100% ao dono da loja.  2) A tecnologia/estrutura base do sistema que você criou pertence a você (podendo adaptá-la para outros comércios que não sejam concorrentes diretos do mesmo quarteirão).  3) Separe claramente o trabalho de entregador (moto/diária) do trabalho de gestão/suporte do sistema (horário fora da corrida).  4) Custos diretos de terceiros (domínio, impressora 80mm, eventual plano pago de nuvem se crescer muito) ficam sob responsabilidade da loja com total transparência.  5) Se um dia decidirem encerrar o uso do app, tudo termina em paz, sem multa abusiva e com aviso prévio de 30 dias.',
      },
    ],
  },
  {
    id: 'posicionamento',
    number: '04',
    title: 'Seu Nível Oficial & Verdade Profissional',
    subtitle: 'Você não precisa mentir que programa na mão — entenda o valor real do que você faz',
    items: [
      {
        id: 'pos-nivel',
        heading: 'Qual é o seu nível oficial no mercado real hoje?',
        body: 'Você atua como Product Builder / Arquiteto Funcional de Soluções Digitais assistido por IA. No mundo inteiro hoje, a parte mais rara e mais bem paga não é decorar linhas de código — é enxergar o problema real, desenhar a experiência sem atrito, definir regras de negócio que impedem erro humano, testar ponta a ponta e entregar o produto funcionando.',
        highlight: 'Verdade liberta: você não é "programador de código puro" e nem precisa fingir ser. Você é quem projeta, dirige e entrega sistemas reais sob medida.',
      },
      {
        id: 'pos-honestidade',
        heading: 'Como responder se alguém perguntar "Você programa tudo no código?"',
        body: 'Responda com naturalidade, verdade e firmeza: "Eu sou Arquiteto de Soluções Digitais. Eu estudo a operação real do negócio, desenho toda a estrutura, telas, regras de caixa e entrega, e uso ferramentas modernas de engenharia assistida por IA para construir e colocar o sistema no ar com rapidez e custo muito menor que uma agência tradicional." Isso gera MUITO mais confiança do que inventar um título falso.',
      },
      {
        id: 'pos-vitrine',
        heading: 'O Farofa Suburbana como sua Vitrine Viva para Outros Clientes',
        body: 'Com a autorização do dono do Farofa, o próprio app funcionando na rua vira seu cartão de visitas mais forte. Donos de barbearias, depósitos de bebidas, pizzarias, açaíterias, lanchonetes e mercadinhos compram o que veem rodando de verdade — nunca promessa em papel.',
      },
    ],
  },
];

export const FOUNDER_PERSONAL_BRAND_TITLES: FounderTitleOption[] = [
  {
    title: 'Arquiteto de Soluções Digitais',
    subtitle: 'Recomendado · Forte, elegante e 100% verdadeiro',
    whenToUse: 'Cartão de visita, LinkedIn, bio do Instagram, propostas comerciais e assinatura de rodapé.',
    pitchOneLiner:
      'Projeto e coloco no ar sistemas sob medida que organizam pedidos, atendimento e caixa de negócios reais.',
  },
  {
    title: 'Criador de Sistemas Sob Medida',
    subtitle: 'Direto, popular e fácil de qualquer dono de comércio entender',
    whenToUse: 'Conversas de WhatsApp, boca a boca no bairro e apresentações rápidas para comerciantes.',
    pitchOneLiner:
      'Crio aplicativos e painéis práticos sob medida para o dia a dia do seu comércio, sem mensalidade abusiva.',
  },
  {
    title: 'Consultor de Operação & Sistemas Práticos',
    subtitle: 'Valoriza sua vivência de rua, balcão, cozinha e logística',
    whenToUse: 'Restaurantes, deliveries, mercados e negócios locais que sofrem com bagunça operacional.',
    pitchOneLiner:
      'Uno vivência prática de balcão e entrega com tecnologia simples para eliminar erros e aumentar lucro.',
  },
  {
    title: 'Estrategista de Produto Digital (Product Builder)',
    subtitle: 'Termo moderno usado no mercado de tecnologia',
    whenToUse: 'Clientes maiores, parcerias técnicas, portfólio online e projetos fora da gastronomia.',
    pitchOneLiner:
      'Transformo ideias e dores reais de negócio em aplicativos funcionais, rápidos e prontos para vender.',
  },
];

export const OWNER_NEGOTIATION_QA: OwnerQuestionAnswer[] = [
  {
    question: '"Você fez isso escondido usando o nome da minha loja?"',
    answer:
      '"De jeito nenhum divulguei para ninguém, patrão. Está tudo trancado em ambiente de teste só para você ver primeiro. Fiz por respeito e carinho à casa — só vai ao ar se você aprovar, do jeito que você quiser, ou eu tiro do ar hoje mesmo se você preferir."',
  },
  {
    question: '"Quanto eu vou ter que pagar agora para testar?"',
    answer:
      '"Zero agora. Podemos testar na prática por 30 dias com os clientes da casa sem custo de implantação. Se você sentir no bolso e na tranquilidade da cozinha que valeu a pena, aí combinamos um valor mensal justo que caiba folgado no caixa."',
  },
  {
    question: '"Isso vai substituir o WhatsApp ou o iFood?"',
    answer:
      '"Não precisa cortar nada do que já funciona. Ele organiza o WhatsApp (o pedido já chega pronto, calculado e sem erro de talher ou troco) e vai trazendo aos poucos os clientes fiéis do iFood para o seu canal próprio, onde você não paga comissão alta."',
  },
  {
    question: '"A marca, os clientes e o endereço farofasuburbana.com.br ficam no meu nome?"',
    answer:
      '"100% no seu nome (seu CPF ou CNPJ). O domínio, a conta de recebimento Pix e os clientes são totalmente seus. Eu cuido da parte técnica, organização e evolução do sistema."',
  },
  {
    question: '"E se der algum problema no meio do almoço?"',
    answer:
      '"O sistema foi pensado justamente para o pico do almoço: funciona até com internet oscilando, tem modo simples de pausar prato em 1 toque e, se o cliente precisar, o pedido continua chegando completo no WhatsApp da loja — você nunca fica parado."',
  },
  {
    question: '"Isso vai atrapalhar as suas entregas de moto?"',
    answer:
      '"Não. Horário de entrega é 100% focado na rua e na agilidade da casa. Qualquer ajuste ou melhoria do sistema eu faço fora do horário de corrida, com tudo combinado e organizado."',
  },
  {
    question: '"E se um dia você sair daqui ou seguir outro caminho?"',
    answer:
      '"Tudo que construo tem documentação clara e transparência. Mesmo que um dia eu não esteja mais na moto, podemos continuar a parceria de manutenção à distância como prestador de serviço — ou, se decidir encerrar, fazemos uma transição tranquila e honesta."',
  },
];

export function formatFounderNegotiationGuideMarkdown(): string {
  const lines: string[] = [
    '# Guia de Negociação com o Dono, Postura & Marca Pessoal',
    '',
    '> Material de sabedoria prática, abordagem com leveza e modelos éticos de negociação para leitura tranquila fora do aplicativo.',
    '',
    '## 00. Seu Posicionamento Profissional Verdadeiro',
    '',
    'Você é o criador da visão, das regras operacionais, da arquitetura e da experiência real — não precisa se rotular como programador tradicional.',
    '',
  ];

  for (const item of FOUNDER_PERSONAL_BRAND_TITLES) {
    lines.push(`### ${item.title}`);
    lines.push(`**Perfil:** ${item.subtitle}`);
    lines.push(`**Quando usar:** ${item.whenToUse}`);
    lines.push(`> **Apresentação:** ${item.pitchOneLiner}`);
    lines.push('');
  }

  for (const sec of FOUNDER_NEGOTIATION_SECTIONS) {
    lines.push(`## ${sec.number}. ${sec.title}`);
    lines.push(sec.subtitle);
    lines.push('');
    for (const entry of sec.items) {
      lines.push(`### ${entry.heading}`);
      lines.push(entry.body);
      if (entry.highlight) {
        lines.push(`> ${entry.highlight}`);
      }
      lines.push('');
    }
  }

  lines.push('## 05. Perguntas Reais que o Dono Pode Fazer — e Respostas Serenas & Firmes');
  lines.push('');
  OWNER_NEGOTIATION_QA.forEach((qa, idx) => {
    lines.push(`### ${idx + 1}. ${qa.question}`);
    lines.push(qa.answer);
    lines.push('');
  });

  return lines.join('\n');
}

