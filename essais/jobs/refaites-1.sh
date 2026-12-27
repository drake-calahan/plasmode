cp -r . ../copie
node tools/sondes/mutations-i2.mjs ../copie --json --seules=F1 | sed 's/^{/{"sonde":"i2",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-i2b.mjs ../copie --json --seules=C2,H1 | sed 's/^{/{"sonde":"i2b",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-i3b.mjs ../copie --json --seules=A1,A2 | sed 's/^{/{"sonde":"i3b",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-l1.mjs ../copie --json --seules=D83c | sed 's/^{/{"sonde":"l1",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-p1.mjs ../copie --json --seules=M10 | sed 's/^{/{"sonde":"p1",/' >> out/c-refaites.jsonl
node tools/sondes/mutations-t2b3a.mjs ../copie --json --seules=T25 | sed 's/^{/{"sonde":"t2b3a",/' >> out/c-refaites.jsonl
