import assert from 'node:assert/strict';
import express from 'express';
import test from 'node:test';
import { buildContentSecurityPolicy } from '../server.ts';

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

test('CSP produção: diretivas finais exatas com wasm-unsafe-eval e worker-src blob:, sem unsafe-inline/unsafe-eval/origens externas', () => {
  const csp = buildContentSecurityPolicy(false);
  const directives = parseDirectives(csp);

  assert.deepEqual(directives.get('default-src'), ["'self'"]);
  assert.deepEqual(directives.get('script-src'), ["'self'", "'wasm-unsafe-eval'"]);
  assert.deepEqual(directives.get('worker-src'), ["'self'", 'blob:']);
  assert.deepEqual(directives.get('connect-src'), ["'self'"]);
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

test('CSP desenvolvimento: mantém unsafe-inline em script-src, adiciona wasm-unsafe-eval e worker-src blob:, sem unsafe-eval/origens externas', () => {
  const csp = buildContentSecurityPolicy(true);
  const directives = parseDirectives(csp);

  assert.deepEqual(directives.get('default-src'), ["'self'"]);
  assert.deepEqual(directives.get('script-src'), [
    "'self'",
    "'unsafe-inline'",
    "'wasm-unsafe-eval'",
  ]);
  assert.deepEqual(directives.get('worker-src'), ["'self'", 'blob:']);
  assert.deepEqual(directives.get('connect-src'), ["'self'"]);
  assert.deepEqual(directives.get('base-uri'), ["'self'"]);
  assert.deepEqual(directives.get('form-action'), ["'self'"]);

  assert.equal(csp.includes("'unsafe-eval'"), false, "CSP de dev não pode conter 'unsafe-eval'.");
  assert.equal(/https?:\/\//i.test(csp), false, 'CSP de dev não pode conter origens externas.');
  assert.equal(csp.includes('*'), false, 'CSP de dev não pode conter curinga (*).');
});

test('Express static MIME: serve arquivos .wasm como application/wasm', () => {
  const mimeApi = express.static.mime as unknown as {
    lookup?: (filePath: string) => string;
    getType?: (filePath: string) => string | null;
  };
  const resolved = mimeApi.lookup
    ? mimeApi.lookup('motor_poc_bg.wasm')
    : mimeApi.getType?.('motor_poc_bg.wasm');

  assert.equal(resolved, 'application/wasm');
});
