from PIL import Image
import json, shutil
from pathlib import Path
q = Path('docs/qa/chu-tuoc-phoenix'); d = q / 'parity'
shutil.copy('C:/lt/tmp-v9c/f-d20.png', d / 'fresh-d20.png'); shutil.copy('C:/lt/tmp-v9c/report.json', d / 'fresh-report.json')
demo = Image.open(d / 'py-frame.png').convert('RGB')          # demo burn PEAK f165 d20 (parity frame)
game = Image.open(d / 'fresh-d20.png').convert('RGB')         # live burn PEAK d20 freeze
meta = json.load(open(d / 'py-meta.json')); rep = json.load(open(d / 'fresh-report.json', encoding='utf-8'))
e = [x for x in rep['d20'] if x['id'] == 'e-0'][0]; R = e['rect']
fx, fy, bh = R['x'] + e['footDx'] * R['sx'], R['y'] + e['footDy'] * R['sy'], e['bhDev'] * R['sy']
def box(fx, fy, bh): return (int(fx - 1.1 * bh), int(fy - 1.7 * bh), int(fx + 1.1 * bh), int(fy + 0.2 * bh))
gc = game.crop(box(fx, fy, bh)); dc = demo.crop(box(meta['px'], meta['py'], meta['bh']))
W, H = gc.width * 2, gc.height * 2                              # 2x zoom, <=1000px wide
gc = gc.resize((W, H), Image.LANCZOS); dc = dc.resize((W, H), Image.LANCZOS)
gc.save(q / 'zoom-game.png'); dc.save(q / 'zoom-demo.png')
s = Image.new('RGB', (W * 2 + 16, H), (20, 20, 20)); s.paste(dc, (0, 0)); s.paste(gc, (W + 16, 0)); s.save(q / 'flame-compare-single.png')
Hf = 720; a = demo.resize((int(demo.width * Hf / demo.height), Hf)); b = game.resize((int(game.width * Hf / game.height), Hf))
c = Image.new('RGB', (a.width + b.width + 20, Hf), (20, 20, 20)); c.paste(a, (0, 0)); c.paste(b, (a.width + 20, 0)); c.save(q / 'flame-compare-full.png')
print('zoom', W, H, 'single', s.size, 'full', c.size)
