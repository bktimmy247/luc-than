"""Layered sounds of the painted basic attacks. python3 sfx.py <slug>...  (numpy, ffmpeg)
Recipes live in sfx_recipes.py: per hero a few files, each a list of layers. A layer is
  (at seconds, gain, source, {options})  with source =
    own:<file>   a recording this hero already has in assets/audio/sfx/<slug>/
    cc0:<name>   Sonic Pi sample library (CC0)          bsd:<name>  Freedoom (BSD-3-Clause)          px:<file>  repo's Pixabay files
    or a synth: boom air crack sweep ring gust
Every outside recording may serve MAXUSE heroes at most (a changed pitch still counts as the same sound). Writes <BAKED>/<slug>/*.wav,
heroes.json "sfx", and the usage table."""
import numpy as np,subprocess,wave,sys,json,os,zlib
R=__import__(os.environ.get("RECIPES","sfx_recipes")).R
SR=44100;REPO=os.environ.get('REPO','./');A=REPO+'assets/audio/sfx/';RAW='artifacts/snd/raw/';BAKED=os.environ.get('BAKED','artifacts/atk-scene/');MAXUSE=3
CFG=os.environ.get('CFG',REPO+'scripts/hero/atk-scene/heroes.json')
C={}
def load(p):
    if p not in C:
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).copy();assert len(x),p;C[p]=x/(np.abs(x).max()+1e-9)
    return C[p]
def path(s,h):
    k,n=s.split(':',1);return {'own':A+h+'/'+n+'.wav','cc0':RAW+'pi/'+n+'.wav','bsd':RAW+'fd/'+n+'.wav','px':A+'_pixabay/'+n+'.mp3','rep':A+n+'.wav'}[k]
def band(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F*=1/(1+(lo/np.maximum(f,1))**4)*1/(1+(f/hi)**4);return np.fft.irfft(F,len(x))
def nm(x):return x/(np.abs(x).max()+1e-9)
class S:
    def __init__(s,seed):s.g=np.random.default_rng(seed)
    def nz(s,d,lo,hi):return nm(band(s.g.standard_normal(int(d*SR)),lo,hi))
    def boom(s,f0=150,f1=40,d=.9,r=.28):t=np.arange(int(d*SR))/SR;f=f1+(f0-f1)*np.exp(-t/.045);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/r)*np.clip(t/.002,0,1)
    def air(s,d=.4,lo=200,hi=2500,pk=.7,pw=2.):n=int(d*SR);t=np.linspace(0,1,n);return s.nz(d,lo,hi)*np.where(t<pk,(t/pk)**pw,((1-t)/(1-pk+1e-6))**1.5)
    def crack(s,d=.4,n=30,lo=900,hi=7000,r=.15,g=.02):
        y=np.zeros(int(d*SR)+int(g*SR)+2)
        for _ in range(n):
            j=int(min(d*.98,s.g.exponential(r))*SR);x=s.nz(g,lo,hi)*np.exp(-np.arange(int(g*SR))/SR/(g/4));y[j:j+len(x)]+=x*s.g.uniform(.25,1)
        return nm(y)
    def sweep(s,d=.3,lo=250,hi=3000,pk=.75):
        n=int(d*SR);o=np.zeros(n);t=np.linspace(0,1,n)
        for i in range(9):c=lo*(hi/lo)**(i/8);o+=s.nz(d,c*.8,c*1.25)*np.exp(-((t-pk*(i+1)/9)/.16)**2)
        return nm(o)
    def ring(s,f=900,d=1.,r=.3,p=(1,2.76,5.4,8.93),b=.002):t=np.arange(int(d*SR))/SR;return nm(sum(np.sin(2*np.pi*f*q*t+i)*np.exp(-t/(r/(1+.7*i)))/(1+i*.8) for i,q in enumerate(p)))*np.clip(t/b,0,1)
    def gust(s,d=.6,lo=80,hi=700,f=9):n=int(d*SR);t=np.arange(n)/SR;return s.nz(d,lo,hi)*(.55+.45*np.sin(2*np.pi*f*t+s.g.uniform(0,6)))*np.sin(np.pi*np.linspace(0,1,n))**.8
class S2(S):
    def knock(s,f=420,d=.3,r=.05,n=1,gap=.07):
        t=np.arange(int(.25*SR))/SR;one=(np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*2.41*t)+.3*np.sin(2*np.pi*f*4.1*t))*np.exp(-t/r)+.5*s.nz(.25,f,f*6)*np.exp(-t/.008);y=np.zeros(int((d+gap*n+.3)*SR))
        for i in range(n):j=int(i*gap*SR);y[j:j+len(one)]+=one*(.75+.25*s.g.random())
        return nm(y)
    def bubble(s,d=.5,n=14,f0=260,f1=900):
        y=np.zeros(int((d+.15)*SR))
        for _ in range(n):
            t=np.arange(int(.1*SR))/SR;f=s.g.uniform(f0,f1);x=np.sin(2*np.pi*(f*t+f*3*t*t))*np.exp(-t/.025)*np.clip(t/.003,0,1);j=int(s.g.uniform(0,d)*SR);y[j:j+len(x)]+=x*s.g.uniform(.3,1)
        return nm(y)
    def splash(s,d=.9,r=.25,lo=500,hi=6500):n=int(d*SR);t=np.arange(n)/SR;return nm(s.nz(d,lo,hi)*np.exp(-t/r)*np.clip(t/.004,0,1)*(.6+.4*s.nz(d,3,22))+.5*s.nz(d,120,900)*np.exp(-t/(r*.5)))
    def pluck(s,f=220,d=.9,b=.996):
        N=int(SR/f);buf=list(s.g.uniform(-1,1,N));o=np.zeros(int(d*SR))
        for i in range(len(o)):o[i]=buf[i%N];buf[i%N]=b*.5*(buf[i%N]+buf[(i+1)%N])
        return nm(o)
    def zap(s,d=.35,f=90,r=.12):n=int(d*SR);t=np.arange(n)/SR;return nm(np.sign(np.sin(2*np.pi*f*t+3*np.sin(2*np.pi*37*t)))*s.nz(d,800,8000)*np.exp(-t/r)+.7*s.nz(d,2500,12000)*np.exp(-t/.03))
    def voice(s,f=140,d=.6,vow=(700,1200,2600),glide=.8,rough=.25):
        n=int(d*SR);t=np.arange(n)/SR;ff=f*(1+(glide-1)*t/d)*(1+.02*np.sin(2*np.pi*6*t));ph=np.cumsum(ff)/SR;x=(ph%1)*2-1+rough*s.nz(d,60,3000);o=sum(band(x,v*.86,v*1.16)*g for v,g in zip(vow,(1,.7,.35)));return nm(o*np.sin(np.pi*np.clip(t/d,0,1))**.6)
def layer(z,h,src,o):
    if ':' in src:
        x=load(path(src,h)).copy();x=x[int(o.get('a',0)*SR):]
        if o.get('on',1) and 'a' not in o:i=int(np.argmax(np.abs(x)>o.get('th',.25)));x=x[max(0,i-200):]
        if 'rate' in o:x=np.interp(np.arange(0,len(x)-1,o['rate']),np.arange(len(x)),x)
        if 'd' in o:x=x[:int(o['d']*SR)]
        if o.get('rev'):x=x[::-1].copy()
        x=nm(x);n=len(x);f=min(n//3,int(o.get('out',.08)*SR));x[-f:]*=np.linspace(1,0,f)**1.3;x[:60]*=np.linspace(0,1,60)
    else:x=getattr(z,src)(**{k:v for k,v in o.items() if k not in('lo2','hi2','r2','in2')})
    if 'lo2' in o or 'hi2' in o:x=nm(band(x,o.get('lo2',20),o.get('hi2',18000)))
    if 'r2' in o:x=x*np.exp(-np.arange(len(x))/SR/o['r2'])
    if 'in2' in o:k=min(len(x),int(o['in2']*SR));x=x.copy();x[:k]*=np.linspace(0,1,k)**1.6
    return x
LV={'gather':(-23,.45),'move':(-18,.8),'hit':(-12.5,.97)}
def render(h,f,z):
    y=np.zeros(int(f['len']*SR))
    for at,g,src,o in f['mix']:
        x=layer(z,h,src,o);i=int(at*SR);x=x[:max(0,len(y)-i)];y[i:i+len(x)]+=g*x
    if f.get('hall',1):
        r=np.zeros_like(y)
        for d,g in((.031,.20),(.047,.16),(.073,.12),(.113,.08),(.161,.05)):k=int(d*SR);r[k:]+=g*f.get('hall',1)*y[:-k]
        y=y+band(r,150,4200)
    y=band(y,28,16000);n=int(min(.09,f['len']/4)*SR);y[-n:]*=np.linspace(1,0,n)
    # loudness: strongest 250 ms to the level of its kind, then a soft ceiling
    lv,pk=LV[f['kind']];w=min(len(y),int(.25*SR));e=np.convolve(y**2,np.ones(w)/w,'valid').max()**.5;y=y*10**(lv/20)/e;return np.tanh(y/pk*1.05)*pk
def use():
    U={}
    for h,F in R.items():
        for f in F:
            for l in f['mix']:
                if ':' in l[2]:k=l[2] if not l[2].startswith('own:') else f'rep:{h}/{l[2][4:]}';U.setdefault(k,set()).add(h)
    return U
if __name__=='__main__':
    U=use();bad={k:sorted(v) for k,v in U.items() if len(v)>MAXUSE};assert not bad,bad
    cfg=json.load(open(CFG))
    for h in sys.argv[1:]:
        z=S2(zlib.crc32(h.encode()));L=[]
        for f in R[h]:
            y=render(h,f,z);p=f'{BAKED}{h}/{f["file"]}.wav';w=wave.open(p,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32000).astype('<i2').tobytes());w.close()
            e=np.abs(y);print(h,f['file'],f['len'],'peak',round(e.argmax()/SR*1000),'ms',round(20*np.log10(e.max()),1),'dB rms',round(20*np.log10(np.sqrt((y**2).mean())),1))
            L.append({'file':f['file'],'at':f['at'],**({'lead':f['lead']} if f.get('lead') else {}),**({'hit':f['hit']} if 'hit' in f else {}),'layers':[l[2] for l in f['mix']]})
        cfg[h]['sfx']=L
    json.dump(cfg,open(CFG,'w'),ensure_ascii=False,indent=1);open(CFG,'a').write('\n')
