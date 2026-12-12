import json, os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(HERE, 'livecanvas')
dump = json.load(open(os.path.join(D, 'live-canvas-dump.json'), encoding='utf-8'))
img = Image.open(os.path.join(D, 'live-canvas-d20.png')).convert('RGB')
arr = np.asarray(img, np.uint8)
print('canvas size', img.size, 'dump bh/k/bw/bhh', dump['bh'], dump['k'], dump['bw'], dump['bhh'])
# the live canvas is the FULL 1280x720 battle scene; we need the enemy0 unit's screen position.
# The dump gives footOx/footOy/ox0/oy0 relative to the unit's WORLD position (t.x,t.y), not canvas px.
# Without separately dumping t.x/t.y and the camera transform, we approximate: for the one-enemy default
# camera, convert using the SAME scale factor s=247/bh used in render_live_inputs.py, and locate the torso
# box by scanning the canvas near the known enemy anchor cluster (use anchors' bbox as a proxy for the unit).
anchors = dump['anchors']
ax = [a['x'] for a in anchors]; ay = [a['y'] for a in anchors]
cx_buf = sum(ax) / len(ax)
# foot buffer coords
footBufX = dump['footOx'] + dump['bw'] / 2.0
footBufY = dump['footOy'] + (dump['bhh'] - dump['bhW'] * 0.4)
bh = dump['bh']
print('footBuf', footBufX, footBufY, 'anchors x range', min(ax), max(ax))
# We do not have the unit's world->screen mapping saved in this dump. Flag as unresolved.
print('UNRESOLVED: live-canvas-dump.json lacks unit screen position (t.x,t.y) / camera transform needed to')
print('locate the torso box on the full 1280x720 canvas; cannot compute torso orange% on the live canvas')
print('without that. Would need an additional window.__HV_BURN_DUMP field (screen-space foot position) to finish.')
