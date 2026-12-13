// Source-time clock: speed applies only to the lead-in; phase markers remain in source units.
function fixedPhaseDuration(hero, kind, originalMs) {
 const configured=VFX_TIMING.heroes?.[hero]?.[kind];
 if(configured==='original')return originalMs;
 return configured??VFX_TIMING.defaults[kind]??originalMs;
}
function makeVfxClock(hero,kind,release,end,speed,originalAtX1){
 const original=Math.max(1,end-release),duration=fixedPhaseDuration(hero,kind,originalAtX1??original);
 return {release,end,speed,original,duration,rate:original/duration};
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
 const lead=clock.release/clock.speed;
 if(elapsed<lead)return elapsed*clock.speed;
 const s=vfxClockSlow(clock);
 if(!s)return clock.release+(elapsed-lead)*clock.rate;
 const w0=lead+(s.at-clock.release)/clock.rate,w1=w0+s.ms/(clock.rate*s.f);
 if(elapsed<w0)return clock.release+(elapsed-lead)*clock.rate;
 if(elapsed<w1)return s.at+(elapsed-w0)*clock.rate*s.f;
 return s.at+s.ms+(elapsed-w1)*clock.rate;
}
function vfxClockWall(clock,source,raw){
 if(source<=clock.release)return source/clock.speed;
 const base=clock.release/clock.speed+(source-clock.release)/clock.rate,s=raw?null:vfxClockSlow(clock);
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
