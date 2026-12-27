// One sector is 704 world units. Origins are sector centres, even at negative coordinates.
// Each edited footprint has at least 41 px of margin at an outer seam. The four internal
// broad-phase buckets include a neighbour's edges; a large enemy can straddle them.
const span28=704,half28=352;
const blueprints28={
 office:{
  sizes:[[156,76],[78,152],[100,84]],
  spots:[[122,156,0],[577,170,1],[184,526,1],[498,538,0],[342,166,2]],
  alternate:[[192,172,0],[554,176,2],[125,526,1],[372,514,0],[602,540,1]],
  title:'工位迷阵',tip:'沿横廊提速，穿过错位隔间',tag:'折角抄近路'
 },
 hell:{
  sizes:[[164,66],[82,104],[108,94]],
  spots:[[159,152,0],[405,212,1],[608,126,2],[258,526,0],[522,546,0]],
  alternate:[[154,184,0],[522,171,0],[97,564,1],[332,488,2],[558,566,0]],
  title:'熔炉车间',tip:'沿传送带冲刺，炉间变道',tag:'双带穿梭'
 },
 beach:{
  sizes:[[94,84],[142,66],[78,118]],
  spots:[[170,154,0],[552,535,1],[563,310,2]],
  alternate:[[124,309,2],[566,185,1],[448,563,0]],
  title:'潮汐栈桥',tip:'沿潮流绕过礁岛，浅水可走',tag:'顺流绕岛'
 },
 cyber:{
  sizes:[[72,188],[74,110],[120,74]],
  spots:[[188,175,0],[512,140,1],[132,552,1],[588,530,0],[352,492,2]],
  alternate:[[124,177,1],[350,191,2],[571,168,0],[184,540,0],[528,523,1]],
  title:'云端机房',tip:'纵向快线换轨，绕开机柜',tag:'纵轨换线'
 },
 board:{
  sizes:[[184,80],[76,78],[76,138]],
  spots:[[178,120,0],[525,120,0],[116,354,1],[590,354,1],[164,548,2],[540,548,2]],
  alternate:[[134,167,2],[570,167,2],[126,366,1],[578,366,1],[169,561,0],[535,561,0]],
  title:'董事会廊厅',tip:'利用对称侧廊从两翼回切',tag:'双翼回廊'
 },
 vault:{
  sizes:[[94,94],[140,72],[76,126]],
  spots:[[111,108,0],[568,112,1],[607,561,2],[149,588,1]],
  alternate:[[142,118,1],[596,143,2],[561,578,1],[106,582,0]],
  title:'年终金库',tip:'沿锁盘绕圈，横穿中心脱围',tag:'环形突围'
 }
};
const noBlock28={solid:false,x:0,y:0,w:0,h:0};
function sector28(m,i,j){
 const id=gridKey20(i,j);
 let sector=m.cells.get(id);
 if(sector)return sector;
 if(m.cells.size>=128)m.cells.clear();
 const X=i*span28-half28,Y=j*span28-half28;
 const plan=blueprints28[m.key],a=m.v?.arena,v=m.v;
 const h=(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(m.seed,2654435761))>>>0;
 const layout=(h&1)?plan.alternate:plan.spots;
 const items=[],groups=[[],[],[],[]];
 if(!v?.elevator)for(let n=0;n<layout.length;n++){
  const [cx,cy,variant]=layout[n],[w,height]=plan.sizes[variant];
  const x=X+cx,y=Y+cy,rx=w*.5,ry=height*.5;
  if(a&&(x-rx<a.x+62||x+rx>a.x+a.w-62||y-ry<a.y+62||y+ry>a.y+a.h-62))continue;
  if(v?.escort&&Math.abs(x)<rx+112)continue;
  if(m.avoid.some(q=>Math.abs(x-q.x)<rx+q.r+30&&Math.abs(y-q.y)<ry+q.r+30))continue;
  const o={x,y,w,h:height,solid:true,variant};
  items.push(o);
  for(let b=0;b<4;b++){
   if((b&1?cx+rx+41>=half28:cx-rx-41<=half28)&&(b&2?cy+ry+41>=half28:cy-ry-41<=half28))
    groups[b].push(o);
  }
 }
 sector={items,groups,X,Y};m.cells.set(id,sector);return sector;
}
function cell21(m,i,j,x,y,r=0){
 const zone=sector28(m,Math.floor((i+1)*.5),Math.floor((j+1)*.5));
 const list=zone.groups[((i+1)&1)+(((j+1)&1)<<1)];
 if(x===undefined)return list[0]||noBlock28;
 for(let n=0;n<list.length;n++){
  const b=list[n];
  if(Math.abs(x-b.x)<b.w*.5+r&&Math.abs(y-b.y)<b.h*.5+r)return b;
 }
 return noBlock28;
}

// The painted ribbons and the boost test use the same centre lines, in local world space.
const trails28={};
function routes28(k){
 if(trails28[k])return trails28[k];
 const trails=[];
 function add(width,points){
  const segments=[];let len=0;
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y,d=Math.hypot(dx,dy);
   segments.push({x,y,dx,dy,d,start:len,angle:Math.atan2(dy,dx)});
   len+=d;
  }
  trails.push({width,points,segments,len});
 }
 if(k==='office'){
  add(20,[[64,352],[239,352],[288,303],[402,303],[451,352],[640,352]]);
  add(19,[[329,625],[329,704]]);add(19,[[329,0],[329,59]]);
 }else if(k==='hell'){
  add(24,[[20,352],[684,352]]);
  add(21,[[484,48],[209,48]]);
 }else if(k==='beach'){
  const p=[];for(let i=0;i<=32;i++){const y=i*22,a=i*Math.PI/16;p.push([332+73*Math.sin(a-.4)+37*Math.sin(2*a+.8),y])}
  add(23,p);
 }else if(k==='cyber'){
  add(18,[[269,680],[269,24]]);add(18,[[435,24],[435,680]]);
 }else if(k==='board'){
  add(17,[[270,222],[216,276],[216,430],[270,484]]);
  add(17,[[434,484],[488,430],[488,276],[434,222]]);
 }else{
  const p=[];for(let i=0;i<=56;i++){const a=i*Math.PI/28;p.push([352+182*Math.cos(a),352+182*Math.sin(a)])}
  add(21,p);
 }
 return trails28[k]=trails;
}
function lane21(p){
 const m=world21();
 if(m.v?.elevator)return false;
 const x=p.x+352-704*Math.floor((p.x+352)/704),y=p.y+352-704*Math.floor((p.y+352)/704);
 for(const t of routes28(m.key)){
  for(const s of t.segments){
   const X=x-s.x,Y=y-s.y,k=clamp((X*s.dx+Y*s.dy)/(s.d*s.d),0,1);
   if((X-s.dx*k)**2+(Y-s.dy*k)**2<t.width*t.width)return true;
  }
 }
 return false;
}
