import bpy, math, random, os, sys
from mathutils import Vector, Matrix
OUT=os.environ.get('RBOUT',os.path.join(os.path.dirname(os.path.abspath(__file__)),'renders'))
def srgb(h,a=1):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(a,)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'
    p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='METAL'; p.get_devices()
    for d in p.devices: d.use=(d.type=='METAL')
    s.cycles.device='GPU'; s.cycles.use_denoising=True; s.view_settings.view_transform='Standard'; s.view_settings.look='None'
    s.cycles.max_bounces=5; s.cycles.diffuse_bounces=3; s.cycles.transparent_max_bounces=8
    M.clear(); return s
M={}
def mat(name,col,rough=.35,metal=0,coat=0,sheen=0,emit=0,bump=0,bscale=30,var=0,vcol=False,sss=0,vscale=4):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    c=srgb(col); b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12; b.inputs['Sheen Weight'].default_value=sheen
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.3,.15,.1)
    if emit: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emit
    m.diffuse_color=c; src=None
    if vcol:
        a=n.new('ShaderNodeVertexColor'); a.layer_name='Col'; src=a.outputs['Color']; l.new(src,b.inputs['Base Color'])
    if bump or var:
        t=n.new('ShaderNodeTexCoord'); x=n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=bscale; x.inputs['Detail'].default_value=4; l.new(t.outputs['Object'],x.inputs['Vector'])
        if bump:
            u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.05; l.new(x.outputs['Fac'],u.inputs['Height']); l.new(u.outputs['Normal'],b.inputs['Normal'])
        if var:
            y=n.new('ShaderNodeTexNoise'); y.inputs['Scale'].default_value=vscale; l.new(t.outputs['Object'],y.inputs['Vector'])
            h=n.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value=c
            if src: l.new(src,h.inputs['Color'])
            r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=1-var; r.inputs['To Max'].default_value=1+var; l.new(y.outputs['Fac'],r.inputs['Value']); l.new(r.outputs['Result'],h.inputs['Value']); l.new(h.outputs['Color'],b.inputs['Base Color'])
    M[name]=m; return m
def fin(o,m=None,smooth=True,parent=None):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
    if parent: o.parent=parent
    return o
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def bake(o):
    act(o); bpy.ops.object.convert(target='MESH'); return bpy.context.object
def box(c,s,m,r=.05,seg=4,rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if r>0:
        b=o.modifiers.new('b','BEVEL'); b.width=min(r,min(s)*.499); b.segments=seg; b.limit_method='NONE'
        w=o.modifiers.new('n','WEIGHTED_NORMAL'); w.keep_sharp=False
    return fin(o,m,True,parent)
def sph(c,s,m,rot=(0,0,0),parent=None,seg=48):
    if not hasattr(s,'__len__'): s=(s,s,s)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=1,location=c,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m,True,parent)
def cyl(c,r,h,m,rot=(0,0,0),bev=.03,r2=None,parent=None,seg=48):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=seg,radius=r,depth=h,location=c,rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=seg,radius1=r,radius2=r2,depth=h,location=c,rotation=rot)
    o=bpy.context.object
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.angle_limit=.6; w=o.modifiers.new('n','WEIGHTED_NORMAL')
    return fin(o,m,True,parent)
def tor(c,R,r,m,rot=(0,0,0),parent=None,sc=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=64,minor_segments=16,location=c,rotation=rot); o=bpy.context.object; o.scale=sc; return fin(o,m,True,parent)
def lathe(c,prof,m,rot=(0,0,0),seg=48,parent=None,sub=0):
    """prof: [(r,z)...] about local z"""
    vs=[];fs=[]
    for r,z in prof:
        for i in range(seg): a=2*math.pi*i/seg; vs.append((r*math.cos(a),r*math.sin(a),z))
    for k in range(len(prof)-1):
        for i in range(seg): j=(i+1)%seg; fs.append((k*seg+i,k*seg+j,(k+1)*seg+j,(k+1)*seg+i))
    fs.append(tuple(reversed(range(seg)))); fs.append(tuple((len(prof)-1)*seg+i for i in range(seg)))
    return mesh(vs,fs,m,c,rot,parent)
def mesh(vs,fs,m,c=(0,0,0),rot=(0,0,0),parent=None,smooth=True):
    me=bpy.data.meshes.new('m'); me.from_pydata(vs,[],fs); me.update(); o=bpy.data.objects.new('m',me); bpy.context.collection.objects.link(o); o.location=c; o.rotation_euler=rot; return fin(o,m,smooth,parent)
def poly(pts,h,m,c=(0,0,0),rot=(0,0,0),bev=.03,seg=3,parent=None,holes=()):
    """extruded 2D outline (curve) with bevel, thickness h, front +z"""
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(h/2-bev,.0001); cu.bevel_depth=bev; cu.bevel_resolution=seg; cu.offset=-bev
    for P in (pts,)+tuple(holes):
        s=cu.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u=True
        for i,p in enumerate(P): s.points[i].co=(p[0],p[1],0,1)
    o=bpy.data.objects.new('p',cu); bpy.context.collection.objects.link(o); o.location=c; o.rotation_euler=rot; o.data.materials.append(m)
    if parent: o.parent=parent
    return o
def rrect(w,h,r,n=8,cx=0,cy=0):
    P=[]
    for (x,y,a) in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1): t=math.radians(a+90*i/n); P.append((cx+x+r*math.cos(t),cy+y+r*math.sin(t)))
    return P
def smoothpts(P,n=6):
    """closed Catmull-Rom"""
    o=[];N=len(P)
    for i in range(N):
        p0,p1,p2,p3=[Vector(P[(i+k)%N]) for k in(-1,0,1,2)]
        for j in range(n):
            t=j/n; o.append(tuple(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)))
    return o
def tube(pts,r,m,taper=None,parent=None,res=10):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True
    s=cu.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=min(4,len(pts)); s.resolution_u=16
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=taper[i] if taper else 1
    o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    if parent: o.parent=parent
    return o
def blob(parts,m,vox=.035,smooth=14,colf=None,parent=None,disp=0):
    """smooth union of ellipsoids [(center,scale,rot)]"""
    os_=[sph(p[0],p[1],None,p[2] if len(p)>2 else (0,0,0),seg=40) for p in parts]
    act(os_[0]); [o.select_set(True) for o in os_]; bpy.ops.object.join(); o=bpy.context.object
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; r.use_smooth_shade=True
    s=o.modifiers.new('s','SMOOTH'); s.iterations=smooth; s.factor=.6
    o=bake(o)
    if colf:
        ca=o.data.color_attributes.new('Col','FLOAT_COLOR','POINT')
        for i,v in enumerate(o.data.vertices): ca.data[i].color=colf(v.co)
    return fin(o,m,True,parent)
def text3d(s,font,size,m,h=.1,bev=.04,c=(0,0,0),rot=(0,0,0),off=0):
    f=bpy.data.fonts.load(font,check_existing=True); cu=bpy.data.curves.new('x','FONT'); cu.body=s; cu.font=f; cu.size=size; cu.extrude=h; cu.bevel_depth=bev; cu.bevel_resolution=4; cu.offset=off; cu.align_x='CENTER'; cu.align_y='CENTER'
    o=bpy.data.objects.new('x',cu); bpy.context.collection.objects.link(o); o.location=c; o.rotation_euler=rot; o.data.materials.append(m); return o
FLEUR=[(0,1),(.13,.8),(.24,.55),(.2,.3),(.1,.05),(.12,-.1),(.3,.1),(.42,.28),(.62,.33),(.8,.2),(.84,-.02),(.72,-.2),(.56,-.2),(.6,-.05),(.5,-.02),(.38,-.18),(.22,-.32),(.3,-.36),(.3,-.5),(.16,-.52),(.2,-.7),(.08,-.88),(0,-.95)]
def fleur(s): R=[(x*s,y*s) for x,y in FLEUR]; return R+[(-x,y) for x,y in reversed(R[1:-1])]
CROWN=[(-1,-.55),(1,-.55),(1,.45),(.5,-.02),(0,.62),(-.5,-.02),(-1,.45)]
def crown(s): return [(x*s,y*s) for x,y in CROWN]
def clover(s,n=14):
    P=[]
    for k in range(4):
        b=math.pi/4+k*math.pi/2
        for i in range(n+1):
            t=-1+2*i/n; a=b+t*.72; r=.97*(1-abs(t)**3.2*.70)*(1-.13*math.exp(-(t/.26)**2)); P.append((s*r*math.cos(a),s*r*math.sin(a)))
    return P
def light(kind,loc,e,size=5,col=(1,1,1),target=(0,0,0)):
    d=bpy.data.lights.new('l',kind); d.energy=e; d.color=col
    if kind=='AREA': d.size=size
    if kind=='SUN': d.angle=size
    o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def world(col,s=1):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=srgb(col); b.inputs[1].default_value=s
def camera(center,scale,rx,ry,tilt=0,dist=60,persp=None,yaw=0):
    """view: front is -Y world? we use Z-up for characters: tilt=90 eye level"""
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); s.camera=o
    c.type='ORTHO' if not persp else 'PERSP'; c.ortho_scale=scale; c.clip_end=500
    if persp: c.lens=persp
    e=Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Rotation(math.radians(tilt),4,'X'); o.matrix_world=Matrix.Translation(Vector(center))@e@Matrix.Translation((0,0,dist)); s.render.resolution_x=rx; s.render.resolution_y=ry; return o
def render(name,samples=96,alpha=True):
    s=bpy.context.scene; s.cycles.samples=int(os.environ.get('RBS',samples)); s.render.film_transparent=alpha; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if alpha else 'RGB'
    s.render.resolution_percentage=int(os.environ.get('RBP',100)); s.render.filepath=OUT+'/'+name+'.png'; bpy.ops.render.render(write_still=True)
def clear(keep=()):
    for o in list(bpy.data.objects):
        if o not in keep: bpy.data.objects.remove(o,do_unlink=True)
