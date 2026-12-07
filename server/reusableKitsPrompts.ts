import {
  buildSeedDeliveryLocations,
  buildSeedDeliveryZones,
  LOCATION_TYPE_LABELS,
  OFFICIAL_DELIVERY_CATALOG_VERSION,
} from '../src/data/deliveryCatalog.ts';

function buildFullAddressDatabaseMarkdown(): string {
  const zones = buildSeedDeliveryZones();
  const locations = buildSeedDeliveryLocations();

  const lines: string[] = [
    `### BANCO DE DADOS OFICIAL COMPLETO (${zones.length} Bairros/Zonas · ${locations.length} Locais Cadastrados · Versão ${OFFICIAL_DELIVERY_CATALOG_VERSION})`,
    '',
    '#### A) Tabela de Bairros / Zonas (`delivery_zones`)',
    '| ID | Bairro / Zona | Taxa Padrão | Tempo Est. | Observação / Cobertura |',
    '| --- | --- | --- | --- | --- |',
  ];

  zones.forEach((z) => {
    const feeStr = `R$ ${z.fee.toFixed(2).replace('.', ',')}`;
    const count = locations.filter((l) => l.zoneId === z.id).length;
    const obs = z.streets || (count > 0 ? `${count} locais cadastrados` : 'Cobertura por bairro · busca por CEP ativa');
    lines.push(`| \`${z.id}\` | **${z.neighborhood}** | ${feeStr} | ${z.estimatedMinutes} min | ${obs} |`);
  });

  lines.push('', '#### B) Base Completa de Logradouros, Comunidades, Conjuntos e Instituições (`delivery_locations`)');

  zones.forEach((z) => {
    const zLocs = locations.filter((l) => l.zoneId === z.id);
    if (zLocs.length === 0) return;
    lines.push('', `##### ${z.neighborhood} (\`${z.id}\` · ${zLocs.length} locais · Taxa padrão R$ ${z.fee.toFixed(2).replace('.', ',')})`);
    zLocs.forEach((loc) => {
      const typeLabel = LOCATION_TYPE_LABELS[loc.locationType] || loc.locationType;
      const parts: string[] = [`**${loc.name}** (${typeLabel})`];
      if (!loc.usesZoneDefaultFee && loc.individualFee !== null) {
        parts.push(`Taxa individual: R$ ${Number(loc.individualFee).toFixed(2).replace('.', ',')}`);
      }
      if (loc.defaultNumber) {
        parts.push(`Nº padrão: ${loc.defaultNumber}`);
      }
      if (loc.ceps && loc.ceps.length > 0) {
        parts.push(`CEPs: ${loc.ceps.join(', ')}`);
      }
      if (loc.reference) {
        parts.push(`Ref.: ${loc.reference}`);
      }
      if (loc.classification || loc.subClassification) {
        parts.push(`Classificação: ${[loc.classification, loc.subClassification].filter(Boolean).join(' / ')}`);
      }
      if (loc.subSectors && loc.subSectors.length > 0) {
        parts.push(`Subsetores: ${loc.subSectors.join('; ')}`);
      }
      if (loc.aliases && loc.aliases.length > 0) {
        parts.push(`Aliases de busca: ${loc.aliases.join(', ')}`);
      }
      if (loc.complexStructure?.structureNote) {
        parts.push(`Estrutura interna: ${loc.complexStructure.structureNote}`);
      }
      lines.push(`- ${parts.join(' · ')}`);
    });
  });

  return lines.join('\n');
}

export function buildAddressKitMasterPrompt(): string {
  const fullDb = buildFullAddressDatabaseMarkdown();

  return `# PROMPT MESTRE REPLICÁVEL — KIT COMPLETO DE ENDEREÇOS, CONFIGURAÇÃO, ORGANIZAÇÃO, TECNOLOGIA, TIPOGRAFIA & DESIGN SYSTEM (PADRÃO J9 TEK)

Atue como **Principal Systems Architect, Staff Full-Stack Engineer e Principal Product/UI-UX Designer**.
Implemente neste novo aplicativo da empresa **[NOME DA NOVA EMPRESA]** o mesmo **Kit Completo de Endereços, Taxas de Entrega, Mecanismos de Busca, Organização Visual, Tipografia, Design System e Arquitetura Tecnológica** descrito abaixo. Adapte apenas o nome da marca, cores principais da nova empresa, telefone/WhatsApp, endereço-sede e catálogo de produtos — mantendo **100% intactos** toda a engenharia, o banco de dados de endereços, os algoritmos, a ergonomia visual e os recursos operacionais.

---

## 1. FILOSOFIA VISUAL, ORGANIZAÇÃO & ERGONOMIA (80% FUNCIONAL ESCANDINAVO / 20% ACOLHEDOR)

1. **Estrutura Visual Limpa & Sem Ruído:**
   - Superfícies calmas de alto contraste (WCAG AA+), cartões brancos/claros de superfície única com borda hairline (\`1px solid\` com opacidade 10%–14%), sem excesso de caixas aninhadas, sem bordas laterais grossas, sem animações pulsantes (\`animate-pulse\` / \`animate-bounce\`) e sem pílulas decorativas estáticas.
   - **Cabeçalho Compacto de 1 Linha:** ícone + título em caixa alta + contador tabular inline à esquerda; **1 ação principal** + botão/menu \`Ferramentas ▾\` à direita (agrupando ações secundárias como importar/exportar planilha, auditoria, sincronização e resets).
   - **Simetria Matemática Sem Botões Órfãos:** toda grade de navegação usa colunas simétricas (2×2, 3×2, 4×2, 5×1) com contadores tabulares alinhados (\`tabular-nums\`).
   - **Rolagem Natural da Página (Zero Armadilhas de Scroll):** nunca prender listas longas dentro de caixas roláveis travadas (\`max-h overflow-y-auto\`). Reduzir rolagem via busca instantânea, filtros rápidos, grupos recolhíveis, índice alfabético A–Z e carregamento sob demanda.
   - **Linhas Panorâmicas de Alta Densidade:** 1 linha por endereço/registro contendo indicador discreto de status, nome principal, metadados inline, edição rápida inline da taxa (\`input + ✓\`) e gaveta completa aberta somente sob demanda ao clicar em editar.
   - **Controles Padronizados:** botões uniformes no Painel ADM (\`.adm-btn\`, \`min-height: 36px\`, \`font-size: 11.5px\`, \`font-weight: 600\`, \`border-radius: 6px\`) e na Vitrine (\`.btn-quiet-primary\`, \`min-height: 46px\`, alvo mínimo de toque \`44×44px\` no celular).

---

## 2. SISTEMA DE CORES, TIPOGRAFIA, TEMA NOTURNO & ACESSIBILIDADE

### 2.1 Paleta Base (Tokens CSS em \`src/index.css\` — substituir pelos 4 tons da nova empresa mantendo a mesma hierarquia de contraste)
- **Cor Primária / CTA / Selo:** \`--brand-primary\` (referência original: Verde-Musgo \`#3E482A\` / \`#465032\`, suave \`#EEF3EB\`)
- **Cor Escura / Tinta & Textos:** \`--brand-ink\` (referência original: Café Escuro \`#2D1C15\`, secundários \`#4F362B\`, \`#6B4D3E\`)
- **Cor de Destaque / Atenção / Badge:** \`--brand-accent\` (referência original: Mostarda Dourado \`#F0B41E\`, suave \`#FBF0CE\`)
- **Superfícies Claras (Editorial / Operacional):** \`#FFFFFF\`, \`#FDF7ED\`, \`#FBF7F0\`, \`#F8F3EB\`, \`#F5EDE3\`
- **Ações Semânticas:** WhatsApp \`#1F8A4C\` / \`#25D366\`, Erro/Exclusão \`#B91C1C\`

### 2.2 Sistema Tipográfico Completo (Google Fonts + Classes Utilitárias)
Carregar via Google Fonts em \`index.html\` e mapear no \`@layer utilities\` do Tailwind CSS v4 (\`@import "tailwindcss";\`):
- **UI Principal Calma:** \`Plus Jakarta Sans\` (\`.font-calm-ui\`) e \`Montserrat\` (\`.font-brand-sans\`)
- **Títulos Editoriais / Cabeçalhos:** \`Fraunces\` (\`.font-brand-header-title\`, \`font-optical-sizing: auto\`) e \`Merriweather\` / \`Libre Baskerville\` (\`.font-brand-logo\`)
- **Impacto / Destaques / Banners:** \`Anton\` (\`.font-brand-impact\`), \`Oswald\` (\`.font-brand-condensed\`), \`Bricolage Grotesque\`, \`Syne\`
- **Editorial / Clássica / Artes:** \`Playfair Display\`, \`Cinzel\`, \`Cormorant Garamond\`, \`Noto Serif Ethiopic\` (apenas tipografia limpa em modelos selecionados), \`Caveat\` (\`.font-brand-script\`)
- **Preços, Taxas, Números & Códigos:** \`JetBrains Mono\` (\`.font-price\` / \`.font-mono-tabular\` com \`font-variant-numeric: tabular-nums\`)
- **Documentos & Credenciais:** \`Fira Sans\` e \`Fira Sans Condensed\` (\`tnum\`)

### 2.3 Modos Globais do App (100% CSS, custo zero de servidor)
- **Modo Noturno Global (\`html[data-app-theme="dark"]\`):** inverte superfícies claras para paleta noturna quente (\`#120D0A\` / \`#18120F\` / \`#231C18\`) mantendo alto contraste e protegendo áreas de impressão (\`@media print\` sempre em fundo branco limpo).
- **Acessibilidade de Leitura:** escala **Grande 112,5%** na vitrine (\`html[data-font-scale="large"]\`) e 3 escalas no Painel ADM (\`data-portal-reading="normal" | "large" | "extra_large"\`).
- **Modo Economia (\`html[data-economy="eco" | "ultra"]\`):** reduz animações GPU/fundos decorativos no modo \`eco\` e oculta fotos pesadas no modo \`ultra\` para redes móveis lentas.
- **Voz de Acessibilidade (Opcional, desligada por padrão):** \`window.speechSynthesis\` (\`pt-BR\`, custo R$ 0,00, 100% offline) narrando itens tocados para idosos e baixa visão.

---

## 3. STACK TECNOLÓGICO & ARQUITETURA FULL-STACK

- **Frontend:** React 19 + TypeScript estrito (zero \`any\`) + Vite 8 + Tailwind CSS v4 + \`lucide-react\` + PWA (\`vite-plugin-pwa\` / Workbox).
- **Backend (\`server.ts\`):** Express 4 + TSX em dev (com \`vite.middlewares\` montado, nunca dentro do \`vite.config.ts\`) / Node 22 em produção na porta \`3000\`. Headers de segurança (\`X-Content-Type-Options: nosniff\`, \`Referrer-Policy\`, \`Permissions-Policy\`).
- **Banco de Dados & Auth:** Firebase SDK (Authentication Google + Cloud Firestore com \`firestore.rules\` auditadas) + persistência offline local com fila de sincronização em IndexedDB (\`offlineDb.ts\`) e cache de snapshots em \`localStorage\`.
- **Coleções Firestore do Módulo de Endereços & Configuração:**
  - \`store_settings\` — dados da empresa (nome, subtítulo, logo, endereço, WhatsApp formatado + dígitos, Instagram, horários, chave PIX/titular/banco/ativo, taxa padrão, link oficial, cupons promocionais).
  - \`delivery_zones\` — bairros/zonas com \`id\`, \`neighborhood\`, \`streets\`, \`fee\`, \`freeDeliveryMinSubtotal\`, \`estimatedMinutes\`, \`serviceMode\` (\`'normal' | 'ponto_encontro' | 'nao_atendida'\`), \`courierGuidance\`, \`active\`, auditoria (\`updatedAtMs\`, \`updatedByUid/Name/Email\`).
  - \`delivery_locations\` — locais/logradouros com \`id\`, \`zoneId\`, \`neighborhood\`, \`name\`, \`reference\`, \`ceps[]\`, \`aliases[]\`, \`defaultNumber\`, \`complexStructure\`, \`locationType\` (\`'rua' | 'beco' | 'travessa' | 'avenida' | 'praca' | 'comunidade' | 'conjunto' | 'empresa' | 'outro'\`), \`classification\`, \`subClassification\`, \`subSectors[]\`, \`serviceMode\`, \`courierGuidance\`, \`usesZoneDefaultFee\`, \`individualFee\`, \`effectiveFee\`, \`active\`, \`reviewPending\`, \`reviewNote\`.
  - \`delivery_fee_logs\` — histórico imutável de auditoria (\`DeliveryFeeAuditLog\`: quem alterou, taxa anterior, nova taxa, regra anterior/nova, quantidade afetada, data/hora).
  - \`delivery_fee_overrides\` — benefícios personalizados por telefone do cliente (\`isento\`, \`taxa_fixa\`, \`desconto_taxa\`, \`desconto_pedido\`).

---

## 4. MECANISMOS & ALGORITMOS DO MOTOR DE ENDEREÇOS E TAXAS

### 4.1 Normalização Fonética PT-BR & Busca Inteligente (\`src/data/deliveryCatalog.ts\`)
1. **\`normalizeTextKey(raw)\`:** remove acentos via NFD, converte para minúsculas, substitui pontuação (\`.,;:'"()-_/\\\`) por espaço e normaliza espaços.
2. **\`normalizeSmartSearchKey(raw)\`:** aplica busca fonética brasileira sobre \`normalizeTextKey\`: \`ç → s\`, \`ss|sc|xc → s\`, \`z → s\`, \`y → i\`, \`w → v\`, \`ph → f\`, \`ch → x\`, e colapsa letras duplicadas (\`([a-z])\\1+ → $1\`).
3. **Stopwords de Endereço:** ignora conectivos e palavras de intenção (\`a, o, de, do, da, em, no, na, para, com, taxa, entrega, frete, valor, preco, endereco, bairro, local\`) para extrair tokens úteis.
4. **Ranqueamento Multicritério (\`matchDeliveryZones\` & \`matchDeliveryLocations\`):**
   - Score \`0\`: Match exato por CEP (8 dígitos), nome oficial, nome sem prefixo (\`Rua/Av/Trav/Beco/Praça\`) ou alias invisível.
   - Score \`0.5\`: Prefixo de CEP (4–7 dígitos).
   - Score \`1\`: Prefixo de nome ou alias.
   - Score \`2\`: Substring em nome, referência, bairro, tipo, classificação, subsetores, aliases ou CEPs.
   - Score \`2.1+\`: Convergência multi-palavras (ex.: \`"cohab 1495 dilermando"\`, \`"beco anjos azul"\`, \`"rua barcelona cachambi"\`) exigindo ≥60% dos tokens.
   - Score \`3+\`: Tolerância a erro de digitação via **Distância de Levenshtein** (distância ≤1 para palavras 5–7 letras; ≤2 para ≥8 letras).
   - **Bônus de Zona (\`-0.25\`):** prioriza logradouros pertencentes ao bairro já selecionado pelo usuário.
5. **Deduplicação Canônica Sem Colapsar Tipos (\`canonicalLocationKey\`):**
   - Expande abreviações seguras (\`eng → engenheiro\`, \`dr → doutor\`, \`sgt → sargento\`, \`av → avenida\`, \`trav → travessa\`, \`pca → praca\`, \`n sra → nossa senhora\`).
   - Gera chave \`\${locationType}::\${nomeNormalizado}\`, impedindo duplicidade de \`"R. Bahia"\` vs \`"Rua Bahia"\` **sem nunca colapsar** \`Rua\` com \`Beco\` ou \`Travessa\` de mesmo nome.
6. **Sub-setores Recolhidos (\`isCollapsedSubSectorLocation\`):**
   - Departamentos internos de campi/comunidades grandes (ex.: unidades da **Fiocruz** e ruas/quadras do **Mandela**) ficam recolhidos na visão global "Todos" e expandem automaticamente quando o usuário filtra aquele bairro ou digita na busca.
7. **Reconciliação de IDs Legados:** mantém mapas \`LEGACY_RENAMED_LOCATION_ID_MAP\` e \`LEGACY_OBSOLETE_LOCATION_IDS\` para migrar taxas personalizadas antigas e limpar duplicatas obsoletas automaticamente na sincronização.

### 4.2 Consulta Automática de CEP (\`src/utils/cepLookup.ts\`)
- Ao detectar 8 dígitos puros (\`isExactCepQuery\`), consulta \`https://viacep.com.br/ws/{cep}/json/\` com cache em memória (\`Map\`) e timeout defensivo de **4,5s** (nunca trava o checkout nem gera custo de leitura no banco).
- Ao receber logradouro e bairro do ViaCEP, cruza automaticamente contra \`matchDeliveryLocations\` e \`matchDeliveryZones\` para vincular à entidade oficial cadastrada e calcular a taxa oficial.

### 4.3 Estruturas Internas de Conjuntos (\`ComplexUnitSelector.tsx\`)
Quando o local selecionado possui \`complexStructure\`, exibe seletor visual guiado que preenche automaticamente o **Número de acesso** e o **Complemento formatado** (\`Quadra · Bloco · Escada · Apto\`):
- **COHAB (\`COHAB_COMPLEX_STRUCTURE\`):**
  - Números oficiais: \`1475\` (São Pedro), \`1495\` (Dilermando), \`1501\` (Final)
  - Seções/Quadras: \`Quadra A\` (Blocos 1–8), \`Quadra B\` (Blocos 1–2), \`Quadra C\` (Blocos 1–4), \`Entrada A\` (Blocos 15–24), \`Entrada B\` (Blocos 15–24), \`Bloco direto\` (1–18)
  - Escadas: \`Escada 1 (101–504)\` (5 andares, finais 1–4) e \`Escada 2 (105–508)\` (5 andares, finais 5–8)
- **Rua Dilermando Reis (\`DILERMANDO_REIS_STRUCTURE\`):** mesma estrutura da COHAB com números oficiais \`S/N\` e \`1495\` (CEP \`20973-050\`).
- **PAC Manguinhos (\`PAC_COMPLEX_STRUCTURE\`):** Blocos 1 a 6.
- **Conjunto CCPL (\`CCPL_COMPLEX_STRUCTURE\`):** Blocos 1 a 24, 4 andares.
- **Mandela:** sub-áreas \`Mandela 1\`, \`Mandela 2\`, \`Embratel (Rua da Embratel)\` (nunca usar nomenclatura "Mandela 3") + Ruas e Quadras numeradas de 1 a 20 (exceto número 3).

### 4.4 Motor Hierárquico de Cálculo de Taxas (\`computeEffectiveFee\` & \`resolveDeliveryFeeInfo\`)
Prioridade exata de resolução:
1. **Retirada na loja (\`retirar\`):** taxa \`R$ 0,00\` (\`rule: 'retirada'\`).
2. **Bloqueio por Modo de Atendimento (\`resolveEffectiveServiceMode\`):** se local ou bairro estiver como \`nao_atendida\`, bloqueia entrega e orienta retirada/outro endereço; se \`ponto_encontro\`, exibe aviso de entrega em via principal/ponto de encontro + \`courierGuidance\`.
3. **Taxa do Local / Bairro:**
   - Se \`!usesZoneDefaultFee && individualFee !== null\`: aplica taxa individual do local (se explicitamente \`0\`, marca como \`Entrega local R$ 0,00\`).
   - Caso contrário, herda \`zone.fee\` (taxa padrão do bairro).
   - Se taxa efetiva = \`0\` sem gratuidade explícita: status \`initial_zero\` (\`cadastro_inicial\` — informa claramente que a taxa aguarda definição pela equipe, sem prometer frete grátis).
   - Se bairro possuir \`freeDeliveryMinSubtotal > 0\` e subtotal dos itens atingir o mínimo: aplica **Frete Grátis Promocional** (\`R$ 0,00\`); se faltar valor, retorna \`remainingForFreeDelivery\` para barra de incentivo.
   - Se endereço não estiver cadastrado: status \`unregistered\` (\`taxa a combinar pela equipe\`).
4. **Benefício Individual do Cliente (\`DeliveryBenefitToken\`):** sobrescreve conforme modo \`isento\` (R$ 0,00), \`taxa_fixa\`, \`desconto_taxa\` ou \`desconto_pedido\`.

### 4.5 Recursos Administrativos & do Cliente
- **Painel ADM de Bairros, Ruas e Taxas (\`AdminDeliveryZonesTab\`):** edição inline de taxa por bairro ou local, aplicação em lote (redefinir locais para taxa padrão do bairro), criação/edição sem duplicidade, modos de atendimento (\`normal\` / \`ponto_encontro\` / \`nao_atendida\`), orientações ao entregador, relatório de conferência (\`buildDeliveryConferenceReport\`), log completo de auditoria (\`DeliveryFeeAuditLog\`) e importação/exportação Excel/CSV (\`xlsx\`).
- **Endereços Favoritos do Cliente (\`favoriteAddresses.ts\`):** salva apelidos (\`Casa\`, \`Trabalho\`, personalizado) no dispositivo (\`localStorage\`) para preenchimento em 1 toque no próximo pedido.
- **Sinônimos Oficiais de Bairro (\`ZONE_SYNONYM_MAP\`):** \`ape → ape cohab\`; \`barreira do vasco → vasco da gama, barreira, sao januario\`; \`cohab conjunto habitacional → cohab, conjunto habitacional, conjunto cohab, cohab benfica\`; \`conjunto ccpl → ccpl, ccpl manguinhos, ccpl benfica\`; \`ex combatentes → conjunto ex combatentes, ex combatente\`; \`maria da graca → maria graca\`; \`pac → pac manguinhos, conjunto pac\`; \`sao cristovao → sao cristovao imperial\`.

---

## 5. BANCO DE DADOS COMPLETO PARA SEMEAR AUTOMATICAMENTE NO NOVO APP

${fullDb}

---

## 6. REGRAS DE IMPLEMENTAÇÃO OBRIGATÓRIAS
1. Crie os arquivos modulares: \`src/types/order.ts\` (tipos de zonas, locais, estruturas complexas, auditoria e benefícios), \`src/data/deliveryCatalog.ts\` (toda a base oficial acima + funções de busca/normalização/taxa/conferência), \`src/utils/cepLookup.ts\`, \`src/data/favoriteAddresses.ts\`, \`src/components/ComplexUnitSelector.tsx\` e \`src/components/management/AdminDeliveryZonesTab.tsx\`.
2. Sincronize o catálogo inicial automaticamente no Firestore na primeira carga sem sobrescrever taxas já personalizadas pelo administrador.
3. Proíba \`window.alert\`, \`window.open\` bloqueado, \`any\` em TypeScript e listas presas em caixas roláveis travadas.
4. Entregue pronto para produção, compilado sem erros (\`tsc --noEmit\` e \`npm run build\`).`;
}

export function buildCheckoutFlowMasterPrompt(): string {
  return `# PROMPT MESTRE REPLICÁVEL — ARQUITETURA & ENGENHARIA COMPLETA DO FLUXO DE FINALIZAR PEDIDO (TALHER → DADOS → ATENDIMENTO → PAGAMENTO → RESUMO → ENVIO AO APP / WHATSAPP COM SÍMBOLOS)

Atue como **Staff Full-Stack Software Engineer e Principal UX Engineer**.
Implemente neste aplicativo o fluxo completo de **Finalização de Pedido** com arquitetura resiliente, validação defensiva passo a passo (1 tela por vez, zero sobrecarga cognitiva), motor de cálculo em tempo real, persistência no banco e disparo estruturado da mensagem — exatamente conforme a especificação de engenharia abaixo.

---

## 1. VISÃO GERAL DA MÁQUINA DE ESTADOS DO CHECKOUT

O fluxo de finalizar pedido possui **4 etapas guiadas (1 tela por vez)** + **Tela de Resumo Final** + **Tela de Pedido Confirmado / Acompanhamento**:

1. **Etapa 1 — \`talheres\` (Talher):** Escolha obrigatória (\`sim\` / \`nao\`).
2. **Etapa 2 — \`dados\` (Seus Dados):** Nome obrigatório + Telefone formatado + Campos personalizados ADM + Reutilizar último pedido.
3. **Etapa 3 — \`atendimento\` (Entrega ou Retirada):** Escolha \`Entregar\` ou \`Retirar na loja\`, busca inteligente de endereço/CEP/bairro, seletor de conjunto/bloco/apto, bloqueio de área não atendida e cálculo ao vivo da taxa.
4. **Etapa 4 — \`pagamento\` (Pagamento & Cupom):** Cupom promocional + Escolha \`PIX\`, \`Dinheiro\` (troco validado + cédulas sugeridas) ou \`Cartão\` (Crédito/Débito/Voucher).
5. **Tela 5 — \`ResumoPedidoScreen\` (Revisão Final):** Conferência de todos os itens, valores, entrega, pagamento e botão final com trava anti-duplo-clique.
6. **Tela 6 — \`PedidoConfirmadoScreen\` & \`MeusPedidosScreen\`:** Persistência no App em tempo real (Firestore + fila offline) + Máquina de 3 estágios + Disparo direto da mensagem configurável (**App Interno** e/ou **App do WhatsApp com todos os símbolos e formatação em 1 linha**).

---

## 2. MODELO DE ESTADO E TIPOS (\`CheckoutFormState\` & \`CompletedOrder\`)

\`\`\`ts
export type CheckoutStepId = 'talheres' | 'dados' | 'atendimento' | 'pagamento';
export type CutleryChoice = 'sim' | 'nao' | null;
export type ServiceType = 'entregar' | 'retirar' | null;
export type PaymentMethod = 'pix' | 'dinheiro' | 'cartao' | null;
export type CardSubType = 'credito' | 'debito' | 'voucher' | null;
export type OrderWorkflowStatus =
  | 'recebido'
  | 'em_preparo'
  | 'pronto'
  | 'saiu_entrega'
  | 'entregue'
  | 'cancelado';

export type PixVerificationStatus =
  | 'aguardando_confirmacao'
  | 'confirmado_gateway'
  | 'confirmado_comprovante'
  | 'confirmado_manual'
  | 'divergente';

export interface CheckoutFormState {
  cutlery: CutleryChoice;
  customerName: string;
  customerPhone: string;
  serviceType: ServiceType;
  zoneId: string;
  locationId: string;
  street: string;
  number: string;
  complement: string;
  reference: string;
  neighborhood: string;
  deliveryNotes: string;
  paymentMethod: PaymentMethod;
  pixPaid: boolean;
  pixVerificationStatus?: PixVerificationStatus;
  pixGatewayProvider?: string;
  pixGatewayPaymentId?: string;
  pixEndToEndId?: string;
  pixVerifiedAmount?: number;
  pixVerifiedAtMs?: number;
  pixVerificationMessage?: string;
  pixPayerName?: string;
  needsChange: boolean | null;
  changeFor: string;
  cardSubType: CardSubType;
  customFieldValues?: Record<string, string>;
  isScheduledForMonday?: boolean;
  sundaySlotId?: string;
  couponCode?: string;
  isTestOrder?: boolean;
}
\`\`\`

### Configuração de Barra de Progresso & Navegação
- Barra superior fixa (\`StepHeaderBar\`) com botão Voltar contextual, indicador \`Etapa X de 4\` e subtotal atualizado em tempo real (\`font-price tabular-nums\`).
- Trilho interativo de 4 abas (\`grid-cols-4\`): \`1 Talheres\`, \`2 Dados\`, \`3 Entrega\`, \`4 Pagamento\`.
- **Salto Inteligente (\`handleJumpToStep\`):** voltar para etapas anteriores é livre; avançar para etapa futura valida sequencialmente todas as etapas intermediárias e para na primeira que tiver erro, exibindo lista clara de correção.
- **Auto-avanço Suave (\`scheduleAutoAdvance\` — \`240ms\` a \`260ms\`):** ao escolher opções conclusivas (Talher Sim/Não, Retirar na loja, Dinheiro "Não preciso de troco", modalidade do Cartão), avança automaticamente para o próximo passo com \`clearTimeout\` garantido ao desmontar ou clicar em Voltar (zero corrida de estado).

---

## 3. ENGENHARIA DETALHADA DE CADA ETAPA

### ETAPA 1 — TALHERES (\`talheres\`)
- **Opções exclusivas em 2 botões grandes (alvo ≥ 48px):**
  - \`Sim, enviar talher\` (\`cutlery: 'sim'\`)
  - \`Não preciso de talher\` (\`cutlery: 'nao'\`)
- **Validação (\`getCheckoutStepValidationErrors\`):** impede avançar se \`!form.cutlery\`.
- **Comportamento:** selecionou → limpa erros → agenda auto-avanço (\`240ms\`) para \`dados\`.

### ETAPA 2 — DADOS DO CLIENTE (\`dados\`)
- **Nome Completo (\`customerName\`):** obrigatório (\`!form.customerName.trim()\` bloqueia avanço).
- **Telefone / WhatsApp (\`customerPhone\`):** máscara automática brasileira \`formatPhoneBR\`: \`(XX) XXXX-XXXX\` (10 dígitos) ou \`(XX) XXXXX-XXXX\` (11 dígitos), limite 11 dígitos.
- **Reutilizar Último Pedido:** lê o último pedido salvo em \`localStorage\` (\`LAST_ORDER_STORAGE_KEY\`) e oferece botão 1-clique para preencher nome, telefone e endereço.
- **Benefício Automático por Telefone:** ao informar telefone cadastrado em \`delivery_fee_overrides\`, ativa silenciosamente isenção, taxa fixa ou desconto (\`DeliveryBenefitToken\`).
- **Campos Personalizados Dinâmicos (\`CustomCheckoutField\`):** renderiza campos configurados no ADM para a etapa \`dados\` com suporte a obrigatoriedade.

### ETAPA 3 — ATENDIMENTO & ENDEREÇO (\`atendimento\`)
- **Escolha obrigatória (\`serviceType\`):**
  1. **\`Entregar\` (\`entregar\`):**
     - **Endereços Favoritos Salvos:** chips rápidos (\`Casa\`, \`Trabalho\`, etc.) para preenchimento em 1 toque + botão salvar novo favorito.
     - **Campo Logradouro / Rua / Local / CEP (\`street\`):**
       - Autocomplete em tempo real usando \`matchDeliveryLocations(activeLocations, query, preferredZoneId)\` (busca fonética PT-BR + aliases + Levenshtein + CEP local).
       - Se o usuário digitar **8 dígitos de CEP** (\`isExactCepQuery\`), consulta \`ViaCEP\` (\`lookupBrazilianCep\`, cache em memória, timeout 4,5s) e cruza o resultado com a base oficial para preencher rua, bairro e taxa automaticamente.
       - **Detecção de Número Oficial (\`extractMatchedOfficialNumber\`):** se o cliente digitar \`1475\`, \`1495\`, \`1501\` ou selecionar local com \`defaultNumber\`, preenche o campo \`number\` automaticamente.
     - **Seletor Estrutural de Conjuntos (\`ComplexUnitSelector\`):** se o local selecionado tiver \`complexStructure\`, exibe botões táteis de \`Número de acesso\`, \`Quadra/Entrada\`, \`Bloco\`, \`Escada\`, \`Andar\` e \`Apto\`, compondo automaticamente o \`complement\`.
     - **Campos de Endereço:** \`Número\` (obrigatório quando entrega, aceita \`S/N\`), \`Complemento\`, \`Bairro\` (autocomplete via \`matchDeliveryZones\`), \`Ponto de referência / Observações para entrega\`.
     - **Regra Opcional de Restrição Estrita por Cadastro:** caso o app da nova empresa exija aceitar **somente** bairros/locais cadastrados na configuração, ativar flag \`restrictToRegisteredZones: true\` para bloquear \`zoneId === 'outro'\` ou \`locationId === 'outro'\` na validação da etapa \`atendimento\`.
     - **Bloqueio de Área Não Atendida:** se \`resolveEffectiveServiceMode(loc, zone) === 'nao_atendida'\`, exibe bloqueio claro e impede avançar até trocar para \`Retirar na loja\` ou escolher outro endereço. Se \`ponto_encontro\`, exibe aviso de entrega em via principal.
     - **Motor de Taxa ao Vivo (\`resolveDeliveryFeeInfo\`):** calcula taxa individual, taxa padrão do bairro, frete grátis promocional (\`freeDeliveryMinSubtotal\`), cadastro inicial (\`a confirmar\`), não cadastrado (\`a combinar\`) ou benefício do cliente.
  2. **\`Retirar na loja\` (\`retirar\`):**
     - Zera taxa (\`R$ 0,00\`), exibe endereço oficial da loja (\`storeSettings.address\`) e agenda auto-avanço para \`pagamento\`.

### ETAPA 4 — PAGAMENTO & CUPOM (\`pagamento\`)
- **Cupom Promocional (\`evaluatePromoCoupon\`):** normaliza código em caixa alta, valida ativo, subtotal mínimo, restrição de entrega/retirada e horário limite; calcula desconto fixo ou percentual e abate do total:
  \`totalWithDelivery = Math.max(0, Number((itemsSubtotal - totalDiscount + deliveryFee).toFixed(2)))\`.
- **Modalidades de Pagamento (\`paymentMethod\`):**
  1. **PIX (\`pix\` — exibido somente se \`pixEnabled !== false && pixKey\`):**
     - Componente \`QrCodePix\`: gera payload EMV BR Code (QR Code + botão Copia e Cola), exibe titular e instituição discretamente.
     - **Verificação Tripla:** (a) Gateway em tempo real + polling; (b) Envio de comprovante com OCR e trava anti-replay (E2E ID + hash SHA-256); (c) Confirmação posterior pela loja.
     - Helper \`isCheckoutPixVerifiedForTotal(form, totalDue)\` garante tolerância máxima de \`R$ 0,05\` contra divergência de valor.
  2. **Dinheiro (\`dinheiro\`):**
     - Pergunta obrigatória: \`Precisa de troco?\` → \`Sim, preciso de troco\` (\`needsChange: true\`) ou \`Não preciso\` (\`needsChange: false\`, auto-avança para Resumo).
     - Se **Sim**: campo decimal \`Troco para quanto? (R$)\` + **3 botões de cédulas sugeridas acima do total** (\`getSuggestedCashBills\`: filtra notas padrão \`[20, 50, 100, 200]\` maiores que o total e completa em múltiplos de 50).
     - **Validação Matemática (\`calculateCashChange\`):** converte vírgula/ponto (\`parseCurrencyInput\`), bloqueia se \`valor <= 0\` ou \`valor < totalDue\`, e exibe em tempo real \`Troco calculado a levar: R$ X,XX\`.
  3. **Cartão (\`cartao\`):**
     - Seleção obrigatória da modalidade (\`cardSubType\`): \`Crédito\`, \`Débito\` ou \`Voucher\` (auto-avança para Resumo ao tocar).

---

## 4. RESUMO FINAL, VALIDAÇÃO UNIFICADA & PERSISTÊNCIA NO APP

1. **Validação Global (\`getOrderValidationErrors\`):** antes de gravar, revalida carrinho não vazio + todas as 4 etapas (\`talheres\`, \`dados\`, \`atendimento\`, \`pagamento\`) + bloqueio de área não atendida.
2. **Gravação Resiliente (Online + Offline):**
   - Gera número sequencial atômico (\`#0001\`, \`#0002\`...), grava na coleção Firestore \`orders\` com payload enxuto, deduz estoque (\`stockDeducted: true\`), salva cópia local em \`localStorage\` (\`LAST_ORDER_STORAGE_KEY\`) para histórico imediato e enfileira em IndexedDB (\`offlineDb.ts\`) caso a internet oscile.
   - **TTL de Pedidos Não Confirmados (\`UNCONFIRMED_ORDER_TTL_MS = 3 * 60 * 60 * 1000\`):** contagem regressiva de 3 horas caso o pedido salvo ainda não tenha sido validado pela equipe.
3. **Ciclo de Vida de 3 Estágios (\`getOrderLifecycleState\`):**
   - \`salvo\` → Registrado no App (\`1. Salvo\`)
   - \`enviado\` → Mensagem despachada (\`2. Enviado\`)
   - \`confirmado\` → Validado pela equipe/cozinha (\`3. Loja\`, workflow \`em_preparo\` → \`pronto\` → \`saiu_entrega\` → \`entregue\`).

---

## 5. CONFIGURAÇÃO DO ENVIO DA MENSAGEM (APP INTERNO E/OU APP DO WHATSAPP COM SÍMBOLOS)

Implemente a chave de configuração \`orderDispatchMode: 'app_direto' | 'whatsapp_app' | 'hibrido'\` em \`StoreSettings\`:

### 5.1 Modo Envio Direto ao App (\`'app_direto'\` — Sem depender de WhatsApp)
- Ao clicar em **Confirmar Pedido**, o pedido já entra em tempo real via \`onSnapshot\` no **Painel de Pedidos / Cozinha / Entrega** dentro do próprio App com alerta sonoro, impressão automática 80mm opcional e notificações ao vivo de volta para a tela \`Meus Pedidos\` do cliente (\`latestTeamNotice\` + status atualizado).
- Não exige abertura do WhatsApp; opcionalmente exibe botão secundário "Copiar comprovante do pedido".

### 5.2 Modo Direto ao App do WhatsApp (\`'whatsapp_app'\` ou \`'hibrido'\`) — Configuração Técnica & Todos os Símbolos

#### A) Normalização Defensiva do Número WhatsApp (\`normalizeWhatsappDigitsForWaMe\`)
- Remove tudo que não for dígito (\`replace(/\\D/g, '')\`).
- Se tiver 10 ou 11 dígitos (DDD + número brasileiro sem DDI), prefixa automaticamente \`55\`.
- Nunca gerar link com espaços, parênteses, hífens ou \`+\`.
- URL oficial para abrir diretamente o aplicativo do WhatsApp (mobile e desktop):
  \`\`\`ts
  const whatsappUrl = \`https://wa.me/\${storeWaDigits}?text=\${encodeURIComponent(whatsappText)}\`;
  \`\`\`
- Usar \`<a href={whatsappUrl} target="_blank" rel="noopener noreferrer">\` (nunca \`window.open\` bloqueado por popup blocker em mobile/iframe) + fallback de **Copiar Mensagem** via \`navigator.clipboard.writeText\` (com fallback \`textarea + execCommand('copy')\`).

#### B) Formatador Compacto de 1 Linha (\`src/utils/whatsappFormatter.ts\`)
Garante que cada item caiba em **1 única linha** na tela estreita do celular sem alterar os nomes oficiais da vitrine:
- Limite alvo do nome formatado: **20 caracteres** (\`smartTrimToMax\`, removendo palavras de enchimento como \`Natural\`, \`Mineral\`, \`Garrafa\`, \`Lata\`, \`Especial\` e convertendo \`Com → c/\`, \`Sem → s/\`).
- **Porções:** prefixo \`prç.\` (ex.: \`prç. Frango Grelhado\`, \`prç. Batata Frita\`, \`prç. Contra Filé\`).
- **Adicionais:** prefixo \`Adic.\` (ex.: \`Adic. Arroz Bróc.\`, \`Adic. Ovo Frito\`).
- **Bebidas:** volume compacto preservado (\`500ml\`, \`350ml\`, \`290ml\`, \`2L\`, ex.: \`Coca 2L\`, \`Suco Maracujá 500ml\`, \`Água c/ Gás 500ml\`).
- **Pratos principais:** caixa alta condensada (\`CONTRA FILÉ GREL.\`, \`FRANGO PARMEGIANA\`, \`PEIXE À DORÉ\`).

#### C) Mapa Oficial de Símbolos / Emojis & Template Exato (\`buildWhatsappOrderText\`)
- **Separador padrão:** \`------------------------------------------\` (42 hífens)
- **Formatação WhatsApp:** \`*negrito*\` para cabeçalhos, pratos, total e talher; \`_itálico_\` para complemento, observações, entrega, troco e rodapé.
- **Tabela completa de símbolos automáticos:**
  - Cabeçalho da loja: \`🍲 *{Nome da Loja}*\`
  - Número e hora: \`📋 *#{orderCode}*     🕒 *{createdAt}*\`
  - Cliente e telefone: \`👤 *{customerName}*  •  📞 {customerPhone}\`
  - Agendamento (se houver): \`📅 {whatsappLine}\`
  - Entrega: \`📍 {rua}, {numero} - {BAIRRO} 📌\`, complemento \`_{complement}_\`, obs \`📝 {deliveryNotes}\`
  - Retirada: \`🏪 *Retirar no Local*\` + \`📍 _{storeSettings.address}_\`
  - Prato montado: \`🍲 *PRATO #1: {NOME}* | {preço}\`
    - Arroz: \`🥦\` (brócolis) · \`🚫\` (sem/não) · \`🍚\` (demais)
    - Guarnição: \`🍟\` (batata/frita) · \`🥕\` (legumes) · \`🥗\` (salada) · \`🚫\` (sem) · \`🍽️\` (demais)
    - Acompanhamentos (na mesma linha separados por vírgula): \`🍝\` (macarrão) · \`🥢\` (farofa) · \`🥄\` (demais)
    - Observação do prato: \`📝 _Obs: {notes}_\`
  - Porções / Bebidas (\`{emoji} *{nome}*(x{qty}) | {subtotal}\`):
    - Bebidas: \`🧃\` (suco) · \`💧\` (água) · \`🥤\` (refri/demais)
    - Porções: \`🥩\` (carne/bife) · \`🍗\` (frango) · \`🐟\` (peixe) · \`🍟\` (batata) · \`🥕\` (legumes) · \`🥗\` (salada) · \`🫘\` (feijão) · \`🥦\` (brócolis) · \`🍚\` (arroz) · \`🍝\` (macarrão) · \`🥢\` (farofa) · \`🍳\` (ovo) · \`🍽️\` (padrão)
  - Brinde aniversariante (se aplicado): \`🎂 *BRINDE ANIVERSARIANTE (R$ 0,00)*\` + \`🎁 {item} _(Grátis)_\`
  - Restrições/preferências do cliente: \`🌸 *Restrições / Preferências:* _{nota}_\`
  - Talher: \`🍴 *Sim, enviar talher*\` ou \`🌱 *Não preciso de talher*\`
  - Pagamento:
    - PIX pago: \`💠 *PIX — PAGO E CONFIRMADO* (ID: {refId})\`
    - PIX pendente: \`💠 *PIX* (Chave: {pixKey} • Aguardando confirmação)\`
    - Dinheiro: \`💵 *Dinheiro*\` + \`💵 _Troco para R$ {changeFor} (Troco: {formatBRL(changeAmount)})_\` ou \`💵 _Não precisa de troco_\`
    - Cartão: \`💳 *Cartão — Crédito|Débito|Voucher*\`
  - Cupom (se houver): \`🎟️ _Cupom {CODE}: -{formatBRL(discountAmount)}_\`
  - Entrega / Retirada no fechamento: \`🏪 _Retirada na loja_\` | \`🛵 _Entrega: Isenta (R$ 0,00)_\` | \`🛵 _Entrega: {formatBRL(fee)}_\` | \`🛵 _A combinar_\`
  - Total: \`💰 *TOTAL: {formatBRL(order.total)}*\` (acrescenta \` _(+ taxa a combinar)_\` se entrega sem taxa definida)
  - Rodapé acolhedor:
    \`_Preparamos tudo com muito carinho._\`
    \`_Aproveite a sua refeição. Agradecemos pela preferência!_\`

#### D) Exemplo Visual Renderizado da Mensagem Final
\`\`\`text
🍲 *NOME DA EMPRESA*
📋 *#0042*     🕒 *12:18*
------------------------------------------
👤 *Maria Silva*  •  📞 (21) 99999-9999
📍 Conjunto Habitacional COHAB, 1501 - JACARÉ 📌
_Quadra A · Bloco 3 · Escada 1 · Apto 204_
📝 Tocar interfone 204
------------------------------------------

🍲 *PRATO #1: CONTRA FILÉ GREL.* | 26,99
🍚 Arroz Branco
🍟 Batata Frita
🍝 Macarrão, 🥢 Farofa
📝 _Obs: Carne ao ponto_

🥤 *Coca Lata 350ml*(x1) | 6,00

🍴 *Sim, enviar talher*
------------------------------------------
💵 *Dinheiro*
💵 _Troco para R$ 50,00 (Troco: R$ 17,01)_
🛵 _Entrega: R$ 0,00_
💰 *TOTAL: R$ 32,99*
------------------------------------------
_Preparamos tudo com muito carinho._
_Aproveite a sua refeição. Agradecemos pela preferência!_
\`\`\`

---

## 6. CHECKLIST DE ENTREGA TÉCNICA
1. Implementar todos os passos com validação em tempo real, foco automático em erro e zero perda de preenchimento ao navegar entre etapas.
2. Garantir 100% de responsividade mobile (alvos ≥ 44px, \`inputMode="decimal"\` no troco, \`inputMode="tel"\` no telefone) e zero \`window.alert\`.
3. Garantir que **tanto o disparo no App** quanto **o formato de mensagem com símbolos** respeitem a configuração ativa (\`orderDispatchMode\`), com cópia em 1 clique como fallback garantido.
4. Validar build limpo com \`tsc --noEmit\` e \`npm run build\`.`;
}
