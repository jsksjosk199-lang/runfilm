const test=require('node:test');
const assert=require('node:assert/strict');
const {limit,encode,decode}=require('../sequence.js');
const one={runfilm:1,events:[[0,0],[253,1],[782,3],[913,6]]};
test('links are category-only on a fixed host',()=>{
  const expected='https://jsksjosk199-lang.github.io/runfilm/#r1=0136';
  assert.equal(encode({...one,source:'private',events:one.events.map(e=>[...e,'private'])}),expected);
  assert.equal(encode({...one,events:one.events.map(e=>[0,e[1]])}),expected);
  assert.equal(encode(one,true),expected.replace('#r1','#d1'));
});
test('round trip retains only order and sample status',()=>{
  const got=decode(new URL(encode(one)).hash);
  assert.deepEqual(got,{demo:false,data:{runfilm:1,events:[[0,0],[0,1],[0,3],[0,6]]}});
  assert.equal(decode('#d1=6').demo,true);
});
test('strictly reject malformed fragment text',()=>{
  for(const bad of [null,22,'','#r1=','r1=0','#r1=7','#r1=0 1','#r1=1\n','#r1=01&x','#r1=%30','#x1=5','#d1=<script>','#r1=-3','#r1=1.2']) assert.equal(decode(bad),null);
});
test('no silent truncation for large sessions',()=>{
  const fits={runfilm:1,events:Array(limit).fill([0,5])};
  assert.equal(decode(new URL(encode(fits)).hash).data.events.length,limit);
  assert.equal(encode({...fits,events:[...fits.events,[0,0]]}),null);
  assert.equal(decode('#r1='+'1'.repeat(limit+1)),null);
  assert.throws(()=>encode({runfilm:1,events:[[0,77]]}));
});
