<div align="center">

# 🎯 LicitRadar

**Plataforma inteligente para triagem, busca estruturada no PNCP e alertas automatizados de licitações públicas.**

[![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-API-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Resend](https://img.shields.io/badge/Resend-Email_Alerts-000000?style=for-the-badge&logo=resend&logoColor=white)](https://resend.com/)
[![Status](https://img.shields.io/badge/Alertas_Resend-Validado-22C55E?style=for-the-badge)](#-testar-o-endpoint-de-alertas)

</div>

---

## 📋 Sobre o Projeto

O **LicitRadar** automatiza o monitoramento e a triagem de editais públicos a partir da **API oficial do PNCP (Portal Nacional de Contratações Públicas)**, identificando oportunidades aderentes e disparando **alertas por e-mail via Resend**.

### ✨ Principais Funcionalidades
- 🔎 **Busca estruturada no PNCP** (`POST /api/pncp/buscar`) para consulta de editais e contratações.
- 🧠 **Triagem automatizada** (`POST /api/triagem`) para análise de aderência dos editais.
- 📬 **Alertas por e-mail via Resend** com disparo automático em rotina diária e endpoint oficial de validação (`POST /api/alertas/teste`).
- 🔐 **Proteção de rotas `/api`** com validação de token de acesso (`Bearer` ou header `x-api-token`).
- ⚡ **Servidor unificado** (`server.ts`) servindo API Express e frontend Vite na porta `3000`.

---

## 🏗️ Arquitetura do Servidor (`server.ts`)

A ordem de registro das rotas e middlewares no Express é crítica para evitar interceptação por rotas coringa:

```text
1. Middlewares globais (segurança, CORS, express.json)
2. Middleware de autenticação em /api
3. POST /api/alertas/teste   ← Validação oficial de envio via Resend
4. POST /api/pncp/buscar     ← Camada 1: Consulta estruturada ao PNCP
5. POST /api/triagem         ← Triagem de aderência
6. Middlewares do Vite / estáticos (dist/)
7. app.get('*')              ← Fallback SPA (após todas as rotas /api)
```

> **Nota técnica:** Na correção da branch `fix/rota-alertas-teste`, a rota `POST /api/alertas/teste` foi movida para antes da Camada 1 (`/api/pncp/buscar`), evitando o `404 Not Found` causado pelo `app.get('*')` e garantindo resposta `200 OK`.

---

## ⚙️ Pré-requisitos

- **Node.js** `22.x` (ou superior)
- **npm**
- Conta na **[Resend](https://resend.com/)** com chave de API (`RESEND_API_KEY`)

---

## 🚀 Instalação e Configuração

### 1. Clonar e instalar dependências
```bash
git clone <url-do-repositorio>
cd triagem
npm install
```

### 2. Configurar variáveis de ambiente (`.env`)
Crie um arquivo `.env` na raiz do projeto (`~/triagem/.env`):

```env
RESEND_API_KEY="re_sua_chave_aqui"
ALERT_EMAIL_FROM="onboarding@resend.dev"
ALERT_EMAIL_TO="seu-email@exemplo.com"
```

> ⚠️ **Segurança:** Nunca faça commit do arquivo `.env` nem exponha chaves de API no código-fonte ou no GitHub.

---

## ▶️ Como Executar

Para iniciar o servidor carregando automaticamente as variáveis do `.env`:

```bash
cd ~/triagem && set -a && [ -f .env ] && . ./.env && set +a && npm run dev
```

Saída esperada:
```text
LicitRadar server listening on http://127.0.0.1:3000
```

---

## 🧪 Testar o Endpoint de Alertas

Com o servidor rodando em `[http://127.0.0.1:3000](http://127.0.0.1:3000)`, execute:

```bash
curl -i -X POST http://localhost:3000/api/alertas/teste \
  -H "Content-Type: application/json" \
  -d '{"para":"seu-email@exemplo.com"}'
```

### Resposta esperada (`HTTP/1.1 200 OK`)
```json
{
  "enviado": true,
  "motivo": "enviado",
  "destinatario": "seu-email@exemplo.com"
}
```

### E-mail entregue
- **Remetente:** `onboarding@resend.dev`
- **Assunto:** `[LicitRadar] 1 edital(is) aderente(s) — teste-endpoint-oficial`

---

## 📡 Referência Rápida da API

| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `POST` | `/api/alertas/teste` | Dispara um e-mail de validação via Resend para o destinatário informado (ou `ALERT_EMAIL_TO`). |
| `POST` | `/api/pncp/buscar` | Realiza consulta estruturada na API oficial do PNCP. |
| `POST` | `/api/triagem` | Executa a triagem de aderência sobre os editais retornados. |
| `GET` | `/health` e `/api/health` | Health check leve (sem token): `200 { "status": "ok" }`. |

---

## 🛠️ Solução de Problemas Comuns

| Sintoma | Causa Provável | Como Resolver |
| :--- | :--- | :--- |
| `404 Not Found` em `/api/alertas/teste` | Rota registrada abaixo de `app.get('*')` ou de middlewares estáticos | Mantenha `app.post("/api/alertas/teste", ...)` antes de `// Camada 1` / `/api/pncp/buscar` |
| `Failed to connect to localhost port 3000` | Servidor parado ou erro de sintaxe no `server.ts` | Suba com `npm run dev` e verifique o log no terminal |
| E-mail não enviado / erro `400` | Variáveis `.env` não carregadas na sessão | Inicie o servidor com `set -a && [ -f .env ] && . ./.env && set +a && npm run dev` |
| E-mail não aparece na caixa principal | Filtro do provedor | Verifique as pastas **Spam** ou **Promoções** |

---

## 🤝 Fluxo de Trabalho Git

```bash
# Criar branch para correção ou feature
git checkout -b fix/minha-alteracao

# Adicionar apenas os arquivos desejados (nunca o .env)
git add server.ts README.md
git commit -m "docs: atualiza README profissional do LicitRadar"

# Enviar para o repositório remoto
git push -u origin <sua-branch>
```

---

<div align="center">

Feito com foco em eficiência e automação na triagem de licitações públicas.

</div>


---

## 🏭 Operação em Produção (Render)

- **Build:** `npm ci --include=dev && npm run build` gera `dist/` (frontend Vite) e `server.js` (servidor Express compilado com esbuild, sem depender de `tsx` em produção).
- **Start:** `npm start` executa `node server.js` com `NODE_ENV=production`, servindo `dist/` e a API no mesmo processo, na porta `PORT` da plataforma.
- **Health check:** `GET /health` (e `/api/health`) retorna `200 { "status": "ok", "service": "licitradar" }`, sem token. O `render.yaml` usa `healthCheckPath: /api/health`.
- **Variáveis:** cadastre no painel do Render todas as chaves de `.env.example` (nunca commite `.env`). Sem `API_ACCESS_TOKEN`, o servidor recusa iniciar em host não-local.
- **URL de produção:** preencher aqui após confirmar o deploy no Render (ex.: `https://<servico>.onrender.com`) e validar `GET /health` + `POST /api/alertas/teste` com token.
- **Rotina diária:** roda no próprio processo (`ALERT_CRON_HOUR`/`ALERT_CRON_MINUTE`/`ALERT_TIMEZONE`); em plano free que hiberna, prefira um Cron Job externo chamando a API com o token.
