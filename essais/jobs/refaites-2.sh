cp -r . ../copie
node tools/sondes/mutations-s2a3.mjs ../copie --json --seules=G2,G8,G11,V4 | sed 's/^{/{"sonde":"s2a3",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-s2c2.mjs ../copie --json --seules=M11 | sed 's/^{/{"sonde":"s2c2",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-s2e.mjs ../copie --json --seules=C4 | sed 's/^{/{"sonde":"s2e",/' >> out/c-refaites.jsonl
