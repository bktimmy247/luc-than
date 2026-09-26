function countByType(trace, type) {
  return trace.filter(event => event?.type === type).length;
}

function firstByType(trace, type) {
  return trace.find(event => event?.type === type) || null;
}

function finiteAt(event) {
  return Number.isFinite(Number(event?.at));
}

export function certifyAuthoredActionTiming(input={}) {
  const trace=Array.isArray(input.trace)?input.trace:[];
  const timeline=input.timeline||null;
  const earlyToleranceMs=Math.max(0,Number(input.earlyToleranceMs??80));
  const lateToleranceMs=Math.max(0,Number(input.lateToleranceMs??220));
  const errors=[];

  if(!timeline) return {ok:false,errors:['TIMELINE_REQUIRED'],expected:null,actual:null,deltas:null};

  const required=['action:start','marker:release','marker:impact','action:complete'];
  for(const type of required){
    const count=countByType(trace,type);
    if(count!==1)errors.push(`${type}:count=${count}`);
  }

  const start=firstByType(trace,'action:start');
  const release=firstByType(trace,'marker:release');
  const impact=firstByType(trace,'marker:impact');
  const complete=firstByType(trace,'action:complete');

  for(const [label,event] of [['start',start],['release',release],['impact',impact],['complete',complete]]){
    if(event&&!finiteAt(event))errors.push(`${label}:at-invalid`);
  }

  if(impact&&Number(impact.duplicateCount||0)!==0)errors.push(`impact:duplicates=${Number(impact.duplicateCount||0)}`);

  const requiredReleaseChannels=Array.isArray(input.requiredReleaseChannels)?input.requiredReleaseChannels:['combinedVfx','sfx'];
  const requiredImpactChannels=Array.isArray(input.requiredImpactChannels)?input.requiredImpactChannels:['damage','status'];
  const releaseChannels=new Set(Array.isArray(release?.channels)?release.channels:[]);
  const impactChannels=new Set(Array.isArray(impact?.channels)?impact.channels:[]);
  for(const channel of requiredReleaseChannels)if(!releaseChannels.has(channel))errors.push(`release:channel-missing=${channel}`);
  for(const channel of requiredImpactChannels)if(!impactChannels.has(channel))errors.push(`impact:channel-missing=${channel}`);

  let actual=null,deltas=null;
  const expected={
    releaseMs:Number(timeline.releaseMs),
    impactMs:Number(timeline.impactMs),
    completeMs:Number(timeline.recoveryEndMs)
  };

  if([start,release,impact,complete].every(finiteAt)){
    const t0=Number(start.at);
    actual={
      releaseMs:Number(release.at)-t0,
      impactMs:Number(impact.at)-t0,
      completeMs:Number(complete.at)-t0
    };
    deltas={
      releaseMs:actual.releaseMs-expected.releaseMs,
      impactMs:actual.impactMs-expected.impactMs,
      completeMs:actual.completeMs-expected.completeMs
    };
    if(!(0<=actual.releaseMs&&actual.releaseMs<actual.impactMs&&actual.impactMs<=actual.completeMs)){
      errors.push('marker-order-invalid');
    }
    for(const key of ['releaseMs','impactMs','completeMs']){
      const delta=deltas[key];
      if(delta < -earlyToleranceMs)errors.push(`${key}:early=${Math.round(delta)}`);
      if(delta > lateToleranceMs)errors.push(`${key}:late=+${Math.round(delta)}`);
    }
  }

  return {ok:errors.length===0,errors,expected,actual,deltas};
}
