R='@REPO@/src/runtime/'
def ed(f,reps):
    s=open(R+f,encoding='utf8').read()
    for a,b in reps:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(R+f,'w',encoding='utf8').write(s)
ed('authored-hero.js',[
("""function authoredBoardStep(info,age){
 const B=info.board,S=info.spec.swap,h=info.spec.hits[0];if(!B||B.done||age<S.from||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))return;
 const k=Math.min(1,(age-S.from)/Math.max(1,h-S.from)),still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
 B.us.forEach((u,i)=>{const q=authoredBoardAt(B.at,i,k,still?0:(Number(S.lift)||0)*authoredBodyHeight(u));u.x=q.x;u.y=q.y;u.baseY=q.ground;});
}
""","""// spec.corner {from,to,back,end,dx,dy}: the singled-out foe is dragged to a spot of the enemy half, held there for the last
// hits and let go. The spot is an 'acting' point of anchor 'foes'.
function authoredBoardStep(info,age){
 const B=info.board,S=info.spec.swap,C=info.spec.corner,h=info.spec.hits[0];if(!B||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))return;
 const still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION,ease=v=>{const k=Math.max(0,Math.min(1,v));return k*k*(3-2*k);};
 if(!B.done&&age>=S.from)B.us.forEach((u,i)=>{const q=authoredBoardWhere(info,i,age);u.x=q.x;u.y=q.y;u.baseY=q.ground;});
 const u=C&&!still&&info.acting?.prey&&getUnit(info.acting.preyId);if(!u||age<C.from||B.freed)return;
 const p=info.acting.prey,o=authoredActingPoint(info.acting,'foes',C.dx,C.dy,false),k=ease((age-C.from)/(C.to-C.from))*(1-ease((age-C.back)/(C.end-C.back)));
 if(age>=C.end){B.freed=true;u.x=p.x;u.y=p.y;return;}
 u.x=p.x+(o.x-p.x)*k;u.y=p.y+(o.y-p.y)*k;
}
function authoredBoardWhere(info,i,age){
 const S=info.spec.swap,h=info.spec.hits[0],u=info.board.us[i],still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
 return authoredBoardAt(info.board.at,i,Math.max(0,Math.min(1,(age-S.from)/Math.max(1,h-S.from))),still?0:(Number(S.lift)||0)*authoredBodyHeight(u));
}
"""),
("""function authoredBoardRest(info){
 const B=info.board;if(B.done)return;""","""function authoredBoardRest(info,all){
 const B=info.board,v=all&&!B.freed&&info.acting?.prey&&getUnit(info.acting.preyId);if(v&&state.battleId===info.battleId){B.freed=true;v.x=v.homeAnchor?.x??v.x;v.y=v.homeAnchor?.y??v.y;}
 if(B.done)return;"""),
("  if(info.board)authoredBoardRest(info);\n  if(authoredMotions","  if(info.board)authoredBoardRest(info,true);\n  if(authoredMotions"),
("info.acting.riders=()=>info.board.us;}","info.acting.riderAt=(i,at)=>authoredBoardWhere(info,i,at);}"),
])
ed('ult-acting.js',[
("return {o:p.riders?.()[Number(ref[5])]||p.foes,kx:1,ky:1};","return {o:p.riderAt?.(Number(ref[5]),p.at??ageOf(current(),stamp))||p.foes,kx:1,ky:1};"),
("?!p.riders?.().length:","?!p.riderAt:"),
("   if(P.until!=null&&t>P.until)return;const q=authoredActingPose(p,P.keys,t);","   if(P.until!=null&&t>P.until)return;p.at=t;const q=authoredActingPose(p,P.keys,t);p.at=null;"),
("   else o=authoredActingPoint(p,P.ref||'target',ox,oy,false);","   else{p.at=P.at+born;o=authoredActingPoint(p,P.ref||'target',ox,oy,false);p.at=null;}"),
("   const q=authoredActingPose(p,keys,t0+(t1-t0)*i/N);if(!q)continue;\n","   p.at=t0+(t1-t0)*i/N;const q=authoredActingPose(p,keys,p.at);p.at=null;if(!q)continue;\n"),
("const keys=R.keys||p.st.keys,ms=R.ms||200,","if(R.keys&&missing(p,R.keys[0].ref))return;const keys=R.keys||p.st.keys,ms=R.ms||200,"),
])
