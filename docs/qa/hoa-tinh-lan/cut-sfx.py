# Cut Hoả Tinh Lân SFX straight from the owner's clip audio (no mixing, no library sounds).
# Times are source-clip seconds, one slice per punch, each starting on the punch frame.
import subprocess, hashlib, json, pathlib
CL = pathlib.Path(r'C:\lt\packs\hoa-tinh-lan\clips')
OUT = pathlib.Path(r'C:\lt\wt-hoa-tinh-lan\assets\audio\sfx\hoa-tinh-lan')
FR = 1/24
B = [37, 48, 60, 63, 67, 76]  # atk.mp4 punch frames
U = [103, 111]                # ultimate.mp4 impact frames
rows = {}
def cut(name, clip, a, b):
    p = OUT / name
    fade = max(0.0, (b - a) - 0.02)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.4f}', '-t', f'{b-a:.4f}', '-i', str(CL / clip), '-vn', '-ac', '1', '-ar', '44100',
                    '-af', f'afade=t=out:st={fade:.4f}:d=0.02', '-c:a', 'pcm_s16le', str(p)], check=True)
    rows[name] = {'source': clip, 'trim': [round(a, 4), round(b - a, 4)], 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()}
cut('basic.wav', 'atk.mp4', 0.55, B[0] * FR)              # dash whoosh before the first punch
for i, f in enumerate(B):
    end = B[i + 1] * FR if i + 1 < len(B) else 3.95
    cut(f'basic-punch-{i+1}.wav', 'atk.mp4', f * FR, end)
cut('ultimate.wav', 'ultimate.mp4', 1.90, U[0] * FR)      # leap + fire-orb charge
cut('ultimate-hit-1.wav', 'ultimate.mp4', U[0] * FR, U[1] * FR)
cut('ultimate-hit-2.wav', 'ultimate.mp4', U[1] * FR, 6.03)
(pathlib.Path(r'C:\lt\wt-hoa-tinh-lan\.qa\sfx-cuts.json')).write_text(json.dumps(rows, indent=1), encoding='utf-8')
print(json.dumps(rows, indent=1))
