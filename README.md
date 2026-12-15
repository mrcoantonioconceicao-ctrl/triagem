# LicitRadar

**Continuous Active Monitoring, Paginated National Search, and Two-Layer AI Screening for Public Procurement (PNCP)**

[![Português (Brasil)](https://img.shields.io/badge/Idioma-Portugu%C3%AAs%20(BR)-009739?style=flat-square)](#português-brasil)
[![English](https://img.shields.io/badge/Language-English-1f6feb?style=flat-square)](#english)
[![Español](https://img.shields.io/badge/Idioma-Espa%C3%B1ol-c60b1e?style=flat-square)](#español)
![React 19](https://img.shields.io/badge/React-19-149eca?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=flat-square)
![Express 4](https://img.shields.io/badge/Express-4-303030?style=flat-square)
![Gemini](https://img.shields.io/badge/Gemini-3.1%20Flash--Lite-8e75b2?style=flat-square)

---

**Navegação rápida / Quick navigation / Navegación rápida:**
[Português (Brasil)](#português-brasil) · [English](#english) · [Español](#español)

---

## Português (Brasil)

> **Resumo:** Aplicação web B2B para **monitoramento contínuo, varredura nacional paginada e triagem rápida em lote de licitações públicas brasileiras**, combinando coleta determinística na API oficial do **PNCP** (Camada 1) e classificação estruturada por IA (Camada 2) limitada aos primeiros **2.500 caracteres** apenas dos editais inéditos.

> **Escopo do produto:** ferramenta objetiva de prospecção comercial e qualificação técnica de aderência a CNAEs/escopo. Não inclui módulos de auditoria jurídica, impugnação ou emissão de pareceres legais.

### Arquitetura em Duas Camadas

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ 0. MODO RADAR ATIVO (AUTO-SCAN) & MEMÓRIA DE DEDUPLICAÇÃO               │
│    • Monitoramento automático a cada 5, 15 ou 30 min (contagem MM:SS)   │
│    • Histórico persistente em localStorage (numeroControlePNCP)         │
│    • Banner visual "Novo Match Encontrado!" + alerta sonoro mutável     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. PERFIL DA EMPRESA (CNAE & Atividades Alvo)                           │
│    • Presets prontos + campos editáveis para delimitar o escopo exato   │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. CAMADA 1 — VARREDURA PAGINADA PNCP & FILTRO FRIO (Sem IA)            │
│    • Paginação automática (1 a 3 páginas / até 150 registros por busca) │
│    • Barra de progresso em tempo real da coleta                         │
│    • Pool inicia vazio (0 editais fictícios / zero dados mock)          │
│    • Filtros locais: UF, Esfera, Valor, Palavras Positivas e Negativas  │
│    • Marcação "Já Triado" vs "Inédito" para economizar tokens de IA     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Apenas Inéditos Filtrados (≤ 2.500 chars)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 3. CAMADA 2 — TRIAGEM RÁPIDA EM LOTE POR IA (Gemini Server-Side)        │
│    • Modelo: gemini-3.1-flash-lite (temperature: 0 + responseSchema)    │
│    • Regra estrita de escopo (evita falsos positivos entre subáreas)    │
│    • Saída JSON validada com 5 campos + telemetria em ms                │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 4. PAINEL DE TRIAGEM & EXPORTAÇÃO                                       │
│    • Novos matches no topo da aba "Aderentes (Match)" com tag "NOVO"    │
│    • Link direto "Abrir no PNCP" (1 clique para pncp.gov.br)            │
│    • Drawer de inspeção JSON/texto + exportação JSON e CSV (UTF-8 BOM)  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Principais Funcionalidades

- **Modo Radar Ativo (Auto-Scan):** ciclos automáticos a cada **5**, **15** ou **30 minutos**, botão **Varrer Agora**, barra de status em tempo real e notificação imediata para novos editais aderentes (banner dedicado + alerta sonoro via Web Audio API com botão de mudo).
- **Memória de Deduplicação (`localStorage`):** persiste os códigos `numeroControlePNCP` já processados na chave `licitradar:triados_pncp_v1`, marcando itens repetidos como **Já Triado** para evitar reenvios à IA.
- **Perfil da Empresa e Presets:** 3 perfis pré-configurados (**TI & Software GovTech**, **Engenharia & Obras Viárias**, **Saúde & Equipamentos Hospitalares**) e edição livre de CNAEs e atividades-alvo.
- **Varredura Paginada Real no PNCP (`POST /api/pncp/buscar`):** consulta `/api/consulta/v1/contratacoes/publicacao` por período, UF, modalidade (`06` Pregão Eletrônico, `04` Concorrência Eletrônica, `08` Dispensa de Licitação, `09` Inexigibilidade), tamanho de página (`10`, `25` ou `50`) e até `3` páginas consecutivas (máximo de `150` registros), com parada antecipada automática ao fim da paginação (`204` ou `paginasRestantes === 0`).
- **Importação Manual em Lote & Filtro Frio:** modal para colar textos separados por `---` ou array JSON no padrão PNCP, além de filtros determinísticos instantâneos por UF, esfera, faixa de valor, palavras-chave positivas e palavras-chave negativas.
- **Triagem em Lote Server-Side (`POST /api/triagem`):** envia no máximo `2.500` caracteres de cada edital inédito para o Gemini (`gemini-3.1-flash-lite`, `temperature: 0`, `responseSchema` estrito com 5 campos), com concorrência controlada (`4` requisições simultâneas), retry com backoff exponencial para erros transitórios (`429`/`503`) e parser seguro de JSON.
- **Conferência Oficial e Exportação:** geração automática de link oficial no formato `https://pncp.gov.br/app/editais/{cnpj}/{ano}/{sequencial}`, drawer de inspeção e exportação em **JSON** ou **CSV** (separador `;` e UTF-8 BOM compatível com Excel).

### Stack Tecnológica

| Camada | Tecnologia | Uso no Projeto |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript | Interface SPA modular, estado reativo e tipagem estrita |
| **Estilização** | Tailwind CSS v4 (`@tailwindcss/vite`) | Tema escuro operacional com densidade tabular |
| **Ícones & Áudio** | `lucide-react` + Web Audio API | Iconografia e alerta sonoro discreto mutável |
| **Backend** | Node.js + Express 4 (`tsx`, `http.Server`) | Proxy PNCP (`/api/pncp/buscar`), triagem (`/api/triagem`) e Vite/static |
| **IA Generativa** | `@google/genai` (`gemini-3.1-flash-lite`) | Classificação estruturada em JSON no servidor |
| **Build** | Vite 8 | Bundling de produção e middleware de desenvolvimento |

### Estrutura do Projeto

```text
├── server.ts                         # Servidor HTTP/Express, middleware Vite + WS, proxy PNCP e triagem IA
├── index.html                        # Entry HTML, metadados e fontes (Plus Jakarta Sans, DM Sans, JetBrains Mono)
├── package.json                      # Dependências e scripts de execução/build
├── tsconfig.json                     # Configuração TypeScript
├── vite.config.ts                    # Configuração Vite + Tailwind CSS v4
├── .env.example                      # Modelo de variáveis de ambiente
└── src/
    ├── main.tsx                      # Ponto de entrada React
    ├── index.css                     # Diretiva @import "tailwindcss" e tokens tipográficos
    ├── App.tsx                       # Orquestração da varredura, filtro frio, deduplicação e loop do Radar
    ├── types/licitacao.ts            # Tipos TypeScript (EditalEntrada, EditalTriado, etc.)
    ├── data/initialData.ts           # Presets CNAE e lista oficial de UFs
    ├── utils/
    │   ├── pncp.ts                   # Parser de URL oficial do PNCP e extrator de número de controle
    │   ├── deduplication.ts          # Persistência e limpeza do histórico de triados no localStorage
    │   ├── audioAlert.ts             # Alerta sonoro via Web Audio API
    │   └── export.ts                 # Formatação BRL e exportadores JSON / CSV
    └── components/
        ├── RadarMonitorBar.tsx       # Barra de controle do Radar Ativo e banner de Novo Match
        ├── PerfilEmpresaSection.tsx  # Seção 1: Presets e edição de CNAEs/atividades
        ├── BuscaFiltroSection.tsx    # Seção 2: Varredura PNCP, progresso, filtros e Camada 1
        ├── PainelTriagemSection.tsx  # Seção 3: Abas de resultado, tag NOVO, exportação e tabela
        └── EditalModalDrawer.tsx     # Modal de importação em lote e drawer de inspeção
```

### Instalação e Execução Local

#### Pré-requisitos
- **Node.js** `>= 22.18` recomendado para `npm run start` com `node server.ts` (ou execute com `tsx` em Node `20+`)
- **Chave da API Gemini** (`GEMINI_API_KEY`)

#### 1. Instalar dependências
```bash
npm install
```
Nota de compatibilidad: el proyecto utiliza vite@^8.4.2 y esbuild@^0.28.2 fijados mediante package-lock.json, permitiendo una instalación limpia con npm ci (o npm install) sin --legacy-peer-deps.

#### 2. Configurar variáveis de ambiente
Crie um arquivo `.env` na raiz a partir de `.env.example`:

```env
GEMINI_API_KEY="sua_chave_gemini_aqui"
APP_URL="http://localhost:3000"
PORT=3000
```

> A variável `GEMINI_API_KEY` é lida exclusivamente no servidor (`server.ts`) e nunca é incluída no bundle do navegador.

#### 3. Executar em desenvolvimento ou produção
```bash
# Modo desenvolvimento (Express + Vite middleware na porta 3000)
npm run dev

# Checagem de tipos TypeScript
npm run lint

# Build de produção em dist/
npm run build

# Executar em produção
NODE_ENV=production npm run start
```

### Referência da API Interna

| Endpoint | Método | Descrição |
| :--- | :--- | :--- |
| `/api/pncp/buscar` | `POST` | Consulta a API pública `/api/consulta/v1/contratacoes/publicacao` do PNCP (timeout de 15s, trata `204 No Content`) e normaliza os registros para a Camada 1. |
| `/api/triagem` | `POST` | Recebe `perfilEmpresa` (`cnaes`, `atividades`) e `editais[]`, trunca cada texto em `2.500` caracteres e retorna classificação JSON estruturada por item com métricas de tempo. |

### Segurança e Prontidão para Produção

Antes de expor a aplicação fora de `localhost`:
- Proteja `/api/pncp/buscar` e `/api/triagem` com autenticação server-side e rate limiting para evitar abuso da `GEMINI_API_KEY`.
- Acompanhe os itens abertos de endurecimento e segurança nas [Issues do repositório](https://github.com/mrcoantonioconceicao-ctrl/triagem/issues).

[Voltar ao topo](#licitradar)

---

## English

> **Overview:** B2B web application for **continuous monitoring, paginated national search, and fast batch AI screening of Brazilian public tenders**, combining deterministic querying against the official **PNCP** API (Layer 1) with structured server-side AI classification (Layer 2) strictly limited to the first **2,500 characters** of unseen notices.

> **Product scope:** commercial prospecting and technical scope/CNAE qualification tool. It does not perform legal auditing, bid protests, or formal legal opinions.

### Two-Layer Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ 0. ACTIVE RADAR MODE (AUTO-SCAN) & DEDUPLICATION MEMORY                 │
│    • Automated polling every 5, 15, or 30 min (MM:SS countdown)         │
│    • Persistent localStorage history (numeroControlePNCP)               │
│    • Visual "Novo Match Encontrado!" banner + muteable audio alert      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. COMPANY PROFILE (CNAE & Target Activities)                           │
│    • Quick presets + editable fields defining exact business scope      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. LAYER 1 — PAGINATED PNCP SCAN & COLD FILTERING (No AI)               │
│    • Auto-pagination (1 to 3 pages / up to 150 records per scan)        │
│    • Real-time collection progress bar                                  │
│    • Starts empty (0 mock notices / real PNCP & pasted data only)       │
│    • Local filters: State (UF), Sphere, Value Range, +/- Keywords       │
│    • "Já Triado" vs "Inédito" tagging to save AI tokens                 │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Unseen Filtered Notices Only (≤ 2,500 chars)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 3. LAYER 2 — BATCH AI SCREENING (Server-Side Gemini)                    │
│    • Model: gemini-3.1-flash-lite (temperature: 0 + strict schema)      │
│    • Strict scope matching (rejects adjacent sub-areas)                 │
│    • Validated 5-field JSON output + per-item execution latency (ms)    │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 4. SCREENING DASHBOARD & EXPORT                                         │
│    • New matches pinned at the top of "Aderentes (Match)" with "NOVO"   │
│    • 1-click "Abrir no PNCP" link to official pncp.gov.br notice        │
│    • JSON/text inspection drawer + JSON & Excel-ready CSV export        │
└─────────────────────────────────────────────────────────────────────────┘
```

### Key Features

- **Active Radar Mode (Auto-Scan):** scheduled scans every **5**, **15**, or **30 minutes**, manual **Varrer Agora** trigger, live status indicator, and instant match alerts (highlight banner + Web Audio API chime with mute toggle).
- **Local Deduplication (`localStorage`):** stores processed `numeroControlePNCP` identifiers under `licitradar:triados_pncp_v1` so recurring notices are marked **Já Triado** and skipped in future AI calls.
- **Company Profile & Presets:** 3 built-in templates (**TI & Software GovTech**, **Engenharia & Obras Viárias**, **Saúde & Equipamentos Hospitalares**) plus custom CNAE and target-activity inputs.
- **Paginated Official PNCP Search (`POST /api/pncp/buscar`):** queries `/api/consulta/v1/contratacoes/publicacao` by date range, state (`UF`), procurement modality (`06` Electronic Reverse Auction, `04` Electronic Competition, `08` Waiver, `09` Inexigibility), page size (`10`, `25`, `50`), and up to `3` consecutive pages (max `150` records per run), stopping early on HTTP `204` or `paginasRestantes === 0`.
- **Manual Batch Import & Cold Filters:** paste plain-text blocks separated by `---` or a PNCP-style JSON array, then filter locally by state, government sphere, estimated value range, positive keywords, and negative exclusion keywords before invoking AI.
- **Server-Side Batch Screening (`POST /api/triagem`):** truncates each unseen notice to `2,500` characters, calls Gemini (`gemini-3.1-flash-lite`, `temperature: 0`, strict 5-field `responseSchema`) with bounded concurrency (`4`), exponential-backoff retries on transient errors (`429`/`503`), and safe JSON parsing.
- **Official Verification & Export:** builds direct links to `https://pncp.gov.br/app/editais/{cnpj}/{ano}/{sequencial}`, provides an inspection drawer, and exports matching notices to **JSON** or semicolon-delimited **CSV** (UTF-8 BOM).

### Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript | Modular SPA UI, reactive state, and strict typing |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) | Dark operational workspace with tabular numerals |
| **Icons & Audio** | `lucide-react` + Web Audio API | Operational iconography and muteable chime alerts |
| **Backend** | Node.js + Express 4 (`tsx`, `http.Server`) | PNCP proxy (`/api/pncp/buscar`), AI endpoint (`/api/triagem`), Vite/static hosting |
| **Generative AI** | `@google/genai` (`gemini-3.1-flash-lite`) | Server-side structured JSON extraction and classification |
| **Build Tool** | Vite 8 | Production bundling and dev middleware |

### Project Structure

```text
├── server.ts                         # Express/HTTP server, Vite middleware + WS, PNCP proxy & AI screening
├── index.html                        # HTML entry point, metadata, and Google Fonts
├── package.json                      # Dependencies and npm scripts
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Vite + Tailwind CSS v4 configuration
├── .env.example                      # Environment variable template
└── src/
    ├── main.tsx                      # React bootstrap
    ├── index.css                     # Tailwind v4 entry and typography tokens
    ├── App.tsx                       # Scan orchestration, cold filtering, deduplication, and Radar loop
    ├── types/licitacao.ts            # Core TypeScript interfaces
    ├── data/initialData.ts           # CNAE presets and Brazilian state list
    ├── utils/
    │   ├── pncp.ts                   # Official PNCP URL builder and control-number extractor
    │   ├── deduplication.ts          # localStorage persistence for screened notices
    │   ├── audioAlert.ts             # Web Audio API notification chime
    │   └── export.ts                 # BRL formatting and JSON / CSV exporters
    └── components/
        ├── RadarMonitorBar.tsx       # Active Radar controls and New Match alert banner
        ├── PerfilEmpresaSection.tsx  # Section 1: Company CNAE/scope profile
        ├── BuscaFiltroSection.tsx    # Section 2: PNCP pagination, progress bar, and Layer 1 filters
        ├── PainelTriagemSection.tsx  # Section 3: Result tabs, NOVO badge, export, and table
        └── EditalModalDrawer.tsx     # Batch import modal and inspection drawer
```

### Getting Started

#### Prerequisites
- **Node.js** `>= 22.18` recommended when running `npm run start` (`node server.ts`), or run via `tsx` on Node `20+`
- **Gemini API Key** (`GEMINI_API_KEY`)

#### 1. Install dependencies
```bash
npm install
```
Compatibility note: the project uses compatible vite@^8.4.2 and esbuild@^0.28.2 pinned via package-lock.json, allowing clean installs with npm ci (or npm install) without --legacy-peer-deps.

#### 2. Configure environment variables
Create a `.env` file in the project root from `.env.example`:

```env
GEMINI_API_KEY="your_gemini_api_key_here"
APP_URL="http://localhost:3000"
PORT=3000
```

> `GEMINI_API_KEY` is read exclusively on the server (`server.ts`) and is never exposed to browser bundles.

#### 3. Run locally or in production
```bash
# Development mode (Express + Vite middleware on port 3000)
npm run dev

# TypeScript type-checking
npm run lint

# Production build into dist/
npm run build

# Start production server
NODE_ENV=production npm run start
```

### Internal API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/pncp/buscar` | `POST` | Queries PNCP's `/api/consulta/v1/contratacoes/publicacao` endpoint (15s timeout, handles `204 No Content`) and normalizes records for Layer 1. |
| `/api/triagem` | `POST` | Accepts `perfilEmpresa` (`cnaes`, `atividades`) and `editais[]`, truncates each notice to `2,500` chars, and returns validated 5-field JSON classifications with timing telemetry. |

### Security & Production Readiness

Before exposing this service beyond `localhost`:
- Enforce server-side authentication and rate limiting on `/api/pncp/buscar` and `/api/triagem` to prevent unauthorized `GEMINI_API_KEY` usage.
- Review open security hardening items in the [repository issues](https://github.com/mrcoantonioconceicao-ctrl/triagem/issues).

[Back to top](#licitradar)

---

## Español

> **Resumen:** Aplicación web B2B para **monitoreo continuo, búsqueda nacional paginada y triaje rápido por lotes de licitaciones públicas de Brasil**, que combina recolección determinística en la API oficial del **PNCP** (Capa 1) y clasificación estructurada por IA en servidor (Capa 2) limitada a los primeros **2.500 caracteres** únicamente de los pliegos inéditos.

> **Alcance del producto:** herramienta objetiva de prospección comercial y calificación técnica de adherencia al perfil/CNAE de la empresa. No incluye módulos de auditoría jurídica, impugnación ni emisión de dictámenes legales.

### Arquitectura en Dos Capas

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ 0. MODO RADAR ACTIVO (AUTO-SCAN) & MEMORIA DE DEDUPLICACIÓN             │
│    • Monitoreo automático cada 5, 15 o 30 min (cuenta regresiva MM:SS)  │
│    • Historial persistente en localStorage (numeroControlePNCP)         │
│    • Alerta visual "Novo Match Encontrado!" + alerta sonora silenciable  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. PERFIL DE LA EMPRESA (CNAE y Actividades Objetivo)                   │
│    • Plantillas rápidas + campos editables para definir el alcance      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. CAPA 1 — BARRIDO PAGINADO PNCP Y FILTRO FRÍO (Sin IA)                │
│    • Paginación automática (1 a 3 páginas / hasta 150 registros)        │
│    • Barra de progreso en tiempo real                                   │
│    • Pool inicia vacío (0 datos ficticios / solo PNCP o carga manual)   │
│    • Filtros locales: UF, Esfera, Valor, Palabras Positivas y Negativas │
│    • Etiquetado "Já Triado" vs "Inédito" para ahorrar tokens de IA      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Solo Inéditos Filtrados (≤ 2.500 chars)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 3. CAPA 2 — TRIAJE RÁPIDO POR LOTES CON IA (Gemini Server-Side)         │
│    • Modelo: gemini-3.1-flash-lite (temperature: 0 + responseSchema)    │
│    • Regla estricta de alcance (evita falsos positivos entre subáreas)  │
│    • Salida JSON validada de 5 campos + telemetría en ms                │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 4. PANEL DE TRIAJE Y EXPORTACIÓN                                        │
│    • Nuevos matches arriba en "Aderentes (Match)" con etiqueta "NOVO"   │
│    • Enlace directo "Abrir no PNCP" en 1 clic hacia pncp.gov.br         │
│    • Panel lateral de inspección JSON/texto + exportación JSON y CSV    │
└─────────────────────────────────────────────────────────────────────────┘
```

### Funcionalidades Principales

- **Modo Radar Activo (Auto-Scan):** ciclos automáticos cada **5**, **15** o **30 minutos**, botón **Varrer Agora**, indicador de estado en vivo y notificación inmediata ante nuevos matches (banner destacado + sonido mediante Web Audio API con opción de silenciar).
- **Memoria de Deduplicación (`localStorage`):** almacena los códigos `numeroControlePNCP` ya procesados bajo la clave `licitradar:triados_pncp_v1` y marca los registros repetidos como **Já Triado** para evitar reenvíos a la IA.
- **Perfil de la Empresa y Plantillas:** 3 perfiles predefinidos (**TI & Software GovTech**, **Engenharia & Obras Viárias**, **Saúde & Equipamentos Hospitalares**) además de edición libre de CNAEs y actividades objetivo.
- **Barrido Paginado Real en el PNCP (`POST /api/pncp/buscar`):** consulta `/api/consulta/v1/contratacoes/publicacao` por rango de fechas, estado (`UF`), modalidad (`06` Pregão Eletrônico, `04` Concorrência Eletrônica, `08` Dispensa de Licitação, `09` Inexigibilidade), tamaño de página (`10`, `25` o `50`) y hasta `3` páginas consecutivas (máximo `150` registros), deteniéndose automáticamente al recibir `204` o `paginasRestantes === 0`.
- **Importación Manual por Lotes y Filtros Fríos:** modal para pegar textos separados por `---` o un array JSON estándar PNCP, junto con filtros locales instantáneos por UF, esfera administrativa, rango de valor, palabras clave positivas y palabras clave negativas.
- **Triaje por Lotes en Servidor (`POST /api/triagem`):** recorta cada pliego inédito a `2.500` caracteres, invoca Gemini (`gemini-3.1-flash-lite`, `temperature: 0`, `responseSchema` estricto de 5 campos) con concurrencia limitada (`4`), reintentos con backoff exponencial ante errores transitorios (`429`/`503`) y parser JSON seguro.
- **Verificación Oficial y Exportación:** genera el enlace oficial `https://pncp.gov.br/app/editais/{cnpj}/{ano}/{sequencial}`, ofrece panel de inspección y permite exportar los resultados adherentes en **JSON** o **CSV** (separador `;` con UTF-8 BOM para Excel).

### Stack Tecnológico

| Capa | Tecnología | Uso en el Proyecto |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript | Interfaz SPA modular, estado reactivo y tipado estricto |
| **Estilos** | Tailwind CSS v4 (`@tailwindcss/vite`) | Tema oscuro operativo con numerales tabulares |
| **Iconos y Audio** | `lucide-react` + Web Audio API | Iconografía operativa y alertas sonoras silenciables |
| **Backend** | Node.js + Express 4 (`tsx`, `http.Server`) | Proxy PNCP (`/api/pncp/buscar`), triaje (`/api/triagem`) y Vite/estáticos |
| **IA Generativa** | `@google/genai` (`gemini-3.1-flash-lite`) | Extracción y clasificación JSON estructurada en servidor |
| **Build** | Vite 8 | Empaquetado de producción y middleware de desarrollo |

### Estructura del Proyecto

```text
├── server.ts                         # Servidor HTTP/Express, middleware Vite + WS, proxy PNCP y triaje IA
├── index.html                        # HTML de entrada, metadatos y fuentes tipográficas
├── package.json                      # Dependencias y scripts de ejecución/build
├── tsconfig.json                     # Configuración de TypeScript
├── vite.config.ts                    # Configuración de Vite + Tailwind CSS v4
├── .env.example                      # Plantilla de variables de entorno
└── src/
    ├── main.tsx                      # Punto de entrada de React
    ├── index.css                     # Entrada de Tailwind CSS v4 y tokens tipográficos
    ├── App.tsx                       # Orquestación de búsqueda, filtro frío, deduplicación y ciclo Radar
    ├── types/licitacao.ts            # Contratos e interfaces TypeScript
    ├── data/initialData.ts           # Perfiles CNAE predefinidos y lista oficial de UFs
    ├── utils/
    │   ├── pncp.ts                   # Generador de URL oficial PNCP y extractor de código de control
    │   ├── deduplication.ts          # Persistencia en localStorage de pliegos ya evaluados
    │   ├── audioAlert.ts             # Alerta sonora con Web Audio API
    │   └── export.ts                 # Formato BRL y exportadores JSON / CSV
    └── components/
        ├── RadarMonitorBar.tsx       # Controles del Radar Activo y banner de Nuevo Match
        ├── PerfilEmpresaSection.tsx  # Sección 1: Perfil CNAE y alcance de la empresa
        ├── BuscaFiltroSection.tsx    # Sección 2: Paginación PNCP, barra de progreso y Capa 1
        ├── PainelTriagemSection.tsx  # Sección 3: Pestañas de resultados, etiqueta NOVO y exportación
        └── EditalModalDrawer.tsx     # Modal de importación por lotes y panel lateral de inspección
```

### Instalación y Ejecución Local

#### Prerrequisitos
- **Node.js** `>= 22.18` recomendado para ejecutar `npm run start` (`node server.ts`), o utilizar `tsx` en Node `20+`
- **Clave de API Gemini** (`GEMINI_API_KEY`)

#### 1. Instalar dependencias
```bash
npm install
```
Nota de compatibilidad: el proyecto utiliza vite@^8.4.2 y esbuild@^0.28.2 fijados mediante package-lock.json, permitiendo una instalación limpia con npm ci (o npm install) sin --legacy-peer-deps.

#### 2. Configurar variables de entorno
Cree un archivo `.env` en la raíz a partir de `.env.example`:

```env
GEMINI_API_KEY="tu_clave_gemini_aqui"
APP_URL="http://localhost:3000"
PORT=3000
```

> `GEMINI_API_KEY` se lee exclusivamente en el servidor (`server.ts`) y nunca se expone al navegador.

#### 3. Ejecutar en desarrollo o producción
```bash
# Modo desarrollo (Express + middleware Vite en el puerto 3000)
npm run dev

# Validación de tipos TypeScript
npm run lint

# Build de producción en dist/
npm run build

# Ejecutar en producción
NODE_ENV=production npm run start
```

### Referencia de API Interna

| Endpoint | Método | Descripción |
| :--- | :--- | :--- |
| `/api/pncp/buscar` | `POST` | Consulta `/api/consulta/v1/contratacoes/publicacao` en el PNCP (timeout de 15s, maneja `204 No Content`) y normaliza los registros para la Capa 1. |
| `/api/triagem` | `POST` | Recibe `perfilEmpresa` (`cnaes`, `atividades`) y `editais[]`, recorta cada texto a `2.500` caracteres y devuelve la clasificación JSON estructurada de 5 campos con tiempos en ms. |

### Seguridad y Preparación para Producción

Antes de exponer la aplicación fuera de `localhost`:
- Implemente autenticación en servidor y rate limiting en `/api/pncp/buscar` y `/api/triagem` para evitar el uso no autorizado de `GEMINI_API_KEY`.
- Revise los puntos de endurecimiento abiertos en las [Issues del repositorio](https://github.com/mrcoantonioconceicao-ctrl/triagem/issues).

[Volver arriba](#licitradar)
