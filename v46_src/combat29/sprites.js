function enemySprite(e){
 const kind=e.type||e.glyph||'?',boss=!!e.boss||kind==='周一';
 const fl=e.flash>0&&(!(e.hitSpark>0)||!G||G.clock-e.struck29<.055);
 const r=Math.max(1,Math.round(e.r));
 const key=[kind,e.glyph||'',e.v45BossId||'',+!!e.elite,r,+fl].join('|');
 if(ENEMY_SPR[key])return ENEMY_SPR[key];
 const S=Math.ceil(r*(boss?3.8:3.64)+8);
 const cv=surface28(S*2,S*2),c=cv.getContext('2d');
 c.scale(2,2);c.translate(S*.5,S*.5);
 if(fl){
  const base=enemySprite({...e,flash:0});
  c.drawImage(base.cv,-S/2,-S/2,S,S);
  c.globalCompositeOperation='source-atop';
  c.fillStyle=boss?'rgba(255,242,184,.44)':'rgba(255,252,213,.70)';
  c.fillRect(-S/2,-S/2,S,S);
  c.globalCompositeOperation='source-over';
 }else if(boss)paintBoss29(c,e,r,kind,false);
 else paintMob29(c,e,r,kind,false);
 return ENEMY_SPR[key]={cv,S};
}
function mobIcon29(id,x,y,r){
 const e=EDEF[id],a=enemySprite({...e,type:id}),d=a.S*r/e.r*.86;
 ctx.drawImage(a.cv,x-d/2,y-d/2,d,d);
}
