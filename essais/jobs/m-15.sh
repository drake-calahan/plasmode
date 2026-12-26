cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=U2,P2,P6,A3,A7,A11,A15,A19,A23,A27,A31,A35 > out/c-mut-$(cat essais/nom).jsonl
