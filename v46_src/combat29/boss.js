// Office villains. Local design grid: 100 units across the core collision disc.
// The sprite cache is indexed by boss type and radius. Phase cues are drawn separately.
function paintBoss29(c,e,R,kind,lit){
 const id=e.v45BossId||'monday';
 const ink='#191329',night='#28213E',cream='#FFF4CC',ice='#D0F9FF',ember='#FF5048',aqua='#44FAEA';
 const tau=Math.PI*2;
 c.save();c.scale(R/50,R/50);c.lineJoin='round';c.lineCap='round';
 function finish(f,n,st=ink){if(f){c.fillStyle=f;c.fill()}if(n){c.lineWidth=n;c.strokeStyle=st;c.stroke()}}
 function grad(top,bottom,...colors){
  const g=c.createLinearGradient(0,top,0,bottom);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
 }
 function poly(p,f,n=0,st=ink){c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.closePath();finish(f,n,st)}
 function line(p,f=ink,n=2.3){c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);finish(null,n,f)}
 function box(x,y,w,h,r,f,n=0,s=ink){rrOn(c,x,y,w,h,r);finish(f,n,s)}
 function oval(x,y,w,h,f,n=0,s=ink){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);finish(f,n,s)}
 function sides(draw){for(const sign of [-1,1]){c.save();c.scale(sign,1);draw(sign);c.restore()}}
 function star(x,y,r,f){poly([x,y-r,x+r*.22,y-r*.2,x+r,y,x+r*.22,y+r*.2,x,y+r,x-r*.22,y+r*.2,x-r,y,x-r*.22,y-r*.2],f)}
 const gold=grad(-46,20,'#FFF8B9','#FFBD40','#BE5C26','#FFE581');
 const chrome=grad(-38,22,'#FFFEF3','#ADC9EF','#455777','#D5F0FB');
 const suit=grad(1,45,'#536888','#31324E','#241932');
 const fire=grad(-57,13,'#FFD96D','#FF842A','#D52438','#713045');
 const skin=grad(-24,21,'#FFC881','#FFAD66','#BD5443');
 function crown(y,size=1){
  c.save();c.translate(0,y);c.scale(size,size);
  poly([-24,6,-29,-11,-13,-4,0,-17,12,-4,29,-11,23,6,0,11],grad(-15,10,'#FFFABA','#F8B62D','#B45A25'),3);
  line([-22,3,0,7,22,3],cream,2);poly([0,-10,7,-1,0,6,-7,-1],'#EE3042',1.8);
  star(-1,-4,4,cream);c.restore()
 }
 function dress(jacket,tie,brass){
  sides(()=>{
   box(7,29,19,21,7,ink,3);box(10,38,15,7,3,'#48516D');
   poly([16,8,42,10,53,25,49,36,20,37],jacket,4);
   box(32,17,19,19,6,ink,3);box(34,17,14,10,4,brass?gold:'#8C8EAD');
   line([39,23,39,29],ink);line([44,23,44,29],ink)
  });
  poly([-37,20,-27,8,27,8,37,20,27,43,7,46,0,40,-7,46,-27,43],jacket,3.5);
  poly([-18,14,18,14,0,41],cream,2);
  poly([-6,18,6,18,4,24,8,35,0,44,-8,35,-4,24],tie,2);
  line([-4,21,2,21],cream,1.4);
  sides(()=>{
    poly([8,40,18,12,30,20,22,23,26,28],brass?gold:'#87B6ED',2.2);
    if(brass){box(27,8,22,9,3,gold,2);for(let i=0;i<4;i++)box(29+i*5,14,3,6,1,'#F0AF39',1)}
  })
 }
 function grin(x,y,w,h){
  c.save();c.translate(x,y);c.scale(w/40,h/12);
  poly([-20,-3,-6,0,8,-1,20,-6,14,5,2,10,-12,7],ink,2);
  poly([-16,-1,-7,1,6,0,16,-3,12,2,0,4,-12,3],cream);
  poly([-8,6,2,4,10,4,2,8],'#F35067');c.restore()
 }
 function glare(top,col){
  sides(()=>{
   poly([2,top-1,26,top-11,23,top,16,top+5,7,top+5],ink,2.4);
   poly([6,top,23,top-7,19,top+1,12,top+3],col);
   poly([11,top,16,top-3,15,top+1],cream)
  })
 }
 function ring(x,y,r){
  oval(x,y,r,r,gold,2);oval(x,y,r*.68,r*.68,night,1);
  line([x,y-r*.48,x,y,x+r*.38,y+r*.19],cream,2);
  oval(x,y,1.5,1.5,ember)
 }
 function horn(){
  poly([22,-28,42,-28,52,-42,51,-23,38,-7,23,-9],gold,3.2);
  poly([27,-17,42,-23,47,-29,45,-21,35,-13],'#BD3B24')
 }
 if(id==='monday'){
  // Calendar colossus, time-clock pauldrons and a torn, grinning page.
  sides(()=>{
   poly([14,-10,34,-23,64,-20,52,-7,64,-6,48,11,53,11,28,22],suit,3.5);
   poly([29,-13,58,-18,48,-10,33,-6],gold);
   c.save();c.translate(44,-3);c.rotate(.2);
   box(-11,-9,24,27,4,'#E09554',2.5);
   box(-10,-12,24,27,4,cream,2.5);line([-5,-5,8,-5],ember,3);line([-5,1,5,1],'#A88B7D');
   c.restore();horn()
  });
  dress(suit,ember,true);
  box(-35,-38,70,55,10,'#762A41',4);
  box(-33,-36,66,50,8,'#FF8147',2);
  poly([-32,-25,32,-25,32,9,24,19,14,16,7,21,-9,17,-21,20,-32,14],grad(-24,20,'#FFA669','#FFF0BD','#D19067'),3);
  box(-35,-38,70,17,7,grad(-38,-21,'#FF885D','#D61839'),3);
  for(const x of [-22,-10,10,22]){
   oval(x,-30,4,4,ink);box(x-3,-45,6,16,3,chrome,2);line([x-1,-41,x-1,-36],ice,1.5)
  }
  line([-12,-29,12,-29],cream,3);
  sides(()=>ring(43,11,13));
  glare(-7,ember);grin(0,7,35,10);star(26,-14,4,cream)
 }else if(id==='wang'){
  // Blue manager with a swept quiff, half-rim glasses and a steel megaphone.
  sides(()=>{
   c.rotate(.25);box(33,-40,23,40,2,'#8AADD4',3);box(30,-36,23,40,2,ice,2.5);
   for(let j=0;j<4;j++)line([36,-29+j*5,48,-29+j*5],'#476886',1.6)
  });
  dress(grad(6,43,'#72CEFF','#2E61BF','#243365'),ember,false);
  box(-31,-30,62,52,17,skin,3.5);
  poly([-30,-2,-40,-23,-32,-23,-38,-37,-20,-34,2,-47,32,-42,38,-29,30,-3,23,-17,-16,-17,-26,-21],grad(-48,-15,'#597AA1','#17172F'),3.5);
  line([-27,-29,-12,-29,6,-38,21,-37],'#8AABDB',3);
  sides(()=>{
   oval(32,-2,5,8,skin,2);
   poly([2,-9,27,-13,25,0,19,5,8,4],grad(-10,6,'#2D84C7','#CFF7FF'),3);
   line([11,-5,19,-8],ink,3.5);line([5,-14,20,-20],ink,3)
  });
  line([-3,-6,3,-6]);oval(0,12,10,7,ink);oval(0,15,6,2,ember);
  c.save();c.translate(-34,13);c.rotate(-.28);
  poly([3,-7,22,-7,22,5,3,8,-18,17,-18,-18],chrome,3);
  oval(-18,0,10,18,ember,3);oval(-19,0,6,13,ink);oval(-20,0,3,6,cream);c.restore();
  box(23,29,13,9,1,cream,1.8);box(25,31,5,4,1,'#4A7BF3')
 }else if(id==='zhang'){
  // Foundry foreman, blazing exhausts and an iron jaw.
  sides(()=>{
   poly([18,24,38,-31,54,-24,45,28],suit,3);
   poly([37,-29,32,-48,44,-40,50,-56,56,-42,51,-30],fire,2.5);
   line([37,-29,55,-23],chrome,5);
   box(24,4,31,33,9,grad(4,36,'#FFB95D','#E74327','#922A35'),3.5);
   for(let i=0;i<3;i++)box(28,11+i*7,22,4,1,ink);box(27,35,25,6,2,'#79536A',2)
  });
  box(-31,-24,62,64,15,night,4);glare(-1,'#FF8533');
  poly([-29,7,-12,12,0,8,12,12,29,7,24,32,0,46,-24,32],chrome,3.5);
  for(let i=-2;i<=2;i++){const h=22-Math.abs(i)*4;box(i*8-3,14,6,h,2,ink);box(i*8-1.5,16,3,h-5,1,'#FF6024')}
  box(-33,-42,66,30,14,grad(-42,-11,'#FFE489','#F57F20','#AA321E'),3);
  box(-9,-46,18,28,5,gold,3);poly([-3,-42,5,-42,0,-35,6,-35,-5,-24,-1,-32,-6,-32],ink);
  box(-40,-22,80,10,5,'#FFAC2B',3);line([-33,-19,19,-19],cream,2.5)
 }else if(id==='sun'){
  // Solar tyrant, broad mirrored shades and corona.
  for(let i=0;i<12;i++){
   c.save();c.rotate(i*tau/12);
   poly([-12,-31,-5,-43,6,-55,9,-37,16,-32,0,-21],i%2?'#F46928':'#FFB122',3);
   poly([-7,-34,3,-46,4,-34],'#FFEF88');c.restore()
  }
  oval(0,0,39,39,grad(-38,37,'#FFF9AF','#FFC52C','#F16222'),4);
  oval(0,0,34,34,null,2,'#FFF199');
  sides(()=>{
   poly([3,-11,35,-17,31,-1,22,6,10,4,5,-3],grad(-16,8,'#573057','#151730','#06345A'),3);
   line([12,-7,28,-10],aqua,3);line([14,-5,12,-1],ice,2);
   poly([9,23,20,19,26,12,29,21,15,29],'#F25123')
  });
  line([-5,-8,5,-8],ink,4);grin(0,15,33,10);star(21,-15,8,cream);
  star(-16,-23,5,cream);star(-23,-19,2,cream)
 }else if(id==='404'){
  // Cable horns, a cracked terminal and hovering controller claws.
  sides(()=>{
   poly([18,-27,27,-47,41,-52,37,-36,48,-43,41,-21],grad(-52,-20,'#F997FF','#6548C4'),3.5);
   line([21,25,34,39,46,28,52,7],'#141D33',7);
   line([21,25,34,39,46,28,52,7],'#9E6EF3',2);
   box(35,-9,22,29,5,'#5C468F',3);
   for(let j=0;j<3;j++)poly([36+j*7,9,41+j*7,10,40+j*7,24,35+j*7,29],chrome,1.6)
  });
  box(-24,9,48,34,7,suit,3);box(-19,32,38,5,1,ink);
  line([-16,34,-6,34],aqua,2);line([3,34,12,34],'#FF64BB',2);
  box(-38,-33,76,60,10,grad(-33,26,'#B9B3FF','#614EDF','#2D1E57'),4);
  box(-31,-26,62,45,7,'#0E1631',2,aqua);
  for(let i=-22;i<19;i+=5)line([-27,i,27,i],'#243354',1);
  sides(()=>{
   poly([4,-6,24,-16,22,-6,11,0,6,-1],aqua);
   line([10,-4,22,-10],ice,1.6)
  });
  line([-18,9,-12,5,-6,10,0,5,6,10,12,5,18,9],'#FF5FE5',3);
  box(-41,-16,15,3,0,'#FF60B9');box(24,8,20,4,0,'#B58AFF');box(30,14,19,2,0,aqua);
  line([-15,-26,-13,-19,-19,-18,-16,-14],ice,1.6)
 }else if(id==='ceo'){
  sides(()=>{
   poly([19,4,42,-30,65,-26,49,-15,60,-13,32,13],gold,3);
   poly([18,7,57,-9,49,15,58,11,43,32,26,25],'#A32946',3)
  });
  dress(suit,ember,true);
  poly([-33,-26,-15,-37,14,-37,34,-25,29,4,13,20,0,23,-14,19,-30,4],grad(-35,21,'#8C529B','#362257','#231630'),3.5);
  sides(()=>{
   poly([19,-8,31,-16,30,4,21,14,14,8],gold,2);
   line([9,5,14,8,9,15],'#F76B4F',1.8)
  });
  glare(-8,'#FF3463');grin(0,7,26,10);crown(-37,1.12);
  star(0,-18,6,'#FFE886')
 }else if(id==='boss_office'){
  // A shadow broker inside a floating puppet theatre.
  sides(()=>{
   line([18,-31,51,-15,47,15],ink,5);line([18,-31,51,-15,47,15],gold,2);
   box(37,4,19,22,3,cream,3);box(41,9,11,3,0,'#AA5099');line([41,17,49,17]);
   line([42,26,39,35],ink,4);line([52,26,55,35],ink,4)
  });
  dress('#5C3B93',aqua,false);
  oval(0,-3,32,28,night,4);
  sides(()=>poly([2,-6,28,-14,21,-1,12,4,4,2],aqua,2));
  grin(0,11,31,10);
  poly([-24,-19,-30,-46,24,-53,26,-22],grad(-52,-20,'#9357BB','#332044'),3.5);
  poly([-24,-24,-25,-32,25,-37,25,-27],ember,2);
  poly([-40,-13,-39,-21,40,-30,41,-22],gold,3);
  star(22,-4,6,cream);star(-17,-35,4,cream)
 }else if(id==='contract'){
  // Self-renewing parchment monster with ink wings and wax seal.
  sides(()=>{
   poly([17,-12,41,-39,58,-44,47,-21,62,-26,48,5,58,4,33,29,18,17],fire,3);
   poly([30,-2,45,-22,41,-7,51,-14,39,11],'#FFBF5B');
   line([26,32,51,-42],ink,6)
  });
  poly([-27,-35,29,-35,24,6,34,33,-25,33,-31,7],grad(-32,31,'#F1A766','#FFEDBA','#FFCC77'),3.5);
  box(-38,-41,76,14,7,cream,3);box(-33,27,74,11,5,'#CE8052',3);
  oval(34,-34,6,7,'#EBA45D',2);oval(35,-34,2,3,ink);
  glare(-9,ember);grin(-2,4,29,12);
  for(let i=0;i<3;i++)line([-19,14+4*i,1-i,14+4*i],'#7C4945',1.5);
  poly([6,21,29,21,34,47,19,39,6,50],ember,3);
  oval(17,22,14,14,'#BE2039',3);oval(17,22,10,10,'#EE3551',1.6,'#FFD576');star(17,22,7,cream)
 }else if(id==='duckking'){
  sides(()=>{
   poly([17,4,40,-5,52,-22,60,-8,56,14,31,32,18,20],grad(-22,30,'#5CECE1','#226178'),3.5);
   line([31,17,50,0],aqua,2);line([38,21,51,10],aqua,2)
  });
  oval(0,19,34,27,grad(-10,45,'#FFF5A3','#F0A321'),3);
  oval(0,-6,33,31,grad(-36,21,'#FFFBAB','#FFBD29'),3.5);
  crown(-39,.86);
  sides(()=>{
   oval(15,-9,15,14,'#19576D',3);oval(15,-9,11,10,'#5EE4CE',2);
   poly([6,-8,23,-15,20,-5,13,-3],ink);
   star(18,-8,3,cream)
  });
  poly([-24,6,-14,4,0,0,14,4,24,6,16,20,-1,23,-19,17],grad(2,21,'#FFAE39','#FE5A23'),3);
  line([-18,10,0,13,18,10],ink,2);oval(0,32,8,8,'#1B657C',2);star(0,32,7,aqua);
  c.save();c.translate(43,-4);c.rotate(.24);
  line([0,-29,0,44],ink,7);line([0,-29,0,44],'#FFD472',3);
  poly([-12,-22,-7,-33,-5,-17,-3,-16,0,-40,4,-16,7,-17,10,-33,14,-21,10,-11,0,-7,-10,-12],gold,2);
  c.restore()
 }else if(id==='server404'){
  sides(()=>{
   c.rotate(.22);box(28,-35,22,61,5,suit,3);
   for(let j=0;j<5;j++){box(31,-30+j*10,16,8,1,ink);box(40,-27+j*10,4,2,1,j===1?ember:aqua)}
  });
  poly([-36,-6,-27,-32,-5,-47,18,-40,33,-16,35,18,45,31,24,27,20,45,4,33,-8,50,-21,28,-40,35,-32,15],grad(-46,48,'#CCFFFF','#61EFEA','#3589BF','#643899'),3.5);
  poly([-28,-7,-10,-26,13,-24,27,-10,20,12,3,21,-19,12],ink,2);
  sides(()=>line([6,-10,18,1,12,-4,19,-10,7,1],aqua,3));
  box(-6,7,12,5,1,'#6FAFDE');box(-50,20,25,4,1,ice);box(23,12,30,3,1,aqua);
  for(let i=0;i<4;i++)box(-20+i*11,30+(i%3)*7,4,5,0,ice)
 }else{
  // Chairman: medal sash, ivory sideburns, monocle, bullion backplate.
  sides(()=>{
   for(let j=0;j<3;j++){
    c.save();c.translate(30+j*8,-18+j*14);c.rotate(.34+j*.3);
    box(-6,-24,16,44,3,gold,3);box(-3,-20,3,35,1,cream);c.restore()
   }
  });
  dress('#782738',gold,true);
  box(-30,-32,60,56,17,skin,3.5);
  sides(()=>{
   poly([13,-34,38,-37,31,-24,38,-29,29,5,22,-12],chrome,2.5);
   line([5,-10,19,-15],ink,5);oval(12,-4,3,4,ink);
   poly([0,4,11,4,22,12,31,8,23,19,7,17,0,12],cream,2)
  });
  crown(-38);oval(14,-4,10,10,'rgba(116,232,255,.31)',3,'#FFE575');line([24,-4,29,15,32,19],'#FFD45F',2);
  star(18,-10,5,cream);oval(30,30,7,7,gold,2);star(30,30,5,ember)
 }
 c.restore()
}

// Phase marks sit beneath the feet, leaving attack warnings and health bars clear.
function bossAura29(e){
 const r=e.r,t=G.clock||0,ph=e.v45Phase||e.phase||1;
 const open=e.breakT>0||e.weakT>0,attack=e.cast||e.v46FinalCast||e.rageT>0;
 const col=open?'#69FFD1':attack?'#FF6152':ph>=3?'#FF7954':ph===2?'#FFBD4A':'#87E8FF';
 ctx.save();ctx.translate(e.x,e.y+r*.8);ctx.scale(1,.38);
 ctx.beginPath();ctx.ellipse(0,0,r*1.3,r*.86,0,0,Math.PI*2);
 ctx.fillStyle='rgba(18,12,38,.41)';ctx.fill();
 ctx.rotate(t*(open?.34:attack?2.7:.68+.19*ph));
 ctx.lineCap='round';ctx.strokeStyle=col;ctx.fillStyle=col;
 const n=Math.max(2,Math.min(ph+1,5)),step=Math.PI*2/n;
 for(let i=0;i<n;i++){
  ctx.rotate(step);ctx.lineWidth=4;ctx.beginPath();
  ctx.arc(0,0,r*1.23,.13,step-.26);ctx.stroke();
  if(!open){
   ctx.beginPath();ctx.moveTo(r*1.16,0);ctx.lineTo(r*(attack?1.51:1.37),-5);
   ctx.lineTo(r*1.32,4);ctx.closePath();ctx.fill()
  }
 }
 ctx.restore();
}
