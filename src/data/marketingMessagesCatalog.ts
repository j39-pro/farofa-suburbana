import { formatBRL } from './catalog';
import type { MenuItemRecord, PromoCoupon, StoreSettings } from '../types/order';

export type MarketingChannelId = 'whatsapp' | 'status' | 'instagram' | 'sugestoes';

export type MarketingMomentId =
  | 'todos'
  | 'manha'
  | 'almoco'
  | 'tarde'
  | 'fidelizacao'
  | 'especial';

export type MarketingToneId =
  | 'acolhedor'
  | 'direto'
  | 'sensorial'
  | 'suburbano'
  | 'urgencia_leve';

export interface MarketingMessageContext {
  storeSettings: StoreSettings;
  shareUrl: string;
  featuredDish?: MenuItemRecord | null;
  activeCoupon?: PromoCoupon | null;
  includeCoupon: boolean;
  includeHashtags: boolean;
}

export interface MarketingMessageItem {
  id: string;
  channel: MarketingChannelId;
  moment: Exclude<MarketingMomentId, 'todos'>;
  momentLabel: string;
  formatLabel: string;
  title: string;
  usageTip: string;
  text: string;
  keywords: string[];
}

export interface WeeklyRhythmSlot {
  dayKey: string;
  dayLabel: string;
  theme: string;
  morningAction: string;
  lunchAction: string;
  recommendedChannel: MarketingChannelId;
  recommendedMessageId: string;
}

const LOCAL_HASHTAGS =
  '#FarofaSuburbana #GastronomiaPeriferica #ComidaDeVerdade #AlmocoRJ #ZonaNorteRJ #MarmitaCaprichada #DelCastilho #Jacarezinho #MariaDaGraca #Inhauma';

function buildCouponLine(ctx: MarketingMessageContext): string {
  if (!ctx.includeCoupon || !ctx.activeCoupon) return '';
  const c = ctx.activeCoupon;
  const benefit =
    c.discountType === 'percent'
      ? `${c.discountValue}% de desconto`
      : `${formatBRL(c.discountValue)} de desconto`;
  const minPart = c.minSubtotal > 0 ? ` (pedidos a partir de ${formatBRL(c.minSubtotal)})` : '';
  const hourPart = c.validUntilHour ? ` · válido até ${c.validUntilHour}` : '';
  return `Cupom ativo hoje: *${c.code}* (${benefit}${minPart}${hourPart}).`;
}

function buildCouponPlainLine(ctx: MarketingMessageContext): string {
  if (!ctx.includeCoupon || !ctx.activeCoupon) return '';
  const c = ctx.activeCoupon;
  const benefit =
    c.discountType === 'percent'
      ? `${c.discountValue}% OFF`
      : `${formatBRL(c.discountValue)} OFF`;
  const minPart = c.minSubtotal > 0 ? ` acima de ${formatBRL(c.minSubtotal)}` : '';
  return `Use o cupom ${c.code} (${benefit}${minPart}) direto no checkout.`;
}

function getDishSummary(ctx: MarketingMessageContext): {
  name: string;
  price: string;
  description: string;
  line: string;
} {
  const dish = ctx.featuredDish;
  if (!dish) {
    return {
      name: 'Prato do Dia',
      price: '',
      description: 'feito na hora com tempero de casa e porção bem servida',
      line: 'Prato do dia saindo quentinho da cozinha',
    };
  }
  const priceText = dish.price > 0 ? formatBRL(dish.price) : '';
  const desc = dish.description?.trim() || 'feito na hora, farto e bem montado';
  return {
    name: dish.name,
    price: priceText,
    description: desc,
    line: priceText ? `${dish.name} (${priceText})` : dish.name,
  };
}

export function buildMarketingMessagesLibrary(
  ctx: MarketingMessageContext
): MarketingMessageItem[] {
  const storeName = ctx.storeSettings.storeName?.trim() || 'Farofa Suburbana';
  const hours = ctx.storeSettings.hours?.trim() || 'Segunda a Sábado, 10:00 às 15:00';
  const address = ctx.storeSettings.address?.trim() || 'Av. Dom Hélder Câmara, 1501';
  const instagram = ctx.storeSettings.instagram?.trim() || '@farofasuburbana';
  const whatsapp = ctx.storeSettings.whatsapp?.trim() || '(21) 99171-9686';
  const url = ctx.shareUrl;
  const dish = getDishSummary(ctx);
  const couponWa = buildCouponLine(ctx);
  const couponPlain = buildCouponPlainLine(ctx);
  const hashtagsBlock = ctx.includeHashtags ? `\n\n${LOCAL_HASHTAGS}` : '';

  const joinClean = (lines: Array<string | null | undefined | false>): string =>
    lines
      .filter((l): l is string => typeof l === 'string')
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  return [
    // =========================================================================
    // 01 · WHATSAPP (8 VARIAÇÕES DE ALTO RETORNO)
    // =========================================================================
    {
      id: 'wa-abertura-manha',
      channel: 'whatsapp',
      moment: 'manha',
      momentLabel: 'Manhã · 10h00',
      formatLabel: 'Lista de transmissão ou grupo',
      title: 'Abertura da Cozinha — Bom Dia Leve',
      usageTip: 'Ótima para enviar às 10h00 para quem gosta de garantir o almoço cedo sem correria.',
      keywords: ['bom dia', 'abertura', 'manha', '10h', 'lista', 'transmissao'],
      text: joinClean([
        `Bom dia! A cozinha da *${storeName}* já está acesa.`,
        '',
        `Destaque de hoje: *${dish.line}*.`,
        'Você já pode montar sua marmita do seu jeito no app, escolher arroz, guarnição e acompanhamentos e deixar tudo confirmado antes do pico do meio-dia.',
        couponWa ? `\n${couponWa}` : null,
        '',
        'Cardápio ao vivo:',
        url,
        '',
        `${hours}`,
      ]),
    },
    {
      id: 'wa-pico-almoco',
      channel: 'whatsapp',
      moment: 'almoco',
      momentLabel: 'Pico · 11h45',
      formatLabel: 'Direto ao ponto',
      title: 'Hora da Fome — Direto e Irresistível',
      usageTip: 'Curta e objetiva para o horário de decisão (11h30 às 12h30), quando ninguém quer ler textão.',
      keywords: ['fome', 'pico', 'almoco', 'meio dia', 'rapido', 'prato'],
      text: joinClean([
        `Bateu aquela fome de comida bem feita?`,
        '',
        `Hoje na *${storeName}* tem *${dish.line}* — ${dish.description}.`,
        'Monta em segundos pelo app, sem esperar resposta no chat, já vendo total, taxa e previsão na hora:',
        url,
        couponWa ? `\n${couponWa}` : null,
      ]),
    },
    {
      id: 'wa-reta-final',
      channel: 'whatsapp',
      moment: 'tarde',
      momentLabel: 'Tarde · 14h00',
      formatLabel: 'Últimas marmitas',
      title: 'Reta Final do Almoço (Sem Desespero)',
      usageTip: 'Excelente para capturar quem perdeu a hora do almoço entre 13h45 e 14h20.',
      keywords: ['reta final', 'tarde', 'ultimas', 'encerramento', 'atrasado'],
      text: joinClean([
        `Ainda não almoçou? Ainda dá tempo de comer comida de verdade hoje.`,
        '',
        `Nossa cozinha segue saindo marmita quentinha agora com *${dish.line}* e opções do cardápio ao vivo.`,
        'Garanta a sua antes de encerrarmos o turno:',
        url,
        couponWa ? `\n${couponWa}` : null,
        '',
        `Atendimento: ${hours}`,
      ]),
    },
    {
      id: 'wa-prato-destaque',
      channel: 'whatsapp',
      moment: 'almoco',
      momentLabel: 'Destaque do Dia',
      formatLabel: 'Foco no prato escolhido',
      title: 'Vitrine do Prato em Destaque',
      usageTip: 'Mude o prato selecionado no topo para gerar uma divulgação sob medida para qualquer prato, porção ou bebida.',
      keywords: ['destaque', 'prato do dia', 'cardapio', 'preco', 'vitrine'],
      text: joinClean([
        `*${storeName}* · Sugestão de hoje`,
        '',
        `*${dish.line}*`,
        `_${dish.description}_`,
        '',
        'Monte sua marmita completa escolhendo arroz, guarnição, acompanhamentos e bebida gelada direto no app:',
        url,
        couponWa ? `\n${couponWa}` : null,
        '',
        `${address} · ${instagram}`,
      ]),
    },
    {
      id: 'wa-cliente-recorrente',
      channel: 'whatsapp',
      moment: 'fidelizacao',
      momentLabel: 'Fidelização · 1 a 1',
      formatLabel: 'Mensagem pessoal',
      title: 'Recado Carinhoso para Cliente da Casa',
      usageTip: 'Envie individualmente para quem já pediu antes — lembra da facilidade de repetir o favorito.',
      keywords: ['recorrente', 'cliente', 'favorito', 'repetir', '1 a 1', 'pessoal'],
      text: joinClean([
        `Oi! Tudo bem por aí?`,
        '',
        `Passando só para avisar que hoje a cozinha da *${storeName}* está caprichada com *${dish.line}*.`,
        'Se quiser facilitar, lá no app seus endereços e favoritos já ficam salvos para pedir em poucos segundos:',
        url,
        couponWa ? `\n${couponWa}` : null,
        '',
        'Qualquer dúvida estamos por aqui!',
      ]),
    },
    {
      id: 'wa-pedido-grupo-equipe',
      channel: 'whatsapp',
      moment: 'almoco',
      momentLabel: 'Equipes & Empresas',
      formatLabel: 'Ticket médio alto',
      title: 'Almoço da Equipe (Com Calculadora de Divisão)',
      usageTip: 'Perfeita para enviar para contatos de escritórios, lojas, salões, oficinas e obras da região.',
      keywords: ['grupo', 'equipe', 'escritorio', 'empresa', 'rachar', 'dividir', 'trabalho'],
      text: joinClean([
        `Vai pedir o almoço da equipe junto hoje?`,
        '',
        `No app da *${storeName}* vocês montam cada marmita identificada certinha, pagam um único frete e ainda têm *calculadora dentro do app* para dividir a conta certinho por pessoa (incluindo entrega) e mandar no grupo:`,
        url,
        couponWa ? `\n${couponWa}` : null,
        '',
        `Hoje saindo: *${dish.line}* e cardápio completo ao vivo.`,
      ]),
    },
    {
      id: 'wa-migracao-app',
      channel: 'whatsapp',
      moment: 'fidelizacao',
      momentLabel: 'Educação do Cliente',
      formatLabel: 'Resposta rápida no chat',
      title: 'Convite Gentil: Peça pelo App sem Esperar',
      usageTip: 'Use quando o cliente manda "oi, tem cardápio?" no WhatsApp — converte na hora para o app.',
      keywords: ['cardapio', 'chat', 'resposta', 'rapida', 'app', 'sem esperar'],
      text: joinClean([
        `Olá! Bem-vindo(a) à *${storeName}*.`,
        '',
        'Para você não precisar esperar resposta no chat e já ver tudo que tem disponível agora (com foto, preço e taxa transparente), nosso cardápio funciona ao vivo neste link:',
        url,
        '',
        'É só montar do seu jeito e confirmar — seu pedido cai na hora na nossa cozinha!',
        couponWa ? `\n${couponWa}` : null,
      ]),
    },
    {
      id: 'wa-pos-entrega-indicacao',
      channel: 'whatsapp',
      moment: 'fidelizacao',
      momentLabel: 'Pós-Almoço',
      formatLabel: 'Boca a boca orgânico',
      title: 'Pós-Entrega + Convite de Indicação',
      usageTip: 'Mande 40 min depois de uma entrega caprichada para transformar cliente satisfeito em divulgador.',
      keywords: ['indicacao', 'obrigado', 'pos entrega', 'vizinho', 'amigo'],
      text: joinClean([
        `Esperamos que o almoço da *${storeName}* tenha chegado quentinho e do jeitinho que você gosta!`,
        '',
        'Se curtiu e quiser indicar para um colega ou vizinho da região, é só encaminhar nosso cardápio ao vivo:',
        url,
        '',
        'Cada indicação fortalece muito a nossa cozinha. Obrigado pela confiança!',
      ]),
    },
    {
      id: 'wa-agendamento-antecipado',
      channel: 'whatsapp',
      moment: 'manha',
      momentLabel: 'Manhã · Antecipado',
      formatLabel: 'Sem fila no pico',
      title: 'Reserva Antecipada para Quem Tem Horário Curto',
      usageTip: 'Excelente para quem almoça em intervalo curto (12h em ponto) e não pode perder tempo esperando.',
      keywords: ['antecipado', 'agendamento', 'intervalo', 'horario', 'rapido', 'fila'],
      text: joinClean([
        `Tem horário apertado no almoço hoje? Garanta sua marmita antes do pico.`,
        '',
        `Na *${storeName}* o cardápio já está liberado com *${dish.line}* e você consegue montar tudo agora pelo app para receber sem correria:`,
        url,
        couponWa ? `\n${couponWa}` : null,
        '',
        `${hours}`,
      ]),
    },

    // =========================================================================
    // 02 · STATUS & STORIES (9 FORMATOS RÁPIDOS E SEQUENCIAIS)
    // =========================================================================
    {
      id: 'st-uma-tela-foto',
      channel: 'status',
      moment: 'almoco',
      momentLabel: 'Status / Story · 1 Tela',
      formatLabel: 'Colar sobre a foto do prato',
      title: 'Texto Curto de Impacto para Foto Real',
      usageTip: 'Ideal para colar em cima da foto tirada na hora da marmita aberta ou na bancada.',
      keywords: ['status', 'story', 'foto', 'curto', 'impacto'],
      text: joinClean([
        `SAINDO AGORA NA ${storeName.toUpperCase()}`,
        `${dish.line}`,
        '',
        'Comida feita na hora, farta e sem enrolação.',
        couponPlain ? couponPlain : null,
        `Peça em segundos: ${url}`,
      ]),
    },
    {
      id: 'st-sequencia-3-telas',
      channel: 'status',
      moment: 'manha',
      momentLabel: 'Roteiro · 3 Telas',
      formatLabel: 'Sequência completa do dia',
      title: 'Sequência de 3 Status (Manhã → Pico → Reta Final)',
      usageTip: 'Poste uma tela por horário (10h, 11h45 e 14h) para manter presença o dia inteiro sem parecer repetitivo.',
      keywords: ['sequencia', '3 telas', 'roteiro', 'status', 'stories', 'manha', 'tarde'],
      text: joinClean([
        'TELA 1 (10h00 — Foto da cozinha ou mise en place):',
        `"Panela no fogo, tempero fresco. Hoje tem ${dish.name} saindo quentinho na ${storeName}. Quem vai garantir cedo?"`,
        '',
        'TELA 2 (11h45 — Foto de perto da marmita montada):',
        `"Olha o capricho de hoje: ${dish.line}. Monta arroz, guarnição e acompanhamentos em 30 segundos pelo link: ${url}"`,
        '',
        'TELA 3 (14h00 — Foto rápida ou fundo liso):',
        `"Últimas marmitas do turno! Ainda dá tempo de almoçar comida de verdade hoje: ${url}"`,
      ]),
    },
    {
      id: 'st-enquete-interativa',
      channel: 'status',
      moment: 'manha',
      momentLabel: 'Engajamento',
      formatLabel: 'Story com Enquete / Caixa',
      title: 'Enquete Rápida para Aumentar Visualizações',
      usageTip: 'Use a figurinha de Enquete do Instagram ou faça pergunta no Status para o algoritmo entregar mais.',
      keywords: ['enquete', 'interacao', 'algoritmo', 'stories', 'pergunta'],
      text: joinClean([
        'PERGUNTA NO STORY (use figurinha de Enquete):',
        `"No almoço de hoje (${dish.name}), você é do time:"`,
        '• Opção A: Arroz com feijão caprichado',
        '• Opção B: Acompanhamento extra + farofa',
        '',
        'LEGENDA NA TELA SEGUINTE:',
        `Aqui você não precisa escolher só um — monta do seu jeito em poucos toques: ${url}`,
      ]),
    },
    {
      id: 'st-bastidor-cozinha',
      channel: 'status',
      moment: 'manha',
      momentLabel: 'Bastidores',
      formatLabel: 'Vídeo curto de 5s a 8s',
      title: 'Bastidor Real — Fumaça e Organização',
      usageTip: 'Grave 6 segundos da comida saindo da panela ou da montagem limpa e coloque essa legenda curta.',
      keywords: ['bastidor', 'cozinha', 'video', 'fumaca', 'organizacao', 'higiene'],
      text: joinClean([
        'Sem segredo: ingrediente escolhido, cozinha organizada e comida feita na hora.',
        '',
        `Hoje o destaque é ${dish.line}.`,
        `Cardápio ao vivo no link: ${url}`,
      ]),
    },
    {
      id: 'st-sem-espera-app',
      channel: 'status',
      moment: 'almoco',
      momentLabel: 'Praticidade',
      formatLabel: 'Foco na agilidade do app',
      title: 'Destaque do App — Zero Espera no Chat',
      usageTip: 'Mostre um print da tela do cardápio com essa frase para ensinar novos clientes a pedirem sozinhos.',
      keywords: ['app', 'print', 'agilidade', 'sem espera', 'pratico'],
      text: joinClean([
        'Sem áudio longo. Sem esperar resposta no chat.',
        '',
        'No nosso app você vê o que tem disponível agora, monta sua marmita na ordem certa e já confirma na hora.',
        couponPlain ? `\n${couponPlain}` : null,
        `Acesse direto o cardápio: ${url}`,
      ]),
    },
    {
      id: 'st-sexta-feijoada',
      channel: 'status',
      moment: 'especial',
      momentLabel: 'Sexta-Feira',
      formatLabel: 'Clima de sexta',
      title: 'Sexta de Respeito — Feijoada & Almoço Especial',
      usageTip: 'Poste na quinta à tarde (esquenta) e na sexta às 10h para lotar a agenda antes do pico.',
      keywords: ['sexta', 'feijoada', 'especial', 'fim de semana'],
      text: joinClean([
        'SEXTA-FEIRA MERECE ALMOÇO DE RESPEITO.',
        '',
        'Tempero completo, porção generosa e entrega quentinha na sua porta.',
        'Garanta antes de esgotar — peça direto no cardápio ao vivo:',
        url,
      ]),
    },
    {
      id: 'st-combo-bebida',
      channel: 'status',
      moment: 'almoco',
      momentLabel: 'Combo & Ticket',
      formatLabel: 'Marmita + Bebida gelada',
      title: 'Dupla Perfeita — Marmita + Bebida Trincando',
      usageTip: 'Aumenta o valor médio dos pedidos lembrando das bebidas geladas e porções extras.',
      keywords: ['bebida', 'suco', 'refrigerante', 'gelada', 'combo', 'calor'],
      text: joinClean([
        `${dish.name} quentinha + bebida trincando = tarde resolvida.`,
        '',
        'No app você já adiciona suco, lata, 2L ou porção extra em 1 toque.',
        couponPlain ? couponPlain : null,
        `Peça agora: ${url}`,
      ]),
    },
    {
      id: 'st-sabado-descanso',
      channel: 'status',
      moment: 'especial',
      momentLabel: 'Sábado',
      formatLabel: 'Almoço sem fogão',
      title: 'Sábado Sem Fogão e Sem Louça',
      usageTip: 'Atinge famílias e casais no sábado entre 10h30 e 12h30.',
      keywords: ['sabado', 'familia', 'folga', 'descanso', 'sem fogao'],
      text: joinClean([
        'Sábado combina com descanso — deixa o fogão e a louça por nossa conta.',
        '',
        `A cozinha da ${storeName} já está rodando com ${dish.line} e opções para toda a família.`,
        `Peça pelo app: ${url}`,
      ]),
    },
    {
      id: 'st-transparencia-real',
      channel: 'status',
      moment: 'fidelizacao',
      momentLabel: 'Confiança',
      formatLabel: 'Foto real + preço claro',
      title: 'Sem Surpresa — Foto Real, Preço Claro e Entrega Justa',
      usageTip: 'Use com uma foto real sem filtro exagerado da marmita pronta na bancada para reforçar credibilidade.',
      keywords: ['transparencia', 'foto real', 'preco', 'confianca', 'status', 'credibilidade'],
      text: joinClean([
        'Aqui a foto é real e a entrega é transparente do começo ao fim.',
        '',
        `Hoje saindo: ${dish.line}.`,
        'Você escolhe cada acompanhamento, vê o total na hora e acompanha tudo direto no app:',
        url,
      ]),
    },

    // =========================================================================
    // 03 · INSTAGRAM (FEED, CARROSSEL, REELS, BIO & DIRECT)
    // =========================================================================
    {
      id: 'ig-feed-manifesto',
      channel: 'instagram',
      moment: 'especial',
      momentLabel: 'Feed · Marca',
      formatLabel: 'Foto editorial de destaque',
      title: 'Manifesto Farofa — Gastronomia Periférica de Respeito',
      usageTip: 'Excelente para fixar no topo do perfil ou publicar em dias de foto mais produzida.',
      keywords: ['instagram', 'feed', 'manifesto', 'marca', 'periferica', 'qualidade'],
      text: joinClean([
        'Gastronomia periférica merece respeito, qualidade e capricho em cada detalhe.',
        '',
        `Na ${storeName}, comida de verdade não é discurso — é tempero feito na hora, porção justa, organização na cozinha e entrega transparente até a sua porta.`,
        '',
        `Hoje o cardápio está ao vivo com ${dish.line} e acompanhamentos montados do seu jeito em poucos toques.`,
        couponPlain ? `\n${couponPlain}` : null,
        '',
        `Link direto para o cardápio na bio ou em: ${url}`,
        `${hours} · ${address}${hashtagsBlock}`,
      ]),
    },
    {
      id: 'ig-feed-prato-sensorial',
      channel: 'instagram',
      moment: 'almoco',
      momentLabel: 'Feed · Produto',
      formatLabel: 'Foto close-up do prato',
      title: 'Legenda Sensorial para Foto do Prato do Dia',
      usageTip: 'Foca no apetite, textura e clareza. Troque o prato no topo para atualizar nome e valor automaticamente.',
      keywords: ['instagram', 'prato', 'foto', 'sensorial', 'legenda', 'feed'],
      text: joinClean([
        `Olha o que acabou de sair da nossa cozinha: ${dish.line}.`,
        '',
        `${dish.description}.`,
        'Aqui você escolhe o arroz, define a guarnição, inclui seus acompanhamentos favoritos e já vê o total com entrega transparente antes de confirmar.',
        couponPlain ? `\n${couponPlain}` : null,
        '',
        `Garanta o seu almoço pelo link na bio (${url}) ou fale com a gente no WhatsApp ${whatsapp}.`,
        `${hours}${hashtagsBlock}`,
      ]),
    },
    {
      id: 'ig-carrossel-como-pedir',
      channel: 'instagram',
      moment: 'fidelizacao',
      momentLabel: 'Carrossel · 4 Slides',
      formatLabel: 'Educativo para novos clientes',
      title: 'Roteiro de Carrossel — Como Pedir em 30 Segundos',
      usageTip: 'Transforma seguidores curiosos em clientes reais mostrando como o app é fácil.',
      keywords: ['carrossel', 'slides', 'como pedir', 'tutorial', 'instagram'],
      text: joinClean([
        'TEXTO DOS SLIDES:',
        '• Slide 1 (Capa): Almoço de verdade em 30 segundos — sem esperar resposta no chat.',
        '• Slide 2: 1. Escolha o prato do dia ou sua opção favorita no cardápio ao vivo.',
        '• Slide 3: 2. Monte arroz, guarnição, acompanhamentos e bebida na ordem certa.',
        '• Slide 4: 3. Confira total, taxa e Pix/troco às claras e confirme em 1 toque.',
        '',
        'LEGENDA DO POST:',
        `Pedir na ${storeName} ficou simples do começo ao fim. Acesse pelo link na bio (${url}) e salve o app na tela inicial para repetir seu pedido favorito em segundos.${hashtagsBlock}`,
      ]),
    },
    {
      id: 'ig-reels-15s-montagem',
      channel: 'instagram',
      moment: 'almoco',
      momentLabel: 'Reels · 15s',
      formatLabel: 'Roteiro sem precisar aparecer',
      title: 'Roteiro de Reels (15s) — Montagem da Marmita',
      usageTip: 'Vídeos curtos de comida sendo servida têm o maior alcance orgânico local. Não precisa falar na câmera.',
      keywords: ['reels', 'video', 'roteiro', 'montagem', '15s', 'instagram'],
      text: joinClean([
        'ROTEIRO DE GRAVAÇÃO (15 segundos · celular na vertical):',
        '• 0s a 3s (Gancho): Colherada generosa entrando na marmita quentinha (texto na tela: "O almoço que salva a sua tarde").',
        '• 3s a 10s (Ritmo): Cortes rápidos de 1,5s — arroz soltinho, feijão, guarnição, proteína e farofa crocante.',
        '• 10s a 15s (Fechamento): Marmita fechada com carinho + bebida gelada ao lado (texto na tela: "Link na bio · entrega quentinha").',
        '',
        'LEGENDA PRONTA:',
        `Comida de verdade, feita na hora e servida sem miséria. Hoje saindo: ${dish.line}. Monte a sua agora pelo link na bio (${url}).${hashtagsBlock}`,
      ]),
    },
    {
      id: 'ig-reels-bastidor-som',
      channel: 'instagram',
      moment: 'manha',
      momentLabel: 'Reels · ASMR',
      formatLabel: 'Som real da cozinha',
      title: 'Reels Sensorial — Som Real da Cozinha (Sem Música Alta)',
      usageTip: 'Deixe o som original da frigideira/panela + legenda curta. Gera altíssima retenção e comentários.',
      keywords: ['asmr', 'som', 'reels', 'cozinha', 'panela', 'video'],
      text: joinClean([
        'DICA DE GRAVAÇÃO:',
        'Grave 10 segundos com o som ambiente real da cozinha (frigideira chiando, tempero dourando, farofa sendo finalizada) — sem música por cima ou com trilha bem baixinha.',
        '',
        'LEGENDA PRONTA:',
        `Tem som melhor que almoço fresco saindo na hora? Hoje na ${storeName}: ${dish.line}. Peça direto pelo link na bio: ${url}${hashtagsBlock}`,
      ]),
    },
    {
      id: 'ig-prova-local-bairro',
      channel: 'instagram',
      moment: 'fidelizacao',
      momentLabel: 'Feed · Comunidade',
      formatLabel: 'Conexão com a Zona Norte',
      title: 'Conexão com o Bairro & Vizinhança',
      usageTip: 'Fortalece o vínculo local e estimula clientes da região a marcarem amigos nos comentários.',
      keywords: ['bairro', 'vizinho', 'zona norte', 'del castilho', 'jacare', 'comunidade'],
      text: joinClean([
        `Da ${address} direto para a mesa de quem faz a Zona Norte acontecer todos os dias.`,
        '',
        `Marca aqui nos comentários quem divide o almoço com você hoje — e já confere o cardápio ao vivo com ${dish.line} no link da bio!`,
        '',
        `Cardápio: ${url}`,
        `${hours}${hashtagsBlock}`,
      ]),
    },
    {
      id: 'ig-opcoes-bio',
      channel: 'instagram',
      moment: 'fidelizacao',
      momentLabel: 'Perfil · Bio',
      formatLabel: '3 opções prontas',
      title: 'Opções de Bio Limpa para o Instagram',
      usageTip: 'Escolha a que melhor combina com o momento do perfil e cole o link direto do cardápio no campo de site.',
      keywords: ['bio', 'perfil', 'instagram', 'descricao'],
      text: joinClean([
        'OPÇÃO 1 (Minimalista e Forte):',
        'Gastronomia Periférica · Comida de verdade, feita na hora.',
        `${hours}`,
        `${address}`,
        'Peça em segundos pelo cardápio ao vivo abaixo',
        '',
        'OPÇÃO 2 (Foco em Agilidade):',
        'Marmitas fartas, prato do dia ao vivo e entrega quentinha.',
        'Monte seu pedido sem esperar no chat',
        `${hours} · WhatsApp ${whatsapp}`,
        '',
        'OPÇÃO 3 (Selo de Identidade):',
        'Comida de favela com respeito, tempero e pontualidade.',
        `Delivery e retirada · ${address}`,
        'Cardápio digital ao vivo no link abaixo',
      ]),
    },
    {
      id: 'ig-resposta-direct',
      channel: 'instagram',
      moment: 'almoco',
      momentLabel: 'Direct (DM)',
      formatLabel: 'Resposta rápida',
      title: 'Resposta Rápida para Direct do Instagram',
      usageTip: 'Salve nas respostas rápidas do Instagram para responder em 2 segundos quem pergunta valor ou cardápio.',
      keywords: ['direct', 'dm', 'resposta', 'instagram', 'preco'],
      text: joinClean([
        `Oi! Tudo bem? Obrigado por chamar a ${storeName}.`,
        `Nosso cardápio atualizado ao vivo (com prato do dia, acompanhamentos, bebidas e taxa de entrega) está aqui: ${url}`,
        `Hoje estamos atendendo (${hours}) — é só montar por lá que já cai direto na nossa cozinha!`,
      ]),
    },
    {
      id: 'ig-feed-farofa-identidade',
      channel: 'instagram',
      moment: 'especial',
      momentLabel: 'Feed · Identidade',
      formatLabel: 'Storytelling da casa',
      title: 'A Farofa que Dá Nome à Casa — Sabor e Assinatura',
      usageTip: 'Ideal para uma foto bem fechada da farofa crocante ou da marmita aberta cheia de cor e textura.',
      keywords: ['farofa', 'identidade', 'assinatura', 'crocante', 'historia', 'instagram'],
      text: joinClean([
        'Não é à toa que ela dá nome à nossa cozinha.',
        '',
        `Na ${storeName}, cada detalhe tem assinatura — do tempero soltinho no ponto à farofa crocante que abraça o prato inteiro.`,
        `Hoje o destaque ao vivo é ${dish.line}. Monte sua marmita do seu jeito em segundos pelo link na bio (${url}).`,
        couponPlain ? `\n${couponPlain}` : null,
        '',
        `${hours} · ${address}${hashtagsBlock}`,
      ]),
    },

    // =========================================================================
    // 04 · SUGESTÕES & OCASIÕES (ANTI-MONOTONIA)
    // =========================================================================
    {
      id: 'sug-dia-chuva',
      channel: 'sugestoes',
      moment: 'especial',
      momentLabel: 'Clima · Chuva',
      formatLabel: 'WhatsApp + Status',
      title: 'Dia de Chuva / Tempo Fechado',
      usageTip: 'Dias chuvosos são campeões de delivery — use um tom acolhedor sem parecer oportunista.',
      keywords: ['chuva', 'tempo', 'frio', 'conforto', 'delivery', 'clima'],
      text: joinClean([
        `Tempo fechado lá fora pede comida quentinha chegando na porta.`,
        '',
        `Não precisa sair na chuva: hoje na *${storeName}* tem *${dish.line}* saindo fumegando direto da cozinha.`,
        'Monte sua marmita no app em segundos e acompanhe tudo sem sair de casa:',
        url,
        couponWa ? `\n${couponWa}` : null,
      ]),
    },
    {
      id: 'sug-reativacao-sumido',
      channel: 'sugestoes',
      moment: 'fidelizacao',
      momentLabel: 'Reativação',
      formatLabel: 'WhatsApp 1 a 1',
      title: 'Cliente que Não Pede há Dias (Tom Leve)',
      usageTip: 'Mande apenas para clientes que já compraram antes e sumiram há 10+ dias. Zero pressão, alto retorno.',
      keywords: ['sumido', 'reativacao', 'saudade', 'voltar', 'cliente'],
      text: joinClean([
        `Oi! Tudo bem por aí? Faz um tempinho que não vemos seu pedido por aqui na *${storeName}*.`,
        '',
        `Hoje a cozinha está caprichada com *${dish.line}* e várias opções fresquinhas no cardápio ao vivo.`,
        couponWa ? `\nSeparamos um mimo para você voltar: ${couponWa}` : null,
        '',
        'Se bater vontade hoje, é só montar em poucos toques:',
        url,
      ]),
    },
    {
      id: 'sug-inicio-mes-pagamento',
      channel: 'sugestoes',
      moment: 'especial',
      momentLabel: 'Início de Mês',
      formatLabel: 'Ticket médio maior',
      title: 'Semana de Pagamento — Capricho Extra',
      usageTip: 'Do dia 1 ao dia 7 do mês, clientes aceitam melhor porções extras, sobremesas e bebidas.',
      keywords: ['pagamento', 'inicio do mes', 'salario', 'porcao', 'extra'],
      text: joinClean([
        `Começo de mês merece um almoço caprichado de verdade!`,
        '',
        `Hoje na *${storeName}* tem *${dish.line}*, além de porções extras e bebidas trincando para deixar sua marmita completa.`,
        'Veja o cardápio atualizado ao vivo e monte do seu jeito:',
        url,
        couponWa ? `\n${couponWa}` : null,
      ]),
    },
    {
      id: 'sug-calor-refresco',
      channel: 'sugestoes',
      moment: 'almoco',
      momentLabel: 'Clima · Calor RJ',
      formatLabel: 'WhatsApp + Stories',
      title: 'Dia de Calor Forte no Rio — Comida Leve + Gelada',
      usageTip: 'Use em dias acima de 32°C para destacar bebidas geladas e poupar o cliente de cozinhar no calor.',
      keywords: ['calor', 'sol', 'verao', 'gelada', 'suco', 'rio'],
      text: joinClean([
        `Calor demais para ficar na beira do fogão hoje, né?`,
        '',
        `Deixa o almoço com a *${storeName}*: *${dish.line}* feita na hora + suco ou refrigerante trincando chegando aí rapidinho.`,
        'Peça em poucos toques pelo app:',
        url,
      ]),
    },
    {
      id: 'sug-novidade-rachar-conta',
      channel: 'sugestoes',
      moment: 'fidelizacao',
      momentLabel: 'Recurso do App',
      formatLabel: 'WhatsApp + Instagram',
      title: 'Divulgar Novidade: Calculadora de Divisão no App',
      usageTip: 'Mostra o nível profissional do app e incentiva pedidos coletivos maiores.',
      keywords: ['calculadora', 'dividir', 'rachar', 'conta', 'novidade', 'recurso'],
      text: joinClean([
        `Novidade no app da *${storeName}*: agora você pode dividir a conta do pedido na hora!`,
        '',
        'Pediu junto com a família ou com o pessoal do trabalho? Dentro da aba *Ajuda*, o app calcula certinho quanto cada pessoa paga (divisão igual ou por item, já incluindo a entrega) e gera o resumo pronto para o grupo.',
        '',
        'Experimente no almoço de hoje:',
        url,
      ]),
    },
    {
      id: 'sug-aniversariante-mes',
      channel: 'sugestoes',
      moment: 'fidelizacao',
      momentLabel: 'Fidelidade',
      formatLabel: 'WhatsApp + Feed',
      title: 'Lembrete do Mimo de Aniversariante',
      usageTip: 'Estimula os clientes a cadastrarem o perfil completo no app (aumenta retenção e base própria).',
      keywords: ['aniversario', 'aniversariante', 'presente', 'mimo', 'cadastro'],
      text: joinClean([
        `Faz aniversário este mês? A *${storeName}* comemora junto com você!`,
        '',
        'Basta preencher sua data de nascimento no perfil do nosso app para liberar o benefício de aniversariante no seu pedido.',
        'Acesse agora e já aproveite o cardápio de hoje:',
        url,
      ]),
    },
    {
      id: 'sug-parceria-comercio-local',
      channel: 'sugestoes',
      moment: 'manha',
      momentLabel: 'Prospecção Local',
      formatLabel: 'Lojas, salões e oficinas',
      title: 'Abordagem Educada para Comércios Vizinhos',
      usageTip: 'Envie entre 9h30 e 10h30 para salões, barbearias, clínicas, oficinas e lojas próximas à Dom Hélder Câmara.',
      keywords: ['comercio', 'vizinho', 'parceria', 'loja', 'barbearia', 'oficina', 'salao'],
      text: joinClean([
        `Olá, vizinho(a)! Somos a *${storeName}*, aqui pertinho na ${address}.`,
        '',
        'Trabalhamos com marmitas bem servidas, feitas na hora e com pedido direto pelo nosso app — super prático para a equipe pedir sem perder tempo no intervalo.',
        `Hoje temos *${dish.line}* e opções diárias no cardápio ao vivo:`,
        url,
        couponWa ? `\n${couponWa}` : null,
        '',
        'Se quiser salvar nosso contato para o almoço da equipe, será um prazer atender vocês!',
      ]),
    },
    {
      id: 'sug-cupom-relampago',
      channel: 'sugestoes',
      moment: 'tarde',
      momentLabel: 'Ação de Vendas',
      formatLabel: 'Dia mais parado',
      title: 'Ação de Cupom para Movimentar Dia Tranquilo',
      usageTip: 'Ative o botão "Incluir Cupom" no topo para puxar automaticamente o código e o valor real do seu cupom ativo.',
      keywords: ['cupom', 'desconto', 'relampago', 'promocao', 'movimento', 'vendas'],
      text: joinClean([
        `Vantagem liberada para o almoço de hoje na *${storeName}*!`,
        '',
        couponWa
          ? couponWa
          : 'Confira nossas condições especiais direto no checkout do app.',
        `Hoje saindo: *${dish.line}* e cardápio completo ao vivo.`,
        '',
        'Aplique no fechamento do pedido em segundos:',
        url,
      ]),
    },
    {
      id: 'sug-vespera-feriado-folga',
      channel: 'sugestoes',
      moment: 'especial',
      momentLabel: 'Véspera & Folga',
      formatLabel: 'Clima leve de celebração',
      title: 'Véspera de Feriado ou Fim de Semana Chegando',
      usageTip: 'Perfeita para quintas antes de feriado ou sextas animadas, convidando para um almoço caprichado.',
      keywords: ['feriado', 'vespera', 'folga', 'sextou', 'celebrar', 'alegria'],
      text: joinClean([
        `Clima de descanso no ar — nada melhor que encerrar o expediente com um almoço caprichado de verdade.`,
        '',
        `Hoje na *${storeName}* tem *${dish.line}*, porções para dividir e bebidas trincando direto no cardápio ao vivo:`,
        url,
        couponWa ? `\n${couponWa}` : null,
        '',
        `${hours}`,
      ]),
    },
  ];
}

export const WEEKLY_RHYTHM_PLAN: WeeklyRhythmSlot[] = [
  {
    dayKey: 'seg',
    dayLabel: 'Segunda',
    theme: 'Começo de semana organizado',
    morningAction: 'Status 1 tela com foto da cozinha abrindo',
    lunchAction: 'WhatsApp leve de abertura às 10h30',
    recommendedChannel: 'whatsapp',
    recommendedMessageId: 'wa-abertura-manha',
  },
  {
    dayKey: 'ter',
    dayLabel: 'Terça',
    theme: 'Praticidade & equipes trabalhando',
    morningAction: 'Story de bastidor curto (6s na panela)',
    lunchAction: 'Convite para escritórios / comércio local',
    recommendedChannel: 'whatsapp',
    recommendedMessageId: 'wa-pedido-grupo-equipe',
  },
  {
    dayKey: 'qua',
    dayLabel: 'Quarta',
    theme: 'Engajamento & refresco',
    morningAction: 'Enquete interativa nos Stories/Status',
    lunchAction: 'Foco no prato destaque + bebida gelada',
    recommendedChannel: 'status',
    recommendedMessageId: 'st-enquete-interativa',
  },
  {
    dayKey: 'qui',
    dayLabel: 'Quinta',
    theme: 'Reativação & prova de qualidade',
    morningAction: 'Reels curto de 15s da montagem da marmita',
    lunchAction: 'Reativar clientes que não pedem há dias',
    recommendedChannel: 'instagram',
    recommendedMessageId: 'ig-reels-15s-montagem',
  },
  {
    dayKey: 'sex',
    dayLabel: 'Sexta',
    theme: 'Clima especial & Feijoada',
    morningAction: 'Sequência de 3 telas no Status',
    lunchAction: 'Chamada de Sexta de Respeito às 10h15',
    recommendedChannel: 'status',
    recommendedMessageId: 'st-sexta-feijoada',
  },
  {
    dayKey: 'sab',
    dayLabel: 'Sábado',
    theme: 'Descanso sem fogão em família',
    morningAction: 'Status Sábado Sem Fogão às 10h30',
    lunchAction: 'Feed manifesto ou foto real da marmita',
    recommendedChannel: 'status',
    recommendedMessageId: 'st-sabado-descanso',
  },
];

// ============================================================================
// ANTI-MONOTONY COMBINATORIAL GENERATOR (5 TONES × MULTI-HOOKS × ZERO COST)
// ============================================================================
const TONE_BANKS: Record<
  MarketingToneId,
  {
    label: string;
    shortDesc: string;
    openings: string[];
    bodies: string[];
    closings: string[];
  }
> = {
  acolhedor: {
    label: 'Acolhedor de Casa',
    shortDesc: 'Caloroso, humano e próximo',
    openings: [
      'Aquele cheirinho de comida feita na hora já tomou conta da nossa cozinha.',
      'Passando para lembrar que hoje tem comida de verdade esperando por você.',
      'Tem dias em que tudo o que a gente precisa é uma marmita farta e bem temperada.',
      'Cozinha organizada, tempero fresco e cuidado em cada embalagem.',
    ],
    bodies: [
      'Hoje o destaque está especial: *{DISH}*. Você monta do seu jeitinho, escolhendo arroz, guarnição e acompanhamentos sem pressa.',
      'Acabou de sair *{DISH}* — feito na hora, bem servido e com entrega transparente até a sua porta.',
      'Montamos o cardápio de hoje pensando em quem valoriza sabor de casa: *{DISH}* e opções fresquinhas ao vivo.',
    ],
    closings: [
      'Escolha seu prato com calma pelo app:',
      'Peça em poucos toques sem esperar no chat:',
      'Garanta seu almoço direto por aqui:',
    ],
  },
  direto: {
    label: 'Direto ao Ponto',
    shortDesc: 'Rápido, limpo e sem enrolação',
    openings: [
      'Almoço resolvido em 30 segundos.',
      'Cardápio ao vivo na *{STORE}*.',
      'Sem áudio longo e sem esperar resposta no chat.',
      'Fome de comida bem feita agora?',
    ],
    bodies: [
      'Destaque de hoje: *{DISH}*. Escolha os acompanhamentos, veja o total na hora e confirme em 1 toque.',
      '*{DISH}* saindo agora. Porção generosa, preço transparente e confirmação imediata.',
      'Hoje tem *{DISH}* + porções e bebidas geladas disponíveis em tempo real no app.',
    ],
    closings: [
      'Acesse direto o cardápio:',
      'Monte sua marmita agora:',
      'Link oficial do pedido:',
    ],
  },
  sensorial: {
    label: 'Apetitoso & Sensorial',
    shortDesc: 'Foca no tempero, textura e vontade',
    openings: [
      'Arroz soltinho, tempero fresco e aquela farofa crocante que faz diferença.',
      'Comida saindo fumegando da panela — dá água na boca só de imaginar.',
      'Capricho que você sente já na primeira garfada.',
      'Tempero caseiro de verdade, textura no ponto e fartura sem miséria.',
    ],
    bodies: [
      'O grande destaque de hoje é *{DISH}* ({DESC}). Combina demais com nossos acompanhamentos e uma bebida trincando.',
      'Hoje a bancada brilha com *{DISH}* — preparado na hora, montado em camadas e entregue quentinho.',
      'Dá para sentir o cuidado em cada detalhe de *{DISH}*. Monta do seu gosto e recebe pronto para aproveitar.',
    ],
    closings: [
      'Dá uma olhada no cardápio ao vivo:',
      'Monte sua combinação perfeita agora:',
      'Peça quentinho pelo app:',
    ],
  },
  suburbano: {
    label: 'Suburbano com Orgulho',
    shortDesc: 'Identidade forte, dignidade e raiz RJ',
    openings: [
      'Gastronomia periférica com respeito, padrão alto e sabor de raiz.',
      'Da Zona Norte para a sua mesa: comida de favela feita com excelência.',
      'Aqui tem fartura, pontualidade e orgulho de cada marmita que sai da cozinha.',
      'Qualidade de verdade não precisa de frescura — precisa de tempero e compromisso.',
    ],
    bodies: [
      'Hoje na *{STORE}* o recado é claro: *{DISH}* servido com respeito e transparência total no preço e na entrega.',
      'Saindo agora *{DISH}*, com cardápio atualizado em tempo real para você pedir do seu jeito em segundos.',
      '*{DISH}* feito na hora para segurar a tarde com dignidade — acompanhamentos, porções e bebidas direto no app.',
    ],
    closings: [
      'Fortaleça seu almoço pedindo direto no nosso app:',
      'Vem de cardápio ao vivo:',
      'Seu pedido cai direto na cozinha por aqui:',
    ],
  },
  urgencia_leve: {
    label: 'Urgência Leve',
    shortDesc: 'Lembra do horário sem parecer desespero',
    openings: [
      'O pico do almoço está chegando — quem pede antes recebe mais rápido.',
      'Nossa cozinha já está a todo vapor e as opções do dia costumam sair rápido.',
      'Ainda dá tempo de garantir um almoço de verdade hoje.',
      'Antes de bater aquela correria do meio-dia, já deixe sua marmita garantida.',
    ],
    bodies: [
      'Hoje estamos com *{DISH}* no cardápio ao vivo — estoque atualizado em tempo real para você não perder viagem.',
      '*{DISH}* está entre os mais pedidos do turno. Monte em poucos toques e já acompanhe o preparo.',
      'Se quiser evitar fila no horário de pico, já reserva *{DISH}* direto pelo app agora.',
    ],
    closings: [
      'Garanta a sua em 1 clique:',
      'Confira a disponibilidade ao vivo:',
      'Feche seu pedido antes do pico:',
    ],
  },
};

export const MARKETING_TONE_OPTIONS: Array<{
  id: MarketingToneId;
  label: string;
  shortDesc: string;
}> = (Object.keys(TONE_BANKS) as MarketingToneId[]).map((id) => ({
  id,
  label: TONE_BANKS[id].label,
  shortDesc: TONE_BANKS[id].shortDesc,
}));

export function generateFreshMarketingMessage(params: {
  ctx: MarketingMessageContext;
  tone: MarketingToneId;
  targetFormat: 'whatsapp' | 'status' | 'instagram';
  seed: number;
}): string {
  const { ctx, tone, targetFormat, seed } = params;
  const bank = TONE_BANKS[tone];
  const storeName = ctx.storeSettings.storeName?.trim() || 'Farofa Suburbana';
  const hours = ctx.storeSettings.hours?.trim() || 'Segunda a Sábado, 10:00 às 15:00';
  const address = ctx.storeSettings.address?.trim() || 'Av. Dom Hélder Câmara, 1501';
  const instagram = ctx.storeSettings.instagram?.trim() || '@farofasuburbana';
  const dish = getDishSummary(ctx);

  const pick = (arr: string[], offset: number): string =>
    arr[Math.abs(seed + offset) % arr.length];

  const replaceVars = (raw: string): string =>
    raw
      .replace(/\{STORE\}/g, storeName)
      .replace(/\{DISH\}/g, dish.line)
      .replace(/\{DESC\}/g, dish.description);

  const opening = replaceVars(pick(bank.openings, 0));
  const body = replaceVars(pick(bank.bodies, 3));
  const closing = replaceVars(pick(bank.closings, 7));

  if (targetFormat === 'status') {
    const cleanOpening = opening.replace(/\*/g, '');
    const cleanBody = body.replace(/\*/g, '');
    const couponLine = buildCouponPlainLine(ctx);
    return [
      `${storeName.toUpperCase()}`,
      cleanOpening,
      '',
      cleanBody,
      couponLine ? `\n${couponLine}` : '',
      '',
      `${closing} ${ctx.shareUrl}`,
    ]
      .filter(Boolean)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n');
  }

  if (targetFormat === 'instagram') {
    const cleanOpening = opening.replace(/\*/g, '');
    const cleanBody = body.replace(/\*/g, '');
    const couponLine = buildCouponPlainLine(ctx);
    return [
      cleanOpening,
      '',
      cleanBody,
      couponLine ? `\n${couponLine}` : '',
      '',
      `${closing} ${ctx.shareUrl} (link na bio)`,
      `${hours} · ${address}`,
      ctx.includeHashtags ? `\n${LOCAL_HASHTAGS}` : '',
    ]
      .filter(Boolean)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n');
  }

  // WhatsApp format (supports *bold*)
  const couponLine = buildCouponLine(ctx);
  return [
    opening,
    '',
    body,
    couponLine ? `\n${couponLine}` : '',
    '',
    closing,
    ctx.shareUrl,
    '',
    `${hours} · ${instagram}`,
  ]
    .filter(Boolean)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}
