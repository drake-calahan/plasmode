mkdir /tmp/copie && git ls-files | tar -c -T - | tar -x -C /tmp/copie && node tools/sondes/mutations-t2b4.mjs /tmp/copie --json --seules=F16,F37,F43,F49,F55,F61,F67,G4,F27 > out/c-mut-1.jsonl
