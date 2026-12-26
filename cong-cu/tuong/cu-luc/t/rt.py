R='/home/claude/luc-than/src/runtime/'
def ed(f,reps):
    s=open(R+f,encoding='utf8').read()
    for a,b in reps:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(R+f,'w',encoding='utf8').write(s)
ed('authored-hero.js',[
(" if(typeof drawAuthoredPerches==='function')drawAuthoredPerches(ctx,time,true);\n"," if(typeof drawAuthoredPerches==='function')drawAuthoredPerches(ctx,time,true);\n if(typeof drawAuthoredStrings==='function')drawAuthoredStrings(ctx,time,true);\n"),
(" if(typeof drawAuthoredPerches==='function')drawAuthoredPerches(ctx,time);\n"," if(typeof drawAuthoredPerches==='function')drawAuthoredPerches(ctx,time);\n if(typeof drawAuthoredStrings==='function')drawAuthoredStrings(ctx,time);\n"),
("// perch.floor (Kỳ Nương's chess pieces)","""// ---- hero.json battle.strings (Huyền Cầm Vô Mục, 26/12/2026) -------------------------------------------------------
// After his ultimate seven strings stay tight across the foes' half until his next turn; the engine counts them in
// memory[strings.memory] {day: strikes left, am: notes heard}. Drawing only: the look follows the count, so a skipped or
// fast battle can never show strings the engine no longer has.
//   vfx   the tight strings, looped, painted under every hero; brighter for a moment when they strike
//   cut   the cuts opening along the strings on a strike, painted over the heroes
//   note  one ember per note heard, fanned out behind his back
var authoredStringLooks=new Map();
/** The foes' half of `u`: centre, and how far the formation reaches (its six squares, empty ones too). */
function authoredFoeField(u){
 let F=null;const team=u.team===TEAM_ENEMY?TEAM_PLAYER:TEAM_ENEMY;
 if(typeof battleFormationForViewport==='function'&&typeof battleViewportSize==='function'){const z=battleViewportSize();F=battleFormationForViewport(z.width,z.height)[team];}
 if(!F||!F.length)F=units.filter(v=>v.team===team).map(v=>v.homeAnchor||v);if(!F.length)return null;
 const X=F.map(p=>p.x),Y=F.map(p=>p.y),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);return {x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0,h:y1-y0};
}
/** What the strings look like now (pure, tests call it): a = how visible, glow = how lit, coil = how far they have run back to him. */
function authoredStringPose(L,time){
 const inn=Math.min(1,(time-L.from)/260),hit=L.at?Math.max(0,1-(time-L.at)/620):0,gone=L.gone?Math.max(0,time-L.gone-(L.at===L.gone?240:0)):0,q=Math.min(1,gone/420);
 return {a:Math.max(0,inn*(1-q)),glow:hit*hit,coil:q*q};
}
function drawAuthoredStrings(ctx,time,floor){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 for(const u of (typeof units==='undefined'?[]:units)){
  const def=authoredDef(u),S=def?.battle?.strings;if(!S)continue;
  const m=u.splus?.memory?.[S.memory],left=u.hp>0?Number(m?.day)||0:0;let L=authoredStringLooks.get(u.id);
  if(L&&L.battleId!==state.battleId){authoredStringLooks.delete(u.id);L=null;}
  if(!L){if(!left&&!(m?.am>0))continue;authoredStringLooks.set(u.id,L={battleId:state.battleId,left:0,from:time});}
  if(left!==L.left){if(left>L.left){L.from=time;L.at=0;L.gone=0;}else{if(L.left-left===1&&u.hp>0&&m.am!==L.am)L.at=time;if(!left)L.gone=time;}L.left=left;}
  L.am=m?.am;const still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION,h=authoredBodyHeight(u),f=authoredFacing(u);
  if(floor&&u.hp>0&&S.note)for(let i=0;i<(Number(m?.am)||0);i++){
   const a=(118+i*20.5)*Math.PI/180,r=h*(.60+.03*(i%2)),bob=still?0:Math.sin(time/520+i*1.3)*h*.016;
   authoredButterfly(ctx,def,S.note,still?0:time+i*137,{x:u.x+f*(Math.cos(a)*r-.04*h),y:u.y-h*.56-Math.sin(a)*r+bob},h*(Number(S.noteScale)||.17),f<0);
  }
  if(!L.left&&!L.gone)continue;
  const p=authoredStringPose(L,time);if(p.a<=.01&&!(L.at&&time-L.at<900))continue;
  const F=authoredFoeField(u),c=def.clips[floor?S.vfx:S.cut];if(!F||!c)continue;
  const H=F.h+h*(Number(S.pad)||1.25),W=F.w+h*2.3,sx=W/c.cellW,sy=H/c.cellH,y=F.y-h*.42;
  ctx.save();ctx.translate(F.x,y);
  if(floor){
   const n=c.frames,fr=still?0:Math.floor(time/(c.frameMs||70))%n,shake=still?0:Math.sin(time*.09)*p.glow*h*.03;
   ctx.translate(-f*W*.5*p.coil,shake);ctx.scale(1-p.coil*.92,1);ctx.scale(sx,sy);
   authoredSprite(ctx,def,S.vfx,fr,0,0,1,f<0,{alpha:p.a*((Number(S.alpha)||.5)+(1-(Number(S.alpha)||.5))*p.glow)});
  }else if(L.at){
   const t=(time-L.at)*Math.min(2,Math.max(1,Number(authoredSpeed())||1)),fr=Math.floor(t/(c.frameMs||60));if(fr>=0&&fr<c.frames){ctx.scale(sx,sy);authoredSprite(ctx,def,S.cut,fr,0,0,1,f<0,{alpha:Number(S.cutAlpha)||.95});}
  }
  ctx.restore();
 }
}
// perch.floor (Kỳ Nương's chess pieces)"""),
])
