import re
R='@REPO@/'
rd=lambda f:open(R+f,encoding='utf8').read()
def wr(f,s): open(R+f,'w',encoding='utf8').write(s)
# danh sách slug xếp theo chữ cái
f='src/ui/folded/team-3d-v1-body.html'; s=rd(f); s=s.replace('"ky-nuong","huyen-cam",','"ky-nuong",')
if '"huyen-cam","huyet-anh"' not in s: assert s.count('"huyet-anh",')==1; s=s.replace('"huyet-anh",','"huyen-cam","huyet-anh",')
wr(f,s)
# mốc khuôn mặt: chép dòng của Kỳ Nương trong hai bản nhúng
for f in ('src/ui/folded/hero-roster-phase-a-v4-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'):
    s=rd(f); L=s.split('\n'); i=[k for k,l in enumerate(L) if 'ky-nuong/portrait-*' in l]; assert len(i)==1; l=L[i[0]]; print(f,l[:140] if len(l)<400 else 'dòng dài')
    if 'huyen-cam/portrait-*' not in s:
        m=re.search(r"(['\"])assets/characters/ky-nuong/portrait-\*\.webp\1:\s*\[55,\s*27,\s*9\]",l); one=m[0].replace('ky-nuong','huyen-cam').replace('[55,27,9]','[57,27,11]').replace('[55, 27, 9]','[57, 27, 11]')
        L[i[0]]=l+'\n'+l[:m.start()]+one+', // Eye centre from the 5% portrait grid 2026-12-26 (his eyes are closed).' if len(l)<400 else l[:m.end()]+','+one+l[m.end():]; wr(f,'\n'.join(L))
b=rd('battle.html')
a=b.index('/* IDLE_SWAY_V1 */\n')+len('/* IDLE_SWAY_V1 */\n'); e=b.index('/* IDLE_SWAY_END */'); b=b[:a]+rd('src/runtime/idle-sway.js')+b[e:]
wr('battle.html',b)
