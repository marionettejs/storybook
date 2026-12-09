export function viewDocs(description, source, usage, relatedFiles = []) {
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
        '**View implementation:** Choose **Show code** on the example below (or **Code** in its canvas).',
        ...(related.length ? ['', 'The related files below can be copied separately.', ...related] : []),
        '',
        '### Mount the View',
        '',
        'Configure Marionette once as shown in Start here, then add an element such as `<div id="app"></div>`:',
        '',
        '```js',
        usage,
        '```',
      ].join('\n'),
    },
    source: { code: source, language: 'javascript' },
  };
}
