"""Refine the two runs, offline.  Not a search for 'exact' positions.

Run in project root after tools/database.mjs. Python 3 with numpy, scipy.
All angles are in degrees, course clockwise from true north.  The soft weights
are editorial, not instrument error distributions. All source numbers refer to
data/sources.json. No fit is allowed to change a time, ship assignment or loss.
The result is a proposal, accepted or rejected as a whole after checking it
against the remaining ships and all torpedoes in the normal curve compiler.
"""
import json, os, math
from pathlib import Path
os.environ['OPENBLAS_NUM_THREADS'] = '1'
os.environ['MKL_NUM_THREADS'] = '1'
import numpy as np
from scipy.optimize import least_squares

nm=1.852
db=json.loads(Path('public/data/battle.json').read_text('utf8'))
base=json.loads(Path('tools/fitting/reference.json').read_text('utf8'))
def minute(t):
    return t//100*60+t%100
def h(t):
    return int(t//60*100+t%60)
def phase(t,a,b):
    u=max(0,min(1,(t-minute(a))/(minute(b)-minute(a))))
    return u*u*(3-2*u)

# Create the same clamped cubic basis used by stations.mjs. Each ordinate
# is linear in the control points, allowing regularised least squares.
def basis(tt,t):
    r=np.searchsorted(tt,t,side='right').clip(1,len(tt)-1)
    l=r-1
    a,b=tt[l],tt[r]
    u=float(np.clip((t-a)/(b-a),0,1))
    p=np.zeros(len(tt))
    e=u*u*(3-2*u)
    p[l]=1-e
    p[r]=e
    for i,f in ((l,1-u),(r,-u)):
        if i==0 or i==len(tt)-1:continue
        x,y=tt[i]-tt[i-1],tt[i+1]-tt[i]
        w=2*min(x,y)**.35/(x**.35+y**.35)*(b-a)*u*(1-u)*f/(x+y)
        p[i-1]-=w*y/x
        p[i]+=w*(y/x-x/y)
        p[i+1]+=w*x/y
    return p
# Route name, first/last unlocked knots, extra waypoints, and the turns
# preserved as rigid manoeuvres (only a common translation is allowed).
routes={'beatty':(1515,1826,[1542,1550,1555,1559,1608,1616,1623,1655,1709,1740,1800,1810],(1640,1644)),
        'hipper':(1510,1826,[1544,1558,1606,1617,1623,1630,1640,1703,1720,1734,1746,1805,1807,1809,1810,1811,1813],(1644,1649)),
        'evan':(1534,1804,[1603,1618,1725,1745],(1654,1658)),
        'scheer':(1620,1809,[1632,1655,1727,1747,1803],(-1,-1))}
# D172, C diagrams 16–22. Incorporate the BCF and Fifth squadron orders
# (SG31, signals 270/275/293/306/323/334/340/352/354/363/378/396/401/427).
# The knot times allow a short delay for execution. The initial absolute
# positions are deliberately weak. See especially signal 161 and C on the noon fix.
def reset(k,first,through,rows):
    base[k]=sorted([v for v in base[k] if not first<=v[0]<=through]+rows)
reset('beatty',1330,1545,[[1330,-48.6,-12.5],[1406,-37.9,-10.8],[1414,-35.6,-10.35],
    [1416,-35.15,-9.97],[1428,-35.23,-6.12],[1432,-35.13,-4.95],[1433,-34.9,-4.84],
    [1435,-34.45,-5.37],[1452,-30.82,-10.42],[1501,-27.95,-12.26],[1513,-23.72,-11.3],
    [1528,-20.43,-6.28],[1530,-19.89,-5.74],[1536,-17.5,-5.22],[1545,-13.75,-4.35]])
reset('evan',1330,1548,[[1330,-52.8,-10.1],[1406,-40.8,-6.78],[1415,-38.08,-6.32],
    [1419,-36.82,-6.04],[1422,-36.46,-5.21],[1437,-36.8,-.34],[1440,-36.75,.33],
    [1442,-36.29,.17],[1505,-30.94,-6.55],[1515,-27.15,-7.1],[1521,-25.0,-6.6],
    [1534,-22.25,-2.04],[1536,-21.6,-1.64],[1548,-16.99,-.5]])
reset('hipper',1300,1540,[[1300,19,-27],[1420,5.9,-10],[1450,-1.5,-5.5],
    [1510,-5.93,-.8],[1522,-8.01,1.1],[1531,-9.73,3.17],
    [1533,-10.02,3.52],[1534,-9.91,3.79],[1535,-9.65,3.8],[1536,-9.36,3.69],[1540,-8.1,2.83]])
routes.update(beatty=(1416,*routes['beatty'][1:]),hipper=(1420,*routes['hipper'][1:]),evan=(1422,*routes['evan'][1:]))
prior=[]
points={}
groups={}
shift={}
for name,(lo,hi,extra,turn) in routes.items():
    old=np.array(base[name])
    tt=np.array([minute(t) for t in old[:,0]])
    current=sorted([int(t) for t in old[:,0]]+extra)
    pts=np.array([basis(tt,minute(t))@old[:,1:] for t in current])
    points[name]=(np.array([minute(t) for t in current]),slice(len(prior),len(prior)+len(pts)))
    for t,p in zip(current,pts):
        idx=len(prior)
        prior.append(p)
        if lo<=t<=hi:
            key=(name,turn[0] if turn[0]<=t<=turn[1] else t)
            shift[idx]=groups.setdefault(key,len(groups))
prior=np.array(prior)
n=len(prior)
W=np.zeros((n,len(groups)))
for idx,g in shift.items():W[idx,g]=1

def at(k,t):
    tt,sl=points[k]
    x=np.zeros(n)
    x[sl]=basis(tt,t)
    return x
def vel(k,t,delta=.06):
    return (at(k,t+delta)-at(k,t-delta))*30/delta
ships={}
for name,ids in [('beatty','lion princessroyal queenmary tiger newzealand indefatigable'),
                 ('hipper','lutzow derfflinger seydlitz moltke vondertann'),
                 ('evan','barham valiant warspite malaya'),
                 ('scheer','konig grosserkurfurst markgraf kronprinz')]:
    for slot,k in enumerate(ids.split()):ships[k]=(name,slot)
def ship(k,t):
    # Approximate lag only during the inverse calculation. The final compiler
    # computes the German station by arc length, not the approximation here.
    name,j=ships[k]
    if name=='beatty':
        if j>=3:j-=phase(t,1628,1644)
        d=j*.938+(1.19*phase(t,1615,1643)*(1-phase(t,1715,1800)) if k=='newzealand' else 0)
    elif name=='hipper':d=j*.73
    elif name=='evan':d=j*.995
    else:d=j*1.01
    return at(name,t-d)

pos=[];length=[];head=[];differences=[]
def target(row,x,y,scale=1.):pos.append((row,np.array([x,y]),scale))
def distance(row,value,scale,mode='both'):length.append((row,value,scale,mode))
def heading(line,course,angle,scale):
    head.append((line,course,angle,scale))
def bearing_at(name,t,angle,scale=12):
    head.append((vel(name,minute(t)),np.zeros(n),angle,scale))
def separation(t,a,b,km,scale):
    distance((ship(a,minute(t))-ship(b,minute(t)))*nm,km,scale)
def vector(t,x,y,scale=.97):
    target(at('hipper',minute(t))-at('beatty',minute(t)),x,y,scale)
def preturn(name,t):
    return ((name=='beatty' and minute(1430)<t<minute(1437)) or
            (name=='evan' and minute(1437)<t<minute(1444)) or
            (name=='hipper' and minute(1530)<t<minute(1538)))
def speed(name,t):
    if name=='beatty' and t<minute(1530):return 19.6 if t<minute(1432) else (22 if t<minute(1513) else 23.5)
    if name=='evan' and t<minute(1521):return 19.5 if t<minute(1440) else 22
    if name=='hipper' and t<minute(1547):return 20
    if name=='beatty':return 25.2 if t<minute(1811) else 21
    if name=='hipper':return 22.6 if t<minute(1812) else 21
    if name=='evan':return 23.4
    return 17.8
for name,(lo,hi,_,turn) in routes.items():
    width={'beatty':1.72,'hipper':2.17,'evan':1.45,'scheer':1.2}[name]
    cap={'beatty':26.8,'hipper':24.4,'evan':23.78,'scheer':20.15}[name]
    for t in range(minute(lo)-6,minute(hi)+7,3):
        p=at(name,t)
        target(p,*(p@prior),width*1.5)
        if turn[0]>0 and minute(turn[0])-3<=t<=minute(turn[1])+3:continue
        if name=="hipper" and minute(1756)<t<minute(1816):continue
        if preturn(name,t):continue
        # Discourage reversals or near-stops except in recorded turns.
        a=vel(name,t)
        target(a,*(a@prior),13.5 if name!='scheer' else 8)
        acc=vel(name,t+1.5)-vel(name,t-1.5)
        target(acc,0,0,9.5 if name!='scheer' else 6.)
    for t in np.arange(minute(lo)-8,minute(hi)+8,.5):
        a=vel(name,t)
        if turn[0]>0 and minute(turn[0])-.5<=t<=minute(turn[1])+.5:continue
        if preturn(name,t):
            distance(a,cap,1,'max')
            distance(a,11,1.6,'min')
            continue
        distance(a,speed(name,t),6.1 if name!='evan' else 6.)
        # Speed gradients cost more on the open runs than during manoeuvres.
        sigma=2.5 if name=='hipper' and minute(1755)<t<minute(1815) else 1.8
        differences.append((a,vel(name,t+.5),sigma))
        distance(a,cap,1.35,'max')
        distance(a,11 if name!='hipper' else 13,1.75,'min')

# Order timings are generally precise. Speed changes, response time and
# individual compasses are not. Mark course targets inside their intervals.
for name,legs in {
 'beatty':[(1419,1429,358),(1436,1451,144),(1454,1500,122),(1503,1511,77),(1515,1528,32),(1532,1544,77)],
 'evan':[(1424,1438,358),(1444,1503,144),(1507,1514,99),(1516,1520,77),(1523,1534,32),(1538,1547,77)],
 'hipper':[(1452,1520,320),(1524,1532,311),(1537,1546,127)]}.items():
    for lo,hi,angle in legs:
        for t in range(minute(lo),minute(hi)+1,3):
            bearing_at(name,h(t),angle,7 if name!='hipper' else 12)
for name,ts in {'beatty':[1420,1433,1501,1513,1530],'evan':[1422,1440,1515,1534],'hipper':[1533,1535]}.items():
    for t in ts:
        p=at(name,minute(t));target(p,*(p@prior),.8)
vector(1521,12.5,6.4,1.5)
vector(1533,10,8,1.46)
target(at('evan',minute(1530))-at('beatty',minute(1530)),-4,4,1.42)
target(at('evan',minute(1548))-at('beatty',minute(1548)),-4.8,3.1,.94)
# Wreck areas WM1, WM2 and McCartney A. Surface positions are allowed to
# differ from the submerged remains. An extra half minute of lag estimates
# the effect of New Zealand's lower speed on the sixth ship.
target(ship('indefatigable',minute(1602)-.74),-10.96,-5.53,.34)
target(ship('queenmary',minute(1626)),-6.53,-16.90,.25)
# Sight lines sampled on the printed scales. Rounded to ~0.1 NM. The two
# consecutive plates disagree at a few joins; use them as soft constraints.
for data in [(1548,6.2,5.3,.64),(1552,5.4,3.8,.81),(1600,6,5.0,1.2),
             (1610,8.0,6.2,1.45), # G5
             (1616,7,5.4,1.4),(1625,4.5,5.5,1.05),(1630,3.9,5.5,.8), # G6
             (1638,6.4,6.8,.88),(1647,7.1,4.2,1.06), # G7
             (1656,8.0,1.6,.9),(1710,9.4,0,.8),(1735,8.0,-1.3,1), # G8–9
             (1746,7.2,-.1,1.15),(1755,7.1,0,1.32),(1802,6.8,-2.3,1.08),(1810,4,-3.1,1),
             (1818,1,-4.7,1.15),(1825,1.4,-3.8,.83)]: # G10–13
    vector(*data)
# Principal changes of heading, read clockwise from true north. G 4–12,
# D151, D160–161. These allow a spread for the staggered turns in formation.
for k,values in {
'beatty':[(1545,97),(1548,110),(1552,152),(1556,166),(1603,172),(1610,165),(1618,125),(1626,150),(1634,162),(1656,337),(1705,331),(1740,4),(1752,25),(1800,57),(1805,67),(1810,78),(1815,69),(1823,90)],
'hipper':[(1548,144),(1555,134),(1603,138),(1613,177),(1623,172),(1631,124),(1642,171),(1656,307),(1705,310),(1740,4),(1747,0),(1757,55),(1801,78),(1804,83),(1806,183),(1808,197),(1810,198),(1812,72),(1815,61),(1819,60)],
'evan':[(1548,130),(1607,144),(1622,152),(1645,159),(1712,339)],
'scheer':[(1634,317),(1648,320),(1704,331),(1742,342),(1806,15)]}.items():
    for t,angle in values:bearing_at(k,t,angle,14 if k!='scheer' else 18)
# G11: the first scouting group turns off, then G12 shows the
# return manoeuvre. Preserve both legs even if the printed charts differ.
for t,angle,precision in [(1754,24,12),(1802,85,9),(1806,187,9),(1809,199,8),(1811,155,18),(1813,66,9)]:
    bearing_at('hipper',t,angle,precision)
for t,angle in [(1548,106),(1555,169),(1602,172),(1617,127),(1746,16),(1801,57),(1807,79),(1810,79)]:
    bearing_at('beatty',t,angle,10)
# C, M, D193, D199, D218 and D381–395
for item in [(1548,'derfflinger','princessroyal',15,.42),
    (1552,'derfflinger','princessroyal',11.9,.57),(1606,'barham','vondertann',17.37,.54),
    (1615,'malaya','vondertann',17.01,.64),(1621,'queenmary','derfflinger',14.45,.54),
    (1625,'queenmary','derfflinger',13.3,.51),(1650,'tiger','derfflinger',16.46,.77),
    (1700,'malaya','grosserkurfurst',15.54,.83),(1740,'lion','lutzow',12.8,.6),
    (1806,'newzealand','konig',14.63,1.2),(1819,'princessroyal','konig',11,1.3),
    (1823,'tiger','moltke',6,.75)]:separation(*item)
# A few independent geometry limits. The original compact torpedo route
# crosses the track of Hipper's scouting group at 16:53–17:04.
# The battlecruiser round of Defence and Hood's approach must be possible.
for t,x,y,sd in [(1548,-6.2,.1,1.2),(1626,-.72,-12.07,1.1),
                 (1647,2.65,-18.99,1.16),(1656,1.38,-18.15,1.17),
                 (1818,-2.10,-1.76,1.4),(1826,1.04,-.72,.56)]:
    target(at('hipper',minute(t)),x,y,sd)
for t,x,y,sd in [(1639,-3.8,-22.1,.95),(1651,-6.5,-20.9,1.12),
                 (1756,-9.19,3.2,.87),(1814,-4.7,2.43,1.1),(1826,-.81,2.76,.45)]:
    target(at('beatty',minute(t)),x,y,sd)
for t,x,y,sd in [(1640,3,-26.55,1.18),(1648,1.6,-25.6,1.09),
                 (1718,-4,-20,1.2),(1814,-5.92,-7.7,.75)]:
    target(at('scheer',minute(t)),x,y,sd)
# Normalize correlated samples per ~100 s bin. A high residual receives
# proportionally less weight. Do not impose reported hits as fitted ranges.
from collections import Counter
records=[r for k in ('tiger','princessroyal','newzealand') for r in db['ranges'][k]
         if r['time']<minute(1828)*60 and r['target'] in ships]
bins=Counter((r['ship'],r['time']//105) for r in records if r['yards'])
for r in records:
    t=r['time']/60
    a=ship(r['ship'],t)
    p=ship(r['target'],t)-a
    if r['yards']:
        sigma=1.28 if t<minute(1800) else 1.9
        weight=math.sqrt(bins[r['ship'],r['time']//105])
        distance(p*nm,r['yards']*.0009144,sigma*weight,'log')
    if r['train'] is not None:
        heading(p,ship(r['ship'],t+.06)-ship(r['ship'],t-.06),r['train'],18)


def arrays(table):return [np.asarray(a) for a in zip(*table)]
P,ref,sig=arrays(pos)
P/=sig[:,None]
Pvals=P@prior-ref/sig[:,None]
Pw=P@W
Pjac=np.kron(Pw,np.eye(2))
L,dist,lsig,mode=arrays(length)
Lvals=L@prior;Lw=L@W
dir1,dir2,degs,asig=arrays(head)
Hvals=dir1@prior;Hw=dir1@W;Bvals=dir2@prior;Bw=dir2@W
D,E,weight=arrays(differences)
Dvals=D@prior;Dw=D@W;Evals=E@prior;Ew=E@W
def compass(dx):return np.degrees(np.arctan2(dx[:,0],dx[:,1]))
def cjac(dx,w):
    du=dx[:,[1,0]]*[1,-1]
    dv=np.degrees(du)/np.maximum((dx*dx).sum(1,keepdims=True),1e-12)
    return (w[:,:,None]*dv[:,None,:]).reshape(len(dx),-1)
def solve(u,deriv=False):
    x=u.reshape(-1,2)
    a=Lvals+Lw@x
    size=np.maximum(1e-12,np.linalg.norm(a,axis=1))
    r=(size-dist)/lsig
    m=((mode=='min')&(r>=0))|((mode=='max')&(r<=0))
    r[m]=0
    logidx=mode=='log'
    d0=Hvals+Hw@x
    d1=Bvals+Bw@x
    angle=(compass(d0)-compass(d1)-degs+180)%360-180
    d=Dvals+Dw@x
    e=Evals+Ew@x
    sd=np.linalg.norm(d,axis=1)
    se=np.linalg.norm(e,axis=1)
    if not deriv:
        r[logidx]=2*np.arcsinh(r[logidx]/2)
        return np.concatenate([(Pvals+Pw@x).ravel(),r,angle/asig,(sd-se)/weight])
    scale=1/(lsig*size)
    scale[m]=0
    scale[logidx]/=np.sqrt(1+(r[logidx]/2)**2)
    jl=(Lw[:,:,None]*(a*scale[:,None])[:,None,:]).reshape(len(a),-1)
    jh=(cjac(d0,Hw)-cjac(d1,Bw))/asig[:,None]
    jd=Dw[:,:,None]*(d/(weight*sd)[:,None])[:,None,:]-Ew[:,:,None]*(e/(weight*se)[:,None])[:,None,:]
    return np.concatenate([Pjac,jl,jh,jd.reshape(len(d),-1)])
if __name__=='__main__':
    u=np.zeros(len(groups)*2)
    res=least_squares(solve,u,jac=lambda x:solve(x,True),max_nfev=220,
                      ftol=1e-7,xtol=5e-7,verbose=1)
    sol=prior+W@res.x.reshape(-1,2)
    targetmap={}
    for k in routes:
        ts,sl=points[k]
        targetmap[k]=[[h(t),*np.round(row,3).tolist()]for row,t in zip(sol[sl],ts)
                      if h(t)<=routes[k][1]]
    out=Path('output/tmp')
    out.mkdir(parents=True,exist_ok=True)
    (out/'fit-runs.json').write_text(json.dumps(targetmap,indent=1),'utf8')
    print(' GMT    UK east north   DE east north    sep   bearing   UK course, kn   DE course, kn')
    for t in [1426,1436,1456,1515,1521,1530,1534,1540,1548,1552,1555,1600,1602,1607,1610,1615,1620,1626,1630,1640,1648,1655,1700,1710,1720,1735,1740,1755,1801,1805,1810,1815,1818,1820,1826]:
        a,b=[at(k,minute(t))@sol for k in ['beatty','hipper']]
        v,w=[vel(k,minute(t))@sol for k in ['beatty','hipper']]
        direction=lambda p:np.degrees(np.arctan2(*p))%360
        hdg=lambda p:f'{direction(p):4.0f}° {np.linalg.norm(p):4.1f}'
        print(f'{t}   {a[0]:5.1f} {a[1]:5.1f}    {b[0]:5.1f} {b[1]:5.1f}    {np.linalg.norm(b-a)*nm:4.1f}     {direction(b-a):4.0f}°     {hdg(v)}      {hdg(w)}')