cp -r . ../copie
node tools/sondes/mutations-t2b7.mjs ../copie --json --seules=A3,C4,D11,F5,G7,I4,I16 > out/c-mut.jsonl
