cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R8,G6,E4 > out/c-mut-$(cat essais/nom).jsonl
