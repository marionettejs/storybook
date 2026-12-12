export function viewDocs(description, filename, source, usage, relatedFiles = []) {
  const related = relatedFiles.flatMap(([name, code]) => [
    '',
    `### ${name}`,
    '',
    '```js',
    code.trimEnd(),
    '```',
  ]);
  return {
    description: {
      component: [
        description,
        '',
        `Choose **Show code** below or **Code** in Canvas. Save the View as \`${filename}\`.`,
        ...(related.length ? ['', 'Save the following file in the same folder.', ...related] : []),
        '',
        '### Mount the View',
        '',
        'Add `<div id="app"></div>` to the page. Put `setup.js` from **Start here** and this `main.js` beside the View.',
        '',
        '```js',
        "import './setup.js';",
        usage,
        '```',
      ].join('\n'),
    },
    source: { code: source, language: 'javascript' },
  };
}
