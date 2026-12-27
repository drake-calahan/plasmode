mkdir -p out /tmp/copie; git archive HEAD | tar -x -C /tmp/copie; node tools/sondes/mutations-t32.mjs /tmp/copie --json --seules=B1,B2,B3,B4,B5,B6,B7,B8 > out/c-mut.jsonl
