import subprocess, numpy as np, sys
clip=sys.argv[1]; W,H=320,180
raw=subprocess.run(['ffmpeg','-v','error','-i',clip,'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
fr=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(int)
# new white-hot core pixels (flash birth): very bright, not present previous frame
core=(fr[...,0]>245)&(fr[...,1]>225)&(fr[...,2]>150)
cx=W//2
print('frame ms coreL coreR newL newR')
for i in range(1,len(fr)):
    n=core[i]&~core[i-1]
    print(i, round(i*1000/24), core[i][:, :cx].sum(), core[i][:, cx:].sum(), n[:, :cx].sum(), n[:, cx:].sum())
a=subprocess.run(['ffmpeg','-v','error','-i',clip,'-ac','1','-ar','24000','-f','s16le','-'],capture_output=True).stdout
s=np.frombuffer(a,np.int16).astype(float)/32768
hop=240; e=np.array([np.sqrt((s[i:i+480]**2).mean()) for i in range(0,len(s)-480,hop)])
flux=np.maximum(0,np.diff(e))
thr=float(sys.argv[2]) if len(sys.argv)>2 else 0.06
last=-1e9
print('audio onsets (ms, jump, level):')
for i,f in enumerate(flux):
    t=(i+1)*hop/24
    if f>thr and t-last>90:
        print(round(t), round(f,3), round(e[i+1],3)); last=t
