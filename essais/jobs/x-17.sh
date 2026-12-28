#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=V7,T2,J24,K26 > out/c-mut-6-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=S7,E4,K2,K34 > out/c-mut-6-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=S15,J8,K10,K43 > out/c-mut-6-2.jsonl 2> out/err-mut-2.txt ) &
( cp -r . /tmp/m3; node tools/sondes/mutations-t36.mjs /tmp/m3 --json --seules=G3,J16,K18 > out/c-mut-6-3.jsonl 2> out/err-mut-3.txt ) &
wait; tail -3 out/err-mut-*.txt
