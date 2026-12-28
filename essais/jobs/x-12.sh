#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=V7,S11,G3,C3,J8,J20,K2,K14,K26,K38,K51,L11,M1 > out/c-mut-2-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=R1,S12,N1,E1,J9,J21,K3,K15,K27,K39,K40,L12,M2 > out/c-mut-2-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=S1,S13,N2,E2,J10,J22,K4,K16,K28,K41,L1,L13,M3 > out/c-mut-2-2.jsonl 2> out/err-mut-2.txt ) &
wait
