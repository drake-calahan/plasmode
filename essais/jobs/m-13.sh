cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R13,S5 > out/c-mut-$(cat essais/nom).jsonl
