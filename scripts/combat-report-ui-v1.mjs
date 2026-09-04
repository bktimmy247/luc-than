import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','combat-report-ui-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<style id="hv-combat-report-ui-css">
.hv-combat-report-ui{margin:10px 0;padding:11px 12px;border:1px solid rgba(218,166,75,.48);border-radius:14px;background:linear-gradient(145deg,rgba(20,26,50,.97),rgba(11,15,32,.97));color:#e9e0c5}.hv-combat-report-ui .hv-cr-kicker{font-size:9px;letter-spacing:.16em;color:#f2c86b;font-weight:900}.hv-combat-report-ui h4{margin:3px 0 5px;color:#fff1c9;font-size:13px}.hv-combat-report-ui .hv-cr-copy{margin:0;color:#aeb8e2;font-size:10px;line-height:1.4}.hv-combat-report-ui .hv-cr-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:8px}.hv-combat-report-ui .hv-cr-chip{padding:5px 6px;border-radius:8px;background:#101834;border:1px solid #2f3c70;text-align:center;font-size:8.5px;color:#e9edff}.hv-combat-report-ui .hv-cr-chip b{display:block;color:#f7d77d;font-size:11px}.hv-combat-report-ui .hv-cr-chip.ok{border-color:rgba(73,210,179,.5)}@media(max-width:620px){.hv-combat-report-ui .hv-cr-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}.hv-combat-report-ui .hv-cr-replay-toggle{margin-top:9px;border:1px solid rgba(218,166,75,.46);border-radius:9px;padding:6px 9px;background:#171f3d;color:#f7d77d;font-size:9px;font-weight:900;cursor:pointer}.hv-combat-report-ui .hv-cr-replay-log{margin-top:7px;max-height:180px;overflow:auto;border-top:1px solid #2f3c70}.hv-combat-report-ui .hv-cr-event{display:grid;grid-template-columns:28px 1fr 1.5fr 1fr;gap:4px;padding:5px 2px;border-bottom:1px solid rgba(47,60,112,.55);font-size:8px;color:#cbd5f2}.hv-combat-report-ui .hv-cr-event b{color:#f7d77d}.hv-combat-report-ui .hv-cr-event em{font-style:normal;color:#91e6ca;text-align:right}.hv-combat-report-ui .hv-cr-event.empty{display:block;color:#aeb8e2}@media(max-width:620px){.hv-combat-report-ui .hv-cr-event{grid-template-columns:24px 1fr 1fr;}.hv-combat-report-ui .hv-cr-event em{text-align:left}}
</style>
<script id="hv-combat-report-ui-v1">
(()=>{
  const contract=Object.freeze(${payload});
  let lastPayload=null;
  const esc=value=>String(value??'').replace(/[&<>\"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[m]));
  const mount=(payload={})=>{lastPayload=payload;const host=document.getElementById('resultPanel');if(!host)return null;let panel=document.getElementById('hvCombatReportUI');if(!panel){panel=document.createElement('section');panel.id='hvCombatReportUI';panel.className='hv-combat-report-ui';const anchor=document.getElementById('resultSheet');if(anchor&&anchor.parentNode===host)host.insertBefore(panel,anchor);else host.appendChild(panel);}const report=payload.domainReport||payload.report||null,replay=payload.domainReplay||payload.replay||null,summary=report?.summary||{};const totals=(report?.results||[]).reduce((x,item)=>{if(item.resultType==='damage')x.damage+=Number(item.amount)||0;if(item.resultType==='heal')x.healing+=Number(item.amount)||0;return x;},{damage:0,healing:0});panel.innerHTML='<div class="hv-cr-kicker">DOMAIN READ MODEL · COMBAT REPORT V1</div><h4>Báo cáo vận hành trận đấu</h4><p class="hv-cr-copy">Read-only từ event stream; không điều khiển damage, outcome hoặc animation.</p><div class="hv-cr-grid"><span class="hv-cr-chip"><b>'+Number(summary.rounds||0)+'</b>Hiệp</span><span class="hv-cr-chip"><b>'+Number(summary.moves||0)+'</b>Move</span><span class="hv-cr-chip"><b>'+Number(summary.actions||0)+'</b>Action</span><span class="hv-cr-chip"><b>'+Number(summary.results||0)+'</b>Result</span><span class="hv-cr-chip"><b>'+Math.round(totals.damage)+'</b>Damage</span><span class="hv-cr-chip"><b>'+Math.round(totals.healing)+'</b>Heal</span><span class="hv-cr-chip ok"><b>'+String(summary.outcome||report?.outcome?.outcome||'—').toUpperCase()+'</b>Outcome</span><span class="hv-cr-chip ok"><b>'+Number(replay?.eventCount||report?.timeline?.length||0)+'</b>Replay events</span></div><button type="button" class="hv-cr-replay-toggle" data-hv-replay-toggle>Xem event replay</button><div class="hv-cr-replay-log" data-hv-replay-log hidden></div>';const replayEvents=(replay?.events||report?.timeline||[]).slice(-12);const log=panel.querySelector('[data-hv-replay-log]');if(log)log.innerHTML=replayEvents.length?replayEvents.map(event=>'<div class="hv-cr-event"><b>#'+esc(event.seq)+'</b><span>'+esc(event.type)+'</span><span>'+esc(event.actorId||'—')+' → '+esc(event.targetId||'—')+'</span><em>'+esc(event.resultType||event.outcome||'event')+(event.amount!=null?' · '+esc(event.amount):'')+'</em></div>').join(''):'<div class="hv-cr-event empty">Chưa có event replay.</div>';const toggle=panel.querySelector('[data-hv-replay-toggle]');if(toggle&&log){toggle.onclick=()=>{log.hidden=!log.hidden;toggle.textContent=log.hidden?'Xem event replay':'Thu gọn event replay';};}return panel;};
  window.HonVietCombatReportUIV1=Object.freeze({contract,mount});
  window.addEventListener('honviet:battle-report-ready',event=>mount(event.detail||{}));
  const resultHost=document.getElementById('resultPanel');
  if(resultHost)new MutationObserver(()=>{if(!resultHost.hidden&&!document.getElementById('hvCombatReportUI')&&lastPayload)mount(lastPayload);}).observe(resultHost,{childList:true});
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('data-hv-report-render-hook')){
  const marker='    renderCinematicBattleResult(victory,state.resultSnapshot);';
  if(!html.includes(marker))throw new Error('Combat Report UI: result render hook not found');
  html=html.replace(marker,marker+'\n    /* data-hv-report-render-hook */\n    window.HonVietCombatReportUIV1?.mount(state.resultSnapshot);');
}
if(!html.includes('data-hv-report-integrated-hook')){
  const marker='    window.__showIntegratedResultV6?.(victory,state.resultSnapshot);';
  if(!html.includes(marker))throw new Error('Combat Report UI: integrated result hook not found');
  html=html.replace(marker,marker+'\n    /* data-hv-report-integrated-hook */\n    window.HonVietCombatReportUIV1?.mount(state.resultSnapshot);\n    setTimeout(()=>window.HonVietCombatReportUIV1?.mount(state.resultSnapshot),400);');
}
if(!html.includes('id="hv-combat-report-ui-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Combat Report UI v1: domain report/replay summary mounted in result panel');
