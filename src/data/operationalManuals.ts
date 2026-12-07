export type OperationalManualAudience = 'clientes' | 'funcionarios' | 'administrador';

export interface ManualItem {
  label: string;
  description: string;
}

export interface ManualSection {
  id: string;
  number: string;
  title: string;
  summary: string;
  items: ManualItem[];
}

export interface OperationalManualGuide {
  id: OperationalManualAudience;
  tabLabel: string;
  title: string;
  subtitle: string;
  sections: ManualSection[];
}

export const OPERATIONAL_MANUALS: OperationalManualGuide[] = [
  {
    id: 'clientes',
    tabLabel: 'Clientes',
    title: 'Guia do Cliente',
    subtitle:
      'Como montar o almoço, pagar e acompanhar o pedido na Farofa Suburbana, explicado em passos curtos.',
    sections: [
      {
        id: 'cli-inicio',
        number: '01',
        title: 'Início, Letras Grandes e Voz',
        summary: 'Como abrir o cardápio e ajustar a leitura do seu jeito.',
        items: [
          {
            label: 'Começar ou repetir pedido',
            description:
              'Na tela inicial, toque no botão principal para ver o cardápio. Quem já pediu antes neste aparelho vê o atalho "Repetir Último Pedido" em um toque.',
          },
          {
            label: 'Letras maiores para ler melhor',
            description:
              'Toque no botão A+ na barra de apoio ou abra o ícone de engrenagem para ligar o Modo Letras Grandes.',
          },
          {
            label: 'Assistente com voz',
            description:
              'Se quiser ouvir cada etapa em voz alta, toque no ícone de som. Para navegar em silêncio, toque novamente.',
          },
        ],
      },
      {
        id: 'cli-montagem',
        number: '02',
        title: 'Montar o Almoço em 4 Passos',
        summary: 'Escolha prato, arroz, guarnição e acompanhamentos sem pressa.',
        items: [
          {
            label: 'Passo 1: Prato principal',
            description:
              'Escolha o Prato do Dia ou filtre entre Bovinos, Frango, Peixe e Extras. Toque na foto para ampliar e escolher direto.',
          },
          {
            label: 'Passo 2: Arroz',
            description:
              'Escolha o tipo de arroz ou marque "Não quero arroz". A foto pequena do seu prato fica no topo para conferência.',
          },
          {
            label: 'Passo 3: Guarnição',
            description:
              'Selecione a guarnição desejada ou marque "Não quero guarnição".',
          },
          {
            label: 'Passo 4: Acompanhamentos e recado à cozinha',
            description:
              'Marque os acompanhamentos e escreva qualquer pedido especial nas observações, como "sem feijão", "bem passado" ou "molho separado".',
          },
        ],
      },
      {
        id: 'cli-bebidas',
        number: '03',
        title: 'Porções e Bebidas',
        summary: 'Ajuste quantidades e diga como prefere sua bebida.',
        items: [
          {
            label: 'Escolher quantidades',
            description:
              'Use os botões grandes de mais e menos para adicionar porções e bebidas ao pedido.',
          },
          {
            label: 'Bebida gelada ou natural',
            description:
              'Em Bebidas, filtre por tipo e escolha em um toque se prefere bebida bem gelada ou natural.',
          },
        ],
      },
      {
        id: 'cli-finalizar',
        number: '04',
        title: 'Revisar, Pagar e Enviar no WhatsApp',
        summary: 'Conferência final antes de mandar para a cozinha.',
        items: [
          {
            label: 'Talheres obrigatórios',
            description:
              'O aplicativo sempre pergunta se precisa de talheres (Sim ou Não) para evitar esquecimento ou desperdício.',
          },
          {
            label: 'Retirada ou Entrega',
            description:
              'Retirada no balcão tem taxa zero. Para entrega, basta escolher o bairro e a rua cadastrada que a taxa aparece automaticamente.',
          },
          {
            label: 'Formas de pagamento',
            description:
              'Aceita PIX (Copia e Cola, QR Code e envio do comprovante), Dinheiro (calcula o troco na hora) ou Cartão.',
          },
          {
            label: 'Envio no WhatsApp da loja',
            description:
              'Ao confirmar, toque no botão verde para enviar o pedido prontinho direto no WhatsApp da Farofa Suburbana.',
          },
        ],
      },
      {
        id: 'cli-acompanhar',
        number: '05',
        title: 'Acompanhar Pedido, Domingo e Favoritos',
        summary: 'Veja em que etapa está sua marmita.',
        items: [
          {
            label: 'Linha do tempo ao vivo',
            description:
              'Em "Ver Pedido", acompanhe as quatro fases: Confirmado, No Preparo, Pronto ou Em Rota (com nome do entregador) e Entregue.',
          },
          {
            label: 'Agendamento aos domingos',
            description:
              'Quando estiver ligado aos domingos, você pode adiantar seu almoço de segunda-feira escolhendo o horário.',
          },
          {
            label: 'Favoritos e Aniversariante',
            description:
              'Entrando com conta Google em Favoritos, você salva pratos preferidos, restrições alimentares e libera o mimo de aniversário.',
          },
        ],
      },
    ],
  },
  {
    id: 'funcionarios',
    tabLabel: 'Funcionários',
    title: 'Guia da Equipe',
    subtitle:
      'Rotina direta para Caixa, Cozinha e Entregas funcionarem sem erro no horário de pico.',
    sections: [
      {
        id: 'eq-acesso',
        number: '01',
        title: 'Entrada no Painel e Treino Seguro',
        summary: 'Como entrar e testar o sistema sem bagunçar o caixa.',
        items: [
          {
            label: 'Entrar com seu e-mail Google',
            description:
              'Use o e-mail que o administrador cadastrou na aba Equipe. Cada pessoa vê apenas as abas liberadas para o seu trabalho.',
          },
          {
            label: 'Modo de teste para treinar novos funcionários',
            description:
              'Na aba Pedido, use o botão "Gerar Pedido Teste". Ele cria uma comanda simulada que passa pela cozinha, impressão e entrega sem descontar estoque real nem somar no financeiro.',
          },
        ],
      },
      {
        id: 'eq-caixa',
        number: '02',
        title: 'Atendimento e Caixa (Aba Pedido)',
        summary: 'Como receber pedidos, imprimir comandas e cancelar com segurança.',
        items: [
          {
            label: 'Pedidos da rua e do balcão no mesmo lugar',
            description:
              'Os pedidos da vitrine chegam automaticamente. Pedidos por telefone ou balcão podem ser lançados pelo botão "Novo Pedido WhatsApp / Balcão".',
          },
          {
            label: 'Conferir pagamento e troco',
            description:
              'Verifique sempre no cartão do pedido se o PIX já foi confirmado e se há aviso de troco em dinheiro.',
          },
          {
            label: 'Impressão térmica 80mm individual ou em lote',
            description:
              'Clique na impressora para imprimir uma comanda, ou marque vários pedidos do dia e use "Imprimir Lote".',
          },
          {
            label: 'Cancelamento com devolução de estoque',
            description:
              'Se cancelar um pedido já confirmado, o sistema devolve automaticamente as unidades ao estoque do turno.',
          },
        ],
      },
      {
        id: 'eq-cozinha',
        number: '03',
        title: 'Cozinha (Aba Cozinha)',
        summary: 'Organização em três colunas e alertas importantes.',
        items: [
          {
            label: 'Três colunas simples',
            description:
              'Os pedidos andam da esquerda para a direita: Na Fila, No Fogo e Montagem, e Prontos para Entrega.',
          },
          {
            label: 'Resumo de produção no topo',
            description:
              'Mostra automaticamente o total de cada carne, arroz e guarnição em aberto. Pedidos de teste nunca entram nessa soma.',
          },
          {
            label: 'Letras grandes e aviso sonoro',
            description:
              'Ligue o modo "Balcão +15%" para enxergar melhor em tablets ou monitores, e use "Som 20m" para receber um toque discreto se algum pedido atrasar.',
          },
          {
            label: 'Alertas de observação e estoque acabando',
            description:
              'Fique atento às faixas destacadas de observação e restrição. Quando um prato ficar com até 3 unidades, aparece o aviso no topo com botões rápidos "+5" ou "Pausar".',
          },
        ],
      },
      {
        id: 'eq-entregas',
        number: '04',
        title: 'Entregas e Motoboys (Aba Entregas)',
        summary: 'Despacho por bairro, mapa e acerto das corridas.',
        items: [
          {
            label: 'Agrupar por bairro',
            description:
              'Os pedidos prontos ficam separados por corredor de bairro para facilitar mandar várias entregas na mesma rota.',
          },
          {
            label: 'Saída individual ou em rota',
            description:
              'Toque no nome do entregador para despachar um pedido, ou selecione vários prontos e clique em "Agrupar e Despachar Rota".',
          },
          {
            label: 'Mapa e aviso ao cliente',
            description:
              'Use "Rota Maps" para abrir o endereço no mapa e "Avisar Cliente" para enviar a mensagem pronta no WhatsApp.',
          },
          {
            label: 'Finalizar entrega',
            description:
              'Ao marcar "Entregue", o motoboy fica disponível novamente e a taxa já entra no acerto do turno.',
          },
        ],
      },
    ],
  },
  {
    id: 'administrador',
    tabLabel: 'Guia do Dono',
    title: 'Guia do Dono e Administrador',
    subtitle:
      'Tudo o que você precisa para gerenciar cardápio, taxas, caixa, equipe e destravar o app sem linguagem técnica.',
    sections: [
      {
        id: 'adm-cardapio',
        number: '01',
        title: 'Cardápio, Estoque e Prato do Dia',
        summary: 'Controle o que está à venda na aba Cardápio.',
        items: [
          {
            label: 'Alterar preços, fotos e pausar itens',
            description:
              'Edite qualquer prato, porção ou bebida em segundos. Se algum item acabar na cozinha, pause na hora para sumir da vitrine.',
          },
          {
            label: 'Reposição rápida de estoque',
            description:
              'Use o filtro "Estoque Baixo" para ver itens com até 3 unidades. Nas bebidas, use os botões rápidos "+12" ou "+24" para repor um engradado inteiro.',
          },
          {
            label: 'Estoque separado por turno',
            description:
              'Defina a quantidade padrão do almoço e use "Resetar Estoque do Turno" antes de abrir a loja.',
          },
          {
            label: 'Agenda do Prato do Dia',
            description:
              'Deixe os pratos especiais da semana programados automaticamente, com confirmação em dois passos para evitar troca por engano.',
          },
        ],
      },
      {
        id: 'adm-taxas',
        number: '02',
        title: 'Bairros, Ruas e Taxas de Entrega',
        summary: 'Mantenha as taxas organizadas e auditadas na aba Taxas.',
        items: [
          {
            label: 'Taxa por bairro ou por rua',
            description:
              'Cada bairro tem sua taxa padrão e você pode ajustar ruas, travessas ou comunidades específicas com valor próprio.',
          },
          {
            label: 'Importar ou exportar planilha',
            description:
              'Suba ou baixe a tabela completa em Excel ou CSV sempre que quiser revisar muitas ruas de uma vez.',
          },
          {
            label: 'Histórico de alterações',
            description:
              'Toda troca de taxa fica registrada automaticamente com data, hora, valor antigo, valor novo e quem alterou.',
          },
        ],
      },
      {
        id: 'adm-financeiro',
        number: '03',
        title: 'Financeiro, Caixa e Proteção por Senha',
        summary: 'Acompanhe o faturamento do dia e feche o caixa em um toque.',
        items: [
          {
            label: 'Resumo do dia em tempo real',
            description:
              'Veja quanto entrou em PIX, Dinheiro e Cartão, acompanhe a meta diária e lance compras de mercado, gás ou diárias.',
          },
          {
            label: 'Acerto dos motoboys',
            description:
              'O sistema soma sozinho as entregas concluídas de cada motociclista, ignorando pedidos cancelados e pedidos de teste.',
          },
          {
            label: 'Fechar Caixa do Dia em um clique',
            description:
              'O botão dourado "Fechar Caixa do Dia" monta o resumo pronto e envia direto para o WhatsApp do proprietário.',
          },
          {
            label: 'Exportação protegida por senha',
            description:
              'Para baixar a planilha CSV ou imprimir o fechamento 80mm, o sistema pede a senha do administrador.',
          },
        ],
      },
      {
        id: 'adm-checkup',
        number: '04',
        title: 'Check-up, Modo Rápido (270+ Refeições) e Destravar',
        summary: 'Como conferir a saúde do app e resolver travas sozinho.',
        items: [
          {
            label: 'Botão Check-up no topo do painel',
            description:
              'Toque em "Check-up" (ao lado de Manuais) para testar em segundos internet, banco de pedidos, WhatsApp da loja, PIX e fila offline. O resultado aparece como um semáforo em português claro.',
          },
          {
            label: 'Destravar fila sem perder vendas',
            description:
              'Se a internet oscilou e algum aparelho ficou travado tentando enviar algo antigo, use "Destravar Fila e Cache Local" dentro do Check-up. Nenhuma venda salva na nuvem é apagada.',
          },
          {
            label: 'Zerar apenas pedidos de teste',
            description:
              'No mesmo Check-up, existe o botão para limpar somente os pedidos criados no modo de teste, mantendo todas as vendas reais intocadas.',
          },
          {
            label: 'Modo rápido para dias cheios',
            description:
              'Nas abas Pedido e Financeiro, o painel abre mostrando os 250 pedidos mais recentes (Dia a dia) para ficar super rápido no almoço. Para ver dias antigos, clique em "Semana (750)" ou "Mês (2000)".',
          },
        ],
      },
      {
        id: 'adm-equipe',
        number: '05',
        title: 'Personalizar, Insumos, Equipe e Segurança',
        summary: 'Ajustes da vitrine, cozinha e proteção contra cópia.',
        items: [
          {
            label: 'Personalizar vitrine',
            description:
              'Troque avisos promocionais, slogans e opções de arroz, guarnição e acompanhamentos sem precisar mexer em código.',
          },
          {
            label: 'Controle de insumos',
            description:
              'Acompanhe descartáveis, carnes, armazém, horta e limpeza com alerta de reposição e lista pronta para compra.',
          },
          {
            label: 'Equipe, PIX e proteção anti-print',
            description:
              'Na aba Equipe, atualize chave PIX, telefone da loja, telefone do dono, funcionários autorizados e ligue ou desligue a Proteção Anti-Captura de Tela.',
          },
        ],
      },
      {
        id: 'adm-rotina',
        number: '06',
        title: 'Rotina Diária Recomendada',
        summary: 'Três checagens curtas para um dia tranquilo.',
        items: [
          {
            label: 'Abertura (09h30)',
            description:
              'Conferir o Prato do Dia, resetar o estoque do turno, checar bebidas geladas e marcar os motoboys do dia como disponíveis.',
          },
          {
            label: 'Horário de pico (11h00 às 14h30)',
            description:
              'Acompanhar os avisos de estoque baixo na Cozinha e confirmar pagamentos PIX e trocos.',
          },
          {
            label: 'Fechamento (15h30)',
            description:
              'Lançar despesas do dia, conferir o repasse dos motoboys e clicar em "Fechar Caixa do Dia" para guardar o resumo no WhatsApp.',
          },
        ],
      },
    ],
  },
];

export function formatOperationalManualMarkdown(
  audience?: OperationalManualAudience
): string {
  const list = audience
    ? OPERATIONAL_MANUALS.filter((m) => m.id === audience)
    : OPERATIONAL_MANUALS;

  const lines: string[] = [
    '# Manual Operacional — Farofa Suburbana',
    '',
    `Atualizado em: ${new Date().toLocaleDateString('pt-BR')}`,
    '',
  ];

  list.forEach((guide) => {
    lines.push(`## ${guide.title}`);
    lines.push(guide.subtitle);
    lines.push('');
    guide.sections.forEach((sec) => {
      lines.push(`### ${sec.number}. ${sec.title}`);
      lines.push(sec.summary);
      lines.push('');
      sec.items.forEach((item) => {
        lines.push(`- **${item.label}:** ${item.description}`);
      });
      lines.push('');
    });
  });

  return lines.join('\n');
}
