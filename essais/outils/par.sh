#!/bin/bash
# par.sh <sonde> <a> <b> <plans> <options…> : une graine et un plan par processus, quatre à la fois
export S=$1; A=$2; Z=$3; P=$4; shift 4; export O="$*"; mkdir -p out
un() { node tools/sondes/$S.mjs --graines $2-$2 --plans $1 $O > out/p-$1-$2.txt; }
export -f un
for g in $(seq $A $Z); do for p in $(echo $P | tr ',' ' '); do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1'
cat out/p-*.txt > out/c-$S.jsonl
