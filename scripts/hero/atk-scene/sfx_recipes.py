# t = seconds inside the file. kind sets the loudness. at/lead/hit = when the game starts it (action ms).
R={}
# moon glass and ice: a hum that gathers, one clean cut, the half moon falls whistling, bursts like a glacier; the second foe gets splinters
R['nguyet-diep']=[
 dict(file='atk-gather',kind='gather',at='release',lead=470,len=.52,mix=[(0,.8,'cc0:ambi_glass_rub',dict(d=.5,in2=.35,out=.12)),(.05,.35,'air',dict(d=.45,lo=1200,hi=6000,pk=.9)),(.05,.3,'ring',dict(f=1320,d=.45,r=.4,b=.3))]),
 dict(file='atk-cut',kind='move',at='release',len=.5,mix=[(0,.8,'own:basic',dict(a=.30,d=.4)),(0,.7,'sweep',dict(d=.16,lo=700,hi=7000,pk=.6)),(.035,.35,'ring',dict(f=2350,d=.45,r=.12)),(.03,.25,'cc0:elec_triangle',dict(d=.4))]),
 dict(file='atk-fall',kind='move',at='hit',hit=0,lead=300,len=.32,mix=[(0,.7,'air',dict(d=.31,lo=150,hi=1400,pk=.95,pw=2.4)),(0,.5,'cc0:ambi_swoosh',dict(d=.31,in2=.25,on=0))]),
 dict(file='atk-hit',kind='hit',at='hit',hit=0,len=1.35,mix=[(0,1.0,'boom',dict(f0=170,f1=38,d=1.1,r=.3)),(0,.8,'own:basic-hit',{}),(0,.45,'cc0:drum_splash_hard',dict(d=.8,out=.4)),(0,.75,'crack',dict(d=.7,n=70,lo=1800,hi=9500,r=.13,g=.028)),(.015,.30,'ring',dict(f=1760,d=1.1,r=.35)),(.12,.18,'cc0:elec_chime',dict(d=1.0))]),
 dict(file='atk-hit2',kind='hit',at='hit',hit=1,len=.95,mix=[(0,.8,'boom',dict(f0=120,f1=46,d=.7,r=.18)),(0,.7,'own:ultimate-hit',{}),(0,.8,'crack',dict(d=.6,n=45,lo=2600,hi=11000,r=.16,g=.022)),(.01,.22,'ring',dict(f=2490,d=.8,r=.25))]),
]
# six flames leave six hands, iron locks snap round the foe, the wheel grinds shut and blows open like a temple bell in a furnace
R['nghiep-hoa-tu-la']=[
 dict(file='atk-gather',kind='gather',at='release',lead=430,len=.48,mix=[(0,.8,'gust',dict(d=.47,lo=90,hi=900,f=13)),(0,.45,'crack',dict(d=.45,n=26,lo=1200,hi=6000,r=.3,g=.012)),(.05,.5,'own:ultimate-vfx',dict(d=.42,in2=.3))]),
 dict(file='atk-launch',kind='move',at='release',len=.62,mix=[(.045*i,.62-.03*i,'bsd:flamst' if i%2 else 'air',(dict(d=.22,hi2=5200+500*i,out=.1) if i%2 else dict(d=.24,lo=240+70*i,hi=2300+350*i,pk=.25))) for i in range(6)]),
 dict(file='atk-lock',kind='move',at='hit',lead=440,len=.46,mix=[(0,.6,'bsd:metal',dict(d=.16)),(.059,.5,'ring',dict(f=620,d=.2,r=.06)),(.117,.55,'cc0:perc_door',dict(d=.2)),(.175,.55,'ring',dict(f=470,d=.25,r=.08)),(.02,.75,'air',dict(d=.42,lo=70,hi=900,pk=.97,pw=2.6)),(.12,.4,'sweep',dict(d=.32,lo=200,hi=2600,pk=.95))]),
 dict(file='atk-hit',kind='hit',at='hit',len=1.7,mix=[(0,1.05,'boom',dict(f0=150,f1=33,d=1.4,r=.38)),(0,.85,'bsd:barexp',dict(d=1.1)),(0,.7,'own:basic-hit',dict(d=.7)),(0,.35,'cc0:perc_bell',dict(d=1.6,out=.6,hi2=3500)),(.05,.5,'gust',dict(d=1.2,lo=110,hi=1500,f=11)),(.1,.25,'crack',dict(d=1.1,n=60,lo=1500,hi=7000,r=.4,g=.012))]),
]
# the tiger: a held growl, the leap tears the air, two rakes, then the jaws: teeth, bone, chest-deep roar rolling out
R['bach-ho-sat-than']=[
 dict(file='atk-growl',kind='gather',at='release',lead=400,len=.44,mix=[(0,.9,'own:sutu-hong',dict(a=.9,d=.43,in2=.2,hi2=1500)),(0,.3,'gust',dict(d=.42,lo=60,hi=300,f=24))]),
 dict(file='atk-leap',kind='move',at='release',len=.34,mix=[(0,.8,'air',dict(d=.32,lo=160,hi=1700,pk=.35)),(0,.45,'cc0:perc_swoosh',dict(d=.32,on=0))]),
 dict(file='atk-rake',kind='move',at='hit',lead=360,len=.42,mix=[(0,.95,'own:claw-kiemthe',dict(d=.3)),(0,.5,'sweep',dict(d=.12,lo=900,hi=6500,pk=.5)),(.10,.7,'bsd:claw',dict(d=.3)),(.10,.45,'crack',dict(d=.18,n=26,lo=700,hi=4500,r=.05,g=.016))]),
 dict(file='atk-bite',kind='hit',at='hit',len=1.5,mix=[(0,1.0,'boom',dict(f0=190,f1=42,d=1.0,r=.24)),(0,.8,'bsd:sgtatk',dict(d=.5)),(0,.6,'cc0:perc_snap',dict(d=.2)),(0,.6,'crack',dict(d=.25,n=34,lo=500,hi=3800,r=.045,g=.022)),(.03,.75,'own:sutu-hong',dict(d=1.35,out=.6,hi2=3800)),(0,.4,'own:ultimate-hit',dict(d=.5))]),
]
