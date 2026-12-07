import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Briefcase,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileDown,
  IdCard,
  Lightbulb,
  Megaphone,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DEVELOPER_BRAND,
  DEVELOPER_BRAND_FULL,
  DEVELOPER_BRAND_TAGLINE,
  DEVELOPER_CNPJ,
  DEVELOPER_NAME,
  DEVELOPER_WHATSAPP_DIGITS,
  DEVELOPER_WHATSAPP_DISPLAY,
} from '../../data/developer';
import { J9TekBrandLogo } from '../J9TekBrandLogo';
import {
  downloadScandinavianOfflineHtml,
  downloadScandinavianWordDoc,
  printScandinavianPdf,
} from '../../utils/scandinavianDocExporter';

const CARD_STORAGE_KEY = 'j9_business_card_profile_v1';
const PLAN_STORAGE_KEY = 'j9_sales_plan_checks_v1';
const IDEAS_STORAGE_KEY = 'j9_idea_flow_vault_v1';

type HubSubTab = 'cartao' | 'marketing' | 'ideias';
type CardThemeId = 'espresso' | 'linho' | 'obsidiana';
type IdeaTag = 'j9_tek' | 'farofa' | 'marketing' | 'produto' | 'operacao';
type IdeaStage = 'rascunho' | 'pronta' | 'aplicada';

interface BusinessCardProfile {
  fullName: string;
  roleTitle: string;
  slogan: string;
  whatsappDisplay: string;
  whatsappDigits: string;
  email: string;
  instagram: string;
  cityRegion: string;
  websiteUrl: string;
  qrTargetMode: 'estudio' | 'whatsapp';
  theme: CardThemeId;
}

interface StructuredIdea {
  id: string;
  title: string;
  tag: IdeaTag;
  stage: IdeaStage;
  painOrTrigger: string;
  audience: string;
  simpleSolution: string;
  realBenefit: string;
  freeNotes: string;
  createdAtLabel: string;
}

const IDEA_TAG_LABELS: Record<IdeaTag, string> = {
  j9_tek: 'J9 tek',
  farofa: 'Farofa',
  marketing: 'Marketing',
  produto: 'Novo Produto',
  operacao: 'Operação',
};

const IDEA_STAGE_LABELS: Record<IdeaStage, string> = {
  rascunho: 'Rascunho',
  pronta: 'Pronta p/ falar',
  aplicada: 'Aplicada',
};

const DEFAULT_CARD_PROFILE: BusinessCardProfile = {
  fullName: DEVELOPER_NAME,
  roleTitle: 'Fundador · Sistemas, Design & Soluções Práticas',
  slogan: 'Padrão Nórdico-Suburbano: ordem calma, leitura fácil e resultado real.',
  whatsappDisplay: DEVELOPER_WHATSAPP_DISPLAY,
  whatsappDigits: DEVELOPER_WHATSAPP_DIGITS,
  email: 'j39.pro@gmail.com',
  instagram: '@j9tek.solucoes',
  cityRegion: 'Zona Norte · Rio de Janeiro — RJ',
  websiteUrl:
    typeof window !== 'undefined'
      ? `${window.location.origin}/?j9=estudio`
      : 'https://farofasuburbana.ai.studio/?j9=estudio',
  qrTargetMode: 'estudio',
  theme: 'espresso',
};

const CARD_THEMES: Record<
  CardThemeId,
  {
    name: string;
    bg: string;
    bgHex: string;
    textHex: string;
    accentHex: string;
    mutedHex: string;
    borderHex: string;
    logoVariant: 'metallic-dark' | 'flat-light';
  }
> = {
  espresso: {
    name: 'Espresso & Dourado',
    bg: 'bg-[#2D1C15] text-[#FAF6EA]',
    bgHex: '#2D1C15',
    textHex: '#FAF6EA',
    accentHex: '#F0B41E',
    mutedHex: '#E7DAC9',
    borderHex: '#F0B41E',
    logoVariant: 'metallic-dark',
  },
  linho: {
    name: 'Linho Escandinavo',
    bg: 'bg-[#FAF6EA] text-[#2D1C15]',
    bgHex: '#FAF6EA',
    textHex: '#2D1C15',
    accentHex: '#3E482A',
    mutedHex: '#6B4D3E',
    borderHex: '#2D1C15',
    logoVariant: 'flat-light',
  },
  obsidiana: {
    name: 'Obsidiana & Aço',
    bg: 'bg-[#14161A] text-[#F2F4F7]',
    bgHex: '#14161A',
    textHex: '#F2F4F7',
    accentHex: '#D8DEE9',
    mutedHex: '#A7B0BE',
    borderHex: '#6D7480',
    logoVariant: 'metallic-dark',
  },
};

const JULIO_SKILLS_TO_VALUE = [
  {
    skill: 'Olho clínico para o atrito real (balcão, cozinha, entrega e idosos)',
    marketValue:
      'Você não vende “telinha bonita” — você elimina erro de pedido, fila no WhatsApp e estresse no horário de pico.',
    offerAngle: 'Sistemas que qualquer funcionário aprende em 5 minutos.',
  },
  {
    skill: 'Estética calma, simetria e leitura confortável (Padrão Nórdico-Suburbano)',
    marketValue:
      'Transforma comércios de bairro em marcas com aparência profissional que passam confiança imediata.',
    offerAngle: 'Identidade visual + vitrine digital com padrão de marca grande.',
  },
  {
    skill: 'Mentalidade econômica e sustentável (R$ 0 em firula, foco no essencial)',
    marketValue:
      'O comerciante não fica refém de comissão de aplicativo grande nem de servidores caros.',
    offerAngle: 'App próprio, leve, offline e com custo mínimo de manutenção.',
  },
  {
    skill: 'Ética, retidão e transparência no trato humano',
    marketValue:
      'No comércio local, indicação boca a boca vale ouro: quem confia no seu caráter te indica para outros 5 donos.',
    offerAngle: 'Relacionamento direto com o criador, sem promessas vazias.',
  },
];

const READY_BIOS = [
  {
    id: 'bio-whatsapp',
    channel: 'WhatsApp Business (Descrição)',
    text: `J9 tek — Design & Soluções | Por Julio Miceli.\nSistemas leves, cardápios e catálogos digitais sem comissão, identidade visual e organização prática para comércios reais.\nZona Norte — RJ · Atendimento presencial e online.`,
  },
  {
    id: 'bio-instagram',
    channel: 'Instagram (Bio Curta)',
    text: `J9 tek — Design & Soluções\nApps próprios, identidade visual e ordem operacional para o comércio local.\nPadrão calmo, bonito e funcional · RJ\nVeja um sistema ao vivo abaixo`,
  },
  {
    id: 'bio-pitch',
    channel: 'Apresentação Falada (30 segundos)',
    text: `Eu sou o Julio, fundador da J9 tek. Eu crio aplicativos próprios de pedidos, identidade visual e organização prática para restaurantes e comércios de bairro — sem cobrar comissão por venda, funcionando até com internet fraca e tão simples que qualquer cliente ou funcionário usa sem travar.`,
  },
];

const SERENE_SALES_SCRIPTS = [
  {
    id: 'script-vizinho',
    title: '1. Abordagem para Comerciante do Bairro (Sem parecer vendedor chato)',
    when: 'Quando você conhece o dono ou frequenta o estabelecimento.',
    message:
      'Olá, [Nome]! Tudo bem? Aqui é o Julio, aqui da região. Desenvolvi um sistema próprio de pedidos, cardápio e gestão (como este que fiz para o Farofa Suburbana) que roda direto no link do WhatsApp sem cobrar comissão por venda. Posso te mandar o link só para você conhecer sem compromisso? Acho que combina muito com o nível do seu trabalho.',
  },
  {
    id: 'script-demo',
    title: '2. Envio da Demonstração Ao Vivo + Página J9 tek',
    when: 'Quando a pessoa demonstra interesse em ver o seu trabalho.',
    message:
      'Fico feliz pelo interesse, [Nome]! Este aqui é um sistema real que eu construí rodando hoje: [LINK_APP]\nE aqui está a apresentação rápida da minha marca J9 tek com os formatos de trabalho: [LINK_ESTUDIO]\nDá uma olhada com calma no celular. Se fizer sentido para o seu negócio, a gente toma um café ou conversa 10 minutinhos para desenhar sob medida para você.',
  },
  {
    id: 'script-indicacao',
    title: '3. Pedido Honesto de Indicação',
    when: 'Para amigos, clientes satisfeitos ou parceiros que admiram seu capricho.',
    message:
      'Fala, [Nome]! Estou consolidando oficialmente a minha marca J9 tek — Design & Soluções (criação de apps de pedidos, identidade visual, cartões e organização para comércios locais). Se você conhecer algum dono de restaurante, padaria, mercado ou loja que esteja cansado de bagunça no WhatsApp ou de pagar taxa alta em app, lembra de mim! Te mando meu cartão digital para facilitar.',
  },
  {
    id: 'script-retorno',
    title: '4. Acompanhamento Gentil (48h depois, sem pressão)',
    when: 'Se você enviou o link e o dono ainda não respondeu na correria.',
    message:
      'Oi, [Nome], tudo tranquilo? Sei que a rotina do comércio é corrida. Passando só para saber se você conseguiu abrir o link da demonstração e se ficou alguma dúvida. Fico à disposição no seu tempo, sem pressa nenhuma!',
  },
  {
    id: 'script-proposta',
    title: '5. Abertura de Proposta Justa (Padrão Tillit)',
    when: 'Quando o cliente pergunta “quanto custa?”.',
    message:
      'Eu trabalho com transparência total, [Nome]: prefiro entender primeiro o tamanho do seu movimento para não te cobrar nada que você não vai usar. Tenho desde o formato Começo Enxuto (catálogo/cardápio com pedido estruturado no WhatsApp e identidade limpa) até a Operação Completa com painel do dono e controle interno. Me conta em 2 linhas como você recebe pedidos hoje que eu te passo o valor certinho.',
  },
];

const FOUR_WEEK_LAUNCH_PLAN = [
  {
    id: 'w1-1',
    week: 'Semana 1 · Base Profissional',
    task: 'Atualizar foto, bio e link do Estúdio J9 tek no WhatsApp Business e Instagram.',
  },
  {
    id: 'w1-2',
    week: 'Semana 1 · Base Profissional',
    task: 'Baixar seu Cartão de Visita PNG aqui no painel e imprimir 1 folha (8 cartões) para andar sempre no bolso.',
  },
  {
    id: 'w2-1',
    week: 'Semana 2 · Prova Viva',
    task: 'Gravar um vídeo de 40 segundos na tela do celular mostrando o app do Farofa Suburbana funcionando (pedido + cozinha + fotos).',
  },
  {
    id: 'w2-2',
    week: 'Semana 2 · Prova Viva',
    task: 'Listar 10 comércios reais da sua região (marmitaria, padaria, açougue, lanchonete, salão) que precisam de organização.',
  },
  {
    id: 'w3-1',
    week: 'Semana 3 · Conversas Reais',
    task: 'Enviar a Mensagem Serena nº 1 para 5 donos da lista (sem spam, falando pelo nome de cada um).',
  },
  {
    id: 'w3-2',
    week: 'Semana 3 · Conversas Reais',
    task: 'Pedir indicação honesta para 5 pessoas de confiança usando o cartão digital com QR Code.',
  },
  {
    id: 'w4-1',
    week: 'Semana 4 · Fechamento & Rotina',
    task: 'Apresentar demonstração ao vivo para os interessados e fechar o 1º projeto replicável da J9 tek.',
  },
  {
    id: 'w4-2',
    week: 'Semana 4 · Fechamento & Rotina',
    task: 'Registrar no Organizador de Ideias tudo que os comerciantes pediram — isso vira seu próximo serviço.',
  },
];

function loadCardProfile(): BusinessCardProfile {
  try {
    const raw = localStorage.getItem(CARD_STORAGE_KEY);
    if (!raw) return DEFAULT_CARD_PROFILE;
    return { ...DEFAULT_CARD_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CARD_PROFILE;
  }
}

function loadPlanChecks(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(PLAN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadIdeas(): StructuredIdea[] {
  try {
    const raw = localStorage.getItem(IDEAS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildIdeaExecutivePitch(idea: StructuredIdea): {
  clearSummary: string;
  clientSpeech: string;
  nextAction: string;
} {
  const title = idea.title.trim() || 'Nova solução J9 tek';
  const pain = idea.painOrTrigger.trim();
  const audience = idea.audience.trim() || 'clientes e equipe do dia a dia';
  const solution = idea.simpleSolution.trim();
  const benefit = idea.realBenefit.trim();
  const free = idea.freeNotes.trim();

  const clearSummary = [
    `${title}:`,
    pain ? `resolve o problema de ${pain.replace(/\.$/, '')}` : 'traz mais ordem e clareza',
    `para ${audience.replace(/\.$/, '')}`,
    solution ? `por meio de ${solution.replace(/\.$/, '')}.` : '.',
    benefit ? `Resultado esperado: ${benefit.replace(/\.$/, '')}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const clientSpeech = [
    `“Percebi que ${pain ? pain.replace(/\.$/, '') : 'essa etapa gera perda de tempo e desgaste'} para ${audience.replace(/\.$/, '')}.`,
    solution
      ? `A ideia é resolver de forma simples e limpa: ${solution.replace(/\.$/, '')}.`
      : 'A ideia é simplificar isso em poucos toques.',
    benefit
      ? `Na prática, isso entrega ${benefit.replace(/\.$/, '')}.”`
      : 'Na prática, traz mais calma, velocidade e profissionalismo.”',
  ].join(' ');

  const nextAction = free
    ? `Validar em rascunho simples usando estas anotações: ${free.slice(0, 180)}${free.length > 180 ? '...' : ''}`
    : `Testar uma versão enxuta de "${title}" com 1 usuário real e validar na Régua Nórdico-Suburbana.`;

  return { clearSummary, clientSpeech, nextAction };
}

interface DevJ9StudioMarketingHubProps {
  onOpenStudioShowcase?: () => void;
}

export const DevJ9StudioMarketingHub: React.FC<DevJ9StudioMarketingHubProps> = ({
  onOpenStudioShowcase,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<HubSubTab>('cartao');
  const [card, setCard] = useState<BusinessCardProfile>(() => loadCardProfile());
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [cardFeedback, setCardFeedback] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [planChecks, setPlanChecks] = useState<Record<string, boolean>>(() =>
    loadPlanChecks()
  );

  // Idea Flow Organizer state
  const [ideas, setIdeas] = useState<StructuredIdea[]>(() => loadIdeas());
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaTag, setIdeaTag] = useState<IdeaTag>('j9_tek');
  const [ideaPain, setIdeaPain] = useState('');
  const [ideaAudience, setIdeaAudience] = useState('');
  const [ideaSolution, setIdeaSolution] = useState('');
  const [ideaBenefit, setIdeaBenefit] = useState('');
  const [ideaFreeNotes, setIdeaFreeNotes] = useState('');
  const [ideaFilter, setIdeaFilter] = useState<'todos' | IdeaTag>('todos');
  const [ideaSearch, setIdeaSearch] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(CARD_STORAGE_KEY, JSON.stringify(card));
    } catch {
      // ignore storage errors
    }
  }, [card]);

  useEffect(() => {
    try {
      localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(planChecks));
    } catch {
      // ignore storage errors
    }
  }, [planChecks]);

  useEffect(() => {
    try {
      localStorage.setItem(IDEAS_STORAGE_KEY, JSON.stringify(ideas.slice(0, 120)));
    } catch {
      // ignore storage errors
    }
  }, [ideas]);

  const effectiveQrUrl = useMemo(() => {
    if (card.qrTargetMode === 'whatsapp') {
      const digits = card.whatsappDigits.replace(/\D/g, '') || DEVELOPER_WHATSAPP_DIGITS;
      return `https://wa.me/${digits}?text=${encodeURIComponent(
        `Olá, ${card.fullName}! Escaneie seu cartão da ${DEVELOPER_BRAND_FULL} e quero conversar sobre um projeto.`
      )}`;
    }
    return card.websiteUrl.trim() || DEFAULT_CARD_PROFILE.websiteUrl;
  }, [card.qrTargetMode, card.whatsappDigits, card.fullName, card.websiteUrl]);

  useEffect(() => {
    let cancelled = false;
    const theme = CARD_THEMES[card.theme];
    QRCode.toDataURL(effectiveQrUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: theme.bgHex === '#FAF6EA' ? '#2D1C15' : '#14161A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveQrUrl, card.theme]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setCardFeedback('Não foi possível copiar automaticamente neste aparelho.');
    }
  };

  const renderBusinessCardPngDataUrl = async (): Promise<string> => {
    const theme = CARD_THEMES[card.theme];
    const width = 1050;
    const height = 600;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas indisponível.');

    // Clean Scandinavian card background
    ctx.fillStyle = theme.bgHex;
    ctx.fillRect(0, 0, width, height);

    // Subtle hairline border
    ctx.strokeStyle = theme.accentHex;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, width - 48, height - 48);
    ctx.globalAlpha = 1;

    // Top thin gold/olive architectural line
    ctx.fillStyle = theme.accentHex;
    ctx.fillRect(58, 58, 120, 5);

    // Brand Title
    ctx.fillStyle = theme.textHex;
    ctx.font = '800 54px "Plus Jakarta Sans", "Montserrat", sans-serif';
    ctx.fillText(DEVELOPER_BRAND, 58, 126);

    ctx.fillStyle = theme.accentHex;
    ctx.font = '600 20px "Plus Jakarta Sans", "Montserrat", sans-serif';
    ctx.fillText(DEVELOPER_BRAND_TAGLINE.toUpperCase(), 58, 158);

    // Founder Name & Role
    ctx.fillStyle = theme.textHex;
    ctx.font = '700 32px "Plus Jakarta Sans", "Montserrat", sans-serif';
    ctx.fillText(card.fullName, 58, 250);

    ctx.fillStyle = theme.mutedHex;
    ctx.font = '500 21px "Plus Jakarta Sans", "Montserrat", sans-serif';
    ctx.fillText(card.roleTitle.slice(0, 54), 58, 286);

    // Slogan (wrapped max 2 lines)
    ctx.fillStyle = theme.accentHex;
    ctx.font = '600 18px "Plus Jakarta Sans", "Montserrat", sans-serif';
    const sloganWords = card.slogan.split(/\s+/);
    let line1 = '';
    let line2 = '';
    for (const w of sloganWords) {
      if ((line1 + ' ' + w).trim().length <= 54) {
        line1 = (line1 + ' ' + w).trim();
      } else {
        line2 = (line2 + ' ' + w).trim();
      }
    }
    ctx.fillText(line1, 58, 336);
    if (line2) ctx.fillText(line2.slice(0, 58), 58, 362);

    // Contact Details
    ctx.fillStyle = theme.textHex;
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(`WhatsApp: ${card.whatsappDisplay}`, 58, 434);

    ctx.fillStyle = theme.mutedHex;
    ctx.font = '500 19px "Plus Jakarta Sans", "Montserrat", sans-serif';
    ctx.fillText(`${card.email}  ·  ${card.instagram}`, 58, 468);
    ctx.fillText(`${card.cityRegion}  ·  CNPJ ${DEVELOPER_CNPJ}`, 58, 500);

    // QR Code white tile on right
    if (qrDataUrl) {
      const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = qrDataUrl;
      });
      const qrBoxSize = 232;
      const qrX = width - qrBoxSize - 68;
      const qrY = 152;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 16);
      ctx.fill();
      ctx.drawImage(qrImg, qrX + 14, qrY + 14, qrBoxSize - 28, qrBoxSize - 28);

      ctx.fillStyle = theme.accentHex;
      ctx.font = '700 15px "Plus Jakarta Sans", "Montserrat", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        card.qrTargetMode === 'estudio' ? 'APONTE PARA VER O ESTÚDIO' : 'APONTE PARA CHAMAR NO WHATS',
        qrX + qrBoxSize / 2,
        qrY + qrBoxSize + 30
      );
      ctx.textAlign = 'left';
    }

    return canvas.toDataURL('image/png');
  };

  const handleDownloadCardPng = async () => {
    try {
      const pngUrl = await renderBusinessCardPngDataUrl();
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `cartao-visita-j9tek-${card.theme}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setCardFeedback('Cartão de visita PNG em alta resolução baixado com sucesso!');
    } catch {
      setCardFeedback('Não foi possível gerar o PNG neste navegador.');
    }
  };

  const handlePrintA4Sheet = async () => {
    try {
      const pngUrl = await renderBusinessCardPngDataUrl();
      const cardsHtml = Array.from({ length: 8 })
        .map(
          () =>
            `<div class="slot"><img src="${pngUrl}" alt="Cartão J9 tek" /></div>`
        )
        .join('');
      const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Folha A4 — 8 Cartões de Visita J9 tek</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  body { margin: 0; font-family: sans-serif; background: #fff; }
  .grid { display: grid; grid-template-columns: repeat(2, 90mm); grid-auto-rows: 52mm; gap: 6mm; justify-content: center; padding-top: 8mm; }
  .slot { width: 90mm; height: 52mm; border: 0.3mm dashed #bbb; overflow: hidden; box-sizing: border-box; break-inside: avoid; page-break-inside: avoid; }
  .slot img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tip { text-align: center; font-size: 11px; color: #555; margin-top: 8mm; }
  @media print { .tip { display: none; } }
</style>
</head>
<body>
  <div class="grid">${cardsHtml}</div>
  <p class="tip">8 cartões padrão (9×5cm) em folha A4 — papel couché ou vergê 250g–300g.</p>
</body>
</html>`;

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        document.body.removeChild(iframe);
        setCardFeedback('Não foi possível preparar a impressão neste navegador. Use "Baixar PNG".');
        return;
      }
      doc.open();
      doc.write(html);
      doc.close();
      window.setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setCardFeedback('Folha A4 com 8 cartões enviada para impressão/PDF.');
        } finally {
          window.setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          }, 1500);
        }
      }, 260);
    } catch {
      setCardFeedback('Erro ao montar folha A4 de impressão.');
    }
  };

  const handleCreateIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaTitle.trim() && !ideaPain.trim() && !ideaFreeNotes.trim()) return;
    const autoTitle =
      ideaTitle.trim() ||
      ideaSolution.trim().slice(0, 52) ||
      ideaPain.trim().slice(0, 52) ||
      ideaFreeNotes.trim().slice(0, 52) ||
      'Nova Ideia J9 tek';

    const newIdea: StructuredIdea = {
      id: `idea_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: autoTitle,
      tag: ideaTag,
      stage: 'pronta',
      painOrTrigger: ideaPain.trim(),
      audience: ideaAudience.trim(),
      simpleSolution: ideaSolution.trim(),
      realBenefit: ideaBenefit.trim(),
      freeNotes: ideaFreeNotes.trim(),
      createdAtLabel: new Date().toLocaleDateString('pt-BR'),
    };
    setIdeas((prev) => [newIdea, ...prev]);
    setIdeaTitle('');
    setIdeaPain('');
    setIdeaAudience('');
    setIdeaSolution('');
    setIdeaBenefit('');
    setIdeaFreeNotes('');
  };

  const filteredIdeas = useMemo(() => {
    const q = ideaSearch.trim().toLowerCase();
    return ideas.filter((item) => {
      if (ideaFilter !== 'todos' && item.tag !== ideaFilter) return false;
      if (!q) return true;
      return [
        item.title,
        item.painOrTrigger,
        item.audience,
        item.simpleSolution,
        item.realBenefit,
        item.freeNotes,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [ideas, ideaFilter, ideaSearch]);

  const buildIdeasMarkdown = () => {
    const lines: string[] = [
      '# Caderno de Fluxo de Ideias — J9 tek & Julio Miceli',
      '> Ideias organizadas do jeito claro: dor percebida, público, solução simples e fala pronta.',
      '',
    ];
    if (ideas.length === 0) {
      lines.push('Nenhuma ideia registrada ainda.');
    } else {
      ideas.forEach((idea, idx) => {
        const pitch = buildIdeaExecutivePitch(idea);
        lines.push(`## ${idx + 1}. ${idea.title} (${IDEA_TAG_LABELS[idea.tag]} · ${IDEA_STAGE_LABELS[idea.stage]})`);
        lines.push(`- **Síntese clara:** ${pitch.clearSummary}`);
        lines.push(`- **Como explicar para um cliente/sócio:** ${pitch.clientSpeech}`);
        lines.push(`- **Próximo passo prático:** ${pitch.nextAction}`);
        if (idea.freeNotes) lines.push(`- **Palavras soltas originais:** ${idea.freeNotes}`);
        lines.push('');
      });
    }
    return lines.join('\n');
  };

  const activeTheme = CARD_THEMES[card.theme];
  const completedPlanCount = FOUR_WEEK_LAUNCH_PLAN.filter((p) => planChecks[p.id]).length;
  const appUrlForScripts =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://farofasuburbana.ai.studio';

  return (
    <div className="space-y-4">
      {/* Header & 3 Symmetrical Subtabs */}
      <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-bold text-[#3E482A]">
              Empreendimento J9 tek — Design &amp; Soluções · Central Profissional do Fundador
            </p>
            <h2 className="font-brand-header-title font-bold text-base sm:text-lg text-[#2D1C15] leading-snug">
              Marketing Profissional, Cartão de Visita &amp; Organizador de Ideias
            </h2>
            <p className="text-xs text-[#6B4D3E] leading-relaxed">
              Tudo organizado para você começar a vender suas habilidades com segurança, entregar seu cartão com QR Code para o mini-site da <strong>J9 tek</strong> e transformar qualquer pensamento solto em texto claro.
            </p>
          </div>

          {onOpenStudioShowcase && (
            <button
              type="button"
              onClick={onOpenStudioShowcase}
              className="min-h-[42px] px-4 rounded-lg bg-[#2D1C15] hover:bg-[#3B261D] text-[#F0B41E] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>Abrir Mini-Site J9 tek</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#2D1C15]/10">
          {(
            [
              { id: 'cartao', label: '1. Cartão de Visita & QR', icon: IdCard },
              { id: 'marketing', label: '2. Marketing & Vendas', icon: Megaphone },
              {
                id: 'ideias',
                label: `3. Fluxo de Ideias (${ideas.length})`,
                icon: Lightbulb,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`min-h-[42px] px-3 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? 'bg-[#3E482A] text-[#FAF6EA] border-[#3E482A]'
                    : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14 hover:bg-[#EFE7DA]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: CARTÃO DE VISITA PROFISSIONAL + QR CODE + DOWNLOAD PNG + A4 */}
      {activeSubTab === 'cartao' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Live Card Preview */}
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#2D1C15]">
                  Prévia Real do Cartão (9×5 cm · Frente + QR)
                </h3>
                <p className="text-[11px] text-[#6B4D3E]">
                  O QR Code leva o cliente direto para a página do Estúdio J9 tek ou para o seu WhatsApp.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(Object.keys(CARD_THEMES) as CardThemeId[]).map((tid) => (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setCard((prev) => ({ ...prev, theme: tid }))}
                    className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-bold border transition-colors ${
                      card.theme === tid
                        ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                        : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14'
                    }`}
                  >
                    {CARD_THEMES[tid].name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Rendered 1.75:1 Card */}
            <div
              className={`rounded-2xl p-5 sm:p-6 border shadow-md aspect-[1.75/1] flex flex-col justify-between relative overflow-hidden ${activeTheme.bg}`}
              style={{ borderColor: `${activeTheme.borderHex}55` }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div
                    className="w-12 h-1 rounded-full mb-2"
                    style={{ backgroundColor: activeTheme.accentHex }}
                  />
                  <J9TekBrandLogo
                    variant={activeTheme.logoVariant}
                    layout="wordmark"
                    className="h-10 sm:h-12 w-auto"
                    ariaLabel={DEVELOPER_BRAND_FULL}
                  />
                </div>

                {qrDataUrl && (
                  <div className="bg-[#FFFFFF] p-1.5 rounded-xl shrink-0 text-center shadow-sm">
                    <img
                      src={qrDataUrl}
                      alt="QR Code J9 tek"
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 sm:w-24 sm:h-24 block"
                    />
                    <span className="block text-[8px] font-extrabold uppercase tracking-wider text-[#2D1C15] mt-1">
                      {card.qrTargetMode === 'estudio' ? 'Ver Estúdio' : 'WhatsApp'}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-2">
                <div>
                  <p className="text-sm sm:text-base font-extrabold leading-tight">
                    {card.fullName}
                  </p>
                  <p className="text-[11px] sm:text-xs opacity-85">{card.roleTitle}</p>
                </div>
                <p
                  className="text-[11px] font-semibold leading-snug"
                  style={{ color: activeTheme.accentHex }}
                >
                  {card.slogan}
                </p>
                <div className="pt-1.5 border-t border-current/15 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] sm:text-[11px] opacity-90">
                  <span className="font-price font-bold">{card.whatsappDisplay}</span>
                  <span>{card.email}</span>
                  <span>{card.instagram}</span>
                  <span>{card.cityRegion}</span>
                </div>
              </div>
            </div>

            {cardFeedback && (
              <p className="text-xs font-semibold text-[#3E482A] bg-[#EEF3EB] border border-[#3E482A]/25 rounded-lg px-3 py-2">
                {cardFeedback}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => void handleDownloadCardPng()}
                className="min-h-[42px] px-3 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4 text-[#F0B41E]" />
                <span>Baixar PNG (WhatsApp)</span>
              </button>
              <button
                type="button"
                onClick={() => void handlePrintA4Sheet()}
                className="min-h-[42px] px-3 rounded-lg bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/16 text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4 text-[#3E482A]" />
                <span>Imprimir A4 (8 un.)</span>
              </button>
              <button
                type="button"
                onClick={() => void copyText('card-qr-url', effectiveQrUrl)}
                className="min-h-[42px] px-3 rounded-lg bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/16 text-[#2D1C15] text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                {copiedKey === 'card-qr-url' ? (
                  <Check className="w-4 h-4 text-[#3E482A]" />
                ) : (
                  <ClipboardCopy className="w-4 h-4 text-[#3E482A]" />
                )}
                <span>{copiedKey === 'card-qr-url' ? 'Link Copiado' : 'Copiar Link QR'}</span>
              </button>
            </div>
          </div>

          {/* Editable Card Fields */}
          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#2D1C15]">
              Personalizar Dados do Cartão
            </h3>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="font-bold text-[#6B4D3E] block mb-1">Nome no Cartão</label>
                <input
                  type="text"
                  value={card.fullName}
                  onChange={(e) => setCard((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15] font-semibold"
                />
              </div>
              <div>
                <label className="font-bold text-[#6B4D3E] block mb-1">Cargo / Especialidade</label>
                <input
                  type="text"
                  value={card.roleTitle}
                  onChange={(e) => setCard((p) => ({ ...p, roleTitle: e.target.value }))}
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                />
              </div>
              <div>
                <label className="font-bold text-[#6B4D3E] block mb-1">Frase de Posicionamento</label>
                <input
                  type="text"
                  value={card.slogan}
                  onChange={(e) => setCard((p) => ({ ...p, slogan: e.target.value }))}
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[#6B4D3E] block mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={card.whatsappDisplay}
                    onChange={(e) =>
                      setCard((p) => ({
                        ...p,
                        whatsappDisplay: e.target.value,
                        whatsappDigits: e.target.value.replace(/\D/g, ''),
                      }))
                    }
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15] font-price"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#6B4D3E] block mb-1">Instagram</label>
                  <input
                    type="text"
                    value={card.instagram}
                    onChange={(e) => setCard((p) => ({ ...p, instagram: e.target.value }))}
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[#6B4D3E] block mb-1">E-mail</label>
                  <input
                    type="email"
                    value={card.email}
                    onChange={(e) => setCard((p) => ({ ...p, email: e.target.value }))}
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#6B4D3E] block mb-1">Região</label>
                  <input
                    type="text"
                    value={card.cityRegion}
                    onChange={(e) => setCard((p) => ({ ...p, cityRegion: e.target.value }))}
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-[#6B4D3E] block mb-1">Destino do QR Code</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCard((p) => ({ ...p, qrTargetMode: 'estudio' }))}
                    className={`min-h-[36px] rounded-lg border font-bold ${
                      card.qrTargetMode === 'estudio'
                        ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                        : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14'
                    }`}
                  >
                    Mini-Site J9 tek
                  </button>
                  <button
                    type="button"
                    onClick={() => setCard((p) => ({ ...p, qrTargetMode: 'whatsapp' }))}
                    className={`min-h-[36px] rounded-lg border font-bold ${
                      card.qrTargetMode === 'whatsapp'
                        ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                        : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14'
                    }`}
                  >
                    Direto WhatsApp
                  </button>
                </div>
              </div>
              <div>
                <label className="font-bold text-[#6B4D3E] block mb-1">
                  Link do Site / Mini-Site J9 tek
                </label>
                <input
                  type="url"
                  value={card.websiteUrl}
                  onChange={(e) => setCard((p) => ({ ...p, websiteUrl: e.target.value }))}
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15] text-[11px]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MARKETING PROFISSIONAL, HABILIDADES E PLANO DE 4 SEMANAS */}
      {activeSubTab === 'marketing' && (
        <div className="space-y-4">
          {/* Skills -> Commercial Value */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#3E482A]" />
              <h3 className="text-sm font-extrabold text-[#2D1C15]">
                Suas Habilidades Traduzidas em Argumento de Venda Real
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {JULIO_SKILLS_TO_VALUE.map((item) => (
                <div
                  key={item.skill}
                  className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3.5 space-y-1.5"
                >
                  <p className="text-xs font-extrabold text-[#2D1C15]">{item.skill}</p>
                  <p className="text-xs text-[#4F362B] leading-relaxed">{item.marketValue}</p>
                  <p className="text-[11px] font-bold text-[#3E482A] pt-1 border-t border-[#2D1C15]/10">
                    Como ofertar: {item.offerAngle}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Ready Bios */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#3E482A]" />
              <h3 className="text-sm font-extrabold text-[#2D1C15]">
                Textos Prontos de Perfil &amp; Apresentação (Copiar em 1 Toque)
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {READY_BIOS.map((bio) => (
                <div
                  key={bio.id}
                  className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <p className="text-xs font-extrabold text-[#3E482A]">{bio.channel}</p>
                    <p className="text-xs text-[#2D1C15] whitespace-pre-line leading-relaxed">
                      {bio.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyText(bio.id, bio.text)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/15 text-xs font-bold text-[#2D1C15] inline-flex items-center justify-center gap-1.5"
                  >
                    {copiedKey === bio.id ? (
                      <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                    ) : (
                      <ClipboardCopy className="w-3.5 h-3.5 text-[#3E482A]" />
                    )}
                    <span>{copiedKey === bio.id ? 'Copiado' : 'Copiar Texto'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 5 Serene Sales Messages */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#2D1C15]">
                5 Mensagens de Abordagem Serena (Padrão Tillit / Sem Forçar Venda)
              </h3>
              <p className="text-xs text-[#6B4D3E]">
                Respeitosas, humanas e diretas — exatamente do jeito que você gosta de receber.
              </p>
            </div>
            <div className="space-y-2.5">
              {SERENE_SALES_SCRIPTS.map((script) => {
                const resolvedText = script.message
                  .replace('[LINK_APP]', appUrlForScripts)
                  .replace('[LINK_ESTUDIO]', card.websiteUrl || DEFAULT_CARD_PROFILE.websiteUrl);
                return (
                  <div
                    key={script.id}
                    className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#2D1C15]">{script.title}</p>
                        <p className="text-[11px] text-[#6B4D3E]">{script.when}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void copyText(script.id, resolvedText)}
                          className="min-h-[34px] px-2.5 rounded-md bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/15 text-[11px] font-bold text-[#2D1C15] inline-flex items-center gap-1"
                        >
                          {copiedKey === script.id ? (
                            <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                          ) : (
                            <ClipboardCopy className="w-3.5 h-3.5 text-[#3E482A]" />
                          )}
                          <span>{copiedKey === script.id ? 'Copiado' : 'Copiar'}</span>
                        </button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(resolvedText)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] px-2.5 rounded-md bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#F0B41E]" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                    <p className="text-xs text-[#4F362B] whitespace-pre-line leading-relaxed bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                      {resolvedText}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Week Execution Checklist */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#2D1C15]">
                  Plano Prático de 4 Semanas para Consolidar a J9 tek
                </h3>
                <p className="text-xs text-[#6B4D3E]">
                  Um passo firme por vez, sem ansiedade e sem sobrecarga.
                </p>
              </div>
              <span className="font-price text-xs font-extrabold text-[#3E482A] tabular-nums">
                {completedPlanCount}/{FOUR_WEEK_LAUNCH_PLAN.length} concluídos
              </span>
            </div>
            <div className="divide-y divide-[#2D1C15]/10 border border-[#2D1C15]/12 rounded-xl overflow-hidden">
              {FOUR_WEEK_LAUNCH_PLAN.map((step) => {
                const checked = Boolean(planChecks[step.id]);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() =>
                      setPlanChecks((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                    }
                    className={`w-full px-3.5 py-2.5 flex items-start gap-2.5 text-left transition-colors ${
                      checked ? 'bg-[#EEF3EB]/70' : 'bg-[#FFFFFF] hover:bg-[#FAF6EA]'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        checked ? 'text-[#3E482A]' : 'text-[#2D1C15]/25'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#3E482A]">{step.week}</p>
                      <p
                        className={`text-xs leading-snug ${
                          checked ? 'line-through text-[#6B4D3E]' : 'font-semibold text-[#2D1C15]'
                        }`}
                      >
                        {step.task}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ORGANIZADOR DE FLUXO DE IDEIAS ("DA CABEÇA PARA O PAPEL CLARO") */}
      {activeSubTab === 'ideias' && (
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
              <div className="space-y-0.5">
                <h3 className="text-sm font-extrabold text-[#2D1C15] flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-[#3E482A]" />
                  <span>Organizador de Fluxo de Ideias (Da Cabeça para o Papel Claro)</span>
                </h3>
                <p className="text-xs text-[#6B4D3E] leading-relaxed">
                  Escreva do jeito que vier à mente — mesmo em palavras soltas. O organizador monta automaticamente o resumo limpo, a fala pronta para apresentar ao cliente e o próximo passo prático.
                </p>
              </div>
              {ideas.length > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      downloadScandinavianOfflineHtml({
                        fileName: 'fluxo_de_ideias_j9_tek',
                        title: 'Caderno de Fluxo de Ideias — J9 tek',
                        subtitle: 'Ideias organizadas em clareza prática por Julio Miceli',
                        markdown: buildIdeasMarkdown(),
                        footerNote: 'J9 tek — Design & Soluções · Caderno Pessoal',
                      })
                    }
                    className="min-h-[34px] px-2.5 rounded-md bg-[#3E482A] text-[#FAF6EA] text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>HTML</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadScandinavianWordDoc({
                        fileName: 'fluxo_de_ideias_j9_tek',
                        title: 'Caderno de Fluxo de Ideias — J9 tek',
                        subtitle: 'Ideias organizadas em clareza prática por Julio Miceli',
                        markdown: buildIdeasMarkdown(),
                        footerNote: 'J9 tek — Design & Soluções · Caderno Pessoal',
                      })
                    }
                    className="min-h-[34px] px-2.5 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/15 text-[#2D1C15] text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>Word</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      printScandinavianPdf({
                        title: 'Caderno de Fluxo de Ideias — J9 tek',
                        subtitle: 'Ideias organizadas em clareza prática por Julio Miceli',
                        markdown: buildIdeasMarkdown(),
                        footerNote: 'J9 tek — Design & Soluções · Caderno Pessoal',
                      })
                    }
                    className="min-h-[34px] px-2.5 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/15 text-[#2D1C15] text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#3E482A]" />
                    <span>PDF</span>
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={handleCreateIdea} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                <div className="md:col-span-7">
                  <label className="text-[11px] font-bold text-[#6B4D3E] block mb-1">
                    Nome curto da ideia (ou deixe vazio que eu monto)
                  </label>
                  <input
                    type="text"
                    value={ideaTitle}
                    onChange={(e) => setIdeaTitle(e.target.value)}
                    placeholder="Ex.: Mini-site J9 tek no botão do rodapé / App para padaria do bairro"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/18 text-xs font-semibold text-[#2D1C15]"
                  />
                </div>
                <div className="md:col-span-5">
                  <label className="text-[11px] font-bold text-[#6B4D3E] block mb-1">Tema</label>
                  <div className="grid grid-cols-5 gap-1">
                    {(Object.keys(IDEA_TAG_LABELS) as IdeaTag[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setIdeaTag(t)}
                        className={`min-h-[40px] px-1 rounded-md text-[10px] font-bold border transition-colors ${
                          ideaTag === t
                            ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                            : 'bg-[#FAF6EA] text-[#2D1C15] border-[#2D1C15]/14'
                        }`}
                      >
                        {IDEA_TAG_LABELS[t].split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="font-bold text-[#2D1C15] block mb-1">
                    1. Qual dor ou incômodo você percebeu?
                  </label>
                  <input
                    type="text"
                    value={ideaPain}
                    onChange={(e) => setIdeaPain(e.target.value)}
                    placeholder="Ex.: Dono perde pedido no WhatsApp na hora do almoço"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#2D1C15] block mb-1">
                    2. Para quem isso faz diferença?
                  </label>
                  <input
                    type="text"
                    value={ideaAudience}
                    onChange={(e) => setIdeaAudience(e.target.value)}
                    placeholder="Ex.: Pequenos restaurantes, clientes idosos, entregadores"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#2D1C15] block mb-1">
                    3. Qual seria o jeito mais simples de resolver?
                  </label>
                  <input
                    type="text"
                    value={ideaSolution}
                    onChange={(e) => setIdeaSolution(e.target.value)}
                    placeholder="Ex.: Um botão limpo com passo a passo curto em 1 tela"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#2D1C15] block mb-1">
                    4. Que resultado real isso entrega?
                  </label>
                  <input
                    type="text"
                    value={ideaBenefit}
                    onChange={(e) => setIdeaBenefit(e.target.value)}
                    placeholder="Ex.: Mais vendas sem erro, menos estresse e imagem profissional"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-[#2D1C15]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#6B4D3E] block mb-1">
                  Ou jogue suas palavras soltas aqui (sem se preocupar com português perfeito):
                </label>
                <textarea
                  rows={2}
                  value={ideaFreeNotes}
                  onChange={(e) => setIdeaFreeNotes(e.target.value)}
                  placeholder="Ex.: quero juntar cartão de visita com qr code levando pro site da j9 pra mostrar o farofa como exemplo e fechar clientes novos no bairro..."
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/16 text-xs text-[#2D1C15]"
                />
              </div>

              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4 text-[#F0B41E]" />
                <span>Organizar &amp; Salvar Ideia</span>
              </button>
            </form>
          </div>

          {/* Saved Structured Ideas List */}
          <div className="bg-[#FFFFFF] border border-[#2D1C15]/14 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {(['todos', 'j9_tek', 'farofa', 'marketing', 'produto', 'operacao'] as const).map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setIdeaFilter(t)}
                      className={`min-h-[32px] px-2.5 rounded-md text-[11px] font-bold border ${
                        ideaFilter === t
                          ? 'bg-[#2D1C15] text-[#F0B41E] border-[#2D1C15]'
                          : 'bg-[#FAF6EA] text-[#6B4D3E] border-[#2D1C15]/12'
                      }`}
                    >
                      {t === 'todos' ? 'Todas' : IDEA_TAG_LABELS[t]}
                    </button>
                  )
                )}
              </div>
              <div className="relative sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#6B4D3E] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ideaSearch}
                  onChange={(e) => setIdeaSearch(e.target.value)}
                  placeholder="Buscar ideia..."
                  className="w-full min-h-[34px] pl-8 pr-2.5 rounded-md bg-[#FAF6EA] border border-[#2D1C15]/14 text-xs text-[#2D1C15]"
                />
              </div>
            </div>

            {filteredIdeas.length === 0 ? (
              <p className="text-xs text-[#6B4D3E] bg-[#FAF6EA] border border-[#2D1C15]/10 rounded-xl px-4 py-5 text-center">
                Seu caderno de ideias organizadas está pronto. Sempre que surgir uma visão na cabeça, registre acima para não perder nenhuma pérola.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredIdeas.map((idea) => {
                  const pitch = buildIdeaExecutivePitch(idea);
                  return (
                    <div
                      key={idea.id}
                      className="rounded-xl bg-[#FAF6EA] border border-[#2D1C15]/12 p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-[#2D1C15]">{idea.title}</p>
                          <p className="text-[11px] text-[#6B4D3E]">
                            {IDEA_TAG_LABELS[idea.tag]} · {idea.createdAtLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="Status da ideia"
                            value={idea.stage}
                            onChange={(e) =>
                              setIdeas((prev) =>
                                prev.map((x) =>
                                  x.id === idea.id
                                    ? { ...x, stage: e.target.value as IdeaStage }
                                    : x
                                )
                              )
                            }
                            className="min-h-[32px] px-2 rounded-md bg-[#FFFFFF] border border-[#2D1C15]/15 text-[11px] font-bold text-[#2D1C15]"
                          >
                            <option value="rascunho">Rascunho</option>
                            <option value="pronta">Pronta p/ falar</option>
                            <option value="aplicada">Aplicada</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              void copyText(
                                idea.id,
                                `${idea.title}\n\nResumo: ${pitch.clearSummary}\n\nComo apresentar: ${pitch.clientSpeech}\n\nPróximo passo: ${pitch.nextAction}`
                              )
                            }
                            className="min-h-[32px] px-2.5 rounded-md bg-[#FFFFFF] hover:bg-[#EFE7DA] border border-[#2D1C15]/15 text-[11px] font-bold text-[#2D1C15] inline-flex items-center gap-1"
                          >
                            {copiedKey === idea.id ? (
                              <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                            ) : (
                              <ClipboardCopy className="w-3.5 h-3.5 text-[#3E482A]" />
                            )}
                            <span>{copiedKey === idea.id ? 'Copiado' : 'Copiar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setIdeas((prev) => prev.filter((x) => x.id !== idea.id))
                            }
                            aria-label="Excluir ideia"
                            className="p-1.5 rounded hover:bg-red-50 text-[#6B4D3E] hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                        <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                          <p className="text-[10px] font-extrabold text-[#3E482A] mb-0.5">
                            Síntese Clara
                          </p>
                          <p className="text-[#2D1C15] leading-relaxed">{pitch.clearSummary}</p>
                        </div>
                        <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                          <p className="text-[10px] font-extrabold text-[#3E482A] mb-0.5">
                            Como Explicar para Cliente / Sócio
                          </p>
                          <p className="text-[#2D1C15] leading-relaxed">{pitch.clientSpeech}</p>
                        </div>
                        <div className="bg-[#FFFFFF] border border-[#2D1C15]/10 rounded-lg p-2.5">
                          <p className="text-[10px] font-extrabold text-[#3E482A] mb-0.5">
                            Próximo Passo Prático
                          </p>
                          <p className="text-[#4F362B] leading-relaxed">{pitch.nextAction}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
