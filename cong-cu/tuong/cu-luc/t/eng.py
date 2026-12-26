P='/home/claude/luc-than/src/domain/combat/splus-mechanics.mjs'; s=open(P,encoding='utf8').read()
import re
def once(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
m=re.search(r'^(  const AUTHORED_KITS=\{.*)\};$',s,re.M); s=s.replace(m.group(0),m.group(1)+',cu_luc:{basic:{hits:1,area:true},ultimate:{hits:4,area:true}}};')
once("  const AUTHORED_HIT={\n","""  // Cự Lực Đô Vật (Thổ SSR, đột kích, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic / solo      % Công lên mỗi kẻ khi quăng người vào người; chỉ còn một địch thì quật tại chỗ.
  //   heft / heftCap    kẻ bị đập nhận thêm chừng này máu tối đa của kẻ bị quăng, trần tính theo % Công.
  //   offBalance(Turns) kẻ bị ông dùng làm vũ khí mang [Lệch Thế] (trạng thái dùng chung với Kỳ Nương).
  //   resist            kháng khống chế; ông cũng không bị dời khỏi ô (canMove).
  //   ult               ba vòng quét rồi cú rơi chồng, tổng 200% Công mỗi địch; armor(Turns) giảm Giáp sau cú cuối.
  const CU_LUC={basic:.65,solo:1.30,heft:.03,heftCap:.60,offBalance:.15,offBalanceTurns:1,resist:.30,ult:[.30,.30,.30,1.10],armor:.20,armorTurns:2};
  const cuLucTrip=(actor,target)=>{if(alive(target)&&passive(actor))buff(actor,target,'lechThe',CU_LUC.offBalance,CU_LUC.offBalanceTurns,{polarity:'debuff',iconId:'lechThe'});};
  const AUTHORED_HIT={
""")
once("    // Hậu Thổ Địa Mẫu (scaffold): default rule","""    // Cự Lực Đô Vật: Quăng Người Như Quăng Bị + Cả Sới Cùng Bay (số liệu ở CU_LUC phía trên). Test: tests/cu-luc.test.mjs.
    // cast.targets[0] luôn là kẻ bị ông túm làm vũ khí.
    cu_luc(actor,target,cast,index){
      const weapon=cast.targets[0]===target.id;
      if(cast.kind==='ultimate'){
        damage(actor,target,{multiplier:CU_LUC.ult[index],action:'ultimate',type:'physical'});
        if(index===cast.hits-1&&alive(target)){buff(actor,target,'armorDown',CU_LUC.armor,CU_LUC.armorTurns);if(weapon)cuLucTrip(actor,target);}
        return;
      }
      if(cast.targets.length<2){damage(actor,target,{multiplier:CU_LUC.solo,action:'basic',type:'physical'});cuLucTrip(actor,target);return;}
      if(weapon){damage(actor,target,{multiplier:CU_LUC.basic,action:'basic',type:'physical'});cuLucTrip(actor,target);return;}
      const heft=Math.min(CU_LUC.heftCap,n(unit(cast.targets[0])?.maxHp)*CU_LUC.heft/Math.max(1,stat(actor,'atk')));
      damage(actor,target,{multiplier:CU_LUC.basic+heft,action:'basic',type:'physical'});
    },
    // Hậu Thổ Địa Mẫu (scaffold): default rule""")
once("      if(key(u)==='nguyet_diep')m.resist+=0.3;\n","      if(key(u)==='nguyet_diep')m.resist+=0.3;\n      if(key(u)==='cu_luc')m.resist+=CU_LUC.resist;\n")
once("function canMove(targetId) {const u=unit(targetId);return alive(u)&&","function canMove(targetId) {const u=unit(targetId);return alive(u)&&!(key(u)==='cu_luc'&&passive(u))&&")
once("      if(k==='co_nuong')return one(tankiest(enemyFront)[0]);\n","""      if(k==='co_nuong')return one(tankiest(enemyFront)[0]);
      // Cự Lực: túm địch hàng trước đối diện, ném vào địch hàng sau đứng gần kẻ đó nhất (không còn hàng sau thì kẻ gần nhất).
      if(k==='cu_luc'){const grab=opposite(actor,enemyFront),rest=enemies.filter(t=>t!==grab),behind=back(rest);return [grab,(behind.length?behind:rest).sort((a,b)=>near(grab,a)-near(grab,b)||bySlot(a,b))[0]].filter(Boolean);}
""")
once("    if(k==='huyet_anh'){const marked=","    // Cự Lực: kẻ nhiều máu nhất đứng đầu danh sách, đó là kẻ bị túm chân quay chong chóng và rơi xuống sau cùng.\n    if(k==='cu_luc')return enemies.slice().sort((a,b)=>b.hp-a.hp||bySlot(a,b));\n    if(k==='huyet_anh'){const marked=")
open(P,'w',encoding='utf8').write(s)
