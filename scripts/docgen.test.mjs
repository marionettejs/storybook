import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

import ts from 'typescript';
import { createDocgenProvider, extractDocgen, inferArgTypes } from '../package/docgen-worker.js';
import { experimental_storyDocsProvider } from '../package/story-docs-preset.js';

test('only object-shaped arguments can contribute Controls', t => {
  const dir = mkdtempSync(join(tmpdir(), 'marionette-args-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'args.ts');
  writeFileSync(file, `
    enum Choice { Quiet = 'quiet', Strong = 'strong' }
    declare function booleanArg(args: boolean): void;
    declare function literalArg(args: 'quiet' | 'strong'): void;
    declare function scalarUnion(args: string | number): void;
    declare function enumArg(args: Choice): void;
    declare function arrayArg(args: readonly string[]): void;
    declare function tupleArg(args: [string, number]): void;
    declare function mixedArg(args: { title: string } | string[]): void;
    declare function genericArg<T extends { title: string }>(args: T): void;
    declare function nullableGeneric<T extends { title: string } | null | undefined>(args: T): void;
    declare function nullableScalar<T extends boolean | null>(args: T): void;
    declare function genericScalar<T extends boolean | 'quiet'>(args: T): void;
    declare function genericArray<T extends readonly string[]>(args: T): void;
    declare function unconstrained<T>(args: T): void;
    declare function recordArg(args: { title: string; enabled: boolean; tone?: 'quiet' | 'strong' }): void;
    declare function unionArg(args: { title: string } | { title: string; enabled: boolean }): void;
    declare function intersectionArg(args: { title: string } & { enabled: boolean }): void;
    declare function genericIntersection<T>(args: T & { heading: string }): void;
    declare function genericUnion<T>(args: T | { heading: string }): void;
    declare function intersectArray<T extends readonly string[]>(args: T & { heading: string }): void;
    declare function intersectTuple<T extends [string, number]>(args: T & { heading: string }): void;
    declare function intersectCallable<T extends () => void>(args: T & { heading: string }): void;
    declare function intersectScalar<T extends string>(args: T & { heading: string }): void;
  `);
  const program = ts.createProgram([file], { strict: true, types: [] });
  const source = program.getSourceFile(file);
  const checker = program.getTypeChecker();
  const controls = Object.fromEntries(source.statements.filter(ts.isFunctionDeclaration).map(declaration => [
    declaration.name.text,
    inferArgTypes(checker, checker.getSignatureFromDeclaration(declaration), declaration),
  ]));
  for (const name of ['booleanArg', 'literalArg', 'scalarUnion', 'enumArg', 'arrayArg', 'tupleArg', 'mixedArg', 'genericScalar', 'nullableScalar', 'genericArray', 'unconstrained', 'genericUnion', 'intersectArray', 'intersectTuple', 'intersectCallable', 'intersectScalar']) {
    assert.deepEqual(controls[name], {}, name);
  }
  assert.deepEqual(Object.keys(controls.genericArg), ['title']);
  assert.deepEqual(Object.keys(controls.nullableGeneric), ['title']);
  assert.equal(controls.recordArg.enabled.type.name, 'boolean');
  assert.deepEqual(controls.recordArg.tone.type.value, ['quiet', 'strong']);
  assert.deepEqual(Object.keys(controls.unionArg), ['title']);
  assert.deepEqual(Object.keys(controls.intersectionArg), ['title', 'enabled']);
  assert.deepEqual(Object.keys(controls.genericIntersection), ['heading']);
});

test('docgen describes explicit constructors on class declarations and expressions, not inherited constructors', t => {
  const dir = mkdtempSync(join(tmpdir(), 'marionette-docgen-class-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'components.ts'), `
    class View { constructor(args: { el: HTMLElement }) {} }
    interface Args {
      /** Visible card title. */
      heading: string;
    }
    /** A declared card. */
    export class DeclaredCard extends View {
      constructor(args: Args) { super({ el: document.body }); }
    }
    /** An assigned card. */
    export const Card = class extends View {
      constructor(args: Args) { super({ el: document.body }); }
    };
    export class BaseOnly extends View {}
  `);
  function extract(component) {
    const importPath = `./${component}.stories.ts`;
    writeFileSync(join(dir, importPath), `
      import { ${component} } from './components.js';
      export default { title: 'Card', component: ${component} };
      export const Default = {};
    `);
    return extractDocgen({ entry: { type: 'story', importPath, title: 'Card', id: 'card--default' }, detail: 'enhanced' }, dir);
  }
  for (const [component, description] of [['DeclaredCard', 'A declared card.'], ['Card', 'An assigned card.']]) {
    const result = extract(component);
    assert.equal(result?.description, description);
    assert.deepEqual(Object.keys(result?.argTypes ?? {}), ['heading']);
    assert.equal(result.argTypes.heading.type.name, 'string');
    assert.equal(result.argTypes.heading.description, 'Visible card title.');
  }
  assert.equal(extract('BaseOnly'), undefined);
});

function options(docgen) {
  return { presets: { apply: async key => key === 'framework'
    ? { options: { docgen } }
    : { docgenServer: true, componentsManifest: true } } };
}

test('docgen is opt-in and checks the optional peer before loading the compiler', async t => {
  const preset = new URL('../package/docgen-preset.js', import.meta.url);
  for (const [version, enabled] of [[null, false], ['5.9.3', false], ['6.0.2', false], ['6.0.3-rc.1', false], ['6.0.3', true], ['6.1.0', true], ['7.0.0', false]]) {
    const dir = mkdtempSync(join(tmpdir(), 'marionette-docgen-peer-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const file = join(dir, 'preset.mjs');
    copyFileSync(preset, file);
    if (version) {
      const pkg = join(dir, 'node_modules', 'typescript');
      mkdirSync(pkg, { recursive: true });
      writeFileSync(join(pkg, 'package.json'), JSON.stringify({ version, main: 'index.js' }));
      writeFileSync(join(pkg, 'index.js'), 'throw new Error("Do not load the compiler during preset discovery");');
    }
    const { isDocgenProviderEnabled, features, experimental_docgenProvider, experimental_manifests } = await import(pathToFileURL(file));
    assert.equal(await isDocgenProviderEnabled(undefined, options()), false);
    assert.equal(await isDocgenProviderEnabled(undefined, options(false)), false);
    assert.deepEqual(await experimental_docgenProvider([], options()), []);
    assert.deepEqual(await experimental_manifests({}, options()), {});
    if (enabled) {
      assert.deepEqual(await features({}, options(true)), { docgenServer: true, componentsManifest: true });
      assert.equal((await experimental_docgenProvider([], options(true))).length, 1);
    } else {
      await assert.rejects(isDocgenProviderEnabled(undefined, options(true)), /needs TypeScript \^6\.0\.3/);
    }
  }
});

const choice = {
  entry: { type: 'story', id: 'examples-typed-choice--default', importPath: './example/docgen/choice.stories.ts' },
  detail: 'enhanced',
};
const missing = { entry: { type: 'story', id: 'missing--default', importPath: './missing.stories.ts' } };

test('story docs leave the downstream provider untouched unless enabled', async () => {
  const next = { extract: async () => undefined };
  assert.equal(await experimental_storyDocsProvider(next, options()), next);
  assert.equal(await experimental_storyDocsProvider(next, options(false)), next);
});

for (const [name, provider] of [
  ['docgen', next => createDocgenProvider()(next)],
  ['story docs', async next => {
    const downstream = {
      printHole: 'hole',
      extract(input) {
        assert.equal(this, downstream);
        return next(input);
      },
    };
    const result = await experimental_storyDocsProvider(downstream, options(true));
    assert.equal(result.printHole, 'hole');
    return result.extract;
  }],
]) {
  test(`${name} provider preserves single payloads and settles mixed lists in input order`, async () => {
    const error = new Error('downstream failure');
    const extra = name === 'docgen' ? { argTypes: { extra: {} } } : { stories: { extra: {} } };
    const fallback = { name: 'Downstream', ...extra };
    const single = await provider(async input => {
      assert.equal(input, choice);
      return fallback;
    });
    const merged = await single(choice);
    assert.equal(merged.name, 'Downstream');
    if (name === 'docgen') {
      assert.equal(merged.argTypes.heading.description, 'Heading on the choice panel.');
      assert.deepEqual(merged.argTypes.extra, {});
    } else {
      assert.match(merged.stories['examples-typed-choice--default'].snippet, /region\.show\(choice\)/);
      assert.deepEqual(merged.stories.extra, {});
    }

    const inputs = [choice, choice, missing, missing];
    const list = await provider(async received => {
      assert.deepEqual(received, inputs);
      return [
        { status: 'fulfilled', value: fallback },
        { status: 'rejected', reason: error },
        { status: 'fulfilled', value: fallback },
        { status: 'fulfilled', value: undefined },
      ];
    });
    assert.deepEqual(await list(inputs), [
      { status: 'fulfilled', value: merged },
      { status: 'rejected', reason: error },
      { status: 'fulfilled', value: fallback },
      { status: 'fulfilled', value: undefined },
    ]);
  });

  test(`${name} provider treats a failed call or wrong result count as a failure for every input`, async () => {
    const error = new Error('downstream failure');
    let called = false;
    const failed = await provider(() => {
      called = true;
      throw error;
    });
    assert.deepEqual(await failed([]), []);
    assert.equal(called, false);
    await assert.rejects(failed(choice), error);
    const inputs = [choice, missing];
    assert.deepEqual(await failed(inputs), inputs.map(() => ({ status: 'rejected', reason: error })));
    const short = await provider(async () => [{ status: 'fulfilled', value: undefined }]);
    const results = await short(inputs);
    assert.equal(results.length, inputs.length);
    for (const result of results) {
      assert.equal(result.status, 'rejected');
      assert.match(result.reason.message, /one result per input/);
    }
  });
}
