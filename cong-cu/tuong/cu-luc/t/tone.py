import subprocess,sys,numpy as np
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
B=Path('/home/claude/luc-than/assets/audio/sfx')
def f(p):
    try: x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(p),'-vn','-ac','1','-ar','22050','-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
    except Exception: return None
    if len(x)<4000: return None
    pk=int(np.argmax(np.abs(x))); s=x[pk:pk+8192]; s=np.pad(s,(0,8192-len(s)))*np.hanning(8192); S=np.abs(np.fft.rfft(s))+1e-9; fr=np.fft.rfftfreq(8192,1/22050); m=(fr>80)&(fr<6000); S=S[m]; fr=fr[m]
    flat=np.exp(np.log(S).mean())/S.mean(); top=np.sort(S**2)[-24:].sum()/(S**2).sum(); return (round(top,2),round(float(flat),2),round(float(fr[S.argmax()])),round(pk/22050*1000),round(len(x)/22050,2),str(p.relative_to(B)))
L=[p for p in B.rglob('*') if p.suffix in('.wav','.mp3') and 'cu-luc' not in str(p)]
R=[r for r in ThreadPoolExecutor(4).map(f,L) if r]; R.sort(reverse=True)
for r in R[:70]: print(*r)
