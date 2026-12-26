# fit.py name=glob ... : win% of each hero in a typical 6v6, from a ridge logistic fit that removes luck of teammates/opponents. ± = 1 standard error
import json,sys,glob,re,numpy as np
src=open(__import__('os').environ['SIM_REPO']+'/src/domain/hero/hero-tiers.mjs').read();tier=dict(re.findall(r"\s*([a-z_0-9]+): '(ssr|ss|s)'",src[src.index('const HERO_TIERS ='):]))
K=list(tier);role={**{k:'(mới)' for k in K},**json.load(open('out/roles.json'))};ix={k:i for i,k in enumerate(K)}
def fit(gs,lam=1.0):
    X=[];y=[];g=[];gid={}
    for f in [f for q in gs.split(',') for f in glob.glob(q)]:
        for l in open(f):
            r=json.loads(l);v=np.zeros(len(K))
            for u in r['u']:v[ix[u[0]]]+=1 if u[1]=='p' else -1
            X.append(v);y.append(r['win']=='player');g.append(gid.setdefault((f,r['n']),len(gid)))
    X=np.array(X);y=np.array(y,float);g=np.array(g);b=np.zeros(len(K))
    for _ in range(30):
        p=1/(1+np.exp(-X@b));A=X.T@(X*(p*(1-p))[:,None])+lam*np.eye(len(K));b+=np.linalg.solve(A,X.T@(y-p)-lam*b)
    b-=b.mean();p=1/(1+np.exp(-X@b));S=np.zeros((g.max()+1,len(K)));np.add.at(S,g,X*(y-p)[:,None]);Ai=np.linalg.inv(A);se=np.sqrt(np.diag(Ai@(S.T@S)@Ai))
    # average win chance when this hero stands in a random team: integrate over the spread of the other 11
    sd=np.sqrt(11*np.var(b));rng=np.random.default_rng(0);z=rng.normal(0,sd,4000)
    w=np.array([np.mean(1/(1+np.exp(-(bi+z)))) for bi in b]);d=np.array([np.mean((lambda q:q*(1-q))(1/(1+np.exp(-(bi+z))))) for bi in b])
    return dict(zip(K,100*w)),dict(zip(K,100*se*d)),len(y)
if __name__=='__main__':
    S=[(a.split('=')[0],)+fit(a.split('=')[1]) for a in sys.argv[1:]]
    print('%-24s %-4s %-9s '%('','','')+' '.join('%11s'%('%s/%d'%(s[0],s[3])) for s in S))
    for k in sorted(K,key=lambda k:-S[0][1][k]):print('%-24s %-4s %-9s '%(k,tier[k],role[k])+' '.join('%6.1f ±%3.1f'%(s[1][k],s[2][k]) for s in S))
    for lab,sel in [(r,[k for k in K if role[k]==r]) for r in sorted(set(role.values()))]+[(t,[k for k in K if tier[k]==t]) for t in ('ssr','ss','s')]:print('%-39s '%(lab+' '+str(len(sel)))+' '.join('%6.1f     '%(np.mean([s[1][k] for k in sel])) for s in S))
    print('spread (sd)'.ljust(40)+' '.join('%6.1f     '%np.std(list(s[1].values())) for s in S))
