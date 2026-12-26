#!/bin/bash
# par4.sh <sonde> <a> <b> <plan> <volets> : une graine par processus, quatre à la fois ; out/c-<sonde>.jsonl est relu par le journal
cp -n essais/outils/*.mjs tools/sondes/; mkdir -p out; export S=$1 V=$5
un() { node tools/sondes/$S.mjs --graines $2-$2 --plans $1 --volets $V > out/p-$1-$2.txt; }
export -f un
for g in $(seq $2 $3); do for p in $(echo $4 | tr ',' ' '); do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1'
cat out/p-*.txt > out/c-$S.jsonl
