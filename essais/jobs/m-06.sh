cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R6,G4,E2 > out/c-mut-$(cat essais/nom).jsonl
