// The same viewer powers the editor and exported offline player.
// It receives only an array of [relative seconds, category index].
function mount(events, zh, sample, standalone, sequenceOnly) {
  'use strict';
  const $ = id => document.getElementById(id);
  const colors = ['#91b6ff','#c1fa7a','#ff9569','#ffe26a','#59dacc','#bf9dff','#a7adb3'];
  const text = {
    share:['Share link','分享链接'],watchDemo:['Watch 26s demo ↗','看 26 秒演示 ↗'],challenge:['Try the 7-call challenge ↗','试试七步挑战 ↗'],svg:['Save SVG','保存 SVG'],tour:['4-step tour ↗','四步教程 ↗'],offline:['Offline release ↗','下载离线版 ↗'],feedback:['Report a problem ↗','反馈问题 ↗'],
    linkTitle:['Share the sequence','只分享操作顺序'],linkInfo:['Each digit is an action category. The link skips times, commands and conversation text. Open it in a browser to replay.','每个数字代表一种操作。链接不含时间、命令或对话，收到链接的人可在浏览器中回放。'],
    linkRisk:['Anyone with the link can see the order and count. It can be saved in history or chat. Check the pattern before sending.','看到链接的人都可以还原操作顺序和次数，历史记录或聊天中也可能留存链接。发送前请核对。'],
    copy:['Copy link','复制链接'],back:['Close','关闭'],plainLink:['Link','链接'],prNote:['PR Markdown','PR 摘要'],
    local:['Local processing','仅在本机处理'], title:['Replay your coding agent.','回放 AI 编程的每一步'],
    subtitle:['Drop a Codex or Claude Code JSONL. Share the actions without the transcript.','拖入 Codex 或 Claude Code 的 JSONL。分享操作轨迹，保留对话隐私。'],
    open:['Open session','打开会话'],actions:['Tool calls','工具调用'],span:['Time span','首尾间隔'],
    privacy:['Files include relative timing. Links share only the action sequence.','文件含相对时间，链接仅分享操作顺序。'],
    reset:['Load demo','载入示例'],png:['Save PNG','保存图片'],html:['Export replay ↓','导出回放 ↓'],
    help:['Where are the files? How do I read the dial?','在哪里找会话？如何看懂圆盘？'],
    where:['Look inside ~/.codex/sessions/ for a rollout-*.jsonl file, or ~/.claude/projects/ for a session .jsonl. On Windows, ~ means your user folder. Custom locations can differ. Use one session up to 64 MiB and 20,000 calls.','在 ~/.codex/sessions/ 找 rollout-*.jsonl，或在 ~/.claude/projects/ 找单个会话的 .jsonl。Windows 上 ~ 表示用户目录。自定义路径可能不同。单文件上限 64 MiB，最多 2 万次调用。'],
    how:['Read clockwise from noon. Colors show categories, longer strokes mark longer gaps before an action. Click to seek. Playback steps evenly through actions, compressing idle time. Over 360 actions, the dial samples the session. The slider reaches every action.','从正上方顺时针阅读。颜色表示操作类别，线越长表示距上次调用间隔越久。点圆盘可跳转。回放按操作等间隔播放，压缩了空闲时间。超过 360 次时圆盘抽样展示，进度条可逐次查看。'],
    risks:['The span includes breaks. Missing or backward timestamps inherit the previous time. Shell categories are guesses from command prefixes. A test call says nothing about its result. Patterns may identify your work. Check before sharing. Never publish a raw log.','间隔包含休息时间。缺失或倒退的时间沿用前值。终端命令按开头推测分类，调用测试不代表测试通过。操作规律可能暴露工作特征，分享前请检查，切勿公开原始日志。'],
    foot:['Tool activity · relative time','操作轨迹 · 相对时间'],example:['DEMO','示例'],session:['SESSION','会话'],
    jump:['Next test','下次测试'],first:['First edit','首次编辑'],inspect:['First action','首次操作'],time:['Elapsed','已过'],
    play:['Play','播放'],pause:['Pause','暂停'],speed:['Playback rate','播放速度'],seek:['Tool call','工具调用'],
    note:['Click the dial to seek · even playback','点击圆盘跳转 · 等间隔回放'],dense:['Sampled dial · slider shows every call','圆盘为抽样 · 拖动可逐次查看'],
    shared:['A coding session in color.','一次 AI 编程的操作轨迹'],sharedSub:['Each stroke marks a tool call. Explore the sequence clockwise from the top.','每条彩线代表一次工具调用。从正上方开始，顺时针查看操作。']
  };
  function t(key) { return text[key][zh ? 1 : 0]; }
  function labels() { return zh ? ['查看','编辑','执行','测试','联网','子代理','其他'] : ['Inspect','Edit','Run','Test','Web','Agent','Other']; }
  const last=events.length-1, counts=colors.map(()=>0);
  for (const [,k] of events) counts[k]++;
  const pad = n=>String(n).padStart(2,'0');
  function time(n) {
    return (n>=3600 ? Math.floor(n/3600)+':' : '')+pad(Math.floor(n/60)%60)+':'+pad(n%60);
  }
  let idx=sample && !standalone ? Math.floor(last*.68) : 0, timer;
  const pi=Math.PI, turn=2*pi;
  const disc=$('disc'), ctx=disc.getContext('2d');
  const base=document.createElement('canvas');
  base.width=disc.width; base.height=disc.height;
  function ring(c,r,a,b,col,w) {
    c.beginPath(); c.arc(0,0,r,a,b); c.strokeStyle=col; c.lineWidth=w; c.stroke();
  }
  function line(c,a,r,s,col,w) {
    const x=Math.cos(a),y=Math.sin(a);
    c.beginPath(); c.moveTo(x*r,y*r); c.lineTo(x*s,y*s);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  const angle = i=>turn*i/events.length-pi/2;
  function record() {
    const c=base.getContext('2d');
    c.save(); c.translate(650,546);
    for (let r=208;r<=446;r+=18) ring(c,r,0,turn,'#323339',1.4);
    for (let i=0;i<120;i++) line(c,i*turn/120,472,i%10===0?493:479,i%10===0?'#9b9da4':'#55575d',2);
    const n=Math.min(events.length,360);
    c.lineCap='round';
    for (let j=0;j<n;j++) {
      const i=Math.floor(j*events.length/n), [sec,k]=events[i], a=angle(i);
      const gap=i===0?0:sec-events[i-1][0], amp=sequenceOnly?115:Math.min(190,Math.log2(1+gap)*32);
      const w=Math.min(23,1210/n);
      line(c,a,221,253+amp,colors[k],w);
      line(c,a,185,195,colors[k]+'aa',w*.78);
      line(c,a,262+amp,268+amp,colors[k]+'8a',w*.84);
    }
    c.restore();
  }
  function draw() {
    const [sec,k]=events[idx], a=angle(idx), c=ctx;
    c.clearRect(0,0,1300,1092); c.drawImage(base,0,0);
    c.save();c.translate(650,546);
    ring(c,162,0,turn,'#393a3f',4);
    ring(c,162,-pi/2,a,colors[k],5);
    line(c,a,171,464,'white',3);
    c.beginPath();c.arc(466*Math.cos(a),466*Math.sin(a),11,0,turn);c.fillStyle='#fff';c.fill();
    c.textAlign='center'; c.fillStyle=colors[k];c.font='600 45px "Segoe UI",sans-serif';
    c.fillText(labels()[k],0,6); c.fillStyle='#c4c5cc';c.font='30px monospace';
    c.fillText('#'+String(idx+1).padStart(3,'0'),0,63);c.restore();
    $('seek').value=idx;
    $('frame').textContent=idx+1+' / '+(last+1);
    $('now').textContent=sequenceOnly?'—':time(sec);
    $('seek').setAttribute('aria-valuetext',labels()[k]+' '+(idx+1)+' / '+events.length+(sequenceOnly?'':' · '+time(sec)));
  }
  function controls() {
    $('play').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="'+(timer?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z')+'"/></svg>';
    $('play').setAttribute('aria-label',t(timer?'pause':'play'));
  }
  function pause() { clearInterval(timer);timer=null;controls(); }
  function seek(n) { pause();idx=n;draw(); }
  function play() {
    if(timer) return pause();
    if(idx>=last) {idx=0;draw();}
    timer=setInterval(()=>{
      if (idx<last) {idx++;draw();}
      if (idx>=last) pause();
    },240/Number($('speed').value));
    controls();
  }
  function localize() {
    document.documentElement.lang=zh?'zh-CN':'en';
    document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t(el.dataset.i));
    if (standalone) {
      document.querySelector('h1').textContent=t('shared');
      document.querySelector('header p').textContent=t('sharedSub');
    }
    $('lang').textContent=zh?'English':'中文';
    $('badge').textContent='● '+t(sample?'example':'session');
    $('count').textContent=events.length;
    $('duration').textContent=sequenceOnly?'—':time(events[last][0]);
    const firstTest=events.findIndex(e=>e[1]===3);
    const lastTest=events.findLastIndex(e=>e[1]===3);
    const later=events.slice(lastTest+1).filter(e=>e[1]===1).length;
    $('mini').textContent=firstTest<0?(zh?'没有识别到测试调用':'No test call recognized'):
      (zh?'首次测试 #'+(firstTest+1)+' · 末次测试后编辑 '+later+' 次':'First test #'+(firstTest+1)+' · Edits after last test: '+later);
    if ($('videoDemo')) $('videoDemo').href='demo/index.html?lang='+(zh?'zh':'en');
    if ($('challenge')) $('challenge').href='challenge.html?lang='+(zh?'zh':'en');
    if ($('tour')) $('tour').href=zh?'tour-zh.html':'tour.html';
    if (sequenceOnly) {
      $('badge').textContent+=' · '+(zh?'仅顺序':'ORDER ONLY');
      const priv=document.querySelector('[data-i=privacy]');
      if (priv) priv.textContent=zh?'此回放仅有操作顺序，不含时间。':'This replay contains only action order. No timestamps.';
    }
    $('hint').textContent=t(events.length>360?'dense':'note');
    $('bars').replaceChildren();
    counts.forEach((value,i)=>{
      const el=document.createElement('button'); el.className='bar';
      el.disabled=!value;
      el.title=(zh?'跳转至下一次':'Jump to next ')+labels()[i];
      el.onclick=()=>{
        const next=events.findIndex((event,j)=>event[1]===i && j>idx);
        seek(next<0?events.findIndex(event=>event[1]===i):next);
      };
      el.innerHTML='<div><i class="swatch" style="background:'+colors[i]+'"></i>'+labels()[i]+'</div><div class="meter"><i style="background:'+colors[i]+';width:'+100*value/Math.max(...counts)+'%"></i></div><div class="number">'+value+'</div>';
      $('bars').append(el);
    });
    $('jump').textContent=(counts[3]?t('jump'):counts[1]?t('first'):t('inspect'))+' →';
    $('seek').setAttribute('aria-label',t('seek'));
    $('speed').setAttribute('aria-label',t('speed'));
    disc.setAttribute('aria-label',t('note'));
    controls(); draw();
  }
  $('play').onclick=play;
  $('seek').max=last;
  $('seek').oninput=e=>seek(+e.target.value);
  $('speed').onchange=()=>{if(timer){pause();play();}};
  $('lang').onclick=()=>{ zh=!zh;localize(); if(!standalone) document.dispatchEvent(new Event('runfilm-language')); };
  $('jump').onclick=()=>{
    const next=events.findIndex((e,i)=>i>idx && e[1]===3);
    seek(next>=0?next:counts[3]?events.findIndex(e=>e[1]===3):counts[1]?events.findIndex(e=>e[1]===1):0);
  };
  disc.onclick=e=>{
    const r=disc.getBoundingClientRect(), x=e.clientX-r.left-r.width/2, y=e.clientY-r.top-r.height/2;
    const a=(Math.atan2(y,x)+pi/2+turn)%turn;
    seek(Math.round(a*events.length/turn)%events.length);
  };
  function poster() {
    const paper=document.createElement('canvas');paper.width=1600;paper.height=940;
    const c=paper.getContext('2d');c.fillStyle='#17181a';c.fillRect(0,0,1600,940);
    c.drawImage(disc,-70,0,1119,940);
    c.fillStyle='#bdfe78';c.font='bold 46px Arial,sans-serif';c.fillText('Runfilm',975,154);
    c.fillStyle='white';c.font='bold 52px Arial,sans-serif';c.fillText(events.length+(zh?' 次工具调用':events.length===1?' tool call':' tool calls'),975,255,590);
    c.fillStyle='#c4c5cc';c.font='30px monospace';c.fillText(sequenceOnly?(zh?'仅顺序':'ORDER ONLY'):t('span')+'   '+time(events[last][0]),975,316);
    counts.forEach((count,i)=>{
      const y=420+53*i;
      c.fillStyle=colors[i];c.fillRect(975,y-23,21,21);c.font='30px Arial,sans-serif';
      c.fillStyle='white';c.fillText(labels()[i],1020,y);c.fillText(count,1355,y);
    });
    c.font='24px monospace';c.fillStyle='#b9bbc0';c.fillText((sample?'DEMO · ':'')+'github.com/jsksjosk199-lang/runfilm',58,920);
    return paper;
  }
  record();localize();
  return {pause,poster,isZh:()=>zh};
}

