#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=V4,N6,J21,K23 > out/c-mut-3-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=S4,E1,J29,K31 > out/c-mut-3-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=S12,J5,K7,K39 > out/c-mut-3-2.jsonl 2> out/err-mut-2.txt ) &
( cp -r . /tmp/m3; node tools/sondes/mutations-t36.mjs /tmp/m3 --json --seules=H3,J13,K15 > out/c-mut-3-3.jsonl 2> out/err-mut-3.txt ) &
wait; tail -3 out/err-mut-*.txt
