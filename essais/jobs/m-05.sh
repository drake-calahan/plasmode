cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R5,G4,E3 > out/c-mut-$(cat essais/nom).jsonl
