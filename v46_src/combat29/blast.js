// Cached weapon art. Impact rings inherit the simulation's own lifetimes, freeze on
// pause and are recycled with G.rings; drawing never advances the combat RNG.
const blastInk29='#191837',blastIvory29='#FFFCDF',blastArt29=new Map();
function blastStamp29(type,tag,big){
 const key=type+':'+tag+':'+(big?1:0);
 let img=blastArt29.get(key);if(img)return img;
 img=document.createElement('canvas');img.width=img.height=104;
 const c=img.getContext('2d'),ink=blastInk29,iv=blastIvory29;
 c.translate(52,52);c.lineJoin='round';c.lineCap='round';
 function disk(x,y,r,f,l=0){
  c.beginPath();c.arc(x,y,r,0,6.29);c.fillStyle=f;c.fill();
  if(l){c.lineWidth=l;c.strokeStyle=ink;c.stroke()}
 }
 function path(p,col,w=0,closed=false){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  if(!w||closed){c.closePath();c.fillStyle=col;c.fill()}
  if(w){c.lineWidth=w;c.strokeStyle=closed?ink:col;c.stroke()}
 }
 if(type==='horn'){
  path([-24,3,-12,3,-6,25,-19,25],ink,3,true);
  path([-20,9,-15,10,-11,21,-17,21],'#4D628E');
  path([-37,-8,-15,-11,19,-28,19,21,-15,9,-37,6],'#F06B37',4,true);
  path([-35,-6,-14,-9,16,-24,17,1,-35,2],iv);
  path([-13,-11,-13,9,-25,8,-25,-11],big?'#36D9DB':'#E99F37',3,true);
  path([-6,-7,12,-15],'#FFD153',4);
  c.save();c.translate(18,-3);c.scale(.57,1);
  disk(0,0,28,big?'#65F2EE':'#FFCA54',5);disk(0,0,22,ink);
  disk(-2,0,15,big?'#3350A3':'#913D3A');disk(-5,0,9,iv,3);c.restore();
  if(big)path([-21,-15,-28,-27,-17,-23,-13,-34,-7,-24,3,-29,0,-20],'#FFCD59',3,true);
 }else{
  const hot=big||tag==='急'||tag==='核';
  path([-7,-31,-7,-41,7,-41,7,-31],'#647096',4,true);
  const shade=c.createLinearGradient(0,-32,0,36);
  shade.addColorStop(0,hot?'#FFF481':'#FFFBC3');shade.addColorStop(.44,hot?'#FF9351':'#FFE254');
  shade.addColorStop(1,hot?'#E34136':'#EA862F');
  disk(0,3,35,shade,5);
  path([-27,-6,-24,-14,-15,-22,-8,-23],iv,4);
  if(tag==='乐'||tag==='典'){
   for(const x of [-15,15])path([x-6,-1,x,-7,x+6,-1],ink,5);
   path([-17,7,16,7,10,17,0,22,-10,18],ink,3,true);
   path([-8,16,0,12,8,16,0,20],'#FF7467');
  }else if(tag==='麻'||tag==='寄'){
   for(const x of [-13,13]){
    path([x-5,-9,x+5,1],ink,5);path([x+5,-9,x-5,1],ink,5)
   }
   disk(0,13,7,ink);
  }else{
   for(const side of [-1,1]){
    c.save();c.scale(side,1);
    path([4,-2,22,-8,17,3,9,5],iv,3,true);disk(12,0,3,ink);
    path([4,-4,24,-13],ink,5);c.restore()
   }
   path([-16,11,-4,7,11,8,17,17,4,14,-15,19],iv,3,true);
   path([-6,10,-5,15,3,9,5,13],ink,2);
  }
  if(big){
   for(const d of [-1,1]){
    c.save();c.scale(d,1);path([28,-10,44,-21,41,2,33,19,27,11],'#59608E',3,true);
    path([34,-5,40,-12,35,6],'#63FCFD');c.restore();
   }
   path([-15,-27,-20,-44,-7,-37,0,-49,8,-37,20,-44,14,-27],'#FFC84F',3,true);
  }
  if(tag==='印'||tag==='改'||tag==='金'){
   disk(24,27,16,tag==='金'?'#FFE695':'#FF7642',3);
   c.fillStyle=ink;c.font='900 22px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText(tag,24,28)
  }
 }
 blastArt29.set(key,img);return img;
}
function drawBlastBombs29(air,left,right,top,bottom){
 if(!G.bombs.length)return;
 const low=compact20||perfLow();
 let budget=low?5:14;
 for(const b of G.bombs){
  const x=air?b.x:b.tx,y=air?b.y:b.ty,sz=air?90:b.radius;
  if(x+sz<left||x-sz>right||y+sz<top||y-sz>bottom)continue;
  if(b.mini&&(budget--<=0||!air))continue;
  const k=Math.min(1,b.t/b.dur);
  ctx.save();ctx.translate(x,y);
  if(!air){
   // Friendly landing marks: small gold wedges rather than enemy-red warning zones.
   ctx.rotate(k*.65);ctx.globalAlpha=.42+.36*k;ctx.lineCap='round';
   const R=b.radius;
   for(let i=0;i<4;i++){
    ctx.rotate(Math.PI*.5);ctx.beginPath();ctx.arc(0,0,R,-.30,.30);
    ctx.strokeStyle='#57402C';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle='#FFEF79';ctx.lineWidth=2;ctx.stroke();
    if(!low){
     ctx.beginPath();const a=R*(.44+.54*k);
     ctx.moveTo(a,-5);ctx.lineTo(a+7,0);ctx.lineTo(a,5);ctx.stroke()
    }
   }
   ctx.fillStyle='#24183F88';ctx.beginPath();ctx.ellipse(0,0,(b.big?29:16)*(.3+.7*k),4+4*k,0,0,6.29);ctx.fill();
  }else{
   const rad=b.big?35:b.mini?11:18;
   const dx=b.tx-b.sx,dy=b.ty-b.sy-(b.bondNuke?26:70)*Math.PI*Math.cos(k*Math.PI);
   if(!low&&!b.mini){
    ctx.save();ctx.rotate(Math.atan2(dy,dx));
    const len=rad*(2+1.3*k);
    for(let i=0;i<3;i++){
     const m=(i-1)*rad*.57;
     ctx.beginPath();ctx.moveTo(0,m-6);ctx.lineTo(-len*(i===1?1.3:.9),m*1.45);ctx.lineTo(0,m+6);
     ctx.fillStyle=i===1?'#FFF5A5':'#F99A44CB';ctx.fill()
    }
    ctx.restore()
   }
   ctx.rotate((dx>0?1:-1)*(.28*Math.sin(k*6.28)-.18));
   ctx.scale(1-.12*k,1+.16*k);
   const w=rad*1.42;
   ctx.drawImage(blastStamp29('bomb',b.glyph,!!b.big),-w,-w,w*2,w*2);
  }
  ctx.restore();
 }
}
function drawBlastRing29(r){
 const t=clamp(1-r.life/r.dur,0,1),a=1-t,k=1-a*a*a,R=r.max*k;
 const low=compact20||perfLow(),horn=r.blast29==='horn',beat=r.beat29||0;
 if(R<1)return;
 ctx.save();ctx.translate(r.x,r.y);ctx.lineCap='round';ctx.globalAlpha=a*(horn?.90:r.mini29?.60:.84);
 const arc=(q,from,to,color,w)=>{
  ctx.beginPath();ctx.arc(0,0,q,from,to);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
 };
 if(horn){
  // Concentric pressure fronts and short, alternating radial equalizer bars.
  const c=beat?(beat%2?'#5AE7EC':'#FFC139'):'#FFB335';
  arc(R,0,6.29,'#532E5688',8*a+2);arc(R,0,6.29,c,5*a+2);
  if(!low){
   arc(R*.98,0,6.29,'#FFFFDB',2.5);arc(R*.79,0,6.29,c,2);
   ctx.save();ctx.rotate(beat*.52+t*.38);
   const n=Math.min(52,Math.floor(R/7)+10);
   ctx.beginPath();
   for(let i=0;i<n;i++){
    const b=i*6.283/n,u=Math.cos(b),v=Math.sin(b),h=R*.92;
    const len=Math.min(h*.19,(beat?20:15)*(1+.7*Math.sin(b*7+t*18)))*(i%3?1:.45);
    ctx.moveTo(h*u,h*v);ctx.lineTo((h-len)*u,(h-len)*v)
   }
   ctx.strokeStyle=beat?'#F4FFFF':'#FFF6AB';ctx.lineWidth=3;ctx.stroke();ctx.restore()
  }
  if(!beat||t<.5||beat>=3){
   const plate=blastStamp29('horn','',beat>0),z=(beat?1.07:.93)*(.76+.28*Math.sin(Math.PI*t));
   for(let d=-1;d<2;d+=2){
    ctx.save();ctx.scale(d*z,z);
    ctx.translate(34+20*k-11*Math.sin(6.28*t),-12);ctx.rotate(-.19+.22*Math.sin(t*6.28));
    ctx.drawImage(plate,-32,-32,64,64);ctx.restore()
   }
  }
 }else{
  const major=r.big29,mini=r.mini29;
  // A hot star-shaped contact, curling outer fragments and three pressure cuts;
  // no opaque full-radius fill. All detail remains under enemy bars and the player.
  ctx.rotate((r.x+r.y)*.024+t*.25);
  if(!mini&&t<.62){
   const n=major?12:9,s=Math.min(R*.8,major?93:63)*(1-t);
   ctx.beginPath();
   for(let i=0;i<n*2;i++){
    const p=i*Math.PI/n,v=s*(i%2?.33:i%3?.84:1.2);
    ctx.lineTo(Math.cos(p)*v,Math.sin(p)*v)
   }
   ctx.closePath();ctx.strokeStyle='#8C3828';ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle='#FFBE46';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#FFF7B8';ctx.fill()
  }
  const color=major?'#FF9D29':'#FFD45B';
  for(let i=0;i<3;i++){
   const b=i*2.094;
   arc(R,b+.03,b+1.88,color,(major?11:mini?4:8)*a+1);
   if(!low&&!mini)arc(R*.96,b+.18,b+1.57,'#FFF8D9',3);
  }
  if(!low&&!mini){
   const n=major?14:8;
   ctx.fillStyle='#FFF1A6';ctx.beginPath();
   for(let i=0;i<n;i++){
    const b=i*6.283/n,u=Math.cos(b),v=Math.sin(b),q=R*(i%2?.83:.74),h=R*(i%2?1.10:1.01);
    ctx.moveTo(q*u-4*v,q*v+4*u);ctx.lineTo(h*u,h*v);ctx.lineTo(q*u+4*v,q*v-4*u)
   }
   ctx.fill();
  }
 }
 ctx.restore()
}
