mkdir /tmp/copie && git ls-files | tar -c -T - | tar -x -C /tmp/copie && node tools/sondes/mutations-t2b4.mjs /tmp/copie --json --seules=F24,F41,F18,F53,F59,F65,G2,F1 > out/c-mut-5.jsonl
