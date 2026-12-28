import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeTower, prepareTowerClaimMilestone, prepareTowerClimb } from '../src/domain/tower/tower-progress.mjs';
import { executeLocalTransaction } from '../src/domain/transaction/receipt-contract.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const runtime=read('src/ui/tower-runtime.js'), index=read('index.html');
const host=index.slice(index.indexOf('function hvRunCommittedTransaction('),index.indexOf('function hvApplyClanXp('));
const initial={revision:1,gold:500,gems:800,stamina:120,tower:{floor:23,best:22,sigils:25,claimedSigils:[]}};
function harness(state=initial,source=runtime){
  const api={normalizeTower,prepareTowerClaimMilestone,prepareTowerClimb,executeLocalTransaction};
  const setup=`
let P=JSON.parse(JSON.stringify(initial)),durable=JSON.stringify(P),failNext=false,legacyCalls=0;
const messages=[],timers=[];
function node(tag='div'){
  return {tag,children:[],dataset:{},attrs:{},classList:{remove(){}},textContent:'',append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}},remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;},setAttribute(k,v){this.attrs[k]=v;}};
}
const root=node();root.id='hvTowerRoot';
const find=(n,id)=>n.id===id?n:n.children.map(x=>find(x,id)).find(Boolean);
const document={body:{},getElementById:id=>find(root,id)||null,querySelector:()=>null,createElement:tag=>node(tag)};
const window={};const toast=t=>messages.push(t),refreshResbar=()=>{},refreshStamina=()=>{};
let renderTower=()=>{},startTower=()=>{},towerSelectTrial=()=>{};
let towerClaimSigilMilestone=n=>{legacyCalls++;const x=prepareTowerClaimMilestone(P,n);if(x.ok){P.tower=x.tower;P.gold=x.gold;P.gems=x.gems;persist();toast('legacy success');}};
const setInterval=()=>{},setTimeout=(f,ms)=>timers.push({f,ms});
function persist(){if(failNext){failNext=false;return false;}durable=JSON.stringify(P);return true;}
`;
  const exports=`
return {claim:n=>towerClaimSigilMilestone(n),player:()=>P,durable:()=>durable,notice:()=>find(root,'hvTowerMilestoneNotice'),
  reload:()=>{P=JSON.parse(durable);find(root,'hvTowerMilestoneNotice')?.remove()},messages,legacy:()=>legacyCalls,
  fail:()=>{failNext=true},unavailable:()=>{hvRunCommittedTransaction=undefined},timers};
`;
  return new Function(...Object.keys(api),'initial',setup+host+source+exports)(...Object.values(api),state);
}
const detail=h=>{const n=h.notice();return n&&{mark:n.dataset.mark,title:n.children[0].children[1].textContent,values:n.children[1].children.map(t=>t.children[1].textContent),imgs:[n.children[0].children[0].src,...n.children[1].children.map(t=>t.children[0].src)],role:n.attrs.role};};
const rewards=[[3,500,0],[8,800,25],[15,1200,40],[25,1800,70]];
test('fresh durable milestone receipt presents exactly the paid values for every mark',()=>{
  const h=harness();let gold=500,gems=800;
  for(const [mark,g,gemsGain] of rewards){
    h.claim(mark);gold+=g;gems+=gemsGain;
    assert.equal(h.player().gold,gold);assert.equal(h.player().gems,gems);assert.equal(h.player().stamina,120);assert.equal(h.player().tower.sigils,25);
    const id='tower.sigil:'+mark, receipt=JSON.parse(h.durable()).receipts[id];
    assert.equal(receipt.status,'success');assert.deepEqual(receipt.result,{ok:true,mark,goldGain:g,gemsGain});
    assert.deepEqual(detail(h),{mark:String(mark),title:'Đã nhận mốc '+mark+' Ấn',values:['+'+g.toLocaleString('vi-VN')+' Vàng',...(gemsGain?['+'+gemsGain+' Ngọc']:[])],imgs:['assets/ui/tower/chest-open.webp','assets/items/materials/gold.png',...(gemsGain?['assets/ui/festival/bbr/gems.png']:[])],role:'status'});
    assert.equal(h.messages.length,0);assert.equal(h.legacy(),0);
  }
  assert.deepEqual(h.player().tower.claimedSigils,[3,8,15,25]);
  const saved=h.durable();h.reload();h.claim(8);assert.equal(h.durable(),saved);assert.ok(!h.notice());
  assert.equal(Object.keys(h.player().receipts).filter(x=>x.startsWith('tower.sigil:')).length,4);
});
test('real host failed primary persist rolls back and never falls through to legacy success; retry once',()=>{
  const h=harness(),before=h.durable();h.fail();h.claim(8);
  assert.equal(h.durable(),before);assert.deepEqual(h.player(),JSON.parse(before));assert.equal(h.legacy(),0);assert.ok(!h.notice());assert.match(h.messages.at(-1),/thử lại/);
  h.claim(8);assert.equal(h.player().gold,1300);assert.equal(h.player().gems,825);assert.deepEqual(h.player().tower.claimedSigils,[8]);assert.equal(detail(h).mark,'8');
  const saved=h.durable();h.reload();h.claim(8);assert.equal(h.durable(),saved);assert.ok(!h.notice());
});
test('missing committed transaction and duplicate receipt cannot grant or show success',()=>{
  const h=harness(),before=h.durable();h.unavailable();h.claim(8);assert.equal(h.durable(),before);assert.deepEqual(h.player(),JSON.parse(before));assert.equal(h.legacy(),0);assert.ok(!h.notice());
  const first=harness();first.claim(8);const saved=JSON.parse(first.durable());saved.tower.claimedSigils=[];
  // A stale/inconsistent old save has the durable command but no claim flag.
  const stale=harness(saved);const old=stale.durable();stale.claim(8);assert.equal(stale.durable(),old);assert.deepEqual(stale.player(),JSON.parse(old));assert.ok(!stale.notice());assert.match(stale.messages.at(-1),/biên nhận/);
});
test('notice auto-clears, rapid claims replace not stack and stale timer cannot remove newer notice',()=>{
  const h=harness();h.claim(3);h.claim(8);assert.equal(h.timers.length,2);assert.ok(h.timers.every(t=>t.ms===3600));
  h.timers[0].f();assert.equal(detail(h).mark,'8');h.timers[1].f();assert.ok(!h.notice());
});
test('canonical and folded owner match, compact receipt cannot intercept input and honors reduced motion',()=>{
  const folded=read('src/ui/folded/tower-runtime-v1-body.html'), css=read('src/ui/tower-screen.css');
  assert.ok(folded.includes(runtime));assert.ok(read('src/ui/folded/tower-runtime-v1-head.html').includes(css));
  assert.match(css,/\.hv-tower-milestone-toast\{[\s\S]*?pointer-events:none/);
  assert.match(css,/prefers-reduced-motion:reduce\)\{#hvTowerRoot > \.hv-tower-milestone-toast\{animation:none/);
});
