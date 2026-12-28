#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=V1,N2,J18,K20 > out/c-mut-0-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=S1,C1,J26,K28 > out/c-mut-0-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=S9,J2,K4,K36 > out/c-mut-0-2.jsonl 2> out/err-mut-2.txt ) &
( cp -r . /tmp/m3; node tools/sondes/mutations-t36.mjs /tmp/m3 --json --seules=S17,J10,K12,K40 > out/c-mut-0-3.jsonl 2> out/err-mut-3.txt ) &
wait; tail -3 out/err-mut-*.txt
