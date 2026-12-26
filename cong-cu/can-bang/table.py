# table.py <stats.json> <params.json> <base globs> <after globs> <out.xlsx>
import json,sys,re
from fit import fit,K,role,tier
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.formatting.rule import ColorScaleRule
from openpyxl.utils import get_column_letter as L
st=json.load(open(sys.argv[1]));P=json.load(open(sys.argv[2]));o=json.load(open('out/st0.json'));nm=json.load(open('out/names.json'))
B=fit(sys.argv[3]);A=fit(sys.argv[4])
if len(sys.argv)>6:A[0]['nyx']=float(sys.argv[6]) # Nyx đo riêng: mọi trận đều có Nyx, sau khi thêm chút máu
N={k:nm[k]['name'].split(' — ')[0].split(' - ')[0] for k in K};N.update(be_an='Bé An',nyx='Nyx')
EL={'hoa':'Hỏa','soul':'Hỏa','than':'Hỏa','kim':'Kim','metal':'Kim','set':'Kim','moc':'Mộc','phong':'Mộc','rau':'Mộc','thuy':'Thủy','suong':'Thủy','tho':'Thổ','mong':'Thổ'}
R={'guardian':'Tank','duelist':'Đấu sĩ','striker':'Đột kích','assassin':'Sát thủ','support':'Hỗ trợ','healer':'Hồi máu','mystic':'Pháp sư','ranger':'Xạ thủ','marksman':'Xạ thủ'}
T={'ssr':'SSR','ss':'SR','s':'S'}
pc=lambda x:('%g'%round(x*100,1)).replace('.',',')+'%'
sk=[ # hero, what, old, new, why
('be_an','Ulti: tổng sát thương mỗi địch khi đủ 3 dấu','210%','khoảng '+pc(round(3*P['beAnUlt']+3*P['beAnMark'],2)),'Là tank mà ulti vẫn mạnh hơn tướng sát thương'),
('be_an','Ulti: đóng băng địch đủ 3 dấu','luôn trúng','%s cơ hội'%pc(P['beAnFreeze']),'Khóa cả đội địch mỗi lần ulti'),
('be_an','Khiên khi ulti / khi đủ 3 Dỗi','15% / 15% máu','%s / %s máu, khiên Dỗi 1 lần mỗi hiệp'%(pc(P['beAnShield']),pc(P['beAnPassiveShield'])),'Khiên lên liên tục'),
('be_an','Phản kích','180% công',pc(P['beAnCounter'])+' công',''),
('be_an','Hồi sinh','35% máu, đầy nộ','%s máu, 0 nộ'%pc(P['beAnRescue']),'Hồi sinh xong ulti ngay'),
('hai_nhan_dong_tu','Ulti: rút nộ địch / cộng nộ đồng đội','20 / 15','%d / %d'%(P['haiDrain'],P['haiGive']),'Địch gần như không có ulti'),
('hai_nhan_dong_tu','Ulti: sát thương','200%','100%','Tướng hỗ trợ, theo mức nửa sát thương anh đã duyệt'),
('da_diep','Ma Nhãn: giảm công và giáp mỗi dấu','8%',pc(P['daDiepDown']),'Dấu không bao giờ hết'),
('da_diep','Khiên khi ulti','18% máu',pc(P['daShield'])+' máu',''),
('thiet_thi_ma_quan','Khiên khi ulti','15% máu','35% máu','Đã làm riêng theo ý anh (PR 624), bảng này tính sẵn'),
('tho_a','Đánh thường: 3 mũi, mỗi mũi','4% máu địch',pc(P['thoBasic'])+' máu địch','Sát thương bỏ qua giáp'),
('tho_a','Ulti: các đợt giáo','2,5 / 1,5 / 1,5 / 2,5 / 4% máu địch',' / '.join(pc(x)[:-1] for x in P['thoUlt'])+'% máu địch',''),
('tho_a','Khiên / phản sát thương','12% / 30%','%s / %s'%(pc(P['thoShield']),pc(P['thoReflect'])),'Nguồn sức mạnh chính, bỏ đi là rớt khoảng 20 điểm'),
('ong_hang_pho','Đánh thường','190%',pc(P['ongPhoBasic']),'Tank mà đánh thường đau nhất game'),
('ong_hang_pho','Khiên cả đội / số lượt đỡ đòn','18% máu / 2','%s máu / %d'%(pc(P['ongShield']),P['ongGuard']),''),
('dinh_loi','Khiên đồng đội / số lượt đỡ đòn','28% máu / 2','%s máu / %d'%(pc(P['dinhShield']),P['dinhGuard']),'Khiên dày nhất game trên tướng bậc S'),
('dao_ngau_tuong_quan','Ulti: sát thương / khiên cả đội','200% / 10% máu','100%% / %s máu'%pc(P['ngauShield']),'Tank cũ chưa giảm nửa sát thương'),
('thach_dien_phat_tu','Ulti: sát thương / khiên','200% / 15% máu','100%% / %s máu'%pc(P['dienShield']),'Như trên'),
('huong_hoa_vo_dau_tang','Ulti: sát thương / khiên / giảm công địch','200% / 10% / 15%','100%% / %s / %s'%(pc(P['huongShield']),pc(P['huongDown'])),'Như trên'),
('thach_thai_mau','Ulti: sát thương / khiên','200% / 15% máu','100%% / %s máu'%pc(P['thaiShield']),'Như trên'),
('hau_tho_dia_mau','Ulti: sát thương','200%','100%','Như trên'),
('hau_tho_dia_mau','Ulti: hiệu ứng kèm','+15 nộ bản thân','khiên cả đội %s máu'%pc(P['hauShield']),'Bù lại phần sát thương, đúng vai tank'),
('nguyet_diep','Ulti: nộ tặng đồng đội','100',str(P['nguyetRage']),'Đồng đội ulti ngay lượt sau'),
('nguyet_diep','Ulti hồi máu / gương hồi máu','80% / 60% công','%s / %s công'%(pc(P['nguyetHeal']),pc(P['mirrorHeal'])),''),
('tieu_linh','Ulti: hồi máu cả đội','22% máu',pc(P['tieuHeal'])+' máu','Sau khi sửa lỗi bộ chiêu, bộ chiêu thật quá mạnh'),
('tieu_linh','Tăng công đội / giảm sát thương địch','20% / 20%','%s / %s'%(pc(P['tieuAtk']),pc(P['tieuDown'])),''),
('tieu_linh','Hỗn loạn','luôn trúng','%s cơ hội'%pc(P['tieuConf']),''),
('lang_van','Nổ băng / giảm sát thương nhận','120% / 20%','%s / %s'%(pc(P['lvBurst']),pc(P['lvBrace'])),''),
('lang_van','Nộ hồi khi đánh thường','20',str(P['lvEnergy']),'Ulti gần như mỗi lượt'),
('lang_tieu','Ulti / vùng sét / Lôi Giáng','220% / 60% / 160%','%s / %s / %s'%(pc(P['tieuUlt']),pc(P['loiZone']),pc(P['loiGiang'])),'Tổng sát thương cao nhất game'),
('lang_tieu','Nộ hồi từ Lôi Giáng','20',str(P['loiRage']),''),
('van_phong','Ulti: né tránh cho đội','15%',pc(P['phongEva']),''),
('van_tuong_son_nhan','Sát thương cộng thêm','40% công',pc(P['tuongExtra'])+' công',''),
('linh_dong','Ulti: sát thương mỗi địch','120%',pc(P['linhUlt']),'Đưa về mức chuẩn 200% anh đã chốt'),
('ky_van','Ulti: sát thương mỗi địch','120%',pc(P['kyUlt']),'Như trên'),
('tieu_phong','Ulti: mỗi đợt gió','100%',pc(P['tieuWave']),'Ulti chỉ quét một hàng, tổng đang dưới chuẩn'),
('tich_dao','Ulti: mỗi nhát (3 nhát)','100%',pc(P['tichStrike']),'Tổng ulti đang dưới chuẩn xa'),
('hong_thuong','Ulti: tổng sát thương mỗi địch','120%','khoảng '+pc(round(1.2*P['hongCluster'],1)),'Đưa về mức chuẩn 200%'),
('luc_anh','Ulti: hệ số sát thương','×0,44','×'+('%g'%P['lucAnhUlt']).replace('.',','),'Ulti mới bằng khoảng một phần ba mức chuẩn'),
('bach_dien','Ulti: nộ cần','100',str(P['bachCost']),'Các tướng khác cần 60'),
('thanh_de_xuan_than','Ulti','+15 nộ bản thân','hồi cả đội %s công'%pc(P['thanhHeal']),'Ghi là tướng hồi máu nhưng chưa hồi máu'),
('thanh_de_xuan_than','Đánh thường','không hồi','hồi đồng đội yếu nhất %s công'%pc(P['thanhBasicHeal']),''),
]
bugs=[
('Khiêu khích làm ulti cả đội chỉ còn trúng 1 người','Địch bị Bé An, Dạ Diệp hoặc Thiết Thi khiêu khích thì ulti đánh cả đội chỉ trúng mình tank, sát thương từ 1200% còn 200%.','Ulti đánh nhiều người vẫn trúng cả đội; đánh thường và ulti đơn vẫn bị kéo vào tank.','Riêng lỗi này sửa xong thì Thiết Thi từ 71% về 53%, Dạ Diệp từ 73% về 61%.'),
('Tiểu Linh và Lăng Nguyệt chạy sai bộ chiêu','Bản nháp cũ của hai tướng đè lên bộ chiêu thật, nên Tiểu Linh không hồi máu và Lăng Nguyệt không bắn truy kích.','Bỏ bản nháp cũ, giữ đúng giới hạn 1 lần mỗi vòng như mô tả của Lăng Nguyệt.','Tiểu Linh mạnh lên nhiều nên cần giảm số, xem trang Kỹ năng.'),
('Trận đứng hình khi tướng cũ bị khóa vũ khí','Tỏa Liên Tù Nữ khóa vũ khí Bạch Diện hoặc Linh Đồng lúc chưa đủ nộ thì tướng đó không có chiêu nào để dùng và trận không chạy tiếp.','Cho tướng đó mất lượt như các tướng khác.','Đã dựng lại đúng lỗi trong giả lập và thử cách sửa: trận chạy tiếp.'),
('Ông Phở vào trận bị tính là pháp sư','Trò chơi đọc chữ "Khống chế" trong mô tả nên xếp nhầm vai.','Ghi rõ vai tank.','Ảnh hưởng nhỏ tới số, chưa gồm trong tỷ lệ sau.'),
]
wb=Workbook();H=Font(bold=True,color='FFFFFF');F=PatternFill('solid',fgColor='1F3A5F');W=Alignment(wrap_text=True,vertical='top');line=Border(bottom=Side(style='thin',color='DDDDDD'))
def sheet(t,head,rows,wid):
    ws=wb.create_sheet(t);ws.append(head)
    for r in rows:ws.append(r)
    for c in ws[1]:c.font=H;c.fill=F;c.alignment=Alignment(wrap_text=True,vertical='center')
    for r in ws.iter_rows(min_row=2):
        for c in r:c.alignment=W;c.border=line
    for i,w in enumerate(wid):ws.column_dimensions[L(i+1)].width=w
    ws.freeze_panes='B2';ws.auto_filter.ref=ws.dimensions;return ws
rows=[[N[k],EL[nm[k]['el']],T[tier[k]],R[role[k]],round(B[0][k],1),round(A[0][k],1),round(A[0][k]-B[0][k],1)]+[v for s in('hp','atk','def') for v in(o[k][s],st[k][s])] for k in sorted(K,key=lambda k:-B[0][k])]
wb.remove(wb.active)
grp=lambda D,sel:round(sum(D[0][k] for k in K if sel(k))/sum(1 for k in K if sel(k)),1)
s0=wb.create_sheet('Tóm tắt');srt=sorted(K,key=lambda k:-B[0][k]);sra=sorted(K,key=lambda k:-A[0][k])
import statistics as S_
se=lambda D:('%.1f'%(sum(D[1].values())/len(K))).replace('.',',')
txt=[('Giả lập tỷ lệ thắng và phương án cân bằng, 22/12/2026',1),
('Bản game đã giả lập: bc290a5 (PR 621). Hai bản gộp sau đó (622, 617) không đụng tới chiến đấu.',0),
('Cách đo: chạy đúng luật trận của game, đội 6 đấu 6 ghép ngẫu nhiên, mọi tướng cùng cấp 20, 3 sao, không trang bị, đứng đều cả hai bên. Tỷ lệ đã lọc bớt may rủi do đồng đội và đối thủ.',0),
('Số trận: trước %d, sau %d. Sai số mỗi tướng khoảng ±%s điểm (trước) và ±%s điểm (sau).'%(B[2],A[2],se(B),se(A)),0),
('Thứ hạng ở cấp 1 (1 sao) và cấp 30 (6 sao) tương tự; hai mức đó chỉ đo trước khi chỉnh.',0),('',0),
('Mạnh nhất hiện tại: '+', '.join('%s %.0f%%'%(N[k],B[0][k]) for k in srt[:8]),0),
('Yếu nhất hiện tại: '+', '.join('%s %.0f%%'%(N[k],B[0][k]) for k in srt[:-9:-1]),0),
('Cao nhất và thấp nhất sau khi chỉnh: %s %.0f%%, %s %.0f%%.'%(N[sra[0]],A[0][sra[0]],N[sra[-1]],A[0][sra[-1]]),0),
('Số tướng nằm trong khoảng 35% đến 65%: '+'trước %d, sau %d trên 70.'%(sum(35<=v<=65 for v in B[0].values()),sum(35<=v<=65 for v in A[0].values())),0),('',0),
('Nguyên nhân',1),
('1. Khiêu khích của Bé An, Dạ Diệp, Thiết Thi làm ulti cả đội của địch chỉ còn trúng 1 người. Đây là lỗi lớn nhất.',0),
('2. Trận dài và tính tổng máu ở hiệp 15 nên tướng trâu, có khiên, hồi máu hoặc hồi sinh thắng nhiều hơn tướng sát thương.',0),
('3. Năm tank cũ và Hải Nhãn vẫn giữ ulti 200% trong khi tank mới đã giảm còn một nửa.',0),
('4. Tám SSR cũ có máu và giáp thấp hơn cả tướng S: '+', '.join(N[k] for k in('bach_dien','ky_van','tieu_phong','linh_dong','tich_dao','hong_thuong','luc_anh','thay_mo'))+'. Phần lớn ulti cũng dưới mức chuẩn 200% mỗi địch.',0),
('5. Tốc độ gần như không có tác dụng, vì thứ tự đánh đi theo vị trí đứng. Phương án này chưa đụng tới tốc độ.',0),('',0),
('Tỷ lệ trung bình theo vai trò (trước → sau)',1)]
for r_ in dict.fromkeys(R.values()):txt.append(('%s: %.0f%% → %.0f%%'%(r_,grp(B,lambda k:R[role[k]]==r_),grp(A,lambda k:R[role[k]]==r_)),0))
txt+=[('Tỷ lệ trung bình theo bậc (trước → sau)',1)]+[('%s: %.0f%% → %.0f%%'%(T[t],grp(B,lambda k:tier[k]==t),grp(A,lambda k:tier[k]==t)),0) for t in T]
txt+=[('',0),('Nyx đang ở %.0f%%, không lệch. Ulti 1200%% anh chốt giữ nguyên, chỉ thêm chút máu, công, giáp để không tụt lại khi các SSR khác được nâng (số sau của Nyx đo bằng lượt chạy riêng).'%B[0]['nyx'],0),('Tank vẫn là nhóm trâu nhất theo ý anh: máu và giáp giữ gần như nguyên, chủ yếu giảm công, khiên và sát thương ulti.',0)]
for t,b in txt:s0.append([t]);c=s0.cell(s0.max_row,1);c.alignment=W;c.font=Font(bold=bool(b),size=13 if b else 11)
s0.column_dimensions['A'].width=110
w=sheet('Tỷ lệ thắng',['Tướng','Hệ','Bậc','Vai trò','Thắng trước (%)','Thắng sau (%)','Chênh (điểm)','Máu cũ','Máu mới','Công cũ','Công mới','Giáp cũ','Giáp mới'],rows,[26,8,7,11,11,11,11,9,9,9,9,9,9])
rg=ColorScaleRule(start_type='num',start_value=30,start_color='6FA8DC',mid_type='num',mid_value=50,mid_color='FFFFFF',end_type='num',end_value=75,end_color='E06666');w.conditional_formatting.add('E2:F%d'%(len(K)+1),rg)
for r in w.iter_rows(min_row=2):
    for a,b in((7,8),(9,10),(11,12)):
        if r[a].value!=r[b].value:r[b].font=Font(bold=True)
sheet('Kỹ năng',['Tướng','Chỗ đổi','Hiện tại','Đề xuất','Vì sao'],[[N[a],b,c,d,e] for a,b,c,d,e in sk],[24,40,34,40,48])
sheet('Lỗi cần sửa',['Lỗi','Đang xảy ra','Cách sửa','Ghi chú'],bugs,[36,56,46,50])
wb.save(sys.argv[5]);print(B[2],A[2],[(N[k],round(A[0][k])) for k in sra[:6]],[(N[k],round(A[0][k])) for k in sra[-6:]])
