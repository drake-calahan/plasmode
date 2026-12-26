#!/bin/bash
# un.sh <sonde> <a> <b> <plans>
cp -n essais/outils/phrases-203.mjs tools/sondes/phrases-203.mjs
node tools/sondes/$1-203.mjs --graines $2-$3 --plans $4 | while read -r l; do echo "@@ $1.jsonl $l"; done
