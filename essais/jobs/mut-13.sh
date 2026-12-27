cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=F4,F5 > out/c-mut.jsonl
