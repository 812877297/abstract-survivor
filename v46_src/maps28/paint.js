// A single active terrain surface; each of the 18 static objects is rasterised once on demand.
const icons28={},cards28={};
function surface28(w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;
}
function stamp28(k,v){
 const key=k+v;
 if(icons28[key])return icons28[key];
 const [w,h]=blueprints28[k].sizes[v],cv=surface28(w+40,h+44);
 const c=cv.getContext('2d');c.translate(cv.width/2,cv.height/2);
 const paint=k==='office'||k==='cyber'?workplaceProp28:k==='beach'||k==='hell'?coastProp28:treasuryProp28;
 paint(c,k,w,h,v);return icons28[key]=cv;
}
function stroke28(c,s,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();
 for(let j=0;j<s.length;j++){const [x,y]=s[j];j?c.lineTo(x,y):c.moveTo(x,y)}
 c.stroke();
}
function trace28(c,k,t){
 const p=t.points,w=t.width*2,light=k==='office'||k==='beach';
 c.save();c.lineJoin='round';
 if(k==='beach'){
  stroke28(c,p,'rgba(255,255,252,.48)',w+3);
  stroke28(c,p,'rgba(29,188,169,.38)',w);
 }else if(k==='hell'){
  stroke28(c,p,'#281F30',w+10);stroke28(c,p,'#AB6A46',w+4);stroke28(c,p,'#344053',w);
  c.setLineDash([3,13]);stroke28(c,p,'#233044',w);c.setLineDash([]);
 }else{
  if(k==='vault'||k==='board')stroke28(c,p,'#C29D5C',w+2);
  else stroke28(c,p,light?'#427687':'#4496AA',w+2);
  stroke28(c,p,k==='office'?'#8ACCC3':k==='board'?'#244248':k==='vault'?'#173944':'#153D5A',w);
  stroke28(c,p,light?'#ACDCD1':'#FFFFFF0A',w-7);
 }
 const n=Math.max(1,Math.floor(t.len/(k==='vault'?60:k==='hell'?42:52)));
 for(let j=0;j<n;j++){
  const z=(j+.5)*t.len/n,s=t.segments.find(s=>s.start+s.d>=z),a=(z-s.start)/s.d;
  c.save();c.translate(s.x+s.dx*a,s.y+s.dy*a);c.rotate(s.angle);
  c.lineCap='round';
  stroke28(c,[[-4,-8],[2,0],[-4,8]],light?'#277F7B':'#6FD4C6',3);
  if(k!=='vault')stroke28(c,[[3,-8],[9,0],[3,8]],light?'#FCFFF6':'#C1F5DB',2);
  c.restore();
 }
 c.restore();
}
function paintTile28(c,k){
 const floor=k==='office'||k==='cyber'?workplaceFloor28:k==='beach'||k==='hell'?coastFloor28:treasuryFloor28;
 c.save();floor(c,k,span28);c.restore();
 for(const t of routes28(k))trace28(c,k,t);
}
function floorTile21(m){
 const key=m.key;
 if(tile21?.key===key)return tile21.cv;
 const cv=tile21?.cv||surface28(704,704),c=cv.getContext('2d');
 c.clearRect(0,0,704,704);paintTile28(c,key);tile21={key,cv};return cv;
}
function prop21(m,o){
 const im=stamp28(m.key,o.variant);
 ctx.drawImage(im,o.x-im.width/2,o.y-im.height/2);
}
function thumb21(key,x,y,r,locked){
 const site=sites21[key]||sites21.office;
 ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.arc(0,0,r,0,6.29);ctx.clip();
 ctx.fillStyle=site[1];ctx.fillRect(-r,-r,r*2,r*2);
 const im=stamp28(key,key==='beach'?1:0);
 const s=2.05*r/Math.max(im.width-26,im.height-26);
 ctx.scale(s,s);ctx.drawImage(im,-im.width/2,-im.height/2+3);
 ctx.restore();ctx.save();ctx.strokeStyle=locked?'#6F6C80':site[6];ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,6.29);ctx.stroke();ctx.restore();
}
function paintFloor21(left,right,top,bottom){
 const m=world21(),cv=floorTile21(m);
 const L=Math.floor((left+352)/704),R=Math.floor((right+352)/704),T=Math.floor((top+352)/704),B=Math.floor((bottom+352)/704);
 const animate=!compact20&&!lowFx()&&!m.v?.elevator;
 ctx.save();
 for(let i=L;i<=R;i++)for(let j=T;j<=B;j++){
  const X=i*704-352,Y=j*704-352;
  ctx.drawImage(cv,X,Y,704.5,704.5);
  if(!animate)continue;
  siteMotion28(m.key,X,Y,G.clock);
  // Local light pulses follow the same tracks as the player's speed test.
  for(const t of routes28(m.key)){
   const at=(G.clock*118+Math.abs(i+j)*47)%t.len;
   for(let n=0;n<3;n++){
    const d=(at+t.len-n*9)%t.len;
    let seg=t.segments[0];for(let h=1;h<t.segments.length&&seg.start+seg.d<d;h++)seg=t.segments[h];
    const f=(d-seg.start)/seg.d;
    ctx.fillStyle=n?'rgba(170,255,223,.66)':'#E7FFF5';
    ctx.beginPath();ctx.arc(X+seg.x+seg.dx*f,Y+seg.y+seg.dy*f,3-n*.68,0,6.29);ctx.fill();
   }
  }
 }
 ctx.restore();
}
function props21(left,right,top,bottom){
 const m=world21();
 const L=Math.floor((left+352)/704),R=Math.floor((right+352)/704),T=Math.floor((top+352)/704),B=Math.floor((bottom+352)/704);
 for(let i=L;i<=R;i++)for(let j=T;j<=B;j++){
  for(const o of sector28(m,i,j).items){
   if(o.x+o.w/2<left||o.x-o.w/2>right||o.y+o.h/2<top||o.y-o.h/2>bottom)continue;
   if(active21(m,o))prop21(m,o);
  }
 }
}
function mapCard28(k){
 if(cards28[k])return cards28[k];
 const cv=surface28(328,328),c=cv.getContext('2d');
 c.scale(328/704,328/704);paintTile28(c,k);
 for(const [x,y,v] of blueprints28[k].spots){
  const im=stamp28(k,v);c.drawImage(im,x-im.width/2,y-im.height/2);
 }
 return cards28[k]=cv;
}
function preview28(k,x,y,w,h){
 const img=mapCard28(k),scale=Math.max(w,h)/328;
 ctx.save();rr(x,y,w,h,Math.min(12,h*.2));ctx.clip();
 const d=328*scale;
 ctx.drawImage(img,x+(w-d)*.5,y+(h-d)*.5,d,d);
 ctx.restore();
}
// Executive lift in 5-1 is a moving cabin rather than a repeating open floor.
function liftDeck28(a,floor){
 ctx.save();ctx.translate(a.x+a.w/2,a.y+a.h/2);
 const w=a.w/2,h=a.h/2,t=G.clock;
 function plate(x,y,b,d,r,f){
  ctx.fillStyle=f;rr(x,y,b,d,r);ctx.fill()
 }
 const g=ctx.createLinearGradient(-w,0,w,0);
 for(const [p,col] of [[0,'#14283E'],[.28,'#37465C'],[.52,'#475269'],[1,'#172338']])g.addColorStop(p,col);
 plate(-w+5,-h+5,a.w-10,a.h-10,16,g);
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  plate(w-61,-h+9,54,a.h-18,9,'#131D31');
  for(let i=0;i<14;i++){
   const y=-h+19+(t*80+40*i)%(a.h-45);
   plate(w-53,y,37,8,3,i%4?'#36617B':'#78DCD5')
  }
  plate(w-67,-h+7,5,a.h-14,2,'#BD9459');
  plate(3,-h+8,w-79,47,5,'#151E2C');plate(4,h-51,w-80,42,6,'#1B283C');
  for(let i=0;i<7;i++)plate(14+i*20,h-42,11,23,3,i<(floor%8)?'#FFD780':'#716758');
  ctx.restore()
 }
 for(const d of [156,147,112]){
  ctx.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d)}
  ctx.closePath();ctx.strokeStyle=d===147?'#C19A65':'#253247';ctx.lineWidth=d===156?6:2;ctx.stroke();
 }
 ctx.restore();
}
// Story landmarks. The countdown and perimeter use the actual next pulse time and radius.
function boardPulse28(v){
 const tb=v.table,r=tb.r;
 let img=icons28.meeting;
 if(!img){
  img=surface28(326,234);
  const c=img.getContext('2d'),{box,dot,shade}=treasuryTools28(c);
  c.translate(163,117);
  const oval=(y,u,v,f)=>{c.beginPath();c.ellipse(0,y,u,v,0,0,6.29);c.fillStyle=f;c.fill()};
  oval(8,142,85,'rgba(10,12,25,.40)');
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5;
   c.save();c.translate(137*Math.sin(a),-93*Math.cos(a));c.rotate(a);
   box(-17,-11,34,24,'#251C2E',7);box(-15,-9,30,21,'#A85541',6);box(-13,-6,26,16,'#622D3B',5);
   box(-15,-10,30,4,'#D58E58',3);c.restore();
  }
  oval(5,132,79,'#261727');oval(2,130,80,'#633136');
  oval(-5,130,79,shade(0,-90,0,92,'#EFBA73','#7C453F','#DA9950'));
  oval(-5,127,76,'#763D32');oval(-5,113,64,'#E1A568');oval(-5,111,62,'#214049');
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   c.save();c.translate(99*Math.sin(a),-5-53*Math.cos(a));c.rotate(a+.1);
   box(-10,-8,18,15,'#F5DEB1',1);
   box(-8,-5,12,2,'#95776B');box(-8,-1,8,2,'#B99880');
   dot(12,3,5,'#FFF2C4');dot(12,3,3.3,'#482427');c.restore()
  }
  box(-75,-27,150,46,'#13202E',13);box(-62,11,124,2,'#FFD68A');
  icons28.meeting=img;
 }
 const t=Math.max(0,v.tableT||0),urg=t<=1.5;
 ctx.save();ctx.translate(tb.x,tb.y);ctx.drawImage(img,-163,-117);
 ctx.fillStyle=urg?'#FF9861':'#FFE6A6';ctx.textBaseline='middle';ctx.textAlign='center';
 ctx.font='900 15px '+FONT;ctx.fillText('会议冲击  '+t.toFixed(1)+'s',0,-6);
 if(urg){
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.strokeStyle='#FFB556';ctx.lineWidth=3;
  ctx.globalAlpha=.55+.4*Math.cos(t*13);ctx.stroke()
 }
 ctx.restore();
}
function siteMotion28(k,x,y,t){
 // Only a few reflections on the visible sector. No persistent particles or combat RNG.
 ctx.save();ctx.translate(x,y);
 if(k==='beach'){
  ctx.strokeStyle='#F0FFED';ctx.lineWidth=1.7;ctx.beginPath();
  for(let i=0;i<8;i++){
   const a=t*1.5+i*2.3,u=(i%2?630:40)+Math.sin(a)*16,v=59+i*82+2*Math.cos(a);
   ctx.moveTo(u-14,v);ctx.quadraticCurveTo(u-4,v+5*Math.cos(a),u+10,v-1)
  }
  ctx.globalAlpha=.47;ctx.stroke();
 }else if(k==='hell'){
  ctx.fillStyle='#FFD86D';
  for(let i=0;i<10;i++){
   const d=(t*.57+i*.373)%1,u=33+i*68+Math.sin(i+t*2)*8,j=i%2;
   ctx.globalAlpha=.89*(1-d);ctx.fillRect(u,177+j*352+42*Math.sin(u*Math.PI/352+j*2.1)-d*60,2.5,4)
  }
 }else if(k==='cyber'){
  ctx.fillStyle='#75F0FF';ctx.globalAlpha=.63;
  for(let i=0;i<6;i++)ctx.fillRect((i%2?490:66)+i*13,46+(t*73+i*137)%591,2,17);
 }else if(k==='vault'){
  const a=t*.65;ctx.strokeStyle='#FFE399';ctx.globalAlpha=.6;ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(352,352,247,a,a+.21);ctx.stroke();
 }
 ctx.restore();
}
