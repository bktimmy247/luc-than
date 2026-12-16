# Bake the ultimate set piece (owner 15/12/2026, second reference video, then "làm 2,3,4"; the owner kept only
# Bạch Hổ Sát Thần's spirit tigers) into the hero's VFX pack, the same way build-ult-backdrops.py bakes the
# backdrops: every pixel comes from our own renderer (scripts/hero/ult_spectacles/art.py), except the beast,
# which is re-lit from Bạch Hổ's own ultimate frames.
#   vfx-sp-main    the spectral beast (4 frames)
#   vfx-sp-spark   4 additive sprites (glint, ember, streak, motes)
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
    'bach-ho-sat-than': dict(kind='herd', count=5, seed=21, src=(9, 'tiger'), foot=.79,
        pal=pal('#0b3a34', '#3fd6a8', '#c8ffe8', '#ffffff'), spark=pal('#0b3a34', '#3fd6a8', '#c8ffe8', '#ffffff'), ground='claw',
        note='năm hổ hồn trắng ngọc (dáng chính con hổ trong ulti của Bạch Hổ) phi xuyên các hàng địch'),
}
ROLE = {'vfx-sp-main': 'the set piece', 'vfx-sp-spark': 'additive sprites', 'vfx-sp-ground': 'floor light pool and floor band'}
def webp(img):
    b = io.BytesIO(); img.save(b, 'WEBP', quality=90, method=6); return b.getvalue()
def layers(slug, d):
    idx, kind = d['src']; path, cols, cw, ch = TIGER
    main = A.beast((os.path.join(ROOT, path), idx, cols, cw, ch), kind, d['pal'], d['seed'], gain=d.get('gain', 1.0))
    spark = A.sparks(d['spark'], d['seed'] + 5)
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
