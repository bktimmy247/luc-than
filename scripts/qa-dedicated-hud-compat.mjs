// Read-only integration replay: the exact approved #712 blobs are applied to a
// disposable copy of generated dist, not this branch or the checked-out source.
import {mkdtempSync,mkdirSync,readdirSync,copyFileSync,symlinkSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync,spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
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
 for(const p of paths){const dst=join(scratch,p);mkdirSync(dirname(dst),{recursive:true});writeFileSync(dst,show(p));}
 const index=join(dist,'index.html'),before=readFileSync(index,'utf8'),old=readFileSync(join(root,'src/ui/folded/hub-back-v1-body.html'),'utf8'),approved=readFileSync(join(scratch,'src/ui/folded/hub-back-v1-body.html'),'utf8');
 if(before.split(old).length!==2)throw Error('compat hub Back source missing/duplicate; refusing approximate replay');
 writeFileSync(index,before.replace(old,approved));
 const {installCampaignExitConfirm}=await import(pathToFileURL(join(scratch,'scripts/campaign-exit-confirm-v1.mjs')));
 installCampaignExitConfirm(scratch);
 const b=readFileSync(join(dist,'battle.html'),'utf8');
 if((b.match(/dom\.exitBattleButton\?\.addEventListener\("click"/g)||[]).length!==1||!b.includes('HV_DEDICATED_CAMPAIGN_HUD_V1')||!b.includes('HV_PAID_CAMPAIGN_EXIT_V1'))throw Error('compatibility replay owner missing or duplicate');
 const evidence=resolve('evidence/dedicated-campaign-hud-compat');mkdirSync(evidence,{recursive:true});
 writeFileSync(join(evidence,'approved-exit-revision.txt'),revision+'\n');
 const r=spawnSync(process.execPath,[join(root,'scripts/qa-dedicated-campaign-hud-browser.mjs'),'--compat'],{cwd:scratch,stdio:'inherit',env:{...process.env,HV_HUD_OUT:evidence}});
 if(r.error)throw r.error;if(r.status!==0)process.exitCode=r.status||1;
}finally{rmSync(scratch,{recursive:true,force:true});}
