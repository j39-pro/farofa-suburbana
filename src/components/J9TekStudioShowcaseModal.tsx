import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Layers,
  MessageCircle,
  Palette,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { J9TekBrandLogo } from './J9TekBrandLogo';
import {
  DEVELOPER_BRAND_FULL,
  DEVELOPER_CNPJ,
  DEVELOPER_NAME,
  DEVELOPER_WHATSAPP_DIGITS,
  DEVELOPER_WHATSAPP_DISPLAY,
} from '../data/developer';
import { lockBodyScroll } from '../utils/bodyScrollLock';

interface J9TekStudioShowcaseModalProps {
  isOpen: boolean;
  sourceAppName?: string;
  onClose: () => void;
}

const J9_SERVICES = [
  {
    number: '01',
    title: 'Sistemas & Apps Comerciais (PWA)',
    icon: Smartphone,
    description:
      'Cardápios digitais, catálogos interativos, pedidos direto no WhatsApp, painel de cozinha, controle de entregas e modo offline — sem cobrar comissão por venda.',
    idealFor: 'Restaurantes, marmitarias, padarias, lanchonetes, mercados e lojas de bairro.',
  },
  {
    number: '02',
    title: 'Identidade Visual, Embalagens & Uniformes',
    icon: Palette,
    description:
      'Logotipos limpos, selos de confiança, cartões de visita, crachás verificáveis com QR Code, uniformes, copos e materiais impressos com unidade visual real.',
    idealFor: 'Empreendedores que querem postura de marca grande com investimento justo.',
  },
  {
    number: '03',
    title: 'Padronização Fotográfica & Marketing Leve',
    icon: Sparkles,
    description:
      'Organização de galeria, câmera guiada para manter foco e ângulo uniformes, templates de fundo R$ 0 e kits prontos de divulgação para WhatsApp e Instagram.',
    idealFor: 'Negócios locais que precisam vender mais pelo olhar sem depender de agência cara.',
  },
  {
    number: '04',
    title: 'Organização Operacional & Acessibilidade',
    icon: Compass,
    description:
      'Desenho de rotinas simples para o balcão, cozinha, caixa e entrega — com leitura confortável para clientes idosos e treinamento direto em português claro.',
    idealFor: 'Equipes enxutas que precisam ganhar calma, velocidade e controle na hora do pico.',
  },
] as const;

const J9_PACKAGES = [
  {
    tier: 'Começo Enxuto',
    audience: 'Para quem quer sair do improviso hoje',
    summary:
      'Vitrine digital sob medida com a identidade da marca, pedido organizado no WhatsApp, link instalável no celular e cartão digital com QR Code.',
    deliverables: [
      'App leve instalável (sem baixar na loja)',
      'Catálogo com fotos, preços e taxas por bairro',
      'Cartão digital e link pronto para divulgação',
    ],
  },
  {
    tier: 'Operação Completa',
    audience: 'Para negócios com movimento diário',
    summary:
      'Tudo do Começo Enxuto + painel completo do dono, controle de estoque/pausa em 1 clique, tela de cozinha/entregas, financeiro e funcionamento offline.',
    deliverables: [
      'Autonomia total para editar preços e pausar itens',
      'KDS de cozinha, rotas de entrega e calculadora de caixa',
      'Modo offline resiliente com economia máxima de nuvem',
    ],
    featured: true,
  },
  {
    tier: 'Marca & Ecossistema',
    audience: 'Para consolidar marca forte no bairro',
    summary:
      'Sistema completo + construção ou refino de identidade visual, kit de artes para redes e balcão, uniformes/crachás e acompanhamento de evolução.',
    deliverables: [
      'Identidade visual unificada (digital + impresso)',
      'Galeria padronizada + câmera guiada + templates',
      'Suporte direto com o criador do sistema',
    ],
  },
] as const;

export const J9TekStudioShowcaseModal: React.FC<J9TekStudioShowcaseModalProps> = ({
  isOpen,
  sourceAppName = 'Farofa Suburbana',
  onClose,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const unlock = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const studioUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?j9=estudio`
      : 'https://farofasuburbana.ai.studio/?j9=estudio';

  const whatsappDirectUrl = `https://wa.me/${DEVELOPER_WHATSAPP_DIGITS}?text=${encodeURIComponent(
    `Olá, Julio! Conheci a ${DEVELOPER_BRAND_FULL} através do app ${sourceAppName}. Quero conversar sobre um projeto para o meu negócio.`
  )}`;

  const handleCopyStudioLink = async () => {
    try {
      await navigator.clipboard.writeText(studioUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="J9 tek — Design & Soluções"
      className="fixed inset-0 z-[120] bg-[#14110F]/78 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[920px] max-h-[92dvh] overflow-y-auto bg-[#FAF7F1] text-[#2D1C15] rounded-2xl border border-[#2D1C15]/15 shadow-2xl font-brand-sans">
        {/* Sticky Clean Header */}
        <div className="sticky top-0 z-10 bg-[#1B1715] text-[#FAF6EA] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 border-b border-[#F0B41E]/25">
          <div className="flex items-center gap-3 min-w-0">
            <J9TekBrandLogo
              variant="metallic-dark"
              layout="wordmark"
              className="h-9 w-auto shrink-0"
              ariaLabel={DEVELOPER_BRAND_FULL}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3.5 rounded-lg bg-[#F0B41E] hover:brightness-105 text-[#2D1C15] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Falar no WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar apresentação J9 tek"
              className="min-h-[38px] min-w-[38px] rounded-lg bg-[#FFFFFF]/10 hover:bg-[#FFFFFF]/18 text-[#FAF6EA] inline-flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-7 space-y-7">
          {/* Hero */}
          <section className="space-y-3 border-b border-[#2D1C15]/10 pb-6">
            <p className="text-xs font-bold text-[#3E482A]">
              Estúdio de Sistemas Calmos &amp; Design Funcional · Zona Norte — Rio de Janeiro
            </p>
            <h1 className="font-brand-header-title font-bold text-2xl sm:text-3xl text-[#2D1C15] leading-tight text-balance">
              Sistemas limpos, marcas fortes e soluções reais para o comércio que move a cidade.
            </h1>
            <p className="text-sm text-[#4F362B] leading-relaxed max-w-3xl">
              Fundada por <strong>{DEVELOPER_NAME}</strong>, a <strong>J9 tek — Design &amp; Soluções</strong> une a precisão calma e organizada do design nórdico com o calor humano e a realidade prática do comércio carioca. Cada aplicativo, marca e fluxo nasce para tirar o atrito do balcão, respeitar quem trabalha e encantar o cliente final.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B4D3E] pt-1">
              <span>Padrão Nórdico-Suburbano (80% funcional · 20% acolhedor)</span>
              <span aria-hidden="true">·</span>
              <span>Zero comissão sobre suas vendas</span>
              <span aria-hidden="true">·</span>
              <span>CNPJ {DEVELOPER_CNPJ}</span>
            </div>
          </section>

          {/* 4 Capabilities */}
          <section className="space-y-3.5">
            <div>
              <h2 className="font-brand-header-title font-bold text-lg text-[#2D1C15]">
                O que construímos na prática
              </h2>
              <p className="text-xs text-[#6B4D3E]">
                Soluções integradas do primeiro esboço visual até o sistema rodando no celular do cliente e da equipe.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {J9_SERVICES.map((svc) => {
                const Icon = svc.icon;
                return (
                  <div
                    key={svc.number}
                    className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 space-y-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-[#FAF6EA] border border-[#2D1C15]/12 text-[#3E482A] inline-flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <h3 className="text-sm font-extrabold text-[#2D1C15] leading-snug">
                        {svc.number}. {svc.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#4F362B] leading-relaxed">{svc.description}</p>
                    <p className="text-[11px] font-semibold text-[#3E482A] pt-1 border-t border-[#2D1C15]/8">
                      Ideal para: {svc.idealFor}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Live Case Study Proof */}
          <section className="bg-[#2D1C15] text-[#FAF6EA] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#F0B41E]">
                  Prova Real em Produção · Você está navegando nela agora
                </p>
                <h2 className="font-brand-header-title font-bold text-lg text-[#FAF6EA]">
                  Case {sourceAppName} — Ecossistema Completo
                </h2>
              </div>
              <Layers className="w-5 h-5 text-[#F0B41E] shrink-0" />
            </div>
            <p className="text-xs text-[#F5EDE3]/85 leading-relaxed">
              Este aplicativo foi idealizado e estruturado pela J9 tek para funcionar tanto no celular simples quanto no computador, mesmo com internet instável — integrando vitrine de pedidos, cozinha KDS, controle de entregas por rua/bairro, financeiro, fotos padronizadas e identidade visual completa.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
              {[
                { label: 'Pedido do cliente', value: '< 1 minuto' },
                { label: 'Taxa sobre vendas', value: '0% (App próprio)' },
                { label: 'Funcionamento', value: 'Online + Offline' },
                { label: 'Operação', value: '100% em Português' },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg bg-[#FFFFFF]/[0.07] border border-[#FFFFFF]/12 px-3 py-2"
                >
                  <p className="text-[10px] text-[#F5EDE3]/70">{m.label}</p>
                  <p className="font-price text-xs font-extrabold text-[#F0B41E]">{m.value}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 3 Transparent Formats */}
          <section className="space-y-3.5">
            <div>
              <h2 className="font-brand-header-title font-bold text-lg text-[#2D1C15]">
                Formatos transparentes para o seu negócio
              </h2>
              <p className="text-xs text-[#6B4D3E]">
                Cada projeto é ajustado ao tamanho real da sua operação — sem mensalidade abusiva e sem letras miúdas.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {J9_PACKAGES.map((pkg) => (
                <div
                  key={pkg.tier}
                  className={`rounded-xl p-4 flex flex-col justify-between gap-3 border ${
                    'featured' in pkg && pkg.featured
                      ? 'bg-[#EEF3EB] border-[#3E482A]/35'
                      : 'bg-[#FFFFFF] border-[#2D1C15]/12'
                  }`}
                >
                  <div className="space-y-2">
                    <div>
                      <p className="text-[11px] font-semibold text-[#3E482A]">{pkg.audience}</p>
                      <h3 className="text-base font-extrabold text-[#2D1C15]">{pkg.tier}</h3>
                    </div>
                    <p className="text-xs text-[#4F362B] leading-relaxed">{pkg.summary}</p>
                    <ul className="space-y-1.5 pt-1">
                      {pkg.deliverables.map((item) => (
                        <li
                          key={item}
                          className="text-xs text-[#2D1C15] flex items-start gap-1.5 leading-snug"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#3E482A] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={`https://wa.me/${DEVELOPER_WHATSAPP_DIGITS}?text=${encodeURIComponent(
                      `Olá, Julio! Vi a página da J9 tek no app ${sourceAppName} e quero saber mais sobre o formato "${pkg.tier}" para o meu negócio.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                      'featured' in pkg && pkg.featured
                        ? 'bg-[#3E482A] text-[#FAF6EA] hover:brightness-110'
                        : 'bg-[#FAF6EA] text-[#2D1C15] border border-[#2D1C15]/16 hover:bg-[#EFE7DA]'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Conversar sobre este</span>
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Contact Bar */}
          <section className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-[#2D1C15] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#3E482A]" />
                <span>Atendimento direto com {DEVELOPER_NAME}</span>
              </p>
              <p className="text-xs text-[#6B4D3E]">
                WhatsApp {DEVELOPER_WHATSAPP_DISPLAY} · Rio de Janeiro — RJ · Atendimento presencial e remoto
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyStudioLink()}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#FAF6EA] hover:bg-[#EFE7DA] border border-[#2D1C15]/16 text-xs font-bold text-[#2D1C15] inline-flex items-center gap-1.5"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#3E482A]" />
                )}
                <span>{copiedLink ? 'Link Copiado' : 'Copiar Link J9 tek'}</span>
              </button>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-4 rounded-lg bg-[#3E482A] hover:brightness-110 text-[#FAF6EA] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#F0B41E]" />
                <span>Chamar no WhatsApp</span>
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
};
