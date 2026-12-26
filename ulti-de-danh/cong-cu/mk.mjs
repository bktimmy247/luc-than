// dựng bản xem thử cho từng hướng: bản sao dist (liên kết cứng), thay runtime và khối ulti của Huyết Ảnh
import {readFileSync as r,writeFileSync as w,existsSync,rmSync,copyFileSync,mkdirSync} from 'node:fs';import {execFileSync as x} from 'node:child_process';import {V} from './variants.mjs';
const D='@REPO@/dist',B=(process.argv[2]||'1,2,3').split(','),O='/tmp/ha/st/out/',cl=JSON.parse(r(O+'clips.json'));
let s=r(D+'/battle.html','utf8');w('/tmp/ha/st/b.html',s);x('python3',['/tmp/ha/st/hook.py','/tmp/ha/st/b.html','/tmp/ha/st/stage.js']);s=r('/tmp/ha/st/b.html','utf8');
const key='"hero_splus_huyet_anh":',i=s.indexOf(key+'{"id":"huyet_anh"')+key.length;let d=0,j=i,q=false;for(;;j++){const c=s[j];if(q){if(c==='\\')j++;else if(c==='"')q=false;}else if(c==='"')q=true;else if(c==='{')d++;else if(c==='}'&&--d===0)break;}
const base=JSON.parse(s.slice(i,j+1));
w('/tmp/ha/st/base.json',JSON.stringify(base));
for(const v of B){const R=`/tmp/hv/${v}`;if(!existsSync(R)){mkdirSync(R,{recursive:true});x('cp',['-al',D,R+'/dist']);}
 const h=structuredClone(base),a=R+'/dist/assets/vfx/huyet-anh/';h.battle.actions.ultimate=V[v].spec;
 for(const [k,c] of Object.entries(cl)){const src=`assets/vfx/huyet-anh/${c.file}`;copyFileSync(O+c.file,a+c.file);const pg={src,cols:c.cols,rows:c.rows,atlasWidth:c.atlasWidth,atlasHeight:c.atlasHeight,frames:c.frames};
  if(k==='ultimate')h.clips.ultimate={frames:c.frames,cellW:c.cellW,cellH:c.cellH,pivot:c.pivot,foot:c.foot,body:h.clips.ultimate.body,durationMs:V[v].spec.recovery,pageFrames:c.frames,pages:[pg],scaleFix:.5/.7};
  else h.clips[k]={frames:c.frames,cellW:c.cellW,cellH:c.cellH,pivot:c.pivot,foot:c.foot,frameMs:c.frameMs,blend:'source-over',pageFrames:c.frames,pages:[pg]};}
 rmSync(R+'/dist/battle.html');w(R+'/dist/battle.html',s.slice(0,i)+JSON.stringify(h)+s.slice(j+1));}
