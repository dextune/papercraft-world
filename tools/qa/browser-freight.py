"""Check rendered freight matrices against the actual world clock and save a close-up.
Usage: python3 tools/qa/browser-freight.py /tmp/freight-qa
Requires Playwright Chromium. Uses software rendering for reproducibility.
"""
import functools
import http.server
import json
import os
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2] / "app"
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"), headless=True, args=["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--disable-dev-shm-usage"])
        page = browser.new_page(viewport={"width": 960, "height": 540}, ignore_https_errors=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("requestfailed", lambda r: errors.append(r.url))
        page.on("response", lambda r: errors.append(r.url + " HTTP " + str(r.status)) if r.status >= 400 else None)
        page.goto(f"http://127.0.0.1:{server.server_port}/?test&capture&size=960x540", wait_until="domcontentloaded", timeout=90000)
        page.wait_for_function("window.__papercraft?.ready && window.__world", timeout=90000)
        result = page.evaluate("""async ()=>{
          const {freightSchedule}=await import('/src/systems/transport/freight-schedule.js');
          const h=window.__papercraft,ds=window.__world.livingPlan.freight;
          const b=h.scene.getObjectByName('living-freight-carts'),c=h.scene.getObjectByName('living-freight-cargo');
          if(!b||!c||b.count!==ds.length||c.count!==ds.length)throw Error('Missing freight instances');
          const schedules=ds.map(d=>freightSchedule(d.route,d.phase));
          let maxPositionError=0,maxCargoError=0,maxYawError=0,loadedChecks=0,emptyChecks=0;
          const check=()=>{
            for(let i=0;i<ds.length;i++){
              const pose=schedules[i](h.time),a=b.instanceMatrix.array,k=c.instanceMatrix.array,o=i*16;
              maxPositionError=Math.max(maxPositionError,Math.hypot(a[o+12]-pose.x,a[o+14]-pose.z));
              maxYawError=Math.max(maxYawError,Math.abs(a[o]-Math.cos(pose.yaw)),Math.abs(a[o+8]-Math.sin(pose.yaw)));
              maxCargoError=Math.max(maxCargoError,Math.abs(Math.hypot(k[o],k[o+1],k[o+2])-(pose.loaded?1:0)));
              if(pose.loaded)loadedChecks++;else emptyChecks++;
            }
          };
          h.restart();check();
          for(const delta of [10,17,33]){h.step(delta,1);check();}
          h.restart();check();
          h.step(10,1);check();
          const active=schedules.map((s,i)=>({i,...s(h.time)})).find(p=>p.state==='outbound');
          if(!active)throw Error('No visible outbound freight');
          return {vehicles:ds.length,maxPositionError,maxYawError,maxCargoError,loadedChecks,emptyChecks,active,time:h.time};
        }""")
        p = result["active"]
        page.evaluate("([x,z])=>{const h=window.__papercraft;h.look(x,z,18,0.4);h.step(0,1)}", [p["x"], p["z"]])
        page.screenshot(path=str(out / "freight-close.jpg"), type="jpeg", quality=88, timeout=90000)
        result["errors"] = errors
        (out / "browser-freight.json").write_text(json.dumps(result, indent=2) + "\n")
        browser.close()
        print(json.dumps(result))
        if errors or result["maxPositionError"] > .0001 or result["maxYawError"] > .0001 or result["maxCargoError"] > .0001 or not result["loadedChecks"] or not result["emptyChecks"]:
            sys.exit(1)
finally:
    server.shutdown()
