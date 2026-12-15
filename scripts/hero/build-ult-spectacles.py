# Bake the ultimate set pieces (owner 15/12/2026, second reference video, then "làm 2,3,4") into each hero's VFX
# pack, the same way build-ult-backdrops.py bakes the backdrops: every pixel comes from our own renderer
# (scripts/hero/ult_spectacles/art.py), except the beasts, which are re-lit from our own ultimate frames.
#   vfx-sp-main    the set piece: crescent blade (6 frames) | spectral beast (4 frames) | mirror gate (6 frames)
#   vfx-sp-spark   4 additive sprites (glint, ember, streak, motes) or mirror shards for the gate
#   vfx-sp-ground  2 cells: a floor light pool, and the band the set piece leaves along the floor
# Writes content-hashed webp files into assets/vfx/<slug>/, the clip rows into provenance.json and
# battle.actions.ultimate.cinematic.spectacle into hero.json (kept in place when it is already there).
# Deterministic (fixed seeds). Usage: python3 scripts/hero/build-ult-spectacles.py [--preview DIR]
import os, sys, json, hashlib, io
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ult_spectacles'))
import art as A
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEN = 'scripts/hero/build-ult-spectacles.py (own renderer, numpy + PIL, fixed seeds)'
TIGER = ('assets/vfx/bach-ho-sat-than/vfx-ultimate-3d0b29d6.webp', 8, 360, 202)
def pal(*c): return [(0, '#000000'), (.18, c[0]), (.42, c[1]), (.72, c[2]), (1, c[3])]
HEROES = {
    'mo-bia-kiem-khach': dict(kind='crescent', seed=11, pal=pal('#2a1250', '#2f9e9a', '#8ff5dc', '#ffffff'),
        spark=pal('#3a2408', '#c89a30', '#ffe7a0', '#ffffff'), ground='slash',
        note='lưỡi chém trăng khuyết màu ngọc bích viền tím quét ngang cả sân địch, tia lửa vàng như mộ kiếm'),
    'xich-nhat-dao-dong': dict(kind='crescent', seed=12, pal=pal('#4a0604', '#d4300c', '#ffaa3a', '#fffbe8'),
        spark=pal('#4a0604', '#ff5a10', '#ffc860', '#fffbe8'), ground='fire',
        note='lưỡi chém trăng khuyết đỏ mặt trời quét ngang cả sân địch, để lại vệt cháy'),
    'ngu-cot-kiem-co': dict(kind='crescent', seed=13, pal=pal('#04204a', '#1880d0', '#7ee8ff', '#ffffff'),
        spark=pal('#04204a', '#2aa0e0', '#b8f4ff', '#ffffff'), ground='slash',
        note='lưỡi chém trăng khuyết xanh nước biển quét ngang cả sân địch, bọt sáng văng theo'),
    'bach-ho-sat-than': dict(kind='herd', count=5, seed=21, src=(9, 'tiger'), foot=.79,
        pal=pal('#0b3a34', '#3fd6a8', '#c8ffe8', '#ffffff'), spark=pal('#0b3a34', '#3fd6a8', '#c8ffe8', '#ffffff'), ground='claw',
        note='năm hổ hồn trắng ngọc (dáng chính con hổ trong ulti của Bạch Hổ) phi xuyên các hàng địch'),
    'hoa-tinh-lan': dict(kind='herd', count=4, lead=60, gain=.78, seed=22, src=(4, 'tiger-leap'), foot=.66,
        pal=pal('#5a0802', '#e0400a', '#ffb43c', '#fff6d8'), spark=pal('#5a0802', '#ff6a1a', '#ffc860', '#fff6d8'), ground='fire',
        note='bốn lân lửa (dáng thú bờm lớn đang vồ, lấy hình khối từ khung thú trong kho VFX rồi đốt thành lửa) phi xuyên các hàng địch'),
    'kinh-ho-yeu': dict(kind='gate', seed=31, pal=pal('#06303e', '#18a8b8', '#90f4ec', '#ffffff'),
        spark=pal('#06303e', '#18a8b8', '#90f4ec', '#ffffff'), ground='gate',
        note='cổng gương sáng dựng đứng mở ra trước hàng địch, mặt gương gợn sóng, mảnh gương bắn vào địch khi trúng đòn'),
}
ROLE = {'vfx-sp-main': 'the set piece', 'vfx-sp-spark': 'additive sprites', 'vfx-sp-ground': 'floor light pool and floor band'}
def webp(img):
    b = io.BytesIO(); img.save(b, 'WEBP', quality=90, method=6); return b.getvalue()
def layers(slug, d):
    if d['kind'] == 'crescent':
        main = A.crescent(d['pal'], d['seed'])
    elif d['kind'] == 'herd':
        idx, kind = d['src']; path, cols, cw, ch = TIGER
        main = A.beast((os.path.join(ROOT, path), idx, cols, cw, ch), kind, d['pal'], d['seed'], gain=d.get('gain', 1.0))
    else:
        main = A.gate(d['pal'], d['seed'])
    spark = A.sparks(d['spark'], d['seed'] + 5, shards=d['kind'] == 'gate')
    ground = A.ground(d['pal'], d['seed'] + 6, d['ground'])
    return {'vfx-sp-main': main, 'vfx-sp-spark': spark, 'vfx-sp-ground': ground}
def main():
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    for slug, d in HEROES.items():
        vdir = os.path.join(ROOT, 'assets', 'vfx', slug); pfile = os.path.join(vdir, 'provenance.json')
        prov = json.load(open(pfile, encoding='utf8'))
        for old in [k for k in prov['clips'] if k.startswith('vfx-sp-')]:
            f = os.path.join(vdir, prov['clips'][old]['file'])
            if os.path.exists(f): os.remove(f)
            del prov['clips'][old]
        art = []
        for key, (img, cw, ch) in layers(slug, d).items():
            data = webp(img); sha = hashlib.sha256(data).hexdigest(); fn = f'{key}-{sha[:8]}.webp'
            open(os.path.join(vdir, fn), 'wb').write(data)
            cols = img.width // cw; foot = round(ch * d['foot']) if key == 'vfx-sp-main' and 'foot' in d else ch // 2
            prov['clips'][key] = {'file': fn, 'frames': cols, 'cols': cols, 'rows': 1, 'cellW': cw, 'cellH': ch,
                'atlasWidth': img.width, 'atlasHeight': img.height, 'frameMs': 80, 'blend': 'lighter', 'pivot': cw // 2, 'foot': foot,
                'role': f'ultimate spectacle {d["kind"]}: {ROLE[key]}', 'generator': GEN, 'sha256': sha, 'bytes': len(data)}
            art.append(key)
            if prev:
                os.makedirs(prev, exist_ok=True); img.save(os.path.join(prev, f'{slug}-{key}.png'))
        json.dump(prov, open(pfile, 'w', encoding='utf8'), ensure_ascii=False, indent=2); open(pfile, 'a').write('\n')
        hfile = os.path.join(ROOT, 'assets', 'characters', slug, 'hero.json'); h = json.load(open(hfile, encoding='utf8'))
        cin = h['battle']['actions']['ultimate']['cinematic']
        sp = {'kind': d['kind'], **{k: d[k] for k in ('count', 'lead') if k in d}, 'alpha': 1,
              'source': 'owner 15/12/2026 (video tham khảo thứ hai, "làm 2,3,4"): additive, dim/backdrop/hits/sfx unchanged; '
                        + d['note'] + '; ảnh nướng sẵn vfx-sp-* bằng ' + GEN.split(' ')[0], 'art': art}
        cin['spectacle'] = sp
        open(hfile, 'w', encoding='utf8').write(json.dumps(h, ensure_ascii=False, indent=2) + '\n')
        print(slug, d['kind'], ' '.join(f"{k}:{prov['clips'][k]['atlasWidth']}x{prov['clips'][k]['atlasHeight']}/{prov['clips'][k]['bytes']//1024}k" for k in art))
main()
