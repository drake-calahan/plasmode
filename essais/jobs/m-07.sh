cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R7,G5,E3 > out/c-mut-$(cat essais/nom).jsonl
