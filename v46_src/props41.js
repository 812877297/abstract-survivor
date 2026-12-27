// Sprite factory. The caller owns the ten cached bitmaps, shared by all instances.
function isoProp41(kind, variant) {
  const sizes = {
    desk: [142, 111, 78, 49],
    plant: [83, 96, 75, 14],
    cooler: [86, 101, 79, 20],
    cabinet: [105, 101, 75, 30],
    sofa: [148, 102, 68, 52]
  };
  const [width, height, footY, radius] = sizes[kind];
  const sprite = document.createElement('canvas');
  sprite.width = width * 2;
  sprite.height = height * 2;
  sprite.footX = Math.floor(width / 2) + 6;
  sprite.footY = footY;
  sprite.radius = radius;
  const pen = sprite.getContext('2d');
  pen.scale(2, 2);
  pen.translate(sprite.footX, footY);
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  const ink = '#284b52';
  const rim = '#fff9da';
  const porcelain = ['#ffffed', '#c9e2da', '#8caeb2'];
  const steel = ['#aecfcb', '#688f97', '#476670'];
  const charcoal = ['#517078', '#395862', '#27434f'];
  const peach = ['#ffcd8f', '#f99468', '#c96553'];
  const jade = ['#a6f2cc', '#69c6ab', '#388f8c'];
  const blue = ['#afeaff', '#70bde1', '#478bb8'];

  function paint(fill, stroke, weight) {
    if (fill) {
      pen.fillStyle = fill;
      pen.fill();
    }
    if (stroke) {
      pen.strokeStyle = stroke;
      pen.lineWidth = weight;
      pen.stroke();
    }
  }
  function path(points, fill, stroke, weight = 1) {
    pen.beginPath();
    pen.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) pen.lineTo(...points[i]);
    if (fill) pen.closePath();
    paint(fill, stroke, weight);
  }
  function oval(x, y, rx, ry, fill, stroke, weight = 1) {
    pen.beginPath();
    pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    paint(fill, stroke, weight);
  }
  // Orthogonal floor axes meet at the prop's contact point.
  const at = (u, v, z) => [u - v, (u + v) * 0.5 - z];
  function line(a, b, color, weight = 1) {
    path([at(...a), at(...b)], null, color, weight);
  }
  function box(u, v, z, w, d, h, colors, edge = ink, weight = 1.2) {
    const top = z + h;
    const back = at(u, v, top);
    const left = at(u, v + d, top);
    const right = at(u + w, v, top);
    const front = at(u + w, v + d, top);
    const foot = at(u + w, v + d, z);
    path([left, front, foot, at(u, v + d, z)], colors[2], edge, weight);
    path([front, right, at(u + w, v, z), foot], colors[1], edge, weight);
    path([back, right, front, left], colors[0], edge, weight);
  }
  function glaze(u, v, z, w, d, fill, stroke) {
    path([at(u, v, z), at(u+w, v, z), at(u+w, v+d, z), at(u, v+d, z)], fill, stroke, 0.7);
  }
  function label(u, v, z, w, h, fill, stroke) {
    path([at(u, v, z), at(u+w, v, z), at(u+w, v, z+h), at(u, v, z+h)], fill, stroke, 0.75);
  }
  // Cast once into the atlas. A short dense contact shadow anchors the feet.
  function shadow(w, d, reach) {
    pen.save();
    pen.shadowColor = 'rgba(32,80,90,0.27)';
    pen.shadowBlur = 7;
    const cast = [at(-w, d, 0), at(w, d, 0), at(w, -d, 0), at(-w, -d, 0)];
    const shifted = cast.map(([x,y]) => [x - reach, y + reach * 0.36]);
    path([cast[3], cast[2], cast[1], shifted[1], shifted[0], shifted[3]], '#315c6827');
    pen.shadowBlur = 4;
    path(cast, '#25495739');
    pen.restore();
  }
  function desk() {
    shadow(30, 13, 16);
    const wood = variant ? ['#fdf2d6','#efc691','#c48c70'] : ['#ffdfa7','#eeb679','#b07858'];
    const trim = variant ? peach : jade;
    for (const v of [-13, 9]) {
      box(-30, v, 0, 4, 4, 22, steel);
      box(-30, v, 0, 4, 4, 3, charcoal, ink, 0.75);
    }
    box(-29,-12,13,54,3,8,steel);
    box(13,-11,0,15,21,3,charcoal);
    box(11,-13,2,19,26,21,porcelain);
    for (const z of [3, 12]) {
      label(12,13,z,17,8,variant ? '#d4b59c' : '#a7c9c6',ink);
      line([18,13,z+6],[23,13,z+6],ink,1.9);
      line([18,13,z+6.5],[23,13,z+6.5],rim,0.8);
    }
    box(-33,-16,22,66,32,4,wood,ink,1.5);
    line([-32,15,26],[32,15,26],rim,1.35);
    line([32,15,26],[32,-15,26],rim,1.4);
    line([-30,16,23.5],[30,16,23.5],'#a96b48',0.7);
    for(const [u,v,w] of [[-31,-3,10],[-29,0,5],[3,-13,13],[10,12,17],[18,9,10],[-32,11,9]]) {
      line([u,v,26],[u+w,v,26],'#bc78563f',0.8);
    }
    // Keyboard mat and monitor stand.
    glaze(-21,-3,26,34,16,variant ? '#cce7df' : '#8ac7b9','#588b89');
    glaze(-20,-12,26,27,8,'#7e5a4c44');
    box(-16,-11,26,15,7,1.5,charcoal,ink,0.9);
    box(-11,-10,27,5,3,7,steel);
    box(-25,-12,32,34,3,21,charcoal,ink,1.35);
    label(-23.4,-9,34.5,30.8,16.9,'#17374a');
    label(-22.5,-9,48,29,2.6,variant ? '#82a6ff' : '#3ebaa2');
    for(let j=0;j<3;j++) label(-21+j*2,-9,49,1,0.8,rim);
    label(-22,-9,35.3,6.5,11.5,'#285266');
    for(const [z,w,c] of [[45,12,'#ffda8d'],[42.5,17,'#88ead3'],[40,10,'#88ead3'],[37,7,'#ffab86']]) {
      line([-13,-9,z],[-13+w,-9,z],c,1.2);
    }
    label(5,-9,32.8,1.5,0.7,'#b6ffba');
    box(-17,2,26.2,21,8,1.4,porcelain,ink,0.8);
    for(let row=0;row<3;row++) {
      for(let k=0;k<8;k++) {
        glaze(-16+k*2.4,3+row*2.1,27.7,1.7,1.3,k===7 ? trim[2] : '#608087');
      }
    }
    oval(...at(8,6,27), 2.9,2.1, '#fffcea',ink,0.8);
    box(15,-12,26,13,9,2.3,trim,ink,0.9);
    glaze(16,-11,28.4,11,7,'#fffde7');
    line([17,-9,28.5],[23,-9,28.5],steel[1],0.8);
    line([17,-7,28.5],[21,-7,28.5],steel[1],0.8);
    const [x,y] = at(23,6,26);
    oval(x-2,y,6,2.6,'#755b4844');
    oval(x+4,y-4,2.3,2.7,null,ink,1.8);
    path([[x-4,y-8],[x+4,y-8],[x+3.5,y],[x,y+1],[x-3.5,y]],trim[1],ink);
    line([23,4,28],[23,4,32],rim,1);
    oval(x,y-8,4,2.1,rim,ink);
    oval(x,y-8,2.8,1.3,'#884d37');
  }
  function plant() {
    shadow(6,6,14);
    const pot = variant ? peach : porcelain;
    oval(0,0,9.5,4.5,pot[2],ink);
    path([[-13,-19],[13,-19],[9,0],[4,3],[-3,3],[-9,0]],pot[1],ink,1.3);
    path([[-12,-18],[-4,-16],[-3,2],[-8,-0.4]],pot[2]);
    path([[5,-17],[10,-18],[7,-2],[4,-0.5]],pot[0]);
    oval(0,-15,13.6,6,pot[2],ink);
    oval(0,-18,14,6.6,pot[0],ink,1.3);
    oval(0,-18,11.6,4.7,'#664e45',ink);
    const leaves = variant
      ? ['#277c70','#5dba72','#9cd964','#cced87']
      : ['#186c64','#239670','#57cd8c','#a0e678'];
    function leaf(x,y,w,bend,tone) {
      const baseX = x*0.18;
      const baseY = -19;
      const dx = x-baseX, dy = y-baseY;
      const length = Math.hypot(dx,dy);
      const point = (t, a) => [baseX+dx*t-dy/length*a, baseY+dy*t+dx/length*a];
      const mid = point(0.62,bend);
      const root = point(0.26,bend*0.45);
      const tip = [x,y];
      path([[0,-18],root,mid],null,'#25594d',2.6);
      const a = point(0.45,bend-w*0.8), b = point(0.71,bend-w);
      const c = point(0.76,bend+w*0.8), d = point(0.52,bend+w);
      path([root,a,b,tip,c,d],leaves[tone],ink,1.25);
      path([root,mid,tip,c,d],leaves[tone+1]);
      path([root,mid,point(0.88,bend*0.38)],null,leaves[tone+2],1.05);
      path([mid,point(0.65,bend+w*0.65)],null,leaves[tone+2],0.9);
    }
    leaf(-17,-59,6,-2,0);
    leaf(7,-68,7,0,1);
    leaf(24,-57,7,3,0);
    leaf(-29,-43,7,5,1);
    leaf(27,-39,8,-4,1);
    leaf(-5,-54,7,-1,1);
    leaf(-25,-25,7,6,0);
    leaf(21,-22,7,-7,0);
    leaf(6,-44,7,2,1);
    leaf(-10,-34,5,2,1);
  }
  function cooler() {
    shadow(9,9,18);
    box(-8,-8,0,16,16,4,charcoal);
    box(-10,-10,3,20,20,36,porcelain);
    label(-9,10,5,18,15,'#acd1d1','#5b8185');
    label(-8,10,6,16,13,'#c8e4db');
    for (let z=7;z<=11;z+=2) line([10,-7,z],[10,0,z],'#7aa4ac',0.8);
    label(-9,10,21,18,14,ink);
    label(-8,10,22,16,11,'#688996');
    box(-9,10,20,18,4,1.5,steel,ink,0.8);
    for(const u of [-6,2]) {
      box(u,10,29,4,4,4,u<0 ? peach : blue,ink,0.85);
      label(u+1,14,27.4,2,1.7,ink);
    }
    box(-10.5,-10.5,36,21,21,4,variant ? jade : porcelain);
    label(-2,10.5,37,4,1,'#339882');
    oval(0,-40,10.8,5,'#5d97a9',ink);
    oval(0,-42,9.2,4.7,'#b2f1ff',ink);
    path([[-5,-43],[-12,-49],[-12,-62],[-10,-66],[10,-66],[12,-62],[12,-49],[5,-43],[0,-42]],'#82d9ef',ink,1.4);
    path([[-11,-54],[0,-51],[11,-54],[11,-49],[5,-44],[0,-43],[-5,-44],[-11,-49]],'#418cd3');
    oval(0,-54,11,4.6,'#54b6e6','#388fc1',0.9);
    oval(0,-65,10.6,5.2,'#b8f6ff',ink,1.2);
    oval(0,-65,7,3,'#85deef','#e2ffff',1);
    for (const y of [-60,-50]) {
      path([[-11,y],[-7,y+2.5],[0,y+4],[7,y+2.5],[11,y]],null,'#cdfbff',1.2);
    }
    path([[7,-59],[7,-51],[5,-48]],null,'#ecffff',2.5);
    path([[-8,-60],[-8,-56]],null,'#5db5df',2);
  }
  function cabinet() {
    shadow(16,11,16);
    const finish = variant ? ['#fff3d7','#ecd1a2','#b59074'] : porcelain;
    box(-15,-9,0,30,18,5,charcoal);
    box(-18,-12,3,36,24,45,finish);
    box(-18.5,-12.5,47,37,25,2.3,finish);
    for (let i=0;i<3;i++) {
      const z = i*14+4;
      box(-17,12,z,34,1,13,finish,ink,0.9);
      label(-16,13,z+1,32,11,variant ? '#e6c599' : '#b7d6cf');
      line([-15,13,z+11],[15,13,z+11],finish[0],1);
      box(-5,13,z+7,10,2,1.8,charcoal,ink,0.8);
      label(-4,13,z+2.3,8,3,rim,steel[2]);
      label(-3,13,z+3.1,5,1,steel[1]);
      label(-15,13,z+2,3,2.8,[jade,blue,peach][i][1]);
    }
    line([18,-10,46],[18,-10,5],finish[0],1.2);
    box(-14,-6,49.3,16,15,3,peach,ink,0.8);
    box(-15,-7,52.3,16,15,3,porcelain,ink,0.8);
    box(-13,-7,55.3,16,15,2,jade,ink,0.8);
    glaze(-11,-5,57.4,7,4,'#ffffe3');
    for (let i=0;i<2;i++) {
      box(6+i*4,-7,49.3,4,11,13+i*3,i ? peach : blue,ink,0.85);
      label(7+i*4,4,54,2,6,rim);
      label(7+i*4,4,51,2,2,ink);
    }
  }
  function sofa() {
    shadow(31,15,15);
    const fabric = variant ? ['#ffcfad','#f89a82','#bf6f63'] : ['#a9ecd1','#5dbeb0','#418787'];
    const seam = variant ? '#944f50' : '#2a716f';
    for(const u of [-30,25]) {
      box(u,10,0,5,5,6,charcoal);
      box(u,-14,0,5,5,6,charcoal);
    }
    box(-33,-17,4,66,34,9,fabric);
    for(const u of [-32,0]) {
      box(u,-18,12,32,10,26,fabric);
      label(u+1,-8,14,30,23,fabric[1]);
      line([u+2,-8,36],[u+30,-8,36],fabric[0],1.4);
      for(const x of [u+9,u+23]) {
        oval(...at(x,-8,29),1.2,1.4,seam);
        oval(...at(x,-8,28.3),0.6,0.7,fabric[0]);
      }
    }
    for(const u of [-26,0]) {
      box(u,-8,12,26,25,7,fabric,seam,1);
      line([u+1,16,19],[u+25,16,19],rim,1);
      line([u+1,17,14],[u+25,17,14],fabric[1],0.8);
    }
    for(const u of [-34,26]) {
      box(u,-10,10,8,28,15,fabric);
      line([u+7,-8,25],[u+7,17,25],rim,1.3);
      line([u+1,18,23],[u+7,18,23],fabric[0],1.1);
    }
    const [x,y] = at(-14,1,20);
    const cushion = variant ? jade : peach;
    path([[x-9,y-19],[x-3,y-15],[x+7,y-12],[x+10,y+1],[x+6,y+4],[x-7,y-2]],cushion[1],ink,1.3);
    path([[x-8,y-18],[x-2,y-14],[x+6,y-11],[x+2,y-9],[x-7,y-13]],cushion[0]);
    path([[x-7,y-2],[x+5,y+3],[x+9,y+1],[x+4,y-1]],cushion[2]);
    path([[x-4,y-9],[x,y-6],[x+3,y-8]],null,rim,1.5);
  }
  const render = {desk, plant, cooler, cabinet, sofa};
  render[kind]();
  return sprite;
}
