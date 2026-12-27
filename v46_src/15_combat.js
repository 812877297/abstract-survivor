// 2.5D combat props. Bodies are painted once into the existing enemy sprite cache.
function paintClerk22(c,e,R,lit){
 const chief=e.boss||e.type==='周一',senior=chief||e.elite||e.special;
 const ink='#1D1930',paper='#FFF5CE',metal='#465073';
 c.save();c.scale(R/32,R/32);c.lineJoin='round';c.lineCap='round';
 const rect=(x,y,w,h,r,f,l=0)=>{rrOn(c,x,y,w,h,r);c.fillStyle=f;c.fill();if(l){c.lineWidth=l;c.strokeStyle=ink;c.stroke()}};
 const shape=(xy,f,l=0)=>{c.beginPath();for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.closePath();c.fillStyle=f;c.fill();if(l){c.lineWidth=l;c.strokeStyle=ink;c.stroke()}};
 const disk=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,6.283);c.fill()};
 const body=c.createLinearGradient(0,4,0,37);body.addColorStop(0,'#69678A');body.addColorStop(1,ink);
 const band=c.createLinearGradient(-24,0,24,12);band.addColorStop(0,'#F8992D');band.addColorStop(.45,'#FFF2A7');band.addColorStop(1,'#EB8632');
 // Recessed back plate, articulated boots and shoulders behind the icon.
 c.globalCompositeOperation='destination-over';
 if(senior){
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   shape([17,-12,32,-17,43,-10,40,13,26,19,14,11],body,2.3);
   shape([25,-13,33,-14,41,-9,39,-4,28,-8],band);
   rect(30,12,11,10,4,metal,2);
   if(chief){
     shape([18,-11,27,-36,44,-42,37,-26,49,-28,39,-15,45,-16,38,-6],band,2);
     shape([27,-24,39,-37,32,-22,43,-24,34,-15], '#E55637');
     rect(22,19,21,6,1.6,paper,1.8);rect(25,23,16,7,2,'#9A4861',1.6);
   }
   c.restore()
  }
 }
 rect(-25,9,50,27,11,body,3);
 for(const x of [-19,6])rect(x,29,14,11,5,ink);
 c.globalCompositeOperation='source-over';
 // The open collar below the face keeps office icons identifiable at phone sizes.
 shape([-19,22,0,28,19,22,11,34,0,31,-10,34],paper,2);
 shape([-6,27,6,27,4,32,7,37,0,42,-6,37,-4,32],senior?band:'#F3554B',2);
 if(chief){
  rect(-15,-37,30,11,3,'#ED5146',1.5);
  rect(-13,-36,26,1.4,.6,paper);
  c.fillStyle='#fff';c.font='900 8px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText(e.v45Glyph||'周 一',0,-31,23);
 }
 if(!lit){
  const glaze=c.createLinearGradient(0,-34,0,32);
  glaze.addColorStop(0,'rgba(255,250,222,.38)');glaze.addColorStop(.4,'rgba(255,255,255,0)');glaze.addColorStop(.62,'rgba(17,8,55,0)');glaze.addColorStop(1,'rgba(23,18,63,.22)');
  c.globalCompositeOperation='source-atop';c.fillStyle=glaze;c.fillRect(-53,-42,106,90);
  c.globalCompositeOperation='source-over';
  disk(-19,-19,2.5,'#FFF9DB');disk(-15,-22,1.1,'#FFF9DB');
 }
 c.restore()
}
function telegraphBoss22(e){
 const R=e.r, a=G.clock*(.7+.16*(e.phase||1)),color=e.phase>=3?'#FF5649':e.phase===2?'#FFAE42':'#72DAFA';
 ctx.save();ctx.translate(e.x,e.y+R*.85);ctx.scale(1,.42);
 ctx.fillStyle='rgba(20,13,37,.35)';ctx.beginPath();ctx.arc(0,0,R*1.35,0,6.29);ctx.fill();
 ctx.strokeStyle=color;ctx.lineWidth=4;ctx.lineCap='round';ctx.rotate(a);
 for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,R*1.32,i*2.094,i*2.094+1.68);ctx.stroke()}
 ctx.restore();
}
function comet22(o,x,y,r,col){
 const v=Math.hypot(x,y);
 if(!v||compact20||lowFx())return;
 const dx=x/v,dy=y/v,w=r*.60;
 const len=Math.min(r*3.6,8+v*.066);
 ctx.save();ctx.translate(o.x,o.y);ctx.fillStyle=col;ctx.globalAlpha*=.55;
 ctx.beginPath();ctx.moveTo(-dy*w,dx*w);ctx.lineTo(-dx*len,-dy*len);ctx.lineTo(dy*w,-dx*w);ctx.closePath();ctx.fill();
 ctx.restore();
}
function keyFace22(c){
 const g=c.createLinearGradient(-6,-9,2,6);
 g.addColorStop(0,'#FFFFFF');g.addColorStop(1,'#BDE6FF');
 c.fillStyle='#2C4472';c.strokeStyle='#191934';c.lineWidth=2;rrOn(c,-10,-10,20,21,5);c.fill();c.stroke();
 c.fillStyle=g;rrOn(c,-9,-9,18,15,4);c.fill();
 c.fillStyle='#689DD4';c.fillRect(-5,7,10,1.5);
}
// Side-view running gait. The toe travels backwards while planted and arcs back
// towards the leading side in recovery. Each pair has a different inseam and shoe.
const tailoring22={
 worker:[165,'#332D3C','#645468','#362534','#DC9446'],
 moyu:[171,'#313149','#595574','#3F9592','#CFFDF0'],
 kb:[187,'#28326F','#6167AC','#331F67','#AB89FF'],
 baba:[166,'#AC5726','#FCB838','#864417','#FEE693'],
 beng:[175,'#A32432','#E24B3E','#CA383D','#FFF1CF'],
 retire:[169,'#B2A08A','#F5E7D4','#5F3E35','#D8A266'],
 chairman:[181,'#372251','#7041A2','#2A1E37','#FFC246']
};
function runPose22(cid,p,flt,back,fwd){
 const [hip,pant,lit,shoe,trim]=tailoring22[cid]||tailoring22.worker;
 const phase=(p.walkT||0)*40, stride=Math.sin(phase), rise=1.8*Math.abs(stride);
 const k=84/256, y0=snapPx(-63-rise),hx=cid==='kb'?2:-2,hy=y0+hip*k;
 const kick=2.3*fwd-1.35*back;
 const px=snapPx(kick+1.1*Math.sin(2*phase));
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 if(flt!=='none')ctx.filter=flt;
 const seg=(x,y,X,Y,color,width)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()};
 for(let side=-1;side<=1;side+=2){
   const travel=side*stride;
   const recover=Math.max(0,side*Math.cos(phase));
   const ax=hx+side*2+travel*(9+3*Math.abs(p.dirx||0))-recover*7.8, ay=14-8*recover+side*.9;
   const rx=hx+side*3+px, ry=hy+2;
   const kneeX=(rx+ax)*.5+2.5+recover*6, kneeY=(ry+ay)*.5-recover*1.5;
   const ink='#241D32';
   if(side<0)ctx.save();
   if(side<0)ctx.globalAlpha*=.94;
   for(let j=0;j<2;j++){
     const color=j?pant:ink;
     seg(rx,ry,kneeX,kneeY,color,j?9:11);
     seg(kneeX,kneeY,ax,ay,color,j?7.2:9.6);
   }
   seg(rx+1.5,ry,kneeX+2,kneeY-.8,lit,2.4);
   seg(kneeX+1.8,kneeY+2,ax+1.6,ay-2,lit,1.7);
   ctx.save();ctx.translate(ax,ay);ctx.rotate(-.36*travel+.48*recover);
   rr(-4,-2,13,7,3);ctx.fillStyle=shoe;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.stroke();
   seg(-2,3.5,6,3.5,trim,1.4);seg(1,-1,4,0,trim,1.35);ctx.restore();
   if(side<0)ctx.restore();
 }
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const cut=hip+14,art=ensureAtlas(cid),src=charArtRect(cid,'battle');
 // The battle portraits are drawn looking left. The legs and attack cone already
 // use local positive X as forward. Mirror just this layer to align the gaze.
 ctx.scale(-1,1);
 ctx.drawImage(art.img,src[0],src[1],256,cut,-42-px,y0,84,k*cut);
 ctx.restore();
}
function skillSeal22(f,ease,fade){
 const gold=f.color2||'#FFE488',strong=f.color||'#48DFD8',r=29+ease*42;
 ctx.save();ctx.translate(f.x,f.y+11);ctx.scale(1,.48);ctx.rotate(ease*.87);ctx.globalAlpha=fade*.87;
 ctx.strokeStyle=gold;ctx.lineWidth=3;ctx.lineCap='round';
 const n=f.id==='moyu'?4:f.id==='beng'?8:6;
 for(let i=0;i<n;i++){
  ctx.rotate(6.283/n);
  ctx.beginPath();ctx.arc(0,0,r,0,4.7/n);ctx.stroke();
  ctx.fillStyle=strong;ctx.beginPath();ctx.moveTo(r-5,0);ctx.lineTo(r+3,-4);ctx.lineTo(r+12,0);ctx.lineTo(r+3,4);ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
