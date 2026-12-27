#!/bin/bash
# verite.sh <de> <a> <plans> : la carte de fin et son juge, sur la base du lot (essais/base)
mkdir -p out; export OUT=$PWD/out; R=$(cat essais/base); git fetch -q --depth 1 origin $R && git worktree add -q --detach ../base $R; cd ../base; git log -1 --format='base %h' > $OUT/resume.txt
un() { node tools/sondes/verite-194.mjs --graines $2-$2 --plans $1 --dire > $OUT/p-$1-$2.txt; }
export -f un
for g in $(seq $1 $2); do for p in $3; do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1'
cat $OUT/p-*.txt > $OUT/c-verite194.jsonl
