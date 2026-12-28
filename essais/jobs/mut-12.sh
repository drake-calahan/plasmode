mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b1b.mjs ../copie --json --seules=E30,E31,E32,F1,F2,F3,F4,F5,F6,G1,G2,G3,G4,G5,G6,G7,G8,G9,G10,G11,G12,G13 2>&1 | sed 's/^{/{"sonde":"t2b1b",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b1d.mjs ../copie --json --seules=S1,S2,S3,S4,S5,S6,S7,S8 2>&1 | sed 's/^{/{"sonde":"t2b1d",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true
