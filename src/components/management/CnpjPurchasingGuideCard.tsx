import React, { useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Download,
  FileDown,
  MapPin,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
} from '../../utils/scandinavianDocExporter';

interface CnpjPurchasingGuideCardProps {
  onClose?: () => void;
  compact?: boolean;
}

type GuideTabId = 'online' | 'presencial' | 'regras';

const STANDARD_QUOTE_MESSAGE = [
  'Olá! Tudo bem? Somos cliente PJ (restaurante na região do Jacarezinho / Zona Norte RJ) e estamos montando o pedido da semana.',
  '',
  'Poderia passar os valores no atacado (CNPJ) e condição de entrega/pedido mínimo para os itens abaixo?',
  '',
  '— INSUMOS & PROTEÍNAS —',
  '1. Arroz branco tipo 1 (fardo 30kg) e Feijão preto (fardo 30kg)',
  '2. Óleo de soja (caixa 20x900ml) e Farinha de mandioca torrada (fardo)',
  '3. Peito / filé de frango (caixa 20kg) e Carne bovina (peça / caixa)',
  '4. Linguiça calabresa / toscana (cx 5kg) e Batata pré-frita (cx)',
  '5. Hortifrúti & temperos base (alho, cebola, tomate, cheiro-verde, sal)',
  '',
  '— BEBIDAS —',
  '6. Refrigerante lata 350ml (fardo c/ 12) e 2L (fardo c/ 6) + Sucos',
  '',
  '— DESCARTÁVEIS, BOBINA 80MM, GÁS & LIMPEZA —',
  '7. Bobina térmica 80mm x 40m (ou 80x80m) — caixa fechada c/ 30 rolos',
  '8. Gás comercial P45 (ou P13) — entrega CNPJ com NF-e',
  '9. Embalagem marmita H-03 / isopor / alumínio (fardo c/ 100 ou 500)',
  '10. Potes molho/farofa, talheres descartáveis, sacola reforçada, filme PVC e papel alumínio',
  '11. Limpeza 5L: detergente neutro, desengordurante alcalino clorado, desinfetante e saco de lixo reforçado',
  '',
  'Temos cartão CNPJ pronto para cadastro. Obrigado!',
].join('\n');

const ONLINE_CHANNELS: {
  category: string;
  name: string;
  summary: string;
  tip: string;
}[] = [
  {
    category: 'Bobina Térmica 80mm',
    name: 'KR Soluções (RJ) · Fábricas no Mercado Livre / Shopee (Cx c/ 30)',
    summary:
      'A maior economia em bobina 80mm (80×40m ou 80×80m) vem da caixa fechada com 30 unidades. A KR Soluções (RJ/Niterói) entrega na capital com CNPJ; fabricantes de papel térmico 48g/55g (KPR/Oji) no Mercado Livre e Shopee enviam caixa fechada com frete grátis.',
    tip: 'Cada rolo 80×40m rende ~130 comandas. Comprando caixa c/ 30, o custo por rolo cai até 45% frente ao varejo.',
  },
  {
    category: 'Gás Comercial (P45 / P13)',
    name: 'Ultragaz Empresas · Supergasbras · Liquigás · Nacional Gás',
    summary:
      'Atendimento direto PJ para cozinhas na Zona Norte RJ com emissão de NF-e, entrega programada e suporte para cilindros P45 (fogo contínuo sem congelar) ou P13. O app Preço do Gás também permite comparar revendas autorizadas da área.',
    tip: 'Com CNPJ ativo, negocie troca programada, boleto e conferência periódica de mangueira/registro (norma Bombeiros).',
  },
  {
    category: 'Descartáveis & Embalagens',
    name: 'Giovanelli (CADEG) · EmbalaShow (CEASA) · Embalagem Carioca · HM Rio · DMIC',
    summary:
      'Fardo fechado de marmitas térmicas (isopor/alumínio H-03), potes com tampa, talheres, copos, sacolas reforçadas, bobina picotada, filme PVC e papel alumínio com atendimento por WhatsApp PJ e entrega rápida na Zona Norte.',
    tip: 'Feche pedido quinzenal de descartáveis em fardo para liberar faixa de atacado e zerar idas de emergência.',
  },
  {
    category: 'Limpeza Profissional (5L)',
    name: 'FC Limpeza Profissional (Andaraí) · HM Rio · DMIC Distribuidora',
    summary:
      'Linha profissional em galões de 5 litros: detergente neutro, desengordurante alcalino clorado (exigência sanitária para gordura), desinfetante, álcool 70%, pano multiuso em rolo e sacos de lixo reforçados.',
    tip: 'Galão concentrado de 5L rende até 4× mais que frasco de mercado e chega junto no mesmo pedido de descartáveis.',
  },
  {
    category: 'Bebidas (Latas & 2L)',
    name: 'Juntos+ (Coca-Cola Andina RJ) & BEES (Ambev)',
    summary:
      'Apps oficiais de fábrica para CNPJ (inclusive MEI). Tabela de atacado, promoções semanais, programa de pontos (troca por caixas grátis) e entrega agendada sem carregar peso no carro.',
    tip: 'Cadastre com o cartão CNPJ e acompanhe os combos da semana direto no app.',
  },
  {
    category: 'Secos, Mercearia & Óleo',
    name: 'Compra Agora · Assaí & Atacadão (Televendas Food Service)',
    summary:
      'Compra Agora reúne grandes marcas (Unilever, Nestlé, Seara, Sadia) com preço de distribuidor e entrega. No Assaí/Atacadão, o cadastro Food Service libera preço de caixa fechada com entrega ou retirada já separada (sem fila).',
    tip: 'Consolide arroz, feijão, óleo, farinha, molhos e condimentos em 1 pedido semanal ou quinzenal.',
  },
  {
    category: 'Proteínas (Carnes, Frango & Frios)',
    name: 'Distribuidoras PJ do CADEG (Benfica) & CEASA (Irajá) + Atacadão PJ',
    summary:
      'Compra em caixa fechada (frango 20kg, calabresa 5kg, batata pré-frita) e peças bovinas direto com frigoríficos e distribuidoras PJ que atendem restaurantes via WhatsApp com entrega refrigerada na Zona Norte.',
    tip: 'Peça cotação fixa toda segunda-feira para travar o preço da proteína líder do cardápio.',
  },
  {
    category: 'Hortifrúti, Legumes & Temperos',
    name: 'Frubana (Entrega D+1) & Boxes do CEASA / CADEG via WhatsApp',
    summary:
      'A Frubana atende restaurantes com CNPJ no RJ e entrega hortifrúti e insumos na porta da cozinha no dia seguinte (D+1). Boxes do CEASA Irajá e CADEG também fecham pedido por WhatsApp PJ.',
    tip: 'Evita acordar de madrugada e gastar combustível toda semana, reduzindo sobras e perdas na geladeira.',
  },
];

const IN_PERSON_HUBS: {
  distance: string;
  name: string;
  bestFor: string;
  advice: string;
}[] = [
  {
    distance: 'Muito perto',
    name: 'Polo Benfica / CADEG (Mercado Municipal)',
    bestFor:
      'Embalagens em fardo (Giovanelli), temperos a granel, carnes, frios, queijos, molhos, óleo e bebidas.',
    advice:
      'Resolve ~80% da reposição em uma única parada curta saindo do Jacarezinho, com gasto mínimo de gasolina.',
  },
  {
    distance: 'Vizinho',
    name: 'Maria da Graça / Del Castilho & Andaraí',
    bestFor:
      'Assaí/Atacadão na Dom Hélder (secos, óleo, carnes e bebidas PJ) + FC Limpeza Profissional no Andaraí (limpeza 5L e descartáveis).',
    advice:
      'Sempre informe o CNPJ no clube PJ da rede para liberar preço de atacado em menos unidades.',
  },
  {
    distance: 'Compra semanal',
    name: 'CEASA Irajá (Av. Brasil)',
    bestFor:
      'Hortifrúti em volume, embalagens/descartáveis (Pavilhões 42/64 — EmbalaShow/Embalatudo) e secos/bebidas (Pavilhão 73).',
    advice:
      'Só compense a gasolina em compra semanal cheia ou dividindo o carro/frete com outro comerciante amigo.',
  },
];

const GOLDEN_RULES: {
  num: string;
  title: string;
  detail: string;
}[] = [
  {
    num: '01',
    title: 'Ponto de Recebimento na Via Principal',
    detail:
      'Quando o caminhão de grandes distribuidoras (BEES, Juntos+, Compra Agora, gás P45) tiver restrição para entrar em ruas internas da comunidade, cadastre um ponto de apoio parceiro na via principal (ex.: entrada / Dom Hélder) e faça só um trajeto de 3 minutos para buscar.',
  },
  {
    num: '02',
    title: 'Compra Conjunta com Comerciantes Amigos',
    detail:
      'Junte o pedido de bobina 80mm, descartáveis, carvão, arroz, óleo e bebidas com parceiros da região (ex.: negócios vizinhos no Jacarezinho ou Mandela). Volume somado libera preço de atacado fechado e frete grátis.',
  },
  {
    num: '03',
    title: 'Dias Fixos de Compra (Fim das Saídas Diárias)',
    detail:
      'Segunda e Quinta para hortifrúti/proteínas frescas; 1 vez por semana ou quinzena para secos, bebidas, gás, bobina 80mm, limpeza 5L e descartáveis por entrega. Sair todo dia de carro consome o lucro em gasolina e hora do dono.',
  },
  {
    num: '04',
    title: 'Cartão CNPJ + Inscrição Estadual Prontos no Celular',
    detail:
      'Deixe o PDF do Cartão CNPJ e da IE salvos nos favoritos do WhatsApp. Após 2 ou 3 compras à vista/PIX, peça habilitação de boleto com prazo (7 a 28 dias) para dar fôlego ao caixa.',
  },
  {
    num: '05',
    title: 'Cotação Semanal em 5 Minutos por Lista Padrão',
    detail:
      'Use o botão abaixo para copiar a lista completa (insumos, bebidas, bobina 80mm, gás, descartáveis e limpeza 5L) e envie toda segunda de manhã para 3 distribuidores da Zona Norte. Quem fechar menor preço com entrega leva o pedido.',
  },
];

export const CnpjPurchasingGuideCard: React.FC<CnpjPurchasingGuideCardProps> = ({
  onClose,
  compact = false,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTabId>('online');
  const [copiedQuote, setCopiedQuote] = useState(false);

  const buildGuideMarkdown = (): string => {
    const lines: string[] = [
      '# Guia de Compras CNPJ · Jacarezinho & Zona Norte RJ',
      '',
      '> Fornecimento completo com preço PJ e entrega: bobina 80mm, gás P45/P13, descartáveis, limpeza 5L, bebidas, proteínas, hortifrúti e secos.',
      '',
      '## 01. Canais Online & Entrega Programada (CNPJ / MEI)',
      '',
    ];
    ONLINE_CHANNELS.forEach((item) => {
      lines.push(`### ${item.category} — ${item.name}`);
      lines.push(item.summary);
      lines.push(`> **Dica prática:** ${item.tip}`);
      lines.push('');
    });

    lines.push('## 02. Polos Presenciais Perto do Jacarezinho');
    lines.push('');
    IN_PERSON_HUBS.forEach((hub) => {
      lines.push(`### ${hub.name} (${hub.distance})`);
      lines.push(`**Melhor para:** ${hub.bestFor}`);
      lines.push(`> ${hub.advice}`);
      lines.push('');
    });

    lines.push('## 03. As 5 Regras de Ouro das Compras PJ');
    lines.push('');
    GOLDEN_RULES.forEach((rule) => {
      lines.push(`### ${rule.num}. ${rule.title}`);
      lines.push(rule.detail);
      lines.push('');
    });

    lines.push('## 04. Lista Padrão de Cotação PJ (WhatsApp)');
    lines.push('');
    lines.push('```');
    lines.push(STANDARD_QUOTE_MESSAGE);
    lines.push('```');
    return lines.join('\n');
  };

  const handleDownloadGuideHtml = () => {
    downloadScandinavianOfflineHtml({
      fileName: 'guia_compras_cnpj_farofa_suburbana',
      title: 'Guia de Compras CNPJ · Jacarezinho & Zona Norte RJ',
      subtitle: 'Fornecedores online, polos presenciais, 5 regras de ouro e lista pronta de cotação PJ.',
      markdown: buildGuideMarkdown(),
      footerNote: 'Guia operacional offline · Farofa Suburbana',
    });
  };

  const handleDownloadGuideWord = () => {
    downloadScandinavianWordDoc({
      fileName: 'guia_compras_cnpj_farofa_suburbana',
      title: 'Guia de Compras CNPJ · Jacarezinho & Zona Norte RJ',
      subtitle: 'Fornecedores online, polos presenciais, 5 regras de ouro e lista pronta de cotação PJ.',
      markdown: buildGuideMarkdown(),
      footerNote: 'Guia operacional offline · Farofa Suburbana',
    });
  };

  const handleCopyQuoteList = async () => {
    try {
      await navigator.clipboard.writeText(STANDARD_QUOTE_MESSAGE);
      setCopiedQuote(true);
      window.setTimeout(() => setCopiedQuote(false), 2400);
    } catch {
      setCopiedQuote(false);
    }
  };

  return (
    <div
      className={`rounded-xl bg-[#FAF8F4] border border-[#2D1C15]/10 font-calm-ui ${
        compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-3.5'
      }`}
    >
      {/* Calm Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-[#2D1C15]">
            <Building2 className="w-4 h-4 text-[#3E482A] shrink-0" />
            <h4 className="text-[14px] sm:text-[15px] font-semibold tracking-[-0.01em] text-[#2D1C15] leading-snug">
              Guia de Compras CNPJ · Jacarezinho &amp; Zona Norte RJ
            </h4>
          </div>
          <p className="text-[12px] text-[#6B4D3E] leading-relaxed">
            Fornecimento completo com preço PJ e entrega: bobina 80mm, gás P45/P13, descartáveis, limpeza 5L, bebidas, proteínas, hortifrúti e secos.
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia de compras CNPJ"
            className="h-8 w-8 rounded-md text-[#6B4D3E] hover:text-[#2D1C15] hover:bg-[#EFEAE0] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Symmetrical 3-Segment Track */}
      <div
        role="tablist"
        aria-label="Seções do guia de compras CNPJ"
        className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-[#EFE6D8] border border-[#2D1C15]/10"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'online'}
          onClick={() => setActiveTab('online')}
          className={`min-h-[34px] px-2 rounded-[7px] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'online'
              ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
              : 'text-[#6B4D3E] hover:text-[#2D1C15]'
          }`}
        >
          <Truck className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <span className="truncate">Online &amp; Entrega</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'presencial'}
          onClick={() => setActiveTab('presencial')}
          className={`min-h-[34px] px-2 rounded-[7px] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'presencial'
              ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
              : 'text-[#6B4D3E] hover:text-[#2D1C15]'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <span className="truncate">Presencial Perto</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'regras'}
          onClick={() => setActiveTab('regras')}
          className={`min-h-[34px] px-2 rounded-[7px] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'regras'
              ? 'bg-[#FFFFFF] text-[#2D1C15] border border-[#2D1C15]/12 shadow-2xs'
              : 'text-[#6B4D3E] hover:text-[#2D1C15]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
          <span className="truncate">5 Regras de Ouro</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'online' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {ONLINE_CHANNELS.map((item) => (
            <div
              key={item.name}
              className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/10 p-3 space-y-1.5"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#3E482A]">
                {item.category}
              </p>
              <p className="text-[13px] font-semibold text-[#2D1C15] leading-snug">
                {item.name}
              </p>
              <p className="text-[12px] text-[#4F362B] leading-relaxed">
                {item.summary}
              </p>
              <p className="text-[11.5px] text-[#6B4D3E] pt-1 border-t border-[#2D1C15]/6 leading-snug">
                {item.tip}
              </p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'presencial' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {IN_PERSON_HUBS.map((hub) => (
            <div
              key={hub.name}
              className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/10 p-3 space-y-1.5"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#3E482A]">
                {hub.distance}
              </p>
              <p className="text-[13px] font-semibold text-[#2D1C15] leading-snug">
                {hub.name}
              </p>
              <p className="text-[12px] text-[#4F362B] leading-relaxed">
                {hub.bestFor}
              </p>
              <p className="text-[11.5px] text-[#6B4D3E] pt-1 border-t border-[#2D1C15]/6 leading-snug">
                {hub.advice}
              </p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'regras' && (
        <div className="divide-y divide-[#2D1C15]/8 rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/10 px-3.5 py-1">
          {GOLDEN_RULES.map((rule) => (
            <div key={rule.num} className="py-2.5 flex items-start gap-3">
              <span className="font-price tabular-nums text-[11px] font-semibold text-[#6B4D3E]/70 pt-0.5 shrink-0">
                {rule.num}
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="text-[13px] font-semibold text-[#2D1C15] leading-snug">
                  {rule.title}
                </p>
                <p className="text-[12px] text-[#4F362B] leading-relaxed">
                  {rule.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Practical Footer Actions: Offline Downloads + Copy WhatsApp Quote List */}
      <div className="pt-2.5 border-t border-[#2D1C15]/8 space-y-2.5">
        <p className="text-[11.5px] text-[#6B4D3E] leading-snug">
          Baixe o guia completo para consultar fora do app ou copie a lista de cotação PJ para enviar no WhatsApp a 3 distribuidores.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleDownloadGuideHtml}
            className="min-h-[38px] px-3 rounded-[7px] bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#2D1C15]/14 text-[#2D1C15] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
            <span>Baixar Guia (.html)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadGuideWord}
            className="min-h-[38px] px-3 rounded-[7px] bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#2D1C15]/14 text-[#2D1C15] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
          >
            <FileDown className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
            <span>Baixar Word (.doc)</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyQuoteList()}
            className="min-h-[38px] px-3 rounded-[7px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
          >
            {copiedQuote ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#F0B41E] shrink-0" />
                <span>Lista Copiada</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Copiar Cotação PJ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
