import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';
import {installCoreScreenPolish} from '../scripts/core-screen-polish-v1.mjs';
const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');

function hallHarness(){
  const classes=(on=[])=>{const t=new Set(on);return {toggle(n,v){if(v)this.add(n);else this.remove(n);},add(n){t.add(n);},remove(n){t.delete(n);},has(n){return t.has(n);}};};
  const props=new Set(['--hero-detail-bg']);
  const stage={dataset:{},classList:classes(['hv-depth-bg']),
    style:{setProperty(){},removeProperty(n){props.delete(n);},getPropertyValue(n){return props.has(n)?'x':'';}},
    removeAttribute(){}};
  const body={querySelector:()=>stage};
  const title={textContent:''},back={addEventListener(type,fn){this.click=fn;}};
  const overlay={dataset:{},classList:classes(),setAttribute(){},querySelector(selector){return selector==='.hv-hd-stage'?{append(node){assert.equal(node,body);}}:selector==='[data-hd-title]'?title:back;}};
  let mounted=false,renderCount=0,rendered='';const nav=[];
  const context={document:{body:{append(node){assert.equal(node,overlay);mounted=true;},classList:classes()},getElementById(id){return id==='hdBody'?body:id==='hdName'?{textContent:rendered}:id==='hvHeroDetailRoot'&&mounted?overlay:null;},createElement(){return overlay;}},getComputedStyle(){return {getPropertyValue(){return '';}};},ST:{screen:'hub'},showScreen(name){context.ST.screen=name;},renderHeroDetail(id){renderCount++;rendered=id;},navTo(name){nav.push(name);}};
  vm.createContext(context);vm.runInContext(read('src/ui/hero-detail-hall-runtime.js'),context);
  return {context,overlay,stage,title,back,nav,get renderCount(){return renderCount;}};
}
test('hall opens on the detail screen and clears any per-hero showcase',()=>{
 // Owner 2026-11-28: không còn preview/nền riêng theo tướng - mọi tướng dùng một khung chung.
 const h=hallHarness();h.context.renderHeroDetail('bach_dien');h.context.showScreen('heroDetail');
 assert.equal(h.overlay.hidden,false);assert.equal(h.overlay.classList.has('is-open'),true);
 assert.equal(h.title.textContent,'bach_dien','chip tiêu đề = tên tướng đang mở (chữ, không ảnh)');
 assert.deepEqual(Object.keys(h.overlay.dataset),[],'không gắn dataset riêng cho tướng nào');
 assert.equal(h.stage.classList.has('hv-depth-bg'),false,'nền showcase riêng phải bị gỡ');
 assert.equal(h.stage.style.getPropertyValue('--hero-detail-bg'),'','--hero-detail-bg phải bị gỡ');
 h.context.renderHeroDetail('linh_dong');assert.equal(h.renderCount,2);
 assert.equal(h.stage.classList.has('hv-depth-bg'),false);
 h.context.showScreen('hub');assert.equal(h.overlay.hidden,true);assert.equal(h.overlay.classList.has('is-open'),false);
});
test('existing Back command still routes to roster; repeated install is guarded',()=>{
 const h=hallHarness();h.back.click();assert.deepEqual(h.nav,['heroes']);
 const render=h.context.renderHeroDetail;
 vm.runInContext(read('src/ui/hero-detail-hall-runtime.js'),h.context);
 assert.equal(h.context.renderHeroDetail,render);
});
test('real late build owner emits preview CSS while preserving live scripts and commands',()=>{
 const dir=mkdtempSync(join(tmpdir(),'vo-cac-'));
 try{
  mkdirSync(join(dir,'src/ui'),{recursive:true});mkdirSync(join(dir,'dist'));
  for(const file of ['core-screen-polish.css','hero-detail-vo-cac.css','hero-roster-concept.css'])copyFileSync(new URL('src/ui/'+file,root),join(dir,'src/ui',file));
  const live='<body><button id="lvBtn">Nâng cấp</button><script>window.keepExistingHandler=true;</script></body>';
  writeFileSync(join(dir,'dist/index.html'),'<html><head></head>'+live+'</html>');
  installCoreScreenPolish(dir);
  const output=readFileSync(join(dir,'dist/index.html'),'utf8');
  assert.ok(output.includes(live));assert.ok(output.includes('vo-cac-pavilion-v1.webp'));
  assert.throws(()=>installCoreScreenPolish(dir),/installed twice/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
