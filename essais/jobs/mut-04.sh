cp -r . ../copie
node tools/sondes/mutations-t2b5.mjs ../copie --json --seules=A4,A8,A12,A16,B3,B7,B11,B15,B19,B23,C2,C6,C10,C15,D3,D7,D11,D15,E4,E8,E12,E16,E20,E24,F3,F7,G5 > out/c-mut.jsonl
