// Office and sky server district. A tile covers two by two 352-unit blocks.
function studioBrush28(c){
 const r=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
 const b=(x,y,w,h,f,d=3,e='',sw=1.5)=>{
  d=Math.min(d,w*.5,h*.5);
  c.beginPath();c.moveTo(x+d,y);c.lineTo(x+w-d,y);c.quadraticCurveTo(x+w,y,x+w,y+d);
  c.lineTo(x+w,y+h-d);c.quadraticCurveTo(x+w,y+h,x+w-d,y+h);c.lineTo(x+d,y+h);
  c.quadraticCurveTo(x,y+h,x,y+h-d);c.lineTo(x,y+d);c.quadraticCurveTo(x,y,x+d,y);
  c.fillStyle=f;c.fill();if(e){c.lineWidth=sw;c.strokeStyle=e;c.stroke()}
 };
 const d=(x,y,a,f,h=a,e='',sw=1.5)=>{
  c.beginPath();c.ellipse(x,y,a,h,0,0,Math.PI*2);c.fillStyle=f;c.fill();
  if(e){c.strokeStyle=e;c.lineWidth=sw;c.stroke()}
 };
 const path=(points,f,w=0)=>{
  c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(w){c.lineWidth=w;c.strokeStyle=f;c.stroke()}else{c.closePath();c.fillStyle=f;c.fill()}
 };
 const g=(y,h,...cols)=>{const a=c.createLinearGradient(0,y,0,y+h);cols.forEach((color,i)=>a.addColorStop(i/(cols.length-1),color));return a};
 return {r,b,d,path,g};
}

function workplaceFloor28(c,k,s){
 c.save();c.scale(s/704,s/704);
 const {r,b,d,path,g}=studioBrush28(c);
 let seed=831;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 if(k==='office'){
  // Quiet carpet alternating with strips of ash flooring along the main walkways.
  r(0,0,704,704,'#9DB6BA');
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const x=i*88,y=j*88;
   r(x,y,87,87,['#ABC2C5','#ABC0C4','#AEC6C8','#B2C9C9'][Math.floor(rand()*4)]);
   for(let n=1;n<88;n+=3){
    if((i+j)%2)r(x+n,y,1,87,'rgba(242,248,245,.13)');
    else r(x,y+n,87,1,'rgba(242,248,245,.13)');
   }
  }
  for(let n=0;n<1680;n++)r(Math.floor(rand()*704),Math.floor(rand()*704),rand()*3,1,'rgba(63,93,108,.11)');
  for(const y of [0,352,704]){
   r(0,y-58,704,116,'#809DA4');r(0,y-56,704,112,'#D1D5BC');
   r(0,y-52,704,104,'#B99578');
   for(let j=-3;j<3;j++)for(let i=-1;i<4;i++){
    const x=176*i+(j%2?0:88),Y=y+j*17;
    r(x,Y,175,16,['#DEC3A2','#DEC6AA','#DAC2A1','#E2CDB2'][Math.floor(rand()*4)]);
    r(x+1,Y,174,1,'#F4D8B6');
    for(let n=0;n<5;n++)r(x+rand()*95,Y+1+rand()*14,rand()*72,1,'rgba(161,111,72,.12)');
   }
   for(const p of [-1,1]){
    const Y=y+66*p;
    for(let j=0;j<8;j++){
     r(j*88+8,Y-1,72,2,'#8DA9AD');
     r(j*88+9,Y+1,71,1,'#D5DFCE');
     d(j*88,Y,2,'#698F98');
    }
   }
  }
  // Surface wiring hatches separated from interactable objects by their flush finish.
  for(const [x,y] of [[265,88],[529,264],[88,528],[440,615]]){
   b(x-21,y-12,42,24,'#849EA3',3);b(x-20,y-11,40,22,'#CAD6D1',3);
   b(x-19,y-10,38,19,'#A4BBBE',2);for(let n=-3;n<=3;n++)r(x+n*4-1,y-6,2,11,'#758F96');
   for(const a of [-16,15])d(x+a,y,1,'#617F8C');
  }
  // Big slanting windows, the mullions are gaps in the projected light.
  for(const [sx,sy] of [[-160,62],[270,60],[30,412],[470,413]]){
   for(const off of [-704,0,704]){
    const x=sx+off;if(x>704||x+441<0)continue;
    const glow=g(sy,241,'rgba(255,243,184,.37)','rgba(255,247,196,.25)','rgba(255,252,207,.04)');
    for(let j=0;j<3;j++)for(const [start,end] of [[0,72],[79,231]]){
     const a=x+98*j;
     path([a+start*.6,sy+start,a+90+start*.6,sy+start,a+90+end*.6,sy+end,a+end*.6,sy+end],glow);
    }
   }
  }
  // Small scattered memos and footprints on the carpet.
  for(const [x,y] of [[72,247],[457,115],[389,487],[612,583]]){
   c.save();c.translate(x,y);c.rotate(rand()-.5);c.globalAlpha=.63;
   r(-7,-9,17,21,'#93A5A2');r(-8,-10,17,21,'#F9F7DE');
   r(-6,-7,8,2,'#C98666');for(let j=0;j<3;j++)r(-6,-3+4*j,11-j,1,'#91AFB1');
   c.rotate(.5);r(1,-15,8,9,'#FFC968');r(1,-15,8,2,'#E4B556');c.restore();
  }
 }else{
  // Bright city lights far below the transparent deck. Periodic skyline geometry.
  r(0,0,704,704,g(0,704,'#25265D','#152D57','#393668','#183153','#25265D'));
  for(let n=0;n<300;n++)d(rand()*704,rand()*704,rand()*1.7,'rgba(136,171,247,.26)');
  for(let layer=0;layer<3;layer++)for(let n=0;n<18-layer*4;n++){
   const x=rand()*704,y=rand()*704,w=27+13*layer+rand()*27,h=55+rand()*102;
   const shade=['#474775','#232C54','#121E40'][layer],lit=['#4277A1','#985CA1','#4066B6'][Math.floor(rand()*3)];
   for(const ax of [x,x-704])for(const ay of [y,y-704,y+704]){
    if(ax+w<0||ay+h<0||ay>735)continue;
    c.save();c.translate(ax,ay);
    r(0,0,w,h,g(0,h,shade,'rgba(15,26,62,.05)'));
    path([0,0,w*.74,0,w,-12,w*.26,-12],lit);
    path([w*.74,0,w,-12,w,h-12,w*.74,h],'rgba(13,19,51,.37)');
    path([0,0,w*.74,0,w,-12],lit,2);
    r(w*.25,-27,1,20,shade);d(w*.25,-27,1.6,'#DE789E');
    for(let j=6;j<h-7;j+=8)for(let i=4;i<w*.7-2;i+=7){
     if(((n+17*i+j*7)%19)<9)r(i,j,4,2,j%3?lit:'#4284AD');
    }
    c.restore();
   }
  }
  r(0,0,704,704,'rgba(3,15,45,.43)');
  // Cross-braces, inset glass and light-threaded rails.
  const bridge=(x,half,isCross)=>{
   const a=x-half,u=half*2;
   r(a-7,0,u+14,704,'rgba(5,13,35,.44)');
   r(a,0,u,704,'rgba(37,68,103,.68)');
   for(let n=0;n<704;n+=88){
    path([a+6,n,x+half-6,n+88],isCross?'#29466C':'#264362',5);
    r(a,n,u,4,'#132B4C');r(a,n+4,u,1,'#446A87');
    path([a+10,n+8,a+31,n+8,a+10,n+47],'rgba(111,223,253,.09)');
   }
   for(const f of [-1,1]){
    const X=x+f*half;
    r(X-7,0,14,704,'#0A1934');r(X-5,0,10,704,'#334D78');r(X-3,0,6,704,'#162C50');
    for(let t=0;t<704;t+=88){
     r(X-1,t+7,2,69,isCross?'#6B67BA':'#4195B4');r(X-6,t,12,5,'#536E8C');
     r(X-3,t+16,6,9,isCross?'#847BCA':'#5DAABB');
    }
   }
  };
  c.save();c.transform(0,1,1,0,0,0);for(const x of [0,352,704])bridge(x,41,true);c.restore();
  for(const x of [0,352,704])bridge(x,x===352?87:42,false);
  for(const x of [0,352,704])for(const y of [0,352,704]){
   const a=x===352?87:42;
   for(const side of [-1,1]){
    r(x+side*a-8,y-33,16,66,'#2D476C');
    for(const t of [-1,1]){
     const X=x+side*a,Y=y+t*41;
     path([X,Y-t*10,X,Y,X+side*10,Y],'#152544',9);
     path([X,Y-t*10,X,Y,X+side*10,Y],'#6087BF',3);
    }
   }
  }
  for(const x of [0,352])for(const y of [0,352])for(const t of [-1,1]){
   const X=x+176;
   for(let n=0;n<3;n++){
    const Y=y+176+t*(26+n*7);
    path([X-66,Y,X-36,Y,X-14,Y+t*22,X+29,Y+t*22,X+39,Y+t*12,X+59,Y+t*12],'#3C577F',1.5);
    d(X+59,Y+t*12,2.3,'#557FA1');
   }
  }
 }
 c.restore();
}


// Props are drawn in local hitbox coordinates and may be reused for menu thumbnails.
function workplaceProp28(c,k,w,h,v){
 const {r,b,d,path,g}=studioBrush28(c);
 const office=k==='office',sz=(office?[[156,76],[78,152],[100,84]]:[[72,188],[74,110],[120,74]])[v];
 const W=sz[0],H=sz[1],edge=office?'#293B49':'#08132A',paper='#FFFFE5';
 c.save();c.scale(w/W,h/H);c.translate(-W*.5,-H*.5);c.lineJoin='round';c.lineCap='round';
 b(2,4,W+5,H+5,'rgba(0,12,31,.22)',10);b(1,4,W+1,H,'rgba(0,12,31,.32)',8);
 const plant=(x,y)=>{
  d(x+2,y+2,13,'rgba(52,40,29,.23)',9);
  d(x,y,11,'#C56442',9,edge);d(x,y-4,12,'#F2AB72',9,edge);d(x,y-5,9,'#704535',7);
  c.save();c.translate(x,y-9);
  for(let j=0;j<8;j++){
   c.rotate(Math.PI/4);let len=j%3===0?14:18;
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(3,-10,len,-2);c.quadraticCurveTo(10,7,0,0);
   c.fillStyle=['#277964','#83BA53','#44A86D'][j%3];c.fill();c.strokeStyle='#355D44';c.lineWidth=1.4;c.stroke();
   path([1,0,len-4,-2],'#BDD578',1);
  }d(0,0,4,'#8CCC5C');c.restore();
 };
 const mug=(x,y)=>{
  d(x+2,y+3,9,'#825D45',6);d(x+7,y,3,paper,3,edge);
  d(x,y+1,7,'#F9B956',7,edge);d(x,y-2,7,paper,6,edge);d(x,y-2,5,'#65392E',4);d(x-2,y-3,1,'#EDCA8B');
 };
 const screen=(x,y,col)=>{
  b(x+10,y+24,24,6,'#536979',2,edge);r(x+18,y+18,8,10,'#394658');
  b(x,y,44,25,edge,3,edge);b(x+3,y+2,38,19,g(y,24,'#205582','#3A96AD'),1);
  r(x+4,y+3,36,3,'#163253');r(x+6,y+4,2,1,col);r(x+10,y+4,2,1,'#F4DD65');
  for(let j=0;j<3;j++)r(x+6+j*2,y+8+j*4,13-j*3,2,['#EBB75C',paper,'#A8F7D4'][j]);
  for(let j=0;j<4;j++)r(x+23+j*4,y+15-j*2,3,4+j*2,col);
  path([x+4,y+7,x+17,y+7,x+10,y+20,x+4,y+20],'rgba(227,255,255,.17)');
 };
 if(office){
  b(0,-3,W,H+3,'#815746',6,edge,3);
  b(1,-8,W-2,H,g(-8,H,'#FFD99F','#E4A565'),6,edge,2);
  b(4,-6,W-8,H-8,'#F3C689',4);r(6,-6,W-12,3,'#FFF0B6');
  for(let j=0;j<3;j++)r(4,H-7+j*2,W-8,1,'#B68052');
  if(v===0){
   b(0,-10,156,12,'#2D6666',4,edge,2);r(4,-8,148,4,'#70B8A9');
   b(0,-4,7,57,'#4C9188',3,edge);r(2,0,2,46,'#8CCBB7');
   b(43,27,77,32,'#AE7650',5);b(41,25,77,32,'#315467',4,edge);
   screen(34,-2,'#6CF1CA');screen(80,-2,'#F57D67');
   b(48,35,47,16,'#B8CACE',3,edge);b(48,34,47,14,paper,2,edge);
   for(let y=0;y<3;y++)for(let x=0;x<10;x++)r(51+x*4,y*3+36,3,2,x===9?'#ED905F':'#95ABAD');
   b(103,34,8,13,'#E6E9D7',4,edge);r(106,35,2,5,'#768E8D');
   plant(138,20);mug(27,42);
   c.save();c.translate(132,41);c.rotate(.17);
   b(-9,-10,21,25,'#CB6342',2,edge);b(-7,-10,19,22,paper,2);
   r(-4,-6,12,2,'#5484A2');for(let j=0;j<3;j++)r(-4,-1+j*4,11-j,1,'#93AFAB');c.restore();
   for(let j=0;j<4;j++)b(12+j*5,1,5,21,['#327D82','#D26144','#ED9D3B','#79A68F'][j],1,edge,1);
  }else if(v===1){
   // Multifunction printer, paper feeder and archive binders.
   b(6,0,66,81,'#586E78',5,edge,2);b(6,-8,66,75,'#DDE3DC',5,edge,2);
   b(12,-4,54,38,'#647D90',3,edge);
   b(17,-10,44,33,paper,2,edge);r(20,-6,38,3,'#67869A');for(let j=0;j<4;j++)r(20,j*5,26+j,2,'#8FABAF');
   b(10,22,58,23,'#B3C7CA',4,edge);r(14,26,29,13,'#345462');r(16,28,25,9,'#62DEC7');
   d(61,32,5,'#F67753',5,edge);d(50,32,3,'#F5E168',3,edge);
   b(11,49,56,14,'#364553',3,edge);b(17,53,44,23,'#ABBEC5',2,edge);b(17,53,44,19,paper,2);
   r(21,55,19,14,'#57B8C3');d(34,60,3,'#FFD36B');for(let j=0;j<3;j++)r(43,57+j*4,12,2,'#92ADAB');
   plant(22,109);
   for(let j=0;j<6;j++){
    const Y=83+j*9;b(42,Y,30,9,['#399485','#F1BE4C','#DB7254'][j%3],2,edge);
    r(45,Y+2,12,4,paper);d(66,Y+4,2,edge);
   }
   b(8,119,30,15,'#A67857',2,edge);b(8,116,30,14,paper,2,edge);r(11,119,23,2,'#CB7163');
  }else{
   // Coffee bar with dual boilers and a snack tray.
   b(3,-5,59,59,'#7E4736',5,edge,2);b(3,-10,59,43,'#D76543',5,edge,2);
   b(9,-6,47,15,'#F8C077',4,edge);d(21,1,6,paper,6,edge);path([20,2,24,-2],edge,2);
   for(let j=0;j<3;j++)d(34+7*j,1,2,j===0?'#48E8A8':'#AC5433');
   b(10,14,45,32,'#422F33',3,edge);b(10,37,45,11,'#92A1A2',2,edge);
   for(let x=15;x<55;x+=6)r(x,40,2,6,'#566675');
   for(let x of [22,43]){b(x-6,15,12,9,'#B0C5BC',2,edge);mug(x,36)}
   plant(80,12);
   b(66,28,29,38,'#B06F46',4,edge);
   for(let j=0;j<5;j++){
    const x=74+j%2*12,y=35+j*6;d(x,y,6,'#FFB54E',5,'#70401F');d(x-2,y,1,edge);d(x+2,y+1,1,edge)
   }
   b(10,58,45,9,paper,2,edge);r(13,60,35,2,'#81BD87');
  }
 }else{
  const cyan='#66E8F6',violet='#BA8DFF',blue='#4D68A6';
  b(0,-2,W,H+2,'#162544',7,edge,3);
  b(0,-8,W,H-2,g(-8,H,'#6393BD','#3B5181','#33476C'),6,edge,2);
  b(4,-5,W-8,H-10,'#152746',4,'#839FC6',1);
  for(const x of [3,W-7])for(const y of [4,H-32]){
   b(x,y,4,19,cyan,2,edge,1);r(x+1,y+3,2,10,'#DCFFFF');
  }
  const fan=(x,y,R)=>{
   d(x,y,R,blue,R,edge,2);d(x,y,R-3,edge);d(x,y,R-5,'#233B67');
   c.save();c.translate(x,y);
   for(let j=0;j<8;j++){
    c.rotate(Math.PI/4);path([2,-2,R-8,-6,R-6,2,9,4],'#4A7C98');path([R-8,-6,R-6,2],cyan,2);
   }d(0,0,6,cyan,6,edge,2);d(0,0,3,paper);c.restore();
  };
  if(v===0){
   for(let j=0;j<8;j++){
    const y=4+14*j;b(9,y,54,13,'#304C78',2,edge);
    b(12,y+3,24,7,edge,1);r(14,y+5,15+Math.sin(j)*4,3,j%3?cyan:violet);
    for(let t=0;t<3;t++)d(44+t*6,y+6,1.8,(t+j)%5?'#438696':'#FFB783');
   }
   fan(36,146,26);
   for(const x of [5,65])r(x,35,2,100,'#538BB1');
  }else if(v===1){
   fan(37,18,22);
   b(13,44,48,42,edge,3,blue);
   for(let i=0;i<4;i++){
    b(17+i*11,47,7,36,g(47,36,'#415AAF','#C7E1FF','#9864DD'),3);
    r(19+i*11,53,3,20,'#DCE9FF')
   }
   r(19,90,35,3,violet);
  }else{
   // Projected crystal in a segmented induction ring.
   for(let i=0;i<5;i++)for(const x of [13,93])b(x,8+i*10,14,5,i%2?blue:cyan,2);
   d(60,31,34,edge,27);d(60,31,30,'#1B3A60',23,blue,2);
   d(60,31,23,'#32599B',15,cyan,2);d(60,31,14,'#7059CB',9);
   path([60,37,38,12,60,-11,82,12],'#AEBAFF');path([60,-11,38,12,60,17],cyan);
   path([60,37,38,12,60,17],'#427ABF');path([60,37,82,12,60,17],violet);
   path([60,37,38,12,60,-11,82,12,60,37],'#D7FFFF',1.5);path([38,12,60,17,82,12],'#A2FCFF',2);
  }
 }
 c.restore();
}

