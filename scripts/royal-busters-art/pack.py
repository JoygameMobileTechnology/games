import sys, os, numpy as np
from PIL import Image, ImageEnhance, ImageDraw
from look import royal
T=os.environ.get('RBOUT',os.path.abspath(os.path.join(os.path.dirname(__file__),'renders')))+'/'; B=os.environ.get('RBGAME',os.path.abspath(os.path.join(os.path.dirname(__file__),'../../royal-busters')))+'/assets/'
def L(n): return royal(Image.open(T+n+'.png').convert('RGBA'))
def C(n): return royal(Image.open(T+n+'.png').convert('RGBA'),.84,1.05,.40)
def fit(a,w,h,pad=.0,anchor=.5):
    bb=a.getbbox(); a=a.crop(bb); k=min(w*(1-pad)/a.width,h*(1-pad)/a.height); a=a.resize((max(1,round(a.width*k)),max(1,round(a.height*k))),Image.LANCZOS); o=Image.new('RGBA',(w,h)); o.paste(a,((w-a.width)//2,round((h-a.height)*anchor))); return o
def sv(a,p,q=90): os.makedirs(os.path.dirname(B+p),exist_ok=True); a.save(B+p,quality=q,method=5)
W=sys.argv[1:]
if 'load' in W: sv(royal(Image.open(T+'loading.png').convert('RGB'),.90,1.05,.30),'env/loading.webp',88)
if 'shop' in W: sv(royal(Image.open(T+'shop.png').convert('RGB'),.82,1.05,.30),'env/shop-banner.webp',90)
if 'icons' in W:
    for n in('unlimited','drill','glove','tnt'): sv(fit(L('i-booster-'+n),320,320,.04),'icons/booster-%s.webp'%n)
    sv(fit(L('i-coin'),256,256,.03),'icons/coin.webp'); sv(fit(L('i-piggy'),640,640,.02),'icons/piggy.webp'); sv(fit(L('i-hand'),256,256,.04).rotate(18,Image.BICUBIC),'icons/hand.webp',92); sv(fit(L('i-ball-large'),256,256,.02),'sprites/ball-large.webp'); sv(fit(L('i-ball-crate'),300,230,.0,1),'sprites/ball-crate.webp')
    h=fit(L('i-heart'),256,256,.05); s=Image.new('RGBA',(512,256)); s.paste(h,(0,0)); g=ImageEnhance.Brightness(h).enhance(.93)
    z=[(128,0),(108,48),(146,86),(104,128),(144,168),(120,256)]; ml=Image.new('L',(256,256)); ImageDraw.Draw(ml).polygon([(0,0)]+z+[(0,256)],fill=255); mr=Image.eval(ml,lambda v:255-v); br=Image.new('RGBA',(256,256))
    for m,dx,ro in((ml,-13,7),(mr,13,-7)):
        t=Image.new('RGBA',(256,256)); t.paste(g,(0,0),m); al=Image.fromarray(np.minimum(np.array(g.getchannel('A')),np.array(m))); t=g.copy(); t.putalpha(al); t=t.resize((236,236)).rotate(ro,Image.BICUBIC,expand=False); o=Image.new('RGBA',(256,256)); o.paste(t,(10+dx,10)); br=Image.alpha_composite(br,o)
    s.paste(br,(256,0)); sv(s,'icons/heart.webp')
    s=Image.new('RGBA',(768,256)); [s.paste(fit(L('i-nav-'+n),256,256,.06),(i*256,0)) for i,n in enumerate(('shop','castle','lock'))]; sv(s,'icons/nav.webp')
    s=Image.new('RGBA',(1536,1024)); [s.paste(fit(L('i-obs-%d'%n),512,512,.06),((i%3)*512,(i//3)*512)) for i,n in enumerate((2,3,7,5,4,6))]; sv(s,'icons/obstacles.webp')
    s=Image.new('RGBA',(1024,512)); [s.paste(fit(L('i-'+n),256,256,.05,.9),((i%4)*256,(i//4)*256)) for i,n in enumerate(('pile-1','pile-2','pile-3','safe','gift','watch','tv','star'))]; sv(s,'icons/offers.webp')
    sv(fit(L('i-lock-grey'),160,160,.04),'icons/lock-grey.webp'); sv(fit(L('i-star-off'),160,160,.05),'icons/star-off.webp'); sv(L('i-awning').crop(L('i-awning').getbbox()),'ui/awning.webp'); sv(L('i-pig-stage').convert('RGB'),'ui/pig-stage.webp')
if 'ch' in W:
    def layers(n,ks,out):
        for k in ks: sv(C('%s-%s'%(n,k)),'characters/%s-%s.webp'%(out,k),90)
    layers('knight-idle',('body','head','plume'),'knight-idle'); layers('knight-win',('body','head','arm'),'knight-win'); sv(C('knight-point'),'characters/knight-point.webp')
    s=Image.new('RGBA',(1024,512)); bg=['#ffb52a','#3a4fae','#59b53a','#7d4fd0','#e8483a','#ffcf4a','#3aa6d8','#ff9a5a']
    for i in range(8):
        a=C('av-%d'%i); y,x=np.mgrid[0:256,0:256]; q=np.clip(1-np.hypot(x-100,y-80)/230,0,1)[...,None]; c=np.array([int(bg[i][j:j+2],16) for j in(1,3,5)]); g=Image.fromarray(np.uint8(np.clip(c*(.62+.6*q),0,255))).convert('RGBA'); g.alpha_composite(a); s.paste(g,((i%4)*256,(i//4)*256))
    sv(s.convert('RGB'),'characters/avatars.webp')
    for n,ls in(('idle',('body','plume','head')),('win',('body','arm','head'))): # single-file versions, same layer order as js/ui.js
        im=None
        for l in ls: a=Image.open(B+'characters/knight-%s-%s.webp'%(n,l)).convert('RGBA'); im=a if im is None else Image.alpha_composite(im,a)
        sv(im,'characters/knight-%s.webp'%n)
