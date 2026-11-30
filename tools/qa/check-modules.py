"""Validate the static application's module layout, syntax and import graph."""
from pathlib import Path
import re
import subprocess

repo = Path(__file__).resolve().parents[2]
app = repo / 'app'
files = set(app.rglob('*.js'))
assert sorted(p.name for p in repo.iterdir() if p.is_file() and p.name != '.git') == ['AGENTS.md', 'README.md']
assert not list((app / 'src').glob('*.js')), 'unclassified source files'
html = (app / 'index.html').read_text()
assert 'src="./src/core/scene.js"' in html
assert '"papercraft/": "./vendor/papercraft/"' in html
edges = {}
for path in sorted(files):
    source = path.read_text()
    subprocess.run(['node', '--input-type=module', '--check'], input=source, text=True, check=True)
    edges[path] = []
    for spec in re.findall(r"""^(?:import\s+(?:[^;]*?\s+from\s+)?|export\s+\{[^}]*\}\s+from\s+)['"]([^'"]+)['"]""", source, re.M):
        if spec == 'three':
            continue
        if spec.startswith('papercraft/'):
            target = (app / 'vendor' / spec).resolve()
        elif spec.startswith('.'):
            target = (path.parent / spec).resolve()
        else:
            raise AssertionError((path, spec))
        assert target in files, (path, spec, target)
        edges[path].append(target)

visiting, visited = set(), set()
def visit(path):
    assert path not in visiting, f'Circular dependency: {path}'
    if path in visited:
        return
    visiting.add(path)
    for dependency in edges[path]:
        visit(dependency)
    visiting.remove(path)
    visited.add(path)
for path in sorted(files):
    visit(path)
print(f'PASS: {len(files)} JS modules, {sum(map(len, edges.values()))} local import edges; syntax, paths and dependency cycles checked.')
