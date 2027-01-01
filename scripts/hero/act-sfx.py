"""Tiếng đòn đánh thường của các tướng dùng khối `act` (Kỳ Nương, Huyền Cầm, Tuyết Vô Ngân), cả bộ tiếng của Cự Lực, Tàn Nguyệt, Dế Vương, Lãng Thạch, Bách Túc Miêu Nương, Hồi Khắc Tiên Sinh, Hồng Tuyến, Nê Pháo, Thủy Luân, Phong Diên, Biến Sắc Quái Khách, Phu Trạm, Lân Vũ, Kim Tiễn và cú vung sáo của Thanh Ngưu.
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
def gay(z,d=.9,f=3300,n=3,on=.17,off=.09,trill=31,warm=.35):
    """tiếng dế gáy: n tiếng ngắn, mỗi tiếng là một chuỗi nhịp cánh; bè trầm một nửa cao độ cho ấm, không chói"""
    t=np.arange(int(d*M.SR))/M.SR;e=np.zeros_like(t)
    for i in range(n):
        q=(t-i*(on+off))/on;e+=np.where((q>0)&(q<1),np.sin(np.pi*np.clip(q,0,1))**.5*(.7+.3*np.clip(q,0,1)),0)
    p=.5+.5*np.sin(2*np.pi*trill*t-1.2);w=2*np.pi*np.cumsum(f*(1+.018*np.sin(2*np.pi*3.1*t)-.03*t/d))/M.SR
    return M.nm((np.sin(w)+warm*np.sin(w/2)+.18*np.sin(1.5*w)+.05*z.nz(d,2400,6000))*e*p**1.6)
M.S2.gay=gay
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
# Dế Vương Thiết Cước: càng sắt bật như lò xo, cước gọn và chắc, cỏ soạt, tiếng dế gáy. Cả bộ là tệp mới.
'de-vuong':{
 # bật nhảy: càng nén rồi nhả, gió đuổi theo
 'basic':(.5,-16.5,.75,.5,[(0,.7,'knock',dict(f=190,r=.03)),(0,.35,'ring',dict(f=523,d=.25,r=.05)),(.02,.9,'sweep',dict(d=.22,lo=240,hi=3600,pk=.7)),(.02,.5,'air',dict(d=.3,lo=110,hi=1300,pk=.6))]),
 'basic-hit-1':(.55,-14.5,.86,.6,[(0,1.,'boom',dict(f0=185,f1=60,d=.28,r=.07)),(0,.7,'knock',dict(f=330,r=.035)),(0,.5,'crack',dict(d=.14,n=12,lo=700,hi=5200,r=.03)),(0,.25,'px:armor-impact-393843',dict(d=.22,out=.12)),(.01,.15,'ring',dict(f=880,d=.3,r=.06))]),
 'basic-hit-2':(1.,-12.5,.92,.8,[(0,1.2,'boom',dict(f0=170,f1=44,d=.5,r=.13)),(0,.7,'knock',dict(f=250,r=.045)),(0,.5,'px:armor-impact-393843',dict(d=.35,out=.2)),(0,.55,'crack',dict(d=.25,n=22,lo=500,hi=5600,r=.06)),(.02,.2,'ring',dict(f=587,d=.7,r=.16)),(.12,.3,'crack',dict(d=.4,n=22,lo=2600,hi=9000,r=.14))]),
 # dậm chân: sàn rung, cỏ mọc soạt lên quanh sới
 'ultimate':(1.05,-14.5,.85,.8,[(0,1.2,'boom',dict(f0=140,f1=42,d=.5,r=.14)),(0,.5,'crack',dict(d=.16,n=12,lo=250,hi=2600,r=.04)),(.05,.75,'crack',dict(d=.75,n=120,lo=2200,hi=9500,r=.34)),(.05,.6,'sweep',dict(d=.7,lo=500,hi=6200,pk=.75)),(.1,.45,'gust',dict(d=.8,lo=180,hi=1800,f=11))]),
 'ultimate-kick-1':(.34,-15,.85,.5,[(0,.7,'sweep',dict(d=.09,lo=500,hi=5600,pk=.4)),(.016,1.,'boom',dict(f0=205,f1=70,d=.2,r=.05)),(.016,.7,'knock',dict(f=360,r=.03)),(.016,.45,'crack',dict(d=.1,n=9,lo=800,hi=6000,r=.025))]),
 'ultimate-kick-2':(.34,-14.6,.86,.5,[(0,.7,'sweep',dict(d=.09,lo=4200,hi=420,pk=.4)),(.016,1.,'boom',dict(f0=180,f1=62,d=.2,r=.055)),(.016,.7,'knock',dict(f=285,r=.03)),(.016,.45,'crack',dict(d=.1,n=10,lo=600,hi=5200,r=.025))]),
 # lộn ngược: gió cuộn cao dần, lò xo càng nén chặt rồi nhả đúng lúc chạm
 'ultimate-flip':(.5,-16,.78,.8,[(0,.9,'air',dict(d=.36,lo=120,hi=1700,pk=.85)),(0,.35,'ring',dict(f=392,d=.4,r=.18)),(.1,.3,'ring',dict(f=523,d=.35,r=.15)),(.24,1.,'sweep',dict(d=.14,lo=700,hi=8200,pk=.8))]),
 # hai càng bung thẳng: đạp sâu, kim loại oằn, cỏ bị xé toạc
 'ultimate-hit':(1.9,-10.5,.95,1.,[(0,1.4,'boom',dict(f0=160,f1=32,d=1.1,r=.32)),(0,.7,'px:armor-impact-393843',dict(d=.45,out=.25)),(0,.45,'px:supernatural-explosion-104295',dict(d=.9,out=.6,hi2=2200)),(0,.8,'crack',dict(d=.5,n=44,lo=300,hi=4800,r=.13)),(.02,.3,'ring',dict(f=196,d=1.2,r=.35)),(.05,.6,'crack',dict(d=.8,n=90,lo=2400,hi=9500,r=.26)),(.1,.4,'gust',dict(d=1.1,lo=120,hi=1500,f=8)),(.6,.5,'boom',dict(f0=115,f1=50,d=.3,r=.08))]),
 # gáy thắng: ba hồi, cỏ rạp soạt theo từng hồi
 'ultimate-crow':(1.7,-15.5,.72,1.3,[(0,1.,'gay',dict(d=1.3,f=3150,n=4,on=.2,off=.1)),(.02,.4,'gay',dict(d=1.3,f=2360,n=4,on=.2,off=.1,trill=29)),(.05,.4,'crack',dict(d=1.1,n=110,lo=2200,hi=8000,r=.5)),(.0,.35,'gust',dict(d=1.4,lo=160,hi=1500,f=3.3))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=165,f1=72,d=.22,r=.06)),(0,.5,'knock',dict(f=300,r=.03)),(0,.35,'crack',dict(d=.12,n=9,lo=800,hi=5000,r=.03))]),
},
# Lãng Thạch: đá mài vào gió, đá gõ mặt nước. Bốn nhịp nảy lên cao dần để tai đếm được từng cú. Cả bộ là tệp mới.
'lang-thach':{
 # vung đĩa đá: khối nặng rẽ gió, đá nghiến
 'basic':(.6,-16,.75,.6,[(0,1.,'sweep',dict(d=.26,lo=160,hi=2600,pk=.62)),(.0,.8,'air',dict(d=.34,lo=70,hi=900,pk=.5)),(.02,.4,'crack',dict(d=.22,n=16,lo=180,hi=1500,r=.08,g=.03))]),
 # đĩa đá nện vào người: đá đặc, dội trầm, nước bắn
 'basic-hit':(.9,-13,.9,.7,[(0,1.2,'boom',dict(f0=150,f1=42,d=.5,r=.13)),(0,.8,'knock',dict(f=190,r=.05)),(0,.7,'crack',dict(d=.25,n=24,lo=250,hi=3400,r=.05)),(.01,.7,'splash',dict(d=.6,r=.15,lo=500,hi=6000))]),
 'skip-1':(.55,-15,.82,.6,[(0,.8,'knock',dict(f=420,r=.035)),(0,1.,'splash',dict(d=.42,r=.1,lo=600,hi=6500)),(0,.7,'boom',dict(f0=210,f1=58,d=.24,r=.06)),(.05,.35,'bubble',dict(d=.25,n=8,f0=420,f1=1260))]),
 'skip-2':(.55,-14.6,.82,.6,[(0,.8,'knock',dict(f=520,r=.035)),(0,1.,'splash',dict(d=.42,r=.1,lo=600,hi=6500)),(0,.7,'boom',dict(f0=260,f1=58,d=.24,r=.06)),(.05,.35,'bubble',dict(d=.25,n=8,f0=520,f1=1560))]),
 'skip-3':(.55,-14.2,.82,.6,[(0,.8,'knock',dict(f=640,r=.035)),(0,1.,'splash',dict(d=.42,r=.1,lo=600,hi=6500)),(0,.7,'boom',dict(f0=320,f1=58,d=.24,r=.06)),(.05,.35,'bubble',dict(d=.25,n=8,f0=640,f1=1920))]),
 'skip-4':(.55,-13.6,.82,.6,[(0,.8,'knock',dict(f=780,r=.035)),(0,1.,'splash',dict(d=.42,r=.1,lo=600,hi=6500)),(0,.7,'boom',dict(f0=390,f1=58,d=.24,r=.06)),(.05,.35,'bubble',dict(d=.25,n=8,f0=780,f1=2340))]),
 # lấy đà: nước rút, đĩa đá bắt đầu quay
 'ultimate':(1.1,-15,.8,1.,[(0,.9,'gust',dict(d=.9,lo=60,hi=600,f=5)),(0,.5,'bubble',dict(d=.6,n=16,f0=180,f1=520)),(.12,1.,'sweep',dict(d=.34,lo=170,hi=2800,pk=.7)),(.15,.6,'boom',dict(f0=120,f1=50,d=.35,r=.1))]),
 'ultimate-pass-1':(.75,-14.5,.85,.8,[(0,.9,'sweep',dict(d=.14,lo=240,hi=3600,pk=.5)),(.06,1.,'splash',dict(d=.6,r=.16,lo=420,hi=5600)),(.06,.9,'boom',dict(f0=170,f1=54,d=.3,r=.08)),(.06,.45,'crack',dict(d=.2,n=16,lo=300,hi=3600,r=.05))]),
 'ultimate-pass-2':(.8,-14,.86,.8,[(0,.9,'sweep',dict(d=.15,lo=3400,hi=260,pk=.5)),(.06,1.,'splash',dict(d=.65,r=.18,lo=520,hi=6800)),(.06,1.,'boom',dict(f0=155,f1=48,d=.34,r=.09)),(.1,.35,'bubble',dict(d=.4,n=12,f0=300,f1=1100))]),
 # nín lặng: nước bị hút ngược lên cao, bong bóng thưa dần, rồi đĩa đá rít xuống
 'ultimate-raise':(.68,-17,.76,1.,[(0,.9,'air',dict(d=.46,lo=90,hi=1700,pk=.92,pw=2.6)),(.02,.35,'bubble',dict(d=.36,n=9,f0=420,f1=1500)),(.44,1.,'sweep',dict(d=.16,lo=300,hi=5200,pk=.8))]),
 # mọi vòng sóng sập vào một lúc: đá nện sâu, nước nổ, rồi giọt rơi
 'ultimate-hit':(2.3,-10.5,.95,1.1,[(0,1.5,'boom',dict(f0=150,f1=28,d=1.3,r=.38)),(0,.8,'px:water-splash-02-352021',dict(d=1.3,out=.6)),(0,1.,'splash',dict(d=1.1,r=.32,lo=300,hi=6200)),(0,.8,'crack',dict(d=.5,n=50,lo=200,hi=3200,r=.12)),(0,.4,'px:supernatural-explosion-104295',dict(d=.9,out=.6,hi2=1800)),(.45,.5,'bubble',dict(d=1.2,n=26,f0=380,f1=1700)),(.35,.3,'splash',dict(d=1.3,r=.6,lo=1800,hi=8000))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=155,f1=70,d=.22,r=.06)),(0,.6,'knock',dict(f=260,r=.03)),(0,.3,'splash',dict(d=.2,r=.05))]),
},
# Bách Túc Miêu Nương: roi kim loại nhiều đốt lách cách, độc sền sệt. Cả bộ là tệp mới.
'bach-tuc':{
 # roi văng một vòng: các đốt thép lách cách đuổi nhau, gió rít cao dần tới lúc duỗi thẳng
 'basic':(.62,-16.5,.75,.6,[(0,.6,'crack',dict(d=.34,n=26,lo=1800,hi=7800,r=.2)),(.04,1.,'sweep',dict(d=.26,lo=320,hi=6200,pk=.78)),(.02,.5,'air',dict(d=.3,lo=120,hi=1500,pk=.7)),(.03,.16,'ring',dict(f=932,d=.4,r=.1))]),
 # đầu rết cắn: roi nổ đanh, dội trầm, độc bắn ra ướt
 'basic-hit':(1.,-13,.9,.7,[(0,1.,'crack',dict(d=.09,n=14,lo=1500,hi=9500,r=.02)),(0,.9,'boom',dict(f0=205,f1=52,d=.42,r=.1)),(0,.4,'px:armor-impact-393843',dict(d=.3,out=.15)),(.03,.75,'px:water-splash-02-352021',dict(a=.22,d=.6,out=.3,hi2=2300)),(.05,.3,'crack',dict(d=.4,n=16,lo=2200,hi=8200,r=.16))]),
 # xoay người gom roi: hai vòng gió chồng nhau, đốt roi chạy rào rào, nền trầm dâng
 'ultimate':(1.05,-15.5,.8,1.,[(0,.7,'gust',dict(d=.95,lo=70,hi=620,f=5)),(.1,.8,'sweep',dict(d=.3,lo=260,hi=3600,pk=.6)),(.42,1.,'sweep',dict(d=.32,lo=320,hi=5200,pk=.65)),(.05,.5,'crack',dict(d=.9,n=60,lo=1700,hi=7200,r=.6)),(0,.3,'ring',dict(f=110,d=1.,r=.4)),(0,.18,'ring',dict(f=164.8,d=.9,r=.35))]),
 # quăng roi rồi trăm chân bò quấn quanh cả đội: rít dài, chân thép gõ dồn, tới lúc khóa thì thịch
 'ultimate-wrap':(1.15,-14,.86,.9,[(0,.9,'sweep',dict(d=.24,lo=380,hi=7600,pk=.75)),(.17,1.,'crack',dict(d=.62,n=95,lo=1300,hi=6800,r=.5)),(.17,.6,'air',dict(d=.5,lo=160,hi=2400,pk=.5)),(.42,1.,'boom',dict(f0=150,f1=58,d=.35,r=.1)),(.42,.4,'px:armor-impact-393843',dict(d=.35,out=.2)),(.45,.2,'ring',dict(f=622,d=.6,r=.18))]),
 # siết: thép nghiến, nền trầm căng lên, độc sôi lục bục
 'ultimate-squeeze':(.8,-15.5,.8,1.1,[(0,.8,'gust',dict(d=.7,lo=50,hi=420,f=9)),(0,.7,'crack',dict(d=.7,n=48,lo=500,hi=3200,r=.55)),(.05,.35,'ring',dict(f=138.6,d=.75,r=.5)),(.05,.3,'ring',dict(f=146.8,d=.75,r=.5)),(.1,.55,'px:water-splash-02-352021',dict(a=.5,d=.6,out=.3,hi2=900)),(.5,.8,'sweep',dict(d=.22,lo=300,hi=5200,pk=.9))]),
 # giật: roi nổ như pháo, rồi cả đống độc phụt lên: nổ sâu, nước độc đổ, giọt rơi
 'ultimate-hit':(2.1,-10.5,.95,1.1,[(0,1.1,'crack',dict(d=.1,n=20,lo=1300,hi=9500,r=.02)),(.05,1.4,'boom',dict(f0=165,f1=31,d=1.2,r=.34)),(.05,.5,'px:supernatural-explosion-104295',dict(d=1.,out=.6,hi2=2200)),(.06,1.1,'px:water-splash-02-352021',dict(a=.12,d=1.5,out=.7,hi2=3400)),(.12,.5,'gust',dict(d=1.2,lo=70,hi=700,f=3)),(.35,.35,'crack',dict(d=1.1,n=34,lo=900,hi=4200,r=.6))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=178,f1=80,d=.2,r=.055)),(0,.5,'crack',dict(d=.16,n=13,lo=1500,hi=6800,r=.05)),(.02,.18,'ring',dict(f=1046,d=.25,r=.07))]),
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
# Hồng Tuyến: kim thép rít qua vải, chỉ căng rồi siết, lửa chạy dọc dây cháy. Không dùng tiếng chém. Cả bộ là tệp mới.
'hong-tuyen':{
 # rút kim về rồi đẩy tới: thép mảnh rẽ gió
 'basic':(.5,-16.5,.74,.45,[(0,.9,'sweep',dict(d=.2,lo=420,hi=5200,pk=.7)),(.02,.35,'ring',dict(f=1180,d=.3,r=.07)),(.0,.4,'air',dict(d=.24,lo=140,hi=1500,pk=.6))]),
 # kim xuyên người: cú đâm gọn, dội trầm, thép ngân ngắn
 'basic-hit':(.8,-13,.9,.6,[(0,1.15,'boom',dict(f0=190,f1=48,d=.36,r=.1)),(0,.7,'knock',dict(f=310,r=.03)),(0,.55,'crack',dict(d=.16,n=18,lo=700,hi=6200,r=.03)),(.008,.4,'ring',dict(f=932,d=.5,r=.13))]),
 # chỉ chạy qua người rồi siết nút
 'sew':(.6,-19,.6,.5,[(0,.8,'sweep',dict(d=.17,lo=1600,hi=6800,pk=.75)),(.17,.7,'knock',dict(f=560,r=.02)),(.18,.45,'ring',dict(f=1568,d=.26,r=.06))]),
 # lấy đà, xoay kim quanh người
 'ultimate':(1.1,-15,.8,1.,[(0,.8,'gust',dict(d=.8,lo=90,hi=900,f=6)),(.1,.8,'sweep',dict(d=.2,lo=300,hi=4200,pk=.6)),(.32,.9,'sweep',dict(d=.2,lo=360,hi=5200,pk=.6)),(.12,.6,'boom',dict(f0=130,f1=52,d=.34,r=.1))]),
 # sáu mũi khâu liền nhau, mỗi mũi cao hơn mũi trước
 'ultimate-sew':(1.,-14.5,.86,.6,[(i*.085,.8,'knock',dict(f=360+i*70,r=.024)) for i in range(6)]+[(max(0,i*.085-.03),.62,'sweep',dict(d=.09,lo=500+i*160,hi=5200,pk=.6)) for i in range(6)]+[(i*.085,.5,'boom',dict(f0=230,f1=60,d=.14,r=.04)) for i in range(6)]),
 # giật chỉ: dây căng rít lên rồi cả đội bị kéo dúm lại
 'ultimate-tug':(1.1,-14,.86,.9,[(0,.85,'air',dict(d=.3,lo=120,hi=2600,pk=.9,pw=2.2)),(.05,.4,'ring',dict(f=220,d=.5,r=.16)),(.26,1.2,'boom',dict(f0=170,f1=40,d=.5,r=.14)),(.26,.8,'crack',dict(d=.3,n=30,lo=260,hi=3400,r=.06)),(.27,.5,'knock',dict(f=170,r=.05))]),
 # lửa chạy dọc chỉ, nhanh dần, rồi mũi đâm rít tới
 'ultimate-fuse':(.42,-17,.74,.6,[(0,.8,'crack',dict(d=.27,n=60,lo=2200,hi=9500,r=.5)),(0,.6,'gust',dict(d=.27,lo=300,hi=2600,f=9)),(.13,1.,'sweep',dict(d=.15,lo=360,hi=6200,pk=.8))]),
 # nút thắt nổ thành hoa lửa: nổ sâu, lửa phụt, vải cháy lép bép
 'ultimate-hit':(2.3,-10.5,.95,1.1,[(0,1.5,'boom',dict(f0=165,f1=29,d=1.3,r=.36)),(0,.65,'px:supernatural-explosion-104295',dict(d=1.2,out=.7,hi2=3200)),(0,.9,'gust',dict(d=1.1,lo=70,hi=1500,f=7)),(0,.7,'crack',dict(d=.5,n=46,lo=260,hi=4200,r=.12)),(.3,.4,'crack',dict(d=1.5,n=60,lo=1800,hi=8800,r=.6))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=175,f1=78,d=.2,r=.06)),(0,.45,'knock',dict(f=430,r=.025)),(0,.3,'ring',dict(f=1046,d=.2,r=.05))]),
},
# Nê Pháo: đất nung nặng, hơi nén, lửa phụt, mảnh gốm leng keng. Không dùng tiếng chém. Cả bộ là tệp mới.
'ne-phao':{
 # vác khẩu pháo quăng về phía trước: gió nặng, xích va
 'basic':(.55,-16.5,.76,.5,[(0,.9,'air',dict(d=.36,lo=80,hi=1100,pk=.75,pw=1.8)),(.08,.4,'ring',dict(f=610,d=.16,r=.04)),(.15,.35,'ring',dict(f=742,d=.16,r=.04)),(.02,.4,'knock',dict(f=150,r=.05))]),
 # pháo nổ khỏi nòng: phụp trầm, hơi xì
 'basic-fire':(.95,-12.5,.9,.7,[(0,1.3,'boom',dict(f0=210,f1=40,d=.42,r=.11)),(0,.75,'knock',dict(f=118,r=.06)),(.01,.6,'gust',dict(d=.5,lo=160,hi=2200,f=8)),(0,.45,'crack',dict(d=.14,n=22,lo=500,hi=4200,r=.03))]),
 # quả pháo rít xuống
 'fall':(.5,-16,.8,.4,[(0,1.,'air',dict(d=.46,lo=300,hi=3400,pk=.97,pw=2.6)),(.05,.35,'gust',dict(d=.4,lo=700,hi=5200,f=14))]),
 # rơi trúng: nện sâu, gốm vỡ, đất rơi
 'land':(1.7,-11,.95,.9,[(0,1.5,'boom',dict(f0=170,f1=31,d=.9,r=.25)),(0,.7,'px:supernatural-explosion-104295',dict(d=.8,out=.5,hi2=2600)),(0,.9,'crack',dict(d=.36,n=44,lo=300,hi=4600,r=.08)),(.12,.42,'ring',dict(f=1320,d=.22,r=.05)),(.2,.34,'ring',dict(f=1712,d=.18,r=.05)),(.31,.28,'ring',dict(f=1504,d=.2,r=.05)),(.2,.4,'crack',dict(d=.9,n=30,lo=900,hi=5200,r=.4))]),
 # nặn đất và nâng pháo: đất cuộn, xích kéo, hơi dồn
 'ultimate':(1.15,-15,.82,1.,[(0,.8,'gust',dict(d=1.05,lo=50,hi=620,f=5)),(.05,.6,'air',dict(d=.95,lo=70,hi=1300,pk=.92,pw=1.6)),(.18,.4,'ring',dict(f=560,d=.18,r=.05)),(.3,.4,'ring',dict(f=664,d=.18,r=.05)),(.42,.4,'ring',dict(f=790,d=.18,r=.05)),(.5,.5,'knock',dict(f=130,r=.06))]),
 # úp cả khối đất xuống: nện rất trầm, đất dội
 'ultimate-slam':(1.4,-11.5,.93,1.,[(0,1.6,'boom',dict(f0=130,f1=27,d=.95,r=.3)),(0,.9,'knock',dict(f=84,r=.09)),(0,.6,'crack',dict(d=.3,n=30,lo=180,hi=2200,r=.08)),(.02,.5,'gust',dict(d=.8,lo=60,hi=700,f=6))]),
 # hơi nén làm nứt đất: từng tiếng rạn, tiếng rít cao dần
 'ultimate-crack':(.62,-16.5,.78,.7,[(0,.9,'crack',dict(d=.12,n=16,lo=600,hi=5200,r=.03)),(.21,1.,'crack',dict(d=.16,n=26,lo=700,hi=6200,r=.04)),(.05,.7,'air',dict(d=.38,lo=200,hi=4200,pk=.97,pw=2.8)),(.21,.5,'knock',dict(f=190,r=.04))]),
 # xé đáy: nổ lớn, cột lửa phụt
 'ultimate-blow':(2.2,-10.5,.95,1.1,[(0,1.5,'boom',dict(f0=175,f1=26,d=1.3,r=.38)),(0,.8,'px:supernatural-explosion-104295',dict(d=1.3,out=.7,hi2=3600)),(0,1.,'gust',dict(d=1.2,lo=70,hi=1900,f=8)),(0,.7,'crack',dict(d=.5,n=50,lo=260,hi=4600,r=.12)),(.1,.35,'gust',dict(d=1.,lo=900,hi=6200,f=13))]),
 # dải đất ướt quất ngang
 'ultimate-whip':(.75,-13.5,.88,.6,[(0,1.,'sweep',dict(d=.2,lo=140,hi=2600,pk=.45)),(.08,.9,'boom',dict(f0=220,f1=55,d=.3,r=.08)),(.08,.7,'splash',dict(d=.4,r=.1,lo=160,hi=2600)),(.08,.4,'knock',dict(f=240,r=.03))]),
 # mảnh gốm rơi leng keng
 'ultimate-shards':(1.2,-18,.6,.8,[(i*.075+(i%3)*.021,.5-.03*i,'ring',dict(f=[1420,1888,1586,2110,1330,1764,1496,2240,1650,1980][i],d=.2,r=.045)) for i in range(10)]+[(0,.5,'crack',dict(d=.9,n=46,lo=1200,hi=7000,r=.35))]),
 'hit':(.42,-17,.7,.4,[(0,1.,'boom',dict(f0=150,f1=66,d=.22,r=.06)),(0,.6,'knock',dict(f=205,r=.035)),(0,.32,'ring',dict(f=820,d=.18,r=.045))]),
},
# Thủy Luân: nước múc, nước đổ, gỗ guồng cót két. Không tiếng nổ, không tiếng chém. Cả bộ là tệp mới.
'thuy-luan':{
 # thọc gáo rồi vung: gáo gỗ khua nước, nước văng theo
 'basic':(.62,-17,.74,.5,[(0,.55,'knock',dict(f=230,r=.03)),(.02,.7,'splash',dict(d=.3,r=.07,lo=400,hi=3800)),(.1,.9,'sweep',dict(d=.3,lo=240,hi=2600,pk=.55)),(.2,.4,'bubble',dict(d=.3,n=9,f0=360,f1=1100))]),
 # xô nghiêng: dòng nước đổ xuống, tóe quanh chân
 'basic-hit':(1.3,-14.5,.86,.8,[(0,.5,'knock',dict(f=310,r=.03)),(.03,1.,'splash',dict(d=1.,r=.36,lo=380,hi=5200)),(.05,.55,'px:water-splash-02-352021',dict(d=.95,out=.5)),(.08,.45,'bubble',dict(d=.8,n=22,f0=420,f1=1700)),(0,.35,'boom',dict(f0=170,f1=80,d=.2,r=.05))]),
 # múc khỏi người khỏe: ụp một gáo, bong bóng đi lên
 'scoop':(.5,-18.5,.68,.4,[(0,.8,'splash',dict(d=.22,r=.05,lo=300,hi=3200)),(.03,.8,'bubble',dict(d=.36,n=12,f0=260,f1=1300)),(0,.4,'knock',dict(f=190,r=.03))]),
 # vài giọt rơi xuống người yếu nhất
 'drip':(.6,-19.5,.62,.6,[(i*.11,.8-.12*i,'bubble',dict(d=.08,n=2,f0=[700,920,620,1080][i],f1=[1500,1900,1300,2100][i])) for i in range(4)]+[(.2,.5,'splash',dict(d=.25,r=.05,lo=900,hi=5200))]),
 # guồng dựng lên quay: gỗ cót két dày dần, nước lên xô
 'ultimate':(1.5,-15.5,.8,.9,[(0,.8,'gust',dict(d=1.3,lo=50,hi=520,f=5)),*[([0,.26,.48,.67,.83,.96,1.08,1.19][i],.55,'crack',dict(d=.12,n=9,lo=260+i*30,hi=1900,r=.05)) for i in range(8)],*[([0,.26,.48,.67,.83,.96,1.08,1.19][i],.5,'knock',dict(f=[150,172,158,186,166,196,176,206][i],r=.04)) for i in range(8)],(.3,.5,'bubble',dict(d=1.1,n=34,f0=180,f1=900))]),
 # nước dâng: dòng nước dày cuộn lên cao dần, nín lại ngay trước lúc phẳng
 'ultimate-rise':(1.12,-15,.84,.7,[(0,1.,'air',dict(d=1.08,lo=90,hi=2200,pk=.86,pw=1.8)),(0,.8,'gust',dict(d=1.05,lo=140,hi=1700,f=7)),(.1,.55,'bubble',dict(d=.9,n=40,f0=200,f1=1300)),(.55,.5,'splash',dict(d=.5,r=.2,lo=300,hi=4200))]),
 # chống gáo: mặt nước khựng phẳng, một tiếng trầm tròn rồi vòng sóng ngân ra
 'ultimate-level':(1.6,-12.5,.9,1.2,[(0,1.1,'boom',dict(f0=130,f1=44,d=.6,r=.18)),(0,.7,'knock',dict(f=148,r=.06)),(0,.85,'splash',dict(d=.6,r=.16,lo=360,hi=5200)),(.04,.42,'ring',dict(f=294,d=1.4,r=.55)),(.04,.28,'ring',dict(f=440,d=1.2,r=.45)),(.2,.3,'bubble',dict(d=.7,n=14,f0=500,f1=1400))]),
 # sáu xô rót lần lượt
 'ultimate-pour':(1.7,-13.5,.88,.9,[(i*.05,.55,'splash',dict(d=.9,r=.34,lo=360+i*50,hi=5200)) for i in range(5)]+[(.02,.6,'px:water-splash-02-352021',dict(d=1.3,out=.7)),(.1,.5,'bubble',dict(d=1.2,n=44,f0=380,f1=1800)),(0,.45,'boom',dict(f0=150,f1=70,d=.3,r=.08))]),
 # guồng chậm dần: cót két thưa dần, giọt nước rơi
 'ultimate-creak':(1.2,-19,.6,.9,[([0,.2,.46,.8][i],.8-.13*i,'crack',dict(d=.16,n=8,lo=220,hi=1500,r=.06)) for i in range(4)]+[([.02,.22,.48,.82][i],.5,'knock',dict(f=[186,172,160,148][i],r=.04)) for i in range(4)]+[(.3,.45,'bubble',dict(d=.8,n=8,f0=800,f1=1900))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=165,f1=74,d=.2,r=.06)),(0,.6,'knock',dict(f=290,r=.03)),(0,.45,'splash',dict(d=.2,r=.05,lo=500,hi=5000))]),
},
'phong-dien':{
 # kéo dây diều căng cót két, rồi giật: dây bật và lưỡi gió rít xuống
 'basic':(.62,-17,.74,.45,[(0,.55,'crack',dict(d=.16,n=12,lo=420,hi=2400,r=.06)),(.1,.7,'knock',dict(f=262,r=.03)),(.11,1.,'sweep',dict(d=.26,lo=420,hi=6200,pk=.7)),(.1,.3,'ring',dict(f=196,d=.3,r=.09))]),
 # lưỡi gió cắt trúng người: chém sắc, giấy xé, dội ngắn
 'basic-hit':(.95,-13.5,.88,.6,[(0,1.,'sweep',dict(d=.13,lo=700,hi=8200,pk=.3)),(0,.6,'px:sword-slash-476148',dict(d=.4,out=.2)),(0,.85,'boom',dict(f0=190,f1=56,d=.34,r=.09)),(.03,.55,'crack',dict(d=.2,n=22,lo=1800,hi=7800,r=.07))]),
 # cuối hiệp: cánh diều phần phật sà xuống rồi bổ một nhát
 'dive':(1.05,-15,.84,.6,[*[(i*.05,.5,'air',dict(d=.05,lo=180,hi=1500,pk=.4,pw=1.4)) for i in range(4)],(.02,.8,'sweep',dict(d=.24,lo=260,hi=4600,pk=.8)),(.2,.8,'boom',dict(f0=210,f1=70,d=.26,r=.07)),(.2,.5,'crack',dict(d=.16,n=16,lo=1600,hi=7000,r=.05))]),
 # diều tụt một tầng: vải phạch một cái, dây chùng
 'drop':(.45,-20,.6,.35,[(0,.8,'air',dict(d=.16,lo=140,hi=1100,pk=.3,pw=1.5)),(.09,.5,'air',dict(d=.14,lo=160,hi=900,pk=.3,pw=1.5)),(.03,.4,'knock',dict(f=170,r=.03))]),
 # buông dây: cuộn dây chạy ro ro nhanh dần, gió nổi lên hút diều đi
 'ultimate':(1.35,-15,.84,.8,[(0,.55,'crack',dict(d=.42,n=46,lo=600,hi=3200,r=.3)),(.38,.8,'knock',dict(f=236,r=.04)),(.36,1.,'sweep',dict(d=.6,lo=260,hi=5200,pk=.55)),(.3,.8,'gust',dict(d=1.,lo=60,hi=700,f=6))]),
 # ba lượt bóng diều: gió dày quét qua, mỗi lượt một cao độ
 'ultimate-sweep-1':(.8,-14.5,.86,.7,[(0,1.,'sweep',dict(d=.4,lo=160,hi=2600,pk=.42)),(.13,.7,'boom',dict(f0=150,f1=62,d=.3,r=.09)),(.12,.4,'crack',dict(d=.2,n=18,lo=1500,hi=6500,r=.07))]),
 'ultimate-sweep-2':(.8,-14,.87,.7,[(0,1.,'sweep',dict(d=.38,lo=230,hi=3500,pk=.44)),(.13,.75,'boom',dict(f0=172,f1=66,d=.3,r=.09)),(.12,.5,'crack',dict(d=.24,n=24,lo=1300,hi=7200,r=.08))]),
 'ultimate-sweep-3':(.95,-13.5,.88,.8,[(0,1.,'sweep',dict(d=.42,lo=120,hi=4600,pk=.4)),(.13,.95,'boom',dict(f0=140,f1=48,d=.42,r=.13)),(.12,.5,'px:sword-slash-476148',dict(d=.35,out=.2)),(.14,.5,'crack',dict(d=.26,n=26,lo=1100,hi=7600,r=.1))]),
 # dao cắt phựt dây: tiếng dây nổ đanh, roi quất rồi dội trầm
 'ultimate-snap':(1.9,-10.5,.95,1.,[(0,.9,'sweep',dict(d=.09,lo=900,hi=9000,pk=.8)),(.08,1.2,'crack',dict(d=.07,n=16,lo=900,hi=9000,r=.02)),(.08,1.4,'boom',dict(f0=175,f1=33,d=1.,r=.28)),(.08,.6,'px:armor-impact-393843',dict(d=.4,out=.2)),(.1,.7,'sweep',dict(d=.4,lo=300,hi=5200,pk=.2)),(.16,.6,'crack',dict(d=.6,n=60,lo=1200,hi=6800,r=.22))]),
 # diều đi xa, giấy chao xuống, gió lặng dần
 'ultimate-away':(1.2,-19,.6,1.,[(0,.9,'gust',dict(d=1.15,lo=120,hi=1300,f=4)),*[([.08,.27,.5,.78][i],.45-.07*i,'air',dict(d=.1,lo=500,hi=2600,pk=.4,pw=1.4)) for i in range(4)]]),
 'hit':(.4,-17,.7,.35,[(0,1.,'boom',dict(f0=176,f1=80,d=.2,r=.06)),(0,.6,'knock',dict(f=320,r=.03)),(0,.4,'crack',dict(d=.1,n=8,lo=700,hi=3600,r=.04))]),
},
# Âm Dương Song Đồng: xích đèn khua, than hồng bùng, kính đèn ngân ấm. Lửa thì trầm và gắt, đèn vàng thì trong và êm. Cả bộ là tệp mới.
'song-dong':{
 # vung đèn từ sau lưng: xích khua ba mắt, gió rít dần tới lúc quật
 'basic':(.62,-16.5,.76,.6,[(0,.35,'ring',dict(f=1480,d=.14,r=.03)),(.08,.3,'ring',dict(f=1760,d=.13,r=.028)),(.16,.26,'ring',dict(f=1310,d=.13,r=.03)),(.05,1.,'sweep',dict(d=.42,lo=180,hi=2600,pk=.82)),(.1,.6,'air',dict(d=.4,lo=90,hi=1100,pk=.8))]),
 # than hồng nở bung: bụp trầm, lửa phà, vụn than lách tách
 'basic-hit':(1.2,-12.5,.92,.7,[(0,1.3,'boom',dict(f0=170,f1=44,d=.55,r=.14)),(0,.45,'px:supernatural-explosion-104295',dict(d=.7,out=.45,hi2=2600)),(0,.7,'crack',dict(d=.7,n=52,lo=900,hi=6400,r=.22)),(.02,.7,'gust',dict(d=.8,lo=120,hi=1700,f=10))]),
 # đèn vàng giơ lên: kính ngân ấm, gió nhẹ
 'gold':(.95,-18,.66,1.1,[(0,.5,'ring',dict(f=392,d=.8,r=.3)),(.09,.42,'ring',dict(f=523,d=.75,r=.28)),(0,.45,'air',dict(d=.55,lo=140,hi=1700,pk=.7)),(.03,.22,'ring',dict(f=1568,d=.2,r=.05))]),
 # ánh đèn tới đồng đội: ba nốt đi lên, lấp lánh thưa
 'heal':(1.5,-16.5,.74,1.4,[(0,.7,'ring',dict(f=523,d=1.,r=.36)),(.11,.62,'ring',dict(f=659,d=1.,r=.36)),(.22,.6,'ring',dict(f=784,d=1.1,r=.42)),(.02,.35,'air',dict(d=.8,lo=200,hi=2400,pk=.35)),*[(.3+.09*i,.16-.012*i,'ring',dict(f=[2093,2637,2349,3136,2793,2093][i],d=.3,r=.07)) for i in range(6)]]),
 # tách đôi, vòng lửa hai màu quay vòng vòng
 'ultimate':(1.5,-14.5,.82,1.,[(0,.9,'boom',dict(f0=130,f1=52,d=.35,r=.1)),(.05,.3,'ring',dict(f=1480,d=.16,r=.035)),(.12,.3,'ring',dict(f=988,d=.4,r=.12)),(.2,.9,'gust',dict(d=1.2,lo=90,hi=1300,f=7)),*[(.28+.27*i,.62+.1*i,'sweep',dict(d=.26,lo=170+30*i,hi=2100+420*i,pk=.55)) for i in range(4)],(.3,.4,'crack',dict(d=1.,n=40,lo=700,hi=4600,r=.4))]),
 # lửa than bò sát sàn quét qua cả đội địch (đỉnh ở 180 ms)
 'ultimate-fire':(1.45,-12.5,.92,.8,[(0,1.1,'sweep',dict(d=.5,lo=140,hi=3000,pk=.36)),(.14,1.2,'boom',dict(f0=150,f1=40,d=.6,r=.16)),(.05,1.,'gust',dict(d=1.2,lo=100,hi=1800,f=12)),(.12,.65,'crack',dict(d=1.,n=70,lo=700,hi=5800,r=.36)),(.13,.3,'px:supernatural-explosion-104295',dict(d=.8,out=.5,hi2=2000))]),
 # ánh đèn vàng trải về cả đội: hợp âm ấm, đom đóm
 'ultimate-heal':(1.9,-15.5,.78,1.5,[(0,.6,'ring',dict(f=262,d=1.4,r=.5)),(.06,.6,'ring',dict(f=392,d=1.4,r=.5)),(.14,.6,'ring',dict(f=523,d=1.4,r=.5)),(.24,.5,'ring',dict(f=659,d=1.3,r=.45)),(0,.45,'air',dict(d=1.1,lo=180,hi=2200,pk=.4)),*[(.32+.1*i,.17-.012*i,'ring',dict(f=[2093,3136,2637,2349,3520,2793,2093,2637][i],d=.32,r=.08)) for i in range(8)]]),
 # hai ngọn đèn bay vút rồi lao xuống (540 ms tới lúc va)
 'ultimate-fly':(.62,-15,.84,.6,[(0,.9,'sweep',dict(d=.32,lo=260,hi=4200,pk=.6)),(.24,1.1,'sweep',dict(d=.32,lo=4400,hi=240,pk=.86)),(0,.35,'ring',dict(f=988,d=.4,r=.14)),(.04,.35,'ring',dict(f=740,d=.4,r=.14)),(.1,.6,'air',dict(d=.46,lo=110,hi=1600,pk=.9))]),
 # hai đèn va nhau: kính ngân một tiếng, nổ sâu, lửa trút xuống lách tách
 'ultimate-boom':(2.3,-10.5,.95,1.1,[(0,1.6,'boom',dict(f0=170,f1=31,d=1.2,r=.32)),(0,.6,'px:supernatural-explosion-104295',dict(d=1.3,out=.85,hi2=2600)),(0,.5,'ring',dict(f=784,d=.7,r=.2)),(0,.4,'ring',dict(f=1175,d=.6,r=.16)),(0,.8,'crack',dict(d=.4,n=46,lo=500,hi=6600,r=.1)),(.05,.7,'gust',dict(d=1.5,lo=100,hi=1700,f=9)),(.34,.6,'crack',dict(d=1.4,n=80,lo=1100,hi=6800,r=.5))]),
 # chỉ còn một đèn: gằn, xích giật mạnh
 'last':(1.,-14.5,.82,.7,[(0,1.1,'boom',dict(f0=120,f1=48,d=.4,r=.12)),(.06,.35,'ring',dict(f=1180,d=.14,r=.03)),(.13,.35,'ring',dict(f=1390,d=.14,r=.03)),(.05,.9,'gust',dict(d=.8,lo=70,hi=1100,f=14)),(.2,.8,'sweep',dict(d=.4,lo=150,hi=2400,pk=.8))]),
 # đèn vàng đỡ đòn rồi tắt: kính nứt, tiếng ngân tụt dần, hơi tàn
 'tat':(1.6,-13.5,.86,1.3,[(0,.9,'crack',dict(d=.25,n=26,lo=1800,hi=7600,r=.06)),(0,1.,'boom',dict(f0=190,f1=60,d=.4,r=.1)),(0,.6,'ring',dict(f=784,d=.6,r=.2)),(.16,.55,'ring',dict(f=587,d=.7,r=.25)),(.36,.5,'ring',dict(f=392,d=.9,r=.34)),(.2,.6,'air',dict(d=1.,lo=100,hi=1500,pk=.15))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=165,f1=74,d=.22,r=.06)),(0,.4,'ring',dict(f=1320,d=.12,r=.028)),(0,.35,'crack',dict(d=.12,n=9,lo=600,hi=4200,r=.03))]),
},
# Biến Sắc Quái Khách: dao mảnh lướt nhanh, sơn ướt văng, vảy lách tách như hạt cườm. Cả bộ là tệp mới.
'bien-sac':{
 # áp sát: gió lướt nhẹ, vảy rung lách tách
 'basic':(.45,-17.5,.7,.5,[(0,.9,'sweep',dict(d=.24,lo=320,hi=4200,pk=.7)),(.02,.4,'air',dict(d=.28,lo=130,hi=1300,pk=.7)),(.03,.3,'crack',dict(d=.2,n=22,lo=3200,hi=9000,r=.07))]),
 'basic-hit-1':(.55,-14.5,.85,.5,[(0,.7,'px:sword-slash-476148',dict(d=.32,out=.16)),(0,.8,'boom',dict(f0=190,f1=66,d=.24,r=.06)),(0,.5,'splash',dict(d=.28,r=.06,lo=600,hi=5200))]),
 # xoay người bổ xuống: nặng hơn, sơn văng rộng, cườm rơi
 'basic-hit-2':(1.05,-12.8,.92,.8,[(0,.85,'px:sword-slash-476148',dict(d=.45,out=.25)),(0,1.1,'boom',dict(f0=170,f1=46,d=.5,r=.13)),(0,.8,'splash',dict(d=.55,r=.13,lo=380,hi=4800)),(.06,.4,'crack',dict(d=.5,n=46,lo=2800,hi=9500,r=.16))]),
 # một màu bị lột đi: hơi hút ngược, ngân lên hai nấc
 'steal':(.75,-17,.7,1.,[(0,.8,'sweep',dict(d=.4,lo=260,hi=3400,pk=.85)),(.16,.45,'ring',dict(f=659,d=.35,r=.09)),(.28,.45,'ring',dict(f=988,d=.4,r=.11)),(.1,.3,'bubble',dict(d=.35,n=9,f0=420,f1=1400))]),
 # tan vào nền: âm trầm lặn xuống, vảy khép lách tách từ thưa tới tắt
 'ultimate':(1.1,-15.5,.8,1.1,[(0,.9,'boom',dict(f0=150,f1=44,d=.5,r=.15)),(0,.7,'sweep',dict(d=.6,lo=4200,hi=180,pk=.25)),(.02,.55,'crack',dict(d=.6,n=80,lo=2600,hi=9500,r=.2)),(.25,.4,'ring',dict(f=196,d=.8,r=.3)),(.25,.25,'ring',dict(f=277,d=.8,r=.28))]),
 'ultimate-cut-1':(.42,-14.5,.86,.6,[(0,.7,'sweep',dict(d=.08,lo=700,hi=7200,pk=.5)),(.016,.75,'px:sword-slash-476148',dict(d=.26,out=.13)),(.016,.8,'boom',dict(f0=210,f1=70,d=.18,r=.05)),(.02,.5,'splash',dict(d=.24,r=.055,lo=700,hi=6200))]),
 'ultimate-cut-2':(.42,-14.3,.86,.6,[(0,.7,'sweep',dict(d=.08,lo=7200,hi=700,pk=.5)),(.016,.7,'px:sword-slash-476148',dict(a=.02,d=.24,out=.12)),(.016,.85,'boom',dict(f0=180,f1=62,d=.2,r=.055)),(.02,.5,'splash',dict(d=.24,r=.06,lo=500,hi=5200))]),
 # con tắc kè gầm: hơi trầm rung trong cổ họng, vảy dựng lách tách
 'ultimate-roar':(.8,-13,.9,1.1,[(0,1.2,'gust',dict(d=.55,lo=60,hi=620,f=27)),(0,.9,'boom',dict(f0=96,f1=58,d=.55,r=.2)),(.02,.7,'air',dict(d=.6,lo=140,hi=1500,pk=.35)),(0,.35,'ring',dict(f=82,d=.6,r=.25)),(.05,.35,'crack',dict(d=.45,n=60,lo=1800,hi=7000,r=.15))]),
 # đuôi quất: roi dài vút một vòng, đỉnh gió ngay trước lúc chạm (145 ms)
 'ultimate-whip':(.5,-13.5,.88,.6,[(0,1.1,'sweep',dict(d=.17,lo=220,hi=6800,pk=.82)),(0,.7,'air',dict(d=.2,lo=90,hi=1500,pk=.8)),(.12,.6,'crack',dict(d=.08,n=9,lo=1500,hi=8000,r=.02))]),
 # mọi màu nổ tung: roi đanh, dội sâu, sơn đổ ào, cườm vãi khắp sàn
 'ultimate-hit':(2.1,-10.5,.95,1.,[(0,1.4,'boom',dict(f0=175,f1=33,d=1.1,r=.3)),(0,.7,'px:sword-slash-476148',dict(d=.5,out=.3)),(0,.5,'px:supernatural-explosion-104295',dict(d=1.,out=.65,hi2=2600)),(0,1.1,'splash',dict(d=1.1,r=.26,lo=260,hi=5200)),(.02,.7,'crack',dict(d=.5,n=50,lo=600,hi=6800,r=.12)),(.12,.45,'crack',dict(d=1.3,n=110,lo=2600,hi=9500,r=.42)),(.04,.3,'ring',dict(f=294,d=1.2,r=.35)),(.04,.22,'ring',dict(f=440,d=1.1,r=.32))]),
 # sơn chảy xuống sàn: giọt nặng, giọt nhẹ, thưa dần
 'ultimate-drip':(1.3,-19,.6,1.2,[(0,.8,'bubble',dict(d=1.1,n=15,f0=260,f1=620)),(0,.5,'splash',dict(d=.9,r=.3,lo=300,hi=2400)),(.1,.25,'ring',dict(f=523,d=.6,r=.16)),(.42,.2,'ring',dict(f=392,d=.6,r=.16))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=165,f1=74,d=.22,r=.06)),(0,.45,'knock',dict(f=260,r=.03)),(0,.4,'crack',dict(d=.14,n=16,lo=2400,hi=8500,r=.04))]),
},
'phu-tram':{
 # nhấc đuốc lên cao: lửa phừng, tre nứa lách tách, rồi chân đạp lao đi
 'basic':(.6,-17,.74,.4,[(0,.8,'air',dict(d=.3,lo=120,hi=1500,pk=.7,pw=1.3)),(.02,.5,'crack',dict(d=.3,n=18,lo=900,hi=5200,r=.16)),(.2,.7,'boom',dict(f0=120,f1=70,d=.14,r=.04)),(.2,.9,'sweep',dict(d=.22,lo=240,hi=3200,pk=.6))]),
 # đuốc nện vào người: gỗ đập đanh, lửa bùng ra rồi tàn nổ lép bép
 'basic-hit':(1.05,-13,.88,.6,[(0,1.2,'knock',dict(f=188,r=.05)),(0,1.1,'boom',dict(f0=168,f1=48,d=.42,r=.12)),(.01,.9,'air',dict(d=.42,lo=140,hi=2600,pk=.18,pw=1.5)),(.05,.6,'crack',dict(d=.6,n=38,lo=1100,hi=6200,r=.22))]),
 # đuốc sang tay: phụt một ngọn nhỏ, ấm
 'pass':(.7,-18,.66,.6,[(0,.9,'air',dict(d=.24,lo=260,hi=2400,pk=.35,pw=1.4)),(.02,.5,'ring',dict(f=294,d=.45,r=.14)),(.08,.4,'crack',dict(d=.36,n=14,lo=1300,hi=5600,r=.14))]),
 # được tặng lượt: lửa bốc cao quanh người
 'gift':(1.2,-13.5,.88,.8,[(0,1.,'air',dict(d=.7,lo=110,hi=2300,pk=.35,pw=1.3)),(.04,1.,'boom',dict(f0=132,f1=58,d=.5,r=.16)),(.04,.6,'ring',dict(f=392,d=.7,r=.2)),(.1,.5,'crack',dict(d=.7,n=40,lo=900,hi=6400,r=.26))]),
 # múa đuốc: hai vòng lửa vù vù quanh người
 'ultimate':(1.5,-15,.84,.7,[(0,.7,'air',dict(d=.3,lo=120,hi=1300,pk=.6,pw=1.3)),*[(x,.9,'sweep',dict(d=.3,lo=170+40*i,hi=2100+500*i,pk=.5)) for i,x in enumerate((.12,.38,.66))],(.1,.5,'crack',dict(d=1.1,n=52,lo=900,hi=5600,r=.5))]),
 # đuốc chuyền quanh đội: vệt lửa rít một vòng
 'ultimate-run':(1.,-16,.8,.8,[(0,1.,'sweep',dict(d=.85,lo=200,hi=3600,pk=.7)),(.05,.7,'gust',dict(d=.85,lo=80,hi=900,f=7)),(.1,.4,'crack',dict(d=.7,n=30,lo=1500,hi=6800,r=.3))]),
 # ba đường lửa xuyên ba hàng, đường sau nặng hơn đường trước
 'ultimate-line-1':(.85,-14,.87,.7,[(0,1.,'sweep',dict(d=.26,lo=260,hi=4200,pk=.5)),(.1,.9,'boom',dict(f0=156,f1=60,d=.36,r=.1)),(.12,.5,'crack',dict(d=.4,n=26,lo=1200,hi=6600,r=.14))]),
 'ultimate-line-2':(.9,-13.5,.88,.7,[(0,1.,'sweep',dict(d=.25,lo=210,hi=5000,pk=.5)),(.1,1.,'boom',dict(f0=142,f1=52,d=.4,r=.12)),(.12,.6,'crack',dict(d=.46,n=32,lo=1000,hi=6900,r=.16))]),
 'ultimate-line-3':(1.9,-10.5,.95,1.,[(0,1.,'sweep',dict(d=.22,lo=170,hi=6200,pk=.6)),(.1,1.5,'boom',dict(f0=150,f1=32,d=1.1,r=.3)),(.1,.6,'px:supernatural-explosion-104295',dict(d=.7,out=.3)),(.12,.9,'air',dict(d=.8,lo=90,hi=2100,pk=.12,pw=1.4)),(.2,.6,'crack',dict(d=1.2,n=80,lo=800,hi=6000,r=.4))]),
 'hit':(.4,-17,.7,.35,[(0,1.,'boom',dict(f0=150,f1=72,d=.2,r=.06)),(0,.7,'knock',dict(f=228,r=.03)),(.02,.4,'crack',dict(d=.16,n=10,lo=1200,hi=4600,r=.05))]),
},
# Đòn đánh và tuyệt kỹ lấy tiếng clip gốc, xem clip-sfx.py.
# Lân Vũ: trống hội, chập chõa, pháo giấy. Trống là da trâu căng (trầm, tắt nhanh), chập chõa là hai mép đồng miết vào nhau.
'lan-vu':{
 # ực một cái: hơi hút vào, bụng rỗng dội trầm
 'gulp':(.7,-17,.7,.5,[(0,.9,'sweep',dict(d=.22,lo=2600,hi=240,pk=.8)),(.17,1.,'bubble',dict(d=.22,n=4,f0=130,f1=230)),(.2,1.,'boom',dict(f0=120,f1=58,d=.34,r=.11)),(.2,.3,'knock',dict(f=210,r=.05))]),
 # nhả ra: tràng pháo nổ giòn, giấy bay
 'spit':(1.25,-13,.9,.7,[(0,1.,'boom',dict(f0=182,f1=58,d=.35,r=.1)),*[(x,.95-.05*i,'knock',dict(f=520+70*(i%3),r=.018)) for i,x in enumerate((0,.07,.13,.2,.26,.35,.43))],(0,.8,'crack',dict(d=.62,n=46,lo=1600,hi=9000,r=.24)),(.3,.3,'gust',dict(d=.8,lo=600,hi=3800,f=11))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=158,f1=80,d=.2,r=.06)),(0,.6,'knock',dict(f=310,r=.03)),(.01,.3,'ring',dict(f=1320,d=.25,r=.05))]),
},
# Đòn đánh và tuyệt kỹ lấy tiếng clip gốc, xem clip-sfx.py.
# Kim Tiễn: kéo thép lớn (hai lưỡi miết vào nhau rồi khớp chốt), chỉ căng ngân như dây đàn rồi đứt.
'kim-tien':{
 # chỉ mệnh đứt một sợi: tưng cụt
 'snip':(.5,-20,.62,.4,[(0,.9,'ring',dict(f=640,d=.3,r=.05)),(0,.5,'ring',dict(f=1290,d=.22,r=.035)),(0,.5,'knock',dict(f=1900,r=.01)),(.03,.3,'sweep',dict(d=.16,lo=3400,hi=700,pk=.2))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=150,f1=78,d=.2,r=.06)),(0,.5,'knock',dict(f=520,r=.025)),(.01,.35,'ring',dict(f=2500,d=.25,r=.05))]),
},
# Phù Đổng: roi sắt nặng vù trầm, tre gõ rỗng lốc cốc, lá xào xạc. Cả bộ là tệp mới, không tiếng hô.
'phu-dong':{
 # lấy đà rồi quật: gió trầm dồn lên
 'basic':(.48,-17,.7,.5,[(0,1.,'sweep',dict(d=.24,lo=140,hi=2200,pk=.78)),(.02,.7,'air',dict(d=.3,lo=90,hi=1000,pk=.75))]),
 # roi sắt đập vào giáp: cụp trầm, sắt ngân ngắn, lá văng
 'basic-hit':(.95,-12.8,.92,.6,[(0,1.15,'boom',dict(f0=170,f1=48,d=.5,r=.12)),(0,.6,'px:armor-impact-393843',dict(d=.35,out=.18)),(0,.7,'knock',dict(f=300,r=.045)),(.01,.3,'ring',dict(f=740,d=.4,r=.1)),(.03,.4,'crack',dict(d=.4,n=34,lo=2200,hi=8200,r=.13))]),
 # vươn vai: xương cốt răng rắc, tre kẽo kẹt, ngân lên hai nấc
 'grow':(.9,-17.5,.7,.9,[(0,.8,'sweep',dict(d=.45,lo=120,hi=1500,pk=.85)),*[(.04+.07*i,.5,'knock',dict(f=260+60*i,r=.03)) for i in range(4)],(.24,.5,'ring',dict(f=392,d=.45,r=.14)),(.34,.45,'ring',dict(f=587,d=.5,r=.16)),(.05,.3,'crack',dict(d=.5,n=30,lo=2600,hi=8800,r=.18))]),
 'ultimate':(.55,-16.5,.75,.7,[(0,.9,'boom',dict(f0=140,f1=52,d=.3,r=.09)),(.03,.9,'sweep',dict(d=.32,lo=160,hi=2600,pk=.7)),(.02,.5,'air',dict(d=.4,lo=90,hi=900,pk=.6))]),
 # hai vòng roi: vù trước mốc chạm 130 ms, vòng sau nặng hơn
 'ultimate-sweep-1':(.9,-14,.86,.7,[(0,1.,'sweep',dict(d=.2,lo=180,hi=3200,pk=.68)),(.13,1.,'boom',dict(f0=165,f1=54,d=.36,r=.1)),(.13,.55,'knock',dict(f=330,r=.04)),(.1,.6,'crack',dict(d=.6,n=60,lo=2400,hi=9000,r=.22))]),
 'ultimate-sweep-2':(1.,-13.2,.88,.7,[(0,1.,'sweep',dict(d=.2,lo=150,hi=2800,pk=.68)),(.13,1.15,'boom',dict(f0=155,f1=46,d=.45,r=.12)),(.13,.6,'px:armor-impact-393843',dict(d=.3,out=.16)),(.1,.65,'crack',dict(d=.75,n=80,lo=2200,hi=9000,r=.28))]),
 # lá cuộn lên trời thành bụi tre: xào xạc dồn dập, tre va nhau lốc cốc nhanh dần
 'ultimate-gather':(1.05,-15.5,.8,.9,[(0,1.,'gust',dict(d=1.,lo=300,hi=3600,f=9)),(0,.6,'sweep',dict(d=.95,lo=200,hi=4200,pk=.92)),(.05,.6,'crack',dict(d=.95,n=130,lo=2400,hi=9200,r=.5)),*[(.42+.11*i-.008*i*i,.55+.06*i,'knock',dict(f=420+45*(i%3),r=.026)) for i in range(5)]]),
 # bụi tre bổ xuống: dội sâu, thân tre gãy rỗng, lá đổ ào
 'ultimate-slam':(1.7,-10.8,.95,1.,[(0,1.4,'boom',dict(f0=165,f1=32,d=1.1,r=.3)),(0,.55,'px:supernatural-explosion-104295',dict(d=.9,out=.6,hi2=2000)),*[(.012*i,.7,'knock',dict(f=230+70*i,r=.05)) for i in range(4)],(0,.8,'crack',dict(d=.4,n=40,lo=300,hi=3600,r=.1)),(.05,.6,'crack',dict(d=1.1,n=120,lo=2400,hi=9200,r=.36))]),
 # đốt tre nổ: ba tiếng bốp rỗng, tiếng sau cao và gắt hơn (140 ms một tiếng)
 'ultimate-pop':(.62,-14,.88,.5,[*[(.14*i,1.+.1*i,'knock',dict(f=360+90*i,r=.05)) for i in range(3)],*[(.14*i,.8,'boom',dict(f0=230+20*i,f1=90,d=.16,r=.045)) for i in range(3)],*[(.14*i,.45,'crack',dict(d=.16,n=16,lo=900,hi=7000,r=.045)) for i in range(3)]]),
 # cả bụi nổ vàng: tràng tre nổ như pháo, lá rơi lả tả
 'ultimate-hit':(2.1,-10.6,.95,1.,[(0,1.3,'boom',dict(f0=180,f1=36,d=1.,r=.28)),(0,.45,'px:supernatural-explosion-104295',dict(d=1.,out=.65,hi2=2600)),*[(x,.9-.07*i,'knock',dict(f=400+80*(i%4),r=.035)) for i,x in enumerate((0,.05,.09,.15,.2,.28,.37,.48))],(0,.7,'crack',dict(d=.5,n=50,lo=700,hi=7000,r=.13)),(.1,.5,'crack',dict(d=1.5,n=130,lo=2600,hi=9500,r=.5)),(.03,.3,'ring',dict(f=392,d=1.1,r=.32)),(.03,.2,'ring',dict(f=587,d=1.,r=.3))]),
 'hit':(.4,-17,.7,.4,[(0,1.,'boom',dict(f0=165,f1=82,d=.2,r=.06)),(0,.6,'knock',dict(f=340,r=.03)),(.01,.3,'ring',dict(f=880,d=.2,r=.05))]),
},
# Táo Quân: bút lông quệt rát như than cháy, giấy sớ phần phật, lửa cuộn, cá chép lao xuống dội trầm. Cả bộ là tệp mới, không tiếng hô.
'tao-quan':{
 # vung bút một vòng: lửa phần phật dồn lên rồi quệt
 'basic':(.62,-16.5,.72,.5,[(0,1.,'gust',dict(d=.5,lo=180,hi=2600,f=10)),(0,.8,'sweep',dict(d=.32,lo=200,hi=3000,pk=.72)),(.2,.7,'air',dict(d=.3,lo=700,hi=5200,pk=.3))]),
 # nét gạch: quệt rát, than nổ lách tách
 'basic-hit':(.85,-13.2,.9,.6,[(0,1.,'air',dict(d=.22,lo=900,hi=6800,pk=.22)),(0,.95,'boom',dict(f0=180,f1=58,d=.34,r=.09)),(.02,.75,'crack',dict(d=.6,n=60,lo=900,hi=7600,r=.18)),(0,.5,'gust',dict(d=.45,lo=160,hi=2000,f=9))]),
 # ghi thêm một tội: bút chấm sổ, than xèo
 'note':(.32,-23,.55,.4,[(0,.8,'air',dict(d=.12,lo=1200,hi=6500,pk=.4)),(.05,.6,'crack',dict(d=.2,n=14,lo=1600,hi=7600,r=.07)),(0,.35,'knock',dict(f=520,r=.02))]),
 # tung sớ: giấy dài phất bung ra
 'ultimate':(.75,-15.5,.78,.7,[(0,.9,'sweep',dict(d=.3,lo=260,hi=4200,pk=.6)),*[(.05+.07*i,.6-.06*i,'air',dict(d=.1,lo=900,hi=6000,pk=.3)) for i in range(5)],(0,.6,'boom',dict(f0=150,f1=60,d=.26,r=.08))]),
 # nghìn nét chữ than bay sang quấn quanh địch
 'ultimate-stream':(.95,-15,.8,.9,[(0,1.,'gust',dict(d=.9,lo=180,hi=3000,f=11)),(0,.8,'sweep',dict(d=.8,lo=200,hi=4400,pk=.92)),(.05,.7,'crack',dict(d=.8,n=120,lo=1500,hi=8200,r=.42))]),
 # vòng chữ siết lại
 'ultimate-bind':(.8,-14,.84,.7,[(0,1.1,'boom',dict(f0=170,f1=56,d=.34,r=.1)),(0,.7,'gust',dict(d=.5,lo=140,hi=2200,f=12)),(0,.6,'crack',dict(d=.6,n=70,lo=900,hi=7600,r=.2))]),
 # chữ bốc lên trời bện thành cá: lửa cuộn cao dần, ngân hai nấc
 'ultimate-rise':(1.05,-15.5,.8,1.,[(0,1.,'gust',dict(d=1.,lo=120,hi=2600,f=9)),(0,.7,'sweep',dict(d=.9,lo=140,hi=3600,pk=.9)),(.35,.4,'ring',dict(f=294,d=.6,r=.2)),(.55,.4,'ring',dict(f=440,d=.5,r=.18)),(.1,.5,'crack',dict(d=.9,n=80,lo=1600,hi=8200,r=.45))]),
 # cá lao xuống: gió lửa rít trầm
 'ultimate-dive':(.4,-14.5,.8,.6,[(0,1.1,'sweep',dict(d=.22,lo=110,hi=2400,pk=.8)),(0,.6,'air',dict(d=.3,lo=80,hi=900,pk=.6))]),
 # cá đập xuống vỡ tan: dội sâu, lửa phụt, than văng
 'ultimate-slam':(1.8,-10.8,.95,1.,[(0,1.4,'boom',dict(f0=170,f1=31,d=1.1,r=.3)),(0,.6,'px:supernatural-explosion-104295',dict(d=1.,out=.65,hi2=2200)),(0,1.,'gust',dict(d=1.1,lo=90,hi=1800,f=11)),(0,.7,'crack',dict(d=.4,n=46,lo=400,hi=4200,r=.1)),(.05,.6,'crack',dict(d=1.3,n=130,lo=1600,hi=8600,r=.42))]),
 # dấu tội cháy trên từng kẻ: xèo xèo dồn lên
 'ultimate-mark':(.72,-16,.8,.6,[*[(.03+.05*i,.55,'air',dict(d=.1,lo=1100,hi=6800,pk=.3)) for i in range(5)],(0,.8,'crack',dict(d=.68,n=90,lo=1400,hi=8200,r=.5)),(.1,.6,'sweep',dict(d=.56,lo=180,hi=3400,pk=.96))]),
 # sổ xóa trắng: nổ dứt, than hồng rơi lách tách
 'ultimate-hit':(2.,-11,.95,1.,[(0,1.25,'boom',dict(f0=185,f1=40,d=.9,r=.24)),*[(.026*i,.5,'boom',dict(f0=230+14*i,f1=80,d=.2,r=.06)) for i in range(1,5)],(0,.7,'gust',dict(d=.8,lo=120,hi=2200,f=10)),(0,.7,'crack',dict(d=.4,n=50,lo=700,hi=7000,r=.12)),(.1,.55,'crack',dict(d=1.5,n=110,lo=1800,hi=8600,r=.5)),(.02,.28,'ring',dict(f=294,d=1.2,r=.36))]),
 'hit':(.45,-17,.7,.4,[(0,1.,'boom',dict(f0=165,f1=82,d=.2,r=.06)),(0,.6,'air',dict(d=.2,lo=600,hi=4600,pk=.3)),(.02,.5,'crack',dict(d=.3,n=18,lo=1400,hi=7000,r=.1))]),
},
# Lão Cừ: búa nện đe ngân thật, thép lỏng xèo, sóng thép dội trầm, nước tôi rít. Cả bộ là tệp mới, không tiếng hô.
'lao-cu':{
 # vác đe lao tới: bước nặng, xích va, búa rẽ gió
 'basic':(.62,-16,.74,.5,[(0,1.,'boom',dict(f0=120,f1=58,d=.22,r=.07)),(.05,.4,'ring',dict(f=740,d=.25,r=.05)),(.1,1.,'sweep',dict(d=.3,lo=160,hi=2600,pk=.8)),(.02,.4,'crack',dict(d=.2,n=9,lo=700,hi=3200,r=.08))]),
 # bổ búa: nện đe ngân, đất dội, tia lửa
 'basic-hit':(1.15,-12.6,.92,.8,[(0,1.2,'boom',dict(f0=170,f1=42,d=.55,r=.14)),(0,.8,'knock',dict(f=420,r=.03)),(0,.6,'px:armor-impact-393843',dict(d=.4,out=.2)),(0,.45,'ring',dict(f=988,d=.9,r=.24)),(0,.28,'ring',dict(f=1480,d=.7,r=.16)),(.01,.6,'crack',dict(d=.4,n=30,lo=1600,hi=8200,r=.12))]),
 # rèn thêm một tầng: gõ nhẹ một tiếng ngân nhỏ
 'note':(.45,-21,.6,.5,[(0,.6,'knock',dict(f=760,r=.016)),(0,.6,'ring',dict(f=1318,d=.4,r=.13)),(.01,.3,'crack',dict(d=.16,n=8,lo=2400,hi=8200,r=.05))]),
 # vác đe vào giữa sân, nâng búa
 'ultimate':(.7,-15.5,.78,.6,[(0,1.1,'boom',dict(f0=125,f1=46,d=.34,r=.1)),(.05,.8,'sweep',dict(d=.36,lo=120,hi=2000,pk=.7)),(.03,.3,'ring',dict(f=587,d=.4,r=.12))]),
 # ba nhát búa, mỗi nhát trầm và to hơn
 'ultimate-bua-1':(.95,-14,.86,.8,[(0,1.,'knock',dict(f=520,r=.026)),(0,.9,'boom',dict(f0=190,f1=64,d=.3,r=.08)),(0,.55,'ring',dict(f=1175,d=.8,r=.24)),(0,.3,'ring',dict(f=1760,d=.6,r=.15)),(.01,.7,'crack',dict(d=.4,n=34,lo=1800,hi=8600,r=.12))]),
 'ultimate-bua-2':(1.05,-13.2,.88,.8,[(0,1.,'knock',dict(f=460,r=.03)),(0,1.05,'boom',dict(f0=185,f1=54,d=.38,r=.1)),(0,.55,'ring',dict(f=1046,d=.9,r=.28)),(0,.3,'ring',dict(f=1568,d=.7,r=.18)),(.01,.8,'crack',dict(d=.5,n=46,lo=1600,hi=8600,r=.15)),(.04,.5,'gust',dict(d=.6,lo=140,hi=1800,f=9))]),
 'ultimate-bua-3':(1.25,-12.2,.9,.9,[(0,1.,'knock',dict(f=400,r=.035)),(0,1.25,'boom',dict(f0=180,f1=44,d=.5,r=.13)),(0,.4,'px:armor-impact-393843',dict(d=.4,out=.2)),(0,.6,'ring',dict(f=880,d=1.1,r=.34)),(0,.3,'ring',dict(f=1318,d=.9,r=.22)),(.01,.8,'crack',dict(d=.6,n=60,lo=1400,hi=8600,r=.18))]),
 # sợi thép lỏng quất qua đội địch: xèo dài
 'ultimate-lash':(.8,-14.2,.84,.6,[(0,1.,'sweep',dict(d=.22,lo=300,hi=5200,pk=.3)),(.03,.9,'crack',dict(d=.6,n=90,lo=1500,hi=8600,r=.2)),(.03,.7,'gust',dict(d=.6,lo=180,hi=2600,f=12)),(.03,.8,'boom',dict(f0=175,f1=70,d=.26,r=.07))]),
 # sóng thép đập xuống
 'ultimate-slam':(1.8,-10.8,.95,1.,[(0,1.45,'boom',dict(f0=165,f1=30,d=1.15,r=.32)),(0,.7,'px:armor-impact-393843',dict(d=.45,out=.25)),(0,.5,'px:supernatural-explosion-104295',dict(d=1.,out=.65,hi2=2200)),(0,.3,'ring',dict(f=196,d=1.2,r=.4)),(0,.9,'gust',dict(d=1.,lo=90,hi=1700,f=10)),(.02,.7,'crack',dict(d=.9,n=90,lo=500,hi=7000,r=.28))]),
 # nhúng nước tôi thép: rít cao rồi hạ dần
 'ultimate-quench':(.95,-14.5,.82,.8,[(0,.9,'air',dict(d=.8,lo=2200,hi=9000,pk=.12)),(0,.6,'splash',dict(d=.4)),(.02,.8,'crack',dict(d=.7,n=130,lo=2600,hi=9000,r=.3)),(0,.5,'boom',dict(f0=140,f1=60,d=.3,r=.09))]) ,
 # thép nứt nổ tung, mảnh ngân bay về
 'ultimate-hit':(2.,-11,.95,1.1,[(0,1.3,'boom',dict(f0=180,f1=38,d=.9,r=.25)),(0,.8,'crack',dict(d=.4,n=54,lo=600,hi=7000,r=.12)),(0,.6,'px:armor-impact-393843',dict(d=.4,out=.2)),*[(.42+.05*i,.2,'ring',dict(f=[1175,1318,1568,1760,1976,2093][i],d=.5,r=.12)) for i in range(6)],(.1,.5,'crack',dict(d=1.3,n=80,lo=1800,hi=8600,r=.5)),(0,.5,'gust',dict(d=.7,lo=120,hi=2000,f=9))]),
 'hit':(.45,-16.5,.72,.4,[(0,1.,'boom',dict(f0=160,f1=78,d=.2,r=.06)),(0,.5,'knock',dict(f=560,r=.02)),(0,.3,'ring',dict(f=1046,d=.35,r=.1))]),
},
# Quy Giáp: nước hồ dội trầm, gươm rít, xoáy nước cuộn rồi vỡ. Cả bộ là tệp mới, không tiếng hô.
'quy-giap':{
 # ôm mai lao tới: bước nặng, mai rẽ gió
 'basic':(.62,-16,.74,.5,[(0,1.,'boom',dict(f0=118,f1=56,d=.22,r=.07)),(.1,1.,'sweep',dict(d=.32,lo=140,hi=2400,pk=.8)),(.12,.5,'splash',dict(d=.24))]),
 # mai xoay quét trúng: cụp một tiếng gỗ đá, nước toé
 'basic-hit':(.95,-12.8,.92,.8,[(0,1.2,'boom',dict(f0=165,f1=44,d=.5,r=.13)),(0,.9,'knock',dict(f=310,r=.034)),(0,.45,'px:armor-impact-393843',dict(d=.3,out=.18)),(.01,1.,'splash',dict(d=.55)),(0,.5,'gust',dict(d=.4,lo=160,hi=2600,f=9))]),
 # mai che đồng đội: giọt nước đọng
 'note':(.5,-20,.62,.5,[(0,.7,'splash',dict(d=.26)),(0,.35,'ring',dict(f=784,d=.4,r=.13)),(0,.4,'knock',dict(f=420,r=.02))]),
 # rảo vào giữa sân, giơ nắm đấm
 'ultimate':(.7,-15.5,.78,.6,[(0,1.1,'boom',dict(f0=122,f1=46,d=.34,r=.1)),(.05,.8,'sweep',dict(d=.36,lo=120,hi=2000,pk=.7))]),
 # nắm đấm xuống đất, vân mai chạy đi
 'ultimate-dam':(1.1,-13,.9,.8,[(0,1.3,'boom',dict(f0=172,f1=38,d=.6,r=.16)),(0,.6,'knock',dict(f=260,r=.04)),(0,.7,'splash',dict(d=.4)),(.05,.6,'sweep',dict(d=.42,lo=260,hi=4200,pk=.75)),(.1,.22,'ring',dict(f=587,d=.7,r=.22))]),
 # rùa nổi lên: nước dựng, tiếng gầm trầm
 'ultimate-rua':(1.3,-13.4,.88,.9,[(0,1.,'gust',dict(d=1.,lo=70,hi=1500,f=7)),(.05,1.1,'boom',dict(f0=96,f1=52,d=.95,r=.36)),(.18,1.,'splash',dict(d=.8)),(.3,.24,'ring',dict(f=392,d=.8,r=.3)),(.3,.18,'ring',dict(f=784,d=.7,r=.22))]),
 # gươm nước rít xuống
 'ultimate-guom':(.42,-16,.84,.5,[(0,1.,'sweep',dict(d=.24,lo=500,hi=7200,pk=.85)),(.04,.3,'ring',dict(f=1568,d=.3,r=.1))]),
 # gươm giáng, nước dựng hai cánh
 'ultimate-slam':(1.8,-10.8,.95,1.,[(0,1.5,'boom',dict(f0=160,f1=30,d=1.15,r=.32)),(0,1.2,'splash',dict(d=1.1)),(0,.45,'px:supernatural-explosion-104295',dict(d=.9,out=.6,hi2=2200)),(0,.32,'ring',dict(f=880,d=.9,r=.3)),(0,.8,'gust',dict(d=1.,lo=90,hi=1900,f=10))]),
 # mặt hồ xoáy: cuộn nhanh dần
 'ultimate-xoay':(.85,-14.2,.84,.6,[(0,1.1,'gust',dict(d=.8,lo=110,hi=1800,f=13)),(.05,.9,'sweep',dict(d=.7,lo=140,hi=2600,pk=.92)),(.1,.6,'splash',dict(d=.6)),(0,.6,'boom',dict(f0=70,f1=120,d=.7,r=.4))]),
 # xoáy vỡ, nước rơi rào rồi đọng thành mai
 'ultimate-hit':(2.,-11,.95,1.1,[(0,1.4,'boom',dict(f0=175,f1=36,d=.95,r=.26)),(0,1.3,'splash',dict(d=1.3)),(0,.5,'px:armor-impact-393843',dict(d=.35,out=.2)),(.12,.7,'splash',dict(d=1.5)),*[(.4+.06*i,.16,'ring',dict(f=[587,698,784,880,1046][i],d=.6,r=.16)) for i in range(5)],(0,.5,'gust',dict(d=.8,lo=120,hi=2000,f=9))]),
 'hit':(.45,-16.5,.72,.4,[(0,1.,'boom',dict(f0=155,f1=76,d=.2,r=.06)),(0,.7,'knock',dict(f=330,r=.026)),(0,.4,'splash',dict(d=.2))]),
},
# Diêm Nương: sóng biển ập, gió nóng hút khô, muối kết lách tách rồi vỡ giòn. Cả bộ là tệp mới, không tiếng hô.
'diem-nuong':{
 # kéo cào ra sau rồi hất: cán gỗ rít gió, hạt muối rào
 'basic':(.62,-15.5,.76,.5,[(0,.8,'knock',dict(f=240,r=.03)),(.05,1.1,'sweep',dict(d=.34,lo=160,hi=3400,pk=.8)),(.22,.55,'gust',dict(d=.26,lo=2200,hi=8200,f=24))]),
 # nắm muối đập trúng: cụp giòn, hạt văng lách tách
 'basic-hit':(.85,-12.8,.92,.7,[(0,1.1,'boom',dict(f0=170,f1=52,d=.36,r=.1)),(0,1.,'knock',dict(f=520,r=.026)),(.02,.8,'gust',dict(d=.34,lo=2400,hi=9000,f=30)),*[(.04+.05*i,.20-.02*i,'ring',dict(f=[1760,2349,1976,2637,2093][i],d=.16,r=.05)) for i in range(5)]]),
 # bước ra giữa sân, chống cào
 'ultimate':(.7,-15.5,.78,.6,[(0,1.,'boom',dict(f0=120,f1=50,d=.3,r=.09)),(.05,.8,'sweep',dict(d=.36,lo=120,hi=2000,pk=.7)),(.3,.7,'knock',dict(f=210,r=.05))]),
 # triều dâng: sóng cuộn tới gần
 'ultimate-song':(.8,-14,.84,.6,[(0,1.2,'gust',dict(d=.76,lo=90,hi=1700,f=5)),(.1,.9,'sweep',dict(d=.62,lo=120,hi=2600,pk=.92)),(.2,.6,'splash',dict(d=.5))]),
 # sóng đập vào đội địch
 'ultimate-trieu':(1.6,-11.4,.94,.9,[(0,1.4,'boom',dict(f0=140,f1=34,d=.95,r=.26)),(0,1.3,'splash',dict(d=1.2)),(.05,.8,'splash',dict(d=1.)),(0,.7,'gust',dict(d=1.1,lo=140,hi=2400,f=8))]),
 # nắng gió rút cạn nước: hơi xèo mỏng dần
 'ultimate-nang':(.95,-16,.80,.6,[(0,1.,'gust',dict(d=.9,lo=1800,hi=7600,f=16)),(.05,.5,'sweep',dict(d=.8,lo=300,hi=3000,pk=.4)),(.1,.18,'ring',dict(f=659,d=.7,r=.3))]),
 # muối kết: lách tách dồn dập thành khối
 'ultimate-ket':(.9,-13.6,.86,.6,[*[(.03*i+.10*(i%3==0),.24,'knock',dict(f=700+90*((i*7)%9),r=.012)) for i in range(18)],*[(.08*i,.16,'ring',dict(f=[1175,1397,1568,1760,2093,2349,2637][i],d=.3,r=.1)) for i in range(7)],(.3,1.1,'boom',dict(f0=90,f1=46,d=.5,r=.16)),(.3,.8,'knock',dict(f=180,r=.05))]),
 # kéo cào một đường
 'ultimate-keo':(.42,-15,.82,.5,[(0,1.,'sweep',dict(d=.28,lo=200,hi=4200,pk=.8)),(0,.7,'knock',dict(f=230,r=.03)),(.05,.6,'gust',dict(d=.28,lo=1800,hi=7000,f=26))]),
 # núi muối vỡ tung: ầm trầm, vỡ giòn
 'ultimate-vo':(2.,-10.8,.95,1.1,[(0,1.5,'boom',dict(f0=165,f1=30,d=1.1,r=.3)),(0,.5,'px:armor-impact-393843',dict(d=.4,out=.24)),(0,.45,'px:supernatural-explosion-104295',dict(d=.8,out=.55,hi2=2600)),(.02,1.,'gust',dict(d=.7,lo=2000,hi=8600,f=22)),*[(.03+.06*i,.20-.012*i,'ring',dict(f=[1568,2093,1760,2637,1976,2349,3136,2794][i],d=.34,r=.1)) for i in range(8)],*[(.05+.045*i,.3-.015*i,'knock',dict(f=600+130*((i*5)%7),r=.014)) for i in range(14)]]),
 # muối rơi xèo vào vết thương
 'ultimate-hit':(1.7,-12.4,.92,1.,[(0,1.,'boom',dict(f0=130,f1=48,d=.4,r=.12)),(0,1.2,'gust',dict(d=1.1,lo=2600,hi=9400,f=34)),*[(.08*i,.16,'ring',dict(f=[2093,2637,2349,3136,2794][i],d=.4,r=.12)) for i in range(5)],*[(.1+.07*i,.16,'knock',dict(f=900+110*((i*4)%6),r=.01)) for i in range(12)]]),
 'hit':(.45,-16.5,.72,.4,[(0,1.,'boom',dict(f0=165,f1=82,d=.18,r=.06)),(0,.6,'knock',dict(f=380,r=.024)),(0,.4,'gust',dict(d=.2,lo=1600,hi=6000,f=20))]),
},
# Bù Nhìn: rơm sột soạt, chuông mõ gỗ trên sào, cánh quạ phành phạch, lửa rơm lách tách. Cả bộ là tệp mới, không tiếng hô.
'bu-nhin':{
 # xoay sào một vòng: gỗ rít gió, rơm rào
 'basic':(.62,-15.5,.76,.5,[(0,.8,'knock',dict(f=210,r=.03)),(.04,1.1,'sweep',dict(d=.42,lo=140,hi=2900,pk=.78)),(.16,.5,'gust',dict(d=.32,lo=1400,hi=6200,f=26))]),
 # móng vuốt quật trúng: cụp gỗ nặng, rơm bung
 'basic-hit':(.8,-12.8,.92,.7,[(0,1.2,'boom',dict(f0=170,f1=48,d=.36,r=.1)),(0,1.1,'knock',dict(f=330,r=.03)),(.015,.8,'knock',dict(f=560,r=.02)),(.02,.7,'gust',dict(d=.36,lo=1500,hi=6800,f=28)),*[(.05+.05*i,.16,'knock',dict(f=820+120*((i*3)%5),r=.01)) for i in range(5)]]),
 # bước ra giữa sân, cắm sào
 'ultimate':(.7,-15.5,.78,.6,[(0,.9,'sweep',dict(d=.36,lo=120,hi=1800,pk=.7)),(.17,1.2,'boom',dict(f0=130,f1=46,d=.34,r=.1)),(.17,1.,'knock',dict(f=190,r=.05)),(.2,.3,'ring',dict(f=784,d=.4,r=.12))]),
 # rơm cuộn lên thành vòng
 'ultimate-rom':(.8,-14.5,.84,.6,[(0,1.1,'gust',dict(d=.76,lo=700,hi=5200,f=12)),(.1,.8,'sweep',dict(d=.62,lo=160,hi=2200,pk=.85)),*[(.12+.09*i,.3,'gust',dict(d=.08,lo=300,hi=1700,f=30)) for i in range(7)]]),
 # một lượt quạ mổ: cánh phạch, mỏ gõ lách cách
 'ultimate-mo':(.55,-13.6,.86,.5,[*[(.0+.045*i,.5,'gust',dict(d=.07,lo=260,hi=1800,f=34)) for i in range(4)],*[(.012+.034*i,.42-.03*i,'knock',dict(f=[900,1180,820,1320,1020,1460][i],r=.012)) for i in range(6)],(0,.7,'boom',dict(f0=190,f1=90,d=.16,r=.05))]),
 # rơm bện: siết dây kẽo kẹt dồn lại thành khối
 'ultimate-ben':(1.0,-13.6,.86,.6,[*[(.04*i,.24,'knock',dict(f=240+46*((i*5)%7),r=.022)) for i in range(18)],(0,.9,'gust',dict(d=.8,lo=500,hi=4200,f=18)),(.36,1.1,'boom',dict(f0=80,f1=42,d=.6,r=.2))]),
 # mắt bù nhìn sáng lên: hơi lửa phà
 'ultimate-mat':(.5,-15,.82,.5,[(0,.9,'gust',dict(d=.4,lo=180,hi=1500,f=8)),(0,.22,'ring',dict(f=196,d=.5,r=.2)),(0,.14,'ring',dict(f=294,d=.4,r=.18))]),
 # ôm sập: ầm trầm, rơm nặng, lửa phụt
 'ultimate-sap':(1.9,-10.8,.95,1.1,[(0,1.6,'boom',dict(f0=140,f1=28,d=1.15,r=.32)),(0,.45,'px:supernatural-explosion-104295',dict(d=.8,out=.55,hi2=2400)),(0,1.1,'knock',dict(f=150,r=.06)),(.02,1.1,'gust',dict(d=.8,lo=500,hi=5200,f=18)),*[(.04+.05*i,.26-.012*i,'knock',dict(f=260+90*((i*5)%7),r=.018)) for i in range(14)]]),
 # cháy rã thành tàn: lửa bùng, lách tách thưa dần
 'ultimate-chay':(1.8,-12.2,.92,1.,[(0,1.1,'boom',dict(f0=120,f1=44,d=.5,r=.14)),(0,1.2,'gust',dict(d=1.3,lo=380,hi=3600,f=14)),*[(.05+.075*i+.03*((i*3)%4),.24-.01*i,'knock',dict(f=1100+170*((i*4)%6),r=.007)) for i in range(16)]]),
 # hình rơm dựng lên trước mặt đồng đội
 'note':(.6,-15.5,.8,.5,[(0,.8,'gust',dict(d=.3,lo=900,hi=5200,f=24)),(.05,.8,'knock',dict(f=260,r=.03)),(.09,.3,'ring',dict(f=988,d=.35,r=.12))]),
 # nhảy sang đứng thay: rơm xào xạc, chân dộng đất
 'thay':(.6,-13.5,.84,.5,[(0,1.,'sweep',dict(d=.22,lo=200,hi=2600,pk=.75)),(.14,1.,'boom',dict(f0=150,f1=60,d=.24,r=.07)),(.14,.8,'knock',dict(f=240,r=.04)),(.16,.5,'gust',dict(d=.24,lo=900,hi=5200,f=26))]),
 'hit':(.45,-16.5,.72,.4,[(0,1.,'boom',dict(f0=160,f1=78,d=.18,r=.06)),(0,.8,'knock',dict(f=300,r=.026)),(0,.5,'gust',dict(d=.22,lo=900,hi=5000,f=22))]),
},
# Ông Địa: quạt mo phành phạch, trống hội, chuông nhỏ và xu leng keng, hoa rơi lách tách. Cả bộ là tệp mới, không tiếng hô.
'ong-dia':{
 # quạt một vòng: gió dày của cái quạt to, mo khô lạch cạch
 'basic':(.7,-15.5,.76,.5,[(0,1.1,'sweep',dict(d=.46,lo=120,hi=2300,pk=.72)),(.06,.6,'gust',dict(d=.4,lo=500,hi=3600,f=20)),(0,.4,'knock',dict(f=430,r=.02)),(.05,.3,'knock',dict(f=520,r=.015))]),
 # hoa rót xuống đầu đồng đội: chuông nhỏ nối nhau đi lên
 'basic-hit':(1.0,-15.5,.76,.9,[*[(.0+.055*i,.42,'ring',dict(f=[1046,1318,1568,2093][i],d=.6,r=.2)) for i in range(4)],(0,.4,'gust',dict(d=.4,lo=1600,hi=6400,f=22))]),
 # bao lộc bật nắp: giấy bật cái phựt, xu và chuông
 'bao':(1.0,-14,.84,.8,[(0,.8,'knock',dict(f=700,r=.012)),(.02,.6,'gust',dict(d=.12,lo=1500,hi=7000,f=36)),(.13,.55,'ring',dict(f=1568,d=.6,r=.18)),(.19,.45,'ring',dict(f=2349,d=.6,r=.2)),(.13,.5,'boom',dict(f0=220,f1=120,d=.18,r=.06))]),
 # bao vàng: thêm một nắm xu leng keng
 'bao-vang':(1.1,-13.6,.86,.8,[(0,.8,'knock',dict(f=700,r=.012)),(.02,.5,'gust',dict(d=.12,lo=1500,hi=7000,f=36)),*[(.12+.045*i,.42-.03*i,'ring',dict(f=[2637,3136,2794,3520,2960,3322,3729][i],d=.28,r=.07)) for i in range(7)],(.13,.4,'ring',dict(f=1318,d=.7,r=.2))]),
 # chạy ra trước đội, xoay quạt hai vòng
 'ultimate':(1.2,-14.6,.8,.7,[(0,.7,'sweep',dict(d=.3,lo=140,hi=1700,pk=.6)),*[(.1+.27*i,.9+.1*i,'sweep',dict(d=.36,lo=130,hi=2400,pk=.6)) for i in range(3)],*[(.1+.135*i,.35,'knock',dict(f=[196,262][i%2],r=.05)) for i in range(7)]]),
 # hoa mai bện thành dải: gió xuân dày dần, chuông gió lất phất
 'ultimate-gio':(1.3,-15,.8,1.,[(0,1.1,'gust',dict(d=1.2,lo=400,hi=3800,f=9)),(.1,.7,'sweep',dict(d=1.,lo=160,hi=2600,pk=.85)),*[(.15+.13*i,.22,'ring',dict(f=[1175,1318,1568,1760,1976,2349,2637][i],d=.5,r=.18)) for i in range(7)]]),
 # bóng Ông Địa hiện ra: chiêng trầm ngân, trống hội một tiếng
 'ultimate-hien':(1.4,-13.8,.86,1.2,[(0,1.2,'boom',dict(f0=130,f1=62,d=.6,r=.22)),(0,.4,'ring',dict(f=196,d=1.3,r=.5)),(0,.3,'ring',dict(f=294,d=1.2,r=.45)),(0,.2,'ring',dict(f=441,d=1.,r=.4)),(0,.5,'gust',dict(d=.6,lo=600,hi=3600,f=12))]),
 # một nhịp cười rung bụng: trống hội căng, dùi gõ vành
 'ultimate-cuoi':(.42,-13.2,.88,.6,[(0,1.4,'boom',dict(f0=190,f1=88,d=.26,r=.09)),(0,.7,'knock',dict(f=170,r=.05)),(.075,.5,'knock',dict(f=520,r=.02)),(.0,.2,'gust',dict(d=.16,lo=1200,hi=5000,f=30))]),
 # vung hai quạt: gió lớn hất cả trời hoa
 'ultimate-vung':(1.0,-13.2,.88,.8,[(0,1.4,'sweep',dict(d=.6,lo=110,hi=3000,pk=.7)),(.1,1.,'gust',dict(d=.7,lo=400,hi=4600,f=14)),(.0,.7,'boom',dict(f0=110,f1=60,d=.4,r=.14))]),
 # mưa hoa mai: chuông sáng đổ xuống, hoa lách tách
 'ultimate-mua':(2.0,-12.6,.88,1.3,[(0,.8,'boom',dict(f0=150,f1=70,d=.5,r=.16)),*[(.02+.07*i,.44-.024*i,'ring',dict(f=[2093,1568,2637,1760,2349,1318,1976,1568,2093,1175,1760,1318][i],d=.9,r=.28)) for i in range(12)],(0,.7,'gust',dict(d=1.6,lo=1400,hi=6200,f=20)),*[(.1+.085*i,.14,'knock',dict(f=1300+160*((i*4)%5),r=.008)) for i in range(14)]]),
 # bao lì xì đỏ rơi
 'ultimate-roi':(.5,-16.5,.7,.6,[(0,.9,'sweep',dict(d=.36,lo=300,hi=3200,pk=.9)),*[(.03+.075*i,.35,'gust',dict(d=.05,lo=1200,hi=4600,f=34)) for i in range(4)]]),
 # bao cuối bật nắp: chuông lớn, xu, trống hội khép
 'loc':(1.6,-11.8,.92,1.2,[(0,1.2,'boom',dict(f0=180,f1=72,d=.5,r=.16)),(0,.8,'knock',dict(f=700,r=.012)),(.12,.6,'ring',dict(f=784,d=1.2,r=.4)),(.12,.5,'ring',dict(f=1175,d=1.1,r=.36)),(.16,.42,'ring',dict(f=1568,d=1.,r=.32)),*[(.18+.05*i,.36-.03*i,'ring',dict(f=[2637,3136,3520,2794,3322,2960,3729,3136][i],d=.3,r=.08)) for i in range(8)]]),
 'hit':(.45,-16.5,.72,.4,[(0,1.,'boom',dict(f0=170,f1=84,d=.18,r=.06)),(0,.7,'knock',dict(f=430,r=.022)),(0,.4,'gust',dict(d=.18,lo=700,hi=4200,f=22))]),
}}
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
