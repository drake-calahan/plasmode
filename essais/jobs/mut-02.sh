cp -r . ../copie
node tools/sondes/mutations-t2b5.mjs ../copie --json --seules=A2,A6,A10,A14,B1,B5,B9,B13,B17,B21,B25,C4,C8,C12,D1,D5,D9,D13,E2,E6,E10,E14,E18,E22,F1,F5,G2 > out/c-mut.jsonl
