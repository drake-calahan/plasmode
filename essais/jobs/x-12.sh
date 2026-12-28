#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=V2,N3,J19,K21 > out/c-mut-1-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=S2,C2,J27,K29 > out/c-mut-1-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=S10,J3,K5,K37 > out/c-mut-1-2.jsonl 2> out/err-mut-2.txt ) &
( cp -r . /tmp/m3; node tools/sondes/mutations-t36.mjs /tmp/m3 --json --seules=H1,J11,K13 > out/c-mut-1-3.jsonl 2> out/err-mut-3.txt ) &
wait; tail -3 out/err-mut-*.txt
