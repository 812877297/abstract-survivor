// Neither level-up callbacks nor telemetry should serialize a full history on every tap.
let picking20=false,profile20=null,stats20=null,scheduled20=false;
function flush20(){
 scheduled20=false;
 const profile=profile20,data=stats20;profile20=stats20=null;
 if(profile&&profile.p===PROF&&profile.key===v42SaveKey())saveProf();
 if(data)v46WriteJson(V46_SAVE_KEYS.analytics,data);
}
function schedule20(){
 if(scheduled20)return;
 scheduled20=true;
 setTimeout(()=>{
   if(!scheduled20)return;
   if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(flush20,{timeout:750});
   else flush20();
 },350);
}
window.addEventListener('pagehide',flush20);
function gridKey20(x,y){
 return x>=-32768&&x<=32767&&y>=-32768&&y<=32767?x*65536+y:x+','+y;
}
const usedBuckets20=[];
let previousGrid20=null,compact20=false,cardFrame20=null;
function retainCard20(ts){
 if(MODE!=='levelup'||!G||G.v46?.modal||panel1||document.hidden){cardFrame20=null;return false}
 const a=cardFrame20;
 if(a&&a.cs===G.choices&&a.x===mouse.x&&a.y===mouse.y&&a.w===W&&a.h===H&&ts-a.t<400)return true;
 cardFrame20={cs:G.choices,x:mouse.x,y:mouse.y,w:W,h:H,t:ts};
 return false;
}
function paintGems20(left,right,top,bottom){
 for(const g of G.gems){
   if(g.x<left||g.x>right||g.y<top||g.y>bottom)continue;
   const r=g.r,x=Math.round(g.x),y=Math.round(g.y);
   ctx.fillStyle='#292345';ctx.fillRect(x-r,y-r,r*2,r*2);
   ctx.fillStyle=gemColorForXp(g.xp);ctx.fillRect(x-r+1,y-r+1,r*2-2,r*2-2);
   ctx.fillStyle='#FFF';ctx.fillRect(x-r+2,y-r+2,2,2);
 }
}
function crowd20(){
 const mobile=W<=620||H<=560||'ontouchstart' in window;
 const load=G.enemies.length+G.gems.length*.42+G.projs.length*.8+G.parts.length*.3;
 return lowFx()||AUTO_LOW||mobile&&getSet().autoLowFx!==false&&load>=(compact20?74:106);
}
