import React, { useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';

interface GuideCallout {
  num: string;
  title: string;
  detail: string;
}

interface IllustratedChapter {
  number: string;
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  figureCaption: string;
  imageSrc?: string;
  imageAlt: string;
  diagramType?: 'cardapio' | 'insumos';
  callouts: [GuideCallout, GuideCallout, GuideCallout];
}

const ILLUSTRATED_CHAPTERS: IllustratedChapter[] = [
  {
    number: '01',
    id: 'visao-geral',
    shortLabel: 'Painel ADM',
    title: 'Visão Geral do Painel ADM',
    subtitle: 'Os comandos essenciais de abertura, busca e navegação no topo da operação.',
    figureCaption: '',
    imageAlt: '',
    callouts: [
      {
        num: '1',
        title: 'Barra do topo (Controle imediato)',
        detail: 'Use o interruptor para abrir ou fechar a loja na hora, ative o som de alerta de novos pedidos e saia com segurança pelo ícone à direita.',
      },
      {
        num: '2',
        title: 'Busca rápida universal',
        detail: 'Digite um número de pedido, prato, insumo ou dúvida para localizar qualquer tela sem precisar navegar aba por aba.',
      },
      {
        num: '3',
        title: 'Grade numerada (01 a 12) + Gastronomia',
        detail: 'Cada botão segue a ordem natural do expediente: 01 Pedidos e 02 Cozinha no pico; 04 Pausa Rápida, 05 Caixa, 06 Cardápio e 08 Insumos no controle diário.',
      },
    ],
  },
  {
    number: '02',
    id: 'pedidos-comanda',
    shortLabel: 'Pedidos & 80mm',
    title: 'Receber Pedidos & Imprimir Comanda 80mm',
    subtitle: 'Fluxo de entrada do pedido até a impressão térmica clara para a cozinha.',
    figureCaption: '',
    imageAlt: '',
    callouts: [
      {
        num: '1',
        title: 'Conferência rápida em 01 Pedidos',
        detail: 'Confira cliente, endereço, itens, observações de prato ou bebida e a forma de pagamento (PIX, Cartão ou Dinheiro com troco).',
      },
      {
        num: '2',
        title: 'Confirmar & 80mm · WhatsApp',
        detail: 'Toque em Confirmar & 80mm para aceitar e imprimir direto na térmica. Use WhatsApp para enviar atualização pronta ao cliente em 1 toque.',
      },
      {
        num: '3',
        title: 'Comanda térmica 80mm legível',
        detail: 'A impressão destaca número do pedido, quantidades e o bloco de observações/restrições para zerar erros na montagem.',
      },
    ],
  },
  {
    number: '03',
    id: 'cozinha-pausa',
    shortLabel: 'Cozinha & Pausa',
    title: 'Cozinha (KDS) & Pausa Rápida de Itens',
    subtitle: 'Ritmo calmo na bancada e bloqueio imediato quando um prato ou bebida acaba.',
    figureCaption: '',
    imageAlt: '',
    callouts: [
      {
        num: '1',
        title: 'Fluxo em 3 colunas (02 Cozinha)',
        detail: 'Avance cada ficha de Recebidos → Em Preparo → Pronto. A equipe enxerga a fila exata sem precisar gritar ou consultar papel solto.',
      },
      {
        num: '2',
        title: 'Leitura de observações e restrições',
        detail: 'Alergias, retirada de acompanhamento ou observação de bebida aparecem destacadas no cartão antes de fechar a marmita.',
      },
      {
        num: '3',
        title: 'Pausa Rápida (04 Pausa Rápida)',
        detail: 'Acabou uma proteína ou bebida no meio do pico? Desligue o interruptor em 1 toque e o item pausa no cardápio público na hora.',
      },
    ],
  },
  {
    number: '04',
    id: 'cardapio-estoque',
    shortLabel: 'Cardápio & Turno',
    title: 'Cardápio, Preços & Estoque por Turno',
    subtitle: 'Separação limpa entre Pratos, Porções e Bebidas com reinício diário seguro.',
    figureCaption: 'Fig. 04 — Gestão do cardápio (06 Cardápio) com filtro de turno Almoço/Domingo e reinício de cotas.',
    imageAlt: 'Tela ilustrativa da aba 06 Cardápio com filtros Pratos, Porções, Bebidas, turno Almoço e botão Reiniciar Almoço',
    diagramType: 'cardapio',
    callouts: [
      {
        num: '1',
        title: 'Filtros claros e troca de turno',
        detail: 'Alterne entre Pratos, Porções, Bebidas e Em Falta. Selecione Almoço (Seg–Sáb) ou Domingo conforme o expediente do dia.',
      },
      {
        num: '2',
        title: 'Ajuste direto de preço, foto e cota',
        detail: 'Atualize o valor em R$, a quantidade disponível do turno ou a foto sem sair da lista principal de itens.',
      },
      {
        num: '3',
        title: 'Botão Reiniciar Almoço',
        detail: 'Antes de abrir a loja às 10h, um toque reativa os pratos pausados no dia anterior e restaura as cotas padrão com tranquilidade.',
      },
    ],
  },
  {
    number: '05',
    id: 'insumos-cnpj',
    shortLabel: 'Insumos & CNPJ',
    title: 'Insumos, Ponto Âmbar & Guia CNPJ',
    subtitle: 'Controle visual discreto de reposição e compras econômicas PJ com entrega.',
    figureCaption: 'Fig. 05 — Estoque de insumos (08 Insumos) com indicador ponto âmbar, lista de compras e Guia CNPJ.',
    imageAlt: 'Tela ilustrativa de 08 Insumos com ponto âmbar discreto de estoque baixo, botão Compras e Guia CNPJ',
    diagramType: 'insumos',
    callouts: [
      {
        num: '1',
        title: 'Leitura calma pelo ponto âmbar (●)',
        detail: 'Quando um insumo atinge o nível mínimo, um pequeno ponto âmbar aparece alinhado à quantidade — sinal claro sem poluição visual.',
      },
      {
        num: '2',
        title: 'Filtro Baixo + botão Compras',
        detail: 'Toque em Baixo para isolar apenas o que precisa repor e clique em Compras para gerar a lista pronta no WhatsApp ou térmica 80mm.',
      },
      {
        num: '3',
        title: 'Guia CNPJ & Fornecedores',
        detail: 'Acesse o Guia CNPJ para cotar bobina 80mm, gás P45/P13, descartáveis, limpeza 5L e secos com desconto PJ e entrega no Jacarezinho.',
      },
    ],
  },
  {
    number: '06',
    id: 'caixa-fechamento',
    shortLabel: 'Caixa & Turno',
    title: 'Caixa, Fechamento & Controle de Bobina',
    subtitle: 'Conferência transparente por meio de pagamento e encerramento impresso em 80mm.',
    figureCaption: '',
    imageAlt: '',
    callouts: [
      {
        num: '1',
        title: 'Indicadores do dia (05 Caixa)',
        detail: 'Acompanhe em tempo real o faturamento acumulado, quantidade de pedidos entregues e ticket médio do expediente.',
      },
      {
        num: '2',
        title: 'Conferência PIX · Cartão · Dinheiro e Bobina',
        detail: 'Bata os valores recebidos em cada meio de pagamento e monitore o saldo de bobinas térmicas 80mm para nunca faltar papel no pico.',
      },
      {
        num: '3',
        title: 'Fechar Turno & Imprimir 80mm',
        detail: 'Ao encerrar o almoço, emita o resumo oficial na impressora térmica 80mm e arquive junto ao fechamento do caixa físico.',
      },
    ],
  },
];

const DAILY_ROUTINE_PHASES = [
  {
    step: 'I',
    title: 'Abertura',
    time: '10h00',
    items: [
      'Conferir papel na impressora 80mm e fazer teste rápido.',
      'Em 06 Cardápio, conferir turno (Almoço ou Domingo) e usar Reiniciar Almoço.',
      'Ativar Loja Aberta e Som na barra superior do Painel ADM.',
    ],
  },
  {
    step: 'II',
    title: 'Operação',
    time: '11h00 – 14h30',
    items: [
      'Em 01 Pedidos, conferir pagamento/observações e tocar em Confirmar & 80mm.',
      'Acompanhar a fila em 02 Cozinha (Recebidos → Em Preparo → Pronto).',
      'Se algum prato ou bebida esgotar, desligar em 1 toque em 04 Pausa Rápida.',
    ],
  },
  {
    step: 'III',
    title: 'Fechamento',
    time: '15h00',
    items: [
      'Alternar o interruptor do topo para Loja Fechada.',
      'Em 05 Caixa, conferir PIX, Cartão e Dinheiro e tocar em Fechar Turno & Imprimir 80mm.',
      'Em 08 Insumos, filtrar Baixo (●) e enviar a lista de reposição pelo Guia CNPJ.',
    ],
  },
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getAbsoluteUrl(path: string): string {
  if (typeof window === 'undefined') return path;
  try {
    return new URL(path, window.location.origin).href;
  } catch {
    return path;
  }
}

/** Crisp, pixel-clean Farofa Suburbana UI Screen Illustration for Chapter 04 (Cardápio & Turno) */
const CardapioScreenMockup: React.FC = () => (
  <div className="relative aspect-[16/9] w-full bg-[#F7F3EC] border border-[#2D1C15]/12 rounded-md overflow-hidden select-none p-3 sm:p-5 flex flex-col justify-between text-[#2D1C15]">
    {/* Top Window Header */}
    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#2D1C15]/10">
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-mono text-[10px] sm:text-xs font-bold text-[#3E482A] bg-[#EEF3EB] px-1.5 py-0.5 rounded-[3px]">
          06
        </span>
        <span className="text-xs sm:text-sm font-bold tracking-tight truncate">
          Cardápio &amp; Estoque por Turno
        </span>
      </div>
      <div className="relative flex items-center gap-1.5 shrink-0">
        <span className="px-2.5 py-1 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[10px] sm:text-xs font-semibold">
          Reiniciar Almoço
        </span>
        <span
          aria-hidden="true"
          className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2D1C15] text-[#FAF6EA] font-mono text-[10px] sm:text-xs font-bold flex items-center justify-center shadow-sm ring-2 ring-[#F7F3EC]"
        >
          3
        </span>
      </div>
    </div>

    {/* Filter & Shift Controls */}
    <div className="relative flex flex-wrap items-center justify-between gap-2 py-2">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="px-2.5 py-1 rounded-[3px] bg-[#2D1C15] text-[#FAF6EA] text-[10px] sm:text-[11px] font-semibold">
          Pratos (12)
        </span>
        <span className="px-2.5 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/12 text-[10px] sm:text-[11px] font-medium text-[#5A4237]">
          Porções (4)
        </span>
        <span className="px-2.5 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/12 text-[10px] sm:text-[11px] font-medium text-[#5A4237]">
          Bebidas (8)
        </span>
        <span className="px-2.5 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/12 text-[10px] sm:text-[11px] font-medium text-[#8C6420]">
          Em Falta (1)
        </span>
        <span
          aria-hidden="true"
          className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2D1C15] text-[#FAF6EA] font-mono text-[10px] sm:text-xs font-bold flex items-center justify-center shadow-sm ring-2 ring-[#F7F3EC]"
        >
          1
        </span>
      </div>
      <div className="flex items-center bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[3px] p-0.5 text-[10px] sm:text-[11px]">
        <span className="px-2 py-0.5 rounded-[2px] bg-[#EEF3EB] text-[#3E482A] font-semibold">
          Almoço (Seg–Sáb)
        </span>
        <span className="px-2 py-0.5 text-[#6B4D3E]">Domingo</span>
      </div>
    </div>

    {/* Clean Brazilian Dish Cards */}
    <div className="relative grid grid-cols-3 gap-2 sm:gap-3 flex-1 items-stretch">
      {[
        { name: 'Contra Filé Acebolado', cat: 'Prato Principal', price: 'R$ 28,00', quota: '14 un', active: true },
        { name: 'Filé de Frango Grelhado', cat: 'Prato Principal', price: 'R$ 24,00', quota: '18 un', active: true },
        { name: 'Coca-Cola Lata 350ml', cat: 'Bebida · Gelada', price: 'R$ 7,00', quota: '24 un', active: true },
      ].map((dish, idx) => (
        <div
          key={dish.name}
          className="relative bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[4px] p-2 sm:p-3 flex flex-col justify-between"
        >
          <div className="space-y-1">
            <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#6B4D3E]">
              {dish.cat}
            </p>
            <p className="text-[11px] sm:text-xs font-bold text-[#2D1C15] leading-snug">
              {dish.name}
            </p>
          </div>
          <div className="pt-2 mt-2 border-t border-[#2D1C15]/8 flex items-end justify-between gap-1">
            <div>
              <p className="font-mono text-xs sm:text-sm font-bold text-[#3E482A] tabular-nums">
                {dish.price}
              </p>
              <p className="font-mono text-[9px] sm:text-[10px] text-[#6B4D3E] tabular-nums">
                Cota: {dish.quota}
              </p>
            </div>
            <span className="w-7 h-4 rounded-full bg-[#3E482A] flex items-center justify-end p-0.5 shrink-0">
              <span className="w-3 h-3 rounded-full bg-[#FAF6EA]" />
            </span>
          </div>
          {idx === 1 && (
            <span
              aria-hidden="true"
              className="absolute -top-2.5 -right-2.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2D1C15] text-[#FAF6EA] font-mono text-[10px] sm:text-xs font-bold flex items-center justify-center shadow-sm ring-2 ring-[#F7F3EC]"
            >
              2
            </span>
          )}
        </div>
      ))}
    </div>
  </div>
);

/** Crisp, pixel-clean Farofa Suburbana UI Screen Illustration for Chapter 05 (Insumos & Guia CNPJ) */
const InsumosScreenMockup: React.FC = () => (
  <div className="relative aspect-[16/9] w-full bg-[#F7F3EC] border border-[#2D1C15]/12 rounded-md overflow-hidden select-none p-3 sm:p-5 flex flex-col justify-between text-[#2D1C15]">
    {/* Header Bar */}
    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#2D1C15]/10">
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-mono text-[10px] sm:text-xs font-bold text-[#3E482A] bg-[#EEF3EB] px-1.5 py-0.5 rounded-[3px]">
          08
        </span>
        <span className="text-xs sm:text-sm font-bold tracking-tight truncate">
          Insumos &amp; Reposição PJ
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="px-2 py-1 rounded-[3px] bg-[#FFFFFF] border border-[#2D1C15]/14 text-[10px] sm:text-xs font-semibold text-[#2D1C15]">
          Baixo (2)
        </span>
        <span className="px-2.5 py-1 rounded-[3px] bg-[#EEF3EB] border border-[#3E482A]/25 text-[10px] sm:text-xs font-semibold text-[#3E482A]">
          Compras
        </span>
        <span
          aria-hidden="true"
          className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2D1C15] text-[#FAF6EA] font-mono text-[10px] sm:text-xs font-bold flex items-center justify-center shadow-sm ring-2 ring-[#F7F3EC]"
        >
          2
        </span>
      </div>
    </div>

    {/* Main Split: Calm Supply Table + CNPJ Purchasing Card */}
    <div className="grid grid-cols-12 gap-2.5 sm:gap-3.5 pt-2.5 flex-1 min-h-0">
      {/* Left: Supply List with Calm Amber Dot */}
      <div className="relative col-span-7 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-[4px] p-2.5 sm:p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#2D1C15]/8">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#6B4D3E]">
            Estoque Atual
          </span>
          <span className="inline-flex items-center gap-1.5 text-[10px] text-[#6B4D3E]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C4922E]" />
            <span>Abaixo do mínimo</span>
          </span>
        </div>

        <div className="divide-y divide-[#2D1C15]/8 text-[11px] sm:text-xs">
          {[
            { name: 'Arroz Tipo 1 (fardo)', qty: '18 kg', low: false },
            { name: 'Óleo de Soja (cx)', qty: '2 L', low: true },
            { name: 'Bobina Térmica 80mm', qty: '1 rolo', low: true },
            { name: 'Embalagem P-80 (fardo)', qty: '140 un', low: false },
          ].map((item) => (
            <div key={item.name} className="py-1.5 flex items-center justify-between gap-2">
              <span className="font-medium text-[#2D1C15] truncate">{item.name}</span>
              <span className="inline-flex items-center gap-2 font-mono font-semibold tabular-nums shrink-0 text-[#2D1C15]">
                <span>{item.qty}</span>
                {item.low ? (
                  <span className="w-2 h-2 rounded-full bg-[#C4922E]" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-transparent" />
                )}
              </span>
            </div>
          ))}
        </div>

        <span
          aria-hidden="true"
          className="absolute -bottom-2 right-3 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2D1C15] text-[#FAF6EA] font-mono text-[10px] sm:text-xs font-bold flex items-center justify-center shadow-sm ring-2 ring-[#F7F3EC]"
        >
          1
        </span>
      </div>

      {/* Right: CNPJ Purchasing Guide Panel */}
      <div className="relative col-span-5 bg-[#FAF6EA] border border-[#3E482A]/25 rounded-[4px] p-2.5 sm:p-3 flex flex-col justify-between">
        <div className="space-y-1">
          <p className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-[#3E482A]">
            Guia CNPJ · Jacarezinho
          </p>
          <p className="text-[11px] sm:text-xs font-bold text-[#2D1C15] leading-snug">
            Compra PJ com Entrega
          </p>
          <ul className="text-[10px] sm:text-[11px] text-[#4F362B] space-y-1 pt-1">
            <li>• Bobina 80mm (cx c/ 30)</li>
            <li>• Gás P45 / P13 comercial</li>
            <li>• Descartáveis &amp; Limpeza 5L</li>
            <li>• Secos, bebidas &amp; carnes PJ</li>
          </ul>
        </div>

        <div className="pt-2">
          <div className="w-full py-1 px-2 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] text-[10px] font-semibold text-center">
            Copiar Cotação WhatsApp
          </div>
        </div>

        <span
          aria-hidden="true"
          className="absolute -top-2.5 -right-2.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2D1C15] text-[#FAF6EA] font-mono text-[10px] sm:text-xs font-bold flex items-center justify-center shadow-sm ring-2 ring-[#F7F3EC]"
        >
          3
        </span>
      </div>
    </div>
  </div>
);

/** Pure SVG version of Chapter 04 & 05 diagrams for razor-sharp A4 PDF printing */
function buildPrintSvgDiagram(type: 'cardapio' | 'insumos'): string {
  if (type === 'cardapio') {
    return `
      <svg viewBox="0 0 800 420" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;border-radius:6px;border:1px solid #DFD7CA;background:#F7F3EC;">
        <rect x="0" y="0" width="800" height="420" fill="#F7F3EC"/>
        <!-- Header -->
        <rect x="24" y="20" width="28" height="24" rx="4" fill="#EEF3EB"/>
        <text x="38" y="36" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#3E482A">06</text>
        <text x="62" y="37" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="700" fill="#2D1C15">Cardápio &amp; Estoque por Turno</text>
        <rect x="612" y="18" width="132" height="28" rx="4" fill="#3E482A"/>
        <text x="678" y="36" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="600" fill="#FAF6EA">Reiniciar Almoço</text>
        <circle cx="764" cy="32" r="13" fill="#2D1C15"/>
        <text x="764" y="36" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#FAF6EA">3</text>
        <line x1="24" y1="58" x2="776" y2="58" stroke="#E2DACD" stroke-width="1"/>
        <!-- Filter Row -->
        <rect x="24" y="72" width="96" height="28" rx="4" fill="#2D1C15"/>
        <text x="72" y="90" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="600" fill="#FAF6EA">Pratos (12)</text>
        <rect x="128" y="72" width="94" height="28" rx="4" fill="#FFFFFF" stroke="#DDD5C7"/>
        <text x="175" y="90" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" fill="#5A4237">Porções (4)</text>
        <rect x="230" y="72" width="94" height="28" rx="4" fill="#FFFFFF" stroke="#DDD5C7"/>
        <text x="277" y="90" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" fill="#5A4237">Bebidas (8)</text>
        <rect x="332" y="72" width="96" height="28" rx="4" fill="#FFFFFF" stroke="#DDD5C7"/>
        <text x="380" y="90" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" fill="#8C6420">Em Falta (1)</text>
        <circle cx="448" cy="86" r="13" fill="#2D1C15"/>
        <text x="448" y="90" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#FAF6EA">1</text>
        <!-- Shift Switch -->
        <rect x="546" y="72" width="230" height="28" rx="4" fill="#FFFFFF" stroke="#DDD5C7"/>
        <rect x="550" y="75" width="142" height="22" rx="3" fill="#EEF3EB"/>
        <text x="621" y="90" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="600" fill="#3E482A">Almoço (Seg–Sáb)</text>
        <text x="734" y="90" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11.5" fill="#6B4D3E">Domingo</text>
        <!-- 3 Dish Cards -->
        ${[
          { x: 24, cat: 'PRATO PRINCIPAL', title: 'Contra Filé Acebolado', price: 'R$ 28,00', quota: 'Cota: 14 un' },
          { x: 280, cat: 'PRATO PRINCIPAL', title: 'Filé de Frango Grelhado', price: 'R$ 24,00', quota: 'Cota: 18 un' },
          { x: 536, cat: 'BEBIDA · GELADA', title: 'Coca-Cola Lata 350ml', price: 'R$ 7,00', quota: 'Cota: 24 un' },
        ]
          .map(
            (d) => `
          <rect x="${d.x}" y="122" width="240" height="268" rx="6" fill="#FFFFFF" stroke="#DFD7CA"/>
          <rect x="${d.x + 16}" y="138" width="208" height="96" rx="4" fill="#F2ECE1"/>
          <text x="${d.x + 120}" y="191" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11" fill="#8A7668">Foto do Item</text>
          <text x="${d.x + 16}" y="256" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="600" letter-spacing="0.8" fill="#6B4D3E">${d.cat}</text>
          <text x="${d.x + 16}" y="280" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="700" fill="#2D1C15">${d.title}</text>
          <line x1="${d.x + 16}" y1="308" x2="${d.x + 224}" y2="308" stroke="#ECE6DC"/>
          <text x="${d.x + 16}" y="336" font-family="ui-monospace,monospace" font-size="17" font-weight="700" fill="#3E482A">${d.price}</text>
          <text x="${d.x + 16}" y="358" font-family="ui-monospace,monospace" font-size="11.5" fill="#6B4D3E">${d.quota}</text>
          <rect x="${d.x + 186}" y="328" width="38" height="20" rx="10" fill="#3E482A"/>
          <circle cx="${d.x + 214}" cy="338" r="7" fill="#FAF6EA"/>
        `
          )
          .join('')}
        <circle cx="516" cy="126" r="13" fill="#2D1C15"/>
        <text x="516" y="130" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#FAF6EA">2</text>
      </svg>`;
  }

  return `
    <svg viewBox="0 0 800 420" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;border-radius:6px;border:1px solid #DFD7CA;background:#F7F3EC;">
      <rect x="0" y="0" width="800" height="420" fill="#F7F3EC"/>
      <!-- Header -->
      <rect x="24" y="20" width="28" height="24" rx="4" fill="#EEF3EB"/>
      <text x="38" y="36" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#3E482A">08</text>
      <text x="62" y="37" font-family="Inter,system-ui,sans-serif" font-size="15" font-weight="700" fill="#2D1C15">Insumos &amp; Reposição PJ</text>
      <rect x="546" y="18" width="84" height="28" rx="4" fill="#FFFFFF" stroke="#DDD5C7"/>
      <text x="588" y="36" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="600" fill="#2D1C15">Baixo (2)</text>
      <rect x="638" y="18" width="100" height="28" rx="4" fill="#EEF3EB" stroke="#B7C5AD"/>
      <text x="688" y="36" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="600" fill="#3E482A">Compras</text>
      <circle cx="762" cy="32" r="13" fill="#2D1C15"/>
      <text x="762" y="36" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#FAF6EA">2</text>
      <line x1="24" y1="58" x2="776" y2="58" stroke="#E2DACD" stroke-width="1"/>
      <!-- Left Table -->
      <rect x="24" y="76" width="446" height="316" rx="6" fill="#FFFFFF" stroke="#DFD7CA"/>
      <text x="44" y="106" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="700" letter-spacing="0.8" fill="#6B4D3E">ESTOQUE ATUAL</text>
      <circle cx="348" cy="102" r="4.5" fill="#C4922E"/>
      <text x="360" y="106" font-family="Inter,system-ui,sans-serif" font-size="11" fill="#6B4D3E">Abaixo do mínimo</text>
      <line x1="44" y1="120" x2="450" y2="120" stroke="#ECE6DC"/>
      ${[
        { y: 158, name: 'Arroz Tipo 1 (fardo)', qty: '18 kg', low: false },
        { y: 214, name: 'Óleo de Soja (caixa)', qty: '2 L', low: true },
        { y: 270, name: 'Bobina Térmica 80mm', qty: '1 rolo', low: true },
        { y: 326, name: 'Embalagem P-80 (fardo)', qty: '140 un', low: false },
      ]
        .map(
          (row, idx) => `
        <text x="44" y="${row.y}" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="500" fill="#2D1C15">${row.name}</text>
        <text x="424" y="${row.y}" text-anchor="end" font-family="ui-monospace,monospace" font-size="14" font-weight="700" fill="#2D1C15">${row.qty}</text>
        ${row.low ? `<circle cx="442" cy="${row.y - 4}" r="5" fill="#C4922E"/>` : ''}
        ${idx < 3 ? `<line x1="44" y1="${row.y + 22}" x2="450" y2="${row.y + 22}" stroke="#F1ECE4"/>` : ''}
      `
        )
        .join('')}
      <circle cx="442" cy="384" r="13" fill="#2D1C15"/>
      <text x="442" y="388" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#FAF6EA">1</text>
      <!-- Right CNPJ Guide -->
      <rect x="490" y="76" width="286" height="316" rx="6" fill="#FAF6EA" stroke="#C5CEBE"/>
      <text x="512" y="108" font-family="ui-monospace,monospace" font-size="11" font-weight="700" letter-spacing="0.8" fill="#3E482A">GUIA CNPJ · JACAREZINHO</text>
      <text x="512" y="136" font-family="Inter,system-ui,sans-serif" font-size="16" font-weight="700" fill="#2D1C15">Compra PJ com Entrega</text>
      <text x="512" y="176" font-family="Inter,system-ui,sans-serif" font-size="13" fill="#4F362B">• Bobina 80mm (caixa c/ 30)</text>
      <text x="512" y="206" font-family="Inter,system-ui,sans-serif" font-size="13" fill="#4F362B">• Gás P45 / P13 comercial</text>
      <text x="512" y="236" font-family="Inter,system-ui,sans-serif" font-size="13" fill="#4F362B">• Descartáveis &amp; Limpeza 5L</text>
      <text x="512" y="266" font-family="Inter,system-ui,sans-serif" font-size="13" fill="#4F362B">• Secos, bebidas &amp; proteínas PJ</text>
      <rect x="512" y="326" width="242" height="40" rx="5" fill="#3E482A"/>
      <text x="633" y="351" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="13" font-weight="600" fill="#FAF6EA">Copiar Cotação WhatsApp</text>
      <circle cx="770" cy="82" r="13" fill="#2D1C15"/>
      <text x="770" y="86" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#FAF6EA">3</text>
    </svg>`;
}

function buildGuidePlainTextSummary(): string {
  const lines: string[] = [
    '# GUIA ILUSTRATIVO DO ADMINISTRADOR · FAROFA SUBURBANA',
    'Operação Diária Essencial — Referência Rápida (6 Passos + Rotina em 3 Tempos)',
    '',
  ];

  ILLUSTRATED_CHAPTERS.forEach((chapter) => {
    lines.push(`## ${chapter.number}. ${chapter.title}`);
    lines.push(chapter.subtitle);
    lines.push('');
    chapter.callouts.forEach((c) => {
      lines.push(`(${c.num}) ${c.title}: ${c.detail}`);
    });
    lines.push('');
  });

  lines.push('## ROTINA DIÁRIA EM 3 TEMPOS');
  DAILY_ROUTINE_PHASES.forEach((phase) => {
    lines.push(`### ${phase.step}. ${phase.title} (${phase.time})`);
    phase.items.forEach((item) => lines.push(`- ${item}`));
    lines.push('');
  });

  return lines.join('\n').trim();
}

function printIllustratedGuideA4Pdf(): void {
  if (typeof document === 'undefined') return;

  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const chaptersHtml = ILLUSTRATED_CHAPTERS.map((chapter) => {
    const visualHtml = chapter.imageSrc
      ? `<figure class="figure-box"><img src="${escapeHtml(getAbsoluteUrl(chapter.imageSrc))}" alt="${escapeHtml(chapter.imageAlt)}" class="figure-img" /><figcaption>${escapeHtml(chapter.figureCaption)}</figcaption></figure>`
      : chapter.diagramType
        ? `<figure class="figure-box">${buildPrintSvgDiagram(chapter.diagramType)}<figcaption>${escapeHtml(chapter.figureCaption)}</figcaption></figure>`
        : '';

    const calloutsHtml = chapter.callouts
      .map(
        (c) => `
          <div class="callout-item">
            <span class="callout-num">${escapeHtml(c.num)}</span>
            <div class="callout-copy">
              <strong>${escapeHtml(c.title)}</strong>
              <p>${escapeHtml(c.detail)}</p>
            </div>
          </div>`
      )
      .join('');

    return `
      <section class="chapter-block">
        <div class="chapter-head">
          <span class="chapter-num">${escapeHtml(chapter.number)}</span>
          <div>
            <h2>${escapeHtml(chapter.title)}</h2>
            <p class="chapter-sub">${escapeHtml(chapter.subtitle)}</p>
          </div>
        </div>
        ${visualHtml}
        <div class="callouts-grid">${calloutsHtml}</div>
      </section>`;
  }).join('');

  const routineHtml = DAILY_ROUTINE_PHASES.map(
    (phase) => `
      <div class="routine-col">
        <div class="routine-top">
          <span class="routine-step">${escapeHtml(phase.step)}</span>
          <strong>${escapeHtml(phase.title)}</strong>
          <span class="routine-time">${escapeHtml(phase.time)}</span>
        </div>
        <ul>
          ${phase.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </div>`
  ).join('');

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Guia Ilustrativo do Administrador · Farofa Suburbana</title>
  <style>
    @page { size: A4 portrait; margin: 13mm 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      color: #2D1C15;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 11px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-header {
      border-bottom: 1px solid #DFD7CA;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
    }
    .kicker {
      font-family: ui-monospace, monospace;
      font-size: 9.5px;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      color: #3E482A;
      font-weight: 700;
      margin: 0 0 4px 0;
    }
    h1 {
      margin: 0;
      font-size: 20px;
      line-height: 1.18;
      letter-spacing: -0.02em;
      color: #2D1C15;
    }
    .doc-meta {
      text-align: right;
      font-size: 10px;
      color: #6B4D3E;
      line-height: 1.45;
    }
    .chapter-block {
      break-inside: avoid;
      page-break-inside: avoid;
      padding: 12px 0 14px 0;
      border-bottom: 1px solid #EAE3D7;
    }
    .chapter-head {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 8px;
    }
    .chapter-num {
      font-family: ui-monospace, monospace;
      font-size: 12px;
      font-weight: 700;
      color: #3E482A;
      background: #EEF3EB;
      padding: 3px 7px;
      border-radius: 3px;
      margin-top: 1px;
    }
    .chapter-head h2 {
      margin: 0;
      font-size: 14px;
      line-height: 1.25;
      color: #2D1C15;
    }
    .chapter-sub {
      margin: 2px 0 0 0;
      font-size: 10.5px;
      color: #6B4D3E;
    }
    .figure-box {
      margin: 0 0 10px 0;
    }
    .figure-img {
      width: 100%;
      height: auto;
      display: block;
      border-radius: 5px;
      border: 1px solid #DFD7CA;
    }
    figcaption {
      margin-top: 5px;
      font-size: 9.5px;
      color: #6B4D3E;
      font-style: italic;
    }
    .callouts-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    .callout-item {
      background: #FBF8F3;
      border: 1px solid #E7DFD3;
      border-radius: 4px;
      padding: 8px 9px;
      display: flex;
      align-items: flex-start;
      gap: 7px;
    }
    .callout-num {
      width: 18px;
      height: 18px;
      border-radius: 999px;
      background: #2D1C15;
      color: #FAF6EA;
      font-family: ui-monospace, monospace;
      font-size: 10px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .callout-copy strong {
      display: block;
      font-size: 10.5px;
      color: #2D1C15;
      margin-bottom: 2px;
    }
    .callout-copy p {
      margin: 0;
      font-size: 9.8px;
      color: #4F362B;
      line-height: 1.42;
    }
    .routine-section {
      break-inside: avoid;
      page-break-inside: avoid;
      margin-top: 14px;
      padding: 12px 14px;
      background: #FBF8F3;
      border: 1px solid #DFD7CA;
      border-radius: 6px;
    }
    .routine-title {
      margin: 0 0 10px 0;
      font-size: 13px;
      color: #2D1C15;
    }
    .routine-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    .routine-col {
      background: #FFFFFF;
      border: 1px solid #E7DFD3;
      border-radius: 4px;
      padding: 9px 10px;
    }
    .routine-top {
      display: flex;
      align-items: baseline;
      gap: 6px;
      padding-bottom: 6px;
      margin-bottom: 6px;
      border-bottom: 1px solid #EFE9DF;
    }
    .routine-step {
      font-family: ui-monospace, monospace;
      font-size: 10px;
      font-weight: 700;
      color: #3E482A;
    }
    .routine-time {
      margin-left: auto;
      font-family: ui-monospace, monospace;
      font-size: 9.5px;
      color: #6B4D3E;
    }
    .routine-col ul {
      margin: 0;
      padding-left: 14px;
      font-size: 9.8px;
      color: #4F362B;
      line-height: 1.45;
    }
    .routine-col li {
      margin-bottom: 4px;
    }
  </style>
</head>
<body>
  <header class="doc-header">
    <div>
      <p class="kicker">Farofa Suburbana · Manual Visual de Operação</p>
      <h1>Guia Ilustrativo do Administrador</h1>
    </div>
    <div class="doc-meta">
      <div>Operação Diária Essencial</div>
      <div>Emitido em ${escapeHtml(generatedDate)}</div>
    </div>
  </header>
  ${chaptersHtml}
  <section class="routine-section">
    <h2 class="routine-title">Resumo de Bolso · Rotina Diária em 3 Tempos</h2>
    <div class="routine-grid">${routineHtml}</div>
  </section>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  };

  // Wait briefly for embedded images to decode before invoking print
  const imgs = Array.from(doc.querySelectorAll('img'));
  if (imgs.length === 0) {
    window.setTimeout(triggerPrint, 180);
    return;
  }

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    window.setTimeout(triggerPrint, 180);
  };

  let remaining = imgs.length;
  imgs.forEach((img) => {
    if (img.complete) {
      remaining -= 1;
      if (remaining <= 0) finish();
    } else {
      img.onload = () => {
        remaining -= 1;
        if (remaining <= 0) finish();
      };
      img.onerror = () => {
        remaining -= 1;
        if (remaining <= 0) finish();
      };
    }
  });
  window.setTimeout(finish, 2000);
}

interface AdminIllustratedGuideA4Props {
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}

export const AdminIllustratedGuideA4: React.FC<AdminIllustratedGuideA4Props> = ({
  scrollContainerRef,
}) => {
  const [copiedSummary, setCopiedSummary] = useState(false);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildGuidePlainTextSummary());
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const scrollToSection = (sectionId: string) => {
    const root = scrollContainerRef?.current ?? document;
    const target = root.querySelector<HTMLElement>(`#guide-fig-${sectionId}`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-4 text-[#2D1C15]">
      {/* Editorial Document Sheet Header & Actions */}
      <div className="bg-[#FBF8F3] border border-[#2D1C15]/12 rounded-xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#2D1C15]/10">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#3E482A]">
              Farofa Suburbana · Manual Visual
            </p>
            <h3 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#2D1C15] leading-tight">
              Guia Ilustrativo do Administrador
            </h3>
            <p className="text-sm text-[#5C463B] max-w-[62ch] leading-relaxed">
              Leitura rápida e visual dos 6 recursos fundamentais para abrir a loja, atender com
              precisão na térmica 80mm, controlar estoque e fechar o turno com tranquilidade.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="min-h-[42px] px-3.5 rounded-[4px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-xs sm:text-sm font-semibold text-[#2D1C15] inline-flex items-center gap-1.5 transition-colors"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-4 h-4 text-[#3E482A]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#3E482A]" />
                  <span>Copiar resumo</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={printIllustratedGuideA4Pdf}
              className="min-h-[42px] px-4 rounded-[4px] bg-[#3E482A] hover:bg-[#313921] text-[#FAF6EA] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / PDF (A4)</span>
            </button>
          </div>
        </div>

        {/* Clean Symmetrical 7-Item Visual Index */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {ILLUSTRATED_CHAPTERS.map((chapter) => (
            <button
              key={chapter.id}
              type="button"
              onClick={() => scrollToSection(chapter.id)}
              className="min-h-[40px] px-2.5 py-1.5 rounded-[4px] bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/10 text-left transition-colors flex items-center gap-1.5"
            >
              <span className="font-mono text-[11px] font-bold text-[#3E482A] tabular-nums shrink-0">
                {chapter.number}
              </span>
              <span className="text-xs font-medium text-[#2D1C15] truncate">
                {chapter.shortLabel}
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => scrollToSection('rotina-diaria')}
            className="min-h-[40px] px-2.5 py-1.5 rounded-[4px] bg-[#EEF3EB] hover:bg-[#E1EAD9] border border-[#3E482A]/20 text-left transition-colors flex items-center gap-1.5 col-span-2 sm:col-span-2 lg:col-span-1"
          >
            <span className="font-mono text-[11px] font-bold text-[#3E482A] shrink-0">I–III</span>
            <span className="text-xs font-semibold text-[#3E482A] truncate">Rotina</span>
          </button>
        </div>
      </div>

      {/* 6 Illustrated Editorial Chapters */}
      <div className="space-y-6">
        {ILLUSTRATED_CHAPTERS.map((chapter) => (
          <article
            key={chapter.id}
            id={`guide-fig-${chapter.id}`}
            className="scroll-mt-4 bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-5 sm:p-7 space-y-5"
          >
            {/* Chapter Title Line */}
            <header className="flex items-start gap-3 pb-3.5 border-b border-[#2D1C15]/10">
              <span className="font-mono text-sm font-bold text-[#3E482A] bg-[#EEF3EB] px-2.5 py-1 rounded-[4px] tabular-nums shrink-0 mt-0.5">
                {chapter.number}
              </span>
              <div className="space-y-0.5 min-w-0">
                <h4 className="text-lg sm:text-xl font-bold tracking-tight text-[#2D1C15] leading-snug">
                  {chapter.title}
                </h4>
                <p className="text-xs sm:text-sm text-[#6B4D3E] leading-relaxed">
                  {chapter.subtitle}
                </p>
              </div>
            </header>

            {/* Screen Illustration Frame (only for verified vector UI diagrams) */}
            {(chapter.imageSrc || chapter.diagramType) && (
              <figure className="space-y-2">
                {chapter.imageSrc ? (
                  <div className="aspect-[16/9] w-full rounded-md overflow-hidden bg-[#F7F3EC] border border-[#2D1C15]/12">
                    <img
                      src={chapter.imageSrc}
                      alt={chapter.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : chapter.diagramType === 'cardapio' ? (
                  <CardapioScreenMockup />
                ) : (
                  <InsumosScreenMockup />
                )}
                {chapter.figureCaption && (
                  <figcaption className="text-xs text-[#6B4D3E] italic">
                    {chapter.figureCaption}
                  </figcaption>
                )}
              </figure>
            )}

            {/* 3-Column Editorial Callout Legend */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {chapter.callouts.map((callout) => (
                <div
                  key={`${chapter.id}-${callout.num}`}
                  className="bg-[#FBF8F3] border border-[#2D1C15]/10 rounded-lg p-3.5 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#2D1C15] text-[#FAF6EA] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                      {callout.num}
                    </span>
                    <h5 className="text-xs sm:text-sm font-bold text-[#2D1C15] leading-snug">
                      {callout.title}
                    </h5>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#4F362B] leading-relaxed">
                    {callout.detail}
                  </p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      {/* Pocket Summary: 3-Step Daily Routine */}
      <section
        id="guide-fig-rotina-diaria"
        className="scroll-mt-4 bg-[#FBF8F3] border border-[#2D1C15]/12 rounded-xl p-5 sm:p-7 space-y-4"
      >
        <div className="pb-3 border-b border-[#2D1C15]/10 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
          <h4 className="text-lg sm:text-xl font-bold tracking-tight text-[#2D1C15]">
            Resumo de Bolso · Rotina Diária em 3 Tempos
          </h4>
          <span className="font-mono text-xs text-[#6B4D3E]">
            Checklist rápido para imprimir e deixar ao lado do caixa
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {DAILY_ROUTINE_PHASES.map((phase) => (
            <div
              key={phase.step}
              className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-4 space-y-2.5"
            >
              <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#2D1C15]/8">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-xs font-bold text-[#3E482A]">{phase.step}</span>
                  <h5 className="text-sm font-bold text-[#2D1C15]">{phase.title}</h5>
                </div>
                <span className="font-mono text-xs text-[#6B4D3E] tabular-nums">{phase.time}</span>
              </div>
              <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#4F362B] leading-relaxed list-disc pl-4">
                {phase.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
