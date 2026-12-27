cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=R1,R2,R3,R4,R5,R6,R7,R8 > out/c-mut.jsonl
