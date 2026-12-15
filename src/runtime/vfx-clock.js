// Source-time clock: speed applies only to the lead-in; phase markers remain in source units.
function fixedPhaseDuration(hero, kind, originalMs) {
 const configured=VFX_TIMING.heroes?.[hero]?.[kind];
 if(configured==='original')return originalMs;
 return configured??VFX_TIMING.defaults[kind]??originalMs;
}
function makeVfxClock(hero,kind,release,end,speed,originalAtX1,lead){
 const original=Math.max(1,end-release),duration=fixedPhaseDuration(hero,kind,originalAtX1??original);
 const clock={release,end,speed,original,duration,rate:original/duration};
 // Optional lead warp (phase A, see vfxLeadPlan): {src:[0..release], wall:[0..]} breakpoints in the same units as
 // the plain lead's source ms; the clock speed (game speed x tempo) divides the wall side, exactly like release/speed. Clocks without `lead` keep the old mapping.
 if(lead&&Array.isArray(lead.src)&&lead.src.length>1)clock.lead={src:lead.src.slice(),wall:lead.wall.map(w=>w/speed)};
 return clock;
}
// Phase A (the lead-in before release) on the wall clock. Plain clocks: release/speed.
function vfxClockLeadWall(clock){const l=clock.lead;return l?l.wall[l.wall.length-1]:clock.release/clock.speed;}
function vfxLeadInterp(xs,ys,x){
 if(x<=xs[0])return ys[0];
 for(let i=1;i<xs.length;i++)if(x<=xs[i]){const d=xs[i]-xs[i-1];return d>0?ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/d:ys[i];}
 return ys[ys.length-1];
}
// Owner 15/12/2026: "phase A là lúc ra đòn khá chậm chạp, phase B vfx bay ra thì khá ổn". Most basic clips are
// 18 frames over 3-6 s of source time, so the wind-up before release crawled at ~170-210 ms per drawing. This
// plan replays the SAME frames on a snappier schedule: the wind-up frames at cfg.frameMs each, then the last
// cfg.holdFrames drawings before release (the cocked pose = anticipation) a little longer, at cfg.holdFrameMs,
// so the pose still reads before the release snaps. Each part only ever gets faster than the authored x1 lead
// (source/tempo). Returns null when nothing would get faster, so already-snappy heroes keep the plain clock.
function vfxLeadPlan(release,frameSrc,tempo,cfg){
 const r=Number(release),f=Number(frameSrc),t=Math.max(0.01,Number(tempo)||1);
 if(!cfg||!(r>0)||!(f>0))return null;
 const holdSrc=Math.min(r,Math.max(0,Number(cfg.holdFrames)||0)*f),windSrc=r-holdSrc;
 const windOld=windSrc/t,holdOld=holdSrc/t;
 const windNew=Math.min(windOld,windSrc/f*(Number(cfg.frameMs)||Infinity));
 const holdNew=Math.min(holdOld,holdSrc/f*(Number(cfg.holdFrameMs)||Infinity));
 if(windOld+holdOld-(windNew+holdNew)<1)return null;
 // `wall` is stored x tempo: makeVfxClock divides it by the clock speed (game speed x tempo), like the plain lead.
 const src=[0],wall=[0];
 if(windSrc>0){src.push(windSrc);wall.push(windNew*t);}
 if(holdSrc>0){src.push(r);wall.push((windNew+holdNew)*t);}
 return {src,wall};
}
function vfxLeadConfig(hero,kind){
 const h=VFX_TIMING.heroes?.[hero]?.lead;
 if(h==='original')return null;
 const base=VFX_TIMING.lead?.[kind];
 return base?{...base,...(h&&typeof h==='object'?h:{})}:null;
}
// Optional slow-motion window (hero.json actions.<kind>.cinematic.slowmo, owner 12/12/2026 Lăng Tiêu ulti mẫu):
// clock.slow={at,ms,factor} in SOURCE ms after release. Inside it source time runs at rate*factor, so the hit pose,
// the VFX and every marker wait slow down together and the action simply lasts a little longer on the wall.
// Clocks without `slow` keep the exact old mapping. `raw` ignores the window (body-frame spreading uses it).
function vfxClockSlow(clock){
 const s=clock&&clock.slow;if(!s)return null;
 const at=Math.max(clock.release,Number(s.at)||0),ms=Math.max(0,Number(s.ms)||0),f=Math.min(1,Math.max(.05,Number(s.factor)||1));
 return ms>0&&f<1?{at,ms,f}:null;
}
function vfxClockAge(clock,elapsed){
 const lead=vfxClockLeadWall(clock);
 if(elapsed<lead)return clock.lead?vfxLeadInterp(clock.lead.wall,clock.lead.src,elapsed):elapsed*clock.speed;
 const s=vfxClockSlow(clock);
 if(!s)return clock.release+(elapsed-lead)*clock.rate;
 const w0=lead+(s.at-clock.release)/clock.rate,w1=w0+s.ms/(clock.rate*s.f);
 if(elapsed<w0)return clock.release+(elapsed-lead)*clock.rate;
 if(elapsed<w1)return s.at+(elapsed-w0)*clock.rate*s.f;
 return s.at+s.ms+(elapsed-w1)*clock.rate;
}
function vfxClockWall(clock,source,raw){
 if(source<=clock.release)return clock.lead?vfxLeadInterp(clock.lead.src,clock.lead.wall,source):source/clock.speed;
 const base=vfxClockLeadWall(clock)+(source-clock.release)/clock.rate,s=raw?null:vfxClockSlow(clock);
 if(!s||source<=s.at)return base;
 return base+(Math.min(source,s.at+s.ms)-s.at)/clock.rate*(1/s.f-1);
}

// Legacy generic release: flight, hit-stop and impact hold share one fixed phase.
function commonVfxPhase(sourceId, kind, flight, extraProjectiles, reducedMotion) {
 const slug=String(sourceId || '').replace(/^hero_splus_/, '').replaceAll('_','-');
 const hitStop=reducedMotion?0:(kind==='ultimate'?150:kind==='skill'?90:55);
 const hold=320+(kind==='ultimate'?220:0);
 const original=flight+extraProjectiles*70+hitStop+hold;
 const duration=fixedPhaseDuration(slug,kind,original), scale=duration/original;
 return {duration,scale,flight:flight*scale,volleyGap:70*scale,hitStop:hitStop*scale,impactHold:hold*scale};
}
function commonProjectileHold(phase, index, originalHold) {
 return Math.max(0, Math.min(originalHold * phase.scale, phase.duration - index * phase.volleyGap - phase.flight));
}
