"""Packs the rendered clouds into public/sky/ (run render.py first). Prints the rectangles that app/sky/scene.ts uses."""
import json, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
W=1024
def trim(o,m=10):
    a=o[...,3]>.02; ys=np.where(a.any(1))[0]; xs=np.where(a.any(0))[0]
    return o[max(ys[0]-m,0):ys[-1]+m, max(xs[0]-m,0):xs[-1]+m]
def load(f,w):
    o=trim(np.load(f)); h=round(o.shape[0]*w/o.shape[1])
    a=o[...,3]; den=sum(gaussian_filter(a,s)*k for s,k in ((1,1),(6,.05),(24,.004),(80,.0004)))+1e-6
    L=[]
    for c in range(3):
        num=sum(gaussian_filter(a*o[...,c],s)*k for s,k in ((1,1),(6,.05),(24,.004),(80,.0004)))
        L.append(o[...,c]*np.clip(a*4,0,1)+num/den*(1-np.clip(a*4,0,1)))
    o=np.stack(L+[a],-1)
    return np.stack([np.asarray(Image.fromarray(o[...,c].astype('float32')).resize((w,h),Image.LANCZOS)) for c in range(4)],-1)
c1=load('cumulus3.npy',584); c2=load('cluster12.npy',W-584-8); b=load('bank5.npy',W); s=load('wisp21.npy',W)
H1=max(c1.shape[0],c2.shape[0])
rects={'cumulus':(0,0,*c1.shape[1::-1]),'cluster':(592,0,*c2.shape[1::-1]),'bank':(0,H1+6,*b.shape[1::-1]),'wisp':(0,H1+12+b.shape[0],*s.shape[1::-1])}
H=H1+12+b.shape[0]+s.shape[0]; H=(H+3)//4*4
A=np.zeros((H,2*W,3),'float32'); A[:,:W]=.5
for n,o in (('cumulus',c1),('cluster',c2),('bank',b),('wisp',s)):
    x,y,w,h=rects[n]
    l=o[...,:3].copy(); l[...,:2]=np.clip((l[...,:2]-.10)/.66,0,1); l[...,2]=np.clip((l[...,2]-.35)/.62,0,1)
    A[y:y+h,x:x+w]=l; A[y:y+h,W+x:W+x+w]=np.clip(o[...,3:4]*1.02-.01,0,1)
im=Image.fromarray((np.clip(A,0,1)*255).astype('uint8'))
pub=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/sky/'); os.makedirs(pub,exist_ok=True)
for sc,n in ((1,'clouds'),(.5,'clouds-sm')):
    i=im if sc==1 else im.resize((int(2*W*sc),int(H*sc)),Image.LANCZOS)
    for q in (62,): i.save(pub+n+'.webp',quality=q,method=6)
    print(n,i.size,os.path.getsize(pub+n+'.webp')//1024,'KB')
print(json.dumps({k:[round(v[0]/(2*W),5),round(v[1]/H,5),round(v[2]/(2*W),5),round(v[3]/H,5),round(v[2]/v[3],3)] for k,v in rects.items()}))
# first-paint clouds, coloured for the morning, with alpha
def tint(o,w,name,mix=0.):
    l=np.clip((o[...,0:1]*(1-mix)+o[...,1:2]*mix-.10)/.66,0,1); am=np.clip((o[...,2:3]-.35)/.62,0,1)
    lit=np.array([255,253,247.]);sh=np.array([150,184,222.])
    c=sh*(.55+.5*am)+(lit-sh)*l; c=c+lit*(1-o[...,3:4])*o[...,3:4]*.28
    r=np.concatenate([np.clip(c,0,255),np.clip(o[...,3:4]*255,0,255)],-1).astype('uint8')
    i=Image.fromarray(r,'RGBA'); i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
    i.save(pub+name+'.webp',quality=58,alpha_quality=70,method=6); print(name,i.size,os.path.getsize(pub+name+'.webp')//1024,'KB')
tint(load('bank5.npy',900),900,'cloud-bank'); tint(load('cumulus3.npy',640),640,'cloud-cumulus')
