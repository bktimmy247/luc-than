# dựng nhanh: hero.json -> battle.html -> dist
bash /root/cl/t/sync1.sh >/root/cl/t/sync.log 2>&1 || { tail -5 /root/cl/t/sync.log; exit 1; }
cd /home/claude/luc-than; rm -f dist/assets/vfx/cu-luc/*; cp assets/vfx/cu-luc/* dist/assets/vfx/cu-luc/; cp assets/characters/cu-luc/* dist/assets/characters/cu-luc/
python3 - <<'P'
import json
D=json.JSONDecoder(); R='/home/claude/luc-than/'
def g(s): k='"hero_splus_cu_luc":{"id":"cu_luc"'; i=s.index(k)+len('"hero_splus_cu_luc":'); return i,i+D.raw_decode(s[i:])[1]
a=open(R+'battle.html',encoding='utf8').read(); b=open(R+'dist/battle.html',encoding='utf8').read(); i,j=g(a); k,l=g(b); open(R+'dist/battle.html','w',encoding='utf8').write(b[:k]+a[i:j]+b[l:])
P
