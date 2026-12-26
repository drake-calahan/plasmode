cp -r . ../copie
node tools/sondes/mutations-t2b7.mjs ../copie --json --seules=A4,C5,D12,F6,G8,I5 > out/c-mut.jsonl
