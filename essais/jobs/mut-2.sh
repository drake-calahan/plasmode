mkdir /tmp/copie && git ls-files | tar -c -T - | tar -x -C /tmp/copie && node tools/sondes/mutations-t2b4.mjs /tmp/copie --json --seules=F34,F38,F44,F50,F56,F62,F68,G10,F28 > out/c-mut-2.jsonl
