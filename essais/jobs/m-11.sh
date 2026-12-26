cp -r . /tmp/copie
node tools/sondes/mutations-t2b1c.mjs /tmp/copie --json --seules=R11,S3,E9 > out/c-mut-$(cat essais/nom).jsonl
