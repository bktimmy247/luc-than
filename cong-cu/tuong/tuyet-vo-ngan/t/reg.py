import json,re
R='@REPO@/'; A='ky_nuong'; K='tuyet_vo_ngan'; As='ky-nuong'; Ks='tuyet-vo-ngan'
hero=json.load(open(R+'assets/characters/tuyet-vo-ngan/hero.json')); meta=json.load(open(R+'assets/characters/tuyet-vo-ngan/runtime-meta.json')); pres=json.load(open(R+'assets/characters/tuyet-vo-ngan/presentation.json'))
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')); B='assets/characters/tuyet-vo-ngan/'
dec=json.JSONDecoder()
def ins(t,anchor,key,val,expect,label):
    """chèn "key":val ngay sau mục "anchor":{…}"""
    n=0;i=0
    while True:
        i=t.find(f'"{anchor}":',i)
        if i<0: break
        j=i+len(anchor)+3
        if t[j] not in '{"': i=j; continue
        _,e=dec.raw_decode(t[j:]); v=val if isinstance(val,str) and val.startswith('RAW') else J(val); add=f',"{key}":{v}'
        t=t[:j+e]+add+t[j+e:]; n+=1; i=j+e+len(add)
    assert n==expect,(label,n); return t
def lines(f): return open(R+f,encoding='utf8').read().split('\n')
def save(f,L): open(R+f,'w',encoding='utf8').write('\n'.join(L))
def find(L,s,k=1):
    x=[i for i,l in enumerate(L) if s in l]; assert len(x)==k,(s[:60],len(x)); return x if k>1 else x[0]
def camp(k):
    c=meta['clips'][k];p=c['pages'][0]; return dict(src=B+p['file'],frames=c['frames'],cols=p.get('cols') or c['cols'],cellW=c['cellW'],cellH=c['cellH'],ms=round(c['durationMs']/c['frames'],4),pivot=c['pivot'],foot=c['foot'],body=c['body'],playbackRate=1)
# ---- index.html
f='index.html'; L=lines(f)
if K not in '\n'.join(L):
    k=hero['kit']; data={**hero['host'],'passive':k['passive'],'skill':{'name':k['basic']['name'],'cost':0,'desc':k['basic']['desc'],'fx':k['basic']['fx']},'ultimate':k['ultimate']}
    m=find(L,'/* AUTHORED_HERO_HOST_V1 */'); 
    dl=[i for i in range(m,m+6) if f'"{A}":{{"he"' in L[i]]; assert len(dl)==1; L[dl[0]]=ins(L[dl[0]],A,K,data,1,'data')
    i=find(L,'Object.assign(CHARACTER_MANIFEST,{'); p=hero['art']['portrait']
    L[i]=ins(L[i],A,K,dict(slug=Ks,displayName=hero['host']['name'],identityVersion=hero['identityVersion'],reference=dict(master=p,runtime=True),assets=dict(master=p,avatar=p,card=p,dialogue=p,icon=p,idle=B+meta['clips']['idle']['pages'][0]['file']),surfaces=hero['surfaces']),1,'manifest')
    i=find(L,'var AUTHORED_DETAIL_IDLE='); d=meta['detail']; c=meta['clips']['idle']
    L[i]=ins(L[i],A,K,dict(src=B+d['file'],cols=d['cols'],frames=d['frames'],cellW=d['cellW'],cellH=d['cellH'],durationMs=d['durationMs'],pivot=c['pivot'],foot=c['foot'],footOffsets=d.get('footOffsets'),frameDurationsMs=d.get('frameDurationsMs') or c.get('frameDurationsMs'),name=hero['host']['name']),1,'detail')
    i=find(L,'var HV_IDLE_PORTRAIT='); L[i]=ins(L[i],A,K,p,1,'portrait')
    n=0
    for i,l in enumerate(L):
        if f'"huyen_cam","thach_dien_phat_tu"' in l: L[i]=l.replace(f'"huyen_cam","thach_dien_phat_tu"',f'"huyen_cam","{K}","thach_dien_phat_tu"'); n+=l.count(f'"huyen_cam","thach_dien_phat_tu"'); print('danh sách',i+1,l.strip()[:50])
    assert n==3,n
    s='\n'.join(L); a="long_ky_lenh_chu: 'ssr', ky_nuong: 'ssr',"; assert s.count(a)==1; s=s.replace(a,a+" tuyet_vo_ngan: 'ssr',").replace('// Thủy: 9 SSR','// Thủy: 11 SSR'); open(R+f,'w',encoding='utf8').write(s)
f='src/domain/hero/hero-tiers.mjs'; s=open(R+f,encoding='utf8').read()
if K not in s: assert s.count(a:="long_ky_lenh_chu: 'ssr', ky_nuong: 'ssr',")==1; open(R+f,'w',encoding='utf8').write(s.replace(a,a+" tuyet_vo_ngan: 'ssr',").replace('// Thủy: 9 SSR','// Thủy: 11 SSR'))
# ---- splus-extras
f='src/domain/hero/splus-extras.mjs'; s=open(R+f,encoding='utf8').read()
if 'TUYET_VO_NGAN' not in s:
    s=s.replace("/* @scaffold:import","import {TUYET_VO_NGAN_HERO} from './tuyet-vo-ngan.mjs';\n/* @scaffold:import",1); assert s.count('\n  /* @scaffold:hero')==1; s=s.replace('\n  /* @scaffold:hero',', TUYET_VO_NGAN_HERO\n  /* @scaffold:hero',1); open(R+f,'w',encoding='utf8').write(s)
# ---- battle.html
f='battle.html'; L=lines(f)
i=[i for i,l in enumerate(L) if 'const authoredIds={' in l]; print('authoredIds',[x+1 for x in i])
for x in i:
    if K not in L[x]: L[x]=ins(L[x],A,K,'hero_splus_tuyet_vo_ngan',1,'ids')
save(f,L)
# ---- folded
f='src/ui/folded/p3-result-motion-body.html'; L=lines(f)
if K not in L[4]:
    c=meta['clips']; d=meta['detail']; r=camp('run'); r.pop('body'); fd=camp('fall-die'); fd.pop('body'); fd.pop('playbackRate')
    L[4]=ins(L[4],A,K,dict(aliases=[K,Ks,'hero_splus_tuyet_vo_ngan'],run=r,idle=dict(src=B+d['file'],frames=d['frames'],cols=d['cols'],cellW=d['cellW'],cellH=d['cellH'],durationMs=d['durationMs'],ms=round(d['durationMs']/d['frames'],4),pivot=c['idle']['pivot']*2,foot=c['idle']['foot']*2),fall=fd),1,'p3'); save(f,L)
f='src/ui/folded/mobile-render-sfx-head.html'; L=lines(f); i=find(L,'const authoredFiles = {')
if Ks not in L[i]:
    ks=[x for x in re.findall(r'"([a-z0-9-]+)":"ky-nuong/',L[i])]; last=ks[-1]; j=L[i].index(f'"{last}":'); e=L[i].index('"',j+len(last)+4)+1; L[i]=L[i][:e]+','+J(hero['sfx'])[1:-1]+L[i][e:]; json.loads(L[i][L[i].index('{'):L[i].rindex('}')+1]); save(f,L)
f='src/ui/folded/afk-chest-runtime-v1-body.html'; L=lines(f)
if K not in '\n'.join(L):
    i=[x for x,l in enumerate(L) if '"hero_splus_ky_nuong":"' in l]; print('afk ids',i)
    for x in i: L[x]=ins(L[x],'hero_splus_'+A,'hero_splus_'+K,K,1,'afkids')
    c=meta['clips']['idle'];pg=c['pages'][0]
    prep=dict(pageFrames=c.get('pageFrames',c['frames']),poster=None,pages=[dict(src=B+pg['file'],cols=pg.get('cols') or c['cols'],rows=pg['rows'],cellW=c['cellW'],cellH=c['cellH'],pivot=c['pivot'],foot=c['foot'],body=c['body'])])
    for mark,v in (('Object.assign(spriteSpecs,{',camp('idle')),('Object.assign(preparationIdlePacks,{',prep),('Object.assign(runSpecs,{',camp('run')),('Object.assign(farmAttackSpecs,{',camp('basic'))):
        x=[i for i,l in enumerate(L) if mark in l and f'"{A}":' in l]; assert len(x)==1,(mark,x); L[x[0]]=ins(L[x[0]],A,K,v,1,mark)
    save(f,L)
f='src/ui/folded/team-3d-v1-body.html'; s=open(R+f,encoding='utf8').read()
if Ks not in s: print('team3d',s.count(f'"{As}",')); s=s.replace(f'"{As}",',f'"{As}","{Ks}",'); open(R+f,'w',encoding='utf8').write(s)
f='src/ui/folded/authored-hero-detail-head.html'; s=open(R+f,encoding='utf8').read()
if K not in s:
    parts=re.findall(r'[^,{}]*\[data-hero-id="'+A+r'"\][^,{}]*',s); print('css',len(parts),parts[:4])
    s=re.sub(r'([^,{}]*\[data-hero-id=")'+A+r'("\][^,{}]*)(,|\{)',lambda m:m.group(1)+A+m.group(2)+','+(m.group(1)+K+m.group(2)).lstrip()+m.group(3),s); print(s.count(K)); css=s; open(R+f,'w',encoding='utf8').write(s)
    open('@GOC@/t/css.txt','w').write(s)
f='src/ui/folded/hero-detail-tabs-body.html'; s=open(R+f,encoding='utf8').read()
if K not in s:
    a="    ky_nuong: { job:"; assert s.count(a)==1; s=s.replace(a,"    tuyet_vo_ngan: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/tuyet-vo-ngan-basic.webp', ultimate: 'assets/ui/skills/tuyet-vo-ngan-ultimate.webp', passive: 'assets/ui/skills/tuyet-vo-ngan-passive.webp' } },\n"+a); open(R+f,'w',encoding='utf8').write(s)
# ---- phụ
f='src/runtime/vfx-timing.json'; s=open(R+f).read()
if Ks not in s: a='"ky-nuong": { "basic": "original", "lead": { "frameMs": 56, "holdFrameMs": 76 }, "ultimate": "original" },'; assert a in s; open(R+f,'w').write(s.replace(a,a+'\n    "tuyet-vo-ngan": { "basic": "original", "lead": { "frameMs": 56, "holdFrameMs": 76 }, "ultimate": "original" },'))
f='src/runtime/authored-alpha-scale.json'; s=open(R+f).read()
if Ks not in s: open(R+f,'w').write(s.rstrip()[:-1].rstrip()+',\n  "tuyet-vo-ngan": {\n    "idle": 1,\n    "run": 1,\n    "basic": 1,\n    "ultimate": 1,\n    "hit": 1,\n    "fall-die": 1\n  }\n}'+('\n' if s.endswith('\n') else ''))
