import sys;sys.path.insert(0,'/tmp/ha')
from lib import *
import json
from concurrent.futures import ProcessPoolExecutor
def go(n):
    return n,[hair(key(n,i),footline(n)) for i in range(96)]
R={}
with ProcessPoolExecutor(4) as p:
    for n,o in p.map(go,['idle','hit','atk','run','falldie','ulti1','ulti2','ulti3']):
        R[n]=o; print(n,[(i,round(o[i][0]),round(o[i][1]),round(o[i][2]/1000)) if o[i] else i for i in range(0,96,5)])
json.dump(R,open('/tmp/ha/hair.json','w'))
