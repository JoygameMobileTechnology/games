import json,os,re,shutil,struct
R='/Users/kubilay.ege/Sonar/games/com.puffer.basedemolish/'; B=R+'recreate/build/'
mm=json.load(open('/tmp/bd/w/meshmap.json')); man=json.load(open(R+'assets/manifest.json')); man=man if isinstance(man,list) else man['assets']
bypid={x['source'].split(':')[-1]:x for x in man if x['kind']=='model'}
os.makedirs(B+'levels',exist_ok=True); os.makedirs(B+'meshes',exist_ok=True)
mesh={}
def r(v):
    if isinstance(v,float): return round(v,5) if abs(v)<1e30 else None
    if isinstance(v,list): return [r(x) for x in v]
    if isinstance(v,dict): return {k:r(x) for k,x in v.items()}
    if isinstance(v,str):
        m=re.fullmatch(r'Mesh:([^|]*)\|\w+:(-?\d+)',v)
        if m:
            x=bypid.get(m[2])
            if not x: return 'mesh:'+m[1]+':MISSING-IN-RIP'
            g=x.get('glb') or x['file']; k=os.path.basename(g)[:-4]
            mesh[k]={'file':'meshes/'+os.path.basename(g),'sourceRip':'assets/'+g,'verts':x['verts'],'tris':x['tris']}
            return 'mesh:'+k
        m=re.fullmatch(r'Material:([^|]*)\|\w+:(-?\d+)',v)
        if m: return 'mat:'+m[1]
    return v
DROP={'BaseDemolish.TrainingDummy.TrainingDummyEmoji'}
tot=0
for i in range(1,21):
    d=json.load(open(f'/tmp/bd/w/L{i}.json')); out=[]
    for o in d['objs']:
        cs=[]
        for t,idx,p in o['comps']:
            p=r(p)
            if t=='RayFire.RayfireRigid':
                p={'enabled':p['enabled'],'simTp':p['simTp'],'objTp':p['objTp'],'dmlTp':p['dmlTp'],'physics':{k:p['physics'][k] for k in('mt','mb','ms','gr','dm','rb','exclude','solidity','destructible')},'lim':{k:p['lim'][k] for k in('col','sol','depth','time','size')},'damage':p['damage'],'clsDemol':{k:p['clsDemol'].get(k) for k in('cnt','mAr','mSz','ratio','units','sAr','mnAm','mxAm')}}
            elif t.endswith('DemolitionLevelController'): p={k:v for k,v in p.items() if not (isinstance(v,list) and len(v)>8)}
            cs.append([t.split('.')[-1],idx,p])
        out.append({'id':o['id'],'p':o['parent'],'n':o['name'],'layer':o['layer'],'tag':o['tag'],'on':o['active'],'pos':r(o['pos']),'rot':r(o['rot']),'scl':r(o['scale']),'c':cs})
    j={'level':i,'sourceRip':'apk/split_UnityDataAssetPack.apk!assets/aa/Test_WeChat_0720/level_assets_level%d_*.bundle (BinaryLevelData asset Level%d, BDR1)'%(i,i),'space':'Unity left-handed, Y up, metres; pos/rot(xyzw)/scl are LOCAL to parent p','objects':out}
    s=json.dumps(j,ensure_ascii=False,separators=(',',':')); open(B+f'levels/L{i}.json','w').write(s); tot+=len(s)
for k,v in mesh.items():
    if not os.path.exists(B+v['file']): shutil.copyfile(R+v['sourceRip'],B+v['file'])
json.dump(mesh,open(B+'levels/meshes.json','w'),indent=0)
print(tot,len(mesh),sum(os.path.getsize(B+v['file']) for v in mesh.values()))
