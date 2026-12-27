// Shift change at sunset. The skyline is cached at logical resolution.
const ink21='#10203A',foam21='#FFFAE9',mint21='#70EAD1',gold21='#FFD155';
const lobby21={at:-5000,taps:0,sky:null,night:false,lightAt:-5000};
function grad21(y,h,...colors){
 const f=ctx.createLinearGradient(0,y,0,y+h);colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f;
}
function box21(x,y,w,h,r,c,edge,lw=2){
 rr(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();if(edge){ctx.lineWidth=lw;ctx.strokeStyle=edge;ctx.stroke()}
}
function shape21(pts,f,edge,lw=2){
 ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
 ctx.closePath();ctx.fillStyle=f;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=lw;ctx.stroke()}
}
function dot21(x,y,r,c,edge,lw=2){ctx.beginPath();ctx.arc(x,y,r,0,6.29);ctx.fillStyle=c;ctx.fill();if(edge){ctx.lineWidth=lw;ctx.strokeStyle=edge;ctx.stroke()}}
function txt21(t,x,y,size,c,w,align='center',weight=900){
 ctx.font=weight+' '+size+'px '+FONT;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(t,x,y,w);
}
function homeLayout21(){
 const wide=W>=750&&W/H>=1.12, sw=wide?Math.min(500,W*.418):Math.min(528,W-34);
 const cx=wide?Math.min(W-sw/2-32,W*.744):W/2, lx=cx-sw/2;
 const row=wide?Math.min(86,H*.112):Math.min(74,H*.081),cta=wide?Math.min(87,H*.124):Math.min(74,H*.089);
 const gap=wide?13:10,aux=wide?54:Math.min(54,H*.068),dh=wide?70:Math.min(58,H*.066);
 const total=cta+gap+aux+gap+2*row+gap+dh+gap+8;
 const y=wide?Math.min(H-total-32,(H-total)*.63):H-total-23;
 const main={x:lx,y,w:sw,h:cta},by=y+cta+gap;
 const story={x:lx,y:by,w:sw*.39,h:aux},custom={x:lx+sw*.39+8,y:by,w:sw*.30-8,h:aux};
 const plan={x:lx+sw*.69+8,y:by,w:sw*.31-8,h:aux};
 const deckY=by+aux+gap+6;
 const daily={x:lx,y:deckY+row*2+gap,w:sw,h:dh};
 const hw=wide?lx-30:W,hh=wide?H:y, hx=hw*.5,hs=Math.min(hw*.78,(hh-48)*.655,Math.max(512,H*.5));
 const hero={x:hx-hs*.41,y:hh-hs-4,w:hs*.82,h:hs};
 const title={x:Math.max(8,hx-hw*.46),y:47,w:hw*.92,h:Math.max(66,hh-hs-46)};
 const mystery={x:Math.max(10,hx-hw*.47),y:hh-58,w:80,h:36};
 const resume={x:hw-122,y:hh-61,w:112,h:40};
 return {wide,cx,lx,sw,hw,hh,hx,hs,hero,title,main,story,custom,plan,daily,deckY,row,mystery,resume};
}
function city21(w,h,focus,ground){
 const dark=lobby21.night,key=w+'x'+h+'@'+Math.floor(ground)+'-'+dark+'-'+focus;
 if(lobby21.sky?.key===key)return lobby21.sky.cv;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const c=cv.getContext('2d'),u=Math.max(.7,Math.min(1.8,ground/460)),horizon=ground*.74;
 const rect=(x,y,a,b,t)=>{c.fillStyle=t;c.fillRect(x,y,a,b)};
 const g=c.createLinearGradient(0,0,0,ground);
 (dark?['#111939','#212963','#4652AE','#5DA8D1','#96F1CE']:['#263969','#746AA9','#EE8980','#FFCA89','#F99456']).forEach((v,i)=>g.addColorStop(i*.25,v));
 rect(0,0,w,h,g);
 const sun=c.createRadialGradient(focus,horizon,0,focus,horizon,ground*.55);
 sun.addColorStop(0,dark?'#F0FFF7':'#FFE7A9');sun.addColorStop(.6,dark?'#79C6FF87':'#FFCD8E94');sun.addColorStop(1,'rgba(176,178,255,0)');
 rect(0,0,w,ground,sun);
 c.fillStyle=dark?'#DCFAFF':'#FFF0BC';c.beginPath();c.arc(focus,horizon*.91,ground*.24,0,Math.PI*2);c.fill();
 if(dark){
  for(let i=0;i<160;i++){
   const a=Math.sin(50*i)*w*.48+w/2,b=((i*83.46)%horizon),s=i%5?1:2;
   rect(a,b,s,s,'#DBF8FFCE');
   if(i%13===0){rect(a-2,b,6,1,'#DFF7FF');rect(a,b-2,1,6,'#DFF7FF')}
  }
 }else for(let j=0;j<10;j++)rect(focus-ground*.25,horizon*.95+j*10*u,ground*.5,(1+j*.4)*u,'#F7AD78');
 for(let j=0;j<(dark?4:22);j++){
  const x=(j*137.63)%w,y=ground*(.18+((j*13)%19)/50);
  rect(x,y,(18+j%6*21)*u,2*u,'#FFE5BD63');rect(x+18,y+4*u,26*u,u,'#FFE8D775');
 }
 for(let j=0;j<3;j++){
  let x=-21;
  for(let i=0;x<w;i++){
   const seed=Math.abs(Math.sin((i+12)*(j+27)*47.92)),a=Math.ceil((22+seed*43+j*9)*u);
   const t=ground*(.56+j*.086+seed*.21)-Math.min(.12,Math.abs(x-focus)/ground*.10)*ground;
   const col=(dark?['#495394','#293867','#18294B']:['#A46882','#654A70','#33395C'])[j];
   rect(x,t,a,h-t,col);rect(x+a*.8,t,a*.2,h-t,'#15183430');rect(x,t,a,3*u,'#FFD391');
   rect(x+a*.18,t-7*u,a*.38,8*u,col);
   if(seed<.6){rect(x+a*.68,t-22*u,2*u,23*u,col);rect(x+a*.68,t-23*u,2*u,3*u,'#FFEDD0')}
   for(let rx=5*u;rx<a-6*u;rx+=10*u)for(let ry=t+9*u;ry<ground+10;ry+=12*u){
    const on=(Math.floor(rx*1.8+ry*.7+i)%7)<3;
    rect(x+rx,ry,5*u,(i%2===1?7:4)*u,on?(dark?(i%3?'#87F3E2':'#FFC981'):'#FFCE8899'):'#1B325A44');
   }
   x+=a+Math.round(3*u);
  }
 }
 // Window frames and the back edge of the desk.
 const step=Math.max(180,Math.min(440,ground*.64));
 for(let x=focus-step*4.5;x<w;x+=step){
  rect(x,0,10*u,ground,'#202942');rect(x+10*u,0,2*u,ground,'#F9C195');rect(x+3*u,0,2*u,ground,'#596088');
 }
 rect(0,ground*.81,w,12*u,'#1B2542');rect(0,ground*.81,w,2*u,'#FFCE8C');
 for(let i=0;i<3;i++)rect(0,4*u+i*11*u,w,7*u,'#202746A0');
 rect(0,ground*.92,w,h,'#171F37');rect(0,ground*.92,w,5*u,'#F8BC78');rect(0,ground*.92+5*u,w,h,dark?'#695E8B':'#975949');
 const deskY=ground*.92+6*u;
 const sheen=c.createLinearGradient(0,deskY,0,ground);
 sheen.addColorStop(0,dark?'#8EB0CC':'#FBC996');sheen.addColorStop(1,dark?'#46486D':'#AF6D54');
 rect(0,deskY,w,h,sheen);
 for(let k=-8;k<=8;k++){
  c.fillStyle='#20183038';c.beginPath();c.moveTo(focus+k*ground*.18,deskY);c.lineTo(focus+k*ground*.25,ground+8);c.lineTo(focus+k*ground*.25+4,ground+8);c.fill()
 }
 // Warm reflected light on the office glass.
 for(let j=-3;j<=3;j++){
  c.save();c.translate(focus+j*step,0);c.transform(1,0,-.36,1,0,0);
  rect(0,0,step*.16,ground*.80,'#FFF1DD0D');rect(step*.18,0,step*.035,ground*.80,'#FFF1DD14');c.restore()
 }
 lobby21.sky={key,cv};return cv;
}
function logo21(x,y,width){
 const s=width/360;
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(-.06);ctx.lineJoin='round';
 const star=(x,y,r,c)=>{const ps=[];for(let i=0;i<16;i++){const u=i%2?r*.52:r;ps.push(x+u*Math.cos(i*Math.PI/8),y+u*Math.sin(i*Math.PI/8))}shape21(ps,c,ink21,3)};
 star(-140,-7,38,gold21);star(135,-12,35,mint21);
 shape21([-165,18,-112,5,170,-22,139,16,151,31,-151,47],ink21);
 ctx.transform(1,0,-.13,1,0,0);ctx.font='900 63px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';
 const title='抽象割草';
 for(let i=0;i<4;i++){
  const dx=(i-1.5)*69,dy=(i===0||i===3)?-8:-13;
  ctx.strokeStyle=ink21;ctx.lineWidth=12;ctx.strokeText(title[i],dx,dy+7);ctx.strokeText(title[i],dx,dy);
  ctx.lineWidth=1;ctx.strokeStyle=i<2?'#C37760':'#BA5722';ctx.strokeText(title[i],dx,dy+3);
  ctx.fillStyle=i<2?grad21(dy-25,58,'#FFFFFF','#FFE4B3'):grad21(dy-25,58,'#FFEA61','#FF9229');
  ctx.fillText(title[i],dx,dy);
 }
 ctx.rotate(.025);box21(-75,24,150,30,4,'#F35443',ink21,3);
 txt21('绷 不 住 了！',3,39,21,'#FFF6DD',137);
 for(let d of [-1,1])for(let i=0;i<3;i++)shape21([d*(86+i*14),30,d*(94+i*14),30,d*(85+i*14),45,d*(77+i*14),45],gold21,ink21,1);
 ctx.restore();
}
function desk21(cx,cy,scale,side,t){
 ctx.save();ctx.translate(cx,cy);ctx.scale(side*scale,scale);ctx.rotate(-.12);
 box21(-55,-28,110,39,5,'#995B4F',ink21,3);box21(-56,-37,112,31,4,'#FAC790',ink21,3);
 box21(-8,-78,10,48,2,'#425267',ink21);
 box21(-28,-36,50,6,3,'#96A9B8',ink21);
 box21(-56,-100,99,60,6,'#435173',ink21,4);box21(-50,-95,87,46,2,'#142744');
 for(let i=0;i<5;i++)box21(-45,-90+i*7,24+Math.sin(i+1)*14,3,1,i%2?mint21:'#B195FC');
 for(let i=0;i<4;i++)box21(4+i*8,-57-i*6,5,5+i*6,1,i===3?'#FF7562':gold21);
 box21(-34,-25,54,11,2,'#FBF2D7',ink21);
 for(let i=0;i<9;i++)box21(-31+i*5.4,-22,3,5,1,'#5B6882');
 for(let j=0;j<6;j++)box21(-68,-29-j*6,37+(j%2)*6,6,2,j%3?'#FFEABD':'#F8795A',ink21,1.4);
 ctx.restore();
}
function flying21(l,t){
 for(let i=0;i<9;i++){
  const x=l.hx+Math.sin(t*.45+i*11)*l.hw*.47,y=l.hh*(.31+((i*.134+t*.038)% .61));
  const s=Math.min(1.1,l.hw/460)*(.65+i%3*.21);
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*.72+i*18)*.63);ctx.scale(s,s);
  box21(-10,-14,20,28,1,'#FFF4DE',ink21,1.5);
  for(let j=0;j<3;j++)box21(-7,-9+j*5,13-j*2,1.6,.5,'#8C8D9B');
  dot21(4,7,3,'#ED6651');ctx.restore();
 }
}
function lobbyScene21(l,guide=false){
 const now=performance.now(),t=now*.001,c=charDef(PROF.char||'worker'),sk=skinOf(c.id);
 const {hx,hw,hh,hs}=l;
 ctx.save();ctx.drawImage(city21(W,H,hx,hh),0,0);
 const pan=clamp((mouse.x-hx)/hw,-.5,.5);
 const pulse=clamp(1-(now-lobby21.at)/600,0,1);
 const tilt=lowFx()?0:pan*7+Math.sin(t*.65)*2;
 ctx.save();ctx.translate(tilt,0);
 desk21(hx-hw*.42,hh*.94,Math.min(hs*.0048,2.2),1,t);
 desk21(hx+hw*.42,hh*.94,Math.min(hs*.0045,2.2),-1,t);
 if(!lowFx())flying21(l,t);
 ctx.restore();
 const jump=Math.sin(pulse*Math.PI)*hs*.072, a=hx+tilt*.48;
 ctx.beginPath();ctx.ellipse(a,hh-10,hs*.33,hs*.044,0,0,6.29);ctx.fillStyle='#1C203BD9';ctx.fill();
 drawCharArt(c.id,'portrait',a,hh-hs*.5-6+Math.sin(t*2.3)*2-jump,hs*.8,hs,{filter:sk.filter,fallbackGlyph:c.glyph,fallbackColor:c.color});
 if(pulse>0)for(let j=0;j<9;j++){const r=hs*(.30+.22*(1-pulse)),b=j*2.4+t*.5;ctx.save();ctx.translate(a+Math.cos(b)*r,hh-.55*hs+Math.sin(b)*r);ctx.rotate(b);box21(-3,-6,6,12,2,j%2?mint21:gold21,ink21,1);ctx.restore()}
 const titleY=50+Math.max(26,(hh-hs-54)*.49);
 logo21(hx,titleY,Math.min(hw*.85,Math.max(170,(hh-hs-45)*3.1),570));
 if(!guide){
  const banter={
   worker:['今天也要准点溜！','这杯算工伤吗？','拖鞋已上膛！'],
   moyu:['嘘，鱼快上钩了。','忙着呢，在等下班。','摸鱼也要有节奏！'],
   kb:['敲响下班钟！','别催，在敲了！','回车就是冲锋！'],
   baba:['最后再改一版。','还是第一版好。','再大一点点！'],
   beng:['别碰我的周报！','这次真绷不住了！','让我静静……'],
   retire:['来，先喝杯茶。','今天宜提前下班。','年轻人，慢点！'],
   chairman:['谁把灯关了？','今天全员放假！','我也想摸鱼。']
  };
  const lines=banter[c.id]||banter.worker;
  const msg=now-lobby21.lightAt<1700?(lobby21.night?'关灯！假装下班。':'天还亮，再来一局！'):lines[lobby21.taps%lines.length];
  const bw=Math.min(hw*.36,178),bx=Math.min(hw-bw-9,hx+hs*.25),by=hh-hs*.61+Math.sin(t*1.9)*3;
  ctx.save();ctx.translate(bx,by);ctx.rotate(.045);
  box21(0,-16,bw,33,12,foam21,ink21,2.6);shape21([9,7,-9,19,19,15],foam21,ink21,2);box21(8,4,18,11,0,foam21);
  txt21(msg,bw*.50,1,Math.min(16,bw/10),ink21,bw-14);
  ctx.restore();
 }
 ctx.restore();
}

// Pocket-sized illustrations. All navigation uses the same geometry for drawing and input.
function navArt21(key,x,y,k=1){
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.lineJoin='round';ctx.lineCap='round';
 const dark='#12213B',a='#FFBC51',b='#FFF5CE',c='#69D7C8',d='#FF7460';
 const card=(x,y,w,h,f,r=3)=>box21(x,y,w,h,r,f,dark,1.9);
 const line=(x1,y1,x2,y2,col=dark,l=2)=>{ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=l;ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
 if(key==='modes'){
  ctx.rotate(-.15);shape21([-16,-9,-6,-14,5,-9,16,-13,16,10,6,14,-5,10,-16,14],b,dark);
  shape21([-5,-11,5,-7,5,11,-5,8],c);line(-11,4,10,-1,'#CB7549',2);
  dot21(3,-7,7,d,dark);dot21(3,-7,2.2,b);
 }else if(key==='chars'){
  ctx.rotate(.09);card(-15,-11,30,25,b);card(-5,-15,11,7,c,2);
  dot21(-5,-1,4.2,'#D48452',dark,1.5);box21(-11,4,12,6,3,'#3D74B2',dark,1.5);line(4,-2,11,-2);line(4,3,10,3);line(4,8,8,8);
 }else if(key==='codex'){
  ctx.rotate(-.20);card(-12,-11,26,26,b);card(-14,-14,26,25,'#64B4EF');line(-9,-12,-9,10);
  shape21([-2,-9,6,-9,2,-3,7,-3,-3,8,-1,0,-5,0],b,dark,1.2);
 }else if(key==='ach'){
  for(let i of [-1,1]){ctx.save();ctx.scale(i,1);card(6,-9,10,11,a,5);ctx.restore()}
  card(-3,3,6,9,a);card(-10,10,20,5,b,2);
  shape21([-11,-13,11,-13,9,0,4,6,-4,6,-9,0],a,dark);
  shape21([-8,-10,-4,-10,-3,1,-7,-2],b);dot21(2,-4,3,b);
 }else if(key==='shop'){
  card(-13,-6,26,20,b);card(-7,3,8,11,c,1);card(4,3,6,6,'#69BBAF',2);
  shape21([-12,-12,12,-12,16,-2,15,0,-15,0,-16,-2],d,dark);
  for(let i=-2;i<=2;i++)box21(i*6-3,-6,6,8,3,i%2?b:d,dark,1);
 }else if(key==='daily'){
  card(-14,-11,28,25,b);card(-14,-11,28,9,d);
  for(let n of [-7,7])line(n,-14,n,-8,b,3);
  line(-6,5,-2,9,'#1B9082',3);line(-2,9,6,1,'#1B9082',3);
 }else if(key==='stats'){
  for(let i=0;i<3;i++)card(i*10-14,6-6*i,8,9+6*i,[c,'#75B8FD',a][i],2);
  line(-14,-2,-6,-9,b,3);line(-6,-9,-2,-6,b,3);line(-2,-6,9,-15,b,3);
  shape21([3,-16,13,-17,11,-8],b);
 }else{
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/4);box21(-4,-16,8,32,2,'#BBCBE1',dark,1.6)}
  dot21(0,0,12,'#BDCEE6');dot21(0,0,6,'#3F5272',dark,2);dot21(-1,-1,2,c);
 }
 ctx.restore();
}
const menuSet21=[
 ['modes','游戏模式'],['chars','角色选择'],['codex','武器图鉴'],['ach','成就'],
 ['shop','商店'],['daily','每日挑战'],['stats','战绩'],['settings','设置']
];
menuBtn=()=>homeLayout21().main;
menuTitleRect=()=>homeLayout21().title;
menuCustomBtn=()=>homeLayout21().custom;
dailyCardRect=()=>homeLayout21().daily;
v45StoryEntryRect=()=>homeLayout21().story;
mysteryBtn=()=>homeLayout21().mystery;
subBtns=function(){
 const l=homeLayout21();
 return menuSet21.map(([key,label],i)=>({key,label,x:l.lx+l.sw/4*(i%4),y:l.deckY+l.row*Math.floor(i/4),w:l.sw/4,h:l.row}));
};
function enamel21(r,name,style,sub){
 const {x,y,w,h}=r,over=pointInRect(mouse,r),lift=over?2:0;
 ctx.save();ctx.translate(0,-lift);
 const bright=style===0||style===1,top=['#FFF5A4','#ABFFE2','#5B7395','#455F83'][style];
 const bottom=['#FFAA21','#3BC1B2','#37517A','#293F60'][style];
 const shadow=['#B9500F','#217377','#152B46','#14273B'][style];
 const color=bright?ink21:foam21;
 const rad=Math.min(15,h*.26);
 box21(x,y+4+lift,w,h,rad,shadow,ink21,3);
 box21(x,y,w,h,rad,grad21(y,h,top,bottom),ink21,3);
 box21(x+3,y+3,w-6,h-6,rad-2,'#ffffff00',over?'#FFFAE9':'#FFFFFF66',1.6);
 if(!style){
  ctx.save();rr(x+4,y+4,w-8,h-8,rad-3);ctx.clip();
  const q=lowFx()?-100:(performance.now()*.105)%(w*1.85)-85;
  for(let a of [0,33])shape21([x+q+a,y,x+q+a+(a?8:24),y,x+q+a-12,y+h,x+q+a-36,y+h],'#FFFFFF50');
  ctx.restore();
  for(let j=0;j<2;j++){
   const px=x+w-50+j*12;
   shape21([px,y+h*.33,px+8,y+h*.33,px+16,y+h*.5,px+8,y+h*.67,px,y+h*.67,px+8,y+h*.5],ink21);
  }
  ctx.save();ctx.translate(x+42,y+h*.5);ctx.rotate(-.22);ctx.scale(h/78,h/78);
  box21(-13,-20,26,44,12,'#FF774E',ink21,3);box21(-15,-10,30,15,6,foam21,ink21,3);txt21('拖',0,-2,12,ink21,20);ctx.restore();
 }
 txt21(name,x+w/2,y+h*(sub?.39:.52),Math.round(!style?Math.min(31,h*.407):Math.min(17,h*.34)),color,w-(style?14:122));
 if(sub)txt21(sub,x+w/2,y+h*.755,Math.min(13,h*.188),color,w-95,'center',750);
 ctx.restore();
}
function deck21(){
 const l=homeLayout21(),{wide,cx,lx,sw,deckY,main,daily,row}=l,cid=PROF.char||'worker';
 ctx.save();
 if(wide){
  box21(lx-23,main.y-76,sw+46,daily.y+daily.h-main.y+100,24,'#0B182EED','#161E32',3);
  box21(lx-20,main.y-73,sw+40,daily.y+daily.h-main.y+94,22,'#FFFFFF02','#58718F',1.5);
  txt21('今日排班',lx+4,main.y-40,22,foam21,sw*.4,'left');
  txt21('累计击杀  '+(PROF.stats?.kills||0),lx+sw-3,main.y-40,15,mint21,sw*.55,'right');
 }else{
  ctx.fillStyle=grad21(main.y-16,H-main.y+20,'#203652','#121F37','#0A172D');
  ctx.fillRect(0,main.y+6,W,H-main.y);
 }
 enamel21(main,'一键开割！',0,charDef(cid).name+'  /  '+modeDef(PROF.mode).name);
 enamel21(l.story,'剧情闯关',1);
 enamel21(l.custom,'自定义',2);
 enamel21(l.plan,'上班计划',3);
 if(mysteryUnlocked())enamel21(l.mystery,'神秘入口',2);
 box21(lx,deckY,sw,row*2,16,grad21(deckY,row*2,'#2B4566','#1D324F'),ink21,2.5);
 box21(lx+2,deckY+2,sw-4,row*2-4,14,'#FFFFFF00','#536888',1);
 for(const b of subBtns()){
   const h=pointInRect(mouse,b),bx=b.x+b.w/2;
   if(h)box21(b.x+4,b.y+4,b.w-8,b.h-8,12,'#476387',mint21,1.3);
   if(b.x>lx+2)box21(b.x,b.y+12,1,row-24,0,'#aecfe337');
   navArt21(b.key,bx,b.y+row*.39-(h?3:0),Math.min(1.3,row*.0147)*(h?1.08:1));
   txt21(b.label,bx,b.y+row*.793,Math.round(clamp(row*.217,12,16)),h?mint21:foam21,b.w-9);
 }
 box21(lx+18,deckY+row,sw-36,1,0,'#aecfe337');
 const d=dailyGet(),done=d.tasks.filter(t=>t.done).length,task=d.tasks.find(t=>!t.done);
 const r=daily,mid=r.y+r.h*.5;
 box21(r.x,r.y,r.w,r.h,12,'#FFF0C9',ink21,2.5);
 box21(r.x+6,r.y+6,5,r.h-12,2,'#FE744E');
 txt21('今日工单',r.x+20,r.y+r.h*.31,Math.min(15,r.h*.32),ink21,100,'left');
 txt21(task?dailyTaskDef(task.id).text:'全部完成，准时下班！',r.x+20,r.y+r.h*.71,Math.min(13,r.h*.27),'#47556E',sw-118,'left',700);
 box21(r.x+r.w-79,mid-13,64,26,7,pointInRect(mouse,r)?'#245969':ink21);
 txt21(done+' / '+d.tasks.length,r.x+r.w-47,mid+1,14,mint21,56);
 const {wallet}=homeExtras22(l), walletX=wallet.x+wallet.w,ww=wallet.w,coins=String(PROF.gold||0);
 box21(walletX-ww,11,ww,30,15,'#132039EB',pointInRect(mouse,wallet)?gold21:'#67829E',1.5);
 dot21(walletX-ww+16,26,10,gold21,'#D4832D',2);txt21('G',walletX-ww+16,26.5,12,'#955125',18);
 txt21(coins,walletX-24,27,15,foam21,ww-54,'right');txt21('+',walletX-12,27,15,mint21,14);
 ctx.restore();
}
drawMenuMainNew=function(){
 const l=homeLayout21();lobbyScene21(l);light22(l);deck21();
};
v45DrawStoryEntry=function(){/* The illustrated entry shares the hitbox with v45StoryEntryRect. */};
function bindHome21(){
 const l=homeLayout21();
 const {light,wallet}=homeExtras22(l);
 items1.push({...light,fn:()=>{lobby21.night=!lobby21.night;lobby21.lightAt=performance.now();sfx('pick')}});
 items1.push({...wallet,fn:()=>{menuPage='shop';sfx('pick')}});
 items1.push({...l.hero,fn:()=>{lobby21.lightAt=-5000;lobby21.at=performance.now();lobby21.taps++;sfx('pick')}});
 if(offer1){
  enamel21(l.resume,'继续 '+fmtTime(offer1.g.t),1);
  items1.unshift({...l.resume,fn:restore1});
 }
 items1.push({...l.plan,fn:()=>{panel1='routes';sfx('pick')}});
}
// Hanging pendant lamp: a pull-cord that flips the office between sunset and night.
function lampGeom22(l){
 const wide=l.wide,s=clamp(l.hw/700,.82,1.12);
 const x=wide?l.hw-30:W-25,top=wide?2:40;
 const y=wide?Math.min(134,l.hh*.18):Math.min(150,l.hh*.33);
 const lx=Math.max(0,x-36*s),rx=Math.min(l.hw,x+36*s);
 const hit={x:lx,y:wide?0:36,w:Math.max(44,rx-lx),h:(y+76*s)-(wide?0:36)};
 return {x,top,y,s,hit,wide};
}
function homeExtras22(l){
 const g=lampGeom22(l);
 const coins=String(PROF.gold||0),ww=Math.min(158,Math.max(80,coins.length*10+57));
 return {light:g.hit,wallet:{x:W-16-ww,y:11,w:ww,h:30}};
}
function light22(l){
 const g=lampGeom22(l),now=performance.now(),t=now*.001,on=!!lobby21.night;
 const since=now-lobby21.lightAt,flash=clamp(1-since/520,0,1);
 const tug=since>=0&&since<900?Math.sin(since*.021)*.20*(1-clamp(since/900,0,1)):0;
 const swing=Math.sin(t*1.15)*.028+tug;
 if(on){ctx.save();ctx.fillStyle='rgba(8,15,48,.17)';ctx.fillRect(0,0,l.hw,l.hh);ctx.restore();}
 const x=g.x,y=g.y,s=g.s;
 ctx.save();
 ctx.lineJoin='round';ctx.lineCap='round';
 ctx.translate(x,g.top);ctx.rotate(swing);ctx.translate(-x,-g.top);
 if(on){
  ctx.save();
  const glow=ctx.createRadialGradient(x,y+10*s,2,x,y+10*s,120*s);
  glow.addColorStop(0,'rgba(255,244,190,'+(.40+flash*.24).toFixed(3)+')');
  glow.addColorStop(.42,'rgba(255,205,112,'+(.18+flash*.12).toFixed(3)+')');
  glow.addColorStop(1,'rgba(255,190,90,0)');
  ctx.fillStyle=glow;ctx.fillRect(x-130*s,y-110*s,260*s,240*s);
  const cone=ctx.createLinearGradient(0,y,0,Math.min(l.hh,y+210*s));
  cone.addColorStop(0,'rgba(255,232,164,.18)');cone.addColorStop(1,'rgba(255,232,164,0)');
  ctx.fillStyle=cone;ctx.beginPath();ctx.moveTo(x-20*s,y+10*s);ctx.lineTo(x+20*s,y+10*s);ctx.lineTo(x+118*s,Math.min(l.hh,y+190*s));ctx.lineTo(x-118*s,Math.min(l.hh,y+190*s));ctx.closePath();ctx.fill();
  ctx.restore();
 }
 // Ceiling plate and cord.
 box21(x-17*s,g.top,34*s,8*s,4*s,'#22324D',ink21,1.6);
 ctx.strokeStyle=ink21;ctx.lineWidth=2.4*s;ctx.beginPath();ctx.moveTo(x,g.top+4);ctx.lineTo(x,y-17*s);ctx.stroke();
 ctx.strokeStyle='rgba(255,220,150,.42)';ctx.lineWidth=.8*s;ctx.beginPath();ctx.moveTo(x-1*s,g.top+6);ctx.lineTo(x-1*s,y-19*s);ctx.stroke();
 // Enamel shade and bulb.
 box21(x-11*s,y-22*s,22*s,10*s,4*s,grad21(y-22*s,10*s,'#FFF1A8','#FFC244'),ink21,2);
 ctx.beginPath();
 ctx.moveTo(x-28*s,y+7*s);
 ctx.quadraticCurveTo(x-27*s,y-8*s,x-11*s,y-13*s);
 ctx.lineTo(x+11*s,y-13*s);
 ctx.quadraticCurveTo(x+27*s,y-8*s,x+28*s,y+7*s);
 ctx.closePath();
 ctx.fillStyle=grad21(y-13*s,22*s,on?'#FFF4B6':'#FFE5A0',on?'#FFB13A':'#E9A047');ctx.fill();
 ctx.strokeStyle=ink21;ctx.lineWidth=2.2;ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.62)';ctx.lineWidth=2*s;ctx.beginPath();ctx.moveTo(x-16*s,y-6*s);ctx.quadraticCurveTo(x-21*s,y-1*s,x-22*s,y+3*s);ctx.stroke();
 box21(x-31*s,y+5*s,62*s,6*s,3*s,on?'#FFE079':'#F6C263',ink21,1.8);
 ctx.beginPath();ctx.ellipse(x,y+14*s,9.5*s,7*s,0,0,6.29);
 ctx.fillStyle=on?'#FFFBD6':'#B7C8DD';ctx.fill();ctx.strokeStyle=ink21;ctx.lineWidth=1.6;ctx.stroke();
 if(on)dot21(x-3*s,y+12*s,2.4*s,'#FFFFFF');
 // Pull chain, tassel and a small tactile label.
 ctx.strokeStyle=ink21;ctx.lineWidth=1.5*s;ctx.beginPath();ctx.moveTo(x,y+21*s);ctx.lineTo(x,y+50*s);ctx.stroke();
 for(let i=0;i<4;i++)dot21(x,y+(26+i*7)*s,1.6*s,on?gold21:'#DCE8F2');
 box21(x-4.5*s,y+48*s,9*s,10*s,4*s,on?gold21:mint21,ink21,1.5);
 shape21([x-6*s,y+58*s,x+6*s,y+58*s,x+8*s,y+69*s,x-8*s,y+69*s],on?'#FFCA55':'#7AE4D0',ink21,1.5);
 const label=on?'关灯':'开灯',fs=Math.max(9.5,10.5*s),tw=Math.min(54,label.length*12+14);
 const tx=x-tw/2-8*s,ty=y+48*s;
 box21(tx-tw/2,ty-8*s,tw,16*s,8*s,'#122139E8',on?gold21:'#829DB8',1.2);
 txt21(label,tx,ty+.5,fs,on?gold21:foam21,tw-5);
 ctx.restore();
}
