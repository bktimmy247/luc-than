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
function vfxClockAge(clock,elapsed){
 const lead=clock.release/clock.speed;
 return elapsed<lead?elapsed*clock.speed:clock.release+(elapsed-lead)*clock.rate;
}
function vfxClockWall(clock,source){
 return source<=clock.release?source/clock.speed:clock.release/clock.speed+(source-clock.release)/clock.rate;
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
