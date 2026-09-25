import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const env={...process.env};
function run(label,args,extraEnv={}){
  console.log('QA_VERIFY_START '+label);
  execFileSync(process.execPath,args,{stdio:'inherit',env:{...env,...extraEnv}});
  console.log('QA_VERIFY_PASS '+label);
}
run('formation-scale-unit',['--test','tests/battle-formation-visual-scale.test.mjs']);

let chrome=env.CHROME_PATH||['/usr/bin/chromium','/usr/bin/google-chrome','/opt/google/chrome/chrome'].find(existsSync);
if(!chrome){
  console.log('QA_VERIFY_CHROME common paths missing; installing temporary @sparticuz/chromium for QA branch only');
  execFileSync('npm',['install','--no-save','@sparticuz/chromium'],{stdio:'inherit',env});
  const mod=await import('@sparticuz/chromium');
  chrome=await mod.default.executablePath();
}
if(!chrome||!existsSync(chrome))throw new Error('QA verify could not resolve Chromium executable');
env.CHROME_PATH=chrome;
console.log('QA_VERIFY_CHROME '+chrome);

mkdirSync('dist/qa-verify/layout',{recursive:true});
try{
  run('rendered-layout',['scripts/qa-battle-formation-scale.mjs'],{CHROME_PATH:chrome,HV_LAYOUT_EVIDENCE_DIR:'dist/qa-verify/layout'});
}catch(error){
  const log='evidence/browser/chrome-startup.log';
  if(existsSync(log))console.error('QA_VERIFY_CHROME_STARTUP_LOG\\n'+readFileSync(log,'utf8'));
  throw error;
}

run('host-campaign-entry',['scripts/qa-host-battle-entry.mjs'],{CHROME_PATH:chrome});
if(existsSync('evidence/host-entry')){
  mkdirSync('dist/qa-verify/host-entry',{recursive:true});
  cpSync('evidence/host-entry','dist/qa-verify/host-entry',{recursive:true});
}
console.log('QA_VERIFY_ALL_PASS');
