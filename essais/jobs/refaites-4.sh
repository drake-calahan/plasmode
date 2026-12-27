cp -r . ../copie
node tools/sondes/mutations-t2b1a.mjs ../copie --json --seules=C17,C19,C20,C22 | sed 's/^{/{"sonde":"t2b1a",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-163b.mjs ../copie --json --seules=H9 | sed 's/^{/{"sonde":"163b",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-t2b4.mjs ../copie --json --seules=L1,L4 | sed 's/^{/{"sonde":"t2b4",/' >> out/c-refaites.jsonl
