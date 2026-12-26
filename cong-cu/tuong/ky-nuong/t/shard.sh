cd @REPO@; T=br; rm -f @GOC@/t/$T.*.tap; export CHROME_PATH=/tmp/chromium
ls tests/*.test.mjs > @GOC@/t/$T.all
for i in 0 1 2 3; do awk "NR%4==$i" @GOC@/t/$T.all | xargs node --test --test-concurrency=1 --test-reporter=tap > @GOC@/t/$T.$i.tap 2>&1 & done; wait; echo xong > @GOC@/t/$T.done
