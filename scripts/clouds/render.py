"""Renders one cloud for the home page sky.

Each pixel stores four numbers instead of a colour: light from the upper left, light from the upper right,
light from the sky, and alpha. app/sky/shaders.ts mixes them, so one cloud works at noon, sunset and night.

    pip install numpy scipy pillow
    cd scripts/clouds
    python3 render.py cumulus 3 && python3 render.py cluster 12 && python3 render.py bank 5 && python3 render.py wisp 21
    python3 atlas.py

A third argument scales the resolution (1.0 by default).
"""
import sys, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import zoom, map_coordinates, gaussian_filter
kind=sys.argv[1]; seed=int(sys.argv[2]); Q=float(sys.argv[3]) if len(sys.argv)>3 else 1.0
rng=np.random.default_rng(seed)
P={ # aspect W,H,D (units), blobs, base flatness, wisp
 'cumulus':dict(size=(2.0,1.0,0.8),n=34,flat=.8,wisp=.55,spread=.62,h=.52),
 'cluster':dict(size=(1.6,1.0,0.8),n=26,flat=.45,wisp=.7,spread=.5,h=.4),
 'bank':dict(size=(3.0,0.9,0.8),n=60,flat=.9,wisp=.6,spread=1.12,h=.34),
 'wisp':dict(size=(2.4,0.8,0.6),n=22,flat=.2,wisp=1.15,spread=.85,h=.16),
 'puff':dict(size=(1.0,1.0,0.8),n=14,flat=.35,wisp=.75,spread=.24,h=.3),
}[kind]
W,H,D=P['size']; res=int(200*Q)
nx,ny,nz=int(W*res),int(H*res),int(D*res*.8)
x=np.linspace(-W/2,W/2,nx,dtype=np.float32); y=np.linspace(0,H,ny,dtype=np.float32); z=np.linspace(-D/2,D/2,nz,dtype=np.float32)
# --- coarse shape: signed field of many spheres, cumulus profile
cx=rng.normal(0,P['spread']*.42,P['n']); cx=np.clip(cx,-P['spread'],P['spread'])
prof=np.sqrt(np.clip(1-(cx/(P['spread']*1.25))**2,0.05,1))
cy=.24*H+rng.random(P['n'])**1.4*P['h']*prof*H
cz=rng.normal(0,.10*D,P['n'])
rr=(.10+.12*rng.random(P['n']))*prof*(1.15-.5*(cy/H))*min(H,1)*1.05
def up(shape,cells):
    g=rng.random([c+4 for c in cells]).astype(np.float32)
    zf=[s/(c) for s,c in zip(shape,cells)]
    idx=[np.linspace(1,c+1,s,dtype=np.float32) for s,c in zip(shape,cells)]
    out=g
    for ax in range(3):
        t=idx[ax]; i=np.floor(t).astype(int); f=t-i; f=f*f*(3-2*f)
        a=np.take(out,i,axis=ax); b=np.take(out,i+1,axis=ax)
        sh=[1,1,1]; sh[ax]=-1; f=f.reshape(sh)
        out=a+(b-a)*f
    return out
shape=(ny,nx,nz)
def worley(freq):
    n=[int(max(2,round(s*freq))) for s in (H,W,D)]
    pts=[]
    gy,gx,gz=np.meshgrid(*[np.arange(-1,k+1) for k in n],indexing='ij')
    pts=np.stack([gy,gx,gz],-1).reshape(-1,3)+rng.random((gy.size,3))
    pts=pts/np.array(n)*np.array([H,W,D])
    t=cKDTree(pts)
    ds=2
    yy,xx,zz=np.meshgrid(y[::ds],x[::ds]+W/2,z[::ds]+D/2,indexing='ij')
    d,_=t.query(np.stack([yy,xx,zz],-1).reshape(-1,3).astype(np.float32),workers=-1)
    d=(1-np.clip(d*freq,0,1)).reshape(yy.shape).astype(np.float32)
    if ds==2: d=zoom(d,[a/b for a,b in zip(shape,d.shape)],order=1)
    return d[:ny,:nx,:nz]
Y,X,Z=np.meshgrid(y,x,z,indexing='ij')
# warp
w=[up(shape,[max(2,int(s*4)) for s in (H,W,D)])-.5 for _ in range(3)]
f=np.full(shape,-1e3,np.float32)
Xw=X+w[0]*.12;Yw=Y+w[1]*.10;Zw=Z+w[2]*.12
k=26.
acc=np.zeros(shape,np.float32)
for a,b,c,r in zip(cx,cy,cz,rr):
    d=r-np.sqrt((Xw-a)**2+((Yw-b)*1.05)**2+(Zw-c)**2)
    acc+=np.exp(np.clip(k*d,-30,30))
f=np.log(acc+1e-9)/k   # smooth union distance (+ inside)
del acc,Xw,Yw,Zw,w
wo=worley(7)*.55+worley(14)*.29+worley(29)*.16
fb=up(shape,[max(2,int(s*9)) for s in (H,W,D)])*.5+up(shape,[max(2,int(s*22)) for s in (H,W,D)])*.3+up(shape,[max(2,int(s*52)) for s in (H,W,D)])*.2
if kind=='wisp':
    st=up(shape,[int(H*16),int(W*4),int(D*8)])*.6+up(shape,[int(H*34),int(W*12),int(D*20)])*.4
    f+=(st-.62)*.34
f+= (wo-.42)*.19 + (fb-.5)*.10*P['wisp']*1.6
base=.17*H
f-=np.clip((base+ (fb-.5)*.26+(wo-.5)*.12 -Y)*P['flat']*1.5,0,None)
dens=np.clip(f/.085,0,1)**1.5*(.35+.95*wo)*(.55+.45*np.clip((Y-base*.7)/(.35*H),0,1))
# soft wispy halo
dens+=np.clip((f+.075)/.13,0,1)**2.2*np.clip(fb-.45,0,1)*1.25*P['wisp']
for ax,m in ((1,.10),(0,.06)):
    n=shape[ax]; t=np.linspace(0,1,n,dtype=np.float32); e=np.clip(np.minimum(t,1-t)/m,0,1); e=e*e*(3-2*e)
    s=[1,1,1]; s[ax]=-1; dens*=e.reshape(s)
dens=dens.astype(np.float32); del f,wo,fb,X,Y,Z
step=1./res; S=30. if kind!='wisp' else 11.
def tau(lx,ly,lz):
    # optical depth toward the light (y up). sweep from top row down with shear
    t=np.zeros_like(dens); cur=np.zeros((nx,nz),np.float32)
    sx=lx/ly; sz=lz/ly*(nz/(D*res)); L=np.sqrt(1+sx*sx+(lz/ly)**2)*step*S
    ii=np.arange(nx,dtype=np.float32)+sx; kk=np.arange(nz,dtype=np.float32)+sz
    i0=np.floor(ii).astype(int); fi=(ii-i0)[:,None]; k0=np.floor(kk).astype(int); fk=(kk-k0)[None,:]
    c=lambda a,n:np.clip(a,0,n-1)
    for j in range(ny-1,-1,-1):
        a=cur[c(i0,nx)]*(1-fi)+cur[c(i0+1,nx)]*fi
        a=a[:,c(k0,nz)]*(1-fk)+a[:,c(k0+1,nz)]*fk
        cur=a+dens[j]*L*.5; t[j]=cur; cur=cur+dens[j]*L*.5
    return t
def scatter(t): # cheap multiple scattering
    return .62*np.exp(-t)+.26*np.exp(-.28*t)+.12*np.exp(-.07*t)
# view: camera at -z looking +z
dz=D/nz
sig=dens*S*1.5*dz
Tv=np.exp(-np.cumsum(sig,axis=2)+sig)
wgt=Tv*(1-np.exp(-sig))
alpha=wgt.sum(2)
def integ(l): return (wgt*l).sum(2)/np.maximum(alpha,1e-4)
pow_=1-np.exp(-dens*2.2)*.35
Lc=integ(scatter(tau(-.95,.8,-.75))*pow_)
Rc=integ(scatter(tau(.95,.8,-.75))*pow_)
Ac=integ((.75*np.exp(-.22*tau(0,1,0))+.25)*(.8+.2*pow_))
out=np.stack([Lc,Rc,Ac,alpha],-1)[::-1].astype(np.float32)
np.save(f'{kind}{seed}.npy',out); print(kind,seed,out.shape,out.max((0,1)),out.mean((0,1)))
