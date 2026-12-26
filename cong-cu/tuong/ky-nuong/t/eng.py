import re
P='@REPO@/src/domain/combat/splus-mechanics.mjs'; s=open(P,encoding='utf8').read()
def once(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
once("const events=[],zones=[];let round=1","const events=[],zones=[],pieces=[];let round=1")
once("'cooldownDelay','actionSlow','huyetAn']);","'cooldownDelay','actionSlow','huyetAn','lechThe']);")
m=re.search(r'^(  const AUTHORED_KITS=\{.*)\};$',s,re.M); s=s.replace(m.group(0),m.group(1)+',ky_nuong:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}}};')
once("  const AUTHORED_HIT={\n","""  // Thiên Cục Kỳ Nương (Thủy SSR, pháp sư, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic       % Công của quân cờ búng ra.
  //   pieceMax / pieceTurns / pieceBonus   nội tại: số [Quân Cờ] tối đa trên bàn, số hiệp còn lại, % sát thương kẻ đứng trên ô đó chịu thêm.
  //   wave        tuyệt kỹ, % Công lên MỖI địch: hai quân rơi xuống đổi chỗ, rồi sông tràn. Cộng lại 100%.
  //   mate        chiếu tướng, % Công × số địch lúc ra chiêu, dồn vào địch còn % máu thấp nhất: ép góc, rồi chốt hạ. Cộng lại 100%.
  //   offBalance / offBalanceTurns   [Lệch Thế]: % sát thương chịu thêm và số hiệp.
  // Tổng = 200% × số địch, bằng một tuyệt kỹ toàn đội (luật cân bằng của chủ dự án).
  const KY_NUONG={basic:1,pieceMax:3,pieceTurns:3,pieceBonus:.10,wave:[.25,.75],mate:[.70,.30],offBalance:.15,offBalanceTurns:2};
  const pieceOn=u=>pieces.some(p=>p.team===u.team&&p.slot===u.slot&&p.expiresRound>round);
  /** [Quân Cờ] belongs to the square: whoever stands there wears the mark, whoever leaves drops it. */
  function syncPieces(){
    for(const target of units){
      const p=alive(target)&&pieces.find(p=>p.team===target.team&&p.slot===target.slot&&p.expiresRound>round);
      remove(target,s=>s.type==='quanCo'&&(!p||s.sourceId!==p.sourceId||s.expiresRound!==p.expiresRound),'left-zone');
      if(p&&!has(target,'quanCo')){const s=addStatus(p.sourceId,target,{type:'quanCo',power:KY_NUONG.pieceBonus,turns:KY_NUONG.pieceTurns,polarity:'debuff',iconId:'quanCo'});if(s)s.expiresRound=p.expiresRound;}
    }
  }
  function placePiece(actor,target){
    const old=pieces.findIndex(p=>p.team===target.team&&p.slot===target.slot);if(old>=0)pieces.splice(old,1);
    pieces.push({team:target.team,slot:target.slot,sourceId:actor.id,expiresRound:round+KY_NUONG.pieceTurns});
    const mine=pieces.filter(p=>p.sourceId===actor.id);if(mine.length>KY_NUONG.pieceMax)pieces.splice(pieces.indexOf(mine[0]),1);
    syncPieces();
  }
  /** Who the ultimate moves: the back-row foe with the most ATK and the front-row foe with the most max HP. `swap` is false when either is held in place. */
  function kyNuongPlan(targetIds){
    const list=targetIds.map(unit).filter(alive),rear=strongest(back(list))[0],lead=tankiest(front(list))[0],swap=!!(rear&&lead&&canMove(rear)&&canMove(lead));
    return {rear:rear?.id||null,lead:lead?.id||null,swap,foes:list.length,from:rear?rear.slot:null,to:lead?lead.slot:null,prey:null};
  }
  function kyNuongPrey(cast){const g=cast.kyNuong;if(!alive(unit(g.prey)))g.prey=weakest(cast.targets.map(unit).filter(alive))[0]?.id||null;return g.prey;}
  function kyNuongClose(actor,cast){
    const g=cast.kyNuong,top=strongest(cast.targets.map(unit).filter(alive))[0];
    for(const t of g.swap?[unit(g.rear),unit(g.lead)]:[top])if(alive(t))buff(actor,t,'lechThe',KY_NUONG.offBalance,KY_NUONG.offBalanceTurns,{polarity:'debuff',iconId:'lechThe'});
  }
  const AUTHORED_HIT={
""")
once("    // Hậu Thổ Địa Mẫu (scaffold): default rule","""    // Thiên Cục Kỳ Nương: Lạc Tử Định Vị + Thiên Cục Chiếu Tướng (số liệu ở KY_NUONG phía trên). Test: tests/ky-nuong.test.mjs.
    ky_nuong(actor,target,cast,index){
      if(cast.kind==='basic'){
        damage(actor,target,{multiplier:KY_NUONG.basic,action:'basic',type:'elemental'});
        if(passive(actor)&&target.team!==actor.team)placePiece(actor,target);
        return;
      }
      const g=cast.kyNuong;
      if(index===0&&g.swap&&!g.swapped){
        g.swapped=true;const rear=unit(g.rear),lead=unit(g.lead);
        if(canMove(rear)&&canMove(lead)&&rear.slot===g.from&&lead.slot===g.to){rear.slot=g.to;lead.slot=g.from;syncZones();emit('displacement',actor,rear,{from:g.from,to:g.to,swappedId:lead.id});}else g.swap=false;
      }
      if(index<2){damage(actor,target,{multiplier:KY_NUONG.wave[index],action:'ultimate',type:'elemental'});if(index===1){g.prey=null;kyNuongPrey(cast);}return;}
      if(target.id===kyNuongPrey(cast))damage(actor,target,{multiplier:KY_NUONG.mate[index-2]*g.foes,action:'ultimate',type:'elemental'});
    },
    // Hậu Thổ Địa Mẫu (scaffold): default rule""")
once("      amount*=1-clamp(tm.mitigation);\n      if(type==='elemental')amount*=1-clamp(power(target,'magicResist'));","      // Kỳ Nương: standing on a [Quân Cờ] square +10%, thrown off balance by the swap +15%.\n      if(source.team!==target.team)amount*=1+power(target,'quanCo')+power(target,'lechThe');\n      amount*=1-clamp(tm.mitigation);\n      if(type==='elemental')amount*=1-clamp(power(target,'magicResist'));")
once("        actor.splus.memory.authoredCast=cast;\n        if(settings.deferAuthored)return {ok:true,castId:cast.id,targetIds:cast.targets.slice(),","        actor.splus.memory.authoredCast=cast;\n        if(key(actor)==='ky_nuong'&&action==='ultimate')cast.kyNuong=kyNuongPlan(cast.targets);\n        if(settings.deferAuthored)return {ok:true,castId:cast.id,targetIds:cast.targets.slice(),...(cast.kyNuong?{board:{...cast.kyNuong}}:{}),")
once("if(cast.kind==='basic'&&key(actor)==='hoa_co')hoaCoStoke(actor);","if(cast.kind==='basic'&&key(actor)==='hoa_co')hoaCoStoke(actor);if(cast.kyNuong)kyNuongClose(actor,cast);")
once("  function syncZones(){\n","  function syncZones(){\n    if(pieces.length||units.some(u=>has(u,'quanCo')))syncPieces();\n")
once("if(zones[i].expiresRound<=round)zones.splice(i,1);syncZones();","if(zones[i].expiresRound<=round)zones.splice(i,1);for(let i=pieces.length-1;i>=0;i--)if(pieces[i].expiresRound<=round)pieces.splice(i,1);syncZones();")
once("      if(k==='co_nuong')return one(tankiest(enemyFront)[0]);\n","      if(k==='co_nuong')return one(tankiest(enemyFront)[0]);\n      // Kỳ Nương: địch hàng trước chưa đứng trên [Quân Cờ], ưu tiên ô đối diện.\n      if(k==='ky_nuong'){const open=enemyFront.filter(t=>!pieceOn(t));return one(opposite(actor,open.length?open:enemyFront));}\n")
once("tinhMong:'Tỉnh Mộng'})[s.type]","tinhMong:'Tỉnh Mộng',quanCo:'Quân Cờ',lechThe:'Lệch Thế'})[s.type]")
open(P,'w',encoding='utf8').write(s)
P='@REPO@/src/domain/hero/splus-status.mjs'; s=open(P,encoding='utf8').read(); once("tinhMong:'Tỉnh Mộng',","tinhMong:'Tỉnh Mộng',quanCo:'Quân Cờ',lechThe:'Lệch Thế',"); open(P,'w',encoding='utf8').write(s)
