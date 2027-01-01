# Danh sách cảnh quay: nhãn | biến | chuỗi cho qa-quay-tuong-moi.mjs
set -x
q(){ env $2 timeout 420 node scripts/qa-quay-tuong-moi.mjs "$1" "$3"; for d in evidence/quay/$1/*/; do n=$(basename $d); [ -f "$d/meta.json" ] || continue; cp "$d/meta.json" "evidence/quay/$1--$n.json"; ls $d/f*.jpg | sort > /tmp/l$1; i=0; mkdir -p /tmp/s$1; rm -f /tmp/s$1/*; while read f; do ln -s "$PWD/$f" "/tmp/s$1/$(printf %05d $i).jpg"; i=$((i+1)); done < /tmp/l$1; ffmpeg -y -v error -framerate 30 -i /tmp/s$1/%05d.jpg -vf scale=720:-2 -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p "evidence/quay/$1--$n.mp4"; done; }
q d "D=2" "xuyen_son:player:1:basic,xuyen_son:player:1:ultimate" &
q n "D=1 W=1100 H=560" "xuyen_son:player:1:ultimate,xuyen_son:enemy:1:basic,lim_nuong:player:1:ultimate" &
q e "D=1" "lim_nuong:player:1:ultimate" &
wait
