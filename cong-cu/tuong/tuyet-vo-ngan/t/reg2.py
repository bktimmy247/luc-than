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
ed('src/domain/hero/roster-portrait.mjs',(a,a+"\n  'assets/characters/tuyet-vo-ngan/portrait-*.webp':[58,26,10], // Eye centre from the 5% portrait grid 2026-12-26."))
ed('src/domain/combat/roster-enemies.mjs',("'ky_nuong', 'huyen_cam']","'ky_nuong', 'huyen_cam', 'tuyet_vo_ngan']"))
ed('scripts/ui/build-status-icons.py',("('quanCo', 24, 0, 'mark', None), ('lechThe', 24, 1, 'mark', None),","('quanCo', 24, 0, 'mark', None), ('lechThe', 24, 1, 'mark', None),\n    ('vetTuyet', 26, 0, 'mark', None),"))
ed('src/ui/hero-detail-tabs.js',("    ky_nuong: { job:","    tuyet_vo_ngan: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/tuyet-vo-ngan-basic.webp', ultimate: 'assets/ui/skills/tuyet-vo-ngan-ultimate.webp', passive: 'assets/ui/skills/tuyet-vo-ngan-passive.webp' } },\n    ky_nuong: { job:"))
ed('tests/catalog-active-source.test.mjs',("playableHeroCount, 84)","playableHeroCount, 85)"),("The 64 authored","The 65 authored"),("UNKNOWN_PLAYABLE_ID, 64)","UNKNOWN_PLAYABLE_ID, 65)"))
f='tests/global-custom-alpha.test.mjs'; s=open(R+f).read(); s=s.replace('all 76 ','all 77 ').replace('Count,76','Count,77').replace('Families,76','Families,77'); open(R+f,'w').write(s)
ed('tests/hero-tiers.test.mjs',("ssr: 46","ssr: 47"))
ed('tests/roster-even-roles.test.mjs',("15 heroes each, and Kim has one more SSR hero (Huyền Cầm)","15 heroes each, and Kim and Thủy have one more SSR hero (Huyền Cầm, Tuyết Vô Ngân)"),("thuy:15","thuy:16"))
ed('tests/ult-scene.test.mjs',("'trung-co-dong-tu',","'trung-co-dong-tu', 'tuyet-vo-ngan',"),("exactly the nineteen","exactly the twenty"))
f='tests/legacy-skill-map.test.mjs'; s=open(R+f).read(); n=s.count('ky_nuong'); print('legacy',n,[s[m.start()-60:m.start()+90] for m in re.finditer('ky_nuong',s)][1:])
if 'tuyet_vo_ngan' not in s: s=s.replace('ky_nuong,huyen_cam,','ky_nuong,huyen_cam,tuyet_vo_ngan,'); open(R+f,'w').write(s)
s=open(R+'index.html',encoding='utf8').read(); a="  ky_nuong:{hero:'assets/audio/voice-ky-nuong-hero.mp3'},"; b=a+"\n  tuyet_vo_ngan:{hero:'assets/audio/voice-tuyet-vo-ngan-hero.mp3'},"
if b not in s: assert s.count(a)==1; open(R+'index.html','w',encoding='utf8').write(s.replace(a,b))
