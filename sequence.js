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
  // Derive every value from the public link. Nothing in a review note
  // depends on a file name, the original timing, or the contents of a call.
  function markdown(input, {zh=false, demo=false} = {}) {
    const link = encode(input, demo);
    if (!link) return null;
    const ids = link.slice(link.indexOf('=')+1);
    const tests = ids.split('3').length-1;
    const edits = ids.slice(ids.lastIndexOf('3')+1).split('1').length-1;
    if (zh) {
      const label = demo ? 'Runfilm 合成示例' : 'Runfilm 操作回放';
      const summary = tests ?
        `识别到 ${tests} 次测试调用，最后一次之后有 ${edits} 次编辑调用。请另查测试结果。` :
        '没有识别到测试调用，请核对实际测试记录。';
      return `[${label}](${link}) · 共 ${ids.length} 次工具调用。${summary}`;
    }
    const label = demo ? 'Runfilm synthetic example' : 'Runfilm replay';
    const summary = tests ?
      `Test calls detected: ${tests}. Edit calls after the last test: ${edits}. Check test results separately.` :
      'No test call detected. Check the test log separately.';
    return `[${label}](${link}) · Tool calls: ${ids.length}. ${summary}`;
  }
  return {limit,encode,decode,markdown};
});
