import {readFileSync as r,writeFileSync as w} from 'node:fs';import {join} from 'node:path';import {basic,ultimate} from './acting.mjs';
const R='@REPO@',S='ky-nuong',V=JSON.parse(r('@GOC@/t/stats.json'));
const {domainModule,validateBrief}=await import(join(R,'scripts/hero/scaffold-lib.mjs'));
const d={basic:"Búng một quân cờ nước vào 1 địch hàng trước, gây 100% Công. Ưu tiên kẻ chưa đứng trên [Quân Cờ].",
 ultimate:"Trải bàn cờ nước dưới chân toàn địch. Kẻ có Công cao nhất hàng sau và kẻ có Máu tối đa cao nhất hàng trước bị đổi chỗ cho nhau, sau chiêu cả hai trúng [Lệch Thế]: chịu thêm 15% sát thương trong 2 hiệp. Sông tràn qua bàn cờ, gây tổng 100% Công lên mỗi địch. Rồi chiếu tướng kẻ còn ít % máu nhất, gây 100% Công nhân với số địch còn sống. Địch đang bị choáng, ngủ hoặc trói chân thì không đổi chỗ được, khi đó [Lệch Thế] đặt lên kẻ có Công cao nhất.",
 passive:"Mỗi đòn đánh thường để lại 1 [Quân Cờ] trên ô của mục tiêu, tối đa 3 ô, tồn tại 3 hiệp. Kẻ địch nào đứng trên ô đó chịu thêm 10% sát thương. Quân cờ gắn với ô, không đi theo người."};
const brief={_help:"Ý tưởng và bộ chiêu chủ dự án duyệt 26/12/2026. Chỉ số gốc là đề xuất cân bằng giả lập; số của chiêu chỉnh ở KY_NUONG trong src/domain/combat/splus-mechanics.mjs.",
 key:'ky_nuong',slug:S,name:'Thiên Cục Kỳ Nương',fullName:'Thiên Cục Kỳ Nương - Chiếu Tướng Bên Sông',he:'thuy',faction:'an_ba_dao',archetype:'mystic',rarity:'ssr',color:'#2f86c8',role:'Pháp sư khống chế thế trận',weapon:'Quân cờ',gender:'Nữ',age:'Thanh niên',recommendedSlots:[3,4,5],
 introduction:'Kỳ thủ ngồi trên quân cờ rồng, ít nói, hay cười, luôn tính trước ba nước. Bàn cờ của nàng là cả chiến trường, quân cờ là chính kẻ địch.',
 voice:{lobby:'Mời ngồi. Ván này, ta đi trước ba nước rồi.',ultimate:'Chiếu tướng.'},
 stats:V,
 kit:{passive:{name:'Quân Đã Đặt',desc:d.passive},basic:{name:'Lạc Tử Định Vị',power:1,target:'enemy',hits:1,desc:d.basic},ultimate:{name:'Thiên Cục Chiếu Tướng',power:2,target:'aoe_enemy',hits:4,desc:d.ultimate}}};
validateBrief(brief);w(join(R,'docs/templates/hero-brief-ky-nuong.json'),JSON.stringify(brief,null,2)+'\n');
const meta=JSON.parse(r(join(R,'assets/characters',S,'runtime-meta.json'))),rows=JSON.parse(r('@GOC@/t/sfx-rows.json'));
let portrait='assets/characters/ky-nuong/portrait-00000000.webp';try{portrait=JSON.parse(r(join(R,'assets/characters',S,'hero.json'))).art.portrait;}catch{}
const hero={schema:'an-ba-dao-authored-hero/v1',id:brief.key,sourceId:'hero_splus_ky_nuong',slug:S,identityVersion:meta.assetRevision,
 host:{he:brief.he,faction:brief.faction,archetype:brief.archetype,rarity:brief.rarity,name:brief.name,role:brief.role,col:brief.color,stats:brief.stats},
 kit:{passive:{name:brief.kit.passive.name,desc:d.passive},basic:{name:brief.kit.basic.name,cost:0,desc:d.basic,fx:{kind:'damage',target:'enemy',power:1}},ultimate:{name:brief.kit.ultimate.name,cost:60,desc:d.ultimate,fx:{kind:'damage',target:'aoe_enemy',power:2}}},
 art:{portrait},clipsMeta:'runtime-meta.json',vfxBase:`assets/vfx/${S}/`,vfxMeta:`assets/vfx/${S}/provenance.json`,
 battle:{range:'ranged',tempo:{basic:1.3,ultimate:1},drawOnTop:true,perch:{status:'quanCo',vfx:'vfx-piece',floor:true,scale:.62,dy:.02,slow:1},actions:{basic,ultimate},
  reactions:{hitCue:'ky-nuong-hit',hit:'hit',death:'fall-die',durationMs:1260}},
 sfx:Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.file])),surfaces:['roster','formation','hero-detail','battle'],
 approval:{animation:`${meta.assetRevision}: 6 clip của chủ dự án 25/12/2026; chờ chủ dự án duyệt trong trận`,vfx:'nước, bàn cờ, quân cờ cắt từ 3 clip hiệu ứng của chủ dự án; chờ duyệt',sfx:'TẠM THỜI: tiếng nước lấy từ các tướng hệ Thủy có sẵn trong game, chờ tiếng của clip gốc; chờ nghe duyệt',timing:'chờ duyệt'}};
w(join(R,'assets/characters',S,'hero.json'),JSON.stringify(hero,null,2)+'\n');
let m=domainModule(brief,S,'2026-12-26').replace(/ \(scaffold 2026-12-26, scripts\/hero\/scaffold\.mjs\)/,' (ý tưởng chủ dự án duyệt 26/12/2026)').replace('ky-nuong/2026-12-26-scaffold','ky-nuong/2026-12-26').replaceAll('assets/characters/ky-nuong/portrait-00000000.webp',portrait);
w(join(R,'src/domain/hero/ky-nuong.mjs'),m);
