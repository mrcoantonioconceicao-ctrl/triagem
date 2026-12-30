# LicitRadar — Radar Ativo Contínuo de Licitações Públicas

Aplicação web B2B para **monitoramento contínuo, busca paginada nacional e triagem rápida em lote de licitações públicas**, projetada para empresas licitantes qualificarem oportunidades comerciais e técnicas em duas camadas: varredura determinística com dados reais da API oficial do **PNCP** (Camada 1) e classificação estruturada por IA (Camada 2) sobre os primeiros **2.500 caracteres** apenas dos editais inéditos.

> **Escopo do produto:** ferramenta objetiva de prospecção e qualificação de aderência ao CNAE/escopo da empresa. Não inclui módulos de auditoria jurídica, impugnação ou geração de pareceres.

---

## Arquitetura em Duas Camadas

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ 0. MODO RADAR ATIVO (AUTO-SCAN) & MEMÓRIA DE DEDUPLICAÇÃO               │
│    • Monitoramento automático a cada 5, 15 ou 30 min (countdown MM:SS)  │
│    • Histórico persistente em localStorage (numeroControlePNCP)         │
│    • Alerta visual "Novo Match Encontrado!" + alerta sonoro mutável     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. PERFIL DA EMPRESA (CNAE & Atividades Alvo)                           │
│    Presets rápidos + campos editáveis para definir o escopo exato       │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. CAMADA 1 — VARREDURA PAGINADA PNCP & FILTRO FRIO (Sem IA)            │
│    • Paginação automática (1 a 3 páginas / até 150 registros por busca) │
│    • Barra de progresso em tempo real da coleta                         │
│    • Pool inicia vazio (0 editais fictícios / zero dados mock)          │
│    • Filtros locais: UF, Esfera, Valor, Palavras Positivas e Negativas  │
│    • Marcação "Já Triado" vs "Inédito" para poupar tokens de IA         │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Apenas Inéditos Filtrados (≤ 2.500 chars)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 3. CAMADA 2 — TRIAGEM RÁPIDA EM LOTE POR IA (Gemini Server-Side)        │
│    • Modelo: gemini-3.1-flash-lite (temperature: 0 + responseSchema)    │
│    • Regra estrita de escopo (rejeita subáreas distintas sem falso +)   │
│    • Saída JSON validada com 5 campos + tempo de execução em ms         │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 4. PAINEL DE TRIAGEM & EXPORTAÇÃO                                       │
│    • Novos matches no topo da aba "Aderentes (Match)" com tag "NOVO"    │
│    • Link direto "Abrir no PNCP" (1 clique para pncp.gov.br)            │
│    • Drawer de inspeção do JSON + exportação JSON / CSV (UTF-8 BOM)     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Principais Funcionalidades

### 1. Modo Radar Ativo (Auto-Scan)
- **Monitoramento Contínuo:** botão toggle **Radar Ativo (Auto-Scan)** com seletor de intervalo (**5 min**, **15 min** ou **30 min**), botão **Varrer Agora** e indicador pulsante em tempo real (`RADAR ATIVO • Próxima varredura em MM:SS`).
- **Ciclo Automatizado Ponta a Ponta:** a cada ciclo, o sistema consulta novas páginas no PNCP, aplica os filtros frios (incluindo palavras-chave negativas), descarta itens já presentes na memória de deduplicação e envia apenas os editais inéditos para a Camada 2.
- **Notificação de Novos Matches:** quando um ciclo identifica qualquer edital com `match_escopo = true`:
  - Exibe o banner de destaque **Novo Match Encontrado!** com resumo, UF, esfera, valor estimado e link direto para o PNCP.
  - Reproduz um alerta sonoro discreto via Web Audio API (com botão **Alerta Sonoro / Alerta Mudo**).
  - Move os editais recém-descobertos para o topo da aba **Aderentes (Match)** identificados com a tag **NOVO**.

### 2. Memória de Deduplicação (`localStorage`)
- Armazena localmente em `localStorage` (`licitradar:triados_pncp_v1`) os códigos `numeroControlePNCP` já processados com sucesso pela IA.
- Editais repetidos retornados em varreduras posteriores são marcados automaticamente como **Já Triado** na tabela da Camada 1 e ignorados no envio para a IA, preservando tokens e latência.
- Botão **Limpar Histórico de Triados** com contador em tempo real para redefinir a memória local quando necessário.

### 3. Perfil da Empresa (CNAE / Escopo)
- Edição livre de **CNAEs de Interesse** e **Descrição das Atividades e Objeto Alvo**.
- **3 presets prontos** para troca rápida:
  - **TI & Software GovTech** (`6201-5/01`, `6202-3/00`, `6203-1/00`, `6311-9/00`, `6209-1/00`)
  - **Engenharia & Obras Viárias** (`4211-1/01`, `4211-1/02`, `4213-8/00`, `7112-0/00`)
  - **Saúde & Equipamentos Hospitalares** (`4664-8/00`, `3250-7/01`, `4645-1/01`, `3312-1/03`)

### 4. Varredura Paginada Real no PNCP e Filtro Frio (Camada 1)
- **Zero Mock:** a aplicação inicia com o pool vazio (`0` editais), alimentado exclusivamente por contratações reais consultadas na API do Portal Nacional de Contratações Públicas (PNCP) ou coladas manualmente pelo usuário.
- **Varredura Paginada (`POST /api/pncp/buscar`):**
  - Filtro por período (`dataInicial` / `dataFinal`), **UF**, **Modalidade** (`06` Pregão Eletrônico, `04` Concorrência Eletrônica, `08` Dispensa de Licitação, `09` Inexigibilidade), **Por Página** (`10`, `25` ou `50`) e **Paginação** (`1`, `2` ou `3` páginas seguidas — até **150 contratações** por varredura).
  - **Barra de progresso** da coleta indicando página atual, quantidade acumulada e percentual de conclusão, com parada antecipada automática ao atingir o fim da paginação (`paginasRestantes === 0` ou resposta `204`).
- **Importação Manual em Lote:**
  - Modal para colar um ou vários textos separados por `---` em linha isolada, ou um array JSON no padrão PNCP, com detecção automática de UF, esfera, valor estimado (`R$`) e número de controle PNCP.
- **Filtros Frios Instantâneos (Positivos e Negativos):**
  - **UF** (`TODAS` ou qualquer estado brasileiro), **Esfera** (`Todas`, `Federal`, `Estadual`, `Municipal`), **Valor Mínimo/Máximo (R$)**, **Palavras-chave (Incluir)** e **Palavras-chave Negativas (Descartar antes da IA)** (ex.: `hospital, medicamento, merenda, software`).

### 5. Triagem Rápida em Lote por IA (Camada 2)
- Envia estritamente os **primeiros 2.500 caracteres** de cada edital **inédito** filtrado para o endpoint `POST /api/triagem`.
- Executa no servidor com `@google/genai`, utilizando `gemini-3.1-flash-lite`, `temperature: 0` e `responseSchema` estrito com 5 campos obrigatórios:
  - `uf` (`string`): sigla da UF (2 letras maiúsculas) ou `"NAO_INFORMADO"`.
  - `esfera` (`"FEDERAL" | "ESTADUAL" | "MUNICIPAL" | "NAO_INFORMADO"`).
  - `valor_estimado` (`number`): valor total estimado em reais (`0` se não constar no trecho).
  - `objeto_resumido` (`string`): síntese objetiva do objeto principal em até 180 caracteres.
  - `match_escopo` (`boolean`): aderência estrita ao perfil da empresa.
- **Regra Estrita contra Falsos Positivos:** a `systemInstruction` determina que `match_escopo = true` seja atribuído **apenas** quando o objeto principal corresponder diretamente às atividades e CNAEs informados, descartando outras subáreas da mesma macroárea (ex.: reforma predial quando o escopo for obras viárias/pavimentação, ou hardware físico quando o escopo for apenas software/SaaS).
- **Resiliência e Telemetria:**
  - Concorrência controlada de 4 requisições simultâneas por lote e retry com backoff exponencial para falhas transitórias (`429`/`503`).
  - Parser seguro que remove cercas Markdown (` ```json `) e valida tipos antes de retornar ao cliente.
  - Exibição do tempo individual por edital e tempo total do lote em milissegundos (`ms`).

### 6. Conferência Direta no PNCP e Exportação
- **Botão "Abrir no PNCP":** disponível em todas as linhas da tabela de busca (Camada 1), nos resultados da triagem (Camada 2), no banner de novo match e no drawer de inspeção. Converte automaticamente o número de controle no padrão `CNPJ-1-SEQUENCIAL/ANO` para o endereço oficial:
  ```text
  https://pncp.gov.br/app/editais/{cnpj}/{ano}/{sequencialSemZerosÀEsquerda}
  ```
- **Exportação dos Aderentes:**
  - **JSON:** array estruturado com identificadores, classificação da IA, link oficial do PNCP e tempo de triagem.
  - **CSV:** compatível com Excel em português (separador `;`, codificação UTF-8 com BOM), incluindo coluna `link_pncp`.

### 7. Arquivo verificável (`.cljson`)
- **O que é:** seção opcional (**4. Arquivo verificável (.cljson)**) que embute o widget local do repositório `compressor` (commit auditado `e84bf9a`, Shadow DOM + Rust/WASM `zstd` com SHA-256 embutido).
- **Fluxo em dois passos:** exporte o JSON de aderentes na seção 3 → solte o arquivo no widget para baixar o `.cljson` comprimido; soltando o `.cljson` de volta, o widget verifica o SHA-256 e devolve o JSON original.
- **Privacidade local e carregamento sob demanda:** tudo roda 100% no navegador, sem enviar documentos a nenhum servidor. Os ~1,1 MB de assets locais em `/compressor/` só são baixados quando a seção entra na viewport ou é aberta manualmente — quem não usa a seção não sofre custo de rede nem de bundle principal. Nenhum percentual de compressão é prometido; o ganho é medido na própria tela.
- **CSP mínima declarada em `server.ts`:** `script-src` inclui `'wasm-unsafe-eval'` (exigido para instanciar o motor WebAssembly; produção permanece sem `'unsafe-inline'`, dev mantém `'unsafe-inline'`) e `worker-src 'self' blob:` (exigido pelo Worker via Blob do widget), sem `'unsafe-eval'` e sem origens externas.
- **Origem e hashes:** consultáveis em `public/compressor/ORIGEM.md` (5 arquivos: `compressor-widget.js` 322.279 B, `wasm/motor_poc_bg.wasm` 739.999 B `34d356cc…`, `wasm/motor_poc.js` 14.015 B `8c270a48…`, `wasm/niche-v1.dict` 32.768 B `6f71589c…` e `wasm/manifest.json` 822 B `ready`). Enquanto os artefatos reais do repositório `compressor` não forem copiados para `public/compressor/`, a seção exibe erro orientado (com caminho manual para o modo `CLD1 v2`) sem fallback silencioso.

---

## Stack Tecnológica

| Camada | Tecnologia | Uso no Projeto |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript | Interface SPA modular, estado reativo e tipagem estrita |
| **Estilização** | Tailwind CSS v4 (`@tailwindcss/vite`) | Tema escuro produtivo com densidade tabular e numerais tabulares |
| **Ícones & Áudio** | `lucide-react` + Web Audio API | Iconografia operacional e alerta sonoro discreto mutável |
| **Backend** | Node.js + Express 4 (`tsx`, `http.Server`) | Proxy da API PNCP, endpoint de triagem e servidor Vite/WebSocket integrado |
| **IA Generativa** | `@google/genai` (`gemini-3.1-flash-lite`) | Extração e classificação JSON estruturada server-side |
| **Build** | Vite 8 | Empacotamento de produção e middleware dev |

---

## Estrutura do Projeto

```text
├── server.ts                         # Servidor HTTP/Express, middleware Vite + WS, proxy PNCP (/api/pncp/buscar) e triagem (/api/triagem)
├── index.html                        # Entry HTML com fontes (Plus Jakarta Sans, DM Sans, JetBrains Mono) e metadados
├── package.json                      # Dependências e scripts de execução/build
├── tsconfig.json                     # Configuração TypeScript
├── vite.config.ts                    # Configuração Vite + Tailwind CSS v4
├── .env.example                      # Modelo de variáveis de ambiente
├── public/
│   └── compressor/
│       └── ORIGEM.md                 # Origem, commit e84bf9a, tamanhos e hashes SHA-256 esperados do widget
├── tests/
│   ├── compressor-vendoring.test.ts  # Integridade byte/SHA-256 dos artefatos em public/compressor/
│   ├── security.test.ts              # Travas exatas de CSP (dev/prod) e MIME application/wasm
│   └── arquivo-verificavel-section.test.ts # Montagem preguiçosa, URLs mesma-origem e erros orientados
└── src/
    ├── main.tsx                      # Ponto de entrada React
    ├── index.css                     # Diretiva @import "tailwindcss" e tokens tipográficos
    ├── App.tsx                       # Orquestração de varredura paginada, filtro negativo, deduplicação e loop do Radar Ativo
    ├── types/
    │   └── licitacao.ts              # Contratos TypeScript (EditalEntrada, EditalTriado, ProgressoVarreduraPNCP, AlertaNovoMatch)
    ├── data/
    │   └── initialData.ts            # Presets de perfil CNAE e lista oficial de UFs
    ├── utils/
    │   ├── pncp.ts                   # Parser de URL oficial do PNCP e extrator de número de controle
    │   ├── deduplication.ts          # Persistência e limpeza da memória de triados no localStorage
    │   ├── audioAlert.ts             # Alerta sonoro discreto via Web Audio API
    │   └── export.ts                 # Formatação BRL e exportadores JSON / CSV dos editais aderentes
    └── components/
        ├── RadarMonitorBar.tsx       # Controle do Radar Ativo (5/15/30 min), countdown MM:SS, histórico e banner Novo Match
        ├── PerfilEmpresaSection.tsx  # Seção 1: Presets e edição de CNAEs/atividades
        ├── BuscaFiltroSection.tsx    # Seção 2: Paginação PNCP, barra de progresso, filtros positivos/negativos e Camada 1
        ├── PainelTriagemSection.tsx  # Seção 3: Abas de resultado, tag NOVO no topo, exportação e tabela da Camada 2
        ├── ArquivoVerificavelSection.tsx # Seção 4: Widget local (.cljson) sob demanda com erro orientado
        └── EditalModalDrawer.tsx     # Modal de colagem em lote e drawer lateral de inspeção JSON/texto
```

---

## Configuração e Execução Local

### Pré-requisitos
- **Node.js** `>= 20`
- **Chave da API Gemini** (`GEMINI_API_KEY`)

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
Crie um arquivo `.env` na raiz a partir do `.env.example`:

```env
GEMINI_API_KEY="sua_chave_gemini_aqui"
APP_URL="http://localhost:3000"
```

> **Nota:** A chave `GEMINI_API_KEY` é lida exclusivamente no servidor (`server.ts`) e nunca é exposta ao navegador.

### 3. Iniciar em modo desenvolvimento
```bash
npm run dev
```
O servidor Express/HTTP inicia na porta `3000` (`http://localhost:3000`) com os middlewares do Vite montados para servir o frontend, o WebSocket dev e os endpoints `/api/*`.

### 4. Verificação de tipos e build de produção
```bash
# Validar tipagem TypeScript
npm run lint

# Gerar build de produção em dist/
npm run build

# Executar em produção (requer NODE_ENV=production após o build)
NODE_ENV=production npm run start
```

---

## Referência dos Endpoints da API Interna

### `POST /api/pncp/buscar`
Consulta o endpoint oficial `/api/consulta/v1/contratacoes/publicacao` do PNCP (timeout de 15s, tratando respostas `204 No Content`) e normaliza os itens para a Camada 1.

**Body (JSON):**
```json
{
  "dataInicial": "20261108",
  "dataFinal": "20261122",
  "uf": "TODAS",
  "codigoModalidadeContratacao": 6,
  "pagina": 1,
  "tamanhoPagina": 50
}
```

**Resposta `200 OK`:**
```json
{
  "itens": [
    {
      "id": "pncp-46374500000194-1-000142_2026",
      "numero_pncp": "46374500000194-1-000142/2026",
      "orgao": "Nome do Órgão Público",
      "uf": "SP",
      "esfera": "ESTADUAL",
      "valor_estimado": 2480000,
      "modalidade": "Pregão Eletrônico",
      "data_publicacao": "2026-11-14",
      "origem": "PNCP_API",
      "texto_completo": "..."
    }
  ],
  "totalRegistros": 1240,
  "totalPaginas": 25,
  "paginasRestantes": 24,
  "pagina": 1,
  "tempo_ms": 642
}
```

### `POST /api/triagem`
Executa a triagem em lote com Gemini (`gemini-3.1-flash-lite`, `temperature: 0`, `responseSchema` estrito) truncando cada texto em 2.500 caracteres.

**Body (JSON):**
```json
{
  "perfilEmpresa": {
    "cnaes": "6201-5/01, 6202-3/00",
    "atividades": "Desenvolvimento e licenciamento de software SaaS de gestão pública..."
  },
  "editais": [
    {
      "id": "pncp-...",
      "numero_pncp": "46374500000194-1-000142/2026",
      "orgao": "Secretaria...",
      "modalidade": "Pregão Eletrônico",
      "data_publicacao": "2026-11-14",
      "origem": "PNCP_API",
      "texto": "..."
    }
  ]
}
```

**Resposta `200 OK`:**
```json
{
  "tempo_total_ms": 1180,
  "total_processados": 1,
  "total_aderentes": 1,
  "total_descartados": 0,
  "total_erros": 0,
  "resultados": [
    {
      "id": "pncp-...",
      "numero_pncp": "46374500000194-1-000142/2026",
      "orgao": "Secretaria...",
      "modalidade": "Pregão Eletrônico",
      "data_publicacao": "2026-11-14",
      "origem": "PNCP_API",
      "trecho_enviado": "...",
      "caracteres_enviados": 780,
      "caracteres_originais": 780,
      "duracao_ms": 1175,
      "ok": true,
      "resultado": {
        "uf": "SP",
        "esfera": "ESTADUAL",
        "valor_estimado": 2480000,
        "objeto_resumido": "Plataforma corporativa de Processo Administrativo Eletrônico em nuvem.",
        "match_escopo": true
      }
    }
  ]
}
```
