cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=C8,C9,C10,E1,E2,E3,E4,E5,E6,E7 > out/c-mut.jsonl
