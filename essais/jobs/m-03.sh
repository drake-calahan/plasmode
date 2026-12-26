cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R3,G2,E1 > out/c-mut-$(cat essais/nom).jsonl
