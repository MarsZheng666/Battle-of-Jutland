"""Regularize a proposed scouting flight against D265 and D266.
Run from repo root after node tools/witness-audit.mjs --fit.
This is one admissible arc, not a geographic fix or pilot's log.
"""
import numpy as np, json
from scipy.optimize import least_squares
from pathlib import Path
data=json.loads(Path('output/tmp/air.json').read_text())
route=np.array(data['flightPlot'])
ref=route[:,1:]
patrol=np.array(data['patrol'])
time=np.r_[0,route[:,0],40]*60
t=np.arange(0,2401,4)
k=np.clip(np.searchsorted(time,t)-1,0,len(time)-2)
dt=(time[k+1]-time[k])[:,None]
w=(t[:,None]-time[k,None])/dt
def fn(p):
    v=np.diff(p,n=1,axis=0)
    return np.linalg.norm(v,axis=1)
def profile(x):
    p=np.vstack(([-24.48,-6.008],x.reshape(-1,2),[-14.38,-1.25]))
    vel=p[2:]-p[:-2]
    vel=vel/np.linalg.norm(vel,axis=-1,keepdims=True)*np.where(time[1:-1,None]>=2220,26,32)
    vel=np.vstack(([5.18,23.65],vel,[-21.9,1.46]))
    d=(p[k+1]-p[k])*1852/dt
    v=vel[k]
    a=3*d-vel[k+1]-2*v
    b=v+vel[k+1]-2*d
    z=p[k]+w*dt/1852*(v+w*(a+w*b))
    u=v+w*(2*a+w*3*b)
    speed=np.linalg.norm(u,axis=-1)
    acc=fn(u)/4
    r=np.linalg.norm(z[:,None]-patrol,axis=-1).min(axis=-1)
    goal=np.interp(t,[0,55,2200,2250,2400],[24.25,32,32,26,22])
    radar=np.interp(t,[0,610,720,1008,1212,1380,1990,2130,2220,2400],[13,7.7,6.4,1.47,3.2,3.2,3.18,3.4,3.7,4.4])
    return p,speed,acc,r,goal,radar
def residual(x):
    p,speed,acc,r,goal,radar=profile(x)
    return np.r_[(x-ref.ravel())*3.1,(speed-goal)*.24, np.maximum(0,np.abs(speed-goal)-3.1)*1.12,
        np.maximum(acc-.265,0)*1.91, (r-radar)*np.where((t<975)|(t>2220),.64,1.66),
        (r.min()-1.5)*21, np.maximum(1.415-r,0)*9.5]
res=least_squares(residual,ref.ravel(),max_nfev=40,ftol=1e-7)
p,speed,acc,r,goal,radar=profile(res.x)
print('m/s min, max; accel; approach',min(speed),max(speed),max(acc),min(r))
print('NMi to nearest every 60s',r[255::15].round(1))
Path('output/tmp/new-air.json').write_text(json.dumps(np.column_stack((route[:,0],p[1:-1].round(4))).tolist()))
