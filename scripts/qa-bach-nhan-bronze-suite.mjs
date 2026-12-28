import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const [r,o]=process.argv.slice(2),repo=resolve(r),out=resolve(o),candidate=process.env.HV_BN_CANDIDATE==='1';mkdirSync(out,{recursive:true});
// Four native six-target cases cover both teams, x1/x3, small phone and landscape.
// A fifth real 2-target cast checks partial formation and exact native impact and execute fixture.
const matrix=[
 ['390-player-x1','player','1','390x804','6'],
 ['390-enemy-x1','enemy','1','390x804','6'],
 ['320-player-x3','player','3','320x740','6'],
 ['landscape-enemy-x3','enemy','3','1366x657','6'],
 ['desktop-player-two','player','1','960x540','2']
];
for(const [name,side,speed,size,count] of matrix){
 const r=spawnSync(process.execPath,[join(repo,'scripts/qa-bach-nhan-bronze-cast.mjs'),repo,join(out,name),side,speed,size,count,candidate&&name===matrix[0][0]?'record':'stills'],{cwd:repo,stdio:'inherit',env:process.env});
 if(r.error)throw r.error;if(r.status!==0)throw Error(name+' native cast failed');
}
writeFileSync(join(out,'suite.json'),JSON.stringify({revision:process.env.HV_BN_REVISION||'local',candidate,matrix},null,2));
