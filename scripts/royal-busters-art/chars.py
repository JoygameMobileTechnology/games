from lib import *
import bmesh
from mathutils.bvhtree import BVHTree
def CM():
    return dict(orange=mat('forange','#f5881f',.75),cream=mat('fcream','#fff0dc',.75),pink=mat('pink','#ff9c93',.5,sss=.2),fur=mat('fur','#ffffff',.8,vcol=True,sheen=.3),
     silver=mat('ksilver','#cbdaf3',.25,.42,coat=.6),dsilver=mat('kdsilver','#8f97ab',.3,.5),gold=mat('kgold','#ffc02a',.27,.18,coat=.9),red=mat('kred','#d3141f',.5,sheen=.3),blue=mat('kblue','#17589c',.6,sheen=.3),navy=mat('knavy','#1b2a5e',.6),
     black=mat('kblack','#120d12',.4),slot=mat('kslot','#26232e',.7),brown=mat('kbrown','#7a4220',.55),dbrown=mat('kdbrown','#3b1c10',.6),white=mat('kwhite','#ffffff',.18,coat=.8),iris=mat('kiris','#7a3a12',.15,coat=1),shine=mat('kshine','#ffffff',.2,emit=1.2),
     nose=mat('knose','#ff7f86',.25,coat=.6),mouth=mat('kmouth','#7c1420',.5),tongue=mat('ktongue','#ff6b6e',.4,coat=.3),steel=mat('ksteel','#d3e1f6',.2,.45,coat=.5),feather=mat('kfeather','#e01522',.55,sheen=.5,var=.12,vscale=6),green=mat('kgreen','#3f8f2a',.6,sheen=.3),purple=mat('kpurple','#5b2bb5',.6,sheen=.3))
def furmat(name,base,cream,ells,var=.10,side=None):
    """position-coloured fur; ells: [(cx,cz,rx,rz,soft,absx)] cream ellipses in x/z on the front half"""
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=.75; b.inputs['Sheen Weight'].default_value=.25
    def mm(op,a,c=None,d=None):
        x=n.new('ShaderNodeMath'); x.operation=op
        for i,v in enumerate((a,c,d)):
            if v is None: continue
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: l.new(v,x.inputs[i])
        return x.outputs[0]
    g=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Object'],sp.inputs[0]); X,Y,Z=sp.outputs; AX=mm('ABSOLUTE',X); k=0.0
    for cx,cz,rx,rz,soft in ells:
        dx=mm('DIVIDE',mm('SUBTRACT',AX,cx),rx); dz=mm('DIVIDE',mm('SUBTRACT',Z,cz),rz); d=mm('ADD',mm('MULTIPLY',dx,dx),mm('MULTIPLY',dz,dz)); r=n.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs['From Min'].default_value=1; r.inputs['From Max'].default_value=1-soft; l.new(d,r.inputs['Value']); k=mm('MAXIMUM',k,r.outputs[0])
    k=mm('MULTIPLY',k,mm('LESS_THAN',Y,.35)); x=n.new('ShaderNodeMix'); x.data_type='RGBA'; ci=[i for i in x.inputs if i.type=='RGBA']; ci[0].default_value=srgb(base); ci[1].default_value=srgb(cream); l.new(k,x.inputs[0]); co=[o for o in x.outputs if o.type=='RGBA'][0]
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=9; l.new(g.outputs['Object'],t.inputs['Vector']); h=n.new('ShaderNodeHueSaturation'); l.new(co,h.inputs['Color']); r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=1-var; r.inputs['To Max'].default_value=1+var; l.new(t.outputs['Fac'],r.inputs['Value']); l.new(r.outputs[0],h.inputs['Value']); l.new(h.outputs[0],b.inputs['Base Color']); l.new(h.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.10; M[name]=m; return m
def fur(o,length=.075,n=60000,m=None,rad=.012,bald=()):
    act(o)
    if bald:
        g=o.vertex_groups.new(name='den')
        for v in o.data.vertices:
            w=1
            if v.co.y<0:
                for cx,cz,rx,rz in bald:
                    d=((abs(v.co.x)-cx)/rx)**2+((v.co.z-cz)/rz)**2
                    if d<1: w=0
            g.add([v.index],w,'REPLACE')
    md=o.modifiers.new('h','PARTICLE_SYSTEM'); s=md.particle_system.settings; s.type='HAIR'; s.count=n; s.hair_length=length; s.hair_step=3; s.render_step=3; s.root_radius=rad*100; s.tip_radius=rad*25; s.radius_scale=.01; s.use_advanced_hair=True; s.normal_factor=.012; s.factor_random=.006; s.tangent_factor=.0; s.brownian_factor=.01; s.object_align_factor=(0,0,-.012); s.use_modifier_stack=False
    if bald: md.particle_system.vertex_group_density='den'
    return md
class Surf:
    def __init__(s,o): dg=bpy.context.evaluated_depsgraph_get(); s.t=BVHTree.FromObject(o,dg); s.o=o
    def __call__(s,x,z,off=0):
        h=s.t.ray_cast(Vector((x,-20,z)),Vector((0,1,0))); p,n=h[0],h[1]
        if p is None: return Vector((x,0,z)),Vector((0,-1,0))
        return p+n*off,n
def disc(S,x,z,sx,sz,m,th=.05,off=0,tilt=0):
    """flattened ellipsoid lying on a surface facing the viewer"""
    p,n=S(x,z,off); q=n.to_track_quat('-Y','Z'); o=sph((0,0,0),(sx,th,sz),m); o.matrix_world=Matrix.Translation(p)@q.to_matrix().to_4x4()@Matrix.Rotation(tilt,4,'Y'); return o
def strip(S,pts,r,m,off=.02,taper=None): return tube([S(x,z,off)[0] for x,z in pts],r,m,taper)
def eye(S,p,x,z,w=.2,h=.26,look=0,lid=0):
    s=1 if x>0 else -1
    disc(S,x,z,w*1.14,h*1.1,p['dbrown'],.05,.0); disc(S,x-s*.012,z-.008,w*1.03,h*1.02,p['white'],.075,.0); disc(S,x-s*.035+look,z-.015,w*.74,h*.8,p['iris'],.075,.022); disc(S,x-s*.035+look,z-.005,w*.45,h*.52,p['black'],.07,.045)
    disc(S,x-s*.035+look-.055,z+h*.36,w*.23,h*.22,p['shine'],.03,.105); disc(S,x-s*.035+look+.06,z-h*.38,w*.12,h*.12,p['shine'],.03,.095)
def hamster(p,mouth=1,brow=1,gear='knight',fluff=True):
    """head centre (0,0,3.55); returns (head objs, plume objs)"""
    pre=set(bpy.data.objects)
    def col(v):
        x,y,z=v; a=smooth(.62,.42,((abs(x)-.42)/.80)**2+((z-3.02)/.42)**2); b=smooth(1.0,.7,(x/.2)**2+((z-3.75)/.5)**2)*smooth(4.3,3.9,z)*.0; k=max(a,b)*(1 if y<.35 else 0)
        k=max(k,smooth(2.95,2.75,z)*(1 if y<.4 else 0)); o=(.89,.235,.018); c=(1,.80,.62); return tuple(o[i]*(1-k)+c[i]*k for i in range(3))+(1,)
    head=blob([((0,0,3.62),(1.10,.98,.95)),((.52,-.18,3.10),(.62,.72,.50)),((-.52,-.18,3.10),(.62,.72,.50)),((0,-.62,3.16),(.42,.40,.30)),((0,0,3.0),(.8,.7,.4))],furmat('hfur','#f9820f','#ffe6cc',[(.42,2.98,.90,.50,.30),(0,3.22,.52,.30,.30)],.05),.04,16)
    S=Surf(head)
    for s in(-1,1):
        q=(0,0,-s*.35); sph((s*1.20,.18,4.0),(.46,.17,.46),p['orange'],q); sph((s*1.20,.06,3.99),(.33,.12,.34),p['pink'],q)
        eye(S,p,s*.43,3.54,.27,.33,look=.0)
        if not brow: strip(S,[(s*.20,4.02),(s*.36,4.10),(s*.54,4.09),(s*.68,4.00)],.065,p['dbrown'],.05,[.6,1.2,1.1,.4])
        if brow: strip(S,[(s*.16,3.88-.08*brow),(s*.34,3.95),(s*.54,4.03),(s*.72,3.97)],.06,p['dbrown'],.05,[.7,1.15,1.05,.4])
    a,_=S(0,3.33,0); blob([(a+Vector((0,-.02,.02)),(.13,.08,.07)),(a+Vector((0,-.02,-.04)),(.07,.07,.07))],p['nose'],.015,6)
    if mouth==2: # wide open
        P=[(-.36,3.06),(-.18,3.03),(0,3.06),(.18,3.03),(.36,3.06),(.28,2.80),(.12,2.65),(-.12,2.65),(-.28,2.80)]
    else: P=[(-.31,3.08),(-.15,3.05),(0,3.09),(.15,3.05),(.31,3.08),(.23,2.87),(.09,2.78),(-.09,2.78),(-.23,2.87)]
    mo=smoothpts(P,5); c=(0,sum(z for _,z in P)/len(P)); R=6;vs=[];fs=[]
    for k in range(R+1):
        for x,z in mo: t=k/R; vs.append(S(c[0]+(x-c[0])*t,c[1]+(z-c[1])*t,.012)[0])
    n=len(mo)
    for k in range(R):
        for i in range(n): fs.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
    mesh(vs,fs,p['mouth']); tube([S(x,z,.012)[0] for x,z in mo+mo[:1]],.018,p['dbrown'])
    d=.32 if mouth==2 else .2; disc(S,0,c[1]-d*.36,d*.62,d*.36,p['tongue'],.03,.01)
    for s in(-1,1): q,_=S(s*.062,3.0,.0); box(q+Vector((0,-.03,.0)),(.115,.05,.16),p['white'],.03)
    strip(S,[(0,3.27),(0,3.18),(0,3.09)],.014,p['dbrown'],.012)
    for s in(-1,1): strip(S,[(s*(.27 if mouth!=2 else .36),3.07),(s*(.34 if mouth!=2 else .42),3.11),(s*(.38 if mouth!=2 else .46),3.18)],.02,p['dbrown'],.01,[1,.9,.4])
    if fluff and os.environ.get('FUR'): fur(head,.055,80000,bald=[(.42,3.52,.25,.31),(0,2.9 if mouth==2 else 2.98,.40 if mouth==2 else .33,.32 if mouth==2 else .24),(0,3.3,.12,.1)])
    plume=headgear(p,gear); allp=set(bpy.data.objects)-pre; return [o for o in allp if o not in plume],plume
def smooth(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
PEAK=.20
class Shell:
    def __init__(s,C=(0,.05,3.66),a=1.24,b=1.16,c=1.30,h=3.52,k=.60): s.C,s.a,s.b,s.c,s.h,s.k=C,a,b,c,h,k
    def __call__(s,th,off,out=0):
        off=off+PEAK*max(0,1-abs(th)/1.25); lo,hi=-1.5,1.57; C=s.C
        for _ in range(30):
            f=(lo+hi)/2; y=C[1]-s.b*math.cos(f)*math.cos(th); z=C[2]+s.c*math.sin(f)
            if z-(s.h-s.k*y)-off>0: hi=f
            else: lo=f
        f=(lo+hi)/2; n=Vector((math.cos(f)*math.sin(th),-math.cos(f)*math.cos(th),math.sin(f))); return Vector((C[0]+s.a*n.x,C[1]+s.b*n.y,C[2]+s.c*n.z))+n*out
    def patch(s,t0,t1,o0,o1,m,out=0,nu=12,nv=6,th=0):
        vs=[];fs=[]
        for j in range(nv+1):
            for i in range(nu+1): vs.append(s(t0+(t1-t0)*i/nu,o0+(o1-o0)*j/nv,out))
        for j in range(nv):
            for i in range(nu): k=j*(nu+1)+i; fs.append((k,k+1,k+nu+2,k+nu+1))
        o=mesh(vs,fs,m)
        if th: w=o.modifiers.new('s','SOLIDIFY'); w.thickness=th; w.offset=1
        return o
    def edge(s,t0,t1,off,r,m,out=0,n=40): return tube([s(t0+(t1-t0)*i/n,off,out) for i in range(n+1)],r,m)
def headgear(p,g):
    H=Shell()
    if g=='knight':
        H.patch(-math.pi,math.pi,0,1.15,p['silver'],0,80,20,.03); sph((0,.05+.0,3.66),(1.235,1.155,1.295),p['silver']) if 0 else None
        # crown of the dome
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32); d=bpy.context.object; bm=bmesh.new(); bm.from_mesh(d.data)
        for v in bm.verts: v.co=Vector((v.co.x*1.255,v.co.y*1.175+.05,v.co.z*1.315+3.66))
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z-(3.52-.60*v.co.y)<.70],context='VERTS'); bm.to_mesh(d.data); fin(d,p['silver'])
        H.edge(-math.pi,math.pi,.0,.065,p['gold'],.03,90)
        A=1.28; H.patch(-A,A,.12,.80,p['silver'],.07,60,10,.05); H.edge(-A,A,.12,.045,p['gold'],.12); H.edge(-A,A,.82,.055,p['gold'],.11)
        for i in range(7):
            t=(i-3)*.30; H.patch(t-.075,t+.075,.27,.68,p['slot'],.128,6,8)
        for s in(-1,1):
            c=H(s*1.42,.38,.10); d=(c-Vector((0,.05,3.7))).normalized(); q=d.to_track_quat('Z','Y').to_euler(); cyl(c,.25,.14,p['gold'],q,.04); cyl(c+d*.08,.13,.08,p['gold'],q,.03)
        tube([H(0,t,.05) for t in(.85,1.0,1.1)],.05,p['gold']); cyl((0,.35,4.93),.13,.2,p['gold'],(-.25,0,0),.03)
        pre=set(bpy.data.objects); random.seed(3)
        for i in range(19):
            f=i/18; w=(random.random()-.5); y=.30+w*.32
            P=[(.0,.35,4.90),(.04+.22*f,y,5.38-.12*f+.24*(1-f)),(.50+.26*f,y,5.72-.50*f),(1.02+.02*f,y+.05,5.56-.62*f),(1.30-.12*f,y+.08,5.10-.36*f),(1.62-.10*f,y+.08,4.98-.14*f+.05*w)]
            tube(P,.135,p['feather'],[.55,1.15,1.35,1.2,.8,.06])
        return set(bpy.data.objects)-pre
    if g=='rogue':
        H.patch(-math.pi,math.pi,-.45,1.2,p['navy'],.03,70,20,.12); cap(p['navy'],.7); H.edge(-math.pi,math.pi,-.45,.10,p['blue'],.12,90)
    if g=='archer':
        cap(p['green'],.55); H.patch(-math.pi,math.pi,.25,.95,p['green'],.02,70,12,.06); H.edge(-math.pi,math.pi,.27,.12,mat('dgreen','#2b6a1c',.6),.08,90); tube([(.0,.2,4.9),(.5,.35,5.3),(1.1,.5,5.35)],.32,p['green'],[1,.7,.05]); tube([(-.75,-.3,4.6),(-1.0,-.1,5.2),(-.75,.1,5.75)],.14,p['feather'],[.4,1.1,.05])
    if g=='wizard':
        tube([(0,.1,4.35),(.05,.15,5.1),(.35,.2,5.7),(.95,.2,5.75)],1.0,p['purple'],[1.12,.62,.28,.04]); tor((0,.05,4.32),1.25,.16,p['purple'],(.35,0,0),sc=(1,1,.7)); tor((0,.03,4.46),1.03,.09,p['gold'],(.33,0,0),sc=(1,1,1.4))
        for x,z in((-.4,4.95),(.3,4.8),(.35,5.4)): poly([(.16*math.cos(a*math.pi/5+math.pi/2)*(1 if a%2==0 else .45),.16*math.sin(a*math.pi/5+math.pi/2)*(1 if a%2==0 else .45)) for a in range(10)],.05,p['gold'],(x,-.85 if z<5.2 else -.25,z),(math.pi/2-.4,0,0),bev=.01)
    if g=='king':
        for i in range(5):
            t=(i-2)*.52; c=H(t,.75,.05); 
        cu=[];N=80;vs=[];fs=[]
        for i in range(N):
            a=2*math.pi*i/N; k=abs(((i/N*8)%1)-.5)*2; top=4.62+.62*k
            for z,r in((4.36,.93),(top,1.03)): vs.append((r*math.sin(a),.12-r*math.cos(a)*.95,z-.0+(.0)))
        for i in range(N): j=(i+1)%N; fs.append((2*i,2*j,2*j+1,2*i+1))
        o=mesh(vs,fs,p['gold']); w=o.modifiers.new('s','SOLIDIFY'); w.thickness=.1; tor((0,.12,4.4),.96,.1,p['gold'],sc=(1,.96,1)); 
        for i in range(8): a=2*math.pi*i/8; sph((1.03*math.sin(a),.12-.98*math.cos(a),5.28),.1,p['red']); 
        for i in range(8): a=2*math.pi*(i+.5)/8; sph((1.0*math.sin(a),.12-.96*math.cos(a),4.55),.09,p['blue'])
        sph((0,.12,4.55),(.85,.8,.5),p['red'])
    if g=='bard':
        sph((.12,.12,4.62),(1.35,1.2,.42),p['red'],(-.12,.14,0)); H.edge(-math.pi,math.pi,.45,.1,p['gold'],.04,90); tube([(.7,-.3,4.85),(1.25,0,5.5),(1.0,.2,6.0)],.16,mat('fw','#ffffff',.7),[.4,1.1,.05])
    if g=='pirate':
        cap(p['black'],.45); H.patch(-math.pi,math.pi,.22,.75,p['red'],.03,70,12,.06); 
        poly(smoothpts([(-1.5,0),(-1.0,.5),(0,.95),(1.0,.5),(1.5,0),(.8,.12),(0,.2),(-.8,.12)],6),.3,p['black'],(0,-.55,4.45),(math.pi/2-.45,0,0),bev=.08); poly([(-.2,0),(0,.25),(.2,0),(0,-.25)],.1,p['gold'],(0,-.93,4.98),(math.pi/2-.45,0,0),bev=.02)
    if g=='chef':
        H.edge(-math.pi,math.pi,.45,.1,p['white'],.02,90); cyl((0,.15,4.7),1.0,.6,mat('chefw','#fbf7f0',.8),(-.2,0,0),.1); 
        for i in range(8): a=2*math.pi*i/8; sph((.7*math.sin(a),.2-.7*math.cos(a),5.2),.48,mat('chefw','#fbf7f0',.8))
        sph((0,.2,5.45),.7,mat('chefw','#fbf7f0',.8))
    return set()
def cap(m,t):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32); d=bpy.context.object; bm=bmesh.new(); bm.from_mesh(d.data)
    for v in bm.verts: v.co=Vector((v.co.x*1.27,v.co.y*1.19+.05,v.co.z*1.33+3.66))
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z-(3.52-.60*v.co.y)<t],context='VERTS'); bm.to_mesh(d.data); fin(d,m)
def seg(a,b,r0,r1,m,cap=True):
    a,b=Vector(a),Vector(b); d=b-a; q=d.to_track_quat('Z','Y').to_euler(); o=cyl((a+b)/2,r0,d.length,m,q,.03,r2=r1,seg=32); return o
def arm(p,sh,el,ha,s):
    sh,el,ha=map(Vector,(sh,el,ha)); pre=set(bpy.data.objects)
    tube([sh,(sh+el)/2+Vector((s*.03,0,0)),el],.27,p['blue'],[1,1.05,.95]); sph(el,.25,p['silver'],seg=32)
    d=(ha-el).normalized(); seg(el+d*.08,ha-d*.18,.23,.30,p['silver']); q=d.to_track_quat('Z','Y').to_euler(); tor(ha-d*.2,.285,.05,p['gold'],q); tor(el+d*.12,.22,.04,p['gold'],q)
    sph(sh+Vector((s*.06,-.02,.06)),(.42,.42,.36),p['silver'],(0,s*.4,0)); tor(sh+Vector((s*.10,-.02,-.06)),.39,.055,p['gold'],(0,s*.45,0))
    return set(bpy.data.objects)-pre
def mitt(p,ha,d=(0,-1,0),s=1,m=None,fing=True):
    ha=Vector(ha); m=m or mat('glovew','#d9dbe4',.45,.1,coat=.2); sph(ha,(.26,.24,.25),m,seg=32)
    if fing:
        for i in range(4): sph(ha+Vector(((i-1.5)*.12,-.19,-.02-.02*abs(i-1.5))),(.075,.12,.11),m,seg=20)
def sword(p,c,up,L=2.1,sc=1):
    """pommel at c, blade towards direction up"""
    c=Vector(c); Y_=Vector(up).normalized(); Z_=(Vector((0,-1,0))-Y_*Y_.dot(Vector((0,-1,0)))).normalized(); X_=Y_.cross(Z_); q=Matrix((X_,Y_,Z_)).transposed().to_4x4(); pre=set(bpy.data.objects); w=.17*sc
    poly([(-w,.0),(w,.0),(w*.92,L-.35),(0,L),(-w*.92,L-.35)],.09,p['steel'],(0,.72*sc,0),bev=.035); poly([(-.03,0),(.03,0),(.02,L-.6),(-.02,L-.6)],.12,p['dsilver'],(0,.78*sc,0),bev=.01)
    poly(smoothpts([(-.5*sc,.12*sc),(-.42*sc,-.06*sc),(0,-.10*sc),(.42*sc,-.06*sc),(.5*sc,.12*sc),(0,.10*sc)],5),.18,p['gold'],(0,.66*sc,0),bev=.05); poly([(0,.13*sc),(.1*sc,0),(0,-.13*sc),(-.1*sc,0)],.24,p['gold'],(0,.67*sc,0),bev=.03)
    cyl((0,.33*sc,0),.085*sc,.55*sc,p['brown'],(math.pi/2,0,0),.02); sph((0,0,0),.17*sc,p['gold'],seg=32)
    M_=Matrix.Translation(c)@q
    new=set(bpy.data.objects)-pre; bpy.context.view_layer.update()
    for o in new: o.matrix_world=M_@o.matrix_world
    return new
def body(p,legs=True):
    lathe((0,.05,0),[(.50,1.35),(.72,1.45),(.80,1.8),(.78,2.2),(.62,2.55),(.42,2.72)],p['silver'])
    tor((0,.0,2.72),.47,.17,p['red'],sc=(1.1,1,1)); tor((0,-.02,2.58),.60,.10,p['red'],sc=(1.05,.95,1)); lathe((0,.05,0),[(.80,1.62),(.845,1.65),(.845,1.86),(.80,1.89)],p['brown'])
    box((0,-.80,1.76),(.40,.12,.34),p['gold'],.05); box((0,-.85,1.76),(.22,.1,.17),p['brown'],.03)
    sh=[(-.33,.34),(0,.40),(.33,.34),(.32,-.05),(0,-.42),(-.32,-.05)]
    poly(sh,.1,p['gold'],(0,-.76,2.28),(math.pi/2-.12,0,0),bev=.03); poly([(x*.84,y*.84) for x,y in sh],.1,p['red'],(0,-.80,2.28),(math.pi/2-.12,0,0),bev=.03); poly(fleur(.23),.06,p['gold'],(0,-.88,2.28),(math.pi/2-.12,0,0),bev=.012)
    for i,(a,c) in enumerate([(-1.15,'blue'),(-.62,'silver'),(0,'red'),(.62,'silver'),(1.15,'blue')]):
        w=.60 if c!='red' else .62; L=.85 if c=='red' else .62; q=(-.22 if c=='red' else -.30)
        e=Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,-.80,1.62))@Matrix.Rotation(math.pi/2+q,4,'X')
        for k,(sc,mm,o_) in enumerate([(1,'gold',0),(.84,c,.035)]): o=poly([(-w/2*sc,.02),(w/2*sc,.02),(w/2*1.12*sc,-L*(.5+.5*sc)),(0,-L*(.5+.5*sc)-.12*(c=='red')),(-w/2*1.12*sc,-L*(.5+.5*sc))],.08,p[mm],bev=.025); o.matrix_world=e@Matrix.Translation((0,0,o_))
    if legs:
        for s in(-1,1):
            tube([(s*.38,.05,1.45),(s*.60,0,1.05),(s*.72,-.02,.75)],.42,p['navy'],[1,1,.85])
            seg((s*.72,-.02,.90),(s*.84,-.05,.34),.33,.37,p['silver']); sph((s*.70,-.20,.98),(.27,.22,.25),p['silver']); tor((s*.71,-.03,.86),.34,.05,p['gold'],(0,-s*.2,0)); tor((s*.84,-.05,.38),.37,.055,p['gold'],(0,-s*.1,0))
            blob([((s*.90,-.10,.20),(.40,.42,.22)),((s*1.0,-.48,.17),(.38,.38,.18))],p['silver'],.03,8); tor((s*.96,-.30,.05),.40,.06,p['gold'],(0,0,-s*.2),sc=(1,1.35,1)); tor((s*.97,-.38,.24),.33,.04,p['gold'],(1.25,0,-s*.25),sc=(1,.75,1))
def shield(p,c,rz=0,s=1):
    pre=set(bpy.data.objects); q=smoothpts([(-.62,.62),(-.3,.68),(0,.82),(.3,.68),(.62,.62),(.62,0),(.36,-.55),(0,-.88),(-.36,-.55),(-.62,0)],4)
    poly([(x*s,y*s) for x,y in q],.16,p['gold'],bev=.05); poly([(x*s*.83,y*s*.83) for x,y in q],.16,p['red'],(0,0,.04),bev=.04); poly(fleur(.5*s),.1,p['gold'],(0,0,.13),bev=.03)
    M_=Matrix.Translation(c)@Matrix.Rotation(rz,4,'Y')@Matrix.Rotation(math.radians(90),4,'X')
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects)-pre: o.matrix_world=M_@o.matrix_world
def lights(warm=1):
    from rig import royal_light,royal_mats
    royal_light(1.0*warm,(0,0,2.7),1.25); royal_mats(.42)
def only(vis,cast=()):
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE'):
            o.visible_camera=o in vis; o.visible_shadow=o.visible_diffuse=o.visible_glossy=o in cast or o in vis

def tilt(objs,roll,yaw=0,c=(0,0,2.9)):
    M_=Matrix.Translation(c)@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(roll,4,'Y')@Matrix.Translation(-Vector(c)); bpy.context.view_layer.update()
    for o in objs:
        if o.parent is None: o.matrix_world=M_@o.matrix_world
