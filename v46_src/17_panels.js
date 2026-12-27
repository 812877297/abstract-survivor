// Dispatch slips. Hit targets are the actual paper faces, including the numbered stub.
function slips22(){
 const n=G?.choices?.length||(G?.player?.charBaba?4:3);
 const row=W<Math.max(630,n*185);
 const gap=row?12:18, top=Math.min(142,H*.165), room=H-top-62;
 const w=row?Math.min(530,W-32):Math.min(280,(W-50-gap*(n-1))/n);
 const h=row?Math.min(167,(room-(n-1)*gap)/n):Math.min(425,room);
 const sx=(W-(row?w:n*w+(n-1)*gap))/2;
 const sy=top+(room-(row?n*h+(n-1)*gap:h))*.48;
 return Array.from({length:n},(_,i)=>({x:sx+(row?0:i*(w+gap)),y:sy+(row?i*(h+gap):0),w,h,row}));
}
function slipBack22(accent){
 ctx.save();
 ctx.fillStyle=grad21(0,H,'#264768','#152A48','#0E192E');ctx.fillRect(0,0,W,H);
 const cx=W/2, cy=H*.31, d=W+H;
 for(let i=0;i<26;i++){
   const a=i*Math.PI/13;
   shape21([cx,cy,cx+Math.cos(a)*d,cy+Math.sin(a)*d,cx+Math.cos(a+.1)*d,cy+Math.sin(a+.1)*d],'rgba(162,227,253,.034)');
 }
 // Printed confetti stays still when the selection frame is cached.
 for(let i=0;i<35;i++){
   const x=(i*137%101)*W/100,y=(i*73%99)*H/100;
   if(Math.abs(x-cx)<142)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(i);ctx.globalAlpha=.52;
   box21(-2,-4,4,8,1,[accent,mint21,'#F58271'][i%3]);ctx.restore();
 }
 ctx.restore();
}
function officeTool22(c,info,x,y,k){
 const d=ink21,a='#FFB444',b='#FFF2CB',m='#65DAC8',f='#F16A55';
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.rotate(-.18);
 const box=(x,y,w,h,col,r=3)=>box21(x,y,w,h,r,col,d,2.2);
 const line=(points,col=d,w=2.6)=>{
   ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(points[0],points[1]);
   for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);ctx.stroke();
 };
 ctx.lineJoin=ctx.lineCap='round';
 switch(c.id){
 case 'keyboard':
  box(-20,-10,41,25,m);box(-20,-14,41,25,b);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)box21(-16+i*7,-10+j*6,5,4,1,i===4?f:d);
  box21(-11,3,23,4,1,d);break;
 case 'slipper':case 'runner':
  ctx.rotate(.67);box(-10,-18,23,40,f,11);box(-12,-21,23,40,b,11);
  for(const s of [-1,1]){line([0,-9,s*9,0,s*10,4],d,7);line([0,-9,s*9,0,s*10,4],m,3)}
  dot21(0,-9,3,a,d,1.3);break;
 case 'horn':
  box(-10,1,8,17,m);box(-19,-6,17,13,a);shape21([-6,-6,13,-16,13,15,-6,6],b,d,2.2);box(9,-17,7,34,f);break;
 case 'bomb':case 'rage':case 'crit':
  line([6,-11,11,-20,16,-16]);dot21(16,-16,3,b,d);
  dot21(-2,0,17,c.id==='bomb'?a:f,d,2.3);
  line([-13,-7,-6,-3]);line([2,-3,9,-7]);box(-11,2,18,8,b);break;
 case 'moyu':
  shape21([-11,0,-22,-11,-21,11],m,d);
  dot21(2,0,14,m,d,2.3);dot21(7,-3,4,b,d);dot21(8,-3,2,d);line([-6,-4,-8,0,-6,4]);break;
 case 'auto':
  line([-12,-13,-12,6,-6,13,5,13,12,6,12,-13],d,14);
  line([-12,-13,-12,6,-6,13,5,13,12,6,12,-13],f,9);
  for(let s of [-1,1])box(12*s-6,-16,12,9,b);break;
 case 'dur':case 'cd':
  box(-5,-21,10,6,a);dot21(0,1,16,b,d,2.3);line([0,-10,0,1,9,6]);dot21(0,1,3,f,d,1.5);break;
 default:
  box(-15,-17,30,36,m,5);box(-17,-20,30,36,b,5);box(-9,-22,14,6,f);
  txt21(info.glyph,-2,0,20,d,24);
 }
 ctx.restore();
}
function slipText22(s,x,y,w,h,maxSize,align,col,weight){
 if(!s)return;
 let fs=maxSize,lines;
 do{
   lines=v45WrapLines(s,w,fs,weight);
   if(lines.length*fs*1.28<=h||fs<=11)break;
   fs--;
 }while(true);
 const n=Math.max(1,Math.floor(h/(fs*1.15)));
 if(lines.length>n)lines=lines.slice(0,n-1).concat(lines.slice(n-1).join(''));
 const dy=Math.min(fs*1.33,h/lines.length);
 lines.forEach((v,j)=>txt21(v,x,y+(j+.5-lines.length*.5)*dy,fs,col,w,align,weight));
}
function slipDraw22(c,r,i,hover){
 const info=v46LevelUpInfo(c);
 if(G.player.job20&&c.id===G.char.base&&(c.kind==='wup'||c.kind==='wnew')){
  info.title=G.char.arm;info.desc=WEAPONS[c.id].name+' · '+info.desc;
 }
 const {x,w,h,row}=r,y=r.y-(hover?4:0),cx=x+w/2,ink=ink21;
 const tone=info.color||mint21,pad=row?Math.min(18,w*.038):14,acc=hover?gold21:tone;
 const stub=row?Math.min(w*.234,h*.72):h*.37;
 ctx.save();ctx.lineJoin='round';
 box21(x,r.y+6,w,h,16,'#09182D');
 box21(x,y+3,w,h,16,'#BC9068',ink,2);
 box21(x,y,w,h,16,grad21(y,h,'#FFFDF0','#F8E8C7'));
 ctx.save();rr(x,y,w,h,16);ctx.clip();
 const sw=row?stub:w,sh=row?h:stub;
 box21(x,y,sw,sh,0,grad21(y,sh,tone,'#FFF0C4'));
 for(let j=0;j<6;j++)shape21([x,y+sh*j/6,x+sw,y+sh*(j-1)/6,x+sw,y+sh*(j-.55)/6],'rgba(255,255,255,.18)');
 const ix=x+sw/2,iy=y+sh/2+(row?7:4),k=Math.min(sw,sh)/(row?72:84);
 dot21(ix,iy+2,k*31,'rgba(15,29,49,.22)');
 dot21(ix,iy,k*30,'#FFFCE4',ink,2);dot21(ix,iy,k*26,'#FFE8AF');
 officeTool22(c,info,ix,iy,k);
 box21(x+6,y+5,24,20,7,ink);txt21(String(i+1),x+18,y+15,13,foam21,20);
 ctx.restore();
 box21(x,y,w,h,16,'rgba(0,0,0,0)',hover?'#FFDE73':ink,hover?3.5:2);
 const tx=row?x+stub+pad:cx,tw=w-(row?stub:0)-pad*2,align=row?'left':'center';
 const tagW=Math.min(tw*.49,110);
 const titleFs=row?Math.min(19,h*.145):Math.min(24,w*.095);
 const split=row?y+h*.64:y+h*.75;
 if(row){
   txt21(info.title,tx,y+h*.185,titleFs,ink,tw-tagW-4,align);
   box21(tx+tw-tagW,y+h*.185-10,tagW,20,8,ink);
   txt21(info.tag,tx+tw-tagW/2,y+h*.185,11.5,foam21,tagW-6);
   slipText22(info.desc,tx,y+h*.45,tw,h*.33,h<135?12:14,align,'#4B5265',650);
 }else{
   const ty=y+stub;
   box21(cx-64,ty-14,128,28,12,ink);txt21(info.tag,cx,ty,14,foam21,116);
   txt21(info.title,tx,y+h*.49,titleFs,ink,tw);
   slipText22(info.desc,tx,y+h*.632,tw,h*.171,15,align,'#4B5265',650);
 }
 const dh=y+h-split-6;
 box21(x+(row?stub:0)+pad*.5,split,tw+pad,dh,9,hover?'#173D47':'#1D334E');
 slipText22(info.delta.filter(Boolean).join(' · ')||info.tag,tx,split+dh*.5,tw,dh-2,row?13:15,align,hover?'#FFDE73':'#8DF5D6',800);
 ctx.restore();
}
function slipsPage22(){
 if(!G?.player)return;
 const cs=G.choices||[],rs=slips22(),first=rs[0];
 v46LevelUpAnimAge();slipBack22(gold21);
 const total=G.batch||G.pendingLv||1,top=first.y,cy=top*.41;
 ctx.save();
 navArt21('codex',W/2-97,cy,1.24);
 txt21('选择一项强化',W/2+18,cy+3,Math.min(32,W*.075),'#09182D',208);
 txt21('选择一项强化',W/2+18,cy,Math.min(32,W*.075),gold21,208);
 txt21('战斗暂停中    /    第 '+(total-(G.pendingLv||1)+1)+' 次强化，共 '+total+' 次',W/2,top*.75,14,foam21,W-36);
 cs.forEach((c,i)=>slipDraw22(c,rs[i],i,V46_LV.mouseMoved&&pointInRect(mouse,rs[i])));
 const last=rs[rs.length-1];
 txt21('点选卡片'+(W>=720?'或按 1–'+cs.length:'')+'，立即生效',W/2,last.y+last.h+32,14,'#BEDBE9',W-34);
 ctx.restore();
}

// Printed frames retain the original pause/exit and replay touch targets.
function folder22(x,y,w,h,accent){
 ctx.save();
 box21(x,y+7,w,h,22,'#07182B');
 box21(x,y,w,h,22,grad21(y,h,'#2E4E70','#182C49','#172B44'),ink21,3);
 box21(x+3,y+3,w-6,h-6,19,'rgba(0,0,0,0)',accent,1.7);
 for(const a of [-1,1]){
   const xx=x+w/2+a*(w/2-16);
   for(const yy of [y+16,y+h-16]){
    dot21(xx,yy,3,'#B7CEE0',ink21,1.2);
    box21(xx-1.75,yy-.6,3.5,1.2,0,'#294360');
   }
 }
 ctx.restore();
}
function shiftStats22(stats,x,y,w,h){
 const ww=w/stats.length;
 ctx.save();
 box21(x,y,w,h,10,grad21(y,h,'#FFF8DB','#F2DFB8'),ink21,1.5);
 stats.forEach(([key,val],i)=>{
   const cx=x+ww*(i+.5);
   if(i)box21(cx-ww/2,y+6,1,h-12,0,'#CBB994');
   txt21(String(val),cx,y+h*.35,Math.min(21,ww*.227,h*.35),i===3?'#94431C':ink21,ww-6);
   txt21(key,cx,y+h*.74,Math.min(12,ww*.168,h*.239),'#4D5661',ww-6,'center',750);
 });
 ctx.restore();
}
function shiftPause22(){
 const r=pauseRects(),{x,y,w,h}=r.panel,auto=G.pausedByBlur;
 ctx.save();
 ctx.fillStyle='rgba(8,22,41,.80)';ctx.fillRect(0,0,W,H);
 folder22(x,y,w,h,gold21);
 // A hand-drawn mug with steam on the corner of the time sheet.
 ctx.save();ctx.translate(x+48,y+46);ctx.rotate(-.16);
 box21(6,-8,16,16,6,foam21,ink21);box21(9,-4,9,7,2,ink21);
 box21(-14,-12,28,29,7,'#FF9060',ink21,2.3);
 box21(-15,-13,30,8,4,foam21,ink21);box21(-10,-11,20,4,2,'#743D27');
 txt21('Z',0,5,14,ink21,15);
 for(let i=-1;i<2;i++)box21(i*7-1,-24-3*Math.cos(i*3+performance.now()*.003),2,7,1,foam21);
 ctx.restore();
 txt21(auto?'已自动暂停':'茶水间小憩',W/2,y+39,26,gold21,w-150);
 txt21(auto?'切出页面时已暂停，点击继续即可回到战斗':'战斗已暂停，喝口水再上阵',W/2,y+80,13,foam21,w-42);
 shiftStats22([['存活',fmtTime(G.t)],['击杀',G.kills],['等级','Lv '+G.player.level],['金币','G'+G.gold]],x+18,y+111,w-36,66);
 uiButton(r.sound,muted?'音效已关 · 点击开启':'音效已开 · 点击静音','ghost',13);
 uiButton(r.resume,W>=700?'继续游戏  (P)':'继续游戏','primary',18);
 uiButton(r.restart,'重新开始','secondary',15);
 uiButton(r.exit,'返回主菜单','ghost',15);
 ctx.restore();
}
function shiftSummary22(stats,lines,x,y,w,bottom){
 ctx.save();
 const room=bottom-y,hh=Math.min(78,room*.25);
 shiftStats22(stats,x+15,y,w-30,hh);
 const step=Math.min(38,(room-hh-10)/lines.length);
 lines.forEach((line,i)=>{
   const cy=y+hh+5+(i+.5)*step,last=i===lines.length-1;
   if(last||i%2===0)box21(x+15,cy-step*.47,w-30,step*.94,6,last?'#1C5058':'#253F5A');
   const col=i===0?gold21:last?mint21:foam21;
   dot21(x+26,cy,2.4,col);
   txt21(line,x+36,cy,Math.min(W<500?12.5:14,step*.65),col,w-59,'left',750);
 });
 ctx.restore();
}

