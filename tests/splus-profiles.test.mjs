import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPLUS_PROFILES, SPLUS_SKILL_ICONS, getSplusSkill } from '../src/domain/hero/splus-profiles.mjs';

test('3 authored profiles resolve all 9 skill descriptions with separate HUD/button identities',()=>{
  assert.equal(SPLUS_PROFILES.length,3);assert.equal(SPLUS_SKILL_ICONS.length,9);
  const ids=new Set();
  for(const h of SPLUS_PROFILES){assert.ok(h.voice.lobby&&h.voice.ultimate);assert.ok(h.introduction.length>30);
    for(const slot of ['passive','skill','ultimate']){const s=getSplusSkill(h.id,slot);assert.ok(s&&s.name&&s.shortName&&s.description.length>70);assert.ok(s.target&&s.effects.length);assert.equal(s.heroId,h.id);assert.equal(s.slot,slot);assert.ok(!ids.has(s.id));ids.add(s.id);const icon=SPLUS_SKILL_ICONS.find(i=>i.id===s.iconId);assert.ok(icon&&icon.prompt&&icon.description);assert.notEqual(icon.id,h.hudIconId);}
  }
  assert.equal(getSplusSkill('missing','skill'),null);assert.equal(getSplusSkill(SPLUS_PROFILES[0].id,'constructor'),null);
});
test('full skill names are preserved for the remaining S+ heroes',()=>{
  assert.equal(getSplusSkill('hero_splus_linh_dong','ultimate').name,'Bách Quỷ Dạ Hành: U Hồn Phong Miệng');
  assert.equal(getSplusSkill('hero_splus_linh_dong','ultimate').shortName,'Bách Quỷ Dạ Hành');
  assert.match(getSplusSkill('hero_splus_linh_dong','passive').description,/15 điểm Nộ/);
});
test('skill UI keeps cooldown and rage live, and text lookup drives one popup owner',()=>{
  const code=readFileSync(new URL('../src/ui/splus-skill-details.js',import.meta.url),'utf8');
  assert.match(code,/showModal/);assert.match(code,/close/);assert.match(code,/textContent/);assert.match(code,/getSplusSkill|skills/);
  assert.match(code,/returnFocus|opener/);assert.match(code,/cooldown/);assert.match(code,/energy|rage/);
  assert.doesNotMatch(code,/setInterval|requestAnimationFrame|localStorage/);
});
