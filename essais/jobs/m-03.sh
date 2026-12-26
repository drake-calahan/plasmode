cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R3,G1,S7 > out/c-mut-$(cat essais/nom).jsonl
