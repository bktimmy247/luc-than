// RUN_FINAL_FIX_VERIFY_20260925
// FINAL_MEASURED_MOBILE_VERIFY
// FINAL_QA_FAST_FORWARD
// FINAL_REFERENCE_FIT_VERIFY
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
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
function collectSharedLibraryDirs(root,depth=0,out=new Set()){
  if(depth>5||!existsSync(root))return out;
  for(const entry of readdirSync(root,{withFileTypes:true})){
    const full=join(root,entry.name);
    if(entry.isDirectory()){collectSharedLibraryDirs(full,depth+1,out);continue;}
    if(/^(?:libnspr4|libnss3|libnssutil3|libsmime3)\\.so/.test(entry.name))out.add(root);
  }
  return out;
}
const chromeLibDirs=[...collectSharedLibraryDirs('/tmp')];
if(chromeLibDirs.length){
  env.LD_LIBRARY_PATH=[...chromeLibDirs,env.LD_LIBRARY_PATH].filter(Boolean).join(':');
  console.log('QA_VERIFY_CHROME_LIB_DIRS '+chromeLibDirs.join(':'));
}
console.log('QA_VERIFY_CHROME '+chrome);
function sh(command){
  return execFileSync('bash',['-lc',command],{stdio:'inherit',env});
}
let missing='';
try{
  missing=execFileSync('bash',['-lc',`ldd "${chrome}" 2>/dev/null | awk '/not found/{print $1}'`],{encoding:'utf8',env}).trim();
}catch{}
if(missing){
  console.log('QA_VERIFY_MISSING_LIBS '+missing.replace(/\\n/g,','));
  console.log('QA_VERIFY_UID '+(process.getuid?.()??'unknown'));
  const has=cmd=>{try{return Boolean(execFileSync('bash',['-lc',`command -v ${cmd}`],{encoding:'utf8',env}).trim());}catch{return false;}};
  if(has('apt-get')){
    sh('apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq libnspr4 libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libpango-1.0-0 libcairo2 libasound2 libatspi2.0-0');
  }else if(has('dnf')){
    sh('dnf install -y nspr nss atk at-spi2-atk cups-libs libdrm libxkbcommon libXcomposite libXdamage libXfixes libXrandr mesa-libgbm pango cairo alsa-lib at-spi2-core');
  }else if(has('yum')){
    sh('yum install -y nspr nss atk at-spi2-atk cups-libs libdrm libxkbcommon libXcomposite libXdamage libXfixes libXrandr mesa-libgbm pango cairo alsa-lib at-spi2-core');
  }
  try{sh(`ldd "${chrome}" | grep 'not found' || true`);}catch{}
}

mkdirSync('dist/qa-verify/layout',{recursive:true});
let verifyFailed=false;
try{
  run('rendered-layout',['scripts/qa-battle-formation-scale.mjs'],{CHROME_PATH:chrome,HV_LAYOUT_EVIDENCE_DIR:'dist/qa-verify/layout'});
}catch(error){
  verifyFailed=true;
  const log='evidence/browser/chrome-startup.log';
  if(existsSync(log))console.error('QA_VERIFY_CHROME_STARTUP_LOG\n'+readFileSync(log,'utf8'));
  console.error('QA_VERIFY_FAIL rendered-layout '+String(error.stack||error));
}
try{
  run('formation-entry-p0',['scripts/qa-formation-entry-p0.mjs'],{CHROME_PATH:chrome,HV_ENTRY_EVIDENCE_DIR:'dist/qa-verify/formation-entry'});
}catch(error){
  verifyFailed=true;
  console.error('QA_VERIFY_FAIL formation-entry-p0 '+String(error.stack||error));
}
if(verifyFailed){
  console.error('QA_VERIFY_COMPLETE_WITH_FAILURES');
  process.exitCode=1;
}else{
  console.log('QA_VERIFY_ALL_PASS');
}
