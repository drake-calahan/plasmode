mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s2i.mjs ../copie --json --seules=H7,H8,H10,I7 2>&1 | sed 's/^{/{"sonde":"s2i",/' >> out/c-mut-11.jsonl
node tools/sondes/mutations-t2b10.mjs ../copie --json --seules=L9,L10,A17,A25,A26,I5,G4,G5,G6,G7,G8,G9,G10,G14,G15 2>&1 | sed 's/^{/{"sonde":"t2b10",/' >> out/c-mut-11.jsonl
node tools/sondes/mutations-t2b10.mjs ../copie --json --seules=G16,G17,G18,G20,G24,G25,G27,G28,G32,G33,G34,G29,D4,D13,D14 2>&1 | sed 's/^{/{"sonde":"t2b10",/' >> out/c-mut-11.jsonl
grep -c '"prise":true' out/c-mut-11.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-11.jsonl | cut -c1-300 >> out/resume.txt
true
