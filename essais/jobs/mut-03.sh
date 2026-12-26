cp -r . ../copie
node tools/sondes/mutations-t2b5.mjs ../copie --json --seules=A3,A7,A11,A15,B2,B6,B10,B14,B18,B22,C1,C5,C9,C13,D2,D6,D10,D14,E3,E7,E11,E15,E19,E23,F2,F6,G4 > out/c-mut.jsonl
