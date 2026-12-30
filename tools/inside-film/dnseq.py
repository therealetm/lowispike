import sys,os,glob,re,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from dn import Dn; from PIL import Image
D=None
for f in glob.glob(sys.argv[1]+'/f*.png'):
    x=np.asarray(Image.open(f).convert('RGB'),np.float32)/255
    if D is None: D=Dn(x.shape[1],x.shape[0])
    y=D(x); n=int(re.search(r'f(\d+)\.png',f).group(1))
    t=sys.argv[2]+f'/.t{n}.jpg'
    Image.fromarray((np.clip(y,0,1)*255+.5).astype(np.uint8)).save(t,quality=98,subsampling=0); os.replace(t,sys.argv[2]+f'/f{n:03d}.jpg'); os.remove(f)
