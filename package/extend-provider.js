// Older Storybook versions ask for one payload. Newer versions pass a list
// and expect one settled result per input, in the same order.
export function extendProvider(next, extract, merge) {
  function enrich(input, downstream) {
    let ours;
    try {
      ours = extract(input);
    } catch {
      // Unsupported or unreadable stories still get any downstream docs.
      return downstream;
    }
    return ours && downstream ? merge(ours, downstream) : downstream ?? ours;
  }

  return async inputs => {
    if (!Array.isArray(inputs)) {return enrich(inputs, await next(inputs));}
    if (!inputs.length) {return [];}

    let results;
    try {
      results = await next(inputs);
      if (!Array.isArray(results) || results.length !== inputs.length) {
        throw new Error('Storybook providers must return one result per input.');
      }
    } catch (reason) {
      return inputs.map(() => ({ status: 'rejected', reason }));
    }

    return Promise.allSettled(inputs.map(async (input, index) => {
      const result = results[index];
      if (result.status === 'rejected') {throw result.reason;}
      return enrich(input, result.value);
    }));
  };
}
