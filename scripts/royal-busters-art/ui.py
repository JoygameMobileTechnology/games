import numpy as np, os, math
from PIL import Image, ImageDraw, ImageFilter
O=os.environ.get('UIOUT',os.path.abspath(os.path.join(os.path.dirname(__file__),'../../royal-busters/assets/ui')))+'/'; os.makedirs(O+'frames',exist_ok=True); SS=3
def hx(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in(0,2,4)],float)
def sd(w,h,x0,y0,x1,y1,r,S=SS):
    r=np.broadcast_to(np.array(r,float),(4,)) # tl tr br bl
    X,Y=np.meshgrid((np.arange(w*S)+.5)/S,(np.arange(h*S)+.5)/S); cx,cy=(x0+x1)/2,(y0+y1)/2; px,py=X-cx,Y-cy
    R=np.where(px<0,np.where(py<0,r[0],r[3]),np.where(py<0,r[1],r[2])); qx=np.abs(px)-(x1-x0)/2+R; qy=np.abs(py)-(y1-y0)/2+R
    return np.minimum(np.maximum(qx,qy),0)+np.hypot(np.maximum(qx,0),np.maximum(qy,0))-R
def comp(dst,rgb,a):
    a=a[...,None]; o=a+dst[...,3:]*(1-a); dst[...,:3]=np.where(o>0,(rgb*a+dst[...,:3]*dst[...,3:]*(1-a))/np.maximum(o,1e-6),0); dst[...,3:]=o
def layer(dst,d,top,bot,bev=0,bw=6,gloss=0,alpha=1,y0=0,y1=1,S=SS):
    """Light and shade stay inside the colour's own hue: adding plain white is what made the reds look dusty."""
    H,W=d.shape; Y=((np.arange(H)+.5)/S)[:,None]; t=np.clip((Y-y0)/(y1-y0),0,1); c=hx(top)*(1-t[...,None])+hx(bot)*t[...,None]; c=np.broadcast_to(c,(H,W,3)).copy()
    up=lambda c,k: c+(np.minimum(255,c*1.28+34)-c)*k[...,None]
    if bev:
        gy,gx=np.gradient(d); n=np.hypot(gx,gy)+1e-6; l=(-gx*.45-gy*.9)/n; k=np.clip(1+d/bw,0,1)*l*bev; c=up(c,np.clip(k,0,1)); c*=np.power(np.clip(c/255,.02,1),np.clip(-k,0,1)[...,None]*.55)
    if gloss: c=up(c,np.broadcast_to(np.clip(1-(Y-y0)/((y1-y0)*.45),0,1)*gloss,(H,W)))
    comp(dst,np.clip(c,0,255),np.clip(.5-d*S,0,1)*alpha)
def rr(w,h,r,Ls,sh=None):
    """Ls: (inset, top, bot, bevel, bw, gloss[, (dx0,dy0,dx1,dy1)])"""
    im=np.zeros((h*SS,w*SS,4)); 
    if sh:
        a=np.clip(.5-sd(w,h,sh[0],sh[0]+sh[1],w-sh[0],h-sh[0]+sh[1]-sh[1],r)/ (sh[2]) ,0,1)*sh[3]; comp(im,np.broadcast_to(hx('#1a0a14'),(h*SS,w*SS,3)),a)
    for L in Ls:
        i=L[0]; o=L[6] if len(L)>6 else (0,0,0,0); R=np.maximum(np.array(np.broadcast_to(r,(4,)),float)-i,2); x0,y0,x1,y1=i+o[0],i+o[1],w-i+o[2],h-i+o[3]
        layer(im,sd(w,h,x0,y0,x1,y1,R),L[1],L[2],L[3],L[4],L[5],y0=y0,y1=y1)
    return Image.fromarray(np.uint8(np.dstack([im[...,:3],im[...,3]*255]))).resize((w,h),Image.LANCZOS)
# Gold rim: a yellow band and an orange band with a hard edge between them, closed by a dark line on each side.
DK=('#8a3a00','#5e2400')
def G(i,w=16,o=(0,0,0,0),dk=DK): h=(w-4)*.52; return [(i,dk[0],dk[1],0,1,0,o),(i+2,'#ffe23c','#ffc814',.35,3,0,o),(i+2+h,'#ffa60a','#f07c00',0,1,0,o),(i+w-2,dk[0],dk[1],0,1,0,o)]
def gleam(im,x,y,k=1,a=.8):
    """Small wet mark near the top right corner. It must stay inside the corner slice."""
    w,h=im.size; m=Image.new('L',(w*8,h*8),0); g=ImageDraw.Draw(m)
    def el(cx,cy,rx,ry,rot):
        P=[(cx+rx*math.cos(t)*math.cos(rot)-ry*math.sin(t)*math.sin(rot),cy+rx*math.cos(t)*math.sin(rot)+ry*math.sin(t)*math.cos(rot)) for t in [i*math.pi/24 for i in range(48)]]; g.polygon([(p*8,q*8) for p,q in P],fill=255)
    el(x,y,11*k,3.7*k,.42); el(x-19*k,y-5.6*k,3.6*k,2.6*k,.2)
    m=np.array(m.resize((w,h),Image.LANCZOS)).astype(float)/255*a; b=np.array(im).astype(float); b[...,:3]+=(255-b[...,:3])*m[...,None]; return Image.fromarray(np.uint8(b))
def sv(n,im): im.save(O+'frames/'+n+'.webp',lossless=True,quality=100)
RED=('#d8142a','#a5081a'); LIP=(0,0,0,-12)
def panel(r,edge,lip,line,body): return rr(260,260,r,[(0,edge,edge,0,1,0),(3,lip[0],lip[1],0,1,0)]+G(3,18,LIP)+[(20,line[0],line[1],0,1,0,LIP),(24,body[0],body[1],0,1,0,LIP)])
sv('panel',panel(86,'#4a030b',('#a50a1a','#8a0614'),('#8a0614','#d5243a'),RED))
sv('panel-blue',panel(70,'#04174f',('#0f3fa8','#0c2f86'),('#0b2f88','#3f86f2'),('#1f68e0','#0f43b0')))
T=(0,-14,0,-10); sv('tab',rr(300,200,[30,30,84,84],[(0,'#5e2400','#5e2400',0,1,0,(0,-14,0,0)),(3,'#c25a00','#c25a00',0,1,0,(0,-14,0,0))]+G(2,17,T)+[(18,'#7c0412','#d5243a',0,1,0,T),(22,'#f32a38','#bd0d20',.35,12,0,T)]))
sv('card',rr(200,200,54,[(0,'#5a0610','#7c1016',0,1,0),(4,'#fffdf6','#e2b878',0,1,0),(10,'#fffaf0','#ffecca',0,1,0)]))
sv('inset',rr(200,200,60,[(0,'#5c0410','#e8404c',0,1,0),(4,'#8f0818','#9c0a1c',0,1,0)]))
sv('pill',rr(140,88,30,[(0,'#6b3410','#4f2408',0,1,0,(0,4,0,0)),(1,'#c98f4c','#c98f4c',0,1,0),(1,'#fffdf6','#ffe9c4',.3,5,0,(0,0,0,-6))]))
sv('pill-lilac',rr(120,60,26,[(0,'#b98a4c','#fff6e2',0,1,0),(3,'#e2bf86','#f0d6a4',0,1,0)]))
sv('level',rr(200,100,48,[(0,'#5e2400','#4a1c00',0,1,0)]+G(2,14)+[(15,'#081a5c','#2c62d8',0,1,0),(18,'#1d55cc','#0f3596',.35,8,.15)]))
def btn(n,t,b,lip,edge,frame,r=52,w=220,h=190):
    B=(0,0,0,-13); sv(n,gleam(rr(w,h,r,[(0,'#5e2400','#4a1c00',0,1,0)]+G(2,16)+[(17,edge,edge,0,1,0),(20,lip,lip,0,1,0),(20,frame[0],frame[1],.5,5,0,B),(28,t,b,.25,6,0,(0,0,0,-14))]),w-46,37))
btn('btn-green','#5fd414','#27a300','#0f6e02','#0a4a02',('#8cf02c','#2fae06')); btn('btn-red','#ff4a2a','#d8140a','#8e0806','#5e0404',('#ff8052','#e2200e')); btn('btn-yellow','#ffc81a','#ff9a00','#b85a00','#7c3a00',('#ffe858','#ffab0c')); btn('btn-blue','#2c8cff','#0f55e0','#08329c','#05206c',('#66b8ff','#1a66f0')); btn('btn-grey','#b0b8d4','#808ab0','#565f86','#3c4468',('#d0d6ea','#8f98bc'))
def sbtn(n,t,b,lip,edge,frame): B=(0,0,0,-9); sv(n,gleam(rr(120,92,26,[(0,edge,edge,0,1,0),(4,lip,lip,0,1,0),(4,frame[0],frame[1],.4,4,0,B),(9,t,b,.2,5,0,B)]),120-24,18,.62))
sbtn('price','#5fd414','#27a300','#0f6e02','#0a4a02',('#8cf02c','#2fae06')); sbtn('price-grey','#b0b8d4','#808ab0','#565f86','#3c4468',('#d0d6ea','#8f98bc'))
sv('rim',rr(200,200,48,[(0,'#5e2400','#4a1c00',0,1,0)]+G(2,17)))
a=np.array(Image.open(O+'frames/rim.webp')).astype(float); m=np.array(rr(200,200,48,[(18,'#000000','#000000',0,1,0)]))[...,3]/255; a[...,3]*=1-m; sv('rim',Image.fromarray(np.uint8(a)))
sv('track',rr(160,64,28,[(0,'#5e2400','#4a1c00',0,1,0),(2,'#ffe23c','#ffc814',.3,3,0),(6,'#ffa60a','#f07c00',0,1,0),(9,'#04123f','#04123f',0,1,0),(11,'#0a2470','#1a49b4',0,1,0)])); sv('fill',rr(100,44,18,[(0,'#0f6e02','#0f6e02',0,1,0),(2,'#7df02a','#27a300',.5,6,.4)]))
sv('seg-on',rr(160,96,40,[(0,'#05257c','#041c60',0,1,0),(4,'#54b2ff','#0f55e0',0,1,0),(9,'#2c96ff','#0f5cf0',.3,7,.1)])); sv('seg',rr(160,96,40,[(0,'#04174f','#2f74e4',0,1,0),(4,'#0c3596','#0f40ac',0,1,0)]))
sv('nav',rr(120,220,1,[(0,'#4a030b','#4a030b',0,1,0,(-9,0,9,20)),(0,'#ffe23c','#ffd21e',0,1,0,(-9,3,9,-210)),(0,'#ffa60a','#f07c00',0,1,0,(-9,9,9,-205)),(0,'#5e2400','#5e2400',0,1,0,(-9,15,9,-202)),(0,'#f03442','#e02434',0,1,0,(-9,18,9,-198)),(0,'#d4142a','#8c0616',0,1,0,(-9,22,9,20))]))
N=(0,0,0,40); sv('nav-sel',rr(240,280,[52,52,2,2],G(0,18,N)+[(17,'#7c0412','#7c0412',0,1,0,N),(20,'#ff6a60','#d8142a',0,1,0,N),(24,'#ff3040','#c00c20',0,1,0,N)]))
sv('bubble',rr(200,150,44,[(0,'#6b3410','#4f2408',0,1,0,(0,4,0,0)),(2,'#d6a25e','#d6a25e',0,1,0),(2,'#fffdf6','#ffefd2',.2,6,0,(0,0,0,-7))])); sv('offer-title',gleam(rr(260,140,40,[(0,'#5e2400','#4a1c00',0,1,0),(3,'#c25a00','#c25a00',0,1,0),(3,'#fff07a','#ffc21a',.3,4,0,(0,0,0,-8)),(11,'#ffd428','#ffa40a',.2,8,0,(0,0,0,-8))]),260-34,24,.9)); sv('pigbase',rr(160,80,24,[(0,'#2a5c9c','#1c4680',0,1,0),(3,'#7fb4ea','#7fb4ea',0,1,0),(3,'#ffffff','#d6ecff',.3,6,0,(0,0,0,-11))]))
sv('dark',rr(120,120,34,[(0,'#2c0806','#2c0806',0,1,0),(2,'#4a120e','#380c0a',0,1,0)])); sv('piggy-frame',rr(260,260,60,[(0,'#4a1c00','#4a1c00',0,1,0)]+G(2,19)+[(20,'#a80a14','#6c0408',0,1,0)])); sv('ribbon',rr(240,150,[14,14,14,14],[(0,'#6c0404','#5c0303',0,1,0),(4,'#ff4030','#c80c10',.3,6,0),(10,'#ffe23c','#ffc814',0,1,0),(12.5,'#ffa60a','#f07c00',0,1,0),(15,'#f82420','#c40a12',.15,8,.1)]))
# --- atlas of fixed-size frames: 8 cols of 256
S=Image.new('RGBA',(2048,1024))
def put(i,im): S.paste(im,((i%8)*256+(256-im.width)//2,(i//8)*256+(256-im.height)//2))
def slot(t,b,lip,edge,hi): B=(0,0,0,-15); return gleam(rr(200,216,52,[(0,edge,edge,0,1,0),(4,lip,lip,0,1,0),(4,hi[0],hi[1],.4,5,0,B),(13,t,b,.2,8,0,B)]),200-40,28)
put(0,slot('#7f8fc0','#5a6aa2','#3c497c','#222c56',('#aebbe2','#6a7ab2'))); put(1,slot('#2c96ff','#0f5cf0','#08389c','#05206c',('#74c4ff','#1f70f6'))); put(2,slot('#ff4636','#d2100e','#880606','#560303',('#ff8a72','#e42418')))
def rd(t,b,l,hi): B=(0,0,0,-5); return gleam(rr(144,144,72,[(0,'#5e2400','#4a1c00',0,1,0)]+G(2,15)+[(16,l,l,0,1,0),(18,hi[0],hi[1],0,1,0,B),(22,t,b,.4,10,.1,B)]),144-47,40,.72)
put(3,rd('#2470e8','#0f3ea8','#06205f',('#6cb0ff','#1a54cc'))); put(4,rd('#ff3636','#c40a16','#6a040a',('#ff8878','#dc1c22')))
def sw(t,b,l,e,hi): B=(0,0,0,-11); return gleam(rr(216,216,48,[(0,'#5e2400','#4a1c00',0,1,0)]+G(2,16)+[(17,e,e,0,1,0),(20,l,l,0,1,0),(20,hi[0],hi[1],.4,5,0,B),(28,t,b,.2,8,0,B)]),216-47,40)
put(5,sw('#5fd414','#27a300','#0f6e02','#0a4a02',('#8cf02c','#2fae06'))); put(6,sw('#a89a9c','#7c6e74','#54484e','#3a3036',('#c8bcbc','#8a7c82')))
bd=lambda t,b,e:rr(72,72,36,[(0,'#ffffff','#fff0d8',0,1,0),(5,e,e,0,1,0),(7,t,b,.5,6,.2)])
put(7,bd('#58d81a','#1f9a00','#0a5a02')); put(8,bd('#ffd01c','#ff9400','#a04c00'))
put(9,rr(176,62,28,[(0,'#222c56','#222c56',0,1,0),(4,'#8d9ccc','#6272aa',.4,6,0)])); fr=lambda a,b,e:(lambda im,m:Image.fromarray(np.uint8(np.dstack([np.array(im)[...,:3],np.array(im)[...,3]*(1-np.array(m)[...,3]/255.)]))))(rr(220,220,48,[(0,e,e,0,1,0),(3,a[0],a[1],.4,4,0),(10,b[0],b[1],0,1,0),(17,e,e,0,1,0)]),rr(220,220,48,[(20,'#000000','#000000',0,1,0)]))
put(10,fr(('#ffe23c','#ffc814'),('#ffa60a','#f07c00'),'#6c2c00')); put(11,fr(('#7afcf0','#30dcd8'),('#16bccc','#0a92b4'),'#06405a')); put(12,fr(('#a0fa4c','#64e01c'),('#40c40c','#249a00'),'#0a4a02')); put(13,rr(120,76,26,[(0,'#0a4a02','#0a4a02',0,1,0),(4,'#0f6e02','#0f6e02',0,1,0),(4,'#8cf02c','#2fae06',.4,4,0,(0,0,0,-8)),(8,'#5fd414','#27a300',.2,5,0,(0,0,0,-8))]))
S.save(O+'frames.webp',lossless=True)
# --- white icons
K=8; C=128; sheet=Image.new('RGBA',(1024,256))
def ic(i,f,sh=True,off=(3,5),col='#ffffff',shc='#0c1d56'):
    m=Image.new('L',(C*K,C*K),0); d=ImageDraw.Draw(m); f(d,lambda *p:[v*K for v in p]); m=m.resize((C,C),Image.LANCZOS); o=Image.new('RGBA',(C,C))
    if sh:
        g=m.filter(ImageFilter.MaxFilter(7)); o.paste(Image.new('RGBA',(C,C),shc),(0,0),g); t=Image.new('RGBA',(C,C)); t.paste(Image.new('RGBA',(C,C),shc),(off[0]-3+1,off[1]),g); o=Image.alpha_composite(t,o)
    o.paste(Image.new('RGBA',(C,C),col),(0,0),m); sheet.paste(o,((i%8)*C,(i//8)*C))
def gear(d,k):
    c=64
    for j in range(8):
        a=j*math.pi/4; u=(math.cos(a),math.sin(a)); v=(-u[1],u[0]); P=[(c+u[0]*r+v[0]*w,c+u[1]*r+v[1]*w) for r,w in((28,13),(47,9),(47,-9),(28,-13))]; d.polygon([(x*K,y*K) for x,y in P],fill=255)
    d.ellipse(k(28,28,100,100),fill=255); d.ellipse(k(48,48,80,80),fill=0)
def line(d,P,w): 
    P=[(x*K,y*K) for x,y in P]; d.line(P,fill=255,width=int(w*K),joint='curve'); [d.ellipse((x-w*K/2,y-w*K/2,x+w*K/2,y+w*K/2),fill=255) for x,y in P]
def music(d,k): line(d,[(48,92),(48,34),(94,24),(94,80)],10); d.polygon([(x*K,y*K) for x,y in((44,32),(98,20),(98,42),(44,54))],fill=255); d.ellipse(k(22,78,53,104),fill=255); d.ellipse(k(68,68,99,94),fill=255)
def sound(d,k):
    d.polygon([(x*K,y*K) for x,y in((18,48),(36,48),(60,26),(60,102),(36,80),(18,80))],fill=255); line(d,[(18,48),(36,48),(60,26),(60,102),(36,80),(18,80),(18,48)],5)
    for r in(18,36): d.arc(k(64-r+4,64-r,64+r+4,64+r),-50,50,fill=255,width=9*K)
def vib(d,k):
    d.rounded_rectangle(k(42,24,86,104),10*K,fill=255); d.rounded_rectangle(k(52,36,76,92),3*K,fill=0)
    for s in(-1,1): line(d,[(64+s*34,38),(64+s*29,51),(64+s*36,64),(64+s*29,77),(64+s*34,90)],6); line(d,[(64+s*49,46),(64+s*45,55),(64+s*51,64),(64+s*45,73),(64+s*49,82)],6)
def lockic(d,k): d.arc(k(40,20,88,76),180,360,fill=255,width=12*K); d.rectangle(k(40,46,52,62),fill=255); d.rectangle(k(76,46,88,62),fill=255); d.rounded_rectangle(k(28,58,100,108),12*K,fill=255)
def inf(d,k): P=[(64+42*math.cos(t)/(1+math.sin(t)**2),64+52*math.sin(t)*math.cos(t)/(1+math.sin(t)**2)) for t in[i*2*math.pi/90 for i in range(91)]]; line(d,P,14)
def edit(d,k): line(d,[(70,30),(28,30),(28,100),(98,100),(98,58)],9); line(d,[(54,76),(98,28)],15); d.polygon([(x*K,y*K) for x,y in((42,88),(48,66),(63,80))],fill=255)
def star(d,k): d.polygon([(K*(64+50*(1 if i%2==0 else .5)*math.sin(i*math.pi/5)),K*(66-50*(1 if i%2==0 else .5)*math.cos(i*math.pi/5))) for i in range(10)],fill=255)
def adc(d,k): d.rounded_rectangle(k(8,34,86,96),12*K,fill=255); d.polygon([(x*K,y*K) for x,y in((84,58),(118,38),(118,92),(84,72))],fill=255)
for i,f in enumerate([gear,lambda d,k:(line(d,[(36,36),(92,92)],22),line(d,[(92,36),(36,92)],22)),music,sound,vib,lockic,lambda d,k:(line(d,[(64,32),(64,96)],20),line(d,[(32,64),(96,64)],20)),inf,star,edit,lambda d,k:line(d,[(28,66),(54,92),(102,38)],20)]): ic(i,f,shc='#0a4a02' if i in(6,) else '#0c1d56')
ic(11,lambda d,k:line(d,[(28,66),(54,92),(102,38)],22),col='#4fd62a',shc='#0b5a05'); ic(12,adc,col='#b85a00',shc='#b85a00',off=(0,0)); ic(13,lambda d,k:line(d,[(20,20),(108,108)],14),col='#ff3a2a',shc='#5c0808')
sheet.save(O+'icons.webp',lossless=True)
