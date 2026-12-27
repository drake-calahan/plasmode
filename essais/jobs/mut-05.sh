cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=E18,D1,D2,D3,D13,D14,D4,D5,D6,D7 > out/c-mut.jsonl
