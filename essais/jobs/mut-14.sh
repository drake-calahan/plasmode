cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=A15,A16,A17,A18,A19,A20,A21,A22,A23,A24 > out/c-mut.jsonl
