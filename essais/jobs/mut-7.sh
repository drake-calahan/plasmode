mkdir -p out /tmp/copie; git archive HEAD | tar -x -C /tmp/copie; node tools/sondes/mutations-t2b4.mjs /tmp/copie --json --seules=M12 > out/c-mutav.jsonl
