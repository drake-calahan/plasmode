cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=D8,D9,D10,D11,D12,R1,R2,R3,R4,R5 > out/c-mut.jsonl
