import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','mail-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-mail-command-v1">
(()=>{
  if(window.HonVietMailCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'ClaimMail',commandId:input.commandId,mailId:String(input.mailId)});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='ClaimMail')return {accepted:false,reason:'invalid-schema',key};const mail=(context.mails||[]).find(entry=>String(entry.id)===String(command.mailId));if(!mail)return {accepted:false,reason:'unknown-mail',key};if(mail.claimed)return {accepted:false,reason:'mail-already-claimed',key};seen.add(key);return {accepted:true,key,reward:mail.reward||{},event:{schema:'hon-viet-mail-command-event/v1',type:'MailClaimed',commandId:command.commandId,mailId:command.mailId,reward:mail.reward||{}}};};
  window.HonVietMailCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:mail-claim-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-mail-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-mail-command')){
  const marker="b.querySelectorAll('.mailclaim').forEach(x=>x.addEventListener('click',()=>{ if(claimMail(+x.dataset.id)){";
  const replacement="b.querySelectorAll('.mailclaim').forEach(x=>x.addEventListener('click',()=>{ /* data-hv-mail-command */ if(window.HonVietMailCommandV1){const mailId=+x.dataset.id,detail={command:window.HonVietMailCommandV1.create({commandId:'mail:'+mailId+':'+today(),mailId}),context:{mails:P.mail||[]}};window.dispatchEvent(new CustomEvent('honviet:mail-claim-request',{detail}));if(!detail.result?.accepted){toast('⛔ Thư đã nhận hoặc không còn tồn tại');return;}} if(claimMail(+x.dataset.id)){";
  if(!html.includes(marker))throw new Error('Mail Command Adapter: mail claim hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Mail Command Adapter v1: claimMail validates inbox item before legacy reward grant');
