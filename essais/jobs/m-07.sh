cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R7,G6,E5 > out/c-mut-$(cat essais/nom).jsonl
