const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parse} = require('../parse.js');
const {markdown} = require('../sequence.js');

function review(command) {
  const edit = {type:'tool_use', name:'Edit'};
  const shell = {type:'tool_use', name:'Bash', input:{command}};
  const content = [edit, shell, edit, edit];
  const result = parse(JSON.stringify({type:'assistant', message:{content}}));
  const note = markdown(result.data);
  assert.doesNotMatch(JSON.stringify({result, note}), /PRIVATE_APP/);
  return {ids:result.data.events.map(row => row[1]), note};
}

test('one literal directory change keeps the next test and both later edits', () => {
  const sample = fs.readFileSync(path.join(__dirname, '../examples/workspace.jsonl'), 'utf8');
  const {data} = parse(sample);
  assert.deepEqual(data.events, [[0,1], [4,3], [18,1], [25,1]]);
  assert.match(markdown(data), /#r1=1311\)/);
  assert.doesNotMatch(markdown(data), /packages|npm/);
  for (const cmd of [
    'cd packages/PRIVATE_APP && npm test',
    'cd "my PRIVATE_APP" && node --test',
    "cd -- '../PRIVATE_APP 工具' && CI=1 pnpm run test:unit",
    ['bash', '-lc', 'cd PRIVATE_APP&&python -m pytest'],
    '/bin/sh -c "cd ./PRIVATE_APP && cargo test"'
  ]) {
    const {ids, note} = review(cmd);
    assert.deepEqual(ids, [1,3,1,1], String(cmd));
    assert.match(note, /Test calls detected: 1\. Edit calls after the last test: 2\./);
  }
});

test('package directory flags work in commands and separate argv entries', () => {
  for (const cmd of [
    'npm --prefix packages/PRIVATE_APP test',
    'npm --prefix="my PRIVATE_APP" run test:unit',
    ['pnpm', '-C', 'my PRIVATE_APP', 'test'],
    'pnpm --dir PRIVATE_APP exec playwright test',
    'pnpm --dir=PRIVATE_APP exec vitest run',
    'yarn --cwd PRIVATE_APP test'
  ]) assert.deepEqual(review(cmd).ids, [1,3,1,1], String(cmd));
});

test('mentions, other compound commands and malformed paths stay ordinary runs', () => {
  for (const cmd of [
    'echo "cd PRIVATE_APP && npm test"', 'echo ok && npm test',
    'cd PRIVATE_APP || npm test', 'cd PRIVATE_APP; npm test',
    'cd PRIVATE_APP && echo test && npm test', 'cd PRIVATE_APP && npm install',
    'cd a && cd b && npm test', 'cd "bad && npm test', 'cd "$ROOT" && npm test',
    'cd $(pwd) && npm test', 'cd -P && npm test', 'cd "" && npm test',
    ['cd', 'PRIVATE_APP', '&&', 'npm', 'test'], 'pnpm -C test',
    ['npm', '--prefix', 'PRIVATE_APP', 'run test'], 'npm --prefix= test',
    'npm --prefix --silent test', 'yarn --cwd app add test', 'pnpm -c app test'
  ]) assert.deepEqual(review(cmd).ids, [1,2,1,1], String(cmd));
});
