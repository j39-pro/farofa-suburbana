export interface FarofaSubSauce {
  id: string;
  name: string;
  base: string;
  profile: string;
  pairsWith: string;
}

export interface FarofaSubBread {
  id: string;
  name: string;
  texture: string;
  bestFor: string;
}

export interface FarofaSubSandwich {
  id: string;
  number: number;
  name: string;
  isFlagship?: boolean;
  tagline: string;
  description: string;
  bread: string;
  protein: string;
  ingredients: string[];
  houseSauce: string;
  complements: string[];
  juicePairing: string;
  comboName: string;
  comboDescription: string;
  suggestedPrice: number;
  comboPrice: number;
  kitchenOverlapNote: string;
}

export const FAROFA_SUB_BREADS: FarofaSubBread[] = [
  {
    id: 'baguete-rustica',
    name: 'Baguete rústica de fermentação natural',
    texture: 'Casca dourada crocante e miolo aerado que segura sucos e molhos sem encharcar.',
    bestFor: 'Contra-filé, carne seca, cupim/acém desfiado e linguiça.',
  },
  {
    id: 'ciabatta',
    name: 'Ciabatta artesanal na chapa',
    texture: 'Leve, tostada na manteiga de garrafa ou azeite, com mordida macia.',
    bestFor: 'Frango grelhado, empanados crocantes e opções leves.',
  },
  {
    id: 'pao-frances-gourmet',
    name: 'Pão francês grande de padaria (20 cm)',
    texture: 'Clássico do subúrbio carioca, quente e prensado na medida certa.',
    bestFor: 'Sub Urbano, ovos caipiras, bife acebolado e combinações nostálgicas.',
  },
  {
    id: 'brioche-australiano',
    name: 'Pão australiano ou brioche alongado',
    texture: 'Maciez adocicada sutil que equilibra carnes defumadas e pimentas suaves.',
    bestFor: 'Bacon caramelizado, barbecue de goiabada e suíno desfiado.',
  },
];

export const FAROFA_SUB_SAUCES: FarofaSubSauce[] = [
  {
    id: 'maionese-alho-assado',
    name: 'Maionese de alho assado e cheiro-verde',
    base: 'Maionese artesanal, alho assado no forno, cebolinha e gotas de limão taiti.',
    profile: 'Cremosa, aromática e marcante sem pesar.',
    pairsWith: 'Sub Urbano, Contra-Filé, Frango Empanado e Linguiça.',
  },
  {
    id: 'barbecue-goiabada',
    name: 'Barbecue de goiabada e café',
    base: 'Goiabada cremosa reduzida, toque de café coado, vinagre de maçã e páprica defumada.',
    profile: 'Agridoce brasileiro com fundo tostado.',
    pairsWith: 'Carne Seca, Costela/Acém Desfiado e Suíno com Bacon.',
  },
  {
    id: 'vinagrete-cremoso',
    name: 'Vinagrete cremoso de limão e coentro',
    base: 'Tomate sem semente, cebola roxa picada fina, azeite, limão e creme leve.',
    profile: 'Fresco, cítrico e equilibrado.',
    pairsWith: 'Linguiça Artesanal, Peixe Crocante e Frango Grelhado.',
  },
  {
    id: 'ervas-mostarda',
    name: 'Mostarda da casa com mel e ervas',
    base: 'Mostarda amarela e escura, toque de mel, orégano fresco e pimenta-do-reino.',
    profile: 'Levemente picante e brilhante.',
    pairsWith: 'Frango Crocante, Peito Grelhado e Vegetariano.',
  },
  {
    id: 'pimenta-doce',
    name: 'Geleia suave de pimenta dedo-de-moça',
    base: 'Pimenta sem semente, maçã ralada, açúcar mascavo e limão.',
    profile: 'Calor delicado e toque brilhante.',
    pairsWith: 'Queijo Coalho, Carne Seca e Sub Carioca.',
  },
];

export const FAROFA_SUB_COMPLEMENTS: string[] = [
  'Farofa crocante Farofa Suburbana (manteiga, alho dourado e toque de bacon ou tradicional)',
  'Banana-da-terra dourada na chapa',
  'Queijo coalho tostado na chapa',
  'Ovo caipira de gema macia',
  'Cebola roxa caramelizada no shoyu e mel',
  'Picles rápido de cebola roxa e pepino',
  'Vinagrete fresco da casa',
  'Bacon em tiras finas e sequinhas',
];

export const FAROFA_SUB_CATALOG: FarofaSubSandwich[] = [
  {
    id: 'farofa-sub-01-sub-urbano',
    number: 1,
    name: 'SUB URBANO',
    isFlagship: true,
    tagline: 'O carro-chefe da linha — raiz periférica em forma de sanduíche.',
    description:
      'Tiras suculentas de contra-filé acebolado na chapa, queijo prato derretido, farofa crocante da casa na manteiga, vinagrete fresco e maionese de alho assado no pão francês artesanal de 20 cm.',
    bread: 'Pão francês artesanal (20 cm) selado na manteiga',
    protein: 'Contra-filé em tiras acebolado',
    ingredients: [
      'Contra-filé em tiras na chapa',
      'Cebola dourada no ponto',
      'Queijo prato derretido',
      'Farofa crocante Farofa Suburbana',
      'Alface americana fresca',
      'Tomate maduro fatiado',
    ],
    houseSauce: 'Maionese de alho assado e cheiro-verde',
    complements: ['Vinagrete fresco da casa', 'Ovo na chapa (opcional)'],
    juicePairing: 'Suco natural de Abacaxi com Hortelã (500 ml) — corta a gordura e limpa o paladar.',
    comboName: 'Combo Sub Urbano Completo',
    comboDescription: 'Sub Urbano + Porção média de batata rústica com páprica + Suco Abacaxi com Hortelã 500 ml.',
    suggestedPrice: 28.9,
    comboPrice: 39.9,
    kitchenOverlapNote: '100% feito com insumos já ativos no almoço (contra-filé, cebola, farofa, vinagrete e salada).',
  },
  {
    id: 'farofa-sub-02-raiz-mineira',
    number: 2,
    name: 'SUB RAIZ MINEIRA',
    tagline: 'Homenagem direta à cozinha de Dona Almeirinda.',
    description:
      'Carne seca desfiada e acebolada na manteiga de garrafa, queijo coalho tostado, banana-da-terra dourada e farofa fina crocante na baguete rústica.',
    bread: 'Baguete rústica de fermentação natural',
    protein: 'Carne seca desfiada',
    ingredients: [
      'Carne seca dessalgada e desfiada',
      'Cebola roxa salteada',
      'Queijo coalho grelhado',
      'Banana-da-terra dourada',
      'Farofa crocante de alho',
    ],
    houseSauce: 'Barbecue de goiabada e café',
    complements: ['Geleia suave de pimenta dedo-de-moça'],
    juicePairing: 'Suco natural de Maracujá com toque de capim-limão (500 ml) — acidez elegante.',
    comboName: 'Combo Raiz Mineira',
    comboDescription: 'Sub Raiz Mineira + Mandioca frita sequinha + Suco de Maracujá 500 ml.',
    suggestedPrice: 31.9,
    comboPrice: 42.9,
    kitchenOverlapNote: 'Aproveita a carne seca, banana-da-terra e farofa da linha tradicional da casa.',
  },
  {
    id: 'farofa-sub-03-sub-milanesa',
    number: 3,
    name: 'SUB CROCANTE DA CASA',
    tagline: 'O empanado que todo cliente ama, agora para comer com as mãos.',
    description:
      'Filé de frango empanado dourado na hora, queijo muçarela derretido, alface crocante, tomate fresco e mostarda da casa com mel na ciabatta tostada.',
    bread: 'Ciabatta artesanal tostada',
    protein: 'Filé de frango à milanesa',
    ingredients: [
      'Filé de frango à milanesa crocante',
      'Queijo muçarela derretido',
      'Alface americana picada fina',
      'Tomate italiano',
      'Toque de farofa temperada',
    ],
    houseSauce: 'Mostarda da casa com mel e ervas',
    complements: ['Picles rápido de pepino', 'Bacon crocante (opcional)'],
    juicePairing: 'Suco natural de Laranja com Cenoura (500 ml) — fresco e nutritivo.',
    comboName: 'Combo Crocante',
    comboDescription: 'Sub Crocante da Casa + Batata frita palito + Suco Laranja com Cenoura 500 ml.',
    suggestedPrice: 25.9,
    comboPrice: 36.9,
    kitchenOverlapNote: 'Usa o mesmo filé de frango à milanesa já padronizado na cozinha do almoço.',
  },
  {
    id: 'farofa-sub-04-sub-parmegiana',
    number: 4,
    name: 'SUB PARMEGIANA DE RUA',
    tagline: 'Nosso campeão de vendas reinventado em baguete selada.',
    description:
      'Bife ou frango empanado crocante, molho de tomate caseiro encorpado, queijo derretido gratinado com orégano e toque de parmesão na baguete selada.',
    bread: 'Baguete rústica selada para segurar o molho',
    protein: 'Bife ou frango à parmegiana',
    ingredients: [
      'Empanado da casa (carne ou frango)',
      'Molho de tomate artesanal reduzido',
      'Queijo muçarela gratinado',
      'Orégano fresco e parmesão ralado',
    ],
    houseSauce: 'Maionese de alho assado na base do pão',
    complements: ['Folhas de manjericão fresco'],
    juicePairing: 'Limonada Suíça cremosa ou Mate da Casa com Limão (500 ml).',
    comboName: 'Combo Parmegiana Sub',
    comboDescription: 'Sub Parmegiana de Rua + Batata frita com queijo + Mate da Casa 500 ml.',
    suggestedPrice: 29.9,
    comboPrice: 40.9,
    kitchenOverlapNote: 'Reaproveita integralmente o processo de parmegiana que já é líder de pedidos.',
  },
  {
    id: 'farofa-sub-05-sub-cavalo',
    number: 5,
    name: 'SUB À CAVALO',
    tagline: 'Clássico de respeito: bife acebolado com ovo de gema cremosa.',
    description:
      'Contra-filé macio acebolado, ovo caipira de gema macia, queijo prato, farofa crocante e alface fresca no pão francês artesanal quentinho.',
    bread: 'Pão francês artesanal (20 cm)',
    protein: 'Contra-filé + ovo na chapa',
    ingredients: [
      'Contra-filé acebolado',
      'Ovo caipira na chapa',
      'Queijo prato derretido',
      'Farofa crocante da casa',
      'Alface e tomate',
    ],
    houseSauce: 'Maionese de alho assado e cheiro-verde',
    complements: ['Bacon em tiras finas (opcional)'],
    juicePairing: 'Suco natural de Manga com Limão (500 ml) — encorpado e refrescante.',
    comboName: 'Combo À Cavalo',
    comboDescription: 'Sub À Cavalo + Porção de batata + Suco de Manga com Limão 500 ml.',
    suggestedPrice: 30.9,
    comboPrice: 41.9,
    kitchenOverlapNote: 'Mesma base do Bife à Cavalo do almoço, com giro rápido na chapa.',
  },
  {
    id: 'farofa-sub-06-sub-dom-helder',
    number: 6,
    name: 'SUB DOM HÉLDER (LINGUIÇA ARTESANAL)',
    tagline: 'Inspirado na avenida que dá vida ao nosso dia a dia.',
    description:
      'Linguiça toscana artesanal aberta e dourada na chapa, queijo provolone ou prato derretido, vinagrete cremoso, farofa crocante e cebola caramelizada.',
    bread: 'Baguete rústica crocante',
    protein: 'Linguiça artesanal na chapa',
    ingredients: [
      'Linguiça artesanal grelhada aberta',
      'Queijo derretido',
      'Cebola roxa caramelizada',
      'Farofa crocante Farofa Suburbana',
    ],
    houseSauce: 'Vinagrete cremoso de limão e coentro',
    complements: ['Pimenta doce suave (opcional)'],
    juicePairing: 'Suco natural de Limão com Gengibre e Hortelã (500 ml) — refrescância imediata.',
    comboName: 'Combo Dom Hélder',
    comboDescription: 'Sub Dom Hélder + Mandioca ou batata frita + Suco Limão com Gengibre 500 ml.',
    suggestedPrice: 26.9,
    comboPrice: 37.9,
    kitchenOverlapNote: 'Custo acessível, preparo rápido na chapa e excelente margem unitária.',
  },
  {
    id: 'farofa-sub-07-sub-grelhado-leve',
    number: 7,
    name: 'SUB ZONA NORTE LEVE',
    tagline: 'Nutritivo, leve e saboroso para quem quer comer bem sem pesar.',
    description:
      'Tiras de peito de frango grelhado com limão e ervas, queijo branco fresco, cenoura ralada, folhas verdes, tomate e molho de ervas na ciabatta leve.',
    bread: 'Ciabatta artesanal leve',
    protein: 'Peito de frango grelhado nas ervas',
    ingredients: [
      'Peito de frango grelhado em tiras',
      'Queijo minas frescal ou coalho leve',
      'Mix de folhas e tomate',
      'Cenoura ralada fresca',
      'Toque de farofa fina de ervas',
    ],
    houseSauce: 'Vinagrete cremoso de limão e coentro',
    complements: ['Picles suave de pepino'],
    juicePairing: 'Suco Verde Nutritivo (Couve, Limão, Maçã e Hortelã — 500 ml).',
    comboName: 'Combo Leve & Nutritivo',
    comboDescription: 'Sub Zona Norte Leve + Suco Verde Nutritivo 500 ml (sem fritura).',
    suggestedPrice: 24.9,
    comboPrice: 33.9,
    kitchenOverlapNote: 'Atende o público fitness/saudável do bairro usando o frango grelhado e saladas já existentes.',
  },
  {
    id: 'farofa-sub-08-sub-panela',
    number: 8,
    name: 'SUB CARNE DE PANELA',
    tagline: 'Cozimento lento que desmancha na boca dentro do pão crocante.',
    description:
      'Acém ou lagarto desfiado lentamente no próprio molho de ervas, queijo derretido, picles de cebola roxa, farofa crocante e maionese de alho assado.',
    bread: 'Baguete rústica de fermentação natural',
    protein: 'Carne de panela desfiada no próprio molho',
    ingredients: [
      'Carne de panela desfiada bem temperada',
      'Queijo muçarela derretido',
      'Picles rápido de cebola roxa',
      'Farofa crocante de alho',
      'Cheiro-verde fresco',
    ],
    houseSauce: 'Maionese de alho assado e cheiro-verde',
    complements: ['Caldo reduzido da carne para umedecer levemente o miolo'],
    juicePairing: 'Suco natural de Goiaba ou Acerola com Laranja (500 ml).',
    comboName: 'Combo Panela de Casa',
    comboDescription: 'Sub Carne de Panela + Batata rústica + Suco de Goiaba ou Acerola 500 ml.',
    suggestedPrice: 29.9,
    comboPrice: 40.9,
    kitchenOverlapNote: 'Excelente aproveitamento da panela de carne do dia, com rendimento alto e zero desperdício.',
  },
  {
    id: 'farofa-sub-09-sub-porco-bacon',
    number: 9,
    name: 'SUB PERNIL & FAROFA',
    tagline: 'Suculência de pernil assado com frescor cítrico e crocância.',
    description:
      'Pernil suíno assado e desfiado no limão e alho, tiras de bacon sequinho, abacaxi grelhado ou vinagrete fresco, farofa da casa e barbecue de goiabada no pão australiano.',
    bread: 'Pão australiano ou brioche alongado',
    protein: 'Pernil suíno assado desfiado + bacon',
    ingredients: [
      'Pernil suíno assado e desfiado',
      'Bacon crocante em tiras',
      'Queijo prato',
      'Farofa crocante Farofa Suburbana',
      'Alface fresca',
    ],
    houseSauce: 'Barbecue de goiabada e café',
    complements: ['Abacaxi caramelizado na chapa (opcional)'],
    juicePairing: 'Suco natural de Caju ou Maracujá com Laranja (500 ml).',
    comboName: 'Combo Pernil & Farofa',
    comboDescription: 'Sub Pernil & Farofa + Batata frita + Suco de Caju 500 ml.',
    suggestedPrice: 28.9,
    comboPrice: 39.9,
    kitchenOverlapNote: 'Usa o pernil/lombo e bacon já presentes na grade semanal de proteínas.',
  },
  {
    id: 'farofa-sub-10-sub-peixe-carioca',
    number: 10,
    name: 'SUB PEIXE CARIOCA',
    tagline: 'Crosta dourada, frescor de praia e leveza na ciabatta.',
    description:
      'Filé de peixe empanado crocante e sequinho, salada fresca de repolho roxo e alface, tomate, raspas de limão e vinagrete cremoso na ciabatta.',
    bread: 'Ciabatta artesanal tostada',
    protein: 'Filé de peixe empanado crocante',
    ingredients: [
      'Filé de peixe empanado na hora',
      'Alface americana e repolho fino',
      'Tomate fresco',
      'Raspas de limão taiti',
    ],
    houseSauce: 'Vinagrete cremoso de limão e coentro',
    complements: ['Maionese de alho assado com toque de limão'],
    juicePairing: 'Suco natural de Limão com Hortelã ou Tangerina (500 ml).',
    comboName: 'Combo Peixe Carioca',
    comboDescription: 'Sub Peixe Carioca + Batata palito + Limonada com Hortelã 500 ml.',
    suggestedPrice: 29.9,
    comboPrice: 40.9,
    kitchenOverlapNote: 'Aproveita diretamente o filé de peixe empanado já preparado para o cardápio de sexta/diário.',
  },
  {
    id: 'farofa-sub-11-sub-feira-veg',
    number: 11,
    name: 'SUB DA FEIRA (VEGETARIANO)',
    tagline: 'Rico, colorido e cheio de textura — para todos comerem bem.',
    description:
      'Queijo coalho dourado na chapa, banana-da-terra grelhada, legumes salteados no alho, folhas frescas, farofa crocante sem bacon e geleia suave de pimenta.',
    bread: 'Ciabatta artesanal ou baguete rústica',
    protein: 'Queijo coalho tostado + ovo opcional',
    ingredients: [
      'Queijo coalho dourado em fatias generosas',
      'Banana-da-terra na chapa',
      'Abobrinha e cebola roxa salteadas',
      'Folhas verdes e tomate',
      'Farofa crocante tradicional (sem bacon)',
    ],
    houseSauce: 'Geleia suave de pimenta dedo-de-moça + Mostarda e mel',
    complements: ['Ovo na chapa (opcional para versão ovolactovegetariana)'],
    juicePairing: 'Suco natural de Melancia com Gengibre ou Abacaxi com Couve (500 ml).',
    comboName: 'Combo Da Feira',
    comboDescription: 'Sub da Feira + Chips de banana ou batata rústica + Suco Natural 500 ml.',
    suggestedPrice: 24.9,
    comboPrice: 34.9,
    kitchenOverlapNote: 'Garante opção vegetariana de alta margem sem precisar comprar insumos exóticos.',
  },
  {
    id: 'farofa-sub-12-sub-duplo-perifa',
    number: 12,
    name: 'SUB DUPLO PERIFA (EDIÇÃO FAMÍLIA / FOME GRANDE)',
    tagline: 'Generoso, intenso e inesquecível — para quem chega com fome de verdade.',
    description:
      'Combinação dupla de contra-filé acebolado e linguiça artesanal fatiada, duplo queijo prato derretido, bacon crocante, ovo na chapa, farofa da casa e maionese de alho assado.',
    bread: 'Pão francês artesanal grande (20 cm) ou Baguete rústica',
    protein: 'Contra-filé + linguiça artesanal + bacon + ovo',
    ingredients: [
      'Tiras de contra-filé acebolado',
      'Linguiça artesanal fatiada na chapa',
      'Bacon sequinho',
      'Ovo na chapa',
      'Queijo prato duplo',
      'Farofa crocante Farofa Suburbana',
    ],
    houseSauce: 'Maionese de alho assado + Barbecue de goiabada',
    complements: ['Vinagrete fresco da casa'],
    juicePairing: 'Suco natural de Maracujá com Abacaxi (500 ml) — refresca e equilibra a intensidade.',
    comboName: 'Combo Perifa Turbinado',
    comboDescription: 'Sub Duplo Perifa + Batata rústica grande com bacon e queijo + Suco 500 ml.',
    suggestedPrice: 35.9,
    comboPrice: 47.9,
    kitchenOverlapNote: 'Eleva o ticket médio no turno da tarde/noite ou fins de semana com carnes já estocadas.',
  },
];
