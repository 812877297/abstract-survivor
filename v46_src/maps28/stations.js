// Station types, rewards, use radii and cooldowns stay in stations2. These are local
// placement, art and flavour only. Coloured dotted rings mark pass-through stations.
const stationPlan28={
 office:[[204,130],[-45,237],[-241,15],[-89,-225],[165,-176]],
 hell:[[236,-32],[-214,0],[0,229],[-120,-195],[105,-206]],
 beach:[[234,46],[-103,219],[-245,-5],[25,-221],[121,169]],
 cyber:[[20,251],[-81,190],[-231,0],[82,-213],[242,14]],
 board:[[211,98],[0,245],[-219,94],[0,-240],[223,-80]],
 vault:[[241,0],[0,244],[-241,0],[-111,-216],[111,-216]]
};
const stationLabels28={
 hell:['调度台','冷却液','冲压机','浓缩咖啡','补给柜'],
 beach:['电台','鲜椰汁','冲浪炮','冰咖啡','冰饮摊'],
 cyber:['控制台','修复舱','脉冲器','提神罐','补给舱'],
 board:['签批台','矿泉水','碎纸机','手冲咖啡','茶点柜'],
 vault:['点钞台','补给水','保险闸','金杯咖啡','储物柜']
};
function station28(game,i,d){
 if(game.terrain28==="office"){const a=(i+.45)*Math.PI*.4;return {x:game.player.x+Math.cos(a)*242,y:game.player.y+Math.sin(a)*242,name:d.name}}
 const k=game.terrain28||'office',spots=stationPlan28[k]||stationPlan28.office,[x,y]=spots[i];
 return {x:game.player.x+x,y:game.player.y+y,name:stationLabels28[k]?.[i]||d.name};
}
const stationCache28={};
function stationArt28(f,ready){
 const k=world21().key,id=f.id,cache=k+'-'+id;
 let img=stationCache28[cache];
 if(!img){
  img=surface28(72,72);
  const c=img.getContext('2d');c.translate(36,37);
  const ink='#122037',paper='#FFFAE9',sun='#FFCD62',accent=f.color,blue='#9DE6FC';
  const edge=k==='vault'||k==='board'?'#EFB760':k==='beach'?'#FFF0C9':k==='hell'?'#EE803B':'#72DCCE';
  function b(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function disc(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,6.29);c.fill()}
  function wire(pts,color,w){stroke28(c,pts,color,w)}
  c.lineJoin='round';c.lineCap='round';
  disc(0,3,26,'#16213B');disc(0,0,26,edge);disc(0,0,24,ink);
  disc(0,0,21,accent);disc(0,-1,20,'#112339B5');
  if(id==='desk'||id==='server'){
   b(-4,7,8,6,paper);b(-11,12,22,3,blue);
   b(-16,-13,32,22,paper);b(-14,-11,28,17,ink);b(-12,-9,24,13,'#25607C');
   wire([[-9,0],[-4,-4],[0,-1],[7,-7]],'#75F0C8',2.5);disc(7,-7,2,sun);
  }else if(id==='printer'||id==='hprinter'){
   b(-10,-16,20,29,paper);b(-16,-9,32,18,blue);b(-14,-5,28,13,'#658CB9');
   disc(10,-2,1.7,'#93FF76');b(-12,2,24,5,ink);b(-9,4,18,11,paper);
   for(let n=0;n<2;n++)b(-6,6+4*n,11,2,'#7795AF');
  }else if(id==='water'&&k!=='beach'){
   disc(0,3,12,blue);disc(0,3,10,'#4EBDE2');
   c.beginPath();c.moveTo(-11,-2);c.lineTo(0,-17);c.lineTo(11,-2);c.fill();
   wire([[-5,0],[-5,6],[-2,8]],paper,2);b(1,3,12,4,paper);b(5,-1,4,12,paper);
  }else if(id==='coffee'||id==='drink'||id==='water'){
   if(k==='beach'||id==='drink'){
    wire([[2,-2],[6,-15],[11,-15]],'#FF9181',3);
    disc(-7,-6,7,sun);disc(-7,-6,5,'#F98643');b(-11,-3,22,6,paper);
    b(-9,2,18,12,k==='beach'&&id==='water'?'#53D78B':'#DFA884');b(-4,3,2,8,paper)
   }else{
    disc(10,1,7,paper);disc(10,1,4,ink);
    b(-13,-5,23,11,k==='vault'?sun:paper);b(-10,6,17,4,paper);b(-11,-4,19,4,'#8F472F');
    wire([[-13,13],[11,13]],sun,2);
    for(const i of [-7,2])wire([[i,-9],[i-2,-12],[i,-15]],paper,2);
   }
  }else if(id==='vending'||id==='chest'){
   b(-13,-15,26,31,paper);b(-11,-13,22,17,ink);
   for(let j=0;j<2;j++)for(let i=0;i<3;i++)b(-9+i*7,-11+j*7,4,5,[sun,blue,'#FF7458'][(i+j)%3]);
   b(-8,8,15,4,ink);b(8,6,3,3,accent);
  }else if(id==='umbrella'){
   wire([[0,-8],[0,14]],paper,3);c.beginPath();c.arc(0,1,15,Math.PI,Math.PI*2);c.fillStyle='#FE7F78';c.fill();
   wire([[0,-12],[-3,0],[3,0],[0,-12]],paper,2);
  }else if(id==='turret'){
   b(-12,8,24,6,paper);disc(-3,1,10,sun);wire([[-3,1],[11,-12]],blue,7);disc(11,-12,4,ink);
  }else if(id==='portal'){
   for(let j=0;j<3;j++){c.beginPath();c.ellipse(0,0,7+j*3,11+j*3,.45,0,5.6);c.strokeStyle=[paper,blue,accent][j];c.lineWidth=2;c.stroke()}
  }else{
   wire([[4,-14],[-7,2],[6,-2],[-3,14]],sun,5);
  }
  stationCache28[cache]=img;
 }
 ctx.save();ctx.globalAlpha=ready?1:.54;ctx.drawImage(img,-36,-36);ctx.restore();
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
}
