#!/bin/bash
# breche.sh <a> <b> <plans>
set -u; mkdir -p essais/sortie
nice -n 5 node tools/sondes/parade-203.mjs --recousues --graines $1-$2 --plans $(echo $3 | tr ' ' ',') | while read -r l; do echo "@@ c-breche.jsonl $l"; done
