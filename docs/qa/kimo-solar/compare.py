# Side-by-side compare: approved demo v3b (LEFT) | in-game capture (RIGHT) at the same moment of the timeline.
# The game page has a top UI bar; the battle canvas rect is read from report.json and cropped/scaled to the demo stage.
# Usage: <pack python> docs/qa/kimo-solar/compare.py <demo.mp4> <game_frames_dir> <outDir> [tag] [report.json]
import sys, os, subprocess, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
demo, gdir, out = sys.argv[1:4]; tag = sys.argv[4] if len(sys.argv) > 4 else 'cmp'
rep = sys.argv[5] if len(sys.argv) > 5 else os.path.join(os.path.dirname(gdir.rstrip('/\\')), 'report.json')
os.makedirs(out, exist_ok=True)
FF = r'C:\ffmpeg\bin\ffmpeg.exe' if os.path.exists(r'C:\ffmpeg\bin\ffmpeg.exe') else 'ffmpeg'
rect = None
if os.path.exists(rep):
    c = json.load(open(rep, encoding='utf-8')).get('canvas')
    if c: rect = tuple(int(round(v)) for v in c['rect'])
BEATS = [(62, 'darken'), (96, 'sunopen'), (116, 'pour'), (150, 'heatsoak'), (190, 'release')]
font = ImageFont.truetype(r'C:\Windows\Fonts\arialbd.ttf', 22)
def demo_frame(f):
    p = os.path.join(out, f'_d{f}.png')
    subprocess.run([FF, '-y', '-v', 'error', '-i', demo, '-vf', f'select=eq(n\\,{f})', '-vframes', '1', p], check=True)
    im = Image.open(p).convert('RGB'); os.remove(p); return im
def game_frame(f):
    im = Image.open(os.path.join(gdir, f'g_{f:04d}.jpg')).convert('RGB')
    if rect: im = im.crop(rect)
    return im.resize((1280, 720))
def lum(im): a = np.asarray(im).astype(np.float32); return float((a @ [0.299, 0.587, 0.114]).mean())
stats = []
for f, name in BEATS:
    d = demo_frame(f); g = game_frame(f)
    W, H = d.size
    sb = Image.new('RGB', (W * 2 + 8, H + 36), (20, 20, 20)); sb.paste(d, (0, 36)); sb.paste(g, (W + 8, 36))
    dr = ImageDraw.Draw(sb); dr.text((10, 6), f'DEMO v3b f{f} ({name})  mean {lum(d):.0f}', fill=(255, 255, 255), font=font)
    dr.text((W + 18, 6), f'GAME same moment  mean {lum(g):.0f}', fill=(255, 255, 255), font=font)
    sb.save(os.path.join(out, f'{tag}-{name}-full.jpg'), quality=90)
    box = (W * 0.45, 0, W, H * 0.62)
    z = lambda im: im.crop(tuple(int(v) for v in box)).resize((int((box[2] - box[0]) * 1.4), int((box[3] - box[1]) * 1.4)), Image.LANCZOS)
    zd, zg = z(d), z(g); zs = Image.new('RGB', (zd.width * 2 + 8, zd.height + 36), (20, 20, 20)); zs.paste(zd, (0, 36)); zs.paste(zg, (zd.width + 8, 36))
    dr = ImageDraw.Draw(zs); dr.text((10, 6), f'DEMO f{f} zoom', fill=(255, 255, 255), font=font); dr.text((zd.width + 18, 6), 'GAME zoom', fill=(255, 255, 255), font=font)
    zs.save(os.path.join(out, f'{tag}-{name}-zoom.jpg'), quality=90)
    stats.append({'frame': f, 'beat': name, 'demoMean': round(lum(d), 1), 'gameMean': round(lum(g), 1)})
print(json.dumps(stats))
