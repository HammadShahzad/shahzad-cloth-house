"""Makes the flat cloths on the home page from the shop photos in public/photos/shop/.

Embroidered pieces are cut out of a photo and straightened. Plain cloth is built from strips of the real
rolls laid side by side, because no photo shows a plain piece opened out. Nothing here is generated.

velvet-suit.webp and velvet-thread.webp are not made here: they were masked by hand from
velvet-suit-front.jpg (the area 200,360 to 760,1280). The thread file keeps only the silver embroidery.

    pip install numpy pillow
    python3 scripts/make-cloth.py
"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','photos')
SHOP,OUT=os.path.join(ROOT,'shop'),os.path.join(ROOT,'cloth')

def coef(dst,src):
    A=[];b=[]
    for (x,y),(u,v) in zip(dst,src):
        A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]];b+=[u,v]
    return np.linalg.solve(np.array(A,float),np.array(b,float))
def warp(f,q,w,h,rot=0):
    im=Image.open(os.path.join(SHOP,f)).convert('RGB')
    if rot: q=q[-rot:]+q[:-rot]
    return im.transform((w,h),Image.PERSPECTIVE,coef([(0,0),(w,0),(w,h),(0,h)],q),Image.BICUBIC)
# file, then the four corners of the cloth in the photo, then quarter turns
jobs={
 'red':('embroidered-boxes-2.jpg',[(594,150),(936,160),(958,592),(590,588)],0),
 'yellow':('embroidered-boxes-2.jpg',[(556,668),(956,690),(956,1172),(560,1172)],0),
 'green':('embroidered-boxes.jpg',[(70,82),(478,80),(484,412),(70,410)],1),
 'velvet':('velvet-suit-front.jpg',[(318,440),(686,440),(690,915),(306,915)],0),
 'jacquard':('jacquard.jpg',[(10,590),(480,560),(560,1270),(10,1270)],0),
}
for name,(f,q,rot) in jobs.items():
    warp(f,q,560,700,rot).save(os.path.join(OUT,name+'.jpg'),quality=88,subsampling=0)

K=1.92; rng=np.random.default_rng(4)
def strip(f,q,L,H):
    im=Image.open(os.path.join(SHOP,f+'.jpg')).convert('RGB')
    tl,tr,br,bl=[(x*K,y*K) for x,y in q]
    return im.transform((L,H),Image.QUAD,(*tl,*bl,*br,*tr),Image.BICUBIC)
def flat(s):
    a=np.asarray(s).astype(np.float32); lo=np.asarray(s.filter(ImageFilter.GaussianBlur(16))).astype(np.float32)
    return np.clip(a/np.maximum(lo,8)*a.mean((0,1)),0,255)
def make(name,f,q,L,H,tint=None,W=560,T=700,ov=16):
    a=flat(strip(f,q,L,H)).transpose(1,0,2)   # length runs down
    out=np.zeros((T,W,3),np.float32); wt=np.zeros((1,W,1),np.float32); x=-rng.integers(0,20)
    while x<W:
        o=rng.integers(0,max(1,a.shape[0]-T)) if a.shape[0]>T else 0
        p=a[::-1] if rng.random()<.5 else a
        p=np.concatenate([p,p[::-1]])[o:o+T]
        if rng.random()<.5: p=p[:,::-1]
        w=np.minimum(1,np.minimum(np.arange(H)+1,H-np.arange(H))/ov)[None,:,None].astype(np.float32)
        l,r=max(0,x),min(W,x+H); out[:,l:r]+=p[:,l-x:r-x]*w[:,l-x:r-x]; wt[:,l:r]+=w[:,l-x:r-x]; x+=H-ov
    out/=wt
    if tint: m=out.mean((0,1)); out*=np.array(tint)/m
    Image.fromarray(np.clip(out,0,255).astype('uint8')).save(os.path.join(OUT,name+'.jpg'),quality=82)
make('plain-grey','suiting-stack',[(8,402),(450,384),(450,409),(8,462)],860,96)
make('plain-white','cotton-rolls-light',[(x/K,y/K) for x,y in [(4,468),(480,393),(480,427),(4,489)]],760,40,tint=(238,236,231))
make('plain-cream','suiting-stack',[(8,346),(450,353),(450,370),(8,370)],860,52)
make('plain-blue','cotton-rolls-light',[(x/K,y/K) for x,y in [(4,1054),(410,1170),(410,1245),(4,1082)]],760,72)
