cp -r . ../copie
node tools/sondes/mutations-t2b7.mjs ../copie --json --seules=G4,G5,G20,G21,G22,F10,F7 > out/c-mut.jsonl
