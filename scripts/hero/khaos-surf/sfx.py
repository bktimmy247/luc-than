"""Sounds of Khaos's basic attack Cưỡi Mây Quật Bút: layered from recordings already in the repo (Pixabay water, armour, blast and
his own impact) over synthesised low end, water and air. Fixed seed.  python3 scripts/hero/khaos-surf/sfx.py  (numpy, ffmpeg)"""
import numpy as np,subprocess,wave
SR=44100;A='assets/audio/sfx/';rng=np.random.default_rng(5)
def load(p,a=0,d=None):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',A+p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).copy();x=x[int(a*SR):];x=x[:int(d*SR)] if d else x;return x/(np.abs(x).max()+1e-9)
def band(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F*=1/(1+(lo/np.maximum(f,1))**4)*1/(1+(f/hi)**4);return np.fft.irfft(F,len(x))
def nz(d,lo,hi):
    x=band(rng.standard_normal(int(d*SR)),lo,hi);return x/np.abs(x).max()
def env(n,a,r,p=2):
    t=np.arange(n)/SR;return np.clip(t/max(a,1e-4),0,1)*np.exp(-np.maximum(t-a,0)/r)
def bump(n,pk,pw=2.0):
    t=np.linspace(0,1,n);return np.where(t<pk,(t/pk)**pw,((1-t)/(1-pk))**1.4)
def boom(f0,f1,d,r):
    t=np.arange(int(d*SR))/SR;f=f1+(f0-f1)*np.exp(-t/.045);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/r)*np.clip(t/.002,0,1)
def drop(f,d=.09):
    t=np.arange(int(d*SR))/SR;return np.sin(2*np.pi*(f*t+f*3.2*t*t))*np.exp(-t/.022)*np.clip(t/.003,0,1)
def sweep(d,lo0,hi1,pk):
    n=int(d*SR);out=np.zeros(n);k=9
    for i in range(k):
        c=lo0*(hi1/lo0)**(i/(k-1));x=nz(d,c*.8,c*1.25);t=np.linspace(0,1,n);out+=x*np.exp(-((t-pk*(i+1)/k)/.16)**2)
    return out/np.abs(out).max()
def mix(L,ev):
    y=np.zeros(int(L*SR))
    for at,g,x in ev:
        i=int(at*SR);x=x[:len(y)-i] if i+len(x)>len(y) else x
        if i<0 or len(x)<=0:continue
        y[i:i+len(x)]+=g*x
    # small hall
    r=np.zeros_like(y)
    for d,g in((.031,.20),(.047,.16),(.073,.12),(.113,.08),(.161,.05)):k=int(d*SR);r[k:]+=g*y[:-k]
    y=y+band(r,150,4200);y=np.tanh(y*1.15);return y/max(1,np.abs(y).max())*.93
splash=load('_pixabay/water-splash-02-352021.mp3');imp=load('khaos/impact.wav');ex=load('_pixabay/supernatural-explosion-104295.mp3',0,1.6);arm=load('_pixabay/armor-impact-393843.mp3',0,.8)
i=int(np.argmax(np.abs(splash)>.35));splash=splash[max(0,i-300):i+int(1.3*SR)];splash*=np.exp(-np.arange(len(splash))/SR/.55)
i=int(np.argmax(np.abs(arm)>.4));arm=arm[max(0,i-150):]
i=int(np.argmax(np.abs(ex)>.5));ex=ex[max(0,i-400):]
def crack(d,n,lo,hi):
    y=np.zeros(int(d*SR))
    for _ in range(n):
        x=nz(.02,lo,hi)*env(int(.02*SR),.0006,.004);j=rng.integers(0,len(y)-len(x));y[j:j+len(x)]+=x*rng.uniform(.3,1)
    return y/np.abs(y).max()
# action clock (s): the ink gathers from .08, the wave goes at .60 (release), the brush falls at .87 and lands at 1.01.
# Gather and ride are two files: game speed shortens the wind-up only, so the ride starts on the release at any speed.
GATHER=mix(.78,[(.02,.34,nz(.55,60,420)*bump(int(.55*SR),.92)),(.04,.16,sweep(.5,160,700,.95))]+[(.07+.045*k,.15,drop(170+30*k)) for k in range(10)])
RIDE=mix(.56,[(0,.66,nz(.44,110,1500)*bump(int(.44*SR),.62)),(0,.42,boom(90,55,.4,.18)),(.01,.30,splash[:int(.48*SR)]),(.24,.85,sweep(.19,260,3600,.8))])
SLAM=mix(1.45,[(0,1.15,boom(170,36,1.2,.34)),(0,.75,arm),(0,.8,imp),(.006,1.0,splash),(0,.5,ex*np.exp(-np.arange(len(ex))/SR/.45)),(.006,.35,nz(.5,80,500)*env(int(.5*SR),.004,.16))]+[(.32+.08*k,.10,drop(260+rng.uniform(0,160))) for k in range(9)])
for name,x in (('surf-gather',GATHER*.5),('surf-ride',RIDE*.85),('surf-slam',SLAM)):
    n=int(.05*SR);x[-n:]*=np.linspace(1,0,n);w=wave.open(A+f'khaos/{name}.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*31000).astype(np.int16).tobytes());w.close();e=np.abs(x);print(name,len(x)/SR,'peak at',round(int(e.argmax())/SR*1000),'ms')
