// Read-only compatibility test after #712 merged. Verify the exact approved
// source files and the already-installed guard in a disposable generated dist.
import {mkdtempSync,mkdirSync,readdirSync,copyFileSync,symlinkSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync,spawnSync} from 'node:child_process';
const revision='6f3a9fca7e15430057e2c1184229734f9ab96430';
const root=resolve('.'),scratch=mkdtempSync(join(tmpdir(),'hv-hud-compat-'));
const show=p=>execFileSync('git',['show',revision+':'+p],{cwd:root,maxBuffer:16*1024*1024});
try{
 const dist=join(scratch,'dist');mkdirSync(dist,{recursive:true});
 for(const e of readdirSync(join(root,'dist'),{withFileTypes:true})){
  if(e.name==='qa-hud-reset.html')continue;
  const from=join(root,'dist',e.name),to=join(dist,e.name);
  if(['index.html','battle.html'].includes(e.name))copyFileSync(from,to);
  else symlinkSync(from,to,e.isDirectory()?'dir':'file');
 }
 const paths=['scripts/campaign-exit-confirm-v1.mjs','scripts/folded-index-blocks.mjs','src/ui/folded/campaign-exit-confirm-head.html','src/ui/folded/campaign-exit-confirm-body.html','src/ui/folded/campaign-exit-confirm-host-body.html','src/ui/folded/hub-back-v1-body.html'];
 for(const p of paths){
  if(!readFileSync(join(root,p)).equals(show(p)))throw Error('approved exit source changed: '+p);
 }
 const index=readFileSync(join(dist,'index.html'),'utf8'),battle=readFileSync(join(dist,'battle.html'),'utf8');
 const approved=show('src/ui/folded/hub-back-v1-body.html').toString('utf8');
 if(index.split(approved).length!==2)throw Error('approved hub Back source missing/duplicate');
 for(const [html,id] of [[index,'hv-campaign-exit-host'],[battle,'hv-campaign-exit-css'],[battle,'hv-campaign-exit-js'],[battle,'hv-dedicated-campaign-hud-css']]){
  if(html.split('id="'+id+'"').length!==2)throw Error('installed owner missing/duplicated '+id);
 }
 if((battle.match(/dom\.exitBattleButton\?\.addEventListener\("click"/g)||[]).length!==1||!battle.includes('HV_DEDICATED_CAMPAIGN_HUD_V1')||!battle.includes('HV_PAID_CAMPAIGN_EXIT_V1')||!index.includes('HV_CAMPAIGN_EXIT_COST_V1'))throw Error('compatibility owner missing or duplicate');
 const evidence=resolve('evidence/dedicated-campaign-hud-compat');mkdirSync(evidence,{recursive:true});
 writeFileSync(join(evidence,'approved-exit-revision.txt'),revision+'\n');
 const r=spawnSync(process.execPath,[join(root,'scripts/qa-dedicated-campaign-hud-browser.mjs'),'--compat'],{cwd:scratch,stdio:'inherit',env:{...process.env,HV_HUD_OUT:evidence}});
 if(r.error)throw r.error;if(r.status!==0)process.exitCode=r.status||1;
}finally{rmSync(scratch,{recursive:true,force:true});}
