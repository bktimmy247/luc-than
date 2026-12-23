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
G=lambda f,lead,l,m:dict(file=f,kind='gather',at='release',lead=lead,len=l,mix=m)
M=lambda f,lead,l,m,**k:dict(file=f,kind='move',at='hit',lead=lead,len=l,mix=m,**k)
Go=lambda f,l,m:dict(file=f,kind='move',at='release',len=l,mix=m)
H=lambda f,l,m,**k:dict(file=f,kind='hit',at='hit',len=l,mix=m,**k)
# jade seal: a low hum of stone overhead, a long drop, one huge flat slab of a blow, gravel
R['khac-an-lao-tuong']=[
 G('atk-raise',330,.4,[(0,.7,'own:passive',dict(d=.36,in2=.15)),(0,.4,'ring',dict(f=440,d=.38,r=.5,b=.25))]),
 M('atk-drop',480,.5,[(0,.7,'air',dict(d=.49,lo=60,hi=700,pk=.97,pw=2.6)),(.1,.5,'cc0:ambi_dark_woosh',dict(a=.9,d=.38,in2=.3)),(.25,.3,'sweep',dict(d=.24,lo=300,hi=1800,pk=.98))]),
 H('atk-stamp',1.5,[(0,1.1,'boom',dict(f0=130,f1=30,d=1.3,r=.34)),(0,.8,'cc0:bd_boom',dict(d=.8)),(0,.7,'own:basic-hit',{}),(0,.55,'knock',dict(f=190,r=.09)),(.02,.45,'crack',dict(d=.9,n=55,lo=300,hi=2600,r=.25,g=.03)),(.01,.16,'ring',dict(f=880,d=1.2,r=.45))])]
# chains: rattle on the arm, a whip of iron, three coils bite, then the yank drags everything back
R['toa-lien-tu-nu']=[
 G('atk-rattle',340,.42,[(.03*i,.5+.05*i,'ring',dict(f=1500+190*(i*7%5),d=.09,r=.025)) for i in range(9)]+[(0,.35,'own:passive',dict(d=.3))]),
 Go('atk-throw',.5,[(0,.7,'air',dict(d=.22,lo=300,hi=3200,pk=.5)),(.0,.5,'bsd:sawhit',dict(d=.2)),(.10,.8,'ring',dict(f=520,d=.2,r=.05)),(.17,.7,'ring',dict(f=610,d=.2,r=.05)),(.24,.75,'ring',dict(f=470,d=.25,r=.07)),(.08,.4,'crack',dict(d=.3,n=26,lo=2200,hi=7000,r=.14,g=.012))]),
 M('atk-tighten',200,.22,[(0,.8,'sweep',dict(d=.2,lo=200,hi=1500,pk=.97)),(0,.5,'cc0:guit_e_slide',dict(a=.6,d=.2,in2=.1))]),
 H('atk-yank',1.25,[(0,.9,'boom',dict(f0=160,f1=40,d=.9,r=.22)),(0,.7,'own:basic-hit',{}),(0,.55,'bsd:swtchn',dict(d=.6)),(0,.6,'ring',dict(f=390,d=.7,r=.16)),(.02,.5,'crack',dict(d=.6,n=48,lo=1800,hi=7500,r=.16,g=.014)),(.04,.5,'air',dict(d=.5,lo=120,hi=1300,pk=.15))])]
# bamboo: green wood creaks as it bends, snaps free, the kick cracks like split cane, leaves settle
R['truc-nhan-vo-cot']=[
 G('atk-bend',500,.55,[(0,.6,'cc0:elec_wood',dict(d=.4,rev=1,on=0)),(.12,.6,'knock',dict(f=240,r=.03,n=4,gap=.085)),(0,.3,'gust',dict(d=.5,lo=400,hi=2500,f=7))]),
 Go('atk-snap',.36,[(0,.8,'knock',dict(f=620,r=.03,n=2,gap=.03)),(0,.8,'air',dict(d=.34,lo=250,hi=3500,pk=.35)),(.02,.4,'own:basic',dict(d=.3))]),
 H('atk-kick',1.2,[(0,.9,'boom',dict(f0=180,f1=52,d=.6,r=.15)),(0,.75,'own:basic-hit',{}),(0,.8,'knock',dict(f=330,r=.05)),(.02,.6,'knock',dict(f=500,r=.03,n=7,gap=.045)),(0,.6,'cc0:tabla_ghe8',dict(d=.5)),(.10,.35,'crack',dict(d=.9,n=70,lo=2500,hi=8500,r=.35,g=.01))])]
# iron crane: wing beats, a cry far up, the dive screams down, blades clap shut, feathers stick quivering
R['thiet-hac-dao-nhan']=[
 G('atk-wings',400,.46,[(.02+.13*i,.7,'air',dict(d=.14,lo=100,hi=900,pk=.4)) for i in range(3)]+[(0,.35,'own:passive',dict(d=.4))]),
 Go('atk-dive',.48,[(0,.35,'cc0:misc_crow',dict(d=.3,hi2=3800)),(.05,.9,'sweep',dict(d=.42,lo=500,hi=6500,pk=.98)),(.05,.6,'air',dict(d=.42,lo=150,hi=2000,pk=.98,pw=2.4))]),
 H('atk-clap',1.45,[(0,.95,'boom',dict(f0=170,f1=44,d=.9,r=.22)),(0,.75,'own:basic-hit',{}),(0,.6,'cc0:drum_cymbal_hard',dict(d=.9,out=.5,hi2=9000)),(0,.6,'ring',dict(f=730,d=1.1,r=.25,p=(1,1.48,2.31,3.77)))]+[(.06+.026*i,.34,'ring',dict(f=1900+230*(i*5%7),d=.18,r=.04)) for i in range(9)])]
# heart furnace: fuse, a thrown ember, three heartbeats, bloom of fire
R['tam-lo-hong-nu']=[
 G('atk-fuse',300,.36,[(0,.6,'crack',dict(d=.33,n=40,lo=3000,hi=9000,r=.3,g=.008)),(0,.4,'own:passive',dict(d=.3))]),
 Go('atk-throw',.4,[(0,.7,'air',dict(d=.32,lo=200,hi=1800,pk=.5)),(.2,.6,'cc0:drum_heavy_kick',dict(d=.18)),(0,.35,'gust',dict(d=.36,lo=300,hi=1600,f=17))]),
 M('atk-beats',490,.5,[(0,.8,'boom',dict(f0=95,f1=48,d=.2,r=.07)),(.075,.55,'boom',dict(f0=85,f1=44,d=.2,r=.06)),(.215,1.0,'boom',dict(f0=105,f1=50,d=.22,r=.08)),(.30,.7,'boom',dict(f0=90,f1=46,d=.2,r=.06)),(.12,.45,'air',dict(d=.37,lo=200,hi=2600,pk=.98,pw=3))]),
 H('atk-bloom',1.5,[(0,1.0,'boom',dict(f0=150,f1=36,d=1.2,r=.32)),(0,.7,'own:basic-hit',{}),(0,.6,'bsd:firxpl',dict(d=.95)),(.03,.55,'gust',dict(d=1.1,lo=200,hi=2200,f=12)),(.02,.22,'ring',dict(f=1046,d=1.2,r=.4,p=(1,1.5,2,3))),(.1,.25,'crack',dict(d=1.1,n=50,lo=2000,hi=8000,r=.45,g=.01))])]
# the mute pirate: a thrust, then water draws breath, three tide spears
R['dinh-ba-hai-tac-cam']=[
 G('atk-draw',330,.38,[(0,.7,'own:basic',dict(d=.34,in2=.2)),(0,.3,'gust',dict(d=.35,lo=80,hi=500,f=6))]),
 M('atk-thrust',470,.24,[(0,.8,'sweep',dict(d=.12,lo=500,hi=4500,pk=.7)),(.085,.7,'bsd:punch',{}),(.085,.5,'ring',dict(f=1240,d=.15,r=.04))]),
 M('atk-hush',300,.31,[(0,.8,'bubble',dict(d=.28,n=16,f0=160,f1=520)),(0,.7,'air',dict(d=.3,lo=60,hi=500,pk=.96,pw=2.2))]),
 H('atk-tide',1.5,[(0,.95,'boom',dict(f0=140,f1=38,d=1.0,r=.26)),(0,1.0,'splash',dict(d=1.3,r=.32)),(0,.6,'own:basic-hit',{}),(.02,.45,'px:water-splash-02-352021',dict(d=1.1,out=.5)),(.03,.45,'splash',dict(d=.8,r=.2,lo=900,hi=8000)),(.35,.35,'bubble',dict(d=.9,n=22,f0=500,f1=1700))])]
# the judge: paper and brass settle, three brush strokes, the sin weight falls into its pan, scales ring, ink flies
R['can-hon-phan-quan']=[
 G('atk-scales',400,.5,[(.0,.5,'ring',dict(f=660,d=.45,r=.2,p=(1,2.4,3.9,5.2))),(.12,.4,'ring',dict(f=590,d=.35,r=.15,p=(1,2.4,3.9,5.2))),(0,.3,'own:passive',dict(d=.4))]),
 M('atk-brush',680,.52,[(0,.8,'air',dict(d=.13,lo=900,hi=5500,pk=.5)),(.09,.85,'air',dict(d=.14,lo=700,hi=4800,pk=.5)),(.19,1.0,'air',dict(d=.17,lo=600,hi=5200,pk=.45)),(.19,.4,'bsd:slop',dict(d=.28)),(.29,.45,'boom',dict(f0=90,f1=55,d=.2,r=.07))]),
 H('atk-verdict',1.5,[(0,1.0,'boom',dict(f0=120,f1=32,d=1.1,r=.3)),(0,.55,'own:basic-hit',{}),(0,.7,'ring',dict(f=310,d=1.4,r=.42,p=(1,2.02,2.9,4.6))),(0,.5,'bsd:dorcls',dict(d=.5)),(.01,.6,'splash',dict(d=.5,r=.1,lo=400,hi=4200)),(.12,.35,'ring',dict(f=495,d=1.1,r=.3,p=(1,2.4,3.9,5.2)))])]
# abacus: beads click in rhythm, each shot tings, one great coin drops flat and small change rains
R['toan-ban-thuong-nhan']=[
 G('atk-count',350,.4,[(.045*i,.45+.05*(i%3),'knock',dict(f=1150+140*(i*3%4),r=.012,d=.02)) for i in range(8)]),
 Go('atk-beads',.66,[(.0+.095*i,.6,'air',dict(d=.1,lo=800,hi=4200,pk=.4)) for i in range(4)]+[(.085+.092*i,.65,'ring',dict(f=1480*(1+.12*i),d=.2,r=.05)) for i in range(4)]+[(.085,.3,'own:basic',dict(d=.4))]),
 M('atk-coinfall',250,.26,[(0,.8,'air',dict(d=.25,lo=120,hi=1200,pk=.97,pw=2.4)),(0,.4,'ring',dict(f=980,d=.24,r=.4,b=.2,p=(1,1.51,2.7,4.1)))]),
 H('atk-payup',1.6,[(0,.95,'boom',dict(f0=150,f1=42,d=.9,r=.22)),(0,.6,'own:basic-hit',{}),(0,.75,'ring',dict(f=540,d=1.3,r=.35,p=(1,1.51,2.7,4.1))),(0,.35,'cc0:drum_cowbell',dict(d=.25))]+[(.16+.055*i+.02*(i%3),.26,'ring',dict(f=2100+260*(i*5%6),d=.22,r=.06)) for i in range(14)])]
