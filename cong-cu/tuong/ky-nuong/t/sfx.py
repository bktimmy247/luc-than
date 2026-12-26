"""Tiếng TẠM: cắt từ tiếng nước đã có trong game (chỉ cắt, chỉnh mức, làm mềm hai đầu), chờ tiếng của clip gốc."""
import subprocess,numpy as np,json,hashlib,wave
from pathlib import Path
R=Path('@REPO@'); B=R/'assets/audio/sfx'; O=B/'ky-nuong'; O.mkdir(parents=True,exist_ok=True); SR=44100
def pcm(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(f),'-vn','-ac','1','-ar','44100','-f','s16le','-'],capture_output=True,check=True).stdout,np.int16).astype(np.float64)/32768
PX='_pixabay/water-splash-02-352021.mp3'
J=[('basic','trieu-cot-ba-bong/atk-surge-06151571.wav',0,.42,-7),('basic-hit','dang-lung-ngu-nu/basic-hit.wav',.08,.92,-4.5),
 ('ultimate','dinh-ba-hai-tac-cam/ult-cast.wav',.55,1.5,-8),('ultimate-swap','bich-diep-thuyen-phu/basic.wav',.1,.8,-7),('ultimate-land',PX,.17,1.1,-5),
 ('ultimate-wave','dinh-ba-hai-tac-cam/ultimate-vfx.wav',0,1.5,-5),('ultimate-lock','trieu-cot-ba-bong/atk-jaws-cd97f26c.wav',0,.8,-5),('ultimate-hit','dinh-ba-hai-tac-cam/ult-burst.wav',.08,2.0,-3.5),('hit','dang-lung-ngu-nu/hit.wav',0,.43,-6)]
rows={}
for role,src,a,d,db in J:
    x=pcm(B/src); y=x[int(a*SR):int((a+d)*SR)].copy(); fi=int(.006*SR); fo=int(min(.45,d*.35)*SR); y[:fi]*=np.linspace(0,1,fi); y[-fo:]*=np.cos(np.linspace(0,np.pi/2,fo))**2
    g=10**(db/20)/np.abs(y).max(); y=y*min(g,8); p=O/f'{role}.wav'
    with wave.open(str(p),'wb') as wv: wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes())
    print(f'{role:14s} đỉnh {np.argmax(np.abs(y))/SR*1000:.0f} ms, mức {20*np.log10(y.std()):.1f} dB'); d=len(y)/SR
    rows[f'ky-nuong-{role}']=dict(file=f'ky-nuong/{role}.wav',source='assets/audio/sfx/'+src,trim=[a,round(d,3)],sha256=hashlib.sha256(p.read_bytes()).hexdigest(),durationMs=round(d*1000),sampleRate=SR,channels=1,provenance=('Pixabay Content License, https://pixabay.com/sound-effects/ (xem _pixabay/index.json)' if src==PX else 'cắt từ tiếng nước đã có trong game')+'; tạm dùng, chờ tiếng của clip gốc và chủ dự án nghe duyệt')
json.dump(rows,open('@GOC@/t/sfx-rows.json','w'),ensure_ascii=False,indent=1)
