/**
 * Base Unificada de Erros Atuais e Preventivos + Motor de Correspondência 1 Clique
 * para Administradores (linguagem simples + analogias) e Desenvolvedores (causa raiz + reparo).
 * Estilo editorial limpo e calmo alinhado ao conteúdo de Sabedoria do Farofa Suburbana.
 */

export type ErrorGuideModuleId =
  | 'acesso_digital'
  | 'nuvem_atualizacoes'
  | 'camera_fotos'
  | 'caixa_operacao';

export type RepairActionKey =
  | 'refresh_google_session'
  | 'reconnect_cloud'
  | 'clear_quarantined_queue'
  | 'clear_corrupted_snapshots'
  | 'clear_rate_limits'
  | 'toggle_screen_capture'
  | 'test_camera'
  | 'open_biometric_modal'
  | 'open_full_tab'
  | 'clear_image_cache'
  | 'free_browser_storage'
  | 'check_server_health'
  | 'open_firebase_quota'
  | 'reload_app_safely';

export interface ErrorProcedureLesson {
  id: string;
  /** Código curto de referência rápida para ADM e Desenvolvedor */
  code: string;
  /** 'atual' = erro já observado/presente no fluxo; 'preventivo' = risco mapeado na auditoria */
  origin: 'atual' | 'preventivo';
  severity: 'alta' | 'media' | 'preventiva';
  title: string;
  screenMessage: string;
  /** Padrões técnicos, códigos HTTP/Firebase e frases leigas para busca inteligente 1 clique */
  matchPatterns: string[];
  summary: string;
  /** Resumo de 1 frase do caminho mais curto de resolução */
  oneClickSummary: string;
  /** Nota técnica objetiva para o Desenvolvedor (causa raiz, arquivo/camada, conferência) */
  developerTechNote: string;
  /** Motivo e causa em linguagem cotidiana */
  causeAndReason: string;
  /** Explicação do conceito técnico + importância + analogia para leigo */
  techConcept: {
    elementName: string;
    howItWorks: string;
    whyItMatters: string;
    analogy: string;
  };
  /** Como prevenir no dia a dia */
  prevention: string[];
  /** Solução passo a passo no celular (Android / iPhone) */
  mobileSteps: string[];
  /** Solução passo a passo no computador (PC / Notebook) */
  desktopSteps: string[];
  /** Quando precisa atualizar a tela/app e o motivo */
  whenToRefresh: string;
  /** Controle de segurança: pode desligar, opcional ou proteção fixa */
  securityPolicy: {
    level: 'pode_desligar' | 'opcional' | 'protecao_ativa';
    explanation: string;
  };
  /** Botão principal de solução em 1 clique */
  recommendedAction?: {
    key: RepairActionKey;
    label: string;
  };
  /** Ação complementar opcional em 1 clique */
  secondaryAction?: {
    key: RepairActionKey;
    label: string;
  };
}

export interface ErrorGuideChapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  lessons: ErrorProcedureLesson[];
}

export interface ErrorGuideModule {
  id: ErrorGuideModuleId;
  tabLabel: string;
  title: string;
  subtitle: string;
  foundationNote: string;
  chapters: ErrorGuideChapter[];
}

export interface FlattenedErrorEntry extends ErrorProcedureLesson {
  moduleId: ErrorGuideModuleId;
  moduleLabel: string;
  chapterNumber: string;
  chapterTitle: string;
}

export interface ErrorMatchResult {
  entry: FlattenedErrorEntry;
  score: number;
  confidence: 'exata' | 'alta' | 'relacionada';
  matchedTerm?: string;
}

export const ERROR_GUIDE_MODULES: ErrorGuideModule[] = [
  // =========================================================================
  // MÓDULO 1: ACESSO, LOGIN, BIOMETRIA E SEGURANÇA (7 ERROS)
  // =========================================================================
  {
    id: 'acesso_digital',
    tabLabel: '1. Acesso & Digital',
    title: 'Acesso, Senha Digital, Login Google e Bloqueios',
    subtitle:
      'Todos os erros reais e potenciais de biometria, sessão Google, permissões, bloqueio de tentativas e trava de tela — com desbloqueio imediato.',
    foundationNote:
      'Nenhuma proteção foi criada para travar o dono da loja: toda restrição tem um motivo claro e um destravamento em 1 clique.',
    chapters: [
      {
        id: 'err-cap-1',
        number: '01',
        title: 'Senha Digital (Biometria / Face ID / Windows Hello)',
        subtitle: 'Cadastro bloqueado em prévia, chave já existente e expiração de desafio.',
        lessons: [
          {
            id: 'biometric-not-allowed',
            code: 'ERR-BIO-01',
            origin: 'atual',
            severity: 'alta',
            title: 'Não consigo adicionar a digital ("não autorizada ou cancelada no momento")',
            screenMessage:
              'Verificação biométrica cancelada ou não autorizada neste momento (NotAllowedError)',
            matchPatterns: [
              'notallowederror',
              'não autorizada ou cancelada',
              'nao autorizada ou cancelada',
              'não consigo adicionar a digital',
              'adicionar digital',
              'biometria cancelada',
              'senha digital',
              'webauthn',
              'passkey',
              'publickey-credentials',
            ],
            summary:
              'Ocorre quando o app está aberto dentro de uma prévia embutida (iframe), quando o aparelho não tem bloqueio de tela ativo ou quando a janela de digital fecha antes do toque.',
            oneClickSummary:
              'Abra o app em Aba Própria (fora da prévia) e toque em "Ativar Senha Digital".',
            developerTechNote:
              'WebAuthn `navigator.credentials.create/get` lança NotAllowedError em iframes cross-origin sem delegação ou quando o RP ID diverge do `Origin`. Verifique cabeçalho `Permissions-Policy: publickey-credentials-create=(self), publickey-credentials-get=(self)` em `server.ts` e abra fora do iframe.',
            causeAndReason:
              'Os navegadores (Chrome, Safari e Edge) aplicam uma trava automática quando percebem que o aplicativo está rodando dentro de um quadro embutido (iframe) ou quando o celular/PC ainda não tem PIN, digital ou reconhecimento facial cadastrado no próprio sistema.',
            techConcept: {
              elementName: 'Chave Digital (WebAuthn / Passkey)',
              howItWorks:
                'Quando você cadastra a digital, o seu celular cria um par de chaves matemáticas: a chave secreta fica trancada no chip do seu aparelho (o site nunca vê sua digital), e apenas uma chave pública de confirmação vai ao servidor.',
              whyItMatters:
                'Garante que ninguém consiga copiar sua digital ou invadir o caixa mesmo que descubra seu e-mail.',
              analogy:
                'É como um cofre pessoal no seu bolso: a loja pergunta "é você mesmo?", seu celular confere sua digital lá dentro e responde "sim, confirmado", sem nunca entregar sua impressão digital.',
            },
            prevention: [
              'Sempre abra o aplicativo pelo link direto (aba própria ou ícone instalado na tela inicial).',
              'Confirme que seu celular ou computador já tem bloqueio de tela ativo (digital, rosto ou PIN).',
            ],
            mobileSteps: [
              'Toque no botão "Abrir App em Aba Própria" abaixo para sair da janela de prévia.',
              'Confirme em Configurações do celular → Segurança se a digital/Face ID está ativa.',
              'Toque em "Senha Digital" no topo do portal e depois em "Ativar Senha Digital neste Aparelho".',
            ],
            desktopSteps: [
              'Clique em "Abrir App em Aba Própria" para abrir em guia direta.',
              'No Windows, confirme Windows Hello (PIN/digital) ativo; no Mac, Touch ID.',
              'Você também pode escolher "Usar celular ou tablet" na janela do navegador para aprovar pela digital do celular.',
            ],
            whenToRefresh:
              'Só precisa atualizar se você acabou de ligar a biometria nas configurações do aparelho ou mudou da prévia para aba própria.',
            securityPolicy: {
              level: 'opcional',
              explanation:
                'A Senha Digital é 100% opcional — Google e E-mail/Senha continuam funcionando normalmente.',
            },
            recommendedAction: {
              key: 'open_full_tab',
              label: 'Abrir App em Aba Própria (Destravar Digital)',
            },
            secondaryAction: {
              key: 'open_biometric_modal',
              label: 'Abrir Gerenciador de Senha Digital',
            },
          },
          {
            id: 'biometric-already-registered',
            code: 'ERR-BIO-02',
            origin: 'preventivo',
            severity: 'media',
            title: 'Aparelho já possui Senha Digital cadastrada (InvalidStateError / HTTP 409)',
            screenMessage:
              'InvalidStateError / Este aparelho já possui uma Senha Digital cadastrada (409)',
            matchPatterns: [
              'invalidstateerror',
              'já possui uma senha digital',
              'ja possui uma senha digital',
              'já cadastrada',
              '409',
              'excludecredentials',
              'substituir digital',
            ],
            summary:
              'O autenticador do seu celular ou PC já guardou uma chave para sua conta e recusou criar uma duplicada.',
            oneClickSummary:
              'Abra o gerenciador de Senha Digital e clique em "Substituir / Recadastrar Digital".',
            developerTechNote:
              'Ocorre quando `excludeCredentials` contém um `credentialId` presente no autenticador local. A rota `POST /api/staff/biometric/register/options` suporta `{ allowReplace: true }` para omitir `excludeCredentials` com segurança.',
            causeAndReason:
              'Você já havia ativado a Senha Digital neste aparelho antes (ou removeu no servidor, mas a chave continuou no gerenciador de senhas do Google/iCloud).',
            techConcept: {
              elementName: 'Registro Único por Autenticador',
              howItWorks:
                'Para evitar duplicidade, o navegador avisa quando já existe uma chave gravada para o mesmo usuário.',
              whyItMatters:
                'Evita que apareçam 5 opções repetidas da mesma conta toda vez que você encosta o dedo.',
              analogy:
                'É como tentar fazer uma segunda cópia da chave na mesma fechadura inteligente — basta pedir para substituir a antiga.',
            },
            prevention: [
              'Se trocar de conta ou quiser renovar a biometria, use o botão "Substituir / Recadastrar Digital".',
            ],
            mobileSteps: [
              'Clique em "Abrir Gerenciador de Senha Digital" abaixo.',
              'Toque no botão "Substituir / Recadastrar Digital" e confirme com sua digital.',
            ],
            desktopSteps: [
              'Abra o Gerenciador de Senha Digital e clique em "Substituir / Recadastrar Digital".',
              'Opcionalmente remova entradas antigas clicando na lixeira ao lado do aparelho.',
            ],
            whenToRefresh: 'Não precisa atualizar a página.',
            securityPolicy: {
              level: 'opcional',
              explanation: 'Você pode substituir ou remover qualquer aparelho em 1 clique.',
            },
            recommendedAction: {
              key: 'open_biometric_modal',
              label: 'Abrir Gerenciador e Substituir Digital',
            },
          },
          {
            id: 'biometric-challenge-expired',
            code: 'ERR-BIO-03',
            origin: 'preventivo',
            severity: 'media',
            title: 'Desafio biométrico expirado ou domínio incompatível (SecurityError / rpId)',
            screenMessage:
              'Desafio biométrico expirado ou inválido / SecurityError / rpId mismatch',
            matchPatterns: [
              'desafio biométrico expirado',
              'desafio biometrico expirado',
              'securityerror',
              'rpid',
              'origem inválida',
              'validação biométrica inválida',
              'sessão expirada',
            ],
            summary:
              'A janela de digital ficou aberta por mais de 2 minutos sem confirmação ou houve troca de endereço (URL de prévia vs. compartilhada).',
            oneClickSummary:
              'Renove a Sessão Google em 1 clique e tente cadastrar novamente no endereço oficial.',
            developerTechNote:
              'Desafios WebAuthn em `server.ts` expiram em 2–5 min e validam `rpId` derivado de `Origin` (via `resolveRequestRpId`). Se o servidor reiniciou durante o cadastro, o desafio em memória foi limpo — basta reiniciar o fluxo.',
            causeAndReason:
              'Por segurança, o código único gerado para cada leitura de digital vale apenas por poucos minutos. Se o celular apagou a tela ou o servidor reiniciou no meio, o código vence.',
            techConcept: {
              elementName: 'Desafio Criptográfico Temporário (Challenge)',
              howItWorks:
                'A cada tentativa, o servidor cria um número aleatório de uso único que expira rapidamente.',
              whyItMatters:
                'Impede que alguém grave uma resposta antiga e tente reutilizá-la depois.',
              analogy:
                'É como a senha numérica que aparece no caixa do banco e vale só por 2 minutos — se vencer, basta tirar uma nova na hora.',
            },
            prevention: [
              'Confirme a digital assim que a janela aparecer na tela.',
              'Use sempre o mesmo endereço oficial do app.',
            ],
            mobileSteps: [
              'Toque em "Renovar Sessão Google" abaixo.',
              'Abra novamente "Senha Digital" e confirme em seguida.',
            ],
            desktopSteps: [
              'Clique em "Renovar Sessão Google" abaixo e repita o cadastro em aba própria.',
            ],
            whenToRefresh: 'Só atualize se o erro persistir após renovar a sessão.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Proteção contra reutilização de assinatura; renovar a tentativa resolve na hora.',
            },
            recommendedAction: {
              key: 'refresh_google_session',
              label: 'Renovar Sessão Google Agora',
            },
            secondaryAction: {
              key: 'open_biometric_modal',
              label: 'Tentar Senha Digital Novamente',
            },
          },
        ],
      },
      {
        id: 'err-cap-2',
        number: '02',
        title: 'Permissões na Nuvem, Login Google, Limite de Tentativas e Tela',
        subtitle: 'Resolva bloqueios de permissão, pop-up do Google, erro 429 e trava de print.',
        lessons: [
          {
            id: 'firestore-permission-denied',
            code: 'ERR-DB-01',
            origin: 'atual',
            severity: 'alta',
            title: 'Permissão negada ao salvar pedido, cardápio ou credencial (permission-denied / 401)',
            screenMessage:
              'Missing or insufficient permissions / permission-denied / Acesso restrito (401)',
            matchPatterns: [
              'missing or insufficient permissions',
              'permission-denied',
              'permission_denied',
              'permissão negada',
              'permissao negada',
              'unauthenticated',
              'user-token-expired',
              '401',
              'acesso restrito',
              'não autorizado',
              'nao autorizado',
              'falha ao salvar pedido na nuvem',
            ],
            summary:
              'O banco de dados na nuvem recusou a gravação porque o crachá digital de login venceu ou a conta ativa não está autorizada naquela coleção.',
            oneClickSummary:
              'Clique em "Renovar Sessão Google Agora" para atualizar seu crachá sem sair da tela.',
            developerTechNote:
              'Verifique `authInfo` no JSON do `Firestore Error`: confirme `emailVerified: true`, se o e-mail consta em `isAdmin()` / `staff/{uid}` ativo em `firestore.rules`, e se o payload respeita `hasOnly` e limites de tamanho de campos (ex: `image <= 450000`).',
            causeAndReason:
              'Quando o painel fica aberto por muitas horas ou o celular hiberna, o token temporário do Google pode expirar. Também ocorre se alguém logar com um e-mail secundário que ainda não foi liberado em Equipe & Operação.',
            techConcept: {
              elementName: 'Token de Sessão e Regras do Banco (Firestore Rules)',
              howItWorks:
                'Cada gravação envia automaticamente um crachá assinado pelo Google que o Firestore valida antes de gravar.',
              whyItMatters:
                'Impede que pessoas de fora alterem preços do seu cardápio ou apaguem pedidos.',
              analogy:
                'É como o porteiro conferindo o crachá do gerente na entrada do estoque: quando vence no fim do dia, basta renovar na portaria em 1 clique.',
            },
            prevention: [
              'Use sempre a conta Google oficial do proprietário ou um e-mail cadastrado como Ativo em Equipe & Operação.',
            ],
            mobileSteps: [
              'Toque no botão "Renovar Sessão Google Agora" abaixo.',
              'Aguarde a confirmação verde e salve novamente.',
              'Se continuar bloqueando, toque em "Sair" e entre novamente com a conta Google principal.',
            ],
            desktopSteps: [
              'Clique em "Renovar Sessão Google Agora" abaixo.',
              'Se for conta de funcionário, confira em Equipe & Operação se o e-mail está marcado como Ativo e com permissão.',
            ],
            whenToRefresh:
              'Normalmente NÃO precisa recarregar — "Renovar Sessão Google" atualiza o token na hora. Recarregue apenas se trocou de conta Google.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation:
                'Protege cardápio, caixa e clientes. O botão de renovação destrava o acesso legítimo sem reduzir a segurança.',
            },
            recommendedAction: {
              key: 'refresh_google_session',
              label: 'Renovar Sessão Google Agora',
            },
            secondaryAction: {
              key: 'clear_quarantined_queue',
              label: 'Destravar Fila Offline Presa',
            },
          },
          {
            id: 'auth-popup-blocked',
            code: 'ERR-AUTH-01',
            origin: 'preventivo',
            severity: 'media',
            title: 'Janela de login Google bloqueada ou fechada (auth/popup-blocked / unauthorized-domain)',
            screenMessage:
              'auth/popup-blocked / auth/popup-closed-by-user / auth/unauthorized-domain',
            matchPatterns: [
              'popup-blocked',
              'popup-closed',
              'cancelled-popup-request',
              'unauthorized-domain',
              'janela de login',
              'login google bloqueado',
              'instagram',
              'navegador interno',
              'auth/',
            ],
            summary:
              'O navegador interno do Instagram/WhatsApp ou um bloqueador de pop-ups impediu a janela de login Google de abrir.',
            oneClickSummary:
              'Abra o aplicativo em Aba Própria no Chrome ou Safari e clique em "Entrar com Google".',
            developerTechNote:
              'Firebase `signInWithPopup` falha em WebViews (Instagram/Facebook/WhatsApp) ou se o domínio customizado não estiver em Firebase Console → Authentication → Settings → Authorized domains.',
            causeAndReason:
              'Quando alguém clica no link da loja dentro do Instagram ou WhatsApp, o app abre um "mini-navegador" limitado que bloqueia janelas de login Google por segurança.',
            techConcept: {
              elementName: 'Autenticação Google via Janela Segura (OAuth Popup)',
              howItWorks:
                'O login Google abre uma janela oficial do Google para você escolher sua conta sem nunca digitar sua senha do Gmail no site.',
              whyItMatters:
                'Mantém sua senha do Google 100% privada.',
              analogy:
                'É como tentar passar com uma bandeja larga por uma portinha estreita: basta abrir a porta principal (Chrome ou Safari) que passa direto.',
            },
            prevention: [
              'Abra o link sempre no Chrome (Android) ou Safari (iPhone) e instale na tela inicial.',
            ],
            mobileSteps: [
              'Toque no botão "Abrir em Aba Própria" abaixo (ou nos 3 pontinhos no topo → "Abrir no Chrome / Safari").',
              'Toque novamente em "Entrar com Google".',
            ],
            desktopSteps: [
              'Permita pop-ups para este endereço no ícone da barra do navegador ou clique em "Abrir em Aba Própria".',
            ],
            whenToRefresh: 'Não precisa atualizar; abrir no navegador principal já resolve.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Proteção padrão do Google contra sites embutidos não confiáveis.',
            },
            recommendedAction: {
              key: 'open_full_tab',
              label: 'Abrir em Aba Própria (Navegador Completo)',
            },
          },
          {
            id: 'rate-limit-429',
            code: 'ERR-SEC-429',
            origin: 'atual',
            severity: 'media',
            title: 'Muitas tentativas em sequência / Limite temporário atingido (HTTP 429)',
            screenMessage:
              'HTTP 429 / Muitas tentativas. Aguarde alguns minutos / Too many requests / Rate limit',
            matchPatterns: [
              '429',
              'muitas tentativas',
              'too many requests',
              'rate limit',
              'aguarde alguns minutos',
              'bloqueio temporário',
              'bloqueio temporario',
              'muitas solicitações',
              'muitas solicitacoes',
            ],
            summary:
              'Trava temporária de proteção após muitas tentativas seguidas de senha, cobrança PIX ou IA — liberável em 1 clique pelo ADM ou Dev.',
            oneClickSummary:
              'Clique em "Desbloquear Limites e Cooldowns no Servidor" para liberar na hora.',
            developerTechNote:
              'Disparado por `isAuthRateLimited` (`authFailureAttempts`: 15 erros / 5 min), `checkPublicApiRateLimit` (`publicRateBuckets`) ou `ttsModelCooldownUntilMs`. A rota `POST /api/admin/repair/clear-rate-limits` zera os 3 mapas em memória com autenticação Admin/Dev.',
            causeAndReason:
              'Para barrar robôs tentando adivinhar senhas ou disparar pedidos automáticos, o servidor aplica uma pausa curta quando vê muitas requisições seguidas do mesmo IP.',
            techConcept: {
              elementName: 'Limitador de Frequência (Rate Limit)',
              howItWorks:
                'Um contador temporário na memória do servidor pausa novas tentativas por poucos minutos após ultrapassar o limite.',
              whyItMatters:
                'Protege o caixa contra ataques automáticos e evita consumo excessivo de cota.',
              analogy:
                'É como a trava do caixa eletrônico quando erram a senha várias vezes — só que aqui o dono da loja tem a chave para destravar em 1 clique.',
            },
            prevention: [
              'Prefira entrar com o botão Google ou Senha Digital, que não erram senha.',
            ],
            mobileSteps: [
              'Toque no botão "Desbloquear Limites no Servidor" abaixo.',
              'Ou entre diretamente usando "Entrar com Google".',
            ],
            desktopSteps: [
              'Clique em "Desbloquear Limites no Servidor" abaixo para zerar todos os contadores na hora.',
            ],
            whenToRefresh: 'Não precisa atualizar a página; o desbloqueio é imediato.',
            securityPolicy: {
              level: 'pode_desligar',
              explanation:
                'O administrador e o desenvolvedor podem zerar qualquer bloqueio acidental em 1 clique.',
            },
            recommendedAction: {
              key: 'clear_rate_limits',
              label: 'Desbloquear Limites e Cooldowns no Servidor',
            },
          },
          {
            id: 'screen-capture-block',
            code: 'ERR-SEC-02',
            origin: 'atual',
            severity: 'preventiva',
            title: 'Não consigo copiar texto, tirar print, clicar com botão direito ou imprimir',
            screenMessage: 'Proteção anti-captura ativa pelo Administrador (blockScreenCapture)',
            matchPatterns: [
              'proteção anti-captura',
              'protecao anti-captura',
              'blockscreencapture',
              'print',
              'printscreen',
              'copiar texto',
              'botão direito',
              'botao direito',
              'cortina de privacidade',
            ],
            summary:
              'Recurso opcional que, se ligado, restringe cópia e print. Hoje vem desligado por padrão e pode ser desligado em 1 clique.',
            oneClickSummary:
              'Clique em "Alternar Proteção de Print e Cópia" para deixar tudo livre.',
            developerTechNote:
              'Controlado por `store_settings/main.blockScreenCapture` e `developer_runtime/global.blockScreenCapture` (agora padrão `false`, opt-in estrito via `=== true` em `useScreenCaptureGuard`).',
            causeAndReason:
              'Quando ativado manualmente, o escudo de tela intercepta atalhos de cópia e captura para impedir vazamento acidental de endereços e telefones.',
            techConcept: {
              elementName: 'Escudo Opcional de Privacidade de Tela',
              howItWorks:
                'Escuta eventos do teclado/mouse no navegador apenas quando a opção estiver ligada.',
              whyItMatters:
                'Útil somente em computadores compartilhados onde se deseja restringir cópia de dados de clientes.',
              analogy:
                'É como uma película de privacidade removível: você liga só se quiser e tira com 1 clique.',
            },
            prevention: ['Mantenha a opção DESATIVADA no uso diário normal.'],
            mobileSteps: ['Toque no botão "Alternar Proteção de Print" abaixo.'],
            desktopSteps: ['Clique em "Alternar Proteção de Print" abaixo — efeito imediato.'],
            whenToRefresh: 'Não precisa atualizar a página.',
            securityPolicy: {
              level: 'pode_desligar',
              explanation: '100% opcional e desativada por padrão.',
            },
            recommendedAction: {
              key: 'toggle_screen_capture',
              label: 'Alternar / Desligar Proteção de Print e Cópia',
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // MÓDULO 2: NUVEM, FIRESTORE, FILA OFFLINE & ATUALIZAÇÕES (7 ERROS)
  // =========================================================================
  {
    id: 'nuvem_atualizacoes',
    tabLabel: '2. Nuvem & Atualização',
    title: 'Internet, Firestore, Fila Offline, Cotas e Atualizações',
    subtitle:
      'Soluções de 1 clique para quedas de sinal, conflito de abas, cota do banco, arquivos grandes, fila travada e atualizações do app.',
    foundationNote:
      'Pedidos e cadastros ficam protegidos em dupla camada (nuvem + fila local). Reparar o cache local nunca apaga vendas já sincronizadas.',
    chapters: [
      {
        id: 'err-cap-3',
        number: '03',
        title: 'Conexão, Abas Duplicadas e Fila Offline',
        subtitle: 'Resolva "currently offline", "Target ID already exists" e itens em quarentena.',
        lessons: [
          {
            id: 'currently-offline',
            code: 'ERR-NET-01',
            origin: 'atual',
            severity: 'alta',
            title: 'Aviso "Currently Offline" ou "Cliente sem Internet"',
            screenMessage:
              'Failed to get document because the client is offline / currently offline / unavailable',
            matchPatterns: [
              'currently offline',
              'client is offline',
              'erro currently offline',
              'offline',
              'unavailable',
              'network-request-failed',
              'failed to fetch',
              'sem internet',
              'sem sinal',
              'timeout',
            ],
            summary:
              'O aparelho perdeu comunicação momentânea com o banco por oscilação do Wi-Fi/4G ou suspensão da aba em segundo plano.',
            oneClickSummary:
              'Clique em "Reconectar Nuvem & Enviar Fila" para restabelecer o canal agora.',
            developerTechNote:
              'Firestore Web SDK usa `experimentalForceLongPolling: true` + `memoryLocalCache()` em `src/firebase.ts`. `reconnectFirestoreNetwork(true)` chama `enableNetwork(db)` com guard contra chamadas concorrentes.',
            causeAndReason:
              'Quando o celular bloqueia a tela por muito tempo ou alterna entre Wi-Fi e 4G, o sistema pausa a conexão do navegador para poupar bateria.',
            techConcept: {
              elementName: 'Canal Vivo em Nuvem + Fila Offline (IndexedDB)',
              howItWorks:
                'Enquanto a internet oscila, o app guarda os pedidos na fila local e reenvia assim que o sinal retorna.',
              whyItMatters:
                'Garante que nenhuma venda se perca se o Wi-Fi piscar na hora do almoço.',
              analogy:
                'É como anotar o pedido na prancheta enquanto o telefone está mudo e passar para a cozinha assim que a linha volta.',
            },
            prevention: [
              'Desative "Economia extrema de bateria" para o navegador no celular do balcão.',
            ],
            mobileSteps: [
              'Confirme se o Wi-Fi ou 4G está ativo no topo do celular.',
              'Toque em "Reconectar Nuvem & Enviar Fila" abaixo.',
            ],
            desktopSteps: [
              'Confirme acesso à internet no computador.',
              'Clique em "Reconectar Nuvem & Enviar Fila" abaixo.',
            ],
            whenToRefresh:
              'Só precisa recarregar se o botão "Reconectar Nuvem" não retomar após 10 segundos.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Proteção automática a favor da loja contra quedas de internet.',
            },
            recommendedAction: {
              key: 'reconnect_cloud',
              label: 'Reconectar Nuvem & Enviar Fila',
            },
            secondaryAction: {
              key: 'reload_app_safely',
              label: 'Recarregar Canal Limpo',
            },
          },
          {
            id: 'target-id-exists',
            code: 'ERR-NET-02',
            origin: 'atual',
            severity: 'media',
            title: 'Erro "FirebaseError: Target ID already exists"',
            screenMessage: 'FirebaseError: Target ID already exists',
            matchPatterns: [
              'target id already exists',
              'target id',
              '1016',
              '1018',
              '1020',
              'abas repetidas',
              'duas abas',
            ],
            summary:
              'Conflito de escuta ao vivo causado por várias abas abertas ao mesmo tempo ou reconexão duplicada após a tela dormir.',
            oneClickSummary:
              'Feche abas duplicadas deixando só 1 aba e clique em "Reconectar Canal Limpo".',
            developerTechNote:
              'Já mitigado em `src/firebase.ts` usando `memoryLocalCache()` + trava `inFlightReconnect` em `reconnectFirestoreNetwork()`. Caso apareça após hot-reload ou abas antigas em cache, recarregar uma única aba limpa todos os watch targets.',
            causeAndReason:
              'Duas abas do mesmo painel tentam registrar o mesmo canal de atualização automática ao mesmo tempo.',
            techConcept: {
              elementName: 'Assinatura em Tempo Real (onSnapshot Listener)',
              howItWorks:
                'Cada tela abre uma assinatura numerada para receber pedidos novos sem precisar apertar F5.',
              whyItMatters:
                'Faz o pedido tocar instantaneamente na cozinha.',
              analogy:
                'É como atender o mesmo interfone em duas extensões ao mesmo tempo e dar chiado: desligue a extensão repetida que fica limpo.',
            },
            prevention: ['Mantenha apenas 1 aba do Farofa Suburbana aberta por aparelho.'],
            mobileSteps: [
              'Feche abas repetidas do aplicativo no navegador.',
              'Toque em "Recarregar Canal Limpo" abaixo.',
            ],
            desktopSteps: [
              'Feche abas duplicadas no topo do navegador e clique em "Recarregar Canal Limpo".',
            ],
            whenToRefresh:
              'Recomendado atualizar a aba única para zerar os identificadores internos do Firestore.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Mecanismo normal de tempo real; manter 1 aba evita o conflito.',
            },
            recommendedAction: {
              key: 'reconnect_cloud',
              label: 'Reconectar Canal Limpo',
            },
            secondaryAction: {
              key: 'reload_app_safely',
              label: 'Atualizar Aba Única Agora',
            },
          },
          {
            id: 'offline-queue-quarantined',
            code: 'ERR-DB-02',
            origin: 'preventivo',
            severity: 'media',
            title: 'Fila offline travada ou pedido em quarentena no aparelho',
            screenMessage:
              'Operação em quarentena na fila local / Falha repetida ao sincronizar fila offline',
            matchPatterns: [
              'quarentena',
              'fila offline',
              'pending_operations',
              'pendente',
              'não sincroniza',
              'nao sincroniza',
              'fila travada',
              'destravar fila',
            ],
            summary:
              'Uma gravação antiga falhou repetidamente (por permissão ou formato inválido) e foi isolada em quarentena para não bloquear novos pedidos.',
            oneClickSummary:
              'Clique em "Limpar Itens em Quarentena & Sincronizar" para destravar a fila agora.',
            developerTechNote:
              'Gerenciado em `src/services/offlineDb.ts` (`STORE_PENDING`, campo `quarantined: true`). `clearQuarantinedPendingOps()` remove apenas operações permanentemente rejeitadas e preserva as ativas.',
            causeAndReason:
              'Se uma ação antiga foi enfileirada sem login válido ou com dado incompleto, o sistema separa essa ação para não travar os pedidos novos.',
            techConcept: {
              elementName: 'Quarentena da Fila Local (IndexedDB)',
              howItWorks:
                'Separa operações com erro permanente das operações normais que só aguardam internet.',
              whyItMatters:
                'Impede que 1 erro antigo segure todos os pedidos do resto do dia.',
              analogy:
                'É como tirar um papel rasgado de cima da impressora para os outros pedidos voltarem a sair.',
            },
            prevention: ['Mantenha a sessão Google ativa durante o expediente.'],
            mobileSteps: [
              'Toque em "Limpar Quarentena & Sincronizar" abaixo.',
            ],
            desktopSteps: [
              'Clique em "Limpar Quarentena & Sincronizar" abaixo para liberar a fila.',
            ],
            whenToRefresh: 'Não precisa atualizar a página.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Limpar a quarentena nunca apaga vendas já confirmadas na nuvem.',
            },
            recommendedAction: {
              key: 'clear_quarantined_queue',
              label: 'Limpar Quarentena & Sincronizar Fila',
            },
          },
        ],
      },
      {
        id: 'err-cap-3b',
        number: '04',
        title: 'Cotas do Banco, Limite de 1 MB, Atualizações e Dados Corrompidos',
        subtitle: 'Cota diária do Firestore, foto acima do limite, tela branca pós-atualização e TypeError.',
        lessons: [
          {
            id: 'firestore-quota-exceeded',
            code: 'ERR-DB-03',
            origin: 'preventivo',
            severity: 'alta',
            title: 'Limite diário do banco de dados atingido (Quota exceeded / resource-exhausted)',
            screenMessage:
              'Quota exceeded / resource-exhausted / Free daily read units per project',
            matchPatterns: [
              'quota exceeded',
              'resource-exhausted',
              'free daily read',
              'limite diário',
              'limite diario',
              'cota do banco',
              'blaze',
              'spark',
            ],
            summary:
              'O plano gratuito do Firebase atingiu o limite de leituras/gravações do dia. Os pedidos continuam indo pelo WhatsApp normalmente.',
            oneClickSummary:
              'Continue atendendo pelo WhatsApp e abra o Console de Cota do Firebase em 1 clique.',
            developerTechNote:
              'A cota gratuita Spark reseta no dia seguinte. Para operação comercial contínua (150–270+ pedidos/dia), faça upgrade para Blaze no link do projeto `ai-studio-perfectfitimager-174b22e3-6c68-4dbb-be5d-83724a106e02` e reduza leituras mantendo `orderHistoryLimit` enxuto.',
            causeAndReason:
              'Em dias de pico muito alto ou com muitos aparelhos abertos ao mesmo tempo, o plano gratuito pode atingir o teto diário de operações.',
            techConcept: {
              elementName: 'Cota Diária do Banco em Nuvem (Firestore)',
              howItWorks:
                'O Google conta quantas leituras e gravações o app faz por dia no banco de dados.',
              whyItMatters:
                'Saber disso evita susto em dias de grande movimento e mostra quando migrar para o plano pago sob demanda.',
              analogy:
                'É como a franquia diária de um plano de celular: quando chega no teto, o WhatsApp continua salvando seu atendimento até a cota renovar ou o plano ser ampliado.',
            },
            prevention: [
              'Feche abas que não estão sendo usadas nos celulares da equipe.',
              'Para dias de alto volume constante, ative o plano pague-por-uso (Blaze) no Firebase.',
            ],
            mobileSteps: [
              'Continue recebendo pedidos normalmente pelo WhatsApp (o app mantém o fluxo local ativo).',
              'Toque em "Abrir Console de Cota Firebase" abaixo para conferir o limite.',
            ],
            desktopSteps: [
              'Clique em "Abrir Console de Cota Firebase" abaixo para ver o consumo ou fazer upgrade.',
            ],
            whenToRefresh: 'Atualize somente após a renovação diária ou mudança de plano.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Limite imposto pelo provedor de nuvem; seus dados não são apagados.',
            },
            recommendedAction: {
              key: 'open_firebase_quota',
              label: 'Abrir Console de Cota do Firebase',
            },
            secondaryAction: {
              key: 'reconnect_cloud',
              label: 'Testar Reconexão Agora',
            },
          },
          {
            id: 'firestore-payload-too-large',
            code: 'ERR-DB-04',
            origin: 'preventivo',
            severity: 'media',
            title: 'Documento ou foto maior que o limite do banco (invalid-argument / > 1 MB)',
            screenMessage:
              'invalid-argument / Document exceeds the maximum allowed size of 1,048,576 bytes',
            matchPatterns: [
              'invalid-argument',
              'maximum allowed size',
              '1048576',
              '1,048,576',
              'documento muito grande',
              'foto muito grande',
              '450000',
              'payload',
            ],
            summary:
              'Uma foto muito pesada ou campo de texto enorme ultrapassou o limite de 1 MB por documento do Firestore (ou 450 KB da regra de imagem).',
            oneClickSummary:
              'Use o Pipeline WebP 1200px (que comprime para < 400 KB) e limpe o cache local se necessário.',
            developerTechNote:
              'Firestore limita cada documento a 1 MiB e `firestore.rules` limita `image`/`logoUrl` a `450000` chars. `imageUploadPreprocessor.ts` e `BatchImageProcessor.tsx` aplicam stepdown automático até <= 400k chars em WebP.',
            causeAndReason:
              'Fotos originais de câmera podem ter 5 MB a 15 MB. Se enviadas sem conversão WebP, o banco rejeita a gravação para manter o cardápio rápido.',
            techConcept: {
              elementName: 'Teto de Tamanho de Documento (1 MB / 450 KB em Imagem)',
              howItWorks:
                'O banco impõe um tamanho máximo por registro para que cada prato abra instantaneamente no celular do cliente.',
              whyItMatters:
                'Evita que 1 foto pesada deixe o cardápio inteiro lento no 4G.',
              analogy:
                'É como o limite de peso de uma sacola de entrega: reduzir a foto para WebP deixa ela leve sem perder a aparência bonita.',
            },
            prevention: [
              'Envie fotos sempre pelo botão "Fotos & Lote WebP" ou pela Galeria integrada (já comprime automaticamente).',
            ],
            mobileSteps: [
              'Se o erro ocorreu com uma foto, selecione-a novamente pelo otimizador WebP no painel.',
              'Toque em "Limpar Cache Local de Imagens" abaixo para reprocessar em qualidade leve.',
            ],
            desktopSteps: [
              'Abra Cardápio → Fotos & Lote WebP, reduza a Qualidade WebP para ~80% e salve no Firestore.',
            ],
            whenToRefresh: 'Não precisa atualizar a página.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Mantém o aplicativo leve e dentro das regras do banco.',
            },
            recommendedAction: {
              key: 'clear_image_cache',
              label: 'Limpar Cache de Imagens para Reotimizar',
            },
          },
          {
            id: 'dynamic-module-update',
            code: 'ERR-UPD-01',
            origin: 'atual',
            severity: 'alta',
            title: 'Tela em branco ou "Failed to fetch dynamically imported module"',
            screenMessage:
              'Failed to fetch dynamically imported module / ChunkLoadError / Loading chunk failed',
            matchPatterns: [
              'failed to fetch dynamically imported module',
              'dynamically imported module',
              'chunkloaderror',
              'loading chunk',
              'tela branca',
              'tela em branco',
              'shiftclosingsummarymodal',
              'mime type',
            ],
            summary:
              'O aplicativo recebeu uma atualização nova no servidor enquanto seu navegador ainda segurava o mapa da versão anterior.',
            oneClickSummary:
              'Clique em "Atualizar Versão do App Agora" — limpa o cache antigo e carrega tudo novo sem perder dados.',
            developerTechNote:
              'Ocorre quando chunks gerados pelo Vite mudam de hash após um novo build/deploy enquanto uma aba aberta referencia o hash antigo. Limpar Cache Storage + reload força o download do `index.html` e assets atuais.',
            causeAndReason:
              'Para abrir rápido no 4G, o app carrega cada seção sob demanda. Quando publicamos melhorias, os endereços internos mudam e a aba antiga precisa puxar a versão nova.',
            techConcept: {
              elementName: 'Carregamento Sob Demanda (Code Splitting) e Cache',
              howItWorks:
                'O navegador baixa apenas as telas que você abre e guarda uma cópia temporária para acelerar.',
              whyItMatters:
                'Faz o cardápio abrir muito mais rápido para os clientes.',
              analogy:
                'É como tentar abrir a página 12 de um cardápio novo usando o índice do cardápio velho: basta atualizar a página para pegar o índice novo.',
            },
            prevention: [
              'Faça um recarregamento rápido no início do turno quando houver atualização publicada.',
            ],
            mobileSteps: [
              'Toque no botão "Atualizar Versão do App Agora" abaixo.',
            ],
            desktopSteps: [
              'Clique em "Atualizar Versão do App Agora" abaixo (ou aperte Ctrl + Shift + R).',
            ],
            whenToRefresh:
              'AQUI É NECESSÁRIO ATUALIZAR — o motivo é trocar os arquivos antigos no navegador pela versão nova publicada. Nenhuma venda ou cliente é apagado.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Comportamento natural de apps web após melhorias; 1 clique resolve 100%.',
            },
            recommendedAction: {
              key: 'reload_app_safely',
              label: 'Limpar Cache Antigo e Atualizar App Agora',
            },
          },
          {
            id: 'runtime-undefined-render',
            code: 'ERR-RUN-01',
            origin: 'atual',
            severity: 'alta',
            title: 'Erro inesperado na tela ("Cannot read properties of undefined" / TypeError)',
            screenMessage:
              'TypeError: Cannot read properties of undefined / Esta tela precisou ser recarregada',
            matchPatterns: [
              'cannot read properties of undefined',
              'cannot read property',
              'typeerror',
              'esta tela precisou ser recarregada',
              'reading \'name\'',
              'reading "name"',
              'snapshot corrompido',
              'erro ao montar a tela',
            ],
            summary:
              'Um componente recebeu um item incompleto vindo do cache local antigo ou de um cadastro recém-alterado.',
            oneClickSummary:
              'Clique em "Limpar Snapshots Locais & Recarregar" para baixar os dados limpos direto da nuvem.',
            developerTechNote:
              'Geralmente causado por divergência de schema em snapshots antigos no `cached_snapshots` (IndexedDB) ou listas com elementos nulos/indefinidos. Limpar `clearLocalSnapshots()` + `invalidatePublicReadCache()` força hidratação limpa do Firestore.',
            causeAndReason:
              'Se o formato de um prato ou pedido evoluiu numa atualização, uma cópia antiga guardada na memória local pode vir faltando um campo (como nome ou preço).',
            techConcept: {
              elementName: 'Cache de Cópia Rápida (Snapshot Local)',
              howItWorks:
                'O app salva um rascunho local do cardápio para abrir instantaneamente antes mesmo da internet responder.',
              whyItMatters:
                'Acelera a abertura da loja; se esse rascunho envelhecer, basta limpar para baixar o original perfeito da nuvem.',
              analogy:
                'É como jogar fora um rascunho amassado e pegar a folha limpa direto do fichário oficial.',
            },
            prevention: [
              'Evite interromper o salvamento no meio fechando a aba instantaneamente.',
            ],
            mobileSteps: [
              'Toque em "Limpar Snapshots Locais & Recarregar" abaixo (não apaga nada da nuvem).',
            ],
            desktopSteps: [
              'Clique em "Limpar Snapshots Locais & Recarregar" abaixo.',
            ],
            whenToRefresh:
              'Recarregar após limpar os snapshots locais garante que a tela redesenhe com os dados 100% íntegros da nuvem.',
            securityPolicy: {
              level: 'pode_desligar',
              explanation: 'Apaga apenas o rascunho temporário deste navegador; a nuvem permanece intacta.',
            },
            recommendedAction: {
              key: 'clear_corrupted_snapshots',
              label: 'Limpar Snapshots Locais & Recarregar Limpo',
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // MÓDULO 3: CÂMERA, FOTOS, ARMAZENAMENTO, SSIM & IMPRESSÃO (5 ERROS)
  // =========================================================================
  {
    id: 'camera_fotos',
    tabLabel: '3. Câmera, Fotos & Print',
    title: 'Câmera, Memória, Espaço do Navegador, SSIM e Impressão',
    subtitle:
      'Resolva bloqueio de câmera, falta de memória, disco local cheio, qualidade de imagem (SSIM) e impressão de credenciais ISO.',
    foundationNote:
      'Todas as imagens passam por otimização WebP local com validação visual SSIM antes de irem para a nuvem.',
    chapters: [
      {
        id: 'err-cap-5',
        number: '05',
        title: 'Câmera, Memória RAM e Espaço Local do Navegador',
        subtitle: 'Permissão negada, câmera ocupada, celular reiniciando e QuotaExceededError.',
        lessons: [
          {
            id: 'camera-permission-denied',
            code: 'ERR-CAM-01',
            origin: 'atual',
            severity: 'alta',
            title: 'Permissão de câmera negada ou câmera ocupada (NotAllowedError / NotReadableError)',
            screenMessage:
              'Permissão de câmera negada / NotAllowedError / NotFoundError / NotReadableError',
            matchPatterns: [
              'permissão de câmera negada',
              'permissao de camera negada',
              'câmera negada',
              'camera negada',
              'notfounderror',
              'notreadableerror',
              'getusermedia',
              'câmera não abre',
              'camera nao abre',
              'dispositivo de vídeo',
            ],
            summary:
              'O navegador bloqueou a câmera, outro aplicativo está usando a lente ou o app está em uma prévia embutida.',
            oneClickSummary:
              'Clique em "Testar Permissão de Câmera" ou use o botão "Galeria" para enviar foto direto.',
            developerTechNote:
              '`navigator.mediaDevices.getUserMedia` falha com `NotAllowedError` (permissão/iframe), `NotReadableError` (hardware em uso por WhatsApp/outro app) ou `NotFoundError` (sem câmera). Sempre mantenha o input `type="file" accept="image/*"` como fallback nativo.',
            causeAndReason:
              'Por privacidade, o navegador só libera a câmera com permissão explícita no cadeado HTTPS. Também falha se outro app (chamada de vídeo) estiver segurando a câmera.',
            techConcept: {
              elementName: 'Permissão de Mídia do Navegador (MediaDevices)',
              howItWorks:
                'Controla o acesso à lente por site e exige conexão criptografada (HTTPS).',
              whyItMatters:
                'Impede que sites maliciosos liguem sua câmera sem você ver.',
              analogy:
                'É como o interfone de casa: enquanto você não destravar no cadeado, a câmera fica fechada.',
            },
            prevention: [
              'Toque sempre em "Permitir" quando o navegador perguntar.',
              'Em celulares com pouca memória, tirar foto pela câmera nativa e escolher na Galeria é ainda mais estável.',
            ],
            mobileSteps: [
              'Toque no cadeado/ajustes ao lado do endereço do site no topo.',
              'Mude "Câmera" para "Permitir" e toque em "Testar Permissão de Câmera" abaixo.',
              'Atalho sem depender da web: use "Galeria / Escolher Foto".',
            ],
            desktopSteps: [
              'Clique no cadeado à esquerda da barra de endereços e ative "Câmera".',
              'Feche Zoom/Meet/WhatsApp Web se estiverem usando a webcam e clique em "Testar Câmera" abaixo.',
            ],
            whenToRefresh:
              'Após mudar a permissão de Bloqueado para Permitir no cadeado, o navegador pede para atualizar a aba.',
            securityPolicy: {
              level: 'pode_desligar',
              explanation: 'Você controla no cadeado do navegador ou usa a Galeria a qualquer momento.',
            },
            recommendedAction: {
              key: 'test_camera',
              label: 'Testar Permissão de Câmera Agora',
            },
            secondaryAction: {
              key: 'open_full_tab',
              label: 'Abrir em Aba Própria (Fora da Prévia)',
            },
          },
          {
            id: 'camera-out-of-memory',
            code: 'ERR-CAM-02',
            origin: 'atual',
            severity: 'media',
            title: 'Falta de memória ao fotografar ou decodificar imagem pesada',
            screenMessage:
              'Navegador reinicia ao fotografar / Não foi possível decodificar uma das imagens',
            matchPatterns: [
              'falta de memória',
              'falta de memoria',
              'out of memory',
              'ram',
              'não foi possível decodificar',
              'nao foi possivel decodificar',
              'celular reinicia',
              'travou na foto',
            ],
            summary:
              'Fotos originais de 12–50 MP podem encher a memória RAM do celular durante o recorte.',
            oneClickSummary:
              'Limpe o cache local de imagens abaixo e prefira enviar a foto pela Galeria.',
            developerTechNote:
              'Decodificar imagens muito grandes em Canvas simultaneamente consome `w * h * 4` bytes de RAM não comprimida. O pré-processador já limita a 1200px e comprime em WebP; limpar o cache IndexedDB libera memória associada.',
            causeAndReason:
              'Quando muitos apps estão abertos atrás da câmera web, o celular fecha a aba para liberar RAM.',
            techConcept: {
              elementName: 'Pipeline Canvas + WebP 1200px',
              howItWorks:
                'Reduz automaticamente fotos gigantes para no máximo 1200px de largura em formato WebP leve.',
              whyItMatters:
                'Evita travamentos e mantém o cardápio ultra rápido.',
              analogy:
                'É como mandar a marmita pronta na embalagem certa em vez de enviar a panela inteira.',
            },
            prevention: [
              'Feche aplicativos pesados antes de cadastrar várias fotos.',
              'Tire a foto na câmera normal do aparelho e selecione pela Galeria.',
            ],
            mobileSteps: [
              'Toque em "Limpar Cache de Imagens" abaixo.',
              'Tire a foto na câmera normal do celular e selecione em "Galeria".',
            ],
            desktopSteps: [
              'Clique em "Limpar Cache de Imagens" abaixo e envie pelo Estúdio Fotos & Lote WebP.',
            ],
            whenToRefresh: 'Não precisa atualizar, salvo se o navegador fechou sozinho.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'A compressão automática protege o aparelho contra travamentos.',
            },
            recommendedAction: {
              key: 'clear_image_cache',
              label: 'Limpar Cache Local de Imagens',
            },
          },
          {
            id: 'storage-quota-exceeded',
            code: 'ERR-STO-01',
            origin: 'preventivo',
            severity: 'media',
            title: 'Memória local do navegador cheia ou bloqueada (QuotaExceededError / Aba Anônima)',
            screenMessage:
              'QuotaExceededError / The quota has been exceeded / IndexedDB not supported',
            matchPatterns: [
              'quotaexceedederror',
              'the quota has been exceeded',
              'indexeddb not supported',
              'localstorage',
              'espaço cheio',
              'espaco cheio',
              'armazenamento cheio',
              'aba anônima',
              'aba anonima',
            ],
            summary:
              'O navegador atingiu o limite de armazenamento local (comum em iPhones com pouca memória livre ou navegação anônima).',
            oneClickSummary:
              'Clique em "Liberar Espaço Local do Navegador" para limpar caches temporários sem afetar a nuvem.',
            developerTechNote:
              'Disparado em `localStorage.setItem` ou `IndexedDB.put` quando o orçamento do navegador esgota. `free_browser_storage` executa `clearOptimizedImageCache()` + `clearLocalSnapshots()` mantendo 100% dos dados do Firestore intactos.',
            causeAndReason:
              'Caches antigos de imagens e rascunhos locais podem acumular no navegador se o celular estiver com pouco armazenamento livre.',
            techConcept: {
              elementName: 'Armazenamento Local do Navegador (IndexedDB + LocalStorage)',
              howItWorks:
                'É uma gaveta no próprio aparelho usada para acelerar o carregamento e guardar a fila offline.',
              whyItMatters:
                'Quando a gaveta enche, esvaziá-la faz o app voltar a salvar preferências e fotos otimizadas na hora.',
              analogy:
                'É como esvaziar a bandeja de rascunhos da mesa: os documentos oficiais continuam guardados no arquivo (nuvem).',
            },
            prevention: [
              'Evite operar o caixa em aba anônima/privada.',
              'Mantenha ao menos 1 GB livre no armazenamento do celular.',
            ],
            mobileSteps: [
              'Toque em "Liberar Espaço Local do Navegador" abaixo.',
              'Se estiver em aba anônima, abra o link em uma aba normal.',
            ],
            desktopSteps: [
              'Clique em "Liberar Espaço Local do Navegador" abaixo.',
            ],
            whenToRefresh: 'Não precisa atualizar; o espaço é liberado instantaneamente.',
            securityPolicy: {
              level: 'pode_desligar',
              explanation: 'Limpa apenas arquivos temporários deste aparelho, sem tocar na nuvem.',
            },
            recommendedAction: {
              key: 'free_browser_storage',
              label: 'Liberar Espaço Local do Navegador Agora',
            },
          },
        ],
      },
      {
        id: 'err-cap-6',
        number: '06',
        title: 'Medidor SSIM, Canvas e Impressão de Credenciais ISO (85:54)',
        subtitle: 'Nitidez de fotos, erro de CORS em Canvas e escala correta de impressão.',
        lessons: [
          {
            id: 'ssim-and-idb-cache',
            code: 'ERR-IMG-01',
            origin: 'preventivo',
            severity: 'preventiva',
            title: 'Qualidade SSIM baixa, proporção fora do padrão ou erro de Canvas (Tainted Canvas)',
            screenMessage:
              'SSIM abaixo de 85% / Proporção fora do padrão / SecurityError: Tainted canvases may not be exported',
            matchPatterns: [
              'ssim',
              'degradação',
              'degradacao',
              'tainted canvas',
              'tainted canvases',
              'proporção',
              'proporcao',
              'cors',
              'cache de imagens',
              'webp',
            ],
            summary:
              'A foto otimizada perdeu nitidez (SSIM baixo), está fora da proporção 4:3/1:1/9:16 ou veio de um link externo bloqueado por CORS.',
            oneClickSummary:
              'Suba a Qualidade WebP para 86%–92%, use "Recortar" ou limpe o cache local para reprocessar.',
            developerTechNote:
              'SSIM é calculado em blocos 8×8 de luminância (`src/utils/imageSsim.ts`). `Tainted canvases` ocorre se `img.src` for URL externa sem `Access-Control-Allow-Origin` — sempre faça upload do arquivo local ou use assets do próprio domínio.',
            causeAndReason:
              'Compressão muito forte (qualidade baixa) ou fotos externas protegidas por outros sites podem degradar a nitidez ou impedir a leitura pelo Canvas.',
            techConcept: {
              elementName: 'Medidor SSIM + Cache IndexedDB por Hash SHA-256',
              howItWorks:
                'O SSIM mede de 0% a 100% o quanto a estrutura e nitidez da foto foram preservadas; o cache IndexedDB evita reprocessar a mesma imagem.',
              whyItMatters:
                'Garante fotos apetitosas no cardápio com arquivos leves e carregamento imediato.',
              analogy:
                'O SSIM é uma lupa comparando a foto original e a otimizada lado a lado antes de você aprovar.',
            },
            prevention: [
              'Mantenha o controle de Qualidade WebP entre 84% e 90% (SSIM acima de 91%).',
              'Envie sempre arquivos do aparelho em vez de colar links externos de terceiros.',
            ],
            mobileSteps: [
              'Na aba Cardápio → Fotos & Lote WebP, confira a barra SSIM (ideal acima de 91%).',
              'Se quiser reprocessar do zero, toque em "Limpar Cache Local de Imagens" abaixo.',
            ],
            desktopSteps: [
              'Compare no modo "Cortina" ou "Zoom 2×", ajuste a Qualidade WebP e clique em Salvar.',
            ],
            whenToRefresh: 'Não precisa atualizar a página.',
            securityPolicy: {
              level: 'pode_desligar',
              explanation: 'O cache local pode ser limpo com 1 clique a qualquer momento.',
            },
            recommendedAction: {
              key: 'clear_image_cache',
              label: 'Limpar Cache Local de Imagens (IndexedDB)',
            },
          },
          {
            id: 'credential-print-ratio',
            code: 'ERR-PRT-01',
            origin: 'preventivo',
            severity: 'preventiva',
            title: 'Credencial saindo sem cor, cortada ou fora da medida ISO (85,60 × 53,98 mm)',
            screenMessage:
              'Credencial sem fundo na impressão / tamanho alterado na folha / impressão bloqueada',
            matchPatterns: [
              'credencial',
              'impressão',
              'impressao',
              '85:54',
              '54:85',
              '85.60',
              'iso',
              'cartão',
              'cartao',
              'sem cor',
              'cortada',
            ],
            summary:
              'A janela de impressão do navegador pode vir com "Gráficos de segundo plano" desligado ou escala "Ajustar à página" alterando o tamanho físico.',
            oneClickSummary:
              'Use "PNG HD" para envio à gráfica ou imprima em Escala 100% com Gráficos de Fundo ativados.',
            developerTechNote:
              '`OfficialCredentialCard.tsx` aplica `aspect-ratio: 85 / 54` (horizontal) e `54 / 85` (vertical), e `@media print` em `src/index.css` fixa `85.6mm × 53.98mm` com `print-color-adjust: exact`. Caso `blockScreenCapture` esteja ligado, desligue-o.',
            causeAndReason:
              'Alguns navegadores economizam tinta por padrão desligando cores de fundo e redimensionando a folha na hora de imprimir.',
            techConcept: {
              elementName: 'Padrão Bancário ISO/IEC 7810 ID-1 (85,60 × 53,98 mm)',
              howItWorks:
                'Garante que a credencial tenha exatamente o formato de um cartão bancário/crachá PVC tanto na tela quanto no PNG HD (1700×1080 px).',
              whyItMatters:
                'Permite plastificar ou imprimir em PVC padrão sem distorcer foto, logo ou assinatura.',
              analogy:
                'É como imprimir um molde em tamanho real: manter a escala em 100% faz o cartão caber perfeitamente no porta-crachá.',
            },
            prevention: [
              'Prefira baixar em "PNG HD" para mandar imprimir em gráfica/PVC com nitidez máxima.',
              'Mantenha a Proteção de Print desligada.',
            ],
            mobileSteps: [
              'Na credencial, escolha 85:54 (Horizontal) ou 54:85 (Vertical) e toque em "PNG HD".',
            ],
            desktopSteps: [
              'Ao clicar em "Imprimir", abra "Mais definições" → Escala: 100% → marque "Gráficos de segundo plano".',
            ],
            whenToRefresh: 'Não precisa atualizar a página.',
            securityPolicy: {
              level: 'pode_desligar',
              explanation: 'A impressão de credenciais e comandas 80mm é sempre liberada.',
            },
            recommendedAction: {
              key: 'toggle_screen_capture',
              label: 'Garantir Impressão / Print Liberados',
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // MÓDULO 4: PIX, SERVIDOR, IA, WHATSAPP & SEGURANÇA DE ROTAS (5 ERROS)
  // =========================================================================
  {
    id: 'caixa_operacao',
    tabLabel: '4. PIX, IA & Servidor',
    title: 'PIX, Gateways Externos, Voz/IA, WhatsApp e Rotas do Servidor',
    subtitle:
      'Diagnóstico instantâneo e desbloqueio para comprovantes PIX, erros 502/503, cooldown de voz, token WhatsApp e erro 403.',
    foundationNote:
      'Mesmo se uma integração externa oscilar, o caixa da loja, o PIX padrão e o WhatsApp nunca param.',
    chapters: [
      {
        id: 'err-cap-7',
        number: '07',
        title: 'Comprovante PIX e Integrações Externas (Mercado Pago / IA / WhatsApp)',
        subtitle: 'Liberação manual de PIX, erros 502/503, voz em resfriamento e sessão 403.',
        lessons: [
          {
            id: 'pix-manual-override',
            code: 'ERR-PIX-01',
            origin: 'atual',
            severity: 'media',
            title: 'Comprovante PIX não confirmou sozinho, divergente ou E2E duplicado (422)',
            screenMessage:
              'Comprovante em revisão manual / Valor ou recebedor divergente / E2E já utilizado (422)',
            matchPatterns: [
              'comprovante',
              'revisão manual',
              'revisao manual',
              'divergente',
              'e2e',
              'agendado',
              'agendamento',
              '422',
              'pix não confirmou',
              'pix nao confirmou',
            ],
            summary:
              'O comprovante veio borrado, agendado, com nome abreviado ou com código E2E já usado antes — o sistema separou para você conferir no extrato.',
            oneClickSummary:
              'Confira no app do seu banco e clique em "Confirmar PIX Manualmente" no pedido.',
            developerTechNote:
              'A rota de verificação PIX rejeita com HTTP 422 comprovantes com E2E repetido (`usedReceiptE2E`), data futura/agendada ou valor abaixo do pedido. O operador sempre pode aprovar manualmente após conferir o extrato real.',
            causeAndReason:
              'Cada banco desenha o comprovante de um jeito. Quando algo foge do padrão ou parece agendamento/cópia repetida, o sistema segura para evitar golpe.',
            techConcept: {
              elementName: 'Triagem Automática de PIX + Controle Anti-Duplicidade (E2E)',
              howItWorks:
                'Confere valor, recebedor e o código único do Banco Central (E2E) para detectar reaproveitamento.',
              whyItMatters:
                'Evita golpe de comprovante agendado ou mandado duas vezes.',
              analogy:
                'É como a caneta que confere se a nota é verdadeira: na dúvida ela pede seu olhar no extrato, mas você nunca perde uma venda real.',
            },
            prevention: [
              'Mantenha o app do banco por perto durante o horário de pico.',
            ],
            mobileSteps: [
              'Abra o app do seu banco e confirme se o valor caiu na conta.',
              'Na aba Pedidos, abra o pedido e toque em "Confirmar PIX Manualmente".',
            ],
            desktopSteps: [
              'Confira o extrato bancário e clique em "Confirmar PIX Manualmente" na aba Pedidos.',
            ],
            whenToRefresh: 'Não precisa atualizar; a confirmação manual vai direto para a cozinha.',
            securityPolicy: {
              level: 'opcional',
              explanation: 'A triagem ajuda a prevenir fraudes, mas a palavra final é sempre sua.',
            },
            recommendedAction: {
              key: 'reconnect_cloud',
              label: 'Sincronizar Fila de Pedidos PIX',
            },
          },
          {
            id: 'pix-gateway-503-502',
            code: 'ERR-PIX-02',
            origin: 'preventivo',
            severity: 'media',
            title: 'Gateway PIX indisponível ou sem chave configurada (HTTP 503 / 502)',
            screenMessage:
              'HTTP 503 MERCADOPAGO_ACCESS_TOKEN não configurada / HTTP 502 Erro de comunicação com o gateway PIX',
            matchPatterns: [
              '503',
              '502',
              'mercadopago_access_token',
              'mercado pago',
              'gateway pix',
              'gateway de pagamento',
              'falha ao consultar status do pix',
            ],
            summary:
              'A integração opcional de cobrança dinâmica (Mercado Pago) está sem token configurado ou fora do ar — o PIX copia-e-cola da loja segue funcionando 100%.',
            oneClickSummary:
              'Clique em "Verificar Saúde do Servidor" para ver exatamente quais chaves estão ativas.',
            developerTechNote:
              'Verifique `MERCADOPAGO_ACCESS_TOKEN` e `PIX_WEBHOOK_SECRET` nas variáveis de ambiente do servidor (`GET /api/health` → `integrations.mercadoPagoReady`). O QR Code EMV estático local não depende do Mercado Pago.',
            causeAndReason:
              'O servidor tenta chamar a API externa do Mercado Pago; se a chave não foi cadastrada nos segredos do servidor ou o banco externo oscilou, retorna 503 ou 502.',
            techConcept: {
              elementName: 'Gateway de Pagamento Externo (API REST)',
              howItWorks:
                'Conecta o servidor diretamente ao banco para baixa automática sem precisar enviar comprovante.',
              whyItMatters:
                'É um extra opcional: mesmo sem ele, o QR Code PIX da sua chave própria funciona normalmente.',
              analogy:
                'É como a maquininha integrada ao caixa: se o cabo dela soltar, você continua recebendo no PIX normal sem parar de vender.',
            },
            prevention: [
              'Mantenha a Chave PIX principal sempre preenchida em Configurações da Loja.',
            ],
            mobileSteps: [
              'Toque em "Verificar Saúde do Servidor" abaixo para conferir as integrações.',
              'Siga usando o PIX Copia e Cola oficial normalmente.',
            ],
            desktopSteps: [
              'Clique em "Verificar Saúde do Servidor" abaixo. Se for Dev, configure `MERCADOPAGO_ACCESS_TOKEN` nos Secrets do servidor.',
            ],
            whenToRefresh: 'Atualize apenas após o desenvolvedor configurar uma nova chave no servidor.',
            securityPolicy: {
              level: 'opcional',
              explanation: 'Integração opcional — chaves privadas ficam protegidas apenas no servidor.',
            },
            recommendedAction: {
              key: 'check_server_health',
              label: 'Verificar Saúde das Integrações Agora',
            },
          },
          {
            id: 'ai-voice-tts-cooldown',
            code: 'ERR-IA-01',
            origin: 'preventivo',
            severity: 'preventiva',
            title: 'Assistente de Voz / Narração pausada ou áudio indisponível (TTS Cooldown / 404)',
            screenMessage:
              'Áudio estático ainda não disponível (404) / TTS em resfriamento / GEMINI_API_KEY ausente',
            matchPatterns: [
              'áudio estático',
              'audio estatico',
              'tts',
              'resfriamento',
              'cooldown',
              'voz',
              'narração',
              'narracao',
              'gemini',
              '404',
            ],
            summary:
              'O sintetizador de voz entrou em pausa breve após pico de uso ou aguarda configuração da chave de IA no servidor.',
            oneClickSummary:
              'Clique em "Resetar Cooldown de Voz & Limites" para reativar a narração agora.',
            developerTechNote:
              '`ttsModelCooldownUntilMs` em `server.ts` pausa modelos TTS após 429/503 da API Gemini. `POST /api/admin/repair/clear-rate-limits` limpa imediatamente o cooldown; cheque `integrations.geminiReady` em `/api/health`.',
            causeAndReason:
              'Quando muitos áudios são gerados em poucos segundos, o servidor coloca o gerador de voz em uma pausa automática para evitar excesso de requisições.',
            techConcept: {
              elementName: 'Pausa Inteligente de Voz (TTS Cooldown)',
              howItWorks:
                'Evita insistir em chamadas falhas e usa áudios em cache enquanto a API descansa.',
              whyItMatters:
                'Mantém o painel leve e silencioso sem travar o navegador.',
              analogy:
                'É como dar um copo de água para a locutora descansar 1 minuto — e você pode chamar de volta na hora se quiser.',
            },
            prevention: [
              'Use o botão "Verificar Saúde" para confirmar se os áudios estáticos estão prontos.',
            ],
            mobileSteps: [
              'Toque em "Resetar Cooldown de Voz & Limites" abaixo.',
            ],
            desktopSteps: [
              'Clique em "Resetar Cooldown de Voz & Limites" abaixo e teste o áudio novamente.',
            ],
            whenToRefresh: 'Não precisa atualizar a página.',
            securityPolicy: {
              level: 'opcional',
              explanation: 'A voz é opcional e não interfere nos pedidos ou no caixa.',
            },
            recommendedAction: {
              key: 'clear_rate_limits',
              label: 'Resetar Cooldown de Voz & Limites Agora',
            },
            secondaryAction: {
              key: 'check_server_health',
              label: 'Conferir Status do Gemini / Áudios',
            },
          },
          {
            id: 'whatsapp-token-misconfigured',
            code: 'ERR-WA-01',
            origin: 'preventivo',
            severity: 'preventiva',
            title: 'WhatsApp Cloud API / Webhook com token ou assinatura inválida',
            screenMessage:
              'whatsappTokenLooksLikePhone / Invalid signature / Webhook WhatsApp não configurado',
            matchPatterns: [
              'whatsapp',
              'whatsapptokenlookslikephone',
              'invalid signature',
              'webhook',
              'meta',
              'token whatsapp',
            ],
            summary:
              'O número de telefone foi colado no campo do Token Meta da API ou falta o segredo do Webhook. O botão normal de WhatsApp (wa.me) continua 100% funcional.',
            oneClickSummary:
              'Clique em "Verificar Saúde das Integrações" para inspecionar o status exato do WhatsApp.',
            developerTechNote:
              'Cheque `GET /api/health` → `integrations.whatsappTokenLooksLikePhone`, `whatsappCloudApiReady` e `whatsappSignatureEnforced`. O fluxo padrão de cliente via `wa.me` não depende da Cloud API.',
            causeAndReason:
              'Na configuração avançada do servidor, às vezes o telefone da loja acaba colado no campo reservado ao Token longo da Meta (Facebook Developers).',
            techConcept: {
              elementName: 'WhatsApp Padrão (Link Direto) vs. API Oficial (Meta)',
              howItWorks:
                'O link direto (`wa.me`) funciona sempre sem servidor; já a API oficial exige token e assinatura criptográfica do painel da Meta.',
              whyItMatters:
                'Mesmo sem configurar a API avançada, seus clientes enviam pedidos normalmente pelo WhatsApp.',
              analogy:
                'É como ter o telefone fixo funcionando perfeitamente mesmo que a central automática ainda esteja sendo ligada.',
            },
            prevention: [
              'Confirme em Configurações da Loja apenas o número de WhatsApp com DDD (ex: 21991719686).',
            ],
            mobileSteps: [
              'Toque em "Verificar Saúde das Integrações" abaixo.',
            ],
            desktopSteps: [
              'Clique em "Verificar Saúde das Integrações" abaixo e, se usar Cloud API, atualize o token nos Secrets do servidor.',
            ],
            whenToRefresh: 'Atualize somente após alterar variáveis no servidor.',
            securityPolicy: {
              level: 'opcional',
              explanation: 'A assinatura de webhook protege o servidor contra mensagens falsas.',
            },
            recommendedAction: {
              key: 'check_server_health',
              label: 'Verificar Status do WhatsApp & Servidor',
            },
          },
          {
            id: 'server-cookie-csrf-403',
            code: 'ERR-SRV-403',
            origin: 'preventivo',
            severity: 'media',
            title: 'Solicitação recusada pelo servidor (HTTP 403 / Sessão expirada ou bloqueada)',
            screenMessage:
              'HTTP 403 Solicitação inválida / Sessão de desenvolvedor não autorizada / Cookie bloqueado',
            matchPatterns: [
              '403',
              'solicitação inválida',
              'solicitacao invalida',
              'sessão de desenvolvedor',
              'sessao de desenvolvedor',
              'forbidden',
              'csrf',
              'cookie',
              'x-requested-with',
            ],
            summary:
              'O servidor bloqueou uma requisição protegida porque o cookie de sessão venceu, foi barrado em janela embutida ou a conta não tem perfil ADM/Dev.',
            oneClickSummary:
              'Renove sua Sessão Google em 1 clique ou abra o aplicativo em Aba Própria.',
            developerTechNote:
              'Rotas `POST /api/*` exigem cabeçalho `X-Requested-With: FarofaAuth` ou `X-Firebase-Id-Token` / `Authorization: Bearer` e cookies `SameSite=None; Secure; Partitioned` em HTTPS. Em Safari/Brave com bloqueio estrito de cookies em iframe, abrir em aba própria ou enviar Bearer resolve.',
            causeAndReason:
              'Navegadores como Safari podem bloquear cookies de sessão quando o site está aberto dentro de outra página (iframe), ou a sessão do servidor pode ter expirado após longo período sem uso.',
            techConcept: {
              elementName: 'Proteção de Origem e Sessão Segura (Cookie + Bearer)',
              howItWorks:
                'Confirma que cada comando administrativo veio realmente da sua aba aberta no aplicativo e não de um site terceiro.',
              whyItMatters:
                'Impede ataques invisíveis (CSRF) que tentariam executar comandos no painel sem você saber.',
              analogy:
                'É como o selo de autenticidade num cheque: se o navegador escondeu o selo na prévia, abrir em aba própria apresenta o selo completo.',
            },
            prevention: [
              'Acesse o Portal ADM e o Portal Dev sempre em aba própria (fora de prévias embutidas).',
            ],
            mobileSteps: [
              'Toque em "Renovar Sessão Google" abaixo.',
              'Se continuar dando 403, toque em "Abrir em Aba Própria".',
            ],
            desktopSteps: [
              'Clique em "Renovar Sessão Google" ou abra o portal em aba própria.',
            ],
            whenToRefresh: 'Só precisa recarregar se trocar de conta ou sair da prévia.',
            securityPolicy: {
              level: 'protecao_ativa',
              explanation: 'Protege todas as rotas administrativas e de desenvolvedor contra acessos externos.',
            },
            recommendedAction: {
              key: 'refresh_google_session',
              label: 'Renovar Sessão Google Agora',
            },
            secondaryAction: {
              key: 'open_full_tab',
              label: 'Abrir em Aba Própria',
            },
          },
        ],
      },
    ],
  },
];

export const ALL_ERROR_ENTRIES: FlattenedErrorEntry[] = ERROR_GUIDE_MODULES.flatMap(
  (mod) =>
    mod.chapters.flatMap((chap) =>
      chap.lessons.map((lesson) => ({
        ...lesson,
        moduleId: mod.id,
        moduleLabel: mod.tabLabel,
        chapterNumber: chap.number,
        chapterTitle: chap.title,
      }))
    )
);

function normalizeForMatch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s./:_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Intelligent 1-click error matcher for both ADM (layperson phrasing)
 * and Developer (raw console stack traces, JSON Firestore errors, HTTP status codes).
 */
export function matchErrorProcedures(rawQuery: string): ErrorMatchResult[] {
  const cleaned = normalizeForMatch(rawQuery);
  if (!cleaned) return [];

  // Extract explicit HTTP codes or meaningful tokens (>= 3 chars, or numeric codes)
  const rawTokens = cleaned.split(' ').filter((tok) => tok.length >= 3 || /^\d{3}$/.test(tok));
  const stopWords = new Set([
    'erro',
    'error',
    'com',
    'para',
    'que',
    'nao',
    'uma',
    'dos',
    'das',
    'nos',
    'nas',
    'por',
    'the',
    'and',
    'for',
    'from',
    'cannot',
    'failed',
  ]);
  const tokens = rawTokens.filter((t) => !stopWords.has(t));
  const effectiveTokens = tokens.length > 0 ? tokens : rawTokens;

  const scored: ErrorMatchResult[] = [];

  for (const entry of ALL_ERROR_ENTRIES) {
    let score = 0;
    let bestMatchedTerm: string | undefined;

    // 1. Direct code match (e.g., ERR-BIO-01)
    if (cleaned.includes(normalizeForMatch(entry.code))) {
      score += 120;
      bestMatchedTerm = entry.code;
    }

    // 2. Pattern matches (highest priority: exact technical strings & common layperson phrases)
    for (const pattern of entry.matchPatterns) {
      const normPat = normalizeForMatch(pattern);
      if (!normPat) continue;
      if (cleaned.includes(normPat)) {
        const weight = normPat.length >= 10 ? 85 : normPat.length >= 6 ? 60 : 42;
        score += weight;
        if (!bestMatchedTerm || pattern.length > bestMatchedTerm.length) {
          bestMatchedTerm = pattern;
        }
      } else if (normPat.includes(cleaned) && cleaned.length >= 4) {
        score += 55;
        if (!bestMatchedTerm) bestMatchedTerm = pattern;
      }
    }

    // 3. Token overlap across screenMessage, title, summary, developerTechNote, causeAndReason
    const haystack = normalizeForMatch(
      [
        entry.title,
        entry.screenMessage,
        entry.summary,
        entry.developerTechNote,
        entry.causeAndReason,
        entry.techConcept.elementName,
      ].join(' ')
    );

    let tokenHits = 0;
    for (const tok of effectiveTokens) {
      if (haystack.includes(tok)) {
        tokenHits += 1;
        score += tok.length >= 6 ? 12 : 7;
      }
    }
    if (effectiveTokens.length >= 2 && tokenHits === effectiveTokens.length) {
      score += 24;
    }

    if (score >= 14) {
      const confidence: ErrorMatchResult['confidence'] =
        score >= 70 ? 'exata' : score >= 38 ? 'alta' : 'relacionada';
      scored.push({
        entry,
        score,
        confidence,
        matchedTerm: bestMatchedTerm,
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score);
}

export function formatErrorGuidePlainText(screenCaptureBlocked: boolean): string {
  const lines: string[] = [
    'CENTRAL DE ERROS & SOLUÇÕES EM 1 CLIQUE — FAROFA SUBURBANA',
    '==========================================================',
    `Total de cenários mapeados (atuais + preventivos): ${ALL_ERROR_ENTRIES.length}`,
    `Proteção contra Print/Cópia atual: ${screenCaptureBlocked ? 'ATIVADA' : 'DESATIVADA (Recomendado)'}`,
    'Senha Digital (Biometria): Opcional — Google e E-mail/Senha sempre funcionam.',
    '',
  ];

  for (const mod of ERROR_GUIDE_MODULES) {
    lines.push(`>>> ${mod.title.toUpperCase()}`);
    lines.push(mod.subtitle);
    lines.push('');
    for (const chap of mod.chapters) {
      lines.push(`  [${chap.number}] ${chap.title}`);
      for (const lesson of chap.lessons) {
        lines.push(
          `    • [${lesson.code}] (${lesson.origin === 'atual' ? 'OCORRIDO/ATUAL' : 'PREVENTIVO'}) ${lesson.title}`
        );
        lines.push(`      Na tela: ${lesson.screenMessage}`);
        lines.push(`      Solução rápida: ${lesson.oneClickSummary}`);
        lines.push(`      Causa: ${lesson.causeAndReason}`);
        lines.push(`      Nota Dev: ${lesson.developerTechNote}`);
        lines.push(
          `      Tecnologia (${lesson.techConcept.elementName}): ${lesson.techConcept.howItWorks}`
        );
        lines.push(`      Analogia: ${lesson.techConcept.analogy}`);
        lines.push(`      Prevenção: ${lesson.prevention.join(' | ')}`);
        lines.push(
          `      No Celular: ${lesson.mobileSteps.map((s, i) => `${i + 1}) ${s}`).join(' ')}`
        );
        lines.push(
          `      No PC: ${lesson.desktopSteps.map((s, i) => `${i + 1}) ${s}`).join(' ')}`
        );
        lines.push(`      Quando atualizar: ${lesson.whenToRefresh}`);
        lines.push('');
      }
    }
  }

  return lines.join('\n');
}

export function formatErrorGuideMarkdown(screenCaptureBlocked: boolean): string {
  const lines: string[] = [
    '# Central de Erros & Soluções em 1 Clique — Farofa Suburbana',
    '',
    `> Total de cenários mapeados (atuais + preventivos): **${ALL_ERROR_ENTRIES.length}**`,
    `> Proteção contra Print/Cópia atual: **${screenCaptureBlocked ? 'ATIVADA' : 'DESATIVADA (Recomendado)'}**`,
    '> Senha Digital (Biometria): Opcional — Google e E-mail/Senha sempre funcionam.',
    '',
  ];

  ERROR_GUIDE_MODULES.forEach((mod, modIdx) => {
    lines.push(`## ${String(modIdx + 1).padStart(2, '0')}. ${mod.title}`);
    lines.push(mod.subtitle);
    lines.push('');

    for (const chap of mod.chapters) {
      lines.push(`### ${chap.number} — ${chap.title}`);
      lines.push('');
      for (const lesson of chap.lessons) {
        const originLabel = lesson.origin === 'atual' ? 'Ocorrido / Atual' : 'Preventivo';
        lines.push(`**${lesson.code} · ${lesson.title}** (${originLabel})`);
        lines.push('');
        lines.push(`- **Na tela:** ${lesson.screenMessage}`);
        lines.push(`- **Solução rápida:** ${lesson.oneClickSummary}`);
        lines.push(`- **Causa:** ${lesson.causeAndReason}`);
        lines.push(`- **Tecnologia (${lesson.techConcept.elementName}):** ${lesson.techConcept.howItWorks}`);
        lines.push(`- **Analogia prática:** ${lesson.techConcept.analogy}`);
        lines.push(`- **No Celular:** ${lesson.mobileSteps.map((s, i) => `${i + 1}) ${s}`).join(' ')}`);
        lines.push(`- **No PC:** ${lesson.desktopSteps.map((s, i) => `${i + 1}) ${s}`).join(' ')}`);
        lines.push(`- **Prevenção:** ${lesson.prevention.join(' · ')}`);
        lines.push(`- **Quando atualizar:** ${lesson.whenToRefresh}`);
        lines.push(`> **Nota Técnica:** ${lesson.developerTechNote}`);
        lines.push('');
      }
    }
  });

  return lines.join('\n');
}

