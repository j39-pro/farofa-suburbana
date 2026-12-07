/**
 * SERVER-ONLY PROPRIETARY DOSSIER & SAAS HANDOVER CONTRACT
 * Exclusive Intellectual Property of J9 Soluções (Julio Miceli).
 *
 * IMPORTANT: Never import this file inside `src/` (client bundle).
 * It is served exclusively via `GET /api/developer/ip-blueprint` after
 * verified J9 Soluções authentication.
 *
 * Editorial Standard: Calm Scandinavian Minimalism — short sentences, clear
 * visual pauses, plain Portuguese first, and ultra-legible hierarchy.
 */

export const DEVELOPER_COMPLETE_DOSSIER_MD = `# Dossiê Técnico — Farofa Suburbana

**Autor e Propriedade Intelectual:** J9 tek — Design & Soluções · Julio Miceli
**Versão da Plataforma:** 8.2.0-j9 (Preparada para 270+ refeições/dia · 25 coleções Firestore)
**Contas de Desenvolvedor:** \`jc18.pro@gmail.com\`, \`j39.pro@gmail.com\`, \`j9.pro@yahoo.com\`

> **Resumo em uma frase:**
> Este guia explica, sem rodeios e em linguagem simples, como o aplicativo funciona por dentro, como ele economiza banco de dados, onde ficam as chaves de segurança e como replicá-lo para novos clientes.

---

## 01. O que o aplicativo faz na prática

O **Farofa Suburbana** é uma plataforma própria de pedidos e gestão de cozinha, construída sob medida para operar com leveza em celulares simples e suportar horários de pico com até 270+ refeições por dia.

- **Vitrine do Cliente:** cardápio com busca rápida, fotos leves em WebP em cards ampliados com composição integral (sem cortes \`...\`), selo curto opcional de destaque sem sujar a foto, montagem guiada de marmita em 4 passos, voz nativa gratuita para idosos e fechamento direto no WhatsApp da loja.
- **Painel de Gestão (Dono e Equipe):** controle de pedidos, tela da cozinha (KDS), entregas com motoboys, financeiro protegido por senha, estoque/insumos (57 itens), cardápio com **Pausa Rápida por Grupo**, **Edição Rápida na própria Vitrine**, **Prato do Dia com Biblioteca Anual + Histórico + Câmera Guiada (~40°) + Feijoada pré-agendada toda sexta-feira**, taxas por bairro/rua (28 bairros e 225 locais), personalização visual (5 capas oficiais), cadastro de equipe/funções e Kit de Divulgação (15 artes).
- **Console J9 tek (Desenvolvedor):** diagnóstico ao vivo em 8 pontos, monitor de velocidade da vitrine, **Seção 14 (Cards, Fotos & Bebidas)** com todas as 16 bebidas, pratos, Feijoada das Sextas e porções (fotos, nomes, valores e download), chaves de manutenção/licença SaaS, cofre técnico, Prompt Mestre e este dossiê protegido no servidor.

---

## 02. Tecnologia usada (resumo limpo)

| Área | Ferramenta | Papel no dia a dia |
| :--- | :--- | :--- |
| **Telas do App** | React 19 + TypeScript 5.8 | Garante telas rápidas e evita erros de digitação no código. |
| **Estilo Visual** | Tailwind CSS v4 | Mantém cores, fontes, cards e botões padronizados no celular e no computador. |
| **Servidor Seguro** | Node.js 22 + Express 4 (\`server.ts\`) | Guarda senhas, lê comprovante PIX, WebAuthn e protege o Prompt Mestre e Dossiê fora do navegador. |
| **Banco e Login** | Firebase Firestore (25 coleções) + Google Auth | Salva pedidos, cardápio, Biblioteca Anual, equipe e financeiro em tempo real na nuvem com regras auditadas. |
| **Câmera & Autoajuste** | \`getUserMedia\` + \`DeviceOrientation\` + Canvas 2D WebP | Guia o ângulo ideal (~40°) e trata a foto no padrão da vitrine (800×800 WebP ~70–100 KB) direto no celular com custo R$ 0,00. |
| **Biblioteca & Selo** | \`prato_dia_library\` + \`promoBadge\` | Guarda 1 foto única por prato o ano inteiro com histórico de datas/dias da semana e selo de destaque removível em 1 toque. |
| **Modo Offline** | IndexedDB + PWA Workbox | Guarda a fila no aparelho se a internet cair e tenta reenviar com segurança. |
| **Voz Acessível** | Voz Nativa do Aparelho (Plano B) | Orienta clientes idosos passo a passo com custo R$ 0,00 e funcionamento offline. |
| **Pagamentos PIX** | Mercado Pago + Padrão Banco Central + Gemini OCR | Gera QR Code / Copia e Cola e valida comprovantes contra fraude de reuso (E2E ID + SHA-256). |

---

## 03. Identidade visual e leitura confortável

A interface segue o padrão **Quiet Luxury** na vitrine e **Minimalismo Escandinavo Calmo** nos documentos internos.

| Uso | Cor | Código |
| :--- | :--- | :--- |
| **Fundo editorial claro** | Linho e Papel Quente | \`#FAF6EA\` / \`#FCFBF8\` |
| **Texto principal** | Café Escuro / Carvão | \`#2D1C15\` / \`#1C1917\` |
| **Botão principal (CTA)** | Verde-Oliva | \`#3E482A\` |
| **Destaque de marca e alertas** | Mostarda Dourado | \`#F0B41E\` |
| **WhatsApp oficial** | Verde WhatsApp | \`#25D366\` |

### Recursos de acessibilidade ativos
- **Alvos de toque grandes:** mínimo de \`44px × 44px\` em todos os botões importantes.
- **Texto ampliado:** opção de fonte maior na vitrine e 3 tamanhos de leitura nos documentos (**Padrão**, **Grande A+** e **Extra Grande A++**).
- **Busca rápida no cardápio:** encontra pratos e bebidas na hora, evitando rolagem longa para clientes idosos.
- **Voz Nativa (Plano B):** desligada por padrão; quando ativada pelo cliente, fala de forma breve o item tocado e qual é o próximo passo da tela.

---

## 04. Onde fica cada parte do projeto

Em vez de listas gigantes de arquivos, o projeto é dividido em apenas **6 blocos fáceis de localizar**:

| Pasta ou Arquivo | O que guarda |
| :--- | :--- |
| \`server.ts\` | Servidor principal: senhas, PIX, WhatsApp, saúde do sistema e rota do dossiê. |
| \`server/\` | Documentos privados da J9 Soluções (nunca enviados ao navegador do cliente). |
| \`src/App.tsx\` | Controla as telas principais, carrinho, avisos e proteção contra tela branca. |
| \`src/components/\` | Telas da vitrine (cardápio, montagem, carrinho, checkout) e modais. |
| \`src/components/management/\` | Painel do Dono/Equipe, Kit de Divulgação, Check-up e Console J9. |
| \`src/services/\` | Comunicação com Firestore, cache inteligente, fila offline e compressão WebP. |

---

## 05. Economia do banco de dados e escala (270+ pedidos/dia)

O sistema foi ajustado para crescer de 80 para 270+ refeições por dia sem travar e sem explodir o custo do Firebase.

1. **Cache em memória e no aparelho:** o cardápio fica salvo por 5 minutos; horários e textos por 30 minutos; bairros e ruas por 60 minutos.
2. **Ruas sob demanda:** os 28 bairros e 225 locais de entrega só são carregados quando o cliente abre *Locais* ou escolhe *Entrega*. Quem só olha o cardápio ou pede *Retirada* gera zero leitura de ruas.
3. **Biblioteca Anual zero-peso para clientes:** a coleção \`prato_dia_library\` (com 1 foto única por prato e até 60 datas de histórico) é restrita à equipe/ADM; clientes nunca consomem leituras dela.
4. **Janela de histórico ajustável:** no Painel de Gestão, o padrão carrega os últimos 250 pedidos (*Dia a dia*), com troca em 1 toque para *Semana (750)* ou *Mês (2000)*.
5. **Estoque atômico:** usa transação segura (\`runTransaction\`) para impedir erro de contagem quando dois pedidos entram no mesmo segundo.
6. **Monitor de velocidade (Performance Guardian):** mede o tempo real de carregamento da vitrine e avisa no Check-up se passar de 1,5 segundo.

---

## 06. Segurança, senhas e acessos secretos

Nenhuma senha em texto puro fica salva no código do aplicativo. O servidor compara apenas códigos criptografados (SHA-256) com limite de tentativas.

### Portas de entrada escondidas na vitrine
- **Painel de Gestão (Dono e Equipe):** tocar em \`FAROFA\` → \`SUBURBANA\` → \`LOGO\`.
- **Console do Desenvolvedor (J9 Soluções):** tocar em \`FAROFA\` → \`SUBURBANA\` → \`J9 SOLUÇÕES\`.

### Perfis e permissões
| Perfil | Como entra | O que pode fazer |
| :--- | :--- | :--- |
| **Desenvolvedor (Julio Miceli)** | Google (\`j39.pro@gmail.com\`, \`jc18.pro@gmail.com\`, \`j9.pro@yahoo.com\`) ou senha do servidor | Acesso total, diagnóstico, manutenção, licença SaaS, dossiê e limpeza pré-estreia. |
| **Administrador (Dono)** | Google (\`walterjr.viana10@gmail.com\`) ou senha do dono | Gestão completa, financeiro, equipe, funções, taxas e Kit de Divulgação. |
| **Funcionário (Ex.: Almeirinda, Fabio)** | Google cadastrado na aba Equipe | Acesso controlado às telas liberadas pelo administrador (sem Financeiro ou Kit Admin). |

> **Atenção sobre senhas no servidor:**
> Para definir ou trocar a senha exata do Desenvolvedor ou do Administrador a qualquer momento, basta salvar \`DEVELOPER_PASSCODE\` e \`ADMIN_OWNER_PASSCODE\` nos **Secrets** do ambiente. O login com a conta Google autorizada funciona sempre direto, sem precisar digitar senha.

---

## 07. Check-up de saúde e limpezas seguras

Dentro do Painel de Gestão (botão **Check-up**) e no Console J9 existem **8 verificações reais ao vivo**:

1. Memória e estabilidade do servidor.
2. Conexão com o banco Firebase.
3. Fila offline do aparelho.
4. Validação de comprovante PIX.
5. WhatsApp Cloud API (incluindo alerta caso um telefone seja colado no lugar do token).
6. Modo de voz acessível (Plano B nativo).
7. Velocidade real da vitrine (Performance Guardian).
8. Projeção de capacidade diária (80 → 270 pedidos/dia).

### Limpezas sem risco de apagar vendas reais
- **Destravar Fila Offline:** limpa apenas travamentos locais do navegador.
- **Zerar Pedidos de Teste:** apaga somente pedidos marcados com \`[TESTE]\`.
- **Limpar Cancelados:** remove apenas pedidos com status *Cancelado*.
- **Preparar para Estreia (exclusivo J9):** limpeza geral de testes antes da inauguração, mantendo cardápio, ruas, equipe e insumos intactos.

---

## 08. Como replicar para um novo restaurante (SaaS)

Para lançar uma nova loja usando esta mesma base da **J9 tek — Design & Soluções**:

1. Criar um novo projeto Firebase e atualizar \`firebase-applet-config.json\`.
2. Configurar nos Secrets: \`DEVELOPER_PASSCODE\`, \`ADMIN_OWNER_PASSCODE\` e \`GEMINI_API_KEY\` (opcional para OCR de PIX).
3. Trocar nome da loja, WhatsApp, chave Pix, endereço, capa oficial e fotos na aba **Site & Loja** e **Cardápio** (ou direto pela **Edição Rápida na Vitrine**).
4. Importar a planilha de bairros e ruas do novo cliente na aba **Ruas & Taxas**.
5. Cadastrar o e-mail do novo dono e da equipe na aba **Equipe**.
6. Se conectar domínio próprio (\`.com.br\`), incluir o domínio em **Authentication → Domínios autorizados** no Firebase e salvar o link oficial em **Configurações**.
7. Conferir os 8 itens do **Check-up** e usar o **Checklist de Repasse** abaixo.
`;

export const SAAS_HANDOVER_CONTRACT_MD = `# Checklist de Repasse & Contrato SaaS — J9 tek — Design & Soluções

**Fornecedor (Licenciante):** J9 tek — Design & Soluções · Julio Miceli
**Versão:** 8.2.0-j9
**Uso:** Entrega oficial do aplicativo ao cliente (restaurante) com segurança jurídica e técnica.

> **Como usar este documento:**
> Marque cada caixa conforme concluir a conferência antes da inauguração. Depois, preencha os dados da Parte 2 para formalizar a licença mensal ou anual de uso.

---

## PARTE 1 — Checklist de Repasse ao Cliente

### Bloco 1 · Dados da loja e identidade
- [ ] Nome da loja, endereço e telefone WhatsApp conferidos em **Personalizar**.
- [ ] Chave Pix, banco e nome do titular conferidos e testados com R$ 1,00.
- [ ] Horário de funcionamento (Segunda a Sábado, 10h às 15h) e aviso de folga aos domingos verificados.
- [ ] Cardápio revisado com preços atuais, fotos nítidas e bebidas conferidas.
- [ ] Bairros, ruas e taxas de entrega conferidos na aba **Taxas**.

### Bloco 2 · Acessos, senhas e equipe
- [ ] E-mail Google do proprietário testado na entrada do **Painel de Gestão**.
- [ ] Senha do proprietário (\`ADMIN_OWNER_PASSCODE\`) definida e entregue ao dono.
- [ ] Funcionários cadastrados com seus cargos na aba **Equipe** (ex.: Almeirinda — Cozinheira, Fabio — Ajudante).
- [ ] Credenciais da J9 Soluções mantidas sob controle exclusivo de **Julio Miceli**.
- [ ] Chave \`WHATSAPP_CLOUD_API_TOKEN\` deixada em branco (modo \`wa.me\` gratuito) ou configurada com token oficial da Meta.

### Bloco 3 · Teste prático antes de abrir
- [ ] Fazer 1 pedido em **Modo Teste (\`[TESTE]\`)** do início ao fim pelo celular.
- [ ] Testar a **Busca Rápida** no cardápio e a **Voz de Acessibilidade (Plano B)**.
- [ ] Confirmar a impressão térmica 80mm da comanda na cozinha.
- [ ] Conferir os **8 itens do Check-up** (todos verdes, velocidade abaixo de 1,5s).
- [ ] Rodar **Zerar Pedidos de Teste** para iniciar o dia com o caixa limpo.

### Bloco 4 · Divulgação e treinamento
- [ ] Baixar os materiais oficiais na aba **Divulgação** (panfleto, cartão fidelidade, faixa e artes para WhatsApp/Instagram).
- [ ] Orientar o dono sobre o botão **Fechar Caixa do Dia** no Financeiro.
- [ ] Mostrar onde ficam os **Manuais** (Guia do Cliente, da Equipe e do Dono) no topo do Painel.

---

## PARTE 2 — Contrato Simplificado de Licença SaaS

### 1. Partes
- **LICENCIANTE:** J9 Soluções — Responsável técnico: **Julio Miceli**.
- **LICENCIADA:** Estabelecimento contratante (Farofa Suburbana ou restaurante indicado na assinatura).

### 2. Objeto da licença
A LICENCIANTE concede à LICENCIADA o direito de uso **não exclusivo e intransferível** do aplicativo de pedidos, gestão de cozinha, entregas e financeiro, na modalidade SaaS (software como serviço).

### 3. Propriedade intelectual
1. Todo o código-fonte, estrutura de banco, design, automações e documentação pertencem exclusivamente à **J9 Soluções · Julio Miceli**.
2. A LICENCIADA é dona exclusiva de seus dados comerciais: cardápio, fotos próprias, histórico de pedidos, financeiro e cadastro de clientes.
3. É proibida a cópia, venda, engenharia reversa ou cessão do aplicativo a terceiros.

### 4. Mensalidade, suporte e suspensão
- **Plano contratado:** \`[ ] Mensal   [ ] Trimestral   [ ] Anual\`
- **Valor acordado:** R$ \`____________________\` · **Vencimento:** todo dia \`_____\`
- Em caso de inadimplência superior a 10 dias após aviso, a LICENCIANTE poderá pausar o acesso ao Painel de Gestão pela chave remota de licença, mantendo os dados preservados com segurança até a regularização.

### 5. Privacidade e encerramento
- Ambas as partes comprometem-se a proteger os dados de clientes conforme a **LGPD (Lei 13.709/2018)**.
- Em caso de cancelamento, a LICENCIADA terá 15 dias para exportar seus relatórios financeiros e listas em planilha.

### 6. Assinaturas

| Campo | LICENCIANTE (J9 Soluções) | LICENCIADA (Restaurante) |
| :--- | :--- | :--- |
| **Nome completo** | Julio Miceli | ________________________________ |
| **CPF / CNPJ** | ________________________________ | ________________________________ |
| **Data e local** | ____ / ____ / 20____ · Rio de Janeiro | ____ / ____ / 20____ · Rio de Janeiro |
| **Assinatura** | ________________________________ | ________________________________ |
`;
