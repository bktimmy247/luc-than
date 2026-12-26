#!/usr/bin/env python3
"""Xem, nhận và cập nhật trạng thái từng việc trên nhánh ban-giao, qua GitHub API (không cần tải nhánh về).

  python3 trang_thai.py xem                         bảng mọi việc, đọc thẳng từ GitHub
  python3 trang_thai.py doc  <việc>                 in tệp trạng thái mới nhất
  python3 trang_thai.py nhan <việc> "Bên B"         nhận việc; chỉ khi chưa ai làm. Việc CHỜ ANH thì chỉ làm phần ghi ở "Bước kế"
  python3 trang_thai.py ghi  <việc> <tệp.md>        ghi đè tệp trạng thái bằng tệp vừa sửa (sửa từ bản `doc` mới nhất)

Mỗi việc một tệp trang-thai/<việc>.md. Hai bên cùng ghi một lúc thì GitHub từ chối bên sau: chạy `doc` rồi làm lại."""
import base64, datetime, json, re, subprocess, sys
API = 'repos/bktimmy247/luc-than/contents/trang-thai'; NHANH = 'ban-giao'
TT = ('TRỐNG', 'ĐANG LÀM', 'CHỜ ANH', 'GIỮ LẠI', 'XONG')
def gh(*a, vao=None):
    r = subprocess.run(['gh', 'api', *a], input=vao, capture_output=True, text=True)
    if r.returncode: sys.exit('GitHub từ chối: ' + (r.stdout + r.stderr)[:400])
    return json.loads(r.stdout)
def lay(v):
    d = gh(f'{API}/{v}.md?ref={NHANH}'); return base64.b64decode(d['content']).decode('utf8'), d['sha']
def dong(s, k):
    m = re.search(rf'^- {k}:[ ]*(.*)$', s, re.M); return m[1].strip() if m else '?'
def gio(): return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)).strftime('%Y-%m-%d %H:%M')
def soat(s):
    if dong(s, 'Trạng thái') not in TT: sys.exit('dòng "- Trạng thái:" phải là một trong: ' + ', '.join(TT))
    for k in ('Ai đang làm', 'Cập nhật', 'Nhánh, PR', 'Bước kế'):
        if dong(s, k) == '?': sys.exit(f'thiếu dòng "- {k}:"')
    x = re.search(r'[\w.+-]+@[\w-]+\.\w+|cmsg_\w+|/mnt/project-files|gh[pousr]_\w{20,}|sk_\w{20,}', s)
    if x: sys.exit('repo này công khai, bỏ ra: ' + x[0])
def dat(v, s, sha, loi):
    s = re.sub(r'^- Cập nhật:.*$', '- Cập nhật: ' + gio(), s, count=1, flags=re.M); soat(s)
    b = dict(message=loi, branch=NHANH, content=base64.b64encode(s.encode()).decode(), sha=sha)
    print('đã ghi', gh('-X', 'PUT', f'{API}/{v}.md', '--input', '-', vao=json.dumps(b))['commit']['sha'][:8])
def main(a):
    if not a or a[0] not in ('xem', 'doc', 'nhan', 'ghi'): sys.exit(__doc__)
    if a[0] == 'xem':
        for f in gh(f'{API}?ref={NHANH}'):
            if f['name'] == 'README.md': continue
            s, _ = lay(f['name'][:-3]); print(f"{f['name'][:-3]:20} {dong(s,'Trạng thái'):10} {dong(s,'Ai đang làm'):12} {dong(s,'Cập nhật'):17} {dong(s,'Bước kế')[:90]}")
    elif a[0] == 'doc': print(lay(a[1])[0], end='')
    elif a[0] == 'nhan':
        s, sha = lay(a[1])
        t = dong(s, 'Trạng thái')
        if t not in ('TRỐNG', 'CHỜ ANH') or dong(s, 'Ai đang làm') != 'chưa ai': sys.exit(f"không nhận được: {dong(s,'Trạng thái')}, {dong(s,'Ai đang làm')}, {dong(s,'Cập nhật')}")
        if t == 'TRỐNG': s = re.sub(r'^- Trạng thái:.*$', '- Trạng thái: ĐANG LÀM', s, count=1, flags=re.M)
        s = re.sub(r'^- Ai đang làm:.*$', '- Ai đang làm: ' + a[2], s, count=1, flags=re.M); dat(a[1], s, sha, f'{a[1]}: {a[2]} nhận việc')
    else:
        _, sha = lay(a[1]); s = open(a[2], encoding='utf8').read(); dat(a[1], s, sha, f"{a[1]}: {dong(s,'Bước kế')[:60]}")
main(sys.argv[1:])
