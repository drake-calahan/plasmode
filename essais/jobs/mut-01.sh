cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=O1,O2,O3,O4,O5,O6,O7,O8,O9,O10 > out/c-mut.jsonl
