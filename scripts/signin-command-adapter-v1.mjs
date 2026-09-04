import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','signin-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-signin-command-v1">
(()=>{
  if(window.HonVietSignInCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'DailySignIn',commandId:input.commandId,day:input.day,reward:input.reward});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='DailySignIn')return {accepted:false,reason:'invalid-schema',key};if(command.day!==context.day)return {accepted:false,reason:'invalid-day',key};if(context.claimedDay===context.day)return {accepted:false,reason:'already-claimed',key};if(!command.reward||typeof command.reward!=='object')return {accepted:false,reason:'missing-reward',key};seen.add(key);return {accepted:true,key,reward:command.reward,event:{schema:'hon-viet-signin-command-event/v1',type:'DailySignInAccepted',commandId:command.commandId,day:command.day,reward:command.reward}};};
  window.HonVietSignInCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:signin-command-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-signin-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-signin-command')){
  const marker="wire('signBtn',()=>{ const r=claimSignIn();";
  const replacement="wire('signBtn',()=>{ /* data-hv-signin-command */ if(window.HonVietSignInCommandV1){const n=(P.daily.signInDay||0)+1,detail={command:window.HonVietSignInCommandV1.create({commandId:'signin:'+today(),day:today(),reward:signInReward(n)}),context:{day:today(),claimedDay:P.daily.signInClaimedDay,signInDay:P.daily.signInDay,streak:P.daily.streak}};window.dispatchEvent(new CustomEvent('honviet:signin-command-request',{detail}));if(!detail.result?.accepted){toast('⛔ Điểm danh hôm nay đã nhận hoặc chưa sẵn sàng');return;}} const r=claimSignIn();";
  if(!html.includes(marker))throw new Error('SignIn Command Adapter: signBtn hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('SignIn Command Adapter v1: sign-in preflights day/claim/reward before legacy grant');
