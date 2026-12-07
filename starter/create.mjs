import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [destination, ...extra] = process.argv.slice(2);
if (!destination || extra.length || destination.startsWith('-')) {
  console.error('Usage: node starter/create.mjs <new-directory>');
  process.exit(1);
}

const root = fileURLToPath(new URL('../', import.meta.url));
const target = resolve(destination);
const npmCli = process.env.npm_execpath;
const npm = npmCli ? process.execPath : 'npm';
function runNpm(args, cwd, capture = false) {
  return execFileSync(npm, npmCli ? [npmCli, ...args] : args, {
    cwd,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
}

// Never overwrite a project. Leave a generated project in place if npm install fails.
mkdirSync(target);
const vendor = join(target, 'vendor');
try {
  cpSync(join(root, 'starter', 'template'), target, { recursive: true });
  mkdirSync(vendor);
  const [packed] = JSON.parse(runNpm([
    'pack', '--workspace', 'package', '--ignore-scripts', '--json',
    '--pack-destination', vendor,
  ], root, true));
  const manifestPath = join(target, 'package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.devDependencies[packed.name] = `file:vendor/${packed.filename}`;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  runNpm(['install', '--no-audit', '--no-fund'], target);
} catch (error) {
  console.error(`Starter setup did not finish: ${error.message}`);
  console.error(`Review the files in ${target} before retrying in a new directory.`);
  process.exit(1);
}
console.log(`Starter ready in ${target}. Run npm run storybook there.`);
