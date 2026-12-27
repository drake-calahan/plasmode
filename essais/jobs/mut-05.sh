cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=E1,E2,E3,E4,E5,E6,E7,E8 > out/c-mut.jsonl
