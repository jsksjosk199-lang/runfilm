'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {parse} = require('../parse.js');
const {markdown} = require('../sequence.js');

const cli = require.resolve('../cli.cjs');
const sample = require.resolve('../examples/session.jsonl');
const marker = 'SYNTHETIC_PRIVATE_MARKER';

function run(...args) {
  const result = spawnSync(process.execPath, [cli, ...args], {encoding:'utf8', timeout:15000});
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.doesNotMatch(result.stdout + result.stderr, /SYNTHETIC_PRIVATE_MARKER|example-original-path/);
  return result;
}

function fixture(t, contents) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runfilm-test-'));
  const file = path.join(dir, marker + ' synthetic.jsonl');
  fs.writeFileSync(file, typeof contents === 'string' ? contents : JSON.stringify(contents));
  t.after(() => {
    fs.unlinkSync(file);
    fs.rmdirSync(dir);
  });
  return file;
}

function review(file, zh=false) {
  const result = run(file, '--markdown', ...(zh ? ['--zh'] : []));
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  const {data} = parse(fs.readFileSync(file,'utf8'));
  assert.equal(result.stdout, markdown(data, {zh, demo:false}) + '\n');
  assert.match(result.stdout, /\(https:\/\/jsksjosk199-lang\.github\.io\/runfilm\/#r1=[0-6]+\)/);
  return result.stdout;
}

test('Markdown follows the shared renderer for both languages even for a sample filename', () => {
  const en = review(sample);
  const zh = review(sample, true);
  assert.match(en, /48/);
  assert.match(zh, /48/);
  assert.match(zh, /测试/);
  assert.notEqual(en, zh);
  assert.equal(en.match(/#r1=\d+/)[0], zh.match(/#r1=\d+/)[0]);
});

test('Codex calls supply the real order, omit prompt text and count edits following the test', t => {
  const rows = ['read_file','exec_command','apply_patch','apply_patch'].map((name, i) => ({
    type:'response_item', timestamp:'2025-03-05T01:20:0'+i+'Z',
    payload:{type:'function_call', name, call_id:marker+i,
      arguments:JSON.stringify({cmd:'npm test -- '+marker, path:'/example-original-path/file.txt'})}
  }));
  rows.push(rows[3], {type:'user', message:marker});
  const file = fixture(t, rows.map(row => JSON.stringify(row)).join('\r\n'));
  const output = review(file);
  assert.match(output, /#r1=0311\)/);
  assert.match(output, /after the last test\D+2/i);
  assert.doesNotMatch(output, /2025-03-05|npm test|apply_patch/);
});

test('Claude session with no test emits the no-test warning in Chinese', t => {
  const file = fixture(t, {type:'assistant', message:{content:[
    {type:'text',text:marker}, {type:'tool_use',name:'Edit',input:{content:marker}}
  ]}});
  const output = review(file, true);
  assert.match(output, /#r1=1\)/);
  assert.match(output, /没有识别到测试调用/);
});

test('private fields and timing differences cannot change the Markdown', t => {
  const slow = fixture(t, {runfilm:1, events:[[0,3,marker],[456789,1]], source:marker});
  const fast = fixture(t, {runfilm:1, events:[[0,3],[1,1]]});
  assert.equal(review(slow), review(fast));
});

test('a 1,800-call sequence includes every category digit', t => {
  const events = Array.from({length:1800}, (_, i) => [i,i%7]);
  const output = review(fixture(t, {runfilm:1,events}));
  assert.equal(output.match(/#r1=(\d+)/)[1], events.map(e=>e[1]).join(''));
});

test('1,801 calls never produce a partial or truncated Markdown review', t => {
  const file = fixture(t, {runfilm:1, events:Array.from({length:1801}, (_,i)=>[i,1])});
  for (const suffix of [[], ['--zh']]) {
    const result = run(file, '--markdown', ...suffix);
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /1,800/);
  }
});

test('invalid data and invalid option combinations fail with empty stdout', t => {
  const file = fixture(t, {runfilm:1, events:[[0,marker]]});
  const result = run(file, '--markdown');
  assert.notEqual(result.status, 0);
  assert.equal(result.stdout, '');
  for (const flags of [['--zh'], ['--zh','--markdown'], ['--markdown','--svg'],
                       ['--svg','--zh'], ['--markdown','--zh','--zh']]) {
    const invalid = run(sample, ...flags);
    assert.equal(invalid.status, 2);
    assert.equal(invalid.stdout, '');
  }
});

test('unchanged JSON and SVG entry points still emit diagnostics only to stderr', () => {
  const plain = run(sample);
  const vector = run(sample,'--svg');
  const {data} = parse(fs.readFileSync(sample,'utf8'));
  assert.equal(plain.stdout, JSON.stringify(data) + '\n');
  assert.equal(vector.stdout, require('../strip.cjs')(data));
  for (const result of [plain,vector]) {
    assert.equal(result.status, 0);
    assert.match(result.stderr, /48 actions/);
  }
});
