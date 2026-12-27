cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=E9,E10,E11,E12,E13,E14,E15,E16 > out/c-mut.jsonl
