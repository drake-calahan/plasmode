#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=R1,T3,J25,K27 > out/c-mut-7-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=S8,J1,K3,K35 > out/c-mut-7-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=S16,J9,K11,K44 > out/c-mut-7-2.jsonl 2> out/err-mut-2.txt ) &
( cp -r . /tmp/m3; node tools/sondes/mutations-t36.mjs /tmp/m3 --json --seules=N1,J17,K19 > out/c-mut-7-3.jsonl 2> out/err-mut-3.txt ) &
wait; tail -3 out/err-mut-*.txt
