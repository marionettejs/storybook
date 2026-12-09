export function viewDocs(description, source, usage) {
  return {
    description: {
      component: [
        description,
        '',
        '**View implementation:** Choose **Show code** on the example below (or **Code** in its canvas).',
        '',
        '### Mount the View',
        '',
        'With an element such as `<div id="app"></div>` on the page:',
        '',
        '```js',
        usage,
        '```',
      ].join('\n'),
    },
    source: { code: source, language: 'javascript' },
  };
}
