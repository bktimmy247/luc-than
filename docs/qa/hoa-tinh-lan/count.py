import subprocess, numpy as np, sys, json
clip = sys.argv[1]
W, H = 320, 180
raw = subprocess.run(['ffmpeg','-v','error','-i',clip,'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(int)
r,g,b = fr[...,0],fr[...,1],fr[...,2]
bright = ((r>235)&(g>190)&(b<200)).sum(axis=(1,2))
mean = fr.mean(axis=(1,2,3))
a = subprocess.run(['ffmpeg','-v','error','-i',clip,'-ac','1','-ar','24000','-f','s16le','-'],capture_output=True).stdout
s = np.frombuffer(a, np.int16).astype(float)/32768
win = 1000  # 1 frame @24fps
rms = [float(np.sqrt((s[i*win:(i+1)*win]**2).mean()+1e-12)) for i in range(len(s)//win)]
for i in range(len(fr)):
    print(f"{i:3d} {i*1000/24:6.0f}ms flash={bright[i]:5d} mean={mean[i]:5.1f} rms={rms[i] if i<len(rms) else 0:.3f}")
