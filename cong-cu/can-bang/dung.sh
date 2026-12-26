#!/bin/bash
# dung.sh: lấy trận đấu từ bản game trong $SIM_REPO vào thư mục build/ (chạy lại mỗi khi game đổi)
set -e; cd "$(dirname "$0")"; T=$PWD; : "${SIM_REPO:?đặt SIM_REPO=đường dẫn repo luc-than}"; mkdir -p build
(cd "$SIM_REPO"; node --import "$T/hook.mjs" scripts/build-static.mjs) || echo "(bước ghép ảnh phía sau có thể dừng, luật trận đấu đã ghi xong trước đó)"
cp "$SIM_REPO/dist/battle.html" "$SIM_REPO/dist/index.html" build/; git -C "$SIM_REPO" rev-parse --short HEAD > build/commit.txt; echo "đã dựng từ $(cat build/commit.txt)"
