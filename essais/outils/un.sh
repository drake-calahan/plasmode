#!/bin/bash
# un.sh <sonde> <a> <b> <plans> : quatre parties à la fois ; out/c-<sonde>.jsonl est relu par l'essai
[ -f essais/outils/phrases-203.mjs ] && cp -n essais/outils/phrases-203.mjs tools/sondes/phrases-203.mjs
mkdir -p out; export S=$1
un() { node tools/sondes/$S-203.mjs --graines $2-$2 --plans $1 > out/p-$1-$2.txt; }
export -f un
for g in $(seq $2 $3); do for p in $(echo $4 | tr ',' ' '); do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1'
cat out/p-*.txt > out/c-$S.jsonl
