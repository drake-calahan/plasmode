cp -r . ../copie
node tools/sondes/mutations-t2b7.mjs ../copie --json --seules=A5,D1,D13,F7,G9,I6 > out/c-mut.jsonl
