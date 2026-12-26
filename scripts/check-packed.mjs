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
  !args.length || (args.length === 4 && args[0] === '--tarball' && args[1] &&
    args[2] === '--integrity' && /^sha512-[A-Za-z0-9+/]{86}==$/.test(args[3])),
  'Usage: npm run test:packed -- [--tarball path/to/package.tgz --integrity sha512-…]',
);
const sourceArchive = args.length ? resolve(process.env.INIT_CWD ?? process.cwd(), args[1]) : null;
const temp = mkdtempSync(join(tmpdir(), 'marionette-storybook-pack-'));
const fixture = join(temp, 'consumer');

function run(args, cwd, capture = false) {
  return execFileSync(process.execPath, [npm, ...args], {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
}

// The default uses the consumer's committed dependency versions. Keep this
// second pin set in sync with the compatibility table and packed CI job.
const profile = process.env.STORYBOOK_CONSUMER_PROFILE ?? 'baseline';
const current = {
  '@storybook/addon-docs': '11.1.0',
  '@storybook/addon-mcp': '11.1.0',
  '@storybook/addon-vitest': '11.1.0',
  '@storybook/html': '11.1.0',
  '@storybook/html-vite': '11.1.0',
  storybook: '11.1.0',
  vite: '8.4.6',
};
try {
  assert(['baseline', 'current'].includes(profile), `Unknown consumer profile: ${profile}`);
  const expectedIntegrity = args[3];
  if (sourceArchive) {
    const sourceIntegrity = 'sha512-' + createHash('sha512').update(readFileSync(sourceArchive)).digest('base64');
    assert.equal(sourceIntegrity, expectedIntegrity, 'Archive bytes do not match the expected release integrity');
  }
  const packArgs = sourceArchive
    ? [sourceArchive, '--dry-run']
    : ['--workspace', 'package', '--pack-destination', temp];
  // npm 11 returns an array, npm 12 an object keyed by package name.
  const [packed] = Object.values(JSON.parse(run(['pack', ...packArgs, '--ignore-scripts', '--json'], root, true)));
  const expected = JSON.parse(readFileSync(join(root, 'package/package.json'), 'utf8'));
  assert.equal(packed.name, expected.name);
  assert.equal(packed.version, expected.version);

  const archive = join(temp, packed.filename);
  if (sourceArchive) cpSync(sourceArchive, archive);
  const integrity = 'sha512-' + createHash('sha512').update(readFileSync(archive)).digest('base64');
  assert.equal(integrity, expectedIntegrity ?? packed.integrity, 'Packed bytes do not match the expected integrity');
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
  // Use the revision installed by CI for both the Playwright suite and Vitest.
  consumer.devDependencies.playwright = consumer.devDependencies['@playwright/test'];
  consumer.dependencies[packed.name] = `file:../${packed.filename}`;
  const checkedDependencies = [
    'storybook', '@storybook/html-vite', '@storybook/html', '@storybook/addon-docs',
    '@storybook/addon-mcp', '@storybook/addon-vitest', 'vite', 'playwright',
    'marionette', '@mnjs/data', '@mnjs/html',
  ];
  function installConsumer(label) {
    // Data accepts newer Utils releases. Keep its peer aligned with Marionette's exact dependency.
    consumer.dependencies['@mnjs/utils'] = consumer.dependencies.marionette;
    console.log(`Packed consumer (${label}): Node ${process.versions.node}, Storybook ${consumer.devDependencies.storybook}, Vite ${consumer.devDependencies.vite}, Marionette ${consumer.dependencies.marionette}`);
    writeFileSync(manifest, JSON.stringify(consumer, null, 2) + '\n');
    run(['install', '--strict-peer-deps', '--no-audit', '--no-fund'], fixture);
    const lock = JSON.parse(readFileSync(join(fixture, 'package-lock.json'), 'utf8'));
    for (const name of checkedDependencies) {
      assert.equal(lock.packages[`node_modules/${name}`].version, consumer.devDependencies[name] ?? consumer.dependencies[name], name);
    }
    // Marionette pins both transitive packages to its own release.
    for (const name of ['@mnjs/radio', '@mnjs/utils']) {
      assert.equal(lock.packages[`node_modules/${name}`].version, consumer.dependencies.marionette, name);
    }
    assert.equal(lock.packages[`node_modules/${packed.name}`].integrity, integrity);
  }

  installConsumer('baseline');
  if (profile === 'current') {
    // Upgrade an already-installed consumer in place, including its lockfile.
    Object.assign(consumer.devDependencies, current);
    Object.assign(consumer.dependencies, { marionette: '5.3.0', '@mnjs/data': '5.3.0', '@mnjs/html': '2.0.0' });
    installConsumer('current, upgraded from baseline');
  }
  const packageContract = `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    const name = ${JSON.stringify(packed.name)};
    const framework = await import(name);
    const preview = await import(name + '/preview.js');
    const manifest = createRequire(import.meta.url)(name + '/package.json');
    assert.equal(manifest.engines?.node, '>=24.15.0');
    assert.equal(typeof preview.definePreview, 'function');
    assert.equal(preview.definePreview, framework.definePreview);
  `;
  execFileSync(process.execPath, ['--input-type=module', '-e', packageContract], {
    cwd: fixture,
    stdio: 'inherit',
  });
  execFileSync(process.execPath, [
    join(root, 'node_modules/typescript/bin/tsc'),
    '--strict', '--skipLibCheck', '--noEmit', '--module', 'nodenext',
    '--target', 'es2022', 'types.mts', 'docgen/choice.stories.ts',
  ], { cwd: fixture, stdio: 'inherit' });
  run(['test'], fixture);
  if (profile === 'current') {
    // A consumer that does not opt into docgen can use another compiler major.
    run(['install', 'typescript@7.0.2', '--dry-run', '--ignore-scripts', '--no-audit', '--no-fund'], fixture);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
