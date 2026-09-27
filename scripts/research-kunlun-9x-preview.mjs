import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('dist', { recursive: true });

const html = String.raw\`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Côn Lôn 9x — Lôi Động Cửu Thiên — VFX gốc</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(circle at 50% 35%,#17212e 0,#091017 46%,#030507 100%);color:#f5f7f8;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:20px 12px 42px}
.wrap{width:min(980px,100%);margin:auto}
h1{font-size:clamp(24px,5vw,42px);margin:0 0 7px}
.sub{opacity:.72;line-height:1.5;margin:0 0 18px}
.stage{position:relative;min-height:620px;border:1px solid rgba(255,255,255,.12);border-radius:20px;overflow:hidden;background:radial-gradient(ellipse at 50% 82%,rgba(78,99,69,.22),transparent 40%),#05080c;box-shadow:0 24px 80px rgba(0,0,0,.5)}
canvas{position:absolute;inset:0;width:100%;height:100%}
.badge,.phase{position:absolute;top:14px;z-index:2;padding:8px 11px;border-radius:999px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.12);font-size:13px;backdrop-filter:blur(7px)}
.badge{left:14px}.phase{right:14px}
.controls{display:flex;gap:9px;flex-wrap:wrap;margin-top:13px}
button{appearance:none;border:1px solid rgba(255,255,255,.15);background:#101820;color:white;border-radius:12px;padding:11px 14px;font-weight:650}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}
.card{padding:14px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:rgba(255,255,255,.035);line-height:1.45}
.card b{display:block;margin-bottom:5px}
code{font-size:11px;word-break:break-all;opacity:.78}
.note{font-size:13px;opacity:.68;line-height:1.55;margin-top:14px}
@media(max-width:680px){.stage{min-height:500px}.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
<h1>⚡ Côn Lôn 9x — Lôi Động Cửu Thiên</h1>
<p class="sub">Pixels VFX gốc/converted reference của đúng resource client gọi. Không AI vẽ lại. Mirror công khai hiện giữ các frame chẵn, nên player dùng frame chẵn với thời lượng gấp đôi để giữ gần đúng nhịp native.</p>
<div class="stage" id="stage">
  <div class="badge">SkillId 192 · ReqLevel 90</div>
  <div class="phase" id="phase">PRECAST</div>
  <canvas id="canvas"></canvas>
</div>
<div class="controls">
  <button id="full">▶ Phát toàn chuỗi</button>
  <button id="a">⚡ Tụ lôi quanh thân</button>
  <button id="d">🌪 Lôi trụ / impact</button>
</div>
<div class="grid">
 <div class="card"><b>A · State / tụ lôi</b><code>\\image\\effect\\fightskill\\kunlun\\kl_10_klzd_a.spr</code><div>203×196 · 15 frame · interval 35 ms</div></div>
 <div class="card"><b>D/C2 · Lôi trụ đánh mục tiêu</b><code>\\image\\effect\\fightskill\\public\\rage_earth_c2.spr</code><div>280×519 · 8 frame · interval 40 ms</div></div>
</div>
<div class="note">Client chain: SkillId 192 → PreCastEffectId 226 → <b>kl_10_klzd_a.spr</b> → Child missile 126 → <b>rage_earth_c2.spr</b>. SFX impact: <b>\\audio\\fightskill\\kunlun\\kl_axxf_c.wav</b>.</div>
</div>
<script>
const A_URL="https://raw.githubusercontent.com/dungcv4/thanmaorigin/6200385dcd05c8cf59c4afaa6295de44074b587a/Assets/Texture2D/kl_10_klzd_a_00.png";
const D_URL="https://raw.githubusercontent.com/dungcv4/thanmaorigin/6200385dcd05c8cf59c4afaa6295de44074b587a/Assets/Texture2D/rage_earth_c2_00.png";
const A_H=512,D_H=1024;
const A=[
 {n:0,x:1,y:315,w:203,h:196},{n:2,x:616,y:117,w:203,h:196},
 {n:4,x:411,y:117,w:203,h:196},{n:6,x:206,y:117,w:203,h:196},
 {n:8,x:1,y:117,w:203,h:196},{n:10,x:616,y:315,w:203,h:196},
 {n:12,x:411,y:315,w:203,h:196},{n:14,x:206,y:315,w:203,h:196}
].map(f=>({...f,top:A_H-(f.y+f.h)}));
const D=[
 {n:0,x:1,y:504,w:280,h:519},{n:2,x:847,y:504,w:280,h:519},
 {n:4,x:565,y:504,w:280,h:519},{n:6,x:283,y:504,w:280,h:519}
].map(f=>({...f,top:D_H-(f.y+f.h)}));

const stage=document.getElementById("stage"),canvas=document.getElementById("canvas"),ctx=canvas.getContext("2d"),phase=document.getElementById("phase");
let imgs={},token=0,timer=null;
function resize(){const r=stage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener("resize",resize);resize();
function load(src){return new Promise((res,rej)=>{const im=new Image();im.crossOrigin="anonymous";im.onload=()=>res(im);im.onerror=rej;im.src=src})}
function clear(){const r=stage.getBoundingClientRect();ctx.clearRect(0,0,r.width,r.height)}
function draw(im,f,scale,yoff){clear();const r=stage.getBoundingClientRect();const dw=f.w*scale,dh=f.h*scale,dx=(r.width-dw)/2,dy=r.height-dh-45+yoff;ctx.save();ctx.globalCompositeOperation="screen";ctx.drawImage(im,f.x,f.top,f.w,f.h,dx,dy,dw,dh);ctx.restore()}
function wait(ms,id){return new Promise(resolve=>{timer=setTimeout(()=>resolve(token===id),ms)})}
async function phaseOnly(kind){const id=++token;clearTimeout(timer);const frames=kind==="A"?A:D,im=kind==="A"?imgs.a:imgs.d,ms=kind==="A"?70:80;phase.textContent=kind==="A"?"PRECAST · TỤ LÔI":"IMPACT · LÔI TRỤ";while(token===id){for(const f of frames){if(token!==id)return;draw(im,f,kind==="A"?1.8:1.03,kind==="A"?-75:0);if(!(await wait(ms,id)))return}}}
async function full(){const id=++token;clearTimeout(timer);phase.textContent="PRECAST · TỤ LÔI";for(const f of A){if(token!==id)return;draw(imgs.a,f,1.8,-75);if(!(await wait(70,id)))return}if(!(await wait(90,id)))return;phase.textContent="IMPACT · LÔI TRỤ";for(let r=0;r<2;r++){for(const f of D){if(token!==id)return;draw(imgs.d,f,1.03,0);if(!(await wait(80,id)))return}}if(!(await wait(350,id)))return;if(token===id)full()}
Promise.all([load(A_URL),load(D_URL)]).then(([a,d])=>{imgs={a,d};full()}).catch(e=>{phase.textContent="LỖI TẢI ATLAS";console.error(e)});
document.getElementById("full").onclick=full;document.getElementById("a").onclick=()=>phaseOnly("A");document.getElementById("d").onclick=()=>phaseOnly("D");
</script>
</body></html>\`;

writeFileSync('dist/index.html', html);
writeFileSync('dist/metadata.json', JSON.stringify({
  skillId:192,
  skillName:"Lôi Động Cửu Thiên",
  reqLevel:90,
  precast:"\\\\image\\\\effect\\\\fightskill\\\\kunlun\\\\kl_10_klzd_a.spr",
  impact:"\\\\image\\\\effect\\\\fightskill\\\\public\\\\rage_earth_c2.spr",
  impactSfx:"\\\\audio\\\\fightskill\\\\kunlun\\\\kl_axxf_c.wav",
  source:"original converted VFX sprite atlas; even frames retained by public mirror"
}, null, 2));
console.log("KUNLUN_9X_PREVIEW_READY");
