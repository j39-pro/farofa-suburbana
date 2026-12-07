import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChefHat,
  ClipboardList,
  Compass,
  Download,
  FileDown,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { MotorcycleIcon } from '../MotorcycleIcon';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';
import { lockBodyScroll } from '../../utils/bodyScrollLock';

export type QuickGuideRoleId = 'balcao' | 'cozinha' | 'motociclista' | 'adm';

interface RoleStep {
  phase: string;
  title: string;
  detail: string;
}

interface RoleGuideSpec {
  id: QuickGuideRoleId;
  label: string;
  subtitle: string;
  goldenRule: string;
  steps: RoleStep[];
}

const ROLE_GUIDES: RoleGuideSpec[] = [
  {
    id: 'balcao',
    label: 'Balcão',
    subtitle: 'Atendimento, comandas 80mm, Pix e retiradas',
    goldenRule:
      'Nunca despache sem conferir talher (Sim/Não), troco anotado e confirmação de Pix.',
    steps: [
      {
        phase: '10h30 · Abertura',
        title: 'Conferir bobina 80mm, Voz Pix e Prato do Dia',
        detail:
          'Abra a aba Pedidos, ligue o aviso de Voz Pix (se desejar) e valide se há bobina reserva para o pico.',
      },
      {
        phase: '11h00 · Início',
        title: 'Confirmar pedidos recebidos e imprimir comanda',
        detail:
          'Cada pedido novo da vitrine ou lançado no botão "+ Novo Pedido" deve ser confirmado e impresso em 1 toque.',
      },
      {
        phase: '11h30–14h00 · Pico',
        title: 'Ativar Modo Pico e separar Retirada vs. Moto',
        detail:
          'Pedidos marcados como "Retirar" ficam na fila de Retirada no Balcão; entregas seguem para Entregas & Rotas.',
      },
      {
        phase: 'Pico · Alerta +8 min',
        title: 'Cobrar saída de pedido pronto parado no balcão',
        detail:
          'Se um cartão ficar com borda mostarda ("Parado há +8 min"), acione o próximo motociclista livre imediatamente.',
      },
      {
        phase: '15h00 · Fechamento',
        title: 'Zerar pendências e conferir pagamentos em dinheiro/Pix',
        detail:
          'Garanta que nenhum pedido ficou aberto em preparo ou em rota antes de fechar o caixa do turno.',
      },
    ],
  },
  {
    id: 'cozinha',
    label: 'Cozinha',
    subtitle: 'Linha de montagem KDS, porcionamento e estoque',
    goldenRule:
      'Embalagem retangular padrão sem divisórias: confira exceções ("sem feijão", "molho à parte") antes de tampar.',
    steps: [
      {
        phase: '10h30 · Abertura',
        title: 'Validar cotas do dia e Prato do Dia no KDS',
        detail:
          'Confira o painel Cozinha (KDS) para garantir que proteínas, guarnições e acompanhamentos estão com estoque real.',
      },
      {
        phase: '11h00 · Montagem',
        title: 'Trabalhar pelos contadores de lote no topo',
        detail:
          'Use o resumo consolidado de proteínas e guarnições para puxar grelha e panelas sem ler comanda por comanda.',
      },
      {
        phase: '11h30–14h00 · Pico',
        title: 'Agir no alerta de estoque baixo (≤ 3 unidades)',
        detail:
          'Quando acender o alerta amarelo, use "+5" se houver reposição na praça ou "Pausar" para travar na vitrine na hora.',
      },
      {
        phase: 'Saída da Linha',
        title: 'Marcar "Pronto" somente com a tampa fechada e conferida',
        detail:
          'Ao tocar em "Pronto", o pedido entra no cronômetro do balcão e já aparece pronto para despacho na aba Entregas.',
      },
      {
        phase: '15h00 · Fechamento',
        title: 'Registrar sobras e itens críticos de insumos',
        detail:
          'Avise o gestor sobre insumos abaixo do mínimo para a compra da manhã seguinte.',
      },
    ],
  },
  {
    id: 'motociclista',
    label: 'Motociclista',
    subtitle: 'Modo Rua, conferência de troco e retorno ao balcão',
    goldenRule:
      'Antes de dar partida: confira endereço, troco físico no bolso e se a marmita está nivelada na bag.',
    steps: [
      {
        phase: '10h45 · Abertura',
        title: 'Entrar no Modo Rua e ficar "Disponível"',
        detail:
          'Acesse Entregas no celular; o Modo Rua já exibe suas entregas em tela limpa e de alto contraste sob o sol.',
      },
      {
        phase: 'Saída do Balcão',
        title: 'Conferir etiqueta de pagamento (PIX ✓ ou COBRAR)',
        detail:
          'Veja em destaque se já está "PAGO VIA PIX ✓" ou o valor exato a cobrar e o troco a levar.',
      },
      {
        phase: 'Em Rota',
        title: 'Usar 1 toque em "Rota Maps" ou "WhatsApp Cliente"',
        detail:
          'Se houver portão fechado ou referência confusa, chame o cliente direto no botão verde sem digitar número.',
      },
      {
        phase: 'Na Porta',
        title: 'Tocar em "Marcar Entregue" assim que finalizar',
        detail:
          'Isso atualiza a linha do tempo do cliente ao vivo e registra o tempo real da corrida.',
      },
      {
        phase: 'Retorno',
        title: 'Tocar em "Voltei ao Balcão (Ficar Disponível)"',
        detail:
          'Ao chegar na loja, libere seu status em 1 toque para voltar automaticamente ao topo da fila de rotas.',
      },
    ],
  },
  {
    id: 'adm',
    label: 'ADM',
    subtitle: 'Virada de turno, catálogo, taxas e fechamento financeiro',
    goldenRule:
      'No pico (11h–14h), ligue o Modo Pico para focar só em Pedidos, Cozinha e Entregas. Back-office fica para antes das 11h ou depois das 15h.',
    steps: [
      {
        phase: '10h15 · Pré-Turno',
        title: 'Revisar Checklist de Virada e estoque do dia',
        detail:
          'Em Configurações → Checklist, valide Pix, WhatsApp, fotos reais, bairros ativos, motociclistas e Prato do Dia.',
      },
      {
        phase: '11h00–14h00 · Pico',
        title: 'Ativar "Modo Pico" no topo do portal',
        detail:
          'O painel oculta CMS, Insumos, Bairros e Financeiro, deixando só Pedidos, Cozinha, Entregas e Pausa Rápida.',
      },
      {
        phase: 'Catálogo & Fotos',
        title: 'Atualizar fotos pelo Estúdio (Recorte 1:1/4:3 ou Lote)',
        detail:
          'Use sempre fotos reais na embalagem padrão; o pipeline otimiza em WebP 1200px automaticamente.',
      },
      {
        phase: '15h00 · Fechamento',
        title: 'Conferir Financeiro e taxas dos motociclistas',
        detail:
          'Desative o Modo Pico, abra Financeiro e revise total Pix, dinheiro, cartão, taxas de entrega e margem.',
      },
      {
        phase: 'Manutenção',
        title: 'Manter credenciais, CNH e taxas de bairro em dia',
        detail:
          'Acompanhe alertas automáticos de validade de CNH (60 dias) e o log imutável de alterações de taxas.',
      },
    ],
  },
];

interface RoleQuickGuideModalProps {
  isOpen: boolean;
  initialRole?: QuickGuideRoleId;
  onClose: () => void;
}

export const RoleQuickGuideModal: React.FC<RoleQuickGuideModalProps> = ({
  isOpen,
  initialRole = 'balcao',
  onClose,
}) => {
  const [activeRole, setActiveRole] = useState<QuickGuideRoleId>(initialRole);

  useEffect(() => {
    if (isOpen) {
      setActiveRole(initialRole);
    }
  }, [isOpen, initialRole]);

  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const currentGuide =
    ROLE_GUIDES.find((g) => g.id === activeRole) || ROLE_GUIDES[0];

  const formatQuickGuidesMarkdown = (onlyRole?: QuickGuideRoleId): string => {
    const guides = onlyRole ? ROLE_GUIDES.filter((g) => g.id === onlyRole) : ROLE_GUIDES;
    const lines: string[] = [
      '# Guia Rápido de 1 Página por Função — Farofa Suburbana',
      '',
      '> Rotina direta por função · Abertura 10h30 → Pico 11h–14h → Fechamento 15h.',
      '',
    ];
    guides.forEach((guide, idx) => {
      lines.push(`## ${String(idx + 1).padStart(2, '0')}. Função: ${guide.label}`);
      lines.push(guide.subtitle);
      lines.push('');
      lines.push(`> **Regra de Ouro no Pico:** ${guide.goldenRule}`);
      lines.push('');
      guide.steps.forEach((step, sIdx) => {
        lines.push(`${sIdx + 1}. **${step.phase} — ${step.title}:** ${step.detail}`);
      });
      lines.push('');
    });
    return lines.join('\n');
  };

  const handleDownloadOfflineHtml = () => {
    downloadScandinavianOfflineHtml({
      fileName: 'guia_rapido_funcoes_farofa_suburbana',
      title: 'Guia Rápido por Função — Farofa Suburbana',
      subtitle: 'Balcão, Cozinha, Motociclista e ADM · 5 passos essenciais por turno.',
      markdown: formatQuickGuidesMarkdown(),
      footerNote: 'Guia rápido offline · Farofa Suburbana',
    });
  };

  const handleDownloadWord = () => {
    downloadScandinavianWordDoc({
      fileName: 'guia_rapido_funcoes_farofa_suburbana',
      title: 'Guia Rápido por Função — Farofa Suburbana',
      subtitle: 'Balcão, Cozinha, Motociclista e ADM · 5 passos essenciais por turno.',
      markdown: formatQuickGuidesMarkdown(),
      footerNote: 'Guia rápido offline · Farofa Suburbana',
    });
  };

  const handlePrintPdf = () => {
    printScandinavianPdf({
      title: `Guia Rápido — ${currentGuide.label}`,
      subtitle: currentGuide.subtitle,
      markdown: formatQuickGuidesMarkdown(currentGuide.id),
      footerNote: 'Guia rápido de estação · Farofa Suburbana',
    });
  };

  const renderRoleIcon = (roleId: QuickGuideRoleId) => {
    if (roleId === 'balcao') return <ClipboardList className="w-4 h-4 shrink-0" />;
    if (roleId === 'cozinha') return <ChefHat className="w-4 h-4 shrink-0" />;
    if (roleId === 'motociclista') return <MotorcycleIcon className="w-4 h-4 shrink-0" />;
    return <ShieldCheck className="w-4 h-4 shrink-0" />;
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guia Rápido de 1 Página por Função"
      className="fixed inset-0 z-[170] bg-[#2D1C15]/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-[#FBF7F0] border border-[#2D1C15]/20 rounded-xl shadow-[0_24px_60px_rgba(45,28,21,0.35)] overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#FFFFFF] border-b border-[#2D1C15]/12 px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#3E482A] text-[#FAF6EA] flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4 text-[#F0B41E]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-brand-impact text-base sm:text-lg text-[#2D1C15] uppercase tracking-wide truncate">
                Guia Rápido de 1 Página
              </h2>
              <p className="text-[11px] text-[#6B4D3E] truncate">
                Rotina direta por função · Abertura 10h30 → Pico 11h–14h → Fechamento 15h
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 print:hidden">
            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              title="Baixar guia de todas as funções para leitura offline"
              className="min-h-[44px] px-3 rounded-[3px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Baixar</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              title="Imprimir ou salvar PDF desta função"
              className="min-h-[44px] px-3 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#2D1C15] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4 text-[#3E482A] shrink-0" />
              <span className="hidden sm:inline">PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar guia rápido"
              className="min-h-[40px] min-w-[40px] bg-transparent text-[#6B4D3E] hover:text-[#2D1C15] flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Role Selector Tabs */}
        <div
          role="tablist"
          aria-label="Selecionar função operacional"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-4 pt-3 pb-2 bg-[#FAF6EA] border-b border-[#2D1C15]/10 shrink-0 print:hidden"
        >
          {ROLE_GUIDES.map((guide) => {
            const selected = guide.id === activeRole;
            return (
              <button
                key={guide.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveRole(guide.id)}
                className={`min-h-[44px] px-2.5 rounded-[3px] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-colors ${
                  selected
                    ? 'bg-[#3E482A] border-[#3E482A] text-[#FAF6EA]'
                    : 'bg-[#FFFFFF] border-[#2D1C15]/12 text-[#2D1C15] hover:bg-[#F8F2EA]'
                }`}
              >
                {renderRoleIcon(guide.id)}
                <span className="truncate">{guide.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl px-4 py-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-brand-impact text-base text-[#2D1C15] uppercase tracking-wide flex items-center gap-2">
                <span className="text-[#3E482A]">{renderRoleIcon(currentGuide.id)}</span>
                <span>Função: {currentGuide.label}</span>
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#EEF3EB] text-[#3E482A] border border-[#3E482A]/20 rounded-[2px]">
                5 Passos
              </span>
            </div>
            <p className="text-xs text-[#6B4D3E]">{currentGuide.subtitle}</p>
          </div>

          <div className="bg-[#FFF9E8] border border-[#F0B41E]/60 rounded-xl px-3.5 py-2.5 text-xs text-[#2D1C15]">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A6700] mb-0.5">
              Regra de Ouro no Pico
            </p>
            <p className="font-semibold leading-snug">{currentGuide.goldenRule}</p>
          </div>

          <ol className="space-y-2.5">
            {currentGuide.steps.map((step, index) => (
              <li
                key={step.title}
                className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-3.5 flex items-start gap-3"
              >
                <span className="w-7 h-7 rounded-[3px] bg-[#3E482A] text-[#FAF6EA] font-price font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#55643A]">
                    {step.phase}
                  </p>
                  <p className="text-sm font-bold text-[#2D1C15] leading-snug">
                    {step.title}
                  </p>
                  <p className="text-xs text-[#6B4D3E] leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Footer */}
        <div className="bg-[#FFFFFF] border-t border-[#2D1C15]/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              className="min-h-[40px] px-3 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Leitura (.html)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadWord}
              className="min-h-[40px] px-3 rounded-[3px] bg-[#F8F2EA] border border-[#2D1C15]/15 hover:bg-[#EFE7DC] text-[#2D1C15] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <FileDown className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Word (.doc)</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-quiet-primary min-h-[40px] px-4 text-xs uppercase tracking-wider shrink-0"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
