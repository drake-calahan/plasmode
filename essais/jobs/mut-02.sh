cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=O11,O12,O13,C1,C2,C3,C4,C5,C6,C7 > out/c-mut.jsonl
