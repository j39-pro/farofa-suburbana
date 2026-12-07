export type DiagnosticSeverity = 'ok' | 'warning' | 'error';

export interface PlainPortugueseDiagnostic {
  title: string;
  whatHappened: string;
  whatToDo: string;
  severity: DiagnosticSeverity;
  code: string;
  rawMessage?: string;
  occurredAtMs: number;
}

/**
 * Translates any technical Firestore, Auth, WebAuthn, Storage, Chunk, or Server error into
 * plain, jargon-free Portuguese so store admins, staff, and developers know immediately
 * what happened and can launch the 1-click resolution flow.
 */
export function translateAppErrorToPortuguese(
  error: unknown,
  contextLabel?: string
): PlainPortugueseDiagnostic {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : JSON.stringify(error || '');
  const lower = raw.toLowerCase();
  const occurredAtMs = Date.now();
  const ctxPrefix = contextLabel ? `${contextLabel}: ` : '';

  if (
    lower.includes('quota exceeded') ||
    lower.includes('resource-exhausted') ||
    lower.includes('free daily read')
  ) {
    return {
      title: 'Limite diário do banco atingido',
      whatHappened: `${ctxPrefix}O plano gratuito do banco de dados atingiu o teto de leituras ou gravações de hoje.`,
      whatToDo:
        'Os pedidos continuam salvando no aparelho e indo para o WhatsApp da loja. Use a Central de Erros (1 Clique) para abrir o console de cota do Firebase ou verificar o plano.',
      severity: 'error',
      code: 'QUOTA_EXCEEDED',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (lower.includes('target id already exists')) {
    return {
      title: 'Conflito de abas duplicadas (Target ID)',
      whatHappened: `${ctxPrefix}Mais de uma aba do aplicativo tentou sincronizar ao mesmo tempo neste aparelho.`,
      whatToDo:
        'Feche as abas repetidas do Farofa Suburbana deixando apenas 1 aba aberta e clique em "Reconectar Nuvem".',
      severity: 'warning',
      code: 'TARGET_ID_EXISTS',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('loading chunk') ||
    lower.includes('chunkloaderror')
  ) {
    return {
      title: 'Nova versão publicada no servidor',
      whatHappened: `${ctxPrefix}O navegador tentou abrir um arquivo de uma versão anterior do aplicativo.`,
      whatToDo:
        'Clique em "Atualizar Versão do App" na Central de Erros — nenhum dado salvo na nuvem é perdido.',
      severity: 'warning',
      code: 'STALE_APP_CHUNK',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    lower.includes('user-token-expired')
  ) {
    return {
      title: 'Permissão bloqueada pelo banco de dados',
      whatHappened: `${ctxPrefix}O banco de dados recusou esta ação porque o crachá de login venceu ou a conta não tem permissão nesta seção.`,
      whatToDo:
        'Clique em "Renovar Sessão Google" (1 clique) na Central de Erros. Se persistir, saia e entre novamente com a conta Google autorizada.',
      severity: 'error',
      code: 'PERMISSION_DENIED',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (
    lower.includes('invalid-argument') ||
    lower.includes('exceeds the maximum allowed size') ||
    lower.includes('1048576')
  ) {
    return {
      title: 'Arquivo ou texto maior que o limite do banco',
      whatHappened: `${ctxPrefix}O documento enviado ultrapassou o teto de 1 MB permitido pelo Firestore (geralmente foto muito pesada).`,
      whatToDo:
        'Envie a foto pelo Pipeline WebP 1200px (que reduz automaticamente para menos de 400 KB) antes de salvar.',
      severity: 'error',
      code: 'PAYLOAD_TOO_LARGE',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (
    lower.includes('quotaexceedederror') ||
    lower.includes('the quota has been exceeded')
  ) {
    return {
      title: 'Armazenamento local do navegador cheio',
      whatHappened: `${ctxPrefix}O espaço temporário do navegador (localStorage / IndexedDB) encheu neste aparelho.`,
      whatToDo:
        'Clique em "Liberar Espaço Local do Navegador" na Central de Erros (não apaga nenhum dado salvo na nuvem).',
      severity: 'warning',
      code: 'BROWSER_STORAGE_FULL',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (
    lower.includes('notallowederror') ||
    lower.includes('biometr') ||
    lower.includes('passkey') ||
    lower.includes('webauthn')
  ) {
    return {
      title: 'Permissão de biometria ou câmera recusada',
      whatHappened: `${ctxPrefix}O navegador bloqueou a câmera ou a leitura de Senha Digital (comum dentro de janelas de prévia embutidas).`,
      whatToDo:
        'Abra o aplicativo em uma aba própria (tela cheia) ou libere a permissão no cadeado ao lado do endereço do site.',
      severity: 'warning',
      code: 'NOT_ALLOWED_ERROR',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (
    lower.includes('offline') ||
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('unavailable') ||
    lower.includes('timeout')
  ) {
    return {
      title: 'Internet oscilando ou sem sinal',
      whatHappened: `${ctxPrefix}Não foi possível falar com a nuvem neste segundo por queda ou lentidão de conexão.`,
      whatToDo:
        'Não se preocupe: o pedido fica guardado no aparelho e pode ser enviado normalmente no WhatsApp da loja. Assim que a internet voltar, clique em "Reconectar Nuvem".',
      severity: 'warning',
      code: 'NETWORK_OFFLINE',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('too many requests')) {
    return {
      title: 'Limite temporário de tentativas atingido (429)',
      whatHappened: `${ctxPrefix}Houve muitas solicitações seguidas em poucos segundos (login, PIX ou voz/IA).`,
      whatToDo:
        'Use o botão "Desbloquear Limites e Cooldowns" (1 clique) na Central de Erros ou aguarde 1 minuto.',
      severity: 'warning',
      code: 'RATE_LIMIT_429',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (lower.includes('502') || lower.includes('503') || lower.includes('mercadopago')) {
    return {
      title: 'Integração externa indisponível (502/503)',
      whatHappened: `${ctxPrefix}O gateway externo (Mercado Pago / IA) não respondeu ou está sem chave configurada no servidor.`,
      whatToDo:
        'O PIX padrão da loja continua funcionando normalmente. Rode o "Teste de Saúde do Servidor" na Central de Erros para ver qual integração precisa de atenção.',
      severity: 'warning',
      code: 'GATEWAY_503',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (
    lower.includes('popup-blocked') ||
    lower.includes('popup-closed') ||
    lower.includes('unauthorized-domain')
  ) {
    return {
      title: 'Janela de login do Google bloqueada',
      whatHappened: `${ctxPrefix}O navegador interno (como Instagram/WhatsApp) ou bloqueador de pop-ups fechou o login Google.`,
      whatToDo:
        'Abra o link diretamente no Chrome ou Safari (botão "Abrir em Aba Própria") para entrar com o Google.',
      severity: 'warning',
      code: 'AUTH_POPUP_BLOCKED',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  if (lower.includes('cannot read properties of undefined') || lower.includes('typeerror')) {
    return {
      title: 'Dado local desatualizado na tela (TypeError)',
      whatHappened: `${ctxPrefix}Um componente leu um item salvo em cache antigo com estrutura incompleta.`,
      whatToDo:
        'Clique em "Limpar Snapshots Locais e Recarregar" na Central de Erros para restaurar os dados limpos direto da nuvem.',
      severity: 'warning',
      code: 'RUNTIME_TYPE_ERROR',
      rawMessage: raw,
      occurredAtMs,
    };
  }

  return {
    title: 'Instabilidade momentânea detectada',
    whatHappened: `${ctxPrefix}Ocorreu uma falha inesperada na comunicação com o sistema.`,
    whatToDo:
      'Continue atendendo normalmente pelo WhatsApp. Abra a "Central de Erros (1 Clique)" e cole a mensagem para aplicar a solução recomendada.',
    severity: 'warning',
    code: 'GENERIC_ERROR',
    rawMessage: raw,
    occurredAtMs,
  };
}

export function isPermanentPermissionError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission-denied') ||
    msg.includes('permission_denied') ||
    msg.includes('invalid-argument')
  );
}
