'use strict';
const $ = id=>document.getElementById(id);
const qs = new URLSearchParams(location.search);
const startZh = qs.has('lang') ? qs.get('lang')==='zh' : navigator.language.startsWith('zh');
const model = document.documentElement.cloneNode(true);
model.querySelectorAll('script,.editor').forEach(node=>node.remove());
let current, player, sample, generation=0;

function demo() {
  let seed=76,sec=0;
  const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  const phases=['000000024406','1111200112','3332221110','555111244','0011123311','3333000200'];
  return {runfilm:1,events:Array.from({length:144},(_,i)=>{
    const pool=phases[Math.floor(i/24)];
    const k=+pool[Math.floor(rand()*pool.length)];
    if (i) sec+=1+Math.floor(rand()**3*34);
    return [sec,k];
  })};
}
let only=false, notice, previousURL=false;
function report(en='',zh='',error=false) {
  notice={en,zh,error};
  $('status').className=error?'editor bad':'editor';
  $('status').textContent=player?.isZh()?zh:en;
}
document.addEventListener('runfilm-language',()=>{
  if(notice) report(notice.en,notice.zh,notice.error);
});
function lock(flag) {
  for (const id of ['savePng','saveSvg','saveHtml','share']) $(id).disabled=flag;
  if (flag) {
    $('shareBox').close();
    $('address').value='';
    $('review').value='';
    player?.pause();
  }
}
function clearSequence() {
  if (!previousURL) return;
  previousURL=false;
  try { history.replaceState(null,'',location.pathname+location.search); } catch { /* file URL */ }
}
function render(data,isSample,sequence=false) {
  const zh=player?.isZh()??startZh;
  player?.pause();
  current=Runfilm.normalize(data);sample=isSample;only=sequence;
  player=mount(current.events,zh,sample,false,only);
  lock(false);report();
}
async function loadFile(file) {
  if (!file) return;
  const n=++generation;
  lock(true);
  report('Reading locally…','正在本机读取…');
  try {
    if (file.size>Runfilm.BYTES) throw Error('size');
    const src=await file.text();
    if (n!==generation) return;
    const {data,skipped,duplicates,untimed}=Runfilm.parse(src);
    clearSequence();
    render(data,false,data.events.at(-1)[0]===0);
    report(data.events.length+' calls · '+skipped+' malformed lines · '+duplicates+' duplicates · '+untimed+' missing or invalid times',
      '已载入 '+data.events.length+' 次操作 · 跳过 '+skipped+' 行无效 JSON · 去重 '+duplicates+' 次 · 沿用前一时间 '+untimed+' 次');
  } catch (error) {
    if (n!==generation) return;
    const size=['size','limit'].includes(error.message);
    report((size?'Limit: 64 MiB and 20,000 calls.':'No supported tool calls found.')+' Showing previous replay. To share, open a valid file or load the demo.',
      (size?'超过 64 MiB 或 2 万次调用。':'未读到支持的工具调用。')+'仍显示上一份回放，已暂停分享。请重新打开有效文件或载入示例。',true);
  }
}
function download(blob,name) {
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
$('saveHtml').onclick=()=>{
  const data=Runfilm.normalize(current);
  const init='mount('+JSON.stringify(data.events)+','+player.isZh()+','+sample+',true,'+only+');';
  const html='<!doctype html>\n'+model.outerHTML.replace('</body>',()=>'<script>'+mount.toString()+'\n'+init+'<\/script></body>');
  download(new Blob([html],{type:'text/html;charset=utf-8'}),'runfilm.html');
};
$('savePng').onclick=()=>{
  const n=generation;
  player.poster().toBlob(blob=>{if(blob && n===generation) download(blob,'runfilm.png');});
};
$('saveSvg').onclick=()=>download(new Blob([RunfilmStrip(current,{sequenceOnly:only})],{type:'image/svg+xml;charset=utf-8'}),'runfilm.svg');
function shareFormat(review) {
  const zh=player.isZh();
  $('linkMode').setAttribute('aria-pressed',String(!review));
  $('reviewMode').setAttribute('aria-pressed',String(review));
  $('address').hidden=review;
  $('review').hidden=!review;
  $('copyState').textContent='';
  $('copyLink').textContent=review?(zh?'复制 Markdown':'Copy Markdown'):(zh?'复制链接':'Copy link');
  const field=review?$('review'):$('address');
  if (review) {
    field.scrollTop=0;
    field.setSelectionRange(0,0);
  } else {
    field.focus();
    field.select();
  }
}
$('linkMode').onclick=()=>shareFormat(false);
$('reviewMode').onclick=()=>shareFormat(true);
$('share').onclick=()=>{
  player.pause();
  const link=Sequence.encode(current,sample);
  $('copyState').textContent=link?'':player.isZh()?'超过 1800 次调用。为保留所有操作，请改用 HTML 文件。':'Over 1,800 calls. Save the HTML file to keep every action.';
  $('address').value=link || '';
  $('review').value=link?Sequence.markdown(current,{demo:sample,zh:player.isZh()}):'';
  $('review').hidden=true;
  $('formats').hidden=!link;
  $('address').hidden=!link;
  $('copyLink').disabled=!link;
  $('copyLink').textContent=player.isZh()?'复制链接':'Copy link';
  $('shareBox').showModal();
  if (link) shareFormat(false);
};
$('copyLink').onclick=async()=>{
  const n=generation;
  const field=$('review').hidden?$('address'):$('review');
  try {
    await navigator.clipboard.writeText(field.value);
    if (n===generation && !field.hidden) $('copyState').textContent=player.isZh()?'已复制。分享前请确认操作顺序可以公开。':'Copied. Review the sequence before sharing.';
  } catch {
    if (n!==generation || field.hidden || !$('shareBox').open) return;
    field.focus();
    field.select();
    $('copyState').textContent=player.isZh()?'复制受限。已选中文本，请手动复制。':'Clipboard unavailable. Copy the selected text manually.';
  }
};
$('closeShare').onclick=()=>$('shareBox').close();
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value='';};
$('demo').onclick=()=>{generation++;clearSequence();render(demo(),true);};
window.ondragover=e=>{e.preventDefault();document.body.classList.add('drop');};
window.ondragleave=()=>document.body.classList.remove('drop');
window.ondrop=e=>{
  e.preventDefault();
  document.body.classList.remove('drop');
  const files=e.dataTransfer?.files;
  if (files?.length!==1) {
    // Cancel any pending read so it cannot re-enable a previous replay's exports.
    ++generation;
    lock(true);
    report('Drop one session file at a time. Sharing is paused. Open one file or load the demo to resume.',
      '请一次只拖入一个会话文件。已暂停分享，重新打开一个文件或载入示例即可恢复。',true);
    return;
  }
  loadFile(files[0]);
};
function fromURL() {
  const fragment=location.hash;
  if (player && !previousURL && !/^#[dr]1=/.test(fragment)) return;
  ++generation;lock(true);
  const share=Sequence.decode(fragment);
  previousURL=Boolean(fragment);
  if (share) {
    render(share.data,share.demo,true);
    report('Shared sequence · timing removed. Open your own session to create a new replay.',
      '收到一份只含操作顺序的回放。打开自己的会话即可生成新回放。');
  } else {
    render(demo(),true);
    if (/^#[dr]1=/.test(fragment)) {
      lock(true);
      report('Invalid sequence link. Showing demo with exports paused.','回放链接无效。当前为示例，已暂停导出。',true);
    }
  }
}
window.addEventListener('hashchange',fromURL);
fromURL();
