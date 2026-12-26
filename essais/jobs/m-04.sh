cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R4,G2,S8 > out/c-mut-$(cat essais/nom).jsonl
