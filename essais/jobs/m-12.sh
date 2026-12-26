cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R12,S4,E10 > out/c-mut-$(cat essais/nom).jsonl
