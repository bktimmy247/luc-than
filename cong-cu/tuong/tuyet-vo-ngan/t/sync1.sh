cd @REPO@; node @GOC@/t/hero.mjs
N=$(ls assets/characters/tuyet-vo-ngan | grep ^portrait-); grep -rl "tuyet-vo-ngan/portrait-[0-9a-f]\{8\}" index.html battle.html src | xargs sed -i -E "s#tuyet-vo-ngan/portrait-[0-9a-f]{8}\.webp#tuyet-vo-ngan/$N#g"
python3 - <<'P'
import json,re
R='@REPO@/'; h=json.load(open(R+'assets/characters/tuyet-vo-ngan/hero.json')); J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
L=open(R+'index.html',encoding='utf8').read().split('\n'); k=h['kit']; n=0
for i,l in enumerate(L):
    p=l.find('"tuyet_vo_ngan":{"he"')
    if p>=0:
        q=p+len('"tuyet_vo_ngan":'); _,e=json.JSONDecoder().raw_decode(l[q:]); L[i]=l[:q]+J({**h['host'],'passive':k['passive'],'skill':{'name':k['basic']['name'],'cost':0,'desc':k['basic']['desc'],'fx':k['basic']['fx']},'ultimate':k['ultimate']})+l[q+e:]; n+=1
assert n==1; open(R+'index.html','w',encoding='utf8').write('\n'.join(L))
P
node @GOC@/t/pres.mjs >/dev/null; node scripts/hero/resync-authored-runtime.mjs; (cd @GOC@/sim; node payload.mjs >/dev/null; node refold.mjs); node scripts/ui/sync-status-icons.mjs
