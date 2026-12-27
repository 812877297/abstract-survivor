/* v4.8.0 • Combat additions. Run state stays serializable for checkpoint/resume. */
const shift48=(()=>{
  const TAU=2*Math.PI;
  const specs={
    pan:['甩锅飞锅','锅','#23849d','点杀','crit','回旋不背锅','飞锅往返切割','回程追加范围震击',1.38,22,31],
    pour:['咖啡泼洒','泼','#a5582e','阵地','area','焦糖洪流','泼洒减速咖啡池','大范围持续灼烧',2.8,9,72],
    leave:['请假条','假','#4073bd','走位','cd','带薪长假','定身近敌，冲出包围','冲击两次，延长定身',3.2,27,103],
    clock48:['闹钟炸弹','闹','#8446be','阵地','dur','无限贪睡','延时引爆最近目标','连续三次爆破',2.2,55,85]
  };
  for(const [id,[name,glyph,color,style,need,evo,tip,desc]] of Object.entries(specs)){
    WEAPONS[id]={name,glyph,color,maxLvl:6};
    EVO[id]={name:evo,need,needTxt:Object.values(EVO).find(x=>x.need===need).needTxt,desc};
    WDESC[id]=s=>style+' · '+(s.evo?desc:tip)+' · 伤害 '+Math.round(s.dmg);
    CODEX_ATTACK[id]=style+' · '+tip;
    CODEX_EVO_ATTACK[id]=desc;
  }
  const ids=Object.keys(specs);
  function stat(id,L,evo){
    const a=specs[id],l=L-1;
    return {dmg:a[9]*(1+l*.28)*(evo?1.32:1),cd:a[8]*Math.max(.55,1-l*.046),radius:Math.round(a[10]*(1+l*.065)*(evo?1.22:1)),evo};
  }
  function state(){
    return G.shift48 ||= {time:0,next:7,seq:0,nextRush:6,meter:0,events:[],shots:[],bonus:null,room:0};
  }
  function fire(w,p,s,area){
    const o=nearestEnemy(p.x,p.y,520),a=o?Math.atan2(o.y-p.y,o.x-p.x):p.face<0?Math.PI:0;
    const id=w.id,near=id==='leave'||id==='pan',dist=o?Math.min(265,Math.hypot(o.x-p.x,o.y-p.y)):55;
    state().shots.push({id,x:p.x+(near?0:dist*Math.cos(a)),y:p.y+(near?0:dist*Math.sin(a)),
      x0:p.x,y0:p.y,dx:Math.cos(a),dy:Math.sin(a),r:s.radius*area,d:s.dmg,e:!!w.evolved,
      age:0,beat:id==='clock48'?.85:0,hits:{},life:id==='pan'?.94:id==='pour'?(w.evolved?3.1:2.1):id==='leave'?.52:(w.evolved?1.65:1.13)});
  }
  function strike(q,r,k=1,pass=0){
    for(const e of G.enemies){
      if(e.dead||dist2(q.x,q.y,e.x,e.y)>(r+e.r)**2)continue;
      if(pass && q.hits[e.generation]===pass)continue;
      if(pass)q.hits[e.generation]=pass;
      if(q.id==='pour')e.slow31=.65;
      if(q.id==='leave'&&!e.boss&&!e.elite)e.freeze=Math.max(e.freeze||0,q.e?1.45:.74);
      damageEnemy(e,q.d*k,q.x,q.y,q.id==='leave'?190:24,{weapon:q.id});
    }
  }
  function ring(q,color){
    pushRing({x:q.x,y:q.y,r:0,max:q.r,life:.28,dur:.28,color,lw:5});
  }
  function tickShots(s,p,dt){
    let n=0;
    for(const q of s.shots){
      q.age+=dt;
      if(q.id==='pan'){
        const t=Math.min(1,q.age/q.life),r=258*Math.sin(t*Math.PI);
        q.x=q.x0+(p.x-q.x0)*t+q.dx*r;q.y=q.y0+(p.y-q.y0)*t+q.dy*r;
        strike(q,q.r,1,t<.5?1:2);
        if(t===1&&q.e){q.r*=2.5;strike(q,q.r);ring(q,'#22b9d1')}
      }else if(q.age>=q.beat){
        if(q.id==='leave'){q.x=p.x;q.y=p.y}
        strike(q,q.r);
        if(q.id!=='pour')ring(q,WEAPONS[q.id].color);
        q.beat+=q.id==='pour'?.36:q.e?.32:9;
      }
      if(q.age<q.life)s.shots[n++]=q;
    }
    s.shots.length=n;
  }
  const types=['甩锅怪','查岗主管','需求变更','咖啡杯','会议纪要'];

  function tag(e,k){
    if(!e)return;
    e.role48=k;e.cd48=.55;e.v46Archetype=null;
    if(k<3){e.hp=e.maxHp=Math.max(50,Math.round(e.maxHp*1.9));e.sp*=.68}
    if(k===3)e.sp*=1.12;
    if(k===6){e.r*=.72;e.sp*=1.18}
    return e;
  }
  function spawn(k,x,y){
    const pos=v46ClampPoint(x,y);
    return tag(spawnEnemy(['卷','催','钟','韭','卷','韭','韭'][k],pos.x,pos.y,k===6?.4:1),k);
  }
  function killed(e){
    if(e.role48===5){G.coinDrops.push({x:e.x,y:e.y,t:0,v:6,dead:false});return}
    if(e.role48===4){
      for(const d of [-1,1])spawn(6,e.x+24*d,e.y+12);
      pushTextSafe(e.x,e.y-22,'纪要分裂','#453682',13);
    }
  }
  function attack(e,k,p){
    const pot=k===0, x=k===3?e.x:p.x,y=k===3?e.y:p.y;
    spawnHazard({x,y,r:k===3?84:pot?63:72,t:0,dur:k===3?1.22:1.45,dmg:k===3?13:pot?10:0,
      color:'#EA223F',kind:['pot48','','edit48','cup48'][k],fromX:e.x,fromY:e.y,role48:k,source48:e.generation});
    if(k===3){e.fuse48=true;e.freeze=2}
    e.cd48=5.6;
  }
  function resolve(h,inside){
    if(h.kind==='pot48'&&!inside){
      let count=0;
      for(const e of G.enemies){
        if(!e.dead&&dist2(e.x,e.y,h.x,h.y)<(h.r+e.r)**2){
          damageEnemy(e,50+G.player.level*6,h.x,h.y,155,{weapon:'backfire48'});count++;
        }
      }
      if(count)pushTextSafe(h.x,h.y-20,'反砸 ×'+count,'#147365',15);
    }
    if(h.kind==='edit48'&&inside&&G.player.inv<=0){
      const ws=G.player.weapons,w=ws[Math.floor(seedRandom2()*ws.length)];
      if(w){
        const haste=seedRandom2()<.5;
        state().bonus={id:w.id,end:state().time+10,haste};
        v46Toast(WEAPONS[w.id].name+(haste?' · 攻速提高，伤害降低':' · 重击增强，冷却延长')+' 10秒','#70cce0');
      }
    }
  }
  function adjust(id,s){
    const b=G?.shift48?.bonus;
    if(b&&b.id===id&&b.end>G.shift48.time){s.cd*=b.haste?.72:1.25;s.dmg*=b.haste?.77:1.36}
  }
  function scan(e,p,s,dt){
    if(!e.cone48&&e.cd48<=0){
      e.cone48={a:Math.atan2(p.y-e.y,p.x-e.x),age:0};e.cd48=5.6;
    }
    const c=e.cone48;if(!c)return;
    c.age+=dt;
    if(c.age>3.4){e.cone48=null;return}
    const d=Math.hypot(p.x-e.x,p.y-e.y),a=c.a+(c.age-1.6)*.29;
    if(c.age>.85&&d<225&&Math.cos(Math.atan2(p.y-e.y,p.x-e.x)-a)>Math.cos(.54))s.seen=true;
  }
  function inspect(s,p,dt){
    s.seen=false;
    for(const e of G.enemies){
      if(e.dead||e.role48==null||e.role48>3||e.freeze>0||e.fuse48)continue;
      e.cd48-=dt;
      const d=dist2(e.x,e.y,p.x,p.y);
      if(e.role48===1)scan(e,p,s,dt);
      else if(e.cd48<=0&&d<(e.role48===3?72:325)**2)attack(e,e.role48,p);
    }
    s.meter=clamp(s.meter+dt*(s.seen?45:-14),0,100);
    if(s.meter>=100){s.meter=0;applyHit(10,'老板查岗');pushTextSafe(p.x,p.y-46,'被抓包！','#ef2944',16)}
  }
  function director(s,p){
    if(G.v45||G.boss||G.bossIntro||G.t>262&&!G.endlessStarted)return;
    if(s.time>=s.next&&G.enemies.length<enemyCap()-2){
      const a=seedRandom2()*TAU;
      const k=s.seq%5;
      if(spawn(k,p.x+190*Math.cos(a),p.y+190*Math.sin(a))){s.seq++;s.next=s.time+10}
    }
    if(s.time<s.nextRush)return;
    if(G.modeId==='rich'){
      for(let i=0;i<9;i++)spawn(5,p.x+240*Math.cos(i*TAU/9),p.y+225*Math.sin(i*TAU/9));
      v46Toast('金币怪潮 · 击破后拾取金币','#ffd050');
    }
    if(G.modeId==='moyu'&&!G.enemies.some(e=>!e.dead&&e.role48===1)){
      const boss=spawn(1,p.x+135,p.y-60);
      if(boss){boss.hp=boss.maxHp*=3;boss.bossEye48=true;v46Toast('老板巡视 · 离开视线降低摸鱼值','#e33247')}
    }
    s.nextRush=s.time+(G.modeId==='moyu'?9:22);
  }
  function round(s,p,dt){
    const b=G.boss||G.v45?.bossV45;
    if(b&&b.arrive48==null)b.arrive48=G.clock;
    if(!b||b.dead||G.bossIntro||b.spawn<1||b.weakT>0)return;
    const ph=b.v45Phase||b.phase||1;
    if(b.round48!==ph){b.round48=ph;b.attack48=ph===1?2.2:.8;shake(6)}
    b.attack48-=dt;
    if(b.attack48>0||b.cast||b.v46FinalCast||G.hazards.some(h=>!h.done))return;
    b.attack48=ph===1?8:ph===2?13:6.8;
    if(ph===1)spawnHazard({x:p.x,y:p.y,r:79,dur:1.65,t:0,dmg:12,color:'#e42c41',kind:'rollCall'});
    else if(ph===2){
      for(let i=0;i<3;i++)spawnEnemy('卷',b.x+88*Math.cos(i*TAU/3),b.y+88*Math.sin(i*TAU/3));
    }else{
      const a=Math.atan2(p.y-b.y,p.x-b.x);
      for(let i=1;i<16;i++)shootFrom(b,a+i*TAU/16,132,9,'!','#e92341',7);
    }
  }
  const pool=['koi_wish','tea48','blame','lift48'];
  for(const [id,name,glyph,label,desc] of [
    ['tea48','下午茶','茶','茶点','捡齐 3 份茶点'],
    ['lift48','电梯故障','梯','零件','避开故障区，回收 3 个零件']
  ]){
    const def={id,name,glyph,glyphItem:glyph,label,desc,kind:'collect',count:3,dur:14,interval:26,
      color:id==='tea48'?'#23876d':'#326ec1',reward:id==='tea48'?{heal:.16,xp:18}:{gold:23,xp:23}};
    V46_EVENT_MAP[id]=def;V46_EVENTS.push(def);
  }
  function started(ev){
    const s=state();
    s.events.push({id:ev.id,at:s.time,status:'running'});
    if(ev.id==='koi_wish'){
      const q=v46ClampPoint(G.player.x+130,G.player.y+52);
      ev.zone={x:q.x,y:q.y,r:87};
    }
    if(ev.id==='blame'){
      for(const e of ev.marked)tag(e,0);
      ev.goal=Math.max(1,ev.marked.length);
    }
  }
  function end(ev){
    const rows=state().events;
    const row=rows.slice().reverse().find(x=>x.id===ev.id&&x.status==='running');
    if(row){row.status=ev.status;row.progress=ev.progress;row.goal=ev.goal}
  }
  function roll(){
    const s=state(),last=G.v46.lastEventId;
    const available=pool.filter(id=>id!==last&&(id!=='blame'||G.enemies.length+4<=enemyCap()&&!G.v45&&s.time>=16));
    return v46StartEvent(available[Math.floor(seedRandom2()*available.length)]);
  }
  function events(s,p,dt){
    const v=G.v46;
    if(!v)return;
    if(!s.team){
      s.team={id:'team48',status:'running',progress:0,goal:580,at:s.time,x:p.x,y:p.y};
      s.events.push(s.team);
      if(!v.event)v46StartEvent('koi_wish');
    }
    const m=s.team;
    if(m.status==='running'){
      if(p.moving)m.progress+=Math.min(14,Math.hypot(p.x-m.x,p.y-m.y));
      m.x=p.x;m.y=p.y;
      if(m.progress>=m.goal||s.time>=26){
        const win=m.progress>=m.goal;
        m.status=win?'success':'failed';
        const row=s.events.find(e=>e.id==='team48');if(row)Object.assign(row,m);
        if(win){v.eventsCompleted++;v46GrantEventReward({name:'团建健步走',color:'#ffce59',reward:{gold:10}})}
        else {v.eventsFailed++;v46Toast('团建结束 · 步数不足','#87b2ca')}
      }
    }
  }
  function tick(dt){
    const s=state(),p=G.player;
    if(G.v45&&s.time>0&&G.t<s.last-.1){
      s.shots.length=0;s.bonus=null;s.meter=0;s.room++;
      if(G.v46?.event)v46EndEvent(false,'换场');
    }
    s.last=G.t;s.time+=dt;
    if(s.bonus&&s.time>=s.bonus.end)s.bonus=null;
    events(s,p,dt);
    director(s,p);round(s,p,dt);inspect(s,p,dt);
    if(MODE==='playing')tickShots(s,p,dt);
  }
  function marks(x,y,w,h,stages){
    ctx.save();ctx.fillStyle='#fff';
    for(const k of stages)if(k>0&&k<1){ctx.fillRect(x+w*k-1,y-1,2,h+2)}
    ctx.restore();
  }
  function badge(o,text,y,color='#243c51'){
    ctx.save();ctx.translate(o.x,y);if(iso41.active())ctx.scale(1,1/iso41.scaleY());
    ctx.font='900 11px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';
    const w=Math.ceil(ctx.measureText(text).width)+10;
    rr(-w/2,-9,w,18,8);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#ffffffcb';ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle='#fff';ctx.fillText(text,0,.5);ctx.restore();
  }
  function floor(){
    const s=G.shift48;if(!s)return;
    ctx.save();
    for(const e of G.enemies){
      const c=e.cone48;if(!c||e.dead||e.role48!==1)continue;
      const a=c.a+(c.age-1.6)*.29;
      ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.arc(e.x,e.y,225,a-.54,a+.54);ctx.closePath();
      ctx.fillStyle=c.age<.85?'#fb2d3925':'#e90d3457';ctx.fill();ctx.strokeStyle='#dc1835';ctx.lineWidth=2;
      if(c.age<.85)ctx.setLineDash([7,5]);ctx.stroke();ctx.setLineDash([]);
    }
    for(const q of s.shots){
      const col=WEAPONS[q.id].color;
      if(q.id==='pan'){
        ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.age*16);
        ctx.fillStyle='#14293b';ctx.fillRect(0,-4,34,8);
        ctx.beginPath();ctx.arc(0,0,16,0,TAU);ctx.fill();ctx.strokeStyle=q.e?'#ffd056':'#87eff6';ctx.lineWidth=3;ctx.stroke();
        ctx.fillStyle='#65879c';ctx.beginPath();ctx.arc(-2,-2,10,0,TAU);ctx.fill();ctx.restore();
      }else{
        ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,TAU);
        ctx.fillStyle=col+'37';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();
        if(q.id==='clock48'){ctx.beginPath();ctx.arc(q.x,q.y,25,-Math.PI/2,TAU*Math.min(1,q.age/.85)-Math.PI/2);ctx.stroke()}
        badge(q,WEAPONS[q.id].glyph,q.y,col);
      }
    }
    ctx.restore();
  }
  function top(){
    if(!G.shift48)return;
    for(const e of G.enemies){
      if(e.dead||e.role48==null||e.role48===6)continue;
      const k=e.role48;
      const title=k===5?'G':e.bossEye48?'老板':types[k];
      badge(e,title,e.y-e.r-27,k===5?'#875715':k===1||k===3?'#ad2036':'#2c3b55');
    }
    for(const h of G.hazards){
      if(h.done||h.role48==null)continue;
      if(h.kind==='pot48'){
        const u=clamp(h.t/h.dur,0,1);
        badge({x:h.fromX+(h.x-h.fromX)*u},'锅',h.fromY+(h.y-h.fromY)*u-88*Math.sin(Math.PI*u));
      }
      badge(h,h.kind==='edit48'?'躲开改签':h.kind==='pot48'?'躲开反砸':'即将自爆',h.y+h.r*.61,'#a71c35');
    }
  }
  function hud(){
    const s=G?.shift48;if(!s||MODE!=='playing'||G.v46?.modal||G.gemHint?.modal||G.bossIntro)return;
    const t=s.team,b=s.bonus,ev=G.v46?.event;
    const parts=[];
    if(s.meter>0||G.enemies.some(e=>e.cone48&&!e.dead))parts.push('摸鱼值 '+Math.floor(s.meter)+'/100');
    if(b)parts.push(WEAPONS[b.id].glyph+(b.haste?' · 急速 ':' · 重击 ')+Math.ceil(b.end-s.time)+'s');
    if(t?.status==='running')parts.push('团建 · 移动 '+Math.min(58,Math.floor(t.progress/10))+'/58m '+Math.ceil(26-s.time)+'s');
    if(ev&&G.v45)parts.push(ev.def.name+' '+(ev.zone?ev.stayT.toFixed(1):ev.progress)+'/'+ev.goal+' '+Math.ceil(ev.dur-ev.t)+'s');
    if(!parts.length)return;
    ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);
    const txt=parts.join('   '),x=W*.5,y=v46HudEventRect().y-51;
    ctx.font='800 11px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';
    const w=Math.min(W-42,Math.ceil(ctx.measureText(txt).width)+18);
    ctx.fillStyle=s.seen?'#a61234ef':'#0e2b40df';rr(x-w/2,y-11,w,22,11);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText(txt,x,y+.5,w-12);ctx.restore();
  }
  return {version:'4.8.0',ids,specs,stat,fire,tick,killed,resolve,adjust,started,end,roll,marks,floor,top,hud};
})();
window.__muse480=shift48;
