import json,glob,os,shutil
R='@REPO@/assets/vfx/huyen-cam/'; os.makedirs(R,exist_ok=True)
for f in glob.glob(R+'*.webp'): os.remove(f)
for f in glob.glob('@GOC@/vfxout/*.webp'): shutil.copy(f,R)
json.dump(dict(source=dict(vfx='khung hình chụp từ 3 clip hiệu ứng dây đàn của chủ dự án trên Flow 26/12/2026 (khung-net-1280, khung gốc 1280x720): độ sáng trên nền đen làm độ đục, che dấu sao, khói đặc hoá sương',sfx='TẠM THỜI: cắt từ tiếng đã có trong game, chờ tiếng của clip gốc'),clips=json.load(open('@GOC@/vfxout/clips.json')),sfx=json.load(open('@GOC@/t/sfx-rows.json'))),open(R+'provenance.json','w'),ensure_ascii=False,indent=2)
