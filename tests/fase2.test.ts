import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import http from "node:http";
import { spawn, type ChildProcess } from "node:child_process";
import { mapEsferaPncp, parseIntEnv } from "../server.ts";
import { formatarResumoAderentes, obterConfigAlertaEmail } from "../src/utils/alertaEmail.ts";
import { montarUrlPncp, sanitizarLinkOrigem } from "../src/utils/pncp.ts";

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      if (addr && typeof addr === "object") {
        const port = addr.port;
        srv.close(() => resolve(port));
      } else {
        srv.close(() => reject(new Error("Não foi possível obter porta livre.")));
      }
    });
    srv.on("error", reject);
  });
}

async function waitForHealth(baseUrl: string, timeoutMs = 8000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // aguarda servidor
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Servidor não respondeu em ${baseUrl} dentro de ${timeoutMs}ms.`);
}

describe("Fase 2 — Helpers de ambiente, esfera, URL e e-mail", () => {
  it("parseIntEnv trata string vazia, zero, clamps e inválidos (M-08 / M-12)", () => {
    assert.equal(parseIntEnv("", 17, 0, 23), 17);
    assert.equal(parseIntEnv(undefined, 4200, 0, 15000), 4200);
    assert.equal(parseIntEnv("0", 4200, 0, 15000), 0);
    assert.equal(parseIntEnv("99999", 4200, 0, 15000), 15000);
    assert.equal(parseIntEnv("-5", 2, 1, 8), 1);
    assert.equal(parseIntEnv("abc", 17, 0, 23), 17);
    assert.equal(parseIntEnv("17.8", 10, 0, 23), 17);
  });

  it("mapEsferaPncp evita falsos positivos de substring (M-13)", () => {
    assert.equal(mapEsferaPncp(undefined, "UNIÃO DOS PALMARES"), "NAO_INFORMADO");
    assert.equal(mapEsferaPncp(undefined, "PREFEITURA MUNICIPAL DE UNIÃO DOS PALMARES"), "MUNICIPAL");
    assert.equal(mapEsferaPncp(undefined, "MINISTÉRIO DA SAÚDE"), "FEDERAL");
    assert.equal(mapEsferaPncp(undefined, "SECRETARIA DE ESTADO DA FAZENDA"), "ESTADUAL");
    assert.equal(mapEsferaPncp("F", "Qualquer coisa"), "FEDERAL");
    assert.equal(mapEsferaPncp("M", "Qualquer coisa"), "MUNICIPAL");
  });

  it("sanitizarLinkOrigem exige https e rejeita credenciais embutidas (M-16)", () => {
    assert.equal(sanitizarLinkOrigem("http://pncp.gov.br/edital"), null);
    assert.equal(sanitizarLinkOrigem("https://user:pass@pncp.gov.br/edital"), null);
    assert.equal(sanitizarLinkOrigem("javascript:alert(1)"), null);
    assert.equal(
      sanitizarLinkOrigem("https://pncp.gov.br/app/editais/46374500000194/2026/142"),
      "https://pncp.gov.br/app/editais/46374500000194/2026/142"
    );
  });

  it("montarUrlPncp rejeita CNPJ malformatado, sequencial zero e ano inválido (M-16)", () => {
    assert.equal(
      montarUrlPncp("46.374.500/0001-94-1-000142/2026"),
      "https://pncp.gov.br/app/editais/46374500000194/2026/142"
    );
    assert.equal(montarUrlPncp("46.3745.00/0001-94-1-000142/2026"), null);
    assert.equal(montarUrlPncp("46374500000194-1-000000/2026"), null);
    assert.equal(montarUrlPncp("46374500000194-1-000001/1999"), null);
  });

  it("obterConfigAlertaEmail valida sintaxe e formatarResumoAderentes limpa CRLF e formata zero (M-15)", () => {
    assert.equal(
      obterConfigAlertaEmail({ RESEND_API_KEY: "re_test", ALERT_EMAIL_FROM: "invalido", ALERT_EMAIL_TO: "ok@ex.com" }),
      null
    );
    assert.equal(
      obterConfigAlertaEmail({ RESEND_API_KEY: "re_test", ALERT_EMAIL_FROM: "a@b.com", ALERT_EMAIL_TO: "ruim" }),
      null
    );
    assert.ok(
      obterConfigAlertaEmail({ RESEND_API_KEY: "re_test", ALERT_EMAIL_FROM: "a@b.com", ALERT_EMAIL_TO: "c@d.com" })
    );

    const resumo = formatarResumoAderentes(
      [{ orgao: "Órgão Teste", objeto_resumido: "Software", valor_estimado: 0 }],
      "ctx\r\ninjetado",
      1
    );
    assert.equal(resumo.assunto.includes("\r"), false);
    assert.equal(resumo.assunto.includes("\n"), false);
    assert.match(resumo.texto, /R\$ 0,00 \(Não informado\)/);
  });
});

describe("Fase 2 — Segurança HTTP e validação de rotas", () => {
  const TOKEN = "test-token-fase2-seguro-abcdef123456";
  let port = 0;
  let baseUrl = "";
  let proc: ChildProcess | null = null;

  before(async () => {
    port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}`;
    proc = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
      env: {
        ...process.env,
        PORT: String(port),
        HOST: "127.0.0.1",
        NODE_ENV: "production",
        API_ACCESS_TOKEN: TOKEN,
        GEMINI_API_KEY: "fake-key-for-validation-tests",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    await waitForHealth(baseUrl);
  });

  after(() => {
    if (proc && !proc.killed) {
      proc.kill("SIGTERM");
    }
  });

  it("remove headers legados/vazamento e aplica HSTS em produção (M-04)", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("x-xss-protection"), null);
    assert.match(res.headers.get("strict-transport-security") || "", /max-age=31536000/);
  });

  it("aceita Authorization: bearer em minúsculo e rejeita rota /api desconhecida com JSON 404 (M-05 / M-11)", async () => {
    const res = await fetch(`${baseUrl}/api/rota-que-nao-existe`, {
      headers: { Authorization: `bearer ${TOKEN}` },
    });
    assert.equal(res.status, 404);
    assert.match(res.headers.get("content-type") || "", /application\/json/);
  });

  it("rejeita header Host IPv6 malformado com 403 (M-03)", async () => {
    const status = await new Promise<number>((resolve, reject) => {
      const req = http.request(
        {
          host: "127.0.0.1",
          port,
          path: "/api/health",
          method: "GET",
          headers: { Host: "[::1" },
        },
        (res) => {
          res.resume();
          resolve(res.statusCode ?? 0);
        }
      );
      req.on("error", reject);
      req.end();
    });
    assert.equal(status, 403);
  });

  it("POST /api/pncp/buscar valida UF, calendário real, faixa máxima e inteiros (M-06)", async () => {
    const casos = [
      { uf: "XX" },
      { dataInicial: "20260230", dataFinal: "20260301" },
      { dataInicial: "20240101", dataFinal: "20260101" },
      { pagina: 1.5 },
      { codigoModalidadeContratacao: -1 },
      { tamanhoPagina: 100 },
    ];
    for (const payload of casos) {
      const res = await fetch(`${baseUrl}/api/pncp/buscar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-token": TOKEN,
        },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 400, `Esperado 400 para ${JSON.stringify(payload)}, recebeu ${res.status}`);
    }
  });
});
