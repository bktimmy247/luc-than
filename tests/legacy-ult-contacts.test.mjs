// Owner 19/12/2026 ("Làm cả hai đợt"): the SSR heroes on their older runtimes land one number per visible contact.
// Kỷ Vân's lightning (two strikes per enemy), Linh Đồng's ghost sweep (three sweeps) and Cổ Nương's echo (six contacts)
// share the old single hit, so the total stays the same; the debuffs still roll once.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const foe=i=>({id:'e'+i,team:'enemy',slot:i,hp:50000,maxHp:50000,atk:10,energy:0,accuracy:100,crit:0,statuses:[]});
const caster=(id,sourceId)=>({id,sourceId,team:'player',slot:4,hp:10000,maxHp:10000,atk:300,energy:100,accuracy:10000,crit:0});
const setup=(sourceId,rng=()=>.5)=>createSplusCombat({units:[caster('c',sourceId),...Array.from({length:6},(_,i)=>foe(i))],rng});
const hp=e=>Array.from({length:6},(_,i)=>e.unit('e'+i).hp);
const lost=(a,b)=>a.map((x,i)=>x-b[i]);

for(const [sourceId,count,status] of [['hero_splus_ky_van',2,'stun'],['hero_splus_linh_dong',3,'silence']])
test(`${sourceId}: ${count} contacts per enemy share the single ultimate hit, the debuff lands with the last`,()=>{
  const rng=site=>site==='splus.ky-van-stun'?0:.5;
  const ref=setup(sourceId,rng),r0=hp(ref);assert.equal(ref.act('c','ultimate').ok,true);const whole=lost(r0,hp(ref));
  const e=setup(sourceId,rng),h0=hp(e),cast=e.act('c','ultimate',null,{deferContacts:true});
  assert.ok(cast.ok&&cast.castId);assert.equal(cast.targetIds.length,6);assert.deepEqual(hp(e),h0,'nothing lands before the first contact');
  const parts=[];
  for(let k=0;k<count;k++){
    const before=hp(e);for(const id of cast.targetIds)assert.equal(e.resolveContactImpact('c',cast.castId,id,k,count).ok,true);
    parts.push(lost(before,hp(e)));
    for(const id of cast.targetIds)assert.equal(e.hasStatus(id,status),k===count-1,`${status} only after the last contact`);
  }
  assert.equal(e.resolveContactImpact('c',cast.castId,'e0',0,count).ok,false,'a contact resolves once');
  assert.equal(e.finishContactCast('c',cast.castId),true);
  for(let i=0;i<6;i++){
    assert.ok(parts.every(p=>p[i]>0),'every contact pops its own number');
    const sum=parts.reduce((a,p)=>a+p[i],0);assert.ok(Math.abs(sum-whole[i])<=count,`total ${sum} vs ${whole[i]}`);
  }
});

test('Cổ Nương ultimate: six contacts per enemy, one sixth each, same total as before',()=>{
  const e=setup('hero_splus_co_nuong'),h0=hp(e),cast=e.act('c','ultimate',null,{deferCoNuong:true});
  assert.ok(cast.ok);for(let hit=0;hit<6;hit++)for(const id of cast.targetIds)assert.equal(e.resolveCoNuongImpact('c',cast.castId,id,hit).ok,true);
  for(const id of cast.targetIds)assert.equal(e.resolveCoNuongImpact('c',cast.castId,id,6).ok,false);
  const ref=setup('hero_splus_co_nuong'),r0=hp(ref);ref.act('c','ultimate');
  const a=lost(h0,hp(e)),b=lost(r0,hp(ref));for(const i in a)assert.ok(Math.abs(a[i]-b[i])<=6,`${a[i]} vs ${b[i]}`);
});

test('the runtime wires each contact to the art and keeps the arena dark, never flashing',()=>{
  const battle=readFileSync('battle.html','utf8'),ky=readFileSync('src/runtime/ky-van.js','utf8');
  assert.ok(battle.includes(ky),'battle.html carries src/runtime/ky-van.js verbatim');
  for(const f of ['ky-van','tieu-phong','tich-dao','hong-thuong'])assert.ok(battle.includes(readFileSync(`src/runtime/${f}.js`,'utf8')),f);
  assert.match(ky,/waitKyVanMarker\(info,s\.at\+60,battleId\)/);
  assert.match(battle,/const LINH_DONG_ULT_SWEEPS=\[900,1250,1600\]/);
  assert.match(battle,/events\.push\(\{at:1380\+wave\*900\+echo\*300\+180,hit:wave\*2\+echo\}\)/);
  assert.match(battle,/cameraFlash = stableLucAnhUltimate \|\| \(action === "ultimate" && isOngPho\(actor\)\) \? 0/);
  const feel=battle.slice(battle.indexOf('const legacyUltFeel'),battle.indexOf('})();',battle.indexOf('const legacyUltFeel')));
  assert.ok(feel.includes('hvScreenFx.punch(0')&&!/flash|#fff|255,255,255/i.test(feel.replace(/never a\s*\n?\/\/ flash/,'')),'dark dim only');
});
