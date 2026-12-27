// Each entry is a skill rider, snapshotted at the start of the run.
const wardrobe21={
 worker:[['工牌','朝最近敌人补射一枚工牌','shot'],['纸鱼','吸回附近经验','pull'],['奖章','获得短暂护体','guard']],
 moyu:[['薄荷','额外恢复 5% 生命','heal'],['海锚','冻结范围扩大至 310','deep'],['蜜桃','释放一圈桃花冲击','wave']],
 kb:[['闪电','追打一名近敌','bolt'],['熔核','追加一枚熔岩弹','bomb'],['极光','前排额外穿透 2 个目标','pierce']],
 baba:[['金印','空投一枚追加印章','bomb'],['月影','返工标记延长 1 秒','mark'],['翡翠','召回附近经验','pull']],
 beng:[['火花','追加一圈近身爆风','wave'],['柠檬','未狂暴时额外加 6 怒气','rage'],['蓝屏','近敌停顿 0.65 秒','freeze']],
 retire:[['茶叶','额外恢复 5% 生命','heal'],['怀表','免伤延长 0.5 秒','time'],['春芽','吸回附近经验','pull']],
 chairman:[['皇冠','追击附近首领或精英','bolt'],['金币','追加两枚金币弹','pair'],['芯片','周围小怪停顿 0.65 秒','freeze']]
};
function equip21(p,c){
 const n=skinIdxOf(c.id);
 p.skin21=masterySkinLocked(c.id,n)?0:n;
 p.standard21=!!(G.fairRun||G.isDaily||G.isChallenge);
}
function emblem21(x,y,cid,i,r){
 const sk=CHAR_ART[cid].skins[i],k=Object.keys(wardrobe21).indexOf(cid);
 ctx.save();ctx.translate(x,y);ctx.scale(r/10,r/10);
 ctx.strokeStyle='#252031';ctx.lineWidth=1.8;ctx.lineJoin='round';
 const poly=(pts,col)=>{ctx.fillStyle=col;ctx.beginPath();for(let j=0;j<pts.length;j+=2)ctx.lineTo(pts[j],pts[j+1]);ctx.closePath();ctx.fill();ctx.stroke()};
 const disc=(x,y,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,6.284);ctx.fill();ctx.stroke()};
 const a=sk.fx,b=sk.fx2;
 if(k===0&&i===0){poly([-8,-7,8,-7,8,8,-8,8],a);ctx.fillStyle='#fff';ctx.fillRect(-3,-10,6,5);ctx.fillRect(-5,1,10,3)}
 else if(k===0&&i===1){poly([-10,0,0,-6,6,-2,10,-6,10,6,6,2,0,6],a);disc(-4,-1,1,'#FFF')}
 else if(k===2&&i===0)poly([0,-10,9,-10,3,-2,8,-2,-6,11,-2,2,-8,2],a);
 else if(k===6&&!i)poly([-9,7,-10,-6,-4,-1,0,-10,4,-1,10,-6,9,7],a);
 else if(k===1&&!i||k===5&&i!==1){poly([0,9,-9,0,-7,-9,-1,-4,8,-9,9,0],a);poly([0,10,-1,1,4,-3],b)}
 else if(k===3&&i===1){disc(0,0,9,a);disc(4,-3,6,b)}
 else if(k===6&&i===2||k===4&&i===2){poly([-9,-7,9,-7,9,7,-9,7],a);ctx.fillStyle=b;ctx.fillRect(-6,-3,4,3);ctx.fillRect(2,-3,4,3);ctx.fillRect(-3,2,6,2)}
 else if(k===3&&!i||k===1&&i===1){poly([-8,7,-10,1,-3,3,-3,-6,3,-6,3,3,10,1,8,7],a);disc(0,-6,4,b)}
 else if(i===2||k===2||k===4&&!i){poly([0,-11,4,-4,9,0,0,10,-9,0,-4,-4],a);poly([-5,0,0,-4,5,0,0,7],b)}
 else{disc(0,0,9,a);disc(0,0,5,b);ctx.fillStyle='#fff';ctx.fillRect(-2,-5,3,7)}
 ctx.restore();
}
function afterSkill21(p,ch){
 const key=wardrobe21[ch.id][p.standard21?0:p.skin21||0][2],d=28+p.level*2;
 const t=focus20(p,true);
 p.badgeUntil21=G.clock+1.25;
 switch(key){
 case 'shot':case 'pair':volley20(p,key==='shot'?1:2,key==='shot'?d:d*.65);break;
 case 'bolt':if(t)damageEnemy(t,d*1.5,p.x,p.y,0,{weapon:'skill',hitColor:ch.color});break;
 case 'pull':for(const g of G.gems)if(dist2(p.x,p.y,g.x,g.y)<340*340){g.x=p.x+(g.x-p.x)*.1;g.y=p.y+(g.y-p.y)*.1}break;
 case 'guard':p.inv=Math.max(p.inv,.65);break;
 case 'heal':p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.05));break;
 case 'wave':wave2(p,178,d,'skill',120);break;
 case 'bomb':shell20(p,t,d*1.25,82,.54,'印');break;
 case 'pierce':for(const q of G.projs.slice(-5))if(q.copy2==='signature')q.pierce+=2;break;
 case 'time':p.inv=Math.max(p.inv,2.5);break;
 case 'rage':if(G.rageT<=0){G.rage=Math.min(100,G.rage+6);if(G.rage>=100)startRage()}break;
 case 'deep':case 'freeze':case 'mark':
  for(const e of G.enemies){
   if(e.dead)continue;
   if(key==='mark'){if(e.mark20>G.clock)e.mark20+=1;continue}
   if(!e.boss&&normDist(e,p)<(key==='deep'?310:180))e.freeze=Math.max(e.freeze||0,key==='deep'?1:.65);
  }
 }
}
function drawBadge21(){
 const p=G.player;if(!p||p.hp<=0)return;
 const i=p.skin21||0,t=G.clock,active=p.badgeUntil21>t;
 const x=p.x+(p.face>0?-1:1)*28,y=p.y-19+Math.sin(t*3)*2;
 emblem21(x,y,G.char.id,i,8);
 if(active){
   const age=(1.25-p.badgeUntil21+t)/1.25;
   ctx.save();ctx.globalAlpha=1-age;
   for(let j=0;j<4;j++){let a=age*2+j*Math.PI/2;emblem21(p.x+Math.cos(a)*(28+age*65),p.y+Math.sin(a)*(28+age*65),G.char.id,i,9)}
   ctx.restore();
 }
}
