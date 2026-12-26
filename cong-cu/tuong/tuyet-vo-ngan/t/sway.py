import json,re,subprocess
from PIL import Image
R='@REPO@/';B=R+'assets/characters/tuyet-vo-ngan/';c=json.load(open(B+'runtime-meta.json'))['clips']['idle'];p=c['pages'][0]
im=Image.open(B+p['file']).convert('RGBA');n=c['frames'];co=p.get('cols') or c['cols'];w,h=c['cellW'],c['cellH'];k=200/c['body']
S=Image.new('RGBA',(3200,1920))
for i in range(60):
    f=int(i/60*n);q=im.crop((f%co*w,f//co*h,f%co*w+w,f//co*h+h)).resize((round(w*k),round(h*k)),Image.LANCZOS);t=Image.new('RGBA',(320,320));t.paste(q,(round(160-c['pivot']*k),round(270-c['foot']*k)));S.paste(t,(i%10*320,i//10*320))
S.save('@GOC@/sway/tuyet_vo_ngan.png',compress_level=1);json.dump({'tuyet_vo_ngan':{'src':'hero_splus_tuyet_vo_ngan','team':'player','ph':0}},open('@GOC@/sway/meta-0.json','w'))
o=subprocess.run(['python3',R+'scripts/hero/measure-idle-sway.py','@GOC@/sway'],capture_output=True,text=True).stdout;print(o)
v=re.search(r'\[([\d.]+), ([\d.]+)\]',o);f=R+'src/runtime/idle-sway.js';s=open(f).read();row=f'hero_splus_tuyet_vo_ngan:[{float(v[1]):g},{float(v[2]):g}]'
s=re.sub(r'hero_splus_tuyet_vo_ngan:\[[^\]]*\],','',s);a='hero_splus_ky_nuong:[';assert s.count(a)==1;open(f,'w').write(s.replace(a,row+','+a));print(row)
