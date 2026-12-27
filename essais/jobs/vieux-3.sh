mkdir /tmp/copie && git ls-files | tar -c -T - | tar -x -C /tmp/copie && node tools/sondes/mutations-t2b1d.mjs /tmp/copie --json --seules=P1,P2,P3 > out/c-vieux-3.jsonl
