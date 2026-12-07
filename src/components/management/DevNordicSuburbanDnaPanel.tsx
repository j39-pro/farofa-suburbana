import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Dna,
  Download,
  FileDown,
  Globe2,
  HeartHandshake,
  Layers,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  COINCIDENCE_MIRROR,
  ENTITY_APPLICATION_MATRIX,
  NORDIC_CONCEPTS,
  NORDIC_GEOGRAPHY_DISTINCTION,
  NORDIC_QUALITY_CHECKLIST,
  SCIENCE_ORIGIN_POINTS,
  formatNordicSuburbanDnaMarkdown,
} from '../../data/nordicSuburbanDnaGuide';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';

type DnaViewFilter = 'todos' | 'ciencia' | 'pilares' | 'entidades';

export const DevNordicSuburbanDnaPanel: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<DnaViewFilter>('todos');
  const [openEntityIds, setOpenEntityIds] = useState<Record<string, boolean>>({
    'ent-cliente': true,
    'ent-cozinha': true,
  });
  const [qualityChecks, setQualityChecks] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem('j9_nordic_quality_ruler_v1');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const toggleQualityCheck = (pillar: string) => {
    setQualityChecks((prev) => {
      const next = { ...prev, [pillar]: !prev[pillar] };
      try {
        window.localStorage.setItem('j9_nordic_quality_ruler_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const resetQualityChecks = () => {
    setQualityChecks({});
    try {
      window.localStorage.removeItem('j9_nordic_quality_ruler_v1');
    } catch {
      // ignore
    }
  };

  const checkedQualityCount = NORDIC_QUALITY_CHECKLIST.filter(
    (item) => Boolean(qualityChecks[item.pillar])
  ).length;

  const toggleEntity = (id: string) => {
    setOpenEntityIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllEntities = () => {
    const next: Record<string, boolean> = {};
    ENTITY_APPLICATION_MATRIX.forEach((e) => {
      next[e.id] = true;
    });
    setOpenEntityIds(next);
  };

  const collapseAllEntities = () => {
    setOpenEntityIds({});
  };

  const exportPayload = {
    fileName: 'dna_nordico_suburbano_j9_farofa',
    title: 'DNA Nórdico-Suburbano — J9 tek & Farofa Suburbana',
    subtitle:
      'Ciência real sobre ancestralidade e sangue A+, conceitos escandinavos/nórdicos, coincidências com o projeto e plano prático nas 8 entidades.',
    markdown: formatNordicSuburbanDnaMarkdown(),
    footerNote: 'Dossiê Estratégico & Filosófico J9 tek · Leitura offline',
  };

  const badgeToneClass = (tone: 'science' | 'truth' | 'bridge' | 'purpose') => {
    switch (tone) {
      case 'science':
        return 'bg-[#EEF3EB] text-[#3E482A] border-[#3E482A]/25';
      case 'truth':
        return 'bg-[#FDF4DE] text-[#7A5200] border-[#D99808]/30';
      case 'bridge':
        return 'bg-[#F5EDE3] text-[#4F362B] border-[#2D1C15]/20';
      case 'purpose':
        return 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header + Offline Export Bar */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] bg-[#3E482A]/10 border border-[#3E482A]/20 text-[10px] font-extrabold uppercase tracking-wider text-[#3E482A]">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Identidade, Ciência &amp; Método J9 tek</span>
            </div>
            <h2 className="font-brand-header-title font-bold text-base sm:text-lg text-[#2D1C15] leading-snug">
              DNA Nórdico-Suburbano: Origem, Coincidências &amp; Aplicação nas 8 Entidades
            </h2>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              Análise transparente sobre ancestralidade carioca, genética (MC1R), tipo sanguíneo A+,
              cultura escandinava/nórdica e como transformar essa mentalidade em ferramenta real para
              o <strong>Farofa Suburbana</strong> e a marca <strong>J9 tek</strong>.
            </p>
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => downloadScandinavianOfflineHtml(exportPayload)}
              className="min-h-[40px] px-3 rounded-[6px] bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Leitura (.html)</span>
            </button>
            <button
              type="button"
              onClick={() => downloadScandinavianWordDoc(exportPayload)}
              className="min-h-[40px] px-3 rounded-[6px] bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>Word (.doc)</span>
            </button>
            <button
              type="button"
              onClick={() => printScandinavianPdf(exportPayload)}
              className="min-h-[40px] px-3 rounded-[6px] bg-[#FFFFFF] hover:bg-[#F4F1EA] border border-[#2D1C15]/15 text-[#2D1C15] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#3E482A] shrink-0" />
              <span>PDF A4</span>
            </button>
          </div>
        </div>

        {/* 4 Symmetrical View Filter Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-[#2D1C15]/10">
          {(
            [
              { id: 'todos', label: 'Tudo (Completo)' },
              { id: 'ciencia', label: 'Ciência, Genética & A+' },
              { id: 'pilares', label: 'Cultura & Coincidências' },
              { id: 'entidades', label: 'Aplicar (8 Entidades)' },
            ] as const
          ).map((btn) => {
            const active = activeFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setActiveFilter(btn.id)}
                className={`min-h-[38px] px-3 rounded-[6px] text-xs font-bold transition-all border ${
                  active
                    ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15] shadow-xs'
                    : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION A: CIÊNCIA REAL, GENÉTICA, ANCESTRALIDADE & SANGUE A+ */}
      {(activeFilter === 'todos' || activeFilter === 'ciencia') && (
        <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="space-y-0.5">
            <h3 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
              <Dna className="w-4 h-4 text-[#3E482A]" />
              <span>1. Ciência Real: Ancestralidade Carioca, Genética &amp; Sangue A+</span>
            </h3>
            <p className="text-xs text-[#6B4D3E]">
              Resposta direta, verdadeira e sem mitos sobre o que vem da biologia e o que nasce da
              sua inteligência prática na Zona Norte do Rio de Janeiro.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {SCIENCE_ORIGIN_POINTS.map((pt) => (
              <div
                key={pt.id}
                className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-[5px] border text-[10px] font-extrabold uppercase tracking-wider ${badgeToneClass(
                        pt.verdictTone
                      )}`}
                    >
                      {pt.verdictBadge}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-[#2D1C15] leading-snug">
                    {pt.question}
                  </h4>
                  <p className="text-xs font-semibold text-[#3E482A] leading-relaxed">
                    {pt.summary}
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#4F362B] leading-relaxed">
                    {pt.details.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#3E482A] font-black mt-0.5 shrink-0">•</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg bg-[#FFFFFF] border border-[#2D1C15]/10 px-3 py-2 text-[11px] font-bold text-[#2D1C15] leading-snug">
                  <span className="text-[#3E482A] uppercase tracking-wider text-[10px] block mb-0.5">
                    Conclusão Honesta:
                  </span>
                  {pt.practicalTakeaway}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION B: ESCANDINÁVIA VS NÓRDICOS + 10 PILARES + ESPELHO DE COINCIDÊNCIAS */}
      {(activeFilter === 'todos' || activeFilter === 'pilares') && (
        <>
          {/* Mapa Conceitual: Escandinávia vs Países Nórdicos */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="space-y-0.5">
              <h3 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-[#3E482A]" />
                <span>2. Escandinávia (Estrito) × Países Nórdicos (Amplo)</span>
              </h3>
              <p className="text-xs text-[#6B4D3E]">
                A mesma clareza de fronteiras entre núcleo essencial e ecossistema integrado.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {NORDIC_GEOGRAPHY_DISTINCTION.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3.5 space-y-2"
                >
                  <div>
                    <p className="text-sm font-extrabold text-[#2D1C15]">{item.title}</p>
                    <p className="text-[11px] font-bold text-[#3E482A]">{item.countries}</p>
                  </div>
                  <p className="text-xs text-[#4F362B] leading-relaxed">{item.explanation}</p>
                  <p className="text-[11px] font-semibold text-[#2D1C15] bg-[#FFFFFF] border border-[#3E482A]/20 rounded-lg px-2.5 py-2 leading-snug">
                    <span className="text-[#3E482A] font-extrabold">Paralelo no App: </span>
                    {item.appAnalogy}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 10 Pilares Culturais & Extras Importantes */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="space-y-0.5">
              <h3 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#3E482A]" />
                <span>3. Os 6 Pilares Clássicos + 4 Conceitos Extras Essenciais</span>
              </h3>
              <p className="text-xs text-[#6B4D3E]">
                Acrescentamos <strong>Sisu</strong>, <strong>Fika</strong>, <strong>Tillit</strong>{' '}
                e <strong>Design Universal</strong> — quatro conceitos nórdicos reais que potencializam
                ainda mais a operação diária.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {NORDIC_CONCEPTS.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-[#2D1C15]">{c.term}</p>
                    <span
                      className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wider border ${
                        c.category === 'extra'
                          ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                          : 'bg-[#FFFFFF] text-[#6B4D3E] border-[#2D1C15]/15'
                      }`}
                    >
                      {c.origin}
                    </span>
                  </div>
                  <p className="text-xs text-[#4F362B] leading-relaxed">{c.meaning}</p>
                  <div className="space-y-1 pt-1 border-t border-[#2D1C15]/10 text-[11px] leading-snug">
                    <p className="text-[#2D1C15]">
                      <strong className="text-[#3E482A]">Coincidência com você:</strong>{' '}
                      {c.coincidenceWithJulio}
                    </p>
                    <p className="text-[#4F362B]">
                      <strong className="text-[#2D1C15]">Já visível no App:</strong> {c.inThisApp}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Espelho de Coincidências */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="space-y-0.5">
              <h3 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-[#3E482A]" />
                <span>4. Espelho de Coincidências (Julio × Nórdicos × Projeto)</span>
              </h3>
              <p className="text-xs text-[#6B4D3E]">
                Provas concretas de que a filosofia do app já nasceu alinhada antes mesmo de darmos
                esses nomes.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {COINCIDENCE_MIRROR.map((row) => (
                <div
                  key={row.id}
                  className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3 space-y-1.5"
                >
                  <p className="text-xs font-extrabold text-[#3E482A]">{row.nordicTrait}</p>
                  <p className="text-xs text-[#2D1C15] leading-snug">
                    <strong>Seu instinto:</strong> {row.julioInstinct}
                  </p>
                  <p className="text-[11px] text-[#6B4D3E] leading-snug pt-1 border-t border-[#2D1C15]/10">
                    <strong>No app:</strong> {row.appProof}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* SECTION C: MATRIZ DE APLICAÇÃO NAS 8 ENTIDADES + RÉGUA DE QUALIDADE */}
      {(activeFilter === 'todos' || activeFilter === 'entidades') && (
        <>
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="space-y-0.5">
                <h3 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#2D1C15] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#3E482A]" />
                  <span>5. Aplicação Prática em Todas as 8 Entidades do Ecossistema</span>
                </h3>
                <p className="text-xs text-[#6B4D3E]">
                  Sim, podemos aplicar essa mentalidade como ferramenta estratégica em cada peça do
                  negócio — do cliente idoso à expansão da J9 tek.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={expandAllEntities}
                  className="min-h-[34px] px-2.5 rounded-[5px] bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/15 text-[11px] font-bold text-[#2D1C15]"
                >
                  Abrir todas
                </button>
                <button
                  type="button"
                  onClick={collapseAllEntities}
                  className="min-h-[34px] px-2.5 rounded-[5px] bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/15 text-[11px] font-bold text-[#2D1C15]"
                >
                  Recolher
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
              {ENTITY_APPLICATION_MATRIX.map((ent) => {
                const isOpen = !!openEntityIds[ent.id];
                return (
                  <div
                    key={ent.id}
                    className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleEntity(ent.id)}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#F3ECDF] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-[5px] bg-[#2D1C15] text-[#F0B41E] font-mono text-[11px] font-bold shrink-0">
                            {ent.number}
                          </span>
                          <p className="text-xs sm:text-sm font-extrabold text-[#2D1C15] truncate">
                            {ent.entity}
                          </p>
                        </div>
                        <p className="text-[11px] font-semibold text-[#3E482A] mt-0.5 pl-8">
                          {ent.nordicDrivers}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#6B4D3E] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#6B4D3E] shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-2 border-t border-[#2D1C15]/10 bg-[#FFFFFF] space-y-2.5 text-xs">
                        <div className="space-y-1">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#3E482A]">
                            Já ativo hoje no sistema
                          </p>
                          <ul className="space-y-1 text-[#4F362B] leading-snug">
                            {ent.alreadyActiveInApp.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-1 pt-1.5 border-t border-[#2D1C15]/8">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C5B12]">
                            Próximas melhorias aplicáveis
                          </p>
                          <ul className="space-y-1 text-[#4F362B] leading-snug">
                            {ent.nextUpgradesToApply.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-[#D99808] font-black shrink-0">→</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/10 px-2.5 py-2 text-[11px] font-bold text-[#2D1C15]">
                          Regra de Ouro: {ent.goldenRule}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Régua de Qualidade J9 tek (6 Perguntas Interativas) */}
          <div className="bg-[#2D1C15] text-[#FAF6EA] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="space-y-0.5">
                <h3 className="font-brand-sans font-extrabold text-sm uppercase tracking-wider text-[#F0B41E] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#F0B41E]" />
                  <span>6. Régua de Qualidade Nórdico-Suburbana (Filtro Antes de Publicar)</span>
                </h3>
                <p className="text-xs text-[#F5EDE3]/80">
                  Toque em cada critério para validar uma tela, prato, preço ou mensagem nova antes
                  de publicar:
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-extrabold tabular-nums ${
                    checkedQualityCount === NORDIC_QUALITY_CHECKLIST.length
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                      : 'bg-[#FDF7ED]/10 text-[#F0B41E] border border-[#F0B41E]/30'
                  }`}
                >
                  {checkedQualityCount}/{NORDIC_QUALITY_CHECKLIST.length} aprovados
                </span>
                {checkedQualityCount > 0 && (
                  <button
                    type="button"
                    onClick={resetQualityChecks}
                    className="h-7 px-2.5 rounded-md bg-[#FDF7ED]/10 hover:bg-[#FDF7ED]/20 text-[11px] font-bold text-[#FAF6EA] transition-colors"
                  >
                    Zerar
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {NORDIC_QUALITY_CHECKLIST.map((item, idx) => {
                const isChecked = Boolean(qualityChecks[item.pillar]);
                return (
                  <button
                    key={item.pillar}
                    type="button"
                    onClick={() => toggleQualityCheck(item.pillar)}
                    aria-pressed={isChecked}
                    className={`rounded-xl border p-3 space-y-1.5 text-left transition-colors ${
                      isChecked
                        ? 'bg-emerald-950/55 border-emerald-400/50'
                        : 'bg-[#FDF7ED]/[0.07] border-[#FDF7ED]/12 hover:bg-[#FDF7ED]/[0.11]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F0B41E]">
                        0{idx + 1} · {item.pillar}
                      </p>
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          isChecked ? 'text-emerald-400' : 'text-[#FAF6EA]/30'
                        }`}
                      />
                    </div>
                    <p className="text-xs text-[#FAF6EA]/90 leading-relaxed">{item.question}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
