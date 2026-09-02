import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const contractPath = join(root, 'content', 'combat-hero-vertical-slice-v1.json');
const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
const skill = JSON.parse(readFileSync(join(root, contract.skillManifest), 'utf8'));
const payload = JSON.stringify({ contract, skill }).replace(/</g, '\\u003c');

const css = `<style id="hv-combat-hero-vslice-css">
.hv-vslice-panel{margin-top:10px;padding:12px;border:1px solid rgba(28,111,100,.28);border-radius:16px;background:linear-gradient(145deg,rgba(239,250,245,.96),rgba(216,238,229,.92));color:#244f53;box-shadow:0 8px 20px rgba(35,82,73,.12),inset 0 1px rgba(255,255,255,.85)}
.hv-vslice-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.hv-vslice-kicker{font-size:9px;letter-spacing:.16em;color:#9a641c;font-weight:900}.hv-vslice-title{margin-top:3px;font-size:15px;font-weight:950;color:#1d5660}.hv-vslice-copy{margin-top:3px;font-size:10px;line-height:1.45;color:#58727a}.hv-vslice-badge{padding:4px 7px;border-radius:999px;background:#176c65;color:#fff9df;font-size:8px;font-weight:900;white-space:nowrap}.hv-vslice-timeline{display:flex;gap:4px;overflow-x:auto;margin-top:9px;padding-bottom:3px}.hv-vslice-step{min-width:74px;padding:6px 5px;border:1px solid rgba(35,112,101,.18);border-radius:10px;background:rgba(255,255,255,.72);text-align:center}.hv-vslice-step b{display:block;font-size:8px;color:#1d6d66}.hv-vslice-step small{display:block;margin-top:2px;font-size:7px;color:#698188}.hv-vslice-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}.hv-vslice-actions button{border:1px solid rgba(35,112,101,.34);border-radius:9px;padding:6px 9px;background:#176c65;color:#fff8de;font-size:9px;font-weight:900;cursor:pointer}.hv-vslice-actions button[data-hv-action="upgrade"]{background:#9a641c;border-color:#c58a2b}.hv-vslice-meta{margin-top:7px;font-size:9px;color:#58727a}.hv-vslice-meta b{color:#245963}
</style>`;

const runtime = `<script id="hv-combat-hero-vslice-v1">
(()=>{
  if(window.__HV_COMBAT_HERO_V1)return;
  const data=Object.freeze(${payload});
  const skillTimeline=data.contract.timeline.map(x=>Object.freeze({...x}));
  const skill=Object.freeze({...data.skill,parts:Object.freeze({...data.skill.parts})});
  const api=Object.freeze({
    contract:data.contract,
    skill,
    skillTimeline,
    getSkill:(heroId,skillId=data.contract.skillId)=>heroId===data.contract.heroId&&skillId===data.contract.skillId?skill:null,
    getTimeline:()=>skillTimeline,
    progression:(heroId)=>heroId===data.contract.heroId?data.contract.progression:null
  });
  window.__HV_COMBAT_HERO_V1=data;
  window.HonVietCombatHeroV1=api;
  function esc(v){return String(v??'').replace(/[&<>\"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[m]));}
  function isDinhLoiDetail(){const screen=document.getElementById('heroDetailScreen');const name=document.getElementById('hdName');return !!screen&&getComputedStyle(screen).display!=='none'&&/Đình Lôi|Dinh Loi/i.test(name?.textContent||'');}
  function mountHeroPanel(){
    const host=document.getElementById('hdBody');
    if(!host||!isDinhLoiDetail())return;
    let panel=document.getElementById('hvCombatHeroVslice');
    if(!panel){panel=document.createElement('section');panel.id='hvCombatHeroVslice';panel.className='hv-vslice-panel';host.appendChild(panel);}
    const steps=skillTimeline.map((x,i)=>'<div class="hv-vslice-step"><b>'+esc(x.event.toUpperCase())+'</b><small>'+esc(x.part)+' · '+(x.offsetMs||0)+'ms</small></div>').join('');
    panel.innerHTML='<div class="hv-vslice-head"><div><div class="hv-vslice-kicker">COMBAT + HERO V1</div><div class="hv-vslice-title">'+esc(skill.name||'Hồi Văn Hộ Trận')+'</div><div class="hv-vslice-copy">Đồng minh HP thấp nhất · tạo khiên và sẵn sàng phản kích</div></div><span class="hv-vslice-badge">ATLAS READY</span></div><div class="hv-vslice-timeline" data-hv-skill-timeline="dinh-loi.skill1">'+steps+'</div><div class="hv-vslice-meta">Hiệu ứng: <b>+'+(skill.effect?.shieldMaxHpPercent||20)+'% HP tối đa · '+(skill.effect?.shieldTurns||2)+' lượt</b> · giữ nguyên toàn bộ frame</div><div class="hv-vslice-actions"><button type="button" data-hv-action="preview">Xem timeline</button><button type="button" data-hv-action="upgrade">Nâng cấp hero</button></div>';
    panel.querySelector('[data-hv-action="preview"]')?.addEventListener('click',()=>{panel.classList.toggle('is-open');if(typeof window.toast==='function')window.toast(panel.classList.contains('is-open')?'⚡ Timeline: Cast → Release → Impact → Shield':'Đã thu gọn timeline.');});
    panel.querySelector('[data-hv-action="upgrade"]')?.addEventListener('click',()=>{const btn=document.getElementById('lvBtn');if(btn)btn.click();else if(typeof window.toast==='function')window.toast('Mở nút Nâng cấp trong hồ sơ hero.');});
  }
  const boot=()=>{mountHeroPanel();const host=document.getElementById('hdBody');if(host&&!host.__hvVsliceObserver){const observer=new MutationObserver(()=>mountHeroPanel());observer.observe(host,{childList:true,subtree:true});host.__hvVsliceObserver=observer;}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
</script>`;

for(const file of ['index.html','battle.html']){
  const path=join(root,'dist',file);
  let html=readFileSync(path,'utf8');
  if(!html.includes('id="hv-combat-hero-vslice-v1"')) html=html.replace('</body>',css+runtime+'\n</body>');
  writeFileSync(path,html);
}
console.log('Combat + Hero Vertical Slice v1: Dinh Loi timeline + hero progression bridge embedded');
