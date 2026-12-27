mkdir -p out /tmp/copie; git archive HEAD | tar -x -C /tmp/copie; node tools/sondes/mutations-t32.mjs /tmp/copie --json --seules=P1,P2,P3,P4,P5 > out/c-mut.jsonl
