import sys; sys.path.insert(0,'.')
from props import *; from folk import owl; import pieces as PC
from mathutils import Euler
from rig import *
FONT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fonts/Baloo2-800.ttf'))
def lit(k=1,s=1,c=(0,0,0)): royal_light(k,c,s); royal_mats(.55*s)
def heartP(s=1): return smoothpts([(0,.62),(.32,.92),(.72,.86),(.96,.5),(.88,.05),(.5,-.45),(0,-.92),(-.5,-.45),(-.88,.05),(-.96,.5),(-.72,.86),(-.32,.92)],5)
def heart(m,puff=.42,P=None):
    P=P or heartP(); cx=0;cz=0;R=14;n=len(P);vs=[];fs=[]
    for sg in(-1,1):
        for k in range(R+1):
            t=k/R; y=sg*puff*math.sqrt(max(0,1-t**2.6))
            for x,z in P: vs.append((x*t,y,z*t))
    for q in range(2):
        o=q*(R+1)*n
        for k in range(R):
            for i in range(n): a,b,c,d=o+k*n+i,o+k*n+(i+1)%n,o+(k+1)*n+(i+1)%n,o+(k+1)*n+i; fs.append((a,b,c,d) if q else (d,c,b,a))
    return mesh(vs,fs,m)
def stand(fn,p,tilt=60,yaw=0,s=1): # pieces built in board frame -> show like the board view
    return group(lambda:fn(p),(0,0,0),(math.radians(tilt),0,math.radians(yaw)),s)
def starP(): return smoothpts([(1.0*(1 if i%2==0 else .56)*math.cos(math.pi/2+i*math.pi/5),1.0*(1 if i%2==0 else .56)*math.sin(math.pi/2+i*math.pi/5)) for i in range(10)],5)
def pig(p):
    g=mat('pig','#ffc632',.28,.04,coat=1.0); d=mat('pigd','#5a1f0c',.45,coat=.3); e=mat('pigin','#f08a1c',.45,coat=.2); n_=mat('pigsn','#ffa51a',.32,.05,coat=.9)
    L=[(x,y,-.86) for x,y in((-.66,-.50),(.52,-.52),(-.52,.52),(.60,.50))]
    b=blob([((0,0,.02),(1.28,1.12,1.08)),((-.22,-.42,.02),(1.02,.86,.92)),((-.62,-.66,-.16),(.42,.36,.36)),((.20,-.70,-.18),(.42,.36,.36))]+[(q,(.35,.35,.46)) for q in L],g,.03,16); S=Surf(b)
    for q in L: cyl((q[0],q[1],-1.22),.335,.20,e,bev=.07,r2=.35)                       # hooves
    E=lambda k,y=0:smoothpts([(-.40*k,-.34*k),(0,-.42*k),(.40*k,-.34*k),(.40*k,.08*k),(.16*k,.50*k),(-.10*k,.56*k),(-.36*k,.14*k)],5)
    for s in(-1,1): # folded ears: puffy leaf with a darker cup, tipped forward
        def ear():
            heart(g,.13,[(x*-s,z) for x,z in E(1)][::s*-1]); o=heart(e,.08,[(x*-s,z) for x,z in E(.66)][::s*-1]); o.location=(0,-.085,-.02)
        group(ear,(-.20+s*.66,-.42,1.02),(.62,s*.42,-s*.22))
    c,n=S(-.22,-.02); group(lambda:(cyl((0,0,0),.40,.30,n_,(math.pi/2,0,0),.10),[sph((s*.135,-.15,.0),(.062,.05,.105),d,seg=24) for s in(-1,1)]),tuple(c+Vector((0,-.07,0))),(0,0,-.14),1)
    for s in(-1,1): strip(S,[(-.22+s*.53-.17,.27),(-.22+s*.53-.09,.40),(-.22+s*.53,.45),(-.22+s*.53+.09,.40),(-.22+s*.53+.17,.27)],.048,d,.012,[.6,1.1,1.25,1.1,.6])
    for s in(-1,1): disc(S,-.22+s*.72,-.02,.15,.10,mat('pigck','#ff7a2e',.5),.02,.0)
    strip(S,[(-.58,-.36),(-.44,-.50),(-.22,-.55),(0,-.50),(.14,-.36)],.045,d,.010,[.6,1.1,1.2,1.1,.6])
    group(lambda:(box((0,0,0),(.86,.30,.10),n_,.05,5),box((0,0,.03),(.66,.13,.09),d,.03)),(.10,.12,1.09),(0,.05,0)) # slot
    group(lambda:coin(.44),(.10,.12,1.36),(math.pi/2,0,.10))
    tube([(1.16+.10*t+.0,.30-.26*t/3,.10+.09*t) if t<2 else (1.52+.17*math.cos(-1.9+(t-2)*.95),.12-.03*t,.42+.17*math.sin(-1.9+(t-2)*.95)) for t in range(10)],.075,g,[1.4,1.25,1.1,1,1,1,1,.95,.85,.6])
def castle(p):
    w=mat('cw','#fff1d6',.5,coat=.3); r=mat('cr','#e8202c',.35,coat=.5); g=p['gold']
    def tw(x,y,h,R): cyl((x,y,h/2),R,h,w,bev=.03); cyl((x,y,h),R*1.2,.16,g,bev=.04); cyl((x,y,h+.08+R*.8),R*1.15,R*1.7,r,bev=.0,r2=.03); sph((x,y,h+.12+R*1.7),R*.16,g,seg=16); box((x,y-R,h*.72),(.13,.06,.26),p['dbrown'],.03)
    box((0,0,.55),(2.4,1.2,1.1),w,.05); [box((-1.05+i*.35,-.55,1.18),(.2,.18,.22),w,.03) for i in range(7)]; box((0,-.62,.42),(.74,.08,.84),g,.1); box((0,-.66,.38),(.54,.08,.72),r,.1); box((0,0,.0),(2.9,1.6,.14),g,.05)
    tw(-1.25,-.2,1.35,.36); tw(1.25,-.2,1.35,.36); tw(-.62,.2,1.75,.30); tw(.62,.2,1.75,.30); tw(0,.1,2.15,.44); cyl((0,.1,3.25),.025,.6,g,bev=0); poly([(0,.15),(.4,0),(0,-.15)],.04,r,(0,.1,3.42),(math.pi/2,0,0),bev=.01)
def stall(p):
    r=mat('cr','#e8202c',.35,coat=.5); w=mat('cw','#fff1d6',.5,coat=.3); o=mat('or','#ffa21c',.4,coat=.4)
    box((0,0,.45),(2.3,1.2,.9),o,.08); box((0,-.55,.9),(2.5,.4,.16),p['gold'],.05); box((0,.5,1.3),(2.1,.1,1.4),mat('dk','#9a3a18',.6),.02)
    for s in(-1,1): cyl((s*1.05,-.45,1.35),.07,1.2,p['gold'],bev=.01)
    for i in range(6):
        x=-1.15+.46*i; m=[r,w][i%2]; tube([(x,.35,2.35),(x,-.2,2.28),(x,-.72,1.9),(x,-.78,1.72)],.23,m); sph((x,-.78,1.70),(.225,.16,.2),m,seg=20)
    box((0,.0,2.45),(2.7,.7,.16),p['gold'],.06)
def lock(col,shk): box((0,0,0),(1.5,.6,1.25),col,.22,6); tube([(-.45,0,.5),(-.45,0,1.15),(-.3,0,1.45),(.3,0,1.45),(.45,0,1.15),(.45,0,.5)],.14,shk); d=mat('khole','#5a3510',.6); cyl((0,-.30,.08),.16,.08,d,(math.pi/2,0,0),.01); box((0,-.30,-.2),(.14,.08,.36),d,.03)
def hand(p):
    m=mat('hw','#ffc896',.45,coat=.25); blob([((.0,0,0),(.62,.36,.62)),((-.28,-.02,.78),(.19,.19,.72),(0,-.12,0)),((.08,-.12,.52),(.18,.2,.34)),((.36,-.10,.44),(.17,.2,.32)),((.60,-.06,.30),(.15,.18,.28)),((-.62,-.1,.12),(.19,.19,.44),(0,-.65,0))],m,.025,5); cyl((.03,0,-.72),.50,.42,p['blue'],bev=.1); tor((.03,0,-.55),.5,.07,p['gold'])
def safe(p): r=mat('cr','#e8202c',.35,coat=.5); box((0,0,0),(2.0,1.6,2.0),r,.15); box((0,-.78,0),(1.7,.12,1.7),p['gold'],.1); box((0,-.84,0),(1.42,.12,1.42),r,.08); cyl((0,-.95,0),.42,.14,p['gold'],(math.pi/2,0,0),.04); cyl((0,-1.03,0),.28,.08,r,(math.pi/2,0,0),.02); tube([(-.3,-1.1,0),(.3,-1.1,0)],.06,p['gold']); tube([(0,-1.1,-.3),(0,-1.1,.3)],.06,p['gold']); [box((-1.0,-.6,z),(.18,.3,.36),p['gold'],.05) for z in(-.55,.55)]
def gift(p): v=mat('gv','#8a4bf0',.25,coat=.8); c=mat('gc','#4fc4ff',.25,coat=.8); box((0,0,-.2),(1.8,1.5,1.2),c,.08); box((0,0,.52),(2.0,1.7,.4),v,.08); [box((0,0,z),(.36,1.76 if z>.3 else 1.56,.46 if z>.3 else 1.22),p['gold'],.04) for z in(.52,-.2)]; [tube([(0,-.1,.75),(s*.5,-.1,1.25),(s*.85,-.1,1.0),(s*.45,-.1,.76),(0,-.1,.78)],.13,p['gold']) for s in(-1,1)]; sph((0,-.12,.82),.2,p['gold'],seg=24)
def watch(p): g=p['gold']; cyl((0,0,0),.95,.32,g,(math.pi/2,0,0),.08); cyl((0,-.14,0),.76,.1,p['white'],(math.pi/2,0,0),.02); cyl((0,0,1.08),.14,.3,g); cyl((0,0,1.27),.24,.16,g,bev=.05); tube([(0,-.22,0),(-.4,-.22,.0)],.06,p['black']); tube([(0,-.22,0),(0,-.22,.45)],.05,p['black']); [box((.62*math.cos(a),-.2,.62*math.sin(a)),(.09,.04,.09),p['black'],.01) for a in[i*math.pi/2 for i in range(4)]]
def tv(p): r=mat('cr','#e8202c',.35,coat=.5); box((0,0,0),(2.3,1.1,1.8),r,.28,6); box((-.1,-.5,.0),(1.65,.2,1.3),mat('scr','#232a5c',.25,coat=.8),.16); text3d('AD',FONT,.85,p['white'],.03,.012,(-.1,-.63,-.0),(math.pi/2,0,0)); tube([(-.85,-.72,-.5),(.65,-.72,.5)],.08,mat('cr2','#ff3a2a',.3)); [tube([(0,0,.8),(s*.55,0,1.4)],.045,p['silver']) for s in(-1,1)]; [sph((s*.55,0,1.42),.1,p['gold'],seg=16) for s in(-1,1)]; [box((s*.7,0,-1.0),(.25,.5,.3),p['gold'],.06) for s in(-1,1)]
def balls(p,L,r=.55):
    q=PC.P(); random.seed(4)
    for c in L: 
        if len(c)==3: c=(*c,(random.uniform(-.5,.5),random.uniform(-.4,.4),random.uniform(-.6,.6)))
        group(lambda:(PC.ball(q,r,True)),c[:3],(math.pi/2+c[3][0],c[3][1],c[3][2]))
def crate(p):
    a=mat('cr0','#b5692a',.6,bump=.2,bscale=5); b=mat('cr1','#8a4c1a',.6,bump=.2,bscale=5)
    for y in(-.62,.62):
        for i in range(3): box((0,y,.2+i*.4),(2.6,.14,.36),[a,b,a][i],.04)
    for x in(-1.25,1.25):
        for i in range(3): box((x,0,.2+i*.4),(.14,1.3,.36),a,.04)
        for y in(-.66,.66): box((x*1.02,y,.62),(.22,.18,1.35),b,.04)
    box((0,0,.05),(2.5,1.2,.1),b,.01); balls(p,[(-.75,-.1,1.25),(0,-.15,1.2),(.75,-.1,1.25),(-.4,.25,1.75),(.4,.2,1.78),(0,-.35,1.62),(.95,.3,1.55),(-.95,.3,1.55),(0,.45,2.1)],.42); balls(p,[(1.75,-.7,.3),(1.35,-1.1,.12),(-1.65,-.6,.3)],.40)
def knightbust(p):
    b=mat('mkb','#2a6bff',.25,.3,coat=.7); lathe((0,0,0),[(.95,-1.3),(1.0,-1.25),(1.0,-.95),(.9,-.9)],mat('or','#ffa21c',.4,coat=.4)); lathe((0,0,0),[(.6,-.95),(.85,-.5),(.8,0),(.45,.25)],b); sph((0,0,.75),(.62,.62,.72),b); box((0,-.56,.78),(.86,.18,.2),p['slot'],.05); tube([(0,-.62,.7),(0,-.66,.1)],.06,p['gold']); tor((0,0,.32),.5,.08,p['gold']); tube([(0,0,1.4),(.1,.1,1.95),(.7,.15,1.9),(.85,.1,1.4)],.24,p['feather'],[.6,1.2,1,.1]); [sph((s*.85,0,-.05),(.36,.36,.32),b) for s in(-1,1)]
def logic(p): q=PC.P(); group(lambda:(PC.logmachine(q),group(lambda:PC.logbar(q),(1.1,0,0)),group(lambda:PC.logcap(q),(1.6,0,0))),(-.45,0,0))
def vaulti(p): q=PC.P(); PC.vault(q); PC.vault_plate(q); [box((0,-.62+i*.31,.77),(1.6,.03,.03),mat('dcyan','#2b93dd',.35),0) for i in range(5)]; [group(lambda:PC.bolt(q),(x,y,0)) for x in(-.7,.7) for y in(-.7,.7)]
def rot(p): q=PC.P(); [group(lambda:PC.rotor_arm(q),(0,0,0),(0,0,a)) for a in(.5,.5+math.pi/2)]; PC.rotor_hub(q)
def ches(p): q=PC.P(); PC.chest_body(q); PC.chest_lid(q)
def barr(p): q=PC.P(); PC.barrier(q,2)
def tray(p): q=PC.P(); PC.chest_tray(q); [sph(((-.4,.4)[i%2],(-.4,.4)[i//2],.86),.33,mat('orb'+c,c,.2,coat=.9)) for i,c in enumerate(['#ffc92b','#3aa5ff','#ff4a2a','#35c22d'])]
def bigball(p): balls(p,[(0,0,0,(.02,.0,.07))],1.0)
def three(p): balls(p,[(-.62,0,.45,(.2,-.2,.2)),(.62,0,.45,(.2,.2,-.2)),(0,-.4,-.5,(0,0,0))],.72)
def tntl(p):
    q=PC.P(); PC.tnt(q); k=mat('tntk','#3a1512',.35,coat=.6); box((0,-.01,1.15),(.98,.50,.08),q['gold'],.07,5); box((0,-.01,1.18),(.88,.40,.08),mat('tntw','#fff3dc',.4,coat=.4),.05,5)
    bar=lambda x,y,w,h,r=0: box((x,y-.01,1.235),(w,h,.07),k,.028,4,(0,0,r))
    for x in(-.27,.27): bar(x,.095,.22,.075); bar(x,-.02,.08,.26)
    for x in(-.075,.075): bar(x,0,.07,.27)
    bar(0,0,.065,.27,.50)
def stagep(p):
    wd=mat('stf','#a8562a',.45,bump=.15,coat=.3,var=.15,vscale=2); box((0,2.2,3),(12,.2,9),mat('stb','#1b49b8',.7),0); box((0,-1.5,-1.6),(12,8,.4),wd,.02)
    for i in range(9): box((-5+i*1.25,0,-1.39),(.03,8,.02),mat('kdbrown','#3b1c10',.6),0)
    for s in(-1,1):
        for i in range(6): tube([(s*(2.7+i*.34),1.2-.3*(i%2),7),(s*(2.9+i*.32),1.0-.3*(i%2),3.4),(s*(3.5+i*.22),1.1,1.2),(s*(3.1+i*.32),1.0,-1.5)],.36,mat('rc','#d3141f',.55,sheen=.5))
        tor((s*4.1,.9,1.4),1.0,.12,p['gold'],sc=(1,.6,1))
    lathe((0,-.2,-1.4),[(2.3,0),(2.4,.08),(2.4,.3),(2.25,.36),(2.05,.38),(2.05,.55),(1.95,.62)],p['gold']); cyl((0,-.2,-.80),1.85,.12,mat('rv','#e01a26',.5,sheen=.4),bev=.04)
    for x,y,n,sd in((-2.9,-.8,14,3),(2.9,-.8,14,4)): pile((x,y,-1.35),n,.9,.6,.8,.42,sd,2)
def awning(p):
    for i in range(14): x=-6.5+i; m=[mat('aw0','#e0202c',.6,sheen=.2),mat('aw1','#fff3e2',.6,sheen=.2)][i%2]; tube([(x,.2,.7),(x,-.1,.45),(x,-.35,.0)],.5,m); sph((x,-.35,.0),(.5,.3,.42),m,seg=24)
def ttl(rows,cols,ol,off,rot=0):
    pass
def flat(n,h):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); c=[int(h[i:i+2],16)/255 for i in(1,3,5)]; e.inputs[0].default_value=[*( (v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c),1]; o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); return m
def title(txt,face,edge,size,y=0,arc=0,h=.16,sp=1.0,rim=None):
    f=bpy.data.fonts.load(FONT,check_existing=True); xs=[];x=0
    os_=[]
    for ch in txt:
        if ch==' ': x+=size*.22; continue
        o=text3d(ch,FONT,size,face,h,.05); bpy.context.view_layer.update(); w=o.dimensions.x; os_.append((o,x+w/2,ch)); x+=w*.93*sp
    for o,cx,ch in os_:
        u=cx-x/2; a=-arc*u; o.location=(u,-arc*u*u/2+y,0); o.rotation_euler=(0,0,a)
        e=text3d(ch,FONT,size,edge,h*.75,.05,off=.045); e.data.bevel_depth=.11; e.location=(u,-arc*u*u/2+y,-.14); e.rotation_euler=(0,0,a)
        if rim: r=text3d(ch,FONT,size,rim,h*.5,.05,off=.045); r.data.bevel_depth=.20; r.location=(u,-arc*u*u/2+y,-.5); r.rotation_euler=(0,0,a)
    return os_
def T_well(p): 
    g=mat('tg','#ffc21c',.25,.05,coat=.8); title('Well Done!',g,flat('te','#c8620a'),2.0,arc=.035,rim=flat('tc','#fff1dc')); 
def T_unl(p): title('Unlocked!',mat('tg','#ffc21c',.25,.05,coat=.8),flat('tb','#1546d6'),2.0,arc=.03,rim=flat('tn','#0c2a92'))
def T_fun(p): title('Having Fun?',mat('tg','#ffc21c',.25,.05,coat=.8),flat('tb','#1546d6'),2.0,arc=.03,rim=flat('tn','#0c2a92'))
def T_royal(p): title('ROYAL',mat('tg','#ffc21c',.25,.05,coat=.8),flat('tr','#8d0f20'),2.0,arc=.02)
def T_bust(p): title('BUSTERS',mat('tw','#ffffff',.25,coat=.8),flat('tr','#8d0f20'),2.0)
def shieldl(p):
    q=[(-3.9,1.5),(-3.4,2.0),(0,2.75),(3.4,2.0),(3.9,1.5),(3.6,-1.5),(3.0,-1.95),(0,-2.75),(-3.0,-1.95),(-3.6,-1.5)]; poly(smoothpts([(x,y) for x,y in q],1),.5,p['gold'],bev=.16); poly([(x*.93,y*.91) for x,y in q],.5,flat('lr','#b01230'),(0,0,.1),bev=.1)
J={ # name:(fn,w,h,ortho,tilt,frame) frame 'b' board pieces stood up
 'coin':(lambda p:group(lambda:coin(1),(0,0,0),(math.pi/2,0,0)),256,256,2.25,86),'heart':(lambda p:heart(mat('hr','#f01a2c',.22,coat=.9)),256,256,2.2,88),
 'piggy':(pig,640,640,3.95,78,(.12,0,.22)),'nav-shop':(stall,256,256,3.3,72,(0,0,1.15)),'nav-castle':(castle,256,256,4.3,74,(0,0,1.7)),'nav-lock':(lambda p:lock(p['gold'],mat('dg','#e8960f',.25,.5,coat=.5)),256,256,2.6,86,(0,0,.45)),
 'lock-grey':(lambda p:lock(mat('lg','#c9cde0',.3,.2,coat=.5),mat('ld','#9aa0bd',.3,.3)),160,160,2.7,88,(0,0,.45)),'hand':(hand,256,256,2.75,88,(0,0,.25)),'safe':(safe,320,320,2.9,74),'gift':(gift,320,320,2.9,72,(0,0,.3)),'watch':(watch,160,160,2.7,88,(0,0,.2)),'tv':(tv,320,320,3.2,84,(0,0,.15)),
 'ball-large':(bigball,256,256,2.1,90),'booster-unlimited':(three,320,320,2.9,84),'ball-crate':(crate,380,320,4.6,58,(0,0,.85)),
 'booster-drill':(lambda p:stand(lambda q:PC.drill(PC.P()),p,72,0),320,320,2.05,86,(0,0,.32)),'booster-glove':(lambda p:stand(lambda q:PC.glove(PC.P()),p,72),320,320,1.62,86,(.1,0,.12)),'booster-tnt':(lambda p:stand(tntl,p,76),320,320,1.95,86,(0,0,.22)),
 'obs-2':(lambda p:stand(barr,p,60),512,512,2.3,90,(0,0,.1)),'obs-3':(lambda p:stand(ches,p,60),512,512,2.5,90,(0,0,.2)),'obs-7':(lambda p:stand(rot,p,55),512,512,2.0,90,(0,0,.25)),'obs-5':(lambda p:stand(vaulti,p,60),512,512,2.6,90,(0,0,.3)),'obs-4':(lambda p:stand(logic,p,52),512,512,2.5,90,(0,0,.25)),'obs-6':(knightbust,512,512,4.0,84,(0,0,.25)),
 'pile-1':(lambda p:pile((0,0,0),4,.7,.5,.3,.5,3,1),320,256,3.0,64,(0,0,.4)),'pile-2':(lambda p:pile((0,0,0),12,1.0,.7,.6,.5,5,3),320,256,3.6,64,(0,0,.5)),'pile-3':(lambda p:pile((0,0,0),46,1.4,.9,1.2,.48,7,5),320,256,4.2,64,(0,0,.7)),
 'pig-stage':(stagep,900,1000,8.2,80,(0,0,2.3)),'awning':(awning,1080,128,10.8,84,(0,0,.0)),
 'star':(lambda p:heart(mat('stg','#ffc21c',.25,.1,coat=.8),.34,starP()),256,256,2.3,88),'star-off':(lambda p:heart(mat('sto','#b9a7b0',.5,coat=.2),.34,starP()),256,256,2.3,88),
 't-well':(T_well,1000,300,6.7,0),'t-unlocked':(T_unl,900,280,6.1,0),'t-having':(T_fun,1100,300,7.6,0),'t-royal':(T_royal,720,330,4.5,0),'t-busters':(T_bust,900,330,5.6,0),'logo-shield':(shieldl,900,640,9,0)}
if __name__=='__main__':
    for k in os.environ['W'].split():
        v=J[k]; reset(); CO.clear(); LM.clear(); p=CM(); v[0](p); c=v[5] if len(v)>5 else (0,0,0)
        if v[4]==0:
            light('SUN',(-4,6,9),2.6,.3); world('#ffffff',.75); camera((0,0,0),v[3],v[1],v[2],tilt=0)
        else: lit(*({'coin':(1.42,1),'nav-lock':(1.25,1),'watch':(1.2,1),'pig-stage':(1,2.1,(0,0,1.6)),'awning':(1,1.6,(0,0,0))}.get(k,()))); camera(c,v[3],v[1],v[2],tilt=v[4])
        bpy.context.scene.camera.data.sensor_fit='HORIZONTAL'
        if k=='ball-large':
            for o in bpy.data.objects:
                if o.type=='LIGHT' and o.visible_glossy: o.data.size*=1.9; o.data.energy*=1.5
        if v[1]<=640 and v[3]: bpy.context.scene.cycles.max_bounces=6
        if k.startswith('t-'):
            L=sorted({round(o.location.x,4) for o in bpy.data.objects if o.type=='CURVE' or o.type=='FONT'})
            for i,x in enumerate(L):
                for o in bpy.data.objects:
                    if o.type in('FONT','CURVE'): o.hide_render=abs(o.location.x-x)>.001
                render('%s-%02d'%(k,i),24)
        else: render('i-'+k,64)
