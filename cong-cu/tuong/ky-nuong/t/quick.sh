# dựng nhanh: hero.json -> battle.html -> dist
bash @GOC@/t/sync1.sh >@GOC@/t/sync.log 2>&1 || { tail -5 @GOC@/t/sync.log; exit 1; }
cd @REPO@; rm -f dist/assets/vfx/ky-nuong/*; cp assets/vfx/ky-nuong/* dist/assets/vfx/ky-nuong/; cp assets/characters/ky-nuong/* dist/assets/characters/ky-nuong/
python3 - <<'P'
import json
D=json.JSONDecoder(); R='@REPO@/'
def g(s): k='"hero_splus_ky_nuong":{"id":"ky_nuong"'; i=s.index(k)+len('"hero_splus_ky_nuong":'); return i,i+D.raw_decode(s[i:])[1]
a=open(R+'battle.html',encoding='utf8').read(); b=open(R+'dist/battle.html',encoding='utf8').read(); i,j=g(a); k,l=g(b); open(R+'dist/battle.html','w',encoding='utf8').write(b[:k]+a[i:j]+b[l:])
P
