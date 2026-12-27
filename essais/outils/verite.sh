#!/bin/bash
# verite.sh <de> <a> <plans> : la carte de fin et son juge, quatre parties à la fois
mkdir -p out
un() { node tools/sondes/verite-194.mjs --graines $2-$2 --plans $1 --dire > out/p-$1-$2.txt; }
export -f un
for g in $(seq $1 $2); do for p in $3; do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1'
cat out/p-*.txt > out/c-verite194.jsonl
