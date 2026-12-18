# Bake the six ultimate backdrops (owner 14/12/2026: "Làm cả 6 đi", then "học Kim Ô ... làm cho thật") into each
# hero's VFX pack, the same way scripts/hero/build-kimo-solar-vfx.py bakes the Kim Ô solar layers: every pixel comes
# from our own renderer (lit fbm smoke, god rays, fissures, caustics, canopy, sprites), nothing third-party.
#   vfx-bd-cloud   2 cells, smoke/canopy that drifts over the frame (source-over)
#   vfx-bd-light   1 cell, additive light: rays, glow, ground pools
#   vfx-bd-ground  1-2 cells, floor layers (see ground_cells: source-over / lighter)
#   vfx-bd-sprites painted particles (rocks, lanterns, eyes, embers, bubbles, petals)
#   vfx-bd-extra   the key element when there is one (moon, the great eye, flame tongues, jellyfish, brush strokes)
#   vfx-bd-words   Khaos only: the ulti's name in large brush words, one cell per word (owner 18/12/2026)
# Writes content-hashed webp files into assets/vfx/<slug>/, the clip rows into provenance.json and the clip keys into
# hero.json battle.actions.ultimate.cinematic.backdrop.art. Deterministic (fixed seeds).
# Usage: python3 scripts/hero/build-ult-backdrops.py [--preview DIR] [--only SLUG[,SLUG]]
import os, sys, json, hashlib, io
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ult_backdrops'))
import themes as T
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HEROES = {'thach-thai-mau': 'rockfall', 'dang-lung-ngu-nu': 'lantern_night', 'bach-nhan-dong-nhan': 'eyes',
          'chuc-long-hoa-dong': 'firesky', 'hai-nhan-dong-tu': 'abyss', 'thanh-de-xuan-than': 'spring',
          'khaos': 'ink_void'}  # Khaos: owner 18/12/2026, ulti not grand enough yet
GRID = {  # key -> (cols, rows) per theme where it is not a single column of full cells
    'rockfall': {'sprites': (4, 2)}, 'lantern_night': {'sprites': (4, 1)},
    'eyes': {'sprites': (4, 3), 'extra': (2, 2)}, 'firesky': {'sprites': (4, 1), 'extra': (3, 1)},
    'abyss': {'sprites': (4, 1), 'extra': (2, 1)}, 'spring': {'sprites': (5, 1)},
    'ink_void': {'sprites': (4, 2), 'extra': (1, 2), 'words': (2, 2)}}
ROLE = {'cloud': 'drifting smoke or canopy over the frame (source-over)', 'light': 'additive light: rays, glow, ground pools',
        'ground': 'floor layers under the foes', 'sprites': 'painted particles', 'extra': 'key element of the scene',
        'words': 'large brush words that fall on the foes, one per hit'}
def webp(img):
    b = io.BytesIO()
    img.save(b, 'WEBP', quality=90, method=6, **({'exact': True} if img.mode == 'RGBA' else {}))
    return b.getvalue()
def main():
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
    for slug, theme in HEROES.items():
        if only and slug not in only: continue
        d = getattr(T, theme)()
        layers = {'cloud': d['cloud'], 'light': d['light'], 'ground': d['ground'], 'sprites': d['sprites']}
        for x in ('moon', 'bigeye', 'flames', 'jelly', 'strokes'):
            if x in d: layers['extra'] = d[x]
        if 'words' in d: layers['words'] = d['words']
        vdir = os.path.join(ROOT, 'assets', 'vfx', slug); pfile = os.path.join(vdir, 'provenance.json')
        prov = json.load(open(pfile, encoding='utf8'))
        for old in [k for k in prov['clips'] if k.startswith('vfx-bd-')]:
            f = os.path.join(vdir, prov['clips'][old]['file'])
            if os.path.exists(f): os.remove(f)
            del prov['clips'][old]
        art = []
        for name, img in layers.items():
            key = 'vfx-bd-' + name; cols, rows = GRID[theme].get(name, (1, None))
            if rows is None:
                cw = img.width; cells = {'cloud': 2, 'ground': len(d.get('ground_cells', (1,)))}.get(name, 1)
                cols, rows = 1, cells
            cw, ch = img.width // cols, img.height // rows
            data = webp(img); sha = hashlib.sha256(data).hexdigest(); fn = f'{key}-{sha[:8]}.webp'
            open(os.path.join(vdir, fn), 'wb').write(data)
            prov['clips'][key] = {'file': fn, 'frames': cols * rows, 'cols': cols, 'rows': rows, 'cellW': cw, 'cellH': ch,
                'atlasWidth': img.width, 'atlasHeight': img.height, 'frameMs': 1000,
                'blend': 'lighter' if img.mode == 'RGB' else 'source-over', 'pivot': cw // 2, 'foot': ch // 2,
                'role': f'ultimate backdrop {theme.replace("_", "-")}: {ROLE[name]}',
                'generator': 'scripts/hero/build-ult-backdrops.py (own renderer, numpy + PIL, fixed seeds)',
                'sha256': sha, 'bytes': len(data)}
            if name == 'words':  # glyph outlines from the game's own brush font, baked into painted words
                prov['clips'][key]['font'] = 'Comforter Brush (assets/fonts/comforter-brush-*.woff2), SIL Open Font License 1.1'
            art.append(key)
            if prev:
                os.makedirs(prev, exist_ok=True); img.save(os.path.join(prev, f'{slug}-{name}.png'))
        json.dump(prov, open(pfile, 'w', encoding='utf8'), ensure_ascii=False, indent=2); open(pfile, 'a').write('\n')
        hfile = os.path.join(ROOT, 'assets', 'characters', slug, 'hero.json'); h = json.load(open(hfile, encoding='utf8'))
        bd = h['battle']['actions']['ultimate']['cinematic']['backdrop']; bd['art'] = art
        open(hfile, 'w', encoding='utf8').write(json.dumps(h, ensure_ascii=False, indent=2) + '\n')
        print(slug, theme, ' '.join(f"{k}:{prov['clips'][k]['atlasWidth']}x{prov['clips'][k]['atlasHeight']}/{prov['clips'][k]['bytes']//1024}k" for k in art))
main()
