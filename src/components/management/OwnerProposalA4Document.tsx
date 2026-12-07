import React, { useState } from 'react';
import { Check, Copy, FileDown, Printer } from 'lucide-react';
import { J9TekBrandLogo } from '../J9TekBrandLogo';
import {
  OWNER_PROPOSAL_META,
  PROPOSAL_AWARENESS_PILLARS,
  PROPOSAL_CLOSING_INVITE,
  PROPOSAL_COLLECTIVE_INTRO,
  PROPOSAL_COLLECTIVE_PILLARS,
  PROPOSAL_COMPARISON_ROWS,
  PROPOSAL_COVENANT_BLESSING,
  PROPOSAL_CREATOR_STORY,
  PROPOSAL_ECOSYSTEM_ITEMS,
  PROPOSAL_IP_NOTE,
  PROPOSAL_LIGHT_MERIT_NOTE,
  PROPOSAL_RECOGNITION_OPTIONS,
  PROPOSAL_SEASONAL_ENGINEERING_ROWS,
  PROPOSAL_SEASONAL_ENGINEERING_SUMMARY,
  PROPOSAL_VALUATION_ROWS,
  buildOwnerProposalMarkdown,
} from '../../data/ownerProposalA4';
import {
  ProposalPrintScope,
  downloadOwnerProposalWordDoc,
  printOwnerProposalA4Pdf,
} from '../../utils/ownerProposalA4Exporter';

const HarmonyEmblem: React.FC<{ className?: string }> = ({
  className = 'h-4 w-4 shrink-0',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="#B8871B"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1L12 3z" />
  </svg>
);

interface OwnerProposalA4DocumentProps {
  compact?: boolean;
}

export const OwnerProposalA4Document: React.FC<OwnerProposalA4DocumentProps> = ({
  compact = false,
}) => {
  const [viewScope, setViewScope] = useState<ProposalPrintScope>('all');
  const [copied, setCopied] = useState(false);

  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const showAwareness = viewScope === 'all' || viewScope === 'awareness';
  const showValues = viewScope === 'all' || viewScope === 'values';
  const totalPages = viewScope === 'all' ? 5 : viewScope === 'awareness' ? 3 : 2;
  const valuesStartPage = viewScope === 'all' ? 4 : 1;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        buildOwnerProposalMarkdown(viewScope !== 'awareness')
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored silently if clipboard is unavailable
    }
  };

  return (
    <div className="font-calm-ui w-full space-y-5 text-[#2D1C15]">
      {/* Symmetrical Action Bar + Clean Part Switcher */}
      <div className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-5 space-y-3.5">
        <div className="min-w-0">
          <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15] leading-snug">
            Apresentação e Boas Vindas &amp; Frutos e Importância (A4)
          </h3>
          <p className="text-xs sm:text-sm text-[#5C473C] mt-0.5 leading-relaxed">
            Parte I (3 págs): apresentação, boas-vindas e reconhecimento coletivo. Parte II (2 págs): frutos e importância com engenharia sazonal de lucro (%), prazo e acordo de parceria.
          </p>
        </div>

        {/* Part Filter Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setViewScope('awareness')}
            className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              viewScope === 'awareness'
                ? 'bg-[#2D1C15] text-[#FAF6EA]'
                : 'bg-[#F5F2EA] text-[#2D1C15] hover:bg-[#EAE5DA] border border-[#E0D9CA]'
            }`}
          >
            Parte I · Apresentação e Boas Vindas (3 págs)
          </button>
          <button
            type="button"
            onClick={() => setViewScope('values')}
            className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              viewScope === 'values'
                ? 'bg-[#2D1C15] text-[#FAF6EA]'
                : 'bg-[#F5F2EA] text-[#2D1C15] hover:bg-[#EAE5DA] border border-[#E0D9CA]'
            }`}
          >
            Parte II · Frutos e Importância (2 págs)
          </button>
          <button
            type="button"
            onClick={() => setViewScope('all')}
            className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              viewScope === 'all'
                ? 'bg-[#2D1C15] text-[#FAF6EA]'
                : 'bg-[#F5F2EA] text-[#2D1C15] hover:bg-[#EAE5DA] border border-[#E0D9CA]'
            }`}
          >
            Kit Completo (5 págs)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 border-t border-[#EFEAE0]">
          <button
            type="button"
            onClick={() => printOwnerProposalA4Pdf(viewScope)}
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#3E482A] hover:bg-[#313A21] text-[#FAF6EA] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>
              {viewScope === 'awareness'
                ? 'PDF · Apresentação e Boas Vindas'
                : viewScope === 'values'
                  ? 'PDF · Frutos e Importância'
                  : 'Imprimir / Salvar PDF A4'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => downloadOwnerProposalWordDoc(viewScope !== 'awareness')}
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#FFFFFF] hover:bg-[#FAF6EA] border border-[#D4CCB9] text-[#2D1C15] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <FileDown className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span>Baixar Word (.doc)</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#F5F2EA] hover:bg-[#ECE7DC] border border-[#E2DCCE] text-[#2D1C15] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Texto copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#5C473C] shrink-0" />
                <span>Copiar texto</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* A4 Editorial Sheets Container */}
      <div
        className={`mx-auto max-w-[794px] space-y-6 ${
          compact ? 'pb-2' : 'pb-6'
        }`}
      >
        {showAwareness && (
          <>
            {/* PÁGINA 1: RECONHECIMENTO INDIVIDUAL & COLETIVO */}
            <article className="rounded-xl border border-[#DFD8CA] bg-[#FFFFFF] p-5 sm:p-10 space-y-5">
              <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#3E482A]">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={OWNER_PROPOSAL_META.sealLogoPath}
                    alt="Selo oficial Farofa Suburbana"
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <h1 className="font-brand-logo text-xl sm:text-2xl font-black text-[#2D1C15] leading-tight">
                      {OWNER_PROPOSAL_META.brandName}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#5C473C] mt-0.5">
                      Apresentação e Boas Vindas · Reconhecimento Coletivo
                    </p>
                  </div>
                </div>
                <div className="w-24 sm:w-28 shrink-0 opacity-90">
                  <J9TekBrandLogo
                    variant="flat-light"
                    layout="wordmark"
                    className="w-full h-auto"
                  />
                </div>
              </header>

              <div className="flex items-center justify-center gap-2.5 py-2.5 px-3 border-y border-[#E4D9BF] bg-[#FFFFFF] text-center">
                <HarmonyEmblem className="h-4 w-4 shrink-0" />
                <p className="text-xs sm:text-[13px] text-[#4A382E] leading-relaxed">
                  {OWNER_PROPOSAL_META.consecrationEpigraph}
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#3E482A]">
                  {OWNER_PROPOSAL_META.editorialKicker}
                </div>
                <h2 className="font-brand-logo text-lg sm:text-[22px] font-black text-[#2D1C15] leading-snug">
                  {OWNER_PROPOSAL_META.title}
                </h2>
                <p className="text-sm text-[#5C473C] leading-relaxed">
                  {OWNER_PROPOSAL_META.subtitle}
                </p>
                <p className="text-sm sm:text-[15px] text-[#3A2A22] leading-[1.66] pt-1">
                  {PROPOSAL_COLLECTIVE_INTRO.lead}
                </p>
                <blockquote className="rounded-r-lg border-l-[3px] border-[#3E482A] bg-[#FAF6EA] px-4 py-3 text-sm text-[#2D1C15] italic leading-relaxed">
                  {PROPOSAL_COLLECTIVE_INTRO.equalityNote}
                </blockquote>
              </div>

              <section className="space-y-3">
                <h3 className="font-brand-logo text-base font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  Quem faz o Farofa Suburbana acontecer — em pé de igualdade
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {PROPOSAL_COLLECTIVE_PILLARS.map((pillar, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#E7E1D5] border-t-2 border-t-[#3E482A] bg-[#FDFCF9] p-3.5 space-y-1"
                    >
                      <div className="text-[11px] font-semibold text-[#3E482A]">
                        {pillar.role}
                      </div>
                      <div className="text-sm font-semibold text-[#2D1C15]">
                        <span className="text-[#3E482A] mr-1.5">{pillar.symbol}</span>
                        {pillar.title}
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#4A382E] leading-relaxed">
                        {pillar.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EAE4D7] flex items-center justify-between text-xs text-[#7A695E]">
                <span>
                  {OWNER_PROPOSAL_META.brandName} · Apresentação e Boas Vindas ·{' '}
                  {generatedDate}
                </span>
                <span className="tabular-nums">Página 1 de {totalPages}</span>
              </footer>
            </article>

            {/* PÁGINA 2: OLHAR CLÍNICO, ECOSSISTEMA & ANTES x DEPOIS */}
            <article className="rounded-xl border border-[#DFD8CA] bg-[#FFFFFF] p-5 sm:p-10 space-y-5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#E5DFD3] text-xs text-[#6B574B]">
                <span className="font-brand-logo font-bold text-[#2D1C15]">
                  {OWNER_PROPOSAL_META.brandName}
                </span>
                <span>Vivência Prática, Ecossistema &amp; Fluidez Operacional</span>
              </div>

              <section className="space-y-2.5">
                <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  O olhar clínico e orgânico de quem viveu a rotina por dentro
                </h3>
                <p className="text-sm text-[#3A2A22] leading-[1.66]">
                  {PROPOSAL_CREATOR_STORY.intro}
                </p>
                <p className="text-sm text-[#3A2A22] leading-[1.66]">
                  {PROPOSAL_CREATOR_STORY.bridge}
                </p>
              </section>

              <section className="space-y-3">
                <h3 className="font-brand-logo text-base font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  O que foi construído sob medida para potencializar a equipe
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PROPOSAL_ECOSYSTEM_ITEMS.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#E7E1D5] bg-[#FDFCF9] p-3.5 space-y-1"
                    >
                      <div className="text-sm font-semibold text-[#2D1C15]">
                        <span className="text-[#3E482A] mr-1.5">{item.symbol}</span>
                        {item.title}
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#4F3D33] leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3 pt-1">
                <h3 className="font-brand-logo text-base font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  Antes × Depois na rotina da casa
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs sm:text-[13px] leading-relaxed">
                    <thead>
                      <tr className="bg-[#FAF6EA] border-y border-[#D6CEBE] text-[#2D1C15]">
                        <th className="py-2.5 px-3 font-semibold">Frente da rotina</th>
                        <th className="py-2.5 px-3 font-semibold">Antes (manual)</th>
                        <th className="py-2.5 px-3 font-semibold">Com a plataforma</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PROPOSAL_COMPARISON_ROWS.map((row, idx) => (
                        <tr key={idx} className="border-b border-[#ECE7DC] align-top">
                          <td className="py-2.5 px-3 font-semibold text-[#2D1C15]">
                            {row.area}
                          </td>
                          <td className="py-2.5 px-3 text-[#6B574B]">{row.before}</td>
                          <td className="py-2.5 px-3 text-[#2A351B] font-medium">
                            {row.after}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EAE4D7] flex items-center justify-between text-xs text-[#7A695E]">
                <span>
                  {OWNER_PROPOSAL_META.developerBrand} · {OWNER_PROPOSAL_META.senderName}
                </span>
                <span className="tabular-nums">Página 2 de {totalPages}</span>
              </footer>
            </article>

            {/* PÁGINA 3: TEMPO DEVOLVIDO & MÉRITO LEVE (SEM PREÇOS) */}
            <article className="rounded-xl border border-[#DFD8CA] bg-[#FFFFFF] p-5 sm:p-10 space-y-5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#E5DFD3] text-xs text-[#6B574B]">
                <span className="font-brand-logo font-bold text-[#2D1C15]">
                  {OWNER_PROPOSAL_META.brandName}
                </span>
                <span>Tempo Devolvido, Harmonia &amp; Mérito Coletivo</span>
              </div>

              <section className="space-y-3">
                <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  O que a plataforma devolve para a casa e para quem lidera
                </h3>
                <p className="text-sm text-[#4A382E] leading-relaxed">
                  Quando o trabalho repetitivo sai das costas da liderança e passa a rodar com fluidez, toda a casa ganha: a cozinha trabalha com calma, as entregas seguem sincronizadas, o cliente recebe um atendimento impecável e sobra fôlego para viver, criar e expandir novos horizontes.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {PROPOSAL_AWARENESS_PILLARS.map((pillar, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#E5DFD3] bg-[#FDFCF9] p-4 space-y-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-[#3E482A]">
                          {pillar.symbol}
                        </span>
                        <span className="text-sm font-semibold text-[#2D1C15]">
                          {pillar.label}
                        </span>
                      </div>
                      <div className="font-brand-logo text-lg font-black text-[#3E482A] tabular-nums">
                        {pillar.metric}
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#4A382E] leading-relaxed">
                        {pillar.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Light, discreet, slightly humorous merit reflection — zero prices */}
              <div className="rounded-lg border border-[#DFD3B4] border-t-2 border-t-[#B8871B] bg-[#FFFFFF] p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 font-brand-logo text-base font-bold text-[#2D1C15]">
                  <HarmonyEmblem className="h-4 w-4 shrink-0" />
                  <span>{PROPOSAL_LIGHT_MERIT_NOTE.title}</span>
                </div>
                <p className="text-sm text-[#3A2A22] leading-[1.66]">
                  {PROPOSAL_LIGHT_MERIT_NOTE.body}
                </p>
                <p className="rounded-lg bg-[#FAF6EA] px-4 py-3 text-xs sm:text-sm text-[#2D1C15] italic leading-relaxed">
                  {PROPOSAL_LIGHT_MERIT_NOTE.humorousClosing}
                </p>
              </div>

              <div className="rounded-r-lg border-l-[3px] border-[#3E482A] bg-[#FAF6EA] px-4 py-3 text-xs sm:text-sm text-[#2D1C15] leading-relaxed">
                <strong>✦ Convite sereno:</strong> {PROPOSAL_CLOSING_INVITE}
              </div>

              <footer className="pt-4 border-t border-[#EAE4D7] flex flex-wrap items-center justify-between gap-3 text-xs text-[#7A695E]">
                <div className="w-20 opacity-80">
                  <J9TekBrandLogo
                    variant="flat-light"
                    layout="wordmark"
                    className="w-full h-auto"
                  />
                </div>
                <span className="tabular-nums">
                  Apresentação e Boas Vindas · Página 3 de {totalPages}
                </span>
              </footer>
            </article>
          </>
        )}

        {showValues && (
          <>
            {/* FOLHA SEPARADA 1: FRUTOS E IMPORTÂNCIA — ENGENHARIA SAZONAL & ROYALTIES */}
            <article className="rounded-xl border border-[#D4CCB9] bg-[#FFFFFF] p-5 sm:p-10 space-y-5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#E5DFD3] text-xs text-[#6B574B]">
                <span className="font-brand-logo font-bold text-[#2D1C15]">
                  Parte II · Frutos e Importância (Engenharia Sazonal &amp; Mérito)
                </span>
                <span>
                  {OWNER_PROPOSAL_META.brandName} · {OWNER_PROPOSAL_META.developerBrand}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-lg border border-[#E8DFC8] bg-[#FAF6EA] p-4">
                <div>
                  <div className="text-xs font-medium text-[#6B574B]">Para</div>
                  <div className="text-sm font-semibold text-[#2D1C15] mt-0.5">
                    {OWNER_PROPOSAL_META.recipientName}
                  </div>
                  <div className="text-xs text-[#5C473C]">
                    {OWNER_PROPOSAL_META.recipientRole}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-[#6B574B]">De</div>
                  <div className="text-sm font-semibold text-[#2D1C15] mt-0.5">
                    {OWNER_PROPOSAL_META.senderName}
                  </div>
                  <div className="text-xs text-[#5C473C]">
                    {OWNER_PROPOSAL_META.senderRole}
                  </div>
                </div>
              </div>

              {/* Engenharia Sazonal: Lucro Estimado (%) & Prazo */}
              <section className="space-y-3">
                <h3 className="font-brand-logo text-base font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  Engenharia Sazonal — Estimativa de Lucro (%) e Prazos Reais
                </h3>
                <p className="text-xs sm:text-[13px] text-[#4A382E] leading-relaxed">
                  {PROPOSAL_SEASONAL_ENGINEERING_SUMMARY.note}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-[#E5DFD3] bg-[#FDFCF9] p-3">
                    <div className="text-[11px] font-medium text-[#6B574B]">
                      Lucro Líquido Estimado
                    </div>
                    <div className="font-brand-logo text-base font-black text-[#3E482A] tabular-nums mt-0.5">
                      26% a 34%
                    </div>
                    <p className="text-[11px] text-[#5C473C] mt-0.5 leading-snug">
                      vs. 18%–22% sem canal próprio (0% taxa + FAROFA SUB + sucos)
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E5DFD3] bg-[#FDFCF9] p-3">
                    <div className="text-[11px] font-medium text-[#6B574B]">
                      Base Atual (Jacarezinho)
                    </div>
                    <div className="font-brand-logo text-base font-black text-[#2D1C15] tabular-nums mt-0.5">
                      35 a 45 ped/dia
                    </div>
                    <p className="text-[11px] text-[#5C473C] mt-0.5 leading-snug">
                      ~910 a 1.170 pedidos/mês · ticket R$ 34 a R$ 38
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#DFD3B4] bg-[#FAF6EA] p-3">
                    <div className="text-[11px] font-medium text-[#6B574B]">
                      Horizonte de Retorno
                    </div>
                    <div className="font-brand-logo text-base font-black text-[#3E482A] tabular-nums mt-0.5">
                      30 a 60 dias
                    </div>
                    <p className="text-[11px] text-[#4A382E] mt-0.5 leading-snug">
                      90–180 dias para custear uniformes, copos e plano de carreira
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs leading-relaxed">
                    <thead>
                      <tr className="bg-[#FAF6EA] border-y border-[#D6CEBE] text-[#2D1C15]">
                        <th className="py-2 px-2.5 font-semibold">Época &amp; Feriados (RJ)</th>
                        <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Lucro Est.</th>
                        <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Prazo</th>
                        <th className="py-2 px-2.5 font-semibold">Efeito no Caixa &amp; Carreira</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PROPOSAL_SEASONAL_ENGINEERING_ROWS.map((row, idx) => (
                        <tr key={idx} className="border-b border-[#ECE7DC] align-top">
                          <td className="py-2 px-2.5">
                            <div className="font-semibold text-[#2D1C15]">{row.period}</div>
                            <div className="text-[11px] text-[#6B574B]">{row.drivers}</div>
                          </td>
                          <td className="py-2 px-2.5 font-semibold text-[#3E482A] whitespace-nowrap tabular-nums">
                            {row.estimatedProfitPct}
                          </td>
                          <td className="py-2 px-2.5 text-[#5C473C] whitespace-nowrap tabular-nums">
                            {row.horizon}
                          </td>
                          <td className="py-2 px-2.5 text-[#4A382E]">{row.operationalNote}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="font-brand-logo text-base font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  Importância do Ecossistema × Realidade da Casa
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs sm:text-[13px] leading-relaxed">
                    <thead>
                      <tr className="bg-[#FAF6EA] border-y border-[#D6CEBE] text-[#2D1C15]">
                        <th className="py-2.5 px-3 font-semibold">
                          Entrega equivalente de mercado
                        </th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                          Faixa de valor
                        </th>
                        <th className="py-2.5 px-3 font-semibold">Referência</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PROPOSAL_VALUATION_ROWS.map((row, idx) => (
                        <tr key={idx} className="border-b border-[#ECE7DC] align-top">
                          <td className="py-2.5 px-3 font-medium text-[#2D1C15]">
                            {row.item}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#3E482A] whitespace-nowrap tabular-nums">
                            {row.marketRange}
                          </td>
                          <td className="py-2.5 px-3 text-[#5C473C]">{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-lg border border-[#E5DAC0] bg-[#FAF6EA] p-4 text-xs sm:text-sm text-[#3A2A22] leading-relaxed">
                  <strong className="text-[#2D1C15]">
                    Transparência sobre minha realidade atual:
                  </strong>{' '}
                  hoje recebo{' '}
                  <strong className="text-[#2D1C15] tabular-nums">
                    {OWNER_PROPOSAL_META.currentWeeklyPay}
                  </strong>{' '}
                  ({OWNER_PROPOSAL_META.currentMonthlyApprox}) atuando nas entregas. Todo este sistema, a identidade visual, os crachás verificáveis, os uniformes e as ferramentas de gestão foram criados por iniciativa própria, pensando no crescimento coletivo do Farofa Suburbana.
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="font-brand-logo text-base font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  Quatro caminhos justos — incluindo participação por resultados (&ldquo;royalties&rdquo;)
                </h3>

                <div className="space-y-3">
                  {PROPOSAL_RECOGNITION_OPTIONS.map((opt, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#E4DDD0] border-l-[3px] border-l-[#3E482A] bg-[#FDFCF9] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-xs font-semibold text-[#3E482A]">
                          {opt.code}
                        </span>
                        <span className="text-sm sm:text-[15px] font-semibold text-[#2D1C15]">
                          {opt.title}
                        </span>
                        {opt.tag && (
                          <span className="text-xs text-[#6B574B]">· {opt.tag}</span>
                        )}
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#4A382E] leading-relaxed">
                        {opt.summary}
                      </p>
                      <div className="rounded-md bg-[#FAF6EA] px-3 py-2 text-xs sm:text-[13px] font-semibold text-[#2D1C15] tabular-nums">
                        {opt.values}
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#4F3D33] leading-relaxed">
                        <strong className="text-[#2D1C15]">Por que funciona:</strong>{' '}
                        {opt.benefit}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EAE4D7] flex items-center justify-between text-xs text-[#7A695E]">
                <span>Parte II · Frutos e Importância · {generatedDate}</span>
                <span className="tabular-nums">
                  Página {valuesStartPage} de {totalPages}
                </span>
              </footer>
            </article>

            {/* FOLHA SEPARADA 2: AUTORIA, FUNDAMENTO & ASSINATURAS */}
            <article className="rounded-xl border border-[#D4CCB9] bg-[#FFFFFF] p-5 sm:p-10 space-y-5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#E5DFD3] text-xs text-[#6B574B]">
                <span className="font-brand-logo font-bold text-[#2D1C15]">
                  Anexo Separado · Registro de Acordo
                </span>
                <span>
                  {OWNER_PROPOSAL_META.brandName} &amp; {OWNER_PROPOSAL_META.developerBrand}
                </span>
              </div>

              <section className="space-y-3">
                <h3 className="font-brand-logo text-base font-bold text-[#2D1C15] pb-2 border-b border-[#EAE4D7]">
                  <span className="text-[#3E482A] mr-1.5">◈</span>
                  Clareza sobre autoria e condição de casa-parceira
                </h3>
                <div className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 text-xs sm:text-sm text-[#4A382E] leading-relaxed">
                  {PROPOSAL_IP_NOTE}
                </div>

                <div className="rounded-lg border border-[#DFD3B4] border-t-2 border-t-[#B8871B] bg-[#FFFFFF] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-brand-logo text-sm font-bold text-[#2D1C15]">
                    <HarmonyEmblem className="h-4 w-4 shrink-0" />
                    <span>{PROPOSAL_COVENANT_BLESSING.title}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#4A382E] leading-relaxed">
                    {PROPOSAL_COVENANT_BLESSING.body}
                  </p>
                </div>

                <div className="rounded-r-lg border-l-[3px] border-[#3E482A] bg-[#FAF6EA] px-4 py-3 text-xs sm:text-sm text-[#2D1C15] leading-relaxed">
                  <strong>✦ Próximo passo sugerido:</strong> {PROPOSAL_CLOSING_INVITE}
                </div>
              </section>

              <div className="rounded-lg border border-[#E4DDD0] bg-[#FDFCF9] p-4 space-y-2.5 text-xs sm:text-sm text-[#4A382E]">
                <div className="font-semibold text-[#2D1C15]">
                  Registro simples da escolha combinada
                </div>
                <div>
                  Opção escolhida: &nbsp;☐ A (Royalties) &nbsp;&nbsp;☐ B (Fixo)
                  &nbsp;&nbsp;☐ C (Implantação) &nbsp;&nbsp;☐ D (Teste 30 dias)
                </div>
                <div className="text-[#6B574B] pt-1">
                  Data de início: ____ / ____ / ________
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
                <div className="border-t border-[#A89C90] pt-2">
                  <div className="text-sm font-semibold text-[#2D1C15]">
                    {OWNER_PROPOSAL_META.senderName}
                  </div>
                  <div className="text-xs text-[#6B574B]">
                    {OWNER_PROPOSAL_META.developerBrand}
                  </div>
                </div>
                <div className="border-t border-[#A89C90] pt-2">
                  <div className="text-sm font-semibold text-[#2D1C15]">
                    {OWNER_PROPOSAL_META.recipientName}
                  </div>
                  <div className="text-xs text-[#6B574B]">
                    {OWNER_PROPOSAL_META.recipientRole}
                  </div>
                </div>
              </div>

              <footer className="pt-4 border-t border-[#EAE4D7] flex flex-wrap items-center justify-between gap-3 text-xs text-[#7A695E]">
                <div className="w-20 opacity-80">
                  <J9TekBrandLogo
                    variant="flat-light"
                    layout="wordmark"
                    className="w-full h-auto"
                  />
                </div>
                <span>
                  {PROPOSAL_COVENANT_BLESSING.footerDedication} · Página{' '}
                  {valuesStartPage + 1} de {totalPages}
                </span>
              </footer>
            </article>
          </>
        )}
      </div>
    </div>
  );
};
