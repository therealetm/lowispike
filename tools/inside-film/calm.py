"""calm.py NAME [GAMMA] [SATURATION]: takes leftover shimmer out of still parts of a looping frame set.
Each pixel is averaged with its +-3 neighbours in time (the loop wraps), but only with frames that already look alike there,
so nothing that moves is smeared. Then sizes to 720x900 and lifts the mid tones by an optional gamma and saturation. out/NAME/fNNN.jpg -> calm/NAME/fNNN.png"""
import sys,os,glob,numpy as np
from PIL import Image, ImageFilter
F=os.path.dirname(os.path.abspath(__file__)); n=sys.argv[1]; R=3; S=7.0; G=float(sys.argv[2]) if len(sys.argv)>2 else 1.0; V=float(sys.argv[3]) if len(sys.argv)>3 else 1.0
fs=sorted(glob.glob(f'{F}/out/{n}/f*.jpg')); N=len(fs); os.makedirs(f'{F}/calm/{n}',exist_ok=True)
C={}
def get(i):
    i%=N
    if i not in C:
        im=Image.open(fs[i]).convert('RGB'); C[i]=(np.asarray(im,np.float32),np.asarray(im.filter(ImageFilter.BoxBlur(2)),np.float32))
    return C[i]
for i in range(N):
    a,b=get(i); acc=a.copy(); w=np.ones(a.shape[:2]+(1,),np.float32)
    for d in range(-R,R+1):
        if d==0: continue
        x,y=get(i+d); e=np.abs(y-b).max(2,keepdims=True); k=np.exp(-(e/S)**2*1.0); k[e>2.2*S]=0
        # sharp detail that moved must not be mixed either
        e2=np.abs(x-a).max(2,keepdims=True); k*=np.exp(-(e2/(2.5*S))**2)
        acc+=x*k; w+=k
    o=np.clip(acc/w/255,0,1)**(1/G)*255
    l=o@np.array([.2126,.7152,.0722],np.float32); o=l[...,None]+(o-l[...,None])*V
    o=Image.fromarray(np.clip(o+.5,0,255).astype(np.uint8))
    if o.size!=(720,900): o=o.resize((720,900),Image.LANCZOS)
    o.save(f'{F}/calm/{n}/f{i:03d}.png',compress_level=1)
    for j in [q for q in C if min((q-i)%N,(i-q)%N)>R+1]: del C[j]
