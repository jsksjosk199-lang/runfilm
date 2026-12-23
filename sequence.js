// A sequence link is plain category IDs. Do not encode timestamps, labels,
// input filenames, tool names, free text, or the current page's query string.
(function (root, factory) {
  if (typeof module !== 'undefined') module.exports = factory(require('./parse.js'));
  else root.Sequence = factory(root.Runfilm);
})(globalThis, function (parser) {
  'use strict';
  const limit = 1800;
  const base = 'https://jsksjosk199-lang.github.io/runfilm/';
  function encode(input, demo = false) {
    const { events } = parser.normalize(input);
    if (events.length > limit) return null;
    return base + (demo ? '#d1=' : '#r1=') + events.map(e=>e[1]).join('');
  }
  function decode(fragment) {
    if (typeof fragment !== 'string' || fragment.length > limit + 4 || !/^#[dr]1=[0-6]+$/.test(fragment)) return null;
    return {
      demo:fragment[1] === 'd',
      data:parser.normalize({runfilm:1,events:Array.from(fragment.slice(4), ch=>[0,Number(ch)])})
    };
  }
  return {limit,encode,decode};
});
