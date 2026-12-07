import React, { useState } from 'react';
import { Check, Copy, FileDown, Lock, Printer, Type } from 'lucide-react';
import { J9TekBrandLogo } from '../J9TekBrandLogo';
import { DEVELOPER_BRAND_FULL } from '../../data/developer';
import {
  DEV_CLOSING_CHECKLIST,
  DEV_COMMERCIAL_ARMOR,
  DEV_CORE_SECRETS,
  DEV_FOLLOWUP_CADENCE,
  DEV_MRR_PROJECTION,
  DEV_OBJECTIONS_BLACK_BOX,
  DEV_ONBOARDING_7_DAYS,
  DEV_OWNER_ARCHETYPES,
  DEV_PRICING_ARCHITECTURE,
  DEV_PROSPECTING_CHANNELS,
  DEV_RED_FLAGS,
  DEV_SECRETS_META,
  DEV_SEVEN_MIN_DEMO,
  DEV_UPSELL_MENU,
  DEV_VIRAL_FOOTER_LOOP,
  DevSecretsPrintScope,
  buildDevAppSalesSecretsMarkdown,
} from '../../data/devAppSalesSecretsA4';
import {
  downloadDevAppSalesSecretsWordDoc,
  printDevAppSalesSecretsA4Pdf,
} from '../../utils/devAppSalesSecretsA4Exporter';

export const DevAppSalesSecretsA4Document: React.FC = () => {
  const [scope, setScope] = useState<DevSecretsPrintScope>('all');
  const [largeReading, setLargeReading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const generatedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const showStrategy = scope === 'all' || scope === 'strategy';
  const showField = scope === 'all' || scope === 'field';
  const totalPages = scope === 'all' ? 6 : 3;
  const fieldStartPage = scope === 'all' ? 4 : 1;

  const bodySize = largeReading
    ? 'text-[15px] sm:text-[16px] leading-[1.8]'
    : 'text-[13px] sm:text-[14px] leading-[1.72]';
  const subSize = largeReading
    ? 'text-[13.5px] leading-[1.68]'
    : 'text-[12px] sm:text-[12.5px] leading-[1.62]';

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2100);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="font-calm-ui w-full space-y-6 text-[#1C1917]">
      {/* Scandinavian Minimalist Action Bar (DEV-ONLY) */}
      <div className="rounded-xl border border-[#E5DFD3] bg-[#FFFFFF] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#57534E] font-semibold">
              <Lock className="w-3.5 h-3.5 text-[#3E482A]" />
              <span>Documento Confidencial · Exclusivo do Desenvolvedor</span>
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-[#1C1917] tracking-tight">
              {DEV_SECRETS_META.title} — Manual Completo A4
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
              Contém toda a estratégia comercial da {DEVELOPER_BRAND_FULL}: psicologia do comprador, demonstração de 7 minutos, tabela de preço e recorrência, caixa-preta de objeções, scripts de prospecção, follow-up e blindagem contratual.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLargeReading((v) => !v)}
              className={`min-h-[40px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                largeReading
                  ? 'border-[#3E482A] bg-[#3E482A] text-[#FAF6EA]'
                  : 'border-[#DDD6C7] bg-[#FCFBF8] text-[#292524] hover:bg-[#F4F1EA]'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>{largeReading ? 'Leitura Ampla' : 'Aumentar Letra'}</span>
            </button>

            <button
              type="button"
              onClick={() => copyText('full-doc', buildDevAppSalesSecretsMarkdown(scope))}
              className="min-h-[40px] px-3 rounded-lg border border-[#DDD6C7] bg-[#FCFBF8] hover:bg-[#F4F1EA] text-[#292524] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              {copiedId === 'full-doc' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Tudo</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => printDevAppSalesSecretsA4Pdf(scope)}
              className="min-h-[40px] px-3.5 rounded-lg bg-[#1C1917] hover:bg-[#292524] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF A4</span>
            </button>

            <button
              type="button"
              onClick={() => downloadDevAppSalesSecretsWordDoc(scope)}
              className="min-h-[40px] px-3.5 rounded-lg border border-[#3E482A] bg-[#3E482A] hover:bg-[#313A20] text-[#FAF6EA] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Word (.doc)</span>
            </button>
          </div>
        </div>

        {/* Clean 3-way Scope Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#EFECE4]">
          {(
            [
              { id: 'all', label: 'Manual Completo (6 págs A4)' },
              { id: 'strategy', label: 'Parte I · Psicologia, Demo & Preço (3 págs)' },
              { id: 'field', label: 'Parte II · Objeções, Prospecção & Blindagem (3 págs)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-medium text-left sm:text-center transition-colors ${
                scope === tab.id
                  ? 'bg-[#1C1917] text-[#FCFBF8]'
                  : 'bg-[#F8F6F1] text-[#44403C] hover:bg-[#EFECE4]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Calm Scandinavian A4 Sheets Stack */}
      <div className="space-y-6">
        {showStrategy && (
          <>
            {/* PAGE 1: Cover & The 7 Core Secrets */}
            <article className="max-w-[794px] mx-auto bg-[#FCFBF8] border border-[#E5DFD3] rounded-xl shadow-[0_8px_30px_rgba(28,25,23,0.05)] p-6 sm:p-11 space-y-6">
              <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E5DFD3] pb-5">
                <div className="space-y-2 max-w-xl">
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#57534E] font-semibold">
                    {DEV_SECRETS_META.eyebrow}
                  </p>
                  <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1C1917] leading-tight">
                    {DEV_SECRETS_META.title}
                  </h1>
                  <p className={`${subSize} text-[#57534E]`}>{DEV_SECRETS_META.subtitle}</p>
                </div>
                <div className="shrink-0 flex flex-col sm:items-end gap-2">
                  <J9TekBrandLogo variant="flat-light" layout="wordmark" className="h-8 w-auto" />
                  <span className="text-[11px] text-[#78716C] font-mono">
                    {DEV_SECRETS_META.documentCode}
                  </span>
                </div>
              </header>

              <blockquote className="border-l-2 border-[#3E482A] bg-[#F4F1EA] px-4 py-3.5 text-[#292524] italic text-xs sm:text-sm leading-relaxed">
                {DEV_SECRETS_META.epigraph}
              </blockquote>

              <section className="space-y-3.5">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  01. Os 7 Segredos Ocultos da Venda de Apps
                </h2>
                <div className="space-y-3">
                  {DEV_CORE_SECRETS.map((item) => (
                    <div
                      key={item.number}
                      className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 grid grid-cols-[28px_1fr] gap-3"
                    >
                      <span className="text-sm font-semibold text-[#3E482A] tabular-nums">
                        {item.number}
                      </span>
                      <div className="space-y-1.5">
                        <h3 className="text-sm font-semibold text-[#1C1917]">{item.title}</h3>
                        <p className={`${bodySize} text-[#44403C]`}>{item.principle}</p>
                        <p className={`${subSize} text-[#2F3A1F] bg-[#F4F6F0] px-3 py-2 rounded-md`}>
                          <strong>Na prática:</strong> {item.streetAction}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#ECE6DA] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{DEVELOPER_BRAND_FULL} · Confidencial DEV</span>
                <span>
                  {generatedDate} · Página 1 / {totalPages}
                </span>
              </footer>
            </article>

            {/* PAGE 2: Buyer Archetypes & 7-Minute Live Demo */}
            <article className="max-w-[794px] mx-auto bg-[#FCFBF8] border border-[#E5DFD3] rounded-xl shadow-[0_8px_30px_rgba(28,25,23,0.05)] p-6 sm:p-11 space-y-6">
              <header className="flex items-center justify-between border-b border-[#E5DFD3] pb-3 text-[11px] text-[#78716C]">
                <span className="uppercase tracking-[0.14em] font-semibold">
                  Parte I · Psicologia do Comprador &amp; Demonstração
                </span>
                <span className="font-mono">{DEV_SECRETS_META.documentCode}</span>
              </header>

              <section className="space-y-3.5">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  02. Os 4 Arquétipos de Donos de Loja (Leia a Sala em 60 Segundos)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {DEV_OWNER_ARCHETYPES.map((arq) => (
                    <div
                      key={arq.code}
                      className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 space-y-2"
                    >
                      <span className="text-[10.5px] font-semibold tracking-[0.1em] uppercase text-[#3E482A]">
                        {arq.code}
                      </span>
                      <h3 className="text-sm font-semibold text-[#1C1917]">{arq.profile}</h3>
                      <p className={`${subSize} text-[#44403C]`}>
                        <strong>Medo oculto:</strong> {arq.hiddenFear}
                      </p>
                      <p className={`${subSize} italic text-[#57534E]`}>{arq.triggerPhrase}</p>
                      <p className={`${subSize} text-[#2F3A1F] bg-[#F4F6F0] px-2.5 py-2 rounded-md`}>
                        <strong>Ângulo vencedor:</strong> {arq.winningAngle}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3.5">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  03. Roteiro de Demonstração ao Vivo em 7 Minutos (No Celular do Dono)
                </h2>
                <div className="space-y-3">
                  {DEV_SEVEN_MIN_DEMO.map((step, index) => (
                    <div
                      key={step.windowLabel}
                      className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold text-[#3E482A] bg-[#EEF2E9] px-2 py-0.5 rounded">
                            {step.windowLabel}
                          </span>
                          <h3 className="text-sm font-semibold text-[#1C1917]">{step.stage}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(`demo-${index}`, step.exactLine)}
                          className="min-h-[30px] px-2.5 rounded border border-[#E5DFD3] bg-[#FCFBF8] hover:bg-[#F4F1EA] text-[11px] text-[#44403C] inline-flex items-center gap-1"
                        >
                          {copiedId === `demo-${index}` ? (
                            <>
                              <Check className="w-3 h-3 text-[#3E482A]" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar fala</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className={`${subSize} text-[#44403C]`}>{step.whatYouDo}</p>
                      <p className={`${subSize} bg-[#F5F2EB] border-l-2 border-[#9A7B4F] px-3 py-2 text-[#292524]`}>
                        {step.exactLine}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#ECE6DA] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{DEVELOPER_BRAND_FULL} · Arquétipos &amp; Demo 7 Min</span>
                <span>
                  {generatedDate} · Página 2 / {totalPages}
                </span>
              </footer>
            </article>

            {/* PAGE 3: Pricing Architecture, MRR & Red Flags */}
            <article className="max-w-[794px] mx-auto bg-[#FCFBF8] border border-[#E5DFD3] rounded-xl shadow-[0_8px_30px_rgba(28,25,23,0.05)] p-6 sm:p-11 space-y-6">
              <header className="flex items-center justify-between border-b border-[#E5DFD3] pb-3 text-[11px] text-[#78716C]">
                <span className="uppercase tracking-[0.14em] font-semibold">
                  Parte I · Preço, Ancoragem, MRR &amp; Sinais Vermelhos
                </span>
                <span className="font-mono">{DEV_SECRETS_META.documentCode}</span>
              </header>

              <section className="space-y-3">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  04. Arquitetura de Preço &amp; Ancoragem em 3 Níveis
                </h2>
                <div className="overflow-x-auto rounded-lg border border-[#E7E1D5] bg-[#FFFFFF]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F4F1EA] text-[11px] uppercase tracking-wider text-[#57534E]">
                        <th className="p-3 font-semibold">Plano</th>
                        <th className="p-3 font-semibold">Implantação</th>
                        <th className="p-3 font-semibold">Mensalidade</th>
                        <th className="p-3 font-semibold">Escopo &amp; Ancoragem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {DEV_PRICING_ARCHITECTURE.map((tier) => (
                        <tr key={tier.tier} className="align-top">
                          <td className="p-3">
                            <p className="text-xs font-semibold text-[#1C1917]">{tier.tier}</p>
                            <p className="text-[11px] text-[#78716C] mt-0.5">{tier.role}</p>
                          </td>
                          <td className="p-3 text-xs text-[#292524] whitespace-nowrap">
                            {tier.setupRange}
                          </td>
                          <td className="p-3 text-xs font-semibold text-[#3E482A] whitespace-nowrap">
                            {tier.monthlyRange}
                          </td>
                          <td className="p-3 space-y-1">
                            <p className={`${subSize} text-[#3F3B36]`}>{tier.includes}</p>
                            <p className="text-[11px] italic text-[#78716C]">{tier.anchorPurpose}</p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  Efeito Composto da Recorrência (MRR)
                </h2>
                <div className="overflow-x-auto rounded-lg border border-[#E7E1D5] bg-[#FFFFFF]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F4F1EA] text-[11px] uppercase tracking-wider text-[#57534E]">
                        <th className="p-2.5 font-semibold">Carteira</th>
                        <th className="p-2.5 font-semibold">Ticket Médio</th>
                        <th className="p-2.5 font-semibold">MRR Mensal</th>
                        <th className="p-2.5 font-semibold">Anual</th>
                        <th className="p-2.5 font-semibold">Marco</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {DEV_MRR_PROJECTION.map((row) => (
                        <tr key={row.clients}>
                          <td className="p-2.5 text-xs font-semibold text-[#1C1917] whitespace-nowrap">
                            {row.clients}
                          </td>
                          <td className="p-2.5 text-xs text-[#57534E] whitespace-nowrap">
                            {row.avgMonthly}
                          </td>
                          <td className="p-2.5 text-xs font-semibold text-[#3E482A] whitespace-nowrap">
                            {row.mrrGross}
                          </td>
                          <td className="p-2.5 text-xs text-[#292524] whitespace-nowrap">
                            {row.annualRecurring}
                          </td>
                          <td className="p-2.5 text-xs text-[#57534E]">{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    Catálogo de Upsells (Margem Extra)
                  </h3>
                  <ul className="space-y-2">
                    {DEV_UPSELL_MENU.map((u) => (
                      <li key={u.offer} className={`${subSize} text-[#44403C]`}>
                        <strong className="text-[#1C1917]">{u.offer}</strong>{' '}
                        <span className="text-[#3E482A] font-medium">({u.priceAnchor})</span> —{' '}
                        {u.whenToPitch}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-[#E2CEC1] bg-[#FAF6F2] p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold text-[#6E3422]">
                    Sinais Vermelhos · Quando Dizer NÃO
                  </h3>
                  <ul className="space-y-2 list-disc pl-4">
                    {DEV_RED_FLAGS.map((flag) => (
                      <li key={flag} className={`${subSize} text-[#4F3228]`}>
                        {flag}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              <footer className="pt-4 border-t border-[#ECE6DA] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{DEVELOPER_BRAND_FULL} · Arquitetura de Preço &amp; MRR</span>
                <span>
                  {generatedDate} · Página 3 / {totalPages}
                </span>
              </footer>
            </article>
          </>
        )}

        {showField && (
          <>
            {/* PAGE 4: Black Box of 8 Street Objections */}
            <article className="max-w-[794px] mx-auto bg-[#FCFBF8] border border-[#E5DFD3] rounded-xl shadow-[0_8px_30px_rgba(28,25,23,0.05)] p-6 sm:p-11 space-y-6">
              <header className="flex items-center justify-between border-b border-[#E5DFD3] pb-3 text-[11px] text-[#78716C]">
                <span className="uppercase tracking-[0.14em] font-semibold">
                  Parte II · Caixa-Preta das Objeções de Rua
                </span>
                <span className="font-mono">{DEV_SECRETS_META.documentCode}</span>
              </header>

              <section className="space-y-3.5">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  05. As 8 Objeções Difíceis &amp; Respostas Calmas Palavra por Palavra
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {DEV_OBJECTIONS_BLACK_BOX.map((obj, idx) => (
                    <div
                      key={obj.id}
                      className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#3E482A]">
                            OBJ-0{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(obj.id, obj.calmResponse)}
                            className="min-h-[28px] px-2 rounded border border-[#E5DFD3] bg-[#FCFBF8] hover:bg-[#F4F1EA] text-[11px] text-[#44403C] inline-flex items-center gap-1"
                          >
                            {copiedId === obj.id ? (
                              <>
                                <Check className="w-3 h-3 text-[#3E482A]" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                        </div>
                        <h3 className="text-sm font-semibold text-[#1C1917]">{obj.objection}</h3>
                        <p className="text-[11.5px] text-[#78716C]">
                          <strong>Medo oculto:</strong> {obj.hiddenFear}
                        </p>
                      </div>
                      <p className={`${subSize} bg-[#F5F2EB] border-l-2 border-[#9A7B4F] px-3 py-2 text-[#292524]`}>
                        {obj.calmResponse}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <footer className="pt-4 border-t border-[#ECE6DA] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{DEVELOPER_BRAND_FULL} · Caixa-Preta de Objeções</span>
                <span>
                  {generatedDate} · Página {fieldStartPage} / {totalPages}
                </span>
              </footer>
            </article>

            {/* PAGE 5: Local Prospecting, 4-Touch Follow-Up & Viral Loop */}
            <article className="max-w-[794px] mx-auto bg-[#FCFBF8] border border-[#E5DFD3] rounded-xl shadow-[0_8px_30px_rgba(28,25,23,0.05)] p-6 sm:p-11 space-y-6">
              <header className="flex items-center justify-between border-b border-[#E5DFD3] pb-3 text-[11px] text-[#78716C]">
                <span className="uppercase tracking-[0.14em] font-semibold">
                  Parte II · Prospecção Local, Follow-up &amp; Motor Viral
                </span>
                <span className="font-mono">{DEV_SECRETS_META.documentCode}</span>
              </header>

              <section className="space-y-3">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  06. Máquina de Prospecção Local (Scripts Prontos)
                </h2>
                <div className="space-y-3">
                  {DEV_PROSPECTING_CHANNELS.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-[#1C1917]">{ch.channel}</h3>
                          <p className="text-[11px] text-[#78716C]">{ch.bestWindow}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(ch.id, ch.readyScript)}
                          className="min-h-[30px] px-2.5 rounded border border-[#E5DFD3] bg-[#FCFBF8] hover:bg-[#F4F1EA] text-[11px] text-[#44403C] inline-flex items-center gap-1"
                        >
                          {copiedId === ch.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#3E482A]" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar script</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className={`${subSize} text-[#44403C]`}>{ch.strategy}</p>
                      <p className={`${subSize} bg-[#F5F2EB] border-l-2 border-[#3E482A] px-3 py-2 text-[#292524]`}>
                        {ch.readyScript}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  Cadência de Follow-up em 4 Toques (Onde 60% das Vendas Acontecem)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DEV_FOLLOWUP_CADENCE.map((step) => (
                    <div
                      key={step.id}
                      className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#3E482A]">
                          {step.dayLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(step.id, step.script)}
                          className="min-h-[28px] px-2 rounded border border-[#E5DFD3] bg-[#FCFBF8] hover:bg-[#F4F1EA] text-[11px] text-[#44403C] inline-flex items-center gap-1"
                        >
                          {copiedId === step.id ? (
                            <>
                              <Check className="w-3 h-3 text-[#3E482A]" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-[11.5px] text-[#78716C]">{step.objective}</p>
                      <p className={`${subSize} bg-[#F5F2EB] px-2.5 py-2 rounded text-[#292524]`}>
                        {step.script}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-[#DDD6C7] bg-[#F4F1EA] p-4 space-y-2">
                <h3 className="text-sm font-semibold text-[#1C1917]">
                  Motor Viral do Rodapé &amp; Cliente-Vitrine
                </h3>
                <ul className="list-disc pl-4 space-y-1.5">
                  {DEV_VIRAL_FOOTER_LOOP.map((item) => (
                    <li key={item} className={`${subSize} text-[#292524]`}>
                      {item}
                    </li>
                  ))}
                </ul>
              </section>

              <footer className="pt-4 border-t border-[#ECE6DA] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{DEVELOPER_BRAND_FULL} · Prospecção &amp; Follow-up</span>
                <span>
                  {generatedDate} · Página {fieldStartPage + 1} / {totalPages}
                </span>
              </footer>
            </article>

            {/* PAGE 6: Commercial Armor, 7-Day Onboarding & Checklists */}
            <article className="max-w-[794px] mx-auto bg-[#FCFBF8] border border-[#E5DFD3] rounded-xl shadow-[0_8px_30px_rgba(28,25,23,0.05)] p-6 sm:p-11 space-y-6">
              <header className="flex items-center justify-between border-b border-[#E5DFD3] pb-3 text-[11px] text-[#78716C]">
                <span className="uppercase tracking-[0.14em] font-semibold">
                  Parte II · Blindagem Comercial, Onboarding &amp; Checklists
                </span>
                <span className="font-mono">{DEV_SECRETS_META.documentCode}</span>
              </header>

              <section className="space-y-3">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  07. Blindagem Comercial &amp; Regras Anti-Calote
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DEV_COMMERCIAL_ARMOR.map((rule) => (
                    <div
                      key={rule.code}
                      className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-3.5 space-y-1.5"
                    >
                      <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#3E482A]">
                        {rule.code}
                      </span>
                      <h3 className="text-sm font-semibold text-[#1C1917]">{rule.clause}</h3>
                      <p className={`${subSize} text-[#292524]`}>{rule.exactRule}</p>
                      <p className="text-[11.5px] text-[#78716C]">
                        <strong>Por que protege:</strong> {rule.whyItSavesYou}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-sm sm:text-base font-semibold tracking-tight text-[#1C1917] border-b border-[#ECE6DA] pb-1.5">
                  Ritual de Onboarding VIP em 7 Dias
                </h2>
                <div className="overflow-x-auto rounded-lg border border-[#E7E1D5] bg-[#FFFFFF]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F4F1EA] text-[11px] uppercase tracking-wider text-[#57534E]">
                        <th className="p-2.5 font-semibold">Etapa</th>
                        <th className="p-2.5 font-semibold">Marco</th>
                        <th className="p-2.5 font-semibold">Entrega Prática</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {DEV_ONBOARDING_7_DAYS.map((step) => (
                        <tr key={step.day}>
                          <td className="p-2.5 text-xs font-semibold text-[#3E482A] whitespace-nowrap">
                            {step.day}
                          </td>
                          <td className="p-2.5 text-xs font-medium text-[#1C1917] whitespace-nowrap">
                            {step.milestone}
                          </td>
                          <td className="p-2.5 text-xs text-[#44403C]">{step.deliverable}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 space-y-2">
                  <h3 className="text-sm font-semibold text-[#1C1917]">Checklist Pré-Reunião</h3>
                  <ul className="space-y-1.5">
                    {DEV_CLOSING_CHECKLIST.preMeeting.map((item) => (
                      <li key={item} className={`${subSize} text-[#44403C] flex items-start gap-2`}>
                        <span className="text-[#3E482A] font-semibold">☐</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-[#E7E1D5] bg-[#FFFFFF] p-4 space-y-2">
                  <h3 className="text-sm font-semibold text-[#1C1917]">Checklist Pós-Fechamento</h3>
                  <ul className="space-y-1.5">
                    {DEV_CLOSING_CHECKLIST.postClosing.map((item) => (
                      <li key={item} className={`${subSize} text-[#44403C] flex items-start gap-2`}>
                        <span className="text-[#3E482A] font-semibold">☐</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              <footer className="pt-4 border-t border-[#ECE6DA] flex items-center justify-between text-[11px] text-[#78716C]">
                <span>{DEVELOPER_BRAND_FULL} · Blindagem &amp; Execução</span>
                <span>
                  {generatedDate} · Página {fieldStartPage + 2} / {totalPages}
                </span>
              </footer>
            </article>
          </>
        )}
      </div>
    </div>
  );
};
