# Bài học VFX cho Tôm — Tâm Bão Giáng Lâm (Lăng Nguyệt V8)

**Mốc:** 28/12/2026, chủ game đã duyệt hình ảnh chuyển động V8 lúc 22:08 ICT. Đây là **tài liệu học và công thức dựng**, không phải lệnh triển khai tướng khác, không phải quyền gộp PR. Không sửa bài 1 (#711), bài 2 (#717), hay nhánh giảng viên. Lăng Nguyệt V8 đang do Dot tích hợp riêng; không làm trùng.

Đọc trước tài liệu giảng viên đã có tại commit `b44855fdb54be5856b511e4b23c1b45c0f1b2f07`: [owner-rules.md](https://github.com/bktimmy247/luc-than/blob/b44855fdb54be5856b511e4b23c1b45c0f1b2f07/docs/agent-skill-kit/an-ba-dao-game/references/owner-rules.md), [ulti-vfx.md](https://github.com/bktimmy247/luc-than/blob/b44855fdb54be5856b511e4b23c1b45c0f1b2f07/docs/agent-skill-kit/an-ba-dao-game/references/ulti-vfx.md), [upgrade-ulti.md](https://github.com/bktimmy247/luc-than/blob/b44855fdb54be5856b511e4b23c1b45c0f1b2f07/docs/agent-skill-kit/an-ba-dao-game/references/upgrade-ulti.md) rồi [second-exercise.md](https://github.com/bktimmy247/luc-than/blob/b44855fdb54be5856b511e4b23c1b45c0f1b2f07/docs/agent-skill-kit/an-ba-dao-game/references/second-exercise.md). Đọc, không checkout nhánh game sang đó. Bài V8 bổ sung cách làm cho lốc/mưa tên; không thay quy trình A–D của bài 2.

## 1. Tại sao V8 đạt: đừng tăng số nét, hãy tăng khối, lực, bố cục

| Bản | Góp ý của chủ game / vấn đề | Học được gì |
|---|---|---|
| V3/V4 | Chưa đủ nhiều lớp, V3 đã thử trong game nhưng bị chê | Không coi đã chạy được = đẹp. Chọn một vật chính và định vị địch nằm **trong** vật đó, không chỉ phủ hiệu ứng trên đầu. |
| V5 | Tên phải cắm thẳng hoặc cắm xiên, không rơi tự do | Đi đầu mũi, tốc độ đầu đã lớn rồi tăng tốc; đuôi theo hướng bay, dừng đúng điểm chạm. |
| V6 | Muốn nhiều cơn lốc | Ba cột ở vùng khác nhau, thời điểm sinh/pha/quỹ đạo khác nhau; đồng đội không bị hiệu ứng che. |
| V7 | Vẫn quá đơn giản, chưa hoành tráng | Vòng gió mảnh trên nền tối chưa thành một khối nặng. Đừng nhân bản đường sáng. |
| **V8 (được duyệt)** | Ba khối bão có chiều sâu, cuốn địch lên; mưa tên xuyên bão; cú kết làm nền đá vỡ, có tiếng nặng | Đổi **ngôn ngữ vật chất**: lõi đậm + lớp gió dày + chỗ lõm sáng + mép rách, hậu cảnh/tiền cảnh độc lập. Dồn khối, im lặng ngắn, lao mạnh, nổ có nguyên nhân, để lại bụi và đá. |

**Nguyên tắc:** một ulti có 1 chữ ký riêng. Hoành tráng = tương phản giữa các nhịp, thể tích lớn, trọng lượng nhìn thấy, người phát chiêu và mục tiêu phản ứng đúng. Không phải thêm chớp trắng, hạt, camera lắc liên tục. Đất nứt là kết của V8 được duyệt, **không** biến thành kết chung của mọi ulti. Nhân vật có sóng/thuyền/kiếm/vũ khí khác thì tự tìm khối và dư âm đúng vật của mình.

## 2. Mổ V8 theo các mốc để học cách đạo diễn

Đây là timeline **demo độc lập** đã duyệt, không phải mốc combat để chép vào game. Video xuất 546×1126, 60 FPS, 218 khung, 3,633 giây; cắt từ t=0,54 đến 4,18 của timeline dựng. Cột t-video = t-demo − 0,54 (xấp xỉ). Hình lấy sprite/sân từ chính game thử; SFX tổng hợp nguyên bản, không nhạc.

| t-demo (giây) | t-video | Nhìn thấy / nguyên lý |
|---|---:|---|
| 0,18–0,96 | mở đầu còn 0,00–0,42 | Sân tối dần, đồng đội nhường điểm nhìn. Năng lượng tụ vào cánh cung, giữ dáng, phát từ chính người bắn. |
| 0,67–1,18 | 0,13–0,64 | Mũi tên phóng lên; vệt kéo dài cùng hướng, đầu mũi dẫn đường. |
| 0,87–2,36 | 0,33–1,82 | Mắt bão trên trời, mép vượt khung nhưng phải loãng; ba lốc ra lệch nhịp 0,97 / 1,20 / 1,37. Mỗi lốc có chân đất, lõi sau tối, phía trước thoáng. |
| 1,30 trở đi | 0,76 trở đi | Ba đợt hình ảnh tên cắm (lệch 0,355 giây từng đợt, 0,032 giây từng mục tiêu), góc thẳng/xiên, vừa đi vừa tăng tốc. Thân địch nâng, nghiêng từng người và giật đúng phía mũi hướng vào. |
| 2,36–2,61 | 1,82–2,07 | Các lõi bị kéo về cùng tâm; co thể tích, tốc xoáy tăng; SFX hụt hơi trong chốc lát. Chờ cú nặng nhất, không vung đều đều. |
| 2,55–2,72 | 2,01–2,18 | Tên cực lớn lao xuống gần như thẳng: 0,17 giây, cắm và đứng tại chỗ. |
| 2,72–3,15 | 2,18–2,61 | Mặt đá nứt bất quy tắc, áp lực lan theo phối cảnh, bụi dày dựng lên, đá văng lên rồi rơi. Nhịp tối 60–90 ms, rung ngắn giảm dần, không chớp trắng. Mỗi mục tiêu bị dập/lún/ngả riêng. |
| 3,15–3,95+ | 2,61–3,41+ | Đá/bụi/sóng tan theo thứ tự, chiêu tắt không đột ngột. Dư âm 0,6–1 giây sau cú chính, phục hồi sprite và sân. |

Demo V8 là bản diễn hình, **không** phải bằng chứng HP/mô phỏng iPhone. Sau tích hợp phải chụp lại trận thật. Đừng đưa 18 tên + 6 lần đáp xuống thành 24 lần sát thương. Với Lăng Nguyệt, main tại lúc soạn ghi **Bão Phong Vũ Tiễn** 60 Nộ, 210% Công AOE, 1 tầng Phong Khắc, giảm tốc 25%/2 hiệp, Thuận Phong 1 hiệp; release 4110, hits [4510], vfxEnd/recovery 6000. Cấu hình clock hiện có ultimate 2200ms hậu release; đọc bản main hiện hành lại. Giữ nguyên luật, số hit, mốc native/cadence, chiêu thường, passives, SFX owner. Chỉ đổi **vẽ**; nếu cần sửa clock để dùng staged scene mà cadence đổi thì mô tả cụ thể, xin duyệt riêng, không lén đổi thành timeline demo.

## 3. Khối gió có chiều sâu — bảy lớp, mỗi lớp một nhiệm vụ

1. **Grade sân:** tối xanh than/ngọc (V8 dùng tới ~72% ở phần demo); nguồn sáng có thứ bậc, caster và bản địa còn nhìn được. Không phủ cả ảnh sáng trắng.
2. **Mắt bão xa:** dựng lớp mây tối ngoài vòng, lòng xoáy tối rõ, miệng có viền ngọc/kim hổ phách. Thay đổi hình theo pha, không phải vòng elip phẳng.
3. **Floor:** bụi và vòng xoáy elip ở chân từng lốc, bóng chân còn hợp lý theo độ bay.
4. **Rear:** phễu 3D giả với thân cong không đối xứng, mật độ đậm, màu ngọc tối; đủ che hậu cảnh chứ không che nhân vật.
5. **Unit:** sprite tướng và địch vẽ ở giữa rear/front. Địch nâng/có độ cao và lắc góc khác nhau, giữ mặt nhận diện; giới hạn biên, không lọt khỏi màn nhỏ. Khi có buff/hồi máu đội ta thì hiện lại ở cú chạm.
6. **Front:** cùng pha với rear nhưng dùng mật độ rách/bán trong, nhấn mép và dải cuộn; không tô thành tấm đặc. Bụi tiền cảnh, vài lá/đá rõ tầm gần, nhiều hạt nhỏ tầm xa. Tên vẽ trên lớp gió để thấy mũi và hướng.
7. **Contact/dư âm:** vết nứt từ đúng điểm cắm, sóng elip lan trên sàn, khói/phụt bụi có độ sâu, đá có chất liệu sàn. Giảm dần năng lượng; nạn nhân đáp đất, về đúng home, `a=1, rot=0, s=1`.

Trong `acting` game dùng `grades/front.clear`, floor, mid và over, `A.unit` ở giữa; dùng `ref: home/target/foes/foeN`, không bê tọa độ px của video vào. Tính theo sân/cỡ thân, cả hai phe lật gương (quy ước dx dương về địch), bố trí khác khi ngang/dọc. Dùng các mẫu native `src/runtime/ult-painters.js`, `ult-acting.js`, `authored-hero.js` theo guide; một hàm paint không có quyền điều khiển gameplay.

## 4. Mũi tên, lực và đá: công thức dựng 2D trong game

Mẫu rút trực tiếp từ `v7.py` được V8 dùng lại. `hit` là **mốc chạm thị giác**, không callback sát thương; tọa độ là đầu mũi, `angle` dùng hệ trục màn hình (y xuống). Trước cú chạm, đầu mũi đi dọc một đường; lúc cắm nó giữ nguyên tọa độ một nhịp rồi tan. Đây chỉ là tọa độ/trò chơi giả tưởng, không mô phỏng vật thật.

```js
// Chỉ lấy vị trí vẽ sprite giả tưởng, không sửa unit HP.
function arrowPose(t, hit, x, y, angle, L, duration=.14, distance=310, embed=.16) {
  const a=t-hit;
  if (a < -duration || a > embed) return null;
  const ux=Math.cos(angle), uy=Math.sin(angle);
  if (a < 0) {
    const q=Math.max(0,Math.min(1,1+a/duration));
    const k=.63*q+.37*q*q;             // đã nhanh từ đầu, càng gần đích càng nhanh
    const d=distance*(1-k);
    return {tipX:x-ux*d, tipY:y-uy*d, angle,
      tail:L*(1+Math.min(2.7,(distance/duration*(.63+.74*q))/1250)), alpha:1};
  }
  const s=Math.max(0,Math.min(1,(a-.045)/(embed-.045)));
  return {tipX:x,tipY:y,angle,tail:0,alpha:1-s*s*(3-2*s)};
}
```

Nếu sprite có pivot ở giữa, tâm sprite phải lùi từ đầu mũi theo hướng `L*.48` (V8 dùng asset tên ngang đã hiệu chỉnh góc bản gốc). Không xoay theo hướng mặt tướng một cách mù quáng. Lập bảng target **vị trí khi chạm**, không dùng vị trí home nếu địch đã bị nâng. Demo dùng góc π/2 hoặc π/2 ± ~0,50 rad, không phải tên rơi ngang người. Sau chạm, không tiếp tục trượt xuyên mục tiêu. Đo 3 khung trước/đúng/sau hit.

- Lốc ra: body nâng lên theo envelope, mỗi hàng tiến khác nhau, mỗi địch dao động theo pha riêng; lúc gần cú kết thu lại, dập xuống rồi squash ngắn, nảy thấp. Không kéo vị trí logic của combat.
- Đá: cắt từ chính texture sàn cho mặt trên, dựng mặt bên tối và đường gờ sáng; đa giác góc cạnh, cỡ lớn ít, nhỏ nhiều, đường bay lên/rơi tắt dần. V8 dùng `rr=dist*(.13+.87*q)`, `dy=-height*4*q*(1-q)` cho **hình** đá văng. Không dùng chấm vàng đồng đều giả đá.
- Vết nứt: 11 nhánh không đều, tăng chiều dài từ tâm theo thời gian; màu đen, sáng hổ phách sát hit rồi tắt. Sóng áp lực rộng theo phối cảnh x/y, không phải vệt vòng tròn mảnh. Từ tâm bật lớp khói đậm, giảm alpha/tan có thứ tự.
- **SFX:** mỗi vật một tiếng. 3 đợt gió có âm trầm riêng, tên có whoosh ngắn rồi chạm, có "hụt hơi" khoảng 0,12 giây trước cú nặng, tiếng trầm + rạn + đá rơi trái/phải. Không nhạc/giọng ngoài nguồn cho phép, không tiếng nổ lặp vô hạn. SFX V8 làm bằng noise lọc và envelope nguyên bản; mix demo đã giảm 2,5 dB, đỉnh sau nén khoảng −2 dBFS. Khi gắn game map cue theo release/hit thật, tránh phát trùng và giữ nút tắt tiếng hoạt động.

## 5. Mã mẫu vẽ phễu, mắt bão và bụi (nguồn V8 được duyệt)

Bên dưới là **nguyên hàm vẽ texture** trong `v8_art.py` lấy từ ZIP V8, không phải thuật toán engine. Tôm chép khối Python thành `v8_art_lesson.py` ở thư mục thử **ngoài checkout game**. Kiểm Python 3 + numpy/Pillow trước; thiếu thì hỏi anh trước khi cài. Bài tập hiện hành vẫn dùng bộ công cụ giảng viên, đọc phần A–D; không thay vật chính sóng/thuyền bằng phễu này.

Kỹ thuật: tạo 5 tầng texture tuần hoàn kích thước 512, lấy mẫu nội suy theo tọa độ trụ u,v trượt theo pha. Hình có `r(z)` biến thiên, tâm `c(z)` lệch, `theta` mặt trước/sau. Lớp rear đậm, front nhấn rim và các dải bị xé. Nhuộm xanh ngọc, chỉ nhấn hổ phách. Dùng alpha thực và feather cả mép ảnh; tuyệt đối không nền đen hình chữ nhật.

```python
"""Original volumetric storm sprites: textured density, radial sky wall, earth pressure."""
from PIL import Image, ImageFilter
from functools import lru_cache
import numpy as np, math
N=48
PI=np.pi
sat=lambda a: np.clip(a,0,1)
def rgba(rgb,a):
 return Image.fromarray(np.dstack([np.uint8(np.clip(rgb,0,255)),np.uint8(sat(a)*255)]),'RGBA')
rng=np.random.default_rng(20261228)
# Smooth periodic turbulence texture; cylindrical texture coordinates advect with phase.
@lru_cache(None)
def tex(seed=0):
 r=np.random.default_rng(seed+168); out=np.zeros((512,512),np.float32)
 for n,amp in [(8,.45),(17,.27),(36,.16),(73,.08),(155,.04)]:
  a=np.uint8(r.random((n+1,n+1))*255);a[-1]=a[0];a[:,-1]=a[:,0]
  out+=np.asarray(Image.fromarray(a).resize((512,512),Image.Resampling.BICUBIC),np.float32)*amp/255
 return out
def sample(u,v,seed=0):
 t=tex(seed);x=np.minimum(np.mod(u*511,511),510.9999);y=np.minimum(np.mod(v*511,511),510.9999);i=x.astype('int32');j=y.astype('int32');a=x-i;b=y-j
 return (t[j,i]*(1-a)*(1-b)+t[j,i+1]*a*(1-b)+t[j+1,i]*(1-a)*b+t[j+1,i+1]*a*b)
@lru_cache(maxsize=160)
def funnel(phase,front,variant=0):
 h,w=520,430
 yy,xx=np.mgrid[:h,:w].astype(np.float32);z=yy/(h-1);x=(xx-w*.5)/(w*.5);p=phase/N
 # asymmetric top flares and heavy base, twisted centre line
 r=(.88*(1-z)**.88+.09+.10*np.exp(-((z-.91)/.085)**2))
 r*=1+.11*np.sin(z*15+p*PI*4+variant)+.08*np.sin(z*35-p*PI*2)
 c=.14*np.sin(5.2*z+p*PI*2+variant)*(1-z*.45)+.16*(z-.45)*np.cos(variant+1)
 q=(x-c)/r;theta=np.arcsin(np.clip(q,-.999,.999))
 if not front:theta=PI-theta
 u=theta/(2*PI)-p*2.0+z*1.72+variant*.31
 v=z*.87-p*.34
 n=sample(u,v,variant); det=sample(u*3.1+z*.8,v*2.2,variant+10)
 bands=.5+.5*np.sin(2*PI*(u*2.35+z*2.1)+n*7.1)
 torn=sat((bands-.22)*1.35)*sat((n-.23)*2.1)
 fine=(.5+.5*np.sin(2*PI*(u*7+v*5)+det*7))**9
 cloud=sat((n-.26)*2.7)*.62+sat((det-.29)*1.5)*.38
 edge=sat((1-np.abs(q))/.18)**.7*sat(z/.04)*sat((1-z)/.035)*sat((1-np.abs(x))/.15)**1.2
 rim=sat((np.abs(q)-.3)/.69)
 shine=sat((torn*.64+fine*.30+cloud*.25)*(.52+.48*rim))
 # Layered occlusion: rear is nearly solid dark jade mass, front is torn, mainly rims and coherent curls.
 if front: a=edge*sat((torn*.80+cloud*.38+fine*.16)*(.26+.79*rim)); a*=.87
 else: a=edge*sat(.48+cloud*.43+torn*.26)
 amber=sat((fine*.72+sat((det-.52)*2.7)*torn*.62)*(.3+.7*rim))
 brightness=sat(.06+shine*.96)
 rgb=np.stack([7+86*brightness+116*amber,23+182*brightness+31*amber,32+149*brightness-25*amber],-1)
 return rgba(rgb,a)
@lru_cache(maxsize=100)
def sky(phase):
 h,w=360,780
 yy,xx=np.mgrid[:h,:w].astype(np.float32);x=(xx-w/2)/(w/2);y=(yy-h/2)/(h/2)
 r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);p=phase/N
 u=th/(2*PI)-p*1.0+r*.6;v=r*.77-p*.14
 n=sample(u,v,4);m=sample(u*3.4,v*2.5,11)
 arm=.5+.5*np.cos(2*PI*(u*3+r*.78)+n*8)
 edge=sat((1-r)/.15)*sat((r-.14)/.15)
 smoke=sat((n-.19)*2.1)*(.43+.57*arm)
 luminous=sat((arm-.45)*1.8)*sat((m-.31)*2.9)
 a=edge*sat(.36+smoke*.67+luminous*.20)
 gold=luminous*(.35+.65*(.5+.5*np.sin(th*5-r*16+p*PI*4)))
 b=sat(.09+smoke*.25+luminous*.66)
 rgb=np.stack([6+91*b+100*gold,19+166*b+34*gold,26+143*b-24*gold],-1)
 return rgba(rgb,a)
@lru_cache(maxsize=100)
def ground(phase,kind=0):
 h,w=250,640
 yy,xx=np.mgrid[:h,:w].astype(np.float32);x=(xx-w/2)/(w/2);y=(yy-h/2)/(h/2)
 r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);p=phase/N
 n=sample(th/(2*PI)-p,r*.8,5);m=sample(th/(2*PI)*3.1+p,r*.7,13)
 rr=r-(n-.5)*.15
 ring=np.exp(-((rr-.78)/.047)**2);dust=np.exp(-((rr-.64)/.17)**2)*sat((m-.20)*1.8)
 edge=sat((1-r)/.1);a=sat(ring*.94+dust*.67)*edge
 b=sat(ring*.8+dust*.42+n*.25)
 g=ring*sat((m-.35)*2)
 rgb=np.stack([24+103*b+114*g,45+148*b+33*g,36+91*b-10*g],-1)
 return rgba(rgb,a)
@lru_cache(maxsize=20)
def cloud(phase,variant):
 h,w=220,590
 yy,xx=np.mgrid[:h,:w].astype(np.float32);x=(xx-w*.5)/(w*.5);y=(yy-h*.5)/(h*.5);p=phase/N
 n=sample(x*.28+p*.6,y*.29+variant*.17,variant+25)
 m=sample(x*.92-p*.35,y*.74+variant*.14,variant+31)
 s=sat((n-.27)*2.4)*(.6+.4*m)
 r=np.sqrt(x*x+y*y);edge=sat((1-r)/.45)
 a=edge*s**1.5
 edgeLight=sat((m-.45)*2.8)*sat(.6+y*.15)
 b=sat(.09+s*.25+edgeLight*.40)
 rgb=np.stack([8+74*b+30*edgeLight,21+112*b+18*edgeLight,26+80*b],-1)
 return rgba(rgb,a)

# Mẫu tự xem lớp sau và trước; không đụng registry hay source game.
if __name__ == "__main__":
    stage=Image.new("RGBA",(780,850),(7,16,20,255))
    p=24
    stage.alpha_composite(sky(p),(0,0))
    stage.alpha_composite(ground(p),(70,510))
    stage.alpha_composite(funnel(p,False,0),(175,150))
    # Thử thêm sprite mẫu tướng có quyền dùng vào đây (nằm giữa hai lớp).
    stage.alpha_composite(funnel(p,True,0),(175,150))
    stage.alpha_composite(cloud(p,2),(95,600))
    stage.convert("RGB").save("v8-study.jpg",quality=92)
```

**Không chép nguyên cho production!** Demo tính 48 pha offline; cache Python không phải ngân sách atlas mobile. Bắt đầu 12 pha khép kín, sửa điểm nối 11→0 (texture trượt có thể không tự khép), tan từ pha này sang pha tiếp theo bằng 2 slot riêng. Chỉ vật thực sự xoay dùng loop. Clip lao/phụt/tan dùng 8–12 khung 1 lượt, không quay vòng mẫu. Khi bão cần ba vị trí chỉ tái sử dụng atlas hoặc lượng biến thể tối thiểu, khác cỡ/pha/hướng/độ nghiêng, đừng tải 3 atlas khổng lồ. Đóng trang có feather và đệm 8–20px đủ; kiểm lại alpha biên bằng số. Bài sample offline đã kiểm các pha 0,4,12,24,36,47: 36 phễu (3 seed × 2 mặt × 6 pha), 6 mắt bão, 6 vòng đất, 6 mây không rỗng, không điểm gần trắng (alpha≥128 & minRGB>200); alpha biên tối đa tương ứng 3/9/0/4, **chưa** phải zero-edge chuẩn game. Khi đóng atlas phải làm biên alpha bằng 0 và chạy `dong_trang.py` đến đạt. 

## 6. Thực hành A–D (không tự sửa hero nào)

A. Chụp ulti cũ cùng 7–8 mốc. Viết vật chính, màu, đường đi, số hit, HP, động tác địch, dư âm. Nói một câu chữ ký riêng. Với Bích Diệp vẫn **sóng, thuyền, lá xanh**, không thêm lốc V8 hay kết nứt đất; chỉ học kỹ thuật vật có thân, hậu/tiền, lực, quầng, dư âm đúng nước.
B. Chạy cọ và mẫu **ngoài repo** để hiểu tầng, trục, alpha, quỹ đạo và mốc. Dựng một khung peak với layer back/unit/front. So ảnh 390px. Không báo "xong" khi mới ghép vòng mẫu.
C. Đổi hình cho đúng vật của hero được giao, làm 3 vòng có mục tiêu và bằng chứng (khối/bố cục, lực chạm, âm/đuôi). Chỉ gắn nhánh riêng đã được phép; kiểm động tác dọc/ngang, player/enemy, ít và đủ mục tiêu; không thêm hit. So trước/sau cùng pha native, giữ sprite gốc.
D. Sau chỉnh chạy resync, hero doctor, test, native browser. Đóng draft PR "bài tập, không gộp", ảnh tĩnh đúng mốc, ghi cả lỗi và phần chưa kiểm được. Không gộp/thu video nếu chủ game chưa yêu cầu; **V8 được duyệt video vì chủ game yêu cầu riêng**, không biến thành quyền quay bài 2.

## 7. Checklist nộp bài (có bằng chứng mới PASS)

- [ ] Trong một ảnh peak, lõi sau + địch + front có khoảng sâu; không phải tia sáng rời. Tướng/địch, HUD đọc được ở 390px; có ảnh 320×568, 320×740, 390×844, desktop/landscape. Phe trái và phải đều trúng vị trí.
- [ ] Có nhịp nén 100–150ms và đối lập chuyển động nhanh/chậm; chạm từng mục tiêu lệch nhẹ về **hình**, không lệch số HP. Tên đúng trục, cắm dừng, đầu mũi không nhảy; từng hàng có vùng tác động. Cú kết khác hẳn nhịp mở.
- [ ] Soi 7–8 mốc (kể cả 25ms cách nhau giữa lúc quay), sát hit, 0,6–1s sau. Đuôi tan có chất liệu đúng vật, không biến thành cùng một mẫu. Kết trở về home và opacity/rot/scale chuẩn; địch gục chỉ ngã sau cú cuối.
- [ ] RGBA thật, không near-white, không mép chữ nhật, no-white-flash. Mỗi trang decode `w*h*4 ≤ 12 MiB`, cạnh ≤4096, ulti ≤44 MiB và phần đồng thời ≤28 MiB; kiểm hash/budget/provenance. Không bulk preload tướng/vfx; giữ tải theo nhu cầu, `A.sheet` chạm mỗi khung nơi cần vì Safari cache; không tạo lại ảnh/noise/texture mỗi frame ở runtime. Idle/ATK/old death giữ nguyên.
- [ ] Bản cũ và mới cùng seed/roster/level/team/speed. Lặp x1/x3 và player/enemy, 2/6 mục tiêu có ID duy nhất. So **mọi** mốc release/hit/finish, số lần trừ HP, HP từng địch, tổng, Nộ, buff/debuff/truy kích; không so mỗi tổng. SFX trùng hit native, no duplicate, mute/volume 0 im, không clip. Không lấy fixture local để buff account thật.
- [ ] Sau build chạy `node scripts/hero/resync-authored-runtime.mjs --check`, `node scripts/build/hero-doctor.mjs`, `node --test tests/vfx-clock.test.mjs tests/ref17-flourish.test.mjs tests/ult-painted-scene.test.mjs tests/ult-rhythm.test.mjs tests/ult-scene.test.mjs tests/global-custom-alpha.test.mjs` cùng test đúng hero. Đọc kết quả và đúng policy bài tập về 6 test danh sách đã biết; đừng bỏ assertion để xanh.
- [ ] `npm run build` trước mỗi native QA. Ví dụ chỉ tại checkout test (đọc lại CLI trên main): `node scripts/qa-atk-ba-tuong.mjs truoc lang_nguyet:player:1:ultimate,lang_nguyet:player:3:ultimate,lang_nguyet:enemy:1:ultimate,lang_nguyet:enemy:3:ultimate`, sau đổi nhãn `sau` và chạy cùng tập dữ liệu. Đọc từng `meta.json` (hps, cues, meta, ex); script mặc định 2 địch, cần kiểm thêm 6 địch bằng fixture riêng. Nếu script catch lỗi vẫn exit 0 thì coi là **không đạt**, không dựa exit code đơn độc. Ghi FPS, decode/memory, lỗi browser thật và thời điểm; Chromium responsive không được gọi là iPhone thật.
- [ ] Đối chiếu ảnh/video thật với ảnh concept chủ game đã duyệt; đúng SHA, CI, 2 preview chính đạt mới báo đủ điều kiện; vẫn chờ anh duyệt đúng PR. Bài học này docs-only, không cấp quyền gộp.

## 8. Nguồn và cách tái tạo bản được duyệt

Bản tham chiếu có tên `Lang-Nguyet-V8-Tam-Bao-Giang-Lam.mp4` (2.763.535 byte, SHA256 `05e6d30cbf2eb33bd2b5891de98e1a5e93930e00a994b077240797634a130f89`); gói đầy đủ `Lang-Nguyet-V8-source-assets.zip` (12.810.340 byte, SHA256 `86cc6496d6ea84b2d54e251c97d7004e6a74f2c781f5e2b85f110d53e392203b`) anh có thể chia sẻ cho Tôm từ cuộc trò chuyện Dot, không phải file trên PC mặc định. ZIP chứa 34 file: `v8_art.py` gốc ở trên, `v8.py` stage, `v7.py` hàm dựng nền/ảnh/sprite/arrow/clock, `storm_art.py`, `sfx-v7.py`, `sfx-v8.py`, `README-V8.txt`, các atlas/sprite nguồn và vfx metadata từ game thử `8ae097a`. Đã kiểm ZIP CRC và decode video toàn bộ; mã mẫu test texture đã chạy như mục 5. Nếu anh cấp gói, giải nén vào thư mục thử riêng, xem README. Không copy demo vào game và không commit gói nặng. Nếu chưa có ZIP, dùng mã Python/JS ở mục 4–5 để học trước, không giả đã xem video. 
