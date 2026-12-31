/* HERO_SHIELDS_V1 */
// Owner 22/12/2026, with two frames from another turn-based game (a glowing crescent standing in front of a hero, and
// translucent red bubbles round each guarded hero): "khiên của họ làm rất hay và đúng kiểu e hãy học họ để tuỳ biến cho
// khiên các tướng của mình! trừ khiên Thổ A và Đình Lôi a đã ưng và duyệt". Every shield a tank or support raises (except
// Thổ A's and Đình Lôi's, which keep their own art) is now glass in one of the reference's two forms:
//  * a BUBBLE round each guarded hero for team and front-row shields (Bé An's front row, Ông Phở, Hương Hỏa Vô Đầu Tăng,
//    Thạch Thai Mẫu, Thạch Diện Phật Tử, Đào Ngẫu Tướng Quân, Vạn Tượng Sơn Nhân): clear in the middle so the hero stays
//    sharp, dense and lit at the rim, brightest on the side facing the enemy;
//  * a CRESCENT in front of a tank that guards himself and taunts (Thiết Thi Ma Quân, Dạ Diệp): the side view of a dome,
//    so its face points at the enemy (owner 22/12/2026: "mặt khiên quay về phía địch").
//  * Quy Giáp's [Mai Che] is his own turtle shell, solid and domed, standing upright between each teammate and the enemy
//    (owner 30/12/2026: "mai chắn phía trước"; 31/12/2026, on a thin glass one: "nhìn nó có hợp lý làm khiên ko hay giống 1
//    cái cung?"). It is a share of each blow, not an amount of glass: it shudders on every blow, never cracks, and fades
//    when its round is over.
//  * Bù Nhìn's [Hình Rơm] is his own double woven out of straw, standing between each teammate and the enemy: it takes one
//    whole single-target blow and bursts into straw (`spend`).
// Each hero's glass has its own colour, what flows inside it and its own sparks (scripts/hero/build-hero-shields.py: our
// renderer, numpy + PIL, fixed seeds, baked into hashed atlases under assets/vfx/hero-shields/). Here the cells are only
// moved, scaled, faded and crossed, source-over (no additive light, so the glass stays coloured on pale floors), never
// white, no canvas filter or blur at run time. It lives the way the reference does:
//  * it is raised: it gathers a little (anticipation), swells past its size and settles (overshoot, follow-through);
//  * it breathes, its surface flows and its sparks drift round it, in front of the hero or behind (two passes);
//  * a hit makes it shudder away from the blow and spring back, and a ripple runs from the struck side;
//  * nearly spent, it cracks and flickers; broken, it bursts into pieces that fly and fall; run out, it fades away.
// Paint order (owner 21/12/2026: "người sau đè người trước lung tung"): the back wall is painted right before its hero and
// the glass right after it, inside the roster's back-to-front loop, so a hero standing in front always covers the shields
// behind it. Same idle-slot rule as every shield (authoredShieldShownAtIdleSlot). The shield's state is read from the live
// status each frame (amount, hits, breaking, expiry), so what is drawn is always what protects; nothing here changes combat.
const HERO_SHIELD_BASE='assets/vfx/hero-shields/';
const HERO_SHIELD_ART={"be-an":{"clips":{"back":{"cellH":320,"cellW":320,"cols":1,"file":"hs-back-bf239ae3.webp","frames":1,"rows":1},"break":{"cellH":320,"cellW":320,"cols":4,"file":"hs-break-b6ebe4bc.webp","frames":8,"rows":2},"crack":{"cellH":320,"cellW":320,"cols":1,"file":"hs-crack-8c6790bf.webp","frames":1,"rows":1},"front":{"cellH":320,"cellW":320,"cols":4,"file":"hs-front-4e2cf25e.webp","frames":8,"rows":2},"hit":{"cellH":320,"cellW":320,"cols":3,"file":"hs-hit-11d292c1.webp","frames":6,"rows":2},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-c90c56cc.webp","frames":4,"rows":1}},"form":"bubble","sphere":0.39},"bu-nhin":{"ahead":0.52,"base":0.5,"clips":{"break":{"cellH":272,"cellW":200,"cols":4,"file":"hs-break-f278b2c6.webp","frames":8,"rows":2},"crack":{"cellH":272,"cellW":200,"cols":1,"file":"hs-crack-10f96315.webp","frames":1,"rows":1},"front":{"cellH":272,"cellW":200,"cols":4,"file":"hs-front-b6297e0d.webp","frames":4,"rows":1},"hit":{"cellH":272,"cellW":200,"cols":6,"file":"hs-hit-b8bfeda9.webp","frames":6,"rows":1},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-3b8a01be.webp","frames":4,"rows":1}},"form":"arc","half":0.46,"soak":true,"spend":true,"tall":0.88},"da-diep":{"base":0.2,"clips":{"break":{"cellH":352,"cellW":176,"cols":8,"file":"hs-break-ceb73de3.webp","frames":8,"rows":1},"crack":{"cellH":352,"cellW":176,"cols":1,"file":"hs-crack-69563198.webp","frames":1,"rows":1},"front":{"cellH":352,"cellW":176,"cols":8,"file":"hs-front-3b303204.webp","frames":8,"rows":1},"hit":{"cellH":352,"cellW":176,"cols":6,"file":"hs-hit-91b25a46.webp","frames":6,"rows":1},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-3b316bea.webp","frames":4,"rows":1}},"form":"arc","half":0.46},"dao-ngau":{"clips":{"back":{"cellH":320,"cellW":320,"cols":1,"file":"hs-back-07c5b35d.webp","frames":1,"rows":1},"break":{"cellH":320,"cellW":320,"cols":4,"file":"hs-break-8aface7a.webp","frames":8,"rows":2},"crack":{"cellH":320,"cellW":320,"cols":1,"file":"hs-crack-3d7366f5.webp","frames":1,"rows":1},"front":{"cellH":320,"cellW":320,"cols":4,"file":"hs-front-e2597842.webp","frames":8,"rows":2},"hit":{"cellH":320,"cellW":320,"cols":3,"file":"hs-hit-e4ec853f.webp","frames":6,"rows":2},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-f49e69e6.webp","frames":4,"rows":1}},"form":"bubble","sphere":0.39},"huong-hoa":{"clips":{"back":{"cellH":320,"cellW":320,"cols":1,"file":"hs-back-cc1757d2.webp","frames":1,"rows":1},"break":{"cellH":320,"cellW":320,"cols":4,"file":"hs-break-240428bd.webp","frames":8,"rows":2},"crack":{"cellH":320,"cellW":320,"cols":1,"file":"hs-crack-9841e8be.webp","frames":1,"rows":1},"front":{"cellH":320,"cellW":320,"cols":4,"file":"hs-front-f59c2bc2.webp","frames":8,"rows":2},"hit":{"cellH":320,"cellW":320,"cols":3,"file":"hs-hit-bbfce278.webp","frames":6,"rows":2},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-a7ed16e2.webp","frames":4,"rows":1}},"form":"bubble","sphere":0.39},"ong-pho":{"clips":{"back":{"cellH":320,"cellW":320,"cols":1,"file":"hs-back-38b4523f.webp","frames":1,"rows":1},"break":{"cellH":320,"cellW":320,"cols":4,"file":"hs-break-39807c20.webp","frames":8,"rows":2},"crack":{"cellH":320,"cellW":320,"cols":1,"file":"hs-crack-b37a7903.webp","frames":1,"rows":1},"front":{"cellH":320,"cellW":320,"cols":4,"file":"hs-front-970ce76d.webp","frames":8,"rows":2},"hit":{"cellH":320,"cellW":320,"cols":3,"file":"hs-hit-40390a39.webp","frames":6,"rows":2},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-53cffa17.webp","frames":4,"rows":1}},"form":"bubble","sphere":0.39},"quy-giap":{"ahead":0.56,"base":0.5,"clips":{"break":{"cellH":272,"cellW":184,"cols":6,"file":"hs-break-eabf8446.webp","frames":6,"rows":1},"crack":{"cellH":272,"cellW":184,"cols":1,"file":"hs-crack-de7eb73b.webp","frames":1,"rows":1},"front":{"cellH":272,"cellW":184,"cols":6,"file":"hs-front-43a5a3a2.webp","frames":6,"rows":1},"hit":{"cellH":272,"cellW":184,"cols":6,"file":"hs-hit-f5cb18c6.webp","frames":6,"rows":1},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-477a9745.webp","frames":4,"rows":1}},"form":"arc","half":0.46,"soak":true,"tall":1.02},"thach-dien-phat-tu":{"clips":{"back":{"cellH":320,"cellW":320,"cols":1,"file":"hs-back-ad5233de.webp","frames":1,"rows":1},"break":{"cellH":320,"cellW":320,"cols":4,"file":"hs-break-33dae6a6.webp","frames":8,"rows":2},"crack":{"cellH":320,"cellW":320,"cols":1,"file":"hs-crack-a7b3afa5.webp","frames":1,"rows":1},"front":{"cellH":320,"cellW":320,"cols":4,"file":"hs-front-a3ffb173.webp","frames":8,"rows":2},"hit":{"cellH":320,"cellW":320,"cols":3,"file":"hs-hit-1ff11da4.webp","frames":6,"rows":2},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-221ec85e.webp","frames":4,"rows":1}},"form":"bubble","sphere":0.39},"thach-thai-mau":{"clips":{"back":{"cellH":320,"cellW":320,"cols":1,"file":"hs-back-32f41489.webp","frames":1,"rows":1},"break":{"cellH":320,"cellW":320,"cols":4,"file":"hs-break-921e03cb.webp","frames":8,"rows":2},"crack":{"cellH":320,"cellW":320,"cols":1,"file":"hs-crack-930b4e03.webp","frames":1,"rows":1},"front":{"cellH":320,"cellW":320,"cols":4,"file":"hs-front-0530efb2.webp","frames":8,"rows":2},"hit":{"cellH":320,"cellW":320,"cols":3,"file":"hs-hit-1859175d.webp","frames":6,"rows":2},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-2ca13daa.webp","frames":4,"rows":1}},"form":"bubble","sphere":0.39},"thiet-thi":{"base":0.2,"clips":{"break":{"cellH":352,"cellW":176,"cols":8,"file":"hs-break-e86afc78.webp","frames":8,"rows":1},"crack":{"cellH":352,"cellW":176,"cols":1,"file":"hs-crack-04632d2e.webp","frames":1,"rows":1},"front":{"cellH":352,"cellW":176,"cols":8,"file":"hs-front-81d78927.webp","frames":8,"rows":1},"hit":{"cellH":352,"cellW":176,"cols":6,"file":"hs-hit-01fd2c19.webp","frames":6,"rows":1},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-7aae1f76.webp","frames":4,"rows":1}},"form":"arc","half":0.46},"van-tuong":{"clips":{"back":{"cellH":320,"cellW":320,"cols":1,"file":"hs-back-1fee75bc.webp","frames":1,"rows":1},"break":{"cellH":320,"cellW":320,"cols":4,"file":"hs-break-b637b835.webp","frames":8,"rows":2},"crack":{"cellH":320,"cellW":320,"cols":1,"file":"hs-crack-4d2ed048.webp","frames":1,"rows":1},"front":{"cellH":320,"cellW":320,"cols":4,"file":"hs-front-a975e2ac.webp","frames":8,"rows":2},"hit":{"cellH":320,"cellW":320,"cols":3,"file":"hs-hit-5b232751.webp","frames":6,"rows":2},"mote":{"cellH":40,"cellW":40,"cols":4,"file":"hs-mote-050029da.webp","frames":4,"rows":1}},"form":"bubble","sphere":0.39}};
const heroShields=(()=>{
 const LOOK_OF_HERO=Object.freeze({thiet_thi_ma_quan:'thiet-thi',da_diep:'da-diep',be_an:'be-an',ong_hang_pho:'ong-pho',
  huong_hoa_vo_dau_tang:'huong-hoa',thach_thai_mau:'thach-thai-mau',thach_dien_phat_tu:'thach-dien-phat-tu',
  dao_ngau_tuong_quan:'dao-ngau',van_tuong_son_nhan:'van-tuong',quy_giap:'quy-giap',bu_nhin:'bu-nhin'});
 const LAYERED=new Set(['shieldLayer','waterShield','bubble']);
 // sizes against the hero's body height: the bubble's diameter (owner's formation is tight, so the bubbles only just
 // touch their neighbours) and the crescent's height
 const BUBBLE=1.32,CRESCENT=1.6;
 const LOOP_MS=95,HIT_MS=45,BREAK_MS=55,POP_MS=90,FADE_MS=520,GONE_MS=720,BREAK_WINDOW=900,VIS_MS=90,HIDE_RESET_MS=600,RESUME_MS=300;
 const states=new Map(),warmed=new Set();let pruneAt=0,probeFrame=null;
 const heroKey=id=>String(id||'').replace(/^hero_splus_/,'').replace(/-/g,'_');
 const sm=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t);};
 const rand=(i,s)=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v);};
 const reduced=()=>typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
 const unitById=id=>{try{return typeof getUnit==='function'?getUnit(id):null;}catch(_){return null;}};
 const enemySide=u=>typeof TEAM_ENEMY!=='undefined'&&u.team===TEAM_ENEMY;
 function seedOf(id){let h=0;for(const c of String(id||''))h=(h*31+c.charCodeAt(0))%9973;return h;}
 function image(look,key){
  const c=HERO_SHIELD_ART[look]&&HERO_SHIELD_ART[look].clips[key];if(!c)return null;
  const cache=typeof window!=='undefined'?window.__HV_NATIVE_ATLAS_CACHE:null;if(!cache||typeof cache.ensure!=='function')return null;
  const im=cache.ensure('hero-shield:'+look+':'+key,{src:HERO_SHIELD_BASE+look+'/'+c.file,cols:c.cols,rows:c.rows,cellW:c.cellW,cellH:c.cellH,
   atlasWidth:c.cols*c.cellW,atlasHeight:c.rows*c.cellH});
  return im&&im.complete&&im.naturalWidth>0?im:null;
 }
 function warm(look){if(!look||warmed.has(look)||!HERO_SHIELD_ART[look])return;warmed.add(look);for(const key of Object.keys(HERO_SHIELD_ART[look].clips))image(look,key);}
 // draw cell i of a clip centred on (x,y) of the current transform, w by h
 function cell(ctx,look,key,i,x,y,w,h,alpha){
  if(!(alpha>.004)||!(w>0)||!(h>0))return false;const c=HERO_SHIELD_ART[look].clips[key];const im=c&&image(look,key);if(!im)return false;
  i=Math.max(0,Math.min(c.frames-1,i|0));
  ctx.globalAlpha=Math.min(1,alpha);ctx.drawImage(im,(i%c.cols)*c.cellW,Math.floor(i/c.cols)*c.cellH,c.cellW,c.cellH,x,y,w,h);return true;
 }
 // which of these heroes' shields guards the unit now, and how much is left (the live status, not a cast timer)
 function liveShield(u){
  const list=Array.isArray(u.statuses)?u.statuses:[];let layered=0,best=null;
  for(const s of list)if(s&&s.shieldRemaining!=null)layered+=Math.max(0,Number(s.shieldRemaining)||0);
  for(const s of list){
   if(!s)continue;const k=heroKey(s.sourceHeroId||unitById(s.sourceId)?.sourceId);const look=LOOK_OF_HERO[k];if(!look||!HERO_SHIELD_ART[look])continue;
   // Bé An shielding herself keeps her own authored water shield
   if(k==='be_an'&&s.sourceId!=null&&s.sourceId===u.id)continue;
   let amount=0;
   if(LAYERED.has(s.type))amount=Number(s.shieldRemaining)||0;
   else if(s.type==='guard'&&k==='ong_hang_pho'&&(Number(s.turns)||0)>0)amount=Math.max(0,(Number(u.shield)||0)-layered); // his unlayered broth guard
   else if(s.type==='maiChe'&&(Number(s.turns)||0)>0)amount=1; // a share of every blow, no amount to spend: real glass goes first
   else if(s.type==='hinhRom'&&(Number(s.turns)||0)>0)amount=1; // Bù Nhìn's straw double: one whole blow
   if(amount>0&&(!best||amount>best.amount))best={look,amount};
  }
  return best;
 }
 function visible(u){
  if(!u||!(u.hp>0))return false;
  try{if(typeof isCombatFocusUnitVisible==='function'&&typeof state!=='undefined'&&!isCombatFocusUnitVisible(state.ultimateFocus,u.id))return false;}catch(_){}
  if(typeof window!=='undefined'&&typeof window.authoredShieldShownAtIdleSlot==='function'&&!window.authoredShieldShownAtIdleSlot(u))return false;
  return true;
 }
 function update(u,time){
  // forget glass whose hero has not been painted for a while (a battle ended, a unit removed); the battle id itself is not
  // trusted here: it can change under a running battle and would make every shield vanish and be raised again
  if(time-pruneAt>1000){pruneAt=time;for(const [id,s] of states)if(time-(s.seen||0)>3000)states.delete(id);}
  let st=states.get(u.id);if(st&&st.frame===time)return st;
  const cur=u.hp>0?liveShield(u):null,show=visible(u);
  if(cur){
   // the status list is rebuilt between rounds and can miss the shield for a frame: a fade that has only just begun
   // is taken back instead of raising the shield anew
   if(st&&st.gone&&(st.gone.kind==='fade'||HERO_SHIELD_ART[st.look].spend)&&st.look===cur.look&&time-st.gone.at<RESUME_MS)st.gone=null;
   if(!st||st.gone||st.look!==cur.look){st={look:cur.look,amount:cur.amount,peak:cur.amount,hitAt:-1e9,hits:0,shownAt:null,gone:null,seed:seedOf(u.id)};states.set(u.id,st);warm(cur.look);}
   else{
    if(cur.amount<st.amount-.5&&st.shownAt!=null){st.hitAt=time;st.hits++;}
    else if(cur.amount>st.amount+.5){st.peak=cur.amount;st.shownAt=show?time:null;} // raised again: it is raised anew, full
    st.amount=cur.amount;st.peak=Math.max(st.peak,cur.amount);
    if(HERO_SHIELD_ART[st.look].soak&&u.hp<st.hp-.5&&st.shownAt!=null)st.hitAt=time;
   }
   st.hp=u.hp;
   // a short hide (another hero's ultimate in focus, a flinch away from the slot) dips the glass and brings it back; only
   // a longer absence raises it anew
   if(show){st.hiddenAt=null;if(st.shownAt==null){st.shownAt=time;st.vis=0;}}
   else{if(st.hiddenAt==null)st.hiddenAt=time;if(time-st.hiddenAt>HIDE_RESET_MS)st.shownAt=null;}
   const dt=st.frame==null?0:Math.max(0,time-st.frame);st.vis=st.vis==null?1:st.vis+((show?1:0)-st.vis)*Math.min(1,dt/VIS_MS);
  }else if(st&&!st.gone){
   if(st.shownAt==null||!(u.hp>0)){states.delete(u.id);return null;}
   st.gone={at:time,kind:HERO_SHIELD_ART[st.look].spend||time-st.hitAt<BREAK_WINDOW&&!HERO_SHIELD_ART[st.look].soak?'break':'fade'};
  }
  if(st&&st.gone&&time-st.gone.at>GONE_MS){states.delete(u.id);return null;}
  if(st){st.frame=time;st.seen=time;}
  return st;
 }
 // where and how big: everything scales with the hero's own body
 function frame(u,st,time){
  const body=typeof battleCharacterBody==='function'?battleCharacterBody(u):null;
  const h=Math.max(60,Number(body&&body.height)||140),cx=body&&body.centerX!=null?body.centerX:u.x,foot=body&&body.footY!=null?body.footY:u.y;
  const art=HERO_SHIELD_ART[st.look],face=enemySide(u)?-1:1,calm=reduced();
  // raised: gathers (anticipation), swells past its size and settles (overshoot, follow-through)
  const a=st.shownAt==null?1e9:time-st.shownAt;let grow=1;
  if(!calm&&a<620){if(a<90)grow=.62-.04*sm(a/90);else{const t=(a-90)/430;grow=1-.42*Math.exp(-5*t)*Math.cos(7.5*t);}}
  const appear=(calm?1:sm(a/200))*(st.vis==null?1:st.vis);
  // a hit: the glass gives way from the blow and springs back
  const g=time-st.hitAt,k=calm||g>700?0:Math.exp(-g/150)*Math.cos(g/80);
  const breathe=calm?1:1+.012*Math.sin(time*.0028+st.seed);
  return {h,cx,foot,face,art,grow,appear,g,k,breathe,form:art.form};
 }
 function probe(u,st,phase,time){
  if(typeof window==='undefined')return;
  if(probeFrame!==time){probeFrame=time;window.__HV_HERO_SHIELDS=[];}
  window.__HV_HERO_SHIELDS.push({id:u.id,look:st.look,form:HERO_SHIELD_ART[st.look].form,phase,amount:Math.round(st.amount),peak:Math.round(st.peak),hits:st.hits});
  window.__HV_HERO_SHIELD_PAINTS=(window.__HV_HERO_SHIELD_PAINTS||0)+1;
 }
 // sparks drifting round the glass; depth decides whether they pass in front of the hero or behind
 function motes(ctx,st,f,D,cy,time,front,alpha){
  const n=reduced()?2:4;
  for(let i=0;i<n;i++){
   const dir=i%2?1:-1,ang=time*.0011*dir*(1+.22*i)+i*1.7+st.seed,depth=Math.sin(ang);
   if((depth>0)!==front)continue;
   let x,y;
   if(f.form==='arc'){const q=((time*.00018*(1+.3*i)+rand(i,st.seed))%1);x=f.cx+f.face*(f.h*.2+D*(.18+.12*Math.cos(ang)));y=cy+D*(.48-q*.96);alpha*=Math.sin(q*Math.PI);}
   else{x=f.cx+Math.cos(ang)*D*.5*(.92+.06*Math.sin(time*.001+i));y=cy+Math.sin(ang)*D*.12+(i-(n-1)/2)*D*.17+Math.sin(time*.002+i)*D*.03;}
   const s=D*(f.form==='arc'?.07:.085)*(.8+.4*rand(i,st.seed+3));
   cell(ctx,st.look,'mote',i%4,x-s/2,y-s/2,s,s,alpha*(front?.9:.45)*(.6+.4*Math.abs(depth)));
  }
 }
 // Quy Giáp's shells are painted under the whole roster, so one never lies over a face, a hand or a weapon of the hero in
 // front. Only for units the roster painted a frame ago: a foe an ultimate paints itself has no shell meanwhile.
 let frameNo=0,frameAt=null;const drawn=new Set();
 function under(ctx,id,time){
  if(frameAt===time&&!drawn.has(id)){drawn.add(id);return;} // a hero painted twice at one time is a new frame of a paused clock
  frameAt=time;frameNo++;drawn.clear();drawn.add(id);
  for(const st of states.values())if(st.turn===frameNo-1&&st.unit&&HERO_SHIELD_ART[st.look].soak)drawFront(ctx,st.unit,time,true);
 }
 function drawBack(ctx,u,time){
  if(!u)return;under(ctx,u.id,time);const st=update(u,time);if(st){st.turn=frameNo;st.unit=u;}if(!st||st.shownAt==null||!(st.vis>.01))return;
  const f=frame(u,st,time);if(f.form!=='bubble')return;
  const D=f.h*BUBBLE,S=D/(2*f.art.sphere),cy=f.foot-f.h*.5;
  let alpha=f.appear,scale=f.grow*f.breathe;
  if(st.gone){const e=time-st.gone.at;if(st.gone.kind==='break')return;alpha*=1-sm(e/FADE_MS);scale*=1+.06*sm(e/FADE_MS);}
  ctx.save();
  ctx.translate(f.cx,cy);ctx.scale(f.face*scale*(1-.075*f.k),scale*(1+.05*f.k));
  cell(ctx,st.look,'back',0,-S/2,-S/2,S,S,alpha*.9);
  ctx.restore();
  ctx.save();motes(ctx,st,f,D*scale,cy,time,false,alpha);ctx.restore();
 }
 function drawFront(ctx,u,time,below=false){
  if(!u)return;const st=update(u,time);if(st&&!!HERO_SHIELD_ART[st.look].soak!==below)return;if(!st||st.shownAt==null||!(st.vis>.01))return;
  const f=frame(u,st,time),bubble=f.form==='bubble';
  const loop=Math.floor(time/LOOP_MS)%HERO_SHIELD_ART[st.look].clips.front.frames;
  let D,W,H,ax,ay,px,py;
  if(bubble){D=f.h*BUBBLE;W=H=D/(2*f.art.sphere);ax=f.cx;ay=f.foot-f.h*.5;px=-W/2;py=-H/2;}
  else{H=f.h*(f.art.tall||CRESCENT);W=H*f.art.clips.front.cellW/f.art.clips.front.cellH;D=H*2*f.art.half;ax=f.cx+f.face*f.h*(f.art.ahead||.14);ay=f.foot-f.h*.52;px=-W*f.art.base;py=-H/2;}
  const push=f.g<700&&!reduced()?-f.face*f.h*(bubble?.03:.045)*Math.exp(-f.g/110)*Math.sin(Math.min(Math.PI,f.g/60)):0;
  // squash: the bubble flattens on the struck side, the crescent is pressed back towards its tank
  const sx=bubble?1-.075*f.k:1-.13*f.k,sy=bubble?1+.05*f.k:1+.03*f.k;
  let gx=f.grow,gy=f.grow;if(!bubble){gy=f.grow;gx=.7+.3*f.grow;} // the crescent rises up from its base
  ctx.save();
  if(st.gone){
   const e=time-st.gone.at;
   ctx.translate(ax,ay);ctx.scale(f.face,1);
   if(st.gone.kind==='break'){
    // it bursts: a last swell of the whole glass, then its pieces fly and fall
    if(e<POP_MS){const p=e/POP_MS;ctx.save();ctx.scale(1+.1*p,1+.1*p);cell(ctx,st.look,'front',loop,px,py,W,H,(1-p)*.95);ctx.restore();}
    const c=HERO_SHIELD_ART[st.look].clips.break,i=Math.floor(e/BREAK_MS);
    if(i<c.frames)cell(ctx,st.look,'break',i,px,py,W,H,1);
    probe(u,st,'break',time);
   }else{
    const p=sm(e/FADE_MS);ctx.scale(1+.06*p,1+.06*p);
    cell(ctx,st.look,'front',loop,px,py,W,H,(1-p)*.95*f.appear);
    probe(u,st,'fade',time);
   }
   ctx.restore();return;
  }
  ctx.translate(ax+push,ay);ctx.scale(f.face*gx*f.breathe*sx,gy*f.breathe*sy);
  cell(ctx,st.look,'front',loop,px,py,W,H,.95*f.appear);
  let phase=f.grow!==1?'appear':'idle';
  // nearly spent: the glass cracks from the struck side and flickers
  const left=st.peak>0?st.amount/st.peak:1;
  if(left<.45){const ca=sm((.45-left)/.33)*(reduced()?1:.82+.18*Math.sin(time*.021+st.seed));cell(ctx,st.look,'crack',0,px,py,W,H,ca*f.appear);phase='crack';}
  const hc=HERO_SHIELD_ART[st.look].clips.hit,hi=Math.floor(f.g/HIT_MS);
  if(f.g>=0&&hi<hc.frames){cell(ctx,st.look,'hit',hi,px,py,W,H,1);phase='hit';}
  ctx.restore();
  ctx.save();motes(ctx,st,f,D*f.grow*f.breathe,ay,time,true,f.appear);if(!bubble)motes(ctx,st,f,D*f.grow,ay,time,false,f.appear);ctx.restore();
  probe(u,st,phase,time);
 }
 // The roster loop hands over the battle's visual clock, which can jump (a round changing, a pause): the glass runs on its
 // own steady clock instead, read once per painted frame, so a jump never makes every shield vanish and be raised again.
 let lastKey=null,lastNow=0;
 function clock(time){
  if(time!==lastKey){lastKey=time;const p=typeof performance!=='undefined'&&performance.now?performance.now():Date.now();lastNow=Math.max(lastNow+.001,p);}
  return lastNow;
 }
 function reset(){states.clear();warmed.clear();}
 return {drawBack:(ctx,u,time)=>drawBack(ctx,u,clock(time)),drawFront:(ctx,u,time)=>drawFront(ctx,u,clock(time)),reset,liveShield,states,LOOK_OF_HERO};
})();
function drawHeroShieldBack(context,unit,time){try{heroShields.drawBack(context,unit,time);}catch(error){if(typeof window!=='undefined')window.__HV_HERO_SHIELD_ERROR=String(error&&error.message||error);}}
function drawHeroShieldFront(context,unit,time){try{heroShields.drawFront(context,unit,time);}catch(error){if(typeof window!=='undefined')window.__HV_HERO_SHIELD_ERROR=String(error&&error.message||error);}}
