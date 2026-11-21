# LicitRadar — Busca e Triagem Nacional de Licitações Públicas

Aplicação web B2B para **busca nacional e triagem rápida em lote de licitações públicas**, projetada para empresas licitantes qualificarem oportunidades comerciais e técnicas em duas camadas: filtro determinístico no padrão **PNCP** (Camada 1) seguido de classificação estruturada por IA (Camada 2) sobre os primeiros **2.500 caracteres** de cada edital.

> **Escopo do produto:** ferramenta objetiva de prospecção e qualificação de aderência ao CNAE/escopo da empresa. Não inclui módulos de auditoria jurídica, impugnação ou geração de pareceres.

---

## Arquitetura em Duas Camadas

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. PERFIL DA EMPRESA (CNAE & Atividades Alvo)                           │
│    Presets rápidos + campos editáveis para definir o escopo exato       │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. CAMADA 1 — BUSCA NACIONAL & FILTRO FRIO (Determinística / Sem IA)    │
│    • Consulta oficial à API pública do PNCP (10, 25 ou 50 resultados)   │
│    • Importação manual por lote (texto livre com "---" ou array JSON)   │
│    • Pool inicia vazio (0 editais fictícios / zero dados mock)          │
│    • Filtros locais: UF, Esfera, Faixa de Valor Estimado, Palavras      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ Editais Filtrados (máx. 2.500 chars)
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
│    • Abas: Aderentes (Match), Descartados e Erros                       │
│    • Link direto "Abrir no PNCP" (1 clique para conferência oficial)    │
│    • Drawer de inspeção do JSON + exportação JSON / CSV (UTF-8 BOM)     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Principais Funcionalidades

### 1. Perfil da Empresa (CNAE / Escopo)
- Edição livre de **CNAEs de Interesse** e **Descrição das Atividades e Objeto Alvo**.
- **3 presets prontos** para troca rápida:
  - **TI & Software GovTech** (`6201-5/01`, `6202-3/00`, `6203-1/00`, `6311-9/00`, `6209-1/00`)
  - **Engenharia & Obras Viárias** (`4211-1/01`, `4211-1/02`, `4213-8/00`, `7112-0/00`)
  - **Saúde & Equipamentos Hospitalares** (`4664-8/00`, `3250-7/01`, `4645-1/01`, `3312-1/03`)

### 2. Busca Nacional Oficial (PNCP) e Filtro Frio (Camada 1)
- **Zero Mock:** a aplicação inicia com o pool vazio (`0` editais), alimentado apenas por contratações reais consultadas na API do Portal Nacional de Contratações Públicas (PNCP) ou coladas manualmente pelo usuário.
- **Consulta ao PNCP (`POST /api/pncp/buscar`):**
  - Filtro por período (`dataInicial` / `dataFinal`), **UF**, **Modalidade** (`06` Pregão Eletrônico, `04` Concorrência Eletrônica, `08` Dispensa de Licitação, `09` Inexigibilidade) e **Quantidade por Busca** (`10`, `25` ou `50` contratações).
  - Deduplicação automática no pool por `numero_pncp`.
- **Importação Manual em Lote:**
  - Modal para colar um ou vários textos separados por `---` em linha isolada, ou um array JSON no padrão PNCP.
  - Extração automática de UF, esfera, valor estimado (`R$`) e número de controle PNCP quando presente no texto.
- **Filtros Frios Instantâneos:**
  - **UF** (`TODAS` ou qualquer estado brasileiro), **Esfera** (`Todas`, `Federal`, `Estadual`, `Municipal`), **Valor Mínimo/Máximo (R$)** e **Palavras-chave** (busca normalizada sem diferenciação de acentos).

### 3. Triagem Rápida em Lote por IA (Camada 2)
- Envia estritamente os **primeiros 2.500 caracteres** de cada edital filtrado para o endpoint `POST /api/triagem`.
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

### 4. Conferência Direta no PNCP e Exportação
- **Botão "Abrir no PNCP":** disponível em todas as linhas da tabela de busca (Camada 1), nos resultados da triagem (Camada 2) e no drawer de inspeção. Converte automaticamente o número de controle no padrão `CNPJ-1-SEQUENCIAL/ANO` para o endereço oficial:
  ```text
  https://pncp.gov.br/app/editais/{cnpj}/{ano}/{sequencialSemZerosÀEsquerda}
  ```
- **Exportação dos Aderentes:**
  - **JSON:** array estruturado com identificadores, classificação da IA, link oficial do PNCP e tempo de triagem.
  - **CSV:** compatível com Excel em português (separador `;`, codificação UTF-8 com BOM), incluindo coluna `link_pncp`.

---

## Stack Tecnológica

| Camada | Tecnologia | Uso no Projeto |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript | Interface SPA modular e tipagem estrita |
| **Estilização** | Tailwind CSS v4 (`@tailwindcss/vite`) | Tema escuro produtivo com densidade tabular |
| **Ícones** | `lucide-react` | Iconografia operacional |
| **Backend** | Node.js + Express 4 (`tsx`) | Proxy da API PNCP, endpoint de triagem e servidor Vite/estático |
| **IA Generativa** | `@google/genai` (`gemini-3.1-flash-lite`) | Extração e classificação JSON estruturada server-side |
| **Build** | Vite 8 | Empacotamento de produção |

---

## Estrutura do Projeto

```text
├── server.ts                         # Servidor Express, proxy PNCP (/api/pncp/buscar) e triagem Gemini (/api/triagem)
├── index.html                        # Entry HTML com fontes (Plus Jakarta Sans, DM Sans, JetBrains Mono) e metadados
├── package.json                      # Dependências e scripts de execução/build
├── tsconfig.json                     # Configuração TypeScript
├── vite.config.ts                    # Configuração Vite + Tailwind CSS v4
├── .env.example                      # Modelo de variáveis de ambiente
└── src/
    ├── main.tsx                      # Ponto de entrada React
    ├── index.css                     # Diretiva @import "tailwindcss" e tokens tipográficos
    ├── App.tsx                       # Estado principal, filtros da Camada 1 e orquestração do fluxo
    ├── types/
    │   └── licitacao.ts              # Contratos TypeScript (EditalEntrada, TriagemResultadoIA, EditalTriado, etc.)
    ├── data/
    │   └── initialData.ts            # Presets de perfil CNAE e lista oficial de UFs
    ├── utils/
    │   ├── pncp.ts                   # Parser de URL oficial do PNCP e extrator de número de controle
    │   └── export.ts                 # Formatação BRL e exportadores JSON / CSV dos editais aderentes
    └── components/
        ├── PerfilEmpresaSection.tsx  # Seção 1: Presets e edição de CNAEs/atividades
        ├── BuscaFiltroSection.tsx    # Seção 2: Consulta API PNCP, filtros frios e tabela da Camada 1
        ├── PainelTriagemSection.tsx  # Seção 3: Abas de resultado, exportação e tabela da Camada 2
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
O servidor Express inicia na porta `3000` (`http://localhost:3000`) com os middlewares do Vite montados para servir o frontend e os endpoints `/api/*`.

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
Consulta o endpoint oficial `/api/consulta/v1/contratacoes/publicacao` do PNCP (timeout de 15s) e normaliza os itens para o formato da Camada 1.

**Body (JSON):**
```json
{
  "dataInicial": "20261107",
  "dataFinal": "20261121",
  "uf": "TODAS",
  "codigoModalidadeContratacao": 6,
  "pagina": 1,
  "tamanhoPagina": 25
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
