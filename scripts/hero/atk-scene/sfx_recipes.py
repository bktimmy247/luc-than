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
