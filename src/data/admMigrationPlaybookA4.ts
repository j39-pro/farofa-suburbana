import { StoreSettings } from '../types/order';
import { buildShareableStoreUrl } from '../utils/appRoutes';

export type AdmMigrationPrintScope = 'all' | 'business' | 'marketing';

export interface AdmAdvantageCard {
  code: string;
  title: string;
  metric: string;
  description: string;
}

export interface AdmComparisonRow {
  topic: string;
  manual: string;
  withApp: string;
  businessGain: string;
}

export interface AdmMigrationWeek {
  week: string;
  focus: string;
  goal: string;
  actions: string[];
}

export interface AdmConversionScript {
  id: string;
  channel: string;
  whenToUse: string;
  title: string;
  text: string;
}

export interface AdmProfitProjectionRow {
  migratedPerDay: string;
  monthlyOrders: string;
  avgTicket: string;
  savedVsMarketplace: string;
  annualRetained: string;
}

export interface AdmDailyHabit {
  time: string;
  action: string;
  whyItConverts: string;
}

export const ADM_PLAYBOOK_META = {
  documentCode: 'GUIA-ADM-A4 · Manual do Negócio & Migração',
  eyebrow: 'Documento Exclusivo da Gestão · Uso Interno do Negócio',
  title: 'Guia de Vendas, Vantagens & Migração de Clientes para o App Próprio',
  subtitle:
    'Manual prático para o dono da loja transformar seguidores, clientes de WhatsApp e pedidos de aplicativos terceiros em vendas recorrentes, lucrativas e organizadas no canal próprio.',
  epigraph:
    'Cada cliente que aprende a pedir no seu aplicativo próprio vira patrimônio da loja — com margem preservada, zero fila no chat e recompra em segundos.',
} as const;

export const ADM_BUSINESS_ADVANTAGES: AdmAdvantageCard[] = [
  {
    code: '01',
    title: 'Lucro Protegido (0% de Comissão)',
    metric: '+12% a +27% no caixa',
    description:
      'Em apps terceiros, uma fatia pesada de cada venda vai embora em comissão e taxa de pagamento. No aplicativo próprio, o dinheiro do seu trabalho fica inteiro na sua operação.',
  },
  {
    code: '02',
    title: 'Menos Tempo no WhatsApp no Pico',
    metric: '2 a 3 h / dia economizadas',
    description:
      'Entre 11h e 14h, responder "qual o cardápio de hoje?" trava o balcão. Com o app, o cliente monta a marmita sozinho e o pedido cai pronto e conferido na tela.',
  },
  {
    code: '03',
    title: 'Fim dos Erros e do Esquecimento',
    metric: 'Comanda clara e padronizada',
    description:
      'Arroz, guarnição, acompanhamentos, observações ("sem cebola", "farofa à parte"), endereço e troco já vêm estruturados — eliminando confusões de áudio ou anotações perdidas.',
  },
  {
    code: '04',
    title: 'Base de Clientes 100% Sua',
    metric: 'Recompra e fidelização direta',
    description:
      'Favoritos salvos, histórico para repetir o último pedido em 1 toque, cadastro de aniversário e sugestão de prato criam vínculo real com quem compra todo mês.',
  },
  {
    code: '05',
    title: 'Ticket Médio Naturalmente Maior',
    metric: '+14% a +22% por pedido',
    description:
      'Fotos reais, porções extras, bebidas geladas e combos visíveis no momento exato da escolha aumentam o valor médio do carrinho sem precisar insistir na conversa.',
  },
  {
    code: '06',
    title: 'Marca Forte e Percepção Profissional',
    metric: 'Confiança desde o primeiro clique',
    description:
      'Ter aplicativo próprio na tela inicial do celular coloca a loja em outro patamar de organização e respeito no bairro, facilitando indicações espontâneas.',
  },
];

export const ADM_MANUAL_VS_APP: AdmComparisonRow[] = [
  {
    topic: 'Tempo para fechar 1 pedido',
    manual: '4 a 8 minutos trocando fotos, preços, dúvidas e endereço no WhatsApp.',
    withApp: 'Menos de 1 minuto — cliente escolhe tudo com autonomia.',
    businessGain: 'Atende o dobro de pedidos no almoço sem contratar mais gente.',
  },
  {
    topic: 'Observações e troco',
    manual: 'Escondidos no meio do chat; alto risco de esquecer na correria.',
    withApp: 'Destacados na comanda 80mm e com alerta de troco separado na sacola.',
    businessGain: 'Quase zero retrabalho, reenvio de moto ou desgaste com cliente.',
  },
  {
    topic: 'Disponibilidade do cardápio',
    manual: 'Cliente pede prato que já acabou e precisa renegociar tudo.',
    withApp: 'Estoque por turno atualiza na hora e pausa item esgotado.',
    businessGain: 'Experiência fluida e zero frustração na hora da fome.',
  },
  {
    topic: 'Custo por venda',
    manual: 'Alto custo de tempo no WhatsApp ou 12% a 27% de taxa em apps terceiros.',
    withApp: '0% de comissão sobre vendas no canal próprio.',
    businessGain: 'Sobra caixa para melhorar insumos, embalagens e lucro líquido.',
  },
  {
    topic: 'Recompra do cliente',
    manual: 'Cliente precisa digitar tudo de novo ou se distrai com concorrentes no app terceiro.',
    withApp: 'Botão "Repetir Último Pedido" + favoritos + endereço salvo.',
    businessGain: 'Aumenta a frequência semanal de quem já confia na comida.',
  },
];

export const ADM_PROFIT_PROJECTIONS: AdmProfitProjectionRow[] = [
  {
    migratedPerDay: '15 pedidos / dia',
    monthlyOrders: '390 pedidos / mês',
    avgTicket: 'R$ 32,00',
    savedVsMarketplace: 'R$ 1.870 a R$ 2.860 / mês',
    annualRetained: 'R$ 22.400 a R$ 34.300 / ano',
  },
  {
    migratedPerDay: '30 pedidos / dia',
    monthlyOrders: '780 pedidos / mês',
    avgTicket: 'R$ 32,00',
    savedVsMarketplace: 'R$ 3.740 a R$ 5.740 / mês',
    annualRetained: 'R$ 44.900 a R$ 68.800 / ano',
  },
  {
    migratedPerDay: '60 pedidos / dia',
    monthlyOrders: '1.560 pedidos / mês',
    avgTicket: 'R$ 32,00',
    savedVsMarketplace: 'R$ 7.480 a R$ 11.480 / mês',
    annualRetained: 'R$ 89.800 a R$ 137.700 / ano',
  },
];

export const ADM_MIGRATION_ROADMAP: AdmMigrationWeek[] = [
  {
    week: 'Semana 1',
    focus: 'Vitrine Conectada & Semente Física na Sacola',
    goal: 'Todo cliente que já compra descobre que agora existe o App Oficial.',
    actions: [
      'Colocar o link oficial do App na bio do Instagram, no perfil do WhatsApp Business e na mensagem automática de saudação.',
      'Imprimir o QR Code de sacola/balcão (disponível em Divulgação → QR Code & Gráfica) e grampear ou colar em 100% das entregas.',
      'Treinar quem atende o balcão/WhatsApp para responder com gentileza: "Para agilizar seu almoço sem fila, você pode montar direto no nosso App por este link".',
    ],
  },
  {
    week: 'Semana 2',
    focus: 'Incentivo de Primeira Compra & Economia Real',
    goal: 'Quebrar a inércia do hábito antigo e gerar o primeiro pedido pelo App.',
    actions: [
      'Ativar 1 cupom exclusivo para pedidos no App (ex.: BEMVINDO ou desconto simbólico de R$ 3 a R$ 5 acima de R$ 25) válido somente no canal próprio.',
      'Nos pedidos entregues, usar o botão "Pós-Entrega · Convidar a Salvar App" dentro da aba Pedidos para enviar o passo a passo de salvar na tela inicial.',
      'Garantir que o preço no App seja sempre igual ou mais vantajoso que em plataformas terceiras (nunca mais caro no seu próprio canal).',
    ],
  },
  {
    week: 'Semana 3',
    focus: 'Ritmo Diário de Status, Stories & Recompra',
    goal: 'Transformar clientes ocasionais em compradores recorrentes 2x a 4x por semana.',
    actions: [
      'Publicar arte do Prato do Dia às 10h45–11h15 no Status do WhatsApp e Stories do Instagram usando o Criador de Oferta com link clicável direto.',
      'Divulgar os dois diferenciais que só existem no App: "Repetir Último Pedido em 1 toque" e "Sugestão do Mês / Presente de Aniversário".',
      'Criar um dia temático de menor movimento (ex.: segunda ou quarta) com combo exclusivo disponível apenas pelo App.',
    ],
  },
  {
    week: 'Semana 4',
    focus: 'Consolidação & Meta de Migração Contínua',
    goal: 'Atingir 40% a 70% dos pedidos recorrentes diretamente no App Próprio.',
    actions: [
      'Reativar clientes que não pedem há mais de 15 dias com uma mensagem curta, educada e o link direto do cardápio atualizado.',
      'Medir no painel Financeiro quantos pedidos vieram do App vs. WhatsApp manual e celebrar a meta com a equipe.',
      'Manter a disciplina de ouro: todo cliente vindo de marketplace recebe o cartão/adesivo do App na sacola para o próximo pedido sair direto.',
    ],
  },
];

export function buildAdmConversionScripts(
  storeSettings?: StoreSettings
): AdmConversionScript[] {
  const storeName = storeSettings?.storeName || 'Farofa Suburbana';
  const appLink = buildShareableStoreUrl('presentation', storeSettings?.publicAppUrl);

  return [
    {
      id: 'bio-social',
      channel: 'Bio · Instagram / TikTok / WhatsApp Business',
      whenToUse: 'Fixo no perfil para gerar cliques diários sem depender de atendimento humano.',
      title: 'Biografia Pronta de Alta Conversão',
      text: `${storeName} | Gastronomia Periférica\nTempero autoral, porção farta e entrega organizada no ritmo do seu dia.\nEscolha o prato, personalize os acompanhamentos e acompanhe tudo em segundos — sem fila no chat e sem erro.\nPeça direto no nosso App:\n${appLink}`,
    },
    {
      id: 'wa-auto-reply',
      channel: 'WhatsApp Business · Mensagem Automática',
      whenToUse: 'Quando o cliente chama perguntando o cardápio ou querendo fazer pedido no pico.',
      title: 'Resposta Rápida que Migra sem Atrito',
      text: `Olá! Seja muito bem-vindo(a) à ${storeName}.\n\nPara agilizar seu pedido sem fila e ver o cardápio atualizado com fotos e preços na hora, peça direto pelo nosso App oficial:\n${appLink}\n\nVocê monta sua marmita em menos de 1 minuto, escolhe acompanhamentos, coloca observações e acompanha tudo certinho. Se precisar de qualquer ajuda, estamos por aqui!`,
    },
    {
      id: 'pos-entrega',
      channel: 'WhatsApp · Pós-Entrega (Clientes que já pediram)',
      whenToUse: '15 a 30 minutos após a entrega, enquanto a experiência boa ainda está fresca.',
      title: 'Convite para Salvar o App na Tela Inicial',
      text: `Oi! Esperamos que sua refeição da ${storeName} tenha chegado quentinha e deliciosa.\n\nDica rápida para o próximo almoço: salvando nosso App na tela inicial do seu celular, você repete seu pedido favorito em 1 toque e ainda garante vantagens exclusivas de quem pede direto com a gente:\n${appLink}\n\nObrigado pela preferência de sempre!`,
    },
    {
      id: 'marketplace-sacola',
      channel: 'Cartão / Adesivo na Sacola (Clientes de Apps Terceiros)',
      whenToUse: 'Impresso na filipeta ou adesivo colado em todos os pedidos que saem de plataformas externas.',
      title: 'Texto Curto para Migrar Clientes de Marketplace',
      text: `CURTIU O PRATO? NO PRÓXIMO ALMOÇO, PEÇA DIRETO COM A GENTE!\n\nEscaneie o QR Code ou acesse ${appLink}\n✔ Cardápio completo e atualizado\n✔ Vantagens e cupons exclusivos do App\n✔ Mais rapidez e contato direto com a nossa cozinha\n\n${storeName} — Do nosso fogão para a sua mesa, sem intermediários.`,
    },
    {
      id: 'status-11h',
      channel: 'Status do WhatsApp & Stories (10h45 às 11h15)',
      whenToUse: 'Todos os dias antes do pico do almoço para despertar fome e clique imediato.',
      title: 'Legenda Diária de Conversão na Hora da Fome',
      text: `O almoço de hoje na ${storeName} já está saindo quentinho!\n\nSem fila no chat e sem espera: monte sua marmita do seu jeito em menos de 1 minuto pelo nosso App oficial:\n${appLink}\n\n✔ Arroz, guarnição e acompanhamentos à sua escolha\n✔ Observações direto na comanda da cozinha\n✔ Entrega rápida ou retirada no balcão`,
    },
    {
      id: 'reativacao-15d',
      channel: 'WhatsApp · Reativação de Clientes Sumidos',
      whenToUse: 'Quarta ou sexta às 10h30 para clientes antigos que não pedem há mais de 15 dias.',
      title: 'Mensagem Gentil de Reativação',
      text: `Oi, tudo bem? Faz uns dias que você não almoça com a gente aqui na ${storeName}!\n\nHoje o cardápio está caprichado e você consegue ver tudo e fazer seu pedido em segundos pelo nosso App (inclusive repetindo seu prato favorito com 1 toque):\n${appLink}\n\nVai ser um prazer te atender hoje!`,
    },
  ];
}

export const ADM_DAILY_CONVERSION_HABITS: AdmDailyHabit[] = [
  {
    time: '10:00',
    action: 'Conferir Prato do Dia e disponibilidade de estoque no painel.',
    whyItConverts: 'Evita que o cliente escolha algo esgotado e passe a confiar 100% no App.',
  },
  {
    time: '10:45',
    action: 'Postar 1 arte limpa no Status do WhatsApp e Stories com link direto.',
    whyItConverts: 'Pega o cliente exatamente quando começa a decidir o almoço.',
  },
  {
    time: '11:00–14:30',
    action: 'Enviar o link do App para novos contatos que perguntarem o cardápio no WhatsApp.',
    whyItConverts: 'Educa o cliente no momento certo: 1 pedido bem atendido gera 10 pedidos automáticos depois.',
  },
  {
    time: '11:00–14:30',
    action: 'Garantir QR Code / cartão do App em 100% das sacolas de entrega.',
    whyItConverts: 'Transforma cada entrega física em mídia gratuita dentro da casa ou trabalho do cliente.',
  },
  {
    time: '15:15',
    action: 'Enviar convite pós-entrega para 5 a 10 clientes novos do dia.',
    whyItConverts: 'Fixa o ícone do App na tela inicial e multiplica a recompra na semana seguinte.',
  },
];

export const ADM_EXECUTION_CHECKLIST: string[] = [
  'Link oficial do App configurado na bio do Instagram e no perfil do WhatsApp Business.',
  'Mensagem automática do WhatsApp convidando a montar o pedido direto no App.',
  'QR Code impresso no balcão e nas sacolas/filipetas de entrega.',
  'Cupom exclusivo de primeiro pedido ativo somente no App Próprio.',
  'Preços e combos do App sempre competitivos (vantagem clara sobre apps terceiros).',
  'Postagem diária no Status/Stories entre 10h45 e 11h15 com link clicável.',
  'Acompanhamento semanal no painel: % de pedidos no App vs. pedidos manuais.',
];

export function buildAdmMigrationPlaybookMarkdown(
  scope: AdmMigrationPrintScope = 'all',
  storeSettings?: StoreSettings
): string {
  const storeName = storeSettings?.storeName || 'Farofa Suburbana';
  const scripts = buildAdmConversionScripts(storeSettings);
  const parts: string[] = [
    `# ${ADM_PLAYBOOK_META.title}`,
    `**${storeName}** · ${ADM_PLAYBOOK_META.documentCode}`,
    `> ${ADM_PLAYBOOK_META.epigraph}`,
    '',
  ];

  if (scope === 'all' || scope === 'business') {
    parts.push('## Parte I — Vantagens do App Próprio para o Negócio', '');
    ADM_BUSINESS_ADVANTAGES.forEach((item) => {
      parts.push(`### ${item.code}. ${item.title} (${item.metric})`, item.description, '');
    });

    parts.push('## Comparativo Direto: Pedido Manual × App Próprio', '');
    ADM_MANUAL_VS_APP.forEach((row) => {
      parts.push(
        `- **${row.topic}**: Manual (${row.manual}) → App (${row.withApp}) | Ganho: ${row.businessGain}`
      );
    });

    parts.push('', '## Impacto Financeiro Estimado da Migração (vs. Marketplaces)', '');
    ADM_PROFIT_PROJECTIONS.forEach((p) => {
      parts.push(
        `- **${p.migratedPerDay}** (${p.monthlyOrders}, ticket médio ${p.avgTicket}): economia estimada de **${p.savedVsMarketplace}** (${p.annualRetained}).`
      );
    });
    parts.push('');
  }

  if (scope === 'all' || scope === 'marketing') {
    parts.push('## Parte II — Plano de Migração de Clientes em 30 Dias', '');
    ADM_MIGRATION_ROADMAP.forEach((w) => {
      parts.push(`### ${w.week} — ${w.focus}`, `Meta: ${w.goal}`);
      w.actions.forEach((a) => parts.push(`- ${a}`));
      parts.push('');
    });

    parts.push('## Roteiros Prontos de Marketing e Conversão', '');
    scripts.forEach((s) => {
      parts.push(`### ${s.title} (${s.channel})`, `*Quando usar:* ${s.whenToUse}`, '', s.text, '');
    });

    parts.push('## Rotina Diária de 5 Minutos para Converter Mais Pedidos', '');
    ADM_DAILY_CONVERSION_HABITS.forEach((h) => {
      parts.push(`- **${h.time}** — ${h.action} (${h.whyItConverts})`);
    });

    parts.push('', '## Checklist de Execução da Gestão', '');
    ADM_EXECUTION_CHECKLIST.forEach((item) => parts.push(`- [ ] ${item}`));
  }

  return parts.join('\n');
}
