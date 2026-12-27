cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=S4,S5,S6,S7,S8,S9,A1,A2,A3,A4 > out/c-mut.jsonl
