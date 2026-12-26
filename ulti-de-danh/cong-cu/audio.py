import subprocess,numpy as np,sys
for n in 'atk hit falldie run ulti1 ulti2 ulti3'.split():
    r=subprocess.run(['ffmpeg','-v','error','-i',f'/tmp/ha/src/{n}.mp4','-vn','-ac','1','-ar','44100','-f','s16le','-'],capture_output=True).stdout
    x=np.frombuffer(r,np.int16)/32768; h=441; k=len(x)//h; e=np.sqrt((x[:k*h].reshape(k,h)**2).mean(1)); e=np.convolve(e,np.ones(3)/3,'same')
    d=np.diff(e,prepend=0); on=[]
    for i in np.argsort(-d):
        if d[i]<.18*d.max() or len(on)>9: break
        if all(abs(i-j)>8 for j in on): on.append(i)
    print(n,'peak %.2f rms %.3f'%(np.abs(x).max(),np.sqrt((x**2).mean())),'onsets',[f'{i/100:.2f}' for i in sorted(on)],'env/100ms',' '.join('%d'%(100*e[i:i+10].max()) for i in range(0,k,10)))
