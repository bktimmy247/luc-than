// Owner 17/12/2026: "nếu tướng mà ulti đơn thì damage sẽ phải tương đương với ulti toàn đội của tướng khác".
// A single-target ultimate deals 200% ATK per living enemy (what a 200% team ultimate deals in total), never below its old value.
// Owner then picked "Trần 600%" (17/12), then on 20/12/2026: "tổng damage của ulti tướng đánh đơn phải bằng tổng damage ulti của tướng AOE để cân bằng game" -> no cap.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const SOLO={can_hon_phan_quan:2.8,mo_bia_kiem_khach:2.8,xich_nhat_dao_dong:2.8,truc_nhan_vo_cot:2.8,dinh_ba_hai_tac_cam:2.8,thiet_hac_dao_nhan:2.8,ngu_cot_kiem_co:2.8,kim_o_chien_than:2.8,thiet_thi_ma_quan:2.8,nghiep_hoa_tu_la:2.8,bach_ho_sat_than:2.8,nyx:3.1,
  // Older kits whose ultimate also hits one enemy (owner 19/12/2026, "Làm cả ba"): same rule, floor = their old total.
  bach_dien:4.2,lac_an:3.8,minh_toa:2.4,tieu_hon:2.4};
const H=(key,team,slot)=>({id:`${team}:${key}${slot}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e9,maxHp:1e9,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,evasion:0,statuses:[]});
// The game page runs the folded browser copy (SPLUS42), not the module: both must apply the rule.
const html=fs.readFileSync(new URL('../src/ui/folded/splus-runtime-v1-head.html',import.meta.url),'utf8');
const live=vm.createContext({});vm.runInContext(html.match(/<script id="splus42-runtime-v1">([\s\S]*?)<\/script>/)[1],live);
function dealt(key,action,foes,make=createSplusCombat){
  const units=[H(key,1,0)];for(let i=0;i<foes;i++)units.push(H('dummy',2,i));
  const e=make({units,rng:()=>.5});e.start();
  e.act(`1:${key}0`,action,'2:dummy0');
  const d=e.events.filter(x=>x.type==='damage'&&x.sourceId===`1:${key}0`);
  return {total:d.reduce((v,x)=>v+(x.amount||0),0),targets:new Set(d.filter(x=>x.amount>0).map(x=>x.targetId)).size};
}
const unit=dealt('can_hon_phan_quan','basic',1).total/1.1;
for(const [key,base] of Object.entries(SOLO)){
  test(`${key}: single-target ult = 200% x living enemies, floor ${base*100}%`,()=>{
    for(const foes of [1,2,3,4,6]){
      const r=dealt(key,'ultimate',foes);
      assert.equal(r.targets,1,'still hits one enemy');
      // Owner 20/12/2026 "Giảm ulti Nyx về 1200%": NYX still crits every slash, but the crit is folded into the same total.
      const want=Math.max(base,2*foes);
      assert.ok(Math.abs(r.total/unit-want)<0.05,`${foes} foes: ${(r.total/unit).toFixed(2)} vs ${want}`);
    }
  });
}
test('single-target ult matches a 200% team ult in total for any number of enemies',()=>{
  for(const foes of [2,3,4,5,6]){const team=dealt('mong_diep_lang','ultimate',foes),solo=dealt('can_hon_phan_quan','ultimate',foes);assert.ok(Math.abs(solo.total/team.total-1)<0.01,`${foes}: ${solo.total} vs ${team.total}`);}
});
test('the game page (folded copy) deals exactly what the engine deals for every single-target ult',()=>{
  for(const key of Object.keys(SOLO))for(const foes of [1,3,6]){
    const a=dealt(key,'ultimate',foes),b=dealt(key,'ultimate',foes,o=>live.SPLUS42.create(o));
    assert.equal(b.targets,1,key);assert.ok(Math.abs(a.total-b.total)<1e-6,`${key} ${foes} foes: engine ${a.total} vs game ${b.total}`);
  }
});
// Owner 21/12/2026 ("1 và 2 nhé"): Dạ Xoa's true-damage ult follows the same rule. Its total equals what a 200% team ult
// deals as normal damage on that target (200% x living enemies), never below its old 240% true damage (about 634% here).
test('Da Xoa: true-damage ult = 200% x living enemies of normal damage, floor its old 240% true',()=>{
  for(const foes of [1,2,3,4,5,6]){
    const r=dealt('da_xoa','ultimate',foes),want=Math.max(6.34,2*foes);
    assert.equal(r.targets,1,'still hits one enemy');
    assert.ok(Math.abs(r.total/unit-want)<0.05,`${foes} foes: ${(r.total/unit).toFixed(2)} vs ${want}`);
    const team=dealt('mong_diep_lang','ultimate',foes).total;
    if(foes>=4)assert.ok(Math.abs(r.total/team-1)<0.01,`${foes}: ${r.total} vs team ${team}`);
    const b=dealt('da_xoa','ultimate',foes,o=>live.SPLUS42.create(o));
    assert.ok(Math.abs(r.total-b.total)<1e-6,`${foes} foes: engine ${r.total} vs game ${b.total}`);
  }
});
