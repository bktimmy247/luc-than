set -x
mkdir -p evidence/quay
for i in 1 2; do node tests/e2e/guardrails.mjs --dist dist --out artifacts/guardrails --update > /tmp/g$i.log 2>&1; tail -3 /tmp/g$i.log; cp tests/golden/guardrails/structure.json evidence/quay/structure$i.json; done
cmp evidence/quay/structure1.json evidence/quay/structure2.json && echo GIONG_NHAU
git diff -U0 tests/golden/guardrails/structure.json | sed 's/^/KHAC:/'
