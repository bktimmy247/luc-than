# hình ulti Tứ Ảnh Tuyệt Sát cho PR 634: ghi thẳng vào assets, xoá hình ulti cũ, cập nhật hai bảng khai báo
import sys,json,os,glob,shutil,hashlib; sys.path.insert(0,'/tmp/ha/st')
import art; from art import *
R='@REPO@/assets/'; art.O='/tmp/ha/st/out3/'; shutil.rmtree(art.O,ignore_errors=True); os.makedirs(art.O)
P=[0,1,2,3,4,5,8,22,17,18,19,23,24,25,26,27,28,29]
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex: cs=dict(zip(range(30),ex.map(cell,F)))
    save('ultimate',[cs[i] for i in P],6,172,CW*Z/2,FOOTY*Z)
    save('vfx-ult-shade',[shade(cs[i]) for i in(13,8,16,11)],4,60,CW*Z/2,FOOTY*Z)
    save('vfx-ult-crack',[np.asarray(Image.fromarray(c).resize((600,228),Image.LANCZOS)) for c in crack_()],2,45,300,114)
    old=json.load(open('/tmp/ha/st/out/clips.json')); 
    for k in('vfx-ult-x','vfx-ult-burst'): shutil.copy('/tmp/ha/st/out/'+old[k]['file'],art.O); C[k]=old[k]
    mp=R+'characters/huyet-anh/runtime-meta.json'; m=json.load(open(mp)); u=m['clips']['ultimate']; c=C['ultimate']; fn=c['file'].replace('ultimate-','ultimate-0-')
    for f in glob.glob(R+'characters/huyet-anh/ultimate-0-*.webp'): os.remove(f)
    shutil.copy(art.O+c['file'],R+'characters/huyet-anh/'+fn)
    u.update(frames=18,cols=6,cellW=c['cellW'],cellH=c['cellH'],durationMs=3132,pageFrames=18,pages=[dict(file=fn,frames=18,cols=6,rows=3,atlasWidth=c['atlasWidth'],atlasHeight=c['atlasHeight'])],budgetScale=.7,frameDurationsMs=[174]*18,pivot=168,foot=round(FOOTY*Z,1),body=round(u['body'] if u['body']>200 else u['body']*1.4),scaleFix=round(.5/.7,4)); json.dump(m,open(mp,'w'),ensure_ascii=False,indent=2)
    vp=R+'vfx/huyet-anh/provenance.json'; v=json.load(open(vp)); V=v['clips']
    role={'vfx-ult-shade':('bốn bóng máu lao qua mục tiêu, mỗi khung một dáng','dáng lấy từ các clip chủ dự án gửi, nhuộm đỏ máu'),'vfx-ult-crack':('vết nứt đỏ dưới chân mục tiêu khi chữ X giáng xuống','vẽ bằng mã')}
    for k in('vfx-ult-x','vfx-ult-burst','vfx-ult-shade','vfx-ult-crack'):
        c=C[k]
        for f in glob.glob(R+f'vfx/huyet-anh/{k}-*.webp'): os.remove(f)
        shutil.copy(art.O+c['file'],R+'vfx/huyet-anh/'); b=open(art.O+c['file'],'rb').read(); e=dict(V.get(k,{'blend':'source-over'})); e.update({q:c[q] for q in('file','frames','cols','rows','cellW','cellH','atlasWidth','atlasHeight','frameMs','pivot','foot')},sha256=hashlib.sha256(b).hexdigest(),bytes=len(b))
        if k in role: e['role'],e['keying']=role[k]
        elif 'đỏ hoá' not in e['keying']: e['keying']+='; lõi sáng đỏ hoá, không còn trắng'
        V[k]=e
    v['sfx'].pop('huyet-anh-ultimate-sheath',None); json.dump(v,open(vp,'w'),ensure_ascii=False,indent=2)
    s=R+'audio/sfx/huyet-anh/ultimate-sheath.wav'; os.path.exists(s) and os.remove(s)
    r='/tmp/ha/sfx-rows.json'; j=json.load(open(r)); j.pop('huyet-anh-ultimate-sheath',None); json.dump(j,open(r,'w'),ensure_ascii=False)
