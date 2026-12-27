cp -r . ../copie
node tools/sondes/mutations-t2b1a.mjs ../copie --json --seules=E5 | sed "s/^{/{\"sonde\":\"t2b1a\",/" > out/c-refaites.jsonl
