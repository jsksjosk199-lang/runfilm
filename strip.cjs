'use strict';
// An embeddable, script-free activity strip for a README.
const {normalize}=require('./parse.js');
module.exports=function strip(source) {
  const {events}=normalize(source);
  const colors=['#91b6ff','#c1fa7a','#ff9569','#ffe26a','#59dacc','#bf9dff','#a7adb3'];
  const n=Math.min(events.length,180), step=904/n;
  const title=events.length+' tool calls over '+events.at(-1)[0]+'s';
  const lines=[];
  for (let j=0;j<n;j++) {
    const i=Math.floor(j*events.length/n), [s,k]=events[i];
    const gap=i===0?0:s-events[i-1][0];
    const h=16+Math.min(78,Math.log2(gap+1)*14);
    const x=(28+step*(j+.5)).toFixed(2);
    lines.push('<path stroke="'+colors[k]+'" stroke-width="'+Math.min(18,step*.72).toFixed(2)+'" d="M'+x+' 150v-'+h.toFixed(1)+'"/>');
  }
  const counts=colors.map(()=>0);
  for(const [,k] of events) counts[k]++;
  const legend=['Inspect','Edit','Run','Test','Web','Agent','Other'].map((v,k)=>
    '<text x="'+(28+131*k)+'" y="188" font-size="16" fill="'+colors[k]+'">'+v+' '+counts[k]+'</text>');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="214" viewBox="0 0 960 214" role="img" font-family="Arial,sans-serif">'+
    '<title>Runfilm · '+title+'</title><rect width="960" height="214" rx="18" fill="#16171a"/>'+
    '<text x="28" y="36" fill="#c1fa7a" font-size="23" font-weight="bold">Runfilm</text>'+
    '<text x="932" y="36" text-anchor="end" font-size="19" fill="#eeeeef">'+title+(events.length>n?' · sampled':'')+'</text>'+
    lines.join('')+legend.join('')+'</svg>\n';
};
