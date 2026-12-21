/* LEGACY_ULT_SCENE_V1 */
// Owner 19/12/2026, after the first pass on the ten SSR heroes on the older runtimes (dim, shake, split numbers):
// "sao tự dưng e làm vfx kém thế? ... vfx ko biết cho trí tưởng tượng bay xa chút à? nhìn đơn điệu quá vậy? ... hãy
// sáng tạo đi". Each of the ten now casts its ultimate inside a scene of its own: a storm and a thunder array for Kỷ Vân,
// a ghost river for Linh Đồng, a poison bog and a gu swarm for Cổ Nương, a gale for Tiểu Phong, a blood moon of
// blossoms for Tịch Dao, a crimson battlefield for Hồng Thương, a void of masks for Bạch Diện, an ink painting for
// Lục Anh, a broth wave for Ông Phở and a fire ritual for Thầy Mo. Every pixel is painted offline by our own renderer
// (scripts/hero/build-legacy-ult-scenes.py, numpy + PIL, fixed seeds) into assets/vfx/legacy-ult/<hero>/; here the
// baked cells are only moved, scaled, faded and crossed (no ctx.filter, no shadowBlur, no per-pixel work), in two
// passes: under the units (grade, floor, light, smoke) and over them (strikes, volleys, debris). Additive cores are
// tinted and capped when baked, so nothing goes white (owner 17/12/2026). Damage never comes from here: the scene
// only listens to legacyUltFeel's begin/beat/end, so the totals stay the domain's.
const LEGACY_ULT_SCENE_ART={"bach-dien":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-30fe43f4.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-063f7d43.webp","rows":1},"hand":{"additive":false,"cellH":256,"cellW":96,"cols":2,"file":"lu-hand-3a55b3db.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-3ac0b458.webp","rows":1},"mask":{"additive":false,"cellH":384,"cellW":330,"cols":2,"file":"lu-mask-5f6d3f91.webp","rows":1},"shard":{"additive":false,"cellH":64,"cellW":64,"cols":4,"file":"lu-shard-8f3847a0.webp","rows":1}},"can-hon-phan-quan":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-13b144b2.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-3ecad0f0.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-4bffbe44.webp","rows":1},"pillar":{"additive":true,"cellH":512,"cellW":192,"cols":1,"file":"lu-pillar-ed6143cf.webp","rows":1},"scale":{"additive":false,"cellH":512,"cellW":512,"cols":1,"file":"lu-scale-d18c00ca.webp","rows":1},"seal":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-seal-21c4e0b6.webp","rows":1},"tablet":{"additive":false,"cellH":224,"cellW":96,"cols":2,"file":"lu-tablet-f98d4afe.webp","rows":1}},"chi-dien-hon-su":{"ash":{"additive":false,"cellH":24,"cellW":24,"cols":2,"file":"lu-ash-5d95b942.webp","rows":1},"circle":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-circle-31c9663e.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-9c6374e3.webp","rows":2},"effigy":{"additive":false,"cellH":160,"cellW":96,"cols":2,"file":"lu-effigy-39615407.webp","rows":1},"fire":{"additive":true,"cellH":224,"cellW":96,"cols":3,"file":"lu-fire-a32d5479.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-c2b6075e.webp","rows":1},"lantern":{"additive":false,"cellH":128,"cellW":128,"cols":2,"file":"lu-lantern-fc29a601.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-ba3dc923.webp","rows":1}},"co-nuong":{"bog":{"additive":false,"cellH":557,"cellW":1024,"cols":1,"file":"lu-bog-56518ab2.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-9eeff809.webp","rows":2},"drop":{"additive":false,"cellH":64,"cellW":64,"cols":1,"file":"lu-drop-744a31f6.webp","rows":1},"geyser":{"additive":true,"cellH":256,"cellW":96,"cols":3,"file":"lu-geyser-0961a53a.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":4,"file":"lu-glow-0e0dbb2a.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-58950074.webp","rows":1},"moth":{"additive":false,"cellH":72,"cellW":72,"cols":2,"file":"lu-moth-ae58026b.webp","rows":1},"sheen":{"additive":true,"cellH":557,"cellW":1024,"cols":1,"file":"lu-sheen-1307b959.webp","rows":1}},"dang-phat-yeu-co":{"bloom":{"additive":false,"cellH":512,"cellW":512,"cols":1,"file":"lu-bloom-456e68df.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-d3e22e9d.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-6e2da0cc.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-6d24d3d7.webp","rows":1},"roots":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-roots-ededd6f9.webp","rows":1},"vine":{"additive":false,"cellH":384,"cellW":128,"cols":3,"file":"lu-vine-bc1a09c0.webp","rows":1}},"hong-thuong":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-e725667d.webp","rows":2},"feather":{"additive":false,"cellH":128,"cellW":48,"cols":2,"file":"lu-feather-2cec2837.webp","rows":1},"form":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-form-f00ab4db.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":3,"file":"lu-glow-e3012e22.webp","rows":1},"lance":{"additive":true,"cellH":512,"cellW":64,"cols":1,"file":"lu-lance-8dd68c65.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-e6d60d65.webp","rows":1}},"khac-an-lao-tuong":{"chip":{"additive":false,"cellH":40,"cellW":40,"cols":3,"file":"lu-chip-b184202f.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-3ac0bdd1.webp","rows":2},"cracks":{"additive":false,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-cracks-b3952f54.webp","rows":1},"dust":{"additive":false,"cellH":128,"cellW":128,"cols":2,"file":"lu-dust-f651a262.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-8949b5f6.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-f7c7642a.webp","rows":1},"print":{"additive":false,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-print-00112286.webp","rows":1},"seal":{"additive":false,"cellH":384,"cellW":384,"cols":1,"file":"lu-seal-9f36f17e.webp","rows":1}},"ky-van":{"array":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-array-744c2bbb.webp","rows":1},"bolt":{"additive":true,"cellH":512,"cellW":128,"cols":3,"file":"lu-bolt-96d4c14a.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-911f7ae4.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":4,"file":"lu-glow-d09dfa52.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-62cc14b2.webp","rows":1},"needle":{"additive":false,"cellH":384,"cellW":48,"cols":1,"file":"lu-needle-f71494f2.webp","rows":1},"scorch":{"additive":false,"cellH":256,"cellW":256,"cols":1,"file":"lu-scorch-56f7c29a.webp","rows":1}},"linh-dong":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-67d484e4.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":4,"file":"lu-glow-80133351.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-e935a30b.webp","rows":1},"river":{"additive":true,"cellH":557,"cellW":1024,"cols":1,"file":"lu-river-c8f5ef17.webp","rows":1},"seal":{"additive":true,"cellH":512,"cellW":512,"cols":1,"file":"lu-seal-e162a428.webp","rows":1},"wisp":{"additive":true,"cellH":160,"cellW":96,"cols":3,"file":"lu-wisp-af2325b1.webp","rows":1}},"luc-anh":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-9cae27ec.webp","rows":2},"drop":{"additive":false,"cellH":96,"cellW":96,"cols":3,"file":"lu-drop-6bdb7445.webp","rows":1},"enso":{"additive":false,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-enso-7a51db74.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-9a9dd277.webp","rows":1},"inkfall":{"additive":false,"cellH":225,"cellW":312,"cols":8,"file":"lu-inkfall-b0a07408.webp","rows":8},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-089d229a.webp","rows":1},"mountains":{"additive":false,"cellH":260,"cellW":800,"cols":1,"file":"lu-mountains-9e4e68c6.webp","rows":1},"stroke":{"additive":false,"cellH":192,"cellW":1024,"cols":1,"file":"lu-stroke-1ed88735.webp","rows":2}},"mong-diep-lang":{"bubble":{"additive":true,"cellH":128,"cellW":128,"cols":2,"file":"lu-bubble-0e32063f.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-0265ca91.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-78518fae.webp","rows":1},"jelly":{"additive":true,"cellH":128,"cellW":128,"cols":2,"file":"lu-jelly-150981b3.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-ca18a07f.webp","rows":1},"ring":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-ring-9fd91bd3.webp","rows":1},"spray":{"additive":true,"cellH":128,"cellW":128,"cols":2,"file":"lu-spray-cc195d81.webp","rows":1}},"ong-pho":{"bits":{"additive":false,"cellH":64,"cellW":64,"cols":2,"file":"lu-bits-02fb5617.webp","rows":1},"broth":{"additive":false,"cellH":557,"cellW":1024,"cols":1,"file":"lu-broth-a3c6a36a.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-ee0628b0.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-654c6cc4.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-34f22ad6.webp","rows":1},"noodle":{"additive":false,"cellH":64,"cellW":256,"cols":1,"file":"lu-noodle-96cb1318.webp","rows":1},"puff":{"additive":false,"cellH":128,"cellW":128,"cols":2,"file":"lu-puff-494da458.webp","rows":1},"wave":{"additive":false,"cellH":320,"cellW":768,"cols":1,"file":"lu-wave-938ecc32.webp","rows":1}},"tam-ti-lao-mau":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-5449a35e.webp","rows":2},"cocoon":{"additive":false,"cellH":176,"cellW":112,"cols":2,"file":"lu-cocoon-410056e6.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-9b732d7e.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-eae09f5c.webp","rows":1},"moth":{"additive":false,"cellH":72,"cellW":72,"cols":2,"file":"lu-moth-3ba6770c.webp","rows":1},"shred":{"additive":false,"cellH":48,"cellW":48,"cols":2,"file":"lu-shred-576a0c42.webp","rows":1},"thread":{"additive":true,"cellH":16,"cellW":512,"cols":1,"file":"lu-thread-830720e9.webp","rows":1},"web":{"additive":false,"cellH":512,"cellW":512,"cols":1,"file":"lu-web-79e6cdf0.webp","rows":1}},"thay-mo":{"ash":{"additive":false,"cellH":24,"cellW":24,"cols":2,"file":"lu-ash-18ce0686.webp","rows":1},"circle":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-circle-cfe5629d.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-e91b4e58.webp","rows":2},"flame":{"additive":true,"cellH":224,"cellW":96,"cols":3,"file":"lu-flame-e2b63c0a.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-55e35da3.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-ae0a7f63.webp","rows":1},"talisman":{"additive":false,"cellH":112,"cellW":48,"cols":2,"file":"lu-talisman-37fb982f.webp","rows":1}},"thiet-hac-dao-nhan":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-22d8f7de.webp","rows":2},"crane":{"additive":false,"cellH":112,"cellW":192,"cols":2,"file":"lu-crane-3f532349.webp","rows":1},"feather":{"additive":false,"cellH":112,"cellW":32,"cols":2,"file":"lu-feather-619348c3.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-d54ef4b7.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-22adca0d.webp","rows":1},"ring":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-ring-01308c92.webp","rows":1},"shadow":{"additive":false,"cellH":112,"cellW":192,"cols":2,"file":"lu-shadow-8aa79142.webp","rows":1}},"thiet-thi-ma-quan":{"bone":{"additive":false,"cellH":40,"cellW":40,"cols":2,"file":"lu-bone-48944f97.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-37ae9f00.webp","rows":2},"fire":{"additive":true,"cellH":256,"cellW":96,"cols":3,"file":"lu-fire-e4926762.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-e43e069a.webp","rows":1},"hand":{"additive":false,"cellH":160,"cellW":96,"cols":2,"file":"lu-hand-28382af8.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-1008a212.webp","rows":1},"ring":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-ring-3bae3230.webp","rows":1},"tomb":{"additive":false,"cellH":128,"cellW":96,"cols":3,"file":"lu-tomb-08135e72.webp","rows":1}},"tich-dao":{"bloom":{"additive":true,"cellH":384,"cellW":384,"cols":1,"file":"lu-bloom-378d3273.webp","rows":1},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-301228b7.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-c4f034d2.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-27c7c893.webp","rows":1},"mark":{"additive":true,"cellH":512,"cellW":512,"cols":1,"file":"lu-mark-31619492.webp","rows":1},"moon":{"additive":true,"cellH":256,"cellW":256,"cols":1,"file":"lu-moon-de6ebd02.webp","rows":1},"petal":{"additive":false,"cellH":48,"cellW":48,"cols":4,"file":"lu-petal-b8b7f938.webp","rows":1},"slash":{"additive":true,"cellH":160,"cellW":512,"cols":1,"file":"lu-slash-db9a4eed.webp","rows":2}},"tieu-phong":{"blade":{"additive":true,"cellH":192,"cellW":512,"cols":1,"file":"lu-blade-6646414d.webp","rows":2},"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-aeaa8cba.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-7d16e84f.webp","rows":1},"leaf":{"additive":false,"cellH":48,"cellW":48,"cols":4,"file":"lu-leaf-391bafb8.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-cc1455b1.webp","rows":1},"swirl":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-swirl-bc5fdf91.webp","rows":1},"tornado":{"additive":true,"cellH":512,"cellW":192,"cols":1,"file":"lu-tornado-606771f5.webp","rows":1}},"truc-nhan-vo-cot":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-ee6d7845.webp","rows":2},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-f8e94d51.webp","rows":1},"leaf":{"additive":false,"cellH":24,"cellW":96,"cols":2,"file":"lu-leaf-8b83b935.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-21ff4761.webp","rows":1},"ring":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-ring-3911a18e.webp","rows":1},"stalk":{"additive":false,"cellH":512,"cellW":64,"cols":3,"file":"lu-stalk-b5180646.webp","rows":1}},"xich-nhat-dao-dong":{"cloud":{"additive":false,"cellH":435,"cellW":800,"cols":1,"file":"lu-cloud-39eabf19.webp","rows":2},"flare":{"additive":true,"cellH":384,"cellW":128,"cols":2,"file":"lu-flare-597bce90.webp","rows":1},"glow":{"additive":true,"cellH":64,"cellW":64,"cols":2,"file":"lu-glow-5f9b261d.webp","rows":1},"light":{"additive":true,"cellH":435,"cellW":800,"cols":1,"file":"lu-light-f8c37a63.webp","rows":1},"moon":{"additive":false,"cellH":512,"cellW":512,"cols":1,"file":"lu-moon-9ff6695f.webp","rows":1},"ring":{"additive":true,"cellH":512,"cellW":512,"cols":1,"file":"lu-ring-8a3bd78f.webp","rows":1},"scorch":{"additive":true,"cellH":1024,"cellW":1024,"cols":1,"file":"lu-scorch-cf59c064.webp","rows":1},"sun":{"additive":true,"cellH":512,"cellW":512,"cols":1,"file":"lu-sun-b2e88440.webp","rows":1}}};
const LEGACY_ULT_SCENE_BASE='assets/vfx/legacy-ult/';
const legacyUltScene=(()=>{
 let cur=null,lastError=null;const fading=[];
 const rand=(i,s)=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v);};
 const sm=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t);};
 const skipping=()=>typeof __hvIsSkipping==='function'&&__hvIsSkipping();
 const reduced=()=>typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
 const unitById=id=>typeof getUnit==='function'?getUnit(id):null;
 function bodyH(u){try{const b=typeof battleCharacterBody==='function'&&battleCharacterBody(u);const h=b&&(b.height||b.bodyH);if(h>0)return Math.min(260,Math.max(90,h));}catch(_){}return 150;}
 function image(slug,key){
  const c=LEGACY_ULT_SCENE_ART[slug]&&LEGACY_ULT_SCENE_ART[slug][key];if(!c)return null;
  const cache=typeof window!=='undefined'?window.__HV_NATIVE_ATLAS_CACHE:null;if(!cache)return null;
  const src=LEGACY_ULT_SCENE_BASE+slug+'/'+c.file;
  const im=cache.ensure('legacy-ult:'+slug+':'+key,{src,cols:c.cols,rows:c.rows,cellW:c.cellW,cellH:c.cellH,atlasWidth:c.cols*c.cellW,atlasHeight:c.rows*c.cellH});
  return im&&im.complete&&im.naturalWidth>0?im:null;
 }
 function warm(slug){if(!LEGACY_ULT_SCENE_ART[slug])return;for(const key of Object.keys(LEGACY_ULT_SCENE_ART[slug]))image(slug,key);}
 // ---- drawing helpers (world space; callers wrap the whole scene in save/restore)
 function cell(k,key,i,x,y,w,h,alpha,blend){
  if(!(alpha>.003)||!(w>0)||!(h>0))return;const c=LEGACY_ULT_SCENE_ART[k.slug][key];const im=c&&image(k.slug,key);if(!im)return;
  const ctx=k.ctx;ctx.globalAlpha=Math.min(1,alpha);ctx.globalCompositeOperation=blend||(c.additive?'lighter':'source-over');
  ctx.drawImage(im,(i%c.cols)*c.cellW,Math.floor(i/c.cols)*c.cellH,c.cellW,c.cellH,x,y,w,h);
 }
 function sprite(k,key,i,x,y,w,h,rot,alpha,blend){
  if(!(alpha>.003))return;const ctx=k.ctx;ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);if(w<0){ctx.scale(-1,1);w=-w;}
  cell(k,key,i,-w/2,-h/2,w,h,alpha,blend);ctx.restore();
 }
 // a square sigil on the floor: squashed into perspective and turning
 function floorSigil(k,key,x,y,D,rot,alpha,squash=.42){
  if(!(alpha>.003)||!(D>2))return;const ctx=k.ctx;ctx.save();ctx.translate(x,y);ctx.scale(1,squash);ctx.rotate(rot);
  cell(k,key,0,-D/2,-D/2,D,D,alpha);ctx.restore();
 }
 function grade(k,rgb,amt){
  if(!(amt>.003))return;const ctx=k.ctx;ctx.globalCompositeOperation='multiply';ctx.globalAlpha=Math.min(1,amt);
  ctx.fillStyle='rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')';ctx.fillRect(-200,-200,k.W+400,k.H+400);
 }
 function smoke(k,a0,a1,speed){
  const {W,H,t}=k,m=90,d0=Math.sin(t*speed*.00021)*m*.8,d1=Math.cos(t*speed*.00017+1)*m*.8;
  cell(k,'cloud',1,-m+d1,-m*.6,W+2*m,H+1.2*m,a1*k.lv,'source-over');
  cell(k,'cloud',0,-m+d0,-m*.6-Math.sin(t*.0003)*10,W+2*m,H+1.2*m,a0*k.lv,'source-over');
 }
 function light(k,a){cell(k,'light',0,0,0,k.W,k.H,a,'lighter');}
 // 1024x557 floor cells are baked around world (1150,560); move them under the real foes
 function floorCell(k,key,a,blend,clipR){
  const ctx=k.ctx;if(clipR!=null){if(!(clipR>2))return;ctx.save();ctx.beginPath();ctx.ellipse(k.fx,k.fy+30,clipR,clipR*.42,0,0,Math.PI*2);ctx.clip();}
  cell(k,key,0,k.fx-1150,k.fy+40-560,k.W,k.H,a,blend);if(clipR!=null)ctx.restore();
 }
 const since=(k,h)=>k.age-h.at;
 const struck=(k,h)=>(h.targets&&h.targets.length?h.targets:k.foes.map(f=>f.id)).map(id=>k.byId.get(id)).filter(Boolean);
 function zoomTo(k,x,y,z){if(reduced()||!(z>0)||typeof cameraZoom==='undefined')return;try{cameraFocus={x,y};cameraZoom=Math.max(cameraZoom,z);}catch(_){}}

 // ---- helpers of the authored set
 const pre=k=>sm(k.age/Math.max(300,k.hitAt||1200));
 const after=k=>k.hits.length?k.age-k.hits[0].at:-1;
 function hitAge(k,f){for(const h of k.hits)if(!h.targets||h.targets.includes(f.id))return k.age-h.at;return -1;}
 // an upright sprite whose base stays on the floor line: it grows out of the ground (clipped below the line) and
 // pivots round its base
 function stem(k,key,i,x,y,w,h,rot,up,alpha){if(!(up>0)||!(alpha>.003))return;const ctx=k.ctx;ctx.save();ctx.beginPath();ctx.rect(x-h*1.2,y-h*1.6,h*2.4,h*1.6+2);ctx.clip();
  ctx.translate(x,y+h*(1-up));ctx.rotate(rot||0);cell(k,key,i,-w/2,-h,w,h,alpha,'source-over');ctx.restore();}
 function vines(k,f,i,which,pr){const a=hitAge(k,f);
  for(const j of which){const R=q=>rand(i*7+j+381,q),dx=(j-2)*f.h*.22+(R(1)-.5)*10,h=f.h*(1.1+R(2)*.4),grow=sm((pr-.1-j*.05)/.6);
   let lean=(R(3)-.5)*.3,up=grow,al=k.lv;if(a>=0){const s=sm(a/120);lean+=-Math.sign(dx||1)*.35*s;up=Math.min(1.25,grow+.25*s);al*=1-sm((a-1400)/700);}
   stem(k,'vine',(i+j)%3,f.x+dx,f.y+6,h*.6,h,lean+Math.sin(k.t*.003+j)*.03,up,al);}}
 function crane(k,f,i,pr){const ang=k.t*.0016*(i%2?1:-1)+i/7*6.28,r=(480-200*pr)*(.85+.15*Math.sin(i*2.1)),y=f.y-300-60*Math.sin(i*1.7)+Math.sin(ang)*r*.18;
  return {x:f.x+Math.cos(ang)*r,y,ang,s:230+40*Math.sin(i)};}
 function tombs(k,f,list,pr,a0){list.forEach(([dx,dy],i)=>{const up=sm((pr-i*.1)/.5),sink=a0>=0?sm((a0-900)/700):0;
  stem(k,'tomb',i%3,f.x+dx,f.y+dy,96,128,(i%2?.08:-.06),up*(1-sink),k.lv);});}
 function bamboo(k,f,back,pr,a0){for(let i=0;i<10;i++){const ang=i/10*6.28+.3,sy=Math.sin(ang);if(back!==(sy<0))continue;const R=q=>rand(i+701,q);
  const bx=f.x+Math.cos(ang)*(150+R(1)*30),by=f.y+8+sy*42,h=360+R(2)*140,up=sm((pr-.05-i*.04)/.5);
  let rot=(R(3)-.5)*.08;if(a0>=0)rot+=-Math.cos(ang)*.26*sm(a0/180);
  stem(k,'stalk',i%3,bx,by,34,h,rot,up,k.lv*(a0>2400?1-sm((a0-2400)/700):1));}}
 // ---- the ten scenes. k: {ctx,W,H,t,age,lv,end,slug,foes[{id,x,y,h}],byId,fx,fy,ax,ay,dir,hits[],n}
 const SCENES={
  'ky-van':{ // Thiên Lôi Châm Trận: a storm, a golden thunder array under the foes, a needle and a bolt per strike
   under(k){const {t,age,lv}=k;let flick=0;for(const h of k.hits){const a=since(k,h);if(a>=0&&a<700)flick+=Math.exp(-a/140)*(a%90<45?1:.55);}
    grade(k,[.3,.29,.5],lv*.92);
    const open=sm((age-150)/700),kick=k.hits.reduce((s,h)=>s+sm(since(k,h)/260)*.5,0);
    floorSigil(k,'array',k.fx,k.fy+30,760*open*(1+.03*Math.min(1,flick)),t*.0003+kick,lv*open*(.5+.35*Math.min(1,flick)+.15*Math.sin(t*.006)));
    for(const h of k.hits)for(const f of struck(k,h)){const a=since(k,h);if(a<40)continue;cell(k,'scorch',0,f.x-95,f.y-22,190,62,lv*.85*sm((a-40)/120),'source-over');}
    light(k,lv*Math.min(1,.7+.5*flick));
    smoke(k,.96,.6,1.4);
    for(let i=0;i<46;i++){const R=n=>rand(i+11,n),p=((t*(.0009+R(1)*.0006)+R(2))%1),x=R(3)*1800-100+p*120,y=-60+p*980;
     sprite(k,'glow',3,x,y,3,44+R(4)*30,-.12,lv*(.22+.2*R(5)),'lighter');}
   },
   over(k){const {t,age,lv}=k;
    for(const h of k.hits)for(const f of struck(k,h)){const a=since(k,h);if(a<0||a>2600+(k.end==null?1e9:0))continue;
     const top=-60,foot=f.y+4,fall=sm(a/90),ny=top+(foot-top)*fall;
     // the needle: slams down, then stays planted, crackling
     const nh=190,nw=26,live=k.end==null?1:1-sm((age-k.end-300)/500);
     sprite(k,'needle',0,f.x+(rand(h.k||0,3)-.5)*16,ny-nh/2,nw,nh,(rand(h.k||0,4)-.5)*.12,lv*live,'source-over');
     if(a>=90)sprite(k,'glow',1,f.x,foot-4,70,26,0,lv*live*(.45+.35*Math.sin(t*.03+(h.k||0))),'lighter');
     // the bolt from the storm onto the foe
     if(a>=50&&a<520){const fa=a<110?1:Math.exp(-(a-110)/150),fl=(Math.floor(a/45)%2)?.65:1;
      const bx=f.x,by=f.y-f.h*.5,len=by+80;cell(k,'bolt',(h.k||0)%3,bx-60,-80,120,len,lv*fa*fl*.68,'lighter');
      sprite(k,'glow',2,bx,by,f.h*1.2,f.h*1.2,0,lv*fa*.32,'lighter');}
     // sparks thrown off the strike
     if(a>=50&&a<650)for(let s=0;s<7;s++){const R=n=>rand((h.k||0)*13+s,n),p=(a-50)/600,ang=R(1)*Math.PI*2,d=p*(60+R(2)*90);
      sprite(k,'glow',s%2,f.x+Math.cos(ang)*d,f.y-f.h*.5+Math.sin(ang)*d*.7+p*p*60,18,18,0,lv*(1-p),'lighter');}
    }
    const last=k.hits.length&&k.n&&k.hits[k.hits.length-1].k===k.n-1?k.hits[k.hits.length-1]:null;
    if(last){const a=since(k,last);if(a>=0&&a<900){const p=a/900;floorSigil(k,'array',k.fx,k.fy+30,760*(1+p*.8),t*.0003,lv*(1-p)*.8);zoomTo(k,k.fx,k.fy-90,.05*(1-p));}}
   }},
  'linh-dong':{ // a ghost river at night; wisps with hollow eyes stream through the foes on each sweep, souls rise
   under(k){const {t,age,lv}=k;
    grade(k,[.2,.33,.38],lv*.92);
    const open=sm(age/600);
    k.ctx.save();k.ctx.translate(Math.sin(t*.0007)*40,0);floorCell(k,'river',lv*open*.9,'lighter');k.ctx.restore();
    k.ctx.save();k.ctx.translate(-Math.sin(t*.0005+1)*60+((t*.04)%120)-60,6);floorCell(k,'river',lv*open*.45,'lighter');k.ctx.restore();
    const lastSweep=k.hits.length>=3?k.hits[2]:null;
    if(lastSweep){const a=since(k,lastSweep);for(const f of k.foes){const p=sm(a/260);floorSigil(k,'seal',f.x,f.y+8,(120+90*p)*(1+.25*Math.exp(-a/300)),-t*.0008,lv*p*(.55+.45*Math.exp(-a/500)));}}
    light(k,lv*(.8+.15*Math.sin(t*.002)));
    smoke(k,.92,.55,.6);
    for(let i=0;i<14;i++){const R=n=>rand(i+31,n),side=i%3,x=side===0?60+R(1)*260:side===1?1300+R(1)*260:220+R(1)*1160,y=side===2?60+R(2)*170:140+R(2)*480;
     const bob=Math.sin(t*.002+i*2)*12,s=.45+R(3)*.35,a=lv*sm((age-200-i*60)/500)*(.45+.25*Math.sin(t*.004+i));
     sprite(k,'wisp',i%3,x,y+bob,96*s,160*s,Math.sin(t*.0013+i)*.06,a,'lighter');}
   },
   over(k){const {t,age,lv}=k;
    const rows=[];for(const f of k.foes){const r=rows.find(r=>Math.abs(r.y-f.y)<50);if(r){r.n++;r.y=(r.y*(r.n-1)+f.y)/r.n;r.h=Math.max(r.h,f.h);}else rows.push({y:f.y,h:f.h,n:1});}
    k.hits.forEach((h,si)=>{const a=since(k,h);if(a<-120||a>900)return;
     rows.forEach((row,ri)=>{for(let j=0;j<7;j++){const R=n=>rand(si*31+ri*7+j,n),st=-120+j*55+R(1)*30,p=(a-st)/560;if(p<0||p>1)continue;
      const x=k.fx-k.dir*(420-p*980),y=row.y-row.h*(.35+R(2)*.35)+Math.sin(p*9+j)*14,s=.55+R(3)*.35;
      for(let g=2;g>=0;g--)sprite(k,'wisp',(j+si)%3,x-k.dir*g*34,y,96*s*k.dir*-1,160*s,k.dir*1.35,lv*(g?.25/g:1)*Math.sin(p*Math.PI),'lighter');}});
     for(const f of struck(k,h))for(let o=0;o<2;o++){const R=n=>rand(si*17+o+f.x,n),p=(a-o*90)/900;if(p<0||p>1)continue;
      sprite(k,'glow',o?1:0,f.x+(R(1)-.5)*40+Math.sin(p*8+o)*10,f.y-f.h*.55-p*170,26,26,0,lv*(1-p)*Math.min(1,p*6),'lighter');}});
    const last=k.hits.length>=3?k.hits[2]:null;if(last){const a=since(k,last);if(a>=0&&a<800)zoomTo(k,k.fx,k.fy-90,.045*(1-a/800));}
   }},
  'co-nuong':{ // a poison bog under the foes; the gu swarm dives onto them two by two; the last pair bursts geysers
   hitsAt:[1560,1860,2460,2760,3360,3660],
   under(k){const {t,age,lv}=k,grow=sm((age-200)/900);
    grade(k,[.32,.27,.38],lv*.92);
    floorCell(k,'bog',lv*.95,'source-over',60+grow*640);
    floorCell(k,'sheen',lv*grow*(.55+.25*Math.sin(t*.004)),'lighter',60+grow*620);
    light(k,lv*(.8+.15*Math.sin(t*.003)));
    for(let i=0;i<26;i++){const R=n=>rand(i+51,n),life=1400+R(1)*1400,p=((age+R(2)*life)%life)/life,ang=R(3)*Math.PI*2,r=R(4)*420*grow;
     const x=k.fx+Math.cos(ang)*r,y=k.fy+30+Math.sin(ang)*r*.42-p*30,s=(8+R(5)*16)*(p<.85?1:1+(p-.85)*6);
     sprite(k,'glow',2,x,y,s,s,0,lv*grow*(p<.85?.7:(1-p)*4),'lighter');}
    k.hits.forEach((h,hi)=>{if(hi<4)return;const a=since(k,h);if(a<0||a>1100)return;const p=a/1100;
     for(const f of k.foes){const hh=f.h*(1.4+.5*Math.sin(f.x))*sm(a/140)*(1-sm((a-600)/500));
      sprite(k,'geyser',(hi+Math.round(f.x))%3,f.x,f.y-hh/2+10,f.h*.75,hh,0,lv*(1-p*.6),'lighter');}});
    smoke(k,.94,.6,.9);
   },
   over(k){const {t,age,lv}=k,spec=SCENES['co-nuong'];
    // the swarm: 16 moths spiral out of her, hover over the foes, and dive at each predicted contact
    const hx=k.fx,hy=k.fy-170;
    for(let i=0;i<16;i++){const R=n=>rand(i+71,n),out=sm((age-100-i*40)/700),ang=t*.0016*(R(1)>.5?1:-1)+R(2)*6.28;
     let x=k.ax+(hx+Math.cos(ang)*(180+R(3)*120)-k.ax)*out,y=k.ay-90+(hy+Math.sin(ang)*(60+R(4)*50)-(k.ay-90))*out-Math.sin(out*Math.PI)*120;
     const hi=i%6,T=spec.hitsAt[hi],f=k.foes[(i+hi)%Math.max(1,k.foes.length)];
     if(f){const d=(age-(T-240))/240;if(d>0&&d<1.6){const q=d<1?sm(d):1,back=d<1?0:sm((d-1)/.6);const tx=f.x,ty=f.y-f.h*.5;x=x+(tx-x)*q*(1-back);y=y+(ty-y)*q*(1-back);}}
     const s=26+R(5)*14;sprite(k,'moth',Math.floor(t/70+i)%2,x,y,s*(Math.cos(t*.01+i)>0?1:-1),s,Math.sin(t*.004+i)*.4,lv*out,'source-over');
     sprite(k,'glow',0,x,y,s*1.4,s*1.4,0,lv*out*.25,'lighter');}
    k.hits.forEach((h,hi)=>{const a=since(k,h);if(a<0||a>700)return;
     for(const f of struck(k,h)){sprite(k,'glow',hi%2,f.x,f.y-f.h*.5,f.h*1.1,f.h*1.1,0,lv*Math.exp(-a/180)*.8,'lighter');
      for(let d=0;d<7;d++){const R=n=>rand(hi*19+d+f.x,n),p=a/700,ang=-Math.PI*(.15+R(1)*.7),v=140+R(2)*160;
       sprite(k,'drop',0,f.x+Math.cos(ang)*v*p,f.y-f.h*.5+Math.sin(ang)*v*p+p*p*260,14,20,ang+Math.PI/2,lv*(1-p),'source-over');}}});
    const last=k.hits.length>=6?k.hits[5]:null;if(last){const a=since(k,last);if(a>=0&&a<900)zoomTo(k,k.fx,k.fy-80,.05*(1-a/900));}
   }},
  'tieu-phong':{ // a gale: crescent blades on wave one, tornadoes on every foe on wave two, one giant cyclone on three
   under(k){const {t,age,lv}=k;const wave=k.hits.reduce((m,h)=>Math.max(m,h.wave||0),-1);
    grade(k,[.4,.5,.46],lv*.85);
    const sp=1+Math.max(0,wave)*1.4;
    floorSigil(k,'swirl',k.fx,k.fy+30,(520+wave*120)*sm(age/600),-t*.0012*sp,lv*(.45+.15*Math.max(0,wave)));
    light(k,lv*(.8+.1*Math.sin(t*.003)));
    k.ctx.save();k.ctx.translate(((t*.05*sp)%180)*k.dir,0);smoke(k,.9,.55,2.2);k.ctx.restore();
    // tornadoes: one on each foe from wave two, one giant over the whole formation on wave three
    const tw=k.hits.filter(h=>(h.wave||0)>=1);const seen=new Set();
    for(const h of tw){const key=(h.wave)+':'+(h.targets||[]).join(',');if(seen.has(key))continue;seen.add(key);const a=since(k,h);if(a<0||a>1300)continue;
     const grow=sm(a/220),fade=1-sm((a-800)/500);
     if(h.wave===1)for(const f of struck(k,h)){const hh=f.h*2.2*grow,w=f.h*.95*(1+.06*Math.sin(t*.03+f.x));sprite(k,'tornado',0,f.x+Math.sin(t*.02+f.x)*6,f.y-hh/2+16,w,hh,0,lv*fade*.85,'lighter');}}
    const giant=k.hits.find(h=>h.wave===2);if(giant){const a=since(k,giant);if(a>=0&&a<1700){const g=sm(a/300),fade=1-sm((a-1100)/600);
     sprite(k,'tornado',0,k.fx,k.fy-330*g+20,(380+20*Math.sin(t*.02))*g,700*g,0,lv*fade*.9,'lighter');floorSigil(k,'swirl',k.fx,k.fy+30,900*g,-t*.004,lv*fade*.8);zoomTo(k,k.fx,k.fy-120,.05*fade);}}
   },
   over(k){const {t,age,lv}=k;const wave=k.hits.reduce((m,h)=>Math.max(m,h.wave||0),-1),sp=1+Math.max(0,wave)*1.6;
    // leaves stream across the whole frame with the wind, faster with every wave
    for(let i=0;i<44;i++){const R=n=>rand(i+91,n),life=(2600+R(1)*1600)/sp,p=((age+R(2)*life)%life)/life,x=k.dir>0?-100+p*1800:1700-p*1800,y=40+R(3)*780+Math.sin(p*7+i)*50;
     k.ctx.save();k.ctx.translate(x,y);k.ctx.rotate(t*.006*(R(4)+.5)+i);k.ctx.scale(Math.cos(t*.008*(R(5)+.5)+i),1);cell(k,'leaf',i%4,-11,-11,22,22,lv*sm(age/400)*.9,'source-over');k.ctx.restore();}
    const seen=new Set();
    for(const h of k.hits){const a=since(k,h);if(a<0||a>520)continue;
     for(const f of struck(k,h)){const key=h.wave+':'+f.id;if(seen.has(key))continue;seen.add(key);
      const p=a/520,big=h.wave===2;
      sprite(k,'blade',(f.x|0)%2,f.x-k.dir*(120-p*260),f.y-f.h*(.45+.1*h.wave),(big?520:380)*-k.dir,big?180:130,(rand(f.x,h.wave)-.5)*.5,lv*Math.sin(p*Math.PI),'lighter');}}
   }},
  'tich-dao':{ // a blood moon of blossoms; flower marks fill with each strike; crescent shadows cut; the kill blooms
   under(k){const {t,age,lv}=k;const strikes=k.hits.filter(h=>h.kind!=='execute').length;
    grade(k,[.38,.24,.34],lv*.9);
    const mx=k.dir>0?1280:320;sprite(k,'moon',0,mx,150-30*sm(age/900),260,260,0,lv*sm(age/700),'lighter');
    light(k,lv*(.85+.1*Math.sin(t*.002)));
    for(const f of k.foes){const fill=strikes/3,pulse=k.hits.filter(h=>h.kind!=='execute').reduce((s,h)=>s+Math.exp(-Math.max(0,since(k,h))/260)*(since(k,h)>=0?1:0),0);
     floorSigil(k,'mark',f.x,f.y+8,(150+60*fill)*sm(age/500),t*.0006+f.x,lv*(.3+.4*fill+.3*Math.min(1,pulse)));}
    smoke(k,.95,.58,.7);
    for(let i=0;i<50;i++){const R=n=>rand(i+111,n),life=3600+R(1)*2600,p=((age+R(2)*life)%life)/life,x=R(3)*1700-50+p*200*k.dir+Math.sin(t*.002+i)*30,y=-30+p*930;
     k.ctx.save();k.ctx.translate(x,y);k.ctx.rotate(t*.003*(R(4)+.4)+i);k.ctx.scale(Math.cos(t*.004*(R(5)+.5)+i),1);cell(k,'petal',i%4,-9,-9,18,18,lv*sm(age/600)*Math.min(1,p*8)*Math.min(1,(1-p)*6),'source-over');k.ctx.restore();}
   },
   over(k){const {t,age,lv}=k;
    k.hits.forEach((h,hi)=>{const a=since(k,h);if(a<0)return;
     if(h.kind==='execute'){if(a>1100)return;for(const f of struck(k,h)){const g=sm(a/280),fade=1-sm((a-500)/600);
       sprite(k,'bloom',0,f.x,f.y-f.h*.5,f.h*(.6+1.8*g),f.h*(.6+1.8*g),a*.0015,lv*fade,'lighter');
       for(let s=0;s<16;s++){const R=n=>rand(hi*41+s,n),p=a/1100,ang=R(1)*6.28,d=p*(120+R(2)*200);
        k.ctx.save();k.ctx.translate(f.x+Math.cos(ang)*d,f.y-f.h*.5+Math.sin(ang)*d*.7+p*p*120);k.ctx.rotate(p*8+s);cell(k,'petal',s%4,-10,-10,20,20,lv*(1-p),'source-over');k.ctx.restore();}
       zoomTo(k,f.x,f.y-f.h*.5,.05*fade);}return;}
     if(a>620)return;const ang=[-.55,.55,0][(h.k||hi)%3];
     for(const f of struck(k,h)){const p=a/620,cut=sm(a/110);
      k.ctx.save();k.ctx.translate(f.x,f.y-f.h*.5);k.ctx.rotate(ang);k.ctx.beginPath();k.ctx.rect(-f.h*1.3,-f.h,f.h*2.6*cut,f.h*2);k.ctx.clip();
      cell(k,'slash',hi%2,-f.h*1.3,-f.h*.35,f.h*2.6,f.h*.8,lv*(1-sm((a-180)/440)),'lighter');k.ctx.restore();
      for(let s=0;s<6;s++){const R=n=>rand(hi*23+s+f.x,n),q=a/620,an=ang+(R(1)-.5)*1.2+(s%2?Math.PI:0),d=q*(60+R(2)*110);
       k.ctx.save();k.ctx.translate(f.x+Math.cos(an)*d,f.y-f.h*.5+Math.sin(an)*d+q*q*80);k.ctx.rotate(q*6+s);cell(k,'petal',s%4,-8,-8,16,16,lv*(1-q),'source-over');k.ctx.restore();}}});
   }},
  'hong-thuong':{ // a crimson dusk battlefield; a golden war formation glows; each thrust rains crimson lances on all
   under(k){const {t,age,lv}=k;const wave=Math.floor(k.hits.length/3);
    grade(k,[.56,.36,.32],lv*.6);
    const pulse=k.hits.reduce((s,h)=>s+(since(k,h)>=0?Math.exp(-since(k,h)/240):0),0);
    floorSigil(k,'form',k.fx,k.fy+30,(640+wave*60)*sm(age/700),t*.00025,lv*(.35+.12*wave+.3*Math.min(1,pulse)));
    light(k,lv*.85);
    smoke(k,.9,.55,.8);
    for(let i=0;i<30;i++){const R=n=>rand(i+131,n),life=4200+R(1)*2600,p=((age+R(2)*life)%life)/life,x=R(3)*1700-50+Math.sin(t*.0015+i)*60,y=-60+p*960;
     k.ctx.save();k.ctx.translate(x,y);k.ctx.rotate(Math.sin(t*.002+i)*.9);cell(k,'feather',i%2,-10,-26,20,52,lv*sm(age/600)*Math.min(1,p*8)*Math.min(1,(1-p)*6)*.85,'source-over');k.ctx.restore();}
   },
   over(k){const {t,age,lv}=k;const me=unitById(k.actorId),sx=me?me.x:k.ax,sy=(me?me.y:k.ay)-140;
    k.hits.forEach((h,hi)=>{const a=since(k,h);if(a<-140||a>520)return;
     for(const f of struck(k,h)){const R=n=>rand(hi*29+f.x,n),ex=f.x+(R(1)-.5)*30,ey=f.y-f.h*.45,ox=sx+(R(2)-.5)*120,oy=sy-80-R(3)*120;
      const p=sm((a+140)/140),x=ox+(ex-ox)*p,y=oy+(ey-oy)*p,ang=Math.atan2(ey-oy,ex-ox)-Math.PI/2,L=Math.min(320,Math.hypot(ex-ox,ey-oy)*.6);
      const fade=a<0?1:1-sm(a/300);sprite(k,'lance',0,x-Math.cos(ang+Math.PI/2)*L/2,y-Math.sin(ang+Math.PI/2)*L/2,62,L,ang,lv*fade,'lighter');
      if(a>=0){sprite(k,'glow',hi%2,ex,ey,f.h*.9,f.h*.9,0,lv*Math.exp(-a/160)*.8,'lighter');
       for(let s=0;s<5;s++){const Q=n=>rand(hi*37+s+f.x,n),q=a/520,an=-Math.PI*(.1+Q(1)*.8),d=q*(50+Q(2)*90);sprite(k,'glow',1,ex+Math.cos(an)*d,ey+Math.sin(an)*d+q*q*90,12,12,0,lv*(1-q),'lighter');}}}});
    const n=k.hits.length;if(n>=9){const a=since(k,k.hits[n-1]);if(a>=0&&a<1400)for(let s=0;s<40;s++){const R=q=>rand(s+151,q),p=(a-R(1)*200)/1200;if(p<0||p>1)continue;
     const x=k.fx+(R(2)-.5)*700,y=k.fy-p*(260+R(3)*260)+Math.sin(p*6+s)*10;sprite(k,'glow',s%3===0?0:1,x,y,10+R(4)*10,10+R(4)*10,0,lv*(1-p)*Math.min(1,p*6),'lighter');}}
   }},
  'bach-dien':{ // a void of masks; a giant mask rises behind the target, shadow hands climb, the hit cracks and shatters it
   under(k){const {t,age,lv}=k;const f=k.foes[0];if(!f)return;const hit=k.hits[0],a=hit?since(k,hit):-1;
    grade(k,[.24,.24,.38],lv*.95);
    light(k,lv*(.85+.1*Math.sin(t*.003)));
    smoke(k,.97,.62,.6);
    for(let i=0;i<9;i++){const R=n=>rand(i+171,n),side=i%3,x=side===0?70+R(1)*240:side===1?1300+R(1)*240:260+R(1)*1080,y=side===2?60+R(2)*140:150+R(2)*420;
     const o=sm((age-150-i*90)/500),s=70+R(3)*50;sprite(k,'mask',0,x+Math.sin(t*.001+i)*8,y+Math.sin(t*.0017+i)*10,s*.86*(R(4)>.5?1:-1),s,Math.sin(t*.001+i)*.12,lv*o*.55,'source-over');
     sprite(k,'glow',0,x-s*.15,y-s*.04,s*.4,s*.4,0,lv*o*.35*(.6+.4*Math.sin(t*.006+i)),'lighter');}
    // the giant mask rises behind the target; on the hit it cracks, then shatters
    const rise=sm((age-100)/700),H2=f.h*2.7,W2=H2*.86,my=f.y-f.h*.8-f.h*.45*rise,shake=hit&&a>=0&&a<260?(rand(a|0,1)-.5)*10:0;
    const gone=hit?sm((a-260)/140):0,stare=(.55+.35*Math.sin(t*.008))*(hit&&a>=0?1.5:1);
    if(gone<1){sprite(k,'mask',hit&&a>=0?1:0,f.x+shake,my,W2,H2,0,lv*rise*.6*(1-gone),'source-over');
     for(const sx of [-1,1])sprite(k,'glow',0,f.x+shake+sx*W2*.155,my-H2*.05,W2*.32,W2*.2,0,lv*rise*stare*(1-gone),'lighter');}
    // shadow hands climb the target's legs, snap away on the hit
    for(let i=0;i<4;i++){const R=n=>rand(i+191,n),g=sm((age-300-i*80)/600)*(hit&&a>=0?1-sm(a/200):1);if(g<=0)continue;
     const x=f.x+(i-1.5)*f.h*.22,hh=f.h*(.7+R(1)*.4)*g;sprite(k,'hand',i%2,x,f.y+10-hh/2,f.h*.32*(i%2?1:-1),hh,(i-1.5)*.15,lv*.9,'source-over');}
   },
   over(k){const {t,age,lv}=k;const f=k.foes[0],hit=k.hits[0];if(!f||!hit)return;const a=since(k,hit);if(a<0)return;
    const H2=f.h*2.3,my=f.y-f.h*.9;
    if(a<500)sprite(k,'glow',0,f.x,f.y-f.h*.5,f.h*1.6,f.h*1.6,0,lv*Math.exp(-a/200)*.7,'lighter');
    if(a>=200&&a<1300)for(let s=0;s<22;s++){const R=n=>rand(s+211,n),p=(a-200)/1100,ang=R(1)*6.28,v=180+R(2)*320,x=f.x+(R(3)-.5)*H2*.6+Math.cos(ang)*v*p,y=my+(R(4)-.5)*H2*.6+Math.sin(ang)*v*p*.8+p*p*300;
     const sz=24+R(5)*36;sprite(k,'shard',s%4,x,y,sz,sz,p*10*(R(6)-.5),lv*(1-p),'source-over');}
    if(a<900)zoomTo(k,f.x,f.y-f.h*.6,.06*(1-a/900));
   }},
  'luc-anh':{ // a sumi-e painting: ink mountains, ink rain on the foes, two brush strokes, an ensō; the camera stays still
   under(k){const {t,age,lv}=k;const hit=k.hits[0],a=hit?since(k,hit):-1;
    grade(k,[.82,.78,.7],lv);
    cell(k,'mountains',0,-40,-30+30*(1-sm(age/900)),k.W+80,560,lv*sm(age/900)*.9,'source-over');
    light(k,lv*.8);
    smoke(k,.88,.55,.5);
    // ink drops fall on the foes before the hit and stay on the floor as splats
    for(let i=0;i<14;i++){const R=n=>rand(i+231,n),f=k.foes[i%Math.max(1,k.foes.length)];if(!f)break;const T=300+i*110,p=(age-T)/260;if(p<0)continue;
     const x=f.x+(R(1)-.5)*110,gy=f.y+18+(R(2)-.5)*26;if(p<1){continue;}
     const s=60+R(3)*50,st=sm((p-1)*3);sprite(k,'drop',1+(i%2),x,gy,s*st,s*.42*st,R(4)*3,lv*.85*(k.end==null?1:1-sm((age-k.end-200)/600)),'source-over');}
    // the ensō closes round the formation on the hit
    if(hit&&a>=0){const p=sm(a/480),D=Math.max(620,Math.min(980,k.spread*1.5+380));const ctx=k.ctx;ctx.save();ctx.translate(k.fx,k.fy-10);ctx.scale(1,.5);ctx.beginPath();ctx.moveTo(0,0);
     ctx.arc(0,0,D,-Math.PI*1.25,-Math.PI*1.25+p*Math.PI*2.05);ctx.closePath();ctx.clip();cell(k,'enso',0,-D/2,-D/2,D,D,lv*.92,'source-over');ctx.restore();}
   },
   over(k){const {t,age,lv}=k;const hit=k.hits[0],a=hit?since(k,hit):-1;
    for(let i=0;i<14;i++){const R=n=>rand(i+231,n),f=k.foes[i%Math.max(1,k.foes.length)];if(!f)break;const T=300+i*110,p=(age-T)/260;if(p<0||p>=1)continue;
     const x=f.x+(R(1)-.5)*110,gy=f.y+18+(R(2)-.5)*26,y=-80+(gy+80)*p*p;sprite(k,'drop',0,x,y,26,40,0,lv,'source-over');}
    if(!hit||a<0)return;
    const stroke=(i,T,ang,mir)=>{const p=(a-T)/170;if(p<=0)return;const out=1-sm((a-900)/700);if(out<=0)return;const len=Math.max(900,k.spread*1.6+500),th=190,ctx=k.ctx;
     ctx.save();ctx.translate(k.fx,k.fy-90);ctx.rotate(ang);if(mir)ctx.scale(-1,1);ctx.beginPath();ctx.rect(-len/2,-th,len*Math.min(1,p),th*2);ctx.clip();
     cell(k,'stroke',i,-len/2,-th/2,len,th,lv*out*.95,'source-over');ctx.restore();};
    stroke(0,0,.42*k.dir,false);stroke(1,130,-.42*k.dir,true);
    for(let s=0;s<26;s++){const R=n=>rand(s+251,n),p=(a-R(1)*400)/1600;if(p<0||p>1)continue;
     sprite(k,'glow',s%2,k.fx+(R(2)-.5)*620+Math.sin(p*5+s)*20,k.fy-20-p*(240+R(3)*200),8+R(4)*12,8+R(4)*12,0,lv*Math.sin(p*Math.PI)*.9,'lighter');}
   }},
  'ong-pho':{ // a night kitchen's steam; a pool of broth spreads, then a giant wave of broth rolls over the foes
   under(k){const {t,age,lv}=k;const hit=k.hits[0],a=hit?since(k,hit):-1,grow=sm((age-200)/900);
    grade(k,[.6,.46,.34],lv*.85);
    floorCell(k,'broth',lv*.92,'source-over',60+grow*560+(a>=0?sm(a/400)*120:0));
    light(k,lv*(.85+.1*Math.sin(t*.003)));
    smoke(k,.85,.5,.7);
    for(let i=0;i<20;i++){const R=n=>rand(i+271,n),life=1600+R(1)*1400,boost=a>=0?1+2*Math.exp(-a/900):1,p=((age*boost+R(2)*life)%life)/life;
     const x=k.fx+(R(3)-.5)*640*grow,y=k.fy+20-p*(260+R(4)*200),s=(70+R(5)*90)*(.5+p);
     sprite(k,'puff',i%2,x+Math.sin(t*.001+i)*20,y,s,s,R(6)*3,lv*grow*Math.sin(p*Math.PI)*.55,'source-over');}
   },
   over(k){const {t,age,lv}=k;const hit=k.hits[0],a=hit?since(k,hit):-1;if(!hit||a<0)return;
    if(a<1000){const p=sm(a/620),fade=1-sm((a-650)/350),w=Math.max(1100,k.spread*1.6+600),h=w*.42;
     const x=k.fx-k.dir*(560-p*700),y=k.fy-h*.28;sprite(k,'wave',0,x,y,w*k.dir,h*(.8+.25*Math.sin(p*Math.PI)),0,lv*fade,'source-over');
     zoomTo(k,k.fx,k.fy-100,.05*fade);}
    for(let s=0;s<26;s++){const R=n=>rand(s+291,n),f=k.foes[s%Math.max(1,k.foes.length)];if(!f)break;const p=(a-60-R(1)*150)/1000;if(p<0||p>1)continue;
     const ang=-Math.PI*(.2+R(2)*.6),v=220+R(3)*260,x=f.x+Math.cos(ang)*v*p*k.dir,y=f.y-f.h*.4+Math.sin(ang)*v*p+p*p*520;
     if(s%4===3)sprite(k,'noodle',0,x,y,90,24,p*6*(R(4)-.5)+ang,lv*(1-p),'source-over');
     else sprite(k,'bits',s%2,x,y,22+R(5)*10,22+R(5)*10,p*12*(R(6)-.5),lv*(1-p),'source-over');}
   }},
  'thay-mo':{ // incense smoke and a red ritual circle; talismans circle the foes and slap on; all ignite at once
   under(k){const {t,age,lv}=k;const hit=k.hits[0],a=hit?since(k,hit):-1,open=sm((age-100)/700);
    grade(k,[.5,.32,.28],lv*.9);
    floorSigil(k,'circle',k.fx,k.fy+30,Math.max(640,k.spread*1.4+360)*open*(a>=0?1+.12*Math.exp(-a/300):1),t*.0004*(a>=0?3:1),lv*open*(.55+(a>=0?.45*Math.exp(-a/600):.15*Math.sin(t*.008))));
    light(k,lv*(.8+(a>=0?.3*Math.exp(-a/500):0)));
    if(a>=0)for(const f of k.foes){const fade=1-sm((a-700)/600);if(fade<=0)continue;const fr=Math.floor(t/80+f.x)%3,hh=f.h*2.1*sm(a/160)*(1+.08*Math.sin(t*.03+f.x));
     sprite(k,'flame',fr,f.x,f.y-hh/2+14,f.h*.85,hh,0,lv*fade*.9,'lighter');}
    smoke(k,.92,.58,.8);
   },
   over(k){const {t,age,lv}=k;const hit=k.hits[0],a=hit?since(k,hit):-1;
    const n=k.foes.length,R0=Math.max(300,k.spread*.7+200);
    k.foes.forEach((f,i)=>{const R=q=>rand(i+311,q),fly=sm((age-200-i*60)/500),ang=t*.0024+i/Math.max(1,n)*Math.PI*2,stick=sm((age-1100-i*70)/260);
     if(a>=0&&a>350)return;
     const ox=k.fx+Math.cos(ang)*R0,oy=k.fy-120+Math.sin(ang)*R0*.35,sx=k.ax+(ox-k.ax)*fly,sy=k.ay-80+(oy-(k.ay-80))*fly-Math.sin(fly*Math.PI)*120;
     const tx=f.x+(R(1)-.5)*16,ty=f.y-f.h*.55,x=sx+(tx-sx)*stick,y=sy+(ty-sy)*stick;
     const burn=a>=0?1-sm(a/350):1;sprite(k,'talisman',i%2,x,y,26,60,stick<1?Math.sin(t*.01+i)*.5:Math.sin(t*.02+i)*.06,lv*fly*burn,'source-over');
     if(stick>=1&&a<0)sprite(k,'glow',0,x,y,40,40,0,lv*(.25+.2*Math.sin(t*.012+i)),'lighter');});
    if(a>=0){for(const f of k.foes)sprite(k,'glow',1,f.x,f.y-f.h*.5,f.h*1.2,f.h*1.2,0,lv*Math.exp(-a/220)*.7,'lighter');
     for(let s=0;s<40;s++){const R=q=>rand(s+331,q),f=k.foes[s%Math.max(1,n)];if(!f)break;const p=(a-R(1)*300)/1300;if(p<0||p>1)continue;
      sprite(k,'glow',s%2,f.x+(R(2)-.5)*80+Math.sin(p*6+s)*16,f.y-f.h*.3-p*(200+R(3)*220),8+R(4)*8,8+R(4)*8,0,lv*(1-p),'lighter');}
     if(a<900)zoomTo(k,k.fx,k.fy-100,.05*(1-a/900));}
    for(let s=0;s<18;s++){const R=q=>rand(s+351,q),life=2600+R(1)*1800,p=((age+R(2)*life)%life)/life;
     sprite(k,'ash',s%2,R(3)*1600+Math.sin(t*.002+s)*40,-20+p*900,10+R(4)*8,10+R(4)*8,t*.003+s,lv*sm(age/600)*.7,'source-over');}
   }},
  // ---- ten authored heroes (owner 21/12/2026, "1 và 2 nhé"): started by performAuthoredAction with the wind-up, k.hitAt
  // is the first hit in ms after the start, and each victim's stage hit arrives with its own target.
  'dang-phat-yeu-co':{ // man-eater vines coil round each foe, snap shut on its hit; a giant fanged flower opens behind them
   under(k){const {t,age,lv}=k,pr=pre(k),a0=after(k);
    grade(k,[.56,.44,.62],lv*.9);
    floorSigil(k,'roots',k.fx,k.fy+30,780*sm(age/700),t*.00025,lv*(.45+.25*pr));
    light(k,lv*.9);smoke(k,.9,.55,.7);
    if(a0>=0){const o=sm(a0/420),bob=1+.06*Math.sin(Math.min(1,a0/420)*Math.PI);
     sprite(k,'bloom',0,k.fx+k.dir*80,k.fy-210,560*o*bob,560*o*bob,t*.00015,lv*o*(1-sm((a0-2600)/900)),'source-over');}
    k.foes.forEach((f,i)=>{sprite(k,'glow',0,f.x,f.y+6,90+30*Math.sin(t*.008+i),36,0,lv*pr*.6*(hitAge(k,f)<0?1:Math.exp(-hitAge(k,f)/500)),'lighter');
     vines(k,f,i,[1,4],pr);});
   },
   over(k){const {t,age,lv}=k,pr=pre(k);
    k.foes.forEach((f,i)=>{vines(k,f,i,[0,2,3],pr);const a=hitAge(k,f);
     if(a>=0&&a<1400)for(let s=0;s<10;s++){const R=q=>rand(s+i*17+401,q),p=a/1400,ang=R(1)*6.28,d=40+p*(80+R(2)*90);
      sprite(k,'glow',s%2,f.x+Math.cos(ang)*d,f.y-f.h*.5+Math.sin(ang)*d*.6-p*60,8+R(3)*8,8+R(3)*8,0,lv*(1-p),'lighter');}});
    for(let s=0;s<30;s++){const R=q=>rand(s+421,q),life=3000+R(1)*2000,p=((age+R(2)*life)%life)/life;
     sprite(k,'glow',s%2,R(3)*1600+Math.sin(t*.001+s)*30,880-p*900,6+R(4)*6,6+R(4)*6,0,lv*Math.sin(p*Math.PI)*.6,'lighter');}
   }},
  'khac-an-lao-tuong':{ // a jade seal sinks out of the clouds and slams the formation; small seals stamp each foe in turn
   under(k){const {t,age,lv}=k,pr=pre(k),a0=after(k);
    grade(k,[.6,.66,.62],lv*.9);light(k,lv*.85);
    const ctx=k.ctx;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.min(1,lv*.45*pr*(a0<0?1:1-sm(a0/300)));ctx.fillStyle='#000';
    ctx.beginPath();ctx.ellipse(k.fx,k.fy+20,380*(.4+.6*pr),130*(.4+.6*pr),0,0,Math.PI*2);ctx.fill();
    if(a0>=0){floorSigil(k,'print',k.fx,k.fy+24,560,0,lv*sm(a0/200)*.85);floorSigil(k,'cracks',k.fx,k.fy+24,1000*sm(a0/160),.3,lv*sm(a0/120));}
    for(const f of k.foes){const a=hitAge(k,f);if(a>=0)floorSigil(k,'cracks',f.x,f.y+6,300*sm(a/140),f.x*.01,lv*.8);}
    smoke(k,.92,.58,.6);
   },
   over(k){const {t,age,lv}=k,pr=pre(k),a0=after(k);
    const S0=400,hover=k.fy-470;let y=-420+(hover+420)*sm(age/Math.max(400,k.hitAt*.8))+Math.sin(t*.004)*8,al=1;
    if(a0>=0){const slam=sm(a0/110);y=hover+(k.fy-300-hover)*slam;if(a0>350){y=k.fy-300-(a0-350)*.4;al=1-sm((a0-350)/500);}}
    sprite(k,'seal',0,k.fx,y,S0,S0,0,lv*al*sm(age/300),'source-over');
    if(a0>=0&&a0<900){zoomTo(k,k.fx,k.fy-60,.05*(1-a0/900));
     for(let s=0;s<12;s++){const R=q=>rand(s+441,q),p=sm(a0/900),ang=s/12*6.28;
      sprite(k,'dust',s%2,k.fx+Math.cos(ang)*(120+380*p),k.fy+10+Math.sin(ang)*(40+120*p),140+200*p,100+120*p,R(1)*3,lv*(1-p)*.8,'source-over');}}
    k.foes.forEach((f,i)=>{const a=hitAge(k,f);if(a<0||a>900)return;const drop=sm(a/140);
     sprite(k,'seal',0,f.x,f.y-f.h*.5-300*(1-drop)-(a>300?(a-300)*.4:0),170,170,0,lv*(1-sm((a-300)/500)),'source-over');
     for(let s=0;s<8;s++){const R=q=>rand(s+i*9+461,q),p=a/900,ang=-.3-R(1)*2.5;
      sprite(k,'chip',s%3,f.x+Math.cos(ang)*p*(90+R(2)*80),f.y-10+Math.sin(ang)*p*(140+R(3)*80)+p*p*260,14+R(4)*12,14+R(4)*12,p*6+s,lv*(1-sm((p-.7)/.3)),'source-over');}});
   }},
  'chi-dien-hon-su':{ // white funeral lanterns sink over the field, paper effigies rise before each foe and burn in ghost fire
   under(k){const {t,age,lv}=k,pr=pre(k);
    grade(k,[.38,.52,.58],lv*.92);floorSigil(k,'circle',k.fx,k.fy+30,760*sm(age/700),-t*.0003,lv*(.5+.3*pr));
    light(k,lv*.9);smoke(k,.92,.55,.6);
    for(let i=0;i<9;i++){const R=q=>rand(i+481,q),x=k.fx-520+i*130+(R(1)-.5)*40,y0=-120,y1=90+R(2)*160,y=y0+(y1-y0)*sm((age-i*90)/1100)+Math.sin(t*.002+i)*8;
     const flare=k.hits.length?Math.max(...k.hits.map(h=>Math.exp(-Math.max(0,age-h.at)/300)*(age>=h.at?1:0))):0;
     sprite(k,'lantern',i%2,x,y,70,70,Math.sin(t*.0015+i)*.08,lv*.95,'source-over');sprite(k,'glow',1,x,y+4,120+60*flare,120+60*flare,0,lv*(.35+.4*flare),'lighter');}
   },
   over(k){const {t,age,lv}=k,pr=pre(k);
    k.foes.forEach((f,i)=>{const a=hitAge(k,f),rise=sm((age-200-i*80)/700),fx0=f.x-k.dir*70;
     if(a<0){const y=f.y+70*(1-rise);sprite(k,'effigy',i%2,fx0,y-62,72,124,Math.sin(t*.003+i)*.05,lv*rise*.95,'source-over');return;}
     const wrap=sm(a/160),x=fx0+(f.x-fx0)*wrap,burn=1-sm((a-160)/500);
     sprite(k,'effigy',i%2,x,f.y-62-wrap*10,72*(1+wrap*.2),124*(1+wrap*.2),0,lv*burn,'source-over');
     if(a<1300){const p=a/1300;for(let j=0;j<3;j++)sprite(k,'fire',j,f.x+(j-1)*26,f.y-f.h*.45-p*20,70,f.h*1.5*(1-p*.3),0,lv*.7*Math.sin(Math.min(1,p*3)*Math.PI*.5)*(1-p),'lighter');}
     for(let s=0;s<8;s++){const R=q=>rand(s+i*11+501,q),p=(a-R(1)*300)/1600;if(p<0||p>1)continue;
      sprite(k,'ash',s%2,f.x+(R(2)-.5)*80+Math.sin(p*7+s)*14,f.y-f.h*.6-p*(200+R(3)*160),12,12,p*5+s,lv*(1-p),'source-over');}});
   }},
  'mong-diep-lang':{ // an underwater dream: jellyfish drift, a bubble swells round each foe and bursts on its hit
   under(k){const {t,age,lv}=k,pr=pre(k);
    grade(k,[.38,.6,.68],lv*.92);floorSigil(k,'ring',k.fx,k.fy+30,740*sm(age/700),t*.0002,lv*(.45+.3*pr));
    light(k,lv*(.85+.1*Math.sin(t*.002)));smoke(k,.9,.55,.5);
    for(let i=0;i<6;i++){const R=q=>rand(i+521,q),x=200+R(1)*1200+Math.sin(t*.0004+i)*60,y=120+R(2)*260-((t*.02*(.5+R(3)))%120),s=90+R(4)*80;
     sprite(k,'jelly',i%2,x,y,s,s,Math.sin(t*.001+i)*.15,lv*.55,'lighter');}
   },
   over(k){const {t,age,lv}=k,pr=pre(k);
    k.foes.forEach((f,i)=>{const a=hitAge(k,f),grow=sm((age-300-i*90)/Math.max(400,k.hitAt*.7)),wob=1+.04*Math.sin(t*.006+i);
     const S=f.h*1.35*grow;
     if(a<0)sprite(k,'bubble',i%2,f.x,f.y-f.h*.5,S*wob,S/wob,0,lv*.62,'lighter');
     else if(a<900){const p=a/900;sprite(k,'bubble',i%2,f.x,f.y-f.h*.5,S*(1+.3*sm(a/140)),S*(1+.3*sm(a/140)),0,lv*(1-sm(a/160)),'lighter');
      sprite(k,'spray',i%2,f.x,f.y-f.h*.5,S*(.8+1.2*p),S*(.8+1.2*p),i,lv*(1-p),'lighter');sprite(k,'glow',1,f.x,f.y-f.h*.5,f.h*1.2,f.h*1.2,0,lv*Math.exp(-a/200)*.6,'lighter');}});
    for(let s=0;s<36;s++){const R=q=>rand(s+541,q),life=2200+R(1)*1800,p=((age+R(2)*life)%life)/life,sz=8+R(3)*18;
     sprite(k,'bubble',s%2,R(4)*1600+Math.sin(p*8+s)*14,900-p*960,sz,sz,0,lv*Math.sin(p*Math.PI)*.7,'lighter');}
   }},
  'tam-ti-lao-mau':{ // silk webs in the corners; threads wind each foe into a cocoon that bursts into pale moths on its hit
   under(k){const {t,age,lv}=k;grade(k,[.6,.6,.64],lv*.9);light(k,lv*.85);smoke(k,.9,.55,.5);},
   over(k){const {t,age,lv}=k,pr=pre(k);
    const wa=lv*sm(age/600)*.85;sprite(k,'web',0,190,170,420,420,0,wa,'source-over');sprite(k,'web',0,k.W-190,170,-420,420,0,wa,'source-over');
    k.foes.forEach((f,i)=>{const a=hitAge(k,f),sx=k.ax+k.dir*30,sy=k.ay-110,tx=f.x,ty=f.y-f.h*.5,shoot=sm((age-150-i*70)/420);
     if(a<0||a<200){const dx=tx-sx,dy=ty-sy,L=Math.hypot(dx,dy)*shoot,ang=Math.atan2(dy,dx);
      sprite(k,'thread',0,sx+Math.cos(ang)*L/2,sy+Math.sin(ang)*L/2,L,10,ang,lv*.45*(a<0?1:1-a/200),'lighter');}
     const wrap=sm((age-500-i*70)/Math.max(400,k.hitAt*.6));
     if(a<0){if(wrap>0)sprite(k,'cocoon',i%2,f.x,f.y-f.h*.5,f.h*.75*wrap,f.h*1.15,Math.sin(t*.004+i)*.04,lv*.72*wrap,'source-over');return;}
     if(a<160)sprite(k,'cocoon',i%2,f.x,f.y-f.h*.5,f.h*.75*(1+a/400),f.h*1.15*(1+a/500),0,lv*.72*(1-a/160),'source-over');
     for(let s=0;s<10;s++){const R=q=>rand(s+i*13+561,q),p=(a-R(1)*120)/1500;if(p<0||p>1)continue;const ang=-1.57+(R(2)-.5)*2.4;
      sprite(k,'moth',Math.floor(t/70+s)%2,f.x+Math.cos(ang)*p*(160+R(3)*120)+Math.sin(p*9+s)*20,f.y-f.h*.5+Math.sin(ang)*p*(220+R(4)*140),30,30,Math.sin(p*7+s)*.4,lv*(1-sm((p-.7)/.3)),'source-over');}
     if(a<700)for(let s=0;s<8;s++){const R=q=>rand(s+i*7+581,q),p=a/700,ang=R(1)*6.28;
      sprite(k,'shred',s%2,f.x+Math.cos(ang)*p*100,f.y-f.h*.5+Math.sin(ang)*p*70+p*p*60,22,22,p*5+s,lv*(1-p),'source-over');}});
   }},
  'can-hon-phan-quan':{ // the underworld court: a golden scale weighs the target, verdict tablets fall, a red pillar judges it
   under(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    grade(k,[.56,.36,.36],lv*.92);floorSigil(k,'seal',f.x,f.y+18,520*sm(age/600),t*.0003,lv*(.55+.3*pr));
    light(k,lv*.9);smoke(k,.92,.58,.6);
    const rise=sm(age/800),tip=a0<0?Math.sin(t*.004)*.07*(1-pr*.5):.2*k.dir*(1-Math.exp(-a0/120))+.04*k.dir*Math.sin(a0*.012)*Math.exp(-a0/500);
    const ctx=k.ctx;ctx.save();ctx.translate(f.x+k.dir*20,f.y-140-240*rise);ctx.rotate(tip);cell(k,'scale',0,-260,-90,520,520,lv*rise*.95,'source-over');ctx.restore();
   },
   over(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    [[-150,.25],[150,.45],[-60,.65],[90,.8]].forEach(([dx,at],i)=>{const T=k.hitAt*at,p=sm((age-T)/180);if(p<=0)return;
     const y=f.y+30*(i%2)-30-(1-p)*500,fl=a0>=0?Math.exp(-a0/400):0;
     sprite(k,'tablet',i%2,f.x+dx,y-70,56,130,(i%2?.06:-.06),lv*(a0>1600?1-sm((a0-1600)/600):1),'source-over');
     if(fl>0)sprite(k,'glow',0,f.x+dx,y-70,120,180,0,lv*fl*.6,'lighter');});
    if(a0>=0&&a0<1000){const p=a0/1000;sprite(k,'pillar',0,f.x,f.y-330,280*(1+p*.3),780,0,lv*(1-p*p)*sm(a0/80),'lighter');sprite(k,'pillar',0,f.x,f.y-330,140,780,0,lv*(1-p*p)*.6,'lighter');
     sprite(k,'glow',0,f.x,f.y-f.h*.5,f.h*2,f.h*2,0,lv*Math.exp(-a0/250)*.7,'lighter');zoomTo(k,f.x,f.y-100,.06*(1-p));}
   }},
  'thiet-hac-dao-nhan':{ // a flock of iron cranes wheels over the target, then dives onto it; iron feathers stay planted
   under(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    grade(k,[.55,.6,.68],lv*.92);floorSigil(k,'ring',f.x,f.y+18,560*sm(age/600),-t*.0004,lv*(.5+.3*pr));
    light(k,lv*.9);smoke(k,.95,.6,1.1);
    if(a0<0)for(let i=0;i<7;i++){const c=crane(k,f,i,pr);sprite(k,'shadow',0,c.x+40,f.y+10+Math.sin(c.ang)*40,-c.s*k.dir*.8,c.s*.35,0,lv*.5*pr,'source-over');}
   },
   over(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    for(let i=0;i<7;i++){const c=crane(k,f,i,pr);let x=c.x,y=c.y,s=c.s,al=lv*sm(age/500);
     if(a0>=0){const d=sm((a0-i*35)/220);if(d>=1)continue;x=c.x+(f.x-c.x)*d;y=c.y+(f.y-f.h*.5-c.y)*d;s*=1-.3*d;}
     sprite(k,'crane',Math.floor(t/110+i)%2,x,y,-s*Math.sign(Math.cos(c.ang)||1),s*.58,a0>=0?Math.atan2(f.y-y,f.x-x)*.3:0,al,'source-over');}
    if(a0>=0){if(a0<700)sprite(k,'glow',1,f.x,f.y-f.h*.5,f.h*2.2,f.h*2.2,0,lv*Math.exp(-a0/200)*.7,'lighter');
     for(let s=0;s<16;s++){const R=q=>rand(s+601,q),T=200+R(1)*300,p=sm((a0-T)/220);if(p<=0)continue;
      const gx=f.x+(R(2)-.5)*320,gy=f.y+(R(3)-.3)*70,tilt=(R(4)-.5)*.6;
      sprite(k,'feather',s%2,gx-(1-p)*80*tilt*4,gy-40-(1-p)*500,20,70,tilt+Math.PI,lv*(a0>2200?1-sm((a0-2200)/600):1),'source-over');}
     if(a0<800)zoomTo(k,f.x,f.y-100,.05*(1-a0/800));}
   }},
  'thiet-thi-ma-quan':{ // a graveyard: tombs heave up round the target, hands claw out and grab it, green hellfire bursts
   under(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    grade(k,[.48,.6,.46],lv*.92);floorSigil(k,'ring',f.x,f.y+18,560*sm(age/600),t*.0003,lv*(.5+.3*pr));
    light(k,lv*.9);smoke(k,.95,.6,.6);
    tombs(k,f,[[-230,-40],[190,-50],[-60,-70],[300,-20]],pr,a0);
   },
   over(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    tombs(k,f,[[-300,40],[250,46]],pr,a0);
    [[-50,8],[45,10],[-15,22],[70,24]].forEach(([dx,dy],i)=>{const up=sm((pr-.35-i*.08)/.35),gy=f.y+dy,sink=a0>=0?sm((a0-700)/500):0;if(up<=0)return;
     const ctx=k.ctx;ctx.save();ctx.beginPath();ctx.rect(f.x+dx-80,gy-400,160,400);ctx.clip();
     cell(k,'hand',i%2,f.x+dx-52,gy-170*(up-sink)+Math.sin(t*.01+i)*3,104,170,lv*.95,'source-over');ctx.restore();});
    if(a0>=0&&a0<1400){const p=a0/1400;for(let j=0;j<3;j++)sprite(k,'fire',j,f.x+(j-1)*40,f.y-f.h*.7-p*30,100,f.h*2.2*(.6+.4*sm(a0/150)),0,lv*Math.sin(Math.min(1,p*2.5)*Math.PI*.5)*(1-p),'lighter');
     for(let s=0;s<12;s++){const R=q=>rand(s+621,q),ang=-.4-R(1)*2.3;
      sprite(k,'bone',s%2,f.x+Math.cos(ang)*p*(120+R(2)*120),f.y-30+Math.sin(ang)*p*(200+R(3)*120)+p*p*300,26,26,p*7+s,lv*(1-p),'source-over');}
     zoomTo(k,f.x,f.y-100,.05*(1-p));}
   }},
  'xich-nhat-dao-dong':{ // a red sun rises behind the target; a black moon closes the eclipse and pours a flare down on it
   under(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    grade(k,[.72,.42,.32],lv*.9);light(k,lv*.9);
    const sx=f.x+k.dir*30,sy=f.y-140-200*sm(age/900),S0=460,cover=sm(pr*1.05);
    sprite(k,'sun',0,sx,sy,S0,S0,0,lv*sm(age/500)*(a0<0?1:1-sm(a0/1200)*.6),'lighter');
    sprite(k,'moon',0,sx+k.dir*(430*(1-cover)),sy,S0*.98,S0*.98,0,lv*sm(age/500),'source-over');
    sprite(k,'ring',0,sx,sy,S0*(1+(a0>=0?.08*Math.exp(-a0/300):0)),S0*(1+(a0>=0?.08*Math.exp(-a0/300):0)),0,lv*(cover*cover*.8+(a0>=0?.4*Math.exp(-a0/400):0)),'lighter');
    if(a0>=0)floorSigil(k,'scorch',f.x,f.y+18,460*sm(a0/250),t*.0005,lv*(1-sm((a0-2400)/800)));
    smoke(k,.9,.55,.6);
   },
   over(k){const {t,age,lv}=k,a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};if(a0<0)return;
    const sy=f.y-340,p=a0/1100;if(p<1)for(let j=0;j<2;j++){const L=(f.y-sy)*sm(a0/120);
     sprite(k,'flare',j,f.x+(j-.5)*30,sy+L/2,130,L+60,Math.PI,lv*(1-p),'lighter');}
    if(a0<600)sprite(k,'glow',1,f.x,f.y-f.h*.5,f.h*2,f.h*2,0,lv*Math.exp(-a0/200)*.7,'lighter');
    for(let s=0;s<24;s++){const R=q=>rand(s+641,q),q=(a0-R(1)*400)/1800;if(q<0||q>1)continue;
     sprite(k,'glow',s%2,f.x+(R(2)-.5)*240+Math.sin(q*6+s)*14,f.y-q*(260+R(3)*200),8+R(4)*8,8+R(4)*8,0,lv*(1-q),'lighter');}
    if(a0<800)zoomTo(k,f.x,f.y-100,.05*(1-a0/800));
   }},
  'truc-nhan-vo-cot':{ // a bamboo grove shoots up round the target, leaves whirl like knives, the stalks bend into a cage
   under(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    grade(k,[.5,.62,.5],lv*.92);floorSigil(k,'ring',f.x,f.y+18,520*sm(age/600),t*.0003,lv*(.5+.3*pr));
    light(k,lv*.9);smoke(k,.92,.58,.6);bamboo(k,f,true,pr,a0);
   },
   over(k){const {t,age,lv}=k,pr=pre(k),a0=after(k),f=k.foes[0]||{x:k.fx,y:k.fy,h:150};
    bamboo(k,f,false,pr,a0);
    for(let s=0;s<18;s++){const R=q=>rand(s+661,q),ang=t*.006*(1+R(1)*.5)+s/18*6.28;let r=(260-120*pr)*(.8+R(2)*.4),y0=f.y-f.h*(.2+R(3)*.8);
     let x=f.x+Math.cos(ang)*r,y=y0+Math.sin(ang)*r*.3;if(a0>=0){const p=sm(a0/600);x+=Math.cos(ang)*p*400;y+=Math.sin(ang)*p*120-p*60;}
     sprite(k,'leaf',s%2,x,y,60,16,ang+1.57,lv*sm(age/400)*(a0<0?1:1-sm(a0/700)),'source-over');}
    if(a0>=0&&a0<600)sprite(k,'glow',1,f.x,f.y-f.h*.5,f.h*2,f.h*2,0,lv*Math.exp(-a0/200)*.6,'lighter');
    if(a0>=0&&a0<800)zoomTo(k,f.x,f.y-100,.05*(1-a0/800));
   }}
 };
 const LINGER=900;
 function context(S,ctx,time){
  const now=time,age=now-S.t0,end=S.endAt==null?null:S.endAt;
  let lv=sm(age/420);if(end!=null)lv*=1-sm((age-end-LINGER)/700);
  const foes=S.foes.map(f=>{const u=unitById(f.id);return u?{id:f.id,x:u.x,y:u.y,h:f.h}:f;});
  const byId=new Map(foes.map(f=>[f.id,f]));
  const fx=foes.length?foes.reduce((s,f)=>s+f.x,0)/foes.length:S.ax+300,fy=foes.length?foes.reduce((s,f)=>s+f.y,0)/foes.length:S.ay;
  const spread=foes.length?Math.max(...foes.map(f=>f.x))-Math.min(...foes.map(f=>f.x)):300;
  return {ctx,W:WORLD.width,H:WORLD.height,t:reduced()?0:age,age:reduced()?Math.max(age,S.hits.length?S.hits[S.hits.length-1].at+600:age):age,lv,end,slug:S.slug,
   foes,byId,fx,fy,spread,ax:S.ax,ay:S.ay,dir:fx>=S.ax?1:-1,hits:S.hits,n:S.n,actorId:S.actorId,hitAt:S.hitAt};
 }
 function live(S,time){return S.battleId===state.battleId&&(S.endAt==null||time-S.t0<S.endAt+LINGER+700);}
 function draw(ctx,time,pass){
  if(skipping())return;
  for(let i=fading.length-1;i>=0;i--)if(!live(fading[i],time))fading.splice(i,1);
  const list=cur?[...fading,cur]:fading;
  for(const S of list){const scene=SCENES[S.slug];if(!scene||!scene[pass])continue;if(S.endAt==null&&time-S.t0>12000){end(null,S);continue;}
   const k=context(S,ctx,time);if(!(k.lv>0))continue;ctx.save();try{scene[pass](k);}catch(err){lastError=err;}finally{ctx.restore();}}
 }
 function start(slug,actor,foes,opts){
  if(!actor||!SCENES[slug])return;warm(slug);if(cur)end(null,cur);
  const now=performance.now(),list=(foes||[]).filter(Boolean);
  cur={slug,actorId:actor.id,battleId:state.battleId,t0:now,endAt:null,ax:actor.x,ay:actor.y,hits:[],n:0,
   foes:list.map(u=>({id:u.id,x:u.x,y:u.y,h:bodyH(u)})),hitAt:Number(opts&&opts.hitAt)||0};
 }
 function hit(actor,info={}){
  const S=cur;if(!S||!actor||S.actorId!==actor.id||S.battleId!==state.battleId)return;
  S.hits.push({at:performance.now()-S.t0,targets:Array.isArray(info.targets)?info.targets.map(u=>u&&u.id!=null?u.id:u).filter(v=>v!=null):null,
   wave:info.wave|0,k:info.k!=null?info.k:S.hits.length,kind:info.kind||'hit'});
  if(info.n)S.n=info.n;
 }
 function end(actor,S=cur){
  if(!S||(actor&&S.actorId!==actor.id))return;if(S.endAt==null)S.endAt=performance.now()-S.t0;
  if(S===cur){cur=null;fading.push(S);}
 }
 function reset(){cur=null;fading.length=0;}
 // warm every scene of the roster at battle start so the first cast is not waiting on the network
 function warmRoster(list){for(const u of list||[]){const s=sceneFor(u);if(s)warm(s);}}
 function sceneFor(u){const id=String(u&&(u.sourceId||u.sourceHeroId||u.id)||'').replace(/^hero_splus_/,'').replace(/_/g,'-');
  return id==='ong-hang-pho'?'ong-pho':SCENES[id]?id:null;}
 // Lục Anh's own authored ink cloud, re-baked so it no longer stops at the four sides of its painted rectangle: the
 // cells are larger (416x300 at 3/4 scale) and the ink runs on past the old cut and dissolves. Drawn centred on the
 // same anchor at the same 3x scale as the authored 320x220 cell; false until the cells are loaded (callers fall back).
 function lucAnhInk(ctx,frame,x,y,flip){const c=LEGACY_ULT_SCENE_ART['luc-anh']&&LEGACY_ULT_SCENE_ART['luc-anh'].inkfall;const im=c&&image('luc-anh','inkfall');if(!im)return false;
  const i=Math.max(0,Math.min(c.cols*c.rows-1,Math.floor(Number(frame)||0))),w=1248,h=900;ctx.save();ctx.translate(Math.round(x),Math.round(y));if(flip)ctx.scale(-1,1);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(im,(i%c.cols)*c.cellW,Math.floor(i/c.cols)*c.cellH,c.cellW,c.cellH,-w/2,-h/2,w,h);ctx.restore();return true;}
 const AUTHORED=new Set(['dang-phat-yeu-co','khac-an-lao-tuong','chi-dien-hon-su','mong-diep-lang','tam-ti-lao-mau','can-hon-phan-quan','thiet-hac-dao-nhan','thiet-thi-ma-quan','xich-nhat-dao-dong','truc-nhan-vo-cot']);
 // the authored heroes that cast inside a scene of their own (performAuthoredAction asks; the legacy runtimes never do)
 function authoredScene(u){const s=sceneFor(u);return s&&AUTHORED.has(s)?s:null;}
 return {start,hit,end,reset,warmRoster,sceneFor,authoredScene,lucAnhInk,under:(ctx,time)=>draw(ctx,time,'under'),over:(ctx,time)=>draw(ctx,time,'over'),get active(){return cur;},get lastError(){return lastError;},scenes:Object.keys(SCENES)};
})();
let legacyUltSceneWarmed=null;
function drawLegacyUltSceneUnder(ctx,time){
 if(legacyUltSceneWarmed!==state.battleId){legacyUltSceneWarmed=state.battleId;try{legacyUltScene.warmRoster(units);}catch(_){}}
 legacyUltScene.under(ctx,time);
}
function drawLegacyUltSceneOver(ctx,time){legacyUltScene.over(ctx,time);}
