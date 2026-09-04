import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const inventoryContract=JSON.parse(readFileSync(join(root,'content','inventory-state-v1.json'),'utf8'));
const itemContract=JSON.parse(readFileSync(join(root,'content','item-domain-v1.json'),'utf8'));
const payload=JSON.stringify({inventory:inventoryContract,item:itemContract}).replace(/</g,'\\u003c');
const runtime=`<script id="hv-inventory-item-v1">
(()=>{
  if(window.HonVietInventoryItemV1)return;
  const contracts=Object.freeze(${payload}),resources=Object.freeze(contracts.inventory.resources);
  const integer=value=>Math.max(0,Math.floor(Number(value)||0)),clone=value=>JSON.parse(JSON.stringify(value));
  const normalize=state=>{const source=state?.resources&&typeof state.resources==='object'?state.resources:state,rs=Object.fromEntries(resources.map(key=>[key,integer(source?.[key])]));const items={};for(const [id,q] of Object.entries(state?.items||{}))items[id]=integer(q);return {schema:'hon-viet-inventory-state/v1',resources:rs,items};};
  const fail=(state,reason,detail={})=>({ok:false,reason,state:normalize(state),...detail});
  const addResource=(state,key,amount)=>{const next=normalize(state);if(!resources.includes(key))return fail(next,'unknown-resource',{resource:key});if(Number(amount)<0)return fail(next,'invalid-amount',{resource:key});const delta=integer(amount);next.resources[key]+=delta;return {ok:true,resource:key,delta,state:next};};
  const spendResource=(state,key,amount)=>{const next=normalize(state),cost=integer(amount);if(!resources.includes(key))return fail(next,'unknown-resource',{resource:key});if(next.resources[key]<cost)return fail(next,'insufficient-resource',{resource:key,required:cost,available:next.resources[key]});next.resources[key]-=cost;return {ok:true,resource:key,delta:-cost,state:next};};
  const addItem=(state,id,quantity=1)=>{const next=normalize(state),q=integer(quantity);if(!id||q<=0)return fail(next,'invalid-item-quantity',{itemId:id});next.items[id]=(next.items[id]||0)+q;return {ok:true,itemId:id,delta:q,state:next};};
  const spendItem=(state,id,quantity=1)=>{const next=normalize(state),q=integer(quantity);if(!id||q<=0)return fail(next,'invalid-item-quantity',{itemId:id});if((next.items[id]||0)<q)return fail(next,'insufficient-item',{itemId:id,required:q,available:next.items[id]||0});next.items[id]-=q;if(next.items[id]===0)delete next.items[id];return {ok:true,itemId:id,delta:-q,state:next};};
  const mergeItems=(state,recipe={})=>{const next=normalize(state),inputs=Object.entries(recipe.inputs||{}).map(([id,q])=>[id,integer(q)]),output=recipe.output||{};if(!output.itemId||!inputs.length||inputs.some(([,q])=>q<=0))return fail(next,'invalid-recipe');const missing=inputs.find(([id,q])=>(next.items[id]||0)<q);if(missing)return fail(next,'insufficient-item',{itemId:missing[0],required:missing[1],available:next.items[missing[0]]||0});for(const [id,q] of inputs){next.items[id]-=q;if(next.items[id]===0)delete next.items[id];}const outQ=integer(output.quantity||1);next.items[output.itemId]=(next.items[output.itemId]||0)+outQ;return {ok:true,operation:'merge',consumed:Object.fromEntries(inputs),produced:{itemId:output.itemId,quantity:outQ},state:next};};
  window.HonVietInventoryItemV1=Object.freeze({contracts,inventory:Object.freeze({normalize,addResource,spendResource}),item:Object.freeze({add:addItem,spend:spendItem,merge:mergeItems})});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-inventory-item-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Inventory + Item Adapter v1: resource and item APIs exposed without replacing legacy persistence');
