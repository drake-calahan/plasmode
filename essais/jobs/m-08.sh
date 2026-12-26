cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R8,G7,E6 > out/c-mut-$(cat essais/nom).jsonl
