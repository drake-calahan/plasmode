#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=S2,S14,N3,E3,J11,J23,K5,K17,K29,K42,L2,L14,M4 > out/c-mut-3-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=S3,S15,N5,E4,J12,J24,K6,K18,K30,K43,L3,L15,M5 > out/c-mut-3-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=S4,S16,N6,J1,J13,J25,K7,K19,K31,K44,L4,L16,M6 > out/c-mut-3-2.jsonl 2> out/err-mut-2.txt ) &
wait
