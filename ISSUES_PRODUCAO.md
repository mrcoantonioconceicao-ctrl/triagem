# Checklist de Issues — LicitRadar em Produção

## Issue 1: Configurar build e servidor de produção (Node.js + Vite)
- **Prioridade:** Alta
- **Objetivo:** Garantir que o sistema rode sem o servidor de desenvolvimento do Vite, servindo o frontend estático (`dist/`) e a API Express no mesmo processo.
- **Tarefas:**
  - [ ] Verificar/ajustar scripts `build` e `start` no `package.json`.
  - [ ] Confirmar que `server.ts` usa `NODE_ENV=production` para servir `dist/` corretamente.
  - [ ] Testar localmente o ciclo `npm run build && npm start`.
- **Critério de aceite:** `npm run build` gera `dist/` sem erros e `npm start` sobe o servidor na porta configurada (`PORT`).

## Issue 2: Auditar variáveis de ambiente e segurança (.env / .gitignore)
- **Prioridade:** Alta
- **Objetivo:** Evitar vazamento de credenciais e garantir que o sistema falhe com mensagem clara se alguma variável obrigatória faltar.
- **Tarefas:**
  - [ ] Confirmar que `.env` está no `.gitignore` e nunca foi comitado.
  - [ ] Criar/atualizar `.env.example` com todas as chaves necessárias sem valores reais (`RESEND_API_KEY`, `ALERT_EMAIL_FROM`, `ALERT_EMAIL_TO`, `API_ACCESS_TOKEN`, etc.).
  - [ ] Garantir que rotas `/api` retornem `401` quando o token de acesso estiver ausente ou inválido.
- **Critério de aceite:** `git status` limpo de credenciais, `.env.example` documentado e teste sem token retornando `401`.

## Issue 3: Configurar domínio próprio e remetente oficial na Resend
- **Prioridade:** Alta
- **Objetivo:** Sair do remetente de teste (`onboarding@resend.dev`) para permitir envio confiável de alertas para o seu sócio e demais destinatários.
- **Tarefas:**
  - [ ] Verificar domínio próprio no painel da Resend (registros DNS SPF/DKIM).
  - [ ] Atualizar `ALERT_EMAIL_FROM` em produção (ex.: `alertas@seudominio.com.br`).
  - [ ] Validar entrega na caixa de entrada do seu sócio e de outro provedor externo.
- **Critério de aceite:** `POST /api/alertas/teste` retorna `200 OK` e o e-mail chega com remetente oficial fora da pasta de spam.

## Issue 4: Realizar deploy em ambiente de produção com HTTPS
- **Prioridade:** Alta
- **Objetivo:** Colocar o LicitRadar rodando 24/7 em servidor/PaaS (Render, Railway, Fly.io ou VPS com PM2 + Nginx/Caddy).
- **Tarefas:**
  - [ ] Criar o serviço na plataforma escolhida conectado à branch `main`.
  - [ ] Cadastrar todas as variáveis de ambiente no painel da hospedagem.
  - [ ] Confirmar acesso via **HTTPS** e logs sem erros críticos.
- **Critério de aceite:** URL pública HTTPS acessível e `/api/alertas/teste` respondendo `200 OK` em produção.

## Issue 5: Ativar e validar a rotina automática de busca e alertas (Cron)
- **Prioridade:** Alta
- **Objetivo:** Automatizar o ciclo completo: busca no PNCP (`POST /api/pncp/buscar`) -> triagem (`POST /api/triagem`) -> envio de e-mail para editais aderentes.
- **Tarefas:**
  - [ ] Configurar agendamento (Cron/Scheduler da plataforma) com frequência definida (ex.: diária).
  - [ ] Proteger a execução automática usando o token de API (`API_ACCESS_TOKEN`).
  - [ ] Registrar logs claros de data, quantidade de editais encontrados e status do envio.
- **Critério de aceite:** Uma execução completa agendada roda sem erro e dispara o alerta com dados reais do PNCP.

## Issue 6: Monitoramento básico, health check e tratamento de falhas
- **Prioridade:** Média
- **Objetivo:** Garantir que você e seu sócio saibam rápido se o servidor cair ou se a API do PNCP/Resend falhar.
- **Tarefas:**
  - [ ] Confirmar ou criar endpoint leve `GET /health` retornando `200 OK` (`{ "status": "ok" }`).
  - [ ] Validar timeout/retry em chamadas externas (PNCP e Resend) para não travar o processo.
  - [ ] Atualizar o `README.md` com a URL de produção e o guia rápido de operação.
- **Critério de aceite:** `GET /health` responde `200 OK` e falhas externas são logadas sem derrubar o servidor.
