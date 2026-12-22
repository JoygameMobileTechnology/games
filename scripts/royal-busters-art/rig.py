# Shared look for every rendered sprite: one soft round key, warm ground, deep hue-shifted shadows, no pale fill from below.
from lib import *
import colorsys
def deep(c,k=1):
    """Shadow colour of a linear base colour: darker, richer, and turned toward a warmer or cooler neighbour."""
    s=[max(0,min(1,(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055))) for x in c[:3]]; h,sa,v=colorsys.rgb_to_hsv(*s)
    if sa<.16: h,sa,v=(.68,.24,v*.62) if h>.45 or sa<.03 else (.07,.42,v*.66)      # whites and greys: cool lavender, creams: warm tan
    elif h<.2 and h>.045: h,sa,v=h-(h-.045)*.62,min(1,sa*1.12+.06),v*.70             # gold and orange -> burnt orange
    elif h<=.045 or h>.92: h,sa,v=(h-.012)%1,min(1,sa*1.1+.05),v*.50                 # red -> maroon
    elif h<.45: h,sa,v=h+.05,min(1,sa*1.1+.05),v*.52                                 # green -> pine
    else: h,sa,v=min(h+.035,.80) if h<.78 else h,min(1,sa*1.1+.06),v*.52             # blue -> indigo
    r=colorsys.hsv_to_rgb(h,sa,v); return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in r)+(1,)
def royal_mats(ao=.55,coat=.55,skip=()):
    """Blend each Principled base toward its shadow colour where the surface is occluded or faces down."""
    hairy={m.name for o in bpy.data.objects if o.type=='MESH' and any(d.type=='PARTICLE_SYSTEM' for d in o.modifiers) for m in o.data.materials if m}  # every strand counts as occluded, which stains fur
    skip=set(skip)|hairy|{'cloud'}
    for m in bpy.data.materials:
        if not m.use_nodes or m.name in skip or m.get('royal'): continue
        t=m.node_tree; b=next((n for n in t.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if not b or b.inputs['Emission Strength'].default_value>0 and b.inputs['Emission Color'].default_value[0]>.9 and 'shine' in m.name: continue
        m['royal']=1; i=b.inputs['Base Color']; src=i.links[0].from_socket if i.links else None; c=tuple(i.default_value)
        A=t.nodes.new('ShaderNodeAmbientOcclusion'); A.samples=12; A.inputs['Distance'].default_value=ao
        g=t.nodes.new('ShaderNodeNewGeometry'); sp=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Normal'],sp.inputs[0])
        r=t.nodes.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs['From Min'].default_value=-1.0; r.inputs['From Max'].default_value=.25; r.inputs['To Min'].default_value=.12; t.links.new(sp.outputs['Z'],r.inputs['Value'])
        q=t.nodes.new('ShaderNodeMapRange'); q.interpolation_type='SMOOTHSTEP'; q.inputs['From Min'].default_value=.25; q.inputs['From Max'].default_value=.92; t.links.new(A.outputs['AO'],q.inputs['Value'])
        u=t.nodes.new('ShaderNodeMath'); u.operation='MULTIPLY'; t.links.new(r.outputs['Result'],u.inputs[0]); t.links.new(q.outputs['Result'],u.inputs[1])
        x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; ci=[k for k in x.inputs if k.type=='RGBA']; co=next(o for o in x.outputs if o.type=='RGBA'); t.links.new(u.outputs[0],x.inputs[0])
        if src: # textured base: multiply by a warm shadow instead of a fixed colour
            y=t.nodes.new('ShaderNodeMix'); y.data_type='RGBA'; y.blend_type='MULTIPLY'; y.inputs[0].default_value=1; yi=[k for k in y.inputs if k.type=='RGBA']; t.links.new(src,yi[0]); yi[1].default_value=(.50,.30,.32,1); t.links.new(next(o for o in y.outputs if o.type=='RGBA'),ci[0]); t.links.new(src,ci[1])
        else: ci[0].default_value=deep(c); ci[1].default_value=c
        t.links.new(co,i); b.inputs['Coat Weight'].default_value*=coat; b.inputs['Coat Roughness'].default_value=.16; b.inputs['Coat Tint'].default_value=(1,.97,.92,1)
def royal_world(top='#fff4e2',mid='#c9b8c9',low='#6b2f12',k=.8):
    w=bpy.data.worlds.new('rw'); bpy.context.scene.world=w; w.use_nodes=True; t=w.node_tree; b=next(n for n in t.nodes if n.type=='BACKGROUND')
    g=t.nodes.new('ShaderNodeTexCoord'); s=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Generated'],s.inputs[0]); m=t.nodes.new('ShaderNodeMapRange'); m.inputs['From Min'].default_value=-1; t.links.new(s.outputs['Z'],m.inputs['Value'])
    r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='EASE'; e=r.color_ramp.elements; e[0].position=.30; e[0].color=srgb(low); e[1].position=.95; e[1].color=srgb(top); n=e.new(.58); n.color=srgb(mid); t.links.new(m.outputs['Result'],r.inputs[0]); t.links.new(r.outputs['Color'],b.inputs[0]); b.inputs[1].default_value=k
def soft(loc,e,size,col,target=(0,0,0),gloss=True):
    o=light('AREA',loc,e,size,col,target); o.data.shape='DISK'; o.visible_glossy=gloss; return o
def royal_light(k=1,target=(0,0,0),s=1):
    T=Vector(target); at=lambda *v:tuple(T+Vector(v)*s); e=k*s*s
    soft(at(-4.6,-6.2,8.6),900*e,3.4*s,(1,.965,.90),T)            # key: the only light that leaves a highlight
    soft(at(1,-10,2.5),540*e,10*s,(1,.94,.90),T,False)            # broad front fill, invisible in reflections
    soft(at(6.5,2.5,1.6),200*e,5*s,(1,.74,.46),T,False)           # warm kicker along the lower right edge
    soft(at(1.5,6,8),300*e,5*s,(1,.93,.80),T,False)               # top/back separation
    royal_world()
