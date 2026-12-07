import capaParmegianaImg from '../assets/images/capa_parmegiana_limpo_1796440793715.jpg';
import capaFeijoadaImg from '../assets/images/feijoada_oficial_farofa_1796517605497.jpg';
import capaPeixeSaladaImg from '../assets/images/capa_peixe_limpo_1796440795579.jpg';
import capaDuasRefeicoesImg from '../assets/images/capa_duas_limpo_1796440796083.jpg';
import { PresentationCoverId } from '../types/order';

export interface PresentationCoverOption {
  id: PresentationCoverId;
  title: string;
  shortLabel: string;
  description: string;
  alt: string;
  src: string;
}

export const DEFAULT_PRESENTATION_COVER_ID: PresentationCoverId = 'parmegiana';

export const PRESENTATION_COVERS: PresentationCoverOption[] = [
  {
    id: 'parmegiana',
    title: 'Frango à Parmegiana com Fritas',
    shortLabel: 'Parmegiana',
    description: 'Filé empanado com molho artesanal brilhante, queijo gratinado, arroz, feijão, fritas e farofa.',
    alt: 'Frango à parmegiana com molho de tomate artesanal brilhante, queijo gratinado, arroz, feijão, batata frita e farofa',
    src: capaParmegianaImg,
  },
  {
    id: 'feijoada',
    title: 'Feijoada Completa Carioca',
    shortLabel: 'Feijoada',
    description: 'Feijoada tradicional com carnes cozidas no caldo, couve refogada, torresmo bem frito e crocante, farofa dourada e 2 rodelas de laranja sem casca.',
    alt: 'Feijoada carioca tradicional com carnes no caldo, couve refogada brilhante, torresmo bem frito e crocante, farofa dourada e duas rodelas de laranja sem casca',
    src: capaFeijoadaImg,
  },
  {
    id: 'peixe',
    title: 'Filé de Peixe com Salada',
    shortLabel: 'Peixe',
    description: 'Filé de peixe crocante com limão, arroz soltinho, feijão, farofa dourada e salada verde fresca.',
    alt: 'Filé de peixe crocante com limão, arroz, feijão, farofa e salada verde fresca',
    src: capaPeixeSaladaImg,
  },
  {
    id: 'duas',
    title: 'Duas Refeições na Mesa',
    shortLabel: '2 Pratos',
    description: 'Duas marmitas completas lado a lado: contra-filé acebolado com fritas e frango à parmegiana com salada.',
    alt: 'Duas refeições completas lado a lado: contra-filé acebolado com fritas e frango à parmegiana com salada',
    src: capaDuasRefeicoesImg,
  },
  {
    id: 'bife',
    title: 'Bife à Cavalo Clássico',
    shortLabel: 'Bife à Cavalo',
    description: 'Prato executivo tradicional com bife à cavalo, arroz, feijão, batata frita e farofa da casa.',
    alt: 'Prato executivo completo com bife à cavalo, arroz, feijão, batata frita e farofa',
    src: '/assets/cropped/card_almoco.webp?v=4',
  },
];

export function isValidPresentationCoverId(value: unknown): value is PresentationCoverId {
  return (
    value === 'parmegiana' ||
    value === 'feijoada' ||
    value === 'peixe' ||
    value === 'duas' ||
    value === 'bife'
  );
}

export function resolvePresentationCover(coverId?: string | null): PresentationCoverOption {
  const found = PRESENTATION_COVERS.find((c) => c.id === coverId);
  return found ?? PRESENTATION_COVERS[0];
}
