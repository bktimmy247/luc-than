// ---- Staged ultimates (opt-in: hero.json battle.actions.ultimate.acting.scene = true) ---------------------------------
// Owner 23/12/2026: picked one of the filmed concepts for each of twelve heroes. Everything here only DRAWS, on top of
// the `acting` block of authored-hero.js; damage, targets and effects stay in the combat domain.
//   props    [{vfx,z:'floor'|'mid'|'over',keys,frames|frameMs|loop|hold|from|count,s,until,ghosts,blend,above}] a drawn
//            object with its own flight path (whale, tombstone, wheel, phoenix flame)
//            tall:n stretches it upward from its foot where the enemy rows stand further apart (portrait phones), n = 1 / the
//            row gap it was painted for
//            wide:n scales it on the landscape field, where bodies are drawn larger (Biến Sắc's chameleon)
//   parts    [{at,ms,n,ref,kind:'dot'|'streak'|'drop'|'shard'|'sprite',...}] particles, position fixed by index (no RNG)
//   ribbons  trails behind a key track; chains: links between two key tracks
//   victim / victims[row] / victimAll / victimLag / pull / vtint / vflash: how the struck foes are thrown, sucked in or lit
//   seam {vfx,ember,path:[slots],keys:[ms per foe],at,hold,hand:[dx,dy],burn:[from,to],until,w}: one painted thread sewn from foe
//            to foe (Hồng Tuyến); it moves with them and burns away from its free end
//   flyers [{head,body,len,size,w,path:[{at,ref,dx,dy,up,s}],mouth:[[ms,cell]],exit,fade}] long creatures (Lân Vũ's three lions): the painted
//            head follows a smooth path over the ground (dx,dy on the floor, up in bodies above it), the painted body is laid along the
//            very path the head took, behind and in front of the heroes by its place on the ground (weave), and leaves at the last key
//            (exit: how fast the tail follows, fade: ms the tail takes to go, soft: how far a bend is rounded, pace: how much faster than its mean speed it goes through a bite, top: bodies kept free above it for a rider, who also stays off the side edges).
//            Head cells: 0 shut, 1 open, 2 bite, 3 three-quarter, 4 front, 5 from behind; parts {fly:n} are shed along flyer n
//   cam, shakes, grades: camera keys, canvas shake, colour washes (never white)
//   props[].rig    the clip was filmed together with the body (same shot, same foot point): it is drawn in the body's own pose, s = body
//            pixels per effect pixel (Vọng Triều's line and moon, Lưu Ly's molten glass, 31/12/2026)
//   props[].others  not drawn at the caster's own slot
//   glass {vfx,from,lag,to,cool:[from,to],t:[[ms,cell],...],hot,cold,rim:[hot,cold],crack} (Lưu Ly 31/12/2026): every other living member of the
//            caster's team stands frozen as a glass figure of their own shape: the filmed glass is laid inside their silhouette,
//            it cools, cracks, and at `to` the roster paints the real body again under the filmed shards
//   props[].solo with rig: the prop keeps the body's pose but not its fade, so a shard storm can stand in for the hidden body (Bạch Từ 01/01/2027)
//   victimsTall (Đồng Cổ 01/01/2027): the same six tracks for the portrait field, where the rows stand further apart
//   pit {from,to,y} (Xuyên Sơn 01/01/2027, with front and victims): between these times nothing of a struck foe is painted lower than y
//            bodies under its own square: it stands in the hole, whose near rim is a prop with `below`. hopTrack works there too
//   preyTrack / words (Kỳ Nương): the throw of the one foe the later hits single out (hitTargets 'prey'), and brush words
//            [{at,ms,text:[line,...],ref,dx,dy,s,col,edge}] stamped over the field, nobody says them
// Anchors besides 'home' and 'target': 'me' is where the caster's own body stands at that moment; 'foes' is the centre of the enemy formation (offsets follow the real column and
// row gaps, so portrait and landscape agree) and 'foe0'..'foe5' is the living enemy of that slot; a prop or particle
// anchored to an empty slot is not drawn; 'prey' is that singled-out foe, 'rider0'/'rider1' the two foes trading squares (live), 'hop0'..'hop5' the foe of that landing and
// 'low' the healed team's member with the smallest share of HP (Ông Địa), 'mid0'.. the point halfway to the next one (hitTargets 'leap', hopTrack {keys from each landing}: Lân Vũ). 'stage' is the middle of the screen, in units of STAGE.unit world pixels, for
// effects painted over (almost) the whole phone screen.
// Painted scenes (owner 24/12/2026, "duyệt các bản ulti": Trùng Cổ, Vạn Tượng): acting.painter names a scene in
// ult-painters.js that draws each layer itself with painterApi() below; bytes {clip:palette} are its big pictures, kept as one
// byte per pixel, sprites its small ones; front {from,to,hud} as below, the scene paints the struck foes too.
// When the hero heals their own team (Thanh Ngưu), 'foes' and 'foe0'..'foe5' are that team, the painting moves to its side and,
// with no `front`, nobody is taken out of the roster.
// Full-screen fire (built for Hỏa Tinh Lân 24/12/2026, now a painted scene of his own; used by Hoả Cơ since 25/12/2026):
//   props[].heat   {t:[[ms,cell,steps?]],step,loop?,palette?,burn?} a clip of ONE byte per pixel (fire strength, or an index
//                  into acting.palettes[palette]). It is decoded once at battle start, kept as cropped bytes and coloured
//                  here frame by frame, so 4.5 s of full-screen fire does not need 450 MiB of decoded pictures. `steps`>1:
//                  the skipped frames up to the next cell are blended in between. burn: the last picture is eaten away.
//   props[].glow   a soft round light of that colour (key s = radius)
//   props[].victims:true + front {from,to,hud:[from,to]}  the struck foes are painted at this point of the layer, between
//                  the fire behind them and the fire in front, instead of in the roster; victims then has six tracks, one
//                  per slot, and char:[{from,full,to,out,lag,alpha,map}] turns them to embers through a colour map
// Foes used as weapons (Cự Lực Đô Vật 26/12/2026): grapple {weapon:track, others:track, streak, over:[a,b]} paints the
//   struck foes itself between front.from and front.to, by their order in the hit list and not by slot. targets[0] is the
//   weapon. A track is a key track with four more numbers: r/th an orbit round the anchor (th in degrees, 0 = the caster's
//   front, seen from above at .38), out 1 = the body points away from the middle, piv the point of the body that sits on
//   the track (0 feet, .45 waist), g its shadow on the ground, fall the streak behind a dropping body. Key times of the
//   others are shifted by lag ms per foe, counted back from the last one, between lagFrom and lagTo. Anchors for them:
//   'own' their square, 'mate' the second foe's square, 'seat' their place in the pile, 'ring' the middle without gaps.
//   wideStage scales the 'stage' box on the landscape field, where bodies are drawn larger; wideRise its heights there,
//   where the rows stand closer and the top bar is near (Âm Dương Song Đồng 27/12/2026).
//   front.clear hides the bystanders whose square lies inside a ring (Dế Vương Thiết Cước 27/12/2026).
//   Props {victims:'back'|'front'} paint the ones behind and in front of the caster. A boss is never lifted, it only shakes.
var ultActing=(()=>{
 const STAGE={unit:91,w:470,box:510,toFoes:115};
 const TRACK={dx:0,dy:0,rot:0,sx:1,sy:1},glows=new Map(),heat=new Map();let stamp=0;
 const skipping=()=>typeof __hvIsSkipping==='function'&&__hvIsSkipping();
 const reduced=()=>typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
 const lowMemory=()=>typeof __HV_BATTLE_LOW_MEMORY!=='undefined'&&!!__HV_BATTLE_LOW_MEMORY;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k;
 const ease=(b,k)=>(AUTHORED_ACTING_EASE[b.ease]||AUTHORED_ACTING_EASE.io)(k);
 const rand=(i,s)=>{const v=Math.sin(i*127.1+s*311.7+17.3)*43758.5453;return v-Math.floor(v);};
 const rgb=h=>h[0]==='#'?[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(','):h;
 /** The staged ultimate on screen now, or null. */
 function current(){
  if(typeof authoredActions==='undefined'||!authoredActions)return null;
  for(const i of authoredActions)if(i.acting&&i.acting.st.scene&&i.start&&i.battleId===state.battleId)return i;
  return null;
 }
 const ageOf=(info,time)=>info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
 /** Middle of the screen for full-screen effects; `wide` when the painted box ends inside the visible arena. */
 function stage(p){
  const c=p.crop||{left:0,right:WORLD.width},z=typeof battleViewportSize==='function'?battleViewportSize():null;
  const compact=!!z&&typeof battleUsesCompactFormation==='function'&&battleUsesCompactFormation(z.width,z.height);
  const k=compact?clamp((c.right-c.left)/STAGE.w,1,1.3):Number(p.st?.wideStage)||1,x=compact?(c.left+c.right)/2:p.foes.x-p.f*STAGE.toFoes*k*(p.ally?-1:1),half=STAGE.box*k/2;
  return {x,y:WORLD.height/2,h:STAGE.unit*k,half,wide:c.left<x-half-2||c.right>x+half+2};
 }
 /** Enemy formation around the target: centre, how far its gaps are from the drawn ones, and the living foe per slot. */
 function anchors(target,h){
  const list=units.filter(u=>u.team===target.team),foe=[];
  for(const u of list)if(u.hp>0&&u.slot>=0&&u.slot<6)foe[u.slot]={x:u.homeAnchor?.x??u.x,y:u.homeAnchor?.y??u.y};
  let F=null;
  if(typeof battleFormationForViewport==='function'){const z=battleViewportSize();F=battleFormationForViewport(z.width,z.height)[target.team];}
  if(!F||F.length<6){const n=list.length||1;return {foe,foes:{x:list.reduce((a,u)=>a+u.x,0)/n,y:list.reduce((a,u)=>a+u.y,0)/n},kx:1,ky:1};}
  return {foe,foes:{x:(F[1].x+F[4].x)/2,y:(F[1].y+F[4].y)/2},kx:Math.abs(F[4].x-F[1].x)/2/(.42*h),ky:Math.abs(F[2].y-F[0].y)/2/(1.6*h)};
 }
 function plan(p,target){Object.assign(p,anchors(target,p.h*p.k));p.stage=stage(p);return p;}
 /** 'low': whoever of the healed team has the smallest share of HP when the stage first asks (Ông Địa's last envelope falls there); it stays with them. */
 function lowest(p){
  if(!p.low){const t=getUnit(p.targetId),L=t?units.filter(u=>u.team===t.team&&u.hp>0).sort((a,b)=>a.hp/(a.maxHp||1)-b.hp/(b.maxHp||1)||(a.slot||0)-(b.slot||0)):[];if(!L.length)return null;p.low={x:L[0].homeAnchor?.x??L[0].x,y:L[0].homeAnchor?.y??L[0].y};}
  return p.low;
 }
 /** Base point of a stage anchor, with the offset factors that belong to it; undefined for 'home' and 'target'. */
 function base(p,ref){
  if(ref==='foes')return {o:p.foes,kx:p.kx,ky:p.ky};
  if(ref==='me'){const i=current();return {o:authoredActingPose(p,p.st.keys,p.at??(i?ageOf(i,stamp):0))||p.home,kx:1,ky:1};}
  if(ref==='stage')return {o:p.stage,kx:1,ky:p.stage.wide&&p.st?.wideRise||1};
  if(ref==='prey')return {o:p.prey||p.foes,kx:1,ky:1};
  if(ref==='ring')return {o:p.foes,kx:1,ky:1};
  if(ref==='low')return {o:lowest(p)||p.foes,kx:1,ky:1};
  if(ref==='own'||ref==='mate'||ref==='seat')return {o:p[ref]||p.foes,kx:1,ky:1};
  if(typeof ref==='string'&&/^(hop|mid)\d+$/.test(ref)&&p.hops?.length){
   const L=p.hopSpots||(p.hopSpots=p.hops.map(q=>{const u=getUnit(q.id);return u?{x:u.homeAnchor?.x??u.x,y:u.homeAnchor?.y??u.y}:p.foes;})),i=Number(ref.slice(3))%L.length,a=L[i],b=L[Math.min(L.length-1,i+1)];
   return {o:ref[0]==='h'?a:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},kx:1,ky:1};
  }
  if(typeof ref==='string'&&/^fly\d$/.test(ref)){const F=p.st.flyers[Number(ref[3])],f=flight(p,F),i=current(),q=back(f,flownTo(f,p.at??(i?ageOf(i,stamp):f.t0)),.62*f.H);return {o:{x:q.x,y:q.y-F.w*f.H*q.s*.3},kx:1,ky:1};} // on the back of flyer n, behind its head
  if(ref==='rider0'||ref==='rider1')return {o:p.riderAt?.(Number(ref[5]),p.at??ageOf(current(),stamp))||p.foes,kx:1,ky:1};
  if(typeof ref==='string'&&ref.startsWith('foe'))return {o:p.foe[Number(ref.slice(3))]||p.foes,kx:1,ky:1};
 }
 const missing=(p,ref)=>ref==='prey'?!p.prey:ref==='rider0'||ref==='rider1'?!p.riderAt:typeof ref==='string'&&/^foe\d$/.test(ref)&&!p.foe[Number(ref.slice(3))];
 function track(keys,age,from){
  let a=null,b=null,l={...from};
  for(const k of keys){const n={...l,...k,ease:k.ease};if(k.at<=age){a=n;l=n;}else{b=n;break;}}
  if(!a||!b)return a;
  const k=ease(b,(age-a.at)/Math.max(1,b.at-a.at)),o={...a};
  for(const q in from)o[q]=mix(a[q],b[q],k);
  return o;
 }
 /** Adds the stage's throw, pull and burn tint to a struck foe's draw offset (called by authoredFeelKnock's caller). */
 function victim(u,time,was){
  const i=current();if(!i||skipping()||reduced())return was;
  const p=i.acting,st=p.st,n=i.targets.indexOf(u.id);if(st.front||n<0||(u.id!==p.targetId&&!st.victimAll))return was;
  const age=ageOf(i,time)-(st.victimAll?(st.victimLag||0)*n:0),h=authoredBodyHeight(u),o=was?{...was}:{dx:0,dy:0,flash:0,color:null};
  const squash=(x,y)=>{o.sx=(o.sx||1)*x;o.sy=(o.sy||1)*y;o.sk=o.sk||0;},keys=st.victims?st.victims[(Number(u.slot)||0)%3]:st.victim;
  const v=keys&&track(keys,age,TRACK);
  if(v){o.dx+=v.dx*h*p.f;o.dy+=v.dy*h;o.rot=(o.rot||0)+v.rot*p.f;squash(v.sx,v.sy);}
  // Lân Vũ: whoever he lands on buckles under his foot, once per landing
  if(st.hopTrack)for(const [n,q] of (p.hops||[]).entries()){if(q.id!==u.id)continue;
   const D=st.bites?.[n];if(D){const e=ageOf(i,time)-q.at,b=e<(st.biteMs||520)&&track(st.biteTrack,e,TRACK);if(b){o.dx+=b.dx*h*p.f*D;o.dy+=b.dy*h;o.rot=(o.rot||0)+b.rot*p.f*D;squash(b.sx,b.sy);}continue;} // caught in a lion's jaws, then thrown the way it was going
   const s=track(st.hopTrack,ageOf(i,time)-q.at,TRACK);if(s&&ageOf(i,time)-q.at<(st.hopMs||320)){o.dx+=s.dx*h*p.f;o.dy+=s.dy*h;o.rot=(o.rot||0)+s.rot*p.f;squash(s.sx,s.sy);}}
  const w=st.preyTrack&&u.id===p.preyId&&track(st.preyTrack,ageOf(i,time),TRACK);
  if(w){o.dx+=w.dx*h*p.f;o.dy+=w.dy*h;o.rot=(o.rot||0)+w.rot*p.f;squash(w.sx,w.sy);}
  const burn=st.vtint&&track(st.vtint.keys,age,{a:0});
  if(burn&&burn.a>.01){
   const a=burn.a*(.78+.22*Math.sin(age*.021+n*2.1)*Math.sin(age*.0131+n)),t=st.vtint.tremble||0;
   if(a>o.flash){o.flash=a;o.color=st.vtint.color;}
   if(t){o.dx+=Math.sin(age*.055+n*1.7)*t*burn.a*h;o.rot=(o.rot||0)+Math.sin(age*.04+n)*1.6*burn.a;}
  }
  if(st.pull){
   const q=track(st.pull.keys,age-(st.pull.lag||0)*n,{k:0,s:1,rot:0,dx:0,dy:0});
   if(q){const P=authoredActingPoint(p,st.pull.ref,st.pull.dx,st.pull.dy,false),r=rand(n+3,5)-.5;
    o.dx+=(P.x-u.x)*q.k+(q.dx*(n%2?1:.55)+r*q.dx*.5)*h*p.f;o.dy+=(P.y-u.y)*q.k+q.dy*(1+r*.6)*h;o.rot=(o.rot||0)+q.rot*(n%2?1:-1);squash(q.s,q.s);}
  }
  for(const f of st.vflash||[]){const t=age-f.at;if(t<0||t>=f.ms)continue;const a=f.a*Math.pow(1-t/f.ms,1.4);if(a>o.flash){o.flash=a;o.color=f.color;}}
  return o;
 }
 /** Camera of the staged ultimate: {z,x,y,sx,sy}, or null when nothing is staged. */
 function camera(time){
  stamp=time;
  const i=current();if(!i||skipping()||reduced())return null;
  const p=i.acting,st=p.st,age=ageOf(i,time);let z=1,x=p.target.x,y=p.target.y,sx=0,sy=0;
  if(st.cam){
   let a=null,b=null,l={z:1,ref:'target',dx:0,dy:0};
   for(const k of st.cam){const n={...l,...k,ease:k.ease};if(k.at<=age){a=n;l=n;}else{b=n;break;}}
   if(a){const P=k=>authoredActingPoint(p,k.ref,k.dx,k.dy,false),A=P(a);z=a.z;x=A.x;y=A.y;
    if(b){const B=P(b),k=ease(b,(age-a.at)/Math.max(1,b.at-a.at));z=mix(z,b.z,k);x=mix(x,B.x,k);y=mix(y,B.y,k);}}
  }
  for(const s of st.shakes||[]){const t=age-s.at;if(t<0||t>=s.ms)continue;const l=s.amp*Math.pow(1-t/s.ms,1.6);sx+=Math.sin(t*.11+s.at)*l;sy+=Math.cos(t*.143+s.at*1.7)*l*.8;}
  // enough zoom to keep the arena's edge off screen while it shakes
  return {z:Math.max(1+Math.max(Math.abs(sx),Math.abs(sy))/95,z),x:p.crop?clamp(x,p.crop.left+110,p.crop.right-110):x,y,sx,sy};
 }
 function glow(col){
  let c=glows.get(col);if(c)return c;c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);for(const [at,a] of [[0,1],[.25,.75],[.6,.18],[1,0]])r.addColorStop(at,`rgba(${col},${a})`);
  g.fillStyle=r;g.fillRect(0,0,64,64);glows.set(col,c);return c;
 }
 const poly=(ctx,fill,pts)=>{ctx.fillStyle=fill;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.fill();};
 const PAINT={
  dot(ctx,P,q){ctx.drawImage(glow(rgb(q.col)),-q.S*2,-q.S*2,q.S*4,q.S*4);},
  streak(ctx,P,q){
   const S=q.S,l=Math.min(S*(P.len||7),(Math.hypot(q.vx,q.vy)||1)*(P.stretch||.06)+S),g=ctx.createLinearGradient(-l,0,S*.5,0),c=rgb(q.col);
   ctx.rotate(Math.atan2(q.vy,q.vx));g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(1,`rgba(${c},1)`);ctx.fillStyle=g;
   ctx.beginPath();ctx.moveTo(-l,0);ctx.quadraticCurveTo(0,-S*.55,S*.5,0);ctx.quadraticCurveTo(0,S*.55,-l,0);ctx.fill();},
  drop(ctx,P,q){
   const S=q.S,l=S*(1+Math.min(2.2,(Math.hypot(q.vx,q.vy)||1)/q.H*.35));ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle=q.col;
   ctx.beginPath();ctx.moveTo(-l,0);ctx.quadraticCurveTo(S*.2,-S*.62,S*.6,0);ctx.quadraticCurveTo(S*.2,S*.62,-l,0);ctx.fill();
   ctx.globalAlpha*=.75;ctx.fillStyle=P.hi||'#d8f4f6';ctx.beginPath();ctx.ellipse(S*.15,-S*.12,S*.22,S*.1,0,0,7);ctx.fill();},
  shard(ctx,P,q){
   const S=q.S,W=S*(.55+.6*q.r(12)),c=rgb(q.col).split(',').map(Number);ctx.rotate(q.r(10)*6.3+q.s*(q.r(11)-.5)*(P.spin||14));
   poly(ctx,`rgb(${c})`,[[-S,-W*.3],[-S*.1,-W],[S,-W*.1],[S*.3,W*.8],[-S*.7,W*.6]]);
   poly(ctx,`rgba(${c.map(v=>Math.round(v*.45))},.75)`,[[-S*.1,W*.05],[S,-W*.1],[S*.3,W*.8],[-S*.7,W*.6]]);
   poly(ctx,`rgba(${c.map(v=>Math.min(235,Math.round(v*1.35+18)))},.8)`,[[-S,-W*.3],[-S*.1,-W],[-S*.1,W*.05]]);},
  sprite(ctx,P,q){
   const c=q.def.clips[P.vfx];if(!c)return;ctx.rotate(P.face?Math.atan2(q.vy,q.vx):q.r(10)*6.3+q.s*(q.r(11)-.5)*(P.spin||8));
   authoredSprite(ctx,q.def,P.vfx,P.frame??Math.floor(q.r(12)*c.frames),0,0,q.S/c.cellH*2,false,{alpha:1});}
 };
 function drawParts(ctx,p,def,P,age,k){
  const t0=age-P.at,ms=P.ms||1,life=P.life||[300,600];if(t0<0||t0>ms+life[1]||missing(p,P.ref))return;
  const H=authoredActingH(p,P.ref),n=Math.ceil((P.n||20)*(lowMemory()?.7:1)),cols=[].concat(P.col||'#c8c8c8'),v=P.v||[1,3],size=P.size||[.03,.07],flat=P.flat||1;
  const floor=P.floor!=null?authoredActingPoint(p,P.ref||'target',0,P.floor,false).y:Infinity;
  for(let i=0;i<n;i++){
   const r=q=>rand(i+k*97,q),born=ms>1?(P.even?i/n:r(1))*ms:0,L=mix(life[0],life[1],r(2)),t=t0-born;if(t<0||t>=L)continue;
   const u=t/L,s=t/1000,ox=(P.dx||0)+(P.box?(r(3)-.5)*P.box[0]:0),oy=(P.dy||0)+(P.box?(r(4)-.5)*P.box[1]:0);let o;
   if(P.fly!=null){const F=p.st.flyers[P.fly],f=flight(p,F),at=P.at+born;if(at<f.t0||at>f.t1)continue;const q=flownTo(f,at);o={x:q.x+p.f*ox*H,y:q.y+oy*H};}
   else if(P.follow){const q=authoredActingPose(p,P.follow==='body'?p.st.keys:P.follow,P.at+born);if(!q)continue;o={x:q.x+p.f*ox*H,y:q.y+oy*H};}
   else{p.at=P.at+born;o=authoredActingPoint(p,P.ref||'target',ox,oy,false);p.at=null;}
   const a=((P.ang||0)+(r(5)-.5)*(P.spread??360))*Math.PI/180,sp=mix(v[0],v[1],r(6))*H,drag=P.drag||0,slow=drag?Math.exp(-drag*s):1,go=drag?(1-slow)/drag:s,g=(P.g||0)*H;
   const vx=Math.cos(a)*sp*p.f,vy=Math.sin(a)*sp*flat,rad=P.radial?P.radial*H*(.6+.8*r(7)):0;
   const x=o.x+Math.cos(a)*rad*p.f+vx*go+(P.sway?Math.sin(s*5+i)*P.sway*H*u:0),y=Math.min(floor,o.y+Math.sin(a)*rad*flat+vy*go+.5*g*s*s);
   const S=mix(size[0],size[1],r(8))*H*(P.grow?mix(P.grow[0],P.grow[1],u):1-.55*u),al=(P.a||1)*Math.min(1,u*8)*Math.min(1,(1-u)*(P.fade||2.2));if(al<=.01||S<=0)continue;
   ctx.save();ctx.globalAlpha*=al;if(P.blend)ctx.globalCompositeOperation=P.blend;ctx.translate(x,y);
   (PAINT[P.kind]||PAINT.dot)(ctx,P,{S,H,s,r,def,vx:vx*slow,vy:vy*slow+g*s,col:cols[Math.floor(r(9)*cols.length)]});ctx.restore();
  }
 }
 // a ribbon is a bundle of thin staggered strands along the path, not one flat band
 function drawRibbon(ctx,p,R,age){
  if(R.keys&&missing(p,R.keys[0].ref))return;const keys=R.keys||p.st.keys,ms=R.ms||200,t1=Math.min(age,R.to),t0=Math.max(R.from,age-ms),fade=age>R.to?1-(age-R.to)/ms:1;if(age<R.from||t1<=t0||fade<=0)return;
  const N=22,H=authoredActingH(p,'target'),W=(R.w||.3)*H,A=[];
  for(let i=0;i<=N;i++){
   p.at=t0+(t1-t0)*i/N;const q=authoredActingPose(p,keys,p.at);p.at=null;if(!q)continue;
   const h=H*q.s/(p.k||1),r=q.rot*Math.PI/180*p.f,ox=p.f*(R.dx||0)*h,mid=-.42*h,oy=(R.dy??-.5)*h-mid;A.push([q.x+ox*Math.cos(r)-oy*Math.sin(r),q.y+mid+ox*Math.sin(r)+oy*Math.cos(r)]);
  }
  const last=A.length-1;if(last<2)return;
  const nrm=A.map((_,i)=>{const q=A[Math.min(last,i+1)],o=A[Math.max(0,i-1)],d=Math.hypot(q[0]-o[0],q[1]-o[1])||1;return [-(q[1]-o[1])/d,(q[0]-o[0])/d];});
  const strand=(off,w,col,al,s0,s1)=>{
   const i0=Math.min(last,Math.floor(s0*N)),i1=Math.min(last,Math.ceil(s1*N));if(i1-i0<2)return;
   const a=A[i0],b=A[i1],g=ctx.createLinearGradient(a[0],a[1],b[0]+.01,b[1]),c=rgb(col),L=[],Q=[];
   g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(.6,`rgba(${c},.7)`);g.addColorStop(1,`rgba(${c},${s1<1?0:1})`);
   for(let i=i0;i<=i1;i++){const k=(i-i0)/(i1-i0),ww=w*Math.sin(Math.PI*Math.min(1,Math.pow(k,.6)*.98+.01))*.5+w*.12*k,o=off*W*(.35+.65*Math.sqrt(i/N)),[nx,ny]=nrm[i],x=A[i][0]+nx*o,y=A[i][1]+ny*o;L.push([x+nx*ww,y+ny*ww]);Q.unshift([x-nx*ww,y-ny*ww]);}
   ctx.save();ctx.globalAlpha*=al*fade;if(R.blend)ctx.globalCompositeOperation=R.blend;poly(ctx,g,[...L,...Q]);ctx.restore();
  };
  const n=R.n||15,mid=R.mid||R.col,core=R.core||mid;
  for(let i=0;i<n;i++){const v=(i+.5)/n*2-1,r=q=>rand(i,q+R.from*.01),col=Math.abs(v)<.35&&r(5)>.45?core:r(6)>.5?mid:R.col;
   strand(v*(.9+.2*r(3)),W*(.05+.13*r(4))*(1.15-Math.abs(v)*.7),col,(R.a||.6)*(.55+.6*r(7)),r(1)*.45,r(2)<.45?1:.7+.3*r(2));}
 }
 function propFrame(P,c,age){
  if(P.frames)return authoredActingFrame(P,age);if(P.hold!=null)return P.hold;
  const n=(P.from||0),t=Math.floor((age-P.keys[0].at)/(P.frameMs||c.frameMs||60));return P.loop?n+t%(P.count||c.frames):Math.min(c.frames-1,n+t);
 }
 // ---- one byte per pixel -------------------------------------------------------------------------------------------
 const heatId=(def,key)=>def.slug+'|'+key,heatClips=st=>[...(st.props||[]).filter(P=>P.heat).map(P=>P.vfx),...Object.keys(st.bytes||{})];
 async function picture(src){
  const b=await(await fetch(src)).blob();
  try{return await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});}catch{}
  const im=new Image(),url=URL.createObjectURL(b);im.src=url;try{await im.decode();return im;}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
 }
 const DITHER=[-3,1,-2,2,3,-1,2,-2,-2,2,-3,1,3,-1,2,-1]; // a fine clip hides the steps between its 255 colours in a tiny grain
 /** Decodes a heat clip page by page and keeps only the painted box of every cell, one byte per pixel. Phones keep every
  *  second pixel, which shows as blur on near full-screen water: acting.fine keeps them all. */
 function loadHeat(def,key){
  const id=heatId(def,key),c=def.clips[key];if(!c||heat.has(id)||typeof fetch!=='function')return heat.get(id)?.ready;
  const st=def.battle.actions.ultimate.acting,colour=st.bytes?.[key]?shades(st,st.bytes[key]).near:null,floor=colour||st.props.some(P=>P.vfx===key&&P.heat.palette)?1:13,q=lowMemory()&&!st.fine?2:1,W=Math.floor(c.cellW/q),H=Math.floor(c.cellH/q),e={w:W,h:H,q,cells:[],done:false};
  e.ready=(async()=>{
   const cv=document.createElement('canvas');cv.width=c.cellW;cv.height=c.cellH;const g=cv.getContext('2d',{willReadFrequently:true});
   for(const pg of c.pages){
    const im=await picture(pg.src);if(heat.get(id)!==e)return;
    for(let n=0;n<pg.frames;n++){
     g.clearRect(0,0,c.cellW,c.cellH);g.drawImage(im,n%pg.cols*c.cellW,Math.floor(n/pg.cols)*c.cellH,c.cellW,c.cellH,0,0,c.cellW,c.cellH);
     const d=g.getImageData(0,0,c.cellW,c.cellH).data,all=new Uint8Array(W*H);let x0=W,x1=-1,y0=H,y1=-1,busy=performance.now();
     for(let y=0,o=0;y<H;y++){if(st.fine&&!(y&31)&&performance.now()-busy>6){await new Promise(r=>setTimeout(r,0));busy=performance.now();}for(let x=0,s=y*q*c.cellW*4;x<W;x++,o++,s+=q*4){const j=st.fine&&d[s+3]>250?DITHER[(y&3)<<2|x&3]:0,v=colour?colour(clamp(d[s]+j,0,255),clamp(d[s+1]+j,0,255),clamp(d[s+2]+j,0,255),d[s+3]):d[s];if(v<floor)continue;all[o]=v;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y;}} // a full-size cell takes 20 to 40 ms on a phone: shared out so the battle's first frames stay smooth
     if(x1<0){e.cells.push({x:0,y:0,w:0,h:0,d:all.slice(0,0)});continue;}
     const w=x1-x0+1,h=y1-y0+1,o=new Uint8Array(w*h);for(let y=0;y<h;y++)o.set(all.subarray((y+y0)*W+x0,(y+y0)*W+x0+w),y*w);
     e.cells.push({x:x0,y:y0,w,h,d:o});
     if(n%3===2)await new Promise(r=>setTimeout(r,0)); // never hold the frame loop for a whole page
    }
    im.close?.();
   }
   e.done=true;
  })().catch(()=>{if(heat.get(id)===e)heat.delete(id);});
  heat.set(id,e);return e.ready;
 }
 // strength -> colour: dark ragged edge, red, orange, gold core (never white)
 const FIRE=[[0,14,2,2],[.12,42,5,3],[.28,106,15,4],[.44,194,44,4],[.6,242,90,6],[.76,255,138,16],[.9,255,182,42],[1,255,216,80]];
 const fire=v=>{let i=1;while(i<FIRE.length-1&&FIRE[i][0]<v)i++;const a=FIRE[i-1],b=FIRE[i],k=clamp((v-a[0])/(b[0]-a[0]),0,1);return [1,2,3].map(n=>mix(a[n],b[n],k));};
 const pack=(r,g,b,a)=>((a<<24)|(b<<16)|(g<<8)|r)>>>0;let fireLut=null;
 function lut(st,name){
  if(!name)return fireLut||=Uint32Array.from({length:256},(_,i)=>{const v=i/255,k=clamp((v-.05)/.12,0,1);return pack(...fire(v).map(Math.round),Math.round(255*k*k*(3-2*k)));});
  const all=st.__lut||(Object.defineProperty(st,'__lut',{value:{},enumerable:false}),st.__lut);
  return all[name]||=Uint32Array.from({length:256},(_,i)=>pack(...[0,2,4,6].map(o=>parseInt(st.palettes[name].slice(i*8+o,i*8+o+2),16)||0)));
 }
 /** The picture of a heat prop at `age` on its own canvas, repainted only when the picture changes. */
 function heatPicture(p,def,P,age){
  const e=heat.get(heatId(def,P.vfx));if(!e?.done)return null;
  const h=P.heat,T=h.t,t=h.loop?age%h.loop:age;let i=T.length-1;while(i>0&&T[i][0]>t)i--;if(t<T[0][0])return null;
  const n=T[i][2]||1,next=T[i+1]||(h.loop?[h.loop,T[0][1]]:null),w=n>1&&next?Math.floor((t-T[i][0])/(next[0]-T[i][0])*n)/n:0;
  let burn=0;if(h.burn)while(burn<h.burn.t.length&&h.burn.t[burn]<=age)burn++;
  const all=p.heat||(p.heat=new Map());let s=all.get(P);
  if(!s){const cv=document.createElement('canvas');cv.width=e.w;cv.height=e.h;const g=cv.getContext('2d'),im=g.createImageData(e.w,e.h);all.set(P,s={cv,g,im,px:new Uint32Array(im.data.buffer),v:new Uint8Array(e.w*e.h),tag:null});}
  const tag=i+'|'+w+'|'+burn;if(s.tag===tag)return s.cv;s.tag=tag;
  const A=e.cells[T[i][1]],B=w>0?e.cells[next[1]]:null,L=lut(p.st,h.palette),{px,v}=s;px.fill(0);
  if(burn){
   const N=e.cells[h.burn.noise],th=burn/h.burn.t.length*1.02,tab=Array.from({length:256},(_,q)=>{const k=((q-1)/250-th)/.1,u=clamp(k,0,1);return {hot:k>0?1-u:0,c:fire(.98-.5*u),a:clamp(k*5,0,1)};});
   for(let y=0;y<A.h;y++)for(let x=0,o=(y+A.y)*e.w+A.x,a=y*A.w;x<A.w;x++,o++,a++){
    const q=A.d[a];if(!q)continue;const X=x+A.x-N.x,Y=y+A.y-N.y,b=tab[X<0||Y<0||X>=N.w||Y>=N.h?0:N.d[Y*N.w+X]];if(b.a<=0)continue;
    const c=L[q],k=b.hot,z=1-k;px[o]=pack((c&255)*z+b.c[0]*k|0,(c>>>8&255)*z+b.c[1]*k|0,(c>>>16&255)*z+b.c[2]*k|0,(c>>>24)*b.a|0);
   }
  }else if(!B)for(let y=0;y<A.h;y++)for(let x=0,o=(y+A.y)*e.w+A.x,a=y*A.w;x<A.w;x++,o++,a++)px[o]=L[A.d[a]];
  else{
   v.fill(0);const kb=Math.round(w*256),ka=256-kb;
   for(let y=0;y<A.h;y++)for(let x=0,o=(y+A.y)*e.w+A.x,a=y*A.w;x<A.w;x++,o++,a++)v[o]=A.d[a]*ka>>8;
   for(let y=0;y<B.h;y++)for(let x=0,o=(y+B.y)*e.w+B.x,a=y*B.w;x<B.w;x++,o++,a++)v[o]+=B.d[a]*kb>>8;
   const y0=Math.min(A.y,B.y),y1=Math.max(A.y+A.h,B.y+B.h),x0=Math.min(A.x,B.x),x1=Math.max(A.x+A.w,B.x+B.w);
   for(let y=y0;y<y1;y++)for(let o=y*e.w+x0,z=y*e.w+x1;o<z;o++)px[o]=L[v[o]];
  }
  s.g.putImageData(s.im,0,0);return s.cv;
 }
 // ---- painted scenes (Trùng Cổ, Vạn Tượng) --------------------------------------------------------------
 /** Colours of a clip kept as one byte per pixel: entry 0 is empty, the rest are RRGGBBAA of acting.palettes[name]. */
 function shades(st,name){
  const all=st.__shades||(Object.defineProperty(st,'__shades',{value:{},enumerable:false}),st.__shades);if(all[name])return all[name];
  const hex=st.palettes[name],n=hex.length/8,c=new Uint8Array(n*4),px=new Uint32Array(256),memo=new Int16Array(1<<19).fill(-1);
  for(let i=0;i<n*4;i++)c[i]=parseInt(hex.slice(i*2,i*2+2),16);for(let i=0;i<n;i++)px[i]=pack(c[i*4],c[i*4+1],c[i*4+2],c[i*4+3]);
  return all[name]={px,near(r,g,b,a){
   if(a<8)return 0;const key=(r>>3)<<14|(g>>3)<<9|(b>>3)<<4|a>>4;let v=memo[key];if(v>=0)return v;
   let best=1e9;v=1;for(let i=1,o=4;i<n;i++,o+=4){const w=a/255,A=(c[o+3]-a)*1.4,R=(c[o]-r)*w,G=(c[o+1]-g)*w,B=(c[o+2]-b)*w,d=R*R*.8+G*G*1.3+B*B*.6+A*A;if(d<best){best=d;v=i;}}
   return memo[key]=v;}};
 }
 /** One frame of a byte clip on a canvas the size of its painted box; `slot` keeps copies that show different frames apart. */
 function byteCell(p,def,key,frame,slot){
  const e=heat.get(heatId(def,key));if(!e?.done||!e.cells[frame]?.w)return null;
  const all=p.bytes||(p.bytes=new Map()),id=key+'#'+slot,c=e.cells[frame],fade=p.stage.wide&&def.clips[key].cellH>800;let s=all.get(id);
  if(!s&&p.st.fine)for(const [k,o] of all)if(o.cv&&stamp-o.at>500){o.cv.width=o.cv.height=0;all.delete(k);if(![...all.keys()].some(n=>n.startsWith(o.key+'#')))all.delete(o.key);} // layers that already left the stage give their canvas back
  if(!s){const w=Math.max(...e.cells.map(q=>q.w)),h=Math.max(...e.cells.map(q=>q.h)),cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');let m=all.get(key);if(!m){const im=g.createImageData(w,h);all.set(key,m={im,px:new Uint32Array(im.data.buffer)});}all.set(id,s={...m,cv,g,w,key,f:-1});}
  s.at=stamp;
  if(s.f!==frame){
   const L=shades(p.st,p.st.bytes[key]).px,{px,w}=s;px.fill(0);for(let y=0,a=0;y<c.h;y++)for(let x=0,o=y*w;x<c.w;x++,o++,a++)px[o]=L[c.d[a]];s.g.putImageData(s.im,0,0);s.f=frame;
   // on a screen wider than the painting its side edges fade out instead of ending in a straight cut, slowly towards the middle of the field
   if(fade){const g=s.g,m=g.createLinearGradient(-c.x,0,e.w-c.x,0);for(const [o,a] of [[0,0],[.12,.06],[.27,.45],[.42,1],[.84,1],[1,0]])m.addColorStop(o,`rgba(0,0,0,${a})`);g.globalCompositeOperation='destination-in';g.fillStyle=m;g.fillRect(0,0,w,s.cv.height);g.globalCompositeOperation='source-over';}
  }
  return {cv:s.cv,c,q:e.q};
 }
 const PAINT_EASE={in2:k=>k*k,out2:k=>1-(1-k)*(1-k),back:k=>1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2)};
 const FIELD={x:800,y:435,css:1/.92414,cols:[262,343],rows:[318,486,656]};
 /**
  * What a painted scene (ULT_PAINTERS) draws with. The scene always works in the picture its art was painted for: a phone
  * held upright, the caster on the left, foes on the right, (800,435) the middle, H=91 one body of the far row. The context
  * already carries the way from there to the real screen (stage() above, mirrored when the caster stands on the right).
  */
 function painterApi(ctx,p,info,age){
  const st=p.st,def=info.def,S=p.stage,k=S.h/STAGE.unit,f=p.f,H=STAGE.unit,inX=x=>FIELD.x+(x-S.x)*f/k,inY=y=>FIELD.y+(y-S.y)/k,time=stamp;
  const at=(a,b,e)=>{const v=clamp((age-a)/Math.max(1,b-a),0,1);return (PAINT_EASE[e]||AUTHORED_ACTING_EASE[e]||AUTHORED_ACTING_EASE.io)(v);};
  if(!p.cast){
   p.cast=info.targets.map((id,n)=>{const u=getUnit(id),s=(Number(u?.slot)||0)%6;return u&&{u,n,id,slot:s,row:s%3,col:s>2?1:0};}).filter(Boolean);
   const foes={x:FIELD.x+((FIELD.cols[0]+FIELD.cols[1])/2-195)*FIELD.css*(p.ally?-1:1),y:FIELD.y+(FIELD.rows[1]-402)*FIELD.css},home={x:inX(p.home.x),y:inY(p.home.y)},h=p.h/k;
   p.inner={...p,f:1,h,k:H/h,home,target:foes,foes,foe:[],kx:1.147,ky:1.256,crop:null};
  }
  // the art has a fixed place for every foe: where the formation differs from it, the foe drifts there while it is dark
  const F=st.front,q=F?at(F.from,F.from+520)*(1-at(F.to-420,F.to-40)):0;
  for(const s of p.cast){const x=inX(s.u.homeAnchor?.x??s.u.x),y=inY(s.u.homeAnchor?.y??s.u.y);s.h=authoredBodyHeight(s.u)/k;s.x=mix(x,FIELD.x+(FIELD.cols[s.col]-195)*FIELD.css,q);s.y=mix(y,FIELD.y+(FIELD.rows[s.row]-402)*FIELD.css,q);}
  const vx=p.crop?[inX(p.crop.left),inX(p.crop.right)]:[FIELD.x-211,FIELD.x+211];
  // A painter may read the native marker and target plan; never issues impacts itself. The fallback is for isolated render tests.
  if(st.replaceArea&&!p.hitPaint){const plan=info.plan||authoredHitPlan(info.spec,info.targets);p.hitPaint=info.spec.hits.map((at,i)=>({at,targets:plan[i]?.targets||[],index:plan[i]?.index??0}));}
  const A={ctx,age,time,H,L:p.cast,hitPlan:p.hitPaint||[],k:at,r:rand,low:lowMemory(),wide:S.wide,view:[Math.min(...vx),Math.max(...vx)],
   X:x=>FIELD.x+(x-195)*FIELD.css,Y:y=>FIELD.y+(y-402)*FIELD.css,
   P:(ref,dx,dy)=>{const o=ref==='home'?p.inner.home:p.inner.foes,h=ref==='home'?p.inner.h:H;return {x:o.x+dx*h*(ref==='home'?1:p.inner.kx),y:o.y+dy*h*(ref==='home'?1:p.inner.ky)};},
   dot(x,y,r,col,a=1,blend){if(a<=.004||r<=0)return;ctx.save();ctx.globalAlpha*=Math.min(1,a);if(blend)ctx.globalCompositeOperation=blend;ctx.drawImage(glow(rgb(col)),x-r,y-r,2*r,2*r);ctx.restore();},
   part:(P,i)=>drawParts(ctx,p.inner,def,P,age,i),
   /** The caster's living team where it stands: feet (x,y) and body height h. */
   friends:()=>{const me=info.actor;return units.filter(u=>u.team===me?.team&&u.hp>0).map(u=>({x:inX(u.x),y:inY(u.y),h:authoredBodyHeight(u)/k}));},
   /** Frame `fr` of the scene's clip, `h` bodies tall, its pivot at (x,y). */
   spr(key,fr,x,y,h,o={}){
    const a=o.a==null?1:clamp(o.a,0,1);if(a<=.004)return;key='vfx-ult-'+key;const c=def.clips[key];if(!c)return;fr=clamp(Math.floor(fr),0,c.frames-1);
    const b=st.bytes?.[key]?byteCell(p,def,key,fr,o.slot||0):null;if(st.bytes?.[key]&&!b)return;const s=h*H/c.cellH;
    ctx.save();ctx.globalAlpha*=a;ctx.translate(x,y);if(o.rot)ctx.rotate(o.rot*Math.PI/180);if(o.sx!=null||o.sy!=null)ctx.scale(o.sx??1,o.sy??1);if(o.clip)o.clip(ctx,h*H);
    if(b){ctx.scale(o.flip?-s:s,s);ctx.drawImage(b.cv,0,0,b.c.w,b.c.h,b.c.x*b.q-c.pivot,b.c.y*b.q-c.foot,b.c.w*b.q,b.c.h*b.q);}
    else authoredSprite(ctx,def,key,fr,0,0,s,!!o.flip,{alpha:1});
    ctx.restore();},
   /** A picture as large as the whole painting (884 css px tall); dx/dy in bodies. */
   full(key,fr,a,o={}){if(a>.004)A.spr(key,fr,FIELD.x+(o.dx||0)*H,FIELD.y+(o.dy||0)*H,884*FIELD.css/H*(o.s||1),{...o,a});},
   /** Quick painter for hundreds of copies of a small sprite clip: put(frame,x,y,height in bodies,angle). */
   sheet(key){
    key='vfx-ult-'+key;const c=def.clips[key],pg=c?.pages[0],im=c&&authoredPage(def,key,0,pg,c);if(!im||!authoredReady(im))return null;
    // box: [x0,y0,x1,y1] of the cell (0 to 1) paints that part only
    return (fr,x,y,h,ang,[x0,y0,x1,y1]=[0,0,1,1])=>{const s=h*H/c.cellH,w=c.cellW,e=c.cellH;ctx.translate(x,y);ctx.rotate(ang);ctx.drawImage(im,(fr%pg.cols+x0)*w,(Math.floor(fr/pg.cols)+y0)*e,(x1-x0)*w,(y1-y0)*e,(x0*w-c.pivot)*s,(y0*e-c.foot)*s,(x1-x0)*w*s,(y1-y0)*e*s);ctx.rotate(-ang);ctx.translate(-x,-y);};},
   /** Struck foe i with its feet at (x,y); map: a colour map (dark to light) painted instead of its own colours. */
   unit(i,x,y,o={}){
    const s=A.L[i],u=s.u,a=o.a==null?1:clamp(o.a,0,1),z=o.s||1;if(a<=.01)return;
    ctx.save();ctx.translate(x,y);if(o.rot){ctx.translate(0,-.45*s.h*z);ctx.rotate(o.rot*Math.PI/180);ctx.translate(0,.45*s.h*z);}
    ctx.scale(z*(o.sx??1)*f/k,z*(o.sy??1)/k);ctx.translate(-u.x,-u.y);
    if(!o.map&&a>=.995)bodyOnly(ctx,u,time);else{const c=charred(p,u,o.map||null,o.key||'',time,o);ctx.globalAlpha*=a;ctx.drawImage(c.cv,c.x,c.y,c.w,c.h);}
    ctx.restore();}
  };
  return A;
 }
 function drawScene(ctx,p,info,age,z){
  const X=ULT_PAINTERS[p.st.painter],S=p.stage,k=S.h/STAGE.unit;if(!X?.[z])return;
  ctx.save();ctx.translate(S.x,S.y);ctx.scale(k*p.f,k);ctx.translate(-FIELD.x,-FIELD.y);X[z](painterApi(ctx,p,info,age));ctx.restore();
 }
 /** Numbers go above a painted scene or Khiết Đan's active night-meteor
  * two-pass layer, never duplicated and never hidden behind a full-body meteor. */
 const numbersOnTop=()=>{
  const st=current()?.acting.st;if(st&&(st.painter||st.front))return true;
  if(typeof authoredActions==='undefined'||!authoredActions)return false;
  for(const i of authoredActions)if(i.nightMeteorActive&&i.spec?.cinematic?.backdrop?.theme==='night-meteor'&&i.start&&i.battleId===state.battleId&&!skipping())return true;
  return false;
 };
 // ---- struck foes inside the effect --------------------------------------------------------------------------------
 /** The staged ultimate that paints `u` itself right now, or null (the roster paints it). */
 function taken(u,time){
  const i=current(),F=i?.acting.st.front;if(!F||skipping()||reduced()||!i.targets.includes(u.id))return null;
  if(!(Math.abs(time-i.acting.midAt)<400))return null; // the caster's own layer must be alive to paint them
  const age=ageOf(i,time);return age>=F.from&&age<F.to?{i,age}:null;
 }
 /** true while a ring scene (front.clear) has this foe in it: marks lying on the foe's own square wait until it is back */
 const away=(u,time)=>{const q=taken(u,time);return !!q?.i.acting.st.front.clear;};
 /** front.clear {from,to,ms,dx,dy,rx,ry}: whoever else stands inside the ring steps out of the picture while it is there. */
 function aside(ctx,u,time){
  const i=current(),C=i?.acting.st.front?.clear;if(!C||skipping()||reduced()||u===i.actor||u.id===i.actor?.id||i.targets.includes(u.id))return false;
  const p=i.acting,S=p.stage,age=ageOf(i,time);if(!S||!(Math.abs(time-p.midAt)<400)||age<=C.from||age>=C.to)return false;
  if(Math.hypot(((u.homeAnchor?.x??u.x)-S.x)/(C.rx*S.h),((u.homeAnchor?.y??u.y)-S.y-(C.dy||0)*S.h)/(C.ry*(S.wide?C.wide||1:1)*S.h))>=1)return false;
  const ms=C.ms||240,k=1-Math.min(1,(age-C.from)/ms,(C.to-age)/ms);
  if(k>.02){ctx.save();ctx.globalAlpha*=k;drawUnit(ctx,u,time);ctx.restore();}
  return true;
 }
 /** A comrade frozen inside glass (acting.glass): their own silhouette filled with the filmed glass, true while it stands. */
 function frozen(ctx,u,time){
  const i=current(),G=i?.acting.st.glass;if(!G||skipping()||reduced()||u.id===i.actor?.id||u.team!==i.actor?.team||!(u.hp>0)||typeof authoredBodyOnlyPass==='undefined')return false;
  const p=i.acting,age=ageOf(i,time)-(G.lag||0)*((Number(u.slot)||0)%6);if(!(Math.abs(time-p.midAt)<400)||age<G.from||age>=G.to)return false;
  const def=i.def,c=def.clips[G.vfx],im=c&&authoredPage(def,G.vfx,0,c.pages[0],c),h=authoredBodyHeight(u),in_=clamp((age-G.from)/150,0,1);
  if(typeof drawUnitHud==='function')drawUnitHud(ctx,u,time,1);
  if(in_<1)bodyOnly(ctx,u,time);
  let n=0;for(const [at,f] of G.t){if(age<at)break;n=f;}
  const cold=Math.round(clamp((age-G.cool[0])/(G.cool[1]-G.cool[0]),0,1)*8)/8,a=charred(p,u,G.hot,'kinh-nong',time,{still:true,key:1}),b=charred(p,u,G.cold,'kinh-lanh',time,{still:true,key:1});
  const all=p.glass||(p.glass=new Map());let s=all.get(u.id);if(!s){const cv=document.createElement('canvas');cv.width=a.cv.width;cv.height=a.cv.height;all.set(u.id,s={cv,g:cv.getContext('2d'),tag:''});}
  const tag=n+'|'+cold+'|'+(authoredReady(im)?1:0);
  if(s.tag!==tag){
   const g=s.g,k=s.cv.width/a.w,W=s.cv.width,H=s.cv.height,r=Math.max(1.2,.013*h*k);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);
   for(let j=0;j<8;j++)g.drawImage(a.cv,Math.cos(j*Math.PI/4)*r,Math.sin(j*Math.PI/4)*r);
   g.globalCompositeOperation='source-in';g.fillStyle=cold<.5?G.rim[0]:G.rim[1];g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'; // the lit edge of the glass
   if(cold<1)g.drawImage(a.cv,0,0);if(cold>0){g.globalAlpha=cold;g.drawImage(b.cv,0,0);}
   if(authoredReady(im)){const pg=c.pages[0],w=1.5*h*k,t=1.22*h*k;g.globalCompositeOperation='source-atop';g.globalAlpha=G.a||.6;g.drawImage(im,n%pg.cols*c.cellW,Math.floor(n/pg.cols)*c.cellH,c.cellW,c.cellH,(u.x-a.x)*k-w/2,(u.y-a.y+.06*h)*k-t,w,t);g.globalAlpha=1;g.globalCompositeOperation='source-over';}
   s.tag=tag;
  }
  const j=age>G.crack?Math.sin(age*.13+(Number(u.slot)||0))*.012*h*clamp((age-G.crack)/(G.to-G.crack),0,1):0;
  s.box=a;s.seed=(Number(u.slot)||0)%6;s.end=G.to+(G.lag||0)*s.seed;
  ctx.save();ctx.globalAlpha*=in_;ctx.drawImage(s.cv,a.x+j,a.y,a.w,a.h);ctx.restore();return true;
 }
 /** The shell bursts: each statue's own last picture breaks along rays from the chest and the pieces fly off the freed hero. */
 function shatter(ctx,p,age){
  for(const s of p.glass?.values()||[]){
   const t=(age-s.end)/520;if(!(t>=0&&t<1))continue;const {x,y,w,h}=s.box,H=h/2.4,cx=x+w/2,cy=y+h*2.05/2.4-H*.5,n=8,R=q=>rand(q+s.seed*31,9);
   const at=(i,r)=>{const a=(i+(R(i)-.5)*.6)/n*Math.PI*2,k=r?H*(r===1?.34+.16*R(i+40):1.5):0;return [cx+Math.cos(a)*k*.8,cy+Math.sin(a)*k];};
   for(let i=0;i<n;i++)for(let r=0;r<2;r++){
    const m=(i+1)%n,P=r?[at(i,1),at(i,2),at(m,2),at(m,1)]:[at(i,0),at(i,1),at(m,1)],a=(i+.5)/n*Math.PI*2,e=1-Math.pow(1-t,2.2),v=H*(r?.62:.95)*(.7+.6*R(i+9*r+60));
    const dx=Math.cos(a)*v*e,dy=Math.sin(a)*v*.8*e-H*.16*e+H*.75*t*t,ox=cx+Math.cos(a)*H*(r?.5:.2),oy=cy+Math.sin(a)*H*(r?.55:.22);
    ctx.save();ctx.globalAlpha*=t<.35?1:1-Math.pow((t-.35)/.65,1.3);ctx.translate(ox+dx,oy+dy);ctx.rotate((R(i+r*17+80)-.5)*3.4*e);ctx.scale(1-.25*t,1-.25*t);ctx.translate(-ox,-oy);
    ctx.beginPath();P.forEach(([X,Y],j)=>j?ctx.lineTo(X,Y):ctx.moveTo(X,Y));ctx.clip();ctx.drawImage(s.cv,x,y,w,h);ctx.restore();
   }
  }
 }
 /** Roster pass: true when the stage paints this foe; only the HP bar stays where it is, outside `front.hud`. */
 function hold(ctx,u,time){
  if(frozen(ctx,u,time))return true;
  const q=taken(u,time);if(!q)return aside(ctx,u,time);const h=q.i.acting.st.front.hud;
  if(u.hp>0&&!(h&&q.age>=h[0]&&q.age<h[1])&&typeof drawUnitHud==='function')drawUnitHud(ctx,u,time,1);
  return true;
 }
 const bodyOnly=(ctx,u,time)=>{const was=authoredBodyOnlyPass;authoredBodyOnlyPass=true;try{drawUnit(ctx,u,time);}finally{authoredBodyOnlyPass=was;}};
 /** The foe's body run through a dark-to-gold colour map, refreshed about 12 times a second. */
 function charred(p,u,m,k,time,o={}){
  const id=o.map!==undefined||o.key?u.id+'|'+k:u.id,all=p.char||(p.char=new Map()),h=authoredBodyHeight(u),q=lowMemory()?.9:1.5,W=Math.ceil(3.2*h*q),H=Math.ceil(2.4*h*q);let s=all.get(id);
  if(!s){const cv=document.createElement('canvas');cv.width=W;cv.height=H;all.set(id,s={cv,g:cv.getContext('2d',{willReadFrequently:true}),at:-1e9,map:null,q});s.g.imageSmoothingQuality='low';} // a CPU canvas: smooth scaling of a whole page costs 13 ms
  if(s.map!==k||!o.still&&time-s.at>=80){
   const g=s.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,s.cv.width,s.cv.height);g.setTransform(s.q,0,0,s.q,-(u.x-1.6*h)*s.q,-(u.y-2.05*h)*s.q);bodyOnly(g,u,time);
   if(!m){s.map=k;s.at=time;return {cv:s.cv,x:u.x-1.6*h,y:u.y-2.05*h,w:s.cv.width/s.q,h:s.cv.height/s.q};}
   const im=g.getImageData(0,0,s.cv.width,s.cv.height),d=im.data,lum=i=>d[i]*.35+d[i+1]*.5+d[i+2]*.15;
   if(s.map!==k){
    const hist=new Uint32Array(256);let n=0,c=0,lo=255,hi=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>128){hist[Math.round(lum(i))]++;n++;}
    for(let v=0;v<256;v++){c+=hist[v];if(c>n*.03&&lo===255)lo=v;if(c<n*.97)hi=v;}
    if(n<64)return {cv:s.cv,x:u.x-1.6*h,y:u.y-2.05*h,w:s.cv.width/s.q,h:s.cv.height/s.q}; // the body's page is still loading: do not keep a colour range taken from nothing
    s.lo=lo;s.lut=Array.from({length:256},(_,v)=>{const t=clamp((v-lo)/Math.max(20,hi-lo),0,1);let j=1;while(j<m.length-1&&m[j][0]<t)j++;const a=m[j-1],b=m[j],w=clamp((t-a[0])/Math.max(.001,b[0]-a[0]),0,1);return [1,3,5].map(o=>mix(parseInt(a[1].slice(o,o+2),16),parseInt(b[1].slice(o,o+2),16),w));});
    s.map=k;s.lag=(Number(u.slot)||0)%6*13; // the six foes take turns instead of all being recoloured in the same frame
   }else s.lag=0;
   const w=o.keep||0,z=1-w;for(let i=0;i<d.length;i+=4)if(d[i+3]){const c=s.lut[Math.round(lum(i))];d[i]=d[i]*w+c[0]*z;d[i+1]=d[i+1]*w+c[1]*z;d[i+2]=d[i+2]*w+c[2]*z;}
   g.putImageData(im,0,0);s.at=time-s.lag;
  }
  return {cv:s.cv,x:u.x-1.6*h,y:u.y-2.05*h,w:s.cv.width/s.q,h:s.cv.height/s.q};
 }
 function drawVictims(ctx,p,info,age){
  if(typeof drawUnit!=='function'||typeof authoredBodyOnlyPass==='undefined')return;const time=stamp,st=p.st;
  for(const u of units.filter(u=>taken(u,time)).sort((a,b)=>a.y-b.y)){
   const slot=(Number(u.slot)||0)%6,late=age-(st.victimLag||0)*slot,V=st.victimsTall&&!p.stage.wide?st.victimsTall:st.victims,v={...(track(V[slot]||V[0],late,TRACK)||TRACK)},h=authoredBodyHeight(u);
   if(st.hopTrack)for(const q of p.hops||[]){const t=age-q.at,s=q.id===u.id&&t<(st.hopMs||320)&&track(st.hopTrack,t,TRACK);if(s){v.dx+=s.dx;v.dy+=s.dy;v.rot+=s.rot;v.sx*=s.sx;v.sy*=s.sy;}}
   ctx.save();if(st.pit&&late>=st.pit.from&&late<st.pit.to){ctx.beginPath();ctx.rect(u.x-4000,u.y-4000,8000,4000+st.pit.y*h);ctx.clip();}ctx.translate(u.x+v.dx*h*p.f,u.y+v.dy*h);if(v.rot){ctx.translate(0,-h*.45);ctx.rotate(v.rot*Math.PI/180*p.f);ctx.translate(0,h*.45);}ctx.scale(v.sx,v.sy);ctx.translate(-u.x,-u.y);
   let k=-1,a=0;(st.char||[]).forEach((c,j)=>{const l=authoredCinematicLevel(c,age-(c.lag||0)*(slot%3))*(c.alpha??1);if(l>.01){k=j;a=l;}});
   if(a<.995)bodyOnly(ctx,u,time);
   if(a>0){const c=charred(p,u,st.char[k].map,k,time);ctx.globalAlpha*=a;ctx.drawImage(c.cv,c.x,c.y,c.w,c.h);}
   ctx.restore();
  }
 }
 /** Pile of n bodies, bottom row first; the weapon always lands last, on top. In bodies of the far row, from the middle. */
 const PILE=[[[0,0]],[[0,0],[.04,-.3]],[[-.42,0],[.4,.03],[0,-.34]],[[-.5,0],[.46,.04],[.02,-.27],[-.04,-.58]],[[-.62,0],[.6,.02],[0,.06],[-.22,-.32],[.06,-.62]],[[-.66,0],[.64,.02],[0,.07],[-.36,-.31],[.34,-.3],[0,-.64]]];
 const GRIP={r:0,th:0,out:0,piv:.45,g:0,fall:0};
 const grips=(p,info)=>p.grips||(p.grips=info.targets.map(getUnit).filter(Boolean).map((u,n,L)=>{
  const last=L.length-1,k=n?n-1:last,h=p.h*p.k,s=PILE[Math.min(6,L.length)-1][Math.min(5,k)],own=u.homeAnchor||u;
  return {u,n,back:n?last-n:0,own:{x:own.x,y:own.y},seat:{x:p.foes.x+s[0]*h*p.f,y:p.foes.y+s[1]*h},lie:n?(n%2?1:-1):1,big:authoredBodyHeight(u)>h*1.7};
 }));
 /** Where foe q of the grapple is at `age`: feet or waist point, tilt, shadow, and whether it is behind the caster. Pure. */
 function grip(p,q,age){
  const G=p.st.grapple,L=p.grips,t=q.n?G.others:G.weapon;p.own=q.own;p.seat=q.seat;p.mate=(L[1]||L[0]).own;
  if(q.n)age+=(G.lag||0)*q.back*clamp((age-(G.lagFrom||0)+(G.lag||0)*q.back)/200,0,1)*clamp(((G.lagTo??1e9)-age)/200,0,1);
  const o=authoredActingPose(p,t,age);if(!o)return null;const e=track(t,age,GRIP),h=p.h*p.k,shift=q.n?q.n*137.5:0;
  o.ground=o.y;o.piv=e.piv;o.g=e.g;o.fall=e.fall;o.rot*=e.r||!q.n?1:q.lie;o.depth=0;
  if(e.r>.001){
   const a=(e.th+shift)*Math.PI/180,c=Math.cos(a),d=Math.sin(a)*.38;o.x+=p.f*c*e.r*h;o.y+=d*e.r*h;o.ground=o.y;o.depth=d;
   if(e.out){o.rot+=Math.atan2(c,-d)*180/Math.PI*e.out;o.sy*=mix(1,Math.max(.62,Math.hypot(c,d)),e.out);}
  }
  return o;
 }
 /** A struck foe's body: its own `hit` pose where the hero has one, so nobody flies while calmly breathing. */
 function limp(ctx,u,x,y,time,calm){
  const d=typeof authoredDef==='function'?authoredDef(u):null,c=d?.clips.hit;
  if(c&&!calm&&u._bodyless!==true&&authoredSprite(ctx,d,'hit',Math.floor(c.frames*.35),x,y,authoredScale(u)*authoredClipFix(d,'hit'),u.team===TEAM_ENEMY,{alpha:1}))return;
  ctx.save();ctx.translate(x-u.x,y-u.y);bodyOnly(ctx,u,time);ctx.restore();
 }
 function drawGrapple(ctx,p,info,age,side){
  if(typeof drawUnit!=='function'||typeof authoredBodyOnlyPass==='undefined')return;const G=p.st.grapple,time=stamp,L=grips(p,info),h=p.h*p.k,list=[];
  if(!taken(L[0]?.u||{},time))return;
  const me=authoredActingPose(p,p.st.keys,age);
  for(const q of L){
   if(q.big){const j=age>G.shake[0]&&age<G.shake[1]?Math.sin(age*.07+q.n)*.03*authoredBodyHeight(q.u):0;list.push({q,x:q.own.x+j,y:q.own.y,ground:q.own.y,rot:0,sx:1,sy:1,a:1,s:p.k,piv:0,g:0,fall:0,calm:true,depth:q.own.y-(me?.y??0)});continue;}
   const o=grip(p,q,age);if(o)list.push({...o,q,calm:!o.rot&&!o.fall,depth:o.depth||o.ground-(me?.y??0)+1});
  }
  // the pile is stacked in the order they land; everywhere else the nearer foe covers the farther one
  const stacked=age>=(G.stack?.[0]??1e9)&&age<(G.stack?.[1]??0);
  // `over`: while the weapon hits somebody it stays in front of everyone
  const over=G.over&&age>=G.over[0]&&age<G.over[1];if(over)for(const o of list)if(!o.q.n&&!o.q.big)o.depth=1;
  list.sort((a,b)=>stacked?(a.q.n||99)-(b.q.n||99):over?(a.q.n?0:1)-(b.q.n?0:1)||a.ground-b.ground:a.ground-b.ground);
  const mine=list.filter(o=>(o.depth<0)===(side==='back')&&o.a>.01),gone=u=>u.hp<=0&&G.dead?1-clamp((age-G.dead[0])/(G.dead[1]-G.dead[0]),0,1):1;
  // every shadow lies on the ground, so it goes under all the bodies: the last one to drop never darkens the pile below it
  for(const o of mine)if(o.g>.01){ctx.save();ctx.globalAlpha*=clamp(o.g,0,1)*.62*gone(o.q.u);ctx.fillStyle='#070402';ctx.beginPath();ctx.ellipse(o.x,o.fall?p.foes.y+.05*h:o.ground,h*.62*o.g,h*.2*o.g,0,0,7);ctx.fill();ctx.restore();}
  for(const o of mine){
   const u=o.q.u,H=authoredBodyHeight(u),z=o.s/p.k;
   if(o.fall>.01&&G.streak){const c=info.def.clips[G.streak.vfx];if(c)authoredSprite(ctx,info.def,G.streak.vfx,0,o.x,o.y+.1*h,h*G.streak.s/c.cellH,false,{alpha:clamp(o.fall,0,1)});}
   ctx.save();ctx.globalAlpha*=clamp(o.a,0,1)*gone(u);ctx.translate(o.x,o.y);if(o.rot)ctx.rotate(o.rot*Math.PI/180*p.f);ctx.scale(o.sx*z,o.sy*z);
   limp(ctx,u,0,o.piv*H,time,o.calm);ctx.restore();
  }
 }
 /** On a screen wider than the painted box, its side edges fade out instead of ending in a straight cut, slowly towards the middle of the field. */
 function soft(ctx,p,paint){
  const s=p.stage,q=1.2,W=Math.ceil(s.half*2*q),H=Math.ceil(WORLD.height*q);let c=p.soft;
  if(!c){const cv=document.createElement('canvas');cv.width=W;cv.height=H;c=p.soft={cv,g:cv.getContext('2d')};}
  const g=c.g;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
  g.setTransform(q,0,0,q,-(s.x-s.half)*q,0);g.save();paint(g);g.restore();
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-in';const m=g.createLinearGradient(0,0,W,0);for(const [o,a] of [[0,0],[.2,1],[.8,1],[1,0]])m.addColorStop(o,`rgba(0,0,0,${a})`);g.fillStyle=m;g.fillRect(0,0,W,H);
  ctx.drawImage(c.cv,s.x-s.half,0,W/q,H/q);
 }
 function drawProp(ctx,p,def,P,age,info){
  if(P.victims)return p.st.grapple?drawGrapple(ctx,p,info,age,P.victims):drawVictims(ctx,p,info,age);
  if(P.until!=null&&age>P.until)return;if(P.field&&(P.field==='wide')!==!!p.stage.wide)return; // field: a prop staged for the landscape ('wide') or the portrait ('tall') field only
  if(P.keys[0].ref==='stage'&&p.stage.wide&&!P.whole){
   if(age<P.keys[0].at)return;ctx.save();if(P.blend)ctx.globalCompositeOperation=P.blend;soft(ctx,p,g=>paintProp(g,p,def,{...P,blend:null,heat:P.heat,src:P},age));ctx.restore();return;
  }
  paintProp(ctx,p,def,P,age);
 }
 /** One cell of a prop's clip at the origin, from its decoded page or from its one-byte picture. */
 function stamped(ctx,p,def,P,frame,s,mirror,tag){
  const c=def.clips[P.vfx];
  if(!p.st.bytes?.[P.vfx]){authoredSprite(ctx,def,P.vfx,frame,0,0,s,mirror,P.blend?{alpha:1,blend:P.blend}:{alpha:1});return;}
  const n=p.slots||(p.slots=new Map()),o=P.src||P;if(!n.has(o))n.set(o,n.size);const b=byteCell(p,def,P.vfx,frame,n.get(o)+tag);
  if(b){if(P.blend)ctx.globalCompositeOperation=P.blend;ctx.scale(mirror?-s:s,s);ctx.drawImage(b.cv,0,0,b.c.w,b.c.h,b.c.x*b.q-c.pivot,b.c.y*b.q-c.foot,b.c.w*b.q,b.c.h*b.q);}
 }
 function paintProp(ctx,p,def,P,age){
  if(P.glow||P.heat){
   const q=authoredActingPose(p,P.keys,age);if(!q||q.a<=.01)return;const H=authoredActingH(p,q.ref)*(q.s/(q.ref==='home'?1:p.k));
   const cv=P.heat?heatPicture(p,def,P.src||P,age):glow(rgb(P.glow));if(!cv)return;
   const h=P.heat?H:H*2,w=h*cv.width/cv.height;ctx.save();ctx.globalAlpha*=clamp(q.a,0,1);if(P.blend)ctx.globalCompositeOperation=P.blend;
   ctx.translate(q.x,q.y);if(q.rot)ctx.rotate(q.rot*Math.PI/180*p.f);ctx.scale(q.sx*(p.f<0?-1:1),q.sy);ctx.drawImage(cv,-w/2,-h/2,w,h);ctx.restore();return;
  }
  const c=def.clips[P.vfx];if(!c||missing(p,P.keys[0].ref))return;
  if(P.others&&'foe'+current()?.actor?.slot===P.keys[0].ref)return; // for every comrade except the caster
  if(P.rig){
   const v=track(P.keys,age,{a:1}),q=authoredActingPose(p,p.st.keys,age),A=v&&q?v.a*(P.solo?1:q.a):0;if(A<=.01)return;
   const body=current()?.spec.clip||'ultimate',s=p.h/def.clips.idle.body*authoredClipFix(def,body)*(P.s||1),frame=propFrame(P,c,age);
   authoredActingPosed(ctx,p,{...q,a:A},age,mirror=>stamped(ctx,p,def,P,frame,s,mirror,''));return;
  }
  const paint=(t,am,tint)=>{
   if(P.until!=null&&t>P.until)return;p.at=t;const q=authoredActingPose(p,P.keys,t);p.at=null;if(!q||q.a*am<=.01)return;
   const H=authoredActingH(p,q.ref),s=H*(P.s||1)*(P.wide&&p.stage.wide?P.wide:1)*(q.s/(q.ref==='home'?1:p.k))/c.cellH,mirror=(p.f<0)!==!!q.flip,frame=propFrame(P,c,t);
   ctx.save();
   if(P.above){const o=authoredActingPoint(p,P.above[0],0,P.above[1],false);ctx.beginPath();ctx.rect(-2000,-2000,6000,2000+o.y);ctx.clip();}
   if(P.below){const o=authoredActingPoint(p,P.below[0],0,P.below[1],false);ctx.beginPath();ctx.rect(-2000,o.y,6000,3000);ctx.clip();}
   ctx.globalAlpha*=clamp(q.a*am,0,1);ctx.translate(q.x+(q.shake?q.shake*H*Math.sin(age*.19):0),q.y);if(q.rot)ctx.rotate(q.rot*Math.PI/180*p.f);ctx.scale(q.sx,q.sy*(P.tall?clamp(p.ky*P.tall,1,1.8):1));
   if(tint){const g=authoredGhostSprite(def,P.vfx,frame,tint);if(g){ctx.scale(mirror?-s:s,s);ctx.drawImage(g.canvas,0,0,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);}}
   else stamped(ctx,p,def,P,frame,s,mirror,am===1?'':'t');
   ctx.restore();
  };
  for(const g of P.ghosts||[])for(let t=g.from;t<=g.to&&t<=age;t+=g.every){const o=(age-t)/g.ms;if(o<1&&o>.02)paint(t,(g.alpha||.4)*(1-o),g.tint);}
  paint(age,1);
 }
 function drawChain(ctx,p,C,age){
  if(age<C.from||age>C.to)return;const H=authoredActingH(p,'target');
  const end=o=>{const q=authoredActingPose(p,o.keys==='body'?p.st.keys:o.keys,age);if(!q)return null;const r=q.rot*Math.PI/180*p.f,X=(o.dx||0)*H*p.f*(o.k||1),Y=(o.dy||0)*H*(o.k||1);return [q.x+X*Math.cos(r)-Y*Math.sin(r),q.y+X*Math.sin(r)+Y*Math.cos(r)];};
  const a=end(C.a),b=end(C.b);if(!a||!b)return;
  const sag=(C.sag||0)*H,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2+sag,w=(C.w||.1)*H,n=Math.max(2,Math.round((Math.hypot(b[0]-a[0],b[1]-a[1])+Math.abs(sag)*.6)/(w*1.25)));
  const at=t=>[(1-t)*(1-t)*a[0]+2*t*(1-t)*mx+t*t*b[0],(1-t)*(1-t)*a[1]+2*t*(1-t)*my+t*t*b[1]];
  for(let i=0;i<n;i++){
   const q=at((i+.5)/n),from=at(i/n),to=at((i+1)/n);ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(Math.atan2(to[1]-from[1],to[0]-from[0]));
   for(const [c,l] of [['#0d1013',.42],[C.col||'#59646c',.26],[C.hi||'#a9b6ba',.08]]){ctx.strokeStyle=c;ctx.lineWidth=w*l;ctx.beginPath();if(i%2){ctx.moveTo(-w*.62,0);ctx.lineTo(w*.62,0);}else ctx.ellipse(0,0,w*.8,w*.42,0,0,6.3);ctx.stroke();}
   ctx.restore();
  }
 }
 /** A painted thread from a to b: one repeating cell of the rope picture, k (0..1) of the way drawn. Returns its loose end. */
 function rope(ctx,def,key,a,b,w,k=1,from=0){
  const c=def.clips[key],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(!c||L<1)return b;
  const tw=w*c.cellW/c.cellH,s=w/c.cellH;ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(dy,dx));ctx.beginPath();ctx.rect(L*from,-w,L*Math.max(0,k-from),w*2);ctx.clip();
  for(let x=0;x<L*k;x+=tw-.5)authoredSprite(ctx,def,key,0,x,0,s,false,{alpha:1});
  ctx.restore();return {x:a.x+dx*k,y:a.y+dy*k};
 }
 /** The seam of Hồng Tuyến: the thread goes foe to foe in `path` order as the needle passes, follows them when they are pulled
  *  in, ends in her hand while `hold` lasts, and burns away from the hand end between burn[0] and burn[1]. */
 function drawSeam(ctx,p,info,age,S){
  if(age<S.at||age>S.until)return;const foe=[];for(const id of info.targets){const u=getUnit(id);if(u)foe[(Number(u.slot)||0)%6]=u;}
  const h=authoredActingH(p,'foes'),A=S.path.map(i=>foe[i]).filter(Boolean).map(u=>{const o=victim(u,stamp,null)||{dx:0,dy:0};return {x:u.x+(o.dx||0),y:u.y+(o.dy||0)+(S.dy??-.45)*h};});
  const q=age<=S.hold?authoredActingPose(p,p.st.keys,age):null,hand=q&&{x:q.x+p.f*(S.hand?.[0]||0)*h,y:q.y+(S.hand?.[1]??-.5)*h};
  const seen=S.keys.filter(t=>age>=t).length;if(seen<1&&!hand)return;const pts=A.slice(0,seen);if(hand)pts.push(hand);
  const n=pts.length-1,left=S.burn?1-clamp((age-S.burn[0])/(S.burn[1]-S.burn[0]),0,1):1,end=n*left;let tip=null;
  for(let i=0;i<n&&i<end;i++)tip=rope(ctx,info.def,S.vfx,pts[i],pts[i+1],S.w*h,Math.min(1,end-i));
  if(left<1&&left>0&&tip&&S.ember){const c=info.def.clips[S.ember];if(c)authoredSprite(ctx,info.def,S.ember,Math.floor(age/70)%2,tip.x,tip.y,h*.62/c.cellH,!!(Math.floor(age/50)%2),{alpha:1});}
 }
 /** Brush words stamped over the field: each line drops in a little larger than it lands, holds, then thins out. */
 function drawWords(ctx,p,W,age){
  const t=age-W.at;if(t<0||t>=W.ms||missing(p,W.ref))return;const o=authoredActingPoint(p,W.ref,W.dx,W.dy,false),H=authoredActingH(p,W.ref),S=(W.s||.8)*H,out=clamp((W.ms-t)/(W.out||260),0,1);
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.font=`400 ${S}px "HV Brush", "Times New Roman", Georgia, serif`;
  let x=o.x;if(p.crop){const half=Math.max(...W.text.map(q=>ctx.measureText(q).width))/2+S*.12;const m=(p.crop.right-p.crop.left)*.07;x=clamp(x,p.crop.left+half+m,p.crop.right-half-m);}
  const y=p.stage?.wide?Math.max(o.y,(p.stage.y??0)-(p.stage.h??0)/2+S*.6):o.y;
  W.text.forEach((line,n)=>{const k=clamp((t-n*(W.gap??130))/150,0,1);if(k<=0)return;const z=1+(1-k)*(1-k)*.9+(1-out)*.06;
   ctx.save();ctx.translate(x,y+(n-(W.text.length-1)/2)*S*1.02);ctx.scale(z,z);ctx.globalAlpha*=k*out;
   ctx.lineWidth=S*.17;ctx.strokeStyle=W.edge||'rgba(6,20,40,.9)';ctx.strokeText(line,0,0);
   const g=ctx.createLinearGradient(0,-S*.45,0,S*.45);(W.col||['#ffe39a','#f0b23c','#b8701a']).forEach((c,i,a)=>g.addColorStop(i/Math.max(1,a.length-1),c));
   ctx.lineWidth=S*.035;ctx.strokeStyle=g;ctx.strokeText(line,0,0);ctx.fillStyle=g;ctx.fillText(line,0,0);ctx.restore();});
  ctx.restore();
 }

 // ---- long creatures that fly between the heroes (Lân Vũ's three lions) ---------------------------------------------
 const FLY_STEP=8;
 /** The whole path of one flyer, sampled once per cast: x, ground, height, size, length flown and which side is up. */
 function flight(p,F){
  const all=p.flights||(p.flights=new Map());let f=all.get(F);if(f)return f;
  let last={dx:0,dy:0,up:0,s:1,ref:'foes'};
  // on a tall phone the rows stand further apart than a body: wider loops and larger creatures fill the same formation
  const h=authoredActingH(p,'foes'),Y=(p.foe||[]).filter(Boolean).map(o=>o.y),G=Y.length>1?clamp(1+((Math.max(...Y)-Math.min(...Y))/2/h-.95)*.42,1,1.4):1,H=h*G;
  const K=F.path.map(k=>{last={...last,...k};const w=last.ref==='foes'?G:1,o=authoredActingPoint(p,last.ref,last.dx*w,last.dy*w,false);const u=last.up*h*w;return {t:last.at,x:p.crop?clamp(o.x,p.crop.left+(F.top?.92:.62)*H,p.crop.right-(F.top?.92:.62)*H):o.x,g:Math.max(o.y,(F.top||0)*H),u:F.top?Math.min(u,Math.max(0,o.y-F.top*H)):u,s:last.s,still:k.still,e:k.e};});
  const m=K.map((k,i)=>{if(k.still)return {x:0,g:0,u:0,s:0};const a=K[Math.max(0,i-1)],b=K[Math.min(K.length-1,i+1)],w=Math.max(1,b.t-a.t);return {x:(b.x-a.x)/w,g:(b.g-a.g)/w,u:(b.u-a.u)/w,s:(b.s-a.s)/w};}),S=[];
  for(let i=0,t=K[0].t,d=0;t<=K.at(-1).t;t+=FLY_STEP){
   while(i<K.length-2&&t>=K[i+1].t)i++;
   const a=K[i],b=K[i+1],w=b.t-a.t,k=((t-a.t)/w)**(b.e||1),k2=k*k,k3=k2*k,q=n=>(2*k3-3*k2+1)*a[n]+(k3-2*k2+k)*w*m[i][n]+(3*k2-2*k3)*b[n]+(k3-k2)*w*m[i+1][n],o={x:q('x'),g:q('g'),u:Math.max(0,q('u')),s:q('s')};
   o.y=o.g-o.u;const l=S.at(-1);if(l)d+=Math.hypot(o.x-l.x,o.y-l.y,(o.g-l.g)*.5);o.d=d;S.push(o);
  }
  // soft bends: every point leans on its neighbours along the path (less near both ends, which stay where they are)
  for(const R0 of F.soft||[.62]){const raw=S.map(o=>({...o})),L0=S.at(-1).d;
  for(let i=1;i<S.length-1;i++){const R=Math.min(R0*H,S[i].d,L0-S[i].d);if(R<2)continue;let w=0,x=0,y=0,g=0,u=0;for(const e of [-1,1])for(let j=i+(e>0?1:0);j>=0&&j<raw.length;j+=e){const q=1-Math.abs(raw[j].d-raw[i].d)/R;if(q<=0)break;const k=q*(raw[Math.min(raw.length-1,j+1)].d-raw[Math.max(0,j-1)].d+1e-3);w+=k;x+=raw[j].x*k;g+=raw[j].g*k;u+=raw[j].u*k;}if(w){S[i].x=x/w;S[i].g=g/w;S[i].u=u/w;S[i].y=S[i].g-S[i].u;}}
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];b.d=a.d+Math.hypot(b.x-a.x,b.y-a.y,(b.g-a.g)*.5);}}
  // pace: never a stop. The head covers the same track at a speed that swells into every bite and eases off between two of them
  if(F.pace){const T0=K[0].t,T1=K.at(-1).t,at=t=>S[clamp(Math.round((t-T0)/FLY_STEP),0,S.length-1)].d,A=[T0,...F.bites,T1].map(t=>({t,d:at(t)})),N=A.length-1,P=S.map(o=>({...o}));
   const mean=i=>(A[i+1].d-A[i].d)/(A[i+1].t-A[i].t),v=A.map((_,i)=>i?i<N?Math.min(F.pace*(mean(i-1)+mean(i))/2,2.6*Math.min(mean(i-1),mean(i))):mean(N-1):mean(0));let j=0,g=0;
   for(let i=0;i<S.length;i++){const t=T0+i*FLY_STEP;while(j<N-1&&t>=A[j+1].t)j++;const a=A[j],b=A[j+1],w=b.t-a.t,k=clamp((t-a.t)/w,0,1),k2=k*k,k3=k2*k,d=(2*k3-3*k2+1)*a.d+(k3-2*k2+k)*w*v[j]+(3*k2-2*k3)*b.d+(k3-k2)*w*v[j+1];
    while(g<P.length-2&&P[g+1].d<d)g++;const p0=P[g],p1=P[g+1],q=p1.d>p0.d?clamp((d-p0.d)/(p1.d-p0.d),0,1):0;for(const n of ['x','g','u','y','s','d'])S[i][n]=p0[n]+(p1[n]-p0[n])*q;}
  }
  // the back stays up: where the path turns the other way the body rolls over within half a body length
  let up=Math.sign((S[Math.min(12,S.length-1)].x-S[0].x)||1),from=up,at=-1e9;const roll=.55*H;
  for(let i=0;i<S.length;i++){const a=S[Math.max(0,i-3)],b=S[Math.min(S.length-1,i+3)],c=(b.x-a.x)/(Math.hypot(b.x-a.x,b.y-a.y)||1);if(c*up<-.3){from=S[i].d-at<roll?mix(from,up,(S[i].d-at)/roll):up;up=-up;at=S[i].d;}S[i].o=mix(from,up,clamp((S[i].d-at)/roll,0,1));}
  // direction of the cloth: turned through the bend over a hand's length, so a tight loop folds round instead of snapping back
  const T=[];let was=0;for(let i=0;i<S.length;i++){const a=S[Math.max(0,i-2)],b=S[Math.min(S.length-1,i+2)];let t=Math.atan2(b.y-a.y,b.x-a.x);if(i)t+=Math.PI*2*Math.round((was-t)/(Math.PI*2));T.push(was=t);}
  for(let i=0;i<S.length;i++){let v=0,w=0;for(const e of [-1,1])for(let j=i+(e>0?1:0);j>=0&&j<S.length;j+=e){const q=1-Math.abs(S[j].d-S[i].d)/(.42*H);if(q<=0)break;const dd=(Math.abs(S[Math.min(S.length-1,j+1)].d-S[Math.max(0,j-1)].d)+1e-3)*q;v+=T[j]*dd;w+=dd;}S[i].th=w?v/w:T[i];}
  const n=S.length,z=S[n-1],y=S[Math.max(0,n-8)];
  all.set(F,f={S,t0:K[0].t,t1:K.at(-1).t,end:z.d,v:Math.max(.25,(z.d-y.d)/(FLY_STEP*Math.max(1,Math.min(7,n-1)))),H});return f;
 }
 const back=(f,q,l)=>{let i=f.S.indexOf(q);while(i>0&&q.d-f.S[i].d<l)i--;return f.S[i];};
 const flownTo=(f,age)=>f.S[clamp(Math.round((age-f.t0)/FLY_STEP),0,f.S.length-1)];
 /** Pieces of every flyer at `age`, back to front by the ground under them. */
 function flying(p,def,age){
  const L=[];
  for(const F of p.st.flyers){
   const f=flight(p,F),S=f.S,H=f.H,body=def.clips[F.body],head=def.clips[F.head];if(age<f.t0||!body||!head)continue;
   const gone=age>f.t1,tip=gone?f.end+(age-f.t1)*f.v*(F.exit||1):0,q=flownTo(f,age),d0=gone?tip:q.d,len=F.len*H,N=F.n||44;if(d0-len*1.35>f.end)continue;
   const alpha=clamp((age-f.t0)/90,0,1)*(gone&&F.fade?clamp(1-(age-f.t1)/F.fade,0,1):1);if(!alpha&&gone)continue;let i=S.length-1;const at=d=>{while(i>0&&S[i].d>d)i--;const a=S[i],b=S[Math.min(S.length-1,i+1)],k=b.d>a.d?clamp((d-a.d)/(b.d-a.d),0,1):0,o={};for(const n of ['x','y','g','u','s','o','th'])o[n]=a[n]+(b[n]-a[n])*k;return o;};
   let d=d0+.02*H*q.s,A=at(d);
   for(let n=0;n<N;n++){
    const step=len*A.s/N,e=d-step;if(e<0)break;const B=at(e);
    if(d<=f.end+step){const w=.085*H*A.s*Math.sin(e/H*2.6-age*.008)*Math.min(1,n/10),c=.22*Math.cos(e/H*2.6-age*.008)*Math.min(1,n/10)*(B.o<0?1:-1);L.push({H,g:(A.g+B.g)/2,F,body,n,N,x:B.x,y:B.y+w,x1:A.x,y1:A.y+w,th:(A.th+B.th)/2+c,l:step,s:A.s,o:(A.o+B.o)/2,alpha});}
    d=e;A=B;
   }
   if(!gone){
    let a=flownTo(f,age-56),b=flownTo(f,age+56),aim=0;
    // coiled for a strike the lion looks at its prey; with its jaws shut it keeps facing the way it struck
    for(const t of F.pace?[]:F.bites||[])if(age>=t-(t===F.bites[0]?F.aim||260:55)&&age<t+80){const o=age<t-70?q:flownTo(f,t-70);a=o;b=flownTo(f,t);aim=Math.sign(b.x-a.x);break;}
    const vx=b.x-a.x,vy=b.y-a.y,vg=b.g-a.g,v=Math.hypot(vx,vy,vg)||1,near=vg/v,side=aim||(q.o<0?-1:1);
    let cell=null;for(const [t,c] of F.mouth||[]){if(age<t)break;cell=c;}
    if(cell==null)cell=near>.86?4:near>.5?3:near<-.55?5:0;
    const flat=cell===4?.1:cell===3||cell===5?.42:1;let rot=Math.atan2(vy,vx*side)*flat;rot=clamp(rot,-1.35,1.35);
    // a strike: shrinks into itself, stretches through the lunge with its own afterimages, flattens on the body it bites
    let sx=1,sy=1,jx=0,jy=0;
    for(const t of F.bites||[]){const e=age-t;if(e<-230||e>190)continue;
     if(e<-70){if(F.pace)continue;const k=clamp((e+230)/110,0,1);sx=1-.13*k;sy=1+.1*k;}
     else if(e<0){sx=1.24;sy=.88;for(let n=3;n>0;n--){const o=flownTo(f,age-n*20);if(Math.hypot(o.x-q.x,o.y-q.y)>.12*H)L.push({H,g:q.g+.9-n*.01,F,head,cell,x:o.x,y:o.y,s:q.s,side,rot:rot*side,alpha:alpha*(.46-.11*n),sx,sy});}}
     else{const k=(1-e/190)**2;sx=1-.2*k;sy=1+.2*k;if(e<90){jx=Math.sin(e*.31)*.05*H*(1-e/90);jy=Math.cos(e*.27)*.03*H*(1-e/90);}}}
    L.push({H,g:q.g+1,F,head,cell,x:q.x+jx,y:q.y+jy,s:q.s,side,rot:rot*side,alpha,sx,sy});
   }
  }
  return L.sort((a,b)=>a.g-b.g);
 }
 function drawPiece(ctx,p,def,q){
  const H=q.H;ctx.save();ctx.globalAlpha*=q.alpha;
  if(q.head){ctx.translate(q.x,q.y);ctx.rotate(q.rot);if(q.sx)ctx.scale(q.sx,q.sy);authoredSprite(ctx,def,q.F.head,q.cell,0,0,q.F.size*H*q.s/q.head.cellH,q.side<0,{alpha:1});ctx.restore();return;}
  const c=q.body,im=authoredPage(def,q.F.body,0,c.pages[0],c);if(!authoredReady(im)){ctx.restore();return;}
  const sw=c.cellW/q.N,l=Math.min(q.l,Math.hypot(q.x1-q.x,q.y1-q.y)+.35*q.l),h=q.F.w*H*q.s,over=Math.min(sw*.9,c.cellW-sw*(q.N-q.n)),sx=c.cellW-sw*(q.n+1),k=(l||1)/sw;
  ctx.translate((q.x+q.x1)/2,(q.y+q.y1)/2);ctx.rotate(q.th);ctx.scale(1,(q.o<0?-1:1)*Math.max(.5,Math.abs(q.o)));
  const e=Math.max(0,Math.min(over,c.cellW-sx-sw));ctx.drawImage(im,sx,0,sw+e,c.cellH,-l/2,-h/2,(sw+e)*k+.6,h);ctx.restore();
 }
 /** Paints the pieces whose ground lies behind `u`, just before that hero is painted; without `u`, all that is left. */
 function weave(ctx,u,time){
  const i=current(),p=i?.acting;if(!p?.st.flyers||skipping()||reduced())return;
  if(p.weaveAt!==time){p.weaveAt=time;p.woven=flying(p,i.def,ageOf(i,time));p.wove=0;}
  const L=p.woven;while(p.wove<L.length&&(!u||u===i.actor&&p.st.onBack||L[p.wove].g<u.y))drawPiece(ctx,p,i.def,L[p.wove++]);
  if(!u)p.weaveAt=null; // a hit stop paints the same moment again: it needs its lions again too
 }
 function flyShadows(ctx,p,age){
  const f0=p.st.flyers;ctx.save();ctx.fillStyle='#070302';
  for(const F of f0){const f=flight(p,F);if(age<f.t0||age>f.t1)continue;const q=flownTo(f,age),H=f.H;let i=f.S.indexOf(q);
   for(let n=0;n<7;n++){const d=q.d-n*F.len*H*q.s*.12;if(d<0)break;while(i>0&&f.S[i].d>d)i--;const o=f.S[i],w=(.42-.035*n)*H*o.s;ctx.save();ctx.globalAlpha*=.26*clamp(1-o.u/(4*H),.15,1);ctx.beginPath();ctx.ellipse(o.x,o.g,w,w*.3,0,0,7);ctx.fill();ctx.restore();}}
  ctx.restore();
 }
 /** One layer of the stage: 'floor' under every hero, 'mid' behind the caster, 'over' above everyone. */
 function draw(ctx,info,age,z){
  const p=info.acting,st=p.st,def=info.def;if(!st.scene||skipping())return;const on=(o,d)=>(o.z||d)===z;
  for(const g of st.grades||[])if(on(g,'floor')){const l=authoredCinematicLevel(g,age);if(l<=0)continue;ctx.save();ctx.globalAlpha=l*(g.alpha??1);if(g.blend)ctx.globalCompositeOperation=g.blend;ctx.fillStyle=g.color;ctx.fillRect(-300,-300,WORLD.width+600,WORLD.height+600);ctx.restore();}
  if(z==='mid')p.midAt=stamp;
  for(const P of st.props||[])if(on(P,'over'))drawProp(ctx,p,def,P,age,info);
  if(st.painter)drawScene(ctx,p,info,age,z);
  if(st.seam&&on(st.seam,'over'))drawSeam(ctx,p,info,age,st.seam);
  for(const C of st.chains||[])if(on(C,'mid'))drawChain(ctx,p,C,age);
  for(const R of st.ribbons||[])if(on(R,'mid'))drawRibbon(ctx,p,R,age);
  if(z==='floor'&&st.flyers)flyShadows(ctx,p,age);
  (st.parts||[]).forEach((P,k)=>{if(on(P,'over'))drawParts(ctx,p,def,P,age,k);});
  if(z==='over'&&st.glass&&!reduced())shatter(ctx,p,age);
  if(z==='over')for(const W of st.words||[])drawWords(ctx,p,W,age);
 }
 /**
  * Hit plan of a wheel that rolls through the formation (Cốt Luân): spec.lanes[i]=[formation row, or null for everyone,
  * kit hit index] for each entry of spec.hits. A foe is struck when the wheel crosses its own row and still takes every
  * hit of the kit exactly once.
  */
 const lanes=(spec,ids)=>spec.lanes.map(([row,index])=>({targets:ids.filter(id=>row==null||(Number(getUnit(id)?.slot)||0)%3===row),index}));
 /** Clips the stage draws, for the decode before the cast. */
 const clips=st=>st.scene?[...(st.sprites||[]).map(vfx=>({vfx})),{vfx:st.grapple?.streak?.vfx},{vfx:st.glass?.vfx},...(st.props||[]).filter(P=>!P.heat&&!st.bytes?.[P.vfx]),...(st.seam?[{vfx:st.seam.vfx},{vfx:st.seam.ember}]:[]),...(st.flyers||[]).flatMap(F=>[{vfx:F.head},{vfx:F.body}]),...(st.parts||[]),...st.frames.map(f=>({vfx:f[2]}))].map(x=>x.vfx).filter(k=>k&&!st.bytes?.[k]):[];
 /** Heat clips of a staged ultimate, decoded; the cast waits for them (they normally finish at battle start). */
 const prepare=(def,st,ms=4000)=>{const L=st?.scene?heatClips(st):[];return L.length?Promise.race([Promise.all(L.map(k=>loadHeat(def,k))),new Promise(r=>setTimeout(r,ms))]):null;};
 /** Downloads (no decode) the staged ultimates' pages at battle start, so the first cast does not wait for the network. */
 function warm(defs){
  if(typeof fetch!=='function')return;
  const need=new Set(defs.flatMap(d=>{const a=d.battle?.actions?.ultimate?.acting;return a?.scene?heatClips(a).map(k=>heatId(d,k)):[];}));for(const id of heat.keys())if(!need.has(id))heat.delete(id);
  for(const d of defs){const u=d.battle?.actions?.ultimate;if(!u?.acting?.scene)continue;void prepare(d,u.acting);
   for(const key of new Set([u.clip,...clips(u.acting)]))for(const pg of d.clips[key]?.pages||[])fetch(pg.src,{priority:'low'}).then(r=>r.ok&&r.blob()).catch(()=>{});}
 }
 /** A unit's body through a colour map outside a painted scene (Hồi Khắc's heal rite); `store` keeps the canvas. */
 const tinted=(store,u,map,key,time,o={})=>charred(store,u,map,key,time,o);
 return {weave,away,current,plan,tinted,base,victim,camera,draw,lanes,clips,warm,prepare,hold,heat,numbersOnTop,rope};
})();
// battle.grow (Phù Đổng): the body itself is drawn bigger as a counter in the engine's memory rises. {memory, max, from, to, ms}: `from` at 0, `to` at max.
// battleCharacterScale multiplies by this, so his body, HUD, shadow and the marks on him all grow together. The change is eased with a small spring.
var authoredGrowths=new Map();
function authoredGrowth(u){
 const G=u&&typeof authoredDef==='function'?authoredDef(u)?.battle?.grow:null;if(!G)return 1;
 let n=0;try{n=Number((typeof splusCombat==='function'?splusCombat()?.unit(u.id):u)?.splus?.memory?.[G.memory])||0;}catch{}
 const id=(typeof state!=='undefined'&&state?.battleId||'')+':'+u.id,to=G.from+(G.to-G.from)*Math.min(1,n/G.max),now=performance.now();
 let g=authoredGrowths.get(id);if(!g){if(authoredGrowths.size>24)authoredGrowths.clear();authoredGrowths.set(id,g={a:to,b:to,at:0});}
 if(g.b!==to){g.a=authoredGrowthAt(g,now,G.ms);g.b=to;g.at=now;}
 return authoredGrowthAt(g,now,G.ms);
}
function authoredGrowthAt(g,now,ms){const k=Math.max(0,Math.min(1,(now-g.at)/(ms||620)));return k>=1?g.b:g.a+(g.b-g.a)*(1-Math.pow(1-k,3)*Math.cos(k*5.2));}
/* STAND_IN_V1 */
// Bù Nhìn (owner 29/12/2026, "Đứng Thay"): a single-target blow aimed at a badly hurt teammate finds the scarecrow in its way.
// The engine names him before the action (standIn); the page only walks him over, plays the action, and walks him home.
async function standInHop(unit,x,y,ms,battleId){
 if(isAuthoredHero(unit))authoredMotions.set(unit.id,{kind:'run',start:performance.now(),speed:authoredSpeed(),duration:ms});
 return tweenUnit(unit,x,y,ms/Math.max(.1,authoredSpeed()),battleId);
}
async function standInPlay(actor,action,play){
 const battleId=state.battleId;
 for(const u of units)if(u._standOut&&u.homeAnchor){u.x=u.homeAnchor.x;u.y=u.homeAnchor.y;u._standOut=false;} // fell there, then came back to life
 const plan=splusCombat()?.standIn?.(actor.id,action==='ultimate'?'ultimate':'basic'),keeper=plan&&getUnit(plan.keeper),ally=plan&&getUnit(plan.ally);
 if(!keeper?.homeAnchor||!ally?.homeAnchor)return play();
 const home=keeper.homeAnchor,face=ally.team===TEAM_ENEMY?-1:1,h=Number(battleCharacterBody(ally)?.height)||140;
 state.locked=true;keeper._standOut=true;
 if(!await standInHop(keeper,ally.homeAnchor.x+face*h*.52,ally.homeAnchor.y+2,200,battleId))return;
 try{return await play();}
 finally{if(state.battleId===battleId&&keeper.hp>0){await standInHop(keeper,home.x,home.y,240,battleId);if(state.battleId===battleId){keeper.x=home.x;keeper.y=home.y;keeper._standOut=false;}}}
}
/* STAND_IN_END */
