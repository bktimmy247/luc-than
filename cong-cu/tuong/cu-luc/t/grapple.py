# Phần vẽ "địch bị nhấc, quay, tung, rơi chồng" trong src/runtime/ult-acting.js (dùng chung, không gắn với hình tướng nào)
f='/home/claude/luc-than/src/runtime/ult-acting.js'; s=open(f,encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:80],s.count(a)); s=s.replace(a,b)
if 'drawGrapple' not in s:
    r("""//                  per slot, and char:[""","""//                  per slot, and char:[""")
    r("""var ultActing=(()=>{""","""// Foes used as weapons (Cự Lực Đô Vật 26/12/2026): grapple {weapon:track, others:track, swirl:[..], fall:[..]} paints the
//   struck foes itself between front.from and front.to, by their order in the hit list and not by slot. targets[0] is the
//   weapon. A track is a key track with four more numbers: r/th an orbit round the anchor (th in degrees, 0 = the caster's
//   front, seen from above at .38), out 1 = the body points away from the middle, piv the point of the body that sits on
//   the track (0 feet, .45 waist), g its shadow on the ground, fall the streak behind a dropping body. Key times of the
//   others are shifted by lag ms per foe, counted back from the last one, between lagFrom and lagTo. Anchors for them:
//   'own' their square, 'mate' the second foe's square, 'seat' their place in the pile, 'ring' the middle without gaps.
//   Props {victims:'back'|'front'} paint the ones behind and in front of the caster. A boss is never lifted, it only shakes.
var ultActing=(()=>{""")
    r("""  if(ref==='prey')return {o:p.prey||p.foes,kx:1,ky:1};
""","""  if(ref==='prey')return {o:p.prey||p.foes,kx:1,ky:1};
  if(ref==='ring')return {o:p.foes,kx:1,ky:1};
  if(ref==='own'||ref==='mate'||ref==='seat')return {o:p[ref]||p.foes,kx:1,ky:1};
""")
    r(""" /** On a screen wider than the painted box, its side edges""",""" /** Pile of n bodies, bottom row first; the weapon always lands last, on top. In bodies of the far row, from the middle. */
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
  list.sort((a,b)=>stacked?(a.q.n||99)-(b.q.n||99):a.ground-b.ground);
  for(const o of list){
   if((o.depth<0)!==(side==='back')||o.a<=.01)continue;const u=o.q.u,H=authoredBodyHeight(u),z=o.s/p.k;
   if(o.g>.01){ctx.save();ctx.globalAlpha*=clamp(o.g,0,1)*.62;ctx.fillStyle='#070402';ctx.beginPath();ctx.ellipse(o.fall?o.q.seat.x:o.x,o.fall?p.foes.y+.05*h:o.ground,h*.62*o.g,h*.2*o.g,0,0,7);ctx.fill();ctx.restore();}
   if(o.fall>.01&&G.streak){const c=info.def.clips[G.streak.vfx];if(c)authoredSprite(ctx,info.def,G.streak.vfx,0,o.x,o.y+.1*h,h*G.streak.s/c.cellH,false,{alpha:clamp(o.fall,0,1)});}
   ctx.save();ctx.globalAlpha*=clamp(o.a,0,1)*(u.hp<=0&&G.dead?1-clamp((age-G.dead[0])/(G.dead[1]-G.dead[0]),0,1):1);ctx.translate(o.x,o.y);if(o.rot)ctx.rotate(o.rot*Math.PI/180*p.f);ctx.scale(o.sx*z,o.sy*z);
   limp(ctx,u,0,o.piv*H,time,o.calm);ctx.restore();
  }
 }
 /** On a screen wider than the painted box, its side edges""")
    r("  if(P.victims)return drawVictims(ctx,p,info,age);","  if(P.victims)return p.st.grapple?drawGrapple(ctx,p,info,age,P.victims):drawVictims(ctx,p,info,age);")
    r("""ctx.rect(-2000,-2000,6000,2000+o.y);ctx.clip();}
""","""ctx.rect(-2000,-2000,6000,2000+o.y);ctx.clip();}
   if(P.below){const o=authoredActingPoint(p,P.below[0],0,P.below[1],false);ctx.beginPath();ctx.rect(-2000,o.y,6000,3000);ctx.clip();}
""")
    r("[...(st.sprites||[]).map(vfx=>({vfx})),","[...(st.sprites||[]).map(vfx=>({vfx})),{vfx:st.grapple?.streak?.vfx},")
    r(".filter(k=>!st.bytes?.[k]):[];",".filter(k=>k&&!st.bytes?.[k]):[];")
    open(f,'w',encoding='utf8').write(s)
