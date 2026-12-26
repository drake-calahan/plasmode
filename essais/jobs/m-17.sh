cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=U3,P3,P7,A4,A8,A12,A16,A20,A24,A28,A32 > out/c-mut-$(cat essais/nom).jsonl
