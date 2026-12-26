import re
P='@REPO@/src/domain/combat/splus-mechanics.mjs'; s=open(P,encoding='utf8').read()
def once(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
m=re.search(r'^(  const AUTHORED_KITS=\{.*)\};$',s,re.M); s=s.replace(m.group(0),m.group(1)+',huyen_cam:{basic:{hits:2,area:true},ultimate:{hits:3,area:true}}};')
once("  const AUTHORED_HIT={\n","""  // Huyền Cầm Vô Mục (Kim SSR, hỗ trợ, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic / echo   % Công của làn âm lên địch đối diện, và của tiếng vọng bật sang địch đứng gần nhất.
  //   notes          nội tại: số [Âm] để dây đàn tự ngân; mỗi lượt của một người trong đội (kể cả nhạc sư) là một [Âm].
  //   ring / ringRage  dây tự ngân: % Công lên mỗi địch, và nộ cho người góp [Âm] cuối.
  //   ult            ba nhịp trầm, bổng, dứt của tuyệt kỹ, % Công lên MỖI địch. Cộng lại 100%.
  //   strings / string  [Dây Căng] để lại sau tuyệt kỹ: số lần dây chém và % Công mỗi lần lên mỗi địch.
  // ult + strings × string = 200% lên mỗi địch, bằng một tuyệt kỹ toàn đội (luật cân bằng của chủ dự án).
  const HUYEN_CAM={basic:.80,echo:.30,notes:7,ring:.25,ringRage:15,ult:[.25,.25,.50],strings:5,string:.20};
  const huyenCamOf=u=>u.splus.memory.huyenCam??={am:0,day:0};
  /** Every living foe takes `multiplier` × ATK from the strings: no counter, no life steal, never missed. */
  function huyenCamCut(hero,multiplier,type){for(const t of foes(hero)){if(!alive(t))continue;emit(type,hero,t,{});damage(hero,t,{multiplier,action:'ultimate',type:'elemental',secondary:true,noTriggers:true});}}
  /** Someone in the team has just finished an action: the tight strings answer a teammate, then the count goes up by one. */
  function huyenCamHear(actor){
    if(!alive(actor))return;
    for(const hero of holders(actor,'huyen_cam')){
      if(!foes(hero).length)return;const m=huyenCamOf(hero);
      if(hero!==actor&&m.day>0){m.day--;emit('huyenCamRung',actor,hero,{left:m.day});huyenCamCut(hero,HUYEN_CAM.string,'huyenCamDay');}
      if(++m.am<HUYEN_CAM.notes)continue;
      m.am=0;emit('huyenCamNgan',actor,hero,{});huyenCamCut(hero,HUYEN_CAM.ring,'huyenCamVong');energy(hero,actor,HUYEN_CAM.ringRage,'huyen-cam');
    }
  }
  const AUTHORED_HIT={
""")
once("    // Hậu Thổ Địa Mẫu (scaffold): default rule","""    // Huyền Cầm Vô Mục: Nhất Huyền Điểm Phách + Thất Âm Tỏa Trận (số liệu ở HUYEN_CAM phía trên). Test: tests/huyen-cam.test.mjs.
    huyen_cam(actor,target,cast,index){
      if(cast.kind==='ultimate'){damage(actor,target,{multiplier:HUYEN_CAM.ult[index],action:'ultimate',type:'elemental'});return;}
      if(cast.targets[index]===target.id)damage(actor,target,{multiplier:index?HUYEN_CAM.echo:HUYEN_CAM.basic,action:'basic',type:'elemental'});
    },
    // Hậu Thổ Địa Mẫu (scaffold): default rule""")
once("if(!options.forceHit&&rng('splus.hit')>=accuracy)","if(!options.forceHit&&!(key(source)==='huyen_cam'&&passive(source))&&rng('splus.hit')>=accuracy)")
once("if(cast.kyNuong)kyNuongClose(actor,cast);","if(cast.kyNuong)kyNuongClose(actor,cast);if(cast.kind==='ultimate'&&key(actor)==='huyen_cam')huyenCamOf(actor).day=HUYEN_CAM.strings;")
once("    if(!passive(actor))return;\n    if(key(actor)==='bach_dien'&&action!=='basic')swapBachDienMask(actor);\n","    if(passive(actor)&&key(actor)==='bach_dien'&&action!=='basic')swapBachDienMask(actor);\n    huyenCamHear(actor);\n")
once("    syncZones();emit('turnStart',actor,actor);\n","    if(actor.splus.memory.huyenCam)actor.splus.memory.huyenCam.day=0; // Huyền Cầm: the strings stay tight until his own next turn\n    syncZones();emit('turnStart',actor,actor);\n")
once("      if(k==='khiet_dan'){const lane","      // Huyền Cầm: địch đối diện, rồi tiếng vọng bật sang địch đứng gần kẻ đó nhất.\n      if(k==='huyen_cam'){const echo=oppositeTarget&&enemies.filter(t=>t!==oppositeTarget).sort((a,b)=>near(oppositeTarget,a)-near(oppositeTarget,b)||bySlot(a,b))[0];return [oppositeTarget,echo].filter(Boolean);}\n      if(k==='khiet_dan'){const lane")
once("    const hoaAn=Math.min(3,n(target.splus.memory.hoaAn));\n","    const cam=target.splus.memory.huyenCam;\n    if(cam?.am>0)entries.unshift({id:'amPhach',type:'amPhach',iconId:'amPhach',name:'Âm',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:cam.am,maxStacks:HUYEN_CAM.notes,charges:null,remainingRounds:null});\n    if(cam?.day>0)entries.unshift({id:'dayCang',type:'dayCang',iconId:'dayCang',name:'Dây Căng',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:cam.day,maxStacks:HUYEN_CAM.strings,charges:null,remainingRounds:null});\n    const hoaAn=Math.min(3,n(target.splus.memory.hoaAn));\n")
once("finishAuthoredCast,nextAuthoredFollowUp,","finishAuthoredCast,heardAction:id=>huyenCamHear(unit(id)),nextAuthoredFollowUp,")
open(P,'w',encoding='utf8').write(s)
P='@REPO@/src/domain/hero/splus-status.mjs'; s=open(P,encoding='utf8').read(); once("tinhMong:'Tỉnh Mộng',","tinhMong:'Tỉnh Mộng',amPhach:'Âm',dayCang:'Dây Căng',"); open(P,'w',encoding='utf8').write(s)
P='@REPO@/battle.html'; s=open(P,encoding='utf8').read()
once("""    updateTurnOrder();
    updateActorHud(null);
    if (battleHasWinner() && !await waitForDefeatExit(battleId)) return;""","""    updateTurnOrder();
    updateActorHud(null);
    if(splusCombat())splusCombat().heardAction?.(actor.id); // Huyền Cầm hears the four heroes that act outside the S+ engine too
    if (battleHasWinner() && !await waitForDefeatExit(battleId)) return;"""); open(P,'w',encoding='utf8').write(s)
