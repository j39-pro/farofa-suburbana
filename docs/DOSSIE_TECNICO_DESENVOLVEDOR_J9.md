# Dossiê Técnico, Arquitetural e de Engenharia Reversa — Farofa Suburbana

**Propriedade Intelectual Exclusiva:** J9 Soluções (Julio Miceli)
**Contas Autorizadas (Desenvolvedor):** `jc18.pro@gmail.com`, `j39.pro@gmail.com`, `j9.pro@yahoo.com`
**Versão da Plataforma:** `6.4.0-j9` (Pronta para 270+ refeições/dia)

> **Como ler este dossiê:**
> Cada capítulo explica em português direto **o que cada peça faz na prática** e traz os nomes técnicos, cores exatas, caminhos de arquivos e regras para manutenção, evolução ou replicação SaaS para novos restaurantes.

## 1. Visão Geral e Tecnologias Usadas

| Camada | Tecnologia | Para que serve na prática |
| :--- | :--- | :--- |
| **Interface do App** | **React 19 + TypeScript 5.8** | Constrói todas as telas da vitrine e do painel de gestão com revisão automática de tipos. |
| **Empacotador** | **Vite 6** | Empacota tudo de forma rápida para celular com `sourcemap: false` para proteger o código. |
| **Visual e Estilos** | **Tailwind CSS v4** | Define cores, tipografia, espaçamentos e responsividade. |
| **Ícones** | **Lucide React + SVG Próprio** | Ícones limpos, moto exclusiva `MotorcycleIcon.tsx` e selo de oliveira. |
| **Servidor (Backend)** | **Node.js + Express 4 (`server.ts`)** | Protege senhas e chaves, roda IA de PIX e voz, entrega `/api/system/health-check` e serve este dossiê apenas para a J9 Soluções. |
| **Banco e Login** | **Firebase Firestore + Auth** | Banco em tempo real com 17 coleções protegidas por `firestore.rules` e login Google. |
| **Modo Offline** | **IndexedDB (`offlineDb.ts`) + PWA** | Salva fila de pedidos no aparelho se a internet cair e aplica quarentena automática em erros permanentes. |
| **Inteligência Artificial** | **Google GenAI SDK (`@google/genai`)** | Leitura automática (OCR) de comprovantes PIX e voz da Assistente Mineira com cache em disco. |
| **Pagamentos PIX** | **Mercado Pago + EMV BR Code** | QR Code e Copia e Cola padrão Banco Central com conferência automática e bloqueio anti-replay. |
| **Planilhas** | **SheetJS (`xlsx`)** | Importação e exportação em massa de bairros, ruas e taxas de entrega. |

## 2. Arquitetura para 270+ Refeições por Dia e Diagnóstico

1. **Janela Rápida de Histórico (250 / 750 / 2000):** reduz ~95% das leituras diárias no Firestore mantendo o painel ágil no horário de pico.
2. **Baixa de Estoque Atômica (`runTransaction`):** evita erro de contagem quando dois pedidos são confirmados ao mesmo tempo.
3. **Regras Firestore Otimizadas:** payload enxuto (`buildOrderFirestorePayload`) e regras abaixo do limite de 1.000 expressões CEL do Firebase.
4. **Fila Offline Autocurável:** máximo de 5 tentativas, expiração de 24h e quarentena automática com diagnóstico em português.
5. **Check-up e Destravar (`SystemDiagnosticsPanel.tsx` + `/api/system/health-check`):** 7 testes reais ao vivo + limpeza segura de fila/cache local + limpeza em lote exclusiva de pedidos de teste.
6. **Leitura Editorial Limpa (`RichDocumentViewer.tsx`):** renderiza Dossiê, Contrato SaaS e Comando Mestre com sumário clicável, tabelas nativas, opção Padrão / Grande A+ e zero símbolos brutos de Markdown na tela.
