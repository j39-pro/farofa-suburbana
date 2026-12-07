import {
  AcademyModuleId,
  KITCHEN_ACADEMY_MODULES,
} from '../data/kitchenAcademyCourse';
import {
  SAFETY_MANUAL_MODULES,
  SafetyModuleId,
} from '../data/safetyAndHealingManual';
import {
  OPERATIONAL_MANUALS,
  OperationalManualAudience,
} from '../data/operationalManuals';
import { ERROR_GUIDE_MODULES } from '../data/errorProceduresGuide';
import { SmartSearchEntry } from './smartSearchEngine';

interface BuildKnowledgeEntriesOptions {
  onOpenSafety: (moduleId: SafetyModuleId, searchTerm: string) => void;
  onOpenAcademy: (moduleId: AcademyModuleId, searchTerm: string) => void;
  onOpenManual?: (audience: OperationalManualAudience, searchTerm: string) => void;
  onOpenErrorGuide?: (searchTerm: string) => void;
}

export function buildKnowledgeSearchEntries({
  onOpenSafety,
  onOpenAcademy,
  onOpenManual,
  onOpenErrorGuide,
}: BuildKnowledgeEntriesOptions): SmartSearchEntry[] {
  const entries: SmartSearchEntry[] = [];

  // 1. Segurança & Vida (Primeiros Socorros, Alergias, Cura Natural, Farmácia Viva)
  for (const mod of SAFETY_MANUAL_MODULES) {
    const extraSafetyKeywords =
      mod.id === 'socorros'
        ? [
            'primeiros',
            'primeiros socorros',
            'socorro',
            'socorros',
            'emergencia',
            'queimadura',
            'corte',
            'engasgo',
            'desmaio',
            'samu',
            'bombeiro',
          ]
        : mod.id === 'alergias'
          ? ['alergia', 'alergias', 'restricao', 'intolerancia', 'gluten', 'lactose', 'anafilaxia']
          : mod.id === 'ancestral'
            ? ['cura', 'natural', 'ancestral', 'jejum', 'desjejum', 'elementos', 'saude', 'mente', 'espiritual']
            : ['farmacia', 'viva', 'ervas', 'cha', 'chas', 'plantas', 'remedio', 'natural'];

    entries.push({
      id: `safety-mod-${mod.id}`,
      title: mod.title,
      subtitle: mod.subtitle,
      category: 'Segurança & Vida',
      pathLabel: `Segurança & Vida · ${mod.shortLabel}`,
      intentId: 'safety-academy',
      keywords: [
        mod.shortLabel,
        mod.id,
        'manual',
        'seguranca',
        'vida',
        'saude',
        ...extraSafetyKeywords,
      ],
      body: mod.foundationNote,
      badgeText: mod.shortLabel,
      badgeTone: mod.id === 'socorros' ? 'gold' : 'olive',
      priority: 6,
      onSelect: () => onOpenSafety(mod.id, ''),
    });

    for (const chap of mod.chapters) {
      entries.push({
        id: `safety-chap-${chap.id}`,
        title: `Cap. ${chap.number} — ${chap.title}`,
        subtitle: chap.subtitle,
        category: 'Segurança & Vida',
        pathLabel: `Segurança & Vida · ${mod.shortLabel}`,
        intentId: 'safety-academy',
        keywords: [
          chap.title,
          chap.subtitle,
          mod.shortLabel,
          'seguranca',
          ...extraSafetyKeywords,
          `capitulo ${chap.number}`,
        ],
        body: chap.lessons.map((l) => `${l.title} ${l.summary}`).join(' '),
        priority: 4,
        onSelect: () => onOpenSafety(mod.id, chap.title),
      });

      for (const lesson of chap.lessons) {
        const bodyParts = [
          lesson.summary,
          lesson.naturalWisdom || '',
          lesson.ancestralRoots || '',
          lesson.caution || '',
          lesson.biblicalRef?.verse || '',
          lesson.biblicalRef?.application || '',
          lesson.universalPrinciple?.insight || '',
          ...(lesson.immediateProtocol || []),
          ...(lesson.steps || []),
        ];
        entries.push({
          id: `safety-lesson-${lesson.id}`,
          title: lesson.title,
          subtitle: lesson.summary,
          category: 'Segurança & Vida',
          pathLabel: `${mod.shortLabel} · Cap. ${chap.number}`,
          intentId: 'safety-academy',
          keywords: [chap.title, mod.shortLabel, lesson.title, ...extraSafetyKeywords],
          body: bodyParts.join(' '),
          priority: 2,
          onSelect: () => onOpenSafety(mod.id, lesson.title),
        });
      }
    }
  }

  // 2. Gastronomia & Sabedoria (Higienização, Cozinha, Gastronomia, Impressora 80mm, Finanças, Plantação)
  for (const mod of KITCHEN_ACADEMY_MODULES) {
    entries.push({
      id: `academy-mod-${mod.id}`,
      title: mod.title,
      subtitle: mod.subtitle,
      category: 'Gastronomia & Sabedoria',
      pathLabel: `Gastronomia · ${mod.tabLabel}`,
      intentId: 'safety-academy',
      keywords: [mod.tabLabel, mod.badge, mod.id, 'curso', 'aula', 'academia', 'gastronomia', 'sabedoria'],
      badgeText: mod.tabLabel,
      badgeTone: 'neutral',
      priority: 5,
      onSelect: () => onOpenAcademy(mod.id, ''),
    });

    for (const chap of mod.chapters) {
      entries.push({
        id: `academy-chap-${chap.id}`,
        title: `Cap. ${chap.number} — ${chap.title}`,
        subtitle: chap.subtitle,
        category: 'Gastronomia & Sabedoria',
        pathLabel: `Gastronomia · ${mod.tabLabel}`,
        intentId: 'safety-academy',
        keywords: [chap.title, chap.subtitle, mod.tabLabel, 'gastronomia', `capitulo ${chap.number}`],
        body: chap.lessons.map((l) => `${l.title} ${l.summary}`).join(' '),
        priority: 3,
        onSelect: () => onOpenAcademy(mod.id, chap.title),
      });

      for (const lesson of chap.lessons) {
        const bodyParts = [
          lesson.summary,
          lesson.naturalMethod || '',
          lesson.standardProtocol || '',
          lesson.proTip || '',
          lesson.safetyNote || '',
          lesson.biblicalRef?.reference || '',
          lesson.biblicalRef?.context || '',
          ...(lesson.steps || []),
        ];
        entries.push({
          id: `academy-lesson-${lesson.id}`,
          title: lesson.title,
          subtitle: lesson.summary,
          category: 'Gastronomia & Sabedoria',
          pathLabel: `${mod.tabLabel} · Cap. ${chap.number}`,
          intentId: 'safety-academy',
          keywords: [chap.title, mod.tabLabel, lesson.title],
          body: bodyParts.join(' '),
          priority: 2,
          onSelect: () => onOpenAcademy(mod.id, lesson.title),
        });
      }
    }
  }

  // 3. Manuais Operacionais (Administrador, Equipe, Clientes)
  if (onOpenManual) {
    for (const guide of OPERATIONAL_MANUALS) {
      entries.push({
        id: `op-manual-guide-${guide.id}`,
        title: `Manual · ${guide.title}`,
        subtitle: guide.subtitle,
        category: 'Manuais Operacionais',
        pathLabel: `Manuais · ${guide.tabLabel}`,
        intentId: 'safety-academy',
        keywords: ['manual', 'manuais', 'operacional', 'guia', guide.tabLabel, guide.id],
        badgeText: guide.tabLabel,
        badgeTone: 'neutral',
        priority: 4,
        onSelect: () => onOpenManual(guide.id, ''),
      });

      for (const sec of guide.sections) {
        for (const item of sec.items) {
          entries.push({
            id: `op-manual-item-${guide.id}-${sec.id}-${item.label}`,
            title: item.label,
            subtitle: item.description.slice(0, 140),
            category: 'Manuais Operacionais',
            pathLabel: `Manual ${guide.tabLabel} · ${sec.title}`,
            keywords: [sec.title, guide.tabLabel, 'manual', item.label],
            body: item.description,
            priority: 2,
            onSelect: () => onOpenManual(guide.id, item.label),
          });
        }
      }
    }
  }

  // 4. Central de Erros & Soluções (Diagnóstico 1 Clique)
  if (onOpenErrorGuide) {
    for (const mod of ERROR_GUIDE_MODULES) {
      for (const chap of mod.chapters) {
        for (const lesson of chap.lessons) {
          entries.push({
            id: `err-lesson-${lesson.id}`,
            title: `${lesson.code} · ${lesson.title}`,
            subtitle: lesson.oneClickSummary,
            category: 'Central de Erros',
            pathLabel: `Erros · ${mod.tabLabel}`,
            keywords: [
              'erro',
              'erros',
              'solucao',
              'reparo',
              'destravar',
              lesson.code,
              mod.tabLabel,
              ...lesson.matchPatterns,
            ],
            body: [lesson.screenMessage, lesson.summary, lesson.causeAndReason].join(' '),
            badgeText: lesson.origin === 'atual' ? 'Erro atual' : 'Preventivo',
            badgeTone: lesson.origin === 'atual' ? 'gold' : 'neutral',
            priority: 3,
            onSelect: () => onOpenErrorGuide(lesson.code),
          });
        }
      }
    }
  }

  return entries;
}
