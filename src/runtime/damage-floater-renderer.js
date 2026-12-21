// Damage numbers. A crit is drawn small and wide (0.45 of its first size, 1.4 times as wide, owner 17/12/2026) over a BẠO KÍCH
// label, and flashes white for its first frame. It slams in (small to almost twice its size in
// 50ms, then snaps back) and jolts side to side as it settles. Crits in quick succession grow a
// step each, and the rows already up kick down and swell as each new line lands. Every damage number ticks
// its last digit into place, so a hit reads as "counted" rather than printed.
// Reduced motion: no flash, no tick, no bounce, no jolt, no oversized pop.
// Fonts: digits in Lilita One, label in Paytone One (both SIL OFL 1.1, Google Fonts),
// shipped as tiny subsets in assets/fonts; Arial until they load.
// Owner 17/12/2026: crits first cut to a third ("kích cỡ giảm đi 3 lần chứ to quá"), then made a bit
// bigger again ("cho to lên chút"): 0.45 of their first size. Outline, star, shake and kick scale with
// them. The label keeps 8px so it can still be read.
const DAMAGE_FLOATER_CRIT_SIZE=.45;
// Owner 17/12/2026: "kéo dài ngang ra": crit digits are drawn 1.4 times as wide as they are tall.
const DAMAGE_FLOATER_CRIT_STRETCH=1.4;
const DAMAGE_FLOATER_NORMAL_PX=18,DAMAGE_FLOATER_CRIT_PX=31*DAMAGE_FLOATER_CRIT_SIZE,DAMAGE_FLOATER_FLASH_S=.045,DAMAGE_FLOATER_ROLL_S=.12;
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
function damageFloaterPop(age,crit,still){
  // A crit peaks exactly at 50ms, so even a phone drawing 20 frames a second shows the peak.
  if(crit&&!still){
    if(age<.05)return .35+(age/.05)*1.5;
    if(age<.12)return 1.85-((age-.05)/.07)*.97;
    if(age<.26)return .88+Math.sin((age-.12)/.14*Math.PI)*.1+(age-.12)/.14*.12;
    return 1;
  }
  if(age<.09)return .58+(age/.09)*.60;
  if(age<.18)return 1.18-((age-.09)/.09)*.16;
  if(age<.30)return 1.02+Math.sin((age-.18)/.12*Math.PI)*.03;
  return 1;
}
// A crit's jolt as it lands: a hard side-to-side shake with a little twist, dying out in 180ms.
// Its period is 100ms, so frames 50ms apart land on opposite sides.
const DAMAGE_FLOATER_JOLT_S=.18;
function damageFloaterJolt(age,crit,still){
  if(!crit||still||!(age>=0&&age<DAMAGE_FLOATER_JOLT_S))return {x:0,y:0,turn:0};
  const fade=1-age/DAMAGE_FLOATER_JOLT_S,swing=Math.cos(age*Math.PI*20);
  const k=DAMAGE_FLOATER_CRIT_SIZE;
  return {x:7*k*fade*swing,y:-2.5*k*fade*Math.abs(swing),turn:.08*fade*swing};
}
// Last digit runs up through a few values and settles on the true one. The number's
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
  let pop=damageFloaterPop(age,crit,still),kick=0;
  // Kick when a newer hit lands under this row: it swells and is knocked down a little.
  if(!still&&(clocked?typeof floater.bumpAnim==='number':floater.bumpAt>=floater.createdAt)){
    const t=clocked?floater.anim-floater.bumpAnim:(floater.createdAt+age*1000-floater.bumpAt)/1000;
    if(t>=0&&t<.12){const k=Math.sin(Math.PI*t/.12);pop*=1+(crit?.3:.08)*k;kick=(crit?6*DAMAGE_FLOATER_CRIT_SIZE:2)*k;}
  }
  const jolt=damageFloaterJolt(age,crit,still);
  const chain=crit&&!still?Math.max(1,Math.min(4,Number(floater.chain)||1)):1;
  const fontPx=crit?Math.round(DAMAGE_FLOATER_CRIT_PX*(1+.08*(chain-1))*10)/10:DAMAGE_FLOATER_NORMAL_PX;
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
  const flash=crit&&!still&&age<DAMAGE_FLOATER_FLASH_S;
  context.translate(safe.x,floater.y);if(floater.pushY)context.translate(0,Number(floater.pushY)||0);
  if(jolt.x||jolt.y||kick)context.translate(jolt.x,kick+jolt.y);if(jolt.turn)context.rotate(jolt.turn);context.scale(pop,pop);
  context.textAlign='left';context.lineJoin='round';context.miterLimit=2;
  context.shadowColor='rgba(30,12,18,.5)';context.shadowBlur=2;
  const left=-width/2;
  if(crit){
    // Label hangs under the number's bottom-left (vector star, then the word), so the older lines
    // stacked above stay clear; an older line keeps only a star beside its number.
    const ly=labelled?fontPx*.37+6:-fontPx*.34,sx=labelled?left+3:left-8*k,r=labelled?3.5:6*k,q=r*.27;
    context.lineWidth=labelled?1.5:2.5*k;context.strokeStyle='rgba(58,6,20,.95)';
    context.fillStyle=flash?'#ffffff':'#ffd8a8';
    context.beginPath();context.moveTo(sx,ly-r);context.lineTo(sx+q,ly-q);
    context.lineTo(sx+r,ly);context.lineTo(sx+q,ly+q);context.lineTo(sx,ly+r);
    context.lineTo(sx-q,ly+q);context.lineTo(sx-r,ly);context.lineTo(sx-q,ly-q);
    context.closePath();context.stroke();context.fill();
    if(labelled){
      context.font=labelFont(labelPx);
      context.lineWidth=1.5;context.strokeText(label,left+8,ly);context.fillStyle=flash?'#ffffff':'#ff6f8e';context.fillText(label,left+8,ly);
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
  context.lineWidth=crit?4.5*k:3;
  context.strokeStyle=crit?'#ffe6c4':shield?'rgba(6,40,36,.96)':'rgba(45,14,7,.96)';
  let fill='#ffffff';
  if(!flash){
    fill=context.createLinearGradient(0,-fontPx*.55,0,fontPx*.45);
    if(shield){fill.addColorStop(0,'#e4fff8');fill.addColorStop(.4,'#7de3d0');fill.addColorStop(1,'#2f9e8a');}
    else{fill.addColorStop(0,crit?'#ff5577':'#fff3a1');fill.addColorStop(.4,crit?'#d4264c':'#ffd34b');fill.addColorStop(1,crit?'#7a0f2c':'#ffb52e');}
  }
  context.fillStyle=fill;
  context.font=font(fontPx);
  const roll=damageFloaterRoll(number,age,still);
  const nx=left+(crit?Math.max(0,(width-numberWidth)/2):0);
  context.translate(nx,0);if(stretch!==1)context.scale(stretch,1);
  context.strokeText(roll.head,0,0);context.fillText(roll.head,0,0);
  if(roll.tail){
    const tx=context.measureText(roll.head).width,ty=-roll.drop*fontPx;
    context.strokeText(roll.tail,tx,ty);context.fillText(roll.tail,tx,ty);
  }
}
