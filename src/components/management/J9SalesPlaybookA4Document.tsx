import React, { useState } from 'react';
import { Check, Copy, FileDown, Printer, Type } from 'lucide-react';
import { J9TekBrandLogo } from '../J9TekBrandLogo';
import {
  J9_APPROACH_SCRIPTS,
  J9_BEFORE_AFTER_ROWS,
  J9_CLOSING_CHECKLIST,
  J9_COMMERCIAL_TIERS,
  J9_CORE_PILLARS,
  J9_DIAGNOSTIC_QUESTIONS,
  J9_ECOSYSTEM_MODULES,
  J9_JOURNEY_ESSAY,
  J9_OBJECTIONS_MAP,
  J9_POSITIONING_MANIFESTO,
  J9_PRICING_BANDS,
  J9_PROFIT_LEVERS,
  J9_SALES_META,
  J9_SEGMENT_ADAPTATIONS,
  buildJ9SalesPlaybookMarkdown,
} from '../../data/j9SalesPlaybookA4';
import {
  J9SalesPrintScope,
  downloadJ9SalesPlaybookWordDoc,
  printJ9SalesPlaybookA4Pdf,
} from '../../utils/j9SalesPlaybookA4Exporter';

export const J9SalesPlaybookA4Document: React.FC = () => {
  const [scope, setScope] = useState<J9SalesPrintScope>('all');
  const [largeReading, setLargeReading] = useState(false);
  const [copied, setCopied] = useState(false);

  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const showClient = scope === 'all' || scope === 'client';
  const showTraining = scope === 'all' || scope === 'training';
  const totalPages = scope === 'all' ? 7 : scope === 'client' ? 4 : 3;
  const trainingStart = scope === 'all' ? 5 : 1;

  const bodySize = largeReading ? 'text-[15px] sm:text-[16px] leading-[1.8]' : 'text-[13px] sm:text-[14px] leading-[1.72]';
  const subSize = largeReading ? 'text-[13.5px] leading-[1.68]' : 'text-[12px] sm:text-[12.5px] leading-[1.62]';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildJ9SalesPlaybookMarkdown(scope));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="font-calm-ui w-full space-y-6 text-[#1C1917]">
      {/* Scandinavian Minimalist Action Bar */}
      <div className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-[#6B6258]">
              {J9_SALES_META.documentCode} · {J9_SALES_META.brand}
            </p>
            <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#1C1917] leading-snug">
              Dissertação Comercial &amp; Treinamento de Vendas (A4 Escandinavo)
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed max-w-3xl">
              Parte I (4 págs): apresentação executiva para enviar ou imprimir para restaurantes, marcas de alimentos e lojas de produtos. Parte II (3 págs): manual privado de posicionamento, roteiros, objeções e precificação.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLargeReading((v) => !v)}
            className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              largeReading
                ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF8F4]'
                : 'bg-[#FAF8F4] border-[#DDD6C7] text-[#292524] hover:bg-[#F1ECE1]'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>{largeReading ? 'Leitura Ampliada' : 'Leitura Padrão'}</span>
          </button>
        </div>

        {/* 3-Way Scope Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'client', label: 'Parte I · Apresentação Cliente (4 págs)' },
              { id: 'training', label: 'Parte II · Treinamento Vendas (3 págs)' },
              { id: 'all', label: 'Kit Completo (7 págs)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                scope === item.id
                  ? 'bg-[#1C1917] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] text-[#292524] hover:bg-[#EFEAE0] border border-[#E2DCCE]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 3 Export Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#EFEAE0]">
          <button
            type="button"
            onClick={() => printJ9SalesPlaybookA4Pdf(scope)}
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#3E482A] hover:bg-[#313A21] text-[#FAF8F4] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Imprimir / PDF A4 ({totalPages} págs)</span>
          </button>

          <button
            type="button"
            onClick={() => downloadJ9SalesPlaybookWordDoc(scope)}
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#FFFFFF] hover:bg-[#FAF8F4] border border-[#D4CCB9] text-[#1C1917] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <FileDown className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span>Baixar Word (.doc)</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#FAF8F4] hover:bg-[#EFEAE0] border border-[#E2DCCE] text-[#1C1917] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Texto Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#57534E] shrink-0" />
                <span>Copiar Texto</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* A4 Editorial Sheets Container */}
      <div className="max-w-[794px] mx-auto space-y-6">
        {showClient && (
          <>
            {/* FOLHA 1 — CAPA EDITORIAL & JORNADA */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-7 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5DFD3]">
                <J9TekBrandLogo variant="flat-light" layout="wordmark" className="h-7 w-auto" />
                <div className="text-right text-xs text-[#6B6258]">
                  <p>Parte I · Apresentação Comercial</p>
                  <p className="tabular-nums">Folha 01 de {String(totalPages).padStart(2, '0')} · {generatedDate}</p>
                </div>
              </header>

              <div className="space-y-4">
                <p className="text-xs font-medium text-[#3E482A]">
                  Alimentos, Delivery &amp; Lojas de Produtos
                </p>
                <h1 className="font-brand-logo text-2xl sm:text-[30px] font-bold text-[#1C1917] leading-[1.22] text-balance">
                  {J9_SALES_META.title}
                </h1>
                <p className={`${bodySize} text-[#44403C]`}>{J9_SALES_META.subtitle}</p>
                <p className="rounded-lg bg-[#FAF8F4] border border-[#E7E2D6] px-4 py-3.5 text-sm italic text-[#292524] leading-relaxed">
                  &ldquo;{J9_SALES_META.epigraph}&rdquo;
                </p>
              </div>

              <section className="space-y-3 pt-2 border-t border-[#EFEAE0]">
                <h2 className="font-brand-logo text-base sm:text-lg font-bold text-[#1C1917]">
                  01. Por que a nossa tecnologia funciona na vida real
                </h2>
                <p className={`${bodySize} text-[#292524]`}>{J9_JOURNEY_ESSAY.lead}</p>
                <p className={`${bodySize} text-[#292524]`}>{J9_JOURNEY_ESSAY.story}</p>
                <p className={`${bodySize} text-[#292524]`}>{J9_JOURNEY_ESSAY.conclusion}</p>
              </section>

              <section className="space-y-3 pt-2 border-t border-[#EFEAE0]">
                <h2 className="font-brand-logo text-base sm:text-lg font-bold text-[#1C1917]">
                  02. Os 4 pilares da transformação
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {J9_CORE_PILLARS.map((pillar) => (
                    <div
                      key={pillar.code}
                      className="rounded-lg border border-[#E7E2D6] bg-[#FAF8F4] p-4 space-y-1.5"
                    >
                      <p className="text-xs font-medium text-[#3E482A] tabular-nums">
                        {pillar.code} · {pillar.metric}
                      </p>
                      <h3 className="text-sm font-semibold text-[#1C1917]">{pillar.title}</h3>
                      <p className={`${subSize} text-[#44403C]`}>{pillar.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{J9_SALES_META.author} · {J9_SALES_META.brand}</span>
                <span className="tabular-nums">01 / {String(totalPages).padStart(2, '0')}</span>
              </footer>
            </article>

            {/* FOLHA 2 — ANTES × DEPOIS NA ROTINA */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span>O que melhora na rotina do dono e da equipe</span>
                <span className="tabular-nums">Folha 02 de {String(totalPages).padStart(2, '0')}</span>
              </header>

              <div className="space-y-2">
                <h2 className="font-brand-logo text-xl font-bold text-[#1C1917]">
                  03. Comparativo real: Antes × Depois da plataforma
                </h2>
                <p className={`${bodySize} text-[#57534E]`}>
                  Cada gargalo silencioso do balcão, do WhatsApp e do estoque vira um fluxo limpo, previsível e fácil de delegar.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#D6CFC0] text-[11px] font-semibold text-[#57534E]">
                      <th className="py-2.5 pr-3">Frente</th>
                      <th className="py-2.5 px-3">Antes (Manual / Apps)</th>
                      <th className="py-2.5 px-3">Depois (J9 tek)</th>
                      <th className="py-2.5 pl-3">Resultado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0]">
                    {J9_BEFORE_AFTER_ROWS.map((row) => (
                      <tr key={row.dimension} className="align-top">
                        <td className="py-3 pr-3 text-xs font-semibold text-[#1C1917] whitespace-nowrap">
                          {row.dimension}
                        </td>
                        <td className={`py-3 px-3 ${subSize} text-[#6B6258]`}>{row.before}</td>
                        <td className={`py-3 px-3 ${subSize} text-[#3E482A]`}>{row.after}</td>
                        <td className={`py-3 pl-3 ${subSize} font-medium text-[#1C1917]`}>
                          {row.impact}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{J9_SALES_META.brand}</span>
                <span className="tabular-nums">02 / {String(totalPages).padStart(2, '0')}</span>
              </footer>
            </article>

            {/* FOLHA 3 — MATEMÁTICA DO LUCRO & CORTE DE RISCOS */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span>Lucro preservado, ticket médio e corte de erros</span>
                <span className="tabular-nums">Folha 03 de {String(totalPages).padStart(2, '0')}</span>
              </header>

              <div className="space-y-2">
                <h2 className="font-brand-logo text-xl font-bold text-[#1C1917]">
                  04. Matemática transparente do retorno financeiro
                </h2>
                <p className={`${bodySize} text-[#57534E]`}>
                  Um aplicativo próprio não é custo de vitrine — é um equipamento de proteção de margem que se paga com economia de taxas e redução de retrabalho.
                </p>
              </div>

              <div className="space-y-3.5">
                {J9_PROFIT_LEVERS.map((lever) => (
                  <div
                    key={lever.title}
                    className="rounded-lg border border-[#E7E2D6] bg-[#FAF8F4] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#1C1917]">{lever.title}</h3>
                      <span className="text-xs font-semibold text-[#3E482A] tabular-nums">
                        {lever.range}
                      </span>
                    </div>
                    <p className={`${subSize} text-[#44403C]`}>{lever.explanation}</p>
                    <p className={`${subSize} text-[#292524] pt-1.5 border-t border-[#E7E2D6]`}>
                      <strong>Exemplo prático:</strong> {lever.example}
                    </p>
                  </div>
                ))}
              </div>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{J9_SALES_META.brand}</span>
                <span className="tabular-nums">03 / {String(totalPages).padStart(2, '0')}</span>
              </footer>
            </article>

            {/* FOLHA 4 — ECOSSISTEMA MODULAR & FORMATOS */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span>Alimentos, Delivery &amp; Lojas de Produtos</span>
                <span className="tabular-nums">Folha 04 de {String(totalPages).padStart(2, '0')}</span>
              </header>

              <section className="space-y-3">
                <h2 className="font-brand-logo text-xl font-bold text-[#1C1917]">
                  05. Ecossistema modular sob medida
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {J9_ECOSYSTEM_MODULES.map((mod) => (
                    <div
                      key={mod.code}
                      className="rounded-lg border border-[#E7E2D6] bg-[#FAF8F4] p-3.5 space-y-1.5"
                    >
                      <p className="text-[11px] font-semibold text-[#3E482A]">{mod.code}</p>
                      <h3 className="text-sm font-semibold text-[#1C1917]">{mod.title}</h3>
                      <p className={`${subSize} text-[#44403C]`}>
                        <strong>Alimentos:</strong> {mod.forFood}
                      </p>
                      <p className={`${subSize} text-[#44403C]`}>
                        <strong>Lojas:</strong> {mod.forRetail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3 pt-2 border-t border-[#EFEAE0]">
                <h2 className="font-brand-logo text-base sm:text-lg font-bold text-[#1C1917]">
                  06. Adaptação por segmento
                </h2>
                <div className="divide-y divide-[#EFEAE0] border-y border-[#EFEAE0]">
                  {J9_SEGMENT_ADAPTATIONS.map((seg) => (
                    <div key={seg.segment} className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-4">
                        <p className="text-xs font-semibold text-[#1C1917]">{seg.segment}</p>
                        <p className="text-[11px] text-[#6B6258]">{seg.examples}</p>
                      </div>
                      <p className={`sm:col-span-5 ${subSize} text-[#44403C]`}>{seg.coreGain}</p>
                      <p className={`sm:col-span-3 ${subSize} text-[#3E482A]`}>{seg.keyModules}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3 pt-2 border-t border-[#EFEAE0]">
                <h2 className="font-brand-logo text-base sm:text-lg font-bold text-[#1C1917]">
                  07. Formatos transparentes de parceria
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {J9_COMMERCIAL_TIERS.map((tier) => (
                    <div
                      key={tier.code}
                      className="rounded-lg border border-[#E7E2D6] bg-[#FAF8F4] p-3.5 space-y-1.5"
                    >
                      <p className="text-[11px] font-semibold text-[#9A7422]">{tier.code}</p>
                      <h3 className="text-xs font-bold text-[#1C1917] leading-snug">{tier.name}</h3>
                      <p className="text-[11px] text-[#57534E] leading-relaxed">{tier.structure}</p>
                      <p className="text-[11px] text-[#3E482A] leading-relaxed">{tier.whyItWorks}</p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{J9_SALES_META.author} · {J9_SALES_META.role}</span>
                <span className="tabular-nums">04 / {String(totalPages).padStart(2, '0')}</span>
              </footer>
            </article>
          </>
        )}

        {showTraining && (
          <>
            {/* FOLHA 5 — TREINAMENTO PRIVADO: POSICIONAMENTO & ROTEIROS */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span>Parte II · Treinamento Privado de Vendas ({J9_SALES_META.brand})</span>
                <span className="tabular-nums">
                  Folha {String(trainingStart).padStart(2, '0')} de {String(totalPages).padStart(2, '0')}
                </span>
              </header>

              <div className="space-y-3">
                <p className="text-xs font-medium text-[#9A7422]">Uso interno do fundador</p>
                <h2 className="font-brand-logo text-xl sm:text-2xl font-bold text-[#1C1917]">
                  01. Posicionamento, Pitch de 20s &amp; Roteiros
                </h2>
                <div className="rounded-lg border border-[#E7E2D6] bg-[#FAF8F4] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#3E482A]">Regra de ouro</p>
                  <p className={`${bodySize} text-[#1C1917]`}>{J9_POSITIONING_MANIFESTO.goldenRule}</p>
                </div>
                <div className="rounded-lg border border-[#E7E2D6] bg-[#FFFFFF] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#9A7422]">Pitch de 20 segundos</p>
                  <p className={`${bodySize} italic text-[#292524]`}>
                    {J9_POSITIONING_MANIFESTO.identityPitch}
                  </p>
                  <p className={`${subSize} text-[#57534E] pt-2 border-t border-[#EFEAE0]`}>
                    <strong>Prova viva no bolso:</strong> {J9_POSITIONING_MANIFESTO.proofAsset}
                  </p>
                </div>
              </div>

              <section className="space-y-3 pt-2 border-t border-[#EFEAE0]">
                <h3 className="font-brand-logo text-base font-bold text-[#1C1917]">
                  02. Roteiros prontos de abordagem
                </h3>
                <div className="space-y-3">
                  {J9_APPROACH_SCRIPTS.map((script) => (
                    <div
                      key={script.channel}
                      className="rounded-lg border border-[#E7E2D6] bg-[#FAF8F4] p-4 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#1C1917]">{script.channel}</h4>
                        <span className="text-[11px] text-[#6B6258]">{script.situation}</span>
                      </div>
                      <p className={`${subSize} text-[#292524]`}>{script.script}</p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>Treinamento Privado · {J9_SALES_META.author}</span>
                <span className="tabular-nums">
                  {String(trainingStart).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                </span>
              </footer>
            </article>

            {/* FOLHA 6 — PERGUNTAS CIRÚRGICAS & OBJEÇÕES */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span>Diagnóstico &amp; Quebra Serena de Objeções</span>
                <span className="tabular-nums">
                  Folha {String(trainingStart + 1).padStart(2, '0')} de {String(totalPages).padStart(2, '0')}
                </span>
              </header>

              <section className="space-y-3">
                <h2 className="font-brand-logo text-lg font-bold text-[#1C1917]">
                  03. As 6 perguntas cirúrgicas de diagnóstico
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {J9_DIAGNOSTIC_QUESTIONS.map((q) => (
                    <div
                      key={q.number}
                      className="rounded-lg border border-[#E7E2D6] bg-[#FAF8F4] p-3.5 space-y-1"
                    >
                      <p className="text-[11px] font-semibold text-[#3E482A] tabular-nums">
                        Pergunta {q.number}
                      </p>
                      <p className={`${subSize} font-medium text-[#1C1917]`}>&ldquo;{q.question}&rdquo;</p>
                      <p className="text-[11px] text-[#6B6258]">{q.purpose}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3 pt-2 border-t border-[#EFEAE0]">
                <h2 className="font-brand-logo text-lg font-bold text-[#1C1917]">
                  04. Respostas calmas para as 8 objeções mais comuns
                </h2>
                <div className="space-y-2.5">
                  {J9_OBJECTIONS_MAP.map((obj) => (
                    <div
                      key={obj.objection}
                      className="rounded-lg border border-[#E7E2D6] bg-[#FFFFFF] p-3.5 space-y-1.5"
                    >
                      <p className="text-xs font-semibold text-[#1C1917]">{obj.objection}</p>
                      <p className="text-[11px] text-[#9A7422]">
                        Medo real por trás: {obj.hiddenConcern}
                      </p>
                      <p className={`${subSize} text-[#292524]`}>{obj.calmResponse}</p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>Treinamento Privado · {J9_SALES_META.brand}</span>
                <span className="tabular-nums">
                  {String(trainingStart + 1).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                </span>
              </footer>
            </article>

            {/* FOLHA 7 — PRECIFICAÇÃO & CHECKLIST DE FECHAMENTO */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span>Precificação Estratégica &amp; Fechamento</span>
                <span className="tabular-nums">
                  Folha {String(trainingStart + 2).padStart(2, '0')} de {String(totalPages).padStart(2, '0')}
                </span>
              </header>

              <section className="space-y-3">
                <h2 className="font-brand-logo text-lg font-bold text-[#1C1917]">
                  05. Faixas de preço &amp; ancoragem diária
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#D6CFC0] text-[11px] font-semibold text-[#57534E]">
                        <th className="py-2.5 pr-3">Porte</th>
                        <th className="py-2.5 px-3">Implantação</th>
                        <th className="py-2.5 px-3">Mensalidade</th>
                        <th className="py-2.5 pl-3">Âncora Diária</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {J9_PRICING_BANDS.map((band) => (
                        <tr key={band.tier} className="align-top">
                          <td className="py-3 pr-3">
                            <p className="text-xs font-semibold text-[#1C1917]">{band.tier}</p>
                            <p className="text-[11px] text-[#6B6258]">{band.clientType}</p>
                          </td>
                          <td className="py-3 px-3 text-xs text-[#292524] tabular-nums whitespace-nowrap">
                            {band.setupRange}
                          </td>
                          <td className="py-3 px-3 text-xs font-semibold text-[#3E482A] tabular-nums whitespace-nowrap">
                            {band.monthlyRange}
                          </td>
                          <td className="py-3 pl-3 text-xs text-[#57534E]">{band.dailyAnchor}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-3 pt-2 border-t border-[#EFEAE0]">
                <h2 className="font-brand-logo text-lg font-bold text-[#1C1917]">
                  06. Checklist de reunião, fechamento e indicações
                </h2>
                <ol className="space-y-2.5">
                  {J9_CLOSING_CHECKLIST.map((item, idx) => (
                    <li
                      key={item}
                      className="rounded-lg border border-[#E7E2D6] bg-[#FAF8F4] px-4 py-3 flex items-start gap-3"
                    >
                      <span className="text-xs font-semibold text-[#3E482A] tabular-nums pt-0.5">
                        0{idx + 1}.
                      </span>
                      <span className={`${subSize} text-[#292524]`}>{item}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{J9_SALES_META.author} · {J9_SALES_META.brand}</span>
                <span className="tabular-nums">
                  {String(trainingStart + 2).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                </span>
              </footer>
            </article>
          </>
        )}
      </div>
    </div>
  );
};
