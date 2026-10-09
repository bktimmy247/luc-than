import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
export function patchKyVanBattle(input,runtime,meta){
 if(input.includes('/* HV_KY_VAN_V1 */'))return input;
 let s=input;
 const once=(from,to)=>{if(s.split(from).length!==2)throw Error('Ky Van anchor missing/ambiguous: '+from.slice(0,90));s=s.replace(from,()=>to);};
 once('async function performSplusAction(actor, action, target) {','/* HV_KY_VAN_V1 */\nconst KY_VAN_META='+JSON.stringify(meta)+';\n'+runtime+'\nasync function performSplusAction(actor, action, target) {');
 once('  let fallbackPresentation=null;',`  const kyAction=isKyVan(actor)?await beginKyVanAction(actor,action,target,battleId):null;
  if(isKyVan(actor)&&!kyAction){if(state.battleId===battleId){state.locked=false;state.currentId=null;setStatus('Không tải được animation Kỷ Vân');void advanceTurn();}return;}
  let fallbackPresentation=null;`);
 once("  if(linhAction){\n    if(!await waitLinhDongMarker", "  if(kyAction){\n    if(!await waitKyVanMarker(kyAction,'release',battleId))return;\n    presentationTrace?.marker('release',{actionId:presentationId});\n    if(!await waitKyVanMarker(kyAction,'impact',battleId))return;\n  } else if(linhAction){\n    if(!await waitLinhDongMarker");
 once('  if(!linhAction&&!bachAction)triggerImpactPresentation(actor,target,action);','  if(!kyAction&&!linhAction&&!bachAction)triggerImpactPresentation(actor,target,action);');
 once("  if(linhAction){\n    if(!await waitLinhDongMarker(linhAction,'recovery:end',battleId))return;", "  if(kyAction){\n    if(!await waitKyVanMarker(kyAction,'recovery:end',battleId))return;\n    finishKyVanAction(kyAction);\n  } else if(linhAction){\n    if(!await waitLinhDongMarker(linhAction,'recovery:end',battleId))return;");
 once('function drawSplusToken(context, unit, time) {','function drawSplusToken(context, unit, time) {\n  if(isKyVan(unit))return drawKyVanHero(context,unit,time);');
 once('    drawBachDienFx(ctx,time);','    drawBachDienFx(ctx,time);\n    drawKyVanFx(ctx,time);');
 once('function splusReset(){','function splusReset(){\n  cancelKyVanActions();');
 once('  async function performAction(actor, action, target) {',"  async function performAction(actor, action, target) {\n    if(isKyVan(actor)&&action==='skill')action='basic';");
 once("const slots=typeof isLinhDong==='function'&&isLinhDong(actor)?", "const slots=isKyVan(actor)||typeof isLinhDong==='function'&&isLinhDong(actor)?");
 once('  const h=normalizeConfiguredHero(raw,index),kit=',"  if(raw&&/^(?:ky_van|ky-van)$/i.test(raw.sourceId||raw.id||''))raw={...raw,sourceId:'hero_splus_ky_van'};\n  const h=normalizeConfiguredHero(raw,index),kit=");
 once('    const authoredFallMs=isOngPho(unit)?', "    const authoredFallMs=isKyVan(unit)?KY_VAN_META.clips['fall-die'].durationMs:isOngPho(unit)?");
 once('function splusEvent(event) {', "function splusEvent(event) {\n  if(event.type==='damage'){const u=getUnit(event.targetId);if(isKyVan(u)&&u.hp>0){setUnitState(u,'hurt',KY_VAN_META.clips.hit.durationMs);kyVanImage('hit');}}\n  if(event.type==='death'){const u=getUnit(event.targetId);if(isKyVan(u))kyVanImage('fall-die');}");
 return s;
}
export function installKyVan(root){const out=join(root,'dist'),p=join(out,'battle.html');writeFileSync(p,patchKyVanBattle(readFileSync(p,'utf8'),readFileSync(join(root,'src/runtime/ky-van.js'),'utf8'),JSON.parse(readFileSync(join(root,'assets/characters/ky-van/runtime-meta.json'),'utf8'))));copyFileSync(join(root,'ky-van-test.html'),join(out,'ky-van-test.html'));}
