import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

// Battle-only body correction. This patch runs last because custom renderer
// owners are installed at different points in the static build.
export function patchCustomAlphaRuntime(source, table) {
  let s=source;
  function once(before,after,label){
    const n=s.split(before).length-1;
    if(n!==1)throw Error(`CUSTOM_ALPHA_ANCHOR ${label}: ${n}`);
    s=s.replace(before,()=>after);
  }
  const stamp='/* CUSTOM_ALPHA_RUNTIME_V1 */';
  if(s.includes(stamp))return s;
  once('function drawDinhLoiHero(context,unit,time){',`${stamp}\nconst CUSTOM_ALPHA=${JSON.stringify(table)};\nfunction drawDinhLoiHero(context,unit,time){`,'table');
  once('context.save();context.shadowColor="rgba(217,174,94,.30)";',
       'context.save();{const f=CUSTOM_ALPHA["dinh-loi"][key];context.translate(0,42);context.scale(f,f);context.translate(0,-42);}context.shadowColor="rgba(217,174,94,.30)";','dinh-loi');
  once("context.save();context.shadowColor='rgba(120,150,210,.32)';",
       "context.save();{const f=CUSTOM_ALPHA['linh-dong'][key];context.translate(0,64);context.scale(f,f);context.translate(0,-64);}context.shadowColor='rgba(120,150,210,.32)';",'linh-dong');
  once('context.save();context.shadowColor="rgba(133,103,55,.34)";',
       'context.save();{const f=CUSTOM_ALPHA["luc-anh"][key],b=lucAnhDisplayBaseline(key);context.translate(0,b);context.scale(f,f);context.translate(0,-b);}context.shadowColor="rgba(133,103,55,.34)";','luc-anh');
  once('    context.save();\n    context.shadowColor = "rgba(246,203,112,.28)";',
       '    context.save();\n    {const k=defeated?"fall":hurt?"hit":skill1?"skill1":ultimate?"ultimate":attacking?"attack":"idle",f=CUSTOM_ALPHA["ong-pho"][k];context.translate(0,42);context.scale(f,f);context.translate(0,-42);}\n    context.shadowColor = "rgba(246,203,112,.28)";','ong-pho');
  once('function drawThayMoAuthoredCell(context,image,frame,cols,strideW,strideH,pad,cellW,cellH,drawH=348){',
       'function drawThayMoAuthoredCell(context,image,frame,cols,strideW,strideH,pad,cellW,cellH,drawH=348,key="idle"){','thay-signature');
  once('    if(cell)context.drawImage(cell,-drawW*.5,-drawH+28,drawW,drawH);\n    else context.drawImage(image,sx,sy,cellW,cellH,-drawW*.5,-drawH+28,drawW,drawH);\n    return true;\n  }\n  function drawThayMoAuthoredHero',
       '    const f=CUSTOM_ALPHA["thay-mo"][key];context.save();context.translate(0,28);context.scale(f,f);context.translate(0,-28);\n    if(cell)context.drawImage(cell,-drawW*.5,-drawH+28,drawW,drawH);\n    else context.drawImage(image,sx,sy,cellW,cellH,-drawW*.5,-drawH+28,drawW,drawH);context.restore();\n    return true;\n  }\n  function drawThayMoAuthoredHero','thay-cell');
  once('return drawThayMoAuthoredCell(context,image,frame,6,480,440,0,480,440);',
       'return drawThayMoAuthoredCell(context,image,frame,6,480,440,0,480,440,348,dead?"fall-die":"run");','thay-run-fall');
  for(const [prefix,key] of [['THAY_MO_HIT','hit'],['THAY_MO_ULTIMATE_CAST','ultimate'],['THAY_MO_SKILL1_CAST','basic'],['THAY_MO_IDLE','idle']]){
    const before=`${prefix}_PAD,${prefix}_CELL_W,${prefix}_CELL_H)`;
    const after=`${prefix}_PAD,${prefix}_CELL_W,${prefix}_CELL_H,348,"${key}")`;
    once(before,after,`thay-${key}`);
  }
  return s;
}
export function installCustomAlphaRuntime(root){
 const file=join(root,'dist/battle.html');
 const table=JSON.parse(readFileSync(join(root,'src/runtime/custom-alpha-scale.json'),'utf8'));
 writeFileSync(file,patchCustomAlphaRuntime(readFileSync(file,'utf8'),table));
}
