// The main projectile doubles as the live flip-flop during wind-up and sweep.
// Hit memory follows the original projectile pool and its save/load path.
function launchCut29(w,p,s,am,evo,rage){
 const target=nearestEnemy(p.x,p.y,1000);
 const aim=target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(p.diry||0,p.dirx||p.face||1);
 const beat=p.edgeBeat29=((p.edgeBeat29||0)%3)+1;
 const fin=beat===3,reach=Math.min(170,(82+Math.min(w.lvl,8)*3+(fin?22:0)+(evo?14:0))*Math.sqrt(am));
 const count=s.count+(rage?2:0);
 const forward=beat!==2,span=fin?2.65:beat===2?2.78:2.35; // V4.6.32：去掉 2π 环形挥击，第三拍也只打前方扇形
 const life=fin?.186:.137;
 // The centre flip-flop is always aimed at the closest threat. Alternating extras
 // avoid the empty centre of an even fan.
 for(let i=0;i<count;i++){
  const offset=i?Math.ceil(i/2)*(i%2?1:-1)*(forward?1:-1):0;
  const ang=aim+offset*Math.min(evo?.34:.46,2.8/count);
  // V4.6.32：只有第三拍重击的主拖鞋会回旋，进化后也不再每拍回飞绕圈
  spawnProj({type:'slipper',x:p.x,y:p.y,ang,dist:0,maxDist:(250+6*Math.min(w.lvl,8))*am*(evo?1.25:1),
   speed:evo?515:570,rot:ang,vr:forward?14:-14,dmg:s.dmg,life:3.6,r:evo?28:(rage?19:15),
   evo,homing:evo,back:false,lead29:i===0,return29:i===0&&fin,heavy29:i===0&&fin,
   edge29:i?null:{t:0,span,dir:forward?1:-1,r:reach,dur:life,aim,beat,release:false}});
 }
 p.swingUntil29=G.clock+life;
 sound29(fin?'windHeavy':'wind',beat);
}
function arcProgress29(t){
 const u=clamp((t-.19)/.81,0,1);
 return u*(1.72-.72*u);
}
function sweep29(pr,p,dt){
 const a=pr.edge29,old=arcProgress29(a.t);
 a.t=Math.min(1,a.t+dt/a.dur);
 pr.x=p.x;pr.y=p.y;
 const now=arcProgress29(a.t);
 if(now<=old)return;
 const angle=a.aim+a.dir*(now-.5)*a.span;
 const prev=a.aim+a.dir*(old-.5)*a.span;
 const half=Math.abs(angle-prev)*.5,mid=(prev+angle)*.5;
 const vx=Math.cos(mid),vy=Math.sin(mid);
 // Damage and visual contact share the swept sector. No extra hit from the
 // departing flip-flop on enemies just struck at arm's length.
 const cand=gridQuery(G.grid,p.x,p.y,a.r+110).slice();
 for(let i=0;i<cand.length;i++){
  const e=cand[i];
  if(e.dead||pr.lastHit.has(e))continue;
  const x=e.x-p.x,y=e.y-p.y,d=Math.hypot(x,y);
  if(d>a.r+e.r)continue;
  const theta=Math.abs(Math.atan2(y*vx-x*vy,x*vx+y*vy));
  if(d>e.r+8&&theta>half+Math.asin(Math.min(1,(e.r+6)/d)))continue;
  pr.lastHit.set(e,G.clock);wake2({x:e.x,y:e.y,dmg:pr.dmg});
  damageEnemy(e,pr.dmg*(pr.heavy29?1.20:1),p.x,p.y,e.boss?0:pr.heavy29?295:155,
   {weapon:'slipper',edge29:true,heavy29:pr.heavy29,side29:a.dir,hitColor:pr.evo?'#FF7947':'#FFD467'});
 }
 if(a.t>=1){
  a.release=true;pr.rot=angle;
  if(pr.heavy29)sound29('rip',0);
 }
}
function bladeShape29(c,evo){
 // V4.6.31：恢复人字拖造型，并重绘成厚底泡沫拖 + Y 字带 + 高光描边的精致版本。
 // 仍沿用旧函数名，避免影响动作节奏、命中扇形与投射物池。
 const ink='#2A1728',base=evo?'#FF5B26':'#F59B1F',baseHi=evo?'#FFB44A':'#FFD766',baseLo=evo?'#A9271B':'#B9610C';
 const strap=evo?'#FFE27A':'#FFE9F1',strapInk='#5B2732';
 c.save();c.lineJoin='round';c.lineCap='round';
 // 软阴影
 c.save();c.globalAlpha=.26;c.fillStyle='#160A1E';c.beginPath();c.ellipse(0,7,45,23,0,0,6.283);c.fill();c.restore();
 // 侧壁厚度（泡沫底），让拖鞋有 2.5D 体积
 c.fillStyle=ink;c.beginPath();c.ellipse(0,5,44.5,21.5,0,0,6.283);c.fill();
 c.fillStyle=baseLo;c.beginPath();c.ellipse(0,3.4,42.5,19.8,0,0,6.283);c.fill();
 // 鞋底白色夹层滚边
 c.strokeStyle=evo?'#FFD27A':'#FFF3C4';c.lineWidth=2.6;c.globalAlpha=.9;
 c.beginPath();c.ellipse(0,2.2,41.2,18.4,0,0.15,Math.PI-0.15);c.stroke();c.globalAlpha=1;
 // 鞋面轮廓：鞋头宽圆、足弓收腰、鞋跟圆润
 function solePath(){
  c.beginPath();
  c.moveTo(-41,-7);
  c.bezierCurveTo(-48,-22,-33,-27,-20,-23);
  c.bezierCurveTo(-9,-20,-4,-17,8,-18);
  c.bezierCurveTo(22,-20,34,-28,45,-21);
  c.bezierCurveTo(54,-13,53,15,43,21);
  c.bezierCurveTo(33,27,22,19,8,18);
  c.bezierCurveTo(-4,17,-9,21,-21,23);
  c.bezierCurveTo(-35,27,-48,21,-44,5);
  c.closePath();
 }
 const g=c.createLinearGradient(-38,-25,36,25);
 g.addColorStop(0,baseHi);g.addColorStop(.46,base);g.addColorStop(1,baseLo);
 solePath();c.fillStyle=ink;c.lineWidth=4.2;c.strokeStyle=ink;c.stroke();
 solePath();c.fillStyle=g;c.fill();
 // 鞋底上沿高光
 c.save();solePath();c.clip();
 c.strokeStyle='rgba(255,255,255,.54)';c.lineWidth=3.2;
 c.beginPath();c.moveTo(-32,-22);c.bezierCurveTo(-16,-19,10,-23,36,-24);c.stroke();
 c.strokeStyle='rgba(96,35,12,.25)';c.lineWidth=2.4;
 c.beginPath();c.moveTo(-34,23);c.bezierCurveTo(-16,20,20,23,40,18);c.stroke();
 c.restore();
 // 内凹脚床
 c.save();
 c.translate(0,1);c.scale(.86,.82);
 solePath();
 const gf=c.createLinearGradient(0,-24,0,24);
 gf.addColorStop(0,evo?'#C43A1D':'#D87C13');gf.addColorStop(1,evo?'#7E1C17':'#9F530C');
 c.fillStyle=gf;c.fill();c.strokeStyle='rgba(42,23,40,.65)';c.lineWidth=2.2;c.stroke();
 c.restore();
 // 脚床防滑颗粒（两排小圆点）
 c.fillStyle='rgba(255,234,178,.32)';
 for(let i=0;i<5;i++){
  c.beginPath();c.arc(-30+i*6.2,-11,1.35,0,6.283);c.fill();
  c.beginPath();c.arc(-30+i*6.2,11,1.35,0,6.283);c.fill();
 }
 // 后跟小标：一枚小星徽，进化后变成金色火焰徽
 c.save();c.translate(-28,0);c.rotate(-.16);
 c.fillStyle=evo?'#FFE58A':'#FFE9B0';c.strokeStyle=ink;c.lineWidth=2;
 c.beginPath();
 for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?3.4:8.2;const px=Math.cos(a)*r,py=Math.sin(a)*r;if(i===0)c.moveTo(px,py);else c.lineTo(px,py)}
 c.closePath();c.fill();c.stroke();
 c.restore();
 // Y 字人字带：先画暗色压边与投影，再画亮带和白色高光
 function strapPath(){
  c.beginPath();
  c.moveTo(24,-1);
  c.quadraticCurveTo(10,-3,-7,-21);
  c.moveTo(24,-1);
  c.quadraticCurveTo(10,2,-7,21);
  c.moveTo(24,-1);
  c.quadraticCurveTo(35,-1,42,0);
 }
 c.save();c.translate(0,2.2);
 c.strokeStyle='rgba(60,24,30,.45)';c.lineWidth=10;c.lineCap='round';strapPath();c.stroke();
 c.restore();
 c.strokeStyle=strapInk;c.lineWidth=11;c.lineCap='round';strapPath();c.stroke();
 c.strokeStyle=strap;c.lineWidth=7;c.lineCap='round';strapPath();c.stroke();
 c.strokeStyle=evo?'#FFF9D0':'#FFFFFF';c.lineWidth=2.2;c.globalAlpha=.8;strapPath();c.stroke();c.globalAlpha=1;
 // 人字柱（脚趾夹点）
 c.beginPath();c.arc(25,-1,7.4,0,6.283);c.fillStyle=strapInk;c.fill();
 c.beginPath();c.arc(25,-1,4.8,0,6.283);c.fillStyle=strap;c.fill();
 c.beginPath();c.arc(23.6,-2.5,1.7,0,6.283);c.fillStyle='#FFFFFF';c.fill();
 // 小水滴/泡沫装饰点，增加精致感
 c.fillStyle=evo?'#FFE8A0':'#FFF8DB';
 c.beginPath();c.arc(39,-8,2.1,0,6.283);c.fill();
 c.beginPath();c.arc(43,7,1.4,0,6.283);c.fill();
 // 进化版：鞋跟火焰与金色轮廓光，但轮廓依然是拖鞋
 if(evo){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.75;
  c.fillStyle='#FF7A22';
  c.beginPath();c.moveTo(-42,-5);c.quadraticCurveTo(-58,-9,-55,1);c.quadraticCurveTo(-50,4,-43,6);c.closePath();c.fill();
  c.beginPath();c.moveTo(-41,4);c.quadraticCurveTo(-54,9,-48,13);c.quadraticCurveTo(-45,9,-39,8);c.closePath();c.fill();
  c.restore();
 }
 c.restore();
}
const edgeImages29={};
function edgeImage29(evo){
 const id=evo?'slipperEvo':'slipper';
 if(!edgeImages29[id]){
  const cv=surface28(240,144),c=cv.getContext('2d');c.scale(2,2);c.translate(60,36);
  bladeShape29(c,evo);edgeImages29[id]=cv;
 }
 return edgeImages29[id];
}
function ribbon29(r,start,end,width,color){
 const span=end-start,n=Math.max(4,Math.ceil(Math.abs(span)*5.2));
 ctx.beginPath();
 for(let i=0;i<=n;i++){
  const t=i/n,theta=start+t*span,R=r-(1-t)*(1-t)*width*.8;
  ctx.lineTo(R*Math.cos(theta),R*Math.sin(theta))
 }
 for(let i=n;i>=0;i--){
  const t=i/n,theta=start+t*span,R=r-(1-t)*(1-t)*width*.8-width*(.12+.88*t)*Math.sin(t*2.88);
  ctx.lineTo(R*Math.cos(theta),R*Math.sin(theta))
 }
 ctx.closePath();ctx.fillStyle=color;ctx.fill()
}
function drawSwing29(pr){
 const a=pr.edge29,p=G.player,fin=pr.heavy29;
 const progress=arcProgress29(a.t),wind=Math.max(0,1-a.t/.19);
 const angle=a.aim+a.dir*((progress-.5)*a.span+.23*wind);
 const length=Math.min(a.span*progress,fin?4.8:2.22);
 const tail=angle-a.dir*length;
 const r=a.r,bright=pr.evo||fin;
 ctx.save();ctx.translate(p.x+(renderPose1.dx||0),p.y+(renderPose1.dy||0)-5);
 if(length>.01){
  // 挥击轨迹：暖橙泡沫拖尾，不是刀光
  ribbon29(r,tail,angle,r*.25,bright?'rgba(255,95,35,.55)':'rgba(255,169,58,.50)');
  ribbon29(r+2,tail,angle,r*.125,bright?'#FFE07A':'#FFE9B0');
  ribbon29(r+3,tail,angle,r*.06,'#FFFDEA');
  if(!compact20&&!lowFx()){
   ribbon29(r*.74,tail+.12*a.dir,angle,r*.052,'#FFFAAC');
   ribbon29(r*1.06,tail,angle,r*.022,bright?'#FFD087':'#FFE4B4');
  }
 }
 // 风阻尘土：起手时在脚边扫起一缕白烟
 if(wind>.1&&!compact20&&!lowFx()){
  ctx.save();ctx.rotate(a.aim);ctx.globalAlpha=.32*wind;
  ctx.fillStyle='#FFF2CF';ctx.beginPath();ctx.ellipse(-10,0,r*.22,r*.1,0,0,6.283);ctx.fill();
  ctx.restore();
 }
 ctx.rotate(angle);ctx.scale(1,a.dir);
 // 大号人字拖贴着挥击弧线甩出；拖的朝向为径向，命中范围与视觉一致
 const len=Math.max(56,r*.94),hgt=len*.60;
 const cx=Math.max(28,r*.56);
 const img=edgeImage29(bright);
 ctx.save();ctx.translate(cx,0);
 // 蓄力期轻摆，挥出后随弧线自旋，手感更像“甩拖鞋”
 const spin=(wind>.02?Math.sin((1-wind)*6.283):Math.sin(progress*6.283+a.beat))*0.28+(fin?progress*1.7*a.dir:0);
 ctx.rotate(spin);
 ctx.scale(1,a.dir);
 ctx.drawImage(img,-len*.5,-hgt*.5,len,hgt);
 if(bright){
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.42+.22*Math.sin(G.clock*14);
  ctx.fillStyle='#FF9B33';ctx.beginPath();ctx.ellipse(-len*.12,0,len*.36,hgt*.32,0,0,6.283);ctx.fill();
  ctx.restore();
 }
 ctx.restore();
 ctx.restore();
}
function flyingCut29(pr){
 if(pr.edge29&&!pr.edge29.release){drawSwing29(pr);return}
 const angle=pr.back?Math.atan2(G.player.y-pr.y,G.player.x-pr.x):pr.ang;
 const strong=!!(pr.evo||pr.heavy29),r=pr.r*(strong?1.07:1.22);
 const len=Math.max(36,r*(strong?3.05:2.72)),hgt=len*.60;
 const img=edgeImage29(strong);
 ctx.save();ctx.translate(pr.x,pr.y);
 // 地面影子
 ctx.save();ctx.globalAlpha=.22;ctx.fillStyle='#15091C';ctx.beginPath();ctx.ellipse(3,7,len*.42,hgt*.29,0,0,6.283);ctx.fill();ctx.restore();
 // 飞行轨迹：暖色奶油速度线 + 进化版火焰拖尾
 const dirx=Math.cos(angle),diry=Math.sin(angle);
 if(!compact20&&!lowFx()){
  ctx.save();ctx.globalAlpha=strong?.55:.42;ctx.lineCap='round';
  for(let i=0;i<3;i++){
   const off=(i-1)*hgt*.25;
   ctx.strokeStyle=strong?(i===1?'#FFE27A':'#FF7A2A'):(i===1?'#FFE6A8':'#F7A63C');
   ctx.lineWidth=Math.max(1.6,r*(i===1?.42:.28));
   ctx.beginPath();
   ctx.moveTo(-dirx*len*(.35+i*.12)-diry*off,-diry*len*(.35+i*.12)+dirx*off);
   ctx.quadraticCurveTo(-dirx*len*.82-diry*off*1.4,-diry*len*.82+dirx*off*1.4,-dirx*len*(1.02+i*.1)-diry*off*.5,-diry*len*(1.02+i*.1)+dirx*off*.5);
   ctx.stroke();
  }
  ctx.restore();
 }
 // 拖鞋本体：整只旋转飞行，不再呈现刀刃轮廓
 ctx.rotate(pr.rot);
 ctx.drawImage(img,-len*.5,-hgt*.5,len,hgt);
 if(strong){
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.34+.12*Math.sin(G.clock*16+pr.x*.02);
  ctx.strokeStyle='#FFD56B';ctx.lineWidth=Math.max(2,r*.11);
  ctx.beginPath();ctx.arc(0,0,len*.45,0,6.283);ctx.stroke();
  ctx.restore();
 }
 ctx.restore();
}