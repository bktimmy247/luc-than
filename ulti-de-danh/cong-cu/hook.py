import sys
p,js=sys.argv[1:3]; s=open(p,encoding='utf8').read(); J=open(js,encoding='utf8').read().rstrip('\n')
def r(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
r(" if(u.hp<=0&&m?.kind!=='fall-die')return;\n const kind=m?m.kind:'idle';"," if(u.hp<=0&&m?.kind!=='fall-die')return;\n if(m?.acting&&drawAuthoredActingBody(ctx,u,def,m,elapsed,time))return;\n const kind=m?m.kind:'idle';")
r("  if(cin.wash&&!authoredFlourishSkip())drawAuthoredFlourishWashGround(","  if(info.acting)drawAuthoredActingLayers(ctx,info,age,'floor');\n  if(cin.wash&&!authoredFlourishSkip())drawAuthoredFlourishWashGround(")
r("  if(info.shadow||spec.cuts)drawAuthoredCuts(ctx,info,age);","  if(info.shadow||spec.cuts)drawAuthoredCuts(ctx,info,age);\n  if(info.acting)drawAuthoredActingLayers(ctx,info,age,'over');")
r("  if(spec.shadowStep||spec.cuts)vfxKeys.push(...authoredCutClips(spec));","  if(spec.acting)vfxKeys.push(...authoredActingClips(spec.acting));\n  if(spec.shadowStep||spec.cuts)vfxKeys.push(...authoredCutClips(spec));")
r("  if(!clipLeads)armMotion();\n  if(info.shadow)","  if(spec.acting&&info.targets[0]&&getUnit(info.targets[0])){info.acting=authoredActingPlan(spec.acting,actor,getUnit(info.targets[0]));info.lungeTargetId=info.acting.targetId;}\n  if(!clipLeads)armMotion();\n  if(info.acting){const mo=authoredMotions.get(actor.id);if(mo)mo.acting=info;}\n  if(info.shadow)")
k="function authoredCutClips(spec){"; r(k,J+"\n"+k); open(p,'w',encoding='utf8').write(s)
