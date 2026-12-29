# Danh sách cảnh quay: nhãn | biến | chuỗi cho qa-quay-tuong-moi.mjs
set -x
q(){ env $2 timeout 420 node scripts/qa-quay-tuong-moi.mjs "$1" "$3"; for d in evidence/quay/$1/*/; do n=$(basename $d); [ -f "$d/meta.json" ] || continue; cp "$d/meta.json" "evidence/quay/$1--$n.json"; ls $d/f*.jpg | sort > /tmp/l$1; i=0; mkdir -p /tmp/s$1; rm -f /tmp/s$1/*; while read f; do ln -s "$PWD/$f" "/tmp/s$1/$(printf %05d $i).jpg"; i=$((i+1)); done < /tmp/l$1; ffmpeg -y -v error -framerate 30 -i /tmp/s$1/%05d.jpg -vf scale=720:-2 -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p "evidence/quay/$1--$n.mp4"; done; }
q a "D=2" "lan_vu:player:1:basic,lan_vu:player:1:ultimate" &
q n "D=1 W=1100 H=560" "lan_vu:enemy:1:ultimate,kim_tien:enemy:1:ultimate" &
q k "D=2" "kim_tien:player:1:basic,kim_tien:player:1:ultimate" &
wait
q m "D=1" "lan_vu:enemy:1:ultimate,kim_tien:enemy:1:ultimate"
