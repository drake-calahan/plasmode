cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=R9,R11,R12 > out/c-mut.jsonl
