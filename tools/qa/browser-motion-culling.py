"""Compare deterministic visible actor matrices across independent app copies."""
import functools,http.server,json,os,sys,threading,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
baseline,candidate,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
JS="""async () => {
 const THREE=await import('three'),h=window.__papercraft,w=window.__world;
 const light=h.scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
 const actors=[], counts=new Map();
 h.scene.traverse(m=>{
   if(!m.isInstancedMesh||!(/^(fauna|birds):/.test(m.name)))return;
   const k=counts.get(m.name)||0;counts.set(m.name,k+1);actors.push({m,id:m.name+':'+k});
 });
 const mat=new THREE.Matrix4(),p=new THREE.Vector3();
 const snap=name=>{
   const f=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(h.camera.projectionMatrix,h.camera.matrixWorldInverse),h.camera.coordinateSystem);
   const sf=light.shadow.getFrustum(),poses={},invalid=[],boundsErrors=[];
   let activeActors=0,activeSurf=0,activeFirs=0;
   for(const {m,id} of actors){
     if(m.frustumCulled&&!f.intersectsObject(m)&&!(m.castShadow&&sf.intersectsObject(m)))continue;
     activeActors+=m.count;
     const values=Array.from(m.instanceMatrix.array.slice(0,m.count*16));
     if(!values.every(Number.isFinite)){invalid.push(id);continue;}
     poses[id]=values;
     if(m.boundingBox&&m.frustumCulled){
       const a=m.geometry.attributes.position;
       for(let i=0;i<m.count;i++){
         m.getMatrixAt(i,mat);
         for(let j=0;j<a.count;j++){p.fromBufferAttribute(a,j).applyMatrix4(mat);if(!m.boundingBox.containsPoint(p)){boundsErrors.push(id);break;}}
       }
     }
   }
   const stats=w.renderOptimization;
   if(stats?.motion){
     if(stats.motion.animalWrites+stats.motion.birdWrites!==activeActors)throw Error('actor counter mismatch');
     for(const m of h.scene.children){
       if(!m.isInstancedMesh||!m.name.startsWith('surf:')||!f.intersectsObject(m))continue;
       activeSurf+=m.count;const a=m.geometry.attributes.position;
       for(let i=0;i<m.count;i++){
         m.getMatrixAt(i,mat);
         for(let j=0;j<a.count;j++){p.fromBufferAttribute(a,j).applyMatrix4(mat);if(!m.boundingBox.containsPoint(p)){boundsErrors.push(m.name);break;}}
       }
     }
     if(stats.surf.writes!==activeSurf)throw Error('surf counter mismatch');
   }
   return {name,time:h.time,poses,invalid,boundsErrors,activeActors,stats:stats?.motion?{motion:{...stats.motion},surf:{...stats.surf},firs:{...stats.firs},population:{...stats.population}}:null};
 };
 h.restart();h.step(8,10);const shots=[snap('overview')];
 for(const [name,x,z,d] of [['port',52,-6,95],['west',-125,-32,65],['coast',0,48,80],['taiga',-80,-65,80],['port-return',52,-6,95]]){
   h.look(x,z,d,1.5);h.step(.5,10);shots.push(snap(name));
 }
 h.restart();h.step(18,10);shots.push(snap('tour-cut'));
 return {plan:w.livingPlan,shots};
}"""
def inspect(browser,root):
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root.resolve())))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    page=browser.new_page(viewport={'width':640,'height':360},ignore_https_errors=True)
    errors=[];failed=[]
    page.add_init_script("let seed=12345;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}; window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{};")
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('requestfailed',lambda r:failed.append([r.url,r.failure]))
    page.on('response',lambda r:failed.append([r.url,r.status]) if r.status>=400 else None)
    try:
        page.goto(f'http://127.0.0.1:{server.server_port}/?test&capture&size=640x360',wait_until='domcontentloaded',timeout=120000)
        page.wait_for_function('window.__papercraft?.ready&&window.__world',timeout=120000,polling=100)
        print('READY',root,flush=True)
        data=page.evaluate(JS);data.update(errors=errors,failed=failed)
        print('DONE',root,errors,failed,flush=True);return data
    finally:page.close();server.shutdown()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    a=json.loads((out/'baseline-raw.json').read_text()) if '--reuse-baseline' in sys.argv[4:] else inspect(b,baseline)
    (out/'baseline-raw.json').write_text(json.dumps(a))
    c=inspect(b,candidate);(out/'candidate-raw.json').write_text(json.dumps(c));b.close()
assert a['plan']==c['plan'],'world plan changed'
assert not (a['errors'] or c['errors'] or a['failed'] or c['failed'])
shots=[]
for x,y in zip(a['shots'],c['shots']):
    assert (x['name'],x['time'])==(y['name'],y['time'])
    assert not y['invalid'] and not y['boundsErrors'],(y['name'],y['invalid'],y['boundsErrors'])
    assert set(y['poses'])<=set(x['poses'])|set(x['invalid'])
    n=0;err=0
    for k,v in y['poses'].items():
        if k in x['invalid']:continue
        assert len(v)==len(x['poses'][k]);n+=len(v)//16
        err=max(err,max((abs(q-r) for q,r in zip(v,x['poses'][k])),default=0))
    assert err<=1e-6,(y['name'],err,[(k,max(abs(q-r) for q,r in zip(v,x['poses'][k]))) for k,v in y['poses'].items() if k not in x['invalid'] and max(abs(q-r) for q,r in zip(v,x['poses'][k]))>1e-6])
    shots.append({'shot':y['name'],'time':y['time'],'baselineActorMatrices':x['activeActors'],'visibleActorMatrices':y['activeActors'],'matchedActorMatrices':n,'maxMatrixError':err,'baselineInvalidBatches':x['invalid'],**y['stats']})
result={'identicalPlan':True,'shots':shots,'errors':[],'failed':[]}
(out/'metrics.json').write_text(json.dumps(result,indent=2)+'\n')
(out/'plan.json').write_text(json.dumps({'plan':c['plan']})+'\n')
print(json.dumps(result,indent=2))
