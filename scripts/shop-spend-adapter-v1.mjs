import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','shop-spend-bridge-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-shop-spend-v1">
(()=>{
  const contract=Object.freeze(${payload});
  window.HonVietShopSpendV1=Object.freeze({contract,source:'buyShop',command:'SpendResource'});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('data-hv-shop-spend-preflight')){
  const marker='  if(it.gold){ if(P.gold<it.gold){ toast(\'Không đủ vàng.\'); return; } P.gold-=it.gold; }';
  const replacement='  /* data-hv-shop-spend-preflight */\n  if(window.HonVietInventoryCommandV1&&(it.gold||it.gems)){const resource=it.gold?\'gold\':\'gems\',amount=it.gold||it.gems,detail={command:window.HonVietInventoryCommandV1.create({commandId:\'shop-spend:\'+P.shop.day+\':\'+k, type:\'SpendResource\', resource, amount}),context:{inventory:{resources:{gold:P.gold,gems:P.gems,shards:Object.values(P.shards||{}).reduce((sum,value)=>sum+(Number(value)||0),0),dreamEssence:econ().dreamEssence,spark:econ().spark,tinh:P.tinh,hoat:P.hoat},items:{}}}};window.dispatchEvent(new CustomEvent(\'honviet:inventory-command-request\',{detail}));if(!detail.result?.accepted){toast(\'⛔ Chưa đủ tài nguyên để mua\');return;}}'+marker;
  if(!html.includes(marker))throw new Error('Shop Spend Adapter: buyShop cost hook not found');
  html=html.replace(marker,replacement);
}
if(!html.includes('id="hv-shop-spend-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log('Shop Spend Adapter v1: buyShop validates SpendResource before legacy currency deduction');
