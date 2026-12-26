# try.sh <tag> <hp> <atk> <def> <spd> <giây>
cd @GOC@/sim; python3 - $2 $3 $4 $5 <<'P'
import re,sys
f='build/index.html';s=open(f,encoding='utf8').read();i=s.index('"tuyet_vo_ngan":{"he"');j=s.index('"stats":{',i);k=s.index('}',j)+1
s=s[:j]+'"stats":{"hp":%s,"mp":60,"atk":%s,"def":%s,"spd":%s}'%tuple(sys.argv[1:])+s[k:];open(f,'w',encoding='utf8').write(s)
P
rm -f out/$1?.jsonl; SIM_REPO=@REPO@ SIM_FOCUS=tuyet_vo_ngan BASE=${B:-300} bash go.sh $1 9000 $6 >/dev/null; python3 - $1 <<'P'
import json,glob,sys
w=n=0
for f in glob.glob(f'out/{sys.argv[1]}?.jsonl'):
    for l in open(f):
        try:d=json.loads(l)
        except:continue
        for u in d['u']:
            if u[0]=='tuyet_vo_ngan':n+=1;w+=d['win'][0]==u[1]
p=w/n;print(sys.argv,n,'trận',round(p*100,1),'±',round(196*(p*(1-p)/n)**.5,1))
P
