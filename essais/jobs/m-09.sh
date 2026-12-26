cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R9,G7,E5 > out/c-mut-$(cat essais/nom).jsonl
