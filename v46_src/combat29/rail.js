// Fourth volley discharges the capacitor. Bolts remain piercing projectiles,
// including their original split, bond and signature skill hooks.
function railSalvo29(w,p,s,rage){
 const near=nearestEnemy(p.x,p.y,1300);
 const theta=near?Math.atan2(near.y-p.y,near.x-p.x):Math.atan2(p.diry||0,p.dirx||1);
 const n=s.count+(rage?2:0),charge=p.railBeat29=((p.railBeat29||0)+1)%4;
 const boost=charge===0;
 for(let i=0;i<n;i++){
  const offset=i?Math.ceil(i*.5)*(i%2?1:-1):0;
  const angle=theta+offset*(charge%2?-1:1)*(boost?.094:.134);
  const dx=Math.cos(angle),dy=Math.sin(angle),main=boost&&!i;
  const speed=main?835:690;
  spawnProj({type:'key',x:p.x+dx*13,y:p.y+dy*13,vx:dx*speed,vy:dy*speed,
   r:(main?14:10)*(p.charKB?1.3:1),rot:angle,dmg:s.dmg*(p.charKB?1.15:1),
   pierce:s.pierce+(rage?2:0)+(main?2:0),charge29:main,life:1.3,
   letter:main?'↵':'ASDFJKLQWERTY'[(charge*3+i)%13]});
 }
 p.gun29={angle:theta,time:G.clock,charged:boost};
 sound29(boost?'rail':'type',charge);
}
function traceBolt29(pr){
 const a=Math.atan2(pr.vy,pr.vx),power=pr.charge29;
 const len=power?95:46;
 ctx.save();ctx.translate(pr.x,pr.y);ctx.rotate(a);
 ctx.scale(Math.min(1.65,pr.r/10),Math.min(1.65,pr.r/10));
 ctx.fillStyle=power?'rgba(107,61,243,.76)':'rgba(31,106,225,.7)';
 ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-6,-8);ctx.lineTo(-len,0);ctx.lineTo(-6,8);ctx.closePath();ctx.fill();
 ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=power?'#DCBCFF':'#7BF7FF';ctx.lineWidth=power?3:2;
 ctx.beginPath();ctx.moveTo(14,-1);ctx.lineTo(-7,2);ctx.lineTo(-len*.45,-3);ctx.lineTo(-len*.65,2);ctx.lineTo(-len,0);ctx.stroke();
 if(!compact20){
  ctx.strokeStyle='#E4FFFE';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(-12,-5);ctx.lineTo(-len*.72,-5);ctx.moveTo(-22,5);ctx.lineTo(-len*.84,5);ctx.stroke();
 }
 ctx.rotate(-a);
 const cap=keySprite(pr.letter||'A');ctx.drawImage(cap.cv,-12,-12,24,24);ctx.restore();
}
function muzzle29(p){
 const b=p.gun29;if(!b)return;
 const t=(G.clock-b.time)/.13;if(t<0||t>=1)return;
 ctx.save();ctx.translate(p.x+(renderPose1.dx||0),p.y+(renderPose1.dy||0)-12);ctx.rotate(b.angle);
 ctx.translate(19-7*Math.sin(Math.PI*t),0);
 const hot=b.charged;
 ctx.globalAlpha=1-t*t;
 box21(-4,-6,30,14,3,'#373755','#17182C',2);
 box21(2,-5,19,6,2,hot?'#C6A4FF':'#83D5FB');
 box21(-4,-4,9,9,2,'#FFFFD4','#17182C',1.5);
 ctx.translate(24,0);ctx.scale(1-t,1-t);
 shape21([0,-4,10,-14,9,-5,hot?48:30,0,14,5,12,13,6,6,0,4],hot?'#DA81FF':'#52D7FF');
 shape21([0,-3,21,0,0,4],'#FFFFFF');ctx.restore();
}
function fallingKey29(k){
 const t=clamp(k.t/k.dur,0,1),r=k.radius;
 ctx.save();ctx.translate(k.x,k.y);
 ctx.lineWidth=2.5;ctx.strokeStyle='#76F8FF';ctx.fillStyle='rgba(68,123,235,.14)';
 ctx.beginPath();ctx.arc(0,0,r,0,6.29);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,r*(1-t),0,6.29);ctx.strokeStyle='#4C83FF';ctx.stroke();
 ctx.fillStyle='rgba(17,33,81,.34)';ctx.beginPath();ctx.ellipse(0,2,15+t*24,7+t*7,0,0,6.29);ctx.fill();
 const h=164*(1-t*t*t);
 ctx.translate(0,-h);ctx.rotate(.23*(1-t));ctx.scale(.7+t*.38,.7+t*.38);
 if(!compact20&&!lowFx()){
  ctx.fillStyle='rgba(44,184,255,.56)';for(let i=0;i<5;i++)ctx.fillRect(i*14-29,-14-t*(35+(i%3)*15),3,35+t*29);
 }
 box21(-39,-20,78,43,8,'#223358','#142039',3);
 box21(-39,-24,78,40,7,'#4C8DE4','#D4F9FF',2);
 for(let j=0;j<3;j++)for(let i=0;i<7;i++)box21(-34+10*i,-19+9*j,8,7,1.5,(i+j)%3?'#162D55':'#A3FFFF');
 box21(-21,8,42,5,1,'#FFFFFF');ctx.restore();
}
