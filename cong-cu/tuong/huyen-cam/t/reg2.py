import re,json
R='@REPO@/'
def ed(f,*prs):
    s=open(R+f,encoding='utf8').read()
    for a,b in prs:
        if b in s and a not in b: continue
        if b in s: continue
        assert s.count(a)==1,(f,a[:60],s.count(a)); s=s.replace(a,b)
    open(R+f,'w',encoding='utf8').write(s)
a="  'assets/characters/ky-nuong/portrait-*.webp':[55,27,9], // Eye centre from the 5% portrait grid 2026-12-26; the dragon on her seat is not the face."
ed('src/domain/hero/roster-portrait.mjs',(a,a+"\n  'assets/characters/huyen-cam/portrait-*.webp':[57,27,11], // Eye centre from the 5% portrait grid 2026-12-26 (his eyes are closed)."))
ed('src/domain/combat/roster-enemies.mjs',("'mi_ma', 'ky_nuong']","'mi_ma', 'ky_nuong', 'huyen_cam']"))
ed('scripts/ui/build-status-icons.py',("('quanCo', 24, 0, 'mark', None), ('lechThe', 24, 1, 'mark', None),","('quanCo', 24, 0, 'mark', None), ('lechThe', 24, 1, 'mark', None),\n    ('amPhach', 25, 0, 'mark', None), ('dayCang', 25, 1, 'mark', None),"))
ed('src/ui/hero-detail-tabs.js',("    ky_nuong: { job:","    huyen_cam: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/huyen-cam-basic.webp', ultimate: 'assets/ui/skills/huyen-cam-ultimate.webp', passive: 'assets/ui/skills/huyen-cam-passive.webp' } },\n    ky_nuong: { job:"))
ed('tests/catalog-active-source.test.mjs',("playableHeroCount, 83)","playableHeroCount, 84)"),("The 63 authored","The 64 authored"),("UNKNOWN_PLAYABLE_ID, 63)","UNKNOWN_PLAYABLE_ID, 64)"))
f='tests/global-custom-alpha.test.mjs'; s=open(R+f).read(); s=s.replace('all 75 ','all 76 ').replace('Count,75','Count,76').replace('Families,75','Families,76'); open(R+f,'w').write(s)
ed('tests/hero-tiers.test.mjs',("ssr: 45","ssr: 46"))
ed('tests/roster-even-roles.test.mjs',("15 heroes each, and every element has one new SSR hero (Tử Điệp Tiên, Huyết Ảnh, Hoả Cơ, Mị Ma, Kỳ Nương)","15 heroes each, and Kim has one more SSR hero (Huyền Cầm)"),("hoa:15,kim:15","hoa:15,kim:16"))
ed('tests/ult-scene.test.mjs',("'ho-lo-thon-thien-dong', 'hoa-co', 'hoa-tinh-lan',","'ho-lo-thon-thien-dong', 'hoa-co', 'hoa-tinh-lan', 'huyen-cam',"),("exactly the eighteen","exactly the nineteen"))
f='tests/legacy-skill-map.test.mjs'; s=open(R+f).read(); n=s.count('ky_nuong'); print('legacy',n,[s[m.start()-60:m.start()+90] for m in re.finditer('ky_nuong',s)][1:])
if 'huyen_cam' not in s: s=s.replace('tam_ti_lao_mau,ky_nuong,','tam_ti_lao_mau,ky_nuong,huyen_cam,'); open(R+f,'w').write(s)
s=open(R+'src/runtime/authored-hero.js').read(); a="...Object.values(d.battle?.healArt||{}).map(a=>a.vfx)]"; b="...Object.values(d.battle?.healArt||{}).map(a=>a.vfx),d.battle?.strings?.vfx,d.battle?.strings?.cut,d.battle?.strings?.note]"
if b not in s: assert s.count(a)==1; open(R+'src/runtime/authored-hero.js','w').write(s.replace(a,b))
s=open(R+'index.html',encoding='utf8').read(); a="  ky_nuong:{hero:'assets/audio/voice-ky-nuong-hero.mp3'},"; b=a+"\n  huyen_cam:{hero:'assets/audio/voice-huyen-cam-hero.mp3'},"
if b not in s: assert s.count(a)==1; open(R+'index.html','w',encoding='utf8').write(s.replace(a,b))
