// Run the same real native QA entry points against one exact built tree.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';import {resolve,join} from 'node:path';import {spawnSync} from 'node:child_process';
const [repo0,out0]=process.argv.slice(2),repo=resolve(repo0),out=resolve(out0);mkdirSync(out,{recursive:true});mkdirSync(join(out,'atk'),{recursive:true});mkdirSync(join(out,'stills'),{recursive:true});
const run=(script,args,env={})=>{const r=spawnSync(process.execPath,[script,...args],{cwd:repo,stdio:'inherit',env:{...process.env,...env}});if(r.error)throw r.error;if(r.status!==0)throw Error(script+' failed '+r.status);};
run('scripts/qa-atk-ba-tuong.mjs',['lang-wind','lang_nguyet:player:1:ultimate,lang_nguyet:player:3:ultimate,lang_nguyet:enemy:1:ultimate,lang_nguyet:enemy:3:ultimate'],{HV_QA_ISOLATED:'1'});
for(const side of ['player','enemy'])for(const speed of [1,3]){
 const name='lang_nguyet-'+side+'-x'+speed+'-ultimate',src=join(repo,'evidence/atk3/lang-wind',name,'meta.json'),r=JSON.parse(readFileSync(src,'utf8'));
 if(r.ex.length||!r.isolated||r.actualSpeed!==speed||!r.doneWall||r.hps[0]?.[1]!=='90000,90000'||!r.castFinalHp||r.hps.length<2||!r.meta.some(x=>x[1]>=4510))throw Error('Incomplete real isolated cast '+name);
 copyFileSync(src,join(out,'atk',name+'.json'));
 console.log('HV_LANG_ATK:'+JSON.stringify({name:r.name,hps:r.hps,cues:r.cues,frames:r.frames,doneWall:r.doneWall,castFinalHp:r.castFinalHp,actualSpeed:r.actualSpeed}));
}
for(const [name,side,speed,size] of [['390-player-x1','player',1,'390x804'],['390-enemy-x1','enemy',1,'390x804'],['320-player-x3','player',3,'320x740'],['landscape-player-x1','player',1,'1366x657']]){
 run('scripts/qa-lang-nguyet-ulti-stills.mjs',[repo,join(out,'stills',name),side,String(speed),size]);
 const r=JSON.parse(readFileSync(join(out,'stills',name,'meta.json'),'utf8'));if(r.errors.length||r.speed!==speed||r.shots.length!==10||r.shots.some(s=>s.targets.length!==6)||!r.hps.length||r.hps[0][1]!=='90000,90000,90000,90000,90000,90000')throw Error('Incomplete native source-time stills '+name);
}
writeFileSync(join(out,'suite.json'),JSON.stringify({revision:process.env.HV_LANG_REVISION||'local',nativeCases:4,stillCases:4},null,2));
