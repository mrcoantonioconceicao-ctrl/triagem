import { deveExecutarRotinaDiaria, formatarResumoAderentes } from "../src/utils/alertaEmail.ts";
import { montarUrlPncp, sanitizarLinkOrigem } from "../src/utils/pncp.ts";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import express from "express";
import { buildContentSecurityPolicy } from "../server.ts";
import { formatarMoedaBRL } from "../src/utils/export.ts";

describe("Regras de segurança e validação do projeto", () => {
  it("formata valores em BRL e trata ausência de valor corretamente", () => {
    assert.equal(formatarMoedaBRL(null), "Não informado");
    assert.equal(formatarMoedaBRL(undefined), "Não informado");
    assert.equal(formatarMoedaBRL(0), "R$ 0,00 (Não informado)");
    assert.match(formatarMoedaBRL(1500.5), /1\.500,50/);
  });

  it("mantém limites de CNAEs, atividades e sanitização de prompt no server.ts", () => {
    const serverSource = fs.readFileSync("server.ts", "utf8");
    assert.match(serverSource, /const MAX_CNAES_CHARS\s*=\s*500;/);
    assert.match(serverSource, /const MAX_ATIVIDADES_CHARS\s*=\s*2000;/);
    assert.match(serverSource, /const MAX_CHARS_PER_EDITAL\s*=\s*2500;/);
    assert.match(serverSource, /\[edital_texto_fechado\]/);
  });

  it("mantém neutralização de CSV Formula Injection em src/utils/export.ts", () => {
    const exportSource = fs.readFileSync("src/utils/export.ts", "utf8");
    assert.match(exportSource, /escaparCSV/);
    assert.match(exportSource, /\\uFEFF/);
  });
  it("aplica CSP, headers defensivos e validação de Host contra DNS Rebinding (SEC-05)", () => {
    const serverSource = fs.readFileSync("server.ts", "utf8");
    assert.match(serverSource, /Content-Security-Policy/);
    assert.match(serverSource, /Referrer-Policy/);
    assert.match(serverSource, /Host não autorizado para instância local/);
  });

  it("valida datas PNCP e não expõe details brutos de erro ao cliente (SEC-07)", () => {
    const serverSource = fs.readFileSync("server.ts", "utf8");
    assert.match(serverSource, /Parâmetros de data inválidos/);
    assert.doesNotMatch(serverSource, /details:\s*errBody/);
    assert.doesNotMatch(serverSource, /details:\s*err instanceof Error/);
  });
  it("valida sanitizarLinkOrigem, montarUrlPncp e limite de lote no frontend (SEC-09 / SEC-10)", () => {
    assert.equal(
      montarUrlPncp("46374500000194-1-000142/2026"),
      "https://pncp.gov.br/app/editais/46374500000194/2026/142"
    );
    assert.equal(montarUrlPncp("invalido"), null);
    assert.equal(sanitizarLinkOrigem("javascript:alert(1)"), null);
    assert.equal(sanitizarLinkOrigem("http://exemplo.gov.br/edital"), null);
    assert.equal(sanitizarLinkOrigem("https://user:pass@exemplo.gov.br/edital"), null);
    assert.equal(sanitizarLinkOrigem("https://exemplo.gov.br/edital"), "https://exemplo.gov.br/edital");
    const appSource = fs.readFileSync("src/App.tsx", "utf8");
    assert.match(appSource, /itensParaTriar\.slice\(0,\s*50\)/);
  });
  it("resolve IP do cliente de forma determinística e segura para rate limit (SEC-11 / #20)", async () => {
    const serverSource = fs.readFileSync("server.ts", "utf8");
    assert.match(serverSource, /app\.set\("trust proxy", false\)/);
    assert.match(serverSource, /function resolveClientIp/);
  });
  it("expõe configuração de concorrência e cadenciamento para lotes na API Gemini", () => {
    const serverSource = fs.readFileSync("server.ts", "utf8");
    assert.match(serverSource, /GEMINI_CONCURRENCY/);
    assert.match(serverSource, /GEMINI_PACING_MS/);
  });
  it("formata resumo de editais aderentes e respeita agenda seg-sex", () => {
    const resumo = formatarResumoAderentes(
      [
        {
          numero_pncp: "46374500000194-1-000142/2026",
          orgao: "Prefeitura Teste",
          uf: "SC",
          valor_estimado: 50000,
          objeto_resumido: "Serviço de TI",
          link_origem: "javascript:alert(1)"
        }
      ],
      "Teste diário",
      10
    );
    assert.match(resumo.texto, /Link indisponível/);
    assert.match(resumo.texto, /R\$/);

    const sabado = deveExecutarRotinaDiaria(new Date("2026-12-19T20:00:00Z"), null, 17, 0, "America/Sao_Paulo");
    assert.equal(sabado.deveExecutar, false);

    const quartaTarde = deveExecutarRotinaDiaria(new Date("2026-12-16T20:05:00Z"), null, 17, 0, "America/Sao_Paulo");
    assert.equal(quartaTarde.deveExecutar, true);
    assert.equal(quartaTarde.chaveDia, "2026-12-16");
  });
  it("documenta e referencia variáveis da rotina diária automática em server.ts", () => {
    const serverSource = fs.readFileSync("server.ts", "utf8");
    assert.match(serverSource, /\/\/ Variáveis da rotina diária:/);
    for (const varName of [
      "ALERT_CNAES",
      "ALERT_ATIVIDADES",
      "ALERT_CRON_HOUR",
      "ALERT_CRON_MINUTE",
      "ALERT_TIMEZONE"
    ]) {
      assert.ok(serverSource.includes(varName), `Esperado ${varName} em server.ts`);
    }
  });

function parseDirectives(csp: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const part of csp.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...values] = trimmed.split(/\s+/);
    map.set(name, values);
  }
  return map;
}

it('CSP produção: diretivas finais exatas com wasm-unsafe-eval e worker-src blob:, sem unsafe-inline/unsafe-eval/origens externas', () => {
  const csp = buildContentSecurityPolicy(false);
  const directives = parseDirectives(csp);

  assert.deepEqual(directives.get('default-src'), ["'self'"]);
  assert.deepEqual(directives.get('script-src'), ["'self'", "'wasm-unsafe-eval'"]);
  assert.deepEqual(directives.get('worker-src'), ["'self'", 'blob:']);
  assert.deepEqual(directives.get('connect-src'), ["'self'"]);
  assert.deepEqual(directives.get('frame-ancestors'), ["'none'"]);
  assert.deepEqual(directives.get('base-uri'), ["'self'"]);
  assert.deepEqual(directives.get('form-action'), ["'self'"]);

  assert.equal(csp.includes("'unsafe-eval'"), false, "CSP de produção não pode conter 'unsafe-eval'.");
  assert.equal(
    directives.get('script-src')?.includes("'unsafe-inline'"),
    false,
    "script-src de produção não pode conter 'unsafe-inline'."
  );
  assert.equal(/https?:\/\//i.test(csp), false, 'CSP não pode conter origens externas.');
  assert.equal(csp.includes('*'), false, 'CSP não pode conter curinga (*).');
});

it('CSP desenvolvimento: mantém unsafe-inline em script-src, adiciona wasm-unsafe-eval e worker-src blob:, sem unsafe-eval/origens externas', () => {
  const csp = buildContentSecurityPolicy(true);
  const directives = parseDirectives(csp);

  assert.deepEqual(directives.get('default-src'), ["'self'"]);
  assert.deepEqual(directives.get('script-src'), [
    "'self'",
    "'unsafe-inline'",
    "'wasm-unsafe-eval'",
  ]);
  assert.deepEqual(directives.get('worker-src'), ["'self'", 'blob:']);
  // Dev mantém ws:/wss: do HMR do Vite, como no server.ts auditado de 0bc6cf0;
  // produção (teste acima) trava connect-src exatamente em 'self'.
  assert.deepEqual(directives.get('connect-src'), ["'self'", 'ws:', 'wss:']);
  assert.deepEqual(directives.get('frame-ancestors'), ["'none'"]);
  assert.deepEqual(directives.get('base-uri'), ["'self'"]);
  assert.deepEqual(directives.get('form-action'), ["'self'"]);

  assert.equal(csp.includes("'unsafe-eval'"), false, "CSP de dev não pode conter 'unsafe-eval'.");
  assert.equal(/https?:\/\//i.test(csp), false, 'CSP de dev não pode conter origens externas.');
  assert.equal(csp.includes('*'), false, 'CSP de dev não pode conter curinga (*).');
});

it('Express static MIME: serve arquivos .wasm como application/wasm', () => {
  const mimeApi = express.static.mime as unknown as {
    lookup?: (filePath: string) => string;
    getType?: (filePath: string) => string | null;
  };
  const resolved = mimeApi.lookup
    ? mimeApi.lookup('motor_poc_bg.wasm')
    : mimeApi.getType?.('motor_poc_bg.wasm');

  assert.equal(resolved, 'application/wasm');
});
});
