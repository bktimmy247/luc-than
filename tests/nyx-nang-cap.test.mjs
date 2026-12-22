// NYX nâng cấp (owner 19/12/2026): "NYX là tướng đánh đơn 100% atk chí mạng, hạ gục tướng đầu tiên sẽ liên kích tướng
// tiếp theo bằng 200% chí mạng", "giữ 3 nhát chém đó", "đánh đơn cũng 100% chí mạng", "có 50% xác xuất đánh thêm lần
// nữa" (anh chọn: "Đánh thường"), "atk hay ulti kết liễu địch sẽ liên kích sang tướng khác", then "sửa lại truy kích ko
// phải liên kích tức là nhân vật trở lại vị trí rồi mới lại lao lên địch đánh tiếp".
// Covers: every strike crits, the basic's 50% extra slash, the three ultimate slashes, the 200% chain on a kill (and
// again on the next kill; owner 21/12/2026 "Cách 3": basic and extra at 60%, chain at 100%, every strike still crits), the browser copy of the engine matching src, the hero.json staging blocks (own frames,
// own cues, no white) and the runtime that stages the follow-ups.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {NYX_HERO,NYX_KIT} from '../src/domain/hero/nyx.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const hero=JSON.parse(read('assets/characters/nyx/hero.json')),meta=JSON.parse(read('assets/characters/nyx/runtime-meta.json'));
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,evasion:0,statuses:[],...extra});
const make=(units,r=.9)=>{const e=createSplusCombat({units,rng:typeof r==='function'?r:()=>r});e.start();return e;};
const dmg=(e,from=0)=>e.events.slice(from).filter(x=>x.type==='damage'&&x.sourceId==='1:nyx'&&!x.secondary);
const base=(()=>{const e=make([H('nyx'),H('a',2,0)]);e.damage('1:nyx','2:a',{multiplier:1,action:'basic',type:'elemental',forceHit:true});return dmg(e)[0].amount;})();

test('NYX basic: always a crit, one strike when the 50% roll misses',()=>{
  const e=make([H('nyx'),H('a',2,0)],.9);
  e.act('1:nyx','basic','2:a');
  const d=dmg(e);
  assert.equal(d.length,1);
  assert.equal(d[0].critical,true,'guaranteed crit');
  assert.equal(e.events.filter(x=>x.type==='nyxExtra').length,0);
});

test('NYX basic: 50% roll hits -> a second 60% crit strike on the same foe',()=>{
  const e=make([H('nyx'),H('a',2,0)],.3);
  e.act('1:nyx','basic','2:a');
  const d=dmg(e);
  assert.equal(d.length,2,'struck twice');
  assert.ok(d.every(x=>x.critical&&x.targetId==='2:a'));
  assert.equal(e.events.filter(x=>x.type==='nyxExtra').length,1);
  assert.ok(Math.abs(d[1].amount/d[0].amount-1)<0.08,'the extra strike hits as hard as the basic');
  assert.ok(Math.abs(d[0].amount/base/1.5-.6)<0.06,'60% ATK crit (owner 21/12: Cách 3)');
});

test('NYX extra strike: the roll is exactly 50% and only on the basic',()=>{
  const roll=site=>site==='splus.nyx-extra'?.5:.9;
  const e=make([H('nyx'),H('a',2,0)],roll);e.act('1:nyx','basic','2:a');
  assert.equal(dmg(e).length,1,'0.5 is a miss (rng < 0.5 strikes again)');
  const u=make([H('nyx'),H('a',2,0)],.0);u.act('1:nyx','ultimate','2:a');
  assert.equal(u.events.filter(x=>x.type==='nyxExtra').length,0,'the ultimate never rolls the extra strike');
});

test('NYX ultimate: three slashes, all crits, 25/30/45 of the single-target power, crits included in the total',()=>{
  for(const foes of [1,3,6]){
    const units=[H('nyx')];for(let i=0;i<foes;i++)units.push(H('a'+i,2,i));
    const e=make(units,.9);e.act('1:nyx','ultimate','2:a0');
    const d=dmg(e);
    assert.equal(d.length,3,foes+' foes: three hits');
    assert.ok(d.every(x=>x.critical&&x.targetId==='2:a0'),'every slash crits, one target');
    const total=d.reduce((v,x)=>v+x.amount,0)/base,want=Math.max(3.1,2*foes); // crits included (owner 20/12: "Giảm ulti Nyx về 1200%")
    assert.ok(Math.abs(total-want)<0.08,`${foes} foes: ${total.toFixed(2)} vs ${want}`);
    assert.ok(d[0].amount<d[1].amount&&d[1].amount<d[2].amount,'each slash heavier, the burst biggest');
  }
});

test('NYX chain: a kill sends a 100% crit to her next target; a chain kill chains again',()=>{
  // a (slot 0, low) dies to the ultimate, b (lowest left) dies to the first chain, c takes the second chain.
  const e=make([H('nyx'),H('a',2,0,{hp:100}),H('b',2,1,{hp:200,maxHp:1e6}),H('c',2,3,{hp:5e5})],.9);
  e.act('1:nyx','ultimate');
  const chains=e.events.filter(x=>x.type==='nyxChain').map(x=>x.targetId);
  assert.deepEqual(chains,['2:b','2:c']);
  const onC=dmg(e).filter(x=>x.targetId==='2:c');
  assert.equal(onC.length,1);assert.equal(onC[0].critical,true);
  assert.ok(Math.abs(onC[0].amount/base/1.5-1)<0.08,'100% ATK crit (owner 21/12: Cách 3)');
  assert.ok(e.unit('2:c').hp>0,'c survives, so the chain stops');
});

test('NYX chain from the basic follows her basic target rule (back line first); no kill, no chain',()=>{
  const e=make([H('nyx'),H('f',2,0,{hp:900e3}),H('b1',2,3,{hp:50}),H('b2',2,4,{hp:600e3})],.9);
  e.act('1:nyx','basic');
  assert.deepEqual(e.events.filter(x=>x.type==='nyxChain').map(x=>x.targetId),['2:b2'],'next back-line foe, not the front one');
  const n=make([H('nyx'),H('a',2,0)],.9);n.act('1:nyx','basic','2:a');
  assert.equal(n.events.filter(x=>x.type==='nyxChain').length,0);
});

test('NYX chain: an extra strike that kills chains too, and the last foe ends the queue',()=>{
  // a survives hit 1 (hp tuned to one crit), dies to the extra strike, then the chain kills b; nothing left.
  const probe=make([H('nyx'),H('a',2,0)],.3);probe.act('1:nyx','basic','2:a');const one=dmg(probe)[0].amount;
  const e=make([H('nyx'),H('a',2,3,{hp:one+5}),H('b',2,4,{hp:10,maxHp:20})],.3);
  e.act('1:nyx','basic','2:a');
  assert.equal(e.events.filter(x=>x.type==='nyxExtra').length,1);
  assert.deepEqual(e.events.filter(x=>x.type==='nyxChain').map(x=>x.targetId),['2:b']);
  assert.ok(e.units.filter(u=>u.team===2).every(u=>u.hp<=0));
});

test('NYX: the game page runs the same engine rules (folded browser copy)',()=>{
  const html=read('src/ui/folded/splus-runtime-v1-head.html');
  const script=html.match(/<script id="splus42-runtime-v1">([\s\S]*?)<\/script>/)[1],context=vm.createContext({});vm.runInContext(script,context);
  const kit=/nyx:\{basic:\{[^}]*\},ultimate:\{[^}]*\}\}/,src=read('src/domain/combat/splus-mechanics.mjs');
  assert.equal(kit.exec(html)?.[0],kit.exec(src)?.[0]);
  const rule=t=>t.slice(t.indexOf('nyx(actor,target,cast,index){'),t.indexOf('tinh_mac(actor,target,cast,index){'));
  assert.equal(rule(html),rule(src));
  for(const [act,r,units] of [
    ['ultimate',.9,[H('nyx'),H('a',2,0,{hp:100}),H('b',2,1,{hp:200}),H('c',2,3,{hp:5e5})]],
    ['basic',.3,[H('nyx'),H('a',2,3,{hp:50}),H('b',2,4,{hp:6e5})]],
    ['basic',.3,[H('nyx'),H('a',2,0),H('b',2,1)]]]){
    const a=createSplusCombat({units:structuredClone(units),rng:()=>r}),b=context.SPLUS42.create({units:structuredClone(units),rng:()=>r});
    a.start();b.start();a.act('1:nyx',act);b.act('1:nyx',act);
    assert.equal(JSON.stringify(b.events),JSON.stringify(a.events),act+' events identical');
    assert.equal(typeof b.nextAuthoredFollowUp,'function');assert.equal(typeof b.resolveAuthoredFollowUp,'function');
  }
});

test('NYX deferred cast (battle path): follow-ups wait for the runtime and resolve one at a time',()=>{
  const e=make([H('nyx'),H('a',2,0,{hp:100}),H('b',2,1,{hp:5e5})],.9);
  const cast=e.act('1:nyx','ultimate','2:a',{deferAuthored:true});
  assert.equal(cast.ok,true);
  for(let i=0;i<3;i++)e.resolveAuthoredImpact('1:nyx',cast.castId,'2:a',i);
  const f=e.nextAuthoredFollowUp('1:nyx',cast.castId);
  assert.deepEqual({type:f.type,targetId:f.targetId},{type:'chain',targetId:'2:b'});
  assert.equal(dmg(e).filter(x=>x.targetId==='2:b').length,0,'nothing lands before the runtime strikes');
  assert.equal(e.resolveAuthoredFollowUp('1:nyx',cast.castId).ok,true);
  assert.equal(dmg(e).filter(x=>x.targetId==='2:b').length,1);
  assert.equal(e.nextAuthoredFollowUp('1:nyx',cast.castId),null);
  assert.equal(e.finishAuthoredCast('1:nyx',cast.castId),true);
});

test('NYX kit text: every screen says the new rules (hero.json, catalog, host data, browser copy)',()=>{
  const basic=hero.kit.basic.desc,ult=hero.kit.ultimate.desc;
  assert.match(basic,/luôn chí mạng/);assert.match(basic,/50%/);assert.match(basic,/truy kích, về vị trí rồi lao lên/);assert.match(basic,/60% Công/);assert.match(basic,/100% Công chí mạng/);assert.doesNotMatch(basic+ult,/200% Công chí mạng/);
  assert.match(ult,/3 nhát/);assert.match(ult,/chí mạng/);assert.match(ult,/truy kích, về vị trí rồi lao lên/);assert.doesNotMatch(basic+ult,/liên kích/);assert.doesNotMatch(ult,/310% Công\./);
  assert.equal(NYX_HERO.actions.basic.description,basic);assert.equal(NYX_HERO.actions.ultimate.description,ult);
  assert.equal(NYX_KIT.ultimate.hits,3);
  for(const f of ['index.html','src/ui/folded/splus-runtime-v1-head.html']){const t=read(f);assert.ok(t.includes(basic)&&t.includes(ult),f);assert.ok(!t.includes('30% tỉ lệ chém thêm 1 nhát vuốt trái'),f+' old basic text gone');}
});

const white=hex=>{const v=String(hex).replace('#','');const c=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16));return c.every(x=>x>=225);};
test('NYX hero.json: the three hits sit on her painted slashes and every colour is hers, never white',()=>{
  const u=hero.battle.actions.ultimate,b=hero.battle.actions.basic,clip=meta.clips.ultimate;
  const starts=[0];for(const d of clip.frameDurationsMs)starts.push(starts.at(-1)+d);
  const frameAt=t=>starts.findIndex((s,i)=>t>=s&&t<starts[i+1]);
  assert.deepEqual(u.hits.map(frameAt),[7,11,13],'X slash, slash, thrust burst');
  assert.ok(u.release<=u.hits[0]);
  assert.equal(u.cinematic.feel.hit,2);assert.equal(u.cinematic.impact.hit,2);
  assert.equal(u.cinematic.slowmo.at,u.hits[2]);
  for(const c of [u.cinematic.impact.flashColor,u.cinematic.wash.color,u.cinematic.laps.color,u.cinematic.feel.scorch.glow,b.cinematic.feel.victim.color])assert.ok(!white(c),c+' is not white');
  assert.ok(u.cinematic.wash.full-u.cinematic.wash.from>=400,'the wash fades in, no pop');
  const cues=new Set(Object.keys(hero.sfx));
  for(const s of [...u.sfx,...b.sfx,{cue:u.cinematic.laps.cue}])assert.ok(cues.has(s.cue),s.cue+' is her own cue');
  for(const [kind,fu] of [['basic',b.followUp],['ultimate',u.followUp]])for(const [type,c] of Object.entries(fu)){
    if(type==='source')continue;
    const n=meta.clips[hero.battle.actions[kind].clip].frames;
    assert.ok(c.frames[0]<=c.strike&&c.strike<=c.frames[1]&&c.frames[1]<n,`${kind}.${type} frames inside the clip`);
    for(const s of c.cues)assert.ok(cues.has(s.cue),`${kind}.${type} ${s.cue} is her own cue`);
    assert.ok(c.label&&c.ms>0);
    if(type==='chain'){assert.equal(c.label,'TRUY KÍCH');assert.ok(c.dashMs>0&&c.returnMs>0&&c.dashFrames[1]<n,`${kind}.chain runs home then dashes`);}
  }
  assert.deepEqual(Object.keys(b.followUp).filter(k=>k!=='source').sort(),['chain','extra']);
  assert.deepEqual(Object.keys(u.followUp).filter(k=>k!=='source'),['chain'],'the ultimate only chains (the extra slash is the basic\'s)');
  assert.ok(read('battle.html').includes(JSON.stringify(u.followUp)),'battle.html resynced');
});

// ---- runtime staging (src/runtime/authored-hero.js) ----
const runtime=read('src/runtime/authored-hero.js');
function stage(queue){
  let clock=0;const knocks=[],floaters=[],resolved=[],ghosts=[];
  const units=new Map([['1:nyx',{id:'1:nyx',x:300,y:500,team:'ally'}],['2:a',{id:'2:a',x:1000,y:500,team:'enemy',hp:1}],['2:b',{id:'2:b',x:1200,y:340,team:'enemy',hp:1}]]);
  const context=vm.createContext({window:{},innerWidth:1280,Map,Set,Math,Number,String,Promise,Array,Object,JSON,TEAM_ENEMY:'enemy',state:{battleId:1,speed:1,sound:false},AUTHORED_HEROES:{},
    performance:{now:()=>clock},requestAnimationFrame:()=>0,document:{querySelector:()=>null},REDUCED_MOTION:false,
    battleCharacterBody:u=>({height:135,footY:u.y,centerX:u.x}),__hvIsSkipping:()=>false,
    sleepVisualMilliseconds:async ms=>{clock+=ms;return true;},getUnit:id=>units.get(id),updateTeamCounters:()=>{},splusStateView:()=>{},
    addFloater:(u,t)=>floaters.push([u.id,t]),authoredScale:()=>1});
  vm.runInContext(runtime,context);
  context.authoredPushGhost=(u,g)=>ghosts.push(g);
  const path=[];
  context.tweenUnit=async(u,x,y)=>{u.x=x;u.y=y;path.push(['home',x,y]);return true;};
  context.authoredDashTween=async(u,to)=>{u.x=to.x;u.y=to.y;path.push(['dash',to.x,to.y]);return true;};
  const e={nextAuthoredFollowUp:()=>queue[0]||null,resolveAuthoredFollowUp:()=>{const f=queue.shift();resolved.push(f);return {ok:true,type:f.type,targetId:f.targetId};}};
  const actor=units.get('1:nyx');
  context.authoredMotions.set(actor.id,{kind:'basic'});
  return {context,e,actor,units,resolved,floaters,ghosts,path,clock:()=>clock};
}
test('runtime: an extra slash replays her frames on the spot; truy kích goes home first, then dashes onto the next foe',async()=>{
  const s=stage([{type:'extra',targetId:'2:a'},{type:'chain',targetId:'2:b'}]);
  s.actor.x=930;s.actor.y=500;
  const info={actor:s.actor,def:{col:'#b44fd6',clips:{basic:{frames:18}}},spec:{clip:'basic',followUp:hero.battle.actions.basic.followUp},battleId:1,abort:{signal:null},followHome:{x:300,y:500}};
  const r=await s.context.authoredRunFollowUps(info,{castId:'c'},s.e,()=>true);
  assert.equal(r.moved,true);
  assert.deepEqual(s.resolved.map(f=>f.type),['extra','chain'],'both strikes resolved in order');
  const b=s.units.get('2:b');
  assert.deepEqual(s.path.map(p=>p[0]),['home','dash'],'back to her square, then the dash');
  assert.deepEqual(s.path[0].slice(1),[300,500]);
  assert.ok(Math.abs(s.actor.x-(b.x-135*.45))<1&&s.actor.y===b.y,'she lands beside the chased foe');
  assert.deepEqual(s.floaters.map(f=>f[1]),['ĐÁNH THÊM','TRUY KÍCH']);
  assert.equal(s.ghosts.length,0,'no blink: she runs, she does not teleport');
  const m=s.context.authoredMotions.get('1:nyx');assert.ok(m.follow,'the body is on the follow-up frames');
  assert.equal(m.followActive,false,'released once the follow-ups are done');
});
test('runtime: follow-up frames run a..b over ms, hold b, then hand back to the action clock',()=>{
  const s=stage([]);
  const m={follow:{at:100,from:6,to:9,ms:400,hold:100}};
  assert.equal(s.context.authoredFollowFrame(m,99),-1);
  assert.equal(s.context.authoredFollowFrame(m,100),6);
  assert.equal(s.context.authoredFollowFrame(m,250),7);
  assert.equal(s.context.authoredFollowFrame(m,499),9);
  assert.equal(s.context.authoredFollowFrame(m,550),9);
  assert.equal(s.context.authoredFollowFrame(m,600),-1);
  assert.equal(s.context.authoredMotionExpired({duration:10,kind:'basic',follow:{at:0,ms:1e9,hold:0}},20),false,'not dropped mid follow-up');
  assert.equal(s.context.authoredMotionExpired({duration:10,kind:'basic',followActive:true},20),false,'not dropped between follow-up strikes (running home, dashing out)');
  assert.equal(s.context.authoredMotionExpired({duration:10,kind:'basic'},20),true,'other motions expire as before');
});
test('runtime: skipping resolves every follow-up at once with no staging; heroes without followUp never reach it',async()=>{
  // (truy kích also has no movement under skip)
  const s=stage([{type:'chain',targetId:'2:b'},{type:'chain',targetId:'2:a'}]);
  s.context.__hvIsSkipping=()=>true;
  const info={actor:s.actor,def:{col:'#b44fd6',clips:{}},spec:{clip:'basic',followUp:hero.battle.actions.basic.followUp},battleId:1,abort:{}};
  const r=await s.context.authoredRunFollowUps(info,{castId:'c'},s.e,()=>true);
  assert.equal(s.resolved.length,2);assert.equal(r.moved,false);assert.equal(s.floaters.length,0);assert.equal(s.clock(),0);assert.equal(s.path.length,0);
  assert.equal((await s.context.authoredRunFollowUps({...info,spec:{}},{castId:'c'},s.e,()=>true)).moved,false);
  assert.match(runtime,/if\(spec\.followUp\)\{\n\s+info\.followHome=homeSlot\|\|\(info\.blink&&info\.blink\.origin\)\|\|null;\n\s+const fu=await authoredRunFollowUps\(info,cast,e,current\);if\(fu===false\)return;/);
});
