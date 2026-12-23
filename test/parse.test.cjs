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
test('JavaScript test calls preserve the two subsequent edits in the replay',()=>{
  for (const command of ['npx playwright test', 'pnpm exec playwright test',
    'pnpm exec vitest run', 'npm run test:unit']) {
    const {events}=parse(raw(call('apply_patch'),call('exec_command',1,null,command),
      call('apply_patch',2),call('apply_patch',3))).data;
    const kinds=events.map(([,kind])=>kind);
    assert.deepEqual(kinds,[1,3,1,1],command);
    assert.equal(kinds.slice(kinds.lastIndexOf(3)+1).filter(k=>k===1).length,2,command);
  }
});
test('JavaScript runner arguments and shell wrappers preserve command boundaries',()=>{
  const commands=['CI=1 npx playwright test --project=chromium',
    ['pnpm','exec','playwright','test','--headed'],
    'bash -lc "pnpm exec vitest run --coverage"', 'npm run test:unit -- --watch'];
  const blocks=commands.map(command=>({type:'tool_use',name:'Bash',input:{command}}));
  assert.deepEqual(parse(raw({type:'assistant',message:{content:blocks}})).data.events,
    commands.map(()=>[0,3]));
});
test('installers, similar names and quoted test mentions stay Run',()=>{
  const commands=['npx playwright install','pnpm exec playwright install',
    'npx playwright testing','pnpm exec vitest runner','npm run testdata',
    'npm run test:',"echo 'npx playwright test'",['npx','playwright test'],
    'echo done && npm run test:unit'];
  assert.deepEqual(parse(raw(...commands.map(s=>call('Bash',0,null,s)))).data.events,
    commands.map(()=>[0,2]));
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
test('string and argv wrappers classify commands in Codex completed events',()=>{
  const cases=[
    ["/bin/bash -lc 'npm test'",3],
    ["/bin/zsh -lc 'rg hello'",0],
    [['bash','-lc','node --test'],3],
    [['pwsh','-NoProfile','-Command','node --test'],3],
    ['"C:\\Program Files\\PowerShell\\7\\pwsh.exe" -NoLogo -NonInteractive -Command "Get-Content README.md"',0],
    [['cmd.exe','/d','/s','/c','git','status'],0],
    ['powershell.exe -command "python -m unittest"',3]
  ];
  const input=cases.map(([command],n)=>({type:'item.completed',item:{id:String(n),type:'command_execution',command}}));
  assert.deepEqual(parse(raw(...input)).data.events.map(e=>e[1]),cases.map(c=>c[1]));
});
test('prefixed test runners in Claude Code tool blocks drop all source strings',()=>{
  const commands=[
    'CI=1 npm test PRIVATE_EXAMPLE', 'env LANG=C MODE="PRIVATE_EXAMPLE value" uv run pytest -q',
    'uv run python -m pytest','python3.12 -m unittest',
    'bash -lc "CI=1 /usr/bin/pytest -q"'
  ];
  const blocks=commands.map(command=>({type:'tool_use',name:'Bash',input:{command}}));
  const result=parse(raw({type:'assistant',message:{content:blocks}}));
  assert.deepEqual(result.data.events,commands.map(()=>[0,3]));
  assert(!JSON.stringify(result).includes('PRIVATE_EXAMPLE'));
});
test('common namespaced aliases still use the same integer categories',()=>{
  const rows=[call('functions.exec_command',0,null,'npm test'),call('functions.shell_command',0,null,'ls'),
    call('functions.view_image'),call('view_image'),call('functions.apply_patch'),call('functions.wait'),
    call('vendor.exec_command',0,null,'pytest')];
  assert.deepEqual(parse(raw(...rows)).data.events.map(e=>e[1]),[3,0,0,0,1,2,6]);
});
test('test mentions, arbitrary -c flags and malformed wrappers stay Run',()=>{
  const commands=[
    "git commit -m 'npm test'",'echo pytest','echo test && npm test','node -e "pytest"',
    ['python','-c','npm test'],['tool','-lc','rg hello'],['python','-m','pytestish'],
    ['pwsh','-File','node --test'],['bash','-lc',{}],['npm test'],['npm','run test'],
    'bash -lc "echo PRIVATE_EXAMPLE && pytest"', 'pwsh -NoProfile -Command "Write-Output pytest"',
    'CI=1 npm testfoo', "bash -lc 'pytest"
  ];
  const rows=commands.map(cmd=>call('Bash',0,null,cmd));
  rows.push({type:'response_item',payload:{type:'custom_tool_call',name:'functions.exec',
    input:'await tools.exec_command({cmd:"npm test PRIVATE_EXAMPLE"})'}});
  const result=parse(raw(...rows));
  assert.deepEqual(result.data.events,rows.map(()=>[0,2]));
  assert(!JSON.stringify(result).includes('PRIVATE_EXAMPLE'));
});
