cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=C9,C10,D2,D3,D4,D5 > out/c-mut.jsonl
