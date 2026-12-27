// Shared host for wx/tt games and the WeChat Canvas 2D page.
// Never mutate the host global object or the native Event prototype.
module.exports = function boot(host,adapter,run,page){
  let disposed=false, frameId, nextFrame, inset, info;
  const clean=[], loops=new Set(), timers=new Set();
  const screen=page?page.canvas:adapter.getMainCanvas();
  const raf=page?screen.requestAnimationFrame.bind(screen):requestAnimationFrame;
  const cancel=page?screen.cancelAnimationFrame.bind(screen):typeof cancelAnimationFrame==='function'?cancelAnimationFrame:null;
  class LocalEvent {
    constructor(type,data){this.type=type;Object.assign(this,data)}
    stopImmediatePropagation(){this.stopped=this.halt=true}
    stopPropagation(){this.halt=true}
    preventDefault(){}
  }
  function surface(){
    const handlers=new Map();
    return {
      style:{},classList:{add(){},remove(){},toggle(){}},
      addEventListener(type,fn,opt){
        const list=handlers.get(type)||[];
        list.push({fn,capture:opt===true||!!(opt&&opt.capture)});handlers.set(type,list);
      },
      removeEventListener(type,fn){handlers.set(type,(handlers.get(type)||[]).filter(l=>l.fn!==fn))},
      dispatchEvent(e){
        if(!e.target)e.target=this;
        for(const phase of [true,false])for(const l of handlers.get(e.type)||[]){
          if(l.capture===phase&&!e.stopped)l.fn.call(this,e);
        }
      },
      appendChild(){},remove(){},contains(){return false},setPointerCapture(){},releasePointerCapture(){}
    };
  }
  const win=surface(),doc=surface(),canvas=surface();
  const now=()=>Date.now();
  const schedule=fn=>{
    nextFrame=fn;
    if(!doc.hidden&&!disposed) frameId=raf(()=>{frameId=null;if(disposed||doc.hidden)return;
      const d=win.devicePixelRatio;
      ctx.save();
      try{
        ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();
        ctx.rect(inset.left*d,inset.top*d,win.innerWidth*d,win.innerHeight*d);ctx.clip();
        fn(now());
      }finally{ctx.restore()}});
  };
  const offscreen=()=>page?host.createOffscreenCanvas({type:'2d',width:2,height:2}):host.createCanvas();
  Object.assign(doc,{hidden:false,body:surface(),head:surface(),documentElement:surface(),
    getElementById:id=>id==='c'?canvas:null,createElement:type=>type==='canvas'?offscreen():surface(),
    querySelector:()=>null,querySelectorAll:()=>[]});
  Object.assign(win,{document:doc,ontouchstart:null,performance:{now},requestAnimationFrame:schedule,
    navigator:{userAgent:'survivor-mini',vibrate:()=>host.vibrateShort&&host.vibrateShort({})},location:{search:'',protocol:'mini:'}});
  function resize(){
    info=page?page.info():adapter.getSystemInfo();
    const w=info.windowWidth,h=info.windowHeight,sa=info.safeArea||{};
    let top=sa.top||0;
    try{const cap=host.getMenuButtonBoundingClientRect();if(cap&&cap.bottom<h/3)top=Math.max(top,cap.bottom+4)}catch(_){}
    const dpr=win.devicePixelRatio=Math.min(2,info.pixelRatio||1);
    inset={left:sa.left||0,top};
    win.innerWidth=Math.min(sa.right||w,w)-inset.left;
    win.innerHeight=Math.min(sa.bottom||h,h)-top;
    screen.width=Math.round(w*dpr);screen.height=Math.round(h*dpr);
    win.dispatchEvent(new LocalEvent('resize'));
  }
  resize();
  const ctx=screen.getContext('2d');
  canvas.getContext=()=>ctx;
  canvas.getBoundingClientRect=()=>({left:inset.left,top:inset.top,width:win.innerWidth,height:win.innerHeight});
  function touch(type,p){
    if(doc.hidden||disposed)return;
    const e=new LocalEvent(type,{target:canvas,currentTarget:canvas,pointerId:p.id,pointerType:'touch',
      clientX:p.x,clientY:p.y,button:0,buttons:type==='pointerup'?0:1,isPrimary:true});
    win.dispatchEvent(e); if(!e.halt)doc.dispatchEvent(e); if(!e.halt)canvas.dispatchEvent(e);
  }
  function hide(){
    if(doc.hidden)return;
    doc.hidden=true;
    if(frameId!=null&&cancel)cancel(frameId);
    frameId=null;doc.dispatchEvent(new LocalEvent('visibilitychange'));win.dispatchEvent(new LocalEvent('blur'));
  }
  function show(){
    if(!doc.hidden||disposed)return;
    doc.hidden=false;resize();doc.dispatchEvent(new LocalEvent('visibilitychange'));win.dispatchEvent(new LocalEvent('focus'));
    if(nextFrame)schedule(nextFrame);
  }
  if(!page){
    clean.push(adapter.bindPointer(screen,{down:p=>touch('pointerdown',p),move:p=>touch('pointermove',p),up:p=>touch('pointerup',p)}),
      adapter.onHide(hide),adapter.onShow(show));
    if(host.onWindowResize){host.onWindowResize(resize);clean.push(()=>host.offWindowResize&&host.offWindowResize(resize))}
  }
  const storage={
    getItem:k=>adapter.storage.get(k),removeItem:k=>adapter.storage.remove(k),
    setItem(k,v){if(!adapter.storage.set(k,String(v))&&!win.storageWarning){
      win.storageWarning=true;if(host.showToast)host.showToast({title:'存档空间不足，请检查存储',icon:'none'});
    }}
  };
  win.localStorage=storage;
  const api={window:win,document:doc,localStorage:storage,sessionStorage:storage,navigator:win.navigator,
    location:win.location,performance:win.performance,requestAnimationFrame:schedule,
    Image:function(){return page?screen.createImage():host.createImage()},Event:LocalEvent,
    setInterval(fn,d){const i=setInterval(fn,d);loops.add(i);return i},
    setTimeout(fn,d){const i=setTimeout(()=>{timers.delete(i);if(!disposed)fn()},d);timers.add(i);return i},
    origin:()=>[inset.left*win.devicePixelRatio,inset.top*win.devicePixelRatio],
    saveImage(img,done){
      const fail=e=>done(/cancel/i.test(e&&e.errMsg||'')?'已取消保存':'保存失败，请检查相册权限或截图');
      const send=o=>host.saveImageToPhotosAlbum({filePath:o.tempFilePath,success:()=>done('已保存到相册'),fail});
      if(!host.saveImageToPhotosAlbum){done('当前不支持导出，请截图保存');return}
      if(img.toTempFilePath)img.toTempFilePath({success:send,fail});
      else if(page&&host.canvasToTempFilePath)host.canvasToTempFilePath({canvas:img,success:send,fail});
      else done('当前不支持导出，请截图保存');
    },
    notify:title=>host.showToast&&host.showToast({title,icon:'none'})};
  run(api);
  return {touch,hide,show,resize,dispose(){
    disposed=true;if(frameId!=null&&cancel)cancel(frameId);
    for(const f of clean)f();loops.forEach(i=>clearInterval(i));timers.forEach(i=>clearTimeout(i));
  }};
};
