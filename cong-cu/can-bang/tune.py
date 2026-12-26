# tune.py <out.json> <deadband> name.json:glob[:jit] ... : pooled fit (hero strength + effect of hp/atk/def), then new base stats that bring everyone near target
import json,sys,glob,numpy as np
from fit import K,ix,role,tier
g=lambda r:0 if r=='guardian' else 1 if r in('duelist','striker','assassin') else 2 if r in('support','healer') else 3
S=('hp','atk','def');n=len(K);ref=json.load(open('out/st6.json'));orig=json.load(open('out/st0.json'))
W=np.array([[.6,2.2,.5],[1,1,1],[1,1,1],[1,1.2,.8]]) # which stat moves most, by role group (tanks stay tanky)
# class rules: tanks stay the sturdiest (owner rule), damage dealers never as sturdy as a tank
CAP={'striker':(1400,200,88),'duelist':(1450,195,92),'assassin':(1250,200,68),'mystic':(1300,200,74),'ranger':(1300,205,74),'marksman':(1300,205,74),'support':(1400,165,88),'healer':(1350,165,85)}
def lim(k,s):
    o=orig[k][s];j=S.index(s)
    if k=='be_an' and s=='def':return (80,95)
    if role[k]=='guardian':return (o*.68,o*1.15) if s=='atk' else (o,o*1.1)
    c=CAP[role[k]][j];return (min(o,o*(.88 if s!='atk' else .74)),max(o,c))
def data(args):
    X=[];y=[]
    for a in args:
        sf,gl=a.split(':');st=json.load(open(sf));base={k:[np.log(st[k][s]/ref[k][s]) for s in S] for k in K}
        for f in glob.glob(gl):
            for l in open(f):
                r=json.loads(l);v=np.zeros(n+12);m=r.get('mul')
                for u in r['u']:
                    k=u[0];s=1 if u[1]=='p' else -1;v[ix[k]]+=s;j=n+3*g(role[k])
                    e=np.log(m.get(k) or m['hero_splus_'+k]) if m else np.zeros(3)
                    v[j:j+3]+=s*(np.array(base[k])+e)
                X.append(v);y.append(r['win']=='player')
    return np.array(X),np.array(y,float)
def solve(X,y):
    b=np.zeros(n+12);b0=b.copy();b0[n:]=np.array([3.0,1.8,2.6,2.9,3.1,2.2,2.0,3.2,2.1,2.4,3.1,1.3])/(20*.0953);lam=np.r_[np.ones(n),np.full(12,200.)]
    for _ in range(30):
        p=1/(1+np.exp(-X@b));A=X.T@(X*(p*(1-p))[:,None])+np.diag(lam);b=b+np.linalg.solve(A,X.T@(y-p)-lam*(b-b0))
    return b
if __name__=='__main__':
    X,y=data(sys.argv[3:]);b=solve(X,y);last=json.load(open(sys.argv[-1].split(':')[0]));new={}
    e=b[n:].reshape(4,3);cur={k:b[ix[k]]+sum(e[g(role[k])][j]*np.log(last[k][s]/ref[k][s]) for j,s in enumerate(S)) for k in K}
    mean=np.mean(list(cur.values()));T={'ssr':52,'ss':48.5,'s':47.5};lt=lambda w:np.log(w/(100-w))*1.25
    err=[];stuck=[]
    for k in K:
        t=T[tier[k]]+(4 if role[k]=='guardian' else 0);d=lt(t)-(cur[k]-mean);pts=20*d;err.append(pts);G=g(role[k]);new[k]=dict(last[k])
        if abs(pts)<float(sys.argv[2]):continue
        w=W[G].copy();
        for j,s in enumerate(S): # a stat already at its limit cannot carry the change
            lo,hi=lim(k,s)
            if (d<0 and last[k][s]<=lo*1.005) or (d>0 and last[k][s]>=hi*.995):w[j]=0
        if not w.any():stuck.append((k,round(pts,1)));continue
        step=np.clip(.9*d/np.sum(e[G]*w),-.35,.35)
        for j,s in enumerate(S):
            v=last[k][s]*np.exp(step*w[j]);lo,hi=lim(k,s);v=min(max(v,lo),hi);new[k][s]=int(round(v/10)*10) if s=='hp' else int(round(v))
    json.dump(new,open(sys.argv[1],'w'));err=np.array(err)
    print('at limit:',stuck);print(len(y),'battles; predicted error before step: sd %.1f max %.1f;'%(err.std(),abs(err).max()),'elasticity/10%',np.round(20*.0953*e,1).tolist())
