import { readFile, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const start = '<!-- starter-versions:start -->';
const end = '<!-- starter-versions:end -->';
const header = ['Starter', 'Framework', 'Storybook', 'Vite', 'Marionette', 'HTML', 'npm run check'];

function starterRow(label, manifest) {
  const dev = manifest.devDependencies;
  const deps = manifest.dependencies;
  const versions = [dev?.['storybook-marionette-vite'], dev?.storybook, dev?.vite, deps?.marionette, deps?.['@mnjs/html']];
  if (versions.some(version => typeof version !== 'string' || !version)) {
    throw new Error(`STARTER_DOCS: incomplete ${label} manifest`);
  }
  return [label, ...versions, manifest.scripts?.check ? 'yes' : 'no'];
}

function rows(pinned, checkout) {
  return [header, starterRow('Public archive', pinned), starterRow('Current checkout', checkout)];
}

function block(document) {
  const parts = document.split(start);
  if (parts.length !== 2 || parts[1].split(end).length !== 2) {
    throw new Error('STARTER_DOCS: expected one marked starter version table');
  }
  return parts[1].split(end)[0];
}

function cells(line) {
  return line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim().replaceAll('`', '').trim());
}

function format(expected) {
  const table = [expected[0], expected[0].map(() => '---'), ...expected.slice(1)];
  return '\n' + table.map(row => '| ' + row.map(cell => cell === 'npm run check' ? '`npm run check`' : cell).join(' | ') + ' |').join('\n') + '\n';
}

export function updateStarterTable(document, pinned, checkout) {
  const content = block(document);
  return document.replace(start + content + end, start + format(rows(pinned, checkout)) + end);
}

// A deliberately narrow grammar for the documented, copyable npm install
// commands. Do not execute Markdown or interpret shell substitutions.
function addonCommands(code) {
  return code.replace(/\\\r?\n/g, '').split(/\r?\n/).flatMap(line => {
    const install = line.match(/^\s*npm\s+(?:install|i)\s+(.*)$/);
    if (!install) return [];
    let rest = install[1].trimStart();
    const patches = [];
    while (rest && !rest.startsWith('#')) {
      const token = rest.match(/^(?:"([^"\r\n]*)"|'([^'\r\n]*)'|([^\s"'\x60;|&<>$\\]+))(?=\s|$)/);
      if (!token) throw new Error('STARTER_DOCS: use a simple literal npm install command');
      const arg = token[1] ?? token[2] ?? token[3];
      if (arg.startsWith('-') && !/^(?:--save-dev|--save-exact|--save-prod|-[DE]{1,2})$/.test(arg)) {
        throw new Error('STARTER_DOCS: use literal package arguments and save flags');
      }
      if (arg === '@storybook/addon-mcp' || arg === '@storybook/addon-mcp@') {
        throw new Error('STARTER_DOCS: MCP addon argument requires an explicit version');
      }
      const patch = arg.match(/^@storybook\/addon-mcp@([^\s]+)$/);
      if (patch) patches.push(patch[1]);
      rest = rest.slice(token[0].length).trimStart();
    }
    return patches;
  });
}

function mcpSections(quickstart) {
  const sections = [];
  let inMcp = false;
  let current;
  let fence;
  for (const line of quickstart.split(/\r?\n/)) {
    const marker = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence.marker[0] && marker[1].length >= fence.marker.length && !marker[2].trim()) {
        if (fence.section && /^(?:sh|bash|shell)$/.test(fence.language)) {
          fence.section.commands.push(...addonCommands(fence.lines.join('\n')));
        }
        fence = undefined;
      } else {
        fence.lines.push(line);
      }
      continue;
    }
    if (marker) {
      fence = {marker: marker[1], language: marker[2].trim(), section: current, lines: []};
      continue;
    }
    if (/^##\s+/.test(line)) {
      if (inMcp) break;
      inMcp = /^##\s+Find the story with Storybook MCP\s*$/.test(line);
    } else if (inMcp && /^###\s+/.test(line)) {
      const heading = line.match(/^###\s+Storybook\s+`?v?([\d.]+(?:-[\w.-]+)?)`?\s*$/);
      current = heading ? {patch: heading[1], commands: []} : undefined;
      if (current) sections.push(current);
    }
  }
  return sections;
}

export function checkStarterDocs(compatibility, quickstart, pinned, checkout) {
  const expected = rows(pinned, checkout);
  const actual = block(compatibility).trim().split(/\r?\n/).map(cells);
  const separator = actual.splice(1, 1)[0];
  if (!separator || separator.length !== header.length || !separator.every(cell => /^:?-+:?$/.test(cell)) || JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error('STARTER_DOCS: starter version table does not match pinned archive and checkout manifests; rerun with --write');
  }

  const documented = new Set();
  for (const {patch, commands} of mcpSections(quickstart)) {
    if (commands.length !== 1 || commands[0] !== patch || documented.has(patch)) {
      throw new Error(`STARTER_DOCS: MCP install command must match Storybook ${patch}`);
    }
    documented.add(patch);
  }
  for (const version of new Set([pinned.devDependencies.storybook, checkout.devDependencies.storybook])) {
    if (!documented.has(version)) {
      throw new Error(`STARTER_DOCS: missing MCP install command for starter Storybook ${version}`);
    }
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(import.meta.dirname, '..');
  const args = process.argv.slice(2);
  const manifestPath = args.find(arg => arg !== '--write');
  if (!manifestPath) throw new Error('Usage: node scripts/check-starter-docs.mjs <pinned-package.json> [--write]');
  const pinned = JSON.parse(await readFile(manifestPath, 'utf8'));
  const checkout = JSON.parse(await readFile(resolve(root, 'starter/template/package.json'), 'utf8'));
  const compatibilityPath = resolve(root, 'docs/compatibility.md');
  let compatibility = await readFile(compatibilityPath, 'utf8');
  if (args.includes('--write')) {
    compatibility = updateStarterTable(compatibility, pinned, checkout);
    await writeFile(compatibilityPath, compatibility);
  }
  checkStarterDocs(compatibility, await readFile(resolve(root, 'docs/agent-quickstart.md'), 'utf8'), pinned, checkout);
  console.log('Public and checkout starter documentation matches their manifests.');
}
