mkdir -p out /tmp/copie; git archive HEAD | tar -x -C /tmp/copie; node tools/sondes/mutations-t32.mjs /tmp/copie --json --seules=B1,B2,B3,B4,P1,P2,P3,P4 > out/c-mut.jsonl
