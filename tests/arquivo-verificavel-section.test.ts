import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  COMPRESSOR_MOUNT_OPTIONS,
  COMPRESSOR_MOUNT_SELECTOR,
  COMPRESSOR_SCRIPT_URL,
  loadAndMountCompressorWidget,
  type CompressorMountOptions,
  type LoaderDocumentLike,
  type LoaderWindowLike,
} from '../src/components/ArquivoVerificavelSection.tsx';

class FakeScriptElement {
  src = '';
  async = false;
  removed = false;
  private listeners = new Map<string, Array<() => void>>();

  addEventListener(event: string, cb: () => void) {
    const list = this.listeners.get(event) ?? [];
    list.push(cb);
    this.listeners.set(event, list);
  }

  emit(event: string) {
    for (const cb of this.listeners.get(event) ?? []) {
      cb();
    }
  }

  remove() {
    this.removed = true;
  }
}

function createFakeDom() {
  const scripts: FakeScriptElement[] = [];
  const doc: LoaderDocumentLike = {
    querySelector(selector: string) {
      const match = scripts.find((s) => selector === `script[src="${s.src}"]`);
      return (match ?? null) as unknown as HTMLScriptElement | null;
    },
    createElement() {
      return new FakeScriptElement() as unknown as HTMLScriptElement;
    },
    head: {
      appendChild(node: Node) {
        scripts.push(node as unknown as FakeScriptElement);
        return node;
      },
    },
  };
  return { doc, scripts };
}

test('seção 4: código do componente faz montagem preguiçosa via IntersectionObserver/clique e sem script estático em index.html', () => {
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
  assert.equal(
    indexHtml.includes('compressor-widget.js'),
    false,
    'index.html não pode carregar compressor-widget.js na abertura inicial.'
  );

  const componentSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ArquivoVerificavelSection.tsx'),
    'utf-8'
  );
  assert.match(componentSrc, /IntersectionObserver/, 'Seção deve observar entrada na viewport.');
  assert.match(componentSrc, /Abrir widget \(\.cljson\)/, 'Seção deve permitir abertura explícita.');
  assert.match(componentSrc, /aria-labelledby="arquivo-verificavel-heading"/);
});

test('seção 4: opções passadas ao CompressorWidget.mount usam exclusivamente URLs mesma-origem em /compressor/wasm/', async () => {
  const { doc, scripts } = createFakeDom();
  const win: LoaderWindowLike = {};

  assert.equal(scripts.length, 0, 'Nenhum script deve existir antes da chamada de montagem.');

  const mountCalls: Array<{ selector: string; options: CompressorMountOptions }> = [];
  const pending = loadAndMountCompressorWidget({ doc, win });

  assert.equal(scripts.length, 1, 'Deve injetar exatamente 1 script sob demanda.');
  assert.equal(scripts[0].src, COMPRESSOR_SCRIPT_URL);
  assert.equal(scripts[0].async, true);

  win.CompressorWidget = {
    mount(selector, options) {
      mountCalls.push({ selector, options });
    },
  };
  scripts[0].emit('load');

  const result = await pending;
  assert.equal(result.ok, true);
  assert.equal(mountCalls.length, 1);
  assert.equal(mountCalls[0].selector, COMPRESSOR_MOUNT_SELECTOR);
  assert.deepEqual(mountCalls[0].options, COMPRESSOR_MOUNT_OPTIONS);

  // LR-04: a API real do widget lê tema/idioma (não theme/locale).
  assert.equal(mountCalls[0].options.tema, 'escuro');
  assert.equal(mountCalls[0].options.idioma, 'pt-BR');
  assert.equal('theme' in mountCalls[0].options, false);
  assert.equal('locale' in mountCalls[0].options, false);

  for (const key of ['wasmUrl', 'wasmGlueUrl', 'dictUrl'] as const) {
    const val = mountCalls[0].options[key];
    assert.equal(val.startsWith('/compressor/wasm/'), true, `${key} deve apontar para /compressor/wasm/.`);
    assert.equal(/^https?:\/\//i.test(val), false, `${key} deve ser mesma origem.`);
  }
});

test('seção 4: erro orientado quando o script falha ao carregar (sem fallback silencioso e com caminho CLD1 v2)', async () => {
  const { doc, scripts } = createFakeDom();
  const win: LoaderWindowLike = {};

  const pending = loadAndMountCompressorWidget({ doc, win });
  assert.equal(scripts.length, 1);
  scripts[0].emit('error');

  const result = await pending;
  assert.equal(result.ok, false);
  assert.equal(scripts[0].removed, true, 'Script com falha deve ser removido para permitir nova tentativa.');
  assert.match(result.erro ?? '', /\/compressor\/compressor-widget\.js/);
  assert.match(result.erro ?? '', /CLD1 v2/);
  assert.match(result.erro ?? '', /Sem fallback silencioso/);
});

test('seção 4: erro orientado quando window.CompressorWidget.mount lança erro de WASM/CSP', async () => {
  const { doc, scripts } = createFakeDom();
  const win: LoaderWindowLike = {};

  const pending = loadAndMountCompressorWidget({ doc, win });
  win.CompressorWidget = {
    mount() {
      throw new Error('CompileError: WebAssembly.instantiate() blocked by CSP');
    },
  };
  scripts[0].emit('load');

  const result = await pending;
  assert.equal(result.ok, false);
  assert.match(result.erro ?? '', /WebAssembly/);
  assert.match(result.erro ?? '', /application\/wasm/);
  assert.match(result.erro ?? '', /CLD1 v2/);
  assert.match(result.erro ?? '', /Sem fallback silencioso/);
});
