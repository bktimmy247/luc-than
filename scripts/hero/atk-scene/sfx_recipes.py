# t = seconds inside the file. kind sets the loudness. at/lead/hit = when the game starts it (action ms).
R={}
# six flames leave six hands, iron locks snap round the foe, the wheel grinds shut and blows open like a temple bell in a furnace
R['nghiep-hoa-tu-la']=[
 dict(file='atk-gather',kind='gather',at='release',lead=430,len=.48,mix=[(0,.8,'gust',dict(d=.47,lo=90,hi=900,f=13)),(0,.45,'crack',dict(d=.45,n=26,lo=1200,hi=6000,r=.3,g=.012)),(.05,.5,'own:ultimate-vfx',dict(d=.42,in2=.3))]),
 dict(file='atk-launch',kind='move',at='release',len=.62,mix=[(.045*i,.62-.03*i,'bsd:flamst' if i%2 else 'air',(dict(d=.22,hi2=5200+500*i,out=.1) if i%2 else dict(d=.24,lo=240+70*i,hi=2300+350*i,pk=.25))) for i in range(6)]),
 dict(file='atk-lock',kind='move',at='hit',lead=440,len=.46,mix=[(0,.6,'bsd:metal',dict(d=.16)),(.059,.5,'ring',dict(f=620,d=.2,r=.06)),(.117,.55,'cc0:perc_door',dict(d=.2)),(.175,.55,'ring',dict(f=470,d=.25,r=.08)),(.02,.75,'air',dict(d=.42,lo=70,hi=900,pk=.97,pw=2.6)),(.12,.4,'sweep',dict(d=.32,lo=200,hi=2600,pk=.95))]),
 dict(file='atk-hit',kind='hit',at='hit',len=1.7,mix=[(0,1.05,'boom',dict(f0=150,f1=33,d=1.4,r=.38)),(0,.85,'bsd:barexp',dict(d=1.1)),(0,.7,'own:basic-hit',dict(d=.7)),(0,.35,'cc0:perc_bell',dict(d=1.6,out=.6,hi2=3500)),(.05,.5,'gust',dict(d=1.2,lo=110,hi=1500,f=11)),(.1,.25,'crack',dict(d=1.1,n=60,lo=1500,hi=7000,r=.4,g=.012))]),
]
G=lambda f,lead,l,m:dict(file=f,kind='gather',at='release',lead=lead,len=l,mix=m)
M=lambda f,lead,l,m,**k:dict(file=f,kind='move',at='hit',lead=lead,len=l,mix=m,**k)
Go=lambda f,l,m:dict(file=f,kind='move',at='release',len=l,mix=m)
H=lambda f,l,m,**k:dict(file=f,kind='hit',at='hit',len=l,mix=m,**k)
# silk banner cracks, four turns creak tight, the spear goes in and the cloth tears
R['long-ky-lenh-chu']=[
 G('atk-banner',480,.5,[(0,.7,'gust',dict(d=.48,lo=180,hi=1900,f=10)),(0,.35,'own:passive',dict(d=.45))]),
 M('atk-wrap',560,.52,[(.07*i,.8,'air',dict(d=.1,lo=500,hi=4200,pk=.75)) for i in range(5)]+[(.36,.9,'own:hit',dict(d=.14)),(.36,.5,'crack',dict(d=.12,n=14,lo=600,hi=3500,r=.03))]),
 M('atk-lunge',130,.14,[(0,.9,'own:basic',dict(d=.13)),(0,.6,'sweep',dict(d=.13,lo=500,hi=6000,pk=.95))]),
 H('atk-pierce',1.4,[(0,1.0,'boom',dict(f0=175,f1=42,d=.9,r=.22)),(0,.85,'own:basic-hit',{}),(0,.55,'ring',dict(f=1180,d=.9,r=.22)),(.02,.7,'crack',dict(d=.42,n=60,lo=1200,hi=7500,r=.12,g=.03)),(.1,.35,'own:ultimate-hit',dict(d=.8,out=.5)),(.05,.35,'gust',dict(d=.6,lo=200,hi=2200,f=13))])]
# five claws ring open one after another, one rush, one punch through plate, plates rattle down
R['bach-ho-sat-than']=[
 G('atk-claws',300,.42,[(.05*i,.5,'ring',dict(f=1500+210*i,d=.2,r=.05,p=(1,2.7,4.9))) for i in range(5)]+[(.05*i,.6,'air',dict(d=.07,lo=1200,hi=8000,pk=.7)) for i in range(5)]+[(0,.3,'own:sutu-hong',dict(a=1.1,d=.38,in2=.15,hi2=1000))]),
 M('atk-thrust',150,.16,[(0,.9,'sweep',dict(d=.15,lo=400,hi=6500,pk=.95)),(0,.6,'own:basic',dict(d=.15))]),
 H('atk-pierce',1.0,[(0,.85,'boom',dict(f0=190,f1=52,d=.5,r=.12)),(0,.9,'own:claw-kiemthe',dict(d=.4)),(0,.6,'px:armor-impact-393843',dict(d=.5,out=.25)),(.02,.55,'crack',dict(d=.3,n=34,lo=1200,hi=7000,r=.08,g=.024))]+[(.2+.07*i,.4*(1-i/7),'knock',dict(f=560+130*(i*3%4),r=.02,d=.05)) for i in range(5)])]
# two fish: water slips from the hand, two passes of water round the foe a fifth apart, one clear bell when they close
R['nguyet-diep']=[
 G('atk-koi',60,.4,[(0,.7,'bubble',dict(d=.32,n=12,f0=420,f1=1500)),(.02,.45,'ring',dict(f=784,d=.36,r=.16,b=.04,p=(1,2,3)))]),
 M('atk-swim',470,.46,[(0,.75,'splash',dict(d=.22,r=.1,lo=500,hi=4200)),(.2,.75,'splash',dict(d=.22,r=.1,lo=700,hi=5600)),(0,.55,'air',dict(d=.44,lo=300,hi=3800,pk=.93)),(.05,.35,'cc0:ambi_glass_rub',dict(d=.38,in2=.2,out=.05))]),
 H('atk-taiji',1.05,[(0,.8,'boom',dict(f0=160,f1=52,d=.5,r=.13)),(0,.7,'own:basic-hit',{}),(0,.7,'splash',dict(d=.5,r=.11,lo=600,hi=7000)),(0,.5,'ring',dict(f=1175,d=.9,r=.26,p=(1,2,3.01))),(.012,.42,'ring',dict(f=1760,d=.8,r=.22,p=(1,2,3.01)))])]
# coins drop and clink into a heap, a throaty croak, one heavy gold thump, coins settle
R['toan-ban-thuong-nhan']=[
 G('atk-coins',90,.44,[(.035*i,.5,'ring',dict(f=2500+240*(i*5%7),d=.16,r=.04)) for i in range(9)]+[(0,.3,'own:passive',dict(d=.4))]),
 M('atk-croak',330,.32,[(0,.85,'voice',dict(f=92,d=.16,vow=(420,980,2200),glide=1.25,rough=.7)),(.1,.55,'voice',dict(f=112,d=.14,vow=(500,1100,2300),glide=.8,rough=.7)),(.12,.7,'air',dict(d=.2,lo=250,hi=3200,pk=.95))]),
 H('atk-gulp',1.05,[(0,.9,'boom',dict(f0=150,f1=46,d=.55,r=.14)),(0,.75,'own:basic-hit',{}),(0,.6,'knock',dict(f=210,r=.05)),(.01,.55,'cc0:tabla_ghe2',dict(d=.3))]+[(.06+.045*i,.42*(1-i/13),'ring',dict(f=2700+310*(i*5%7),d=.2,r=.05)) for i in range(12)])]
# water wells up, ribs rattle inside the running wave, jaws and spray
R['trieu-cot-ba-bong']=[
 G('atk-well',80,.4,[(0,.7,'bubble',dict(d=.32,n=20,f0=170,f1=640)),(0,.55,'splash',dict(d=.36,r=.3,lo=180,hi=1900))]),
 M('atk-surge',430,.42,[(0,.8,'air',dict(d=.41,lo=160,hi=2800,pk=.92)),(0,.55,'splash',dict(d=.4,r=.5,lo=300,hi=3400))]+[(.05+.045*i,.4,'knock',dict(f=1250+130*(i%3),r=.011,d=.03)) for i in range(7)]),
 H('atk-jaws',1.1,[(0,.85,'boom',dict(f0=140,f1=44,d=.55,r=.14)),(0,.9,'knock',dict(f=780,r=.022,n=2,gap=.018)),(0,.7,'own:basic-hit',{}),(.01,.85,'splash',dict(d=.8,r=.2,lo=350,hi=7000)),(.12,.4,'bubble',dict(d=.6,n=18,f0=240,f1=900))])]
# a swarm hum gathers into one low buzz, the charge, a horn blow; the hum scatters
R['trung-co-dong-tu']=[
 G('atk-swarm',60,.5,[(0,.7,'zap',dict(d=.48,f=165,r=.5)),(.06,.5,'zap',dict(d=.42,f=214,r=.5)),(0,.45,'gust',dict(d=.48,lo=1400,hi=6500,f=33))]),
 M('atk-charge',300,.3,[(0,.8,'zap',dict(d=.29,f=88,r=.6)),(0,.75,'air',dict(d=.29,lo=220,hi=3600,pk=.95))]),
 H('atk-horn',1.0,[(0,.85,'boom',dict(f0=185,f1=54,d=.5,r=.12)),(0,.9,'knock',dict(f=330,r=.045)),(0,.7,'own:basic-hit',{}),(.02,.6,'sweep',dict(d=.24,lo=500,hi=5200,pk=.8)),(.16,.35,'zap',dict(d=.6,f=196,r=.25))])]
# pebbles lift, a falling whistle that drops in pitch, one stone slam, grit runs off
R['van-tuong-son-nhan']=[
 G('atk-lift',40,.46,[(0,.7,'gust',dict(d=.44,lo=40,hi=300,f=14)),(.04,.6,'crack',dict(d=.38,n=24,lo=500,hi=2600,r=.3,g=.02)),(0,.25,'own:passive',dict(d=.4))]),
 M('atk-fall',200,.2,[(0,.9,'air',dict(d=.195,lo=90,hi=2100,pk=.97,pw=2.6))]),
 H('atk-rock',1.2,[(0,.95,'boom',dict(f0=112,f1=36,d=.7,r=.19)),(0,.7,'own:basic-hit',{}),(0,.85,'crack',dict(d=.7,n=70,lo=110,hi=1900,r=.13,g=.04)),(.16,.45,'crack',dict(d=.7,n=30,lo=500,hi=3600,r=.24,g=.022))])]
# roots crackle along under the floor, the bud opens wet, one fleshy chomp and a chew
R['tieu-linh']=[
 G('atk-roots',20,.6,[(0,.75,'crack',dict(d=.55,n=40,lo=180,hi=1700,r=.6,g=.028)),(.1,.4,'boom',dict(f0=80,f1=52,d=.4,r=.16)),(0,.4,'own:passive',{})]),
 M('atk-bloom',230,.24,[(0,.7,'bubble',dict(d=.17,n=11,f0=150,f1=520)),(.05,.7,'air',dict(d=.18,lo=130,hi=1700,pk=.95)),(0,.35,'own:basic',dict(d=.22))]),
 H('atk-chomp',1.1,[(0,.85,'boom',dict(f0=165,f1=50,d=.45,r=.11)),(0,.75,'bsd:slop',dict(d=.3)),(0,.5,'knock',dict(f=250,r=.035)),(0,.55,'own:basic-hit',{}),(.01,.55,'splash',dict(d=.5,r=.1,lo=250,hi=3200)),(.14,.5,'bsd:slop',dict(a=.1,d=.22,rate=.8)),(.26,.4,'bubble',dict(d=.4,n=12,f0=130,f1=480))])]
# ratchets click home, the wheel spins up, steel grinds for a fifth of a second and springs apart
R['thiet-hac-dao-nhan']=[
 G('atk-gears',120,.52,[(.055*i,.6,'knock',dict(f=980+140*(i%3),r=.01,d=.03)) for i in range(7)]+[(.2,.6,'ring',dict(f=720,d=.2,r=.05,p=(1,2.2,3.9))),(.31,.7,'ring',dict(f=960,d=.2,r=.06,p=(1,2.2,3.9))),(0,.3,'own:passive',dict(d=.45))]),
 M('atk-spin',300,.31,[(0,.7,'zap',dict(d=.3,f=120,r=.7,in2=.25)),(0,.75,'sweep',dict(d=.3,lo=250,hi=4800,pk=.97)),(.1,.4,'own:basic',dict(d=.2))]),
 H('atk-grind',1.05,[(0,.8,'boom',dict(f0=150,f1=52,d=.4,r=.1)),(0,.65,'own:basic-hit',dict(d=.8))]+[(.028*i,.5,'crack',dict(d=.05,n=9,lo=2200,hi=9500,r=.02,g=.008)) for i in range(8)]+[(0,.6,'zap',dict(d=.25,f=176,r=.4)),(.215,.7,'ring',dict(f=830,d=.5,r=.11,p=(1,1.58,2.6,4.4)))]+[(.27+.06*i,.3*(1-i/7),'ring',dict(f=2300+330*(i*3%5),d=.14,r=.03)) for i in range(6)])]
