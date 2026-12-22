# Final colour pass for sprites: opens the midtones, turns gold shadows orange instead of olive, keeps darks rich.
import numpy as np
from PIL import Image
def royal(a,lift=.74,sat=1.06,gold=.30,top=1.0):
    al=a.getchannel('A') if a.mode=='RGBA' else None; h,s,v=[np.asarray(c).astype(float)/255 for c in a.convert('RGB').convert('HSV').split()]
    v2=np.clip(v**lift*top,0,1); w=np.clip((s-.30)/.25,0,1)
    y=np.clip(1-np.abs(h-.115)/.075,0,1)**.5*w; h=h-np.maximum(0,h-.062)*y*gold*np.clip((.86-v2)*2.4,0,1)     # yellow-orange only
    s2=np.clip(s*sat+.16*w*(1-v2)*(1-s),0,1); v2=v2+(1-v2)*.10*y
    o=Image.merge('HSV',[Image.fromarray(np.uint8(np.clip(c,0,1)*255+.5)) for c in(h%1,s2,v2)]).convert('RGB')
    if al is not None: o.putalpha(al)
    return o
if __name__=='__main__':
    import sys
    for f in sys.argv[2:]: royal(Image.open(f).convert('RGBA')).save(sys.argv[1]+'/g-'+f.split('/')[-1])
