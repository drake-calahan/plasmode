mkdir -p out /tmp/copie; git archive HEAD | tar -x -C /tmp/copie; node tools/sondes/mutations-t2b1b.mjs /tmp/copie --json --seules=E18 > out/c-mutav.jsonl
