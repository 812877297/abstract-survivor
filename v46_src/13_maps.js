// Local canvas art and the collision model share the same world coordinates.
const sites21={
 office:['工位迷阵','#DDE4E0','#CBD6D1','#F4EAD2','#99ADA9','#255564','#78BEB6'],
 hell:['熔炉车间','#382F3A','#473A40','#58433F','#855548','#FFAC62','#EE673E'],
 beach:['潮汐栈桥','#F3E1B1','#E7CD91','#BF8756','#E9BB7A','#126D76','#39BFC0'],
 cyber:['云端机房','#15273E','#1B304B','#22405C','#355571','#78E2E7','#409CB4'],
 board:['董事会廊厅','#252537','#323045','#423546','#594654','#FFD481','#B99459'],
 vault:['年终金库','#3E524B','#4A6057','#526D61','#648174','#FFE498','#D4AB50']
};
const modeSite21={normal:'office',endless:'cyber',hell:'hell',rich:'vault',moyu:'beach'};
const pitch21=352;
let plan21=null,tile21=null;
function hash21(s){let v=57;for(let i=0;i<s.length;i++)v=(Math.imul(v,31)+s.charCodeAt(i))>>>0;return v}
function world21(){
 const v=G.v45,stage=v?.cfg,theme=stage?.mapTheme||themeId(),key=blueprints28[theme]?theme:'office';
 const id=stage?.stageId||G.daily?.date||G.modeId;
 if(plan21&&plan21.g===G&&plan21.v===v&&plan21.id===id&&plan21.key===key&&plan21.fac===G.facilities)return plan21;
 const seed=hash21(id+key);
 const avoid=[...(G.facilities||[]),...(v?.objects||[]),...(v?.npcs||[]),...(v?.exits||[]),...(v?.safeZones||[]),...(v?.pickups||[]),...(G.v46?.props||[]),v?.escort,v?.struct,v?.table,G.office?.ac].filter(o=>o&&Number.isFinite(o.x)).map(o=>({x:o.x,y:o.y,r:Math.min(100,o.r||26)}));
 const ps=stage?.playerStart||[0,0];avoid.push({x:ps[0],y:ps[1],r:50});
 return plan21={g:G,fac:G.facilities,v,id,key,seed,avoid,site:sites21[key]||sites21.office,cells:new Map(),name:stage?.name||sites21[key]?.[0]||'工位迷阵'};
}
function active21(m,o){
 if(!o.solid)return false;
 const b=G.boss||m.v?.bossV45;
 if(b&&!b.dead){
  if(m.boss!==b){m.boss=b;const p=G.player;G.center21=G.center21||{x:p.x,y:p.y}}
  const c=G.center21;
  if(Math.hypot(c.x-o.x,c.y-o.y)<395)return false;
 }else if(m.boss){m.boss=null;G.center21=null}
 return true;
}
function push21(m,o,r,tx,ty,step=0){
 if(!o||!Number.isFinite(o.x)||!Number.isFinite(o.y))return false;
 const b=cell21(m,Math.floor(o.x/pitch21),Math.floor(o.y/pitch21),o.x,o.y,r),dx=o.x-b.x,dy=o.y-b.y;
 const ax=b.w/2+r-Math.abs(dx),ay=b.h/2+r-Math.abs(dy);
 if(ax<=0||ay<=0||!active21(m,b))return false;
 if(ax<ay){o.x+=dx<0?-ax:ax;if(step>0)o.y+=Math.sign(dy||ty-b.y||1)*step}
 else{o.y+=dy<0?-ay:ay;if(step>0)o.x+=Math.sign(dx||tx-b.x||1)*step}
 return true;
}
function clear21(o,r=22){
 if(G&&G.player&&o)push21(world21(),o,r);
 return o;
}
function step21(){
 const m=world21(),p=G.player;
 push21(m,p,p.r);
 const a=G.office;
 if(a?.room&&a.room!==m.lastRoom){clear21(a.room,36);m.lastRoom=a.room}
 for(const q of G.chests||[])if(!q.dead)push21(m,q,25);
 if(m.v)for(const q of m.v.pickups)if(!q.dead)push21(m,q,21);
}
