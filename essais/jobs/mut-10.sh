cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=F1,F2,F3,F4,F5,K1,K2,K3,K4,K5 > out/c-mut.jsonl
