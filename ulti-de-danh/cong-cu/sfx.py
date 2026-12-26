"""Cắt âm từ chính các clip của chủ dự án (chỉ cắt, chỉnh mức, làm mềm hai đầu). Đầu cắt = 15 ms trước đỉnh dốc nhất trong khoảng."""
import subprocess,numpy as np,json,hashlib,wave
from pathlib import Path
R=Path('@REPO@'); O=R/'assets/audio/sfx/huyet-anh'; O.mkdir(parents=True,exist_ok=True); SR=44100
def pcm(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(f),'-vn','-ac','1','-ar','44100','-f','s16le','-'],capture_output=True,check=True).stdout,np.int16).astype(np.float64)/32768
PX='assets/audio/sfx/_pixabay/supernatural-explosion-104295.mp3'
J=[('basic','atk',1.15,.55,0,-6),('basic-cut-1','atk',1.86,.36,1,-5),('basic-cut-2','atk',2.2,.75,1,-4),
 ('ultimate','ulti1',.38,.55,0,-9),('ultimate-vanish','ulti1',1.2,.95,0,-6),
 ('ultimate-cut-1','ulti1',2.15,.4,1,-6),('ultimate-cut-2','ulti1',2.52,.42,1,-6),('ultimate-cut-3','ulti3',1.98,.42,1,-5.5),('ultimate-cut-4','ulti3',2.46,.45,1,-5),
 ('ultimate-cross','ulti2',1.96,.55,1,-4.5),('ultimate-sheath','ulti2',2.78,.32,1,-7),('ultimate-hit',PX,0,1.35,0,-4),('hit','hit',1.18,.55,1,-5)]
rows={}
for role,src,a,d,snap,db in J:
    f=R/src if '/' in src else Path(f'/tmp/ha/src/{src}.mp4'); x=pcm(f)
    if snap:
        w=x[int(a*SR):int((a+.2)*SR)]; h=SR//200; e=np.array([np.sqrt((w[i:i+h]**2).mean()) for i in range(0,len(w)-h,h)]); k=int(np.argmax(np.diff(e))); a=max(0,a+k*h/SR-.012)
    y=x[int(a*SR):int((a+d)*SR)].copy(); fi=int(.004*SR); fo=int(min(.35,d*.35)*SR); y[:fi]*=np.linspace(0,1,fi); y[-fo:]*=np.cos(np.linspace(0,np.pi/2,fo))**2
    g=10**(db/20)/np.abs(y).max(); y=y*min(g,8); p=O/f'{role}.wav'
    with wave.open(str(p),'wb') as wv: wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes())
    F=np.abs(np.fft.rfft(y))**2; fr=np.fft.rfftfreq(len(y),1/SR); top=int(np.argmax(np.abs(y)))/SR
    print(f'{role:18s} cắt {a:.2f}+{d:.2f}s đỉnh tại {top*1000:.0f} ms, mức {20*np.log10(y.std()):.1f} dB, <250Hz {100*F[fr<250].sum()/F.sum():.0f}%, >3k {100*F[fr>3000].sum()/F.sum():.0f}%')
    rows[f'huyet-anh-{role}']=dict(file=f'huyet-anh/{role}.wav',source=src if '/' in src else src+'.mp4',trim=[round(a,3),d],sha256=hashlib.sha256(p.read_bytes()).hexdigest(),durationMs=round(d*1000),sampleRate=SR,channels=1,
      provenance=('Pixabay Content License, freesound_community, https://pixabay.com/sound-effects/ (xem _pixabay/index.json); cắt và chỉnh mức' if '/' in src else 'âm thanh trong clip chủ dự án gửi 22/12/2026; cắt và chỉnh mức, không pha thêm')+'; chờ chủ dự án nghe duyệt')
json.dump(rows,open('/tmp/ha/sfx-rows.json','w'),ensure_ascii=False,indent=1)
