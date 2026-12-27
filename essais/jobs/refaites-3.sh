cp -r . ../copie
node tools/sondes/mutations-s2f.mjs ../copie --json --seules=A1,B1,B2,B4,B5,Q1 | sed 's/^{/{"sonde":"s2f",/' >> out/c-refaites.jsonl
