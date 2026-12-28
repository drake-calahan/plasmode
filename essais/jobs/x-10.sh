#!/bin/bash
( cp -r . /tmp/m0; node tools/sondes/mutations-t36.mjs /tmp/m0 --json --seules=V1,S5,S17,N4,J2,J14,J26,K8,K20,K32,K45,L5,L17 > out/c-mut-0-0.jsonl 2> out/err-mut-0.txt ) &
( cp -r . /tmp/m1; node tools/sondes/mutations-t36.mjs /tmp/m1 --json --seules=V2,S6,H1,T1,J3,J15,J27,K9,K21,K33,K46,L6,L18 > out/c-mut-0-1.jsonl 2> out/err-mut-1.txt ) &
( cp -r . /tmp/m2; node tools/sondes/mutations-t36.mjs /tmp/m2 --json --seules=V3,S7,H2,T2,J4,J16,J28,K10,K22,K34,K47,L7,L19 > out/c-mut-0-2.jsonl 2> out/err-mut-2.txt ) &
wait
