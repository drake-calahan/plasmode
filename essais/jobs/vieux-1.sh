mkdir /tmp/copie && git ls-files | tar -c -T - | tar -x -C /tmp/copie && node tools/sondes/mutations-t2b7.mjs /tmp/copie --json --seules=F6,F10 > out/c-vieux-1.jsonl
