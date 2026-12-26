cd /home/claude/luc-than; T=br; rm -f /root/cl/t/$T.*.tap; export CHROME_PATH=/tmp/chromium
ls tests/*.test.mjs > /root/cl/t/$T.all
for i in 0 1 2 3; do awk "NR%4==$i" /root/cl/t/$T.all | xargs node --test --test-concurrency=1 --test-reporter=tap > /root/cl/t/$T.$i.tap 2>&1 & done; wait; echo xong > /root/cl/t/$T.done
