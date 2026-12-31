// Owner 22/12/2026 ("khiên của họ làm rất hay và đúng kiểu e hãy học họ để tuỳ biến cho khiên các tướng của mình! trừ khiên
// Thổ A và Đình Lôi a đã ưng và duyệt"): every tank or support shield except Thổ A's and Đình Lôi's is glass, a bubble round
// each guarded hero or a crescent in front of a self-guarding tank (src/runtime/hero-shields.js, art from
// scripts/hero/build-hero-shields.py).
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync,existsSync} from 'node:fs';
import sharp from 'sharp';
const src=readFileSync('src/runtime/hero-shields.js','utf8'),battle=readFileSync('battle.html','utf8');
const art=JSON.parse(readFileSync('assets/vfx/hero-shields/shields.json','utf8'));
const LOOKS={'thiet-thi':'arc','da-diep':'arc','be-an':'bubble','ong-pho':'bubble','huong-hoa':'bubble','thach-thai-mau':'bubble',
 'thach-dien-phat-tu':'bubble','dao-ngau':'bubble','van-tuong':'bubble'};
// Quy Giáp's shells are a share of each blow, not an amount of glass: they have their own life (the last test)
const ART_LOOKS={...LOOKS,'quy-giap':'arc','bu-nhin':'arc'};

function load({reduced=false}={}){
 let draws=0,depth=0,maxDepth=0;const log=[];
 const ctx=new Proxy({},{get(t,k){
   if(k==='drawImage')return (...a)=>{draws++;assert.ok(a.slice(1).every(Number.isFinite),'finite drawImage args');assert.ok(t.globalAlpha>0&&t.globalAlpha<=1,'alpha in (0,1]');log.push(a.slice(1,3));};
   if(k==='save')return ()=>{depth++;maxDepth=Math.max(maxDepth,depth);};
   if(k==='restore')return ()=>{depth--;assert.ok(depth>=0,'balanced save/restore');};
   return typeof k==='string'&&!(k in t)?()=>{}:t[k];},set(t,k,v){t[k]=v;return true;}});
 const units=[];const sb={state:{battleId:1,ultimateFocus:null},units,TEAM_ENEMY:'enemy',REDUCED_MOTION:reduced,
  getUnit:id=>units.find(u=>u.id===id)||null,battleCharacterBody:u=>({height:160,centerX:u.x,footY:u.y}),
  window:{__HV_NATIVE_ATLAS_CACHE:{ensure:()=>({complete:true,naturalWidth:8})}},Math,__T:0};
 sb.performance={now:()=>sb.__T};
 vm.createContext(sb);vm.runInContext(src+';this.S=heroShields;this.B=drawHeroShieldBack;this.F=drawHeroShieldFront;',sb);
 return {sb,ctx,units,get draws(){return draws;},get depth(){return depth;},log};
}
const paint=(L,u,t)=>{L.sb.__T=t;L.sb.B(L.ctx,u,t);L.sb.F(L.ctx,u,t);};

test('the clip table in the runtime is the baked shields.json, every atlas it names is committed, and Thổ A and Đình Lôi keep their own shields',()=>{
 const m=src.match(/const HERO_SHIELD_ART=(\{.*\});\n/);assert.ok(m);assert.deepEqual(JSON.parse(m[1]),art);
 assert.deepEqual(Object.keys(art).sort(),Object.keys(ART_LOOKS).sort());
 for(const [look,a] of Object.entries(art)){
  assert.equal(a.form,ART_LOOKS[look],look);
  const keys=a.form==='bubble'?['front','back','hit','crack','break','mote']:['front','hit','crack','break','mote'];
  assert.deepEqual(Object.keys(a.clips).sort(),keys.sort(),look);
  for(const c of Object.values(a.clips)){assert.ok(existsSync('assets/vfx/hero-shields/'+look+'/'+c.file),c.file);assert.match(c.file,/^hs-[a-z]+-[0-9a-f]{8}\.webp$/);
   assert.ok(c.frames>=1&&c.frames<=c.cols*c.rows);}
 }
 assert.doesNotMatch(src,/tho_a|dinh_loi|'tho-a'|'dinh-loi'/,'Thổ A and Đình Lôi are not touched');
});

test('the runtime ships verbatim inside battle.html: back wall before the hero, glass right after, inside the back-to-front roster loop',()=>{
 assert.ok(battle.includes(src));
 const r=battle.indexOf('function render(time)');
 assert.ok(battle.indexOf('drawHeroShieldBack(ctx, unit, time); drawUnit(ctx, unit, time); drawHeroShieldFront(ctx, unit, time);',r)>r);
 assert.doesNotMatch(battle,/drawBattleTankShield|BATTLE_TANK_ARMOR/,'the old shield objects are gone');
 // painted source-over only, no filters or blurs at run time (owner 17/12/2026: never white)
 assert.doesNotMatch(src,/'lighter'|"lighter"|filter\s*=|shadowBlur|#fff\b|#ffffff|255,\s*255,\s*255/i);
});

test('every baked cell is coloured glass: no near-white pixel, alpha capped',async()=>{
 for(const [look,a] of Object.entries(art))for(const [key,c] of Object.entries(a.clips)){
  const {data,info}=await sharp('assets/vfx/hero-shields/'+look+'/'+c.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let white=0,opaque=0;
  for(let i=0;i<data.length;i+=4){const A=data[i+3];if(A<24)continue;if(A>235)opaque++;
   const mx=Math.max(data[i],data[i+1],data[i+2]),mn=Math.min(data[i],data[i+1],data[i+2]);if(mx>240&&mn>215)white++;}
  assert.equal(white,0,`${look}/${key}: near-white pixels`);
  assert.ok(opaque<info.width*info.height*.002,`${look}/${key}: glass, not paint`);
 }
});

test('which hero guards the unit comes from the live status; Bé An on herself keeps her own water shield; Ông Phở is his broth guard',()=>{
 const L=load();const S=L.sb.S;
 const mk=(id,src,type='shieldLayer',extra={})=>({type,sourceId:src+'-unit',sourceHeroId:'hero_splus_'+src,...extra});
 assert.equal(S.liveShield({id:'a',hp:1,statuses:[mk('a','thach_thai_mau','shieldLayer',{shieldRemaining:200})]}).look,'thach-thai-mau');
 assert.equal(S.liveShield({id:'a',hp:1,statuses:[mk('a','tho_a','shieldLayer',{shieldRemaining:200})]}),null,'Thổ A keeps his own');
 assert.equal(S.liveShield({id:'a',hp:1,statuses:[{type:'shieldLayer',sourceId:'dl',sourceHeroId:'dinh_loi',shieldRemaining:9}]}),null,'Đình Lôi keeps his own');
 assert.equal(S.liveShield({id:'b',hp:1,statuses:[{type:'shieldLayer',sourceId:'b',sourceHeroId:'hero_splus_be_an',shieldRemaining:90}]}),null);
 assert.equal(S.liveShield({id:'c',hp:1,statuses:[{type:'shieldLayer',sourceId:'b',sourceHeroId:'hero_splus_be_an',shieldRemaining:90}]}).look,'be-an');
 assert.equal(S.liveShield({id:'d',hp:1,shield:300,statuses:[{type:'guard',turns:2,sourceId:'p',sourceHeroId:'ong_hang_pho'}]}).look,'ong-pho');
 assert.equal(S.liveShield({id:'d',hp:1,shield:0,statuses:[{type:'guard',turns:2,sourceId:'p',sourceHeroId:'ong_hang_pho'}]}),null,'a spent guard shows nothing');
 assert.equal(S.liveShield({id:'e',hp:1,statuses:[{type:'shieldLayer',sourceId:'x',sourceHeroId:'dao-ngau-tuong-quan',shieldRemaining:5}]}).look,'dao-ngau');
 assert.equal(S.liveShield({id:'f',hp:1,statuses:[{type:'shieldLayer',sourceId:'x',sourceHeroId:'van_tuong_son_nhan',shieldRemaining:0}]}),null,'an empty layer shows nothing');
});

for(const [look,form] of Object.entries(LOOKS)){
 test(`${look}: raised, struck, cracked and broken in one life; a run-out shield fades; nothing is left after`,()=>{
  const L=load();const S=L.sb.S;const heroId={'thiet-thi':'thiet_thi_ma_quan','da-diep':'da_diep','be-an':'be_an','ong-pho':'ong_hang_pho','huong-hoa':'huong_hoa_vo_dau_tang',
   'thach-thai-mau':'thach_thai_mau','thach-dien-phat-tu':'thach_dien_phat_tu','dao-ngau':'dao_ngau_tuong_quan','van-tuong':'van_tuong_son_nhan'}[look];
  const layer={type:'shieldLayer',sourceId:'src',sourceHeroId:'hero_splus_'+heroId,shieldRemaining:1000};
  const u={id:'u',x:500,y:600,hp:100,team:'player',statuses:[layer]},foe={id:'f',x:1100,y:600,hp:100,team:'enemy',statuses:[{...layer,shieldRemaining:400}]};
  L.units.push(u,foe);
  const phases=[];let t=1000;
  const step=ms=>{for(let i=0;i<ms;i+=16){t+=16;paint(L,u,t);paint(L,foe,t);const p=L.sb.window.__HV_HERO_SHIELDS||[];phases.push(...p.filter(x=>x.id==='u').map(x=>x.phase));}};
  step(800);assert.ok(phases.includes('appear')&&phases.includes('idle'));
  layer.shieldRemaining=700;step(300);assert.ok(phases.includes('hit'),'a hit shows');
  layer.shieldRemaining=200;step(300);assert.ok(phases.includes('crack'),'nearly spent it cracks');
  u.statuses=[];step(40);assert.equal(S.states.get('u').gone.kind,'break','struck to nothing it breaks');
  step(900);assert.ok(phases.includes('break'));assert.equal(S.states.has('u'),false,'nothing left after it broke');
  // a frame where the round's status list misses the shield does not raise it anew
  const keep={...layer,shieldRemaining:400};foe.statuses=[];t+=16;paint(L,foe,t);foe.statuses=[keep];t+=16;paint(L,foe,t);
  assert.equal(S.states.get('f').gone,null);assert.ok(S.states.get('f').shownAt<t-500,'still the same shield');
  // the foe's shield runs out without a hit: it fades
  foe.statuses=[];t+=16;paint(L,foe,t);assert.equal(S.states.get('f').gone.kind,'fade');step(900);assert.equal(S.states.has('f'),false);
  assert.equal(L.depth,0);assert.ok(L.draws>0);
  if(form==='arc')assert.ok(!phases.includes('back'));
 });
}

test('hidden while its hero is away from its slot, gone with a dead hero, and forgotten once its hero is no longer painted',()=>{
 const L=load();const S=L.sb.S;let away=false;L.sb.window.authoredShieldShownAtIdleSlot=()=>!away;
 const u={id:'u',x:500,y:600,hp:100,team:'player',statuses:[{type:'shieldLayer',sourceId:'s',sourceHeroId:'hero_splus_be_an',shieldRemaining:500}]};L.units.push(u);
 paint(L,u,1000);paint(L,u,1300);const before=L.draws;assert.ok(before>0);
 // a short hide only dips the glass: it is not raised again
 away=true;paint(L,u,1316);paint(L,u,1416);away=false;paint(L,u,1432);assert.equal(S.states.get('u').shownAt,1000,'a short hide keeps it up');
 // away from its slot for longer: it fades out, nothing is painted, and it is raised anew when back
 away=true;for(let t=1448;t<=2200;t+=16)paint(L,u,t);const gone=L.draws;paint(L,u,2216);assert.equal(L.draws,gone,'nothing painted while away');
 away=false;paint(L,u,2232);assert.equal(S.states.get('u').shownAt,2232,'raised again when it is back on its slot');
 u.hp=0;paint(L,u,2248);assert.equal(S.states.has('u'),false);
 u.hp=10;paint(L,u,2264);L.sb.state.battleId=2;paint(L,u,2280);assert.equal(S.states.get('u').shownAt,2264,'a battle id change alone does not raise it again');
 // a hero no longer painted is forgotten
 paint(L,{id:'other',x:1,y:1,hp:1,statuses:[]},6000);assert.equal(S.states.has('u'),false);
});

test('a jump of the battle clock (a new round, a pause) does not make the shields vanish and be raised again',()=>{
 const L=load();const S=L.sb.S;const u={id:'u',x:500,y:600,hp:100,team:'player',statuses:[{type:'shieldLayer',sourceId:'s',sourceHeroId:'hero_splus_thach_thai_mau',shieldRemaining:500}]};
 L.units.push(u);for(let t=1000;t<=1800;t+=16)paint(L,u,t);const up=S.states.get('u').shownAt;
 // the roster hands a battle time that jumped back, while the real clock goes on
 L.sb.__T=1816;L.sb.B(L.ctx,u,200);L.sb.F(L.ctx,u,200);
 assert.equal(S.states.get('u').shownAt,up);assert.equal(L.sb.window.__HV_HERO_SHIELDS.at(-1).phase,'idle');
});

test('reduced motion: still shows the shield, without the swell, the shudder or the flicker',()=>{
 const L=load({reduced:true});const u={id:'u',x:500,y:600,hp:100,team:'player',statuses:[{type:'shieldLayer',sourceId:'s',sourceHeroId:'hero_splus_da_diep',shieldRemaining:500}]};
 L.units.push(u);paint(L,u,1000);paint(L,u,1016);assert.ok(L.draws>0);assert.equal(L.sb.window.__HV_HERO_SHIELDS[0].phase,'idle');
});

test('Bù Nhìn: each guarded teammate has a straw double standing on its enemy side, gone in a burst of straw once it took its blow',()=>{
 const L=load();const S=L.sb.S;const rom=()=>({type:'hinhRom',turns:2,power:0,sourceId:'q',sourceHeroId:'hero_splus_bu_nhin'});
 const u={id:'u',x:500,y:600,hp:900,team:'player',statuses:[rom()]};L.units.push(u);assert.equal(S.liveShield(u).look,'bu-nhin');
 const phases=[],moves=[];L.ctx.translate=x=>moves.push(x);let t=1000;const step=ms=>{for(let i=0;i<ms;i+=16){t+=16;paint(L,u,t);phases.push(...(L.sb.window.__HV_HERO_SHIELDS||[]).map(x=>x.phase));}};
 step(800);assert.ok(phases.includes('idle'));assert.ok(moves.every(x=>x>500+160*.4),'in front of its hero, not over it');
 u.statuses=[];step(16);u.statuses=[rom()];step(16);assert.equal(S.states.get('u').gone,null,'a status list missing for a frame is not a burst');
 u.statuses=[];step(64);assert.equal(S.states.get('u').gone.kind,'break');step(900);assert.equal(S.states.has('u'),false);
});

// Owner 30/12/2026: "cái mai rùa e để vô lý thế nó nên là cái mai khum ko được che mặt mũi tay chân nhân vật hoặc là mai chắn
// phía trước cũng được".
test('Quy Giáp: each guarded teammate has a shell standing in front of it, between it and the enemy, that shudders but never cracks or breaks',()=>{
 const L=load();const S=L.sb.S;const mai=()=>({type:'maiChe',turns:1,power:1/3,sourceId:'q',sourceHeroId:'hero_splus_quy_giap'});
 const u={id:'u',x:500,y:600,hp:900,team:'player',statuses:[mai()]},foe={id:'f',x:1100,y:600,hp:900,team:'enemy',statuses:[mai()]};L.units.push(u,foe);
 assert.equal(S.liveShield(u).look,'quy-giap');assert.equal(S.liveShield({id:'x',hp:1,statuses:[{...mai(),turns:0}]}),null);
 assert.equal(S.liveShield({id:'x',hp:1,statuses:[mai(),{type:'shieldLayer',sourceId:'s',sourceHeroId:'hero_splus_be_an',shieldRemaining:50}]}).look,'be-an','one glass at a time: a real shield goes first');
 const phases=[],moves=[];L.ctx.translate=(x)=>moves.push(x);let t=1000;
 const step=ms=>{for(let i=0;i<ms;i+=16){t+=16;paint(L,u,t);paint(L,foe,t);phases.push(...(L.sb.window.__HV_HERO_SHIELDS||[]).filter(x=>x.id==='u').map(x=>x.phase));}};
 step(800);assert.ok(phases.includes('idle'));
 const a=art['quy-giap'],h=160,w=h*a.tall*a.clips.front.cellW/a.clips.front.cellH;
 assert.ok(moves.every(x=>x>500+h*.3&&x<1100-h*.3),'on the enemy side of its hero, on both sides of the field');assert.ok(a.ahead*h-w*a.base>h*.2,'its near edge clears the face and hands');
 const first=L.log.length;t+=16;L.sb.__T=t;L.sb.B(L.ctx,u,t);assert.ok(L.log.length>first,'painted under the roster, before the first hero of the frame');const n=L.log.length;L.sb.F(L.ctx,u,t);assert.equal(L.log.length,n,'and not again over it');
 u.hp=700;step(200);assert.ok(phases.includes('hit'),'a blow shows');assert.ok(!phases.includes('crack'));
 u.statuses=[];step(32);assert.equal(S.states.get('u').gone.kind,'fade');step(900);assert.equal(S.states.has('u'),false);assert.ok(!phases.includes('break'));
});
