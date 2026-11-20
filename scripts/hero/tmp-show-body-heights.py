import json, sys
sys.stdout.reconfigure(encoding='utf-8')
rows=[]
for line in open(r'C:\lt\packs\_batch720\body-heights.log', encoding='utf-16', errors='replace'):
    line=line.strip()
    if not line or '\t' not in line:
        continue
    slug, js = line.split('\t', 1)
    try:
        d=json.loads(js)
    except Exception:
        continue
    parts=[]
    for s in ['idle','run','basic','ultimate','hit','fall-die']:
        v=d.get(s)
        if v: parts.append('%s=%d(%.2fx)'%(s, v['median'], v['ratio']))
    rows.append((slug, parts))
for slug, parts in rows:
    print(slug.ljust(24), ' | '.join(parts))
