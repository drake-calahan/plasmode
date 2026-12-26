cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=U1,P1,P5,A2,A6,A10,A14,A18,A22,A26,A30,A34 > out/c-mut-$(cat essais/nom).jsonl
