cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=U4,P4,A1,A5,A9,A13,A17,A21,A25,A29,A33 > out/c-mut-$(cat essais/nom).jsonl
