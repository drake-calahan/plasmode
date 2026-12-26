#!/bin/bash
# cote.sh <quoi> <a> <b> <volets> [plans]
mkdir -p out; export Q=$1
un() { v=${3#v}; if [ $Q = ecran ]; then VOLETS=$v node tools/sondes/merci-contact-v1.mjs --graines $1 --joueurs ecran --json | grep '"graine"'; else VOLETS=$v node tools/sondes/plans-contact.mjs --graines $1 --plans $2 | grep '^{"plan"'; fi | sed "s/^{/{\"v\":\"$v\",/" > out/p-$1-$2-$3.txt; }
export -f un
for g in $(seq $2 $3); do for p in ${5:-x}; do for v in $4; do echo "$g $p $v"; done; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1 $2'
cat out/p-*.txt > out/c-cote.jsonl
