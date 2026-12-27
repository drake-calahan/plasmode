cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=R17,R18,L1,L2,L3,L4,L5,L6 > out/c-mut.jsonl
