cd /tmp/ha/st; export CHROME_PATH=/tmp/chromium
for v in ${1:-1 2 3}; do (V=$v EVERY=${EV:-4} TG=${TG:-1} SIDE=${SIDE:-player} SLOT=${SLOT:-1} timeout 110 node rec.mjs /tmp/ha/st/s$v ${VIEW:-1280:616:1} ultimate > s$v.log 2>&1; python3 sheet.py s$v s$v.jpg ${COLS:-5} ${W:-400} ${CROP:-0.12,0.05,0.95,0.92}) & done; wait; cat s?.log
