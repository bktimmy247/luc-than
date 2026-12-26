// ---- acting (opt-in: hero.json battle.actions.<kind>.acting; Huyết Ảnh, owner 22/12/2026 "nhìn ko có lực") --------------
// A keyframed cast for an ultimate whose force comes from the whole body: a held wind-up, a lunge far faster than the
// wind-up, a hard stop. The painted frames carry the pose; `keys` carry the weight (where the body is, lean, squash).
//   keys    [{at,ref:'home'|'target',dx,dy,rot,s,sx,sy,a,shake,ease,flip}] dx to the enemy side, dy down, both in body
//           heights; rot in degrees, positive = head towards the enemy; a value left out keeps the previous key's one
//   frames  [[at,frame],...] which drawing of the ultimate clip shows from `at` on
//   ghosts  [{from,to,every,ms,tint,alpha}] afterimages left along the path between from and to
//   clones  [{vfx,frame,keys}] shadow figures with their own path (their clip is drawn at the hero's own size)
//   size    how much larger than the fighters of the target's row everything at the target is drawn (default 1)
//   shade   {alpha,from,full,to,out,hole} darkens every fighter except round the target
//   layers  [{vfx,z:'floor'|'mid'|'over',at,ms,ref,dx,dy,s,sx,sy,rot,a,in,out,grow,hold,span}] painted clips; span
//           [[ref,dx,dy],[ref,dx,dy]] stretches one stroke between two points (sy = its height, extend = how far it
//           runs past the second, both in body heights); a span point's 4th value or `lift` = height above a body there
//   lines   [{at,ms,rot,n,color}] speed lines
// Draws only: the hero never leaves its square for the engine; damage, targets and hit times stay with `hits`.
function authoredActingPlan(st,actor,target){
 const h=authoredBodyHeight(actor);let crop=null;
 if(typeof battleWorldCropForViewport==='function'&&typeof battleViewportSize==='function'){const z=battleViewportSize();crop=battleWorldCropForViewport(z.width,z.height);}
 // k: a body standing at the target's row is drawn at that row's size (the far row is smaller).
 const k=(Number(st.size)||1)*(typeof battleCharacterDepthScale==='function'?battleCharacterDepthScale(target)/battleCharacterDepthScale(actor):1);
 return {st,h,k,f:authoredFacing(actor),home:{x:actor.x,y:actor.y},target:{x:target.x,y:target.y},targetId:target.id,crop};
}
function authoredActingH(p,ref){return ref==='target'?p.h*p.k:p.h;}
function authoredActingPoint(p,ref,dx,dy,clamp,lift){
 if(lift!=null){const o=authoredActingPoint(p,ref,dx,dy);return {x:o.x,y:o.y+lift*authoredActingH(p,ref)};}
 const o=ref==='target'?p.target:p.home,h=authoredActingH(p,ref);let x=o.x+p.f*(dx||0)*h,y=o.y+(dy||0)*h;
 if(clamp!==false&&p.crop&&(dx||0)!==0)x=Math.max(p.crop.left+h*.42,Math.min(p.crop.right-h*.42,x));
 if(clamp!==false&&p.crop&&(dy||0)<-.5)y=Math.min(o.y,Math.max(p.crop.top+h*1.3,y)); // keep a leap under the top bar
 return {x,y};
}
var AUTHORED_ACTING_EASE={step:()=>0,linear:k=>k,in:k=>k*k*k,out:k=>1-Math.pow(1-k,3),io:k=>k*k*(3-2*k),hit:k=>1-Math.pow(1-k,5)};
/** Pose of a key track at `age` (pure apart from the plan's anchors; tests call it). Null before the first key. */
function authoredActingPose(p,keys,age){
 if(!keys.length||age<keys[0].at)return null;
 const full=[];let last={ref:'home',dx:0,dy:0,rot:0,s:1,sx:1,sy:1,a:1,shake:0,flip:false};
 for(const k of keys){last={...last,shake:0,...k};full.push(last);if(k.at>age)break;}
 const b=full.at(-1),a=b.at>age?full.at(-2):b,pa=authoredActingPoint(p,a.ref,a.dx,a.dy,a.clamp);
 const sz=q=>q.s*(q.ref==='target'?p.k:1);
 if(a===b)return {...pa,rot:a.rot,s:sz(a),sx:a.sx,sy:a.sy,a:a.a,flip:a.flip,shake:a.shake,ref:a.ref,home:a.ref==='home'&&!a.dx&&!a.dy};
 const k=(AUTHORED_ACTING_EASE[b.ease]||AUTHORED_ACTING_EASE.io)((age-a.at)/Math.max(1,b.at-a.at)),pb=authoredActingPoint(p,b.ref,b.dx,b.dy,b.clamp),m=(u,v)=>u+(v-u)*k;
 return {x:m(pa.x,pb.x),y:m(pa.y,pb.y),rot:m(a.rot,b.rot),s:m(sz(a),sz(b)),sx:m(a.sx,b.sx),sy:m(a.sy,b.sy),a:m(a.a,b.a),flip:a.flip,shake:a.shake,ref:a.ref,home:a.ref==='home'&&!a.dx&&!a.dy};
}
function authoredActingFrame(st,age){let f=0;for(const [at,n] of st.frames){if(age<at)break;f=n;}return f;}
function authoredActingLevel(age,ms,fin,fout){return Math.max(0,Math.min(1,fin?age/fin:1,fout?(ms-age)/fout:1));}
/** Runs `paint(scaleX sign)` in the pose's own space: origin at the feet, lean and squash round the hips. */
function authoredActingPosed(ctx,p,q,age,paint){
 const mid=p.h*.42*q.s,j=q.shake?q.shake*p.h*Math.sin(age*.19)*(1-.3*Math.sin(age*.07)):0;
 ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,q.a));ctx.translate(q.x+j,q.y-mid);if(q.rot)ctx.rotate(q.rot*Math.PI/180*p.f);ctx.scale(q.s*q.sx,q.s*q.sy);ctx.translate(0,p.h*.42);
 paint((p.f<0)!==!!q.flip);ctx.restore();
}
function authoredActingClipAt(ctx,def,key,frame,h,mirror,tint){
 const c=def.clips[key];if(!c)return false;
 if(!tint)return authoredSprite(ctx,def,key,frame,0,0,h/c.cellH,mirror,{alpha:1});
 const g=authoredGhostSprite(def,key,frame,tint);if(!g)return false;const s=h/c.cellH;
 ctx.save();ctx.scale(mirror?-s:s,s);ctx.drawImage(g.canvas,0,0,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);ctx.restore();return true;
}
function drawAuthoredActingLayers(ctx,info,age,z){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 const p=info.acting,st=p.st,def=info.def,tv=getUnit(p.targetId);
 const sh=st.shade;
 if(z==='mid'&&sh){const l=authoredCinematicLevel(sh,age);if(l>0){const r=p.h*p.k*(Number(sh.hole)||1.1),x=p.target.x,y=p.target.y-p.h*p.k*.45,g=ctx.createRadialGradient(x,y,r*.35,x,y,r),c=sh.color||'8,2,5';
  g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(1,`rgba(${c},${(Number(sh.alpha)||.5)*l})`);ctx.save();ctx.fillStyle=g;ctx.fillRect(-300,-300,WORLD.width+600,WORLD.height+600);ctx.restore();}}
 if(z==='over'&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION))for(const L of st.lines||[]){const t=age-L.at;if(t<0||t>=L.ms)continue;
  const n=Number(L.n)||26,ca=Math.cos(L.rot*Math.PI/180),sa=Math.sin(L.rot*Math.PI/180),l=authoredActingLevel(t,L.ms,40,L.ms*.5),c=p.crop||{left:0,right:WORLD.width,top:0,bottom:WORLD.height};
  ctx.save();ctx.strokeStyle=L.color||'#a01622';ctx.lineCap='round';
  for(let i=0;i<n;i++){const u=((i*.6180339+.13)%1),v=((i*.3819+.41)%1),w=((t/260+i*.271)%1),len=p.h*(.7+1.6*v),x=c.left+(c.right-c.left)*u,y=c.top+(c.bottom-c.top)*v,o=(w-.5)*p.h*2.2;
   ctx.globalAlpha=l*.5*(1-Math.abs(w-.5)*2);ctx.lineWidth=.6+1.7*((i*.77)%1);ctx.beginPath();ctx.moveTo(x+p.f*ca*o,y+sa*o);ctx.lineTo(x+p.f*ca*(o+len),y+sa*(o+len));ctx.stroke();}
  ctx.restore();}
 for(const L of st.layers||[]){
  if((L.z||'over')!==z)continue;const c=def.clips[L.vfx],t=age-L.at;if(!c||t<0)continue;
  const ms=Number(L.ms)||c.frames*(c.frameMs||60);if(t>=ms)continue;
  const l=authoredActingLevel(t,ms,L.in,L.out)*(L.a??1);if(l<=0)continue;
  const frame=Number.isInteger(L.hold)?L.hold:Math.min(c.frames-1,Math.floor(t/(L.frameMs||c.frameMs||60))),k=1-Math.pow(1-Math.min(1,t/(L.growMs||ms)),3),g=L.grow?L.grow[0]+(L.grow[1]-L.grow[0])*k:1;
  const H=authoredActingH(p,L.span?L.span[1][0]:L.ref);
  ctx.save();ctx.globalAlpha*=l;
  if(L.span){const at=([r,x,y,l])=>authoredActingPoint(p,r,x,y,false,l),a=at(L.span[0]),b=at(L.span[1]);if(L.extend){const e=1+L.extend*H/Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));b.x=a.x+(b.x-a.x)*e;b.y=a.y+(b.y-a.y)*e;}
   const d=Math.hypot(b.x-a.x,b.y-a.y),e=L.draw?Math.min(1,t/L.draw):1;
   ctx.translate(a.x+(b.x-a.x)*e/2,a.y+(b.y-a.y)*e/2);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));ctx.scale(d*e/c.cellW,H*(L.sy||.3)*g/c.cellH);authoredSprite(ctx,def,L.vfx,frame,0,0,1,false,{alpha:1});
  }else{const o=authoredActingPoint(p,L.ref,L.dx,L.dy,false,L.lift),dr=L.ref==='target'&&tv&&typeof authoredFeelKnock==='function'?authoredFeelKnock(tv,performance.now()):null;
   ctx.translate(o.x+(L.follow?dr?.dx||0:0),o.y);if(L.rot)ctx.rotate(L.rot*Math.PI/180*p.f);ctx.scale((L.sx||1)*g,(L.sy||1)*g);authoredSprite(ctx,def,L.vfx,frame,0,0,H*(L.s||1)/c.cellH,p.f<0,{alpha:1});}
  ctx.restore();
 }
}
function drawAuthoredActingBody(ctx,u,def,m,age,time){
 const info=m.acting,p=info.acting,st=p.st,clip=def.clips[m.kind],scaleH=authoredScale(u)*authoredClipFix(def,m.kind)*clip.cellH;
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return false;
 drawAuthoredActingLayers(ctx,info,age,'mid');
 for(const c of st.clones||[]){const q=authoredActingPose(p,c.keys,age);if(q&&q.a>.01){
   for(const g of c.ghosts||[])for(let t=g.from;t<=g.to&&t<=age;t+=g.every){const o=(age-t)/g.ms;if(o>=1||o<.02)continue;const r=authoredActingPose(p,c.keys,t);if(r)authoredActingPosed(ctx,p,{...r,a:r.a*(g.alpha||.4)*(1-o),shake:0},age,mi=>authoredActingClipAt(ctx,def,c.vfx,c.frame,scaleH,mi));}
   authoredActingPosed(ctx,p,q,age,mi=>authoredActingClipAt(ctx,def,c.vfx,c.frame,scaleH,mi));}}
 for(const g of st.ghosts||[])for(let t=g.from;t<=g.to&&t<=age;t+=g.every){const o=(age-t)/g.ms;if(o>=1)continue;const q=authoredActingPose(p,st.keys,t);
  if(q)authoredActingPosed(ctx,p,{...q,a:q.a*(g.alpha||.4)*(1-o),shake:0},age,mi=>authoredActingClipAt(ctx,def,m.kind,authoredActingFrame(st,t),scaleH,mi,g.tint||'#8e1620'));}
 const q=authoredActingPose(p,st.keys,age);if(!q)return false;
 let ok=true;m.lastFrame=authoredActingFrame(st,age);m.lastKind=m.kind;
 if(q.a>.01)authoredActingPosed(ctx,p,q,age,mi=>{ok=authoredActingClipAt(ctx,def,m.kind,authoredActingFrame(st,age),scaleH,mi);});
 if(!ok)window.__HV_AUTHORED_UNPAINTED=(window.__HV_AUTHORED_UNPAINTED||0)+1;
 if(u.hp>0&&q.home&&q.a>.5)drawUnitHud(ctx,u,time,1);
 return true;
}
function authoredActingClips(st){return [...new Set([...(st.layers||[]),...(st.clones||[])].map(x=>x.vfx).filter(Boolean))];}
