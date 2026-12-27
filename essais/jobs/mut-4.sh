mkdir -p out /tmp/copie; git archive HEAD | tar -x -C /tmp/copie; node tools/sondes/mutations-t32.mjs /tmp/copie --json --seules=F1,F2,F3,F4,E1,E2,E3,E4 > out/c-mut.jsonl
