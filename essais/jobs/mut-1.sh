cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=O5,O10,O13,D5 > out/c-mut.jsonl
