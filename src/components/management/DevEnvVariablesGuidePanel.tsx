import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Info,
  KeyRound,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';

type EnvAudience = 'all' | 'adm' | 'dev' | 'opcional';

interface EnvVarGuideItem {
  key: string;
  audience: 'adm' | 'dev' | 'opcional';
  audienceLabel: string;
  required: 'essencial' | 'recomendado' | 'opcional';
  shortTitle: string;
  importance: string;
  benefit: string;
  howToGet: string;
  exampleValue: string;
}

const ENV_GUIDE_ITEMS: EnvVarGuideItem[] = [
  {
    key: 'GEMINI_API_KEY',
    audience: 'dev',
    audienceLabel: 'Dev (J9 tek)',
    required: 'essencial',
    shortTitle: 'Chave da IA no Servidor',
    importance:
      'Usada apenas nos recursos inteligentes do servidor (como leitura automática de comprovante Pix e voz). O AI Studio normalmente já injeta sozinho.',
    benefit:
      'Garante que os recursos de conferência inteligente funcionem com segurança no servidor sem expor nada no celular do cliente.',
    howToGet:
      'Normalmente já vem preenchida automaticamente. Se pedir, acesse aistudio.google.com → Get API Key → Create API key e cole aqui.',
    exampleValue: 'AIzaSy... (gerada no Google AI Studio)',
  },
  {
    key: 'APP_URL / VITE_PUBLIC_APP_URL',
    audience: 'dev',
    audienceLabel: 'Dev (J9 tek)',
    required: 'essencial',
    shortTitle: 'Endereço Oficial do App',
    importance:
      'Define o link oficial que aparece ao compartilhar o cardápio no WhatsApp, redes sociais e QR Codes.',
    benefit:
      'Evita que o link compartilhado saia quebrado ou com endereço temporário de teste.',
    howToGet:
      'Não precisa gerar nada — basta digitar o endereço público do app.',
    exampleValue: 'https://farofasuburbana.ai.studio',
  },
  {
    key: 'OWNER_ADMIN_EMAILS',
    audience: 'adm',
    audienceLabel: 'ADM / Dono',
    required: 'recomendado',
    shortTitle: 'E-mails Autorizados do Dono',
    importance:
      'Lista de e-mails Google que têm permissão total para entrar no Painel ADM (além dos e-mails já cadastrados no app).',
    benefit:
      'Permite liberar ou trocar o e-mail do dono da loja sem precisar mexer no código.',
    howToGet:
      'Você mesmo escreve os e-mails separados por vírgula. Se não preencher, o app já usa os e-mails padrão cadastrados.',
    exampleValue: 'walterjr.viana10@gmail.com,j39.pro@gmail.com',
  },
  {
    key: 'OWNER_ADMIN_PHONE',
    audience: 'adm',
    audienceLabel: 'ADM / Dono',
    required: 'recomendado',
    shortTitle: 'WhatsApp Principal do Dono',
    importance:
      'Número de WhatsApp usado como referência administrativa e recuperação de acesso do proprietário.',
    benefit:
      'Facilita identificação rápida do dono sem alterar código.',
    howToGet:
      'Digite apenas os números com DDD (sem espaço, traço ou parênteses).',
    exampleValue: '21991719686',
  },
  {
    key: 'ADMIN_OWNER_PASSCODE',
    audience: 'adm',
    audienceLabel: 'ADM / Dono',
    required: 'recomendado',
    shortTitle: 'Senha de Acesso ao Painel ADM',
    importance:
      'Permite definir uma senha extra pelo servidor para entrar no Painel ADM da loja.',
    benefit:
      'Dá autonomia para trocar a senha do dono em segundos caso um ex-funcionário soubesse a antiga.',
    howToGet:
      'Você mesmo inventa qualquer senha forte (letras e números). Não precisa buscar em nenhum site.',
    exampleValue: 'FarofaAdm2026',
  },
  {
    key: 'DEVELOPER_PASSCODE',
    audience: 'dev',
    audienceLabel: 'Dev (J9 tek)',
    required: 'recomendado',
    shortTitle: 'Senha Exclusiva da Área Dev J9 tek',
    importance:
      'Tranca a Área do Desenvolvedor (onde ficam diagnósticos, cofre técnico, guias e manutenção).',
    benefit:
      'Separa totalmente o controle técnico da J9 tek do dia a dia operacional do restaurante.',
    howToGet:
      'Você mesmo inventa uma senha pessoal sua (exclusiva do criador do app).',
    exampleValue: 'J9tekDev2026',
  },
  {
    key: 'DEVELOPER_SESSION_SECRET',
    audience: 'dev',
    audienceLabel: 'Dev (J9 tek)',
    required: 'opcional',
    shortTitle: 'Chave Interna de Sessão Segura',
    importance:
      'Assina o login do Dev e ADM para não desconectar quando o servidor reinicia.',
    benefit:
      'Evita ter que digitar a senha toda hora após atualizações do servidor.',
    howToGet:
      'Invente qualquer frase secreta longa de 20+ caracteres. Se ficar vazia, o app gera uma automaticamente.',
    exampleValue: 'farofa-j9tek-sessao-segura-2026',
  },
  {
    key: 'ADMIN_OWNER_PASSCODE_SHA256 / DEVELOPER_PASSCODE_SHA256',
    audience: 'dev',
    audienceLabel: 'Dev (J9 tek)',
    required: 'opcional',
    shortTitle: 'Versão Criptografada das Senhas (Avançado)',
    importance:
      'Alternativa avançada para quem não quer deixar a senha escrita em texto comum no painel do servidor.',
    benefit:
      'Segurança extra de nível corporativo (opcional).',
    howToGet:
      'Pode deixar em branco se já usar as senhas normais acima.',
    exampleValue: '(deixar em branco)',
  },
  {
    key: 'WHATSAPP_CLOUD_API_TOKEN / WHATSAPP_WEBHOOK_VERIFY_TOKEN / WHATSAPP_APP_SECRET',
    audience: 'opcional',
    audienceLabel: 'Opcional · API Meta',
    required: 'opcional',
    shortTitle: 'Códigos do Robô Oficial WhatsApp Business (Meta)',
    importance:
      'NÃO são necessários para o app funcionar! O botão de enviar pedido para o WhatsApp já funciona 100% grátis sem esses códigos.',
    benefit:
      'Só traz benefício se no futuro a loja quiser contratar a API oficial da Meta para enviar mensagens automáticas sem abrir o WhatsApp no celular.',
    howToGet:
      'Pode deixar em branco. Só se um dia contratar: developers.facebook.com → Criar App → WhatsApp → Configuração da API.',
    exampleValue: '(deixar em branco — WhatsApp normal já funciona)',
  },
  {
    key: 'MERCADOPAGO_ACCESS_TOKEN',
    audience: 'opcional',
    audienceLabel: 'Opcional · Banco',
    required: 'opcional',
    shortTitle: 'Token do Mercado Pago (Pix Automático)',
    importance:
      'NÃO é obrigatório! O pagamento por chave Pix do restaurante já funciona normalmente sem isso.',
    benefit:
      'Só serve se o dono quiser que o sistema dê baixa automática no Pix na hora em que o cliente paga via Mercado Pago (taxa do Mercado Pago por transação).',
    howToGet:
      'Pode deixar em branco. Se quiser ativar no futuro: mercadopago.com.br/developers → Suas integrações → Credenciais de produção.',
    exampleValue: '(deixar em branco — Pix por chave já funciona)',
  },
  {
    key: 'PIX_WEBHOOK_SECRET',
    audience: 'opcional',
    audienceLabel: 'Opcional · Banco',
    required: 'opcional',
    shortTitle: 'Senha de Aviso Automático de Pix',
    importance:
      'Usado apenas junto com integração bancária automática para confirmar que o aviso de pagamento veio mesmo do banco.',
    benefit:
      'Impede avisos falsos caso a loja ative cobrança automática por webhook.',
    howToGet:
      'Pode deixar em branco. Se algum dia ligar um webhook bancário, basta inventar uma senha compartilhada.',
    exampleValue: '(deixar em branco)',
  },
];

export const DevEnvVariablesGuidePanel: React.FC = () => {
  const [filter, setFilter] = useState<EnvAudience>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const visibleItems = ENV_GUIDE_ITEMS.filter((item) =>
    filter === 'all' ? true : item.audience === filter
  );

  const handleCopy = (key: string, text: string) => {
    try {
      void navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard restriction
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#2D1C15]/12 rounded-2xl p-4 sm:p-5 space-y-4 font-brand-sans">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-brand-impact text-base sm:text-lg text-[#2D1C15] uppercase tracking-wide flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#3E482A] shrink-0" />
            <span>Guia Prático: Códigos & Variáveis (.env) — ADM vs Dev</span>
          </h3>
          <p className="text-xs text-[#6B4D3E] leading-relaxed max-w-3xl">
            Entenda sem termos técnicos por que a tela{' '}
            <strong className="text-[#2D1C15]">“Enter your environment variable to continue”</strong>{' '}
            aparece ao publicar, o que realmente importa, quem cuida de cada código e o que pode ficar em branco.
          </p>
        </div>
      </div>

      {/* Tranquility Callout */}
      <div className="rounded-xl bg-[#EEF3EB] border border-[#3E482A]/28 p-3.5 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-[#3E482A] shrink-0 mt-0.5" />
        <div className="text-xs text-[#2D1C15] leading-relaxed space-y-1">
          <p className="font-bold text-[#3E482A]">
            Boas notícias: WhatsApp de pedidos e Pix por chave JÁ funcionam sem nenhum código extra!
          </p>
          <p className="text-[#4F362B]">
            O arquivo <code className="px-1 py-0.5 rounded bg-[#FFFFFF] font-mono text-[11px]">.env.example</code> já foi
            limpo para pedir apenas o essencial na publicação. Todas as integrações pagas ou opcionais (API Meta WhatsApp e
            Mercado Pago) ficam como <strong>opcionais</strong> para quando a loja decidir crescer.
          </p>
        </div>
      </div>

      {/* Quick Role Split Summary (2 symmetrical cards: ADM vs Dev) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[#FDF7ED] border border-[#2D1C15]/12 p-3 space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C5230] flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span>O que pertence ao ADM / Dono da Loja</span>
          </p>
          <p className="text-xs text-[#4F362B] leading-relaxed">
            E-mails liberados do dono, telefone do WhatsApp da loja, senha do Painel ADM e (só se um dia quiser)
            credencial do Mercado Pago / API oficial do WhatsApp.
          </p>
        </div>
        <div className="rounded-xl bg-[#FDF7ED] border border-[#2D1C15]/12 p-3 space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3E482A] flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span>O que pertence ao Dev (J9 tek)</span>
          </p>
          <p className="text-xs text-[#4F362B] leading-relaxed">
            Chave da IA do servidor (<span className="font-mono text-[11px]">GEMINI_API_KEY</span>), link oficial do app,
            senha exclusiva da Área Dev e chave interna de sessão segura.
          </p>
        </div>
      </div>

      {/* Symmetrical 4-Filter Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {(
          [
            { id: 'all', label: `Todos (${ENV_GUIDE_ITEMS.length})` },
            {
              id: 'adm',
              label: `ADM / Dono (${ENV_GUIDE_ITEMS.filter((i) => i.audience === 'adm').length})`,
            },
            {
              id: 'dev',
              label: `Dev J9 (${ENV_GUIDE_ITEMS.filter((i) => i.audience === 'dev').length})`,
            },
            {
              id: 'opcional',
              label: `Opcionais (${ENV_GUIDE_ITEMS.filter((i) => i.audience === 'opcional').length})`,
            },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                active
                  ? 'bg-[#2D1C15] border-[#2D1C15] text-[#F0B41E]'
                  : 'bg-[#FAF6EA] border-[#2D1C15]/14 text-[#2D1C15] hover:bg-[#EFE7DC]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Cards List */}
      <div className="space-y-2.5">
        {visibleItems.map((item) => {
          const isEssential = item.required === 'essencial';
          const isRecommended = item.required === 'recomendado';
          return (
            <div
              key={item.key}
              className="rounded-xl border border-[#2D1C15]/12 bg-[#FAF6EA]/70 p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex items-center flex-wrap gap-1.5">
                  <code className="text-[11px] sm:text-xs font-mono font-bold text-[#2D1C15] bg-[#FFFFFF] border border-[#2D1C15]/12 px-2 py-0.5 rounded-md break-all">
                    {item.key}
                  </code>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                      item.audience === 'adm'
                        ? 'bg-[#FFF3DC] text-[#8C5230] border border-[#F0B41E]/40'
                        : item.audience === 'dev'
                          ? 'bg-[#EEF3EB] text-[#3E482A] border border-[#3E482A]/30'
                          : 'bg-[#EFE8DC] text-[#6B4D3E] border border-[#2D1C15]/12'
                    }`}
                  >
                    {item.audienceLabel}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      isEssential
                        ? 'bg-[#2D1C15] text-[#F0B41E]'
                        : isRecommended
                          ? 'bg-[#FFFFFF] text-[#3E482A] border border-[#3E482A]/30'
                          : 'bg-[#FFFFFF] text-[#6B4D3E] border border-[#2D1C15]/12'
                    }`}
                  >
                    {isEssential
                      ? 'Essencial'
                      : isRecommended
                        ? 'Recomendado'
                        : 'Opcional'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(item.key, item.key)}
                  title="Copiar nome da variável"
                  aria-label={`Copiar ${item.key}`}
                  className="w-8 h-8 rounded-lg bg-[#FFFFFF] hover:bg-[#EFE7DC] border border-[#2D1C15]/14 text-[#2D1C15] flex items-center justify-center shrink-0"
                >
                  {copiedKey === item.key ? (
                    <Check className="w-3.5 h-3.5 text-[#3E482A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <p className="text-xs font-bold text-[#2D1C15]">{item.shortTitle}</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11.5px] leading-relaxed">
                <div className="bg-[#FFFFFF] rounded-lg p-2.5 border border-[#2D1C15]/8">
                  <p className="font-bold text-[#6B4D3E] uppercase text-[10px] mb-0.5 flex items-center gap-1">
                    <Info className="w-3 h-3 text-[#8C5230]" />
                    <span>Importância</span>
                  </p>
                  <p className="text-[#2D1C15]">{item.importance}</p>
                </div>

                <div className="bg-[#FFFFFF] rounded-lg p-2.5 border border-[#2D1C15]/8">
                  <p className="font-bold text-[#3E482A] uppercase text-[10px] mb-0.5 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#3E482A]" />
                    <span>Benefício Prático</span>
                  </p>
                  <p className="text-[#2D1C15]">{item.benefit}</p>
                </div>

                <div className="bg-[#FFFFFF] rounded-lg p-2.5 border border-[#2D1C15]/8">
                  <p className="font-bold text-[#2D1C15] uppercase text-[10px] mb-0.5 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#3E482A]" />
                    <span>Onde conseguir / O que colocar</span>
                  </p>
                  <p className="text-[#2D1C15]">{item.howToGet}</p>
                  <p className="mt-1 text-[10.5px] font-mono text-[#6B4D3E] bg-[#FAF6EA] px-1.5 py-0.5 rounded">
                    Ex: {item.exampleValue}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
