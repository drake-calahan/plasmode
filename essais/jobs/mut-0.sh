mkdir /tmp/copie && git ls-files | tar -c -T - | tar -x -C /tmp/copie && node tools/sondes/mutations-t2b4.mjs /tmp/copie --json --seules=F2,F25,F42,F19,F54,F60,F66,G3,F3 > out/c-mut-0.jsonl
