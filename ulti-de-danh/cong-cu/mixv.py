import json,glob,re,subprocess,sys,numpy as np
from scipy.signal import resample_poly
from math import gcd
D=sys.argv[1];out=sys.argv[2];R='@REPO@/';SR=48000
files={}
for f in glob.glob(R+'assets/characters/*/hero.json'):
    files.update(json.load(open(f)).get('sfx',{}))
src=open(R+'src/ui/audio-sfx-runtime.js').read()
files.setdefault('ulti-name','ui/ulti-name.wav')
lv=json.loads(re.search(r'/\*HV_ULT_LEVELS\*/(\{.*?\})/',src).group(1))
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2)
d=json.load(open(D+'/log.json'));N=int(d['n']/30*SR)+SR;m=np.zeros((N,2));lastr=-1e9;last={}
for s in d['sfx']:
    t=s['now']-d['t0']
    if s['priority']<=0:
        if t-lastr<60:continue
        lastr=t
    if t-last.get(s['cue'],-1e9)<70:continue
    last[s['cue']]=t
    if s['cue'] not in files:print('thiếu tiếng',s['cue']);continue
    a=load(R+'assets/audio/sfx/'+files[s['cue']]);g=.38*10**(lv.get(s['cue'],0)/20)*(s['gain'] or 1)
    i=int(t/1000*SR);a=a[:N-i];m[i:i+len(a)]+=a*g
pk=abs(m).max();print('đỉnh',round(pk,3));m*=min(2.2,.89/pk)
m=m[:int(d['n']/30*SR)]
open(D+'/a.f32','wb').write(m.astype(np.float32).tobytes())
subprocess.run(['ffmpeg','-y','-v','error','-framerate','30','-i',D+'/%04d.jpg','-f','f32le','-ar',str(SR),'-ac','2','-i',D+'/a.f32','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','19','-preset','medium','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','160k','-movflags','+faststart',out],check=True)
