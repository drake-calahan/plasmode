cp -r . ../copie
node tools/sondes/mutations-t2b7.mjs ../copie --json --seules=B1,D3,D13,F5,G3,H4,I8 > out/c-mut.jsonl
