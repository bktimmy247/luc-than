"""Tiếng đòn đánh thường của các tướng dùng khối `act` (Kỳ Nương, Huyền Cầm, Tuyết Vô Ngân), cả bộ tiếng của Cự Lực, Tàn Nguyệt, Hồi Khắc và cú vung sáo của Thanh Ngưu.
python3 scripts/hero/act-sfx.py [tướng…]   (numpy, ffmpeg; dùng bộ trộn của scripts/hero/atk-scene/sfx.py)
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
},
# Cự Lực Đô Vật: tiếng thịt, vải, đất. Không tiếng kim loại ngân, không tiếng hô. Cả bộ là tệp mới nên không đè tiếng của ai.
'cu-luc':{
 # túm được là thịch một cái, rồi gió nâng người lên
 'basic':(.62,-17,.7,.5,[(0,1.,'boom',dict(f0=130,f1=62,d=.25,r=.06)),(0,.45,'crack',dict(d=.12,n=9,lo=300,hi=2400,r=.03)),(.05,.7,'air',dict(d=.42,lo=110,hi=1100,pk=.6)),(.46,.35,'crack',dict(d=.1,n=6,lo=200,hi=1500,r=.03))]),
 # người đập vào người: hai khối nặng, đất vỡ, rồi kẻ bị ném lăn về ô
 'basic-hit':(1.1,-12.5,.92,.7,[(0,1.2,'boom',dict(f0=165,f1=40,d=.6,r=.15)),(0,.6,'px:armor-impact-393843',dict(d=.3,out=.15,hi2=2600)),(.0,.7,'crack',dict(d=.3,n=26,lo=260,hi=3400,r=.07)),(.02,.5,'boom',dict(f0=96,f1=52,d=.3,r=.09)),(.26,.45,'boom',dict(f0=100,f1=58,d=.2,r=.05)),(.42,.32,'boom',dict(f0=112,f1=66,d=.2,r=.05)),(.1,.25,'gust',dict(d=.6,lo=150,hi=1600))]),
 'ultimate':(.7,-16,.75,.7,[(0,.9,'sweep',dict(d=.22,lo=160,hi=1900,pk=.8)),(.06,1.1,'boom',dict(f0=140,f1=50,d=.4,r=.11)),(.08,.5,'crack',dict(d=.16,n=12,lo=300,hi=2600,r=.04)),(.2,.5,'air',dict(d=.5,lo=70,hi=600,pk=.7))]),
 # mỗi vòng một tiếng vù trầm, vòng sau gắt hơn vòng trước
 'ultimate-spin':(.75,-15.5,.8,.6,[(0,1.,'air',dict(d=.42,lo=90,hi=900,pk=.5)),(.2,.9,'boom',dict(f0=150,f1=54,d=.35,r=.09)),(.2,.45,'crack',dict(d=.2,n=14,lo=300,hi=3000,r=.05)),(.1,.35,'gust',dict(d=.6,lo=80,hi=700))]),
 'ultimate-spin-2':(.7,-14.5,.82,.6,[(0,1.,'air',dict(d=.34,lo=120,hi=1500,pk=.5)),(.17,1.,'boom',dict(f0=165,f1=52,d=.35,r=.09)),(.17,.5,'crack',dict(d=.22,n=18,lo=350,hi=3600,r=.06)),(.05,.5,'gust',dict(d=.6,lo=100,hi=1000,f=12))]),
 # vòng cuối rồi hất: gió vọt lên cao dần, tắt giữa trời
 'ultimate-toss':(1.15,-14.5,.85,.9,[(0,1.,'air',dict(d=.28,lo=160,hi=2000,pk=.45)),(.13,.9,'boom',dict(f0=170,f1=50,d=.3,r=.08)),(.36,1.1,'sweep',dict(d=.55,lo=220,hi=3600,pk=.55)),(.44,.8,'boom',dict(f0=150,f1=70,d=.4,r=.12)),(.4,.5,'gust',dict(d=.7,lo=120,hi=1400,f=14))]),
 # tiếng rơi rít xuống rồi từng người chạm đất
 'ultimate-fall':(.95,-16,.8,.7,[(0,.6,'sweep',dict(d=.36,lo=3000,hi=260,pk=.8)),(.1,.8,'boom',dict(f0=135,f1=52,d=.3,r=.08)),(.18,.85,'boom',dict(f0=125,f1=50,d=.3,r=.08)),(.26,.95,'boom',dict(f0=140,f1=48,d=.35,r=.09)),(.26,.4,'crack',dict(d=.2,n=14,lo=250,hi=2600,r=.05)),(.36,.7,'sweep',dict(d=.28,lo=2400,hi=180,pk=.85))]),
 # kẻ nặng nhất rơi xuống: dội sâu, đất sụt; 420 và 645 ms sau là hai tiếng phủi tay
 'ultimate-hit':(2.1,-10.5,.95,1.,[(0,1.4,'boom',dict(f0=150,f1=30,d=1.3,r=.36)),(0,.55,'px:supernatural-explosion-104295',dict(d=1.1,out=.7,hi2=1800)),(0,.9,'crack',dict(d=.6,n=60,lo=180,hi=2800,r=.16)),(.05,.6,'boom',dict(f0=90,f1=44,d=.6,r=.2)),(.2,.35,'gust',dict(d=1.5,lo=90,hi=900,f=5)),(.42,.6,'crack',dict(d=.05,n=7,lo=900,hi=4200,r=.008)),(.42,.4,'boom',dict(f0=320,f1=210,d=.09,r=.02)),(.645,.66,'crack',dict(d=.05,n=7,lo=900,hi=4200,r=.008)),(.645,.44,'boom',dict(f0=300,f1=200,d=.09,r=.02))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=150,f1=70,d=.25,r=.06)),(0,.45,'crack',dict(d=.12,n=9,lo=350,hi=2800,r=.03)),(.03,.3,'air',dict(d=.25,lo=200,hi=1600,pk=.3))]),
},
# Thanh Ngưu Mục Đồng: cây sáo dài vung một vòng trên lưng trâu. Tiếng sáo, chuông và lúa của các chiêu khác giữ nguyên.
'thanh-nguu':{
 # sáo xé gió, hơi thổi qua ống tre hú lên một tiếng, móng trâu giậm (đỉnh gió ở 90 ms, phát trước mốc 60 ms)
 'basic':(.7,-15.5,.8,.7,[(0,1.,'sweep',dict(d=.26,lo=240,hi=3800,pk=.42)),(.0,.6,'air',dict(d=.4,lo=110,hi=1200,pk=.3)),(.05,.3,'ring',dict(f=587,d=.4,r=.09)),(.06,.9,'boom',dict(f0=130,f1=52,d=.3,r=.08)),(.06,.4,'crack',dict(d=.14,n=10,lo=250,hi=2200,r=.03))]),
 # làn âm đập vào người: gõ gỗ rỗng, dội trầm, chuông trâu rung theo
 'basic-hit':(1.05,-13,.9,.9,[(0,1.,'knock',dict(f=240,r=.05)),(0,1.1,'boom',dict(f0=170,f1=44,d=.55,r=.14)),(0,.5,'crack',dict(d=.25,n=20,lo=300,hi=4200,r=.06)),(.02,.3,'ring',dict(f=440,d=.8,r=.2)),(.02,.16,'ring',dict(f=1174,d=.6,r=.14)),(.08,.35,'gust',dict(d=.6,lo=180,hi=2200))]),
},
# Tàn Nguyệt: lưỡi kim loại khổng lồ xé gió, ngân trầm như chuông xa. Cả bộ là tệp mới.
'tan-nguyet':{
 # lưỡi trăng vung một vòng: gió đuổi nhau, thép ngân (đỉnh gió ở 120 ms, phát trước mốc 40 ms)
 'basic':(.6,-16,.75,.7,[(0,1.,'sweep',dict(d=.24,lo=260,hi=4600,pk=.6)),(.02,.7,'air',dict(d=.32,lo=100,hi=1300,pk=.45)),(.05,.3,'ring',dict(f=392,d=.5,r=.12)),(.05,.14,'ring',dict(f=1568,d=.35,r=.08))]),
 # cắt vào người: thép đanh, dội trầm, mảnh trăng rơi leng keng
 'basic-hit':(1.05,-13,.9,.9,[(0,.75,'px:sword-slash-476148',dict(d=.45,out=.2)),(0,1.,'boom',dict(f0=175,f1=44,d=.5,r=.13)),(0,.5,'crack',dict(d=.22,n=18,lo=900,hi=6500,r=.05)),(.02,.32,'ring',dict(f=330,d=.9,r=.22)),(.1,.35,'crack',dict(d=.5,n=16,lo=3000,hi=9500,r=.18))]),
 # trăng mọc: trầm dâng lên, rồi nàng bật khỏi mặt đất
 'ultimate':(1.1,-15,.8,1.2,[(0,.9,'gust',dict(d=.9,lo=60,hi=520,f=4)),(0,.4,'ring',dict(f=147,d=1.,r=.4)),(0,.25,'ring',dict(f=220,d=.9,r=.35)),(.2,.9,'boom',dict(f0=130,f1=52,d=.35,r=.09)),(.2,.8,'sweep',dict(d=.3,lo=240,hi=3600,pk=.7))]),
 'ultimate-cut-1':(.5,-14.5,.85,.7,[(0,.9,'sweep',dict(d=.12,lo=600,hi=7000,pk=.4)),(.03,.8,'boom',dict(f0=190,f1=60,d=.25,r=.07)),(.03,.5,'crack',dict(d=.16,n=14,lo=1500,hi=8000,r=.04)),(.03,.25,'ring',dict(f=494,d=.4,r=.1))]),
 'ultimate-cut-2':(.5,-14.5,.85,.7,[(0,.9,'sweep',dict(d=.13,lo=5200,hi=420,pk=.35)),(.03,.8,'boom',dict(f0=165,f1=54,d=.27,r=.08)),(.03,.55,'crack',dict(d=.18,n=16,lo=1100,hi=7000,r=.045)),(.03,.25,'ring',dict(f=415,d=.4,r=.1))]),
 'ultimate-cut-3':(.65,-13.5,.88,.8,[(0,1.,'sweep',dict(d=.14,lo=500,hi=8000,pk=.45)),(.03,.55,'px:sword-slash-476148',dict(d=.4,out=.2)),(.03,1.,'boom',dict(f0=180,f1=48,d=.35,r=.1)),(.03,.55,'crack',dict(d=.24,n=22,lo=1200,hi=8500,r=.06)),(.03,.3,'ring',dict(f=370,d=.5,r=.14))]),
 # giơ lưỡi trăng: thép ngân cao dần, nín lại, rồi rít xuống
 'ultimate-raise':(.62,-16,.78,1.1,[(0,.8,'air',dict(d=.36,lo=90,hi=1500,pk=.9)),(0,.4,'ring',dict(f=294,d=.55,r=.25)),(.08,.3,'ring',dict(f=587,d=.45,r=.2)),(.36,1.,'sweep',dict(d=.16,lo=900,hi=9000,pk=.8))]),
 # lưỡi trăng cắm xuống, vầng trăng nứt: nổ sâu, đá vỡ, chuông trầm vỡ đôi
 'ultimate-hit':(2.2,-10.5,.95,1.2,[(0,1.4,'boom',dict(f0=160,f1=30,d=1.3,r=.36)),(0,.5,'px:supernatural-explosion-104295',dict(d=1.1,out=.7,hi2=2600)),(0,.6,'px:armor-impact-393843',dict(d=.4,out=.2)),(0,.9,'crack',dict(d=.7,n=70,lo=300,hi=5200,r=.18)),(.02,.45,'ring',dict(f=131,d=1.8,r=.6)),(.02,.3,'ring',dict(f=139,d=1.8,r=.6)),(.35,.4,'crack',dict(d=1.,n=30,lo=2600,hi=9000,r=.4)),(.3,.35,'gust',dict(d=1.4,lo=80,hi=800,f=5))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=165,f1=74,d=.22,r=.06)),(0,.4,'crack',dict(d=.12,n=9,lo=900,hi=5200,r=.03)),(0,.2,'ring',dict(f=784,d=.3,r=.08))]),
},
# Hồi Khắc Tiên Sinh: máy đồng hồ. Cóc bánh răng, tích tắc chạy ngược nhanh dần, chuông đồng. Không nổ, không gió rít. Cả bộ là tệp mới.
'hoi-khac':{
 # bật nắp đồng hồ quả quýt, vặn núm ba nấc, rồi hất kim đi (hất ở 470 ms, phát trước mốc 470 ms)
 'basic':(.85,-18,.7,.5,[(0,.7,'knock',dict(f=1650,r=.012)),(.14,.75,'knock',dict(f=2300,r=.008,n=3,gap=.085)),(.14,.35,'crack',dict(d=.28,n=16,lo=2600,hi=7600,r=.16,g=.008)),(.45,.6,'ring',dict(f=1244,d=.35,r=.08)),(.42,.5,'air',dict(d=.3,lo=400,hi=3200,pk=.35))]),
 # kim chạy ngược dưới chân: tích tắc nhanh dần, hơi ấm dâng, chuông nhỏ khi kim đứng ở mười hai giờ
 'basic-hit':(1.5,-15.5,.75,1.1,[(0,.5,'knock',dict(f=1900,r=.009,n=9,gap=.075)),(0,.4,'gust',dict(d=.8,lo=140,hi=900,f=13)),(.0,.3,'ring',dict(f=392,d=.9,r=.3,b=.25)),(.70,.9,'ring',dict(f=784,d=.8,r=.24)),(.70,.4,'ring',dict(f=1175,d=.7,r=.2)),(.70,.5,'knock',dict(f=950,r=.02))]),
 # chìa lên dây cót sau lưng: ba nấc nặng (0, 260, 520 ms), lò xo thép căng, trầm dâng
 'ultimate':(1.35,-14.5,.82,.9,[(0,1.,'knock',dict(f=230,r=.05)),(.26,1.05,'knock',dict(f=250,r=.05)),(.52,1.15,'knock',dict(f=275,r=.055)),*[(a-.13,.5,'knock',dict(f=1500,r=.01,n=4,gap=.032)) for a in (.14,.40,.66)],(0,.6,'boom',dict(f0=120,f1=58,d=.25,r=.07)),(.26,.6,'boom',dict(f0=126,f1=58,d=.25,r=.07)),(.52,.8,'boom',dict(f0=132,f1=54,d=.4,r=.11)),(.1,.35,'ring',dict(f=98,d=1.2,r=.6,b=.5)),(.5,.4,'air',dict(d=.8,lo=80,hi=700,pk=.8))]),
 # mặt đồng hồ nằm xuống, kim đua ngược: tích tắc dày dần, bánh răng rào rào, trầm quay vòng
 'ultimate-spin':(2.3,-15,.8,.8,[(.05,.9,'boom',dict(f0=110,f1=48,d=.7,r=.2)),*[(1.72*(1-(1-i/26)**.55),.45+.02*i,'knock',dict(f=1700+(i%2)*380,r=.009)) for i in range(26)],(.2,.5,'crack',dict(d=1.5,n=120,lo=1800,hi=6200,r=.9,g=.008)),(0,.7,'gust',dict(d=2.2,lo=90,hi=800,f=6)),(.5,.4,'sweep',dict(d=1.5,lo=300,hi=2600,pk=.8))]),
 # máu trả về: hợp âm đồng ấm phồng lên
 'ultimate-heal':(1.5,-14.5,.8,1.3,[(0,.7,'ring',dict(f=262,d=1.4,r=.5,b=.06,p=(1,2,3))),(.02,.55,'ring',dict(f=330,d=1.4,r=.5,b=.08,p=(1,2,3))),(.04,.5,'ring',dict(f=392,d=1.4,r=.5,b=.1,p=(1,2,3))),(0,.5,'boom',dict(f0=130,f1=65,d=.5,r=.15)),(0,.4,'gust',dict(d=1.,lo=200,hi=1800,f=8))]),
 # đúng mười hai giờ: chốt sập, một tiếng chuông trầm; mặt đồng hồ gập lại (360 ms), rồi kim giây tí tách đi tới (450 ms trở đi)
 'ultimate-bell':(2.1,-12.5,.9,1.4,[(0,1.,'knock',dict(f=420,r=.04)),(0,1.,'ring',dict(f=196,d=2.,r=.75)),(0,.5,'ring',dict(f=311,d=1.8,r=.6)),(0,.7,'boom',dict(f0=140,f1=52,d=.5,r=.15)),(.12,.5,'sweep',dict(d=.28,lo=3200,hi=300,pk=.8)),(.36,.45,'splash',dict(d=.6,r=.16,lo=700,hi=5200)),*[(.45+.12*i,.42,'knock',dict(f=2100-(i%2)*420,r=.009)) for i in range(8)]]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=155,f1=72,d=.22,r=.06)),(0,.5,'crack',dict(d=.12,n=9,lo=700,hi=4600,r=.03)),(.01,.35,'knock',dict(f=1300,r=.012,n=2,gap=.05))]),
},
}
for h,F in J.items():
    if sys.argv[1:] and h not in sys.argv[1:]:continue
    pv=R/f'assets/vfx/{h}/provenance.json';raw=pv.read_text('utf8');P=json.loads(raw);z=M.S2(M.zlib.crc32(h.encode()))
    for role,(ln,lv,pk,hall,mix) in F.items():
        M.LV['x']=(lv,pk);y=M.render(h,dict(len=ln,kind='x',hall=hall,mix=mix),z);p=A/h/f'{role}.wav';p.parent.mkdir(parents=True,exist_ok=True)
        with wave.open(str(p),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(M.SR);w.writeframes((np.clip(y,-1,1)*32000).astype('<i2').tobytes())
        k=M.SR//100;e=np.sqrt(np.add.reduceat(y*y,range(0,len(y),k))/k);print(h,role,f'{ln}s peak {abs(y).max():.2f}@{abs(y).argmax()/M.SR*1000:.0f}ms, loudest 10ms @{e.argmax()*10}ms')
        P['sfx'][f'{h}-{role}']=dict(file=f'{h}/{role}.wav',source='scripts/hero/act-sfx.py',layers=sorted({m[2] for m in mix}),sha256=hashlib.sha256(p.read_bytes()).hexdigest(),durationMs=round(ln*1000),sampleRate=M.SR,channels=1,provenance='trộn từ tiếng đã có của tướng, tiếng Pixabay trong repo (Pixabay Content License, xem _pixabay/index.json) và lớp tự tổng hợp; chờ chủ dự án nghe duyệt')
    ind=len(raw.split('\n')[1])-len(raw.split('\n')[1].lstrip()) if '\n' in raw.strip() else None
    pv.write_text(json.dumps(P,ensure_ascii=False,indent=ind)+('\n' if raw.endswith('\n') else ''),'utf8')
