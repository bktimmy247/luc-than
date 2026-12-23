# t = seconds inside the file. kind sets the loudness. at/lead/hit = when the game starts it (action ms).
R={}
# six flames leave six hands, iron locks snap round the foe, the wheel grinds shut and blows open like a temple bell in a furnace
R['nghiep-hoa-tu-la']=[
 dict(file='atk-gather',kind='gather',at='release',lead=430,len=.48,mix=[(0,.8,'gust',dict(d=.47,lo=90,hi=900,f=13)),(0,.45,'crack',dict(d=.45,n=26,lo=1200,hi=6000,r=.3,g=.012)),(.05,.5,'own:ultimate-vfx',dict(d=.42,in2=.3))]),
 dict(file='atk-launch',kind='move',at='release',len=.62,mix=[(.045*i,.62-.03*i,'bsd:flamst' if i%2 else 'air',(dict(d=.22,hi2=5200+500*i,out=.1) if i%2 else dict(d=.24,lo=240+70*i,hi=2300+350*i,pk=.25))) for i in range(6)]),
 dict(file='atk-lock',kind='move',at='hit',lead=440,len=.46,mix=[(0,.6,'bsd:metal',dict(d=.16)),(.059,.5,'ring',dict(f=620,d=.2,r=.06)),(.117,.55,'cc0:perc_door',dict(d=.2)),(.175,.55,'ring',dict(f=470,d=.25,r=.08)),(.02,.75,'air',dict(d=.42,lo=70,hi=900,pk=.97,pw=2.6)),(.12,.4,'sweep',dict(d=.32,lo=200,hi=2600,pk=.95))]),
 dict(file='atk-hit',kind='hit',at='hit',len=1.7,mix=[(0,1.05,'boom',dict(f0=150,f1=33,d=1.4,r=.38)),(0,.85,'bsd:barexp',dict(d=1.1)),(0,.7,'own:basic-hit',dict(d=.7)),(0,.35,'cc0:perc_bell',dict(d=1.6,out=.6,hi2=3500)),(.05,.5,'gust',dict(d=1.2,lo=110,hi=1500,f=11)),(.1,.25,'crack',dict(d=1.1,n=60,lo=1500,hi=7000,r=.4,g=.012))]),
]
