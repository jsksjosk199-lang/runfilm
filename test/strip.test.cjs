const {test} = require('node:test');
const assert = require('node:assert/strict');
const strip = require('../strip.cjs');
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
