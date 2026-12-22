// Pure parts of the hero scaffold (no file access): brief validation, battle markers, cue placement and the
// generated domain module / test source. scripts/hero/scaffold.mjs does the file work.
import { validateSpec } from '../../src/domain/combat/authored-effects.mjs';

const constName = key => key.toUpperCase();
const js = v => JSON.stringify(v);

// Owner 2026-11-03: gom hệ về ngũ hành — tên hiển thị chỉ còn 5 hệ.
export const ELEMENT = { soul: ['soul', 'Hỏa'], moc: ['wood', 'Mộc'], thuy: ['water', 'Thủy'], hoa: ['fire', 'Hỏa'], kim: ['metal', 'Kim'], mong: ['dream', 'Thổ'], tho: ['earth', 'Thổ'] };
export const TARGETS = { enemy: '1 địch', aoe_enemy: 'Toàn bộ địch', ally: 'Đồng đội ít máu', aoe_ally: 'Toàn đội' };

export function validateBrief(b) {
  const errs = [];
  const need = (path, ok = v => typeof v === 'string' && v.trim()) => {
    const v = path.split('.').reduce((o, k) => (o == null ? o : o[k]), b);
    if (!ok(v)) errs.push(path);
  };
  need('key', v => typeof v === 'string' && /^[a-z][a-z0-9_]*$/.test(v));
  need('name'); need('he', v => Object.hasOwn(ELEMENT, v));
  for (const slot of ['passive', 'basic', 'ultimate']) { need(`kit.${slot}.name`); need(`kit.${slot}.desc`); }
  for (const slot of ['basic', 'ultimate']) {
    need(`kit.${slot}.power`, v => typeof v === 'number' && v > 0 && v < 20);
    need(`kit.${slot}.target`, v => Object.hasOwn(TARGETS, v));
    need(`kit.${slot}.hits`, v => v == null || (Number.isInteger(v) && v >= 1 && v <= 6));
  }
  if (b.kit) errs.push(...validateSpec(b.kit));
  if (errs.length) throw new Error(`brief thiếu/sai: ${errs.join(', ')} (mẫu: docs/templates/hero-brief.json)`);
  return b;
}

/**
 * Battle markers in source-clip ms. The hero's own swing/voice sound (cut from the atk / ulti clip by
 * extract_sfx.py) marks the release, exactly where an animator would put it: Tịnh Mặc's basic swing sound
 * starts at 1800ms and his hand-tuned release was 1780ms. Without audio: 45% of the clip.
 */
export function markers(clipMs, hits, soundStartMs, vfxMs) {
  const release = Math.round(Math.min(0.7 * clipMs, Math.max(0.3 * clipMs, soundStartMs ?? 0.45 * clipMs)));
  const gap = hits > 1 ? 400 : 0;
  const first = Math.min(clipMs - 200 - gap * (hits - 1), release + 400);
  const list = Array.from({ length: hits }, (_, i) => Math.round(first + gap * i));
  const last = list[list.length - 1];
  const vfxEnd = Math.round(Math.min(clipMs, Math.max(last + 300, vfxMs ? release + vfxMs : last + 700)));
  return { release, hits: list, vfxEnd: Math.max(vfxEnd, last), recovery: Math.max(Math.round(clipMs), vfxEnd) };
}

/** Cue placed where it was cut from the clip: release - lead = trim start (runtime: play at marker - lead). */
export function cueAt(cue, startMs, m) {
  if (startMs <= m.release) return { cue, at: 'release', lead: Math.round(m.release - startMs) };
  const hit = m.hits.findIndex(h => h >= startMs);
  if (hit < 0) return { cue, at: 'hit', hit: m.hits.length - 1 };
  return { cue, at: 'hit', hit, lead: Math.round(m.hits[hit] - startMs) };
}

export function domainModule(b, slug, today) {
  const key = b.key, K = constName(key), [element, elementName] = ELEMENT[b.he];
  const t = s => TARGETS[b.kit[s].target];
  const hitsB = b.kit.basic.hits || 1, hitsU = b.kit.ultimate.hits || 1;
  return `// ${b.fullName || b.name} (scaffold ${today}, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/${slug}/hero.json; rules live in splus-mechanics AUTHORED_HIT.${key}.
export const ${K}_KIT = Object.freeze({
  id: 'hero_splus_${key}',
  key: '${key}',
  passive: Object.freeze({ name: ${js(b.kit.passive.name)} }),
  basic: Object.freeze({ name: ${js(b.kit.basic.name)}, cost: 0, hits: ${hitsB}, target: '${b.kit.basic.target}', multiplier: ${b.kit.basic.power} }),
  ultimate: Object.freeze({ name: ${js(b.kit.ultimate.name)}, cost: 60, hits: ${hitsU}, target: '${b.kit.ultimate.target}', multiplier: ${b.kit.ultimate.power} })
});

export const ${K}_HERO = Object.freeze({
  id: 'hero_splus_${key}', key: '${key}', number: null, catalogKind: 'authored-extra',
  name: ${js(b.name)}, fullName: ${js(b.fullName || b.name)}, rarity: 'S+', element: '${element}', elementName: '${elementName}', role: '${b.archetype || 'mystic'}',
  recommendedSlots: ${js(b.recommendedSlots || [0, 1, 2])}, weapon: ${js(b.weapon || '')},
  profileVersion: '${slug}/${today}-scaffold', gender: ${js(b.gender || '')}, age: ${js(b.age || '')},
  introduction: ${js(b.introduction || b.kit.passive.desc)},
  voice: Object.freeze({ lobby: ${js(b.voice?.lobby || '')}, ultimate: ${js(b.voice?.ultimate || b.kit.ultimate.name + '!')} }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/${slug}/portrait-00000000.webp' }),
  iconId: 'splus.${key}.ultimate', passiveName: ${js(b.kit.passive.name)},
  passive: Object.freeze({ id: '${key}.passive', name: ${js(b.kit.passive.name)}, target: 'Bản thân',
    description: ${js(b.kit.passive.desc)},
    effects: ${js(b.kit.passive.effects || [b.kit.passive.name])}, rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: '${key}.basic', name: ${js(b.kit.basic.name)}, description: ${js(b.kit.basic.desc)}, target: '${t('basic')}', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: '${key}.skill', name: ${js(b.kit.basic.name)}, description: ${js('Alias hiển thị của đòn thường, ' + b.name + ' không có Skill tiêu hao riêng.')}, target: '${t('basic')}', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: '${key}.ultimate', name: ${js(b.kit.ultimate.name)}, description: ${js(b.kit.ultimate.desc)}, target: '${t('ultimate')}',
      effects: ${js(b.kit.ultimate.effects || [`${Math.round(b.kit.ultimate.power * 100)}% sát thương`])}, cost: 60, cooldown: 0 })
  })
});
`;
}

export function heroTest(b, slug) {
  const key = b.key, hb = b.kit.basic.hits || 1, hu = b.kit.ultimate.hits || 1;
  const areaB = b.kit.basic.target === 'aoe_enemy', areaU = b.kit.ultimate.target === 'aoe_enemy';
  return `// Generated by scripts/hero/scaffold.mjs: the contract every authored hero must keep.
// Add the hero's own mechanics tests below when AUTHORED_HIT.${key} gains special rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:\`\${team}:\${key}\`,sourceId:\`hero_splus_\${key}\`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,rng:()=>.5});e.start();return e;};
const hits=(e,src,tgt,action)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===src&&x.targetId===tgt&&x.action===action&&!x.secondary);

test(${js(`${b.name}: registered as an S+ extra and resolvable by key / slug`)},()=>{
  assert.ok(SPLUS_EXTRA_BY_ID.hero_splus_${key});
  for(const alias of ${js([key, ...(slug.replace(/-/g, '_') === key ? [slug] : []), `hero_splus_${key}`])})assert.equal(resolveSplusExtraId(alias),'hero_splus_${key}',alias);
});

test(${js(`${b.name} basic: ${hb} hit(s), ${areaB ? 'every enemy' : 'one target'}`)},()=>{
  const e=make([H('${key}',1,0),H('a',2,0),H('b',2,1)]);
  e.act('1:${key}','basic','2:a');
  assert.equal(hits(e,'1:${key}','2:a','basic').length,${hb});
  assert.equal(hits(e,'1:${key}','2:b','basic').length,${areaB ? hb : 0});
});

test(${js(`${b.name} ultimate: ${hu} hit(s), ${areaU ? 'every enemy' : 'one target'}`)},()=>{
  const e=make([H('${key}',1,0),H('a',2,0),H('b',2,1)]);
  e.act('1:${key}','ultimate','2:a');
  assert.equal(hits(e,'1:${key}','2:a','ultimate').length,${hu});
  assert.equal(hits(e,'1:${key}','2:b','ultimate').length,${areaU ? hu : 0});
});
${effectTests(b)}`;
}

// ---- brief effects -> registry spec + one generated test per declared effect --------------------------------
/** The AUTHORED_EFFECTS entry for this brief, or null when the brief declares no effects. */
export function effectsSpec(b) {
  const spec = {};
  for (const slot of ['passive', 'basic', 'ultimate']) if (b.kit?.[slot]?.effects?.length) spec[slot] = { effects: b.kit[slot].effects };
  return Object.keys(spec).length ? spec : null;
}

const defaultWho = fx => (['heal', 'shield', 'energy', 'cleanse', 'stack'].includes(fx.do) ? 'self' : 'target');

/**
 * One node:test per declared effect, driven through the real engine (rng 0, so every `chance` lands).
 * The owner's brief becomes executable proof: an effect that silently does nothing fails its own test.
 */
export function effectTests(b) {
  const spec = effectsSpec(b);
  if (!spec) return '';
  const key = b.key, HERO = `1:${key}`;
  const ids = { self: HERO, allies: '1:ally', lowestAlly: '1:ally', enemies: '2:b' };
  const slotOf = id => ({ [HERO]: 'HERO', '1:ally': 'ALLY', '2:a': 'A', '2:b': 'B' })[id];
  const out = [`
// ---- brief effects (generated): every declared effect must actually happen in the engine ----
const make0=units=>{const e=createSplusCombat({units,rng:()=>0});e.start();return e;};
const U=(o={})=>[H('${key}',1,0,o.HERO),H('ally',1,1,o.ALLY),H('a',2,0,o.A),H('b',2,1,o.B)];
`];
  const emit = (label, setup, pre, trigger, asserts) => out.push(`test(${js(`${b.name} effect: ${label}`)},()=>{
  const e=make0(U(${js(setup)}));
${pre.map(l => '  ' + l).join('\n')}${pre.length ? '\n' : ''}  ${trigger}
${asserts.map(l => '  ' + l).join('\n')}
});
`);

  const check = (fx, R) => {
    switch (fx.do) {
      case 'status': return [`assert.ok(e.hasStatus('${R}','${fx.status}'),'${fx.status} on ${R}');`];
      case 'heal': return [`assert.ok(e.events.some(x=>x.type==='heal'&&x.targetId==='${R}'&&x.amount>0),'healed ${R}');`];
      case 'shield': return [`assert.ok(e.events.some(x=>x.type==='shield'&&x.targetId==='${R}'&&x.amount>0),'shield on ${R}');`];
      case 'energy': return [`assert.ok(e.events.some(x=>x.type==='energy'&&x.reason==='authored-fx'&&x.targetId==='${R}'),'energy to ${R}');`];
      case 'cleanse': return [`assert.equal(e.hasStatus('${R}','speedDown'),false,'debuff cleansed from ${R}');`];
      case 'execute': return [`assert.equal(e.unit('2:a').hp,0,'executed under ${fx.belowHp * 100}% HP');`];
      case 'damage': return [`assert.ok(e.events.some(x=>x.type==='damage'&&x.sourceId==='${HERO}'&&x.targetId==='${R}'&&x.secondary&&x.amount>0),'bonus damage on ${R}');`];
      case 'stack': return [`assert.ok((e.unit('${HERO}').splus.memory.fx?.${fx.name}||0)>=1,'stack ${fx.name}');`];
    }
    return [];
  };

  const one = (label, fx, trigger, other, baseSetup = {}) => {
    const who = fx.who || defaultWho(fx);
    const R = who === 'target' ? other : ids[who];
    if (!R && fx.do !== 'stack') return;   // e.g. an effect aimed at the (dead) victim of a kill: nothing to observe
    const setup = { ...baseSetup }, pre = [];
    const rs = slotOf(R);
    if (who === 'lowestAlly') setup.ALLY = { ...(setup.ALLY || {}), hp: 4e5 };   // ties go to the lower slot (the hero)
    if (fx.do === 'heal' && rs) setup[rs] = { ...(setup[rs] || {}), hp: 4e5 };
    if (fx.do === 'cleanse') pre.push(`e.addStatus('2:b','${R}',{type:'speedDown',power:.1,turns:3});`);
    if (fx.do === 'execute') setup.A = { ...(setup.A || {}), hp: Math.round(1e6 * (fx.belowHp - 0.05)) };
    emit(label, setup, pre, trigger, check(fx, R));
  };

  for (const kind of ['basic', 'ultimate']) (spec[kind]?.effects || []).forEach((fx, i) =>
    one(`${kind} #${i + 1} ${fx.do} ${fx.status || fx.name || ''} -> ${fx.who || defaultWho(fx)}`, fx, `e.act('${HERO}','${kind}','2:a');`, '2:a'));

  const passive = spec.passive?.effects || [];
  passive.forEach((fx, i) => {
    const label = `passive #${i + 1} ${fx.when} ${fx.do || ''} ${fx.status || fx.stat || fx.name || ''}`.replace(/\s+/g, ' ').trim();
    switch (fx.when) {
      case 'immune': {
        const list = Array.isArray(fx.status) ? fx.status : [fx.status];
        emit(label, {}, [], `const blocked=${js(list)}.map(type=>e.addStatus('2:a','${HERO}',{type,power:.1,turns:2}));`,
          [`assert.deepEqual(blocked,${js(list.map(() => null))},'immune to ${list.join(', ')}');`]);
        break;
      }
      case 'kill': one(label, fx, `e.damage('${HERO}','2:a',{multiplier:1,forceHit:true});`, null, { A: { hp: 1 } }); break;
      case 'hit': one(label, fx, `e.damage('${HERO}','2:a',{multiplier:1,forceHit:true,action:'${fx.action || 'basic'}'});`, '2:a'); break;
      case 'receive': one(label, fx, `e.damage('2:a','${HERO}',{multiplier:1,forceHit:true});`, '2:a'); break;
      case 'roundStart': one(label, fx, `e.beginRound(2);`, null); break;
    }
  });

  // Always-on stats, all together: every per-stack counter is set to 2, so the expected total is exact.
  const always = passive.filter(fx => fx.when === 'always');
  if (always.length) {
    const want = {};
    for (const fx of always) want[fx.stat] = (want[fx.stat] || 0) + fx.value * (fx.perStack ? 2 : 1);
    const counters = Object.fromEntries(always.filter(fx => fx.perStack).map(fx => [fx.perStack, 2]));
    emit('passive always-on stats', {}, [`e.unit('${HERO}').splus.memory.fx=${js(counters)};`], `const m=e.modifiers('${HERO}');`,
      Object.entries(want).map(([stat, v]) => `assert.ok(Math.abs(m.${stat}-(${v}))<1e-9,'${stat} = ${v}');`));
  }
  return out.join('\n');
}
