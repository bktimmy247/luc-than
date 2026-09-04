import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','hero-ui-readmodel-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<style id="hv-hero-ui-readmodel-css">
.hv-hero-readmodel{margin-top:12px;padding:12px;border:1px solid rgba(218,166,75,.48);border-radius:16px;background:linear-gradient(145deg,rgba(20,26,50,.97),rgba(11,15,32,.97));color:#e9e0c5;box-shadow:0 10px 24px rgba(0,0,0,.2)}
.hv-hero-readmodel .hv-hui-kicker{font-size:9px;letter-spacing:.16em;color:#f2c86b;font-weight:900}.hv-hero-readmodel h3{margin:3px 0 5px;color:#fff1c9;font-size:14px}.hv-hero-readmodel p{margin:0;color:#aeb8e2;font-size:10.5px;line-height:1.45}.hv-hero-readmodel .hv-hui-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.hv-hero-readmodel .hv-hui-chip{padding:6px 8px;border-radius:9px;background:#101834;border:1px solid #2f3c70;color:#e9edff;font-size:9px}.hv-hero-readmodel .hv-hui-chip b{color:#f7d77d}.hv-hero-readmodel .hv-hui-ok{border-color:rgba(73,210,179,.5);color:#b5f5e0}.hv-hero-readmodel .hv-hui-lock{border-color:rgba(237,106,85,.5);color:#ffc0b2}
</style>
<script id="hv-hero-ui-readmodel-v1">
(()=>{
  const contract=Object.freeze(${payload});
  const readSave=()=>{try{return JSON.parse(localStorage.getItem(contract.storageKey)||'{}');}catch(_){return {};}};
  const mount=()=>{const screen=document.getElementById('heroDetailScreen');const body=document.getElementById('hdBody');if(!screen||!body||getComputedStyle(screen).display==='none')return;const heroId=screen.dataset.heroId;if(!heroId)return;const save=readSave(),raw=save.heroes?.[heroId]||{},system=window.HonVietHeroProgressionV1,summary=system?.summary?system.summary({heroId,level:raw.level,stars:raw.stars,awakening:save.awaken?.[heroId]||0}):{heroId,level:raw.level||1,stars:raw.stars||1,awakening:save.awaken?.[heroId]||0,nextLevelCost:0,nextStarCost:0,nextAwakenCost:0};let panel=document.getElementById('hvHeroProgressionReadModel');if(!panel){panel=document.createElement('section');panel.id='hvHeroProgressionReadModel';panel.className='hv-hero-readmodel';body.appendChild(panel);}const awakenReady=summary.level>=30&&summary.stars>=6&&summary.awakening<3;panel.innerHTML='<div class="hv-hui-kicker">DOMAIN READ MODEL · HERO PROGRESSION V1</div><h3>Tiến trình tướng chuẩn hóa</h3><p>Panel chỉ đọc snapshot domain; các nút bên dưới vẫn do handler legacy xử lý ghi/lưu.</p><div class="hv-hui-row"><span class="hv-hui-chip"><b>Cấp</b> '+summary.level+'/30</span><span class="hv-hui-chip"><b>Sao</b> '+('★'.repeat(summary.stars))+'/6★</span><span class="hv-hui-chip"><b>Thức tỉnh</b> '+summary.awakening+'/3</span></div><div class="hv-hui-row"><span class="hv-hui-chip"><b>Cấp tiếp</b> '+(summary.nextLevelCost||'MAX')+' 🪙</span><span class="hv-hui-chip"><b>Sao tiếp</b> '+(summary.nextStarCost||'MAX')+' mảnh</span><span class="hv-hui-chip '+(awakenReady?'hv-hui-ok':'hv-hui-lock')"><b>Thức tỉnh</b> '+(summary.nextAwakenCost||'Cấp 30 + 6★')+'</span></div>';};
  window.HonVietHeroUIReadModelV1=Object.freeze({contract,mount});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{mount();setInterval(mount,900);},{once:true});else{mount();setInterval(mount,900);}
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
const screenMarker='function renderHeroDetail(id){';
if(!html.includes('data-hv-hero-detail-id')){
  if(!html.includes(screenMarker))throw new Error('Hero UI Read Model: hero detail hook not found');
  html=html.replace(screenMarker,screenMarker+'\n  document.getElementById("heroDetailScreen")?.setAttribute("data-hero-id",id);\n  /* data-hv-hero-detail-id */');
}
if(!html.includes('id="hv-hero-ui-readmodel-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Hero UI Read Model v1: HeroProgression snapshot panel mounted in hero detail');
