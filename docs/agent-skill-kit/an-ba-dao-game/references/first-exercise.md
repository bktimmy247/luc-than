# Bài tập đầu tiên: đọc một ulti, rồi thêm một lớp dư âm

Mục đích: chứng minh máy chạy được cả vòng **sửa → dựng → chụp → soi** trước khi nhận việc thật.

Giới hạn: chỉ làm trên nhánh nháp ở máy mình. **Không đẩy lên GitHub, không mở PR, không quay video, không tạo tướng.** Xong thì bỏ nhánh, vì ulti Tàn Nguyệt đã được chủ game duyệt.

## Phần A. Đọc và soi (chưa sửa gì)
```bash
git switch -c nhap/bai-tap-1
npm run build
node scripts/qa-atk-ba-tuong.mjs truoc tan_nguyet:player:1:ultimate
```
Mở `assets/characters/tan-nguyet/hero.json` → `battle.actions.ultimate`, nhìn ảnh trong `evidence/atk3/truoc/`, rồi nộp:
1. `release`, các mốc `hits`, `recovery`.
2. Bảng bốn nhịp: nhịp nào từ ms nào, thấy gì, ảnh số mấy.
3. Từng `props`: tranh nào, nằm lớp nào, sống từ lúc nào tới lúc nào, để làm gì.
4. Nhát nào nặng nhất và ba thứ trong dữ liệu làm nó nặng.
5. Một điểm chưa đẹp theo mắt bạn, chỉ rõ ở ảnh nào.

**Đạt khi:** script chụp không báo lỗi trang; máu mục tiêu đầu tụt năm lần `675, 678, 632, 625, 2799`; khoảng cách giữa các lần khoảng `150, 116, 134, 633` ms, lệch tối đa hai khung hình (34 ms). Câu 1 phải khớp dữ liệu, câu 2 phải dẫn đúng số ảnh.

## Phần B. Thêm bụi trăng sau cú bổ
Ý: trăng vỡ xong, bụi tím bật lên rồi lắng xuống sàn quanh địch, sân không trống ngay.

**1. Vẽ và đóng trang.** Lưu thành `../bai-tap/bui.py` (ngoài repo), chạy `python ../bai-tap/bui.py .`

```python
import sys, json, hashlib
import numpy as np
from pathlib import Path
from PIL import Image

V = Path(sys.argv[1]) / 'assets/vfx/tan-nguyet'
KEY, N, COLS, W, H = 'vfx-ult-bui', 8, 4, 400, 180
rng = np.random.default_rng(27)
n = 420                                              # số hạt
x0 = rng.normal(0, .26, n).clip(-.46, .46)           # chỗ bật lên
size = 1.6 + 4.6 * rng.random(n) ** 3                # nhiều hạt nhỏ, ít hạt to
up = .15 + .8 * rng.random(n)                        # độ cao
delay = rng.random(n)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
cells = []
for f in range(N):
    t = f / (N - 1)
    E = np.zeros((H, W), np.float32)                 # năng lượng cộng dồn
    for i in range(n):
        k = np.clip(t * 1.25 - delay[i] * .25, 0, 1)
        a = np.sin(np.pi * min(1, k * .92 + .08)) * (1 - .55 * k)
        cx = W * (.5 + x0[i] * (1 + .35 * k))
        cy = H * .86 - H * .72 * up[i] * (1 - (1 - k) ** 2) + H * .30 * k * k
        r = size[i]
        x1, x2 = int(max(0, cx - 4 * r)), int(min(W, cx + 4 * r + 1))
        y1, y2 = int(max(0, cy - 4 * r)), int(min(H, cy + 4 * r + 1))
        if x2 > x1 and y2 > y1:
            d = (X[y1:y2, x1:x2] - cx) ** 2 + (Y[y1:y2, x1:x2] - cy) ** 2
            E[y1:y2, x1:x2] += a * np.exp(-d / (r * r))
    # tự loãng trước mép ô
    edge = np.minimum(1, np.minimum(X, W - 1 - X) / 22) * np.minimum(1, np.minimum(Y, H - 1 - Y) / 14)
    al = (1 - np.exp(-1.5 * E)) * edge
    rgb = np.stack([70 + 120 * al, 48 + 110 * al, 120 + 112 * al], -1)   # tím than tới oải hương, không trắng
    cells.append(np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8))

rows = -(-N // COLS)
A = np.zeros((rows * H, COLS * W, 4), np.uint8)
for i, c in enumerate(cells):
    y, x = i // COLS * H, i % COLS * W
    A[y:y + H, x:x + W] = c
white = int(((A[..., :3].min(-1) > 200) & (A[..., 3] > 128)).sum())
touch = int(sum((c[[0, -1]][..., 3] > 8).sum() + (c[:, [0, -1]][..., 3] > 8).sum() for c in cells))

for p in V.glob(KEY + '-*.webp'):
    p.unlink()
tmp = V / 'tam.webp'
Image.fromarray(A).save(tmp, quality=90, method=5, alpha_quality=95)
b = tmp.read_bytes()
sha = hashlib.sha256(b).hexdigest()
name = f'{KEY}-{sha[:8]}.webp'
tmp.rename(V / name)
P = json.loads((V / 'provenance.json').read_text('utf8'))
P['clips'][KEY] = dict(file=name, frames=N, cols=COLS, rows=rows, cellW=W, cellH=H,
    atlasWidth=COLS * W, atlasHeight=rows * H, frameMs=90, blend='source-over', pivot=W // 2,
    foot=round(H * .86), role='bụi trăng lắng xuống (bài tập)', keying='vẽ bằng numpy',
    sha256=sha, bytes=len(b))
(V / 'provenance.json').write_text(json.dumps(P, ensure_ascii=False, indent=2) + '\n', 'utf8', newline='\n')
print(name, 'MiB', round(A.nbytes / 2 ** 20, 2), '| gần trắng', white, '| chạm mép', touch)
```

**2. Xếp vào chiêu.** Lưu `../bai-tap/them.mjs`, chạy `node ../bai-tap/them.mjs .`

```js
import { readFileSync, writeFileSync } from 'node:fs';
const f = process.argv[2] + '/assets/characters/tan-nguyet/hero.json';
const h = JSON.parse(readFileSync(f, 'utf8'));
const a = h.battle.actions.ultimate.acting;
a.props = a.props.filter(p => p.vfx !== 'vfx-ult-bui');
a.props.push({
  vfx: 'vfx-ult-bui', z: 'over', s: 3.4, until: 2680,
  frames: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [1840 + i * 105, i]),
  keys: [
    { at: 1840, ref: 'target', dx: 0.05, dy: 0.06, s: 1, a: 0, clamp: false },
    { at: 1900, a: 0.95 }, { at: 2420, a: 0.9 }, { at: 2680, a: 0 }]
});
writeFileSync(f, JSON.stringify(h, null, 2) + '\n');
```

**3. Đưa vào bản dựng.** `npm run build` lại là chắc nhất. Muốn thử nhanh nhiều lần, lưu `../bai-tap/nap.mjs`, chạy `node ../bai-tap/nap.mjs . tan-nguyet` sau resync:

```js
import { readFileSync as r, writeFileSync as w, cpSync, existsSync } from 'node:fs';
const [R, slug] = process.argv.slice(2);
const id = JSON.parse(r(`${R}/assets/characters/${slug}/hero.json`, 'utf8')).id;
function block(s) {                                  // khối {...} của một tướng trong battle.html
  const i = s.search(new RegExp(`"hero_splus_[a-z0-9_]+":\\{"id":"${id}"`));
  if (i < 0) throw Error('không thấy khối ' + id);
  let depth = 0, str = false;
  for (let k = s.indexOf('{', i); k < s.length; k++) {
    const c = s[k];
    if (str) { if (c === '\\') k++; else if (c === '"') str = false; }
    else if (c === '"') str = true;
    else if (c === '{') depth++;
    else if (c === '}' && !--depth) return [i, k + 1];
  }
}
const src = r(R + '/battle.html', 'utf8'), out = r(R + '/dist/battle.html', 'utf8');
const x = block(src), y = block(out);
w(R + '/dist/battle.html', out.slice(0, y[0]) + src.slice(...x) + out.slice(y[1]));
for (const d of [`assets/vfx/${slug}`, `assets/characters/${slug}`])
  if (existsSync(`${R}/${d}`)) cpSync(`${R}/${d}`, `${R}/dist/${d}`, { recursive: true });
console.log('đã nạp', slug);
```

**4. Kiểm và chụp lại.**
```bash
node scripts/hero/resync-authored-runtime.mjs
node scripts/hero/resync-authored-runtime.mjs --check
node scripts/build/hero-doctor.mjs
node --test tests/tan-nguyet.test.mjs tests/ult-scene.test.mjs
node ../bai-tap/nap.mjs . tan-nguyet
node scripts/qa-atk-ba-tuong.mjs sau tan_nguyet:player:1:ultimate
```

**5. Làm cho đẹp.** Bản mẫu ở trên qua hết test nhưng **chưa đẹp**. Hạt to bị nhòe thành cục và phủ lên tướng, cộng ba lỗi nằm sẵn trong `bui.py`:
- mọi hạt bật từ một đường ngang nên khung đầu là một vệt thẳng: cho chỗ bật lệch cả chiều dọc;
- `clip(-.46, .46)` dồn hạt vào hai cột đứng ở mép: bốc lại số khác thay vì cắt;
- khung cuối mờ về 0 nên bụi biến mất chứ không lắng: giữ lại vài phần trăm hạt nằm trên sàn.

 Sửa ít nhất hai lần, mỗi lần chỉ đổi một điều và chụp lại. Gợi ý: hạt nhỏ và sắc hơn, ô lớn hơn thay vì phóng to, chia một lớp `floor` dưới chân và ít hạt ở `over`, thêm vệt mỏng nằm trên sàn.

## Đạt khi
- [ ] Trang ảnh dưới 12 MiB, 0 điểm gần trắng, 0 điểm chạm mép, tên tệp đúng mã sha256.
- [ ] Resync IN SYNC, hero-doctor PASS, 22 test đều qua.
- [ ] Máu tụt đúng năm số như Phần A. Khác một số là đã đụng vào luật chiêu.
- [ ] `git status --short` chỉ có `hero.json`, `provenance.json`, `battle.html`, trang ảnh mới và thư mục ảnh chụp `evidence/atk3/`.
- [ ] Ở ảnh thu còn bề ngang 390 điểm vẫn thấy bụi, vẫn đọc được số máu và mặt tướng.
- [ ] Có ảnh trước/sau ở cùng ba mốc: ngay sau cú bổ, giữa lúc lắng, lúc gần tan.
- [ ] Không có video.

## Nộp cho chủ game
Một tấm ghép trước/sau, bảng Phần A, hai lần đã sửa gì và vì sao, thứ gì trên máy còn thiếu, và điều chưa kiểm được. Chủ game nhìn ảnh rồi mới quyết việc tiếp theo. Sau đó bỏ nhánh nháp.
