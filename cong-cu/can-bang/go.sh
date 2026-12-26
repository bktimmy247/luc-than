#!/bin/bash
# go.sh <tag> <pairs per worker> <seconds> [level] [stars] ; SIM_PATCH=/path/p.mjs to test a proposal
cd "$(dirname "$0")"; for w in 0 1 2 3; do timeout $3 node --max-old-space-size=1500 run.mjs $((w+${BASE:-20})) 4 $2 out/$1$w.jsonl ${4:-20} ${5:-3} & done; wait; wc -l out/$1?.jsonl | tail -1
