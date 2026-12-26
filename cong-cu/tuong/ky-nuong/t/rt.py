R='@REPO@/src/runtime/'
def ed(f,reps):
    s=open(R+f,encoding='utf8').read()
    for a,b in reps:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(R+f,'w',encoding='utf8').write(s)
ed('authored-hero.js',[
("if(spec.hitTargets==='spread')authoredSpreadSync(info,e,actor,0,true);","if(spec.hitTargets==='spread')authoredSpreadSync(info,e,actor,0,true);if(spec.swap&&cast.board)authoredBoardSwap(info,cast.board);"),
("   if(spec.hitTargets==='spread')authoredSpreadSync(info,e,actor,hit+1,false);\n","   if(spec.hitTargets==='spread')authoredSpreadSync(info,e,actor,hit+1,false);\n   if(spec.hitTargets==='prey')authoredPreySync(info,e,actor,hit);\n"),
("  if(info.scene)try{legacyUltScene.end(actor);}catch(_){}\n  if(authoredMotions","  if(info.scene)try{legacyUltScene.end(actor);}catch(_){}\n  if(info.board)authoredBoardRest(info);\n  if(authoredMotions"),
("// ---- hero.json battle.actions.ultimate.spearTube (Long Kỳ","""// hitTargets 'prey' + swap {from,lift} (Kỳ Nương, owner 26/12/2026): the engine names two foes that trade squares on hit 0 and,
// once hit 1 has landed, the weakest foe that takes every later hit. The two glide to each other's square from `from` to
// hits[0]; there the engine's own 'displacement' event puts them on their new squares for good. Writes unit.x/y only, so
// every renderer (legacy heroes too) shows it.
function authoredBoardSwap(info,board){
 const us=board.swap?[getUnit(board.rear),getUnit(board.lead)]:[];
 info.board={board,done:!board.swap||us.some(u=>!u),us:us.filter(Boolean),at:us.filter(Boolean).map(u=>({x:u.homeAnchor?.x??u.x,y:u.homeAnchor?.y??u.y}))};
}
/** Where rider `i` stands at `age` (pure, tests call it): the rear foe leaps over, the front foe is pulled along the floor. */
function authoredBoardAt(at,i,k,lift){
 const a=at[i],b=at[1-i],e=k*k*(3-2*k),arc=Math.sin(Math.PI*e);
 return {x:a.x+(b.x-a.x)*e,ground:a.y+(b.y-a.y)*e,y:a.y+(b.y-a.y)*e-(i?.12:1)*lift*arc};
}
function authoredBoardStep(info,age){
 const B=info.board,S=info.spec.swap,h=info.spec.hits[0];if(!B||B.done||age<S.from||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))return;
 const k=Math.min(1,(age-S.from)/Math.max(1,h-S.from)),still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
 B.us.forEach((u,i)=>{const q=authoredBoardAt(B.at,i,k,still?0:(Number(S.lift)||0)*authoredBodyHeight(u));u.x=q.x;u.y=q.y;u.baseY=q.ground;});
}
function authoredBoardRest(info){
 const B=info.board;if(B.done)return;B.done=true;
 if(state.battleId===info.battleId)for(const u of B.us){const p=u.homeAnchor;if(p){u.x=p.x;u.y=p.y;u.baseX=p.x;u.baseY=p.y;}}
}
function authoredPreySync(info,e,actor,hit){
 if(hit===0&&info.board)authoredBoardRest(info);
 if(hit!==1)return;
 const id=e.unit?.(actor.id)?.splus?.memory?.authoredCast?.kyNuong?.prey||null;
 for(let j=2;j<info.plan.length;j++)info.plan[j]={targets:id?[id]:[],index:j};
 const u=id&&getUnit(id);if(info.acting&&u){info.acting.preyId=id;info.acting.prey={x:u.homeAnchor?.x??u.x,y:u.homeAnchor?.y??u.y};}
}
// ---- hero.json battle.actions.ultimate.spearTube (Long Kỳ"""),
(" if(typeof drawAuthoredSceneUnder==='function')drawAuthoredSceneUnder(ctx,time);\n for(const info of authoredActions){\n",""" if(typeof drawAuthoredSceneUnder==='function')drawAuthoredSceneUnder(ctx,time);
 for(const info of authoredActions)if(info.board&&info.start&&info.battleId===state.battleId)authoredBoardStep(info,info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed);
 for(const info of authoredActions){
"""),
("function drawAuthoredCinematic(ctx,time){\n","function drawAuthoredCinematic(ctx,time){\n if(typeof drawAuthoredPerches==='function')drawAuthoredPerches(ctx,time,true);\n"),
("/** Butterflies sitting on shoulders. Resting wings","// perch.floor (Kỳ Nương's chess pieces): the clip lies on the unit's square, under every hero, and does not follow a lunge.\n/** Butterflies sitting on shoulders. Resting wings"),
("function drawAuthoredPerches(ctx,time){","function drawAuthoredPerches(ctx,time,floor){"),
("if(!P||P.status!==s.type)continue;","if(!P||P.status!==s.type||!!P.floor!==!!floor)continue;"),
("   const h=authoredBodyHeight(u),k=typeof authoredFeelKnock==='function'?authoredFeelKnock(u,time):null,at=authoredSpot(u,P.at||[-.2,.8]);\n","   if(floor){const h=authoredBodyHeight(u),o=u.homeAnchor||u;authoredButterfly(ctx,def,P.vfx,time+u.slot*173,{x:o.x,y:o.y+(Number(P.dy)||0)*h},h*(Number(P.scale)||.5),false,null,Number(P.slow)||1);break;}\n   const h=authoredBodyHeight(u),k=typeof authoredFeelKnock==='function'?authoredFeelKnock(u,time):null,at=authoredSpot(u,P.at||[-.2,.8]);\n"),
])
ed('ult-acting.js',[
("//   cam, shakes, grades: camera keys, canvas shake, colour washes (never white)\n","""//   cam, shakes, grades: camera keys, canvas shake, colour washes (never white)
//   preyTrack / words (Kỳ Nương): the throw of the one foe the later hits single out (hitTargets 'prey'), and brush words
//            [{at,ms,text:[line,...],ref,dx,dy,s,col,edge}] stamped over the field, nobody says them
"""),
("anchored to an empty slot is not drawn.","anchored to an empty slot is not drawn; 'prey' is that singled-out foe, 'rider0'/'rider1' the two foes trading squares (live)."),
("  if(ref==='stage')return {o:p.stage,kx:1,ky:1};\n","  if(ref==='stage')return {o:p.stage,kx:1,ky:1};\n  if(ref==='prey')return {o:p.prey||p.foes,kx:1,ky:1};\n  if(ref==='rider0'||ref==='rider1')return {o:p.riders?.()[Number(ref[5])]||p.foes,kx:1,ky:1};\n"),
(" const missing=(p,ref)=>typeof ref==='string'&&/^foe\\d$/.test(ref)&&!p.foe[Number(ref.slice(3))];"," const missing=(p,ref)=>ref==='prey'?!p.prey:ref==='rider0'||ref==='rider1'?!p.riders?.().length:typeof ref==='string'&&/^foe\\d$/.test(ref)&&!p.foe[Number(ref.slice(3))];"),
("  const burn=st.vtint&&track(","  const w=st.preyTrack&&u.id===p.preyId&&track(st.preyTrack,ageOf(i,time),TRACK);\n  if(w){o.dx+=w.dx*h*p.f;o.dy+=w.dy*h;o.rot=(o.rot||0)+w.rot*p.f;squash(w.sx,w.sy);}\n  const burn=st.vtint&&track("),
(" /** One layer of the stage: 'floor' under every hero",""" /** Brush words stamped over the field: each line drops in a little larger than it lands, holds, then thins out. */
 function drawWords(ctx,p,W,age){
  const t=age-W.at;if(t<0||t>=W.ms||missing(p,W.ref))return;const o=authoredActingPoint(p,W.ref,W.dx,W.dy,false),H=authoredActingH(p,W.ref),S=(W.s||.8)*H,out=clamp((W.ms-t)/(W.out||260),0,1);
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.font=`400 ${S}px "HV Brush", "Times New Roman", Georgia, serif`;
  let x=o.x;if(p.crop){const half=Math.max(...W.text.map(q=>ctx.measureText(q).width))/2+S*.12;x=clamp(x,p.crop.left+half,p.crop.right-half);}
  W.text.forEach((line,n)=>{const k=clamp((t-n*(W.gap??130))/150,0,1);if(k<=0)return;const z=1+(1-k)*(1-k)*.9+(1-out)*.06;
   ctx.save();ctx.translate(x,o.y+(n-(W.text.length-1)/2)*S*1.02);ctx.scale(z,z);ctx.globalAlpha*=k*out;
   ctx.lineWidth=S*.17;ctx.strokeStyle=W.edge||'rgba(6,20,40,.9)';ctx.strokeText(line,0,0);
   const g=ctx.createLinearGradient(0,-S*.45,0,S*.45);(W.col||['#ffe39a','#f0b23c','#b8701a']).forEach((c,i,a)=>g.addColorStop(i/Math.max(1,a.length-1),c));
   ctx.lineWidth=S*.035;ctx.strokeStyle=g;ctx.strokeText(line,0,0);ctx.fillStyle=g;ctx.fillText(line,0,0);ctx.restore();});
  ctx.restore();
 }
 /** One layer of the stage: 'floor' under every hero"""),
("  (st.parts||[]).forEach((P,k)=>{if(on(P,'over'))drawParts(ctx,p,def,P,age,k);});\n }","  (st.parts||[]).forEach((P,k)=>{if(on(P,'over'))drawParts(ctx,p,def,P,age,k);});\n  if(z==='over')for(const W of st.words||[])drawWords(ctx,p,W,age);\n }"),
])
