import struct,sys,json,UnityPy
class R:
    def __init__(s,b): s.b=bytes(b); s.p=0
    def u(s,f):
        v=struct.unpack_from('<'+f,s.b,s.p); s.p+=struct.calcsize('<'+f); return v[0] if len(v)==1 else list(v)
    def i(s): return s.u('i')
    def by(s): return s.u('B')
    def f(s): return s.u('f')
    def v3(s): return s.u('3f')
    def left(s): return len(s.b)-s.p
    def var(s):
        r=sh=0
        while 1:
            c=s.by(); r|=(c&127)<<sh; sh+=7
            if c<128: return r
    def st(s):
        n=s.var(); v=s.b[s.p:s.p+n].decode(); s.p+=n; return v
def f2i(x): return struct.unpack('<i',struct.pack('<f',x))[0]
def i2f(x): return struct.unpack('<f',struct.pack('<i',x))[0]
def fl(x): return struct.unpack('<f',struct.pack('<f',x))[0]
def expand(r,count):
    L=[]
    while len(L)<count:
        a=r.var()
        if a==0:
            n=r.var(); L.append([r.i() for _ in range(15+3*n)])
        else:
            src=len(L)-a; blk=r.var(); rep=r.var(); w=r.var()
            grid=[r.f() for _ in range(9)] if w>0 else None
            for k in range(rep):
                for j in range(blk):
                    o=list(L[src+j])
                    if grid and j==0:
                        row=k//w; col=k-row*w
                        for d in range(3):
                            g=grid[d]
                            if k and not(grid[d+3]==0 and grid[d+6]==0): g=fl(fl(fl(grid[d+3]*col)+g)+fl(grid[d+6]*row))
                            o[5+d]=f2i(g)
                    m=r.var(); idx=-1
                    for _ in range(m):
                        idx+=r.var()+1; o[idx]=r.i()
                    L.append(o)
    return L
def val(r,S,ref):
    t=r.by()
    if t==0:return None
    if t==1:return False
    if t==2:return True
    if t==3:return r.u('q')
    if t==4:return r.u('d')
    if t==5:return json.loads(S[r.i()])
    if t==6:return {'ref':ref(r.i())}
    n=r.i()
    if t==7:return [val(r,S,ref) for _ in range(n)]
    if t==8:
        o={}
        for _ in range(n):
            k=json.loads(S[r.i()]); o[k]=val(r,S,ref)
        return o
    raise Exception('tok %d'%t)
def decode(rec,assets):
    r=R(rec); magic=r.b[:4]; r.i()
    if magic not in(b'BDR1',b'BDR2'):
        import zlib; raise Exception(magic)
    S=[r.st() for _ in range(r.i())]; T=[r.st() for _ in range(r.i())]
    P=[]
    for _ in range(r.i()):
        n=r.i(); P.append(r.b[r.p:r.p+n]); r.p+=n
    nl=r.i(); cnt=r.i(); eff={}
    if magic==b'BDR2':
        for _ in range(r.i()):
            a=r.i(); eff[a]=r.i()
    W=expand(r,cnt); left=r.left()
    objs=[];local=[None]*(nl+1);g=1
    for k,w in enumerate(W):
        n=(len(w)-15)//3
        o=dict(id=k,parent=g-w[0],name=S[w[1]],layer=w[2]&255,tag=S[w[3]],active=bool(w[4]),pos=[i2f(x) for x in w[5:8]],rot=[i2f(x) for x in w[8:12]],scale=[i2f(x) for x in w[12:15]],comps=[])
        local[g]=(k,'GameObject');local[g+1]=(k,'Transform')
        for c in range(n):
            t,ix,pl=w[15+3*c:18+3*c]; tn=T[t].split(',')[0]
            local[g+2+c]=(k,tn+(f'#{ix}' if ix else '')); o['comps'].append([tn,ix,pl])
        g+=2+n; objs.append(o)
    def ref(i):
        if i==0:return None
        if i>0:return '@%d:%s'%local[i]
        return assets[~i] if ~i<len(assets) else 'A?%d'%i
    for o in objs:
        p=o['parent']; o['parent']=local[p][0] if 0<p<len(local) and local[p] else -1
        o['comps']=[(t,ix,pay(t,R(P[pl]),S,ref)) for t,ix,pl in o['comps']]
    return dict(magic=magic.decode(),objs=objs,left=left,eff=eff,assets=assets,lastlocal=(g-1,nl))
def pay(t,r,S,ref):
    n=t.split('.')[-1]; d={}
    if not t.startswith('UnityEngine.'):
        d['enabled']=bool(r.by()); d.update(val(r,S,ref) or {})
        if r.left(): d['_tail']=r.u('%df'%(r.left()//4)) if r.left()%4==0 else r.b[r.p:].hex()
        return d
    try:
        if n.endswith('Renderer'):
            d['enabled']=bool(r.by()); d['shadow']=r.by(); d['mats']=[ref(r.i()) for _ in range(r.i())]
        if n=='MeshFilter': d['mesh']=ref(r.i())
        elif n=='SkinnedMeshRenderer':
            d['mesh']=ref(r.i()); d['bones']=[ref(r.i()) for _ in range(r.i())]; d['root']=ref(r.i()); r.by(); d['bounds']=[r.v3(),r.v3()]; d['blend']=[r.f() for _ in range(r.i())]
        elif n=='MeshCollider': d['convex']=bool(r.by()); d['en0']=bool(r.by()); d['mesh']=ref(r.i())
        elif n=='BoxCollider': d['size']=r.v3(); d['center']=r.v3()
        elif n=='Rigidbody':
            d['mass']=r.f(); d['constraints']=r.i(); d['gravity']=bool(r.by()); d['kinematic']=bool(r.by()); d['interp']=r.by(); d['cdm']=r.by()
            if r.left(): d['drag']=r.f(); d['adrag']=r.f()
            if r.left():
                if not r.by(): d['com']=r.v3()
        elif n=='Animator':
            d['ctrl']=ref(r.i()); r.by()
            if r.left(): d['enabled']=bool(r.by())
            if r.left(): d['avatar']=ref(r.i())
        elif n=='CapsuleCollider': d['radius']=r.f(); d['height']=r.f(); d['dir']=r.i(); d['center']=r.v3()
        elif n=='SphereCollider': d['radius']=r.f(); d['center']=r.v3()
        elif n=='SpriteRenderer':
            d['sprite']=ref(r.i()); d['size']=[r.f(),r.f()]
            if r.left(): d['color']=r.u('4f')
        elif n=='ParticleSystem': d['awake']=r.by()
        elif n=='FixedJoint': d['body']=ref(r.i()); d['bf']=r.f(); d['bt']=r.f()
        elif 'Joint' in n: d['raw']=r.b.hex(); r.p=len(r.b)
        if n.endswith('Collider') and r.left(): d['enabled']=bool(r.by()); d['trigger']=bool(r.by()); d['pm']=ref(r.i())
        if r.left(): d['_left']=r.b[r.p:].hex()
    except Exception as e: d['_err']=repr(e)+r.b.hex()
    return d
def load(n):
    env=UnityPy.load(f'/tmp/bd/in/L{n}.bundle',*SH)
    for o in env.objects:
        if o.type.name=='MonoBehaviour' and o.assets_file.parent is not None:
            pass
    return env
SH=[]
def pay_joint(n,r,ref):
    d=dict(body=ref(r.i()),anchor=r.v3(),axis=r.v3(),auto=bool(r.by()),canchor=r.v3())
    if n=='HingeJoint':
        d.update(motor=[r.f(),r.f(),r.by()],spring=[r.f() for _ in range(3)],limits=[r.f() for _ in range(5)],useMotor=r.by(),useSpring=r.by(),useLimits=r.by(),bf=r.f(),bt=r.f())
    else:
        d.update(axis2=r.v3(),motion=[r.by() for _ in range(6)],lims=[[r.f() for _ in range(3)] for _ in range(5)],proj=[r.by(),r.f(),r.f()],bf=r.f(),bt=r.f(),coll=r.by(),pre=r.by(),ms=r.f(),cms=r.f())
    return d
_pay=pay
def pay(t,r,S,ref):
    n=t.split('.')[-1]
    if n in('HingeJoint','ConfigurableJoint'):
        d=pay_joint(n,r,ref); 
        if r.left(): d['_left']=r.left()
        return d
    return _pay(t,r,S,ref)
IDX={}
def index():
    if IDX: return IDX
    for f in ['levelbuildshared','levelshared']:
        e=UnityPy.load(f'/tmp/bd/in/{f}.bundle')
        for a in e.assets:
            for o in a.objects.values():
                nm=o.type.name
                try: nm+=':'+(o.peek_name() or '')
                except Exception: pass
                IDX[(a.name,o.path_id)]=(nm,o)
    return IDX
def level(n):
    index()
    e=UnityPy.load(f'/tmp/bd/in/L{n}.bundle')
    for a in e.assets:
        for o in a.objects.values():
            if o.type.name!='MonoBehaviour': continue
            b=o.get_raw_data(); r=R(b); r.p=28
            L=r.i(); r.p+=(L+3)&~3
            m=r.i(); rec=b[r.p:r.p+m]; r.p+=(m+3)&~3
            A=[]
            for _ in range(r.i()):
                fi,pid=r.u('i'),r.u('q')
                cab=a.externals[fi-1].path.split('/')[-1] if fi else a.name
                hit=IDX.get((cab,pid)); A.append((hit[0] if hit else cab)+'|'+cab[4:10]+':'+str(pid))
            return decode(rec,A)
