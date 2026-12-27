mkdir /tmp/copie && git ls-files | tar -c -T - | tar -x -C /tmp/copie && node tools/sondes/mutations-t2b4.mjs /tmp/copie --json --seules=F17,F40,F26,F52,F58,F64,F70,G31 > out/c-mut-4.jsonl
