cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R1,R14,S5,E10 > out/c-mut-$(cat essais/nom).jsonl
