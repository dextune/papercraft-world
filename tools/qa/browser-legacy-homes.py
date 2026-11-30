import base64,os,sys,json,threading,functools,http.server,time,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
exe=os.environ.get('CHROMIUM_EXECUTABLE')
sample_count=int(os.environ.get('PAPERCRAFT_QA_SAMPLES','3'))
if not 1<=sample_count<=100: raise ValueError('PAPERCRAFT_QA_SAMPLES must be 1..100')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':960,'height':540},ignore_https_errors=True)
 page.add_init_script("let seed=12345; Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};")
 errors=[]; failed=[];warnings=[]
 page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e),flush=True)))
 page.on('console',lambda m:(errors.append(m.text),print('ERROR',m.text,flush=True)) if m.type=='error' else warnings.append(m.text) if m.type=='warning' else None)
 page.on('requestfailed',lambda r:failed.append([r.url,r.failure]))
 page.on('response',lambda r:failed.append([r.url,r.status]) if r.status>=400 else None)
 page.goto(f'http://127.0.0.1:{server.server_port}/?test&capture&size=960x540',wait_until='domcontentloaded',timeout=120000)
 page.wait_for_function('window.__papercraft?.ready && window.__world',timeout=120000)
 print('READY',flush=True)
 result=page.evaluate("""()=>{const h=window.__papercraft,r=h.post.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 const groups={meshes:0,opaqueGroupDraws:0,allGroups:0,multiMeshes:0,maxGroups:0,casters:0};h.scene.traverse(o=>{if(!o.isMesh)return;groups.meshes++;if(o.castShadow)groups.casters++;const g=o.geometry.groups||[];if(Array.isArray(o.material)){groups.allGroups+=g.length;groups.multiMeshes++;groups.maxGroups=Math.max(groups.maxGroups,g.length);if(o.material.every(m=>m&&!m.transparent))groups.opaqueGroupDraws+=g.length;}});
 h.restart();h.step(8,10);gl.finish();
 return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),groups,build:h.printStats(0),living:window.__world.living,perf:window.__world.renderOptimization||null};}""")
 print('META',json.dumps({k:v for k,v in result.items() if k!='living'}),flush=True)
 (out/'plan.json').write_text(json.dumps({'plan':page.evaluate('window.__world.livingPlan')}))
 result['samples']={}
 for shot in (['overview','port-homes'] if '--west' in sys.argv[3:] else ['overview','port']):
  if shot=='port':page.evaluate("()=>{const h=window.__papercraft;h.look(52,-6,95,1.5);h.step(0,1);h.post.renderer.getContext().finish();}")
  if shot=='west':page.evaluate("()=>{const h=window.__papercraft;h.look(-125,-32,65,1.5);h.step(0,1);h.post.renderer.getContext().finish();}")
  if shot=='port-homes':page.evaluate("()=>{const h=window.__papercraft;h.restart();h.step(8,10);h.look(60,-19,32,1.5);h.step(0,1);h.post.renderer.getContext().finish();}")
  if shot=='port-homes':result['legacyHomes']=page.evaluate("""()=>{const h=window.__papercraft,items=[];h.scene.traverse(o=>{if(o.name.startsWith('legacy-port-home:')){o.updateWorldMatrix(true,true);items.push({type:o.name.split(':')[1],meshes:(()=>{let n=0;o.traverse(m=>{if(m.isMesh)n++});return n})()})}});return items}""")
  (out/(shot+'.jpg')).write_bytes(base64.b64decode(page.evaluate("()=>{const h=window.__papercraft;h.step(0,1);return h.post.renderer.domElement.toDataURL('image/jpeg',.88).split(',')[1]}")))
  for i in range(sample_count):
   v=page.evaluate("""()=>{const h=window.__papercraft,r=h.post.renderer,gl=r.getContext();gl.finish();r.info.autoReset=false;r.info.reset();let calls=0;const fn=r.render; r.render=function(...args){calls++;return fn.apply(this,args)};const start=performance.now();h.step(1/30,30);const submitted=performance.now()-start;gl.finish();const elapsed=performance.now()-start;r.render=fn;const m={ms:elapsed,submitMs:submitted,draws:r.info.render.calls,triangles:r.info.render.triangles,passes:calls};r.info.autoReset=true;return m;}""")
   print('SAMPLE',shot,i,json.dumps(v),flush=True)
   result['samples'].setdefault(shot,[]).append(v)
 result.update(errors=errors,failed=failed,warnings=warnings)
 (out/'metrics.json').write_text(json.dumps(result,indent=2))
 print('RESULT',len(errors),len(failed),flush=True)
 browser.close()
 server.shutdown()
 if errors or failed:sys.exit(1)
