const test = require('node:test');
const assert = require('node:assert/strict');
const {parse,normalize,MAX} = require('../parse.js');
const raw = (...objects) => objects.map(row=>JSON.stringify(row)).join('\r\n');
const call = (name, n=0, id, cmd='') => ({
  timestamp:new Date(1700000000000+n*1000).toISOString(), type:'response_item',
  payload:{type:'function_call',name,call_id:id,arguments:JSON.stringify({cmd})}
});
test('only numeric pairs survive nested fields, unknown tool names and prompts',()=>{
  const word='sensitive-value';
  const res=parse(raw({type:'user',message:word},call(word,0,word,word),call('exec_command',12,'x','npm test '+word)));
  assert.deepEqual(res.data,{runfilm:1,events:[[0,6],[12,3]]});
  assert(!JSON.stringify(res).includes(word));
});
test('one output per stable ID, skip truncated line and never count tool results',()=>{
  const r=parse(raw(call('Read',1,'a'),call('Read',3,'a'),{type:'response_item',payload:{type:'function_call_output'}},call('Write',5,'b'))+'\n{bad');
  assert.deepEqual(r.data.events,[[0,0],[4,1]]);
  assert.equal(r.duplicates,1);assert.equal(r.skipped,1);
});
test('handles multiple Claude tool blocks in one message and ignores text',()=>{
  const row={type:'assistant',message:{content:[{type:'text',text:'hello'},{type:'tool_use',name:'Bash',input:{command:'git status'}},{type:'server_tool_use',name:'web_search'}]}};
  assert.deepEqual(parse(raw(row)).data.events,[[0,0],[0,4]]);
});
test('earlier or missing timestamps do not rewind the player',()=>{
  const row=call('Read');delete row.timestamp;
  const r=parse(raw(call('Edit'),call('Bash',4),row,call('Agent',2)));
  assert.deepEqual(r.data.events,[[0,1],[4,2],[4,0],[4,5]]);
  assert.equal(r.untimed,2);
});
test('classifies common command prefixes but not a mention of tests',()=>{
  const commands=['node --test','python -m pytest','cargo test','npm run test','echo pytest','rg x'];
  assert.deepEqual(parse(raw(...commands.map(s=>call('Bash',1,null,s)))).data.events.map(e=>e[1]),[3,3,3,3,2,0]);
});
test('Codex completed stream ignores other items and duplicate starts',()=>{
  const row={type:'item.completed',item:{id:'1',type:'command_execution',command:'go test ./...'}};
  assert.deepEqual(parse(raw({...row,type:'item.started'},row,{type:'item.completed',item:{type:'agent_message'}})).data.events,[[0,3]]);
});
test('Codex custom tool calls, web and collaboration',()=>{
  const a=call('apply_patch');a.payload.type='custom_tool_call';
  const b=call('');b.payload.type='web_search_call';
  assert.deepEqual(parse(raw(a,b,call('collaboration.spawn_agent'),call('functions.exec'))).data.events,[[0,1],[0,4],[0,5],[0,2]]);
});
test('normalized files discard extra fields including a third entry',()=>{
  const got=parse(JSON.stringify({runfilm:1,events:[[0,1,'hidden']],extra:'hidden'},null,2));
  assert.deepEqual(got.data,{runfilm:1,events:[[0,1]]});
});
test('reject empty sessions and invalid public data',()=>{
  for(const events of [[],[[0,'1']],[[0,7]],[[0,-1]],[[1,1]],[[0,1],[2,2],[1,2]],[[0,1],[1.5,1]],[[0,1],[Infinity,2]]])
    assert.throws(()=>normalize({runfilm:1,events}));
  for(const txt of ['', 'null\n{}\nfalse','X',raw({type:'assistant',message:{content:'text only'}})]) assert.throws(()=>parse(txt));
});
test('strict size limit on the event list',()=>{
  const rows=Array(MAX).fill([0,1]);
  assert.equal(normalize({runfilm:1,events:rows}).events.length,MAX);
  assert.throws(()=>normalize({runfilm:1,events:rows.concat([[0,2]])}));
});
test('both LF and CRLF files with BOM',()=>{
  const s=raw(call('Bash',2),call('Read',3));
  assert.deepEqual(parse('\uFEFF'+s).data.events,parse(s.replace('\r','')).data.events);
});
