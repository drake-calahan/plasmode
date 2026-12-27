cp -r . ../copie
node tools/sondes/mutations-t31.mjs ../copie --json --seules=K6,K7,K8,K9,K10,K11,K12,S1,S2,S3 > out/c-mut.jsonl
