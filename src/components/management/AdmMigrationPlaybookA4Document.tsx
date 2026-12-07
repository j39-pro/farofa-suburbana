import React, { useMemo, useState } from 'react';
import { Check, Copy, FileDown, Printer, Type } from 'lucide-react';
import { StoreSettings } from '../../types/order';
import {
  ADM_BUSINESS_ADVANTAGES,
  ADM_DAILY_CONVERSION_HABITS,
  ADM_EXECUTION_CHECKLIST,
  ADM_MANUAL_VS_APP,
  ADM_MIGRATION_ROADMAP,
  ADM_PLAYBOOK_META,
  ADM_PROFIT_PROJECTIONS,
  AdmMigrationPrintScope,
  buildAdmConversionScripts,
  buildAdmMigrationPlaybookMarkdown,
} from '../../data/admMigrationPlaybookA4';
import {
  downloadAdmMigrationPlaybookWordDoc,
  printAdmMigrationPlaybookA4Pdf,
} from '../../utils/admMigrationPlaybookA4Exporter';

interface AdmMigrationPlaybookA4DocumentProps {
  storeSettings?: StoreSettings;
}

export const AdmMigrationPlaybookA4Document: React.FC<
  AdmMigrationPlaybookA4DocumentProps
> = ({ storeSettings }) => {
  const [scope, setScope] = useState<AdmMigrationPrintScope>('all');
  const [largeReading, setLargeReading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const storeName = storeSettings?.storeName || 'Farofa Suburbana';
  const scripts = useMemo(
    () => buildAdmConversionScripts(storeSettings),
    [storeSettings]
  );

  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const showBusiness = scope === 'all' || scope === 'business';
  const showMarketing = scope === 'all' || scope === 'marketing';
  const totalPages = scope === 'all' ? 4 : 2;
  const marketingStartPage = scope === 'all' ? 3 : 1;

  const bodySize = largeReading
    ? 'text-[15px] sm:text-[16px] leading-[1.8]'
    : 'text-[13px] sm:text-[14px] leading-[1.72]';
  const subSize = largeReading
    ? 'text-[13.5px] leading-[1.68]'
    : 'text-[12px] sm:text-[12.5px] leading-[1.6]';

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="font-calm-ui w-full space-y-5 text-[#1C1917]">
      {/* Scandinavian Minimalist Action Bar */}
      <div className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-[#6B6258]">
              {ADM_PLAYBOOK_META.documentCode} · {storeName}
            </p>
            <h3 className="font-brand-logo text-base sm:text-lg font-bold text-[#1C1917] leading-snug">
              Guia do Dono · Vantagens do Negócio &amp; Marketing para Migrar Clientes ao App
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed max-w-3xl">
              Documento focado 100% na operação da loja: lucro preservado, comparativo com pedidos manuais, plano de migração em 30 dias e roteiros prontos de WhatsApp, Instagram e sacola.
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
              { id: 'all', label: 'Guia Completo (4 págs)' },
              { id: 'business', label: 'Parte I · Vantagens & Caixa (2 págs)' },
              { id: 'marketing', label: 'Parte II · Marketing & Migração (2 págs)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                scope === item.id
                  ? 'bg-[#2D1C15] text-[#FAF8F4]'
                  : 'bg-[#FAF8F4] text-[#292524] hover:bg-[#EFEAE0] border border-[#E2DCCE]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Export Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#EFEAE0]">
          <button
            type="button"
            onClick={() => printAdmMigrationPlaybookA4Pdf(scope, storeSettings)}
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#3E482A] hover:bg-[#313A21] text-[#FAF8F4] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Imprimir / PDF A4 ({totalPages} págs)</span>
          </button>

          <button
            type="button"
            onClick={() => downloadAdmMigrationPlaybookWordDoc(scope, storeSettings)}
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#FFFFFF] hover:bg-[#FAF8F4] border border-[#D4CCB9] text-[#1C1917] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <FileDown className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span>Baixar Word (.doc)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              void handleCopyText(
                'adm-full',
                buildAdmMigrationPlaybookMarkdown(scope, storeSettings)
              )
            }
            className="w-full min-h-[44px] px-4 rounded-lg bg-[#FAF8F4] hover:bg-[#EFEAE0] border border-[#E2DCCE] text-[#1C1917] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            {copiedId === 'adm-full' ? (
              <>
                <Check className="w-4 h-4 text-[#3E482A] shrink-0" />
                <span>Guia Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#57534E] shrink-0" />
                <span>Copiar Tudo</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* A4 Editorial Sheets */}
      <div className="max-w-[794px] mx-auto space-y-6">
        {showBusiness && (
          <>
            {/* FOLHA 1 — VANTAGENS DO NEGÓCIO */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5DFD3]">
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#3E482A]">
                    {ADM_PLAYBOOK_META.eyebrow}
                  </p>
                  <h2 className="font-brand-logo text-xl sm:text-2xl font-bold text-[#1C1917] leading-tight">
                    {ADM_PLAYBOOK_META.title}
                  </h2>
                </div>
                <div className="text-left sm:text-right text-xs text-[#6B6258] shrink-0">
                  <p className="font-semibold text-[#2D1C15]">{storeName}</p>
                  <p>Folha 1 de {totalPages}</p>
                </div>
              </header>

              <p className={`${bodySize} text-[#44403C]`}>
                {ADM_PLAYBOOK_META.subtitle}
              </p>

              <blockquote className="rounded-lg bg-[#FAF8F4] border-l-2 border-[#3E482A] px-4 py-3 text-[#292524] italic text-sm leading-relaxed">
                “{ADM_PLAYBOOK_META.epigraph}”
              </blockquote>

              <section className="space-y-3.5">
                <h3 className="text-sm font-semibold text-[#2D1C15] border-l-2 border-[#3E482A] pl-2.5">
                  01. Os 6 Ganhos Reais do App Próprio para o Negócio
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {ADM_BUSINESS_ADVANTAGES.map((item) => (
                    <div
                      key={item.code}
                      className="rounded-lg border border-[#E8E2D6] bg-[#FDFCF9] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-price font-semibold text-[#3E482A]">
                          {item.code}
                        </span>
                        <span className="font-semibold text-[#2D1C15]">
                          {item.metric}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-[#1C1917]">
                        {item.title}
                      </h4>
                      <p className={`${subSize} text-[#57534E]`}>
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{storeName} · Gestão &amp; Crescimento</span>
                <span>{generatedDate}</span>
              </footer>
            </article>

            {/* FOLHA 2 — COMPARATIVO & IMPACTO NO CAIXA */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span className="font-semibold text-[#3E482A]">
                  Parte I · Operação &amp; Margem no Caixa
                </span>
                <span>Folha 2 de {totalPages}</span>
              </header>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#2D1C15] border-l-2 border-[#3E482A] pl-2.5">
                  02. Pedido Manual (Chat/Papel) × App Próprio
                </h3>
                <div className="overflow-x-auto rounded-lg border border-[#E5DFD3]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF8F4] text-[11.5px] font-semibold text-[#2D1C15] border-b border-[#E5DFD3]">
                        <th className="p-3">Na Prática</th>
                        <th className="p-3">Manual</th>
                        <th className="p-3">Com o App</th>
                        <th className="p-3">Ganho da Loja</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0] text-xs">
                      {ADM_MANUAL_VS_APP.map((row) => (
                        <tr key={row.topic}>
                          <td className="p-3 font-semibold text-[#1C1917] align-top">
                            {row.topic}
                          </td>
                          <td className="p-3 text-[#57534E] align-top">
                            {row.manual}
                          </td>
                          <td className="p-3 text-[#292524] align-top">
                            {row.withApp}
                          </td>
                          <td className="p-3 text-[#3E482A] font-medium align-top">
                            {row.businessGain}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#2D1C15] border-l-2 border-[#3E482A] pl-2.5">
                  03. Lucro Retido no Caixa ao Migrar Pedidos de Plataformas Terceiras
                </h3>
                <p className={`${subSize} text-[#57534E]`}>
                  Projeção conservadora considerando 26 dias de operação por mês e economia média de 15% a 23% de comissão por venda migrada para o canal próprio:
                </p>
                <div className="overflow-x-auto rounded-lg border border-[#E5DFD3]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF8F4] text-[11.5px] font-semibold text-[#2D1C15] border-b border-[#E5DFD3]">
                        <th className="p-3">Volume Migrado</th>
                        <th className="p-3">Pedidos/Mês</th>
                        <th className="p-3">Economia Mensal</th>
                        <th className="p-3">Retido em 12 Meses</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0] text-xs font-price tabular-nums">
                      {ADM_PROFIT_PROJECTIONS.map((row) => (
                        <tr key={row.migratedPerDay}>
                          <td className="p-3 font-sans font-semibold text-[#1C1917]">
                            {row.migratedPerDay}
                          </td>
                          <td className="p-3 text-[#57534E]">{row.monthlyOrders}</td>
                          <td className="p-3 font-semibold text-[#3E482A]">
                            {row.savedVsMarketplace}
                          </td>
                          <td className="p-3 font-semibold text-[#1C1917]">
                            {row.annualRetained}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{storeName} · Economia &amp; Eficiência Operacional</span>
                <span>{generatedDate}</span>
              </footer>
            </article>
          </>
        )}

        {showMarketing && (
          <>
            {/* FOLHA 3 — PLANO DE MIGRAÇÃO EM 30 DIAS & ROTINA DIÁRIA */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span className="font-semibold text-[#3E482A]">
                  Parte II · Plano de Marketing &amp; Migração de Clientes
                </span>
                <span>
                  Folha {marketingStartPage} de {totalPages}
                </span>
              </header>

              <section className="space-y-3.5">
                <h3 className="text-sm font-semibold text-[#2D1C15] border-l-2 border-[#3E482A] pl-2.5">
                  04. Plano Prático de Migração em 30 Dias (Semana a Semana)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {ADM_MIGRATION_ROADMAP.map((week) => (
                    <div
                      key={week.week}
                      className="rounded-lg border border-[#E8E2D6] bg-[#FDFCF9] p-4 space-y-2"
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#3E482A]">
                        {week.week}
                      </div>
                      <h4 className="text-sm font-semibold text-[#1C1917]">
                        {week.focus}
                      </h4>
                      <p className="text-xs text-[#3E482A] font-medium">
                        Meta: {week.goal}
                      </p>
                      <ul className={`space-y-1.5 ${subSize} text-[#44403C]`}>
                        {week.actions.map((action) => (
                          <li key={action} className="flex items-start gap-1.5">
                            <span className="text-[#3E482A] font-bold">·</span>
                            <span>{action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#2D1C15] border-l-2 border-[#3E482A] pl-2.5">
                  05. Rotina Diária de 5 Minutos para Converter Clientes para o App
                </h3>
                <div className="divide-y divide-[#EFEAE0] rounded-lg border border-[#E5DFD3] bg-[#FDFCF9]">
                  {ADM_DAILY_CONVERSION_HABITS.map((habit) => (
                    <div
                      key={`${habit.time}-${habit.action}`}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4"
                    >
                      <span className="font-price tabular-nums text-xs font-semibold text-[#3E482A] sm:w-24 shrink-0">
                        {habit.time}
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-xs sm:text-[13px] font-semibold text-[#1C1917]">
                          {habit.action}
                        </p>
                        <p className="text-xs text-[#57534E]">
                          {habit.whyItConverts}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{storeName} · Estratégia de Migração 30 Dias</span>
                <span>{generatedDate}</span>
              </footer>
            </article>

            {/* FOLHA 4 — ROTEIROS PRONTOS & CHECKLIST */}
            <article className="bg-[#FFFFFF] border border-[#E5DFD3] rounded-xl p-6 sm:p-11 space-y-6 shadow-[0_1px_4px_rgba(28,25,23,0.04)]">
              <header className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5DFD3] text-xs text-[#6B6258]">
                <span className="font-semibold text-[#3E482A]">
                  Parte II · Textos Prontos &amp; Checklist de Execução
                </span>
                <span>
                  Folha {marketingStartPage + 1} de {totalPages}
                </span>
              </header>

              <section className="space-y-3.5">
                <h3 className="text-sm font-semibold text-[#2D1C15] border-l-2 border-[#3E482A] pl-2.5">
                  06. Mensagens, Bio e Cartão de Sacola Prontos para Copiar
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {scripts.map((script) => (
                    <div
                      key={script.id}
                      className="rounded-lg border border-[#E5DFD3] bg-[#FDFCF9] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#3E482A]">
                            {script.channel}
                          </p>
                          <h4 className="text-sm font-semibold text-[#1C1917]">
                            {script.title}
                          </h4>
                          <p className="text-xs text-[#6B6258]">
                            {script.whenToUse}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyText(script.id, script.text)}
                          className="min-h-[34px] px-3 rounded-lg bg-[#FFFFFF] border border-[#D4CCB9] hover:bg-[#EFEAE0] text-xs font-medium text-[#1C1917] inline-flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          {copiedId === script.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#57534E]" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap font-calm-ui text-xs text-[#292524] bg-[#FFFFFF] border border-[#EFEAE0] rounded-lg p-3 leading-relaxed">
                        {script.text}
                      </pre>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#2D1C15] border-l-2 border-[#3E482A] pl-2.5">
                  07. Checklist Semanal da Gestão (Conversão ao App)
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#292524]">
                  {ADM_EXECUTION_CHECKLIST.map((item) => (
                    <li
                      key={item}
                      className="rounded-lg border border-[#E8E2D6] bg-[#FAF8F4] px-3 py-2 flex items-start gap-2"
                    >
                      <span className="text-[#3E482A] font-bold shrink-0">☐</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <footer className="pt-4 border-t border-[#EFEAE0] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{storeName} · Guia Oficial do ADM</span>
                <span>{generatedDate}</span>
              </footer>
            </article>
          </>
        )}
      </div>
    </div>
  );
};
