import sys; sys.path.insert(0,'.')
from chars import *
which=os.environ.get('W','idle win point').split()
def layers(name,L):
    for k,v in L.items(): only(v,L['head'] if k=='body' else ()); render(name+'-'+k,96)
if 'idle' in which:
    reset(); p=CM(); hd,pl=hamster(p,1,0); pre=set(bpy.data.objects); body(p)
    arm(p,(-.78,.0,2.42),(-1.08,-.35,2.05),(-.30,-1.0,2.42),-1); arm(p,(.78,.0,2.42),(1.08,-.35,2.05),(.30,-1.0,2.36),1); mitt(p,(.14,-1.18,2.42)); mitt(p,(-.12,-1.24,2.55)); sword(p,(0,-1.2,2.22),(0,-.0,-1),1.62,1.25)
    bd=set(bpy.data.objects)-pre; lights(); camera((0,0,2.85),6.5,800,1000,tilt=86); s=bpy.context.scene
    if os.environ.get('T'): render('knight-idle',48)
    else: layers('knight-idle',dict(body=bd,head=set(hd),plume=pl))
if 'win' in which:
    reset(); p=CM(); hd,pl=hamster(p,2,0); tilt([o for o in bpy.data.objects if o.type in('MESH','CURVE')],.16,.10)
    S=None; pre=set(bpy.data.objects); body(p,False); arm(p,(.78,0,2.42),(1.25,-.2,1.9),(1.55,-.6,1.75),1); shield(p,(1.62,-.95,1.85),.14,1.28); bd=set(bpy.data.objects)-pre
    pre=set(bpy.data.objects); arm(p,(-.78,0,2.42),(-1.45,-.1,2.35),(-1.75,-.35,3.05),-1); mitt(p,(-1.77,-.4,3.2)); sword(p,(-1.72,-.42,2.92),(.10,-.05,1),1.75,1.35); am=set(bpy.data.objects)-pre
    lights(); camera((0,0,3.55),6.2,800,800,tilt=87)
    if os.environ.get('T'): render('knight-win',48)
    else: layers('knight-win',dict(body=bd,head=set(hd)|pl,arm=am))
if 'point' in which:
    reset(); p=CM(); hamster(p,2,0); tilt([o for o in bpy.data.objects if o.type in('MESH','CURVE')],-.08); body(p,False); arm(p,(-.78,0,2.42),(-1.35,-.3,2.0),(-1.95,-.6,2.25),-1); mitt(p,(-2.08,-.66,2.3)); tube([(-2.1,-.75,2.35),(-2.4,-.85,2.48),(-2.62,-.9,2.55)],.085,mat('glovew','#d9dbe4',.45)); arm(p,(.78,0,2.42),(1.25,-.1,1.85),(.95,-.55,1.55),1); mitt(p,(.9,-.65,1.5))
    lights(); camera((-.35,0,3.55),6.0,700,800,tilt=87,yaw=-14); render('knight-point',48 if os.environ.get('T') else 96)
if 'av' in which:
    for i,g in enumerate(['knight','rogue','archer','wizard','king','bard','pirate','chef']):
        if i<int(os.environ.get('FROM',0)): continue
        reset(); p=CM(); hamster(p,1 if i%2 else 2,1 if i in(0,1,3,6) else 0,g); 
        lathe((0,.1,0),[(1.3,1.2),(1.15,2.2),(.6,2.75),(.4,2.85)],p[['silver','navy','green','purple','red','red','blue','white'][i]]); tor((0,0,2.72),.6,.17,p[['red','blue','brown','gold','white','gold','red','red'][i]])
        lights(); camera((0,0,3.75),3.5,256,256,tilt=88); render('av-%d'%i,64)
