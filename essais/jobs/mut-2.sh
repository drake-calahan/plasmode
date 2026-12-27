mkdir -p out /tmp/copie; git archive HEAD | tar -x -C /tmp/copie; node tools/sondes/mutations-t32.mjs /tmp/copie --json --seules=P5,P6,P7,P8,P9,P10 > out/c-mut.jsonl
