"""Tiếng đòn đánh thường của các tướng dùng khối `act` (Kỳ Nương, Huyền Cầm, Tuyết Vô Ngân).
python3 scripts/hero/act-sfx.py   (numpy, ffmpeg; dùng bộ trộn của scripts/hero/atk-scene/sfx.py)
Chỉ dùng tiếng game đã có và lớp tự tổng hợp, không tải thêm gì. Cú chạm nằm ngay đầu file để nổ đúng lúc trừ máu.
`atk`, `atk-hit` là tệp mới vì tuyệt kỹ của Huyền Cầm và Tuyết Vô Ngân đang dùng tiếng `basic`, `basic-hit` cũ.
Nguồn đọc từ git (bản trước khi trộn), nên chạy lại bao nhiêu lần cũng ra cùng một kết quả."""
import sys,wave,json,hashlib,subprocess,tempfile,os
import numpy as np
from pathlib import Path
R=Path(__file__).resolve().parents[2];sys.path.insert(0,str(R/'scripts/hero/atk-scene'));os.chdir(R)
import sfx as M
BASE='8499f93';A=R/'assets/audio/sfx';T=Path(tempfile.mkdtemp())
def old(p):
    q=T/p.replace('/','_')
    if not q.exists():q.write_bytes(subprocess.run(['git','show',f'{BASE}:assets/audio/sfx/{p}'],capture_output=True,check=True).stdout)
    return q
M.path=lambda s,h:str(old({'own':f'{h}/{s.split(":",1)[1]}.wav','px':f'_pixabay/{s.split(":",1)[1]}.mp3'}[s.split(':',1)[0]]))
# role: (len, level dB of the loudest 250 ms, ceiling, hall, layers)
J={
'ky-nuong':{
 # quân cờ gỗ đập vào người, nước dội lên thành cột, người rơi xuống đánh thịch (505 ms sau cú khựng ~110 ms)
 'basic-hit':(1.35,-13,.9,.8,[(0,1.,'knock',dict(f=310,r=.045)),(0,1.1,'boom',dict(f0=170,f1=46,d=.6,r=.16)),(.0,.55,'own:basic-hit',dict(a=.24,d=.9,out=.3)),(.09,.75,'px:water-splash-02-352021',dict(a=.2,d=.8,out=.35)),(.1,.28,'sweep',dict(d=.32,lo=250,hi=2600,pk=.5)),(.61,.75,'boom',dict(f0=105,f1=42,d=.4,r=.1)),(.61,.3,'splash',dict(d=.45,r=.12,lo=400,hi=4200))]),
},
'huyen-cam':{
 # búng dây trầm, thân đàn rung
 'atk':(.95,-15.5,.8,1.1,[(0,1.,'pluck',dict(f=98,d=.9)),(0,.55,'pluck',dict(f=196,d=.7)),(0,.4,'own:string',dict(d=.4)),(0,.5,'boom',dict(f0=120,f1=60,d=.3,r=.07)),(.06,.35,'sweep',dict(d=.22,lo=500,hi=5200,pk=.8))]),
 # làn âm chém: kim loại rít, dội trầm, rồi dây ngân run trong người địch
 'basic-hit':(1.05,-13,.9,1.,[(0,1.,'own:basic-hit',dict()),(0,.9,'boom',dict(f0=180,f1=50,d=.5,r=.13)),(0,.5,'crack',dict(d=.25,n=16,lo=1800,hi=8500,r=.05)),(.02,.55,'pluck',dict(f=73.4,d=1.)),(.02,.3,'ring',dict(f=587,d=.9,r=.22))]),
 # tiếng vọng: cùng dây, cao hơn một quãng tám, nhẹ hẳn
 'basic-echo':(.6,-19,.55,1.3,[(0,.8,'pluck',dict(f=293.7,d=.55)),(0,.35,'ring',dict(f=880,d=.5,r=.12)),(0,.35,'own:string',dict(a=.02,d=.3)),(0,.3,'crack',dict(d=.15,n=8,lo=2500,hi=9000,r=.03))]),
},
'tuyet-vo-ngan':{
 # rút kiếm rồi lao: gió mạnh dần tới lúc tới nơi (đỉnh ở 200 ms, phát trước mốc 60 ms)
 'basic':(.42,-17,.7,.5,[(0,.8,'sweep',dict(d=.3,lo=300,hi=4800,pk=.72)),(.03,.5,'air',dict(d=.3,lo=120,hi=1400,pk=.75)),(0,.4,'own:ultimate-ice',dict(d=.2)),(.02,.22,'ring',dict(f=2100,d=.3,r=.07))]),
 # lưỡi kiếm cắt: đanh ngay đầu, dội trầm, vụn băng rơi sau
 'atk-hit':(1.,-13,.9,.7,[(0,.8,'px:sword-slash-476148',dict(d=.45,out=.2)),(0,.55,'px:armor-impact-393843',dict(d=.4,out=.2)),(0,.9,'boom',dict(f0=190,f1=48,d=.5,r=.12)),(.0,.4,'own:basic-hit',dict(a=.1,d=.6,out=.3)),(.12,.4,'crack',dict(d=.6,n=40,lo=2600,hi=9500,r=.2)),(.1,.35,'own:open',dict(d=.3))]),
}}
for h,F in J.items():
    pv=R/f'assets/vfx/{h}/provenance.json';raw=pv.read_text('utf8');P=json.loads(raw);z=M.S2(M.zlib.crc32(h.encode()))
    for role,(ln,lv,pk,hall,mix) in F.items():
        M.LV['x']=(lv,pk);y=M.render(h,dict(len=ln,kind='x',hall=hall,mix=mix),z);p=A/h/f'{role}.wav'
        with wave.open(str(p),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(M.SR);w.writeframes((np.clip(y,-1,1)*32000).astype('<i2').tobytes())
        k=M.SR//100;e=np.sqrt(np.add.reduceat(y*y,range(0,len(y),k))/k);print(h,role,f'{ln}s peak {abs(y).max():.2f}@{abs(y).argmax()/M.SR*1000:.0f}ms, loudest 10ms @{e.argmax()*10}ms')
        P['sfx'][f'{h}-{role}']=dict(file=f'{h}/{role}.wav',source='scripts/hero/act-sfx.py',layers=sorted({m[2] for m in mix}),sha256=hashlib.sha256(p.read_bytes()).hexdigest(),durationMs=round(ln*1000),sampleRate=M.SR,channels=1,provenance='trộn từ tiếng đã có của tướng, tiếng Pixabay trong repo (Pixabay Content License, xem _pixabay/index.json) và lớp tự tổng hợp; chờ chủ dự án nghe duyệt')
    ind=len(raw.split('\n')[1])-len(raw.split('\n')[1].lstrip()) if '\n' in raw.strip() else None
    pv.write_text(json.dumps(P,ensure_ascii=False,indent=ind)+('\n' if raw.endswith('\n') else ''),'utf8')
