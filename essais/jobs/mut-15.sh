cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=H1,H2,H3,H4,H5,H6 > out/c-mut.jsonl
