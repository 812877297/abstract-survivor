// 红毯议事厅 / 年终金库. All detail is rasterized by the common map cache.
function treasuryTools28(c){
  const tau=Math.PI*2;
  function line(points,ink,w=1){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.strokeStyle=ink;c.lineWidth=w;c.stroke();
  }
  function poly(points,f){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fillStyle=f;c.fill();
  }
  function box(x,y,w,h,f,r=0){
    c.fillStyle=f;
    if(!r){c.fillRect(x,y,w,h);return}
    r=Math.min(r,w*.5,h*.5);c.beginPath();c.moveTo(x+r,y);
    c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
    c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();c.fill();
  }
  function dot(x,y,r,f){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=f;c.fill()}
  function rim(x,y,r,ink,w=1,a=0,b=tau){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=ink;c.lineWidth=w;c.stroke()}
  function shade(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f));return g;
  }
  function turn(x,y,n,draw){
    c.save();c.translate(x,y);
    for(let i=0;i<n;i++){draw(i);c.rotate(tau/n)}
    c.restore();
  }
  return {line,poly,box,dot,rim,shade,turn};
}

function treasuryFloor28(c,k,s){
  const {line,poly,box,dot,rim,shade,turn}=treasuryTools28(c);
  c.save();c.scale(s/704,s/704);
  if(k==='board'){
    // Chevron parquet, grain follows the slant of each cut.
    box(0,0,704,704,'#3F292D');
    const woods=['#794F43','#795047','#845443','#6B4940','#795143','#704840'];
    for(let col=0;col<8;col++){
      const x=col*88,d=col%2?-36:36;
      for(let j=-1;j<17;j++){
        const y=j*44+(col%2?36:0);
        poly([x+1,y+2,x+87,y+d+2,x+87,y+d+44,x+1,y+44],woods[((j+17)*7+col*13+(j+1)*(j+1))%6]);
        line([x+2,y+3,x+86,y+d+3],'#A36E55');
        for(let g=0;g<4;g++){
          const a=y+10+g*7;
          line([x+4,a+d*.05,x+41,a+d*.46+g*.6,x+84,a+d*.95],'rgba(56,22,26,.16)',1.4);
        }
      }
    }
    // Walnut perimeter with brass stringing, four bent-corner fan inlays.
    for(let side=0;side<4;side++){
      box(0,0,704,24,'#452D32');box(0,22,704,2,'#AB7950');
      box(0,17,704,1,'#7B5141');box(0,4,704,7,'#60413A');
      c.translate(704,0);c.rotate(Math.PI/2);
    }
    for(let side=0;side<4;side++){
      poly([13,13,186,13,186,27,136,27,136,46,114,46,114,66,69,111,48,111,48,135,27,135,27,186,13,186],'#493335');
      line([16,167,16,16,167,16],'#BD8D5A',2);
      line([24,151,24,127,41,127,41,104,61,104,105,60,105,40,128,40,128,24,151,24],'#AA7450',2);
      for(let q=0;q<7;q++){
        const a=.14+q*.215,r=62+15*Math.sin(2*a);
        poly([28,28,28+r*Math.cos(a-.07),28+r*Math.sin(a-.07),28+(r+9)*Math.cos(a),28+(r+9)*Math.sin(a),28+r*Math.cos(a+.07),28+r*Math.sin(a+.07)],q%2?'#855646':'#9F6D4A');
      }
      c.translate(704,0);c.rotate(Math.PI/2);
    }
    // Wine-red velvet strip, woven running border.
    box(228,0,248,704,'rgba(32,14,21,.35)');
    box(232,0,240,704,shade(232,0,472,0,'#612638','#8B3442','#9F3F4E','#8B3442','#612638'));
    for(let x of [239,465]){
      box(x-6,0,12,704,'#532634');
      for(let i=0;i<32;i++){
        const y=i*22;
        poly([x,y,x+5,y+11,x,y+22,x-5,y+11],'#C08552');
        dot(x,y+11,2,'#693035');
      }
      for(let a of [-8,8])box(x+a-1,0,2,704,'#CA8755');
    }
    for(let i=0;i<704;i+=4)box(249,i,206,1,'rgba(255,174,137,.06)');
    for(let y=0;y<=704;y+=88){
      for(const d of [-1,1])line([255,y,352,y+44*d,449,y],'#A74E49',1.5);
      poly([344,y,352,y-13,360,y,352,y+13],'#AD5850');
    }
    c.translate(352,352);
    const brass=shade(-132,-128,132,128,'#886040','#D6985C','#966041','#CC9A63');
    for(let sign of [1,-1]){
      c.save();c.scale(1,sign);
      poly([-101,146,0,250,101,146],'#762F3B');
      line([-101,149,0,250,101,149],brass,4);
      line([-97,133,0,230,97,133],brass,2);c.restore();
    }
    // A stepped Deco sun with an inlaid city skyline at the centre.
    turn(0,0,16,i=>{
      const r=i%2?159:175;
      poly([-29,-128,-23,-148,-16,-148,-16,-r,0,-r-15,16,-r,16,-148,23,-148,29,-128],'#542D34');
      line([-16,-127,-12,-r+3,0,-r-8,12,-r+3,16,-127],brass,3);
      line([0,-132,0,-r+5],brass,4);
    });
    dot(0,0,138,'#512C34');rim(0,0,138,brass,5);rim(0,0,130,brass,1.5);
    turn(0,0,40,()=>poly([0,-125,6,-116,0,-108,-6,-116],'#A86A49'));
    dot(0,0,102,'#713238');rim(0,0,102,brass,3);
    rim(0,0,90,brass,1.5);
    for(let i=-2;i<=2;i++){
      const x=i*25,b=76-21*Math.abs(i);
      poly([x-10,38,x-10,-b+13,x,-b,x+10,-b+13,x+10,38],brass);
      box(x+2,-b+17,4,b+20,'#713238');
    }
    for(let i=0;i<3;i++)box(-58+i*10,44+i*8,116-i*20,4,brass);
    box(-352,-352,704,704,'rgba(32,24,41,.20)');
  }else{
    // Radially machined central door, fitted into a cool blue steel floor.
    const dark='#152D36',steel='#638181',bronze='#98773F';
    const alloy=shade(83,0,602,704,'#597579','#24414E','#55767B','#264551','#65827E');
    const metal=shade(80,70,600,630,'#AF9458','#796344','#C59B55','#785C34','#B18E53');
    box(0,0,704,704,dark);
    for(let a=0;a<4;a++){
      const x=a*176;
      box(x+3,0,170,704,shade(x,0,x+176,0,'#314F59','#3C5D64','#324C57'));
      box(x+4,0,2,704,'#537078');
      for(let i=0;i<88;i++)box(x+6,i*8,162,1,'rgba(135,189,189,.06)');
      for(let j=0;j<4;j++){
        const y=j*176;
        box(x,y,176,4,'#233C46');box(x+4,y+4,167,2,'#47646F');
        for(const d of [14,162]){dot(x+d,y+15,4,dark);dot(x+d,y+14,3,steel)}
      }
    }
    function gear(x,y,r,n){
      dot(x,y+4,r+2,'#14292E');
      turn(x,y,n,()=>poly([-6,-r+3,-5,-r-7,5,-r-7,6,-r+3],bronze));
      dot(x,y,r,metal);rim(x,y,r-4,'#655338',2);dot(x,y,r*.72,'#1E333B');
      turn(x,y,6,()=>box(-4,-r*.76,8,r*.7,metal));
      dot(x,y,r*.35,metal);dot(x,y,r*.25,'#463F32');dot(x,y,r*.16,metal);
    }
    for(let i=0;i<4;i++){
      // Inspection windows, dark glass over brass drive cogs.
      poly([0,0,207,0,207,68,68,207,0,207],dark);
      line([205,0,205,66,66,205,0,205],steel,4);
      gear(75,75,48,17);gear(155,54,28,11);gear(54,155,28,11);
      poly([0,0,203,0,203,64,64,203,0,203],'rgba(20,49,57,.42)');
      poly([7,168,170,5,190,5,7,188],'rgba(202,253,246,.07)');
      {
        box(0,0,704,7,dark);box(0,5,704,3,steel);
        box(227,10,250,15,bronze);box(228,13,248,3,'#B9955C');
        for(let j=0;j<8;j++)box(239+j*31,25,6,28,dark);
        c.translate(704,0);c.rotate(Math.PI/2);
      }

    }
    dot(352,352,283,dark);
    rim(352,352,279,steel,4);rim(352,352,269,metal,11);
    rim(352,352,253,alloy,15);rim(352,352,224,metal,5);
    turn(352,352,40,i=>{
      box(-2,-273,4,12,'#4A4D3C');
      dot(0,-251,5,dark);dot(0,-252,3,'#789590');
      if(i%5===0){
        box(-26,-243,52,25,'#1C3541',4);box(-22,-242,44,22,'#73837A',3);
        box(-15,-242,30,22,'#425A5E');box(-10,-242,5,22,'#819390');
      }
    });
    dot(352,352,216,alloy);
    for(let r=75;r<215;r+=6)rim(352,352,r,'rgba(191,209,195,.08)',1);
    rim(352,352,186,dark,5);rim(352,352,182,steel,2);rim(352,352,114,metal,3);
    turn(352,352,8,()=>{
      box(-15,-200,30,158,dark,6);box(-11,-199,22,138,shade(-11,0,11,0,'#665636','#BE9B5B','#856A42','#655035'),5);
      box(-20,-172,40,23,'#1C343D',5);box(-18,-174,36,22,'#5F7878',4);
      for(const x of [-12,12])dot(x,-164,3,dark);
    });
    turn(352,352,64,i=>{if(i%8!==0)box(-1,-209,2,i%2?10:16,'#9AA88B')});
    dot(352,352,86,dark);dot(352,352,81,metal);dot(352,352,69,'#28444C');
    rim(352,352,57,steel,3);rim(352,352,49,metal,2);
    turn(352,352,12,()=>dot(0,-74,3,dark));
    dot(352,340,16,'#AD8F58');poly([343,344,361,344,368,379,336,379],'#AD8F58');
    box(0,0,704,704,'rgba(8,29,40,.28)');
  }
  c.restore();
}


function treasuryProp28(c,k,w,h,v){
  c.save();
  const {line,poly,box,dot,rim,shade,turn}=treasuryTools28(c);
  const type=v===1?1:v===2?2:0;
  const sizes=k==='board'?[[184,80],[76,78],[76,138]]:[[94,94],[140,72],[76,126]];
  const [W,H]=sizes[type],x=-W/2,y=-H/2;
  c.scale(w/W,h/H);
  const edge='#21192A',gold='#FFBD46',pale='#FFF3B7';
  const brass=shade(x,y,-x,-y,'#A96322','#F7C352','#FEE9A3','#CB832F','#FFE8A2');
  const trim=shade(x,0,-x,0,'#AB652A','#FFE1A1','#B77A32','#FFE4A1','#A9591F');
  const teak=shade(x,y,-x,-y,'#CA7847','#9B533D','#79402F','#A65A40');
  const steel=shade(x,y,-x,-y,'#91B6BD','#4D7685','#2B4758','#628694');
  const metal=shade(x,0,-x,0,'#365161','#7BA0AE','#4B6270','#23364A','#698591');
  const mount=shade(x,y,-x,-y,'#375B59','#244345','#2B4958');
  const shadow='rgba(24,18,34,.42)';
  function post(a,b,r){dot(a,b+2,r,edge);dot(a,b,r,brass);dot(a-1,b-1,r*.44,pale)}
  function card(a,b,r){
    c.save();c.translate(a,b);c.rotate(r);
    box(-9,-10,21,26,shadow,2);box(-10,-12,20,24,'#FCF1D2',2);
    for(let j=0;j<4;j++)box(-7,-8+j*4,14-j*2,1.5,'#AA8971');
    dot(4,6,3,'#B64F37');c.restore();
  }
  function pedestal(r,surface){
    box(x-1,y+6,W+7,H+5,shadow,r+1);box(x-1,y+1,W+4,H+4,shadow,r);
    box(x-1,y-8,W+2,H+10,edge,r+1);box(x+2,y-3,W-4,H+2,'#56302D',r);
    box(x+3,-y-11,W-6,6,trim,3);box(x,y-10,W,H+3,edge,r);
    box(x+2,y-8,W-4,H-2,surface,r-2);
    box(x+5,y-6,W-10,2,'rgba(255,238,176,.42)',2);
  }
  if(k==='board'){
    if(!type){
      // Polished wood conference table, felt writing pads, brass lamps and contracts.
      pedestal(17,teak);
      box(-83,-41,166,66,trim,11);box(-81,-39,162,62,'#693832',10);
      box(-77,-36,154,56,mount,8);
      box(-74,-33,148,2,'#56817A',1);box(-2,-36,4,56,'#C47B47');
      for(const d of [-1,1]){
        const xx=60*d;
        for(const y1 of [-23,10]){
          box(xx-12,y1-4,24,9,edge,2);box(xx-10,y1-5,20,6,brass,1);
          box(xx-8,y1-4,16,1,pale);
        }
        card(31*d,d===-1?-12:-2,d*.23);
        // Two water glasses and a tiny brass bell.
        dot(xx,-4,7,'#26323A');dot(xx,-6,6,'#A6ADA3');dot(xx,-8,6,'#E7F9DF');dot(xx,-8,4,'#6AA597');
        dot(xx-1,-10,1.5,'#FFFFFF');
        box(d*15-1,-16,2,21,'#C28A43',1);box(d*15-1,-17,2,6,pale);
      }
      dot(0,-8,12,edge);dot(0,-10,10,brass);dot(0,-11,7,'#A23434');dot(0,-13,6,'#ED5543');
      dot(-2,-15,2,'#FFAE74');
    }else if(type===1){
      // Employee of the year trophy on an octagonal plinth.
      pedestal(9,teak);
      box(-30,-40,60,63,trim,4);box(-28,-38,56,59,'#663533',3);
      box(-23,8,46,10,edge,3);box(-20,9,40,7,brass,2);
      box(-17,11,33,2,'#995833');
      box(-17,-6,34,12,edge,2);box(-15,-5,30,7,brass,2);
      box(-5,-19,10,16,edge,1);box(-3,-19,6,16,brass);
      for(const d of [-1,1]){
        rim(16*d,-27,10,edge,7);rim(16*d,-27,10,trim,4);
      }
      poly([-19,-41,19,-41,14,-18,6,-10,-6,-10,-14,-18],edge);
      poly([-16,-39,16,-39,11,-19,4,-13,-4,-13,-11,-19],shade(-16,0,16,0,'#B7601A','#FFEA8C','#E79922','#FFE98B'));
      box(-20,-42,40,7,edge,2);box(-18,-41,36,4,gold,2);box(-16,-40,22,1,pale);
      poly([0,-33,3,-29,7,-28,4,-25,5,-20,0,-22,-5,-20,-4,-25,-7,-28,-3,-29],'#A7541C');
    }else{
      // A narrow walnut credenza, ledgers, lamp, and an emerald plant.
      pedestal(8,teak);
      box(-32,-71,64,126,trim,5);box(-30,-69,60,122,'#6C3A2C',4);
      for(let i=0;i<3;i++){
        box(-27,-66+40*i,54,36,teak,3);
        box(-36,-59+40*i,3,19,brass);box(33,-59+40*i,3,19,brass);
      }
      for(let i=0;i<5;i++){
        const a=i*9-22;
        box(a,-16,8,25,edge,2);box(a+1,-18+i%2,6,24,['#295761','#976143','#592841','#557070','#963F37'][i],1);
        box(a+1,-14,6,2,gold);box(a+1,1,6,1,gold);
      }
      dot(0,-48,18,shadow);dot(0,-50,16,brass);dot(0,-50,13,'#39252A');
      turn(0,-51,9,i=>{
        const d=i%2?21:25;
        poly([0,0,-4,-9,-5,-14,-1,-d,5,-16,6,-9],i%2?'#62934F':'#377652');
        line([0,0,-1,-d+3],'#A1BD6B');
      });
      dot(0,-51,4,'#B9CF77');
      card(12,32,-.22);dot(-13,35,10,edge);dot(-13,33,9,brass);
      box(-15,20,4,13,edge,2);box(-29,17,30,14,edge,5);
      box(-27,16,26,12,'#2C9881',4);box(-24,18,20,2,'#7FEBBA');
      box(-25,26,22,2,pale);
    }
  }else{
    if(!type){
      // Bank safe, six-spoke locking wheel and punch code entry.
      pedestal(11,steel);
      box(-39,-49,78,78,edge,7);box(-36,-46,72,72,brass,5);
      box(-34,-44,68,68,mount,4);
      for(let a of [-1,1]){
        const z=a*23-9;
        box(-44,z-9,13,18,edge,3);box(-42,z-8,9,14,trim,3);
        post(27,z,3);
      }
      dot(-7,-3,23,shadow);dot(-7,-9,23,'#142B33');
      rim(-7,-11,21,brass,5);
      turn(-7,-11,6,()=>box(-2,-20,4,16,brass,2));
      dot(-7,-10,9,edge);dot(-7,-12,7,trim);dot(-7,-13,3,'#FDD968');
      box(17,-24,15,25,edge,2);box(19,-21,11,4,'#6FDFAC');
      for(let j=0;j<9;j++)box(19+j%3*4,-15+Math.floor(j/3)*4,3,3,'#C6CBB9');
    }else if(type===1){
      // Pallet of bullion.
      pedestal(9,metal);
      box(-63,-39,126,59,edge,4);
      for(let i=0;i<5;i++)box(-61+i*25,-36,23,53,teak,2);
      function bar(a,b){
        box(a-14,b-5,28,18,edge,3);
        poly([a-13,b+10,a-11,b-6,a+11,b-6,a+13,b+10],'#B77521');
        poly([a-13,b+7,a-10,b-6,a+10,b-6,a+13,b+7],'#F4B530');
        box(a-10,b-7,20,10,'#FFE07A',1);box(a-9,b-6,18,2,pale);
        box(a-4,b-3,8,2,'#D6993D');box(a-11,b+5,21,2,'#F6CB45');
      }
      for(let j=0;j<3;j++)for(let i=0;i<4;i++)bar(i*29-44,j*16-33);
      for(let i=0;i<3;i++)bar(i*29-29,-16);
      for(let i=0;i<2;i++)bar(i*29-14,-24);
      for(const q of [[-52,9],[38,5],[51,11]]){
        for(let j=0;j<3;j++){dot(q[0],q[1]-j*3,7,'#956021');dot(q[0],q[1]-1-j*3,6,gold)}
        dot(q[0],q[1]-7,4,'#FFE887');
      }
    }else{
      // Rolling banknote cage with mint-green cash bundles.
      pedestal(8,steel);box(-31,-65,62,111,brass,4);box(-29,-63,58,107,'#233943',3);
      for(let i=0;i<2;i++)for(let j=0;j<5;j++){
        const a=-26+i*27,b=-60+j*19;
        box(a,b,25,19,'#172729',2);box(a,b-1,24,17,'#9DBF8D',1);
        box(a,b,24,14,'#DCE2AB',1);box(a+2,b+1,20,10,'#4A9268',1);
        dot(a+12,b+6,5,'#80B27D');
        box(a+10,b-1,5,17,'#DDB459');box(a+10,b-1,5,14,'#FFECAF');
      }
      for(const j of [-56,-11,34]){
        box(-36,j,72,7,edge,2);box(-35,j-1,70,5,metal,2);box(-34,j,69,1,'#BAD1CB');
        post(-31,j,3);post(31,j,3);
      }
      box(-18,44,36,10,edge,3);box(-16,44,32,8,trim,2);box(-10,46,20,3,'#3B4850');
    }
  }
  c.restore();
}
