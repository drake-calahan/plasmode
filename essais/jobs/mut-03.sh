cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=C1,C2,C3,C4,C5,C6,C7,C8 > out/c-mut.jsonl
