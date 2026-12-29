#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const local = args[0] === '--local';
if (local) args.shift();
const [destination, flag] = args;
if (!destination || destination.startsWith('-') || args.length > 2 || (flag && flag !== '--ts')) {
  console.error('Usage: create-marionette-storybook <new-directory> [--ts]');
  process.exit(1);
}
const ts = flag === '--ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const target = resolve(process.env.INIT_CWD ?? process.cwd(), destination);
const npmCli = process.env.npm_execpath;
if (!npmCli) {
  console.error('Run this starter with npx or npm run create:starter.');
  process.exit(1);
}
function runNpm(args, cwd, capture = false) {
  return execFileSync(process.execPath, [npmCli, ...args], {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
}

// mkdir is also the exclusive claim on the destination; never overwrite a project.
try {
  mkdirSync(target);
} catch (error) {
  console.error(error.code === 'EEXIST' ? `Destination already exists: ${target}` : error.message);
  process.exit(1);
}
// Leave a generated project in place if npm install fails.
const template = join(root, 'starter', 'template');
try {
  cpSync(template, target, {
    recursive: true,
    filter: path => !ts || path !== join(template, 'src'),
  });
  // npm renames .gitignore inside downloaded archives.
  renameSync(join(target, '_gitignore'), join(target, '.gitignore'));
  const manifestPath = join(target, 'package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (ts) {
    cpSync(join(root, 'starter', 'typescript'), target, { recursive: true });
    manifest.devDependencies.typescript = '6.0.3';
    manifest.scripts.typecheck = 'tsc --noEmit';
    manifest.scripts.check = 'npm run typecheck && ' + manifest.scripts.check;
  }
  if (local) {
    const vendor = join(target, 'vendor');
    mkdirSync(vendor);
    // npm 11 returns an array, npm 12 an object keyed by package name.
    const [packed] = Object.values(JSON.parse(runNpm([
      'pack', '--workspace', 'package', '--ignore-scripts', '--json',
      '--pack-destination', vendor,
    ], root, true)));
    manifest.devDependencies[packed.name] = `file:vendor/${packed.filename}`;
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  runNpm(['install', '--prefix', target, '--no-audit', '--no-fund'], target);
} catch (error) {
  console.error(`Starter setup did not finish: ${error.message}`);
  console.error(`Review the files in ${target} before retrying in a new directory.`);
  process.exit(1);
}
console.log(`Starter ready in ${target}. Run npm run storybook there.`);
