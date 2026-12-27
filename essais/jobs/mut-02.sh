cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=O9,O10,O11,O12,O13 > out/c-mut.jsonl
