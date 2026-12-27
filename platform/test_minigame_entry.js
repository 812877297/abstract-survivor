const child=require('node:child_process');
const root=require('node:path').resolve(__dirname,'..');
for(const mode of ['wx','mp','tt']){
 const r=child.spawnSync(process.execPath,['tests/mini.cjs',mode],{cwd:root,stdio:'inherit'});
 if(r.status!==0)process.exit(1);
}
