import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const retired=['lac_yen','cung_thu_tre','co_dao_ganh_hoi','phong_tu','thuy_nuong_roi_nuoc','hong_lien_dao_nuong','thach_quyen','to_diep'];
function box(){const html=read('index.html'),start=html.indexOf('const RETIRED_HERO_IDS='),end=html.indexOf('\n',html.indexOf('function activeRosterIds()',start));const b={OFFICIAL_ROSTER_12_IDS:[...retired,'dinh_loi','bach_dien','ky_van']};vm.createContext(b);vm.runInContext(html.slice(start,end),b);return b;}
test('retirement is by explicit ID, preserves Dinh Loi and new one-star heroes',()=>{const b=box();assert.deepEqual(Array.from(b.activeRosterIds()),['dinh_loi','bach_dien','ky_van']);for(const id of retired)assert.equal(b.isRetiredHero(id),true);});
test('roster detail navigation and detail wrapper reject retired IDs',()=>{const roster=read('src/ui/hero-roster-runtime.js'),detail=read('src/ui/hero-detail-tabs.js');assert.match(roster,/DATA.heroes\[id\] && !isRetiredHero\(id\)/);assert.match(roster,/if \(isRetiredHero\(id\)\) return;/);assert.match(detail,/!isRetiredHero\(heroId\) && P.heroes\[heroId\]\?\.owned/);for(const source of [roster,detail])assert.match(source,/if \(isRetiredHero\(id\)\) \{ navTo\('heroes'\); return; \}/);});
test('summon and festival pool providers use active IDs even for owned retired saves',()=>{for(const f of ['summon-runtime','festival-runtime']){const s=read('src/ui/'+f+'.js');const match=s.match(/function rosterIds\(\) \{[\s\S]*?\n  \}/);assert.ok(match,f);const b=box();b.catalog=()=>Object.fromEntries([...retired,'dinh_loi'].map(id=>[id,{}]));vm.runInContext(match[0],b);assert.deepEqual(Array.from(b.rosterIds()),['dinh_loi','bach_dien','ky_van']);}});

function stripRetired(p){
  const html=read('index.html');
  const start=html.indexOf('  // Tướng đã nghỉ rời đội đã lưu một lần');
  const end=html.indexOf('  if(p.pity===undefined)',start);
  assert.ok(start>0&&end>start,'retired squad migration block');
  const legacy=[{id:'ong_hang_pho',row:'front'},{id:'dinh_loi',row:'front'},{id:'thay_mo',row:'back'}];
  const b={p,starterSquad:()=>legacy.map(x=>({...x})),defaultPlayer:()=>({squad:legacy.map(x=>({...x}))})};
  vm.runInNewContext(html.slice(start,end),b);
  return b.p;
}
test('starter squad holds no retired hero',()=>{const html=read('index.html');const sq=html.match(/gachaStart\?defaultPlayer\(\)\.squad:\[(\{id:"ong_hang_pho"[^\]]*)\]/)[1]+html.match(/squad:\[(\{id:"be_an"[^\]]*)\]/)[1];for(const id of retired)assert.equal(sq.includes('"'+id+'"'),false,id);});
test('old saves drop retired heroes from the squad once and keep the rest in place',()=>{
  const p=stripRetired({squad:[{id:'ong_hang_pho',row:'front',slot:0},{id:'dinh_loi',row:'front',slot:1},{id:'co_dao_ganh_hoi',row:'front',slot:2},{id:'thay_mo',row:'back',slot:3},{id:'lac_yen',row:'back',slot:4},{id:'cung_thu_tre',row:'back',slot:5}],flags:{}});
  assert.deepEqual(p.squad.map(x=>[x.id,x.slot]),[['ong_hang_pho',0],['dinh_loi',1],['thay_mo',3]]);
  assert.equal(p.flags.retiredSquadStripped20261218,true);
  const all=stripRetired({squad:[{id:'lac_yen',row:'back'}]});
  assert.deepEqual(all.squad.map(x=>x.id),['ong_hang_pho','dinh_loi','thay_mo']);
  const done=stripRetired({squad:[{id:'lac_yen',row:'back'}],flags:{retiredSquadStripped20261218:true}});
  assert.deepEqual(done.squad.map(x=>x.id),['lac_yen'],'runs once only');
});
