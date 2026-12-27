cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=R6,R7,R8,R9,R10,R11,R12,R13,R14,R15 > out/c-mut.jsonl
