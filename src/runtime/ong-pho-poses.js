// Ông Phở, redrawn (owner 25/12/2026 "e vẽ lại nhân vật ông phở được ko?", he picked "Mẫu 2").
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
 /* ONG_PHO_ATLAS begin */
 const ATLAS={"src":"assets/characters/ong-pho/poses-13d8cae9.webp","w":2048,"h":1848,"unit":0.6936,"poses":{"idle":[1175,4,320,375,150.4,370.2],"wind":[1127,1231,343,300,205.6,297.6],"dash":[4,1545,436,296,218.4,292.8],"leap":[579,4,290,422,177.6,419.2],"smash":[346,895,405,330,152.0,283.2],"follow":[4,895,338,332,132.0,275.2],"spin":[1390,520,373,333,251.2,329.6],"sweep":[962,520,424,346,140.0,344.0],"recover":[4,520,288,371,156.0,368.8],"gather":[873,4,298,384,163.2,382.4],"scoop":[444,1545,462,277,144.0,233.6],"high":[346,4,229,434,108.0,432.8],"slam":[1474,1231,409,300,144.0,254.4],"hurt":[612,520,346,353,208.8,350.4],"falling":[1499,4,291,374,136.0,371.2],"down":[1369,1545,416,147,184.0,132.8],"block":[296,520,312,366,144.0,363.2],"run1":[756,1231,367,309,212.0,307.0],"run2":[4,1231,366,310,238.3,308.7],"run3":[755,895,345,328,205.2,326.5],"run4":[374,1231,378,310,220.5,307.8],"run5":[1104,895,351,320,229.8,318.8],"run6":[1459,895,353,315,212.0,313.8],"upper":[4,4,338,512,118.7,512.2],"low":[910,1545,455,252,161.1,250.2]}};
 /* ONG_PHO_ATLAS end */
 const GROUND=42,HIP=105;
 const SCORE={
  // wind up on the back foot, burst in, short hop, ladle down on the head; turn through the back; flat sweep; shoulder it.
  skill1:[[10,'idle'],[12.5,'wind',0,0,0,1,1],[16,'wind',-9,0,-3,1.03,.97],[26,'wind',-15,0,-5,1.05,.95],[27.4,'wind',-18,0,-6,1.06,.94],
   [28,'dash',0,0,0,1,1],[30,'dash',10,0,3,1.04,.98],[30.6,'leap',-14,14,-4],[32,'leap',-6,40,0],[34.4,'leap',4,38,5],
   [34.5,'leap',4,38,6],[35.5,'leap',14,6,12],[35.5,'smash',12,0,3,1.07,.92],[38,'smash',12,0,3,1.05,.95],[40.4,'follow',4,0,1,1.03,.97],[42,'follow',0],
   [42.4,'spin',-4,0,-3],[44.5,'spin',6,0,4],[44.5,'sweep',18,0,3,1.05,.97],[49,'sweep',16,0,2,1.02,.99],[56,'sweep',8],
   [58,'recover',0,0,-2,.99,1.02],[62,'recover'],[70,'recover'],[71.5,'idle'],[73,'idle']],
  attack:[[0,'idle'],[4,'wind',0],[12,'wind',-10,0,-3,1.03,.97],[26,'wind',-15,0,-5,1.05,.95],[28,'dash',0],[33,'dash',10,0,3,1.04,.98],
   [34,'leap',-14,16,-4],[37,'leap',-4,44,0],[40.4,'leap',4,38,5],[40.5,'leap',4,38,6],[41.5,'leap',14,6,12],[41.5,'smash',12,0,3,1.07,.92],[45,'smash',12,0,3,1.05,.95],
   [48,'follow',4,0,1,1.03,.97],[54,'follow',0],[56,'recover'],[60,'recover']],
  // gather, scoop in low, throw the ladle up, hang in the air, slam; then three sweeps that chase the fallen; stand down.
  ultimate:[[0,'idle'],[2,'gather',0,0,0,.98,1.03],[5,'gather',0,0,0,1.02,.98],[12,'gather',0,0,0,1.03,.97],[20.5,'gather',-6,0,-2,1.05,.95],
   [21.4,'dash',-4,0,-2],[24,'dash',10,0,3,1.05,.97],[27,'scoop',4,0,0,1.02,.98],[30,'scoop',12,0,2,1.05,.96],[32,'scoop',10],
   [32.6,'upper',0,0,-3,.97,1.05],[35,'upper',6,6,3],[36,'high',0,30,-4,.97,1.05],[39.5,'high',4,118,0],[42.6,'high',8,122,5],[42.7,'high',8,122,6],[44.7,'high',16,14,14,.95,1.07],
   [44.7,'slam',16,0,3,1.09,.9],[47,'slam',16,0,3,1.06,.94],[48.2,'spin',2,0,-3],[49,'low',14,0,2,1.05,.96],
   [50.8,'low',10],[51.3,'spin',2,0,-3],[52,'sweep',18,0,3,1.05,.97],[53.8,'sweep',12],[54.4,'leap',0,22,-3],[55,'smash',16,0,3,1.07,.92],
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
  const q=image.naturalWidth/ATLAS.w,n=ATLAS.unit,dx=-p[4]*n,dy=GROUND-p[5]*n,dw=p[2]*n,dh=p[3]*n,sx=p[0]*q,sy=p[1]*q,sw=p[2]*q,sh=p[3]*q;
  if(k.pose==='idle'&&!k.x&&!k.y&&!k.lean&&k.sx===1&&k.sy===1){if(!(rest&&rest(ctx,image,sx,sy,sw,sh,dx,dy,dw,dh)))ctx.drawImage(image,sx,sy,sw,sh,dx,dy,dw,dh);return true;}
  ctx.save();ctx.translate(k.x,GROUND-k.y);ctx.scale(k.sx,k.sy);
  if(k.lean){ctx.translate(0,-HIP);ctx.rotate(k.lean*Math.PI/180);ctx.translate(0,HIP);}
  ctx.drawImage(image,sx,sy,sw,sh,dx,dy-GROUND,dw,dh);ctx.restore();return true;
 }
 return {ATLAS,SCORE,at,draw};
})();
