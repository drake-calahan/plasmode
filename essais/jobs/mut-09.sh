cp -r . ../copie
node tools/sondes/mutations-t2b7.mjs ../copie --json --seules=B1,D5,E4,G1,H4,I10 > out/c-mut.jsonl
