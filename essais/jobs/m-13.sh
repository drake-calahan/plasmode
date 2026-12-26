cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R13,S4,E9 > out/c-mut-$(cat essais/nom).jsonl
