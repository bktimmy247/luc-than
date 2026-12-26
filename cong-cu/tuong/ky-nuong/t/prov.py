import json,glob,os,shutil
R='@REPO@/assets/vfx/ky-nuong/'; os.makedirs(R,exist_ok=True)
for f in glob.glob(R+'*.webp'): os.remove(f)
for f in glob.glob('@GOC@/vfxout/*.webp'): shutil.copy(f,R)
json.dump(dict(source=dict(vfx='khung hình chụp từ 3 clip hiệu ứng nước của chủ dự án trên Flow 26/12/2026 (khung-hinh/vfx-*): khoá nền xanh, che dấu sao, tách sóng và quân cờ khỏi mặt bàn',sfx='TẠM THỜI: cắt từ tiếng nước đã có trong game, chờ tiếng của clip gốc'),clips=json.load(open('@GOC@/vfxout/clips.json')),sfx=json.load(open('@GOC@/t/sfx-rows.json'))),open(R+'provenance.json','w'),ensure_ascii=False,indent=2)
