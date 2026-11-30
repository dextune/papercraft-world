import os,sys,json,threading,functools,http.server,time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
exe=os.environ.get('CHROMIUM_EXECUTABLE')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 for name in sys.argv[3:] or ['auto','fast']:
  errors=[];fail=[];page=browser.new_page(viewport={'width':960,'height':540},ignore_https_errors=True)
  page.add_init_script("let seed=12345; Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};")
  page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e),flush=True)))
  page.on('console',lambda m:(errors.append(m.text),print('ERROR',m.text,flush=True)) if m.type=='error' else None)
  page.on('requestfailed',lambda r:fail.append([r.url,r.failure]))
  page.on('response',lambda r:fail.append([r.url,r.status]) if r.status>=400 else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/?quality={name}',wait_until='domcontentloaded',timeout=120000)
  page.wait_for_function('window.__papercraft?.ready && window.__world',timeout=120000)
  print('READY',name,flush=True)
  metrics=page.evaluate("""async name=>{const h=window.__papercraft,r=h.post.renderer;
    h.restart();h.step(8,10);h.look(52,-6,95,1.5);h.step(0,1);
    let updates=0,frames=0; const orig=r.shadowMap.render;
    r.shadowMap.render=function(...a){if(r.shadowMap.needsUpdate||r.shadowMap.autoUpdate)updates++;return orig.apply(this,a);};
    const times=[];let prev=performance.now();
    h.resume();await new Promise(resolve=>{function tick(now){times.push(now-prev);prev=now;frames++;if(frames>=12)resolve();else requestAnimationFrame(tick);}requestAnimationFrame(tick);});
    h.step(0,1);r.shadowMap.render=orig;
    return {mode:name,frameScale:h.frame.renderScale??1,pixelRatio:r.getPixelRatio(),width:r.domElement.width,height:r.domElement.height,shadowMapAutoUpdate:r.shadowMap.autoUpdate,shadowUpdates:updates,rafFrames:frames,rafIntervals:times,msaa:h.post.rtScene.samples,plan:window.__world.livingPlan,living:window.__world.living};
  }""",name)
  page.screenshot(path=str(out/(name+'.jpg')),type='jpeg',quality=88,timeout=90000)
  metrics.update(errors=errors,failed=fail);(out/(name+'.json')).write_text(json.dumps(metrics,indent=2))
  print('RESULT',name,json.dumps({k:v for k,v in metrics.items() if k not in ['plan','living']}),flush=True)
  page.close()
  if errors or fail:sys.exit(1)
 browser.close()
 server.shutdown()
