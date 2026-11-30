"""Compare actual instance matrices and plan against a separate baseline app."""
import functools, http.server, json, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

baseline, candidate, output = map(Path, sys.argv[1:4])
output.mkdir(parents=True, exist_ok=True)

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

JS = """async () => {
    const THREE = await import('three'), h=window.__papercraft, w=window.__world;
    const plan=w.livingPlan, residents=plan.residents, r=h.post.renderer;
    const light=h.scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
    const optimized=!!w.renderOptimization?.population;
    const byName=new Map();
    h.scene.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('folk'))byName.set(o.name,o);});
    const robed=k=>k==='robed'||k==='monk', groups=new Map();
    for(let i=0;i<residents.length;i++){
      const a=residents[i], family=robed(a.kind)?'folk-robed':'folk';
      let key=family;
      if(optimized){
        const xs=a.route.map(p=>p[0]),zs=a.route.map(p=>p[1]);
        key+=':residents:'+Math.floor((Math.min(...xs)+Math.max(...xs))/96)+':'+Math.floor((Math.min(...zs)+Math.max(...zs))/96);
      }
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);
    }
    const snap=name=>{
      const f=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(h.camera.projectionMatrix,h.camera.matrixWorldInverse),h.camera.coordinateSystem);
      const sf=light.shadow.getFrustum(),poses={},active=[];
      for(const [key,ids] of groups){
        const m=byName.get(key);if(!m)throw Error('missing '+key);
        const offset=optimized?0:m.count-ids.length;
        if(optimized&&!f.intersectsObject(m)&&!sf.intersectsObject(m))continue;
        active.push(key);
        for(let n=0;n<ids.length;n++){
          const i=n+offset;poses[ids[n]]=Array.from(m.instanceMatrix.array.slice(i*16,(i+1)*16));
        }
      }
      return {name,time:h.time,poses,active,stats:optimized?{...w.renderOptimization.population}:null};
    };
    h.restart();h.step(8,10);
    const shots=[snap('overview')];
    for(const [name,x,z,d] of [['port',52,-6,95],['west',-110,-20,60],['central',0,-12,70],['port-return',52,-6,95]]){
      h.look(x,z,d,1.5);h.step(.5,10);shots.push(snap(name));
    }
    h.restart();h.step(18,10);shots.push(snap('tour-cut'));
    // Automatic tour is active, not the manual look camera. This specifically
    // exercises the shadow anchor invalidation bug on the non-origin shot.
    let updates=0,frames=0;const old=r.shadowMap.render;
    r.shadowMap.render=function(...a){if(r.shadowMap.needsUpdate||r.shadowMap.autoUpdate)updates++;return old.apply(this,a);};
    h.resume();
    await new Promise(resolve=>{function tick(){if(++frames>=12)resolve();else requestAnimationFrame(tick);}requestAnimationFrame(tick);});
    r.shadowMap.render=old;h.step(0,1);
    return {plan,shots,live:{frames,shadowUpdates:updates}};
}"""

def inspect(browser, root):
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root.resolve())))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    page=browser.new_page(viewport={'width':960,'height':540},ignore_https_errors=True)
    errors=[];failed=[]
    page.add_init_script("let seed=12345; Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};")
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('requestfailed',lambda r:failed.append([r.url,r.failure]))
    page.on('response',lambda r:failed.append([r.url,r.status]) if r.status>=400 else None)
    try:
        page.goto(f'http://127.0.0.1:{server.server_port}/?size=960x540',wait_until='domcontentloaded',timeout=120000)
        page.wait_for_function('window.__papercraft?.ready && window.__world',timeout=120000)
        print('READY',str(root),flush=True)
        result=page.evaluate(JS)
        result.update(errors=errors,failed=failed)
        print('DONE',str(root),result['live'],errors,failed,flush=True)
        return result
    finally:
        page.close();server.shutdown()

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    a=inspect(browser,baseline);b=inspect(browser,candidate)
    browser.close()
assert a['plan']==b['plan'], 'generated world changed'
assert not (a['errors'] or a['failed'] or b['errors'] or b['failed'])
shots=[]
for x,y in zip(a['shots'],b['shots']):
    assert x['name']==y['name'] and x['time']==y['time']
    assert len(y['poses'])==y['stats']['updatedResidents'], (y['name'],len(y['poses']),y['stats'])
    assert all(i in x['poses'] for i in y['poses'])
    error=max((abs(a-b) for i,m in y['poses'].items() for a,b in zip(m,x['poses'][i])),default=0)
    assert error<=1e-6,(y['name'],error)
    shots.append({'shot':y['name'],'time':y['time'],'baselineResidents':len(x['poses']),'candidateResidents':len(y['poses']),'maxMatrixError':error,**y['stats']})
assert any(s['skippedResidents']>0 for s in shots)
assert b['live']['shadowUpdates']<a['live']['shadowUpdates'], (a['live'],b['live'])
result={'identicalPlan':True,'shots':shots,'liveBaseline':a['live'],'liveCandidate':b['live'],'errors':[],'failed':[]}
(output/'metrics.json').write_text(json.dumps(result,indent=2)+'\n')
(output/'plan.json').write_text(json.dumps({'plan':b['plan']})+'\n')
print(json.dumps(result,indent=2))
