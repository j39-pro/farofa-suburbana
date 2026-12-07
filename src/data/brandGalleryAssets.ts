import ad3Catalogo6PratosImg from '../assets/images/ad4_catalogo_6_pratos_padrao_1796522089309.jpg';
import ad3CardapioPrecosStoryImg from '../assets/images/ad4_story_dupla_marmita_padrao_1796522090450.jpg';
import ad3FeedFarofaSubUrbanoImg from '../assets/images/ad3_feed_farofa_sub_urbano_1796048505456.jpg';
import ad3StoryComboSubSucoImg from '../assets/images/ad3_story_combo_sub_suco_1796048508311.jpg';
import ad3FeedParmegianaH03Img from '../assets/images/ad4_feed_parmegiana_padrao_1796522093573.jpg';
import ad3PanfletoContrafileH03Img from '../assets/images/ad4_panfleto_contrafile_padrao_1796522096666.jpg';
import ad2StatusCupomMarromImg from '../assets/images/ad2_status_cupom_marrom_1795919889505.webp';
import ad2FeedDiagonalOlivaImg from '../assets/images/ad2_feed_diagonal_oliva_1795919895082.webp';
import ad2PanfletoMostardaBairroImg from '../assets/images/ad2_panfleto_mostarda_bairro_1795919898734.webp';
import ad2FeedBifeCavaloCremeImg from '../assets/images/ad2_feed_bife_cavalo_creme_1795919901631.webp';
import ad2CapaClaraInstitucionalImg from '../assets/images/ad2_capa_clara_institucional_1795919902561.webp';
import adStatusFomeMostardaImg from '../assets/images/ad_status_fome_mostarda_oficial.webp';
import adStatusZenitalOlivaImg from '../assets/images/ad4_story_bife_cavalo_padrao_1796522099850.jpg';
import adFeedEditorialMacroImg from '../assets/images/ad4_feed_contrafile_h03_retangular_1796573046220.jpg';
import adPanfletoOfertaEscuroImg from '../assets/images/ad_panfleto_oferta_escuro_1795919172566.webp';
import adCapaInstitucionalDiagonalImg from '../assets/images/ad_capa_institucional_diagonal_1795919176250.webp';
import adBannerTrioVariedadeImg from '../assets/images/ad_banner_trio_variedade_1795919176870.webp';
import heroAppImg from '../assets/images/farofa_hero_parmegiana_v2_1795391263712.webp';
import storiesMockupImg from '../assets/images/farofa_stories_peixe_v2_1795391263163.webp';
import filipetaBannerImg from '../assets/images/farofa_filipeta_contrafile_v2_1795391262439.webp';
import faixaOutdoorImg from '../assets/images/farofa_faixa_trio_h03_1795391238373.webp';
import cartaoFidelidadeImg from '../assets/images/farofa_cartao_fidelidade_claro_1795389279699.webp';
import whatsappCardPhotoImg from '../assets/images/cartao_whatsapp_marmita_1795462138841.webp';
import h03ContrafileHeroImg from '../assets/images/h03_bovino_contrafile_hero_1796238775532.jpg';
import h03ParmegianaMacroImg from '../assets/images/h03_bovino_parmegiana_macro_1796238777867.jpg';
import h03FrangoGrelhadoMesaImg from '../assets/images/h03_frango_grelhado_mesa_1796238786833.jpg';
import h03FrangoParmegianaAnguloImg from '../assets/images/h03_frango_parmegiana_angulo_1796238786266.jpg';
import h03PeixeDoreTopoImg from '../assets/images/h03_peixe_dore_topo_1796238780452.jpg';
import h03PeixeAnguloLateralImg from '../assets/images/h03_peixe_angulo_lateral_1796238781341.jpg';

export interface MarketingAssetItem {
  id: string;
  title: string;
  category: 'digital' | 'impresso';
  aspectLabel: string;
  paletteLabel?: string;
  dimensionsHint: string;
  description: string;
  fileName: string;
  imageSrc: string;
  usageTips: string[];
}

export interface EditorialGalleryAsset {
  id: string;
  title: string;
  subLabel: string;
  formatLabel: string;
  description: string;
  imageSrc: string;
  fileName: string;
  fit: 'cover' | 'contain';
}

export const MARKETING_ASSETS: MarketingAssetItem[] = [
  {
    id: 'ad3-catalogo-6-pratos',
    title: 'Catálogo 6 Pratos — "Seis Escolhas Certeiras para o Meio-Dia"',
    category: 'impresso',
    aspectLabel: '3:4 Catálogo / Panfleto',
    paletteLabel: 'Creme + Oliva + Mostarda',
    dimensionsHint: 'Ideal para enviar em grupos de WhatsApp ou imprimir em Couchê 150g (A5 / 15×21cm)',
    description:
      'Grade simétrica com 6 marmitas nomeadas (Frango à Parmegiana, Contra-Filé Acebolado, Bife à Cavalo, Filé de Peixe Empanado, Bife à Milanesa e Strogonoff) e endereço completo no Jacarezinho.',
    fileName: 'farofa-catalogo-6-pratos.jpg',
    imageSrc: ad3Catalogo6PratosImg,
    usageTips: [
      'Mostra a variedade completa da cozinha em uma única imagem nítida para novos clientes.',
      'Excelente para fixar na vitrine, balcão ou enviar como resposta rápida no WhatsApp.',
    ],
  },
  {
    id: 'ad3-cardapio-precos-story',
    title: 'Story Cardápio do Dia — "Sem Fila, Bem Servida e no Seu Tempo"',
    category: 'digital',
    aspectLabel: '9:16 Status / Stories',
    paletteLabel: 'Creme + Oliva + Mostarda',
    dimensionsHint: 'Pronto para Status WhatsApp e Instagram Stories com chamada direta de pedido sem taxa',
    description:
      'Layout vertical limpo destacando duas marmitas servidas na hora e suco natural de laranja 500ml com chamada "PEÇA DIRETO NO APP · SEM TAXA" e endereço oficial.',
    fileName: 'farofa-story-comida-verdade-sem-fila.jpg',
    imageSrc: ad3CardapioPrecosStoryImg,
    usageTips: [
      'Poste às 10h30 no Status do WhatsApp e adicione a figurinha de link nos Stories.',
      'Reforça praticidade de pedir pelo app sem fila no horário de pico.',
    ],
  },
  {
    id: 'ad3-feed-farofa-sub-urbano',
    title: 'Lançamento FAROFA SUB — "SUB URBANO" (Feed Editorial 1:1)',
    category: 'digital',
    aspectLabel: '1:1 Feed / Lançamento',
    paletteLabel: 'Creme + Oliva + Mostarda',
    dimensionsHint: 'Ideal para anunciar a nova linha de 12 sanduíches FAROFA SUB no Feed e WhatsApp',
    description:
      'Macro editorial do carro-chefe SUB URBANO na baguete rústica tostada com tiras de contra-filé acebolado, queijo derretido, farofa crocante e molho de ervas da casa.',
    fileName: 'farofa-sub-lancamento-sub-urbano-feed.jpg',
    imageSrc: ad3FeedFarofaSubUrbanoImg,
    usageTips: [
      'Use no pré-lançamento da linha FAROFA SUB para criar expectativa e pedidos no fim da tarde.',
      'Combine com o combo de suco natural no copo oficial para aumentar o ticket médio.',
    ],
  },
  {
    id: 'ad3-story-combo-sub-suco',
    title: 'Story Combo FAROFA SUB + Copo Suco Natural Oficial',
    category: 'digital',
    aspectLabel: '9:16 Status / Combo',
    paletteLabel: 'Creme + Mostarda + Oliva',
    dimensionsHint: 'Ideal para divulgar combos de sanduíche artesanal + suco natural no copo com tampa',
    description:
      'Apresentação comercial do sanduíche artesanal FAROFA SUB acompanhado do novo copo verde-oliva com tampa transparente e suco natural gelado.',
    fileName: 'farofa-story-combo-farofa-sub-suco.jpg',
    imageSrc: ad3StoryComboSubSucoImg,
    usageTips: [
      'Excelente para dias quentes de verão carioca — suco natural tem margem acima de 58%.',
      'Divulgue nos Stories com enquete perguntando qual sabor de suco o cliente prefere.',
    ],
  },
  {
    id: 'ad3-feed-parmegiana-h03',
    title: 'Feed Parmegiana — "Queijo Gratinado, Molho Artesanal e Fartura"',
    category: 'digital',
    aspectLabel: '1:1 Feed / Grupos',
    paletteLabel: 'Creme + Oliva Diagonal',
    dimensionsHint: 'Pronto para Feed Instagram, catálogo WhatsApp Business e grupos locais',
    description:
      'Composição diagonal limpa destacando a Parmegiana gratinada com arroz soltinho, feijão preto brilhante, farofa com calabresa e salada fresca.',
    fileName: 'farofa-feed-parmegiana-tempero-casa.jpg',
    imageSrc: ad3FeedParmegianaH03Img,
    usageTips: [
      'Parmegiana é um dos pratos de maior conversão visual — ótimo para abrir a semana.',
      'Envie com o link direto /farofasuburbana/cardapio na legenda.',
    ],
  },
  {
    id: 'ad3-panfleto-contrafile-h03',
    title: 'Panfleto Contra-Filé — "Saindo da Chapa Direto para a Sua Mesa"',
    category: 'impresso',
    aspectLabel: '3:4 Panfleto / WhatsApp',
    paletteLabel: 'Mostarda + Madeira + Creme',
    dimensionsHint: 'Imprimir em Couchê 150g (10×15cm) ou divulgar em retrato no WhatsApp e Instagram',
    description:
      'Contra-Filé acebolado suculento com fritas, arroz, feijão preto e farofa crocante sobre mesa rústica, com endereço oficial na Av. Dom Hélder Câmara, 1501.',
    fileName: 'farofa-panfleto-contrafile-feito-na-hora.jpg',
    imageSrc: ad3PanfletoContrafileH03Img,
    usageTips: [
      'Destaque imediato no comércio do entorno do Jacarezinho e em sacolas de entrega.',
      'Horário de almoço (Seg a Sáb 10h às 15h) bem visível no rodapé.',
    ],
  },
  {
    id: 'ad2-status-cupom-marrom',
    title: 'Status App Direto — Bife à Milanesa ("Pediu no App, Chegou Quentinha")',
    category: 'digital',
    aspectLabel: '9:16 Status / Stories',
    paletteLabel: 'Marrom Escuro + Mostarda',
    dimensionsHint: 'Pronto para Status WhatsApp e Instagram Stories incentivando pedido direto sem taxa',
    description:
      'Marmita farta e quentinha de Bife à Milanesa crocante, arroz, feijão, farofa e fritas fumegantes com destaque para pedido direto pelo app.',
    fileName: 'farofa-status-pediu-app-milanesa.jpg',
    imageSrc: ad2StatusCupomMarromImg,
    usageTips: [
      'Destaca o diferencial "SEM TAXA DE APLICATIVO" para converter clientes de delivery direto para o app.',
      'Poste nos horários de pico (10h45 e 11h45) no Status do WhatsApp.',
    ],
  },
  {
    id: 'ad2-feed-diagonal-oliva',
    title: 'Feed Diagonal — Frango à Milanesa ("Empanado Crocante & Salada Viva")',
    category: 'digital',
    aspectLabel: '1:1 Feed / Grupos',
    paletteLabel: 'Oliva + Creme Diagonal',
    dimensionsHint: 'Ideal para Feed Instagram, catálogo e grupos de bairro no WhatsApp',
    description:
      'Corte diagonal Creme + Verde-Oliva com marmita bem servida de Frango à Milanesa crocante, salada fresca, arroz, feijão preto e farofa.',
    fileName: 'farofa-feed-tempero-casa-frango.jpg',
    imageSrc: ad2FeedDiagonalOlivaImg,
    usageTips: [
      'Composição moderna que destaca o selo oficial e a marmita cruzando a linha diagonal.',
      'Excelente para alternar com peças quentes de mostarda no perfil.',
    ],
  },
  {
    id: 'ad2-panfleto-mostarda-bairro',
    title: 'Panfleto de Bairro — Contra-Filé Acebolado ("Aquele Almoço que Resolve a Tarde")',
    category: 'impresso',
    aspectLabel: '3:4 Panfleto / Feed',
    paletteLabel: 'Mostarda + Marrom + Creme',
    dimensionsHint: 'Imprimir em Couchê 150g (10×15cm) ou divulgar em retrato no WhatsApp/Instagram',
    description:
      'Prato farto de Contra-Filé Grelhado acebolado, fritas, arroz, feijão e farofa, mais endereço real no Jacarezinho e horário de almoço.',
    fileName: 'farofa-panfleto-almoco-caseiro-contrafile.jpg',
    imageSrc: ad2PanfletoMostardaBairroImg,
    usageTips: [
      'Pronto para gráfica (10×15cm) com endereço completo (Av. Dom Hélder Câmara, 1501) e horário 10h às 15h.',
      'Ótimo para grampear na sacola de entrega ou distribuir no comércio local.',
    ],
  },
  {
    id: 'ad2-feed-bife-cavalo-creme',
    title: 'Feed Editorial Claro — Bife à Cavalo ("Fartura, Sabor e Tempero da Casa")',
    category: 'digital',
    aspectLabel: '1:1 Feed / Grupos',
    paletteLabel: 'Creme + Marrom + Oliva',
    dimensionsHint: 'Ideal para Feed Instagram, anúncio local e grupos de WhatsApp',
    description:
      'Fundo Creme claro valorizando o Bife à Cavalo com ovo brilhante, fritas douradas, arroz, feijão e farofa crocante.',
    fileName: 'farofa-feed-fartura-bife-cavalo.jpg',
    imageSrc: ad2FeedBifeCavaloCremeImg,
    usageTips: [
      'Visual claro e acolhedor que destaca a fartura do prato e a assinatura Comida de Favela.',
      'Perfeito para dias de movimento forte no almoço.',
    ],
  },
  {
    id: 'ad2-capa-clara-institucional',
    title: 'Capa Institucional — Parmegiana + Suco 500ml ("Dupla Gelada e Fumegante")',
    category: 'digital',
    aspectLabel: '16:9 Capa / Banner / TV',
    paletteLabel: 'Oliva + Creme Diagonal',
    dimensionsHint: 'Ideal para capa de WhatsApp Business, Facebook, site, TV interna e banner horizontal',
    description:
      'Diagonal Verde-Oliva + Creme com selo oficial em destaque, Frango à Parmegiana gratinado na hora e suco natural de laranja 500ml.',
    fileName: 'farofa-capa-institucional-parmegiana-suco.jpg',
    imageSrc: ad2CapaClaraInstitucionalImg,
    usageTips: [
      'Mostra o combo real da loja (prato bem servido + suco natural gelado 500ml).',
      'Leitura limpa tanto em capa de celular quanto em TV ou faixa horizontal.',
    ],
  },
  {
    id: 'ad-status-fome-mostarda',
    title: 'Status Horário de Pico — Bife à Parmegiana ("Saindo Agora do Forno")',
    category: 'digital',
    aspectLabel: '9:16 Status / Stories',
    paletteLabel: 'Mostarda + Marrom',
    dimensionsHint: 'Pronto para Status WhatsApp, Instagram Stories e Reels no pico do almoço',
    description:
      'Hierarquia quente Mostarda + Marrom Café com Bife à Parmegiana em destaque, nova logo oficial e chamada direta de horário.',
    fileName: 'farofa-status-bateu-fome-parmegiana.jpg',
    imageSrc: adStatusFomeMostardaImg,
    usageTips: [
      'Poste às 10h30 no Status do WhatsApp e adicione o link do cardápio digital nos Stories.',
      'Amarelo mostarda desperta atenção imediata no feed do cliente com fome.',
    ],
  },
  {
    id: 'ad-status-zenital-oliva',
    title: 'Status Editorial 40° — Bife à Cavalo ("Sem Fila e Bem Servida")',
    category: 'digital',
    aspectLabel: '9:16 Status / Stories',
    paletteLabel: 'Oliva + Creme Editorial',
    dimensionsHint: 'Ideal para Status, Stories e anúncio de pedido direto sem fila',
    description:
      'Ângulo editorial 40° na marmita H03 aberta destacando Bife à Cavalo com ovo brilhante, arroz soltinho, feijão preto com caldo encorpado, fritas e farofa da casa.',
    fileName: 'farofa-status-bife-cavalo-oliva.jpg',
    imageSrc: adStatusZenitalOlivaImg,
    usageTips: [
      'Excelente para reforçar limpeza, frescor e praticidade de pedir direto pelo app.',
      'Segue o padrão oficial de iluminação natural 40° das fotos do cardápio.',
    ],
  },
  {
    id: 'ad-feed-editorial-macro',
    title: 'Feed Macro Editorial H-03 — Contra-Filé Acebolado ("Almoço de Respeito")',
    category: 'digital',
    aspectLabel: '1:1 Feed / Grupos',
    paletteLabel: 'Embalagem H-03 + Selo Oficial',
    dimensionsHint: 'Ideal para Feed Instagram, grupos de WhatsApp do bairro e catálogo',
    description:
      'Close-up editorial na embalagem retangular H-03 com Contra-Filé acebolado, fritas douradas, arroz soltinho, feijão brilhante, farofa crocante e selo oficial da marca.',
    fileName: 'farofa-feed-contrafile-ponto-certo.jpg',
    imageSrc: adFeedEditorialMacroImg,
    usageTips: [
      'Use em grupos de moradores e no perfil do Instagram para gerar desejo imediato.',
      'Combina perfeitamente com legenda curta + cupom PRIMEIROAPP.',
    ],
  },
  {
    id: 'ad-panfleto-oferta-escuro',
    title: 'Panfleto & Post Oferta Forte — Frango à Parmegiana ("Gratinada na Hora")',
    category: 'impresso',
    aspectLabel: '3:4 Panfleto / Feed',
    paletteLabel: 'Marrom Escuro + Mostarda',
    dimensionsHint: 'Imprimir em Couchê 150g (10×15cm) ou postar em retrato no Instagram/WhatsApp',
    description:
      'Alto contraste Marrom Café + Mostarda fazendo o Frango à Parmegiana com queijo derretido saltar na tela, com rodapé limpo de entrega e retirada no Jacarezinho.',
    fileName: 'farofa-panfleto-parmegiana-feita-na-hora.jpg',
    imageSrc: adPanfletoOfertaEscuroImg,
    usageTips: [
      'Funciona tanto impresso como panfleto de bairro quanto em post vertical no celular.',
      'Leitura em menos de 2 segundos destacando o prato campeão de pedidos.',
    ],
  },
  {
    id: 'ad-capa-institucional-diagonal',
    title: 'Capa Oficial Diagonal — Filé de Peixe à Doré ("Leve, Crocante e Fresquinho")',
    category: 'digital',
    aspectLabel: '16:9 Capa / Banner',
    paletteLabel: 'Diagonal 3 Zonas',
    dimensionsHint: 'Ideal para capa de WhatsApp Business, Facebook, YouTube e TV interna',
    description:
      'Composição equilibrada em 3 zonas com o selo oficial à esquerda, Filé de Peixe à Doré com limão no centro e endereço + horário nítidos à direita.',
    fileName: 'farofa-capa-almoco-suburbio-peixe.jpg',
    imageSrc: adCapaInstitucionalDiagonalImg,
    usageTips: [
      'Excelente como capa principal do WhatsApp Business e páginas da loja.',
      'Mostra endereço real (Av. Dom Hélder Câmara, 1501 · Jacarezinho) e horário de almoço.',
    ],
  },
  {
    id: 'ad-banner-trio-variedade',
    title: 'Banner Trio Campeão — Parmegiana, Contra-Filé & Milanesa',
    category: 'impresso',
    aspectLabel: '16:9 Banner / Faixa / TV',
    paletteLabel: 'Marrom + Creme + Oliva',
    dimensionsHint: 'Ideal para faixa de fachada, lona fosca, TV da loja e capa horizontal',
    description:
      'Pirâmide iluminada com 3 marmitas servidas em alta nitidez, rodapé Creme + Oliva com selo oficial e assinatura Gastronomia Periférica · Comida de Favela.',
    fileName: 'farofa-banner-trio-marmita-respeito.jpg',
    imageSrc: adBannerTrioVariedadeImg,
    usageTips: [
      'Mostra variedade de carnes (bovino, parmegiana e frango) sem poluir a visão.',
      'Peça impressão em lona fosca para evitar reflexo do sol na avenida.',
    ],
  },
  {
    id: 'hero-app',
    title: 'Hero & Capa (Frango à Parmegiana + App Peixe & Contra-Filé)',
    category: 'digital',
    aspectLabel: '16:9 Horizontal',
    dimensionsHint: 'Ideal para capa de WhatsApp Business, Facebook, site e TV da loja',
    description:
      'Cena diurna clara com Frango à Parmegiana servido na hora, suco de laranja de garrafa 500ml e celular exibindo Filé de Peixe Frito e Contra-Filé Acebolado.',
    fileName: 'farofa-suburbana-hero-parmegiana.jpg',
    imageSrc: heroAppImg,
    usageTips: [
      'Use como imagem principal de divulgação no horário de almoço (10h–14h) em grupos de bairro e Facebook.',
      'Mostra variedade real do cardápio (frango, peixe, carne e suco natural de garrafa) sem repetir pratos.',
    ],
  },
  {
    id: 'stories-mockup',
    title: 'Stories & Status (Peixe Empanado + App Frango & Strogonoff)',
    category: 'digital',
    aspectLabel: '9:16 Vertical',
    dimensionsHint: 'Pronto para postar às 10h30 no Status do WhatsApp e Instagram Stories',
    description:
      'Layout vertical diurno destacando Filé de Peixe Empanado com limão ao lado do celular exibindo Frango Grelhado e Strogonoff de Carne.',
    fileName: 'farofa-suburbana-stories-peixe.jpg',
    imageSrc: storiesMockupImg,
    usageTips: [
      'Adicione a figurinha de Link do Instagram apontando direto para o link do cardápio digital.',
      'Poste entre 10h30 e 11h15 — pico de decisão do almoço no bairro.',
    ],
  },
  {
    id: 'filipeta-banner',
    title: 'Filipeta & Banner (Contra-Filé Acebolado + Espaço QR Code)',
    category: 'impresso',
    aspectLabel: '3:4 Vertical',
    dimensionsHint: 'Imprimir em Couchê 150g (10x15cm) ou Lona fosca 80x120cm',
    description:
      'Arte diurna clara com Contra-Filé Acebolado e fritas, horário de almoço e espaço reservado para colar o QR Code do app.',
    fileName: 'farofa-suburbana-filipeta-contrafile.jpg',
    imageSrc: filipetaBannerImg,
    usageTips: [
      'Peça à gráfica para encaixar o QR Code oficial gerado na aba ao lado dentro do quadrado dourado "APONTE E PEÇA NO APP".',
      'Grampeie 1 filipeta na sacola de cada pedido novo para gerar recompra direto pelo app sem taxa de intermediário.',
    ],
  },
  {
    id: 'faixa-outdoor',
    title: 'Faixa de Rua & Fachada (Trio: Frango, Bife à Cavalo & Peixe)',
    category: 'impresso',
    aspectLabel: '16:9 Panorâmico',
    dimensionsHint: 'Imprimir em Lona 280g/440g com ilhós (ex: 2m x 1m ou 3m x 1,5m)',
    description:
      'Alto contraste diurno exibindo 3 pratos variados lado a lado (Frango Grelhado, Bife à Cavalo e Filé de Peixe Empanado) com leitura instantânea de rua.',
    fileName: 'farofa-suburbana-faixa-trio.jpg',
    imageSrc: faixaOutdoorImg,
    usageTips: [
      'Instale em altura visível para quem passa pela avenida no sentido almoço.',
      'Prefira lona fosca (evita reflexo do sol do meio-dia na leitura da marca e dos pratos).',
    ],
  },
  {
    id: 'cartao-fidelidade',
    title: 'Cartão Fidelidade & Cartão de Visita',
    category: 'impresso',
    aspectLabel: '16:9 Frente e Verso',
    dimensionsHint: 'Imprimir em Papel Supremo 300g fosco (9x5cm) — 10 carimbos',
    description:
      'Apresentação clara e leve em mesa de almoço com frente institucional e verso com 10 quadrados limpos para carimbo de fidelidade.',
    fileName: 'farofa-suburbana-cartao-fidelidade-claro.jpg',
    imageSrc: cartaoFidelidadeImg,
    usageTips: [
      'Entregue 1 cartão carimbado já no primeiro pedido do cliente recorrente (efeito progresso imediato).',
      'Sugestão de regra sustentável: a cada 10 almoços, 1 porção padrão ou 1 bebida lata por conta da casa.',
    ],
  },
];

export const EDITORIAL_DISH_ASSETS: EditorialGalleryAsset[] = [
  {
    id: 'editorial-contrafile-hero',
    title: 'Contra-Filé Acebolado · Foto Editorial H03',
    subLabel: 'Editorial · Prato',
    formatLabel: 'Foto Limpa',
    description:
      'Fotografia gastronômica limpa do Contra-Filé acebolado servido na embalagem H03, ideal para panfletos A2, cardápios impressos e posts sem texto.',
    imageSrc: h03ContrafileHeroImg,
    fileName: 'farofa-editorial-contrafile-h03.jpg',
    fit: 'cover',
  },
  {
    id: 'editorial-parmegiana-macro',
    title: 'Bife à Parmegiana · Macro Queijo Gratinado',
    subLabel: 'Editorial · Prato',
    formatLabel: 'Foto Limpa',
    description:
      'Close-up nítido do queijo gratinado e molho artesanal na marmita H03 para materiais de divulgação e cardápios sazonais.',
    imageSrc: h03ParmegianaMacroImg,
    fileName: 'farofa-editorial-parmegiana-macro-h03.jpg',
    fit: 'cover',
  },
  {
    id: 'editorial-frango-grelhado-mesa',
    title: 'Frango Grelhado · Composição de Mesa',
    subLabel: 'Editorial · Prato',
    formatLabel: 'Foto Limpa',
    description:
      'Apresentação de mesa completa com Frango Grelhado, arroz soltinho, feijão, salada fresca e farofa da casa.',
    imageSrc: h03FrangoGrelhadoMesaImg,
    fileName: 'farofa-editorial-frango-grelhado-h03.jpg',
    fit: 'cover',
  },
  {
    id: 'editorial-frango-parmegiana',
    title: 'Frango à Parmegiana · Ângulo 45°',
    subLabel: 'Editorial · Prato',
    formatLabel: 'Foto Limpa',
    description:
      'Ângulo editorial 45° destacando a crocância do empanado, queijo gratinado e acompanhamentos frescos.',
    imageSrc: h03FrangoParmegianaAnguloImg,
    fileName: 'farofa-editorial-frango-parmegiana-h03.jpg',
    fit: 'cover',
  },
  {
    id: 'editorial-peixe-dore-topo',
    title: 'Filé de Peixe à Doré · Vista Zenital',
    subLabel: 'Editorial · Prato',
    formatLabel: 'Foto Limpa',
    description:
      'Enquadramento de cima do Filé de Peixe à Doré com limão fresco, arroz, feijão, farofa e salada verde.',
    imageSrc: h03PeixeDoreTopoImg,
    fileName: 'farofa-editorial-peixe-dore-topo-h03.jpg',
    fit: 'cover',
  },
  {
    id: 'editorial-peixe-lateral',
    title: 'Filé de Peixe · Ângulo Lateral',
    subLabel: 'Editorial · Prato',
    formatLabel: 'Foto Limpa',
    description:
      'Fotografia lateral destacando o volume e a textura dourada do filé de peixe empanado pronto para entrega.',
    imageSrc: h03PeixeAnguloLateralImg,
    fileName: 'farofa-editorial-peixe-lateral-h03.jpg',
    fit: 'cover',
  },
  {
    id: 'editorial-cartao-whatsapp',
    title: 'Base Cartão WhatsApp · Marmita Servida',
    subLabel: 'Divulgação · WhatsApp',
    formatLabel: 'Base Limpa',
    description:
      'Foto base usada no construtor de Cartão Comercial de WhatsApp do Farofa Suburbana.',
    imageSrc: whatsappCardPhotoImg,
    fileName: 'farofa-base-cartao-whatsapp.jpg',
    fit: 'cover',
  },
];

export const BRAND_VISUAL_ASSETS: EditorialGalleryAsset[] = [
  {
    id: 'brand-selo-oficial-oliva',
    title: 'Selo Oficial Farofa Suburbana (Verde Oliva)',
    subLabel: 'Identidade · Logotipo',
    formatLabel: 'Selo Circular',
    description:
      'Emblema oficial da marca Farofa Suburbana utilizado na vitrine, cabeçalhos, QR Codes, uniformes e materiais impressos.',
    imageSrc: '/assets/cropped/seal_logo_olive_v6.webp',
    fileName: 'farofa-selo-oficial-oliva.webp',
    fit: 'contain',
  },
];
