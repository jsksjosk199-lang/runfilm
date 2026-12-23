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
function render(data,isSample) {
  const zh=player?.isZh()??startZh;
  player?.pause();
  current=Runfilm.normalize(data);sample=isSample;
  player=mount(current.events,zh,sample,false);
  $('status').textContent='';
}
async function loadFile(file) {
  if (!file) return;
  const n=++generation, status=$('status');
  status.className='editor';
  try {
    if (file.size>Runfilm.BYTES) throw Error('size');
    const src=await file.text();
    if (n!==generation) return;
    const {data,skipped,duplicates,untimed}=Runfilm.parse(src);
    render(data,false);
    status.textContent=player.isZh()
      ? '已载入 '+data.events.length+' 次操作 · 跳过 '+skipped+' 行无效 JSON · 去重 '+duplicates+' 次 · 沿用前一时间 '+untimed+' 次'
      : data.events.length+' calls loaded · '+skipped+' malformed lines · '+duplicates+' duplicates · '+untimed+' missing or invalid times';
  } catch {
    if (n!==generation) return;
    status.className='editor bad';
    status.textContent=player.isZh()?'未导入。请使用含工具调用的 JSONL 或 Runfilm JSON，最大 64 MiB、2 万次调用。仍显示原回放。':'Could not import. Use a JSONL with tool calls or Runfilm JSON, up to 64 MiB and 20,000 calls. Previous replay retained.';
  }
}
function download(blob,name) {
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
$('saveHtml').onclick=()=>{
  const data=Runfilm.normalize(current);
  const init='mount('+JSON.stringify(data.events)+','+player.isZh()+','+sample+',true);';
  const html='<!doctype html>\n'+model.outerHTML.replace('</body>',()=>'<script>'+mount.toString()+'\n'+init+'<\/script></body>');
  download(new Blob([html],{type:'text/html;charset=utf-8'}),'runfilm.html');
};
$('savePng').onclick=()=>player.poster().toBlob(blob=>{if (blob) download(blob,'runfilm.png');});
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value='';};
$('demo').onclick=()=>{generation++;render(demo(),true);};
window.ondragover=e=>{e.preventDefault();document.body.classList.add('drop');};
window.ondragleave=()=>document.body.classList.remove('drop');
window.ondrop=e=>{e.preventDefault();document.body.classList.remove('drop');loadFile(e.dataTransfer.files[0]);};
render(demo(),true);
