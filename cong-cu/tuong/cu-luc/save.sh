#!/bin/bash
# luu cong cu + trang thai len nhanh ban-giao (git push) va thu muc chung
set -e
cd /root/bg; echo '/trang-thai/' >> .git/info/sparse-checkout; sort -u -o .git/info/sparse-checkout .git/info/sparse-checkout
git fetch -q --depth 1 --filter=blob:none origin ban-giao; git reset -q --hard origin/ban-giao; git read-tree -mu HEAD
D=cong-cu/tuong/cu-luc; rm -rf ./$D; mkdir -p $D
(cd /root/cl; tar cf - --exclude=__pycache__ --exclude='*.jpg' --exclude='*.png' --exclude='*.log' *.py pack.txt save.sh t w) | tar xf - -C $D
cp /root/cl/vfxout/clips.json $D/vfx-clips.json; [ -f /root/cl/README.md ] && cp /root/cl/README.md $D/
if [ -f /tmp/cl.md ]; then sed "s/^- Cập nhật:.*/- Cập nhật: $(TZ=Asia/Ho_Chi_Minh date '+%Y-%m-%d %H:%M')/" /tmp/cl.md > trang-thai/cu-luc.md; fi
git add -A $D trang-thai/cu-luc.md; git diff --cached --quiet || git commit -qm "cu-luc: $(grep -m1 'Bước kế' trang-thai/cu-luc.md | cut -c12-70)"
git push -q origin ban-giao; git log -1 --format='%h %s'
S=/mnt/project-files/luc-than-tich-hop/cong-cu/cu-luc; mkdir -p $S; cp -r $D/. $S/
