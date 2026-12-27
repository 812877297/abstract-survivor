// Overtime menagerie. Drawn into the existing high-DPI sprite cache, never per frame.
// Local coordinates are centred at the hurtbox; reserve the top strip for health bars.
function paintMob29(c,e,R,kind,lit){
 const ink='#19172E', cream='#FFF5CA', snow='#FFFDF3', coral='#FF4A4F', mint='#70FFDD', gold='#FFD567', sky='#82F3FF';
 const a=e.glyph||kind;
 const aliases={v45_chaser:'监工',v45_supervisor:'监工',v45_hr:'HR',v45_kpi:'KPI',v45_lead:'领导',v45_jia:'甲'};
 const k=kind==='主管'&&a==='产品'?'PM':aliases[kind]||kind;
 c.save();c.scale(R/32,R/32);c.lineJoin='round';c.lineCap='round';
 function tone(top,mid,base,y=-27,h=55){
  const g=c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,top);g.addColorStop(.55,mid);g.addColorStop(1,base);return g;
 }
 function paint(f,w){
  c.fillStyle=f;c.fill();
  if(w){c.strokeStyle=ink;c.lineWidth=w;c.stroke()}
 }
 function box(x,y,w,h,r,f,n=3){rrOn(c,x,y,w,h,r);paint(f,n)}
 function orb(x,y,r,f,n=3){c.beginPath();c.arc(x,y,r,0,6.284);paint(f,n)}
 function poly(q,f,n=3){
  c.beginPath();c.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)c.lineTo(q[i],q[i+1]);c.closePath();paint(f,n)
 }
 function line(q,f=ink,n=3){
  c.beginPath();c.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)c.lineTo(q[i],q[i+1]);
  c.strokeStyle=f;c.lineWidth=n;c.stroke();
 }
 function pair(fn){c.save();fn();c.scale(-1,1);fn();c.restore()}
 function rotate(x,y,t,fn){c.save();c.translate(x,y);c.rotate(t);fn();c.restore()}
 function letters(s,x,y,size,w,f){
  c.font='900 '+size+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillStyle=f;c.fillText(s,x,y,w)
 }
 function star(x,y,r,f){poly([x,y-r,x+r*.3,y-r*.3,x+r,y,x+r*.3,y+r*.3,x,y+r,x-r*.3,y+r*.3,x-r,y,x-r*.3,y-r*.3],f,0)}
 const brass=tone('#FFF6A7','#FFB62F','#B1402C');
 const suit=tone('#7889B7','#424373','#241932');
 const ivory=tone(snow,'#FFECCC','#E5A16D');
 const ruby=tone('#FFAB67','#F44343','#AB213D');
 const violet=tone('#D6B8FF','#945CF9','#3C238C');
 const steel=tone('#E9FDFF','#90ACD1','#47527A');
 const sea=tone('#95FBF3','#34BADD','#206099');
 // Slanted eyes for chargers, a single sighting lens for ranged attackers.
 function eyes(y,light=cream,tall=0){
  c.save();c.translate(0,y);pair(()=>{
   poly([2,-1,18,-7,16,3+tall,11,6+tall,5,5+tall],light,2.7);
   line([4,-2,18,-8],ink,3.7);line([8,0,8,3+tall],ink,3.5)
  });c.restore()
 }
 function lens(x,y,r,color){
  orb(x,y,r,ink,0);orb(x,y,r*.73,color,0);orb(x,y,r*.38,ink,0);
  orb(x-r*.21,y-r*.24,r*.20,snow,0)
 }
 function boots(x=13,y=21){
  pair(()=>{box(x-7,y-2,17,11,5,suit);line([x-3,y+6,x+7,y+6],'#80749B',2)})
 }
 function bolt(x,y){
  orb(x,y,3,ink,0);orb(x-.2,y-.6,1.8,gold,0)
 }
 function fangs(y){
  poly([-11,y-1,0,y+1,11,y-1,8,y+7,-7,y+7],ink,1);
  for(const x of [-7,7])poly([x-3,y,x+3,y,x,y+5],snow,0)
 }
 function lapels(){
  poly([-22,15,0,20,22,15,13,28,0,24,-13,28],cream,2);
  poly([-6,20,6,20,4,25,7,31,0,36,-7,31,-4,25],ruby,2)
 }
 function sprout(){
  boots(9,20);
  // Bent stalk, side leaves and a frayed red strike band.
  poly([-16,-5,-30,-25,-12,-22,-5,-14,-3,-36,11,-30,9,-15,26,-27,22,-7,12,2],tone('#BDFF57','#43BC64','#0D755A',-33,34),4);
  line([-3,-8,2,-29],'#F5FF9C',3);line([9,-7,19,-20],'#B3F270',3);
  poly([11,-10,34,-17,28,-8,35,-4,16,-1],ruby);
  box(-24,-12,48,36,14,tone('#C1FF69','#88E977','#39905B',-10,35),4);
  box(-23,-13,46,10,4,ruby,3);line([-18,-10,-7,-10],'#FFD893',2.5);
  eyes(5,snow,1);poly([-6,16,0,13,6,16],ink,2);
  line([-18,13,-13,14],'#FFA169',3);line([18,13,13,14],'#FFA169',3)
 }
 function scroll(){
  boots();rotate(0,-2,-.12,()=>{
   poly([-21,-18,20,-17,21,8,34,18,11,23,-23,20,-28,7,-22,4],ruby,4);
   poly([-17,-19,17,-19,15,7,21,16,-15,17],ivory,2);
   box(-25,-25,49,13,6,ruby,3.5);orb(-19,-18,5,cream,2);orb(-19,-18,2,ink,0);
   line([-7,-22,14,-22],'#FFDC87',2.5);
   eyes(-3,snow);line([-12,9,1,9],'#B47869',2.5);
   box(-22,14,43,10,5,'#FF7453',3);orb(13,15,10,'#BF2843',2.5);orb(13,14,7,coral,0);
   star(13,14,6,cream)
  })
 }
 function clock(){
  pair(()=>{
   poly([9,17,16,13,25,25,20,30,9,26],brass,3.5);
   rotate(19,-19,.65,()=>{box(-11,-9,22,14,6,brass,3.5);line([-7,-4,1,-5],snow,2.5)})
  });
  orb(0,2,25,sea,4);orb(0,2,19,'#163454',2);
  for(let i=0;i<8;i++)rotate(0,2,i*Math.PI/4,()=>line([0,-16,0,-14],sky,2));
  line([-10,-8,0,2,7,-11],snow,4);orb(0,2,4,coral,1.8);
  pair(()=>poly([4,3,14,0,12,7,5,8],gold,1.5));
  line([-4,13,4,13],coral,2.5)
 }
 function horn(){
  // A call-centre imp whose ears are loudhailers.
  boots();pair(()=>{
   rotate(23,-5,-.26,()=>{
    poly([-9,-4,8,-15,8,15,-9,5],brass,3);
    box(4,-17,9,34,4,ruby,3);line([7,-12,7,-5],cream,2);
   });
  });
  box(-19,-22,38,48,16,violet,3.5);
  line([-14,-18,-8,-21,2,-21],snow,2.8);eyes(-4,gold);
  orb(1,13,11,cream,2.6);orb(1,13,8,ink,0);orb(2,16,4,coral,0);
  poly([-5,6,0,6,-2,11],snow,0)
 }
 function overtime(){
  boots(15,24);
  pair(()=>{
   poly([15,8,29,0,34,16,23,26,16,23],suit);
   line([26,9,29,15],sky,2.5);
   line([17,-12,22,-28],ink,4);orb(22,-28,4,coral,2)
  });
  box(-27,-23,54,41,8,violet,3.5);box(-22,-18,44,29,5,'#172148',2);
  poly([-21,-17,3,-17,-13,7,-21,7],'#374276',0);
  pair(()=>{poly([3,-5,17,-11,17,-2,4,0],mint,0);line([8,4,17,3],sky,1.8)});
  poly([-24,13,24,13,30,23,24,27,-24,27,-30,23],steel,3);
  for(let i=-2;i<=2;i++)box(i*8-3,16,6,4,1,ink,0);
  line([-6,24,6,24],violet,2)
 }
 function pie(){
  // Serrated crust and a pink candy scope.
  pair(()=>{
   poly([15,-10,31,-13,25,-4,32,0,17,11],ivory);
   line([8,-20,13,-26,10,-31],ink,6);
   line([8,-20,13,-26,10,-31],cream,3)
  });
  orb(0,2,25,'#DD6A39',4);
  orb(0,-1,22,tone('#FFF1A1','#FFAF53','#EE5A40'),2);
  for(let i=0;i<8;i++)rotate(0,0,i*Math.PI/4,()=>line([-2,-18,2,-16],'#AB452C',2.7));
  lens(0,-1,15,'#FF68AA');line([0,-15,0,-11],cream,2);line([9,-1,13,-1],cream,2);
  box(-10,15,20,13,5,'#DB3279',2.7);line([-4,22,4,22],ink,4)
 }
 function file(){
  boots();rotate(0,-3,.13,()=>{
   box(-24,-21,48,46,6,'#D47624',4);box(-20,-26,31,21,4,brass);
   box(-17,-20,37,27,2,cream);line([-12,-15,12,-15],'#AD8673',2.5);
   poly([-27,-8,23,-8,26,22,-21,24],brass,3);
   eyes(3);fangs(12)
  })
 }
 function beach(swim){
  if(swim){
   box(-21,-21,42,43,19,sea,3.5);
   line([14,-1,24,-4,24,-26,17,-26],ink,9);line([14,-1,24,-4,24,-26,17,-26],coral,5);
   box(-23,-12,44,19,9,cream);box(-18,-9,35,13,5,'#214471',1.5);
   pair(()=>line([4,-1,11,-5],sky,3));
   box(-29,10,58,17,8,ruby,4);pair(()=>box(8,11,10,14,2,cream,0))
  }else{
   pair(()=>{line([12,5,27,-1],ink,7);orb(25,-5,8,coral);line([5,18,21,26],ink,5)});
   poly([-19,-26,-9,-26,-9,-17,-5,-17,-5,-26,5,-26,5,-17,10,-17,10,-26,19,-26,18,-3,24,21,-24,21,-18,-3],ivory,3.5);
   eyes(0);fangs(9);line([-14,16,-8,16],'#CB814A',2)
  }
 }
 function glitch(){
  const f=k==='v45_glitch'?'#F059C2':a==='#'||a==='%'?'#9A7AFF':sky;
  poly([-24,-15,-15,-15,-15,-25,15,-25,15,-15,24,-15,24,0,16,0,16,7,27,7,27,19,8,19,8,26,-16,26,-16,16,-24,16],f,4);
  box(-20,-11,40,21,2,ink,0);pair(()=>poly([3,-2,15,-7,15,3,4,5],mint,0));
  box(-30,-2,12,6,1,'#FC4590',0);box(17,11,15,5,1,sky,0);
  box(-10,14,13,4,0,ink,0);box(-6,-31,13,5,0,f,2)
 }
 // Heavy antagonists have a second silhouette outside the mask: mechanical fists,
 // epaulettes, glass wings, a horned safety helmet or a scissor-blade coiffure.
 function armour(f,blade=false){
  boots(16,25);
  pair(()=>{
   if(blade)poly([14,-11,35,-23,32,-8,40,-13,36,5,24,12],f,3.5);
   poly([12,-7,32,-8,38,2,33,19,17,23],suit);
   box(25,6,14,19,5,f,3);line([29,8,35,8],cream,2);
   line([30,20,30,24],ink,2);line([35,20,35,24],ink,2)
  });
  box(-24,-1,48,32,8,suit);lapels()
 }
 function client(){
  const lord=k==='甲方',b=a==='甲B',f=lord?violet:b?sea:brass;
  armour(f,lord);
  pair(()=>poly([16,-9,32,-29,31,-12,21,-2],brass));
  box(-24,-21,48,40,12,f);
  poly([-21,-4,0,2,21,-4,17,11,0,16,-17,11],ink,1);
  pair(()=>poly([2,5,17,0,12,7,4,9],lord?mint:cream,0));
  poly([-27,-8,-23,-23,-12,-28,0,-21,12,-28,23,-23,27,-8,0,0],f,3.2);
  line([-22,-14,-19,-20,-12,-23],cream,2.7);
  if(lord){
   poly([-15,-27,-7,-24,0,-35,7,-24,15,-27,10,-14,-10,-14],brass,2.4);
   orb(0,-20,4,'#DD227B',1.4);letters('改',0,-7,11,13,snow)
  }else letters(a==='甲A'?'A':b?'B':'甲',0,-13,16,17,ink);
  pair(()=>bolt(18,-10))
 }
 function graph(){
  armour(ruby);
  box(-27,-28,54,48,8,ruby,3.3);box(-22,-24,44,36,4,'#431F39',2);
  for(let i=0;i<4;i++)box(-18+10*i,-6-4*i,7,15+4*i,1,i===3?coral:'#A33A51',0);
  line([-17,-12,-10,-17,-2,-13,15,-22],cream,2.5);
  poly([8,-24,18,-25,16,-16],gold,0);
  eyes(0,gold);box(-17,10,34,13,3,'#32182E',2);letters('KPI',0,17,13,28,cream)
 }
 function inspector(){
  armour(ruby);
  box(-23,-17,46,36,9,'#684458');
  box(-21,-8,42,16,6,ink,1);pair(()=>poly([3,0,16,-5,13,3,3,5],gold,0));
  box(-23,-28,46,22,10,ruby);
  box(-6,-30,12,20,4,brass,2.3);box(-28,-13,56,8,3,'#FF6944');
  line([-20,-19,-16,-23,-12,-23],cream,2.6);
  pair(()=>{box(12,7,11,13,4,steel,2.4);bolt(17,13)});
  box(-10,8,20,10,3,ink,2);for(const x of [-6,0,6])line([x,10,x,16],coral,2.5)
 }
 function hr(){
  const pink=tone('#FFBCDB','#FA5299','#A22D78');
  armour(pink);
  pair(()=>{
   orb(24,-15,11,pink);orb(25,-19,4,'#FFDCE6',0);
   poly([18,-12,33,7,21,4,16,13],pink,2.6)
  });
  box(-22,-23,44,43,16,ivory);
  poly([-24,-3,-24,-17,-14,-26,11,-29,23,-20,25,-3,11,-9,9,-15,-7,-6,-5,-14],pink);
  line([-16,-18,-10,-22,-5,-22],snow,2.8);
  line([-11,1,12,1],ink,3);
  pair(()=>{orb(10,1,8,'#5B285D',2);line([8,1,13,-1],sky,2.5)});
  poly([-6,11,0,12,6,11,2,16,-2,16],coral,1.4);
  rotate(-25,14,-.28,()=>{
   box(-10,-13,21,28,3,cream);box(-6,-16,13,6,2,'#F6518E',2);letters('HR',0,-3,10,18,ink);
   line([-4,5,-1,8,5,3],coral,2.7)
  })
 }
 function manager(){
  const pm=k==='PM',chief=k==='领导'||k==='v45_director',director=k==='v45_director';
  const f=pm?violet:director?brass:chief?ruby:steel;
  armour(f,!chief&&!pm);
  if(chief)pair(()=>{box(21,-6,16,10,3,brass,2);line([25,3,34,3],gold,2)});
  box(-22,-22,44,42,13,ivory,3.2);
  // Slick hair, gold-framed visor and an asymmetric, patronising smirk.
  poly([-24,0,-28,-19,-19,-17,-22,-28,-7,-25,7,-32,24,-29,20,-22,27,-16,21,2,16,-11,8,-8,-6,-14,-16,-10],pm?violet:suit);
  line([-15,-23,-6,-20,10,-26],pm?cream:'#B4BCDC',2.7);
  line([-20,-1,20,-1],ink,3);
  pair(()=>{
   poly([2,-2,19,-6,17,5,7,7,3,4],ink,2);
   line([6,0,15,-2],pm?mint:chief?gold:coral,2.8)
  });
  if(chief){
   poly([0,9,8,8,15,13,7,15,0,13,-7,15,-15,13,-8,8],'#322738',1);
   if(director){box(-13,-30,26,14,3,brass,2);letters('董',0,-23,12,13,ink)}
  }else line([-6,13,1,14,8,10],ink,2.6);
  if(pm){
   rotate(24,12,.22,()=>{box(-10,-12,21,26,2,gold,2.4);line([-5,-6,6,-6],ink,2);letters('+',0,4,16,13,ink)});
   box(-14,-31,28,13,3,mint,2);letters('PM',0,-24,11,22,ink)
  }else if(k==='主管'){
   box(-26,-7,8,15,3,steel,2);line([-22,5,-16,12,-9,12],ink,3);orb(-9,12,3,coral,1.5)
  }
 }
 function spectre(){
  armour(violet,true);
  poly([-25,-6,-16,-23,0,-34,16,-23,25,-6,22,13,12,22,0,16,-12,22,-22,13],violet,3.7);
  poly([-20,-3,0,-16,20,-3,14,13,0,18,-14,13],ink,2);
  lens(0,1,14,mint);star(0,-21,7,cream);pair(()=>bolt(17,12))
 }
 function clerk(){
  boots();box(-24,-22,48,44,8,ivory,3.5);
  box(-12,-28,24,10,4,steel,2.5);box(-5,-25,10,4,1,ink,0);
  box(-24,-13,48,13,3,ink,0);pair(()=>line([4,-6,15,-8],gold,3));
  line([-8,8,6,7],ink,3);lapels();
  box(11,6,16,17,3,ruby,2);letters(a,19,15,12,13,snow)
 }
 switch(k){
  case '韭':sprout();break;
  case '卷':scroll();break;
  case '钟':clock();break;
  case '催':horn();break;
  case '班':overtime();break;
  case '饼':pie();break;
  case '甲':case '甲方':client();break;
  case 'KPI':graph();break;
  case '监工':inspector();break;
  case 'HR':hr();break;
  case '主管':case '领导':case 'PM':case 'v45_director':manager();break;
  case 'v45_dungeonElite':spectre();break;
  case 'v45_file':file();break;
  case 'v45_beachA':case 'v45_beachB':beach(k==='v45_beachA');break;
  case 'v45_glitch':case 'v45_cyberAdd':glitch();break;
  default:clerk();break;
 }
 if(e.elite){star(-29,7,4.7,snow);star(27,-8,3.5,gold)}
 c.restore()
}
