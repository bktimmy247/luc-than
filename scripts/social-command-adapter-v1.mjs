import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','social-command-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-social-command-v1">
(()=>{
  if(window.HonVietSocialCommandV1)return;
  const contract=Object.freeze(${payload}),seen=new Set();
  const create=input=>({schema:contract.schema,type:'SocialCommand',commandId:input.commandId,operation:input.operation||'addFriend',targetId:String(input.targetId)});
  const dispatch=(command,context={})=>{const key=String(command?.commandId||'unknown');if(seen.has(key))return {accepted:false,reason:'duplicate-command',key};if(command?.schema!==contract.schema||command?.type!=='SocialCommand')return {accepted:false,reason:'invalid-schema',key};if(command.operation!=='addFriend')return {accepted:false,reason:'unsupported-operation',key};if(!command.targetId)return {accepted:false,reason:'missing-target',key};if(command.targetId===context.selfId)return {accepted:false,reason:'self-target',key};if((context.blocked||[]).includes(command.targetId))return {accepted:false,reason:'blocked-target',key};if((context.friends||[]).includes(command.targetId))return {accepted:false,reason:'already-friend',key};seen.add(key);return {accepted:true,key,event:{schema:'hon-viet-social-command-event/v1',type:'FriendAdded',commandId:command.commandId,targetId:command.targetId}};};
  window.HonVietSocialCommandV1=Object.freeze({contract,create,dispatch});
  window.addEventListener('honviet:social-command-request',event=>{const detail=event.detail||{},result=dispatch(detail.command,detail.context||{});detail.result=result;if(result.accepted)window.dispatchEvent(new CustomEvent(contract.acceptedEvent,{detail:result.event}));});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-social-command-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-social-command')){
  const marker="b.querySelectorAll('.friendAdd').forEach(x=>x.onclick=()=>{if(friendAddSuggested(x.dataset.fid)){";
  const replacement="b.querySelectorAll('.friendAdd').forEach(x=>x.onclick=()=>{ /* data-hv-social-command */ if(window.HonVietSocialCommandV1){const targetId=x.dataset.fid,detail={command:window.HonVietSocialCommandV1.create({commandId:'friend:add:'+today()+':'+targetId,operation:'addFriend',targetId}),context:{selfId:'player',friends:ensureFriends().list,requests:[],blocked:[]}};window.dispatchEvent(new CustomEvent('honviet:social-command-request',{detail}));if(!detail.result?.accepted){toast('⛔ Không thể kết giao người này');return;}}if(friendAddSuggested(x.dataset.fid)){";
  if(!html.includes(marker))throw new Error('Social Command Adapter: friendAdd hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Social Command Adapter v1: friendAddSuggested validates addFriend before legacy persistence');
