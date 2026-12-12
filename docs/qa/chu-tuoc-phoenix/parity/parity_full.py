# Full-fidelity demo re-render of ONE frame using render_battle_v3.py's own render() (all scene elements).
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
V3 = r'C:\Users\Admin\aicoworker\openclaw\workspace-main\projects\vfx-battle-phoenix\render_battle_v3.py'
src = open(V3, encoding='utf-8').read()
g = {'__file__': V3, '__name__': 'demo_v3'}
exec(src.split('for f in range(N)')[0], g)
f = int(sys.argv[1]) if len(sys.argv) > 1 else 165
g['render'](f)
import shutil
out = os.path.join(g['OUT'], 'f_%04d.jpg' % f)
shutil.copy(out, os.path.join(HERE, 'full-f%d.png' % f))
print('saved full-f%d.png from' % f, out)
