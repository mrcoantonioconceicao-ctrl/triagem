# Origem dos Artefatos do Compressor (Vendoring)

- **Repositório de origem:** `compressor` (mesmo proprietário, pacote npm preparado e **não publicado** — não instalar via registro)
- **Commit auditado:** `e84bf9a`
- **Status neste ambiente:** **PENDENTE** — o repositório `compressor` não está acessível neste container de build. **Nenhum artefato foi fabricado, simulado ou substituído.** Os arquivos binários reais precisam ser copiados byte a byte de `compressor` para este diretório.
- **Formato de montagem:** script único com Shadow DOM exposto em `window.CompressorWidget.mount(seletor, opcoes)`
- **Motor:** Rust/WASM (`zstd`) em dois modos (`v3` rápido padrão, `v3` forte), dicionário de nicho automático até 64 KiB, `CLD1 v2` inspecionável, leitura `v1`/`v2`/`v3`, SHA-256 embutido verificado na descompressão, zero rede e zero telemetria.

## Arquivos Esperados, Tamanhos e SHA-256

| Caminho em `public/compressor/` | Origem em `compressor` | Tamanho (bytes) | SHA-256 esperado | Status atual |
| :--- | :--- | ---: | :--- | :--- |
| `compressor-widget.js` | `dist-embed/compressor-widget.js` | 322.279 | *Não informado no pedido — registrar hash real ao copiar do commit `e84bf9a`* | PENDENTE |
| `wasm/motor_poc_bg.wasm` | `dist-embed/wasm/motor_poc_bg.wasm` | 739.999 | `34d356cc24f04c60e75a54bd12788b6fcf6bd322400a6681ba6cf6ccf150766a` | PENDENTE |
| `wasm/motor_poc.js` | `dist-embed/wasm/motor_poc.js` | 14.015 | `8c270a48b4693a342efb2e907ceaead24e0c3a6eaa85cbd2edc5dba4407ce31b` | PENDENTE |
| `wasm/niche-v1.dict` | `dist-embed/wasm/niche-v1.dict` | 32.768 | `6f71589c1da9b68f0165543116f39551f72602c04d94657967d62fb4c148bb09` | PENDENTE |
| `wasm/manifest.json` | `dist-embed/wasm/manifest.json` | 822 | *Não informado no pedido — confirmar `status: "ready"` e registrar hash real ao copiar* | PENDENTE |

**Total esperado:** 1.109.883 bytes (~1,06 MiB / ~1,1 MB), carregados exclusivamente sob demanda quando a seção **4. Arquivo verificável (.cljson)** é aberta ou entra na viewport.

## Procedimento de Cópia / Atualização

1. No ambiente com acesso aos dois repositórios, copie os 5 arquivos do commit auditado do `compressor` **byte a byte**, sem recompilar, sem reminificar e sem editar:
   ```bash
   mkdir -p public/compressor/wasm
   cp ../compressor/dist-embed/compressor-widget.js public/compressor/compressor-widget.js
   cp ../compressor/dist-embed/wasm/motor_poc_bg.wasm public/compressor/wasm/motor_poc_bg.wasm
   cp ../compressor/dist-embed/wasm/motor_poc.js public/compressor/wasm/motor_poc.js
   cp ../compressor/dist-embed/wasm/niche-v1.dict public/compressor/wasm/niche-v1.dict
   cp ../compressor/dist-embed/wasm/manifest.json public/compressor/wasm/manifest.json
   ```
2. Recalcule os tamanhos e hashes SHA-256:
   ```bash
   sha256sum public/compressor/compressor-widget.js public/compressor/wasm/*
   ```
3. Atualize a tabela acima (commit, tamanhos e SHA-256, incluindo os hashes finais de `compressor-widget.js` e `wasm/manifest.json`) e fixe os hashes ausentes em `tests/compressor-vendoring.test.ts`.
4. Execute a verificação completa:
   ```bash
   npm test
   npm run lint
   npm run build
   ```
5. Confirme que `dist/compressor/` contém todos os 5 arquivos + `ORIGEM.md` após o build.
