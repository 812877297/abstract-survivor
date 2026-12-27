// Contact effects live outside saves. Recycle at most 32 slots, even during nukes.
const fx29={owner:null,t:0,used:0,slots:[],sound:Object.create(null),shake:-9,buzz:-9};
function refresh29(){
 if(fx29.owner!==G.player||fx29.t>G.clock){
  fx29.owner=G.player;fx29.used=0;fx29.shake=fx29.buzz=-9;
  fx29.sound=Object.create(null);
 }
 fx29.t=G.clock;
}
let noise29=null,noiseCtx29=null;
function rush29(dur,from,to,amp){
 if(!AC.createBuffer||!AC.createBiquadFilter)return;
 if(noiseCtx29!==AC){
  const buf=AC.createBuffer(1,Math.ceil(.22*AC.sampleRate),AC.sampleRate);
  const channel=buf.getChannelData(0);let rand=871394;
  for(let i=0;i<channel.length;i++){rand=(Math.imul(rand,1664525)+1013904223)>>>0;channel[i]=rand/2147483648-1}
  noise29=buf;noiseCtx29=AC;
 }
 const src=AC.createBufferSource(),eq=AC.createBiquadFilter(),vol=AC.createGain(),t=AC.currentTime;
 src.buffer=noise29;eq.type='bandpass';eq.Q.value=1.16;
 eq.frequency.setValueAtTime(from,t);eq.frequency.exponentialRampToValueAtTime(to,t+dur);
 vol.gain.setValueAtTime(.0001,t);vol.gain.linearRampToValueAtTime(amp*sfxVol(),t+dur*.16);
 vol.gain.exponentialRampToValueAtTime(.0001,t+dur);
 src.connect(eq);eq.connect(vol);vol.connect(AC.destination);
 src.onended=()=>{try{src.disconnect();eq.disconnect();vol.disconnect()}catch(_){}};
 src.start(t);src.stop(t+dur+.005);
}
function sound29(kind,index){
 if(!AC||muted||prefs1.silent||sfxVol()<=0)return;
 refresh29();
 const group=kind==='hit'||kind==='cut'||kind==='crack'?'contact':kind;
 const gap=group==='contact'?(compact20?.116:.078):.075;
 if(G.clock-(fx29.sound[group]??-9)<gap)return;
 fx29.sound[group]=G.clock;
 try{
  switch(kind){
   case 'wind':rush29(.133,index===1?600:910,index===1?5350:3600,.18);break;
   case 'windHeavy':rush29(.186,370,2950,.245);tone(164,56,.16,'triangle',.082);break;
   case 'rip':tone(1360,440,.094,'triangle',.033);rush29(.095,5300,930,.125);break;
   case 'rail':tone(1880,158,.165,'triangle',.104);rush29(.096,800,5000,.12);break;
   case 'type':tone(1290+index*72,395,.043,'triangle',.048);tone(175,90,.051,'sine',.066,.009);break;
   case 'slam':tone(180,39,.205,'sine',.205);rush29(.19,3900,180,.22);break;
   case 'crack':tone(206,59,.142,'sine',.161);tone(1740,840,.068,'triangle',.048);rush29(.088,4200,680,.2);break;
   case 'cut':tone(302,71,.092,'sine',.094);rush29(.068,5710,1220,.165);break;
   case 'hit':tone(225+(index%4)*23,69,.069,'triangle',.092);break;
  }
 }catch(_){/* Limited audio backends retain sprite and tactile feedback. */}
}
function contact29(e,d,crit,weak,x,y,opt){
 if(!(d>0))return;
 const far=Math.abs(e.x-G.player.x)>W*.67+140||Math.abs(e.y-G.player.y)>H*.67+140;
 if(far)return;
 const kill=e.hp<=0&&!e.boss,strong=!!(crit||weak||opt.heavy29||kill&&e.elite);
 if(e.struck29!=null&&G.clock-e.struck29<.06&&!kill&&!strong)return;
 const theta=Math.atan2(e.y-y,e.x-x)||0;
 e.pushAngle29=theta;e.struck29=G.clock;e.force29=strong?1.46:1.12;
 if(opt.heavy29&&!e.boss)e.freeze=Math.max(e.freeze||0,.035); // V4.6.31 重击 1 帧顿挫，命中更实
 refresh29();
 const cheap=compact20||lowFx(),max=cheap?9:32;
 const blade=!!opt.edge29;
 if(strong&&G.clock-fx29.shake>.16){
  fx29.shake=G.clock;
  if(!cheap)shake(opt.heavy29||weak?4.0:2.35);
  if(!lowFx()&&G.clock-fx29.buzz>.46&&(opt.heavy29||weak||kill&&e.elite)){
   fx29.buzz=G.clock;vibrate(9);
  }
 }
 sound29(strong?'crack':blade?'cut':opt.sfx29==='staple'?'type':opt.sfx29==='coffee'?'hit':'hit',G.hits);
 let i=fx29.used;
 if(i>=max){
  if(!strong&&!kill)return;
  let oldest=Infinity;i=-1;
  for(let j=0;j<max;j++){
   const p=fx29.slots[j],score=p.t+(p.strong?.1:0)+(p.split?.04:0);
   if(score<oldest){oldest=score;i=j}
  }
  if(i<0||oldest>=G.clock)return;
 }else fx29.used++;
 const f=fx29.slots[i]||(fx29.slots[i]={});
 f.t=G.clock;f.r=e.r;f.strong=strong;f.kill=kill;f.blade=blade;f.weapon=opt.weapon||'';
 f.angle=theta;f.side=opt.side29||((G.hits%2)*2-1);
 const offset=kill?0:e.r*(e.boss?.78:.41);
 f.x=e.x-Math.cos(theta)*offset;f.y=e.y-Math.sin(theta)*offset;
 f.col=weak?'#FFF16D':crit?'#FF982E':opt.hitColor||'#A7FFEC';
 f.split=null;
 if(kill&&!cheap&&i<16&&e.r>=9){
  f.split=enemySprite({type:e.type,r:e.r,glyph:e.glyph,elite:e.elite,color:e.color,shape:e.shape});
  f.scale=e.elite?.9:1;
 }
 f.dur=f.split?.253:strong?.198:.147;
}
function recoil29(e){
 const time=(G.clock-e.struck29)/.155;
 if(!(time>=0&&time<1))return;
 const force=(e.force29||1)*(e.boss?.33:e.elite?.73:1);
 const squeeze=force*Math.cos(time*5.1)*(1-time)*(1-time);
 ctx.rotate(e.pushAngle29);ctx.translate(squeeze*5.4,0);
 ctx.scale(1-squeeze*.265,1+squeeze*.165);ctx.rotate(-e.pushAngle29);
}
function drawImpacts29(){
 refresh29();
 const cheap=compact20||lowFx(),max=cheap?9:32;
 let j=0;
 for(let i=0;i<fx29.used;i++){
  const f=fx29.slots[i],age=G.clock-f.t;
  if(age>=f.dur||j>=max||age<0){f.split=null;continue}
  fx29.slots[i]=fx29.slots[j];fx29.slots[j++]=f;
  const u=age/f.dur,w=1-u,z=1-w*w;
  const len=(f.strong?1.23:1)*Math.min(33,12+.56*f.r);
  ctx.save();ctx.translate(f.x,f.y);
  if(f.split&&!cheap){
   const img=f.split.cv,b=f.split.S*f.scale;
   ctx.save();ctx.globalAlpha=.92*(1-u*u);
   ctx.translate(Math.cos(f.angle)*19*z,Math.sin(f.angle)*19*z-19*z+u*u*32);
   ctx.scale(1-u*.53,1-u*.53);
   for(let k=-1;k<=1;k+=2){
    ctx.save();ctx.translate(k*22*z,k*8*z*f.side);ctx.rotate(k*z*.9);
    ctx.drawImage(img,k>0?img.width/2:0,0,img.width/2,img.height,k>0?0:-b*.5,-b*.5,b*.5,b);
    ctx.restore();
   }
   ctx.restore();
  }
  ctx.rotate(f.angle+f.side*(f.blade?1.18:.24));
  ctx.globalAlpha=Math.min(1,1.6*w);
  const long=len*(f.blade?1.6:1)*(.8+.75*z),thick=len*(f.strong?.37:.27)*w;
  // V4.6.31：每次命中的扩散冲击环 + 白热中心，让所有武器打击反馈更清晰
  if(!f.blade){
   const ring=len*(.42+z*.78);
   ctx.save();
   ctx.globalAlpha=.82*w;
   ctx.strokeStyle=f.col;ctx.lineWidth=Math.max(1.6,len*(f.strong?.085:.06))*w;
   ctx.beginPath();ctx.arc(0,0,ring,0,6.283);ctx.stroke();
   ctx.globalAlpha=.55*w;
   ctx.strokeStyle='#FFFEEA';ctx.lineWidth=Math.max(1,len*.03)*w;
   ctx.beginPath();ctx.arc(0,0,ring*.66,0,6.283);ctx.stroke();
   ctx.restore();
  }
  // Dark lip, heated edge and an ivory core read on snow and in dark rooms.
  for(let n=0;n<3;n++){
   const l=long*(1-n*.104),b=thick*(1-n*.33);
   ctx.fillStyle=n===0?'#512142':n===1?f.col:'#FFFEEA';
   ctx.beginPath();ctx.moveTo(-l,0);ctx.lineTo(-b*.65,-b*.67);
   ctx.lineTo(0,-l*.46);ctx.lineTo(b*.62,-b*.52);
   ctx.lineTo(l,0);ctx.lineTo(b*.55,b*.58);ctx.lineTo(0,l*.37);
   ctx.lineTo(-b*.5,b*.73);ctx.closePath();ctx.fill();
  }
  // 白热命中核心（所有武器通用）
  ctx.globalAlpha=.92*w;
  ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(0,0,Math.max(1.7,len*.15*w),0,6.283);ctx.fill();
  ctx.globalAlpha=Math.min(1,1.6*w);
  if(!cheap){
   const count=f.strong||f.kill?8:4;
   for(let n=0;n<count;n++){
    ctx.rotate(6.283/count);
    const offset=len*(.27+z*(1.10+(n%3)*.29));
    ctx.fillStyle=n%2?f.col:'#FFFBE0';
    ctx.beginPath();ctx.moveTo(offset,0);ctx.lineTo(offset+len*w*.42,-2.8*w);
    ctx.lineTo(offset+len*w*(n%2?.59:.89),0);ctx.lineTo(offset+len*w*.42,2.8*w);ctx.fill();
   }
  }
  ctx.restore();
 }
 fx29.used=j;
}
function drawDamage29(t){
 const u=1-t.life/t.max,pop=Math.max(0,1-u*4.8);
 ctx.translate(t.x,t.y-6*(1-pop));
 if(t.bold)ctx.rotate(-.097);
 const s=1+Math.sin(pop*2.68)*(t.bold?.28:.17);
 ctx.scale(s,s);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 ctx.font='900 '+Math.round(Math.min(t.size,t.bold?26:18))+'px '+FONT;
 ctx.strokeStyle=t.bold?'#5A1A27':'#212139';ctx.lineWidth=t.bold?5:3.6;
 ctx.strokeText(t.text,0,0);
 ctx.fillStyle=t.bold?(t.text.startsWith('弱点')?'#FFF696':'#FFC85E'):'#FFFFF8';
 ctx.fillText(t.text,0,0);
}
