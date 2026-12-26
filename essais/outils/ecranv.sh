#!/bin/bash
# ecranv.sh <a> <b> : la politique à l'écran, une graine et un jeu de volets par processus, quatre à la fois
mkdir -p out
un() { VOLETS=${2#v} node tools/sondes/merci-contact-v1.mjs --graines $1 --joueurs ecran --json | grep '"graine"' | sed "s/^{/{\"v\":\"${2#v}\",/" > out/p-$1-$2.txt; }
export -f un
for g in $(seq $1 $2); do for v in v v12s v123s v3; do echo "$g $v"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1'
cat out/p-*.txt > out/c-ecranv.jsonl
