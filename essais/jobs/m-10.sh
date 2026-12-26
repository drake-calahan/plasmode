cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R10,S2,E8 > out/c-mut-$(cat essais/nom).jsonl
