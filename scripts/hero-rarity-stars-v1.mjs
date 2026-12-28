import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const MARK = '/* HERO_RARITY_STARS_V1 */';
export function buildStarUpResultView({hero,beforeStars,afterStars,portrait,tier='',beforeProgress,afterProgress}={}){
  const before=Number(beforeStars),after=Number(afterStars),name=String(hero?.name||'').trim(),image=String(portrait||'');
  if(!name||!Number.isInteger(before)||!Number.isInteger(after)||before<1||after<=before||after>6)return null;
  const labels={power:'Lực chiến',hp:'Sinh lực',atk:'Công',def:'Thủ'};
  const stats=Object.entries(labels).flatMap(([key,label])=>{
    const a=beforeProgress?.[key],b=afterProgress?.[key];
    return Number.isFinite(a)&&Number.isFinite(b)?[{key,label,before:a,after:b,gain:b-a}]:[];
  });
  return Object.freeze({kind:'star-up',kicker:'TƯỚNG TINH',title:'Thăng sao thành công',
    description:name+' tăng từ '+before+'★ lên '+after+'★.',heroName:name,portrait:image,tier:String(tier||''),
    beforeStars:before,afterStars:after,starLine:'★'.repeat(before)+' → '+'★'.repeat(after),stats});
}
function readHeroStarUpDisplay(id){
  const s=heroStats(id);
  return {power:hvShownPower(heroPower(id)),hp:hvShownStat(s.hp),atk:hvShownStat(s.atk),def:hvShownStat(s.def)};
}
export function runStarUpOnce({id,button,readStars,readProgress,performStarUp,showResult,toast,refresh,render}={}){
  if(!button||button.disabled)return {ok:false,duplicate:true,code:'PRESENTATION_ALREADY_HANDLED'};
  button.disabled=true;
  const snapshot=()=>{try{const s=readProgress?.(id);return s?{...s}:null;}catch(_){return null;}};
  const beforeProgress=snapshot();
  const beforeStars=readStars(id),result=performStarUp(id);
  if(!result?.ok){button.disabled=false;toast?.(result?.msg||'Thăng sao chưa hoàn tất.');refresh?.();render?.(id);return result;}
  const afterProgress=snapshot();
  showResult(id,beforeStars,result,{beforeProgress,afterProgress});refresh?.();render?.(id);return result;
}
function fitStarUpPortrait(image,stage){
  // Fit the original alpha silhouette, not the transparent source canvas.
  // Sampling only for layout: the visible image remains the original asset.
  const setup=()=>{
    if(!image.isConnected||!image.naturalWidth||!image.naturalHeight)return;
    const nw=image.naturalWidth,nh=image.naturalHeight;
    const factor=Math.min(1,384/Math.max(nw,nh)),w=Math.max(1,Math.round(nw*factor)),h=Math.max(1,Math.round(nh*factor));
    let box={x:0,y:0,r:1,b:1},sampled=false;
    try{
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,w,h);
      const data=ctx.getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=16){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
      if(r>=l&&b>=t){box={x:Math.max(0,l-1)/w,y:Math.max(0,t-1)/h,r:Math.min(w,r+2)/w,b:Math.min(h,b+2)/h};sampled=true;}
    }catch(_){}
    const fit=()=>{
      if(!image.isConnected){image._starFitObserver?.disconnect();return;}
      const sw=stage.clientWidth,sh=stage.clientHeight;if(!sw||!sh)return;
      const scale=Math.min(sw*.88/(nw*(box.r-box.x)),sh*.80/(nh*(box.b-box.y)));
      const iw=nw*scale,ih=nh*scale,left=sw*.52-iw*(box.x+box.r)/2,top=sh*.85-ih*box.b;
      Object.assign(image.style,{position:'absolute',width:iw+'px',height:ih+'px',maxWidth:'none',maxHeight:'none',left:left+'px',top:top+'px',objectFit:'fill'});
      stage.dataset.starPortraitFit=sampled?'alpha':'full';
      stage.dataset.starPortraitBounds=JSON.stringify({left:left+iw*box.x,top:top+ih*box.y,right:left+iw*box.r,bottom:top+ih*box.b,width:sw,height:sh,source:box});
    };
    fit();
    if(typeof ResizeObserver==='function'){image._starFitObserver?.disconnect();image._starFitObserver=new ResizeObserver(fit);image._starFitObserver.observe(stage);}
  };
  if(image.complete&&image.naturalWidth)setup();else image.addEventListener('load',setup,{once:true});
}
function showHeroStarUpResult(id,beforeStars,result,progress={}){
  const hero=DATA.heroes[id]||{};
  const registered=typeof characterAsset==='function'?(characterAsset(id,'card')||characterAsset(id,'master')||characterAsset(id,'avatar')):'';
  const portrait=registered||(typeof portraitSrc==='function'?(portraitSrc(id,'card')||portraitSrc(id,'master')):'');
  const tier=typeof heroTierLabel==='function'?heroTierLabel(hero.rarity):String(hero.rarity||'').toUpperCase();
  const view=buildStarUpResultView({hero,beforeStars,afterStars:heroStars(id),portrait,tier,...progress}),veil=document.getElementById('rewardVeil');
  if(!view||!veil){if(typeof toast==='function')toast(view?.description||'Thăng sao đã hoàn tất.');return;}
  showRewardCeremony(view.title,view.description,[],'',view.kicker);
  veil.dataset.rewardKind=view.kind;
  const card=veil.querySelector('.rewardcard');
  const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=String(text);return el;};
  if(card){
    card.classList.add('star-up-ceremony');
    const x=node('button','star-up-close','×');x.type='button';x.setAttribute('aria-label','Đóng kết quả thăng sao');x.addEventListener('click',closeRewardCeremony);card.appendChild(x);
  }
  const burst=document.getElementById('rewardBurst');
  if(burst){
    burst.replaceChildren();burst.hidden=!view.portrait;burst.setAttribute('aria-label',view.heroName);
    if(view.portrait){const image=node('img','reward-star-portrait');image.src=view.portrait;image.alt=view.heroName;burst.appendChild(image);fitStarUpPortrait(image,burst);}
  }
  const box=document.getElementById('rewardItems');
  if(box){
    box.replaceChildren();
    const panel=node('section','star-up-result'),identity=node('div','star-up-identity');
    identity.append(node('strong','',view.heroName),node('span','star-up-tier',view.tier));panel.append(identity);
    const transition=node('div','star-up-result-stars');
    transition.setAttribute('aria-label',view.beforeStars+' sao lên '+view.afterStars+' sao');
    const starRow=(count,newFrom)=>{const row=node('span','star-up-star-row');row.append(node('b','star-up-count',count+'★'));for(let n=1;n<=count;n++){const star=node('i',n>newFrom?'star-new':'','★');star.setAttribute('aria-hidden','true');row.append(star);}return row;};
    transition.append(starRow(view.beforeStars,6),node('span','star-up-arrow','→'),starRow(view.afterStars,view.beforeStars));panel.append(transition);
    if(view.afterStars===6)panel.append(node('small','star-up-max','Đã đạt tối đa 6 sao'));
    if(view.stats.length){
      const table=node('div','star-up-stats');
      const fmt=n=>Number(n).toLocaleString('vi-VN');
      for(const stat of view.stats){const row=node('div','star-up-stat'+(stat.key==='power'?' star-up-power':''));
        row.dataset.stat=stat.key;row.dataset.before=String(stat.before);row.dataset.after=String(stat.after);
        row.append(node('span','star-up-stat-label',stat.label),node('b','star-up-before',fmt(stat.before)),node('span','star-up-stat-arrow','→'),node('b','star-up-after',fmt(stat.after)),node('small','star-up-gain',(stat.gain>0?'+':'')+fmt(stat.gain)));table.append(row);}
      panel.append(table);
    }
    panel.append(node('p','star-up-confirmed','✓ Đã thăng sao'));box.append(panel);
  }
  const close=document.getElementById('rewardClose');if(close){close.textContent='Tiếp tục';close.focus({preventScroll:true});requestAnimationFrame(()=>{if(veil.classList.contains('show')&&veil.dataset.rewardKind==='star-up')close.focus({preventScroll:true});});}
}
export function patchHeroRarityStars(html, domain) {
  if (html.includes(MARK)) return html;
  const once = (anchor, replacement) => {
    const parts = html.split(anchor);
    if (parts.length < 2) throw new Error('RARITY_STARS_ANCHOR: ' + anchor);
    // Some inline bundles repeat the same snippet (persistHero + normalizeTeam);
    // patching the first occurrence is what the runtime needs.
    html = parts.join('\u0000').replace('\u0000', () => replacement).split('\u0000').join(anchor);
  };
  const runtimeHelpers=[buildStarUpResultView.toString(),readHeroStarUpDisplay.toString(),runStarUpOnce.toString(),fitStarUpPortrait.toString(),showHeroStarUpResult.toString()].join('\n');
  once('const SAVE_KEY="an_ba_dao_save_v1";', MARK + '\n' + domain.replace(/^export\s+/gm, '') + '\n' + runtimeHelpers + "\nconst __HV_QA_STARUP__=(()=>{try{return new URLSearchParams(location.search).get('qa')==='star-up'&&location.hostname.endsWith('.vercel.app')&&location.hostname.includes('-git-');}catch(_){return false;}})();\nconst SAVE_KEY=__HV_QA_STARUP__?'an_ba_dao_qa_star_up_v1':'an_ba_dao_save_v1';");
  once('function netOnline(){ return !!(NET.server&&NET.token); }', 'function netOnline(){ return !__HV_QA_STARUP__&&!!(NET.server&&NET.token); }');
  once('async function netAuth(kind){', `async function netAuth(kind){\n  if(__HV_QA_STARUP__){toast('QA chỉ dùng hồ sơ khách cục bộ.');return;}`);
  once('function netLogout(){', `function netLogout(){\n  if(__HV_QA_STARUP__){toast('Phiên máy thật được giữ nguyên trong QA.');return;}`);
  once('  <script src=\"assets/qa/qa-gear-seed.js\"></script>', '  <script src=\"assets/qa/qa-gear-seed.js\"></script>\n  <script src=\"assets/qa/qa-star-up-seed.js?v=3ac1d14-2\"></script>');
  once('const heroes={}; for(const id in DATA.heroes) heroes[id]={owned:false,level:1,stars:1};',
    'const heroes={}; for(const id in DATA.heroes) heroes[id]={owned:false,level:1,...initialHeroStars(DATA.heroes[id])};');
  once('for(const id in DATA.heroes) if(!p.heroes[id]) p.heroes[id]={owned:false,level:1,stars:1};',
    'for(const id in DATA.heroes) if(!p.heroes[id]) p.heroes[id]={owned:false,level:1,...initialHeroStars(DATA.heroes[id])};');
  const squadAnchor = html.includes('  p.squad=normalizeSquad(p.squad,p,true);\n  return p; }') ? '  p.squad=normalizeSquad(p.squad,p,true);\n  return p; }' : '  p.squad=normalizeSquad(p.squad,p,true);\n    return p; }';
  once(squadAnchor,
    squadAnchor.replace('  p.squad', '  normalizeRarityStars(p,DATA.heroes);\n  p.squad'));
  // Guard: transaction tests run persist() alone in a sandbox; the real build always defines it.
  once('function persist(){', 'function persist(){\n  if(typeof normalizeRarityStars==="function")normalizeRarityStars(P,DATA.heroes);');
  once('function heroStars(id){ return (P.heroes[id]&&P.heroes[id].stars)||1; }',
    'function heroStars(id){ return Math.max(rarityBaseStars(DATA.heroes[id]), (P.heroes[id]&&P.heroes[id].stars)||1); }');
  once('shards:10*S2*(S2-1)', 'shards:refundableHeroStarShards(P.heroes[id],DATA.heroes[id])');
  once('hh.level=1; hh.stars=1;', 'hh.level=1; hh.stars=rarityBaseStars(DATA.heroes[id]); if(hh.rarityStarsVersion===1)hh.legacyStarRefund=0;');
  once('P.heroes[id].stars++; persist(); return {ok:true};', 'P.heroes[id].stars=heroStars(id)+1; persist(); return {ok:true};');
  // Keep the generic reward flow's label and icon clean for later ceremonies.
  once("const v=document.getElementById('rewardVeil'); if(!v)return toast(title); document.getElementById('rewardBurst').textContent=icon;",
    "const v=document.getElementById('rewardVeil'); if(!v)return toast(title); v.removeAttribute('data-reward-kind'); const card=v.querySelector('.rewardcard'); if(card){card.classList.remove('star-up-ceremony');card.querySelector('.star-up-close')?.remove();} const burst=document.getElementById('rewardBurst'); burst.replaceChildren(); burst.hidden=false; burst.removeAttribute('aria-label'); burst.textContent=icon; const close=document.getElementById('rewardClose'); if(close)close.textContent='Thu nhận';");
  const starClickMarker="document.getElementById('stBtn').addEventListener('click',()=>{ const r=starUpHero(id); if(r.ok)showRewardCeremony('THĂNG SAO','Sức mạnh cốt lõi đã được nâng lên.',[{icon:'★',label:DATA.heroes[id].name,value:'★'.repeat(P.heroes[id]?.star||1)}],'★','Đột phá'); else toast(r.msg); refreshResbar(); renderHeroDetail(id); });";
  once(starClickMarker,"document.getElementById('stBtn').addEventListener('click',(event)=>{ const button=event.currentTarget; runStarUpOnce({id,button,readStars:heroStars,readProgress:readHeroStarUpDisplay,performStarUp:starUpHero,showResult:showHeroStarUpResult,toast,refresh:refreshResbar,render:renderHeroDetail}); });");
  return html + "<style id=\"hv-polished-close-controls\">\n#hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open] .vc-sheet-close,\n#rewardVeil[data-reward-kind=\"star-up\"] .star-up-close{\n width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;\n padding:0!important;border:1px solid #b99658!important;border-radius:50%!important;\n background:radial-gradient(circle at 35% 20%,#655039,#302319 72%)!important;\n box-shadow:inset 0 0 0 3px #241a1280,inset 0 1px 1px #f5d79760,0 3px 9px #0006!important;\n color:#f1d6a0!important;display:grid!important;place-items:center!important;\n cursor:pointer;transition:transform .16s ease,filter .16s ease,box-shadow .16s ease;\n -webkit-tap-highlight-color:transparent;outline-offset:3px!important;\n}\n#rewardVeil[data-reward-kind=\"star-up\"] .star-up-close{top:12px!important;right:12px!important;font-size:0!important}\n#hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open] .vc-sheet-close::before,\n#rewardVeil[data-reward-kind=\"star-up\"] .star-up-close::before{\n content:\"\"!important;width:16px;height:16px;display:block;\n background:linear-gradient(45deg,transparent 45%,#f1d6a0 46%,#f1d6a0 54%,transparent 55%),linear-gradient(-45deg,transparent 45%,#f1d6a0 46%,#f1d6a0 54%,transparent 55%);\n}\n#hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open] .vc-sheet-close:active,\n#rewardVeil[data-reward-kind=\"star-up\"] .star-up-close:active{transform:scale(.92);filter:brightness(1.15)}\n#hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open] .vc-sheet-close:focus-visible,\n#rewardVeil[data-reward-kind=\"star-up\"] .star-up-close:focus-visible{outline:2px solid #f1d6a0!important}\n@media(prefers-reduced-motion:reduce){.vc-sheet-close,.star-up-close{transition:none!important}}\n\n#hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open] .vc-sheet-close,\n#rewardVeil[data-reward-kind=\"star-up\"] .star-up-close{\nposition:absolute!important;left:12px!important;right:auto!important;top:12px!important;\nfont-size:0!important;background:radial-gradient(circle at 40% 30%,#624124,#281a11 75%)!important;\nborder:1px solid #cfad71!important;box-shadow:inset 0 0 0 2px #332418,inset 0 0 0 3px #af874955,0 2px 6px #0007!important;\n}\n#hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open] .vc-sheet-close::before,\n#rewardVeil[data-reward-kind=\"star-up\"] .star-up-close::before{\ncontent:\"\"!important;width:12px!important;height:12px!important;background:none!important;\nborder-left:3px solid #ffe6ac!important;border-bottom:3px solid #ffe6ac!important;\ntransform:translateX(3px) rotate(45deg)!important;filter:drop-shadow(0 0 3px #e9b85b80);\n}\n#hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open] .vc-sheet-header{\npadding-left:68px!important;padding-right:18px!important;min-height:64px!important;\n}\n#hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open][data-sheet-view=\"skills\"] .vc-sheet-header{\npadding-left:68px!important;padding-right:68px!important;min-height:52px!important;\n}\n</style>";
}
export function installHeroRarityStars(root) {
  const path = join(root, 'dist/index.html');
  const domain = readFileSync(join(root, 'src/domain/hero/rarity-stars.mjs'), 'utf8');
  writeFileSync(path, patchHeroRarityStars(readFileSync(path, 'utf8'), domain));
}


