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
