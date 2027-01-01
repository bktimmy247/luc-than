// Idle rhythm of the whole roster (owner 22/12/2026: "đưa mọi tướng dáng idle trong trận đấu về đúng nhịp điệu idle của
// nhân vật bé An vì bé An đang có nhịp idle giống game thương mại dùng spine2D, còn lại ... khá là nhẹ nhàng").
//
// He then saw a first version that also leaned the bodies: "idle thì chỉnh nhịp nhún chân lên xuống chứ ko lắc lư làm méo
// hình nhân vật". So nothing ever moves sideways or bends here.
//
// Measured on the idle frames (optical flow, % of body height): bé An's hips dip and rise 3.5%, twice per 2.83 s loop, one
// dip deeper than the other, on planted feet; the other heroes' frames bob under 2%. So every other hero (1) plays its own
// idle frames once per bé An loop and (2) bobs, on top of those frames, along bé An's own measured hip path: everything
// above the hips goes up and down in one piece, exactly as painted, the soles stay put and only the legs in between fold
// and straighten. A hero that floats or rides something goes up and down whole. Nothing here touches unit.x/y, the clips of
// any action, the HP bar, the shields or the foot shadow. Bé An herself never enters. ?idleSway=0 turns it off.
var idleSway=(function createIdleSway(){
 const PERIOD=2833.333,BE_AN='hero_splus_be_an';
 // bé An's hips, down = plus, % of body height: cos1,sin1,cos2,sin2,cos3,sin3 of one loop. LIFT moves the path a little
 // lower: folding legs reads as a knee bend, stretched legs do not.
 const PATH=[.54,-.08,-.83,1.05,.11,-.10],LIFT=.35;
 // The legs: from the ankles to the hips, share of body height. Below nothing moves, above everything moves as one piece.
 const ANKLE=.05,HIP=.34;
 const FLOATS={hero_splus_bich_diep_thuyen_phu:1,hero_splus_khaos:1,hero_splus_thiet_hac_dao_nhan:1,hero_splus_van_phong:1,hero_splus_ngu_cot_kiem_co:1,hero_splus_kho_lau_cham_nu:1,hero_splus_tu_diep_tien:1,hero_splus_ky_nuong:1};
 // sourceId -> [strength, where bé An's path starts on this hero's own idle loop (0..1)]: measured per hero by
 // scripts/hero/measure-idle-sway.py so a hero that already moves gets less and the two motions add up instead of cancelling.
 const TUNE={dinh_loi:[0.55,0.12],hero_splus_bach_dien:[0.9,0.37],hero_splus_bach_ho_sat_than:[0.77,0.18],hero_splus_bach_nhan_dong_nhan:[0.4,0.78],hero_splus_bich_diep_thuyen_phu:[0.4,0.02],hero_splus_can_hon_phan_quan:[0.65,0.72],hero_splus_chi_dien_hon_su:[0.73,0.5],hero_splus_chu_tuoc_hoa_than:[0.59,0.83],hero_splus_chuc_long_hoa_dong:[0.52,0],hero_splus_co_nuong:[0.79,0.02],hero_splus_cot_luan_thiet_nu:[0.4,0.1],hero_splus_da_diep:[0.88,0.13],hero_splus_dang_lung_ngu_nu:[0.84,0.83],hero_splus_dang_phat_yeu_co:[0.92,0.18],hero_splus_dao_ngau_tuong_quan:[0.79,0.25],hero_splus_dinh_ba_hai_tac_cam:[0.5,0.65],hero_splus_hai_nhan_dong_tu:[0.79,0.22],hero_splus_hau_tho_dia_mau:[1.1,0.65],hero_splus_ho_lo_thon_thien_dong:[0.4,0.03],hero_splus_hoa_co:[0.44,0],hero_splus_hoa_nghiet_nu:[0.4,0.63],hero_splus_hoa_tinh_lan:[0.62,0.03],hero_splus_hong_thuong:[1.03,0.03],hero_splus_huong_hoa_vo_dau_tang:[0.5,0.7],hero_splus_huyen_cam:[0.96,0.83],hero_splus_huyet_anh:[1.05,0.7],hero_splus_khac_an_lao_tuong:[0.42,0.07],hero_splus_khaos:[0.4,0.1],hero_splus_khiet_dan:[0.69,0.03],hero_splus_kho_lau_cham_nu:[0.95,0.47],hero_splus_kim_o_chien_than:[0.88,0.62],hero_splus_kinh_ho_yeu:[0.67,0.72],hero_splus_cu_luc:[0.44,0.92],hero_splus_thanh_nguu:[0.68,0.07],hero_splus_de_vuong:[0.4,0.12],hero_splus_bach_tuc:[0.4,0.93],hero_splus_hoi_khac:[0.49,0.9],hero_splus_bien_sac:[0.4,0.03],hero_splus_tan_nguyet:[0.4,0],hero_splus_lang_thach:[0.4,0.27],hero_splus_hong_tuyen:[0.4,0.02],hero_splus_song_dong:[0.4,0.15],hero_splus_ne_phao:[0.4,0.15],hero_splus_thuy_luan:[0.4,0.1],hero_splus_phong_dien:[0.72,0.23],hero_splus_phu_tram:[0.4,0.65],hero_splus_lan_vu:[0.4,0.85],hero_splus_quy_giap:[0.47,0.08],hero_splus_diem_nuong:[0.4,0.08],hero_splus_bu_nhin:[0.4,0.73],hero_splus_ong_dia:[0.4,0.7],hero_splus_lao_cu:[0.4,0.07],hero_splus_tao_quan:[0.73,0.15],hero_splus_phu_dong:[0.4,0.62],hero_splus_kim_tien:[0.41,0.13],hero_splus_vong_trieu:[0.4,0.92],hero_splus_lim_nuong:[0.4,0.97],hero_splus_luu_ly:[0.4,0.07],hero_splus_anh_dang:[0.4,0.28],hero_splus_xuyen_son:[0.4,0.92],hero_splus_dong_co:[0.4,0.98],hero_splus_bach_tu:[0.4,0.87],hero_splus_tuyet_vo_ngan:[0.89,0.72],hero_splus_ky_nuong:[0.4,0],hero_splus_ky_van:[0.78,0.15],hero_splus_lang_chan:[0.77,0.98],hero_splus_lang_nguyet:[0.84,0.6],hero_splus_lang_tieu:[0.74,0.05],hero_splus_lang_van:[0.81,0.25],hero_splus_linh_dong:[0.4,0],hero_splus_long_ky_lenh_chu:[0.94,0.7],hero_splus_mi_ma:[0.83,0.67],hero_splus_mo_bia_kiem_khach:[0.7,0.15],hero_splus_mong_diep_lang:[0.4,0.02],hero_splus_nam_doc_tieu_vu:[0.7,0.8],hero_splus_nghiep_hoa_tu_la:[0.76,0.13],hero_splus_ngu_cot_kiem_co:[0.4,0.82],hero_splus_nguyet_diep:[0.7,0.28],hero_splus_nyx:[0.44,0.98],hero_splus_qua_nhan_khong_mat:[0.9,0.17],hero_splus_sa_lau_lao_quy:[0.81,0.45],hero_splus_tam_lo_hong_nu:[0.99,0.52],hero_splus_tam_ti_lao_mau:[0.71,0.7],hero_splus_thach_dien_phat_tu:[0.4,0.18],hero_splus_thach_thai_mau:[0.4,0.13],hero_splus_thanh_de_xuan_than:[0.76,0.03],hero_splus_thiet_hac_dao_nhan:[0.4,0.88,1],hero_splus_thiet_phien_ke_nu:[0.4,0.17],hero_splus_thiet_thi_ma_quan:[0.89,0.05],hero_splus_tho_a:[0.4,0.33],hero_splus_tich_dao:[0.93,0.03],hero_splus_tieu_linh:[0.43,0.2],hero_splus_tieu_phong:[0.78,0.35],hero_splus_tinh_mac:[0.58,0.93],hero_splus_toa_lien_tu_nu:[0.4,0.33],hero_splus_toan_ban_thuong_nhan:[0.4,0.75],hero_splus_trieu_cot_ba_bong:[0.79,0.63],hero_splus_truc_nhan_vo_cot:[0.4,0.57],hero_splus_trung_co_dong_tu:[0.4,0.68],hero_splus_tu_diep_tien:[0.4,0.17],hero_splus_van_phong:[0.4,0.55],hero_splus_van_tuong_son_nhan:[0.4,0.83],hero_splus_xich_nhat_dao_dong:[0.57,0.03],luc_anh:[0.4,0.02],ong_hang_pho:[0.81,0.32],thay_mo:[0.86,0.53]};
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
    const p=((now+offset(u))/PERIOD+tune[1])*Math.PI*2,foot=body.footY*m.d+m.f;
    const y=PATH[0]*Math.cos(p)+PATH[1]*Math.sin(p)+PATH[2]*Math.cos(2*p)+PATH[3]*Math.sin(2*p)+PATH[4]*Math.cos(3*p)+PATH[5]*Math.sin(3*p)+LIFT;
    pose={ankle:foot-ANKLE*h,hip:foot-HIP*h,dy:y*v*tune[0]*h/100,whole:!!FLOATS[u.sourceId]};
   }
  }
  stack.push(cur);cur={u,ctx,pose,v};return true;
 }
 function leave(){cur=stack.pop()||null;}
 // Everything here is device pixels: `img` is the plain figure as the painter would have drawn it, with its top left corner
 // at ox,oy and `q` plate pixels to one screen pixel. The seams sit on whole pixels, so nothing shows there.
 function bands(g,pose,img,ox,oy,w,h,q){
  const band=(from,to,at,end)=>{ // the figure's rows from..to, shown on rows at..end
   if(to>from&&end>at)g.drawImage(img,0,(from-oy)*q,w*q,(to-from)*q,ox,at,w,end-at);
  };
  const top=oy,bottom=oy+h,dy=pose.dy;g.setTransform(1,0,0,1,0,0);
  if(pose.whole||pose.ankle>=bottom){band(top,bottom,top+dy,bottom+dy);return;}
  const ground=Math.round(pose.ankle),knee=Math.round(pose.hip+dy),hip=knee-dy;
  if(hip<=top){band(top,bottom,top,bottom);return;}
  band(top,hip,top+dy,knee);band(hip,ground,knee,ground);band(ground,bottom,ground,bottom);
 }
 // The plain figure (glow included) is painted once per idle frame, about 11 times a second, at screen size with the
 // painter's own quality; every painted frame then only moves its three pieces, which costs less than resampling the atlas did.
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
 return {enter,leave,paint,bending,elapsed,off:still,weightOf:u=>weights.get(u)?.v??0,PERIOD,TUNE,PATH,FLOATS};
})();
