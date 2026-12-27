mkdir -p out /tmp/copie; git archive HEAD | tar -x -C /tmp/copie; node tools/sondes/mutations-t32.mjs /tmp/copie --json --seules=E5,E6,E7,E8,H1,H2,H3,H4,H5,H6 > out/c-mut.jsonl
