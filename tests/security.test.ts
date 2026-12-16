import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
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
});
