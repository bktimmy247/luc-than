import {readFileSync as r,writeFileSync as w} from 'node:fs';import {join} from 'node:path';import {basic,ultimate} from './acting.mjs';
const R='@REPO@',S='huyen-cam',V=JSON.parse(r('@GOC@/t/stats.json'));
const {domainModule,validateBrief}=await import(join(R,'scripts/hero/scaffold-lib.mjs'));
const d={basic:"Gảy một tiếng, làn âm rạch qua địch đối diện, gây 80% Công. Tiếng vọng bật sang 1 địch đứng gần nhất, gây 30% Công.",
 ultimate:"Kéo sợi dây duy nhất thành bảy dây giăng kín sân địch rồi chém ba nhịp trầm, bổng, dứt, gây tổng 100% Công lên toàn bộ địch. Sau chiêu để lại [Dây Căng] tới lượt kế của nhạc sư: mỗi lần một đồng đội ra tay, dây rung và chém toàn bộ địch thêm 20% Công, tối đa 5 lần.",
 passive:"Đánh theo tiếng động nên không đòn nào bị trượt. Mỗi lần một người trong đội ra tay, kể cả chính mình, nhạc sư ghi 1 [Âm]. Đủ 7 [Âm], dây đàn tự ngân: gây 25% Công lên toàn bộ địch, người góp [Âm] thứ bảy hồi 15 nộ, rồi đếm lại từ đầu."};
const brief={_help:"Ý tưởng và bộ chiêu chủ dự án duyệt 26/12/2026. Chỉ số gốc là đề xuất cân bằng giả lập; số của chiêu chỉnh ở HUYEN_CAM trong src/domain/combat/splus-mechanics.mjs.",
 key:'huyen_cam',slug:S,name:'Huyền Cầm Vô Mục',fullName:'Huyền Cầm Vô Mục - Một Dây Bảy Tiếng',he:'kim',faction:'an_ba_dao',archetype:'support',rarity:'ssr',color:'#c9783a',role:'Nhạc sư giữ nhịp cả đội',weapon:'Đàn bầu',gender:'Nam',age:'Trung niên',recommendedSlots:[3,4,5],
 introduction:'Nhạc sư nhắm mắt đi giữa chiến trường với cây đàn bầu một dây. Anh không nhìn trận đấu, anh nghe nó: mỗi lần đồng đội ra tay là một nhịp, đủ nhịp thì dây tự ngân.',
 voice:{lobby:'Ta không nhìn trận này… ta nghe nó. Và ngươi… vừa lỡ một nhịp.',ultimate:'Lắng.'},
 stats:V,
 kit:{passive:{name:'Nghe Phách Đếm Âm',desc:d.passive},basic:{name:'Nhất Huyền Điểm Phách',power:1,target:'enemy',hits:2,desc:d.basic},ultimate:{name:'Thất Âm Tỏa Trận',power:2,target:'aoe_enemy',hits:3,desc:d.ultimate}}};
validateBrief(brief);w(join(R,'docs/templates/hero-brief-huyen-cam.json'),JSON.stringify(brief,null,2)+'\n');
const meta=JSON.parse(r(join(R,'assets/characters',S,'runtime-meta.json'))),rows=JSON.parse(r('@GOC@/t/sfx-rows.json'));
let portrait='assets/characters/huyen-cam/portrait-00000000.webp';try{portrait=JSON.parse(r(join(R,'assets/characters',S,'hero.json'))).art.portrait;}catch{}
const hero={schema:'an-ba-dao-authored-hero/v1',id:brief.key,sourceId:'hero_splus_huyen_cam',slug:S,identityVersion:meta.assetRevision,
 host:{he:brief.he,faction:brief.faction,archetype:brief.archetype,rarity:brief.rarity,name:brief.name,role:brief.role,col:brief.color,stats:brief.stats},
 kit:{passive:{name:brief.kit.passive.name,desc:d.passive},basic:{name:brief.kit.basic.name,cost:0,desc:d.basic,fx:{kind:'damage',target:'enemy',power:1}},ultimate:{name:brief.kit.ultimate.name,cost:60,desc:d.ultimate,fx:{kind:'damage',target:'aoe_enemy',power:2}}},
 art:{portrait},clipsMeta:'runtime-meta.json',vfxBase:`assets/vfx/${S}/`,vfxMeta:`assets/vfx/${S}/provenance.json`,
 battle:{range:'ranged',tempo:{basic:1.3,ultimate:1},drawOnTop:true,
  strings:{memory:'huyenCam',vfx:'vfx-strings',cut:'vfx-string-cut',note:'vfx-note',alpha:.72,noteScale:.2,pad:1.25},
  events:{huyenCamRung:{vfx:'vfx-pluck',sfx:'huyen-cam-string',at:[.2,.45],scale:.8},huyenCamNgan:{vfx:'vfx-ring',sfx:'huyen-cam-ring',at:[0,.5],scale:1.9},huyenCamVong:{vfx:'vfx-nick',at:[0,.5],scale:1.1}},
  actions:{basic,ultimate},
  reactions:{hitCue:'huyen-cam-hit',hit:'hit',death:'fall-die',durationMs:1260}},
 sfx:Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.file])),surfaces:['roster','formation','hero-detail','battle'],
 approval:{animation:`${meta.assetRevision}: 6 clip của chủ dự án 26/12/2026; chờ chủ dự án duyệt trong trận`,vfx:'dây âm, lưỡi âm, vết chém cắt từ 3 clip hiệu ứng của chủ dự án; chờ duyệt',sfx:'TẠM THỜI: tiếng đàn bầu tổng hợp bằng mã, ghép tiếng chém có sẵn trong game, chờ tiếng của clip gốc; chờ nghe duyệt',timing:'chờ duyệt'}};
w(join(R,'assets/characters',S,'hero.json'),JSON.stringify(hero,null,2)+'\n');
let m=domainModule(brief,S,'2026-12-26').replace(/ \(scaffold 2026-12-26, scripts\/hero\/scaffold\.mjs\)/,' (ý tưởng chủ dự án duyệt 26/12/2026)').replace('huyen-cam/2026-12-26-scaffold','huyen-cam/2026-12-26').replaceAll('assets/characters/huyen-cam/portrait-00000000.webp',portrait);
w(join(R,'src/domain/hero/huyen-cam.mjs'),m);
