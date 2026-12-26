#!/bin/bash
# breche.sh <a> <b> <plans>
mkdir -p out
un() { node tools/sondes/parade-203.mjs --recousues --graines $2-$2 --plans $1 > out/p-$1-$2.txt; }
export -f un
for g in $(seq $1 $2); do for p in $3; do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1'
cat out/p-*.txt > out/c-breche.jsonl
