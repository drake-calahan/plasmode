cp -r . ../copie
node tools/sondes/mutations-t2b5.mjs ../copie --json --seules=A1,A5,A9,A13,A17,B4,B8,B12,B16,B20,B24,C3,C7,C11,C16,D4,D8,D12,E1,E5,E9,E13,E17,E21,E25,F4,G1,G3 > out/c-mut.jsonl
