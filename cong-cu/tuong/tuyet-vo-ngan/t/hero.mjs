import {readFileSync as r,writeFileSync as w} from 'node:fs';import {join} from 'node:path';import {basic,ultimate} from './acting.mjs';
const R='@REPO@',S='tuyet-vo-ngan',V=JSON.parse(r('@GOC@/t/stats.json'));
const {domainModule,validateBrief}=await import(join(R,'scripts/hero/scaffold-lib.mjs'));
const d={basic:"Lướt qua 1 địch, ưu tiên kẻ đang mang [Vết Tuyết], rồi tới kẻ có Công cao nhất. Gây ngay 40% Công và để lại 1 [Vết Tuyết].",
 ultimate:"Hạ thấp người rồi hóa ba vệt lam xuyên qua kẻ mang nhiều [Vết Tuyết] nhất, không có thì kẻ ít % máu nhất. Một nhịp lặng, bông tuyết chạm vai, mọi vết chém nở thành cành băng rồi vỡ vụn. Tổng 200% Công nhân số địch còn sống (thấp nhất 280%), hơn nửa dồn vào cú cuối. Mọi [Vết Tuyết] trên kẻ đó mở theo cùng lúc.",
 passive:"Mỗi đòn đánh thường để lại 1 [Vết Tuyết] trong 2 hiệp, chồng tối đa 3 vết, có vết mới thì tính lại thời gian. Mọi vết mở ra cùng lúc khi địch dùng tuyệt kỹ, khi đủ 3 vết hoặc khi hết hiệp, mỗi vết gây 90% Công. Mở từ 2 vết trở lên thì mỗi vết mạnh thêm 15%."};
const brief={_help:"Ý tưởng và bộ chiêu chủ dự án duyệt 26/12/2026. Chỉ số gốc là đề xuất cân bằng giả lập; số của chiêu chỉnh ở TUYET trong src/domain/combat/splus-mechanics.mjs.",
 key:'tuyet_vo_ngan',slug:S,name:'Tuyết Vô Ngân',fullName:'Tuyết Vô Ngân - Kiếm Khách Không Dấu Chân',he:'thuy',faction:'an_ba_dao',archetype:'assassin',rarity:'ssr',color:'#4f9fdc',role:'Sát thủ để vết chém mở sau',weapon:'Trường kiếm',gender:'Nam',age:'Thanh niên',recommendedSlots:[3,4,5],
 introduction:'Kiếm khách đến từ vùng tuyết, đi qua không để lại dấu chân. Kẻ bị chém thường chưa biết mình đã trúng kiếm, cho tới khi bông tuyết đầu tiên chạm vai.',
 voice:{lobby:'Tuyết rơi không tiếng… kiếm của ta cũng vậy.',ultimate:'Lặng.'},
 stats:V,
 kit:{passive:{name:'Vết Tuyết Ngủ',desc:d.passive},basic:{name:'Nhất Bộ Vô Ngân',power:.4,target:'enemy',hits:1,desc:d.basic},ultimate:{name:'Nhất Thiểm Khai Tuyết',power:2.8,target:'enemy',hits:4,desc:d.ultimate}}};
validateBrief(brief);w(join(R,'docs/templates/hero-brief-tuyet-vo-ngan.json'),JSON.stringify(brief,null,2)+'\n');
const meta=JSON.parse(r(join(R,'assets/characters',S,'runtime-meta.json'))),rows=JSON.parse(r('@GOC@/t/sfx-rows.json'));
let portrait='assets/characters/tuyet-vo-ngan/portrait-00000000.webp';try{portrait=JSON.parse(r(join(R,'assets/characters',S,'hero.json'))).art.portrait;}catch{}
const hero={schema:'an-ba-dao-authored-hero/v1',id:brief.key,sourceId:'hero_splus_tuyet_vo_ngan',slug:S,identityVersion:meta.assetRevision,
 host:{he:brief.he,faction:brief.faction,archetype:brief.archetype,rarity:brief.rarity,name:brief.name,role:brief.role,col:brief.color,stats:brief.stats},
 kit:{passive:{name:brief.kit.passive.name,desc:d.passive},basic:{name:brief.kit.basic.name,cost:0,desc:d.basic,fx:{kind:'damage',target:'enemy',power:.4}},ultimate:{name:brief.kit.ultimate.name,cost:60,desc:d.ultimate,fx:{kind:'damage',target:'enemy',power:2.8}}},
 art:{portrait},clipsMeta:'runtime-meta.json',vfxBase:`assets/vfx/${S}/`,vfxMeta:`assets/vfx/${S}/provenance.json`,
 battle:{tempo:{basic:1.2,ultimate:1},drawOnTop:true,
  perch:{status:'vetTuyet',vfx:'vfx-scar',byStacks:2,at:[0,.5],scale:.78},
  events:{tuyetKhai:{vfx:'vfx-bloom',sfx:'tuyet-vo-ngan-open',at:[0,.5],scale:1.5}},
  actions:{basic,ultimate},
  reactions:{hitCue:'tuyet-vo-ngan-hit',hit:'hit',death:'fall-die',durationMs:1100}},
 sfx:Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.file])),surfaces:['roster','formation','hero-detail','battle'],
 approval:{animation:`${meta.assetRevision}: 6 clip của chủ dự án 26/12/2026; chờ chủ dự án duyệt trong trận`,vfx:'vết chém, cành băng, bông tuyết cắt từ clip hiệu ứng của chủ dự án; chờ duyệt',sfx:'TẠM THỜI: mượn tiếng kiếm và tiếng băng có sẵn trong game, chờ tiếng của clip gốc; chờ nghe duyệt',timing:'chờ duyệt'}};
w(join(R,'assets/characters',S,'hero.json'),JSON.stringify(hero,null,2)+'\n');
let m=domainModule(brief,S,'2026-12-26').replace(/ \(scaffold 2026-12-26, scripts\/hero\/scaffold\.mjs\)/,' (ý tưởng chủ dự án duyệt 26/12/2026)').replace('tuyet-vo-ngan/2026-12-26-scaffold','tuyet-vo-ngan/2026-12-26').replaceAll('assets/characters/tuyet-vo-ngan/portrait-00000000.webp',portrait);
w(join(R,'src/domain/hero/tuyet-vo-ngan.mjs'),m);
