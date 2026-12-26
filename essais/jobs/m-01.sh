cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R1,R15,S7 > out/c-mut-$(cat essais/nom).jsonl
