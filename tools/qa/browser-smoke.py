"""Optional Playwright QA tool. Run with Python Playwright and Chromium installed."""
import argparse
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--app', type=Path, default=Path(__file__).resolve().parents[2] / 'app')
parser.add_argument('--browser-executable')
parser.add_argument('--capture', type=Path, help='Optional path outside the repository for a PNG.')
parser.add_argument('--legacy', action='store_true', help='Disable Living World additions for baseline.')
parser.add_argument('--plan-json', type=Path, help='Export the actual generated Living World plan for audit.')
parser.add_argument('--tour', action='store_true', help='Sample every existing tour stop.')
args = parser.parse_args()

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(args.app.resolve())))
threading.Thread(target=server.serve_forever, daemon=True).start()
errors, warnings, failures = [], [], []
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.browser_executable, headless=True,
            args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'])
        page = browser.new_page(viewport={'width': 960, 'height': 540}, ignore_https_errors=True)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else warnings.append(m.text) if m.type == 'warning' else None)
        page.on('requestfailed', lambda r: failures.append([r.url, r.failure]))
        page.on('response', lambda r: failures.append([r.url, r.status]) if r.status >= 400 else None)
        try:
            page.goto(f'http://127.0.0.1:{server.server_port}/?test&capture&size=960x540' + ('&legacy' if args.legacy else ''), timeout=90000)
            page.wait_for_function('window.__papercraft?.ready && window.__world', timeout=90000)
            metrics = page.evaluate("""() => {
                const h=window.__papercraft; h.restart(); h.step(3,10);
                let meshes=0,instances=0,casters=0;
                h.scene.traverse(o=>{if(o.isMesh){meshes++;if(o.isInstancedMesh)instances+=o.count;if(o.castShadow)casters++}});
                return {pieces:h.pieces,meshes,instances,casters,printStats:h.printStats(0),duration:window.__world.DURATION,living:window.__world.living||null};
            }""")
            if args.plan_json:
                args.plan_json.write_text(json.dumps({'plan':page.evaluate('window.__world.livingPlan||null')}, indent=2))
            if args.capture:
                page.screenshot(path=str(args.capture), timeout=60000)
            if args.tour:
                for delta in [15]*9:
                    page.evaluate('(dt) => window.__papercraft.step(dt, 10)', delta)
            metrics.update(errors=errors, warnings=warnings, failed=failures)
            print(json.dumps(metrics, ensure_ascii=False, indent=2))
        except Exception:
            print(json.dumps({'errors':errors,'warnings':warnings,'failed':failures}, ensure_ascii=False))
            raise
        finally:
            browser.close()
finally:
    server.shutdown()
if errors or failures:
    raise SystemExit(1)
