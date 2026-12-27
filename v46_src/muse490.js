/* v4.9.0 • Local record book, summary and opt-in PNG sharing. */
const journal49=(()=>{
  const version='4.9.0';
  const dayEvent=seed=>['午休外卖','加班快递','年终签收'][seed%3];
  const boardKey=()=>v42SaveKey()+':recap49';
  const empty=()=>({runs:[],days:{},weeks:{}});
  function read(){
    try{const d=JSON.parse(localStorage.getItem(boardKey()));if(d?.runs&&d.days&&d.weeks)return d}catch(_){}
    return empty();
  }
  function monday(date){
    const d=new Date(date+'T12:00:00');
    d.setDate(d.getDate()-(d.getDay()+6)%7);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function weekInfo(book,date=todayStr()){
    const start=monday(date),w=book.weeks[start]||{kills:0,combo:0,runs:0,uses:{}};
    const best=Object.keys(w.uses).sort((a,b)=>w.uses[b]-w.uses[a])[0];
    return {...w,start,favorite:WEAPONS[best]?.name||'尚未出战'};
  }
  function top(book,day){
    const rows=(book.days[day]||[]).slice(),hist=PROF.dailyChallenge?.[day]?.best;
    if(hist&&Number.isFinite(hist.score)&&!rows.some(r=>r.score===hist.score&&r.kills===hist.kills))
      rows.push({score:hist.score,time:hist.time,kills:hist.kills,win:!!hist.win});
    return rows.sort((a,b)=>b.score-a.score||b.kills-a.kills).slice(0,5);
  }
  function log(m){
    if(!G?.runId)return;
    const book=read(),id=G.runId;
    if(book.runs.includes(id))return;
    const day=todayStr(),key=monday(day);
    const w=book.weeks[key] ||= {runs:0,kills:0,combo:0,uses:{}};
    w.runs++; w.kills+=G.kills||0; w.combo=Math.max(w.combo,G.maxCombo||0);
    const used=new Set([...(G.usedWeapons||[]),...G.player.weapons.map(w=>w.id)]);
    for(const id of used)if(WEAPONS[id])w.uses[id]=(w.uses[id]||0)+1;
    if(G.isDaily&&G.dailyRecord&&!G._m37ExitInfo){
      const r=G.dailyRecord;
      const rows=book.days[r.date]||=[];
      rows.push({score:r.score,win:r.win,kills:r.kills,time:r.time});
      book.days[r.date]=top(book,r.date);
    }
    book.runs=[...book.runs.slice(-199),id];
    for(const k of Object.keys(book.weeks).sort().slice(0,-8))delete book.weeks[k];
    for(const k of Object.keys(book.days).sort().slice(0,-35))delete book.days[k];
    try{localStorage.setItem(boardKey(),JSON.stringify(book))}catch(_){m.localIssue=true}
  }
  function hooks(m){
    const p=G.player, b=G.v45?.bossV45||G.boss;
    const gaps=p.weapons.filter(w=>EVO[w.id]&&!w.evolved).map(w=>{
      const ev=EVO[w.id],d=Math.max(0,WEAPONS[w.id].maxLvl-w.lvl),n=Math.max(0,BALANCE.evoPassiveLv-(p.passives?.[ev.need]||0));
      return {d,n,total:d+n,name:WEAPONS[w.id].name,need:ev.needTxt};
    }).filter(o=>o.total>0).sort((a,b)=>a.total-b.total);
    const g=gaps[0],near=!m.win&&b&&b.maxHp&&b.hp>0&&b.hp<=b.maxHp*.25;
    const last=G.hitLedger?.slice(-1)[0]?.src;
    const cause=last?String(last).replace(/^接触·/,'').slice(0,6):'怪潮';
    const loss=/死亡|失败|阵亡/.test(m.endReason||'');
    const retry=near?'首领仅剩 '+Math.ceil(b.hp*100/b.maxHp)+'%':loss?'复仇 · 躲开'+cause:g?'再升 '+g.total+' 级进化':'冲击更高连杀';
    const evolve=g?g.name+'进化还差 '+[g.d?'武器 '+g.d+' 级':'',g.n?g.need+' '+g.n+' 级':''].filter(Boolean).join(' + '):'本局武器均已进化';
    m.hook49={retry,evolve,near:!!near,cause:loss?cause:''};
    if(m.localIssue)m.hook49.evolve+=' · 本地记录保存失败';
  }
  function initial(){
    const seed=G.daily.seed;
    const name=dayEvent(seed),glyph=['餐','件','签'][seed%3];
    V46_EVENT_MAP.limited49={id:'limited49',name:'今日限定 · '+name,glyph,glyphItem:glyph,label:name,
      desc:'收集 3 份'+name,kind:'collect',count:3,interval:25,dur:18,color:'#227c8d',reward:{gold:20,xp:18}};
    return 'limited49';
  }
  function dailyRect(){
    const p=dailyPanelRect(),sb=dailyStartBtn();
    return {x:p.x+12,y:sb.y,w:Math.min(182,sb.x-p.x-21),h:sb.h};
  }
  function drawSkin(){
    if(!PROF.mintTrail49||!PROF.mintOn49||!G?.player)return;
    const p=G.player;
    ctx.save();ctx.translate(p.x,p.y+17);ctx.scale(1,.54);
    ctx.strokeStyle='#1e726b';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#86ffdc';ctx.lineWidth=2;ctx.stroke();
    ctx.rotate(G.clock*1.9);ctx.fillStyle='#fff';
    for(let i=0;i<3;i++){ctx.rotate(Math.PI*2/3);ctx.fillRect(23,-3,6,6)}
    ctx.restore();
  }
  function growth(){
    const n=Object.keys(WEAPONS).length;
    const base=Object.keys(WEAPONS).filter(k=>PROF.codex?.[k]).length;
    const evo=Object.keys(WEAPONS).filter(k=>PROF.codex?.[k+'E']).length;
    const ach=ACHS.filter(t=>PROF.ach?.[t.id]).length;
    const next=SHOP.map(o=>({...o,l:PROF.shop?.[o.id]||0})).filter(o=>o.l<o.max).sort((a,b)=>a.cost(a.l)-b.cost(b.l))[0];
    const need=next?Math.max(0,next.cost(next.l)-(PROF.gold||0)):0;
    const goal=window.__muse38?.homeState()?.goal;
    return {goal,n,base,evo,ach,shards:PROF.v45?.skinShards||0,
      shop:next?next.name+' Lv'+(next.l+1)+' · '+(need?'还差 G'+need:'可以购买'):'商店已满级'};
  }
  function poster(mode,model){
    const c=document.createElement('canvas');c.width=900;c.height=1230;
    const g=c.getContext('2d'),week=mode==='week',daily=mode==='daily';
    const day=todayStr(),dc=dailyChallengeDef(),book=read(),w=weekInfo(book),best=top(book,day)[0];
    const ink='#112e39',shade='#40706e',gold='#ffd477';
    function box(x,y,w,h,r,col){g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
    function txt(str,x,y,px,col,max=720){g.font='900 '+px+'px "Microsoft YaHei",sans-serif';g.fillStyle=col;g.fillText(String(str),x,y,max)}
    const bg=g.createLinearGradient(0,0,750,1230);
    bg.addColorStop(0,'#092939');bg.addColorStop(1,'#155950');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
    for(let i=-9;i<=11;i++){g.strokeStyle='#e3fff416';g.lineWidth=2;g.beginPath();g.moveTo(0,138*i);g.lineTo(900,138*i+530);g.stroke()}
    txt('抽象割草  /  绷不住了',68,92,31,'#9fefda');
    txt(week?'本周战报':daily?'每日挑战':'本局战绩',64,204,84,'#fff6dd');
    txt(week?w.start+'  —  '+day:day+'    /    '+(daily?'种子 '+dc.seed:model.modeName),70,268,31,'#bde3db');
    g.save();g.translate(752,144);g.rotate(.13);box(-69,-62,138,124,26,gold);box(-58,-51,116,102,18,ink);txt(week?'周':daily?'日':'战',-39,27,77,gold);g.restore();
    box(62,333,776,756,42,'#f5fcf4');
    const data=week?[['本周总击杀',w.kills],['最高连杀',w.combo],['最爱武器',w.favorite],['完成对局',w.runs+' 局']]:
      daily?[['今日最高分',best?.score??'尚未挑战'],['击杀',best?.kills??'—'],['存活',best?fmtTime(best.time):'—'],['限定事件',dayEvent(dc.seed)]]:
      [['击杀',G.kills||0],['最高连杀',G.maxCombo||0],['存活时间',fmtTime(G.t||0)],['结算',model.endReason+' · G'+model.credited]];
    txt(data[0][0],111,424,34,shade);txt(data[0][1],98,600,162,ink,685);
    for(let i=1;i<4;i++){
      const y=674+i*108;box(110,y-74,675,2,0,'#d3e7df');
      txt(data[i][0],111,y,31,shade);g.textAlign='right';txt(data[i][1],782,y,44,ink,460);g.textAlign='left';
    }
    txt(week?'最爱武器按本周出战局数统计':daily?'同一天，同一种子，来比一局。':model.hook49.evolve,68,1168,30,'#e4fff6',770);
    return c;
  }
  let modal=null;
  function open(model){
    if(modal)return;
    const dlg=modal=document.createElement('dialog');
    dlg.id='recap49';
    dlg.style.cssText='margin:auto;padding:0;width:min(94vw,460px);max-height:92dvh;background:#f6fbf7;color:#112e39;border:0;border-radius:22px;box-shadow:0 0 0 200vmax #0b203abd;font:14px/1.55 system-ui;touch-action:pan-y;overflow:auto;overscroll-behavior:contain';
    function node(el,parent,text,css=''){const n=document.createElement(el);n.style.cssText=css;if(text!=null)n.textContent=text;parent.append(n);return n}
    const head=node('div',dlg,null,'position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;background:#133949;padding:12px 16px;color:white;z-index:2');
    node('b',head,'我的战报  /  '+todayStr());
    const button=(parent,label,fn)=>{const b=node('button',parent,label,'flex:1;border:0;border-radius:11px;padding:10px 6px;font:bold 14px system-ui;background:#e0eee8;color:#16443e;cursor:pointer;touch-action:manipulation');b.onclick=fn;return b};
    button(head,'关闭',()=>dlg.close()).style.flex='0 0 60px';
    const body=node('div',dlg,null,'padding:14px 18px 24px');
    const row='display:flex;gap:7px;margin:0 0 14px';
    const tabs=node('div',body,null,row),buttons={};
    let canvas,type,blob;
    for(const [k,label] of [['run','战绩'],['daily','每日榜'],['week','周报'],['growth','成长']]){
      if(k!=='run'||model)buttons[k]=button(tabs,label,()=>show(k));
    }
    const section=node('div',body),msg=node('div',body,'','margin-top:8px;color:#325970');
    function show(k){
      type=k;section.replaceChildren();msg.textContent='';
      for(const [id,b] of Object.entries(buttons)){b.style.background=id===k?'#165549':'#e0eee8';b.style.color=id===k?'#fff':'#16443e'}
      if(k==='growth'){
        const d=growth();
        const bar=(name,num,den)=>{
          node('b',section,name+'   '+num+'/'+den,'display:block;margin-top:13px');
          const track=node('div',section,null,'height:9px;border-radius:6px;background:#d6e7df;margin:7px 0;overflow:hidden');
          node('div',track,null,'height:100%;background:#1b967a;width:'+clamp(100*num/Math.max(1,den),0,100)+'%');
        };
        if(d.goal){bar(d.goal.text,d.goal.cur,d.goal.need);node('div',section,d.goal.gapText)}
        bar('武器图鉴',d.base,d.n);bar('进化图鉴',d.evo,d.n);bar('成就',d.ach,ACHS.length);
        node('p',section,'收集里程碑   '+[4,10,16,20].map(n=>(d.base+d.evo>=n?'✓ ':'○ ')+n).join('  ·  '));
        node('p',section,'金币 G'+(PROF.gold||0)+'   /   永久强化 · '+d.shop);
        node('p',section,'皮肤碎片 '+d.shards+'   /   来自闯关、秘境及连战');
        const buy=button(section,PROF.mintTrail49?(PROF.mintOn49?'卸下':'装备')+'「薄荷星轨」脚印皮肤':'用 3 枚碎片兑换「薄荷星轨」脚印皮肤',()=>{
          if(!PROF.mintTrail49){
            const v=v45Profile();if((v.skinShards||0)<3)return;
            v.skinShards-=3;PROF.mintTrail49=true;PROF.mintOn49=true;
          }else PROF.mintOn49=!PROF.mintOn49;
          saveProf();show(k);
        });
        if(!PROF.mintTrail49&&d.shards<3){buy.disabled=true;buy.style.opacity='.6';buy.textContent+=' · 差 '+(3-d.shards)+' 枚'}
        return;
      }
      if(k==='daily'){
        const rows=top(read(),todayStr()),dc=dailyChallengeDef();
        node('b',section,'本机今日前五  ·  种子 '+dc.seed);
        node('div',section,'限定 '+dayEvent(dc.seed)+'  /  收集 3 份 · 奖励 G20、经验 18','font-size:12px;color:#41726c;margin-top:4px');
        node('div',section,'存活秒数 + 击杀 + 通关 300 分  ·  退出不计榜','font-size:12px;color:#41726c');
        if(!rows.length)node('p',section,'今天还没有成绩，完成每日挑战即可上榜。');
        for(const [i,r] of rows.entries())node('div',section,(i+1)+'　'+r.score+' 分　'+r.kills+' 杀　'+fmtTime(r.time)+(r.win?'　通关':''),'background:#e4f0e7;border-radius:8px;padding:6px 10px;margin:6px 0');
      }
      canvas=poster(k,model);canvas.style.cssText='display:block;margin:12px auto;border-radius:14px;max-height:49vh;width:auto;max-width:100%;height:auto';
      section.append(canvas);
      const actions=node('div',section,null,row);
      const save=button(actions,'保存图片',()=>{
        const a=document.createElement('a');a.download='survivor-'+type+'-'+todayStr()+'.png';a.href=canvas.toDataURL('image/png');a.click();
      });
      const share=button(actions,'分享图片',async()=>{
        if(!blob)return;
        const file=new File([blob],'survivor-'+type+'.png',{type:'image/png'});
        if(!navigator.canShare?.({files:[file]})){save.click();msg.textContent='浏览器不支持直接分享，可转发已保存的图片。';return}
        try{await navigator.share({title:'抽象割草 · 绷不住了',files:[file]})}catch(e){if(e.name!=='AbortError')msg.textContent='未能打开分享面板，请保存图片后转发。'}
      });
      blob=null;share.disabled=true;
      canvas.toBlob(b=>{if(k===type&&b){blob=b;share.disabled=false}},'image/png');
      if(k==='week')node('div',section,'本机记录从 v4.9.0 开始，周一刷新。');
    }
    dlg.onclose=()=>{dlg.remove();modal=null};
    document.body.append(dlg);show(model?'run':'daily');dlg.showModal();
  }
  return {version,log,hooks,initial,dailyRect,drawSkin,open,read,weekInfo,growth,top,get busy(){return !!modal}};
})();
window.__muse490=journal49;
