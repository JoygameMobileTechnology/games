import os; GY=float(os.environ.get('GY','5.4'))
import sys; sys.path.insert(0,'.')
from props import *; from folk import *; from rig import *
W=os.environ.get('W','court home load shop'); Q=int(os.environ.get('SMP',24))
def sc(w,h,scale=100): s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.cycles.max_bounces=4; return s
def X(px): return (px-540)/100
def Y(py): return (1200-py)/100
def grass(verts,z,n,L=.13,m=None):
    o=mesh([(x,y,z) for x,y in verts],[tuple(range(len(verts)))],mat('soil','#3c8a0c',.9)); act(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); fur(o,L,n,rad=.022); o.data.materials.clear(); o.data.materials.append(mat('grass','#5cb81a',.7,var=.16,vscale=.9)); return o
if 'court' in W:
    reset(); sc(1440,2400); T=math.radians(-60)
    def G(fn,px,py,s=1,z=0): return group(fn,(X(px),Y(py),z),(T,0,0),s)
    # back brick wall
    random.seed(9)
    for r in range(4):
        x=-9+.5*(r%2)*.8
        while x<9: w=random.uniform(.7,1.1); box((x+w/2,Y(18+r*42),-2),(w-.05,.38,.5),mat('br%d'%random.randrange(3),['#9b8463','#8d7656','#a8906c'][random.randrange(3)],.85,bump=.3,bscale=6),.05); x+=w
    box((0,Y(80),-2.4),(20,2.4,.4),mat('mort','#6f5c42',.9),0); box((0,Y(260),-2.2),(20,2.8,.3),mat('bushin','#1d5c0c',.9),0)
    for i in range(16): bush((X(-160+i*95),Y(215+(i%2)*30),-1.7),.55)
    for px,py,r in((95,165,.86),(385,92,.92),(695,92,.92),(985,165,.86),(-90,150,1.0),(1170,150,1.0),(230,120,.6),(850,120,.6)): bush((X(px),Y(py),-1.0),r)
    for px in(-120,60,345,470,610,735,1020,1200): bush((X(px),Y(268),-.4),.62,(1.25,.62,.8),.085,1500)
    G(lambda:courses(-9,9,0,.95,.2,.6,.48,3),540,395,z=-.35); G(lambda:courses(-1.0,1.0,0,1.5,.1,.6,.5,4),370,395,z=-.2); G(lambda:courses(-1.0,1.0,0,1.5,.1,.6,.5,7),710,395,z=-.2)
    G(lambda:tower(seed=2),241,398); G(lambda:tower(seed=5),839,398)
    def gate():
        for s in(-1,1): group(lambda:(courses(-.31,.31,0,2.75,0,.8,.55,6+s,r=.07),box((0,0,.1),(.74,.9,.24),stone(1),.06),box((0,0,3.0),(.66,.82,.6),stone(2),.09)),(s*1.38,0,0))
        A=[(1.12*math.cos(a),1.35+1.12*math.sin(a)) for a in [math.pi*i/20 for i in range(21)]]; O=[(-1.12,0)]+[(-1.5,0),(-1.5,2.35),(-.8,2.72),(.8,2.72),(1.5,2.35),(1.5,0),(1.12,0)]+A
        poly(O,.5,stone(0),(0,.05,0),(math.pi/2,0,0),bev=.05)
        for i in range(9): a=math.pi*(i+.5)/9; box((1.24*math.cos(a),-.22,1.35+1.24*math.sin(a)),(.30,.24,.36),stone(2 if i%2 else 1),.05,rot=(0,-a,0))
        wd=[mat('wd%d'%i,c,.55,bump=.2,bscale=5,coat=.1) for i,c in enumerate(['#b5651d','#a45816','#c07026'])]
        for i in range(8): box((-.98+.28*i,.0,1.25),(.26,.16,2.5),wd[i%3],.03)
        box((0,-.1,1.2),(.05,.1,2.4),wd[1],.01); g=mat('kgold','#ffb21c',.25,.55,coat=.6)
        for s in(-1,1):
            for z in(.45,1.45): box((s*.68,-.13,z),(.74,.08,.17),g,.03); sph((s*.36,-.16,z),(.11,.06,.11),g,seg=16)
            tor((s*.17,-.16,.95),.1,.03,g,(math.pi/2,0,0))
    G(gate,540,392)
    # side walls
    for s in(-1,1):
        box((s*(X(1080-85)+4.0),Y(1050),.0),(8,13.6,.5),stone(1),.05)
        box((s*(X(1080-96)),Y(1050),-.12),(.24,13.2,.3),stone(2),.05)
        for i in range(8): box((s*(X(1010)+2.0),Y(465+i*168),.42),(4.0+.0,1.02,.5),stone(2),.10); 
        for i in range(8): box((s*(X(1024)+2.0),Y(549+i*168),.32),(4.0,.58,.34),stone(0),.07)
        for i in range(9): box((s*(X(1190)+1.5),Y(420+i*160),.8),(3.0,1.5,.5),stone(i%3),.10)
        for px,py,r in((22,318,.40),(60,372,.24)): bush((s*X(1080-px),Y(py),.6),r,size=.16,n=420)
        for px,py,q in((48,296,.16),(26,352,.17),(76,348,.12)): flower((s*X(1080-px),Y(py),1.35),q,(-.3,s*.2,0))
    # floor
    a=mat('ck0','#f1d9ae',.8,bump=.05,bscale=5,var=.02); b=mat('ck1','#dfb98f',.8,bump=.05,bscale=5,var=.02); cw=8.67/9
    for r in range(13):
        for c in range(9): mesh([(X(106)+cw*c,Y(388+99.4*r),-.25),(X(106)+cw*(c+1),Y(388+99.4*r),-.25),(X(106)+cw*(c+1),Y(388+99.4*(r+1)),-.25),(X(106)+cw*c,Y(388+99.4*(r+1)),-.25)],[(0,3,2,1)],a if (r+c)%2 else b,smooth=False)
    box((0,Y(1701),-.05),(9.3,.40,.4),stone(2),.10); box((0,Y(1718),-.25),(9.3,.2,.6),stone(1),.05)
    # ledge + ring + lawn
    L=[(X(-200),Y(1735)),(X(300),Y(1735)),(X(395),Y(1850)),(X(395),Y(1995)),(X(-200),Y(1995))]; poly(L,.5,stone(0),(0,0,-.35),bev=.06); poly([(X(-200),Y(1738)),(X(292),Y(1738)),(X(330),Y(1785)),(X(-200),Y(1785))],.5,stone(2),(0,0,-.28),bev=.05)
    box((X(980),Y(1978),-.25),(5.4,.30,.5),stone(2),.08)
    ring=[(X(540)+2.18*math.cos(t),Y(1985)+2.18*math.sin(t)) for t in [math.pi*i/40 for i in range(41)]]; poly(ring+[(X(322),Y(2040)),(X(758),Y(2040))][::1],.5,stone(2),(0,0,-.22),bev=.07)
    ring2=[(X(540)+2.0*math.cos(t),Y(1985)+2.0*math.sin(t)) for t in [math.pi*i/30 for i in range(31)]]; grass([(X(1300),Y(1992)),]+ring2+[(X(-220),Y(1992)),(X(-220),Y(2440)),(X(1300),Y(2440))],.06,330000,.12)
    for s in(-1,1): G(lambda:tower(1.36,2.3,8,True),540+s*545,2100,1,.3)
    for s in(-1,1): bush((s*8.0,Y(2070),.3),1.1); bush((s*7.6,Y(1850),.0),1.0)
    light('SUN',(-5,8,11),2.7,.22,(1,.955,.88)); light('AREA',(6,-6,12),300,8,(.95,.95,1)); world('#e8ecff',.42)
    camera((0,0,0),24,1440,2400,tilt=0); bpy.context.scene.camera.data.sensor_fit='VERTICAL'; render('courtyard',Q)
def sky(top,bot,z=60):
    m=bpy.data.materials.new('sky'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); e=n.new('ShaderNodeEmission'); o=n.new('ShaderNodeOutputMaterial'); t=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); l.new(t.outputs['Window'],s.inputs[0]); l.new(s.outputs[1],r.inputs[0]); l.new(r.outputs[0],e.inputs[0]); l.new(e.outputs[0],o.inputs[0]); r.color_ramp.elements[0].position=.5; r.color_ramp.elements[0].color=srgb(bot); r.color_ramp.elements[1].position=1; r.color_ramp.elements[1].color=srgb(top); return m
def cloud(c,s,seed):
    random.seed(seed); m=mat('cloud','#ffffff',1,emit=.42); P=[((0,0,0),(1,.5,.34))]
    for i in range(11): x=random.uniform(-1.15,1.15); h=(1-abs(x)/1.35); P.append(((x,random.uniform(-.2,.2),h*random.uniform(.15,.75)),(random.uniform(.22,.42)*(.55+h*.6),)*3))
    P+=[((-1.3,0,-.1),(.6,.3,.16)),((1.35,0,-.1),(.65,.3,.15))]; o=blob(P,m,.045,3); o.location=c; o.scale=(s,s,s*.85)
def tree(c,s,seed=1):
    random.seed(seed); cyl(Vector(c)+Vector((0,0,1.2*s)),.25*s,2.6*s,mat('trunk','#8a5426',.8,bump=.3),bev=0)
    for x,y,z,r in((0,0,3.6,1.25),(-.9,-.2,2.9,.95),(.9,-.1,3.0,1.0),(.2,-.5,2.7,.95),(-.3,.0,4.4,.85)): bush(Vector(c)+Vector((x,y,z))*s,r*s)
def crate(w=1,h=.8):
    a=mat('cr0','#c07a34',.6,bump=.2,bscale=5); b=mat('cr1','#96561d',.6,bump=.2,bscale=5)
    for i in range(4): box((0,0,h*(i+.5)/4),(w*.94,w*.94,h/4-.03),a,.02)
    for x in(-1,1):
        for y in(-1,1): box((x*w*.46,y*w*.46,h/2),(w*.14,w*.14,h+.04),b,.03)
    box((0,-w*.5,h/2),(w*1.1,.05,.11),b,.02,rot=(0,math.atan(h/w),0))
if 'home' in W:
    reset(); sc(1440,2400); F=1867
    def at(px,py,d): return Vector(((px-540)*d/F,d,3-(py-1150)*d/F))
    def gz(px,d): return Vector(((px-540)*d/F,d,0))
    m=sky('#0a7cf0','#8fd4ff'); mesh([(-200,190,-80),(200,190,-80),(200,190,150),(-200,190,150)],[(0,1,2,3)],m)
    for px,py,s,sd in((230,640,17,3),(930,470,19,5),(500,830,9,8),(1090,730,13,11),(-90,900,14,2),(1230,880,12,4)): cloud(at(px,py,150),s,sd)
    hz=mat('hill','#6fb7c9',.9); 
    for px,r in((0,38),(350,30),(800,40),(1200,34)): sph(gz(px,140)+Vector((0,0,-12)),(r,12,20),hz)
    hs=mat('hazest','#9fb6d8',.9); hr=mat('hazer','#6f8fd0',.8)
    for px,h,w in((505,9,1.6),(560,7,1.4),(1060,13,2.4),(1010,9,1.8),(1120,9,2)): c=gz(px,110); cyl(c+Vector((0,0,h/2)),w,h+4,hs,bev=0); cyl(c+Vector((0,0,h+4)),w*1.3,4.5,hr,bev=0,r2=.05)
    for i in range(16): px=-120+i*90; bush(gz(px,70+(i%3)*6)+Vector((0,0,1.6+(i*7%5)*.5)),3.4+(i*5%4)*.6,size=.07)
    tree(gz(-10,28),2.3,2); tree(gz(320,48),2.2,3); tree(gz(1120,40),2.4,5)
    courses2=lambda x0,x1,d:group(lambda:(courses(x0,x1,0,3.0,0,.8,.75,4,r=.06),box(((x0+x1)/2,0,3.1),(x1-x0,1.1,.3),stone(2),.08)),(0,d,0))
    courses2(-14,7.2,37); courses2(13.6,24,37)
    for x in(6.6,14.0): group(lambda:(courses(-.9,.9,0,6.2,0,1.6,1.0,5,r=.08),box((0,0,6.4),(2.3,2.1,.5),stone(2),.12),box((0,0,.2),(2.3,2.1,.5),stone(1),.1)),(x,36.4,0))
    for i in range(23): a=math.pi*i/22; bush((10.3-4.35*math.cos(a),36.4,6.6+3.7*math.sin(a)),1.05,size=.12,n=900)
    g=mat('kgold','#ffb21c',.25,.55,coat=.6)
    for i in range(9): x=7.7+i*.65; tube([(x,37,.6),(x,37,3.2+2.2*math.sin(math.pi*(i+.5)/9))],.13,g)
    for z in(1.0,2.7,4.0): tube([(7.5,36.95,z),(13.1,36.95,z)],.13,g)
    tube([(7.5+5.6*i/16,36.95,3.3+2.4*math.sin(math.pi*i/16)) for i in range(17)],.17,g)
    for i in range(4): box((10.3,35.4-i*1.0,.5-i*.14),(6.4+i*.5,1.2,.55-i*.14),stone(i%3),.07)
    for px,d,r in((40,30,1.6),(-60,24,1.6),(700,33,1.2),(1130,28,1.7),(1200,20,1.5),(330,35,1.3),(480,36,1.1)): c=gz(px,d); bush(c+Vector((0,0,r*.6)),r); 
    for px,d,s in((20,23,.2),(-10,22,.22),(1110,26,.2),(1090,27,.18)): 
        for j in range(3): flower(gz(px+j*22,d-1.5)+Vector((0,0,1.5+.4*(j%2))),s,(math.pi/2,0,0))
    # banner stand, dummy, spears, crates, target
    wd=mat('crw','#8f4f1c',.6,bump=.2)
    def stand():
        for x in(-1.1,1.1): cyl((x,0,3),.13,6.4,wd,bev=.02); sph((x,0,6.3),.22,g,seg=16)
        cyl((0,0,5.8),.13,3.0,wd,(0,math.pi/2,0),.02); banner(1.5,3.3,-.05,4.05,mat('redb','#d81a24',.6,sheen=.3),True)
    group(stand,gz(160,20.5),s=.98)
    dm=mat('dummy','#e0a860',.75,bump=.25,bscale=8); 
    def dummy(): cyl((0,0,1.5),.16,3,wd); lathe((0,0,0),[(.42,1.5),(.62,1.9),(.72,2.6),(.62,3.2),(.3,3.4)],dm); sph((0,0,4.0),(.52,.5,.58),dm); cyl((0,0,3.42),.3,.12,wd); cyl((0,0,2.95),.17,3.1,dm,(0,math.pi/2,0),.04); [sph((s*1.55,0,2.95),.26,dm) for s in(-1,1)]; [sph((s*.18,-.47,4.08),.06,mat('kblack','#120d12',.4)) for s in(-1,1)]; poly(crown(.3),.06,wd,(0,-.70,2.45),(math.pi/2,0,0),bev=.02); box((0,0,.15),(1.7,1.5,.3),wd,.06)
    group(dummy,gz(92,17),s=.85)
    def spears():
        crate(1.15,1.3)
        for i in range(5): a=(i-2)*.13; o=group(lambda:(cyl((0,0,1.5),.05,3,wd,bev=0),lathe((0,0,3),[(.05,0),(.16,.15),(.0,.6)],mat('kdsilver','#8f97ab',.3,.7),seg=12)),((i-2)*.18,.1*(i%2),0),(0,a,0),.85)
    group(spears,gz(222,18.5)); group(lambda:crate(1.0,.85),gz(330,20)); group(lambda:crate(1.1,.95),gz(985,18.5)); group(lambda:crate(.8,.7),gz(1080,16.5))
    def target():
        for r,c,k in((1.5,'#d9a15a',0),(1.25,'#d81a24',.05),(.95,'#fff4e0',.1),(.62,'#d81a24',.15),(.3,'#ffc02a',.2)): cyl((0,-k,1.6),r,.3,mat('tg'+c,c,.6),(math.pi/2,0,0),.04)
    group(target,gz(1130,17.5),(0,0,-.5))
    grass([(-60,1.5),(60,1.5),(60,60),(-60,60)],0,10,.1); 
    gr=grass([(-9,2.5),(9,2.5),(16,15),(-16,15)],.02,420000,.16); grass([(-16,15),(16,15),(26,36),(-26,36)],.02,260000,.24)
    for px,py in((165,1575),(60,1500),(250,1630),(900,1480),(1010,1600),(420,1470),(700,1430),(60,1640),(1090,1960),(-60,1720),(1180,1700)):
        d=3*F/(py-1150); random.seed(px); pts=smoothpts([((.75+.2*random.random())*math.cos(a),(.55+.15*random.random())*math.sin(a)) for a in [i*math.pi/4 for i in range(8)]],5); poly([(x*d*.075,y*d*.09) for x,y in pts],.16,mat('step','#d9b98c',.8,bump=.2,bscale=4),gz(px,d)+Vector((0,0,.1)),bev=.05)
    for s in(-1,1):
        for i in range(7): px=540+s*(500+(i*37%130)); py=2010+(i*53%330); bush(at(px,py,4.6),.42+.1*(i%3),size=.24,n=260)
        for i in range(4): flower(at(540+s*(425+i*45),1965+(i*97%240),4.0),.075,(math.pi/2+.2,0,0))
    light('SUN',(-6,-7,11),3.6,.15,(1,.95,.86)); world('#bfe0ff',.75)
    c=camera((0,0,3),1,1440,2400,persp=50); c.matrix_world=Matrix.Translation((0,0,3))@Matrix.Rotation(math.pi/2,4,'X'); c.data.sensor_fit='VERTICAL'; c.data.sensor_height=24; c.data.lens=24*F/2400; c.data.shift_y=-50/2400
    render('home',Q,False)
if 'load' in W:
    reset(); sc(1440,2400); p=CM(); tl=math.radians(68); S_,C_=math.sin(tl),math.cos(tl)
    def P_(px,py,y): return Vector((X(px),y,(Y(py)-y*C_)/S_))
    m=sky('#1a6cf0','#cfe9ff'); mesh([(-30,90,-60),(30,90,-60),(30,90,80),(-30,90,80)],[(0,1,2,3)],m)
    for px,py,s,sd in((60,760,2.0,3),(420,920,1.5,6),(870,870,2.1,5),(-60,960,1.6,9),(1130,960,1.6,2)): cloud(P_(px,py,60),s,sd)
    for i,(px,py,r,c) in enumerate(((150,1130,5,'#7fb0d8'),(900,1130,6,'#86b6da'),(500,1150,6,'#7fae9c'),(60,1215,5,'#7fb04c'),(1000,1215,6,'#86b84c'),(560,1240,6,'#6fa53c'))): sph(P_(px,py,50-i*3)+Vector((0,0,-r*.33)),(r,2,r*.42),mat('h'+c,c,.9))
    for i in range(18): bush(P_(-140+i*80,1215+(i*31%40),30),.32,(.8,.8,1.2),.12,500)
    group(lambda:(courses(-9,9,0,2.2,0,1,.7,3,r=.06),[box((-8+i*2.6,0,2.6),(1.35,1.1,.8),stone(2),.09) for i in range(7)]),P_(540,1460,7.0))
    box((0,GY,-4.6),(30,14,.3),mat('gnd','#5fae2e',.9,var=.1),0)
    BY=0
    def ch(fn,px,py_head,y,s,rz=0,hz=3.6):
        q=P_(px,py_head,y); group(fn,q-Vector((0,0,hz*s)),(0,0,rz),s)
    ch(lambda:(goat(p)),935,1165,3.0,1.3,-.25); ch(lambda:(lion(p),king_body(p)),545,1175,1.7,1.36,.0)
    def kn():
        hamster(p,2,0); body(p,False); arm(p,(-.78,0,2.42),(-1.2,-.4,1.9),(-.75,-1.1,1.7),-1); arm(p,(.78,0,2.42),(1.3,-.5,1.75),(1.75,-1.3,1.55),1); mitt(p,(1.85,-1.4,1.5)); sword(p,(-.9,-1.2,1.75),(-.1,0,-1),1.3,1.0)
    ch(kn,95,1440,-.2,1.0,.42); ch(lambda:owl(p),990,1520,-.1,1.02,-.38)
    # table with map
    tz=P_(540,1690,-1.5).z; wood=mat('tbl','#8a3f1c',.45,bump=.15,bscale=3,coat=.3,var=.1); y0,y1=-9.2,-1.5
    box((0,(y0+y1)/2,tz-.2),(17,y1-y0,.4),wood,.08); box((0,y0+.15,tz-3.2),(17,.3,5.6),mat('tbl2','#6e2f14',.5,bump=.15,coat=.3,var=.1),.05)
    for i in range(9): box((-7.6+i*1.9,y0-.02,tz-3.2),(.12,.1,5.6),mat('tbl3','#53220d',.5),.02)
    mp=smoothpts([(-5.0,-3.4),(0,-3.55),(5.0,-3.4),(4.8,0),(4.9,3.3),(0,3.45),(-4.9,3.3),(-4.8,0)],6); poly(mp,.06,mat('map','#f0d9a4',.8,var=.06),(0,-5.5,tz+.04),bev=.02)
    def fl(P,c,z=.075): poly(smoothpts([(x*1.05,y*1.75) for x,y in P],6),.02,mat('m'+c,c,.8,var=.05),(0,-5.5,tz+z),bev=.004)
    fl([(-4.1,.9),(-2.8,1.5),(-1.4,1.2),(-1.2,.3),(-2.4,.0),(-3.8,.2)],'#c5cf85'); fl([(1.0,1.3),(2.6,1.6),(4.0,1.1),(3.8,.2),(2.2,.1),(1.1,.6)],'#c5cf85'); fl([(-1.2,-.4),(.8,-.2),(2.4,-.7),(2.0,-1.6),(-.4,-1.7),(-1.6,-1.1)],'#cfd592'); fl([(-4.2,-.5),(-2.9,-.3),(-2.3,-.9),(-3.0,-1.5),(-4.2,-1.4)],'#9cc7c4'); fl([(-.7,1.7),(.4,1.6),(.6,.7),(-.1,.2),(-.6,.8)],'#9cc7c4')
    tube([(-3.4,-4.4,tz+.09),(-1.2,-5.9,tz+.09),(.6,-4.6,tz+.09),(3.2,-6.6,tz+.09)],.035,p['red'])
    for i in range(40): random.seed(i); a=random.uniform(-4,4); b=random.uniform(-8.2,-2.6); cyl((a,b,tz+.2),.10,.26,mat('mtree','#5e9a3a',.8),bev=0,r2=.0,seg=10)
    def tw(c):
        m=p[c]; lathe((0,0,0),[(.40,0),(.40,.12),(.30,.16),(.26,.62),(.34,.70),(.34,.86)],m,seg=32); [box((.27*math.cos(a),.27*math.sin(a),.93),(.13,.13,.16),m,.02,rot=(0,0,a)) for a in [i*math.pi/3 for i in range(6)]]; cyl((0,0,1.25),.025,.8,p['dbrown'],bev=0); poly([(0,.16),(.42,0),(0,-.16)],.04,m,(0,0,1.5),(math.pi/2,0,0),bev=.01)
    for px,py,c in((240,1790,'blue'),(475,1800,'red'),(315,1905,'blue'),(585,1900,'red'),(870,1910,'blue')): q=(Y(py)-tz*S_)/C_; group(lambda:tw(c),(X(px),max(q,-8.6),tz+.08),s=1.0)
    for x,y,r in((4.5,-8.2,.25),(-4.9,-6.6,-.32)): cyl((x,y,tz+.3),.24,2.4,mat('map','#f0d9a4',.8),(0,math.pi/2,r),.03); tor((x,y,tz+.3),.25,.05,p['red'],(0,math.pi/2,r))
    for i,c in enumerate(('blue','brown','red')): box((5.6,-4.6,tz+.18+i*.34),(1.9,1.5,.30),p[c],.05,rot=(0,0,.15*i))
    B_=[(-2.6,1.2),(2.6,1.2),(2.35,-1.2),(1.2,-1.0),(0,-2.6),(-1.2,-1.0),(-2.35,-1.2)]; poly(B_,.08,p['gold'],(0,y0-.10,tz-1.0),(math.pi/2,0,0),bev=.03); poly([(x*.88,y*.88+.04) for x,y in B_],.08,p['red'],(0,y0-.15,tz-1.0),(math.pi/2,0,0),bev=.03); poly(fleur(1.05),.08,p['gold'],(0,y0-.22,tz-1.15),(math.pi/2,0,0),bev=.03)
    for s in(-1,1):
        c=P_(540+s*575,2150,-10.5); lathe(c,[(.3,-2.5),(.25,-1),(.75,-.5),(.95,.0),(.98,.18),(.85,.2)],p['gold'])
        for i in range(7): x=(i-3)*.2; tube([c+Vector((x,0,.1)),c+Vector((x*1.2+.1,0,.6)),c+Vector((x*.4,0,1.5-abs(i-3)*.22))],.2,mat('fl%d'%(i%2),['#ff8a10','#ffd23a'][i%2],.5,emit=1.3),[1,1,.05])
    light('SUN',(-6,-8,11),3.1,.35,(1,.95,.86)); soft((2,-22,6),2600,16,(1,.93,.88),(0,0,0),False); royal_mats(.8);  light('POINT',P_(60,2060,-10.6),120,1,(1,.6,.2)); light('POINT',P_(1020,2060,-10.6),120,1,(1,.6,.2)); royal_world('#dcecff','#c9b8c9','#6b3a1c',.62)
    camera((0,0,0),24,1440,2400,tilt=68); bpy.context.scene.camera.data.sensor_fit='VERTICAL'; render('loading',Q,False)
if 'shop' in W:
    reset(); sc(1440,640); p=CM()
    wall=mat('wall','#e9cfa4',.7); box((0,5,3),(20,.3,12),wall,0)
    for i in range(12): box((-8.8+i*1.6,4.8,3),(.10,.1,12),mat('wall2','#d8b684',.7),.03)
    box((0,4.7,.6),(20,.2,2.6),mat('panel','#a56a3a',.6,coat=.2),.05)
    gd=p['gold']; tor((0,4,3.4),2.35,.36,gd,(math.pi/2,0,0)); cyl((0,4.2,3.4),2.2,.3,mat('vd','#3d7a4c',.4,.3,coat=.4),(math.pi/2,0,0)); 
    for i in range(8): a=i*math.pi/4; tube([(0,3.8,3.4),(2.2*math.cos(a),3.8,3.4+2.2*math.sin(a))],.12,gd); sph((2.35*math.cos(a),3.6,3.4+2.35*math.sin(a)),.16,gd,seg=16)
    for z in(2.2,4.6): box((3.1,3.9,z),(1.0,.5,.7),gd,.1)
    for s in(-1,1):
        for i in range(5): tube([(s*(5.6+i*.32),3.4-.2*(i%2),6.4),(s*(5.7+i*.3),3.2-.2*(i%2),3.5),(s*(6.0+i*.2),3.3,2.6),(s*(5.8+i*.32),3.2,-.4)],.30,mat('curt','#1f7a46',.6,sheen=.4)); 
        tor((s*6.4,3.1,2.8),.85,.12,gd,(0,0,0),sc=(1,.6,1))
    for i in range(9): a=(i-4)*.33; tube([(-4.6,2.6,1.6),(-4.6+math.sin(a)*1.0,2.4,2.7+math.cos(a)*.7),(-4.6+math.sin(a)*2.0,2.2,2.5+math.cos(a)*1.0)],.16,mat('palm','#3c9a2a',.5,var=.15),[.5,1.3,.05])
    lathe((-4.6,2.6,0),[(.4,0),(.62,1.1),(.7,1.6),(.6,1.65)],mat('pot','#c65a2a',.5))
    pass
    group(lambda:owl(p),(0,.3,-.75),s=1.08)
    box((0,-1.2,-.2),(20,4.2,.5),mat('tbl','#8a3f1c',.45,bump=.15,bscale=3,coat=.3,var=.1),.08)
    for x,y,n,w,h,sd in((-3.6,-.6,110,1.9,1.5,2),(3.7,-.6,110,1.9,1.4,5),(-6.0,.2,90,1.6,2.0,7),(6.2,.2,90,1.6,1.9,9),(-1.7,-2.2,22,.9,.3,4),(1.8,-2.2,22,.9,.3,8)): pile((x,y,.05),n,w,.9,h,.36,sd,3)
    royal_light(1.15,(0,0,2.2),2.2); royal_mats(.8); camera((0,0,2.35),14.4,1440,640,tilt=80); bpy.context.scene.camera.data.sensor_fit='HORIZONTAL'; render('shop',Q,False)
