import re
P='@REPO@/src/domain/combat/splus-mechanics.mjs'; s=open(P,encoding='utf8').read()
def once(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
m=re.search(r'^(  const AUTHORED_KITS=\{.*)\};$',s,re.M); s=s.replace(m.group(0),m.group(1)+',tuyet_vo_ngan:{basic:{hits:1,area:false},ultimate:{hits:4,area:false}}};')
once("'huyetAn','lechThe']);","'huyetAn','lechThe','vetTuyet']);")
once("  const AUTHORED_HIT={\n","""  // Tuyết Vô Ngân (Thủy SSR, sát thủ, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic      % Công gây ngay khi lướt qua.
  //   mark / markMax / markTurns   nội tại [Vết Tuyết]: % Công mỗi vết gây ra lúc mở, số vết tối đa (đủ thì mở ngay), số hiệp giữ (có vết mới thì tính lại).
  //   chain      từ 2 vết mở cùng lúc trở lên, mỗi vết mạnh thêm ngần này.
  //   ultShares / ultFloor   ba vệt lao xuyên rồi cú tuyết mở, chia theo tỉ lệ; tổng 200% Công × số địch còn sống, sàn ultFloor (soloUltPower).
  // Vết mở khi địch dùng xong tuyệt kỹ, khi đủ vết, khi hết hiệp, hoặc cùng cú cuối tuyệt kỹ của hắn. Hắn gục thì vết vẫn còn.
  const TUYET={basic:.40,mark:.90,markMax:3,markTurns:2,chain:.15,ultShares:[15,15,15,55],ultFloor:2.8};
  const tuyetMarks=(target,source)=>statuses(target).filter(s=>s.type==='vetTuyet'&&(!source||s.sourceId===source.id));
  const tuyetCount=(actor,target)=>n(tuyetMarks(target,actor)[0]?.stacks);
  function tuyetBurst(source,target,count){
    if(!source||!(count>0)||!alive(target))return;
    emit('tuyetKhai',source,target,{stacks:count});
    for(let i=0;i<count&&alive(target);i++)damage(source,target,{multiplier:TUYET.mark*(count>1?1+TUYET.chain:1),action:'passive',type:'elemental',secondary:true,noTriggers:true,forceHit:true});
  }
  /** Every [Vết Tuyết] on `target` (or only those of `source`) opens at once. */
  function tuyetOpen(target,source){for(const s of alive(target)?tuyetMarks(target,source):[]){const from=unit(s.sourceId),count=n(s.stacks,1);remove(target,x=>x===s,'detonate');tuyetBurst(from,target,count);}}
  function tuyetMark(actor,target){
    if(!alive(target)||!passive(actor))return;
    buff(actor,target,'vetTuyet',0,TUYET.markTurns,{stack:true,maxStacks:TUYET.markMax,polarity:'debuff',iconId:'vetTuyet'});
    if(tuyetCount(actor,target)>=TUYET.markMax)tuyetOpen(target,actor);
  }
  const AUTHORED_HIT={
""")
once("    // Hậu Thổ Địa Mẫu (scaffold): default rule","""    // Tuyết Vô Ngân: Nhất Bộ Vô Ngân + Nhất Thiểm Khai Tuyết (số liệu ở TUYET phía trên). Test: tests/tuyet-vo-ngan.test.mjs.
    tuyet_vo_ngan(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:TUYET.basic,action:'basic',type:'elemental'});tuyetMark(actor,target);return;}
      // Số địch chốt ở nhát đầu.
      if(cast.tuyetPower==null)cast.tuyetPower=soloUltPower(actor,TUYET.ultFloor);
      damage(actor,target,{multiplier:cast.tuyetPower*TUYET.ultShares[index]/TUYET.ultShares.reduce((a,b)=>a+b,0),action:'ultimate',type:'elemental'});
      if(index===cast.hits-1)tuyetOpen(target,actor);
    },
    // Hậu Thổ Địa Mẫu (scaffold): default rule""")
once("      emit('statusRemove',unit(s.sourceId),target,{effect:s.type,reason,iconId:s.iconId});\n","      emit('statusRemove',unit(s.sourceId),target,{effect:s.type,reason,iconId:s.iconId});\n      if(s.type==='vetTuyet'&&reason==='expired')tuyetBurst(unit(s.sourceId),target,n(s.stacks,1)); // Tuyết Vô Ngân: the cuts open when their time is up\n")
once("    huyenCamHear(actor);\n  }\n","    huyenCamHear(actor);\n    if(action==='ultimate'&&!options.staged)tuyetOpen(actor); // Tuyết Vô Ngân: a foe that has just spent its ultimate feels the cuts (a staged battle calls afterUltimate once it is back in its place)\n  }\n")
once("      if(k==='huyet_anh')return one(weakestBack(enemies));\n","      if(k==='huyet_anh')return one(weakestBack(enemies));\n      // Tuyết Vô Ngân: kẻ đang mang nhiều [Vết Tuyết] nhất, rồi tới kẻ có Công cao nhất.\n      if(k==='tuyet_vo_ngan')return one(strongest(enemies).sort((a,b)=>tuyetCount(actor,b)-tuyetCount(actor,a))[0]);\n")
once("    if(k==='huyet_anh'){const marked=","    // Tuyết Vô Ngân: kẻ mang nhiều [Vết Tuyết] nhất, không ai mang thì % máu thấp nhất.\n    if(k==='tuyet_vo_ngan')return one(weakest(enemies).sort((a,b)=>tuyetCount(actor,b)-tuyetCount(actor,a))[0]);\n    if(k==='huyet_anh'){const marked=")
once("quanCo:'Quân Cờ',lechThe:'Lệch Thế'})[s.type]","quanCo:'Quân Cờ',lechThe:'Lệch Thế',vetTuyet:'Vết Tuyết'})[s.type]")
once("finishAuthoredCast,heardAction:","finishAuthoredCast,afterUltimate:id=>tuyetOpen(unit(id)),heardAction:")
open(P,'w',encoding='utf8').write(s)
P='@REPO@/src/domain/hero/splus-status.mjs'; s=open(P,encoding='utf8').read(); once("lechThe:'Lệch Thế',","lechThe:'Lệch Thế',vetTuyet:'Vết Tuyết',"); open(P,'w',encoding='utf8').write(s)
# battle.html: thêm dòng afterUltimate ngay sau dòng heardAction (đã làm tay sau khi ghép main 670)
