import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const npm = process.env.npm_execpath;
assert(npm, 'Run this check through npm run test:packed');
const args = process.argv.slice(2);
assert(
  !args.length || (args.length === 2 && args[0] === '--tarball' && args[1]),
  'Usage: npm run test:packed -- [--tarball path/to/package.tgz]',
);
const sourceArchive = args.length ? resolve(args[1]) : null;
const temp = mkdtempSync(join(tmpdir(), 'marionette-storybook-pack-'));
const fixture = join(temp, 'consumer');

function run(args, cwd, capture = false) {
  return execFileSync(process.execPath, [npm, ...args], {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
}

try {
  const packArgs = sourceArchive
    ? [sourceArchive, '--dry-run']
    : ['--workspace', 'package', '--pack-destination', temp];
  const [packed] = JSON.parse(run(['pack', ...packArgs, '--ignore-scripts', '--json'], root, true));
  const expected = JSON.parse(readFileSync(join(root, 'package/package.json'), 'utf8'));
  assert.equal(packed.name, expected.name);
  assert.equal(packed.version, expected.version);

  const archive = join(temp, packed.filename);
  if (sourceArchive) cpSync(sourceArchive, archive);
  const integrity = 'sha512-' + createHash('sha512').update(readFileSync(archive)).digest('base64');
  assert.equal(integrity, packed.integrity, 'Archive bytes do not match npm pack metadata');
  const allowed = /^(?:[\w.-]+\.(?:[cm]?js|d\.[cm]?ts)|LICENSE|README\.md|package\.json)$/;
  for (const file of packed.files) {
    assert(allowed.test(file.path), `Unexpected packed file: ${file.path}`);
  }

  const generated = new Set(['node_modules', 'dist', 'test-results', 'playwright-report', 'package-lock.json']);
  cpSync(join(root, 'example'), fixture, {
    recursive: true,
    filter: path => !generated.has(basename(path)),
  });
  const manifest = join(fixture, 'package.json');
  const consumer = JSON.parse(readFileSync(manifest, 'utf8'));
  consumer.dependencies[packed.name] = `file:../${packed.filename}`;
  writeFileSync(manifest, JSON.stringify(consumer, null, 2) + '\n');

  run(['install', '--no-audit', '--no-fund'], fixture);
  const installLock = JSON.parse(readFileSync(join(fixture, 'package-lock.json'), 'utf8'));
  assert.equal(installLock.packages[`node_modules/${packed.name}`].integrity, packed.integrity);
  execFileSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(packed.name)})`], {
    cwd: fixture,
    stdio: 'inherit',
  });
  execFileSync(process.execPath, [
    join(root, 'node_modules/typescript/bin/tsc'),
    '--strict', '--skipLibCheck', '--noEmit', '--module', 'nodenext',
    '--target', 'es2022', 'types.mts', 'docgen/choice.stories.ts',
  ], { cwd: fixture, stdio: 'inherit' });
  run(['test'], fixture);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
