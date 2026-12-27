cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=E3,E15,R1,R5 > out/c-mut.jsonl
