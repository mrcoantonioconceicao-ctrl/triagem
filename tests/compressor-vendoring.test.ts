import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const BASE_DIR = path.resolve(process.cwd(), 'public/compressor');

interface ExpectedArtifact {
  relPath: string;
  sizeBytes: number;
  sha256?: string;
  checkManifestReady?: boolean;
}

const EXPECTED_ARTIFACTS: ExpectedArtifact[] = [
  {
    relPath: 'compressor-widget.js',
    sizeBytes: 322279,
  },
  {
    relPath: 'wasm/motor_poc_bg.wasm',
    sizeBytes: 739999,
    sha256: '34d356cc24f04c60e75a54bd12788b6fcf6bd322400a6681ba6cf6ccf150766a',
  },
  {
    relPath: 'wasm/motor_poc.js',
    sizeBytes: 14015,
    sha256: '8c270a48b4693a342efb2e907ceaead24e0c3a6eaa85cbd2edc5dba4407ce31b',
  },
  {
    relPath: 'wasm/niche-v1.dict',
    sizeBytes: 32768,
    sha256: '6f71589c1da9b68f0165543116f39551f72602c04d94657967d62fb4c148bb09',
  },
  {
    relPath: 'wasm/manifest.json',
    sizeBytes: 822,
    checkManifestReady: true,
  },
];

test('vendoring: ORIGEM.md existe e documenta commit auditado e84bf9a', () => {
  const origemPath = path.join(BASE_DIR, 'ORIGEM.md');
  assert.equal(fs.existsSync(origemPath), true, 'Arquivo public/compressor/ORIGEM.md ausente.');
  const content = fs.readFileSync(origemPath, 'utf-8');
  assert.match(content, /e84bf9a/, 'ORIGEM.md deve registrar o commit auditado e84bf9a.');
  assert.match(
    content,
    /34d356cc24f04c60e75a54bd12788b6fcf6bd322400a6681ba6cf6ccf150766a/,
    'ORIGEM.md deve registrar o SHA-256 de motor_poc_bg.wasm.'
  );
});

for (const artifact of EXPECTED_ARTIFACTS) {
  test(`vendoring: integridade de public/compressor/${artifact.relPath}`, () => {
    const filePath = path.join(BASE_DIR, artifact.relPath);
    assert.equal(
      fs.existsSync(filePath),
      true,
      `Artefato ausente: public/compressor/${artifact.relPath} (esperado ${artifact.sizeBytes} B${artifact.sha256 ? `, SHA-256 ${artifact.sha256}` : ''}).`
    );

    const bytes = fs.readFileSync(filePath);
    assert.equal(
      bytes.byteLength,
      artifact.sizeBytes,
      `Tamanho divergente em public/compressor/${artifact.relPath}: obtido ${bytes.byteLength} B, esperado ${artifact.sizeBytes} B.`
    );

    if (artifact.sha256) {
      const digest = crypto.createHash('sha256').update(bytes).digest('hex');
      assert.equal(
        digest,
        artifact.sha256,
        `SHA-256 divergente em public/compressor/${artifact.relPath}: obtido ${digest}, esperado ${artifact.sha256}.`
      );
    }

    if (artifact.checkManifestReady) {
      const manifest = JSON.parse(bytes.toString('utf-8')) as { status?: string };
      assert.equal(
        manifest.status,
        'ready',
        `manifest.json com status inesperado em public/compressor/${artifact.relPath}: ${String(manifest.status)}`
      );
    }
  });
}
