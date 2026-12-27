// Base attributes are applied as deltas to preserve permanent upgrades.
const jobs20={
 worker:['机动突围','slipper','通勤飞拖',110,100,104,16,15,'每三轮追加一次近身冲击','抢班冲刺：回18%血，6秒加速并提攻速','移动收经验，冲进缺口再脱身'],
 moyu:['据点防守','horn','静音声场',100,102,96,14,16,'免查岗，站定回血并强化声波','午休结界：减伤5秒，击退并冻住近敌','守在补给旁，等敌人进入声场'],
 kb:['直线穿透','keyboard','连发机械键',90,101,107,20,14,'每三轮追加两枚侧翼穿透键','回车齐射：向最近目标发射三排穿透键','把追兵引成一列，侧移瞄准'],
 baba:['控场标记','bomb','需求空投',105,98,98,15,17,'升级四选一，空投附加小型延时炸弹','紧急返工：定身近敌并标记，4秒增伤25%','先定住人群再集中轰炸'],
 beng:['近战爆发','horn','红温扩音器',96,104,103,21,13,'怒气获取加40%，近身追加短波','破防宣言：怒气加28，残血时冲击翻倍','贴边绕圈，半血时打出冲击'],
 retire:['续航反击','slipper','养生回旋拖',135,94,91,12,19,'双向飞拖，濒危时每局自救一次','太极推手：回22%血，免伤2秒并推开敌群','用反向飞拖清后路，保留技能应急'],
 chairman:['资源调度','bomb','分红礼炮',98,103,99,17,18,'金币加12%，隔轮向精英追加礼炮','董事会：牵引周围小怪，向首领或近敌连轰','先聚怪再引爆，优先压制精英']
};
for(const c of CHARS){
 const [role,base,arm,hp,atk,spd,crit,cd,passive,skill,tip]=jobs20[c.id],art=CHAR_ART[c.id];
 Object.assign(art,{title:role,stats:{hp:String(hp),atk:atk+'%',spd:spd+'%',crit:crit+'%'},desc:tip});
 Object.assign(c,{role,base,arm,tip,passive,skillName:skill,skillCd:cd,apply(p){
   p.maxHp+=hp-100;p.speedMul*=spd/100;p.crit+=(crit-18)/100;p.dmgMul*=atk/100;
   p.job20=c.id;p.shots20=0;p.weapons[0].id=base;
   if(c.id==='chairman')p.goldMul*=1.12;
   if(c.id==='beng')p.rageMul*=1.4;
   if(c.id==='retire')p.charRetire=true;
   if(c.id==='baba')p.charBaba=true;
   if(c.id==='moyu')p.charMoyu=true;
 }});
}
function focus20(p,prefer){
 let best=null,score=810*810;
 for(const e of G.enemies){
   if(e.dead)continue;
   let d=dist2(p.x,p.y,e.x,e.y);if(d>score&&d>810*810)continue;
   if(prefer&&(e.elite||e.boss||e.special))d-=e.boss?2e6:1e6;
   if(d<score){score=d;best=e}
 }
 return best;
}
function volley20(p,n,dmg){
 const t=focus20(p,false),a=t?Math.atan2(t.y-p.y,t.x-p.x):Math.atan2(p.diry,p.dirx);
 for(let j=0;j<n;j++){
   const angle=a+(j-(n-1)/2)*(n===2?.42:.15);
   spawnProj({type:'key',x:p.x,y:p.y,r:10,vx:Math.cos(angle)*690,vy:Math.sin(angle)*690,pierce:4,dmg,rot:0,letter:'↵',life:1.12,hit:new Set(),copy2:'signature'});
 }
}
function shell20(p,e,dmg,r,dur,glyph){
 if(e)spawnBomb({sx:p.x,sy:p.y,x:p.x,y:p.y,tx:e.x,ty:e.y,dmg,radius:r,t:0,dur,glyph,mini:true});
}
function signature20(w,p){
 if(!p.job20||w.id!==jobs20[p.job20][1])return;
 const id=p.job20,k=++p.shots20,d=18+5*w.lvl;
 if(p.proc20>G.clock||((id==='worker'||id==='kb')&&k%3)||(id==='chairman'&&k%2))return;
 p.proc20=G.clock+(id==='kb'?.42:id==='retire'?.52:.65);
 if(id==='worker')wave2(p,148,d,'signature',110);
 if(id==='kb'&&k%3===0)volley20(p,2,d*.65);
 if(id==='beng')wave2(p,120,d*1.15,'signature',55);
 if(id==='moyu'&&G.idle>1.5)wave2(p,210,d,'signature',70);
 if(id==='baba')shell20(p,focus20(p,false),d,96,.66,'改');
 if(id==='chairman'&&k%2===0)shell20(p,focus20(p,true),d*1.65,132,.34,'金');
 if(id==='retire'){
   const e=focus20(p,false);
   spawnProj({type:'slipper',x:p.x,y:p.y,ang:e?Math.atan2(p.y-e.y,p.x-e.x):Math.PI,dist:0,maxDist:215,speed:580,rot:0,vr:-12,dmg:d*.85,back:false,life:2,r:14});
 }
}
function cast20(p,ch,say){
 const id=ch.id,d=62+5*p.level;
 const heal=n=>{p.hp=Math.min(p.maxHp,p.hp+Math.round(p.maxHp*n))};
 if(id==='worker'){heal(.18);p.sprint20=G.clock+6;p.atkBuffT=Math.max(p.atkBuffT,6)}
 if(id==='moyu'){p.moyuT=5;wave2(p,225,d,'skill',340)}
 if(id==='baba'||id==='moyu'){
   const r=id==='baba'?430:225;
   for(const e of G.enemies)if(!e.dead&&dist2(e.x,e.y,p.x,p.y)<r*r){
     if(!e.boss)e.freeze=Math.max(e.freeze||0,id==='baba'?1.8:1);
     if(id==='baba')e.mark20=G.clock+4;
   }
   if(id==='baba')wave2(p,r,d*.75,'skill');
 }
 if(id==='kb'){volley20(p,5,d);p.salvo20=2;p.next20=G.clock+.15}
 if(id==='beng'){
   wave2(p,265,d*(p.hp<=p.maxHp*.5?3:1.5),'skill',220);
   if(G.rageT<=0){G.rage=Math.min(100,G.rage+28);if(G.rage>=100)startRage()}
 }
 if(id==='retire'){heal(.22);p.inv=Math.max(p.inv,2);wave2(p,250,d*.7,'skill',490)}
 if(id==='chairman'){
   const t=focus20(p,true)||p;
   for(const e of G.enemies)if(!e.dead&&!e.boss&&dist2(e.x,e.y,t.x,t.y)<310*310){e.kx=(t.x-e.x)*4;e.ky=(t.y-e.y)*4}
   for(let i=0;i<3;i++)shell20(p,t,d,165,.28+i*.21,'董');
 }
 say(ch.skillName.split('：')[0]);
}
function jobPanel20(L,c,art,rar,un){
 const r=L.desktop?L.right:L.info,{x,y,w,h}=r,big=h>286,pad=big?16:10;
 const line=(s,dy,size,col,weight=700)=>uiCenterText(s,x+pad,y+dy,w-2*pad,weight,size,col,'left');
 uiPanel(x,y,w,h,16,{fill:'#19162F',stroke:rar.color,lw:1.5,noShadow:true});
 const top=big?44:Math.min(30,h*.19),bh=big?56:Math.min(40,h*.26);
 line((big?c.name+'   /   ':'')+c.role+'    ·    '+c.arm+' 〔'+WEAPONS[c.base].glyph+'〕',top*.53,big?17:13,'#FFDB79',900);
 const cw=(w-2*pad+4)/4;
 ['生命','攻击','移速','暴击'].forEach((s,i)=>{
  const bx=x+pad+i*cw,v=art.stats[['hp','atk','spd','crit'][i]];
  uiPanel(bx,y+top,cw-4,bh,7,{fill:'#2B2847',stroke:'#3E3859',lw:1,noShadow:true});
  uiCenterText(s,bx+cw/2-2,y+top+bh*.28,cw-9,600,big?13:10,'#C4BADF','center');
  uiCenterText(v,bx+cw/2-2,y+top+bh*.72,cw-9,900,big?18:13,['#7DE8B1','#FF9686','#80C9FF','#FFDB79'][i],'center');
 });
 const base=top+bh,gap=(h-base)/(big?7:4);
 const parts=c.skillName.split('：');
 const lines=big?['专属武器   /   '+WEAPONS[c.base].name+' 系',c.passive,'主动   /   '+parts[0]+'   ·   '+c.skillCd+' 秒',parts[1],c.tip,'熟练 Lv.'+masteryInfo(c.id).lv+'   ·   '+rar.name,(un?'已解锁':'解锁条件')+'   ·   '+c.cond]:
 ['被动  '+c.passive,parts[0]+'  '+c.skillCd+'秒 · '+parts[1],c.tip,(un?'已解锁':'解锁')+' · '+c.cond];
 lines.forEach((s,i)=>line(s,base+gap*(i+.5),big?14:Math.min(12,gap*.81),i===(big?2:1)?'#80E7FF':i===lines.length-1?'#E8BE78':'#F3EFFC'));
}
