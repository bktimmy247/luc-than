import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','ui-readmodel-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<style id="hv-ui-domain-readmodel-css">
.hv-domain-readmodel{margin:10px 0;padding:10px 12px;border:1px solid rgba(218,166,75,.42);border-radius:14px;background:linear-gradient(145deg,rgba(19,25,49,.96),rgba(12,16,34,.96));color:#e9e0c5;box-shadow:0 8px 20px rgba(0,0,0,.2)}
.hv-domain-readmodel .hv-drm-kicker{font-size:9px;letter-spacing:.16em;color:#f2c86b;font-weight:900}.hv-domain-readmodel h3{margin:3px 0 5px;color:#fff1c9;font-size:13px}.hv-domain-readmodel p{margin:0;color:#aeb8e2;font-size:10.5px;line-height:1.45}.hv-domain-readmodel .hv-drm-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}.hv-domain-readmodel .hv-drm-chip{padding:5px 7px;border-radius:8px;background:#101834;border:1px solid #2f3c70;color:#e9edff;font-size:9px}.hv-domain-readmodel .hv-drm-chip b{color:#f7d77d}.hv-domain-readmodel .hv-drm-ok{border-color:rgba(73,210,179,.5);color:#b5f5e0}.hv-domain-readmodel .hv-drm-warn{border-color:rgba(237,106,85,.55);color:#ffc0b2}
</style>
<script id="hv-ui-domain-readmodel-v1">
(()=>{
  const contract=Object.freeze(${payload});
  const clone=value=>JSON.parse(JSON.stringify(value));
  function readSave(){try{return JSON.parse(localStorage.getItem(contract.storageKey)||'{}');}catch(_){return {};}}
  function snapshot(){
    const save=readSave(),heroes=save.heroes||{},squad=Array.isArray(save.squad)?save.squad:[],rosterApi=window.HonVietRosterFormationV1,inventoryApi=window.HonVietInventoryItemV1;
    const roster=rosterApi?.roster?.normalize?rosterApi.roster.normalize(heroes):{heroes};
    const formation=rosterApi?.formation?.normalize?rosterApi.formation.normalize(squad,roster):{members:squad.slice(0,6).map((x,i)=>({heroId:x.id||x.heroId,slot:i,row:i<3?'front':'back'}))};
    const formationValidation=rosterApi?.formation?.validate?rosterApi.formation.validate(formation,roster):{valid:formation.members.length<=6,issues:[]};
    const itemMap={};for(const item of Array.isArray(save.inventory)?save.inventory:[]){const id=String(item.slot||item.uid||'item')+':'+String(item.rar||'common');itemMap[id]=(itemMap[id]||0)+1;}
    const resourceInput={gold:save.gold,gems:save.gems,shards:Object.values(save.shards||{}).reduce((sum,value)=>sum+(Number(value)||0),0),dreamEssence:save.economy?.dreamEssence,spark:save.economy?.spark,tinh:save.tinh,hoat:save.hoat,items:itemMap};
    const inventory=inventoryApi?.inventory?.normalize?inventoryApi.inventory.normalize(resourceInput):resourceInput;
    return {roster,formation,formationValidation,inventory,ownedCount:Object.values(roster.heroes||{}).filter(x=>x.owned).length};
  }
  function chip(label,value,ok=false){return '<span class="hv-drm-chip '+(ok?'hv-drm-ok':'')+'"><b>'+label+'</b> '+value+'</span>';}
  function renderTeam(){const screen=document.getElementById('teamScreen');if(!screen||getComputedStyle(screen).display==='none')return;const s=snapshot();let panel=document.getElementById('hvDomainTeamReadModel');if(!panel){panel=document.createElement('section');panel.id='hvDomainTeamReadModel';panel.className='hv-domain-readmodel';screen.appendChild(panel);}const members=s.formation.members||[];panel.innerHTML='<div class="hv-drm-kicker">DOMAIN READ MODEL · ROSTER + FORMATION V1</div><h3>Đội hình chuẩn hóa</h3><p>UI đang đọc snapshot domain; nút Lưu đội và state persistence legacy vẫn giữ quyền ghi.</p><div class="hv-drm-row">'+chip('Sở hữu',s.ownedCount+' tướng')+chip('Đội hình',members.length+'/6',members.length===6)+chip('Slot',members.map(x=>(x.slot+1)+':'+x.heroId).join(' · ')||'Trống')+chip('Validate',s.formationValidation.valid?'OK':'Cảnh báo',s.formationValidation.valid)+'</div>';}
  function renderBag(){const screen=document.getElementById('bagScreen');if(!screen||getComputedStyle(screen).display==='none')return;const s=snapshot(),body=document.getElementById('bagBody');let panel=document.getElementById('hvDomainBagReadModel');if(!panel){panel=document.createElement('section');panel.id='hvDomainBagReadModel';panel.className='hv-domain-readmodel';screen.insertBefore(panel,body||null);}const r=s.inventory.resources||{},items=Object.values(s.inventory.items||{}).reduce((sum,value)=>sum+(Number(value)||0),0);panel.innerHTML='<div class="hv-drm-kicker">DOMAIN READ MODEL · INVENTORY + ITEM V1</div><h3>Túi và tài nguyên chuẩn hóa</h3><p>Snapshot chỉ đọc từ tiến trình hiện tại; các nút Rèn/Túi Đồ legacy vẫn là nơi ghi dữ liệu.</p><div class="hv-drm-row">'+chip('Vàng',r.gold||0)+chip('Ngọc',r.gems||0)+chip('Mảnh',r.shards||0)+chip('Mộng Tủy',r.dreamEssence||0)+chip('Item',items)+'</div>';}
  function mount(){renderTeam();renderBag();}
  window.HonVietUIDomainReadModelV1=Object.freeze({contract,snapshot,mount});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{mount();setInterval(mount,1200);},{once:true});else{mount();setInterval(mount,1200);}
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-ui-domain-readmodel-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('UI Domain Read Model v1: Trợ trận and Túi Đồ read normalized Formation/Inventory snapshots');
