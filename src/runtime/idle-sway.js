// Idle rhythm of the whole roster (owner 22/12/2026: "đưa mọi tướng dáng idle trong trận đấu về đúng nhịp điệu idle của
// nhân vật bé An vì bé An đang có nhịp idle giống game thương mại dùng spine2D, còn lại ... khá là nhẹ nhàng").
//
// Measured on the idle frames (optical flow, % of body height): bé An's head swings 7% sideways and her hips dip and rise
// 3.5%, twice per 2.83 s loop, on planted feet, the head arriving a beat after the hips. The other heroes' frames move 1-2%.
// So every other hero (1) plays its own idle frames once per bé An loop and (2) is bent, on top of those frames, along bé
// An's own measured path: the sprite is cut into horizontal bands and each band is sheared and stretched so the soles stay
// where they are and the head travels furthest. Nothing here touches unit.x/y, the clips of any action, the HP bar, the
// shields or the foot shadow. Bé An herself never enters. ?idleSway=0 turns it off.
var idleSway=(function createIdleSway(){
 const PERIOD=2833.333,BE_AN='hero_splus_be_an';
 // height above the soles (1 = body height) -> [dx cos1,sin1,cos2,sin2,cos3,sin3, dy ...] in % of body height, dx forward,
 // dy down. Harmonics of bé An's 30 idle frames, zero mean, so the average pose is the hero's own.
 const NODES=[0,.18,.35,.5,.65,.8,.95],PATH=[[0,0,0,0,0,0,0,0,0,0,0,0],
  [.35,.27,-.42,-.03,.02,.03,.22,-.12,-.26,.50,.05,-.08],[.68,.52,-.70,-.04,.01,.08,.53,-.08,-.59,1.03,.08,-.11],
  [1.01,.74,-.98,-.05,.01,.09,.54,-.08,-.76,1.03,.09,-.10],[1.33,.97,-1.36,-.14,.03,.12,.54,-.10,-.86,1.08,.12,-.09],
  [1.56,1.16,-1.91,-.38,.06,.21,.55,-.12,-.86,1.15,.13,-.08],[1.67,1.37,-2.38,-.67,.07,.26,.55,-.14,-.80,1.20,.13,-.08]];
 // sourceId -> [strength, start of bé An's path on this hero's own idle loop (0..1)]: measured per hero by
 // scripts/hero/measure-idle-sway.py so a hero that already moves gets less and the two motions add up instead of cancelling.
 const TUNE={dinh_loi:[0.81,0.08],hero_splus_bach_dien:[0.67,0.37],hero_splus_bach_ho_sat_than:[0.9,0.17],hero_splus_bach_nhan_dong_nhan:[0.73,0.8],hero_splus_bich_diep_thuyen_phu:[0.35,0.05],hero_splus_can_hon_phan_quan:[0.71,0.7],hero_splus_chi_dien_hon_su:[0.8,0.42],hero_splus_chu_tuoc_hoa_than:[0.85,0.7],hero_splus_chuc_long_hoa_dong:[0.71,0.48],hero_splus_co_nuong:[0.71,0.97],hero_splus_cot_luan_thiet_nu:[0.49,0.08],hero_splus_da_diep:[0.88,0.98],hero_splus_dang_lung_ngu_nu:[0.75,0.82],hero_splus_dang_phat_yeu_co:[0.35,0.17],hero_splus_dao_ngau_tuong_quan:[0.79,0.25],hero_splus_dinh_ba_hai_tac_cam:[0.68,0.68],hero_splus_hai_nhan_dong_tu:[0.88,0.25],hero_splus_hau_tho_dia_mau:[1,0.63],hero_splus_ho_lo_thon_thien_dong:[0.52,0.05],hero_splus_hoa_nghiet_nu:[0.68,0.67],hero_splus_hoa_tinh_lan:[0.77,0.55],hero_splus_hong_thuong:[0.96,0.1],hero_splus_huong_hoa_vo_dau_tang:[0.63,0.72],hero_splus_khac_an_lao_tuong:[0.67,0.07],hero_splus_khaos:[0.43,0.97],hero_splus_khiet_dan:[0.71,0.02],hero_splus_kho_lau_cham_nu:[0.87,0.55],hero_splus_kim_o_chien_than:[0.44,0.6],hero_splus_kinh_ho_yeu:[0.93,0.6],hero_splus_ky_van:[0.63,0.2],hero_splus_lang_chan:[0.75,0.02],hero_splus_lang_nguyet:[0.82,0.6],hero_splus_lang_tieu:[0.87,0.03],hero_splus_lang_van:[0.83,0.3],hero_splus_linh_dong:[0.79,0.72],hero_splus_long_ky_lenh_chu:[0.86,0.75],hero_splus_mo_bia_kiem_khach:[0.87,0.08],hero_splus_mong_diep_lang:[0.62,0.02],hero_splus_nam_doc_tieu_vu:[0.58,0.87],hero_splus_nghiep_hoa_tu_la:[0.91,0.13],hero_splus_ngu_cot_kiem_co:[0.79,0.85],hero_splus_nguyet_diep:[0.77,0.3],hero_splus_nyx:[0.45,0.02],hero_splus_qua_nhan_khong_mat:[0.35,0.53],hero_splus_sa_lau_lao_quy:[0.92,0.77],hero_splus_tam_lo_hong_nu:[0.59,0.45],hero_splus_tam_ti_lao_mau:[0.85,0.67],hero_splus_thach_dien_phat_tu:[0.64,0.68],hero_splus_thach_thai_mau:[0.77,0.15],hero_splus_thanh_de_xuan_than:[0.89,0.07],hero_splus_thiet_hac_dao_nhan:[0.35,0.35,1],hero_splus_thiet_phien_ke_nu:[0.45,0.17],hero_splus_thiet_thi_ma_quan:[0.88,0.07],hero_splus_tho_a:[0.55,0.35],hero_splus_tich_dao:[0.8,0.53],hero_splus_tieu_linh:[0.48,0.22],hero_splus_tieu_phong:[0.84,0.4],hero_splus_tinh_mac:[0.62,0],hero_splus_toa_lien_tu_nu:[0.35,0.38],hero_splus_toan_ban_thuong_nhan:[0.8,0.82],hero_splus_trieu_cot_ba_bong:[0.85,0.62],hero_splus_truc_nhan_vo_cot:[0.35,0.35],hero_splus_trung_co_dong_tu:[0.84,0.12],hero_splus_van_phong:[0.35,0.57],hero_splus_van_tuong_son_nhan:[0.74,0.05],hero_splus_xich_nhat_dao_dong:[0.74,0.05],luc_anh:[0.44,0.05],ong_hang_pho:[0.81,0.35],thay_mo:[0.35,0.43]};
 const FALLBACK=[.9,0];
 const EASE_IN=420,EASE_OUT=90;
 const off=typeof location!=='undefined'&&/[?&]idleSway=0\b/.test(String(location.search||''));
 const still=()=>off||(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION);
 const weights=new WeakMap(),stack=[];let cur=null,lastTime=null,now=0;
 // The battle clock can jump when a round changes: follow it, freeze with it, but never let a jump throw the bodies.
 function steady(time){
  if(lastTime===null)now=time;else if(time!==lastTime){const d=time-lastTime;now+=d>0?Math.min(d,100):0;}
  lastTime=time;return now;
 }
 function offset(u){const n=(Number(u.slot)||0)+(u.team==='enemy'?3.5:0)+1;return n*.381966%1*PERIOD;}
 // The hero's own idle clip on bé An's clock: one clip per loop (long clips: the nearest whole number of loops).
 // A hero whose own frames are already a strong beat (the crane's wings) keeps its own tempo: third number in TUNE.
 function elapsed(u,time,loopMs){
  if(still()||!u||u.sourceId===BE_AN||!(loopMs>0)||TUNE[u.sourceId]?.[2])return time;
  return ((cur?now:steady(time))+offset(u))*loopMs/(PERIOD*Math.max(1,Math.round(loopMs/PERIOD-.12)));
 }
 function atRest(u){
  if(!(u.hp>0)||u.state&&u.state!=='idle')return false;
  if(typeof authoredMotions!=='undefined'){const m=authoredMotions.get(u.id);if(m&&m.kind!=='idle'&&(performance.now()-m.start)*(m.speed||1)<m.duration)return false;}
  if(typeof coNuongMotion!=='undefined'&&coNuongMotion.has(u.id))return false;
  if(u._tichDaoAction||u._hongThuongAction||u._kyVanAction||u._tieuPhongAction||u._thayMoAuthoredAction||u.splusAirborneUntil>performance.now())return false;
  const h=u.homeAnchor;return !(h&&(Math.abs(u.x-h.x)>2||Math.abs(u.y-h.y)>2));
 }
 // 0..1: eases in after an action, and is gone within EASE_OUT of leaving the idle, over the first frame or two of the clip.
 function weight(u){
  const rest=atRest(u);let w=weights.get(u);
  if(!w){w={v:rest?1:0,at:now};weights.set(u,w);return w.v;}
  const d=now-w.at;w.at=now;w.v=Math.max(0,Math.min(1,w.v+(rest?d/EASE_IN:-d/EASE_OUT)));
  return w.v*w.v*(3-2*w.v);
 }
 // drawUnit opens and closes the pose; whatever the hero's painter draws in between goes through paint().
 function enter(ctx,u,time){
  if(still()||!u||u.sourceId===BE_AN||cur&&cur.u===u||typeof ctx.getTransform!=='function'||typeof battleCharacterBody!=='function')return false;
  steady(time);const v=weight(u);let pose=null;if(!(u.hp>0))drop(u);
  if(v>.002){
   const m=ctx.getTransform(),body=battleCharacterBody(u),tune=TUNE[u.sourceId]||FALLBACK,h=body.height*m.d;
   if(h>4&&!m.b&&!m.c){
    const p=((now+offset(u))/PERIOD+tune[1])*Math.PI*2,t=[Math.cos(p),Math.sin(p),Math.cos(2*p),Math.sin(2*p),Math.cos(3*p),Math.sin(3*p)];
    const k=v*tune[0]*h/100,face=u.team==='enemy'?-1:1,foot=body.footY*m.d+m.f;
    pose=PATH.map((c,i)=>{let x=0,y=0;for(let j=0;j<6;j++){x+=c[j]*t[j];y+=c[j+6]*t[j];}return {y0:foot-NODES[i]*h,y1:foot-NODES[i]*h+y*k,x:x*k*face};});
   }
  }
  stack.push(cur);cur={u,ctx,pose,v};return true;
 }
 function leave(){cur=stack.pop()||null;}
 // Bend one figure. Everything here is device pixels: `img` is the plain figure as the painter would have drawn it, with its
 // top left corner at ox,oy. The seams between bands sit on whole pixels, so nothing shows there.
 // `q` = how many plate pixels stand for one screen pixel.
 function bands(g,pose,img,ox,oy,w,h,q){
  const n=pose.length,a=pose[n-2],b=pose[n-1],top=oy,bottom=oy+h,rise=b.y0-top;
  // above the last node the lean goes on in a straight line (a tall staff stays straight), the height no longer changes
  const pts=rise>0?pose.concat({y0:top,y1:top+b.y1-b.y0,x:b.x+(b.x-a.x)/(a.y0-b.y0)*rise}):pose;
  const band=(lo,hi,from,to,xLo,xHi)=>{ // rows hi..lo on screen show the figure's rows to..from
   const c0=Math.max(top,to),c1=Math.min(bottom,from);if(!(lo>hi)||!(c1>c0))return;
   const f=(lo-hi)/(from-to),d0=hi+(c0-to)*f,d1=lo-(from-c1)*f,k=(xLo-xHi)/(lo-hi);
   g.setTransform(1,0,k,1,xHi-k*hi,0);g.drawImage(img,0,(c0-oy)*q,w*q,(c1-c0)*q,ox,d0,w,d1-d0);
  };
  let lo=Math.round(pts[0].y1),from=pts[0].y0+(lo-pts[0].y1),x=0;
  band(bottom,lo,bottom,from,0,0); // whatever hangs below the soles stays put
  for(let i=1;i<pts.length&&from>top;i++){
   const p=pts[i-1],e=pts[i],hi=i===pts.length-1&&rise>0?e.y1:Math.round(e.y1);if(hi>=lo)continue;
   const t=(p.y1-hi)/(p.y1-e.y1||1),to=p.y0+(e.y0-p.y0)*t,next=p.x+(e.x-p.x)*t;
   band(lo,hi,from,to,x,next);lo=hi;from=to;x=next;
  }
 }
 // The plain figure (glow included) is painted once per idle frame, about 11 times a second, at screen size with the
 // painter's own quality; every painted frame then only moves its bands, which costs less than resampling the atlas did.
 const plates=new WeakMap();
 function plate(ctx,m,u,img,sx,sy,sw,sh,dx,dy,dw,dh){
  const pad=ctx.shadowBlur>0?Math.ceil(ctx.shadowBlur*2):0,xa=dx*m.a+m.e,xb=(dx+dw)*m.a+m.e;
  const ox=Math.floor(Math.min(xa,xb))-pad,oy=Math.floor(dy*m.d+m.f)-pad,w=Math.ceil(Math.abs(xb-xa))+1+pad*2,h=Math.ceil(dh*m.d)+1+pad*2;
  if(!(w>0&&h>0&&w*h<4e6))return null;
  let p=plates.get(u);if(!p){if(typeof document==='undefined')return null;p={cv:document.createElement('canvas'),key:''};p.g=p.cv.getContext('2d');if(!p.g)return null;plates.set(u,p);}
  const q=h<=280?2:1; // small on screen (a monitor at 1x): twice the pixels, so moving by fractions of a pixel stays sharp
  const key=[img.src||img.width,sx,sy,w,h,(m.a).toFixed(4),(m.e-ox).toFixed(2),(m.f-oy).toFixed(2)].join('|');
  if(p.img!==img||p.key!==key){
   if(p.cv.width<w*q||p.cv.height<h*q){p.cv.width=Math.max(p.cv.width,w*q+4);p.cv.height=Math.max(p.cv.height,h*q+4);}
   const g=p.g;g.setTransform(1,0,0,1,0,0);g.shadowBlur=0;g.shadowColor='rgba(0,0,0,0)';g.clearRect(0,0,p.cv.width,p.cv.height);
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality=ctx.imageSmoothingQuality||'low';g.shadowColor=ctx.shadowColor;g.shadowBlur=ctx.shadowBlur*q;
   g.setTransform(m.a*q,0,0,m.d*q,(m.e-ox)*q,(m.f-oy)*q);g.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh);
   p.img=img;p.key=key;
  }
  p.ox=ox;p.oy=oy;p.w=w;p.h=h;p.q=q;return p;
 }
 function drop(u){const p=plates.get(u);if(p){p.cv.width=p.cv.height=0;plates.delete(u);}}
 // Stands in for ctx.drawImage in the body painters. Returns false when the plain call should run.
 function paint(ctx,img,sx,sy,sw,sh,dx,dy,dw,dh){
  if(!cur||!cur.pose||cur.ctx!==ctx)return false;
  const m=ctx.getTransform();if(m.b||m.c||!(m.d>0))return false;
  const p=plate(ctx,m,cur.u,img,sx,sy,sw,sh,dx,dy,dw,dh);if(!p)return false;
  const blur=ctx.shadowBlur,quality=ctx.imageSmoothingQuality;if(blur)ctx.shadowBlur=0;ctx.imageSmoothingQuality='low';
  bands(ctx,cur.pose,p.cv,p.ox,p.oy,p.w,p.h,p.q);
  ctx.setTransform(m);ctx.imageSmoothingQuality=quality;if(blur)ctx.shadowBlur=blur;return true;
 }
 const bending=ctx=>!!(cur&&cur.pose&&cur.ctx===ctx);
 return {enter,leave,paint,bending,elapsed,off:still,weightOf:u=>weights.get(u)?.v??0,PERIOD,TUNE,PATH,NODES};
})();
