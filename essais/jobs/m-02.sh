cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R2,R15,S6 > out/c-mut-$(cat essais/nom).jsonl
