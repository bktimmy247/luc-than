import json,glob,os,shutil
R='/home/claude/luc-than/assets/vfx/cu-luc/'; os.makedirs(R,exist_ok=True)
for f in glob.glob(R+'*.webp'): os.remove(f)
for f in glob.glob('/root/cl/vfxout/*.webp'): shutil.copy(f,R)
json.dump(dict(source=dict(vfx='khung hình chụp từ clip hiệu ứng băng của chủ dự án trên Flow 26/12/2026 (luc-than-vfx/cu-luc/khung-hinh/vfx-ulti-1280, chụp cỡ gốc 1280x720): độ sáng trên nền đen làm độ đục, nhuộm dải lam băng, che dấu sao',sfx='TẠM THỜI: cắt từ tiếng đã có trong game, chờ tiếng của clip gốc'),clips=json.load(open('/root/cl/vfxout/clips.json')),sfx=json.load(open('/root/cl/t/sfx-rows.json'))),open(R+'provenance.json','w'),ensure_ascii=False,indent=2)
