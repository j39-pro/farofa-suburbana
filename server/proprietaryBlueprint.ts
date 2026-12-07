export interface TechnicalSpecSection {
  id: string;
  title: string;
  subtitle: string;
  items: {
    name: string;
    detail: string;
    techOrFormat: string;
  }[];
}

export const MASTER_COMMAND_PROMPT = `# COMANDO MESTRE DEFINITIVO — FAROFA SUBURBANA (GASTRONOMIA PERIFÉRICA) | J9 tek — Design & Soluções — v8.4.0-j9

Você é **Principal Systems Architect**, **Staff Software Engineer** e **Principal UI/UX Product Designer** responsável pela arquitetura, segurança, evolução e padronização da aplicação web full-stack **Farofa Suburbana — Gastronomia Periférica** (idealizada e arquitetada por **Julio Cesar Araujo Miceli · J9 tek — Design & Soluções**).

---

## 0. PARCERIA, DNA UNIFICADO & PRINCÍPIO DE HIERARQUIA INTUITIVA PROGRESSIVA
- **O Criador (Julio Miceli · J9 tek — Design & Soluções):** Une sensibilidade crítica de músico (ouvido fino, ritmo, clareza absoluta, silêncio/respiro visual e rejeição a ruído/estridência) com mentalidade de arquiteto de produto e ergonomia real de balcão, cozinha familiar e entregas comunitárias — sempre em **português brasileiro claro e direto**, sem precisar escrever código.
- **Lei Universal de Organização — Hierarquia Intuitiva Progressiva Escandinava (Obrigatória em TODAS as entidades e áreas do app):**
  1. **Camada 1 — Macrogrupos Cromáticos (Orientação Instantânea):** no máximo 4 grupos lógicos claros com a regra do **"toque de cor, nunca balde de tinta"** (borda lateral, ícone e estado ativo coloridos; fundo sempre leve/creme).
  2. **Camada 2 — Módulos Numerados sem Corte:** caixas simétricas de altura igual (\`h-full\`) com **zero \`truncate\` (\`...\`)** em títulos de cards, grupos, abas ou botões.
  3. **Camada 3 — Fluxo Progressivo Guiado (1 → 2 → 3):** dentro de cada módulo, o usuário percorre passos naturais na ordem mental real (ex.: Valor → Forma/Pessoa → Resultado; Prato → Arroz → Guarnição → Acompanhamentos).
  4. **Camada 4 — Ações Secundárias Recolhidas:** ações de manutenção (adicionar, editar, excluir, exportar) ficam agrupadas em menus discretos de três pontinhos (\`⋮\`) ou popovers \`Ferramentas ▾\`, deixando a tela sempre calma e legível na pressa das 12h.
- **Regras de Ouro:** Zero enrolação, zero gambiarra, zero mocks/placeholders, zero \`eval()\`, zero \`window.alert\`/\`window.confirm\`/\`window.open\`, custo **R$ 0** em recursos nativos do navegador e build de produção sempre enxuto (< 50 MB).

---

## 1. CONSTITUIÇÃO VISUAL — 80% MINIMALISMO ESCANDINAVO / 20% ACOLHIMENTO EDITORIAL
1. **Calma Visual ("Quiet Luxury" Acessível):**
   - Fundo creme/linho (\`#FAF6EA\` / \`#FBF7F0\` / \`#F8F3EB\`), superfícies limpas (\`#FFFFFF\`) com borda hairline (\`border-[#2D1C15]/12\`), zero sombras pesadas, zero caixas dentro de caixas e zero poluição visual.
   - **Proibição de Ruído Visual:** zero pílulas decorativas estáticas, zero animações pulsantes (\`animate-pulse\`, \`animate-bounce\`), zero avisos redundantes e zero telemetria técnica na vitrine.
2. **Organização Cromática em 4 Grupos nos Portais ADM & DEV (\`PortalChromaticGroupBar.tsx\` + \`PortalAccordionSection.tsx\`):**
   - **ADM (Operação inicia aberta):**
     1. **Operação** (*Terracota* \`#B84A27\`): \`01 Pedido\`, \`02 Cozinha\`, \`03 Entregas\`
     2. **Fluxo & Caixa** (*Âmbar* \`#B7791F\`): \`04 Insumos\`, \`05 Cardápio\`, \`06 Bairros & Taxas\`, \`07 Financeiro\`
     3. **Loja & Equipe** (*Verde-Oliva* \`#3E482A\`): \`08 Configurações & Equipe\`, \`09 Site & Loja (CMS)\`
     4. **Oficina & Marca** (*Ameixa/Violeta* \`#6B3FA0\`): \`10 Divulgação\`, \`11 Carreira & Fornecedores\`, \`12 Gastronomia\`
   - **DEV (Sistema & Ar inicia aberto):**
     1. **Sistema & Ar** (*Terracota* \`#B84A27\`): Saúde & Servidor, Flags & Manutenção, Dados & Reset, Domínio & Links
     2. **Negócio & Marca** (*Âmbar* \`#B7791F\`): Negociação & DNA, Manual Dev & Contrato, Compras CNPJ
     3. **Cofre & Base** (*Verde-Oliva* \`#3E482A\`): Cofre Técnico J9, Credenciais Dev, Design & Stack
     4. **Oficina & Kits** (*Ameixa/Violeta* \`#6B3FA0\`): **Pasta Mestra Unificada (Comandos, Stack, Layout, Entidades & Dossiê)**, Voz & Áudios, Simulador Mobile, Cards & Bebidas
3. **Capa Editorial Oficial da Entrada (Opção B) + 5 Capas no ADM:**
   - Foto editorial única 16:9 / 4:3 com selo circular oficial (\`seal_logo_olive_v6.webp\`) encaixado na borda inferior sobre anel creme (\`#FBF7F0\`).
   - 5 capas curadas (\`src/data/presentationCovers.ts\`): \`parmegiana\` (padrão), \`feijoada\`, \`peixe\`, \`duas\` e \`bife\`, trocáveis em 1 clique no ADM (\`site_cms/main.sections.presentationCoverId\`).
4. **Faixas Cromáticas Harmônicas do Cardápio (\`src/index.css\`):**
   - **Escolha seu Almoço:** \`.menu-band-almoco\` — Ouro-Açafrão (\`#EBB436 → #DF9E1D\`, texto \`#2D1C15\`).
   - **Porções | Adicionais:** \`.menu-band-porcoes\` — Laranja-Urucum (\`#BE5C24 → #AC4E1A\`, texto \`#FAF6EA\`).
   - **Bebidas:** \`.menu-band-bebidas\` — Verde-Oliva (\`#4B5734 → #3E482A\`, texto \`#FAF6EA\`).
   - Protegidas contra inversão no modo noturno (\`html[data-app-theme='dark']\`).
5. **Simetria, Ergonomia & Acessibilidade Universal:**
   - Grades matematicamente simétricas (\`SubsectionJumpBar.tsx\`), contadores tabulares (\`font-price tabular-nums\`), rolagem natural da página (zero scroll traps), alvos de toque \`>= 44px\`, escala **Grande 112,5%**, modos **Claro / 18h–6h / Noturno** e **Voz Nativa Gratuita** (\`window.speechSynthesis\` pt-BR, custo R$ 0, desligada por padrão).

---

## 2. IDENTIDADE DE MARCA, APRESENTAÇÃO OFICIAL, PALETA & TIPOGRAFIA
- **Estabelecimento:** FAROFA SUBURBANA · Gastronomia Periférica — Av. Dom Hélder Câmara, 1501 - Jacarezinho, Rio de Janeiro - RJ · WhatsApp \`(21) 99171-9686\` · Instagram \`@farofasuburbana\` · Pix Bradesco \`21991719686\` (Walter Lopes Viana Junior).
- **Apresentação Oficial Assertiva (Vitrine, Compartilhamento, Meta/OG):** *"Comida de verdade, feita na hora, farta e bem montada. Monte sua marmita em segundos — prato do dia ao vivo, favoritos salvos, Pix ou troco às claras, entrega rápida ou retirada."*
- **Horário Oficial:** Segunda a Sábado, \`10h às 15h\` (\`America/Sao_Paulo\`) · Folga aos Domingos com agendamento configurável (\`sundaySchedulingEnabled\`).
- **Paleta Oficial:** Café Escuro \`#2D1C15\` · Cacau \`#22140E\` · Marrom Quente \`#3B261D / #4F362B / #6B4D3E\` · Verde-Oliva \`#3E482A / #465032 / #EEF3EB\` · Creme/Linho \`#FAF6EA / #FBF7F0 / #F8F2EA / #FFFFFF\` · Ouro/Mostarda \`#F0B41E / #EBB436 / #B7791F\` · Terracota/Urucum \`#B84A27 / #BE5C24\` · Ameixa \`#6B3FA0\` · WhatsApp \`#25D366\` · Alerta \`#B91C1C\`.
- **Tipografias:** \`Fraunces\`, \`Merriweather\`, \`Anton\`, \`Oswald\`, \`Montserrat\`, \`Plus Jakarta Sans\`, \`Caveat\`, \`JetBrains Mono\` (\`tabular-nums\`) e \`Fira Sans\`.
- **Fotografia & Catálogo Oficial:**
  - Marmita branca H-03 aberta em ângulo **35°–40°** sobre linho/algodão cru claro, \`rounded-none\`, **farofa dourada pura**, **feijão preto liso comercial**, Feijoada Completa pré-agendada todas as sextas-feiras (\`prato_dia_feijoada.webp\`), Selo de Destaque não-destrutivo (\`promoBadge <= 24 chars\`), e **16 Bebidas** em recorte limpo sem rótulos comerciais (\`BEVERAGE_ITEMS\`).

---

## 3. STACK TECNOLÓGICO FULL-STACK, APIs (\`server.ts\`) & BUILD ENXUTO
- **Frontend SPA + PWA Multi-Aparelho:** React 19 + TypeScript estrito (zero \`any\`), Vite 8 + \`vite-plugin-pwa\` (Workbox SWR, \`sourcemap: false\`), Tailwind CSS v4 (\`@tailwindcss/vite\`). O mesmo PWA instalável opera por função conforme login: **Laptop no balcão (ADM)**, **Tablet na cozinha (KDS + Fonte Grande)**, **Celular do motoboy (Entregas)** e **Vitrine do cliente**.
- **Bibliotecas Ativas & APIs Nativas (Custo R$ 0):** \`firebase\` v13, \`@google/genai\`, \`lucide-react\`, \`recharts\`, \`framer-motion\`, \`react-easy-crop\`, \`browser-image-compression\`, \`qrcode\`, \`xlsx\`, \`jszip\`, \`canvas-confetti\`, \`@tanstack/react-virtual\`, **\`MediaDevices.getUserMedia\` + \`DeviceOrientationEvent\`** (Câmera Guiada ~40°), **Canvas 2D Pixel & Export Pipeline** (\`dishPhotoEnhancer.ts\` + \`portableListExport.ts\`) e **Web Speech API**.
- **Higiene de Build & Performance:** Sem arquivos/imagens mortas, JPEGs progressivos otimizados (1024px max, q76), sem dependências inativas (\`esbuild\` removido), pacote total enxuto (**~48 MB** no repositório / **~26 MB** em \`dist/\` — muito abaixo do limite de 250 MB de publicação).
- **Servidor Full-Stack (\`server.ts\` — Express 4, porta 3000):**
  - \`vite.middlewares\` em dev (\`DISABLE_HMR=true\`), Node 22 em produção (\`npm start\`). Cabeçalhos \`nosniff\`, \`Referrer-Policy\`, \`Permissions-Policy\`, \`x-powered-by\` desativado.
  - **Autenticação, Biometria (WebAuthn) & Sessões:** \`/api/developer/verify\`, \`/api/admin/verify-owner\`, \`/api/staff/login\`, \`/api/auth/session-status\`, \`/api/auth/logout\`, \`/api/staff/credentials/*\`, \`/api/staff/biometric/*\`, \`/api/customer/biometric/*\`, cookies \`HttpOnly; Secure; SameSite=None; Partitioned\`, HMAC-SHA256, rate limiting e proteção CSRF.
  - **PIX, Mercado Pago, OCR Antifraude & Narrador SSE:** \`/api/pix/capabilities\`, \`/api/pix/gateway/charge|status|webhook\`, \`/api/pix/register-pending\`, \`/api/pix/verify-receipt\` (Gemini Vision + anti-replay E2E ID / SHA-256), \`/api/pix/check-status\`, \`/api/pix/webhook/receipt|updates\`, \`/api/pix/incoming-notification|events|stream\`.
  - **WhatsApp Cloud API:** \`GET/POST /api/whatsapp/webhook\` (\`timingSafeEqual\` + HMAC-SHA256), \`GET /api/whatsapp/receipt/:orderNumber\`.
  - **Saúde, Reset & Proteção de IP J9 tek:** \`/api/system/health-check\`, \`/api/developer/diagnostics\`, \`/api/developer/clear-caches\`, \`/api/admin/repair/clear-rate-limits\`, \`/api/admin/reset-runtime-orders\`, \`GET /api/developer/ip-blueprint\` (exclusivo para desenvolvedores J9 tek autenticados, \`Cache-Control: no-store\`).

---

## 4. BANCO DE DADOS COMPLETO — TODAS AS 25 ENTIDADES FIRESTORE (\`firebase-blueprint.json\` + \`firestore.rules\`)
Regras auditadas com \`@firebase/eslint-plugin-security-rules\` (0 erros), negação padrão (\`allow read, write: if false\`), validação estrita (\`hasAll\`/\`hasOnly\`), timestamps \`request.time\` e isolamento de PII:

1. \`store_settings/{settingId}\` — Dados da loja, horários, PIX, taxa padrão, meta diária, e-mails donos, cargos, \`publicAppUrl\`, \`promoCoupons\` (máx. 12).
2. \`menu_items/{itemId}\` — Cardápio (\`prato\`, \`porcao\`, \`bebida\`), preço, foto, \`promoBadge\`, \`active\`, cotas diárias com baixa atômica \`runTransaction\`.
3. \`delivery_zones/{zoneId}\` — 28 bairros da Zona Norte RJ, taxa padrão, tempo estimado, \`serviceMode\` e orientação discreta.
4. \`delivery_locations/{locationId}\` — 225 logradouros, conjuntos, comunidades e empresas com CEPs, aliases, \`complexStructure\` e taxa herdada/individual.
5. \`delivery_fee_logs/{logId}\` — Auditoria imutável de alterações de taxas por bairro/local.
6. \`orders/{orderId}\` — Comanda completa (origem, entrega/retirada, endereço, itens, talheres, pagamento, verificação PIX, troco, isenção/cupom, status, motoboy, agendamento, \`isTestOrder\`).
7. \`financial_entries/{entryId}\` — Entradas/saídas financeiras, categorias, vencimento, recorrência e status.
8. \`daily_metrics/{dateKey}\` — Contadores agregados diários do funil da vitrine.
9. \`prato_dia_schedules/{scheduleId}\` — Agenda semanal/quinzenal/mensal dos Pratos do Dia (inclui Feijoada das Sextas).
10. \`prato_dia_library/{dishId}\` — Biblioteca Anual Deduplicada de Pratos do Dia (slug determinístico, 1 foto oficial/prato, até 60 datas publicadas; restrito a \`isStaff()\`).
11. \`site_cms/{docId}\` — Textos editáveis de todas as telas, capa ativa (\`presentationCoverId\`), opções de arroz/guarnição/acompanhamentos e campos extras.
12. \`app_settings/{settingId}\` — Chaves globais da vitrine (\`sundaySchedulingEnabled\`, \`marqueeBarsEnabled\`, \`communityWinner\` sem PII).
13. \`supply_items/{supplyId}\` — 57 insumos em 6 grupos (\`armazem\`, \`horta\`, \`proteinas\`, \`descartaveis\`, \`limpeza\`, \`outros\`), estoque atual/mínimo, fornecedor e último preço.
14. \`couriers/{courierId}\` — Motoboys, placa, contatos, status e credencial funcional.
15. \`staff/{uid}\` — Equipe autenticada, funções e permissões granulares (\`canOrders\`, \`canKitchen\`, \`canDelivery\`, \`canFinance\`).
16. \`staff_invites/{email}\` — Pré-autorização de equipe por e-mail.
17. \`official_credentials/{credId}\` — Credenciais funcionais oficiais da loja.
18. \`developer_credentials/{credId}\` — Credenciais exclusivas dos desenvolvedores J9 tek.
19. \`customer_profiles/{uid}\` — Perfil privado do cliente (favoritos, restrições, preferências, benefício de aniversário travado por ano).
20. \`dish_suggestions/{suggestionId}\` — Sugestão mensal de prato (\`uid_YYYY-MM\`).
21. \`dish_cost_sheets/{sheetId}\` — Fichas técnicas de custo, CMV e margem líquida.
22. \`delivery_fee_overrides/{overrideId}\` — Isenção de taxa, taxa fixa personalizada ou desconto por cliente.
23. \`delivery_benefit_tokens/{tokenHash}\` — Lookup público zero-PII por hash SHA-256 do telefone para aplicar isenção automaticamente no checkout.
24. \`developer_runtime/{docId}\` — Flags globais (manutenção, suspensão SaaS, voz, PIX, aniversário, confete, som, captura, versão).
25. \`developer_vault/{docId}\` — Cofre sigiloso técnico de notas, changelog e runbooks exclusivo J9 tek.

---

## 5. AUTOMAÇÕES, FERRAMENTAS DE BALCÃO, PORTABILIDADE & GOVERNANÇA
- **Topo Rápido do ADM (3 Atalhos de Balcão):** **Calculadora** + **Bloco de Notas** + **Atalho Insumos (*Mise en Place*)** com selo âmbar inteligente quando há itens abaixo do mínimo (respeitando permissões ADM/Cozinha/Financeiro, custo R$ 0).
- **Calculadora Dupla ADM/DEV + Separador Simples do Cliente:**
  - **ADM & DEV (\`CashierSplitCalculatorAndNotesPanel.tsx\` + \`StandardMathCalculator.tsx\`):** fluxo limpo de 3 passos (*1. Valor da Conta → 2. Por Forma [botões click-to-open PIX / Dinheiro / Cartão ▾ Crédito·Débito·Voucher] ou Por Pessoa [Dividir Igual + Completar] → 3. Resumo Hero Troco/Falta/Quitada*) + modo **Calculadora Comum (\`+ − × ÷ % x² xʸ √\`, sem \`eval\`, com botão "Usar no Caixa")** + Bloco de Notas.
  - **Cliente — Ajuda (\`CustomerSplitBillCalculator.tsx\`):** estritamente separar/dividir conta (Por Pessoa ou Por Forma) com preenchimento 1-toque do subtotal da sacola, cópia e envio WhatsApp — sem operações científicas nem dados internos.
- **Exportação Portátil Universal Custo R$ 0 (\`PortableListExportModal.tsx\` + \`portableListExport.ts\`):**
  - Conectado a **Insumos**, **Bloco de Notas**, **Calculadora** (resultado, fechamento e lançamentos) e **Galeria Oficial** (seleção múltipla → Catálogo Fotográfico 2 colunas em PNG + download em lote).
  - Formatos gratuitos leves: **WhatsApp formatado**, **Foto \`.png\` (Canvas 2D)**, **\`.txt\`**, **\`.doc\`**, **\`.csv\` (UTF-8 BOM)** e **Salvar Modelo**.
- **Insumos Limpos com Menu \`⋮\` (\`AdminSuppliesTab.tsx\`):** ações de adicionar, editar e excluir organizadas em menu discreto de três pontinhos por seção/subseção e item.
- **Câmera Guiada (~40°) + Biblioteca Anual Deduplicada + Edição na Vitrine + Pausa por Grupo:** foto WebP ~70–100 KB sem custo na nuvem, sem duplicar fotos no ano e edição direta na vitrine.
- **Cache Inteligente (>80% menos leituras), Offline Autocurável & Reset Pré-Estreia (1ª Venda):** Memória + IndexedDB + Workbox SWR + \`ResetFirstSaleModal\` + \`POST /api/admin/reset-runtime-orders\`.
- **Pasta Mestra Unificada no DEV (\`DevUnifiedBlueprintFolder.tsx\`):** concentra em **1 única pasta progressiva escandinava** todos os Comandos & Kits, Stack & APIs, Layout & Cores, 25 Entidades & Automações, Dossiê Técnico e Contrato SaaS — com busca global na pasta e exportação Tudo-em-1 (\`.md\`, \`.txt\`, \`.doc\`, WhatsApp).
- **Portas Sigilosas & Governança SaaS:**
  - **Gestão / Dono:** \`FAROFA\` → \`SUBURBANA\` → \`LOGO\` (\`walterjr.viana10@gmail.com\`, \`21991719686\`, RBAC ou senha servidor).
  - **Desenvolvedor (Julio Miceli · J9 tek):** \`FAROFA\` → \`SUBURBANA\` → \`J9 tek\` (\`jc18.pro@gmail.com\`, \`j39.pro@gmail.com\`, \`j9.pro@yahoo.com\` ou senha servidor).`;

export const TECHNICAL_SPEC_SECTIONS: TechnicalSpecSection[] = [
  {
    id: 'stack',
    title: '1. Stack, Frameworks, APIs & Performance',
    subtitle: 'Base frontend, backend Express, Firebase, APIs nativas custo R$ 0 e build enxuto',
    items: [
      {
        name: 'Interface & Renderização SPA',
        detail: 'React 19 + React DOM + TypeScript em modo estrito (zero any) com arquitetura modular SOLID.',
        techOrFormat: 'React 19 / TypeScript (.tsx, .ts)',
      },
      {
        name: 'Bundler, PWA Multi-Aparelho & Build Enxuto (< 50 MB)',
        detail: 'Vite 8 + vite-plugin-pwa (Workbox SWR, sourcemap: false) com imagens otimizadas (1024px progressivo) e zero arquivos/dependências mortas (~26 MB dist / ~48 MB projeto).',
        techOrFormat: 'Vite 8 + Workbox PWA + tsx',
      },
      {
        name: 'Estilização Atômica & Design Tokens',
        detail: 'Tailwind CSS v4 (@tailwindcss/vite) + tokens Quiet Luxury, faixas harmônicas do cardápio e família .adm-btn em src/index.css.',
        techOrFormat: 'Tailwind CSS v4 (.css)',
      },
      {
        name: 'Backend API, Segurança, Biometria & Proteção IP',
        detail: 'Express 4 em server.ts (Node 22, porta 3000) com HMAC-SHA256, timingSafeEqual, WebAuthn Passkeys, rate limiting, CSRF guard, /api/admin/reset-runtime-orders e /api/developer/ip-blueprint autenticado.',
        techOrFormat: 'Node.js 22 / Express 4',
      },
      {
        name: 'Banco em Nuvem (25 Coleções), Transações & Offline',
        detail: 'Firebase SDK v13 (Auth + Cloud Firestore com 25 coleções auditadas via ESLint security rules, runTransaction no estoque) + IndexedDB autocurável + Workbox SWR.',
        techOrFormat: 'Firebase v13 / Firestore Rules / IndexedDB',
      },
      {
        name: 'Câmera Guiada (~40°) & Motor Canvas 2D (Custo Zero)',
        detail: 'MediaDevices.getUserMedia + DeviceOrientationEvent (32°–50°) + autoajuste WebP ~70–100 KB (dishPhotoEnhancer.ts) e geração de listas/catálogos PNG (portableListExport.ts).',
        techOrFormat: 'WebRTC / DeviceOrientation / Canvas 2D',
      },
      {
        name: 'Inteligência Artificial & Antifraude PIX',
        detail: '@google/genai: OCR antifraude de comprovante PIX (upload e webhook WhatsApp fail-closed) com anti-replay (E2E ID + SHA-256) e Gateway Mercado Pago v1.',
        techOrFormat: 'Google GenAI SDK + HMAC-SHA256',
      },
      {
        name: 'Gráficos, Mídia, QR Code, Planilhas & Virtualização',
        detail: 'recharts, lucide-react, framer-motion, react-easy-crop, browser-image-compression, qrcode, jszip, canvas-confetti, xlsx e @tanstack/react-virtual.',
        techOrFormat: 'SVG / WebP / Canvas / XLSX / ZIP',
      },
    ],
  },
  {
    id: 'tipografia',
    title: '2. Tipografias, Escalas & Acessibilidade',
    subtitle: 'Famílias Google Fonts, leitura fácil, voz gratuita e conforto visual',
    items: [
      {
        name: 'Display Editorial & Marca',
        detail: 'Fraunces (.font-brand-header-title), Merriweather (.font-brand-logo), Anton (.font-brand-impact), Oswald (.font-brand-condensed) e Caveat (.font-brand-script).',
        techOrFormat: 'Google Fonts Display',
      },
      {
        name: 'UI Calma & Leitura Operacional',
        detail: 'Montserrat (.font-brand-sans), Plus Jakarta Sans (.font-calm-ui) e Fira Sans (credenciais) com alto contraste WCAG AA+ e zero reticências em títulos.',
        techOrFormat: 'Montserrat / Plus Jakarta Sans / Fira Sans',
      },
      {
        name: 'Números Tabulares & Preços (.font-price)',
        detail: 'JetBrains Mono com font-variant-numeric: tabular-nums em valores monetários, calculadoras, contadores, taxas e estoques.',
        techOrFormat: 'JetBrains Mono (tabular-nums)',
      },
      {
        name: 'Acessibilidade Universal & Voz Nativa (Custo R$ 0)',
        detail: 'Escala Grande 112,5% na vitrine, leitura 100%/110%/120% nos portais, modos Claro / 18h–6h / Noturno, leitor 74ch (RichDocumentViewer) e Web Speech API pt-BR desligada por padrão.',
        techOrFormat: 'WCAG AA+ · 112.5% · Web Speech API',
      },
    ],
  },
  {
    id: 'cores',
    title: '3. Paleta Oficial & Simbologia Cromática (4 Grupos)',
    subtitle: 'Regra do "toque de cor, nunca balde de tinta" (80% Escandinavo / 20% Editorial)',
    items: [
      {
        name: 'Verde-Oliva Oficial (CTA, Selo, Bebidas & Grupo 3)',
        detail: 'Cor oficial do selo de oliveira, CTAs principais (.btn-quiet-primary e .adm-btn-primary), faixa Bebidas e grupo Loja & Equipe / Cofre & Base.',
        techOrFormat: '#3E482A · #465032 · #4B5734 · #EEF3EB',
      },
      {
        name: 'Terracota & Laranja-Urucum (Operação, Sistema & Porções)',
        detail: 'Grupo 1 Operação (ADM) e Sistema & Ar (DEV) em Terracota (#B84A27), e faixa Porções | Adicionais em Urucum (#BE5C24 → #AC4E1A).',
        techOrFormat: '#B84A27 · #BE5C24 · #AC4E1A · #FDF3EE',
      },
      {
        name: 'Âmbar / Ouro-Açafrão (Fluxo & Caixa, Negócio & Almoço)',
        detail: 'Grupo 2 Fluxo & Caixa (ADM), Negócio & Marca (DEV), alerta de Insumos baixos (#B7791F) e faixa Almoço (#EBB436 → #DF9E1D).',
        techOrFormat: '#B7791F · #EBB436 · #F0B41E · #FDF8E8',
      },
      {
        name: 'Ameixa/Violeta (Oficina & Marca / Oficina & Kits)',
        detail: 'Grupo 4 dos portais ADM (Divulgação, Carreira, Gastronomia) e DEV (Pasta Mestra, Voz, Simulador, Cards).',
        techOrFormat: '#6B3FA0 · #5A328B · #F6F1FA',
      },
      {
        name: 'Neutros Quentes & Semânticas',
        detail: 'Creme (#FAF6EA), Linho (#FBF7F0), Branco (#FFFFFF), Café Escuro (#2D1C15), Marrom (#4F362B / #6B4D3E), WhatsApp (#25D366) e Alerta (#B91C1C).',
        techOrFormat: '#FAF6EA · #FFFFFF · #2D1C15 · #25D366',
      },
    ],
  },
  {
    id: 'medidas',
    title: '4. Layout, Hierarquia Intuitiva Progressiva & Simetria',
    subtitle: 'Regras estruturais replicadas em todas as telas, painéis e entidades',
    items: [
      {
        name: 'Hierarquia Intuitiva Progressiva (4 Camadas)',
        detail: 'Camada 1: 4 grupos cromáticos → Camada 2: módulos numerados sem corte → Camada 3: passos guiados 1→2→3 → Camada 4: ações secundárias em menu ⋮ ou Ferramentas ▾.',
        techOrFormat: 'PortalChromaticGroupBar + PortalAccordionSection',
      },
      {
        name: 'Zero Texto Cortado (...) & Altura Simétrica',
        detail: 'Proibição de truncate em títulos de caixas, grupos, abas e cards de produtos; quebra limpa (leading-snug break-words) e cartões equalizados (h-full).',
        techOrFormat: 'h-full · break-words · zero truncate',
      },
      {
        name: 'Capa Editorial Opção B + 5 Capas Oficiais no ADM',
        detail: 'Foto única 16:9 / 4:3 com selo encaixado na borda inferior; troca ao vivo em 1 clique no ADM (Parmegiana, Feijoada, Peixe, 2 Pratos e Bife à Cavalo).',
        techOrFormat: 'presentationCovers.ts · site_cms/main',
      },
      {
        name: 'Navegação Simétrica & Rolagem Natural (Zero Scroll Traps)',
        detail: 'Grades simétricas (SubsectionJumpBar: 2×2, 3×2, 4×1) sem itens órfãos; proibição de listas presas em caixas internas com overflow-y-auto.',
        techOrFormat: 'SubsectionJumpBar.tsx · Fluxo Natural',
      },
      {
        name: 'Botões Padronizados & Atalhos de Topo no ADM',
        detail: '.adm-btn (36px) e .btn-quiet-primary (48px) com alvos >= 44px; topo ADM com 3 atalhos rápidos: Calculadora, Bloco de Notas e Insumos (Mise en Place com contador âmbar).',
        techOrFormat: 'ManagementPortal.tsx · .adm-btn',
      },
    ],
  },
  {
    id: 'arquivos',
    title: '5. Mídia, Fotografia, Divulgação & Exportação Portátil',
    subtitle: 'Ativos leves otimizados, padrão visual H-03 e formatos gratuitos de saída',
    items: [
      {
        name: 'Selo Oficial de Oliveira & Ícones PWA',
        detail: 'seal_logo_olive_v6.webp transparente sincronizado com favicon, Apple Touch Icon, og-share.png e manifesto PWA instalável.',
        techOrFormat: '.webp / .png (PWA)',
      },
      {
        name: 'Padrão Fotográfico H-03, 16 Bebidas & Selo Não-Destrutivo',
        detail: 'Marmitas H-03 em ângulo 35°–40° sobre linho claro, farofa dourada pura, feijão preto liso, Feijoada das Sextas, promoBadge separado da foto e 16 bebidas sem rótulo comercial.',
        techOrFormat: 'WebP/JPEG otimizado · DevCatalogCardsGallery',
      },
      {
        name: 'Exportação Portátil Universal (Custo R$ 0)',
        detail: 'PortableListExportModal conectado a Insumos, Notas, Calculadora e Galeria: gera mensagem WhatsApp, Foto PNG (Canvas 2D), Catálogo 2 colunas PNG, TXT, DOC, CSV (UTF-8 BOM) e Modelos.',
        techOrFormat: 'portableListExport.ts · Canvas 2D',
      },
      {
        name: 'Kit Divulgação (15 Artes · 6 Status 9:16)',
        detail: 'Artes editoriais para Status 9:16, Feed, Panfletos A2, Cartão WhatsApp e apresentação oficial limpa da marca (ShareModal + SEO/OpenGraph).',
        techOrFormat: 'SocialAndPrintKitStudio.tsx · PNG/ZIP',
      },
    ],
  },
  {
    id: 'entidades',
    title: '6. Mapa das 25 Entidades Firestore & Regras RBAC',
    subtitle: 'Verdade única validada com ESLint security rules, isolamento de PII e zero duplicação',
    items: [
      {
        name: 'Operação ao Vivo (orders · daily_metrics · couriers)',
        detail: 'Comandas completas (online/WhatsApp/balcão), funil diário agregado com incremento atômico e status/credenciais de motoboys.',
        techOrFormat: '3 coleções · Tempo Real',
      },
      {
        name: 'Cardápio & Agenda (menu_items · prato_dia_schedules · prato_dia_library)',
        detail: 'Catálogo com estoque atômico via runTransaction, recorrência semanal (Feijoada às sextas) e Biblioteca Anual Deduplicada restrita à equipe.',
        techOrFormat: '3 coleções · runTransaction',
      },
      {
        name: 'Logística & Taxas (delivery_zones · delivery_locations · delivery_fee_logs · delivery_fee_overrides · delivery_benefit_tokens)',
        detail: '28 bairros, 225 locais Zona Norte RJ, auditoria imutável de taxas, exceções por cliente e lookup público zero-PII via SHA-256.',
        techOrFormat: '5 coleções · Zero-PII SHA-256',
      },
      {
        name: 'Estoque & Financeiro (supply_items · financial_entries · dish_cost_sheets)',
        detail: '57 insumos em 6 grupos com menu ⋮, lançamentos financeiros (entradas/saídas) e fichas técnicas de CMV e margem líquida.',
        techOrFormat: '3 coleções · Gestão Interna',
      },
      {
        name: 'Loja, CMS & Clientes (store_settings · site_cms · app_settings · customer_profiles · dish_suggestions)',
        detail: 'Configurações oficiais, textos/capas editáveis, chaves da vitrine, perfis privados de clientes (favoritos/aniversário) e sugestões mensais.',
        techOrFormat: '5 coleções · Vitrine & CRM',
      },
      {
        name: 'Equipe, Credenciais & Governança J9 (staff · staff_invites · official_credentials · developer_credentials · developer_runtime · developer_vault)',
        detail: 'Permissões granulares RBAC por aparelho/perfil, convites verificados, crachás oficiais, flags SaaS remotas e cofre sigiloso J9 tek.',
        techOrFormat: '6 coleções · RBAC + Cofre J9',
      },
    ],
  },
  {
    id: 'mecanismos',
    title: '7. Automações, Calculadoras, Reset & Operação 80mm',
    subtitle: 'Fluxos práticos desenhados para a pressa real do horário de almoço',
    items: [
      {
        name: 'Calculadora 3 Passos + Modo Comum (ADM/DEV) + Ajuda Cliente',
        detail: 'ADM/DEV: Separar Pagamento (Por Forma click-to-open + Por Pessoa) + Calculadora Comum (+ − × ÷ % x² xʸ √ sem eval). Cliente (Ajuda): apenas separador simples de conta com autofill da sacola.',
        techOrFormat: 'CashierSplitCalculator + StandardMath + CustomerSplit',
      },
      {
        name: 'Insumos (Mise en Place) com Atalho de Topo & Menu ⋮',
        detail: 'Botão de atalho no topo do ADM com selo âmbar de estoque mínimo, 57 itens em 6 grupos, menu ⋮ por seção/item, ajuste −/+ e exportação portátil.',
        techOrFormat: 'AdminSuppliesTab.tsx · ManagementPortal',
      },
      {
        name: 'Reset Pré-Estreia (1ª Venda) & Modo Treinamento [TESTE]',
        detail: 'Limpa pedidos, financeiro, métricas, motoboys, cotas, IndexedDB, Workbox e filas em RAM (/api/admin/reset-runtime-orders) preservando 100% da base cadastrada.',
        techOrFormat: 'ResetFirstSaleModal.tsx · firestoreService',
      },
      {
        name: 'Cache TTL (>80% Menos Leituras) & Fila Offline Autocurável',
        detail: 'Catálogo/CMS em Memória + IndexedDB (TTL 5–60 min), fila offline com MAX_RETRIES=5 e quarentena automática, e Check-up em português.',
        techOrFormat: 'offlineDb.ts · workboxDataCache.ts',
      },
      {
        name: 'Impressão Térmica 80mm & Fechamento Blindado',
        detail: 'Comanda Cozinha, Lote, Lista de Compras e Fechamento de Turno (protegido por /api/admin/verify-owner) via @media print 80mm + ESC/POS.',
        techOrFormat: '.comanda-print-root · escPosPrinter.ts',
      },
      {
        name: 'PIX Gateway + OCR Antifraude + Narrador SSE ao Vivo',
        detail: 'Mercado Pago v1, leitura Gemini Vision com anti-replay E2E ID/SHA-256, webhook HMAC fail-closed e anúncio de Pix em tempo real via SSE.',
        techOrFormat: 'server.ts · pixNotificationParser.ts',
      },
    ],
  },
];

export function formatFullTechnicalSpecText(): string {
  const lines: string[] = [
    '====================================================================',
    'FAROFA SUBURBANA × J9 TEK — DESIGN & SOLUÇÕES — PASTA MESTRA DE ARQUITETURA & STACK (v8.4.0-j9)',
    '====================================================================',
    '',
  ];
  for (const sec of TECHNICAL_SPEC_SECTIONS) {
    lines.push(`${sec.title.toUpperCase()}`);
    lines.push(`${sec.subtitle}`);
    lines.push('-'.repeat(60));
    for (const item of sec.items) {
      lines.push(`• ${item.name} [${item.techOrFormat}]`);
      lines.push(`  ${item.detail}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
