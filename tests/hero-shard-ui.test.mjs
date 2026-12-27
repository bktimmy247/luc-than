import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BBR_SHOP, buyBbrShop } from '../src/domain/festival/bach-bao-ruong.mjs';
import { SHOP_STALLS, prepareShopOpen } from '../src/domain/shop/shop-day.mjs';
const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const DATA = { heroes: { an:{rarity:'ssr',name:'AN'}, can:{rarity:'ss',name:'Cân Hồn'}, dinh:{rarity:'s',name:'Đinh Lôi'}, retired:{rarity:'a',name:'Tướng cũ'} }};
const heroTierLabel = r => r === 'ss' ? 'SR' : r.toUpperCase();
const portrait = (id, kind) => id === 'retired' ? null : 'actual/'+id+'/'+kind;
const extract = text => text.match(/  function shardTier\(id\) \{[\s\S]+?\n  \}/)?.[0];
const owners = [
  ['shop-runtime','shop-runtime-v1'],['bag-hall-runtime','bag-hall-v1'],['mail-hall-runtime','mail-hall-v1']
];
for(const [owner,fold] of owners) test(owner+' uses actual hero and same runtime in built fragment',()=>{
  const code=read('src/ui/'+owner+'.js');
  const live=read('src/ui/folded/'+fold+'-body.html');
  assert.ok(extract(code));
  assert.equal(extract(code),extract(live));
  const fn=new Function('DATA','heroTierLabel','characterAsset',extract(code)+'; return shardTier;')(DATA,heroTierLabel,portrait);
  for(const [id,label,cls] of [['an','SSR','t-ssr'],['can','SR','t-ss'],['dinh','S','t-s']])
    assert.deepEqual(fn(id),{label,cls,art:'actual/'+id+'/icon'});
  assert.equal(fn('retired').art,null);
  assert.equal(fn('missing').label,'');
});
test('shop shows actual offer tier and keeps stored SR accepted without reroll',()=>{
  const s=read('src/ui/shop-runtime.js');
  const body=s.match(/  function displayName\(it\) \{[\s\S]+?\n  \}/)[0];
  const f=new Function('DATA','heroTierLabel','characterAsset',extract(s)+body+';return displayName;')(DATA,heroTierLabel,portrait);
  assert.equal(f({k:'sh5ssr',hero:'can'}),'Mảnh tướng SR');
  assert.equal(f({k:'sh5ssr',hero:'an'}),'Mảnh tướng SSR');
  assert.equal(f({k:'sh10',name:'Gói ký ức bỏ quên',hero:'dinh'}),'Gói ký ức bỏ quên');
  const heroes={ssr:['an'],allSsr:['an','can'],nonSsr:['dinh'],allow:['an','can','dinh']};
  let first=prepareShopOpen({}, {day:12,heroes,rng:()=>0}).shop;
  first.stock.find(x=>x.k==='sh5ssr').hero='can';
  first.bought=['sh10'];
  const next=prepareShopOpen({shop:first},{day:12,heroes,rng:()=>0});
  assert.equal(next.shop.stock.find(x=>x.k==='sh5ssr').hero,'can');
  assert.deepEqual(next.shop.bought,['sh10']);
  assert.equal(SHOP_STALLS.find(x=>x.k==='sh10').gold,320);
  assert.equal(SHOP_STALLS.find(x=>x.k==='sh5ssr').gems,60);
  assert.match(s,/info.tone === 'shard' \? \(info.heroTier/);
  assert.match(s,/'t-ss': 'Sử thi · SS'/);
});
test('Tụ Bảo Các 8 SR stays 100 points and eight shards, not a new tier or grant',()=>{
  const item=BBR_SHOP.find(x=>x.id==='ss8');
  assert.deepEqual({id:item.id,pts:item.pts,sh_ss:item.sh_ss,name:item.name},{id:'ss8',pts:100,sh_ss:8,name:'8 mảnh SR'});
  const paid=buyBbrShop({bachBao:{pts:100},shardHero:'can',shards:{}},'ss8');
  assert.equal(paid.bachBao.pts,0);assert.equal(paid.shards.can,8);
  for(const path of ['src/ui/bach-bao-ruong-runtime.js','src/ui/folded/bach-bao-ruong-v1-body.html']){
    const code=read(path);
    assert.match(code,/sh_ss[^\n]+Mảnh SR/);
    assert.match(code,/giveHeroShards\?\.\('ss', n\)/);
    assert.match(code,/Rương Chí Bảo/);
  }
});
test('mail does not display a fixed unrelated portrait for hero fragments',()=>{
  const src=read('src/ui/mail-hall-runtime.js');
  for(const text of [src,read('src/ui/folded/mail-hall-v1-body.html')]){
    assert.doesNotMatch(text,/icon-manh-806cb26a/);
    assert.match(text,/img: shown.art, n: rw.shards/);
  }
});
