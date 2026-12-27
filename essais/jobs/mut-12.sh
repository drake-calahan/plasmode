cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=F1,F2,F3 > out/c-mut.jsonl
