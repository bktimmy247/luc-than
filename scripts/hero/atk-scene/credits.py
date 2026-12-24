"""Usage table and licence record of the painted basic attacks' sounds. python3 credits.py <slug>... (heroes already installed)"""
import re,sys,json,os
from sfx import R,REPO
D='artifacts/snd/deb/x/';cp=open(D+'sonic-pi-samples/usr/share/doc/sonic-pi-samples/copyright').read()
A={}
for m in re.finditer(r'Files: etc/samples/(\w+)\.flac\nCopyright: (.+)\nSource: (\S+)\nLicense: (\S+)',cp):A[m.group(1)]=(m.group(2),m.group(3),m.group(4))
rd=open(D+'sonic-pi-samples/usr/share/sonic-pi/samples/README.md').read() # states CC0 for the whole folder
for m in re.finditer(r'\* `:(\w+)` - (\S+/people/([^/]+)/\S+)',rd):A.setdefault(m.group(1),(m.group(3),m.group(2),'CC0'))
fr=open(D+'freedoom/usr/share/doc/freedoom/copyright').read();lic=fr[fr.index('License: BSD-3-clause\n Redistribution')+len('License: BSD-3-clause\n'):];lic=lic.split('\n\n')[0];lic='\n'.join('' if l.strip()=='.' else l[1:] for l in lic.split('\n'))
cfg=json.load(open(REPO+'scripts/hero/atk-scene/heroes.json'));hs=[h for h in cfg if cfg[h].get('sfx') and h in R]
KIND={'boom':'trầm','air':'gió','crack':'vụn vỡ','sweep':'quét','ring':'ngân','gust':'luồng gió'}
U={};rows=[]
for h in hs:
    ex=[];own=[]
    for f in R[h]:
        for l in f['mix']:
            s=l[2]
            if s.startswith('own:'):own.append(s[4:]);s=f'rep:{h}/{s[4:]}'
            elif ':' in s:ex.append(s.split(':')[1])
            if ':' in s:U.setdefault(s,set()).add(h)
    rows.append((cfg[h]['hero'],cfg[h]['name'],len(R[h]),sorted(set(own)),sorted(set(ex))))
src={}
for s,who in sorted(U.items()):
    k,n=s.split(':',1)
    if k=='cc0':a,u,l=A[n];src[s]={'name':n,'author':re.sub(r'^\d{4}\s*','',a),'source':u,'license':'CC0 1.0','via':'Sonic Pi sample library'}
    elif k=='bsd':src[s]={'name':n,'author':'Contributors to the Freedoom project','source':'https://github.com/freedoom/freedoom','license':'BSD-3-Clause'}
    elif k=='px':src[s]={'name':n,'author':'see _pixabay/index.json','source':'assets/audio/sfx/_pixabay/index.json','license':'Pixabay Content License'}
    else:src[s]={'name':n,'author':'already in the game','source':'assets/audio/sfx/'+n+'.wav','license':'game asset'}
    src[s]['heroes']=sorted(who)
d=REPO+'assets/audio/sfx/_sources/';os.makedirs(d,exist_ok=True);json.dump({'note':'Recordings layered into the atk-*.wav files (scripts/hero/atk-scene/sfx.py). Everything else in those files is synthesised.','sources':list(src.values())},open(d+'atk-credits.json','w'),ensure_ascii=False,indent=1);open(d+'FREEDOOM-LICENSE.txt','w').write('Freedoom sound effects\nCopyright (c) 2001-2024 Contributors to the Freedoom project. All rights reserved.\n\n'+lic.strip()+'\n')
out=['# Tiếng của các đòn đánh thường mới','','Mỗi tướng có bộ tiếng riêng, trộn từ ba nguồn: tiếng sẵn có của chính tướng đó, tiếng thu miễn phí được dùng cho game bán hàng, và lớp tự tổng hợp. Bảng này sinh bằng `scripts/hero/atk-scene/credits.py`; một tiếng thu ngoài dùng cho nhiều nhất 3 tướng (đổi cao độ vẫn tính là cùng một tiếng).','',f'Đang có {len(rows)} tướng, {sum(1 for s in U if not s.startswith("rep:"))} tiếng thu ngoài, tiếng dùng nhiều nhất: {max([len(v) for s,v in U.items() if not s.startswith("rep:")] or [0])} tướng.','','| Tướng | Đòn | Số file | Tiếng sẵn có của tướng | Tiếng miễn phí |','|---|---|---|---|---|']
out+=[f'| {a} | {b} | {n} | {", ".join(o) or "không"} | {", ".join(e) or "không"} |' for a,b,n,o,e in rows]
out+=['','## Nguồn và giấy phép','','| Tiếng | Tác giả | Nguồn | Giấy phép | Số tướng dùng |','|---|---|---|---|---|']
out+=[f'| {v["name"]} | {v["author"]} | {v["source"]} | {v["license"]} | {len(v["heroes"])} |' for s,v in src.items() if not s.startswith('rep:')]
out+=['','Freedoom (BSD-3-Clause) yêu cầu kèm thông báo bản quyền: `assets/audio/sfx/_sources/FREEDOOM-LICENSE.txt`.','']
open(REPO+'docs/SFX-DON-DANH-THUONG.md','w').write('\n'.join(out));print(len(rows),'heroes',len(src),'sources')
