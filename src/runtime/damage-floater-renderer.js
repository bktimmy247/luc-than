// Damage numbers. A crit SLAMS: it is at its largest on the very first frame it is drawn, shrinks to
// rest in about a tenth of a second and then stands dead still, so a run of crits is one big number
// landing on a pile of small ones (owner 26/12/2026: "cảm giác damage chí mạng của mình chưa được như họ",
// after his reference video). No growing-in, rebound, side jolt or digit tick: they blurred that
// first frame. The newest crit line carries the BẠO KÍCH label under its digits (owner 26/12/2026: "ai cho e bỏ
// chữ bạo kích"); label and digits land and shrink as one piece. Its rest size never changes; crits in quick succession land larger.
// An ordinary number keeps its light bounce, and ticks its last digit into place.
// Reduced motion: no slam, no tick, no bounce.
// Fonts: digits in Lilita One, label in Paytone One (both SIL OFL 1.1, Google Fonts),
// shipped as tiny subsets in assets/fonts; Arial until they load.
// Owner 17/12/2026: crits were cut to a third ("kích cỡ giảm đi 3 lần chứ to quá"), then made a bit bigger
// again ("cho to lên chút"): 0.45 of 31px, about 14px, which left a crit at rest smaller than an ordinary
// 18px hit. It now rests at 0.58, the size of that ordinary hit. Outline and star scale with it.
const DAMAGE_FLOATER_CRIT_SIZE=.58;
// Owner 17/12/2026: "kéo dài ngang ra": crit digits are drawn 1.4 times as wide as they are tall.
const DAMAGE_FLOATER_CRIT_STRETCH=1.4;
const DAMAGE_FLOATER_NORMAL_PX=18,DAMAGE_FLOATER_CRIT_PX=31*DAMAGE_FLOATER_CRIT_SIZE,DAMAGE_FLOATER_HOT_S=.045,DAMAGE_FLOATER_ROLL_S=.12;
// Landing size and the shrink after it: a straight, even shrink. His reference video measures 2.25, 1.75, 1.25
// and 1.0 times rest on four frames at 30 fps. A curve that eases out loses most of the size at once and
// reads as too fast (owner 26/12/2026: "e co nhanh quá ko?").
const DAMAGE_FLOATER_CRIT_PEAK=2.3,DAMAGE_FLOATER_CRIT_CHAIN=.08,DAMAGE_FLOATER_CRIT_SHRINK_S=.18;
function damageFloaterFonts(){
  const g=typeof globalThis!=='undefined'?globalThis:{};
  if(g.__hvDamageFonts||typeof FontFace==='undefined'||typeof document==='undefined'||!document.fonts)return;
  g.__hvDamageFonts=true;
  for(const [family,file] of [['HV Damage Digits','lilita-one-damage-digits'],['HV Damage Label','paytone-one-bao-kich']]){
    try{
      const face=new FontFace(family,"url('assets/fonts/"+file+".woff2') format('woff2')",{weight:'100 900'});
      document.fonts.add(face);face.load().catch(()=>{});
    }catch(_){}
  }
}
function damageFloaterPop(age,crit,still,chain=1){
  // The first drawn frame is always the largest, so even a phone drawing 10 frames a second shows the slam.
  if(crit&&!still){
    const over=DAMAGE_FLOATER_CRIT_PEAK-1+DAMAGE_FLOATER_CRIT_CHAIN*(Math.max(1,Math.min(4,chain))-1);
    const t=Math.max(0,Math.min(1,age/DAMAGE_FLOATER_CRIT_SHRINK_S));
    return 1+over*(1-t);
  }
  if(age<.09)return .58+(age/.09)*.60;
  if(age<.18)return 1.18-((age-.09)/.09)*.16;
  if(age<.30)return 1.02+Math.sin((age-.18)/.12*Math.PI)*.03;
  return 1;
}
// Ordinary hits: the last digit runs up through a few values and settles on the true one. The number's
// length never changes, so the column does not jitter.
function damageFloaterRoll(number,age,still){
  if(still||age>=DAMAGE_FLOATER_ROLL_S||!/\d$/.test(number))return {head:number,tail:'',drop:0};
  const last=Number(number.slice(-1)),steps=4,step=Math.min(steps,Math.floor(age/DAMAGE_FLOATER_ROLL_S*(steps+1)));
  const shown=(last+10-(steps-step))%10;
  return {head:number.slice(0,-1),tail:String(shown),drop:(1-age/DAMAGE_FLOATER_ROLL_S)*.16};
}
function drawCompactDamageFloater(context,floater,age,visibleFloaterBounds){
  damageFloaterFonts();
  // A line held back to pop after the one before it is not drawn yet.
  if(floater.held)return;
  // In battle a number animates on its own per-frame clock (tickBattleFloaterClock), so on a slow
  // phone its pop, digit roll and bounce are still drawn frame by frame instead of skipped.
  const clocked=typeof floater.anim==='number';
  if(clocked)age=floater.anim;
  else if(typeof performance!=='undefined'&&floater.createdAt>performance.now())return;
  const still=typeof REDUCED_MOTION!=='undefined'&&Boolean(REDUCED_MOTION);
  const crit=Boolean(floater.isCrit);
  let pop=damageFloaterPop(age,crit,still,Number(floater.chain)||1),kick=0;
  // An ordinary row swells and is knocked down a little when a newer hit lands under it. A crit at rest
  // does not stir: the contrast with the one landing is the punch.
  if(!still&&!crit&&(clocked?typeof floater.bumpAnim==='number':floater.bumpAt>=floater.createdAt)){
    const t=clocked?floater.anim-floater.bumpAnim:(floater.createdAt+age*1000-floater.bumpAt)/1000;
    if(t>=0&&t<.12){const k=Math.sin(Math.PI*t/.12);pop*=1+.08*k;kick=2*k;}
  }
  const fontPx=crit?Math.round(DAMAGE_FLOATER_CRIT_PX*10)/10:DAMAGE_FLOATER_NORMAL_PX;
  const critical=String(floater.text).match(/^(?:BẠO KÍCH|BAO KICH|CRIT)\s*([−-]?\d[\d.,]*)$/i);
  const rawNumber=critical?critical[1]:String(floater.text);
  // Shown exactly as dealt, never padded with leading zeros (owner 17/12/2026: "ko được bắt đầu bằng số 0").
  const number=rawNumber;
  const font=size=>'900 '+size+'px "HV Damage Digits","Arial","DejaVu Sans",system-ui,sans-serif';
  const labelFont=size=>'900 '+size+'px "HV Damage Label","Arial","DejaVu Sans",system-ui,sans-serif';
  const labelPx=8,label='BẠO KÍCH',k=crit?DAMAGE_FLOATER_CRIT_SIZE:1;
  const stretch=crit?DAMAGE_FLOATER_CRIT_STRETCH:1;
  context.font=font(fontPx);const numberWidth=context.measureText(number).width*stretch;
  // Older lines of a crit chain drop the label and keep a star beside the number.
  const labelled=crit&&!floater.labelHidden;
  let labelWidth=0;
  if(labelled){context.font=labelFont(labelPx);labelWidth=context.measureText(label).width+9;}
  const width=Math.max(numberWidth,labelWidth);
  let safe=visibleFloaterBounds(width*pop,10);
  // The column remains inside the visible canvas even for large damage values.
  if(Number.isFinite(safe.right-safe.left)){
    pop=Math.min(pop,Math.max(.1,(safe.right-safe.left-20)/Math.max(1,width)));
    safe=visibleFloaterBounds(width*pop,10);
  }
  // Red-hot (never white) while it lands.
  const hot=crit&&!still&&age<DAMAGE_FLOATER_HOT_S;
  // A big landing near the top of the screen is held just inside it.
  const drop=crit&&Number.isFinite(floater.viewTop)?Math.max(0,floater.viewTop+fontPx*.55*pop-floater.y)*Math.min(1,(pop-1)*4):0;
  if(drop)context.translate(0,drop);
  context.translate(safe.x,floater.y);if(floater.lean)context.translate(floater.lean*(pop-1)*width/2,0);if(floater.pushY)context.translate(0,Number(floater.pushY)||0);
  if(kick)context.translate(0,kick);context.scale(pop,pop);
  context.textAlign='left';context.lineJoin='round';context.miterLimit=2;
  context.shadowColor='rgba(30,12,18,.5)';context.shadowBlur=2;
  const left=-width/2;
  if(crit){
    // Label hangs under the number's bottom-left (vector star, then the word), so the older lines
    // stacked above stay clear; an older line keeps only a star beside its number.
    const ly=labelled?fontPx*.37+6:-fontPx*.3,sx=labelled?left+3:left-9*k,r=labelled?3.5:6*k,q=r*.27;
    context.lineWidth=labelled?2:4*k;context.strokeStyle='#1d0509';context.fillStyle='#ffd8a8';
    context.beginPath();context.moveTo(sx,ly-r);context.lineTo(sx+q,ly-q);
    context.lineTo(sx+r,ly);context.lineTo(sx+q,ly+q);context.lineTo(sx,ly+r);
    context.lineTo(sx-q,ly+q);context.lineTo(sx-r,ly);context.lineTo(sx-q,ly-q);
    context.closePath();context.stroke();context.fill();
    if(labelled){
      context.font=labelFont(labelPx);
      context.lineWidth=2;context.strokeText(label,left+8,ly);context.fillStyle=hot?'#ffb0bd':'#ff6f8e';context.fillText(label,left+8,ly);
    }
  }
  // A shield line (what a shield ate, owner 19/12/2026): same number, teal, with a small vector shield before it.
  const shield=Boolean(floater.isShield)&&!crit;
  if(shield){
    const sx=left-9,sy=-fontPx*.34,w=5.5,h=7;
    context.lineWidth=2;context.strokeStyle='rgba(6,40,36,.96)';context.fillStyle='#9ff0dd';
    context.beginPath();context.moveTo(sx-w,sy-h*.75);context.quadraticCurveTo(sx,sy-h*1.05,sx+w,sy-h*.75);
    context.lineTo(sx+w,sy-h*.05);context.quadraticCurveTo(sx+w*.8,sy+h*.7,sx,sy+h);
    context.quadraticCurveTo(sx-w*.8,sy+h*.7,sx-w,sy-h*.05);context.closePath();context.stroke();context.fill();
  }
  // A crit's outline is thick and near-black, so each number cuts itself out of the pile under it.
  context.lineWidth=crit?7*k:3;
  context.strokeStyle=crit?'#1d0509':shield?'rgba(6,40,36,.96)':'rgba(45,14,7,.96)';
  const fill=context.createLinearGradient(0,-fontPx*.55,0,fontPx*.45);
  const ramp=shield?['#e4fff8','#7de3d0','#2f9e8a']:hot?['#ffe3d6','#ff8f8f','#ff3b57']:crit?['#ffc4cc','#ff5069','#dc1f3d']:['#fff3a1','#ffd34b','#ffb52e'];
  fill.addColorStop(0,ramp[0]);fill.addColorStop(.4,ramp[1]);fill.addColorStop(1,ramp[2]);
  context.fillStyle=fill;
  context.font=font(fontPx);
  const roll=damageFloaterRoll(number,age,still||crit);
  context.translate(left+(crit?Math.max(0,(width-numberWidth)/2):0),0);if(stretch!==1)context.scale(stretch,1);
  context.strokeText(roll.head,0,0);context.fillText(roll.head,0,0);
  if(roll.tail){
    const tx=context.measureText(roll.head).width,ty=-roll.drop*fontPx;
    context.strokeText(roll.tail,tx,ty);context.fillText(roll.tail,tx,ty);
  }
}
