import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { executarIngestaoPncp, normalizarEditalPncp, type IngestStore } from "../src/workers/pncpIngestWorker.ts";

describe("Worker de ingestão centralizada PNCP", () => {
  it("normaliza edital e bloqueia link perigoso", () => {
    const item = normalizarEditalPncp({
      numeroControlePNCP: "12345678000199-1-000010/2026",
      ufSigla: "sc",
      esferaNome: "Municipal",
      orgaoEntidade: { razaoSocial: "Prefeitura de Blumenau" },
      objetoCompra: "Sistema de gestão",
      valorTotalEstimado: "150000.5",
      linkSistemaOrigem: "javascript:alert(1)",
      dataPublicacaoPncp: "2026-12-20T10:00:00Z",
    });

    assert.ok(item);
    assert.equal(item.uf, "SC");
    assert.equal(item.esfera, "MUNICIPAL");
    assert.equal(item.valor_estimado, 150000.5);
    assert.equal(item.link_origem, null);
  });

  it("faz retry com backoff em 429, deduplica e atualiza cursor", async () => {
    const estados: string[] = [];
    let cursorSalvo: string | null = null;
    const salvos: string[] = [];
    let chamadas = 0;

    const store: IngestStore = {
      async marcarExecucao(_fonte, status) {
        estados.push(status);
      },
      async salvarCursor(_fonte, cursor) {
        cursorSalvo = cursor;
      },
      async upsertEditais(editais) {
        for (const e of editais) salvos.push(e.numero_controle_pncp);
        return { inseridos: editais.length, atualizados: 0 };
      },
    };

    const res = await executarIngestaoPncp({
      uf: "SC",
      dataInicial: "20261201",
      dataFinal: "20261220",
      maxPaginas: 1,
      baseBackoffMs: 1,
      sleepImpl: async () => {},
      store,
      fetchImpl: async () => {
        chamadas++;
        if (chamadas === 1) {
          return { ok: false, status: 429, json: async () => ({}) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            totalPaginas: 1,
            data: [
              {
                numeroControlePNCP: "999-1-000001/2026",
                ufSigla: "SC",
                orgaoEntidade: { razaoSocial: "Órgão Teste" },
                objetoCompra: "Licitação teste",
                valorTotalEstimado: 1000,
              },
            ],
          }),
        };
      },
    });

    assert.equal(chamadas, 2);
    assert.equal(res.inseridos, 1);
    assert.equal(cursorSalvo, "20261220:pagina=1");
    assert.deepEqual(salvos, ["999-1-000001/2026"]);
    assert.deepEqual(estados, ["running", "ok"]);
  });
});
