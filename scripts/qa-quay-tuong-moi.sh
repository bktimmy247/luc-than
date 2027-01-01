# Danh sách cảnh quay: nhãn | biến | chuỗi cho qa-quay-tuong-moi.mjs
set -x
q(){ export $2; env $2 timeout 560 node scripts/qa-quay-tuong-moi.mjs "$1" "$3"; for d in evidence/quay/$1/*/; do n=$(basename $d); [ -f "$d/meta.json" ] || continue; cp "$d/meta.json" "evidence/quay/$1--$n.json"; ls $d/f*.jpg | sort > /tmp/l$1; i=0; mkdir -p /tmp/s$1; rm -f /tmp/s$1/*; while read f; do ln -s "$PWD/$f" "/tmp/s$1/$(printf %05d $i).jpg"; i=$((i+1)); done < /tmp/l$1; ffmpeg -y -v error -framerate 30 -i /tmp/s$1/%05d.jpg -vf scale=${V:-1080}:-2 -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p "evidence/quay/$1--$n.mp4"; done; }
q a "D=3" "vong_trieu:player:1:ultimate" &
q b "D=3" "lim_nuong:player:1:ultimate" &
wait
q c "D=3" "luu_ly:player:1:ultimate" &
V=1280 q n "D=2 W=844 H=390" "vong_trieu:player:1:ultimate,lim_nuong:enemy:1:ultimate" &
wait
export V=720
q e "D=2" "vong_trieu:enemy:1:ultimate,lim_nuong:enemy:1:ultimate" &
V=1280 q m "D=2 W=844 H=390" "luu_ly:player:1:ultimate" &
wait
q f "D=2" "luu_ly:enemy:1:ultimate"
