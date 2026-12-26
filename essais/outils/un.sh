#!/bin/bash
# un.sh <sonde> <a> <b> <plans>

node tools/sondes/$1-203.mjs --graines $2-$3 --plans $4 | while read -r l; do echo "@@ $1.jsonl $l"; done
