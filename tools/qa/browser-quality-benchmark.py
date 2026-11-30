import os,sys,json,threading,functools,http.server,statistics,time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2])
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':960,'height':540},ignore_https_errors=True)
 page.add_init_script("let seed=12345; Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};")
 errors=[];failed=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('requestfailed',lambda r:failed.append([r.url,r.failure]))
 page.on('response',lambda r:failed.append([r.url,r.status]) if r.status>=400 else None)
 page.goto(f'http://127.0.0.1:{server.server_port}/?test&capture&size=960x540',wait_until='domcontentloaded',timeout=120000)
 page.wait_for_function('window.__papercraft?.ready && window.__world',timeout=120000)
 result=page.evaluate("""()=>{const h=window.__papercraft,r=h.post.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),build:h.printStats(0),render:window.__world.living.render}}""")
 result['shots']={}
 for name,cam in [('overview',None),('port',[52,-6,95,1.5]),('west',[-125,-32,65,1.5])]:
  v=page.evaluate("""(cam)=>{const h=window.__papercraft,r=h.post.renderer,gl=r.getContext();h.restart();h.step(8,10);if(cam){h.look(...cam);h.step(0,1);}gl.finish();for(let i=0;i<5;i++){h.step(1/30,30);gl.finish();}
   const result=[];r.info.autoReset=false;for(let i=0;i<15;i++){r.info.reset();const start=performance.now();h.step(1/30,30);gl.finish();result.push({ms:performance.now()-start,draws:r.info.render.calls,triangles:r.info.render.triangles});}r.info.autoReset=true;return result;}""",cam)
  result['shots'][name]=v
  print(name,statistics.median(s['ms'] for s in v),flush=True)
 result.update(errors=errors,failed=failed)
 out.write_text(json.dumps(result,indent=2));print('errors',len(errors),len(failed),flush=True)
 browser.close();server.shutdown()
 if errors or failed:sys.exit(1)
