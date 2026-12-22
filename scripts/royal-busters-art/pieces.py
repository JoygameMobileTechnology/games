# in-game pieces. Local frame: x right, y up (board), z toward the viewer. 1 unit = 1 cell. Board floor z=0.
from lib import *
def P():
    return dict(red=mat('red','#e3141c',.28,coat=.6),dred=mat('dred','#a30b12',.35,coat=.4),gold=mat('gold','#ffbe1a',.25,.15,coat=.7),dgold=mat('dgold','#e8920c',.3,.1,coat=.5),white=mat('white','#f4f1ec',.3,coat=.5),
      silver=mat('silver','#cdd6e4',.22,.35,coat=.5),steel=mat('steel','#8fb2ea',.25,.25,coat=.5),dsteel=mat('dsteel','#4c6ea8',.3,.2,coat=.4),purple=mat('purple','#7a2bea',.35,coat=.4),dpurple=mat('dpurple','#4b139f',.4,coat=.3),
      stone=mat('stone','#efdcb8',.55),dstone=mat('dstone','#cbb189',.6),navy=mat('navy','#2f2f63',.35,coat=.3),dnavy=mat('dnavy','#22224a',.4),cyan=mat('cyan','#45c6ff',.3,coat=.5),dcyan=mat('dcyan','#2b93dd',.35,coat=.3),
      wood=mat('wood','#c9803a',.5),dwood=mat('dwood','#9a5a22',.55),blue=mat('blue','#1764f2',.3,coat=.5),dark=mat('dark','#2a1a1c',.6),orange=mat('orange','#ff9a1c',.4),
      cream=mat('cream','#fff0d2',.35,coat=.3))
def corner(p): # colour 0: fills top-left
    t=[(-.5,.5),(.46,.5),(-.5,-.5)]
    poly(t,.30,p['stone'],(0,0,.15),bev=.07,seg=4); return
def pedestal(p):
    box((0,0,.2),(.97,.97,.4),p['stone'],.09); box((0,0,.42),(.66,.66,.08),p['dstone'],.04); box((0,0,.44),(.56,.56,.08),p['stone'],.05)
def barrier(p,L=3):
    w=L*1.0-.04
    box((0,0,.2),(w,.94,.34),p['gold'],.17,6); box((0,.06,.37),(w-.34,.52,.16),p['dred'],.08,5); box((0,.08,.42),(w-.42,.42,.12),p['red'],.06,5)
    for s in(-1,1):
        poly([(s*(w/2-.36),.08),(s*(w/2-.50),.19),(s*(w/2-.50),-.03)],.05,p['gold'],(0,0,.49),bev=.012)
    for s in(-1,1): cyl((s*(w/2-.42),-.38,.05),.13,.28,p['dred'],(0,math.pi/2,0),.03,seg=20)
def chest_lid(p):
    box((0,0,.66),(1.66,1.66,.10),p['purple'],.03)
    for y in(.50,-.50): box((0,y*1.12,.71),(1.6,.42,.07),p['purple'],.03)
    box((0,.0,.72),(1.6,.62,.09),p['purple'],.03)
    poly(crown(.30),.07,p['gold'],(0,.0,.79),bev=.02)
def chest_body(p):
    box((0,0,.3),(1.92,1.90,.6),p['dpurple'],.1)
    fr=poly(rrect(1.96,1.96,.16),.24,p['gold'],(0,0,.62),bev=.07,seg=4,holes=(rrect(1.60,1.60,.06),))
    box((0,0,.56),(1.62,1.62,.06),p['dpurple'],.01)
def chest_tray(p):
    box((0,0,.3),(1.92,1.90,.6),p['dpurple'],.1)
    poly(rrect(1.94,1.94,.16),.16,p['purple'],(0,0,.62),bev=.05,seg=4,holes=(rrect(1.66,1.66,.1),)); box((0,0,.56),(1.7,1.7,.04),p['dpurple'],.01)
    for x in(-.4,.4):
        for y in(-.4,.4): cyl((x,y,.6),.36,.05,p['orange'],bev=.01,seg=32)
def rotor_arm(p): # one bar across, along x
    a=math.pi/2
    for s in(-1,1):
        cyl((s*.44,0,.42),.17,.5,p['red'],(0,a,0),.0,seg=28); cyl((s*.60,0,.42),.176,.17,p['cream'],(0,a,0),.01,seg=28); cyl((s*.74,0,.42),.17,.12,p['red'],(0,a,0),0,seg=28); sph((s*.80,0,.42),(.15,.175,.175),p['red'],seg=28)
def rotor_hub(p):
    cyl((0,0,.3),.33,.6,p['dgold'],bev=.05); cyl((0,0,.62),.33,.12,p['gold'],bev=.05); cyl((0,0,.69),.2,.1,p['gold'],bev=.035)
def vault(p,w=2,h=2):
    poly(rrect(w-.02,h-.02,.14),.7,p['navy'],(0,0,.35),bev=.06,seg=4); poly(rrect(w-.26,h-.26,.05),.12,p['cyan'],(0,0,.70),bev=.02)
def vault_plate(p):
    cyl((0,0,.8),.42,.12,p['dnavy'],bev=.03); tor((0,0,.85),.40,.035,p['navy'])
def bolt(p): sph((0,0,.77),(.075,.075,.05),p['silver'],seg=20)
def logbar(p): # unit length trunk along x, centred
    cyl((0,0,.36),.33,1.0,p['wood'],(0,math.pi/2,0),0,seg=28)
def logcap(p):
    cyl((0,0,.36),.33,.06,p['wood'],(0,math.pi/2,0),.02,seg=28); cyl((.035,0,.36),.25,.02,p['cream'],(0,math.pi/2,0),.0,seg=28)
def logmachine(p): # head: occupies one cell, mouth toward +x
    box((-.06,0,.42),(.84,.94,.78),p['red'],.1); box((-.08,.02,.80),(.56,.60,.06),p['dred'],.06); 
    for i in range(5): cyl((-.28+i*.1,.02,.80),.055,.54,p['steel'],(math.pi/2,0,0),.02,seg=16)
    box((.42,0,.44),(.2,.98,.82),p['steel'],.06); box((-.49,0,.4),(.1,.62,.5),p['dred'],.04)
def cannon_base(p):
    cyl((0,-.25,.12),1.12,.24,p['gold'],bev=.07); cyl((0,-.25,.26),.98,.06,p['gold'],bev=.03)
    for s in(-1,1): cyl((s*1.18,.18,.35),.3,.34,p['gold'],(0,math.pi/2,0),.06); cyl((s*1.36,.18,.35),.22,.14,p['dgold'],(0,math.pi/2,0),.04)
def cannon_barrel(p): # along +y, pivot at origin (stage pivot)
    r=(-math.pi/2,0,0)
    def seg(prof,m): lathe((0,0,.95),prof,m,r)
    A=[(-.92,.42),(-.86,.5),(-.72,.58),(-.6,.68),(-.4,.82),(-.1,.90),(.12,.905)]; B=[(.12,.91),(.4,.86),(.8,.70),(1.2,.55),(1.42,.485)]; Cc=[(1.42,.48),(1.62,.45),(1.72,.45)]
    f=lambda Q:[(r_,z) for z,r_ in Q]
    seg(f(A),p['red']); lathe((0,0,.95),f([(-1.02,.40),(-1.0,.5),(-.9,.545),(-.8,.5)]),p['dred'],r); seg(f(B),p['white']); seg(f(Cc),p['red'])
    lathe((0,0,.95),f([(1.66,.5),(1.70,.57),(1.80,.585),(1.98,.56),(2.06,.6),(2.14,.6),(2.18,.55),(2.18,.42),(2.0,.40)]),p['gold'],r)
    poly(crown(.36),.07,p['gold'],(0,.45,1.83),(math.radians(-14),0,0),bev=.02)
def ball(p,r=.27,fine=False):
    sph((0,0,0),r,p['red'],seg=96 if fine else 32)
    tor((0,0,0),r*.985,r*.075,p['white'],(math.pi/2,0,0),sc=(1,1,2.4)) if 0 else None
    y=mat('clov','#ffd21a',.3,coat=.5); C=clover(r*.70,48 if fine else 12); n=len(C); R=7
    for s in(1,-1):
        vs=[];fs=[]
        for k in range(R+1):
            for X_,Y_ in C:
                t=k/R; x_,y_=X_*t,Y_*t; q=math.hypot(x_,y_); z=math.sqrt(max(0,r*r-q*q))+r*(.030 if k<R else -.02); vs.append((x_*s,y_,z*s))
        for k in range(R):
            for i in range(n): fs.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
        mesh(vs,fs,y)
def ballband(p,r=.27): # white seam ring
    vs=[];fs=[];n=40
    for i in range(n):
        a=2*math.pi*i/n
        for t in(-.22,-.1,.1,.22): q=r*1.012*math.cos(t) if abs(t)<.2 else r*math.cos(t)*1.0; vs.append((q*math.cos(a),q*math.sin(a),r*math.sin(t)))
    for i in range(n):
        for k in range(3): j=(i+1)%n; fs.append((i*4+k,j*4+k,j*4+k+1,i*4+k+1))
    mesh(vs,fs,p['white'])
def orb(p,m): sph((0,0,0),.33,m,seg=28)
def drill(p): # points +y
    r=(-math.pi/2,0,0); f=lambda Q:[(a,b) for b,a in Q]
    lathe((0,0,.62),f([(-.78,.44),(-.74,.52),(-.66,.55),(-.5,.55)]),p['gold'],r); lathe((0,0,.62),f([(-.5,.54),(-.36,.54)]),p['silver'],r); lathe((0,0,.62),f([(-.36,.555),(-.26,.555)]),p['gold'],r); lathe((0,0,.62),f([(-.26,.54),(-.02,.53)]),p['red'],r)
    pr=[];n=5
    for i in range(n):
        z=-.02+i*.2; a=.62*(1-i/n*.78); b=.62*(1-(i+1)/n*.78); pr+=[(z,a*.88),(z+.05,a),(z+.12,a*.97),(z+.19,b*.92)]
    pr+=[(1.03,.1),(1.08,.02)]; lathe((0,0,.62),f(pr),p['gold'],r)
    poly([(-.2,-.12),(.2,-.12),(0,.14)],.08,p['blue'],(0,-.3,1.17),bev=.025); poly([(-.27,-.17),(.27,-.17),(0,.21)],.05,p['gold'],(0,-.3,1.14),bev=.02)
def glove(p): # punches +x
    blob([((.28,.0,.5),(.44,.42,.40)),((.02,.0,.5),(.36,.36,.36)),((.36,.14,.62),(.34,.26,.3))],p['red'],.04,10); blob([((.16,.30,.72),(.26,.14,.17),(0,0,.2)),((-.04,.2,.7),(.2,.14,.16))],p['red'],.03,8)
    cyl((-.34,0,.5),.33,.16,p['gold'],(0,math.pi/2,0),.05); cyl((-.46,0,.5),.3,.14,p['red'],(0,math.pi/2,0),.04)
def glovebox(p):
    box((0,0,.5),(1.3,1.5,.95),p['blue'],.12); box((-.05,.02,1.0),(1.0,1.2,.06),p['blue'],.05); box((.66,0,.5),(.16,1.6,1.02),p['gold'],.06)
def tnt(p):
    f=lambda Q:[(a,b) for b,a in Q]; r=(-math.pi/2,0,0)
    lathe((0,0,.6),f([(-.62,.4),(-.6,.46),(-.3,.56),(0,.6),(.3,.56),(.6,.46),(.62,.4)]),p['red'],r)
    for y in(-.42,.40): lathe((0,y,.6),f([(-.09,.55),(-.07,.59),(.07,.59 if y<0 else .57),(.09,.55)]),p['gold'],r)
    cyl((0,.64,.6),.2,.1,p['blue'],r,.03); tube([(0,.68,.6),(.03,.84,.62),(.16,.92,.62),(.24,.98,.6)],.05,p['wood'])
def shard(p): poly([(-.5,-.35),(.25,-.5),(.5,.1),(.05,.5),(-.42,.3)],.34,p['white'],bev=.06,seg=1)
