// The lagoon and the forge share the small paint kit, but not a grid.
// All texture variation is local and repeatable. Never advance the combat RNG.
function coastKit28(c){
  const tau=2*Math.PI;
  c.lineJoin='round'; c.lineCap='round';
  function fill(f,e,d){
    if(f){c.fillStyle=f;c.fill()}
    if(e){c.strokeStyle=e;c.lineWidth=d||1;c.stroke()}
  }
  function path(a,f,e,d){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(f)c.closePath();fill(f,e,d);
  }
  function line(a,e,d){path(a,null,e,d)}
  function oval(x,y,w,h,f,e,d){
    c.save();c.translate(x,y);c.scale(w,h);c.beginPath();c.arc(0,0,1,0,tau);c.restore();fill(f,e,d);
  }
  function box(x,y,w,h,f,r=0,e,d){
    if(!r){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
    c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();fill(f,e,d);
  }
  function gradient(y,h,...cols){
    const g=c.createLinearGradient(0,y,0,y+h);
    cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;
  }
  function at(x,y,a,fn){c.save();c.translate(x,y);c.rotate(a);fn();c.restore()}
  return {tau,fill,path,line,oval,box,gradient,at};
}

function coastFloor28(c,k,s){
  c.save();
  c.scale(s/704,s/704);
  c.beginPath();c.rect(0,0,704,704);c.clip();
  const {tau,fill,path,line,oval,box,gradient,at}=coastKit28(c);
  let seed=437;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const sin=Math.sin;
  if(k==='beach'){
    // Periodic S-shaped shoal, cut from the water in five depth bands.
    box(0,0,704,704,gradient(0,704,'#4DB6BF','#64CECC','#52BECB','#5DC7CB','#4DB6BF'));
    for(const [x,y,sz] of [[60,220,1],[624,562,.87],[106,583,.58],[594,73,.68]]){
      at(x,y,-.54,()=>{
        c.scale(sz,sz);
        for(let j=0;j<5;j++)at(0,0,j*1.18,()=>{
          path([0,0,-11,-13,-7,-23,0,-41,8,-24,5,-12],'#1D859B27');
          line([0,0,-1,-29],'#287F921F',2);
        });
        oval(-2,0,14,9,'#248D9533');
      });
    }
    for(let i=0;i<120;i++){
      const x=25+rand()*654,y=9+rand()*686;
      line([x-15,y+2,x-6,y-1,x+2,y+2,x+13,y-1],'rgba(224,255,242,.23)',1+rand()*2);
    }
    for(let i=0;i<9;i++){
      const x=(i<5?28:577)+rand()*83,y=36+rand()*620;
      at(x,y,(rand()-.5)*2,()=>{
        for(let a=0;a<3;a++){
          const u=a*10-11,r=sin(i+a)*11;
          oval(r,u,7,2.5,'#288B9B61');path([r-4,u,r-11,u-3,r-10,u+3],'#288B9B61');
        }
      });
    }
    const shore=(y,side,pad=0)=>{
      const t=y*tau/704;
      return 332+73*sin(t-.4)+37*sin(2*t+.8)+side*(133+19*sin(3*t)+8*sin(5*t)+pad)+4*sin(11*t+side)+1.6*sin(23*t);
    };
    for(const [pad,col] of [[63,'#68D2CB'],[36,'#85DFD4'],[14,'#A8E8D6'],[2,'#D0E8C8'],[-4,'#EABB83'],[-15,'#F8D49C'],[-31,'#F8DFAE']]){
      const p=[];for(const side of [1,-1])for(let i=0;i<=176;i++){
        const y=side>0?i*4:704-i*4;p.push(shore(y,side,pad),y);
      }
      path(p,col);
    }
    for(const side of [-1,1]){
      for(const p of [-3,10,40]){
        const a=[];
        for(let y=0;y<=704;y+=2)a.push(shore(y,side,p)+2*sin(y*tau/32+p),y);
        line(a,p<0?'#FFFCE3':p===10?'#E8FFF1B0':'#AEF5E387',p<0?4:2);
      }
      for(let i=0;i<90;i++){
        const y=6+rand()*692;
        oval(shore(y,side,rand()*26),y,1+rand()*2,1+rand()*2,'#EFFFF2B8');
      }
    }
    for(let i=0;i<270;i++){
      const y=4+rand()*695, x=shore(y,-1,-29)+rand()*(shore(y,1,-29)-shore(y,-1,-29));
      oval(x,y,1+rand()*2,.6+rand(),i%3?'#BF854A45':'#FFFADE');
    }
    for(let i=0;i<17;i++){
      const y=294+i*11;
      at(shore(y,-1,-61)+(i%2)*9,y,.32,()=>{
        oval(0,0,2.8,4,'#C18A553F');oval(0,-5,2,1,'#C18A553F');
      });
    }
    for(let i=0;i<12;i++){
      const y=39+54*i,x=shore(y,i%2?-1:1,-36);
      at(x,y,i*2.33,()=>{
        if(i%3===0){
          const a=[];for(let j=0;j<10;j++){const r=j%2?3:8;a.push(r*sin(j*tau/10),r*Math.cos(j*tau/10))}
          path(a,'#EC9668','#C47856',.9);oval(0,0,1.8,1.8,'#FFE5A7');
        }else{
          path([0,4,-6,-1,-4,-5,1,-6,5,-4,6,-1,3,4],'#FFF4D6','#DEA880',1);
          for(let j=-1;j<=1;j++)line([1,3,j*3,-4],'#E4B59A',.85);
        }
      });
    }
    // The low teak docks have two open ends. Bolt pairs follow each board.
    function dock(x,y,n){
      box(x-2,y+6,16*n+8,73,'#204F6575',6);
      box(x-2,y,16*n+4,73,'#865C44',4);
      for(let j=0;j<n;j++){
        const u=x+j*16;
        box(u,y,15,71,['#DA9B64','#EEB478','#DFAB77'][j%3],2);
        line([u+2,y+69,u+2,y+2,u+13,y+2],'#F8CA91',1.6);
        line([u+7,y+10,u+8,y+27,u+5,y+39,u+8,y+60],'#B7754F85',1.2);
        for(const b of [7,64])oval(u+8,y+b,1.5,1.5,'#865D47');
      }
      for(const a of [0,n-1])for(const b of [1,70]){
        const u=x+a*16+8,t=y+b;
        oval(u,t+4,9,8,'#76513E');oval(u,t,8,7,'#FFD694','#85563D',2);
        oval(u,t,4,3,'#D7935F');
      }
    }
    dock(427,126,13);dock(62,485,9);
  }else {
    // Iron cladding, embedded hydraulic lines and a large service hatch.
    box(0,0,704,704,'#241E2D');
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const x=i*176,y=j*88;
      box(x+1,y+1,174,86,'#534655',6);
      box(x+1,y+3,174,84,gradient(y,88,'#433948','#38303D'),6);
      for(const u of [x+9,x+167])for(const t of [y+9,y+79]){oval(u,t,2.7,2.7,'#292534');oval(u,t-1,1.8,1.8,'#635466')}
      for(let q=0;q<6;q++){
        const x0=x+22+rand()*123,y0=y+9+rand()*66;
        line([x0,y0,x0+6+rand()*14,y0-6],'#261D292E',rand()*2+1);
      }
    }
    for(const y of [0,351,704]){
      box(0,y-22,704,44,'#27232F');
      for(let t of [y-18,y+1]){
        box(0,t,704,16,gradient(t,16,'#50363D','#91604A','#68413F','#322530'));
        for(let j=24;j<704;j+=88){
          box(j,t-1,12,18,'#362834',2);
          box(j+2,t-1,8,17,gradient(t,16,'#705453','#AB7962','#523344'),2);
        }
      }
    }
    for(const x of [142,484]){
      oval(x,352,52,52,'#251F2C','#53434C',3);
      oval(x,352,42,42,'#342B39','#7E5343',7);
      for(let i=0;i<8;i++)at(x,352,i*tau/8,()=>{
        box(-3,7,6,29,'#65413A',2);oval(0,45,3,3,'#362935');
      });
      oval(x,352,18,18,'#533335','#965B48',3);
      oval(x,352,9,9,'#322834');
    }
    // Continuous slag streams below the perforated walkways.
    for(const j of [0,1]){
      const mid=x=>176+j*352+42*sin(x*tau/704+j*2.1)+17*sin(x*tau/352-.4);
      const edge=(x,b)=>mid(x)+b*(55+10*sin(x*tau/176+1)+3*sin(x*tau/44));
      for(const [pad,col] of [[20,'#69434048'],[11,'#A0553E4F'],[5,'#241A28'],[0,'#692630'],[-7,'#A63D2E'],[-16,'#CE502C'],[-26,'#EF7734']]){
        const a=[];
        for(const b of [-1,1])for(let n=0;n<=176;n++){
          const x=b>0?704-n*4:n*4;a.push(x,edge(x,b)+b*pad);
        }
        path(a,col);
      }
      for(let i=0;i<100;i++){
        const x=12+rand()*680,y=mid(x)+rand()*54-27;
        if(i%3===0)line([x-6,y,x,y-3,x+10,y-2],'#FFB448',2);
        else oval(x,y,2+rand()*5,1+rand()*3,'#94373688');
      }
      for(let x=0;x<704;x+=16){
        const u=mid(x+4);
        box(x,u-64,8,128,'#342937');
        box(x,u-64,2,127,'#724139');
      }
      for(const off of [-60,-25,25,60]){
        const a=[];for(let x=-12;x<=716;x+=4)a.push(x,mid(x)+off);
        line(a,'#261F2A',Math.abs(off)>30?13:4);if(Math.abs(off)>30)line(a,'#74504A',5);
      }
      for(const x of (j?[158,530]:[66,396])){
        const y=mid(x);
        box(x-52,y-94,104,188,'#251F29',7);
        box(x-48,y-90,96,180,'#5A4950',5);
        box(x-38,y-88,76,176,'#3D3644',3);
        for(let d=-76;d<=76;d+=19)line([x-30,y+d,x+30,y+d],'#574956',4);
        for(const b of [-1,1])for(let z=-80;z<80;z+=16){
          const u=x+42*b;
          path([u-4,y+z+3,u+4,y+z-3,u+4,y+z+5,u-4,y+z+11],'#B17846');
        }
      }
    }
  }
  c.restore();
}


// Three working silhouettes per biome. The contact footprints are fixed by the route generator.
function coastProp28(c,k,w,h,v){
  c.save();
  const {tau,fill,path,line,oval,box,gradient,at}=coastKit28(c);
  const edge=k==='beach'?'#31465A':'#1A1B28';
  const width=w,height=h;
  [w,h]=(k==='beach'?[[94,84],[142,66],[78,118]]:[[164,66],[82,104],[108,94]])[v];
  const x=-w/2,y=-h/2;
  c.scale(width/w,height/h);
  if(k==='beach'){
    if(v===0){
      // Coral cay with a bent, leaf-notched coconut palm.
      oval(3,12,49,35,'#12455769');
      oval(0,6,47,35,'#966344',edge,2.6);
      oval(0,0,46,35,'#F3BD69','#FFECB4',3);
      oval(-2,-4,41,29,'#FFDB83');
      for(const [a,b,r] of [[-22,12,13],[-31,4,10],[27,4,12],[30,14,7]]){
        oval(a,b+3,r,r*.85,'#8F694F',edge,1.8);oval(a,b,r,r*.8,'#E6A962');
        line([a-r*.63,b,a-r*.34,b-r*.46,a+r*.23,b-r*.6],'#FFDC95',2);
      }
      oval(2,18,17,6,'#BC8044');
      line([3,18,-5,8,-7,-6,0,-16],edge,13);
      line([3,18,-5,8,-7,-6,0,-16],'#AC5933',9);
      line([5,17,-3,8,-5,-6,1,-16],'#FEAB55',3);
      for(let j=0;j<7;j++)at(0,-16,j*tau/7,()=>{
        path([-3,3,8,-8,19,-11,30,-9,37,-5,45,7,34,4,31,-1,31,5,22,4,19,0,18,5,9,3],j%2?'#219364':'#187C60','#1D594C',1.9);
        path([0,-1,12,-8,23,-9,35,-4,40,1,26,-4,13,-5],j%2?'#AADE69':'#62CD75');
      });
      for(const [a,b] of [[-6,-14],[6,-14],[0,-7]]){
        oval(a,b,6,6,'#A65E33','#693E36',1.6);oval(a-1,b-2,3,2,'#F7B654');
      }
    }else if(v===1){
      // A red and pearl lateen rig.
      oval(4,14,71,22,'#1B566877');
      path([-69,-19,-49,-27,28,-28,52,-19,71,1,60,16,31,30,-45,29,-66,19],'#B94539',edge,3);
      path([-67,-20,-49,-29,28,-29,52,-20,70,-2,50,12,31,19,-42,20,-65,10],'#FFF9D7',edge,2);
      path([-59,-16,-44,-22,30,-22,58,-2,28,11,-40,12,-58,7],'#C88447','#743C3C',1.6);
      for(let i=-47;i<=33;i+=10)line([i,-17,i,7],'#F5B774',3);
      line([-52,-15,-52,6],'#FFF0C2',8);
      for(let i=-39;i<=40;i+=20)oval(i,23,3,2.5,'#443745','#FFCA67',1.2);
      path([-13,-39,-12,8,47,6],'#DB5141',edge,2.2);
      path([-11,-30,4,-22,34,4,18,5,-11,-10],'#FFF6D9');
      path([-19,-34,-48,-1,-19,5],'#FFF6DC',edge,2);
      path([-20,-27,-36,-12,-20,-8],'#3698AB');
      line([-16,9,-16,-42],edge,3);
      path([-17,-42,-37,-38,-17,-34],'#FFB345',edge,1.6);
    }else{
      box(-36,-46,78,110,'#1E465974',13);
      box(-38,-52,76,110,'#895136',8,edge,3);
      for(let i=-57;i<=32;i+=44){
        box(-38,i,76,57,'#B57540',5,edge,2);
        for(let j=-31;j<30;j+=15)box(j,i+4,12,46,'#F1B062',2);
        line([-31,i+4,31,i+46],'#8B502F',8);line([-31,i+2,31,i+44],'#FFC97D',5);
      }
      at(-13,-5,.13,()=>{
        oval(1,4,14,53,'#714A42');
        oval(0,0,14,53,'#58CECA',edge,2.3);
        line([0,-50,0,50],'#247993',2);
        path([-13,-9,0,-20,13,-9,13,3,0,-6,-13,3],'#FFF6D9');
        path([-12,8,0,-2,12,8,11,17,0,9,-11,17],'#E85444');
      });
      oval(16,10,20,20,'#C64C3B',edge,2.8);
      oval(16,7,19,18,'#FF6447');
      for(let j=0;j<4;j++)at(16,7,j*tau/4,()=>box(-4,7,8,11,'#FFFBE1',1));
      oval(16,8,9,9,'#864335',edge,2);
    }
  }else{
    const steel=gradient(-h*.6,h,'#F7C87F','#B17248','#824538');
    box(x+2,y+7,w+3,h,'#100F1BB0',10);
    box(x,y,w,h,'#442B35',8,edge,3);
    box(x,y-8,w,h,steel,8,edge,2);
    box(x+4,y-5,w-8,h-8,'#382E3B',6,'#E19253',1);
    line([x+6,y-6,-x-6,y-6],'#FFDE99',2);
    if(v===0){
      box(-68,-30,136,41,gradient(-30,40,'#9A262E','#ED4728','#FF9935','#FFE06B'),6,'#291C2A',3);
      for(let i=-57;i<68;i+=19){
        path([i-8,8,i-5,-5,i,-12,i+3,2,i+7,-3,i+8,8],'#FFDE5A');
        box(i-2,-32,6,45,'#392330',1);box(i-2,-29,2,38,'#A45133');
      }
      for(let i=-58;i<58;i+=11)path([i,15,i+5,15,i+10,20,i+5,20],'#FFB851');
      for(let i of [-79,68])box(i,-26,11,41,steel,2,edge,2);
    }else if(v===1){
      for(const i of [-25,25]){
        line([i,-47,i,30],edge,17);
        line([i,-46,i,31],'#AB5540',12);
        line([i-2,-46,i-2,31],'#EBA053',3);
        for(let j of [-29,-17,17,29])box(i-9,j,18,6,'#5E5159',1,edge,1.6);
      }
      for(const i of [-33,11]){
        oval(0,i+6,23,22,'#754030',edge,2.6);
        oval(0,i,23,22,steel,edge,2.2);
        oval(0,i,17,16,'#261E2A','#D78753',2);
        oval(0,i+2,13,12,gradient(i-12,24,'#7C2430','#FF7737','#FFE767'));
        for(const j of [-5,2,9])box(-12,i+j,24,3,'#462432');
      }
    }else{
      oval(0,-6,44,42,'#5A3940',edge,3);
      oval(0,-9,39,38,'#211E2E','#DD7C45',3);
      oval(0,-9,34,33,gradient(-42,64,'#82273A','#FF9A37','#B13D2D'));
      for(let i=0;i<8;i++)at(0,-9,i*tau/8,()=>{
        path([-6,-5,-6,-19,3,-33,17,-28,9,-21,4,-6],'#62505C',edge,2);
        line([-5,-11,-4,-19,3,-31,12,-28],'#A88071',2);
      });
      oval(0,-9,13,13,steel,edge,2);oval(0,-9,7,7,'#ED7447',edge,2);
    }
    for(const a of [x+7,-x-7])for(const b of [y,-y-15]){
      oval(a,b,3,3,'#B69785',edge,1.5);line([a-1,b+1,a+1,b-1],edge,1);
    }
  }
  c.restore();
}
