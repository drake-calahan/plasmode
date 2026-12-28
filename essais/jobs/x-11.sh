#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=V4,S8,H3,T3,J5,J17,J29,K11,K23,K35,K48,L8,L20 > out/c-mut-1-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=V5,S9,G1,C1,J6,J18,J30,K12,K24,K36,K49,L9,L21 > out/c-mut-1-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=V6,S10,G2,C2,J7,J19,K1,K13,K25,K37,K50,L10,L22 > out/c-mut-1-2.jsonl 2> out/err-mut-2.txt ) &
wait
