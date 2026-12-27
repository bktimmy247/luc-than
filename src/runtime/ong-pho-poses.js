// Ông Phở, redrawn (owner 25/12/2026, he picked "Mẫu 4": a melee brawler whose blows carry magic, a noodle rope with a
// blazing bronze pot in one hand and a red-hot ladle, half a sphere, in the other).
//
// The old hero was six sheets of 240×135 cells with a 103 px body blown up 2.6 times. The new one is a set of painted key
// poses in one atlas, each at full size, and a score that says which pose shows when and how it leans, lifts and squashes.
// The score is written in the OLD sheets' frame numbers, so every clock, contact frame, damage number and sound cue in
// battle.html stays exactly where it was: 36 and 45 are still the two hits of the basic, 45 still lands the ultimate.
//
// Units are the painter's own (body about 270 high, ground line at y=42). A key is
//   [frame, pose, forward, up, lean in degrees (plus = forward), stretch x, stretch y]
// Two neighbouring keys of one pose glide into each other; a new pose cuts in on its own key, like drawn animation. The
// pose that hits (smash, sweep, slam, low) first shows up to half a frame (18-27 ms) before its
// contact frame: a screen shows a new pose only at its next refresh, and the sound QA allows 50 ms between blow and sound.
var ongPhoPoses=(function createOngPhoPoses(){
 // pose: x, y, w, h in the atlas, ground point x, y, and its own scale when it is stored finer than ATLAS.unit
 /* ONG_PHO_ATLAS begin */
 const ATLAS={"src":"assets/characters/ong-pho/poses-357eedda.webp","w":2048,"h":2012,"unit":0.84,"poses":{"idle":[394,4,417,452,201.4,446.7,0.62],"wind":[1565,871,421,313,156.2,306.3],"dash":[1139,1550,526,261,201.9,268.2],"leap":[1169,478,318,382,125.7,381.0],"smash":[474,1235,456,304,176.8,281.1],"pull":[934,1235,473,303,194.3,300.2],"spin":[441,871,421,357,251.4,355.0],"sweep":[1411,1235,518,302,162.5,300.1],"recover":[866,871,308,355,152.8,352.5],"upper":[4,4,386,470,151.2,466.4],"high":[445,478,301,387,173.9,383.3],"slam":[4,1235,466,311,151.2,266.9],"low":[4,1550,543,302,149.3,256.0],"scoop":[551,1550,584,276,171.9,247.0],"block":[1178,871,383,321,186.8,317.2],"hurt":[4,871,433,360,245.0,355.0],"falling":[1491,478,432,370,210.6,300.8],"down":[4,1856,533,150,232.1,128.9],"whirl1":[1234,4,415,389,197.2,385.0],"whirl2":[750,478,415,387,197.2,383.0],"whirl3":[4,478,437,389,219.2,385.0],"whirl4":[815,4,415,413,197.2,409.0]}};
 /* ONG_PHO_ATLAS end */
 const GROUND=42,HIP=105;
 const SCORE={
  // load the noodle whip behind him, burst in, short hop with the pot overhead, crack it down on the head; yank it back as he
  // turns through, and the ladle follows flat; settle. The rope has its own drawn curve in every pose.
  skill1:[[10,'idle'],[12.5,'wind',0,0,0,1,1],[16,'wind',-9,0,-3,1.03,.97],[26,'wind',-15,0,-5,1.05,.95],[27.4,'wind',-18,0,-6,1.06,.94],
   [28,'dash',0,6,0,1,1],[30,'dash',10,9,3,1.04,.98],[30.6,'leap',-14,14,-4],[32,'leap',-6,40,0],[34.4,'leap',4,38,5],
   [34.5,'leap',4,38,6],[35.5,'leap',14,6,12],[35.5,'smash',12,0,3,1.07,.92],[38,'smash',12,0,3,1.05,.95],[38.8,'pull',4,0,-1,.98,1.03],[42,'pull',-4,0,-3],
   [42.4,'spin',-14,0,-3],[44.5,'spin',-4,0,4],[44.5,'sweep',-34,0,3,1.05,.97],[49,'sweep',-36,0,2,1.02,.99],[56,'sweep',-30],
   [58,'recover',0,0,-2,.99,1.02],[62,'recover'],[70,'recover'],[71.5,'idle'],[73,'idle']],
  attack:[[0,'idle'],[4,'wind',0],[12,'wind',-10,0,-3,1.03,.97],[26,'wind',-15,0,-5,1.05,.95],[28,'dash',0,6],[33,'dash',10,9,3,1.04,.98],
   [34,'leap',-14,16,-4],[37,'leap',-4,44,0],[40.4,'leap',4,38,5],[40.5,'leap',4,38,6],[41.5,'leap',14,6,12],[41.5,'smash',12,0,3,1.07,.92],[45,'smash',12,0,3,1.05,.95],
   [48,'pull',4,0,-1,.98,1.03],[54,'pull',-4,0,-3],[56,'recover'],[60,'recover']],
  // the whip turns over his hat, slow then fast; scoop in low, ladle up, hang in the air, whip and ladle down together;
  // then three sweeps that chase the fallen; stand down.
  ultimate:[[0,'idle'],[1.2,'whirl1',0,0,0,.98,1.03],[2.8,'whirl2',0,0,0,1.02,.98],[4.4,'whirl3',0,0,-1,1.02,.98],[5.9,'whirl4',0,0,0,1.02,.98],
   [7.3,'whirl1',0,0,1,1.02,.98],[8.6,'whirl2',0,0,0,1.03,.97],[9.9,'whirl3',0,0,-1,1.03,.97],[11.1,'whirl4',0,0,0,1.03,.97],
   [12.2,'whirl1',-1,0,1,1.03,.97],[13.2,'whirl2',-2,0,0,1.04,.96],[14.2,'whirl3',-3,0,-2,1.04,.96],[15.1,'whirl4',-4,0,-1,1.04,.96],
   [16,'whirl1',-5,0,1,1.05,.95],[16.9,'whirl2',-6,0,0,1.05,.95],[17.8,'whirl3',-7,0,-2,1.05,.95],[18.7,'whirl4',-8,0,-1,1.05,.95],[19.6,'whirl1',-9,0,1,1.06,.94],[20.5,'whirl2',-10,0,0,1.06,.94],
   [21.4,'dash',-4,5,-2],[24,'dash',10,8,3,1.05,.97],[27,'scoop',-20,0,0,1.02,.98],[30,'scoop',-12,0,2,1.05,.96],[32,'scoop',-10],
   [32.6,'upper',0,0,-3,.97,1.05],[35,'upper',6,6,3],[36,'high',0,30,-4,.97,1.05],[39.5,'high',4,118,0],[42.6,'high',8,122,5],[42.7,'high',8,122,6],[44.7,'high',16,14,14,.95,1.07],
   [44.7,'slam',16,0,3,1.09,.9],[47,'slam',16,0,3,1.06,.94],[48.2,'spin',2,0,-3],[49,'low',-40,0,1,1.05,.96],
   [50.8,'low',-46],[51.3,'spin',2,0,-3],[52,'sweep',-34,0,3,1.05,.97],[53.8,'sweep',-38],[54.4,'leap',0,22,-3],[55,'smash',16,0,3,1.07,.92],
   [57,'smash',10],[58,'recover'],[62,'recover'],[63,'idle'],[64,'idle']],
  hit:[[0,'hurt',-12,0,-2,.97,1.03],[1.2,'hurt',-24,0,-7,1.02,.98],[4,'hurt',-20,0,-5],[7,'hurt',-6,0,0],[7.6,'block',-4,0,-2,1.02,.98],[10,'block',0]],
  fall:[[0,'hurt',-10,0,-3],[4,'hurt',-24,0,-14],[6.4,'hurt',-32,4,-26],[6.6,'falling',-34,36,8],[10,'falling',-48,44,0],[14,'falling',-60,10,-10],
   [15,'down',-62,0,0,1.05,.86],[16.5,'down',-64,9,0,.99,1.04],[18.5,'down',-65,0,0,1.02,.95],[20,'down',-65],[32,'down',-65]]
 };
 const OUT={pose:'idle',x:0,y:0,lean:0,sx:1,sy:1};
 const num=(k,i,d)=>k[i]===undefined?d:k[i];
 // Where the hero is at `frame` (a fraction is fine) of a clip. Reuses one object: read it at once.
 function at(clip,frame){
  const s=SCORE[clip];OUT.pose='idle';OUT.x=OUT.y=OUT.lean=0;OUT.sx=OUT.sy=1;if(!s)return OUT;
  let i=0;while(i<s.length-1&&frame>=s[i+1][0]-1e-6)i++;
  const a=s[i],b=s[i+1]&&s[i+1][1]===a[1]?s[i+1]:a,u=b===a?0:Math.max(0,Math.min(1,(frame-a[0])/(b[0]-a[0]))),e=u*(2-u);
  const mix=(n,d)=>num(a,n,d)+(num(b,n,d)-num(a,n,d))*e;
  OUT.pose=a[1];OUT.x=mix(2,0);OUT.y=mix(3,0);OUT.lean=mix(4,0);OUT.sx=mix(5,1);OUT.sy=mix(6,1);return OUT;
 }
 // Paints one pose, ground line at y=42 of the painter's space. `still` is the resting figure: the shared bob owns it.
 function draw(ctx,image,k,rest){
  const p=ATLAS.poses[k.pose]||ATLAS.poses.idle;if(!p||!image||!image.complete||image.naturalWidth<2)return false;
  const q=image.naturalWidth/ATLAS.w,n=p[6]||ATLAS.unit,dx=-p[4]*n,dy=GROUND-p[5]*n,dw=p[2]*n,dh=p[3]*n,sx=p[0]*q,sy=p[1]*q,sw=p[2]*q,sh=p[3]*q;
  if(k.pose==='idle'&&!k.x&&!k.y&&!k.lean&&k.sx===1&&k.sy===1){if(!(rest&&rest(ctx,image,sx,sy,sw,sh,dx,dy,dw,dh)))ctx.drawImage(image,sx,sy,sw,sh,dx,dy,dw,dh);return true;}
  ctx.save();ctx.translate(k.x,GROUND-k.y);ctx.scale(k.sx,k.sy);
  if(k.lean){ctx.translate(0,-HIP);ctx.rotate(k.lean*Math.PI/180);ctx.translate(0,HIP);}
  ctx.drawImage(image,sx,sy,sw,sh,dx,dy-GROUND,dw,dh);ctx.restore();return true;
 }
 return {ATLAS,SCORE,at,draw};
})();
