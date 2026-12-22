// Owner 23/12/2026 ("auto pilot làm các tướng còn lại"): the wind-up of the three heroes with own runtimes (Bạch Diện, Lục Ảnh,
// Cổ Nương). The five authored ones are in lay-da-co-luc.test.mjs. Release, hits and totals stay as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync('battle.html','utf8'),meta=slug=>JSON.parse(readFileSync(`assets/characters/${slug}/runtime-meta.json`,'utf8'));
const fn=(src,name)=>{const i=src.indexOf('function '+name+'(');assert.ok(i>=0,name);let n=0,j=src.indexOf('{',i);do{if(src[j]==='{')n++;if(src[j]==='}')n--;j++;}while(n);return src.slice(i,j);};
const con=(src,name)=>{const i=src.indexOf('const '+name+'=');assert.ok(i>=0,name);return src.slice(i,src.indexOf('\n',i)).replace(/^const /,'var ');};
const run=(src,cs,fs)=>{const c=vm.createContext({Math});vm.runInContext([...cs.map(n=>con(src,n)),...fs.map(n=>fn(src,n))].join('\n'),c);return c;};
const forward=l=>{assert.equal(l[0][0],0);for(let i=1;i<l.length;i++)assert.ok(l[i][0]>l[i-1][0],'times only go forward');};
const slide=(p,f)=>{assert.equal(f(p.from),0);assert.ok(Math.abs(f(p.to)-p.back)<1e-9);assert.equal(f(p.to+50),0,'gone once the blow starts');assert.ok(p.back<=.05,'a small slide, never a jump');};
test('Bạch Diện: the fan is held up behind the head, then thrust before the impact',()=>{
 const c=run(html,['BACH_DIEN_BASIC_WINDUP','BACH_DIEN_BASIC_PULL','BACH_DIEN_TIMELINE'],['bachDienWindupFrame','heroWindupBack']),l=c.BACH_DIEN_BASIC_WINDUP,t=c.BACH_DIEN_TIMELINE.atk;
 forward(l);assert.ok(l.every(x=>x[1]<meta('bach-dien').clips.basic.frames)&&l.at(-1)[0]<t.recoveryEndMs);
 assert.equal(c.bachDienWindupFrame(100),11);assert.equal(c.bachDienWindupFrame(170),11);
 assert.ok([6,7,8,9].includes(c.bachDienWindupFrame(t.impactMs)),'the arm is out when the foe is hit');
 slide(c.BACH_DIEN_BASIC_PULL,x=>c.heroWindupBack(c.BACH_DIEN_BASIC_PULL,x));
});
test('Lục Ảnh: the scissors stab as the shot leaves, not after the hit',()=>{
 const c=run(html,['LUC_ANH_BASIC_WINDUP','LUC_ANH_BASIC_PULL'],['lucAnhWindupFrame','lucAnhWindupBack']),l=c.LUC_ANH_BASIC_WINDUP;
 forward(l);assert.ok(l.every(x=>x[1]<meta('luc-anh').basic.frames));
 for(const t of [130,250,400]){const f=c.lucAnhWindupFrame(t);assert.ok(f>=13&&f<56,'scissors at the chest');}
 const lead=Number(html.match(/const lead=action==='basic'\?(\d+):/)[1]);assert.equal(lead,460);
 assert.ok(c.lucAnhWindupFrame(lead)>=58&&c.lucAnhWindupFrame(lead)<=60,'the stab is out at release');
 slide(c.LUC_ANH_BASIC_PULL,c.lucAnhWindupBack);
});
test('Cổ Nương: the bow is drawn wide, from her ultimate, until just before the shot at 600',()=>{
 const src=readFileSync('src/runtime/splus-battle-bridge.js','utf8'),c=run(src,['CO_NUONG_BASIC_WINDUP','CO_NUONG_BASIC_PULL'],['coNuongWindup','coNuongWindupBack']),m=meta('co-nuong').clips;
 forward(c.CO_NUONG_BASIC_WINDUP);assert.ok(c.CO_NUONG_BASIC_WINDUP.every(x=>x[2]<m[x[1]].frames));
 for(const t of [140,300,530]){const w=c.coNuongWindup(t);assert.equal(w.kind,'ultimate');assert.ok(w.frame>=13);}
 for(const t of [545,600,719])assert.equal(c.coNuongWindup(t).kind,'basic');
 assert.match(src,/kind==='basic'\?\['ultimate'\]:\[\]/,'both sheets are decoded before the attack');
 assert.ok(html.includes(fn(src,'coNuongRender')),'battle.html carries the same render');
 slide(c.CO_NUONG_BASIC_PULL,c.coNuongWindupBack);
});
