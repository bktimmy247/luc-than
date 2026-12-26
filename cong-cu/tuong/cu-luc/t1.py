from lib import *
ims=[key('ulti',i) for i in (28,30,32,34,36,38,40,42,44,46,48,50)]
show(ims,'k1.jpg',4,480)
show([key('atk',i) for i in (42,44,46,48,50,52)]+[key('hit',i) for i in (6,8,10,12)]+[key('falldie',i) for i in (22,24,36,44,46,58)],'k2.jpg',4,480)
