// Load after parse.js in a browser. Both entry points use the same renderer.
(function (root, factory) {
  'use strict';
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(require('./parse.js'));
  } else {
    root.RunfilmStrip = factory(root.Runfilm);
  }
})(globalThis, function (parser) {
  'use strict';

  const {normalize} = parser;
  const colors = ['#91b6ff', '#c1fa7a', '#ff9569', '#ffe26a', '#59dacc', '#bf9dff', '#a7adb3'];
  const labels = ['Inspect', 'Edit', 'Run', 'Test', 'Web', 'Agent', 'Other'];

  return function strip(source, {sequenceOnly = false} = {}) {
    const {events} = normalize(source);
    const counts = colors.map(() => 0);
    for (const [, kind] of events) counts[kind]++;

    const n = Math.min(events.length, 180);
    const step = 904 / n;
    const width = Math.min(18, step * .72).toFixed(2);
    const title = events.length + ' tool calls' +
      (sequenceOnly ? ' · sequence only' : ' over ' + events.at(-1)[0] + 's');
    const lines = [];
    for (let j = 0; j < n; j++) {
      // Sample by index in both modes. A sequence-only strip of the same
      // categories must be byte-identical regardless of the input timings.
      const i = Math.floor(j * events.length / n);
      const kind = events[i][1];
      let height = 64;
      if (!sequenceOnly) {
        const gap = i === 0 ? 0 : events[i][0] - events[i - 1][0];
        height = 16 + Math.min(78, Math.log2(gap + 1) * 14);
      }
      const x = (28 + step * (j + .5)).toFixed(2);
      lines.push('<path stroke="' + colors[kind] + '" stroke-width="' + width +
        '" d="M' + x + ' 150v-' + height.toFixed(1) + '"/>');
    }
    const legend = labels.map((label, k) =>
      '<text x="' + (28 + 131 * k) + '" y="188" font-size="16" fill="' +
      colors[k] + '">' + label + ' ' + counts[k] + '</text>');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="214" viewBox="0 0 960 214" role="img" font-family="Arial,sans-serif">' +
      '<title>Runfilm · ' + title + '</title><rect width="960" height="214" rx="18" fill="#16171a"/>' +
      '<text x="28" y="36" fill="#c1fa7a" font-size="23" font-weight="bold">Runfilm</text>' +
      '<text x="932" y="36" text-anchor="end" font-size="19" fill="#eeeeef">' +
      title + (events.length > n ? ' · sampled' : '') + '</text>' +
      lines.join('') + legend.join('') + '</svg>\n';
  };
});
