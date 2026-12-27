mkdir /tmp/copie && git ls-files | tar -c -T - | tar -x -C /tmp/copie && node tools/sondes/mutations-t2b4.mjs /tmp/copie --json --seules=F35,F39,F45,F51,F57,F63,F69,G30 > out/c-mut-3.jsonl
