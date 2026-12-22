from chars import *
def group(fn,loc=(0,0,0),rot=(0,0,0),s=1):
    pre=set(bpy.data.objects); fn(); bpy.context.view_layer.update(); new=set(bpy.data.objects)-pre
    from mathutils import Euler
    T=Matrix.Translation(loc)@Euler(rot).to_matrix().to_4x4()@Matrix.Scale(s,4)
    for o in new:
        if o.parent is None: o.matrix_world=T@o.matrix_world
    return new
def leafmesh(n,size,seed=1,cols=('#3f9f14','#74c922','#2b8112','#9fe03c'),flat=0,ell=(1,1,1)):
    random.seed(seed); vs=[];fs=[];cc=[]
    C=[srgb(c) for c in cols]
    for i in range(n):
        z=1-2*(i+.5)/n; r=math.sqrt(1-z*z); a=i*2.39996; N=Vector((r*math.cos(a),r*math.sin(a),z)); P=Vector((N.x*ell[0],N.y*ell[1],N.z*ell[2]))*(1+random.uniform(-.09,.07))
        N=(N+Vector([random.uniform(-.55,.55) for _ in range(3)])).normalized(); u=N.orthogonal().normalized(); u=Matrix.Rotation(random.uniform(0,6.28),3,N)@u; v=N.cross(u); s=size*random.uniform(.75,1.25); k=len(vs)
        vs+= [P-u*s,P-u*s*.2+v*s*.55+N*s*.18,P+u*s*1.1,P-u*s*.2-v*s*.55+N*s*.18]; fs.append((k,k+1,k+2)); fs.append((k,k+2,k+3)); c=C[min(3,int(random.random()*4))]; cc+=[c]*4
    me=bpy.data.meshes.new('leaf'); me.from_pydata(vs,[],fs); ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT')
    for i,c in enumerate(cc): ca.data[i].color=c
    me.materials.append(mat('leaf','#ffffff',.55,vcol=True,coat=.15)); return me
LM={}
def bush(c,r,ell=(1,1,1),size=.075,n=2200,key=None):
    key=key or (size,n,tuple(ell)); 
    if key not in LM: LM[key]=leafmesh(n,size,len(LM)+1,ell=ell)
    o=bpy.data.objects.new('bush',LM[key]); bpy.context.collection.objects.link(o); o.location=c; o.scale=(r,r,r); o.rotation_euler=(0,0,random.uniform(0,6)) if ell==(1,1,1) else (0,0,0)
    sph(c,tuple(r*.93*e for e in ell),mat('bushin','#1d5c0c',.9),seg=24); return o
def flower(c,s,rot=(0,0,0)):
    def f():
        for i in range(5): a=2*math.pi*i/5; sph((math.cos(a)*.6,math.sin(a)*.6,0),(.45,.36,.12),mat('petal','#fffdf5',.5),(0,0,a),seg=16)
        sph((0,0,.08),(.33,.33,.18),mat('fcore','#ffc21a',.5),seg=16)
    group(f,c,rot,s)
def stone(k=0): return mat('st%d'%k,['#ecd3a6','#e2c596','#f3e0ba'][k],.75,bump=.12,bscale=9,var=.05)
def courses(x0,x1,z0,z1,y,d,ch=.62,seed=1,gap=.02,r=.05):
    random.seed(seed); n=max(1,round((z1-z0)/ch)); h=(z1-z0)/n
    for i in range(n):
        x=x0
        while x<x1-.01:
            w=min(x1-x,random.uniform(.6,1.2)); 
            if x1-(x+w)<.35: w=x1-x
            box((x+w/2,y,z0+h*(i+.5)),(w-gap,d,h-gap),stone(random.randrange(3)),r); x+=w
def merlons(w,d,z,n,s=.36,h=.42):
    for sy in(-1,1):
        for i in range(n): box((-w/2+s/2+(w-s)*i/(n-1),sy*(d/2-s/2),z+h/2),(s,s,h),stone(2),.06)
    for sx in(-1,1): box((sx*(w/2-s/2),0,z+h/2),(s,s*.8,h),stone(2),.06)
def banner(w,h,y,z,m,em=False):
    P=[(-w/2,h/2),(w/2,h/2),(w/2,-h/2),(0,-h/2+w*.32),(-w/2,-h/2)]; poly(P,.07,mat('bgold','#ffc02a',.35,.2,coat=.4),(0,y,z),(math.pi/2,0,0),bev=.02)
    k=.80; poly([(-w/2*k,h/2*.97),(w/2*k,h/2*.97),(w/2*k,-h/2*.86),(0,-h/2*.86+w*.30),(-w/2*k,-h/2*.86)],.07,m,(0,y-.03,z),(math.pi/2,0,0),bev=.02); cyl((0,y-.03,z+h/2),.07,w*1.2,mat('bgold','#ffc02a',.35,.2,coat=.4),(0,math.pi/2,0),.02)
    if em: poly(fleur(w*.27),.05,mat('bgold','#ffc02a',.35,.2,coat=.4),(0,y-.09,z+h*.08),(math.pi/2,0,0),bev=.012)
def tower(w=1.36,h=2.5,seed=1,b=True,bc='blueb'):
    courses(-w/2,w/2,0,h,0,w,seed=seed); box((0,0,.12),(w+.16,w+.16,.26),stone(1),.06); box((0,0,h),(w+.22,w+.22,.26),stone(2),.07); merlons(w+.22,w+.22,h+.12,3)
    if b: banner(.72,1.35,-w/2-.12,h-1.0,mat('blueb','#1a57c4',.6,sheen=.3))
def coinm(): return mat('coin','#ffd02e',.24,.04,coat=1.0),mat('coind','#ffb71c',.30,.04,coat=.7)
def coin(r=1,both=True):
    a,b=coinm(); cyl((0,0,0),r,r*.24,a,bev=r*.05); tor((0,0,r*.11),r*.86,r*.085,a); cyl((0,0,r*.115),r*.74,r*.03,b,bev=0)
    poly([(0,r*.52),(r*.52,0),(0,-r*.52),(-r*.52,0)],r*.10,a,(0,0,r*.14),bev=r*.03,holes=([(0,r*.32),(r*.32,0),(0,-r*.32),(-r*.32,0)],)); poly([(0,r*.2),(r*.2,0),(0,-r*.2),(-r*.2,0)],r*.10,a,(0,0,r*.14),bev=r*.03)
CO={}
def coininst(c,rot,r):
    if 'c' not in CO or CO['c'].name not in bpy.data.objects:
        n=list(group(lambda:coin(1),(0,0,-500))); act(n[0])
        for o in n:
            if o.type!='MESH' or o.modifiers: bake(o)
        ms=[o for o in bpy.data.objects if o.location.z<-400 or o.matrix_world.translation.z<-400]; act(ms[0]); [o.select_set(True) for o in ms]; bpy.ops.object.join(); o=bpy.context.object; o.name='coinmaster'; bpy.ops.object.transform_apply(location=False,rotation=True,scale=True); CO['c']=o
    from mathutils import Euler
    o=bpy.data.objects.new('coin',CO['c'].data); bpy.context.collection.objects.link(o); o.matrix_world=Matrix.Translation(c)@Euler(rot).to_matrix().to_4x4()@Matrix.Scale(r,4)@Matrix.Translation(-sum((Vector(v) for v in CO['c'].bound_box),Vector())/8); return o
def pile(c,n,w,d,h,r=.3,seed=2,stacks=4):
    random.seed(seed); c=Vector(c)
    for i in range(n):
        a=random.uniform(0,6.283); q=math.sqrt(random.random()); x=q*math.cos(a); y=q*math.sin(a); z=(1-q)*h*random.uniform(.6,1.05); coininst(c+Vector((x*w,y*d,z+r*.3)),(random.uniform(-.2,1.2),random.uniform(-.5,.5),random.uniform(0,6)),r)
    for i in range(stacks):
        a=random.uniform(3.4,6.0); x=math.cos(a)*w*.85; y=math.sin(a)*d*.7
        for k in range(random.randint(3,8)): coininst(c+Vector((x+random.uniform(-.03,.03),y,k*r*.25+r*.15)),(0,0,0),r)
def rays(n=0): pass
