const fs=require('fs'),path=require('path'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
let js=read('index.html').split('<script>')[1].split('</script>')[0];
if(!js.includes('function recordRevival'))throw Error('Build 4.6.28 web first');
function patch(a,b){if(!js.includes(a))throw Error('missing '+a);js=js.replaceAll(a,b)}
patch('ctx.setTransform(DPR, 0, 0, DPR, 0, 0);','const [left,top]=hostEnv.origin();ctx.setTransform(DPR,0,0,DPR,left,top);')
patch('im.complete && im.naturalWidth > 0','(im.naturalWidth || im.width) > 0');
patch('if(im.naturalWidth > 0)','if((im.naturalWidth||im.width)>0)')
patch("const srcs = ['assets/chars/' + cid + '/atlas.webp', 'assets/chars/' + cid + '/atlas.png'];","const srcs = ['assets/chars/' + cid + '/atlas.png'];")
patch("function spriteUrl(cid, act, tries){","function spriteUrl(cid, act, tries){ return 'assets/chars/worker/sprites/'+act+'.webp';")
patch('function ensureCharAction(cid, act){',"function ensureCharAction(cid, act){ if(cid!=='worker')return null;")
patch('async function v42Boot(){','async function v42Boot(){return;')
patch('function v42StartRunSession(g){','function v42StartRunSession(g){return;')
patch('async function v42OnRunSettled(g, won){','async function v42OnRunSettled(g, won){return;')
patch('function saveRunPoster(){',"function saveRunPoster(){hostEnv.notify('请使用系统截图保存战绩');return;")
js=js.slice(0,js.indexOf('/* 供自动化测试用 */'))+'\n})();';
js='module.exports=function(hostEnv){const {window,document,localStorage,sessionStorage,location,navigator,performance,Event,Image,requestAnimationFrame,setTimeout,setInterval}=hostEnv;\n'+js+'\n}';
const code=esbuild.transformSync(js,{target:'es2018',charset:'utf8',minify:true,legalComments:'none'}).code;
const assets=process.argv[2]||root;
for(const dir of ['minigame-wechat','minigame-douyin','miniprogram-wechat']){
 const out=path.join(root,dir);
 function write(name,data){const f=path.join(out,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data)}
 const mp=dir==='miniprogram-wechat';
 const pageCode=js.replaceAll("'assets/chars/","'/assets/chars/").replace("cid + '/atlas.png'","cid + (cid==='worker'?'/atlas.png':'/atlas.webp')").replace("if(cid!=='worker')return null;", "if(cid!=='worker'|| !['idle','move'].includes(act))return null;");
 write('js/battle.js',mp?esbuild.transformSync(pageCode,{target:'es2018',charset:'utf8',minify:true,legalComments:'none'}).code:code);
 write('js/mini-host.js',read('platform/mini-host.js'));
 write('js/platform-adapter.js',read('platform/adapter.js'));
 if(dir!=='miniprogram-wechat')write('game.js',"require('./js/mini-host.js')("+(dir.endsWith('douyin')?'tt':'wx')+",require('./js/platform-adapter.js'),require('./js/battle.js'));\n");
 for(const id of ['worker','kb','baba','chairman','moyu','beng','retire']){
  const f='assets/chars/'+id+(mp&&id!=='worker'?'/atlas.webp':'/atlas.png');
  write(f,fs.readFileSync(path.join(assets,f)))
 }
 for(const act of ['idle','move','attack','death','hurt','victory']){
  if(mp&&!['idle','move'].includes(act)) continue;
  const f='assets/chars/worker/sprites/'+act+'.webp';write(f,fs.readFileSync(path.join(assets,f)))
 }
 console.log(dir,code.length);
}
