cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=D6,D7,D8,D9,D10,D11,D12 > out/c-mut.jsonl
