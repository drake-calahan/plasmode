cp -r . ../copie
node tools/sondes/mutations-t2b1a.mjs ../copie --json --seules=C13 | sed 's/^{/{"sonde":"t2b1a",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-t2b13.mjs ../copie --json --seules=C1,C2,C3,C5 | sed 's/^{/{"sonde":"t2b13",/' >> out/c-refaites.jsonl
