"""Tiếng TẠM: cắt từ tiếng kim loại ngân và tiếng chém đã có trong game (chỉ cắt, chỉnh mức, làm mềm hai đầu), chờ tiếng của clip gốc."""
import subprocess,numpy as np,json,hashlib,wave
from pathlib import Path
R=Path('@REPO@'); B=R/'assets/audio/sfx'; O=B/'huyen-cam'; O.mkdir(parents=True,exist_ok=True); SR=44100
def pcm(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(f),'-vn','-ac','1','-ar','44100','-f','s16le','-'],capture_output=True,check=True).stdout,np.int16).astype(np.float64)/32768
PX='_pixabay/water-splash-02-352021.mp3'
J=[('basic','nguyet-diep/atk-taiji-faa2a309.wav',0,.9,-7),('basic-hit','huyet-anh/basic-cut-1.wav',0,.7,-5),
 ('ultimate','tu-diep-tien/ultimate.wav',.2,.9,-8),('ultimate-low','tinh-mac/ult-fall.wav',.42,1.2,-6),('ultimate-high','cot-luan-thiet-nu/basic.wav',.3,.64,-6),
 ('ultimate-hit','huyet-anh/ultimate-cross.wav',0,1.6,-3.5),('string','mo-bia-kiem-khach/basic.wav',.06,.45,-11),('ring','nyx/ultimate-vfx.wav',.35,.95,-7),('hit','toa-lien-tu-nu/hit.wav',0,.6,-6)]
rows={}
for role,src,a,d,db in J:
    x=pcm(B/src); y=x[int(a*SR):int((a+d)*SR)].copy(); fi=int(.006*SR); fo=int(min(.45,d*.35)*SR); y[:fi]*=np.linspace(0,1,fi); y[-fo:]*=np.cos(np.linspace(0,np.pi/2,fo))**2
    g=10**(db/20)/np.abs(y).max(); y=y*min(g,8); p=O/f'{role}.wav'
    with wave.open(str(p),'wb') as wv: wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes())
    print(f'{role:14s} đỉnh {np.argmax(np.abs(y))/SR*1000:.0f} ms, mức {20*np.log10(y.std()):.1f} dB'); d=len(y)/SR
    rows[f'huyen-cam-{role}']=dict(file=f'huyen-cam/{role}.wav',source='assets/audio/sfx/'+src,trim=[a,round(d,3)],sha256=hashlib.sha256(p.read_bytes()).hexdigest(),durationMs=round(d*1000),sampleRate=SR,channels=1,provenance=('Pixabay Content License, https://pixabay.com/sound-effects/ (xem _pixabay/index.json)' if src==PX else 'cắt từ tiếng đã có trong game')+'; tạm dùng, chờ tiếng của clip gốc và chủ dự án nghe duyệt')
json.dump(rows,open('@GOC@/t/sfx-rows.json','w'),ensure_ascii=False,indent=1)
