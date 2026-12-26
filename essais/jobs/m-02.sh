cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R2,G1,S8 > out/c-mut-$(cat essais/nom).jsonl
