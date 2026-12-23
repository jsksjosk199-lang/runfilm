const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const strip = require('../strip.cjs');
const {parse} = require('../parse.js');

test('CommonJS entry and classic browser scripts produce identical strips', () => {
  assert.equal(strip, require('../strip.js'));
  const browser = vm.createContext({});
  for (const path of ['../parse.js', '../strip.js']) {
    vm.runInContext(fs.readFileSync(require.resolve(path), 'utf8'), browser);
  }
  const data = parse(fs.readFileSync(require.resolve('../examples/session.jsonl'), 'utf8')).data;
  assert.equal(typeof browser.RunfilmStrip, 'function');
  for (const sequenceOnly of [false, true]) {
    assert.equal(browser.RunfilmStrip(data, {sequenceOnly}), strip(data, {sequenceOnly}));
  }
  assert.equal(strip(data).trim(), fs.readFileSync(require.resolve('../docs/strip.svg'), 'utf8').trim());
});

test('sequence-only exports cannot distinguish sessions with different gaps or durations', () => {
  const options = {sequenceOnly: true};
  for (const count of [1, 7, 180, 501]) {
    const events = Array.from({length: count}, (_, i) => [i * i, i % 7]);
    const original = {runfilm: 1, events};
    const flattened = {runfilm: 1, events: events.map(([, k]) => [0, k])};
    const svg = strip(original, options);
    assert.equal(svg, strip(flattened, options));
    assert.match(svg, /sequence only/);
    assert.doesNotMatch(svg, /\bover\b|\b\d+s\b|duration|second|timestamp/i);
    const heights = Array.from(svg.matchAll(/150v-([\d.]+)/g), match => match[1]);
    assert.equal(heights.length, Math.min(180, count));
    assert.equal(new Set(heights).size, 1);
    assert.equal(strip(original), strip(original, {sequenceOnly: false}));
    if (count > 1) assert.notEqual(strip(original), strip(flattened));
    if (count > 180) assert.match(svg, /sampled/);
  }
});

test('only category order and totals survive in the static sequence strip', () => {
  const text = 'SYNTHETIC_MARKER<image href="example"/>';
  const data = {runfilm: 1, title: text, path: text, events: [[0, 0, text], [123456, 6]]};
  const svg = strip(data, {sequenceOnly: true, title: text});
  assert.doesNotMatch(svg, /SYNTHETIC_MARKER|123456|href=|url\(|<script|<image|<style|<foreignObject/i);
  assert.match(svg, /Inspect 1/);
  assert.match(svg, /Other 1/);
  assert.notEqual(svg, strip({runfilm: 1, events: [[0, 6], [123456, 0]]}, {sequenceOnly: true}));
  for (const events of [[], [[0, 7]], [[0, 1], [text, 0]], [[0, text]]]) {
    assert.throws(() => strip({runfilm: 1, events}, {sequenceOnly: true}), /format/);
  }
});
test('strip shows actual counts, colors and duration',()=>{
  const svg=strip({runfilm:1,events:[[0,0],[27,1],[32,1]]});
  assert.match(svg,/3 tool calls over 32s/);
  assert.match(svg,/Edit 2/);
  assert.equal(svg.match(/<path /g).length,3);
});
test('sample caps the width and preserves totals',()=>{
  const svg=strip({runfilm:1,events:Array.from({length:500},(_,i)=>[i,4])});
  assert.match(svg,/Web 500/);assert.equal(svg.match(/<path /g).length,180);
});
test('only static SVG with known fields',()=>{
  assert.doesNotMatch(strip({runfilm:1,events:[[0,1,'private']],title:'<script>'}),/script|private|href=|style=|NaN/);
  assert.throws(()=>strip({runfilm:1,events:[[0,'<b>']]}));
});
test('CLI emits parseable JSON and SVG on separate invocations',()=>{
  const {spawnSync}=require('node:child_process');
  const path=require('node:path');
  for(const opt of [[],['--svg']]){
    const r=spawnSync(process.execPath,['cli.cjs','examples/session.jsonl',...opt],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
    assert.equal(r.status,0);
    assert.match(r.stderr,/0 malformed/);
    if(opt.length) assert.match(r.stdout,/^<svg/);
    else assert.equal(JSON.parse(r.stdout).events.length,48);
  }
});
