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
