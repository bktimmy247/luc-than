#!/bin/bash
# loc.sh <mili giây> <ra> <tên1,tên2..>: tách các tờ 1280x720 chụp từ mốc đó
rm -rf /tmp/n1; mkdir -p /tmp/n1
for f in /tmp/claude-tool-results/*/mcp-claude-in-chrome-blob-*.png; do t=${f##*blob-}; t=${t%%-*}; [ $t -ge $1 ] && ln -s $f /tmp/n1/; done
python3 $(dirname $0)/tach-net.py /tmp/n1 $2 $3; du -sm /tmp/claude-tool-results
