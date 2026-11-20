import json, subprocess
from pathlib import Path

root=Path(r"C:\lt\wt-30heroes-720qa")
roster=root/"src/domain/hero/roster-portrait.mjs"
s=roster.read_text(encoding="utf-8")
entries={
"can-hon-phan-quan":("[49,34,21]","Eye centre from portrait grid."),
"bich-diep-thuyen-phu":("[66,19,15]","Eye centre from portrait grid."),
"cot-luan-thiet-nu":("[47,28,16]","Eye centre from portrait grid."),
"khac-an-lao-tuong":("[44,42,22]","Eye centre/closed-eye line from portrait grid."),
"mo-bia-kiem-khach":("[30,42,20]","Visible eye centre from portrait grid."),
"mong-diep-lang":("[53,32,20]","Eye centre from portrait grid."),
"qua-nhan-khong-mat":("[48,26,54]","Centre of featureless face-mask band; no eyes painted."),
"tam-lo-hong-nu":("[55,23,20]","Eye centre from portrait grid."),
"tam-ti-lao-mau":("[53,22,18]","Eye centre from portrait grid."),
"thach-thai-mau":("[56,41,15]","Eye centre from portrait grid."),
"thiet-phien-ke-nu":("[76,42,16]","Eye centre from portrait grid."),
"toa-lien-tu-nu":("[34,31,18]","Eye centre from portrait grid."),
"toan-ban-thuong-nhan":("[64,28,18]","Centre of authored smiling mask/eyes band."),
"trieu-cot-ba-bong":("[52,18,14]","Eye centre from portrait grid."),
"van-tuong-son-nhan":("[48,47,17]","Visible eye line from portrait grid."),
"xich-nhat-dao-dong":("[50,33,18]","Eye centre below the sun mark."),
}
for slug,(coords,note) in entries.items():
    line=f"  'assets/characters/{slug}/portrait-*.webp':{coords}, // {note}\n"
    if line not in s:
        marker="  'assets/characters/bach-nhan-dong-nhan/portrait-*.webp':[56,24,18], // Authored gold face shield; centre of the shield.\n"
        if marker not in s: raise SystemExit('landmark insert anchor not found')
        s=s.replace(marker,marker+line,1)
        print('added',slug,coords)
    else: print('exists',slug,coords)
roster.write_text(s,encoding="utf-8",newline="\n")
reviews={}
reviewfile=Path(r"C:\lt\packs\_batch720\landmark-review.json")
if reviewfile.exists(): reviews=json.loads(reviewfile.read_text(encoding='utf-8'))
for slug,(coords,note) in entries.items():
    r=subprocess.run(['node',str(root/'scripts/hero/portrait-landmark-check.mjs'),slug],cwd=root,capture_output=True,text=True)
    print(r.stdout+r.stderr)
    if r.returncode: raise SystemExit(r.returncode)
    reviews[slug]={"coordinates":json.loads(coords.replace('[','[').replace(']',']')),"status":"PASS","source":"portrait-grid visual review","note":note}
reviewfile.write_text(json.dumps(reviews,ensure_ascii=False,indent=2)+"\n",encoding='utf-8',newline="\n")
