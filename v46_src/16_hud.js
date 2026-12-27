// Combat surfaces: enamel instruments, employee badges and paper work orders.
const deskInk22='#122139',deskCream22='#FFF4D9',deskGold22='#FFCA55',deskMint22='#6AF0C1';
function deskBox22(x,y,w,h,rad,col,edge,sw=1.5){
 rr(x,y,w,h,rad);ctx.fillStyle=col;ctx.fill();
 if(edge){ctx.lineWidth=sw;ctx.strokeStyle=edge;ctx.stroke()}
}
function deskText22(s,x,y,max,size,col,align='center',weight=800){
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;ctx.font=weight+' '+size+'px '+FONT;
 ctx.fillText(String(s),x,y,Math.max(1,max));
}
function deskDot22(x,y,r,col){
 ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
}
function cabinet22(x,y,w,h,r=13){
 deskBox22(x,y+3,w,h,r,'#0A1528CD');
 deskBox22(x,y,w,h,r,'#162A43F7','#0F1D34',2);
 deskBox22(x+2,y+2,w-4,h-4,r-2,'#FFFFFF00','#49627C',1);
}
function meter22(x,y,w,h,k,tint,n=0){
 k=clamp(k,0,1);
 deskBox22(x,y,w,h,h/2,'#07152A');
 if(k>0){
  deskBox22(x+1,y+1,(w-2)*k,h-2,h/2,tint);
  if(k*w>=8){ctx.fillStyle='#FFFFFF64';ctx.fillRect(x+3,y+1,(w-6)*k,1.5)}
 }
 ctx.fillStyle='#112137B0';for(let i=1;i<n;i++)ctx.fillRect(Math.round(x+w*i/n),y,2,h);
}
function hintBeam22(text,cx,y,w,alert){
 const tint=alert?'#FF9187':deskMint22;
 ctx.font='800 12px '+FONT;
 const width=Math.min(w,Math.max(140,ctx.measureText(text).width+42)),left=cx-width*.5;
 deskBox22(left,y,width,24,10,alert?'#581D37F5':'#122139EF',tint,1.2);
 deskDot22(left+11,y+12,3,tint);
 deskText22(text,cx+3,y+12.5,width-32,12,deskCream22);
}
function deskTop22(p,stage,b,x,w,title,time){
 const ink=deskInk22,cream=deskCream22,gold=deskGold22,mint=deskMint22,wide=w>=420;
 const hp=clamp(p.hp/Math.max(1,p.maxHp),0,1),hurt=hp<.34;
 const cid=G.charId||G.char?.id||'worker';
 const ratio=b?clamp(b.hp/b.maxHp,0,1):clamp(G.t/270,0,1);
 const border=hurt?'#FF7B8E':gold, ax=x+33,ay=40;
 cabinet22(x,10,w,70);
 deskDot22(ax,ay,25,ink);deskDot22(ax,ay,23,border);
 ctx.save();ctx.beginPath();ctx.arc(ax,ay,20,0,6.29);ctx.clip();
 deskDot22(ax,ay,20,'#41758C');
 drawCharArt(cid,'avatar',ax,ay,44,44,{fallbackGlyph:G.char?.glyph||'工'});
 ctx.restore();
 deskBox22(x+11,56,44,17,6,border,ink,1.5);
 deskText22('Lv.'+p.level,ax,65,40,12,ink);
 const lx=x+63,tx=x+w-12,available=tx-lx;
 const lw=available*.49;
 meter22(lx,20,lw,15,hp,hurt?'#BC3650':'#098975');
 deskText22(Math.max(0,Math.ceil(p.hp))+'/'+p.maxHp,lx+lw*.5,28,lw-5,11.5,'#FFFFFF');
 deskText22((wide?'击杀 ':'杀 ')+G.kills+'   G'+G.gold,tx,28,available-lw-5,12,gold,'right');
 const xp=Math.floor(100*p.xp/Math.max(1,p.xpNeed));
 const rage=G.rageT>0?'狂暴 '+Math.ceil(G.rageT)+'s':'绷 '+Math.floor(G.rage||0)+'%';
 deskText22(rage,lx,46,available*.29,10.5,'#FFAA86','left');
 deskText22('经验 '+xp+'%',lx+available*.49,46,available*.32,10.5,mint);
 deskText22(G.combo+' 连杀',tx,46,available*.30,10.5,'#BCD6FF','right');
 if(stage&&!b){
  title=stage.id+'/6  '+stage.name;
  time='距周一 '+fmtTime(Math.ceil(Math.max(0,270-G.t)));
 }
 if(b){
  title='周一 · '+(stage?['','正常上班','董事会','最终清算']:['','不想上班','开会','周报呢'])[b.phase||1];
  time=Math.ceil(100*ratio)+'% · '+fmtTime(G.t);
 }
 if(b||stage)meter22(lx,53,available,5,ratio,b?'#FF5C76':mint,6);
 else meter22(lx,53,available,5,xp*.01,mint,4);
 const more=stage||b;
 deskText22(title,lx,67,available*(more?.51:.65),12,cream,'left');
 deskText22(time,tx,67,available*(more?.46:.31),more?12:13,b?'#FF989B':gold,'right');
 const a=pauseBtnRect(),over=pointInRect(mouse,a);
 deskBox22(a.x,a.y+4,a.w,a.h,13,'#9F6229',ink,2.6);
 deskBox22(a.x,a.y,a.w,a.h,13,over?gold:'#FFE59D',ink,2.6);
 deskBox22(a.x+3,a.y+3,a.w-6,a.h-6,10,'#FFFFFF00',cream,2);
 for(const dx of [-8,3])deskBox22(a.cx+dx,a.cy-9,5.5,18,2,ink);
}
function deskOther22(p){
 const b=G.boss&&!G.boss.dead?G.boss:null;
 const w=Math.min(600,W-82),x=(W-w-54)/2;
 const md=modeDef(G.modeId);
 deskTop22(p,null,b,x,w,md.name+' · '+(G.char?.name||''),fmtTime(G.t));
 let goal='';
 const next=EVENTS.find(e=>!G.fired[e.key]);
 if(b?.weakT>0)goal='弱点暴露 '+b.weakT.toFixed(1)+'s';
 else if(b?.cast){
  const c=b.cast;
  goal=(c.type==='file'?'文件投掷':c.type==='meeting'?'开会':'蓄力')+' '+Math.max(0,c.dur-c.t).toFixed(1)+'s';
  if(c.need)goal+=' · 打断 '+Math.floor(100*(c.dmgDone||0)/c.need)+'%';
 }
 else if(G.phaseBanner)goal=b?.phase===2?'董事会开会 · 躲开点名圈':'周报追踪 · 全员加速';
 else if(G.eliteWarn)goal='精英预警 · '+G.eliteWarn.type+' '+(ESPEC_TXT[G.eliteWarn.type]||'').split('，')[0];
 else if(G.event)goal=eventHudText();
 else if(b?.rageT>0)goal='狂暴 '+b.rageT.toFixed(1)+'s';
 else if(next&&!b)goal='下一波 · '+next.name+' '+Math.ceil(Math.max(0,next.t-G.t))+'s';
 if(goal)hintBeam22(goal,x+w/2,89,w,!!(b||G.eliteWarn));
 if(W>=1020&&!getSet().simpleMode){
  const by=G.dmgBy||{},keys=['slipper','horn','keyboard','bomb','skill'].filter(k=>by[k]>0).sort((a,b)=>by[b]-by[a]);
  const left=W-190,total=G.dmgDone||0;
  cabinet22(left,89,174,50+keys.length*20);
  deskText22('伤害 '+fmtNum(Math.round(total)),left+10,104,85,12,deskCream22,'left');
  deskText22('DPS '+fmtNum(Math.round(total/Math.max(1,G.t))),left+164,104,62,11,deskGold22,'right');
  deskText22('最高连杀 '+G.maxCombo,left+10,123,148,11,deskMint22,'left');
  keys.forEach((key,i)=>{
    const y=144+i*20,def=WEAPONS[key];
    deskText22(def?.name||'技能',left+10,y,58,10,deskCream22,'left');
    meter22(left+75,y-3,46,6,by[key]/Math.max(1,total),def?.color||deskMint22);
    deskText22(fmtNum(Math.round(by[key])),left+164,y,39,10,deskCream22,'right')
  });
 }
 if(!getSet().simpleMode){
  const bs=buffList().slice(0,4);
  if(bs.length)deskText22(bs.map(b=>b.t).join(' · '),x+w*.5,127,w-8,11,deskCream22);
 }
}
function joystick22(){
 if(!joy.on&&getSet().joyMode!=='fixed')return;
 const {x,y}=joy.on?{x:joy.bx,y:joy.by}:fixedJoyAnchor();
 const dx=joy.on?joy.x-x:0,dy=joy.on?joy.y-y:0,d=Math.hypot(dx,dy),k=Math.min(1,44/Math.max(1,d));
 const tx=x+dx*k,ty=y+dy*k;
 ctx.save();ctx.globalAlpha=joy.on?.89:.54;
 deskDot22(x,y,46,'#14283D79');
 ctx.lineWidth=2;ctx.strokeStyle=deskCream22;ctx.beginPath();ctx.arc(x,y,46,0,6.29);ctx.stroke();
 if(d>4){
  const a=Math.atan2(dy,dx);
  ctx.strokeStyle=deskMint22;ctx.lineWidth=6;ctx.beginPath();ctx.arc(x,y,46,a-.42,a+.42);ctx.stroke()
 }
 deskDot22(tx,ty+3,21,deskInk22);deskDot22(tx,ty,20,deskMint22);
 deskDot22(tx,ty-2,16,'#C0FFEA');deskDot22(tx,ty,9,'#389A9A');
 ctx.restore();
}
function skillDial22(p){
 const sb=skillBtnRect(),ch=G.char,x=sb.cx,y=sb.cy,r=sb.r,ready=p.skillCd<=0;
 const k=ready?0:clamp(p.skillCd/(p.skillCdMax||ch.skillCd||12),0,1);
 ctx.save();deskDot22(x,y+3,r+7,deskInk22);deskDot22(x,y,r+6,ready?deskGold22:'#506786');
 deskDot22(x,y,r+3,deskInk22);
 ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
 ctx.fillStyle=ch.color;ctx.fillRect(x-r,y-r,2*r,2*r);
 drawCharArt(ch.id,'skill',x,y,r*2,r*2,{fallbackGlyph:ch.glyph,fallbackColor:ch.color});
 if(!ready){
  ctx.fillStyle='#08132AD6';ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,-Math.PI/2,Math.PI*(2*k-.5));ctx.fill();
  deskBox22(x-21,y-11,42,22,6,deskInk22);
  deskText22(p.skillCd.toFixed(1),x,y,38,15,deskCream22)
 }
 ctx.restore();
 ctx.lineWidth=3;ctx.strokeStyle=ready?deskCream22:deskMint22;
 ctx.beginPath();ctx.arc(x,y,r+4,-1.57,-1.57+(ready?1.85:6.283*(1-k)));ctx.stroke();
 if(ready){
  ctx.save();ctx.translate(x+r*.78,y-r*.87);const f=lowFx()?1:.85+.25*Math.sin(G.clock*4);
  ctx.scale(f,f);ctx.fillStyle=deskCream22;ctx.strokeStyle='#E89927';ctx.lineWidth=1.3;
  ctx.beginPath();for(let i=0;i<8;i++){const a=i*.7854,s=i%2?3.5:11;ctx.lineTo(Math.cos(a)*s,Math.sin(a)*s)}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
 }
 const t=ready?(ch.skillName||'技能').split('：')[0]+(W<700||'ontouchstart' in window?'':'  E'):'冷却 '+p.skillCd.toFixed(1)+'s';
 deskBox22(x-43,y+r+6,86,20,9,ready?deskGold22:deskInk22,deskInk22,2);
 deskText22(t,x,y+r+16,77,11.5,ready?deskInk22:deskCream22);
 ctx.restore();
}
function loadout22(m,p){
 const x=m.x,y=m.y;
 deskBox22(x-3,y-1,m.w+6,m.h+7,14,'#071326CE');
 deskBox22(x-3,y-3,m.w+6,m.h+6,14,'#13283FF7','#577698');
 for(let i=0;i<4;i++){
  const a=x+m.pad+i*(m.sw+m.gap),b=y+m.pad,w=p.weapons[i],s=m.sw,c=a+s/2;
  const color=w?.evolved?deskGold22:WEAPONS[w?.id]?.color||'#4C6077';
  deskBox22(a,b,s,s,9,w?'#203A53':'#12243C',color,w?2:1);
  if(!w){deskText22('+',c,b+s/2,s-6,16,'#55718B');continue}
  if(w.disabledT>0||w.backUntil>G.t){
    deskBox22(a,b,s,s,9,w.disabledT>0?'#99354C':'#15745C');
    deskText22(w.disabledT>0?'404':'恢复',c,b+s*.38,s-4,12,deskCream22);
    if(w.disabledT>0)deskText22(Math.ceil(w.disabledT)+'s',c,b+s*.73,s-4,10,deskCream22);continue;
  }
  deskText22(WEAPONS[w.id]?.glyph||'?',c,b+s*.34,s-5,s*.43,deskCream22);
  deskBox22(a+3,b+s*.62,s-6,s*.32,5,w.evolved?deskGold22:'#091932');
  deskText22((w.evolved?'★ ':'Lv.')+w.lvl,c,b+s*.79,s-7,Math.min(11,s*.255),w.evolved?deskInk22:deskMint22);
 }
}

