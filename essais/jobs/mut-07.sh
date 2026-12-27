cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=E17,E18,D1 > out/c-mut.jsonl
