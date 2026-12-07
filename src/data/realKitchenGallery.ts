import h03PanquecaSaladaImg from '../assets/images/h03_panqueca_salada_1796586075105.jpg';
import h03AlcatraCoalhoImg from '../assets/images/h03_alcatra_coalho_1796586080373.jpg';
import h03TilapiaCamaraoImg from '../assets/images/h03_tilapia_camarao_1796586078687.jpg';
import h03FrangoMaioneseImg from '../assets/images/h03_frango_maionese_1796586082180.jpg';
import h03BaiaoChurrascoImg from '../assets/images/h03_baiao_churrasco_1796586083464.jpg';
import h03CarreMineiraImg from '../assets/images/h03_carre_mineira_1796586083498.jpg';
import h03ParmegianaPresuntoImg from '../assets/images/h03_parmegiana_presunto_1796586455307.jpg';
import h03EspagueteBolonhesaImg from '../assets/images/h03_espaguete_bolonhesa_1796586456358.jpg';
import h03DobradinhaFeijaoImg from '../assets/images/h03_dobradinha_feijao_1796586459885.jpg';
import h03CarreCouveAlhoImg from '../assets/images/h03_carre_couve_alho_1796586462399.jpg';
import h03AlcatraFarofaFritasImg from '../assets/images/h03_alcatra_farofa_fritas_1796586463237.jpg';
import h03IscasFigadoOvosImg from '../assets/images/h03_iscas_figado_ovos_1796586464259.jpg';
import h03CarnePanelaLegumesImg from '../assets/images/h03_carne_panela_legumes_1796592089659.jpg';
import h03ChurrascoMistoCompletoImg from '../assets/images/h03_churrasco_misto_completo_1796592091452.jpg';
import h03CarneAssadaEspagueteImg from '../assets/images/h03_carne_assada_espaguete_1796592093882.jpg';
import h03SaladaPortuguesaSardinhaImg from '../assets/images/h03_salada_portuguesa_sardinha_1796592094214.jpg';
import h03PeixeDoreRepolhoRicotaImg from '../assets/images/h03_peixe_dore_repolho_ricota_1796592096491.jpg';
import h03TilapiaBrocolisPureImg from '../assets/images/h03_tilapia_brocolis_pure_1796592097901.jpg';

export interface RealKitchenDishPhoto {
  id: string;
  title: string;
  subLabel: string;
  dishGroup: string;
  description: string;
  imageSrc: string;
  fileName: string;
  searchTags: string;
}

/**
 * Acervo oficial 100% padronizado de 18 pratos exclusivos da cozinha Farofa Suburbana
 * na embalagem retangular H-03 — todos no mesmo ângulo editorial (42°), luz natural,
 * mesa de linho creme, cumbuca de farofa, talheres e foco nítido.
 */
export const REAL_KITCHEN_DISH_PHOTOS: RealKitchenDishPhoto[] = [
  {
    id: 'real-kitchen-01',
    title: 'Panqueca Recheada ao Molho de Tomate com Salada Colorida',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Massas & Especiais',
    description:
      'Duas panquecas artesanais bem recheadas, cobertas com molho de tomate caseiro e queijo ralado, servidas na H-03 com arroz, feijão e salada fresca de folhas, cenoura ralada, beterraba e cebola roxa.',
    imageSrc: h03PanquecaSaladaImg,
    fileName: 'farofa-padrao-panqueca-recheada-salada.jpg',
    searchTags: 'panqueca molho tomate salada reconstituido padrao app cozinha h03 massa',
  },
  {
    id: 'real-kitchen-02',
    title: 'Parmegiana Caprichada com Presunto, Molho Caseiro e Fritas',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Parmegiana',
    description:
      'Filé empanado dourado com presunto e queijo derretido, coberto com molho de tomate artesanal encorpado, cheiro-verde e alho crocante, servido sobre arroz branco com batata frita sequinha na H-03.',
    imageSrc: h03ParmegianaPresuntoImg,
    fileName: 'farofa-padrao-parmegiana-presunto-fritas.jpg',
    searchTags: 'parmegiana presunto molho pomodoro batata frita reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-03',
    title: 'Espaguete à Bolonhesa com Carne Moída e Azeitonas',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Massas & Especiais',
    description:
      'Espaguete ao dente generosamente coberto com molho bolonhesa caseiro de carne moída refogada, cebola, azeitonas verdes inteiras e queijo parmesão ralado na H-03.',
    imageSrc: h03EspagueteBolonhesaImg,
    fileName: 'farofa-padrao-espaguete-bolonhesa-azeitonas.jpg',
    searchTags: 'espaguete macarrao bolonhesa carne moida azeitona reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-04',
    title: 'Dobradinha & Feijão Branco com Calabresa e Legumes',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Cozidos & Panelas',
    description:
      'Cozido encorpado de dobradinha com feijão branco macio, linguiça calabresa fatiada, batata, cenoura, azeitonas e salsinha fresca ao lado de arroz branco soltinho na H-03.',
    imageSrc: h03DobradinhaFeijaoImg,
    fileName: 'farofa-padrao-dobradinha-feijao-branco.jpg',
    searchTags: 'dobradinha feijao branco calabresa legumes cozido reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-05',
    title: 'Carré Acebolado com Couve Refogada ao Alho Crocante',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Suínos & Chapa',
    description:
      'Carré suíno dourado na chapa com anéis de cebola caramelizada e porção generosa de couve-manteiga refogada finalizada com lascas de alho frito crocante sobre arroz branco.',
    imageSrc: h03CarreCouveAlhoImg,
    fileName: 'farofa-padrao-carre-acebolado-couve-alho.jpg',
    searchTags: 'carre bisteca suina acebolado couve alho frito reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-06',
    title: 'Filezinho de Alcatra ao Alho com Farofa à Brasileira e Fritas',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Bovinos',
    description:
      'Tiras macias de alcatra salteadas ao alho sobre arroz branco, acompanhadas da farofa à brasileira colorida da casa, vinagrete fresco bem picadinho e batata frita dourada.',
    imageSrc: h03AlcatraFarofaFritasImg,
    fileName: 'farofa-padrao-alcatra-alho-farofa-brasileira.jpg',
    searchTags: 'alcatra filezinho alho farofa brasileira fritas vinagrete reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-07',
    title: 'Alcatra Acebolada com Queijo Coalho Grelhado, Fritas e Farofa',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Bovinos',
    description:
      'Montagem completa na H-03 com tiras de alcatra acebolada sobre arroz branco, fatia inteira de queijo coalho dourado na chapa, batata frita crocante, farofa temperada e vinagrete.',
    imageSrc: h03AlcatraCoalhoImg,
    fileName: 'farofa-padrao-alcatra-queijo-coalho-farofa.jpg',
    searchTags: 'alcatra queijo coalho grelhado fritas farofa vinagrete reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-08',
    title: 'Filé de Tilápia ao Molho de Camarão com Salada Fresca',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Peixes',
    description:
      'Filé de tilápia dourado banhado em molho cremoso de camarão bem temperado sobre arroz branco, acompanhado de salada fresca de agrião, folhas verdes, tomate, cebola e cenoura ralada.',
    imageSrc: h03TilapiaCamaraoImg,
    fileName: 'farofa-padrao-tilapia-camarao-salada.jpg',
    searchTags: 'tilapia peixe camarao molho salada reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-10',
    title: 'Iscas de Fígado Acebolado com Ovo Cozido, Ervilha e Salada',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Bovinos',
    description:
      'Iscas de fígado macias aceboladas com tomate, ervilhas frescas e ovos cozidos em metades, servidas sobre arroz soltinho com salada fresca de cebola roxa, tomate e cenoura.',
    imageSrc: h03IscasFigadoOvosImg,
    fileName: 'farofa-padrao-iscas-figado-acebolado-ovos.jpg',
    searchTags: 'figado iscas acebolado ovo cozido ervilha salada reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-13',
    title: 'Carne de Panela com Legumes Rústicos (Batata e Cenoura)',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Cozidos & Panelas',
    description:
      'Cubos macios de carne cozida lentamente no molho caseiro encorpado com batatas, cenouras rústicas, legumes e cheiro-verde fresco sobre cama de arroz branco na H-03.',
    imageSrc: h03CarnePanelaLegumesImg,
    fileName: 'farofa-padrao-carne-panela-legumes.jpg',
    searchTags: 'carne panela bife cozida legumes batata cenoura reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-16',
    title: 'Coxa e Sobrecoxa Assada Dourada com Salada de Maionese',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Frango',
    description:
      'Coxa e sobrecoxa assadas com pele bem dourada e interior suculento, servidas sobre arroz branco soltinho acompanhadas de salada de maionese caseira de legumes com salsinha.',
    imageSrc: h03FrangoMaioneseImg,
    fileName: 'farofa-padrao-frango-assado-maionese.jpg',
    searchTags: 'frango assado coxa sobrecoxa maionese arroz reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-20',
    title: 'Carne Assada Recheada ao Molho com Espaguete ao Alho Crocante',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Cozidos & Panelas',
    description:
      'Fatias generosas de carne assada de panela recheada com linguiça ao molho de especiarias, acompanhadas de espaguete aiolli soltinho finalizado com bastante alho dourado e cheiro-verde.',
    imageSrc: h03CarneAssadaEspagueteImg,
    fileName: 'farofa-padrao-carne-assada-espaguete-alho.jpg',
    searchTags: 'carne assada recheada especiarias espaguete aiolli alho reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-22',
    title: 'Salada à Portuguesa com Batata, Sardinha, Ovos e Legumes',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Saladas & Leves',
    description:
      'Salada à portuguesa bem servida na H-03 com batatas cozidas, sardinhas selecionadas no azeite, ovos cozidos, cebola, tomate, pimentão, azeitonas e legumes aromáticos nas ervas.',
    imageSrc: h03SaladaPortuguesaSardinhaImg,
    fileName: 'farofa-padrao-salada-portuguesa-sardinha.jpg',
    searchTags: 'salada portuguesa batata sardinha ovos legumes ervas reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-23',
    title: 'Churrasco Misto Completo com Carne, Linguiça, Frango, Coalho e Fritas',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Churrasco & Brasa',
    description:
      'Marmita robusta de churrasco misto com carne bovina, linguiça toscana/calabresa, cubos de frango grelhado, queijo coalho tostado, vinagrete fresco e batata frita crocante.',
    imageSrc: h03ChurrascoMistoCompletoImg,
    fileName: 'farofa-padrao-churrasco-misto-completo.jpg',
    searchTags: 'churrasco churrasquinho misto carne linguica calabresa frango coalho fritas reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-24',
    title: 'Baião de Dois com Coalho, Mandioquinha na Manteiga de Garrafa e Churrasco',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Especiais Nordestinos',
    description:
      'Baião de dois autêntico com cubos de queijo coalho dourado, acompanhado de mandioquinha crocante na manteiga de garrafa e churrasco misto de carne, frango e linguiça.',
    imageSrc: h03BaiaoChurrascoImg,
    fileName: 'farofa-padrao-baiao-de-dois-churrasco.jpg',
    searchTags: 'baiao de dois queijo coalho mandioquinha manteiga garrafa churrasco reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-25',
    title: 'Filé de Peixe à Doré com Salada de Repolho Roxo, Cebola e Ricota',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Peixes',
    description:
      'Filé de peixe empanado sequinho à doré com limão sobre arroz branco, acompanhado da salada especial da casa de repolho roxo, cebola delicada e cubos de ricota fresca.',
    imageSrc: h03PeixeDoreRepolhoRicotaImg,
    fileName: 'farofa-padrao-peixe-dore-repolho-ricota.jpg',
    searchTags: 'peixe file dore salada repolho roxo cebola ricota reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-29',
    title: 'Carré à Mineira com Tutu de Feijão, Ovo e Couve Refogada',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Suínos & Chapa',
    description:
      'Carré suíno grelhado acebolado com limão sobre arroz branco, acompanhado de tutu de feijão cremoso coberto com ovo cozido picado e generosa porção de couve refogada.',
    imageSrc: h03CarreMineiraImg,
    fileName: 'farofa-padrao-carre-mineira-tutu-couve.jpg',
    searchTags: 'carre mineira tutu feijao ovo couve refogada reconstituido padrao app h03',
  },
  {
    id: 'real-kitchen-30',
    title: 'Filé de Tilápia com Arroz de Brócolis, Purê Cremoso e Limão',
    subLabel: 'Padrão Oficial · H-03',
    dishGroup: 'Peixes',
    description:
      'Filé de tilápia empanado dourado servido sobre arroz de brócolis bem verdinho, purê de batata aveludado finalizado com cebolinha e fatia de limão fresco na H-03.',
    imageSrc: h03TilapiaBrocolisPureImg,
    fileName: 'farofa-padrao-tilapia-arroz-brocolis-pure.jpg',
    searchTags: 'tilapia peixe arroz brocolis pure batata limao reconstituido padrao app h03',
  },
];
