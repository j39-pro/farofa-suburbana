import type { PaymentMethod, ScreenId, ServiceType } from '../types/order';
import type { CheckoutStepId } from '../components/screens/CheckoutAndOrders';

export const ASSISTANT_VOICE_PROFILE_VERSION = 'v4-acessibilidade-neutra-nativa';

export interface AssistantGuidanceEntry {
  key: string;
  title: string;
  tip: string;
  speech: string;
}

/**
 * Plan B — Neutral Accessibility Guidance (Zero accent, zero emotional fluff).
 * Every spoken prompt is brief and clearly states the current step + what comes next
 * so elderly or low-vision users always know what to do next.
 */
export const STATIC_ASSISTANT_GUIDANCE_CATALOG: ReadonlyArray<AssistantGuidanceEntry> = [
  {
    key: 'presentation',
    title: 'Início',
    tip: 'Toque em "Fazer Pedido Agora" para abrir o cardápio.',
    speech: 'Tela inicial. Toque em Fazer Pedido Agora para abrir o cardápio.',
  },
  {
    key: 'menu_main',
    title: 'Cardápio Principal',
    tip: 'Escolha "Almoço" para montar o prato em 4 passos, ou toque em "Porções" ou "Bebidas".',
    speech: 'Cardápio. Toque em Escolha seu Almoço, Porções ou Bebidas.',
  },
  {
    key: 'almoco_pratos',
    title: 'Passo 1 de 4: Carne do prato',
    tip: 'Toque na carne desejada. Próximo passo: escolher o arroz.',
    speech: 'Passo 1 de 4: escolha a carne do prato. Depois vem o arroz.',
  },
  {
    key: 'almoco_arroz',
    title: 'Passo 2 de 4: Arroz',
    tip: 'Toque no arroz desejado ou em "Não quero arroz". Próximo passo: guarnição.',
    speech: 'Passo 2 de 4: escolha o arroz. Depois vem a guarnição.',
  },
  {
    key: 'almoco_guarnicao',
    title: 'Passo 3 de 4: Guarnição',
    tip: 'Toque na guarnição desejada. Próximo passo: acompanhamentos.',
    speech: 'Passo 3 de 4: escolha a guarnição. Depois vêm os acompanhamentos.',
  },
  {
    key: 'almoco_acompanhamentos',
    title: 'Passo 4 de 4: Acompanhamentos',
    tip: 'Marque macarrão ou farofa, se quiser. Subpasso final: toque em "Confirmar Prato".',
    speech:
      'Passo 4 de 4: marque macarrão ou farofa, se quiser, e toque em Confirmar Prato.',
  },
  {
    key: 'porcoes',
    title: 'Porções e Adicionais',
    tip: 'Toque no sinal de mais para adicionar. Depois toque em "Revisar Pedido".',
    speech: 'Porções. Toque no sinal de mais para adicionar. Depois toque em Revisar Pedido.',
  },
  {
    key: 'bebidas',
    title: 'Bebidas',
    tip: 'Toque no sinal de mais para adicionar. Depois toque em "Revisar Pedido".',
    speech: 'Bebidas. Toque no sinal de mais para adicionar. Depois toque em Revisar Pedido.',
  },
  {
    key: 'pos_selecao',
    title: 'Conferir Itens',
    tip: 'Confira os itens escolhidos. Próximo passo: toque em "Continuar" para finalizar.',
    speech: 'Conferência do pedido. Se estiver certo, toque em Continuar para finalizar.',
  },
  {
    key: 'finalize_talheres',
    title: 'Finalização — Etapa 1 de 4: Talheres',
    tip: 'Escolha se precisa de talher. Próxima etapa: seu nome e telefone.',
    speech: 'Etapa 1 de 4: escolha se precisa de talher. Depois informe seu nome.',
  },
  {
    key: 'finalize_dados',
    title: 'Finalização — Etapa 2 de 4: Nome e Telefone',
    tip: 'Digite seu nome e WhatsApp com DDD e toque em Avançar. Próxima etapa: entrega ou retirada.',
    speech:
      'Etapa 2 de 4: digite seu nome e telefone, depois toque em Avançar para entrega ou retirada.',
  },
  {
    key: 'finalize_atendimento',
    title: 'Finalização — Etapa 3 de 4: Entrega ou Retirada',
    tip: 'Escolha "Entregar" (para informar bairro e rua) ou "Retirar na loja". Próxima etapa: pagamento.',
    speech:
      'Etapa 3 de 4: escolha entregar em casa ou retirar na loja. Depois escolha o pagamento.',
  },
  {
    key: 'finalize_pagamento',
    title: 'Finalização — Etapa 4 de 4: Pagamento',
    tip: 'Escolha Pix, Dinheiro (informe se precisa de troco) ou Cartão. Depois toque em "Revisar Pedido".',
    speech: 'Etapa 4 de 4: escolha Pix, dinheiro ou cartão, e toque em Revisar Pedido.',
  },
  {
    key: 'resumo_pedido',
    title: 'Resumo Final',
    tip: 'Confira o total e o endereço. Próximo passo: toque no botão verde para salvar o pedido.',
    speech: 'Resumo final. Confira o valor e toque no botão verde para salvar o pedido.',
  },
  {
    key: 'pedido_confirmado',
    title: 'Último Passo: Enviar no WhatsApp',
    tip: 'Pedido salvo. Toque no botão verde "Enviar e Confirmar Pedido" para mandar no WhatsApp.',
    speech: 'Pedido salvo. Último passo: toque no botão verde para enviar no WhatsApp.',
  },
  {
    key: 'meus_pedidos',
    title: 'Meus Pedidos',
    tip: 'Aqui ficam seus pedidos anteriores. Você pode acompanhar ou repetir um pedido.',
    speech: 'Seus pedidos. Toque em um pedido para acompanhar ou repetir.',
  },
  {
    key: 'default',
    title: 'Ajuda do Pedido',
    tip: 'Ligue a voz de acessibilidade para ouvir cada passo e subpasso de forma breve.',
    speech: 'Ajuda aberta. Ligue a voz para ouvir o próximo passo de forma breve.',
  },
];

const GUIDANCE_BY_KEY = new Map<string, AssistantGuidanceEntry>(
  STATIC_ASSISTANT_GUIDANCE_CATALOG.map((entry) => [entry.key, entry])
);

const STATIC_KEY_BY_NORMALIZED_SPEECH = new Map<string, string>(
  STATIC_ASSISTANT_GUIDANCE_CATALOG.map((entry) => [
    entry.speech.replace(/\s+/g, ' ').trim().toLowerCase(),
    entry.key,
  ])
);

export function getStaticKeyForSpeech(text: string): string | null {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
  return STATIC_KEY_BY_NORMALIZED_SPEECH.get(normalized) ?? null;
}

/**
 * Returns brief sub-step spoken instruction for choices inside Checkout (Entrega vs Retirada, Pagamento).
 */
export function getCheckoutSubStepSpeech(
  checkoutStep: CheckoutStepId,
  options: {
    serviceType?: ServiceType | '';
    paymentMethod?: PaymentMethod | '';
    needsChange?: boolean | null;
  }
): string | null {
  if (checkoutStep === 'atendimento') {
    if (options.serviceType === 'entregar') {
      return 'Entrega selecionada. Subpasso: escolha o bairro, a rua e digite o número.';
    }
    if (options.serviceType === 'retirar') {
      return 'Retirada na loja selecionada. Toque em Avançar para o pagamento.';
    }
  }

  if (checkoutStep === 'pagamento') {
    if (options.paymentMethod === 'dinheiro') {
      if (options.needsChange === true) {
        return 'Subpasso: digite para quanto precisa de troco e toque em Revisar Pedido.';
      }
      if (options.needsChange === false) {
        return 'Sem troco. Toque em Revisar Pedido.';
      }
      return 'Dinheiro selecionado. Subpasso: informe se precisa de troco.';
    }
    if (options.paymentMethod === 'pix') {
      return 'Pix selecionado. Toque em Revisar Pedido.';
    }
    if (options.paymentMethod === 'cartao') {
      return 'Cartão na entrega selecionado. Toque em Revisar Pedido.';
    }
  }

  return null;
}

export function getFriendlyStepGuidance(
  screen: ScreenId,
  checkoutStep: CheckoutStepId,
  pratoDoDiaSummary: string
): AssistantGuidanceEntry {
  let key = 'default';

  switch (screen) {
    case 'presentation':
      key = 'presentation';
      break;
    case 'menu_main':
      key = 'menu_main';
      break;
    case 'almoco_pratos':
      key = 'almoco_pratos';
      break;
    case 'almoco_arroz':
      key = 'almoco_arroz';
      break;
    case 'almoco_guarnicao':
      key = 'almoco_guarnicao';
      break;
    case 'almoco_acompanhamentos':
      key = 'almoco_acompanhamentos';
      break;
    case 'porcoes':
      key = 'porcoes';
      break;
    case 'bebidas':
      key = 'bebidas';
      break;
    case 'pos_selecao':
      key = 'pos_selecao';
      break;
    case 'finalize_pedido':
      if (checkoutStep === 'talheres') key = 'finalize_talheres';
      else if (checkoutStep === 'dados') key = 'finalize_dados';
      else if (checkoutStep === 'atendimento') key = 'finalize_atendimento';
      else key = 'finalize_pagamento';
      break;
    case 'resumo_pedido':
      key = 'resumo_pedido';
      break;
    case 'pedido_confirmado':
      key = 'pedido_confirmado';
      break;
    case 'meus_pedidos':
      key = 'meus_pedidos';
      break;
    default:
      key = 'default';
      break;
  }

  const base = GUIDANCE_BY_KEY.get(key) || STATIC_ASSISTANT_GUIDANCE_CATALOG[0];
  if (key === 'almoco_pratos') {
    return {
      ...base,
      tip: `Prato do Dia: ${pratoDoDiaSummary}. Escolha a carne desejada. Próximo passo: escolher o arroz.`,
    };
  }
  return base;
}
